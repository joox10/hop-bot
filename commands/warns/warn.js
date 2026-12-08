const C = require('../../core/cases');
const E = require('../../config/emojis');
const msgLinkRe = /discord(?:app)?\.com\/channels\/(\d+)\/(\d+)\/(\d+)/;

module.exports = {
    name: 'warn', aliases: ['تحذير'], discordPermissions: ['ModerateMembers'],
    description: { ar: 'تحذير عضو وتوثيقه في قضية — بالرد على رسالته المخالفة أو بالمنشن أو الآيدي', en: 'Warn a member and record it as a case — by replying to the offending message, a mention or an ID' },
    options: [
        { name: 'member', type: 'user', pos: 0, description: { ar: 'العضو المراد تحذيره (منشن أو آيدي) — أو اترك الخيار فارغًا واستخدم الرد على رسالته', en: 'The member (mention or ID) — or leave empty and reply to their message' } },
        { name: 'days', type: 'integer', min: 0, max: 365, pos: 1, description: { ar: 'مدة التحذير بالأيام (الافتراضي 3، والصفر لمدة دائمة)', en: 'Warning length in days (default 3, 0 = permanent)' } },
        { name: 'reason', type: 'string', rest: true, pos: 2, description: { ar: 'سبب التحذير', en: 'Reason for the warning' } },
        { name: 'message', type: 'string', pos: 3, description: { ar: 'رابط أو آيدي الرسالة المخالفة (للدليل)', en: 'Link or ID of the offending message (evidence)' } },
        { name: 'evidence', type: 'string', pos: 4, description: { ar: 'رابط أو ملاحظة تُسجَّل كدليل', en: 'A link or note saved as evidence' } },
    ],
    async run(ctx) {
        const { guild } = ctx; let user = await ctx.getUser('member'); let ref = null; let messageLink = null; let evidence = ctx.getString('evidence');
        // الرد على رسالة مخالفة
        if (ctx.message?.reference?.messageId) {
            ref = await ctx.channel.messages.fetch(ctx.message.reference.messageId).catch(() => null);
            if (ref) { user = user || ref.author; messageLink = ref.url; if (!evidence) evidence = ref.attachments.first()?.url || (ref.content ? `"${ref.content.slice(0, 300)}"` : null); }
        }
        const given = ctx.getString('message')?.trim();
        if (given && !messageLink) { const m = given.match(msgLinkRe); messageLink = m ? (m[1] === guild.id ? given : null) : (/^\d{15,21}$/.test(given) ? `https://discord.com/channels/${guild.id}/${ctx.channel.id}/${given}` : null); }
        if (!user) return ctx.warn(ctx.t({ ar: 'حدد العضو بالمنشن أو الآيدي، أو رد على رسالته بالأمر.', en: 'Mention the member / give an ID, or reply to their message with the command.' }));
        if (user.bot) return ctx.warn(ctx.t({ ar: 'لا يمكن تحذير البوتات.', en: "Bots can't be warned." }));
        if (user.id === ctx.user.id) return ctx.warn(ctx.t({ ar: 'لا يمكنك تحذير نفسك.', en: "You can't warn yourself." }));
        if (user.id === guild.ownerId) return ctx.warn(ctx.t({ ar: 'لا يمكن تحذير مالك السيرفر.', en: "The server owner can't be warned." }));
        const member = await guild.members.fetch(user.id).catch(() => null);
        if (!member) return ctx.warn(ctx.t({ ar: 'هذا العضو ليس في السيرفر.', en: 'That user is not in the server.' }));
        if (ctx.user.id !== guild.ownerId && member.roles.highest.position >= ctx.member.roles.highest.position)
            return ctx.deny(ctx.t({ ar: 'لا يمكنك تحذير شخص رتبته أعلى منك أو مساوية لك.', en: 'You cannot warn someone whose highest role is equal to or above yours.' }));

        const conf = C.conf(guild.id); const days = ctx.getInteger('days') ?? conf.days;
        const reason = (ctx.getString('reason') || '').trim().slice(0, 1000) || ctx.t({ ar: 'مخالفة قوانين السيرفر', en: 'Breaking the server rules' });
        const c = await C.create(guild.id, { userId: user.id, modId: ctx.user.id, reason, days, evidence, messageLink, channelId: ctx.channel.id });

        // المرحلة 2: الخاص (بدون هوية الإداري)
        let dmFailed = false;
        if (conf.dm) {
            const dm = await user.send({ ...C.dmPanel(c, guild) }).catch(() => null);
            if (dm) { c.dm = { channelId: dm.channelId, messageId: dm.id }; } else dmFailed = true;
        }
        // المرحلة 1: رد الشات للإداري
        const sent = await ctx.reply({ ...C.modPanel(c, { dmFailed }), allowedMentions: { users: [user.id] } });
        const msg = ctx.isSlash ? await ctx.interaction.fetchReply().catch(() => null) : sent;
        if (msg) c.panel = { channelId: msg.channelId, messageId: msg.id };
        await C.save(guild.id, c);
        ctx.log('warn', { target: user, reason, extra: `${E.case} ${c.id} • ${C.daysText(days)}` });
    },
};
