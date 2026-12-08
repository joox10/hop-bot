const giveaway = require('../../core/giveaway');
module.exports = {
    name: 'gstart',
    description: { ar: 'بدء جيف أواي', en: 'Start a giveaway' },
    aliases: ['جيف'],
    discordPermissions: ['ManageGuild'],
    botPermissions: ['SendMessages', 'EmbedLinks'],
    options: [
        { name: 'duration', type: 'string', required: true, description: { ar: 'المدة (مثال: 1h أو 2d أو 30m)', en: 'Duration (e.g. 1h, 2d, 30m)' } },
        { name: 'winners', type: 'integer', required: true, min: 1, max: 20, description: { ar: 'عدد الفائزين', en: 'Number of winners' } },
        { name: 'prize', type: 'string', required: true, rest: true, description: { ar: 'الجائزة', en: 'Prize' } },
        { name: 'role', type: 'role', description: { ar: 'رتبة مطلوبة للمشاركة (اختياري)', en: 'Role required to enter (optional)' } },
    ],
    async run(ctx) {
        const ms = giveaway.parseDuration(ctx.getString('duration'));
        if (!ms || ms < 10e3 || ms > 90 * 864e5)
            return ctx.warn(ctx.t({ ar: 'مدة غير صالحة. اكتب مثل `30m` أو `2h` أو `1d` (من 10 ثواني إلى 90 يوم).', en: 'Invalid duration. Use e.g. `30m`, `2h`, `1d` (10 seconds to 90 days).' }));
        const winners = ctx.getInteger('winners');
        if (!winners || winners < 1 || winners > 20) return ctx.warn(ctx.t({ ar: 'عدد الفائزين من 1 إلى 20.', en: 'Winners must be between 1 and 20.' }));
        const role = ctx.getRole('role');
        const g = await giveaway.start(ctx, { durationMs: ms, winners, prize: ctx.getString('prize').slice(0, 200), requiredRole: role?.id });
        return ctx.ok(ctx.t({ ar: `تم إنشاء الجيف أواي (\`${g.messageid}\`).`, en: `Giveaway created (\`${g.messageid}\`).` }), { ephemeral: true });
    },
};
