const E = require('../../config/emojis');
const perms = require('../../core/permissions');
const { getPerms } = require('../../core/store');
const { commands } = require('../../core/commands');
const PROTECTED = ['settings'];   // ممنوع تتعطل عشان ما يحصلش قفل على الإدارة

module.exports = {
    name: 'perms',
    description: { ar: 'تحديد الرتب المسموح لها باستخدام كل أمر', en: 'Control which roles can use each command' },
    aliases: ['صلاحيات'],
    discordPermissions: ['Administrator'],
    options: [
        { name: 'action', type: 'string', required: true, description: { ar: 'العملية', en: 'Action' },
          choices: [
            { name: { ar: 'سماح لرتبة', en: 'allow' }, value: 'allow' }, { name: { ar: 'منع رتبة', en: 'deny' }, value: 'deny' },
            { name: { ar: 'تفعيل', en: 'enable' }, value: 'enable' }, { name: { ar: 'تعطيل', en: 'disable' }, value: 'disable' },
            { name: { ar: 'إعادة ضبط', en: 'clear' }, value: 'clear' }, { name: { ar: 'عرض', en: 'list' }, value: 'list' }] },
        { name: 'command', type: 'string', description: { ar: 'اسم الأمر (مثال: ban)', en: 'Command name (e.g. ban)' } },
        { name: 'role', type: 'role', description: { ar: 'الرتبة', en: 'Role' } },
    ],
    async run(ctx) {
        const g = ctx.guild.id; const action = ctx.getString('action');
        const name = String(ctx.getString('command') || '').toLowerCase();
        const cmd = commands.get(name);
        if (action === 'list') {
            const all = getPerms(g); const keys = cmd ? [cmd.name] : Object.keys(all);
            if (!keys.length) return ctx.reply(ctx.t({ ar: 'كل الأوامر على الإعدادات الافتراضية.', en: 'All commands use default permissions.' }));
            return ctx.reply(keys.map(k => { const c = all[k] || {}; return `**${k}** — ${c.enabled === false ? E.offline : E.online}  ${E.success} ${(c.allow || []).map(r => `<@&${r}>`).join(' ') || '-'}  ${E.blocked} ${(c.deny || []).map(r => `<@&${r}>`).join(' ') || '-'}`; }).join('\n'));
        }
        if (!cmd) return ctx.warn(ctx.t({ ar: 'اكتب اسم أمر صحيح، مثال: `ban`.', en: 'Provide a valid command name, e.g. `ban`.' }));
        const role = ctx.getRole('role');
        if ((action === 'allow' || action === 'deny') && !role) return ctx.warn(ctx.t({ ar: 'حدد الرتبة.', en: 'Specify a role.' }));
        if (action === 'disable' && PROTECTED.includes(cmd.name)) return ctx.warn(ctx.t({ ar: 'لا يمكن تعطيل أوامر الإدارة.', en: "Management commands can't be disabled." }));

        await perms.update(g, cmd.name, (c) => {
            c.allow = c.allow || []; c.deny = c.deny || [];
            if (action === 'allow') { c.allow = [...new Set([...c.allow, role.id])]; c.deny = c.deny.filter(r => r !== role.id); }
            if (action === 'deny') { c.deny = [...new Set([...c.deny, role.id])]; c.allow = c.allow.filter(r => r !== role.id); }
            if (action === 'enable') c.enabled = true;
            if (action === 'disable') c.enabled = false;
            if (action === 'clear') { if (role) { c.allow = c.allow.filter(r => r !== role.id); c.deny = c.deny.filter(r => r !== role.id); } else { c.allow = []; c.deny = []; c.enabled = true; } }
        });
        return ctx.ok(ctx.t({ ar: `تم تحديث صلاحيات الأمر **${cmd.name}**.`, en: `Permissions for **${cmd.name}** updated.` }));
    },
};
