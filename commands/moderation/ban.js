module.exports = {
    name: 'ban',
    description: { ar: 'حظر عضو من السيرفر (بالمنشن أو الآيدي)', en: 'Ban a member from the server (mention or ID)' },
    aliases: ['حظر'],
    discordPermissions: ['BanMembers'],
    botPermissions: ['BanMembers'],
    options: [
        { name: 'member', type: 'user', required: true, description: { ar: 'العضو أو الآيدي', en: 'Member or user ID' } },
        { name: 'reason', type: 'string', rest: true, description: { ar: 'سبب الحظر', en: 'Reason for the ban' } },
    ],
    async run(ctx) {
        const user = await ctx.getUser('member');
        if (!user) return ctx.fail(ctx.sys('userNotFound'));
        const { guild } = ctx;

        if (user.id === ctx.user.id) return ctx.warn(ctx.t({ ar: 'لا يمكنك حظر نفسك.', en: "You can't ban yourself." }));
        if (user.id === ctx.client.user.id) return ctx.warn(ctx.t({ ar: 'لا يمكنني حظر نفسي.', en: "I can't ban myself." }));
        if (user.id === guild.ownerId) return ctx.warn(ctx.t({ ar: 'لا يمكن حظر مالك السيرفر.', en: "The server owner can't be banned." }));

        const member = await guild.members.fetch(user.id).catch(() => null);
        if (member) {
            if (ctx.user.id !== guild.ownerId && member.roles.highest.position >= ctx.member.roles.highest.position)
                return ctx.deny(ctx.t({ ar: 'لا يمكنك حظر شخص رتبته أعلى منك أو مساوية لك.', en: 'You cannot ban someone whose highest role is equal to or above yours.' }));
            if (!member.bannable)
                return ctx.fail(ctx.t({ ar: 'لا أستطيع حظر هذا العضو (رتبته أعلى من رتبتي).', en: "I can't ban this member (their role is above mine)." }));
        }
        if (await guild.bans.fetch(user.id).catch(() => null))
            return ctx.warn(ctx.t({ ar: `**${user.tag}** محظور بالفعل.`, en: `**${user.tag}** is already banned.` }));

        const reason = ctx.getString('reason') || ctx.t({ ar: 'بدون سبب', en: 'No reason provided' });
        await guild.members.ban(user.id, { reason: `${reason} | By: ${ctx.user.tag}` });
        ctx.log('ban', { target: user, reason });
        return ctx.ok(ctx.t({ ar: `تم حظر **${user.tag}** بنجاح.`, en: `**${user.tag}** has been banned.` }), { ephemeral: false });
    },
};
