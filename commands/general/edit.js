const { EmbedBuilder, PermissionsBitField: P } = require('discord.js');
const E = require('../../config/emojis');
const COLORS = ['Red', 'Blue', 'Aqua', 'Green', 'Yellow', 'Black', 'Gold', 'White', 'Orange', 'Grey', 'DarkButNotBlack', 'Random'];
const AR = { Red: 'أحمر', Blue: 'أزرق', Aqua: 'سماوي', Green: 'أخضر', Yellow: 'أصفر', Black: 'أسود', Gold: 'ذهبي', White: 'أبيض', Orange: 'برتقالي', Grey: 'رمادي', DarkButNotBlack: 'داكن', Random: 'عشوائي' };
const id = { name: 'message_id', type: 'string', required: true, pos: 0, description: { ar: 'معرّف الرسالة التي أرسلها البوت (أو رابطها)', en: 'ID (or link) of the message the bot sent' } };
const channel = { name: 'channel', type: 'channel', pos: 1, description: { ar: 'الروم الموجودة فيه الرسالة (الافتراضي: الروم الحالي)', en: 'Channel of the message (default: this channel)' } };
const isUrl = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };

const { askText } = require('./_ask');

module.exports = {
    name: 'edit', aliases: ['تعديل'], discordPermissions: ['ManageMessages'],
    description: { ar: 'تعديل رسالة أرسلها البوت (نص عادي أو إمبد) في أي روم', en: 'Edit a message the bot sent (plain text or embed) in any channel' },
    subcommands: [
        { name: 'say', description: { ar: 'تعديل نص رسالة أرسلها البوت (تُفتح نافذة بالنص الحالي)', en: 'Edit the text of a bot message (opens a window with the current text)' }, options: [id, channel] },
        { name: 'embed', description: { ar: 'تعديل إمبد أرسله البوت: الوصف والعنوان واللون والصورة', en: 'Edit a bot embed: description, title, colour and image' }, options: [id, channel,
            { name: 'title', type: 'string', pos: 2, description: { ar: 'عنوان جديد للإمبد (اكتب none لإزالته)', en: 'New title (write none to remove it)' } },
            { name: 'color', type: 'string', pos: 3, description: { ar: 'لون جديد للإمبد', en: 'New embed colour' }, choices: COLORS.map(c => ({ name: { ar: AR[c], en: c }, value: c })) },
            { name: 'image', type: 'string', pos: 4, description: { ar: 'رابط صورة جديدة (اكتب none لإزالتها)', en: 'New image link (write none to remove it)' } }] },
    ],
    async run(ctx) {
        const ch = ctx.getChannel('channel') || ctx.channel; if (!ch?.messages) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
        const need = [P.Flags.ViewChannel, P.Flags.SendMessages];
        if (!ch.permissionsFor(ctx.member)?.has(need)) return ctx.deny(ctx.t({ ar: 'لا تملك صلاحية الكتابة في ذلك الروم.', en: "You can't write in that channel." }));
        const mid = ctx.getString('message_id').trim().match(/(\d{15,21})\/?$/)?.[1];
        const msg = mid ? await ch.messages.fetch(mid).catch(() => null) : null;
        if (!msg) return ctx.warn(ctx.t({ ar: 'لم أجد هذه الرسالة في ذلك الروم.', en: 'I could not find that message in that channel.' }));
        if (msg.author.id !== ctx.client.user.id) return ctx.warn(ctx.t({ ar: 'أستطيع تعديل رسائلي أنا فقط.', en: 'I can only edit my own messages.' }));
        const allowedMentions = { parse: ctx.member.permissions.has(P.Flags.MentionEveryone) ? ['users', 'roles', 'everyone'] : ['users', 'roles'] };

        if (ctx.sub === 'say') {
            if (!msg.content && msg.embeds.length) return ctx.warn(ctx.t({ ar: 'هذه الرسالة إمبد، استخدم `edit embed`.', en: 'That message is an embed — use `edit embed`.' }));
            const ans = await askText(ctx, { title: 'تعديل الرسالة', label: 'النص الجديد', current: msg.content, max: 2000 }); if (!ans) return;
            await msg.edit({ content: ans.text.slice(0, 2000), allowedMentions }); ctx.log('edit', { extra: `#${ch.name}` });
            return ans.done(`${E.success} ${ctx.t({ ar: 'تم تعديل الرسالة.', en: 'Message edited.' })}`);
        }
        const old = msg.embeds[0]; if (!old) return ctx.warn(ctx.t({ ar: 'هذه الرسالة ليس فيها إمبد، استخدم `edit say`.', en: 'That message has no embed — use `edit say`.' }));
        const image = ctx.getString('image'); if (image && image.toLowerCase() !== 'none' && !isUrl(image)) return ctx.warn(ctx.t({ ar: 'رابط الصورة غير صالح.', en: 'Invalid image link.' }));
        const ans = await askText(ctx, { title: 'تعديل الإمبد', label: 'الوصف الجديد', current: old.description || '', max: 4000, allowSkip: true }); if (!ans) return;
        const e = EmbedBuilder.from(old); if (ans.text != null) e.setDescription(ans.text.slice(0, 4000) || null);
        const title = ctx.getString('title'); if (title) e.setTitle(title.toLowerCase() === 'none' ? null : title.slice(0, 256));
        if (ctx.getString('color')) e.setColor(ctx.getString('color')); if (image) e.setImage(image.toLowerCase() === 'none' ? null : image);
        await msg.edit({ embeds: [e], allowedMentions }); ctx.log('edit', { extra: `#${ch.name} embed` });
        return ans.done(`${E.success} ${ctx.t({ ar: 'تم تعديل الإمبد.', en: 'Embed edited.' })}`);
    },
};
