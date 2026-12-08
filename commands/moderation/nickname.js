module.exports = {
    name: 'nickname', aliases: ['nick', 'نك'],
    description: { ar: 'تغيير النك نيم (اتركه فارغًا للحذف)', en: 'Change a nickname (leave empty to reset)' },
    discordPermissions: [], botPermissions: ['ManageNicknames'],
    options: [
        { name: 'user', type: 'user', description: { ar: 'العضو (الافتراضي: أنت)', en: 'Member (default: you)' } },
        { name: 'nickname', type: 'string', rest: true, description: { ar: 'النك نيم الجديد', en: 'New nickname' } },
    ],
    async run(ctx) {
        const { guild } = ctx; const target = (await ctx.getUser('user')) || ctx.user; const self = target.id === ctx.user.id;
        const P = require('discord.js').PermissionsBitField.Flags;
        if (self ? !ctx.member.permissions.has(P.ChangeNickname) : !ctx.member.permissions.has(P.ManageNicknames))
            return ctx.deny(ctx.t({ ar: self ? 'ليس لديك صلاحية تغيير النك نيم.' : 'ليس لديك صلاحية تغيير ألقاب الآخرين.', en: self ? "You can't change your nickname." : "You can't change other members' nicknames." }));
        if (target.id === guild.ownerId) return ctx.warn(ctx.t({ ar: 'لا يمكن تغيير نك نيم مالك السيرفر.', en: "The server owner's nickname can't be changed." }));
        const member = await guild.members.fetch(target.id).catch(() => null); if (!member) return ctx.warn(ctx.t({ ar: 'هذا العضو ليس في السيرفر.', en: 'That user is not in the server.' }));
        if (!self && ctx.user.id !== guild.ownerId && member.roles.highest.position >= ctx.member.roles.highest.position) return ctx.deny(ctx.t({ ar: 'رتبة هذا العضو أعلى منك أو مساوية لك.', en: "That member's role is equal to or above yours." }));
        if (!member.manageable) return ctx.fail(ctx.t({ ar: 'لا أستطيع تغيير نك نيم هذا العضو (رتبته أعلى مني).', en: "I can't change this member's nickname (higher role)." }));
        const nick = (ctx.getString('nickname') || '').trim().slice(0, 32) || null;
        await member.setNickname(nick, `By ${ctx.user.tag}`);
        return ctx.ok(nick ? ctx.t({ ar: `تم تغيير النك نيم إلى **${nick}**.`, en: `Nickname changed to **${nick}**.` }) : ctx.t({ ar: 'تم حذف النك نيم.', en: 'Nickname reset.' }), { ephemeral: false });
    },
};
