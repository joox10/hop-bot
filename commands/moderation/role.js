module.exports = {
    name: 'role', aliases: ['رتبة'],
    description: { ar: 'إعطاء أو سحب رتبة من عضو', en: 'Give or remove a role from a member' },
    discordPermissions: ['ManageRoles'], botPermissions: ['ManageRoles'],
    options: [
        { name: 'member', type: 'user', required: true, description: { ar: 'العضو أو الآيدي', en: 'Member or ID' } },
        { name: 'role', type: 'role', required: true, description: { ar: 'الرتبة', en: 'Role' } },
        { name: 'action', type: 'string', description: { ar: 'العملية (الافتراضي: تبديل)', en: 'Action (default: toggle)' },
          choices: [{ name: { ar: 'إعطاء', en: 'give' }, value: 'give' }, { name: { ar: 'سحب', en: 'remove' }, value: 'remove' }] },
    ],
    async run(ctx) {
        const { guild } = ctx; const user = await ctx.getUser('member'); if (!user) return ctx.fail(ctx.sys('userNotFound'));
        const member = await guild.members.fetch(user.id).catch(() => null);
        if (!member) return ctx.warn(ctx.t({ ar: 'هذا العضو ليس في السيرفر.', en: 'That user is not in the server.' }));
        const role = ctx.getRole('role');
        if (!role) return ctx.warn(ctx.t({ ar: 'لم أجد هذه الرتبة.', en: 'Role not found.' }));
        if (role.id === guild.id || role.managed) return ctx.warn(ctx.t({ ar: 'هذه الرتبة لا يمكن إعطاؤها يدويًا.', en: 'This role can\'t be assigned manually.' }));
        // منع تصعيد الصلاحيات: ما تقدرش تدّي رتبة أعلى من رتبتك
        if (ctx.user.id !== guild.ownerId && role.position >= ctx.member.roles.highest.position) return ctx.deny(ctx.t({ ar: 'هذه الرتبة أعلى منك أو مساوية لرتبتك.', en: 'That role is equal to or above your highest role.' }));
        if (role.position >= guild.members.me.roles.highest.position) return ctx.fail(ctx.t({ ar: 'هذه الرتبة أعلى من رتبتي، ارفع رتبة البوت أولاً.', en: 'That role is above mine. Move my role higher first.' }));
        if (ctx.user.id !== guild.ownerId && member.id !== ctx.user.id && member.roles.highest.position >= ctx.member.roles.highest.position) return ctx.deny(ctx.t({ ar: 'رتبة هذا العضو أعلى منك أو مساوية لك.', en: "That member's role is equal to or above yours." }));
        const has = member.roles.cache.has(role.id); const action = ctx.getString('action') || (has ? 'remove' : 'give');
        if (action === 'give') { if (has) return ctx.warn(ctx.t({ ar: 'العضو معه الرتبة بالفعل.', en: 'The member already has this role.' })); await member.roles.add(role, `By ${ctx.user.tag}`); }
        else { if (!has) return ctx.warn(ctx.t({ ar: 'العضو ليس معه هذه الرتبة.', en: "The member doesn't have this role." })); await member.roles.remove(role, `By ${ctx.user.tag}`); }
        return ctx.ok(ctx.t({ ar: `${action === 'give' ? 'تم إعطاء' : 'تم سحب'} ${role.name} ${action === 'give' ? 'إلى' : 'من'} **${user.tag}**.`, en: `${action === 'give' ? 'Gave' : 'Removed'} ${role.name} ${action === 'give' ? 'to' : 'from'} **${user.tag}**.` }), { ephemeral: false });
    },
};
