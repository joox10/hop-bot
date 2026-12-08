const { base, fail, T } = require('./_helpers');
module.exports = {
    name: 'delete', aliases: ['حذف'], discordPermissions: [],
    description: { ar: 'حذف التذكرة الحالية نهائيًا (لفريق الدعم)', en: 'Permanently delete the current ticket (support team)' },
    async run(ctx) { const r = await T.deleteTicket(base(ctx)); return r.ok ? ctx.reply(r.text) : fail(ctx, r); },
};
