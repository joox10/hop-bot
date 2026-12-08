const triggers = require('../../core/triggers');
const { commands } = require('../../core/commands');
const find = (name) => { const n = String(name || '').toLowerCase().replace(/^\S*?!/, ''); return commands.get(n) || [...commands.values()].find(c => (c.aliases || []).includes(n)); };

module.exports = {
    name: 'shortcut',
    description: { ar: 'إدارة اختصارات الأوامر في السيرفر', en: 'Manage command shortcuts in this server' },
    aliases: ['اختصار'],
    discordPermissions: ['ManageGuild'],
    options: [
        { name: 'action', type: 'string', required: true, description: { ar: 'العملية', en: 'Action' },
          choices: [{ name: { ar: 'إضافة', en: 'add' }, value: 'add' }, { name: { ar: 'حذف', en: 'remove' }, value: 'remove' }, { name: { ar: 'عرض', en: 'list' }, value: 'list' }] },
        { name: 'command', type: 'string', description: { ar: 'اسم الأمر (مثال: ban)', en: 'Command name (e.g. ban)' } },
        { name: 'word', type: 'string', description: { ar: 'كلمة الاختصار (بدون مسافات)', en: 'Shortcut word (no spaces)' } },
    ],
    async run(ctx) {
        const action = ctx.getString('action'); const g = ctx.guild.id;
        if (action === 'list') {
            const rows = [...commands.values()].map(c => ({ c, list: triggers.triggersOf(g, c) })).filter(x => x.list.length > 1 || x.c.name === find(ctx.getString('command'))?.name);
            const only = find(ctx.getString('command'));
            const show = only ? [{ c: only, list: triggers.triggersOf(g, only) }] : rows;
            if (!show.length) return ctx.reply(ctx.t({ ar: 'لا توجد اختصارات مخصصة.', en: 'No custom shortcuts.' }));
            return ctx.reply(show.map(x => `**${x.c.name}** → ${x.list.map(w => `\`${w}\``).join('  ')}`).join('\n'));
        }
        const cmd = find(ctx.getString('command'));
        if (!cmd) return ctx.warn(ctx.t({ ar: 'اكتب اسم أمر صحيح، مثال: `ban`.', en: 'Provide a valid command name, e.g. `ban`.' }));
        const word = (ctx.getString('word') || '').trim();
        if (action === 'add') {
            const v = triggers.validate(g, word, cmd.name, commands);
            if (!v.ok) {
                const why = { empty: ['اكتب كلمة الاختصار.', 'Provide the shortcut word.'], spaces: ['الاختصار يجب أن يكون كلمة واحدة بدون مسافات.', 'A shortcut must be a single word.'], long: ['الاختصار طويل (الحد 20 حرف).', 'Shortcut too long (max 20).'], conflict: [`هذه الكلمة مستخدمة في أمر **${v.with}**.`, `That word is already used by **${v.with}**.`] }[v.reason];
                return ctx.warn(ctx.t({ ar: why[0], en: why[1] }));
            }
            await triggers.add(g, cmd.name, word);
            return ctx.ok(ctx.t({ ar: `تمت إضافة الاختصار \`${word}\` للأمر **${cmd.name}**.`, en: `Shortcut \`${word}\` added to **${cmd.name}**.` }));
        }
        if (action === 'remove') {
            await triggers.remove(g, cmd.name, word);
            return ctx.ok(ctx.t({ ar: `تم حذف الاختصار \`${word}\`.`, en: `Shortcut \`${word}\` removed.` }));
        }
    },
};
