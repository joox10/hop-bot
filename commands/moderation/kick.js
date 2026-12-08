module.exports = {
    name: 'kick',
    description: { ar: 'طرد عضو من السيرفر (بالمنشن أو الآيدي)', en: 'Kick a member from the server (mention or ID)' },
    aliases: ['طرد'],
    discordPermissions: ['KickMembers'],
    botPermissions: ['KickMembers'],
    options: [
        { name: 'member', type: 'user', required: true, description: { ar: 'العضو أو الآيدي', en: 'Member or user ID' } },
        { name: 'reason', type: 'string', rest: true, description: { ar: 'سبب الطرد', en: 'Reason for the kick' } },
    ],
    async run(ctx) {
        const { guild } = ctx;
        const user = await ctx.getUser('member');
        if (!user) return ctx.fail(ctx.sys('userNotFound'));
        if (user.id === ctx.user.id) return ctx.warn(ctx.t({ ar: 'لا يمكنك طرد نفسك.', en: "You can't kick yourself." }));
        if (user.id === ctx.client.user.id) return ctx.warn(ctx.t({ ar: 'لا يمكنني طرد نفسي.', en: "I can't kick myself." }));
        if (user.id === guild.ownerId) return ctx.warn(ctx.t({ ar: 'لا يمكن طرد مالك السيرفر.', en: "The server owner can't be kicked." }));

        const member = await guild.members.fetch(user.id).catch(() => null);
        if (!member) return ctx.warn(ctx.t({ ar: 'هذا العضو ليس في السيرفر.', en: 'That user is not in the server.' }));
        if (ctx.user.id !== guild.ownerId && member.roles.highest.position >= ctx.member.roles.highest.position)
            return ctx.deny(ctx.t({ ar: 'لا يمكنك طرد شخص رتبته أعلى منك أو مساوية لك.', en: 'You cannot kick someone whose highest role is equal to or above yours.' }));
        if (!member.kickable)
            return ctx.fail(ctx.t({ ar: 'لا أستطيع طرد هذا العضو (رتبته أعلى من رتبتي).', en: "I can't kick this member (their role is above mine)." }));

        const reason = ctx.getString('reason') || ctx.t({ ar: 'بدون سبب', en: 'No reason provided' });
        await member.kick(`${reason} | By: ${ctx.user.tag}`);
        ctx.log('kick', { target: user, reason });
        return ctx.ok(ctx.t({ ar: `تم طرد **${user.tag}** بنجاح.`, en: `**${user.tag}** has been kicked.` }), { ephemeral: false });
    },
};
