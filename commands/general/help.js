const H = require('../../core/helpview');
module.exports = {
    name: 'help', aliases: ['مساعدة', 'اوامر', 'commands'], discordPermissions: [],
    description: { ar: 'قائمة أوامر البوت بأقسامها — أو اكتب اسم أمر لعرض تفاصيله', en: 'Bot command list by category — or type a command name for details' },
    options: [{ name: 'command', type: 'string', rest: true, description: { ar: 'اسم أمر لعرض تفاصيله وخياراته (اختياري)', en: 'A command name to see its details and options (optional)' } }],
    async run(ctx) {
        const q = (ctx.getString('command') || '').trim().toLowerCase().replace(/^\S*?!/, '');
        if (!q) return ctx.reply({ embeds: [H.overview(ctx)], components: [H.menu(ctx, ctx.user.id)] });
        const reg = ctx.client.hopCommands;
        const exact = reg.get(q) || [...reg.values()].find(c => (c.aliases || []).includes(q));
        if (exact && H.canUse(ctx, exact)) return ctx.reply({ embeds: [H.detail(ctx, exact)] });
        const found = H.search(ctx, q);
        if (!found.length) return ctx.warn(ctx.t({ ar: 'لم أجد أمرًا بهذا الاسم، اكتب `h!help` لعرض كل الأقسام.', en: 'No command found. Type `h!help` to browse the categories.' }));
        return found.length === 1 ? ctx.reply({ embeds: [H.detail(ctx, found[0])] }) : ctx.reply({ embeds: [H.resultsEmbed(ctx, q, found)] });
    },
};
