/**
 * معرّفات التذاكر المشفّرة: tkt_8x9Kp2mQ
 * عشوائية المظهر (HMAC-SHA256 مع Secret + Nonce عشوائي → Base62 بطول 8)، فمفيش تسلسل ولا Timestamp يتتبع عدد التذاكر أو وقتها.
 * بتتخزن في القاعدة مربوطة ببيانات التذكرة: tktref_<id> = { guildId, channelId, authorId, at }.
 * ضيف TICKET_ID_SECRET في .env (لو مش موجود، البوت بيولّد Secret ويحفظه في القاعدة).
 */
const crypto = require('crypto');
const { Database } = require('../db');
const db = new Database('/Json-db/Bots/ticketDB');
const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function secret() {
    if (process.env.TICKET_ID_SECRET) return process.env.TICKET_ID_SECRET;
    let s = db.get('secret_ticket_id'); if (!s) { s = crypto.randomBytes(32).toString('hex'); db.set('secret_ticket_id', s); }
    return s;
}
function base62(buf, len) { let out = ''; for (const b of buf) { if (b >= 248) continue; out += ALPHA[b % 62]; if (out.length === len) break; } return out; }   // نتجاهل البايتات الزايدة لتفادي الانحياز
function generate(guildId, channelId) {
    for (let i = 0; i < 25; i++) {
        const h = crypto.createHmac('sha256', secret()).update(`${guildId}:${channelId}:`).update(crypto.randomBytes(16)).digest();
        const id = `tkt_${base62(h, 8)}`; if (id.length === 12 && !db.has(`tktref_${id}`)) return id;
    }
    throw new Error('could not generate a unique ticket id');
}
async function register(guildId, channelId, authorId) { const id = generate(guildId, channelId); await db.set(`tktref_${id}`, { guildId, channelId, authorId, at: Date.now() }); return id; }
const lookup = (id) => db.get(`tktref_${String(id).trim()}`) || null;
async function markDeleted(id) { const r = lookup(id); if (r) await db.set(`tktref_${id}`, { ...r, deletedAt: Date.now() }); }
const isValid = (id) => /^tkt_[0-9A-Za-z]{8}$/.test(String(id));

module.exports = { register, lookup, markDeleted, generate, isValid };
