/**
 * نظام الجيف أواي — مجدد بالكامل
 *  - مؤقت واحد مركزي (كل 10 ثواني) بيعتمد على وقت الانتهاء الحقيقي (timestamp) → بيشتغل بعد إعادة التشغيل
 *    وما فيش setTimeout ولا عداد بيكتب في القاعدة كل ثانية.
 *  - الفائزين: عشوائي عادل، من اللي لسه في السيرفر، ولو المشاركين أقل من عدد الفائزين بياخد كل المتاحين.
 *  - انتهاء مرة واحدة فقط (مفيش إعلان مكرر)، وـ reroll بيستثني الفائزين السابقين.
 */
const { EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, Events } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const { getLang } = require('./store');
const giveawayDB = new Database('/Json-db/Bots/giveawayDB.json');

const KEY = (guildId) => `giveaways_${guildId}`;
const L = {
    ends:    { ar: 'ينتهي', en: 'Ends' },       ended:   { ar: 'انتهى', en: 'Ended' },
    host:    { ar: 'المنظّم', en: 'Hosted by' }, entries: { ar: 'المشاركين', en: 'Entries' },
    winners: { ar: 'الفائزين', en: 'Winners' },  req:     { ar: 'الشرط: رتبة', en: 'Requires role' },
    claim:   { ar: 'للاستلام افتح تذكرة', en: 'To claim, open a ticket' },
    none:    { ar: 'لا يوجد مشاركين', en: 'No valid entries' },
    joined:  { ar: 'تم دخولك في الجيف أواي!', en: 'You entered the giveaway!' },
    left:    { ar: 'تم خروجك من الجيف أواي.', en: 'You left the giveaway.' },
    over:    { ar: 'هذا الجيف أواي انتهى.', en: 'This giveaway has ended.' },
    notfound:{ ar: 'لم أجد هذا الجيف أواي.', en: 'Giveaway not found.' },
    needrole:{ ar: 'تحتاج رتبة <@&{r}> للمشاركة.', en: 'You need the <@&{r}> role to enter.' },
    won:     { ar: 'مبروك {w}! فزتم بـ **{p}**', en: 'Congratulations {w}! You won **{p}**' },
};
const tr = (lang, k, v = {}) => (L[k][lang] || L[k].ar).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

/* ---------- data helpers (entries stored as plain IDs; old "<@id>" format auto-normalised) ---------- */
const norm = (arr) => [...new Set((arr || []).map(e => String(e).replace(/\D/g, '')).filter(Boolean))];
const all = (guildId) => (giveawayDB.get(KEY(guildId)) || []).map(g => ({ ...g, entries: norm(g.entries), winnerIds: g.winnerIds || [], endTime: g.endTime || g.dir2 }));
const save = (guildId, list) => giveawayDB.set(KEY(guildId), list);
const find = (guildId, messageId) => all(guildId).find(g => g.messageid === messageId);

function parseDuration(text) {
    const re = /(\d+)\s*(s|m|h|d|w)/gi; let total = 0, m, any = false;
    const unit = { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 };
    while ((m = re.exec(String(text || '')))) { total += Number(m[1]) * unit[m[2].toLowerCase()]; any = true; }
    return any ? total : null;
}

/* ---------- message building ---------- */
function embedOf(g, lang) {
    const ts = Math.floor(g.endTime / 1000);
    const lines = [];
    if (!g.ended) lines.push(`${tr(lang, 'ends')}: <t:${ts}:R> (<t:${ts}:f>)`);
    else lines.push(`${tr(lang, 'ended')}: <t:${ts}:R> (<t:${ts}:f>)`);
    lines.push(`${tr(lang, 'host')}: <@${g.host}>`);
    if (g.requiredRole) lines.push(`${tr(lang, 'req')}: <@&${g.requiredRole}>`);
    if (!g.ended) {
        lines.push(`${tr(lang, 'entries')}: **${g.entries.length}**`, `${tr(lang, 'winners')}: **${g.winners}**`);
    } else {
        lines.push(`${tr(lang, 'winners')}: ${g.winnerIds.length ? g.winnerIds.map(i => `<@${i}>`).join(' ') : tr(lang, 'none')}`);
        if (g.winnerIds.length) lines.push(tr(lang, 'claim'));
    }
    return new EmbedBuilder().setTitle(`${E.gift} ${g.prize}`.slice(0, 256)).setDescription(lines.join('\n'))
        .setColor(g.ended ? 0x2b2d31 : 0x5865f2).setTimestamp(g.endTime);
}
const rowOf = (disabled) => new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('join_giveaway').setStyle(ButtonStyle.Primary).setEmoji(E.gift).setDisabled(!!disabled));

/* ---------- winners ---------- */
async function pickWinners(guild, g, count, exclude = []) {
    const pool = norm(g.entries).filter(id => !exclude.includes(id));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }   // Fisher–Yates
    const winners = [];
    for (const id of pool) {
        if (winners.length >= count) break;
        const m = await guild.members.fetch(id).catch(() => null);
        if (m && !m.user.bot) winners.push(id);
    }
    return winners;
}

/* ---------- lifecycle ---------- */
async function messageOf(client, g) {
    const ch = await client.channels.fetch(g.channelid).catch(() => null);
    return ch?.messages ? { ch, msg: await ch.messages.fetch(g.messageid).catch(() => null) } : { ch: null, msg: null };
}

async function end(client, guild, messageId) {
    const list = all(guild.id); const g = list.find(x => x.messageid === messageId);
    if (!g || g.ended) return { ok: false, reason: g ? 'over' : 'notfound' };
    g.ended = true;                                   // نعلّمه منتهي الأول عشان ما يتنفذش مرتين
    g.winnerIds = await pickWinners(guild, g, g.winners);
    g.endedAt = Date.now();
    await save(guild.id, list.map(x => x.messageid === messageId ? g : x));
    const lang = getLang(guild.id);
    const { msg } = await messageOf(client, g);
    if (msg) {
        await msg.edit({ embeds: [embedOf(g, lang)], components: [rowOf(true)] }).catch(() => {});
        if (g.winnerIds.length) await msg.reply({ content: tr(lang, 'won', { w: g.winnerIds.map(i => `<@${i}>`).join(' '), p: g.prize }), allowedMentions: { users: g.winnerIds } }).catch(() => {});
        else await msg.reply({ content: `${E.warn} ${tr(lang, 'none')}` }).catch(() => {});
    }
    return { ok: true, giveaway: g };
}

async function reroll(client, guild, messageId, count) {
    const list = all(guild.id); const g = list.find(x => x.messageid === messageId);
    if (!g) return { ok: false, reason: 'notfound' };
    if (!g.ended) return { ok: false, reason: 'running' };
    const winners = await pickWinners(guild, g, count || g.winners, g.winnerIds);   // بيستثني الفائزين السابقين
    if (!winners.length) return { ok: false, reason: 'nobody' };
    g.winnerIds = [...g.winnerIds, ...winners];
    await save(guild.id, list.map(x => x.messageid === messageId ? g : x));
    const lang = getLang(guild.id); const { msg } = await messageOf(client, g);
    if (msg) {
        await msg.edit({ embeds: [embedOf(g, lang)] }).catch(() => {});
        await msg.reply({ content: tr(lang, 'won', { w: winners.map(i => `<@${i}>`).join(' '), p: g.prize }), allowedMentions: { users: winners } }).catch(() => {});
    }
    return { ok: true, winners };
}

async function start(ctx, { durationMs, winners, prize, requiredRole }) {
    const lang = ctx.lang; const endTime = Date.now() + durationMs;
    const g = { messageid: null, channelid: ctx.channel.id, entries: [], winners, prize, host: ctx.user.id, endTime, dir1: Math.floor(endTime / 1000), dir2: endTime, ended: false, winnerIds: [], requiredRole: requiredRole || null };
    const msg = await ctx.channel.send({ embeds: [embedOf(g, lang)], components: [rowOf(false)] });
    g.messageid = msg.id;
    await save(ctx.guild.id, [...all(ctx.guild.id), g]);
    return g;
}

/* ---------- join button (live updates are throttled to avoid Discord rate limits) ---------- */
const lastEdit = new Map(), timers = new Map();
function refreshEmbed(client, guildId, messageId) {
    if (timers.has(messageId)) return;
    const wait = Math.max(0, 4000 - (Date.now() - (lastEdit.get(messageId) || 0)));
    timers.set(messageId, setTimeout(async () => {
        timers.delete(messageId); lastEdit.set(messageId, Date.now());
        const g = find(guildId, messageId); if (!g || g.ended) return;
        const { msg } = await messageOf(client, g);
        if (msg) msg.edit({ embeds: [embedOf(g, getLang(guildId))] }).catch(() => {});
    }, wait));
}

async function handleJoin(client, interaction) {
    const lang = getLang(interaction.guild.id);
    await interaction.deferReply({ ephemeral: true });
    const list = all(interaction.guild.id); const g = list.find(x => x.messageid === interaction.message.id);
    if (!g) return interaction.editReply(`${E.error} ${tr(lang, 'notfound')}`);
    if (g.ended || Date.now() >= g.endTime) return interaction.editReply(`${E.warn} ${tr(lang, 'over')}`);
    if (g.requiredRole && !interaction.member.roles.cache.has(g.requiredRole))
        return interaction.editReply(`${E.deny} ${tr(lang, 'needrole', { r: g.requiredRole })}`);
    const had = g.entries.includes(interaction.user.id);
    g.entries = had ? g.entries.filter(i => i !== interaction.user.id) : [...g.entries, interaction.user.id];
    await save(interaction.guild.id, list.map(x => x.messageid === g.messageid ? g : x));
    refreshEmbed(client, interaction.guild.id, g.messageid);
    return interaction.editReply(`${had ? E.warn : E.success} ${tr(lang, had ? 'left' : 'joined')}`);
}

/* ---------- scheduler ---------- */
let busy = false;
async function tick(client) {
    if (busy) return; busy = true;
    try {
        for (const key of giveawayDB.keys('giveaways_')) {
            const guild = client.guilds.cache.get(key.slice('giveaways_'.length)); if (!guild) continue;
            for (const g of all(guild.id)) if (!g.ended && g.endTime <= Date.now()) await end(client, guild, g.messageid).catch(e => console.error('[giveaway] end failed:', e.message));
        }
    } finally { busy = false; }
}

function mount(client) {
    client.on(Events.InteractionCreate, (i) => { if (i.isButton() && i.customId === 'join_giveaway' && i.guild) handleJoin(client, i).catch(e => console.error('[giveaway] join failed:', e)); });
    client.once(Events.ClientReady, () => { tick(client); setInterval(() => tick(client), 10000); });
}

module.exports = { mount, start, end, reroll, all, find, parseDuration, pickWinners, embedOf, tr, tick };
