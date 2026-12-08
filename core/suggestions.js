/**
 * تصويت الاقتراحات (أزرار) — مُعاد كتابته:
 *   sug_<messageId> = { up: [userIds], down: [userIds] }
 * - صوت واحد لكل عضو: الضغط على نفس الزر يسحب صوتك، والضغط على الآخر يغيّره.
 * - العدّاد محسوب من القوائم (لا NaN ولا مفاتيح لكل عضو)، والتحديث ذري (مفيش تصويت مزدوج بالضغط السريع).
 * - الرسائل القديمة (مفاتيح <id>_ok / <id>_no / <id>_<user>_voted) متوافقة.
 */
const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const db = new Database('/Json-db/Bots/suggestionsDB.json');
const KEY = (id) => `sug_${id}`;

const init = (messageId, authorId) => db.set(KEY(messageId), { up: [], down: [], author: authorId || null });
function record(id) {
    const r = db.get(KEY(id)); if (r) return r;
    const up = db.get(`${id}_ok`), down = db.get(`${id}_no`); if (up === undefined && down === undefined) return null;
    const legacyVoted = db.keys(`${id}_`).filter(k => k.endsWith('_voted')).map(k => k.split('_')[1]);
    return { up: [], down: [], legacyUp: Number(up) || 0, legacyDown: Number(down) || 0, legacyVoted };
}
const counts = (r) => ({ up: r.up.length + (r.legacyUp || 0), down: r.down.length + (r.legacyDown || 0) });
function vote(messageId, userId, dir) {
    const r = record(messageId); if (!r) return { status: 'missing' };
    if ((r.legacyVoted || []).includes(userId)) return { status: 'legacy', counts: counts(r) };
    const mine = r.up.includes(userId) ? 'up' : r.down.includes(userId) ? 'down' : null; let status;
    r.up = r.up.filter(x => x !== userId); r.down = r.down.filter(x => x !== userId);
    if (mine === dir) status = 'removed'; else { r[dir].push(userId); status = mine ? 'switched' : 'added'; }
    db.set(KEY(messageId), r);
    return { status, counts: counts(r) };
}
const rowOf = (c) => new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ok_button').setLabel(String(c.up)).setEmoji(E.success).setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('no_button').setLabel(String(c.down)).setEmoji(E.error).setStyle(ButtonStyle.Danger));

const TEXT = { added: 'شكرًا لتصويتك!', switched: 'تم تغيير تصويتك.', removed: 'تم سحب تصويتك.', legacy: 'سبق أن صوّتَّ على هذا الاقتراح.', missing: 'هذا الاقتراح غير مسجَّل.' };
function mount(client) {
    client.on(Events.InteractionCreate, async (i) => {
        try {
            if (!i.isButton() || !['ok_button', 'no_button'].includes(i.customId) || !i.guild) return;
            const r = vote(i.message.id, i.user.id, i.customId === 'ok_button' ? 'up' : 'down');
            if (r.status === 'missing' || r.status === 'legacy') return i.reply({ content: `${r.status === 'missing' ? E.warn : E.deny} ${TEXT[r.status]}`, ephemeral: true });
            await i.update({ components: [rowOf(r.counts)] });
            await i.followUp({ content: `${r.status === 'removed' ? E.info : E.success} ${TEXT[r.status]}`, ephemeral: true });
        } catch (e) { console.error('[suggestions]', e.message); }
    });
}
module.exports = { mount, init, vote, record, counts, rowOf, db };
