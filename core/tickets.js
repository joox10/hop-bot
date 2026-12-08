/**
 * نظام التذاكر الموحد — إغلاق / فتح / حذف / Transcript / استلام / لوحة الدعم / تقييم الإداري بالنجوم
 * ملف واحد بدل 3 معالجات + نسخة مكررة كانت في index.js (كانت بتردّ مرتين على نفس الأمر).
 *
 * البيانات (ticketDB):
 *   TICKET-PANEL_<channelId>  : { author, Support, status, claimedBy, closedBy, closedAt, staffId }
 *   pendingRating_<channelId> : طلب تقييم مبعوت في الخاص (بيفضل شغال حتى بعد حذف التذكرة)
 *   ratings_<guildId>         : [{ channelName, authorId, staffId, stars, comment, at }]
 *   RatingsRoom_<guildId> / RatingsEnabled_<guildId> / LogsRoom_<guildId> / TransRoom_<guildId>
 */
const {
    EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder,
    ModalBuilder, TextInputBuilder, TextInputStyle, Events, PermissionsBitField,
} = require('discord.js');
const discordTranscripts = require('discord-html-transcripts');
const E = require('../config/emojis');
const { Database } = require('../db');
const { getLang } = require('./store');
const { panel } = require('./ui');
const tid = require('./ticketid');
const db = new Database('/Json-db/Bots/ticketDB');

/* ------------------------------ texts (ar / en) ------------------------------ */
const S = {
    notTicket:   { ar: 'هذه القناة ليست تذكرة.', en: 'This channel is not a ticket.' },
    staffOnly:   { ar: 'هذا الإجراء لفريق الدعم فقط.', en: 'This action is for the support team only.' },
    closeDenied: { ar: 'يمكن لصاحب التذكرة أو فريق الدعم فقط إغلاقها.', en: 'Only the ticket owner or support team can close it.' },
    already:     { ar: 'التذكرة مغلقة بالفعل.', en: 'This ticket is already closed.' },
    notClosed:   { ar: 'التذكرة مفتوحة بالفعل.', en: 'This ticket is already open.' },
    confirm:     { ar: 'هل أنت متأكد من إغلاق التذكرة؟', en: 'Are you sure you want to close this ticket?' },
    closing:     { ar: 'جاري إغلاق التذكرة...', en: 'Closing the ticket...' },
    closedTitle: { ar: 'تم إغلاق التذكرة', en: 'Ticket closed' },
    closedBy:    { ar: 'أُغلقت بواسطة', en: 'Closed by' },
    owner:       { ar: 'صاحب التذكرة', en: 'Ticket owner' },
    handler:     { ar: 'المسؤول', en: 'Handled by' },
    reason:      { ar: 'السبب', en: 'Reason' },
    panelFooter: { ar: 'لوحة فريق الدعم', en: 'Support team panel' },
    reopened:    { ar: 'تمت إعادة فتح التذكرة بواسطة {u}.', en: 'Ticket reopened by {u}.' },
    deleting:    { ar: 'سيتم حذف هذه التذكرة نهائيًا خلال **5 ثوانٍ**...', en: 'This ticket will be permanently deleted in **5 seconds**...' },
    claimedBy:   { ar: '{u} قام باستلام التذكرة.', en: '{u} claimed this ticket.' },
    unclaimed:   { ar: '{u} ألغى استلام التذكرة.', en: '{u} released this ticket.' },
    alreadyClaimed: { ar: 'التذكرة مستلمة بالفعل بواسطة <@{u}>.', en: 'Already claimed by <@{u}>.' },
    notYours:    { ar: 'التذكرة ليست لك.', en: 'This ticket is not yours.' },
    noTransRoom: { ar: 'لم يتم تحديد روم الـ Transcript، استخدم `/set-ticket-log`.', en: 'No transcript room set. Use `/set-ticket-log`.' },
    transDone:   { ar: 'تم إرسال نسخة المحادثة.', en: 'Transcript sent.' },
    noDm:        { ar: 'تعذر إرسال طلب التقييم لصاحب التذكرة (الخاص مغلق).', en: "Couldn't send the rating request (DMs closed)." },
    rateTitle:   { ar: 'قيّم تجربتك مع الدعم', en: 'Rate your support experience' },
    rateDesc:    { ar: 'تم إغلاق تذكرتك **{t}** في **{g}**.\nمن فضلك قيّم {s} من 1 إلى 5 نجوم.', en: 'Your ticket **{t}** in **{g}** was closed.\nPlease rate {s} from 1 to 5 stars.' },
    team:        { ar: 'فريق الدعم', en: 'the support team' },
    thanks:      { ar: 'شكرًا لتقييمك! ({n}/5)', en: 'Thanks for your rating! ({n}/5)' },
    commentBtn:  { ar: 'إضافة تعليق (اختياري)', en: 'Add a comment (optional)' },
    commentThx:  { ar: 'تم إرسال تعليقك، شكرًا لك.', en: 'Your comment was sent. Thank you.' },
    alreadyRated:{ ar: 'قمت بتقييم هذه التذكرة بالفعل.', en: 'You already rated this ticket.' },
    rateNotYours:{ ar: 'هذا التقييم ليس لك.', en: 'This rating is not yours.' },
    rateExpired: { ar: 'انتهت صلاحية هذا التقييم.', en: 'This rating request has expired.' },
    newRating:   { ar: 'تقييم جديد للدعم', en: 'New support rating' },
    rateLine:    { ar: '{a} قيّم الإداري {s} بـ {stars} ({n}/5)', en: '{a} rated {s} {stars} ({n}/5)' },
    ticket:      { ar: 'التذكرة', en: 'Ticket' },
    comment:     { ar: 'التعليق', en: 'Comment' },
    memberNotFound: { ar: 'لم أجد هذا العضو في السيرفر.', en: 'I could not find that member in the server.' },
    renamed:     { ar: 'تم تغيير اسم التذكرة إلى `{n}`.', en: 'Ticket renamed to `{n}`.' },
    added:       { ar: 'تمت إضافة {u} للتذكرة.', en: '{u} was added to the ticket.' },
    removed:     { ar: 'تمت إزالة {u} من التذكرة.', en: '{u} was removed from the ticket.' },
    error:       { ar: 'حدث خطأ غير متوقع.', en: 'An unexpected error occurred.' },
    ticketId:    { ar: 'رقم التذكرة', en: 'Ticket ID' },
    reviewTitle: { ar: 'تقييم جديد مستلم', en: 'New review received' },
    fTicket:     { ar: 'التذكرة', en: 'Ticket' }, fUser: { ar: 'المستخدم', en: 'User' }, fStaff: { ar: 'مستلم التذكرة', en: 'Ticket handler' }, fRating: { ar: 'التقييم', en: 'Rating' },
    threadName:  { ar: 'خيط التقييم — {t}', en: 'Review thread — {t}' },
    custComment: { ar: 'تعليق صاحب التذكرة', en: 'Ticket owner comment' },
};
const tx = (lang, k, v = {}) => (S[k][lang] || S[k].ar).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

/* ------------------------------ ticket data ------------------------------ */
const KEY = (id) => `TICKET-PANEL_${id}`;
const cleanId = (v) => String(v || '').replace(/\D/g, '');

/** يرجّع بيانات التذكرة حتى لو ضاعت من القاعدة (topic ثم صلاحيات القناة) */
function getTicket(channel) {
    if (!channel || !channel.guild) return null;
    const d = db.get(KEY(channel.id));
    if (d && d.author) return { ...d, author: cleanId(d.author), support: d.Support || null, status: d.status || 'open', claimedBy: d.claimedBy || db.get(`Claimed_${channel.id}`) || null, tid: d.tid || null };
    if (channel.topic && channel.topic.includes('TicketOwner:')) {
        const id = cleanId(channel.topic.split('TicketOwner:')[1].trim().split(/\s+/)[0]);
        if (id) return { author: id, support: null, status: 'open', claimedBy: null, recovered: true };
    }
    const ov = channel.permissionOverwrites?.cache.find(o => o.type === 1 && o.id !== channel.client.user.id);
    if (ov && /^ticket-/i.test(channel.name)) return { author: ov.id, support: null, status: 'open', claimedBy: null, recovered: true };
    return null;
}
const saveTicket = (channelId, patch) => {
    const cur = db.get(KEY(channelId)) || {};
    return db.set(KEY(channelId), { ...cur, ...patch });
};
const isStaff = (member, t) => !!member && (member.permissions.has(PermissionsBitField.Flags.Administrator) || (t?.support && member.roles.cache.has(t.support)));

/* ------------------------------ components ------------------------------ */
function panelRows(t = {}, lang = 'ar') {
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('close').setLabel(lang === 'en' ? 'Close ticket' : 'إغلاق التذكرة').setStyle(ButtonStyle.Danger).setEmoji(E.lock));
    if (t.claimedBy) {
        row.addComponents(
            new ButtonBuilder().setCustomId('claimed_info').setLabel(lang === 'en' ? 'Claimed' : 'مستلمة').setStyle(ButtonStyle.Success).setEmoji(E.success).setDisabled(true),
            new ButtonBuilder().setCustomId('unclaim').setLabel(lang === 'en' ? 'Release' : 'إلغاء الاستلام').setStyle(ButtonStyle.Primary));
    } else {
        row.addComponents(new ButtonBuilder().setCustomId('claim').setLabel(lang === 'en' ? 'Claim' : 'استلام').setStyle(ButtonStyle.Success).setEmoji(E.handshake));
    }
    const o = (label, value, emoji) => new StringSelectMenuOptionBuilder().setLabel(label).setValue(value).setEmoji(emoji);
    const select = new StringSelectMenuBuilder().setCustomId('supportPanel')
        .setPlaceholder(lang === 'en' ? 'Support panel' : 'لوحة تحكم الدعم')
        .addOptions(
            o(lang === 'en' ? 'Rename ticket' : 'تغيير اسم التذكرة', 'renameTicket', E.clipboard),
            o(lang === 'en' ? 'Add member' : 'إضافة عضو للتذكرة', 'addMemberToTicket', E.useradd),
            o(lang === 'en' ? 'Remove member' : 'إزالة عضو من التذكرة', 'removeMemberFromTicket', E.administrator),
            o(lang === 'en' ? 'Refresh panel' : 'إعادة تحميل اللوحة', 'refreshSupportPanel', E.loading));
    return [row, new ActionRowBuilder().addComponents(select)];
}
const closedRow = (lang) => new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('delete').setLabel(lang === 'en' ? 'Delete ticket' : 'حذف التذكرة').setStyle(ButtonStyle.Danger).setEmoji(E.trash),
    new ButtonBuilder().setCustomId('Open').setLabel(lang === 'en' ? 'Reopen ticket' : 'فتح التذكرة').setStyle(ButtonStyle.Success).setEmoji(E.unlock),
    new ButtonBuilder().setCustomId('Tran').setLabel('Transcript').setStyle(ButtonStyle.Secondary).setEmoji(E.transcript));

/* ------------------------------ logging ------------------------------ */
async function logEvent(guild, title, user, t, channel, extra = []) {
    const room = guild.channels.cache.get(db.get(`LogsRoom_${guild.id}`)); if (!room) return;
    const lang = getLang(guild.id);
    const embed = new EmbedBuilder().setColor(0x5865f2).setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() }).setTitle(`${E.ticket} ${title}`)
        .addFields({ name: tx(lang, 'ticket'), value: `${channel.name}${t?.tid ? `\n\`${t.tid}\`` : ''}`, inline: true }, { name: tx(lang, 'owner'), value: t?.author ? `<@${t.author}>` : '-', inline: true }, ...extra)
        .setTimestamp();
    room.send({ embeds: [embed] }).catch(() => {});
}

/* ------------------------------ actions (shared by buttons + commands) ------------------------------ */
async function topReplier(channel, t) {
    const msgs = await channel.messages.fetch({ limit: 100 }).catch(() => null); if (!msgs) return null;
    const count = new Map();
    for (const m of msgs.values()) if (!m.author.bot && m.author.id !== t.author && m.member && isStaff(m.member, t)) count.set(m.author.id, (count.get(m.author.id) || 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

async function closeTicket({ client, guild, channel, user, member, reason }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (t.status === 'closed') return { ok: false, key: 'already' };
    if (user.id !== t.author && !isStaff(member, t)) return { ok: false, key: 'closeDenied' };

    await channel.permissionOverwrites.edit(t.author, { ViewChannel: false }).catch(() => {});
    if (!channel.topic || !channel.topic.includes('TicketOwner:')) await channel.setTopic(`TicketOwner:${t.author}`).catch(() => {});
    const staffId = t.claimedBy || (user.id !== t.author && isStaff(member, t) ? user.id : await topReplier(channel, t));
    const closedAt = Date.now();
    const ticketTid = t.tid || await tid.register(guild.id, channel.id, t.author);
    t.tid = ticketTid;
    await saveTicket(channel.id, { author: t.author, Support: t.support, status: 'closed', closedBy: user.id, closedAt, staffId, tid: ticketTid });

    const embed = new EmbedBuilder().setColor(0xf1c40f).setTitle(`${E.lock} ${tx(lang, 'closedTitle')}`)
        .setDescription(`${tx(lang, 'closedBy')} ${user}${reason ? `\n**${tx(lang, 'reason')}:** ${reason}` : ''}`)
        .addFields({ name: tx(lang, 'owner'), value: `<@${t.author}>`, inline: true }, { name: tx(lang, 'handler'), value: staffId ? `<@${staffId}>` : '-', inline: true }, { name: tx(lang, 'ticketId'), value: `\`${ticketTid}\``, inline: true })
        .setFooter({ text: `${tx(lang, 'panelFooter')} • ${guild.name}`, iconURL: guild.iconURL() || undefined }).setTimestamp();
    const sent = await channel.send({ embeds: [embed], components: [closedRow(lang)] }).catch(() => null);
    await logEvent(guild, tx(lang, 'closedTitle'), user, t, channel, [{ name: tx(lang, 'handler'), value: staffId ? `<@${staffId}>` : '-', inline: true }, ...(reason ? [{ name: tx(lang, 'reason'), value: reason }] : [])]);

    const dm = await sendRatingRequest(client, guild, channel, t, staffId, closedAt);
    if (!dm && sent) channel.send({ content: `${E.warn} ${tx(lang, 'noDm')}` }).catch(() => {});
    return { ok: true, staffId };
}

async function reopenTicket({ guild, channel, user, member }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    if (t.status !== 'closed') return { ok: false, key: 'notClosed' };
    await channel.permissionOverwrites.edit(t.author, { ViewChannel: true, SendMessages: true }).catch(() => {});
    await saveTicket(channel.id, { status: 'open', closedBy: null, closedAt: null });
    await logEvent(guild, lang === 'en' ? 'Ticket reopened' : 'إعادة فتح تذكرة', user, t, channel);
    return { ok: true, text: tx(lang, 'reopened', { u: `${user}` }) };
}

async function transcript({ guild, channel, user, member }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    const room = guild.channels.cache.get(db.get(`TransRoom_${guild.id}`));
    if (!room) return { ok: false, key: 'noTransRoom' };
    const file = await discordTranscripts.createTranscript(channel);
    await room.send({ content: `${E.ticket} **${channel.name}** — <@${t.author}>`, files: [file] });
    await logEvent(guild, 'Transcript', user, t, channel);
    return { ok: true, key: 'transDone' };
}

async function deleteTicket({ guild, channel, user, member }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    // نسخة تلقائية قبل الحذف لو روم الـ transcript متحدد
    const room = guild.channels.cache.get(db.get(`TransRoom_${guild.id}`));
    if (room) { try { await room.send({ content: `${E.ticket} **${channel.name}** — <@${t.author}>`, files: [await discordTranscripts.createTranscript(channel)] }); } catch (e) { console.error('[tickets] auto transcript failed:', e.message); } }
    await logEvent(guild, lang === 'en' ? 'Ticket deleted' : 'حذف تذكرة', user, t, channel);
    if (t.tid) await tid.markDeleted(t.tid);
    await db.delete(KEY(channel.id)); await db.delete(`Claimed_${channel.id}`);
    setTimeout(() => channel.delete().catch(() => {}), 5000);
    return { ok: true, text: `${E.trash} ${tx(lang, 'deleting')}` };
}

async function claimTicket({ guild, channel, user, member }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    if (t.claimedBy && t.claimedBy !== user.id) return { ok: false, key: 'alreadyClaimed', vars: { u: t.claimedBy } };
    await saveTicket(channel.id, { claimedBy: user.id }); await db.set(`Claimed_${channel.id}`, user.id);
    if (t.support) {
        await channel.permissionOverwrites.edit(t.support, { SendMessages: false }).catch(() => {});
        await channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true }).catch(() => {});
    }
    return { ok: true, text: tx(lang, 'claimedBy', { u: `${user}` }), rows: panelRows({ claimedBy: user.id }, lang) };
}

async function unclaimTicket({ guild, channel, user, member }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    if (!t.claimedBy || (t.claimedBy !== user.id && !member.permissions.has(PermissionsBitField.Flags.Administrator))) return { ok: false, key: 'notYours' };
    await saveTicket(channel.id, { claimedBy: null }); await db.delete(`Claimed_${channel.id}`);
    if (t.support) {
        await channel.permissionOverwrites.edit(t.support, { SendMessages: true }).catch(() => {});
        await channel.permissionOverwrites.delete(t.claimedBy).catch(() => {});
    }
    return { ok: true, text: tx(lang, 'unclaimed', { u: `${user}` }), rows: panelRows({}, lang) };
}

async function setMember({ guild, channel, member, user, memberId, add }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    const target = await guild.members.fetch(cleanId(memberId)).catch(() => null);
    if (!target) return { ok: false, key: 'memberNotFound' };
    if (add) await channel.permissionOverwrites.edit(target.id, { ViewChannel: true, SendMessages: true });
    else { if (target.id === t.author) return { ok: false, key: 'closeDenied' }; await channel.permissionOverwrites.edit(target.id, { ViewChannel: false, SendMessages: false }); }
    return { ok: true, text: tx(lang, add ? 'added' : 'removed', { u: `${target}` }) };
}

async function renameTicket({ guild, channel, member, name }) {
    const lang = getLang(guild.id); const t = getTicket(channel);
    if (!t) return { ok: false, key: 'notTicket' };
    if (!isStaff(member, t)) return { ok: false, key: 'staffOnly' };
    const clean = String(name).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 90) || 'ticket';
    await channel.setName(clean);
    return { ok: true, text: tx(lang, 'renamed', { n: clean }) };
}

/* ------------------------------ ratings ------------------------------ */
const starsOf = (n) => E.star.repeat(n);
async function sendRatingRequest(client, guild, channel, t, staffId, closedAt) {
    if (db.get(`RatingsEnabled_${guild.id}`) === false) return true;
    const lang = getLang(guild.id);
    const user = await client.users.fetch(t.author).catch(() => null); if (!user) return false;
    const embed = new EmbedBuilder().setColor(0xfee75c).setTitle(`${E.opinion} ${tx(lang, 'rateTitle')}`)
        .setDescription(tx(lang, 'rateDesc', { t: channel.name, g: guild.name, s: staffId ? `<@${staffId}>` : tx(lang, 'team') }));
    const style = (n) => n <= 2 ? ButtonStyle.Danger : n === 3 ? ButtonStyle.Secondary : ButtonStyle.Success;
    const row = new ActionRowBuilder().addComponents([1, 2, 3, 4, 5].map(n => new ButtonBuilder().setCustomId(`trate:${channel.id}:${n}`).setLabel(String(n)).setEmoji(E.star).setStyle(style(n))));
    try {
        const dm = await user.send({ embeds: [embed], components: [row] });
        await db.set(`pendingRating_${channel.id}`, { guildId: guild.id, authorId: t.author, staffId: staffId || null, channelName: channel.name, tid: t.tid || null, closedAt, rated: false, dmMessageId: dm.id });
        return true;
    } catch { return false; }
}

async function handleRating(client, interaction) {
    const [kind, channelId, n] = interaction.customId.split(':');
    const p = db.get(`pendingRating_${channelId}`);
    const lang = p ? getLang(p.guildId) : 'ar';
    if (!p) return interaction.reply({ content: `${E.warn} ${tx(lang, 'rateExpired')}`, ephemeral: true });
    if (interaction.user.id !== p.authorId) return interaction.reply({ content: `${E.deny} ${tx(lang, 'rateNotYours')}`, ephemeral: true });
    const guild = client.guilds.cache.get(p.guildId);

    if (kind === 'trate') {
        if (p.rated) return interaction.reply({ content: `${E.warn} ${tx(lang, 'alreadyRated')}`, ephemeral: true });
        const stars = Math.min(5, Math.max(1, parseInt(n, 10) || 1));
        const entry = { channelName: p.channelName, channelId, authorId: p.authorId, staffId: p.staffId, stars, comment: null, at: Date.now(), logMessageId: null };
        const room = guild?.channels.cache.get(db.get(`RatingsRoom_${p.guildId}`));
        entry.tid = p.tid || null;
        if (room) {
            const roleId = db.get(`RatingsRole_${p.guildId}`); const staff = p.staffId ? `<@${p.staffId}>` : tx(lang, 'team');
            const mentions = [p.staffId ? `<@${p.staffId}>` : null, roleId ? `<@&${roleId}>` : null].filter(Boolean).join(' ');
            const ui = panel({ accent: 0x57f287, title: `${E.review_mail} ${tx(lang, 'reviewTitle')}${mentions ? ` ${mentions}` : ''}`, blocks: [
                { value: `**${E.ticket} ${tx(lang, 'fTicket')}:**\n\`\`\`${p.tid || p.channelName}\`\`\`` },
                { value: `**${E.user} ${tx(lang, 'fUser')}:** <@${p.authorId}>` },
                { value: `**${E.staff} ${tx(lang, 'fStaff')}:** ${staff}` },
                { value: `**${E.star} ${tx(lang, 'fRating')}:** ${starsOf(stars)} (${stars}/5)` }] });
            const m = await room.send({ ...ui, allowedMentions: { users: p.staffId ? [p.staffId] : [], roles: roleId ? [roleId] : [] } }).catch(() => null);
            entry.logMessageId = m?.id || null;
            if (m) { const th = await m.startThread({ name: tx(lang, 'threadName', { t: p.tid || p.channelName }).slice(0, 100), autoArchiveDuration: 1440 }).catch(() => null); entry.threadId = th?.id || null; }
        }
        const all = db.get(`ratings_${p.guildId}`) || []; all.push(entry); await db.set(`ratings_${p.guildId}`, all);
        await db.set(`pendingRating_${channelId}`, { ...p, rated: true });
        const thanks = new EmbedBuilder().setColor(0x57f287).setTitle(`${E.success} ${tx(lang, 'thanks', { n: stars })}`).setDescription(starsOf(stars));
        const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`trate_c:${channelId}`).setLabel(tx(lang, 'commentBtn')).setStyle(ButtonStyle.Secondary));
        return interaction.update({ embeds: [thanks], components: [row] });
    }
    if (kind === 'trate_c') {
        const modal = new ModalBuilder().setCustomId(`trate_m:${channelId}`).setTitle(tx(lang, 'comment'))
            .addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('c').setLabel(tx(lang, 'comment')).setStyle(TextInputStyle.Paragraph).setMaxLength(500).setRequired(true)));
        return interaction.showModal(modal);
    }
    if (kind === 'trate_m') {
        const comment = interaction.fields.getTextInputValue('c').slice(0, 500);
        const all = db.get(`ratings_${p.guildId}`) || [];
        const e = [...all].reverse().find(x => x.channelId === channelId && x.authorId === p.authorId);
        if (e) {
            e.comment = comment; await db.set(`ratings_${p.guildId}`, all);
            const room = guild?.channels.cache.get(db.get(`RatingsRoom_${p.guildId}`));
            const th = e.threadId && guild ? await guild.channels.fetch(e.threadId).catch(() => null) : null;
            const text = `${E.thread} **${tx(lang, 'custComment')}:**\n> ${comment.replace(/\n/g, '\n> ')}`;
            if (th) await th.send({ content: text, allowedMentions: { parse: [] } }).catch(() => {});
            else if (room && e.logMessageId) { const msg = await room.messages.fetch(e.logMessageId).catch(() => null); if (msg) await msg.reply({ content: text, allowedMentions: { parse: [] } }).catch(() => {}); }
        }
        return interaction.update({ components: [] }).then(() => interaction.followUp({ content: `${E.success} ${tx(lang, 'commentThx')}` })).catch(() => {});
    }
}

/* ------------------------------ interaction wiring ------------------------------ */
const reply = (i, text, extra = {}) => (i.replied || i.deferred) ? i.followUp({ content: text, ephemeral: true, ...extra }) : i.reply({ content: text, ephemeral: true, ...extra });
const failText = (lang, r) => `${E.error} ${tx(lang, r.key, r.vars)}`;

function mount(client) {
    client.on(Events.InteractionCreate, async (i) => {
        try {
            // التقييم في الخاص (مفيش guild)
            if ((i.isButton() && /^trate(_c)?:/.test(i.customId)) || (i.isModalSubmit() && i.customId.startsWith('trate_m:'))) return handleRating(client, i);
            if (!i.guild) return;
            const lang = getLang(i.guild.id);
            const base = { client, guild: i.guild, channel: i.channel, user: i.user, member: i.member };

            if (i.isButton()) {
                switch (i.customId) {
                    case 'close': {
                        const row = new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setCustomId('Yes11').setLabel(lang === 'en' ? 'Confirm close' : 'تأكيد الإغلاق').setStyle(ButtonStyle.Danger).setEmoji(E.lock),
                            new ButtonBuilder().setCustomId('No11').setLabel(lang === 'en' ? 'Cancel' : 'إلغاء').setStyle(ButtonStyle.Secondary));
                        return i.reply({ content: `${E.warn} ${tx(lang, 'confirm')}`, components: [row], ephemeral: true });
                    }
                    case 'No11': return i.update({ content: '-', components: [] }).then(() => i.deleteReply()).catch(() => {});
                    case 'Yes11': {
                        await i.update({ content: `${E.loading} ${tx(lang, 'closing')}`, components: [] });
                        const r = await closeTicket(base);
                        return i.editReply({ content: r.ok ? `${E.success} ${tx(lang, 'closedTitle')}` : failText(lang, r) });
                    }
                    case 'Open': {
                        const r = await reopenTicket(base); if (!r.ok) return reply(i, failText(lang, r));
                        return i.update({ embeds: [new EmbedBuilder().setColor(0x57f287).setDescription(`${E.unlock} ${r.text}`)], components: [] });
                    }
                    case 'delete': {
                        const r = await deleteTicket(base); if (!r.ok) return reply(i, failText(lang, r));
                        return i.reply({ content: r.text });
                    }
                    case 'Tran': {
                        await i.deferReply({ ephemeral: true });
                        const r = await transcript(base);
                        return i.editReply({ content: r.ok ? `${E.success} ${tx(lang, r.key)}` : failText(lang, r) });
                    }
                    case 'claim': case 'unclaim': {
                        const r = await (i.customId === 'claim' ? claimTicket(base) : unclaimTicket(base)); if (!r.ok) return reply(i, failText(lang, r));
                        await i.update({ components: r.rows });
                        return i.channel.send({ embeds: [new EmbedBuilder().setColor(0x5865f2).setDescription(r.text)] });
                    }
                }
            }

            if (i.isStringSelectMenu() && i.customId === 'supportPanel') {
                const t = getTicket(i.channel);
                if (!t) return reply(i, failText(lang, { key: 'notTicket' }));
                if (!isStaff(i.member, t)) return reply(i, failText(lang, { key: 'staffOnly' }));
                const v = i.values[0];
                if (v === 'refreshSupportPanel') return i.update({ components: panelRows(t, lang) });
                const modal = (id, title, label) => new ModalBuilder().setCustomId(id).setTitle(title)
                    .addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v').setLabel(label).setStyle(TextInputStyle.Short).setRequired(true)));
                if (v === 'renameTicket') return i.showModal(modal('renameTicketSubmitModal', lang === 'en' ? 'Rename ticket' : 'تغيير اسم التذكرة', lang === 'en' ? 'New name' : 'الاسم الجديد'));
                if (v === 'addMemberToTicket') return i.showModal(modal('addMemberToTicketSubmitModal', lang === 'en' ? 'Add member' : 'إضافة عضو', lang === 'en' ? 'Member ID or mention' : 'آيدي العضو أو المنشن'));
                if (v === 'removeMemberFromTicket') return i.showModal(modal('removeMemberFromTicketSubmitModal', lang === 'en' ? 'Remove member' : 'إزالة عضو', lang === 'en' ? 'Member ID or mention' : 'آيدي العضو أو المنشن'));
            }

            if (i.isModalSubmit()) {
                const val = () => i.fields.getTextInputValue('v');
                let r;
                if (i.customId === 'renameTicketSubmitModal') r = await renameTicket({ ...base, name: val() });
                else if (i.customId === 'addMemberToTicketSubmitModal') r = await setMember({ ...base, memberId: val(), add: true });
                else if (i.customId === 'removeMemberFromTicketSubmitModal') r = await setMember({ ...base, memberId: val(), add: false });
                else return;
                return r.ok ? i.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setDescription(`${E.success} ${r.text}`)] }) : reply(i, failText(lang, r));
            }
        } catch (err) {
            console.error('🔴 | tickets error:', err);
            try { if (i.isRepliable()) await reply(i, `${E.error} ${tx(i.guild ? getLang(i.guild.id) : 'ar', 'error')}`); } catch {}
        }
    });
}

/* ------------------------------ stats helper (for the `ratings` command) ------------------------------ */
function staffStats(guildId, staffId) {
    const list = (db.get(`ratings_${guildId}`) || []).filter(r => !staffId || r.staffId === staffId);
    const count = list.length; const avg = count ? list.reduce((s, r) => s + r.stars, 0) / count : 0;
    const dist = [1, 2, 3, 4, 5].map(n => list.filter(r => r.stars === n).length);
    return { count, avg, dist, list };
}

module.exports = { mount, getTicket, isStaff, panelRows, closeTicket, reopenTicket, deleteTicket, transcript, claimTicket, unclaimTicket, setMember, renameTicket, staffStats, tx, S, db };
