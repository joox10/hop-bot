const { panel } = require('../../core/ui');
const E = require('../../config/emojis');
module.exports = {
    name: 'dm', aliases: ['خاص', 'استدعاء', 'come'], discordPermissions: ['ManageMessages'],
    description: { ar: 'رسالة خاصة لعضو: بدون نص يُرسَل استدعاء رسمي للتوجه إلى الإدارة، ومع نص تصله رسالتك مباشرة', en: 'DM a member: with no text an official summon is sent; with text, only your message is sent' },
    options: [
        { name: 'user', type: 'user', required: true, description: { ar: 'العضو المراد مراسلته (منشن أو آيدي)', en: 'The member (mention or ID)' } },
        { name: 'message', type: 'string', rest: true, description: { ar: 'نص الرسالة — اتركه فارغًا لإرسال الاستدعاء الرسمي', en: 'Message text — leave empty to send the official summon' } },
    ],
    async run(ctx) {
        const user = await ctx.getUser('user'); if (!user) return ctx.fail(ctx.sys('userNotFound'));
        if (user.bot) return ctx.warn(ctx.t({ ar: 'لا يمكن إرسال رسالة خاصة لبوت.', en: "Can't DM a bot." }));
        const msg = (ctx.getString('message') || '').trim(); const g = ctx.guild;
        try {
            if (msg) {                                                   // رسالتك فقط، من غير الاستدعاء الافتراضي
                await user.send({ content: `${msg.slice(0, 1900)}\n-# ${ctx.t({ ar: `من إدارة ${g.name}`, en: `From ${g.name} staff` })}`, allowedMentions: { parse: [] } });
            } else {                                                     // استدعاء رسمي
                await user.send({ ...panel({ accent: 0xe67e22, thumbnail: g.iconURL() || undefined, title: `${E.summon} ${ctx.t({ ar: 'استدعاء رسمي من الإدارة', en: 'Official staff summon' })}`,
                    body: ctx.t({ ar: `تم استدعاؤك من إدارة **${g.name}**.\nيرجى التوجه إلى الإدارة أو فتح تذكرة في السيرفر في أقرب وقت ممكن.`, en: `You have been summoned by the **${g.name}** staff.\nPlease contact the staff or open a ticket in the server as soon as possible.` }),
                    footer: g.name }) });
            }
            ctx.log('dm', { target: user, extra: msg ? 'message' : 'summon' });
            return ctx.ok(`${E.dm_sent} ${ctx.t({ ar: msg ? 'تم إرسال الرسالة للعضو.' : 'تم إرسال الاستدعاء للعضو.', en: msg ? 'Message sent.' : 'Summon sent.' })}`, { ephemeral: false });
        } catch { return ctx.fail(ctx.t({ ar: 'لم أستطع الإرسال للعضو (الخاص مغلق).', en: "Couldn't send (DMs closed)." })); }
    },
};
