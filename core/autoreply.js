/** الرد التلقائي — البيانات في one4allDB: replys_<guild> = [{ id, word, reply, match, addedBy, at }] (القديم {word, reply, addedBy} شغال برضه) */
const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const { panel } = require('./ui');
const db = new Database('/Json-db/Bots/one4allDB.json');

const KEY = (g) => `replys_${g}`;
const MATCH = { exact: 'مطابقة تامة', contains: 'يحتوي', starts: 'يبدأ بـ' };
const MAX = 100, PER_PAGE = 5;
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

function list(g) {
    let seq = 0; const arr = (db.get(KEY(g)) || []).map(r => ({ ...r, match: r.match || 'exact', id: r.id || ++seq + 1000000 }));
    return arr.map((r, i) => ({ ...r, id: r.id > 1000000 ? i + 1 : r.id }));
}
async function add(g, { word, reply, match, by }) {
    const cur = list(g);
    if (cur.length >= MAX) return { ok: false, key: 'limit' };
    if (cur.some(r => norm(r.word) === norm(word) && r.match === match)) return { ok: false, key: 'exists' };
    const id = cur.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    await db.set(KEY(g), [...cur, { id, word, reply, match, addedBy: by, at: Date.now() }]);
    return { ok: true, id };
}
async function remove(g, target) {
    const cur = list(g); const n = parseInt(target, 10);
    const hit = cur.find(r => r.id === n) || cur.find(r => norm(r.word) === norm(target));
    if (!hit) return null;
    await db.set(KEY(g), cur.filter(r => r.id !== hit.id)); return hit;
}
function find(g, content) {
    const c = norm(content); if (!c) return null;
    return list(g).find(r => { const w = norm(r.word); return r.match === 'contains' ? c.includes(w) : r.match === 'starts' ? c.startsWith(w) : c === w; }) || null;
}

/* ---------- Components V2 list (paginated) ---------- */
function listPayload(guild, page, userId) {
    const all = list(guild.id); const pages = Math.max(1, Math.ceil(all.length / PER_PAGE)); page = Math.min(Math.max(0, page), pages - 1);
    const rows = [];
    const slice = all.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    const body = slice.length
        ? slice.map(r => `**#${r.id}** \`${r.word.slice(0, 60)}\` — *${MATCH[r.match]}*\n> ${r.reply.replace(/\n/g, ' ').slice(0, 120)}`).join('\n\n')
        : 'لا توجد ردود تلقائية بعد.\nأضف أول رد: `h!autoreply add <الكلمة> <الرد>`';
    if (pages > 1) rows.push(new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`ar_page:${userId}:${page - 1}`).setEmoji(E.prev).setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
        new ButtonBuilder().setCustomId('ar_info').setLabel(`${page + 1} / ${pages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(`ar_page:${userId}:${page + 1}`).setEmoji(E.next).setStyle(ButtonStyle.Secondary).setDisabled(page >= pages - 1)));
    return panel({ title: `${E.robot} الردود التلقائية (${all.length}/${MAX})`, body, footer: 'h!autoreply add • remove • list', thumbnail: guild.iconURL() || undefined, rows });
}

const vars = (text, m) => text.replace(/\{user\}/gi, `${m.author}`).replace(/\{username\}/gi, m.author.username).replace(/\{server\}/gi, m.guild.name).replace(/\{channel\}/gi, `${m.channel}`);

function mount(client) {
    const cool = new Map();
    client.on(Events.MessageCreate, async (m) => {
        try {
            if (!m.guild || m.author.bot || m.webhookId || !m.content) return;
            if (client.hopCommands && require('./triggers').resolve(m.content, m.guild.id, client.hopCommands)) return;     // رسائل الأوامر (مثل h!autoreply add) ما تفعّلش الرد التلقائي
            const r = find(m.guild.id, m.content); if (!r) return;
            const k = `${m.channelId}:${r.id}`; if (Date.now() - (cool.get(k) || 0) < 3000) return; cool.set(k, Date.now());
            await m.reply({ content: vars(r.reply, m).slice(0, 2000), allowedMentions: { users: [m.author.id], repliedUser: false } });
        } catch (e) { console.error('[autoreply]', e.message); }
    });
    client.on(Events.InteractionCreate, async (i) => {
        try {
            if (!i.isButton() || !i.customId.startsWith('ar_page:') || !i.guild) return;
            const [, uid, page] = i.customId.split(':');
            if (uid !== i.user.id) return i.reply({ content: `${E.deny} هذه القائمة ليست لك، اكتب \`h!autoreply list\`.`, ephemeral: true });
            await i.update(listPayload(i.guild, parseInt(page, 10), uid));
        } catch (e) { console.error('[autoreply] page:', e.message); }
    });
}
module.exports = { mount, list, add, remove, find, listPayload, MATCH, MAX, db };
