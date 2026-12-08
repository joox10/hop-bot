const { parseDuration } = require('../../core/giveaway');
module.exports = {
    name: 'timeout', aliases: ['ميوت', 'كتم', 'mute', 'untimeout', 'فك-ميوت'],
    description: { ar: 'تايم أوت لعضو (مثال: 10m أو 2h أو 1d، الحد 28 يوم) — واكتب off في المدة لإلغاء التايم أوت', en: 'Timeout a member (e.g. 10m, 2h, 1d; max 28 days) — write off as the duration to remove it' },
    discordPermissions: ['ModerateMembers'], botPermissions: ['ModerateMembers'],
    options: [
        { name: 'member', type: 'user', required: true, description: { ar: 'العضو أو الآيدي', en: 'Member or ID' } },
        { name: 'duration', type: 'string', required: true, description: { ar: 'المدة (10m / 2h / 1d) أو off لإلغاء التايم أوت', en: 'Duration (10m / 2h / 1d) or off to remove it' } },
        { name: 'reason', type: 'string', rest: true, description: { ar: 'السبب', en: 'Reason' } },
    ],
    async run(ctx) {
        const { guild } = ctx; const user = await ctx.getUser('member'); if (!user) return ctx.fail(ctx.sys('userNotFound'));
        const member = await guild.members.fetch(user.id).catch(() => null);
        if (!member) return ctx.warn(ctx.t({ ar: 'هذا العضو ليس في السيرفر.', en: 'That user is not in the server.' }));
        const raw = ctx.getString('duration');
        if (['off', 'الغاء', 'إلغاء', 'فك'].includes(raw.toLowerCase())) {
            if (!member.communicationDisabledUntilTimestamp || member.communicationDisabledUntilTimestamp < Date.now()) return ctx.warn(ctx.t({ ar: 'هذا العضو ليس عليه تايم أوت.', en: 'This member is not timed out.' }));
            await member.timeout(null, `Removed by ${ctx.user.tag}`);
            return ctx.ok(ctx.t({ ar: `تم إلغاء التايم أوت عن **${user.tag}**.`, en: `Timeout removed from **${user.tag}**.` }), { ephemeral: false });
        } const ms = parseDuration(/^\d+$/.test(raw) ? `${raw}m` : raw);   // رقم بس = دقايق
        if (!ms || ms < 1e3 || ms > 28 * 864e5) return ctx.warn(ctx.t({ ar: 'مدة غير صالحة (من ثانية إلى 28 يوم). مثال: `10m`', en: 'Invalid duration (1 second to 28 days). Example: `10m`' }));
        if (user.id === ctx.user.id || user.id === guild.ownerId || user.id === ctx.client.user.id) return ctx.warn(ctx.t({ ar: 'لا يمكن تطبيق التايم أوت على هذا العضو.', en: "Can't timeout this member." }));
        if (ctx.user.id !== guild.ownerId && member.roles.highest.position >= ctx.member.roles.highest.position) return ctx.deny(ctx.t({ ar: 'رتبة هذا العضو أعلى منك أو مساوية لك.', en: 'That member\'s role is equal to or above yours.' }));
        if (!member.moderatable) return ctx.fail(ctx.t({ ar: 'لا أستطيع تطبيق التايم أوت عليه (رتبته أعلى مني أو أدمن).', en: "I can't timeout this member (higher role or admin)." }));
        const reason = ctx.getString('reason') || ctx.t({ ar: 'بدون سبب', en: 'No reason provided' });
        await member.timeout(ms, `${reason} | By: ${ctx.user.tag}`);
        return ctx.ok(ctx.t({ ar: `تم إعطاء **${user.tag}** تايم أوت حتى <t:${Math.floor((Date.now() + ms) / 1000)}:R>.`, en: `**${user.tag}** timed out until <t:${Math.floor((Date.now() + ms) / 1000)}:R>.` }), { ephemeral: false });
    },
};
