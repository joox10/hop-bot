const AFK = require('../../core/afk');
const { panel } = require('../../core/ui');
const E = require('../../config/emojis');
module.exports = {
    name: 'afk', aliases: ['خمول'], defaultTriggers: ['.afk'], discordPermissions: [],
    description: { ar: 'تفعيل وضع الخمول AFK: يرد البوت على من يمنشنك، ويتلغى لما تكتب أي رسالة', en: 'Enable AFK mode: the bot answers people who mention you; it ends when you send a message' },
    options: [{ name: 'reason', type: 'string', rest: true, description: { ar: 'سبب الغياب (اختياري)', en: 'Why you are away (optional)' } }],
    async run(ctx) {
        const reason = (ctx.getString('reason') || '').replace(/@/g, '@\u200b').slice(0, 100) || null;
        await AFK.set(ctx.guild.id, ctx.user.id, reason);
        return ctx.reply({ ...panel({ title: `${E.success} تم تفعيل وضع AFK`, accent: 0x57f287, thumbnail: ctx.user.displayAvatarURL({ forceStatic: false }),
            body: `${ctx.user} أنت الآن في وضع **AFK**\n${reason ? `> ${reason}\n` : ''}-# سيتلغى تلقائيًا عند كتابتك لأي رسالة` }), allowedMentions: { parse: [] } });
    },
};
