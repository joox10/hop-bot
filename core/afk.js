/** وضع AFK — لكل سيرفر على حدة (القديم كان بيتخزن بمعرّف العضو فقط فيبقى AFK في كل السيرفرات) */
const { Events } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const { panel, duration } = require('./ui');
const triggers = require('./triggers');
const db = new Database('/Json-db/Bots/afkDB.json');

const KEY = (g, u) => `afk_${g}_${u}`;
const get = (g, u) => db.get(KEY(g, u));
const set = (g, u, reason) => db.set(KEY(g, u), { reason: reason || null, since: Date.now() });
const clear = (g, u) => db.delete(KEY(g, u));

function mount(client) {
    const cool = new Map();                       // منع تكرار تنبيه AFK لنفس العضو في نفس الروم (30 ثانية)
    client.on(Events.MessageCreate, async (m) => {
        try {
            if (!m.guild || m.author.bot || m.webhookId) return;
            const hit = client.hopCommands && triggers.resolve(m.content || '', m.guild.id, client.hopCommands);
            if (hit?.cmd.name === 'afk') return;                                   // أمر afk نفسه

            const mine = get(m.guild.id, m.author.id);
            if (mine) {
                await clear(m.guild.id, m.author.id);
                const r = await m.reply({ ...panel({ title: `${E.hop} مرحبًا بعودتك!`, accent: 0x57f287,
                    body: `${m.author} تم إلغاء وضع **AFK** بعد **${duration(Date.now() - mine.since)}**${mine.reason ? `\n> ${mine.reason}` : ''}` }), allowedMentions: { parse: [], repliedUser: false } }).catch(() => null);
                if (r) setTimeout(() => r.delete().catch(() => {}), 20000);
            }
            const found = [...(m.mentions?.users?.values() || [])].filter(u => !u.bot && u.id !== m.author.id).map(u => ({ u, d: get(m.guild.id, u.id) })).filter(x => x.d);
            const fresh = found.filter(x => { const k = `${m.channelId}:${x.u.id}`; if (Date.now() - (cool.get(k) || 0) < 30000) return false; cool.set(k, Date.now()); return true; });
            if (fresh.length) {
                const lines = fresh.slice(0, 5).map(x => `**${x.u.displayName || x.u.username}** — منذ <t:${Math.floor(x.d.since / 1000)}:R> (${duration(Date.now() - x.d.since)})${x.d.reason ? `\n> ${x.d.reason}` : ''}`);
                const r = await m.reply({ ...panel({ title: `${E.warn} ${fresh.length > 1 ? 'هؤلاء الأعضاء في وضع AFK' : 'هذا العضو في وضع AFK'}`, accent: 0xfee75c, body: lines.join('\n\n') }), allowedMentions: { parse: [], repliedUser: false } }).catch(() => null);
                if (r) setTimeout(() => r.delete().catch(() => {}), 30000);
            }
        } catch (e) { console.error('[afk]', e.message); }
    });
}
module.exports = { mount, get, set, clear, db };
