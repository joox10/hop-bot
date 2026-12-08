const { PermissionsBitField: P } = require('discord.js'); const { Database } = require('../../db'); const E = require('../../config/emojis');
const db = new Database('/Json-db/Bots/autoroleDB.json');
const type = { name: 'type', type: 'string', required: true, description: { ar: 'لمن تُعطى الرتبة', en: 'Who gets the role' }, choices: [{ name: { ar: 'الأعضاء', en: 'members' }, value: 'member' }, { name: { ar: 'البوتات', en: 'bots' }, value: 'bot' }] };
module.exports = {
    name: 'autorole', aliases: ['رتبة-تلقائية'], discordPermissions: ['ManageRoles'], botPermissions: ['ManageRoles'],
    description: { ar: 'الرتب التلقائية: رتبة تُعطى تلقائيًا لكل عضو أو بوت يدخل السيرفر', en: 'Auto roles: a role given automatically to every member or bot that joins' },
    subcommands: [
        { name: 'set', description: { ar: 'تحديد الرتبة التلقائية للأعضاء أو للبوتات', en: 'Set the auto role for members or bots' }, options: [type, { name: 'role', type: 'role', required: true, description: { ar: 'الرتبة', en: 'The role' } }] },
        { name: 'remove', description: { ar: 'إزالة الرتبة التلقائية للأعضاء أو للبوتات', en: 'Remove the auto role for members or bots' }, options: [type] },
        { name: 'list', description: { ar: 'عرض الرتب التلقائية المفعّلة', en: 'Show the active auto roles' }, options: [] },
    ],
    async run(ctx) {
        const g = ctx.guild.id; const key = (t) => `${t}Role_${g}`;
        if (ctx.sub === 'set') {
            const role = ctx.getRole('role'); const t = ctx.getString('type');
            if (!role || role.id === g || role.managed) return ctx.warn(ctx.t({ ar: 'لا يمكن استخدام هذه الرتبة.', en: "That role can't be used." }));
            if (role.position >= ctx.guild.members.me.roles.highest.position) return ctx.fail(ctx.t({ ar: 'هذه الرتبة أعلى من رتبة البوت، ارفع رتبة البوت أولًا.', en: 'That role is above mine — move my role higher first.' }));
            if (ctx.user.id !== ctx.guild.ownerId && role.position >= ctx.member.roles.highest.position) return ctx.deny(ctx.t({ ar: 'هذه الرتبة أعلى من رتبتك أو مساوية لها.', en: 'That role is equal to or above yours.' }));
            await db.set(key(t), role.id); return ctx.ok(ctx.t({ ar: `رتبة ${t === 'member' ? 'الأعضاء' : 'البوتات'} التلقائية: ${role}`, en: `Auto role for ${t === 'member' ? 'members' : 'bots'}: ${role}` }), { allowedMentions: { parse: [] } });
        }
        if (ctx.sub === 'remove') { const t = ctx.getString('type'); if (!db.has(key(t))) return ctx.warn(ctx.t({ ar: 'لا توجد رتبة تلقائية محددة لهذا النوع.', en: 'No auto role is set for that type.' })); await db.delete(key(t)); return ctx.ok(ctx.t({ ar: 'تمت إزالة الرتبة التلقائية.', en: 'Auto role removed.' })); }
        const show = (t) => { const id = db.get(key(t)); const r = id && ctx.guild.roles.cache.get(id); return r ? `${r} (\`${r.id}\`)` : (id ? ctx.t({ ar: 'محذوفة', en: 'deleted' }) : ctx.t({ ar: 'غير محددة', en: 'not set' })); };
        return ctx.reply({ content: `${E.robot} **${ctx.t({ ar: 'الرتب التلقائية', en: 'Auto roles' })}**\n${ctx.t({ ar: 'الأعضاء', en: 'Members' })}: ${show('member')}\n${ctx.t({ ar: 'البوتات', en: 'Bots' })}: ${show('bot')}`, allowedMentions: { parse: [] } });
    },
};
