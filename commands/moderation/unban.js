module.exports = {
    name: 'unban',
    description: { ar: 'إلغاء حظر عضو (بالآيدي)', en: 'Unban a user (by ID)' },
    aliases: ['فك'],
    discordPermissions: ['BanMembers'],
    botPermissions: ['BanMembers'],
    options: [
        { name: 'user', type: 'user', required: true, description: { ar: 'آيدي المحظور', en: 'ID of the banned user' } },
        { name: 'reason', type: 'string', rest: true, description: { ar: 'السبب', en: 'Reason' } },
    ],
    async run(ctx) {
        const user = await ctx.getUser('user');
        if (!user) return ctx.fail(ctx.sys('userNotFound'));
        const ban = await ctx.guild.bans.fetch(user.id).catch(() => null);
        if (!ban) return ctx.warn(ctx.t({ ar: `**${user.tag}** غير محظور.`, en: `**${user.tag}** is not banned.` }));
        const reason = ctx.getString('reason') || ctx.t({ ar: 'بدون سبب', en: 'No reason provided' });
        await ctx.guild.members.unban(user.id, `${reason} | By: ${ctx.user.tag}`);
        ctx.log('unban', { target: user, reason });
        return ctx.ok(ctx.t({ ar: `تم إلغاء حظر **${user.tag}**.`, en: `**${user.tag}** has been unbanned.` }), { ephemeral: false });
    },
};
