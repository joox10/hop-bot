const { Database } = require('../../db'); const { panel } = require('../../core/ui'); const E = require('../../config/emojis'); const Logger = require('../../core/logger');
const { textChannel, onOff, room } = require('./_util');
const db = new Database('/Json-db/Bots/protectDB.json');
const status = { name: 'status', type: 'string', required: true, description: { ar: 'تشغيل أو إيقاف', en: 'Turn on or off' }, choices: onOff };
const limit = (what) => ({ name: 'limit', type: 'integer', required: true, min: 1, max: 50, description: { ar: `الحد الأقصى المسموح لكل إداري (${what}) قبل سحب صلاحياته`, en: `Max allowed per staff member (${what}) before their permissions are removed` } });
const SYS = { ban: ['الحماية من الباند', 'ban_status_', 'ban_limit_', 'ban_users_'], roles: ['الحماية من حذف الرتب', 'antideleteroles_status_', 'antideleteroles_limit_', 'rolesdelete_users_'], rooms: ['الحماية من حذف الرومات', 'antideleterooms_status_', 'antideleterooms_limit_', 'roomsdelete_users_'] };
module.exports = {
    name: 'protection', aliases: ['حماية'], discordPermissions: ['Administrator'], botPermissions: ['ViewAuditLog'],
    description: { ar: 'حماية السيرفر: حد أقصى للحظر وحذف الرتب والرومات لكل إداري، ومنع البوتات، وروم لوج الحماية', en: 'Server protection: per-staff limits on bans and role/channel deletion, bot blocking, and a protection log' },
    subcommands: [
        { name: 'status', description: { ar: 'عرض حالة كل أنظمة الحماية', en: 'Show the state of every protection system' }, options: [] },
        { name: 'ban', description: { ar: 'الحماية من الباند: حد أقصى لعدد الحظر لكل إداري', en: 'Ban protection: a ban limit per staff member' }, options: [status, limit('حظر')] },
        { name: 'bots', description: { ar: 'الحماية من البوتات: طرد أي بوت يدخل السيرفر', en: 'Bot protection: kick any bot that joins' }, options: [status] },
        { name: 'roles', description: { ar: 'الحماية من حذف الرتب: حد أقصى لكل إداري', en: 'Role-deletion protection: a limit per staff member' }, options: [status, limit('حذف رتب')] },
        { name: 'rooms', description: { ar: 'الحماية من حذف الرومات: حد أقصى لكل إداري', en: 'Channel-deletion protection: a limit per staff member' }, options: [status, limit('حذف رومات')] },
        { name: 'logs', description: { ar: 'تحديد روم لوج الحماية', en: 'Set the protection log channel' }, options: [room('روم اللوج', 'The log channel')] },
    ],
    async run(ctx) {
        const g = ctx.guild.id; const NOTE = ctx.t({ ar: 'تأكد من أن رتبة البوت أعلى من رتب الإداريين.', en: "Make sure the bot's role is above the staff roles." });
        if (ctx.sub === 'logs') {
            const ch = ctx.getChannel('room'); if (!textChannel(ch)) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
            await Logger.setRoom(g, 'protect', ch.id); await Logger.setEnabled(g, 'protect', true); return ctx.ok(ctx.t({ ar: `روم لوج الحماية: ${ch}`, en: `Protection log: ${ch}` }));
        }
        if (ctx.sub === 'bots') { await db.set(`antibots_status_${g}`, ctx.getString('status')); return ctx.ok(`${ctx.t({ ar: 'الحماية من البوتات', en: 'Bot protection' })}: ${ctx.getString('status') === 'on' ? E.online : E.offline}\n${NOTE}`); }
        if (SYS[ctx.sub]) {
            const [name, kS, kL, kU] = SYS[ctx.sub]; const st = ctx.getString('status'); const lim = ctx.getInteger('limit');
            await db.set(`${kS}${g}`, st); await db.set(`${kL}${g}`, lim); await db.set(`${kU}${g}`, []);
            return ctx.ok(`${name}: ${st === 'on' ? E.online : E.offline} — ${lim}\n${NOTE}`);
        }
        const st = (k) => (db.get(`${k}${g}`) === 'on' ? E.online : E.offline); const lim = (k) => db.get(`${k}${g}`) ?? '—'; const lr = Logger.roomOf(g, 'protect');
        return ctx.reply(panel({ title: `${E.shieldids} ${ctx.t({ ar: 'حالة أنظمة الحماية', en: 'Protection status' })}`, accent: 0x5865f2, body:
            `${st('ban_status_')} **الحماية من الباند** — الحد: ${lim('ban_limit_')}\n${st('antibots_status_')} **الحماية من البوتات**\n${st('antideleteroles_status_')} **الحماية من حذف الرتب** — الحد: ${lim('antideleteroles_limit_')}\n${st('antideleterooms_status_')} **الحماية من حذف الرومات** — الحد: ${lim('antideleterooms_limit_')}\n\n${E.log} **لوج الحماية:** ${lr ? `<#${lr}>` : 'غير محدد'}` }));
    },
};
