const { base, fail, done, T } = require('./_helpers');
module.exports = {
    name: 'close', aliases: ['اغلاق'], discordPermissions: [],
    description: { ar: 'إغلاق التذكرة الحالية (مع سبب اختياري)', en: 'Close the current ticket (optional reason)' },
    options: [{ name: 'reason', type: 'string', rest: true, description: { ar: 'سبب الإغلاق', en: 'Reason for closing' } }],
    async run(ctx) {
        const r = await T.closeTicket({ ...base(ctx), reason: ctx.getString('reason') });
        return r.ok ? done(ctx, T.tx(ctx.lang, 'closedTitle')) : fail(ctx, r);
    },
};
