const C = require('../../core/cases'); const E = require('../../config/emojis'); const { panel } = require('../../core/ui');
module.exports = {
    name: 'warnings', aliases: ['تحذيرات'], discordPermissions: ['ModerateMembers'],
    description: { ar: 'عرض قضايا التحذير الخاصة بعضو (النشطة والمنتهية)', en: "Show a member's warning cases (active and expired)" },
    options: [{ name: 'member', type: 'user', required: true, description: { ar: 'العضو المراد عرض تحذيراته (منشن أو آيدي)', en: 'The member (mention or ID)' } }],
    async run(ctx) {
        const user = await ctx.getUser('member'); if (!user) return ctx.fail(ctx.sys('userNotFound'));
        const list = C.forUser(ctx.guild.id, user.id); const active = list.filter(C.isActive).length;
        if (!list.length) return ctx.reply(ctx.t({ ar: `${user.tag} ليس لديه تحذيرات.`, en: `${user.tag} has no warnings.` }));
        const body = list.slice(0, 10).map(c => `${C.isActive(c) ? E.online : E.neutral} **${c.id}** — <t:${Math.floor(c.createdAt / 1000)}:d>${c.expiresAt ? ` → <t:${Math.floor(c.expiresAt / 1000)}:R>` : ''}\n> ${(c.reason || '—').replace(/\n/g, ' ').slice(0, 110)}`).join('\n\n');
        return ctx.reply({ ...panel({ accent: 0xfee75c, thumbnail: user.displayAvatarURL(), title: `${E.warn} ${user.tag} — ${active} نشطة من ${list.length}`, body, footer: `h!case info <رقم القضية> للتفاصيل` }), allowedMentions: { parse: [] } });
    },
};
