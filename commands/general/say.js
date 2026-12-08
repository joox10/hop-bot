const { PermissionsBitField: P } = require('discord.js');
const { askForm } = require('./_ask');
module.exports = {
    name: 'say', aliases: ['قول'], discordPermissions: ['ManageMessages'], botPermissions: ['SendMessages'],
    description: { ar: 'يرسل البوت رسالتك كنص عادي في أي روم تختاره، حتى لو أنت في روم آخر (للإمبد استخدم أمر embed)', en: 'The bot sends your message as plain text in any channel you choose (use the embed command for embeds)' },
    options: [
        { name: 'sentence', type: 'string', rest: true, pos: 1, description: { ar: 'الرسالة المراد إرسالها', en: 'The message to send' } },
        { name: 'channel', type: 'channel', pos: 0, description: { ar: 'الروم المراد الإرسال فيه (الافتراضي: الروم الحالي)', en: 'Target channel (default: this channel)' } },
        { name: 'form', type: 'boolean', pos: 2, description: { ar: 'اكتب الرسالة داخل نافذة (للنص الطويل والأسطر المتعددة) — في السلاش فقط', en: 'Write the message in a window (long / multi-line text) — slash only' } },
    ],
    async run(ctx) {
        const target = ctx.getChannel('channel') || ctx.channel;
        if (!target.isTextBased() || !target.send) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
        if (target.id !== ctx.channel.id && !target.permissionsFor(ctx.member)?.has([P.Flags.ViewChannel, P.Flags.SendMessages])) return ctx.deny(ctx.t({ ar: 'لا تملك صلاحية الكتابة في ذلك الروم.', en: "You can't send messages in that channel." }));
        if (!target.permissionsFor(ctx.guild.members.me)?.has([P.Flags.ViewChannel, P.Flags.SendMessages])) return ctx.fail(ctx.t({ ar: 'لا أملك صلاحية الكتابة في ذلك الروم.', en: "I can't send messages in that channel." }));

        let text = ctx.getString('sentence'); let done = null;
        if (ctx.getBoolean('form') && ctx.isSlash) { const r = await askForm(ctx, { title: 'إرسال رسالة', fields: [{ id: 'text', label: 'الرسالة', style: 'paragraph', max: 2000, required: true }] }); if (!r) return; text = r.values.text; done = r.done; }
        if (!text) return ctx.warn(ctx.t({ ar: 'اكتب الرسالة، مثال: `h!say مرحبا`', en: 'Write the message, e.g. `h!say hello`' }));
        const allowedMentions = { parse: ctx.member.permissions.has(P.Flags.MentionEveryone) ? ['users', 'roles', 'everyone'] : ['users', 'roles'] };      // @everyone بس لمن يملك صلاحيتها
        await target.send({ content: text.slice(0, 2000), allowedMentions });
        ctx.log('say', { extra: `#${target.name}` });
        const ok = ctx.t({ ar: `تم الإرسال في ${target}`, en: `Sent in ${target}` });
        if (done) return done(`✅ ${ok}`);
        if (ctx.isSlash) return ctx.reply({ content: `✅ ${ok}`, ephemeral: true });
        return target.id === ctx.channel.id ? ctx.message.delete().catch(() => {}) : ctx.message.react('✅').catch(() => {});
    },
};
