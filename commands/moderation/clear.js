const E = require('../../config/emojis');
module.exports = {
    name: 'clear', aliases: ['مسح', 'حذف-رسائل'],
    description: { ar: 'حذف رسائل من الروم (حتى 100، ويمكن تحديد عضو)', en: 'Delete messages in this channel (up to 100, optionally by one user)' },
    discordPermissions: ['ManageMessages'], botPermissions: ['ManageMessages', 'ReadMessageHistory'],
    options: [
        { name: 'amount', type: 'integer', required: true, min: 1, max: 100, description: { ar: 'عدد الرسائل (1-100)', en: 'Number of messages (1-100)' } },
        { name: 'user', type: 'user', description: { ar: 'حذف رسائل عضو معين فقط', en: 'Only delete messages from this user' } },
    ],
    async run(ctx) {
        const amount = ctx.getInteger('amount');
        if (!amount || amount < 1 || amount > 100) return ctx.warn(ctx.t({ ar: 'اكتب عددًا من 1 إلى 100.', en: 'Enter a number from 1 to 100.' }));
        const user = await ctx.getUser('user');
        if (ctx.isSlash) await ctx.interaction.deferReply({ ephemeral: true });
        else await ctx.message.delete().catch(() => {});                   // نمسح أمر h!clear نفسه
        let list = await ctx.channel.messages.fetch({ limit: 100 });
        list = [...list.filter(m => !m.pinned && (!user || m.author.id === user.id)).values()].slice(0, amount);
        const deleted = list.length ? await ctx.channel.bulkDelete(list, true) : { size: 0 };   // true = تجاهل الرسائل الأقدم من 14 يوم
        ctx.log('clear', { extra: `${deleted.size} → #${ctx.channel.name}${user ? ` (${user.tag})` : ''}` });
        const text = `${deleted.size ? `${E.clean} ` : ''}${ctx.t({ ar: `تم حذف **${deleted.size}** رسالة.`, en: `Deleted **${deleted.size}** message(s).` })}${deleted.size < list.length ? ctx.t({ ar: ' (الرسائل الأقدم من 14 يوم لا يمكن حذفها)', en: " (messages older than 14 days can't be deleted)" }) : ''}`;
        if (ctx.isSlash) return ctx.interaction.editReply({ content: text });
        const m = await ctx.channel.send(text); setTimeout(() => m.delete().catch(() => {}), 5000);
    },
};
