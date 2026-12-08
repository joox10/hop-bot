const { EmbedBuilder } = require('discord.js');
const { T, E } = require('./_helpers');
module.exports = {
    name: 'ratings', aliases: ['تقييماتي', 'تقييمات'], discordPermissions: ['ManageGuild'],
    description: { ar: 'إحصائيات تقييم الدعم (لإداري معين أو للكل)', en: 'Support rating stats (one staff member or everyone)' },
    options: [{ name: 'staff', type: 'user', description: { ar: 'الإداري (اختياري)', en: 'Staff member (optional)' } }],
    async run(ctx) {
        const u = await ctx.getUser('staff'); const s = T.staffStats(ctx.guild.id, u?.id);
        if (!s.count) return ctx.reply(ctx.t({ ar: 'لا توجد تقييمات بعد.', en: 'No ratings yet.' }));
        const dist = s.dist.map((n, i) => `${E.star.repeat(i + 1)}  **${n}**`).reverse().join('\n');
        const comments = s.list.filter(r => r.comment).slice(-3).reverse().map(r => `• ${E.star.repeat(r.stars)} — ${r.comment.slice(0, 120)}`).join('\n');
        const embed = new EmbedBuilder().setColor(0x5865f2).setTitle(`${E.opinion} ${u ? u.tag : ctx.t({ ar: 'كل الإداريين', en: 'All staff' })}`)
            .setDescription(`${ctx.t({ ar: 'المتوسط', en: 'Average' })}: **${s.avg.toFixed(2)}/5** — ${ctx.t({ ar: 'عدد التقييمات', en: 'Ratings' })}: **${s.count}**\n\n${dist}`)
            .addFields(comments ? [{ name: ctx.t({ ar: 'آخر التعليقات', en: 'Latest comments' }), value: comments }] : []);
        return ctx.reply({ embeds: [embed] });
    },
};
