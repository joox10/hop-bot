/**
 * نظام اللوج الموحد
 * ------------------------------------------------------------
 * - 21 نوع حدث، وكل نوع له روم خاص (أو روم افتراضي واحد للكل) وتقدر توقف أي نوع.
 * - بيعرف مين نفّذ الإجراء (من Audit Log) في الباند / الطرد / الرتب / الرومات / النك نيم / التايم أوت.
 * - الإعدادات (نفس مفاتيح النظام القديم عشان بياناتك تفضل شغالة):
 *     log_<type>_<guild>     = روم النوع
 *     log_default_<guild>    = الروم الافتراضي
 *     logoff_<type>_<guild>  = true لو النوع متوقف
 */
const { Events, AuditLogEvent, EmbedBuilder, PermissionsBitField } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const { getLang } = require('./store');
const db = new Database('/Json-db/Bots/logsDB.json');

// id → [اسم عربي, اسم إنجليزي, لون]
const GREEN = 0x57f287, RED = 0xed4245, BLUE = 0x5865f2, YELLOW = 0xfee75c, ORANGE = 0xe67e22, GRAY = 0x99aab5;
const TYPES = {
    messagedelete: ['حذف رسالة', 'Message deleted', RED],
    messageupdate: ['تعديل رسالة', 'Message edited', BLUE],
    messagebulk:   ['حذف رسائل جماعي', 'Bulk delete', RED],
    memberadd:     ['انضمام عضو', 'Member joined', GREEN],
    memberleave:   ['خروج عضو', 'Member left', GRAY],
    botadd:        ['إضافة بوت', 'Bot added', ORANGE],
    nickname:      ['تغيير النك نيم', 'Nickname changed', BLUE],
    rolegive:      ['إعطاء رتبة', 'Role given', GREEN],
    roleremove:    ['سحب رتبة', 'Role removed', ORANGE],
    rolecreate:    ['إنشاء رتبة', 'Role created', GREEN],
    roledelete:    ['حذف رتبة', 'Role deleted', RED],
    channelcreate: ['إنشاء روم', 'Channel created', GREEN],
    channeldelete: ['حذف روم', 'Channel deleted', RED],
    channelupdate: ['تعديل روم', 'Channel updated', BLUE],
    banadd:        ['حظر عضو', 'Member banned', RED],
    unban:         ['فك حظر', 'Member unbanned', GREEN],
    kickadd:       ['طرد عضو', 'Member kicked', ORANGE],
    timeout:       ['تايم أوت', 'Timeout', ORANGE],
    voice:         ['الرومات الصوتية', 'Voice activity', GRAY],
    warn:          ['التحذيرات', 'Warnings', YELLOW],
    modaction:     ['أوامر الإدارة', 'Moderation actions', BLUE],
    protect:       ['حماية السيرفر', 'Server protection', RED],
};
const LEGACY_ALIAS = { unban: 'bandelete' };           // مفتاح قديم لنفس الحدث
const protectDB = new Database('/Json-db/Bots/protectDB.json');   // مفتاح لوج الحماية القديم (protection logs) لسه مدعوم
const roomOf = (guildId, type) => db.get(`log_${type}_${guildId}`) || (type === 'protect' && protectDB.get(`protectLog_room_${guildId}`)) || (LEGACY_ALIAS[type] && db.get(`log_${LEGACY_ALIAS[type]}_${guildId}`)) || db.get(`log_default_${guildId}`) || null;
const isOff = (guildId, type) => db.get(`logoff_${type}_${guildId}`) === true;
const T = (guild, type) => TYPES[type][getLang(guild.id) === 'en' ? 1 : 0];
const L = (guild, ar, en) => (getLang(guild.id) === 'en' ? en : ar);

async function send(guild, type, embed, skipChannelId) {
    if (!guild || isOff(guild.id, type)) return;
    const id = roomOf(guild.id, type); if (!id || id === skipChannelId) return;
    const ch = guild.channels.cache.get(id); if (!ch || !ch.isTextBased()) return;
    ch.send({ embeds: [embed], allowedMentions: { parse: [] } }).catch(() => {});
}
function build(guild, type, { desc, fields = [], user, footer }) {
    const e = new EmbedBuilder().setColor(TYPES[type][2]).setTitle(`${E.log} ${T(guild, type)}`).setTimestamp();
    if (desc) e.setDescription(String(desc).slice(0, 3500));
    if (fields.length) e.addFields(fields.filter(f => f.value).map(f => ({ name: f.name, value: String(f.value).slice(0, 1000) || '-', inline: f.inline ?? true })));
    if (user) e.setAuthor({ name: user.tag || user.username, iconURL: user.displayAvatarURL?.() });
    if (footer) e.setFooter({ text: footer });
    return e;
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
/** آخر إجراء مطابق في الـ Audit Log (بيحاول مرتين عشان التأخير) */
async function audit(guild, type, targetId, maxAge = 15000) {
    if (!guild.members.me?.permissions.has(PermissionsBitField.Flags.ViewAuditLog)) return null;
    for (let i = 0; i < 2; i++) {
        if (i) await sleep(900);
        try {
            const logs = await guild.fetchAuditLogs({ type, limit: 8 });
            const e = logs.entries.find(x => (!targetId || x.targetId === targetId) && Date.now() - x.createdTimestamp < maxAge);
            if (e) return e;
        } catch { return null; }
    }
    return null;
}
const who = (entry) => entry?.executor ? `${entry.executor} (\`${entry.executor.id}\`)` : '-';
const u = (user) => user ? `${user} (\`${user.id}\`)` : '-';

/* ------------------------------ listeners ------------------------------ */
function mount(client) {
    const on = (ev, fn) => client.on(ev, async (...a) => { try { await fn(...a); } catch (e) { console.error(`[logger] ${ev}:`, e.message); } });

    on(Events.MessageDelete, async (m) => {
        if (!m.guild || m.author?.id === client.user.id) return;
        const g = m.guild; const att = [...(m.attachments?.values() || [])].map(a => a.url).join('\n');
        await send(g, 'messagedelete', build(g, 'messagedelete', {
            user: m.author || undefined,
            desc: m.partial || !m.content ? L(g, '*(المحتوى غير متاح)*', '*(content unavailable)*') : m.content,
            fields: [{ name: L(g, 'الروم', 'Channel'), value: `${m.channel}` }, { name: L(g, 'الكاتب', 'Author'), value: m.author ? u(m.author) : '-' }, { name: L(g, 'مرفقات', 'Attachments'), value: att, inline: false }],
            footer: `ID: ${m.id}`,
        }), m.channelId);
    });

    on(Events.MessageUpdate, async (o, n) => {
        if (!n.guild || n.author?.bot || o.partial || o.content == null || o.content === n.content) return;
        const g = n.guild;
        await send(g, 'messageupdate', build(g, 'messageupdate', {
            user: n.author,
            fields: [{ name: L(g, 'قبل', 'Before'), value: o.content || '-', inline: false }, { name: L(g, 'بعد', 'After'), value: n.content || '-', inline: false },
                { name: L(g, 'الروم', 'Channel'), value: `${n.channel}` }, { name: L(g, 'الرسالة', 'Message'), value: `[${L(g, 'اذهب للرسالة', 'Jump')}](${n.url})` }],
            footer: `ID: ${n.id}`,
        }), n.channelId);
    });

    on(Events.MessageBulkDelete, async (msgs, ch) => {
        const g = ch.guild; if (!g) return;
        await send(g, 'messagebulk', build(g, 'messagebulk', { desc: L(g, `تم حذف **${msgs.size}** رسالة في ${ch}`, `**${msgs.size}** messages deleted in ${ch}`) }), ch.id);
    });

    on(Events.GuildMemberAdd, async (m) => {
        const g = m.guild;
        if (m.user.bot) {
            const a = await audit(g, AuditLogEvent.BotAdd, m.id);
            return send(g, 'botadd', build(g, 'botadd', { user: m.user, fields: [{ name: L(g, 'البوت', 'Bot'), value: u(m.user) }, { name: L(g, 'أضافه', 'Added by'), value: who(a) }] }));
        }
        await send(g, 'memberadd', build(g, 'memberadd', { user: m.user, fields: [
            { name: L(g, 'العضو', 'Member'), value: u(m.user) },
            { name: L(g, 'عمر الحساب', 'Account age'), value: `<t:${Math.floor(m.user.createdTimestamp / 1000)}:R>` },
            { name: L(g, 'عدد الأعضاء', 'Members'), value: String(g.memberCount) }] }));
    });

    on(Events.GuildMemberRemove, async (m) => {
        const g = m.guild;
        const kick = await audit(g, AuditLogEvent.MemberKick, m.id, 10000);
        if (kick) return send(g, 'kickadd', build(g, 'kickadd', { user: m.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(m.user) }, { name: L(g, 'بواسطة', 'By'), value: who(kick) }, { name: L(g, 'السبب', 'Reason'), value: kick.reason || '-', inline: false }] }));
        if (await audit(g, AuditLogEvent.MemberBanAdd, m.id, 10000)) return;      // الباند له لوج خاص
        await send(g, 'memberleave', build(g, 'memberleave', { user: m.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(m.user) },
            { name: L(g, 'انضم', 'Joined'), value: m.joinedTimestamp ? `<t:${Math.floor(m.joinedTimestamp / 1000)}:R>` : '-' }] }));
    });

    on(Events.GuildMemberUpdate, async (o, n) => {
        if (o.partial) return; const g = n.guild;
        if (o.nickname !== n.nickname) {
            const a = await audit(g, AuditLogEvent.MemberUpdate, n.id, 8000);
            await send(g, 'nickname', build(g, 'nickname', { user: n.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(n.user) }, { name: L(g, 'قبل', 'Before'), value: o.nickname || '-' }, { name: L(g, 'بعد', 'After'), value: n.nickname || '-' }, { name: L(g, 'بواسطة', 'By'), value: who(a) }] }));
        }
        const added = n.roles.cache.filter(r => !o.roles.cache.has(r.id)), removed = o.roles.cache.filter(r => !n.roles.cache.has(r.id));
        if (added.size || removed.size) {
            const a = await audit(g, AuditLogEvent.MemberRoleUpdate, n.id, 8000);
            if (added.size) await send(g, 'rolegive', build(g, 'rolegive', { user: n.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(n.user) }, { name: L(g, 'الرتب', 'Roles'), value: added.map(r => `${r}`).join(' ') }, { name: L(g, 'بواسطة', 'By'), value: who(a) }] }));
            if (removed.size) await send(g, 'roleremove', build(g, 'roleremove', { user: n.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(n.user) }, { name: L(g, 'الرتب', 'Roles'), value: removed.map(r => `${r}`).join(' ') }, { name: L(g, 'بواسطة', 'By'), value: who(a) }] }));
        }
        if (o.communicationDisabledUntilTimestamp !== n.communicationDisabledUntilTimestamp) {
            const a = await audit(g, AuditLogEvent.MemberUpdate, n.id, 8000); const until = n.communicationDisabledUntilTimestamp;
            await send(g, 'timeout', build(g, 'timeout', { user: n.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(n.user) },
                { name: L(g, 'الحالة', 'Status'), value: until && until > Date.now() ? L(g, `حتى <t:${Math.floor(until / 1000)}:R>`, `until <t:${Math.floor(until / 1000)}:R>`) : L(g, 'تم إلغاؤه', 'removed') }, { name: L(g, 'بواسطة', 'By'), value: who(a) }] }));
        }
    });

    on(Events.GuildBanAdd, async (b) => {
        const g = b.guild; const a = await audit(g, AuditLogEvent.MemberBanAdd, b.user.id, 10000);
        await send(g, 'banadd', build(g, 'banadd', { user: b.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(b.user) }, { name: L(g, 'بواسطة', 'By'), value: who(a) }, { name: L(g, 'السبب', 'Reason'), value: a?.reason || b.reason || '-', inline: false }] }));
    });
    on(Events.GuildBanRemove, async (b) => {
        const g = b.guild; const a = await audit(g, AuditLogEvent.MemberBanRemove, b.user.id, 10000);
        await send(g, 'unban', build(g, 'unban', { user: b.user, fields: [{ name: L(g, 'العضو', 'Member'), value: u(b.user) }, { name: L(g, 'بواسطة', 'By'), value: who(a) }, { name: L(g, 'السبب', 'Reason'), value: a?.reason || '-', inline: false }] }));
    });

    on(Events.GuildRoleCreate, async (r) => { const a = await audit(r.guild, AuditLogEvent.RoleCreate, r.id, 8000);
        await send(r.guild, 'rolecreate', build(r.guild, 'rolecreate', { fields: [{ name: L(r.guild, 'الرتبة', 'Role'), value: `${r} (\`${r.id}\`)` }, { name: L(r.guild, 'بواسطة', 'By'), value: who(a) }] })); });
    on(Events.GuildRoleDelete, async (r) => { const a = await audit(r.guild, AuditLogEvent.RoleDelete, r.id, 8000);
        await send(r.guild, 'roledelete', build(r.guild, 'roledelete', { fields: [{ name: L(r.guild, 'الرتبة', 'Role'), value: `${r.name} (\`${r.id}\`)` }, { name: L(r.guild, 'بواسطة', 'By'), value: who(a) }] })); });

    on(Events.ChannelCreate, async (c) => { if (!c.guild) return; const a = await audit(c.guild, AuditLogEvent.ChannelCreate, c.id, 8000);
        await send(c.guild, 'channelcreate', build(c.guild, 'channelcreate', { fields: [{ name: L(c.guild, 'الروم', 'Channel'), value: `${c} (\`${c.id}\`)` }, { name: L(c.guild, 'بواسطة', 'By'), value: who(a) }] })); });
    on(Events.ChannelDelete, async (c) => { if (!c.guild) return; const a = await audit(c.guild, AuditLogEvent.ChannelDelete, c.id, 8000);
        await send(c.guild, 'channeldelete', build(c.guild, 'channeldelete', { fields: [{ name: L(c.guild, 'الروم', 'Channel'), value: `#${c.name} (\`${c.id}\`)` }, { name: L(c.guild, 'بواسطة', 'By'), value: who(a) }] })); });
    on(Events.ChannelUpdate, async (o, n) => {
        if (!n.guild) return; const g = n.guild; const diffs = [];
        const cmp = (k, ar, en) => { if (o[k] !== n[k]) diffs.push({ name: L(g, ar, en), value: `${o[k] ?? '-'} ➜ ${n[k] ?? '-'}`, inline: false }); };
        cmp('name', 'الاسم', 'Name'); cmp('topic', 'الوصف', 'Topic'); cmp('nsfw', 'NSFW', 'NSFW'); cmp('parentId', 'الكاتيجوري', 'Category');
        cmp('rateLimitPerUser', 'السلو مود', 'Slowmode'); cmp('bitrate', 'البتريت', 'Bitrate'); cmp('userLimit', 'حد الأعضاء', 'User limit');
        if (!diffs.length) return;
        const a = await audit(g, AuditLogEvent.ChannelUpdate, n.id, 8000);
        await send(g, 'channelupdate', build(g, 'channelupdate', { fields: [{ name: L(g, 'الروم', 'Channel'), value: `${n} (\`${n.id}\`)` }, ...diffs, { name: L(g, 'بواسطة', 'By'), value: who(a) }] }));
    });

    on(Events.VoiceStateUpdate, async (o, n) => {
        const g = n.guild; if (o.channelId === n.channelId || !n.member) return;
        const text = !o.channelId ? L(g, `دخل ${n.channel}`, `joined ${n.channel}`) : !n.channelId ? L(g, `خرج من ${o.channel}`, `left ${o.channel}`) : L(g, `انتقل من ${o.channel} إلى ${n.channel}`, `moved from ${o.channel} to ${n.channel}`);
        await send(g, 'voice', build(g, 'voice', { user: n.member.user, desc: `${n.member} ${text}` }));
    });

    // أحداث الأوامر (تحذيرات + أوامر الإدارة). الباند/الطرد/فك الباند بتتسجل من الـ Audit Log مباشرة فمبنكررش.
    client.on('hopAction', async (a) => {
        try {
            const g = a.guild; if (!g || ['ban', 'kick', 'unban'].includes(a.action)) return;
            const type = ['warn', 'unwarn', 'clearwarns'].includes(a.action) ? 'warn' : 'modaction';
            await send(g, type, build(g, type, { user: a.moderator, fields: [
                { name: L(g, 'الإجراء', 'Action'), value: a.action }, { name: L(g, 'المنفّذ', 'Moderator'), value: u(a.moderator) },
                ...(a.target ? [{ name: L(g, 'الهدف', 'Target'), value: u(a.target) }] : []), ...(a.reason ? [{ name: L(g, 'السبب', 'Reason'), value: a.reason, inline: false }] : []),
                ...(a.extra ? [{ name: L(g, 'تفاصيل', 'Details'), value: a.extra, inline: false }] : [])] }));
        } catch (e) { console.error('[logger] hopAction:', e.message); }
    });
}

const setRoom = (guildId, type, channelId) => db.set(`log_${type}_${guildId}`, channelId);
const setDefault = (guildId, channelId) => db.set(`log_default_${guildId}`, channelId);
const setEnabled = (guildId, type, on) => on ? db.delete(`logoff_${type}_${guildId}`) : db.set(`logoff_${type}_${guildId}`, true);

module.exports = { mount, TYPES, roomOf, isOff, setRoom, setDefault, setEnabled, send, build, db };
