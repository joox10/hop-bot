const { EmbedBuilder, PermissionsBitField: P } = require('discord.js');
const { askForm } = require('./_ask');
const COLORS = ['Red', 'Blue', 'Aqua', 'Green', 'Yellow', 'Black', 'Gold', 'White', 'Orange', 'Grey', 'DarkButNotBlack', 'Random'];
const AR = { Red: 'أحمر', Blue: 'أزرق', Aqua: 'سماوي', Green: 'أخضر', Yellow: 'أصفر', Black: 'أسود', Gold: 'ذهبي', White: 'أبيض', Orange: 'برتقالي', Grey: 'رمادي', DarkButNotBlack: 'داكن', Random: 'عشوائي' };
const isUrl = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };
module.exports = {
    name: 'embed', aliases: ['امبد', 'إمبد'], discordPermissions: ['ManageMessages'], botPermissions: ['SendMessages', 'EmbedLinks'],
    description: { ar: 'إنشاء رسالة إمبد منسقة (عنوان ووصف ولون وصورة) وإرسالها في أي روم — بالخطوات: البوت يسألك عن العنوان ثم الوصف', en: 'Create a styled embed (title, description, colour, image) and send it to any channel — step by step' },
    options: [
        { name: 'channel', type: 'channel', pos: 0, description: { ar: 'الروم المراد الإرسال فيه (الافتراضي: الروم الحالي)', en: 'Target channel (default: this channel)' } },
        { name: 'color', type: 'string', pos: 1, description: { ar: 'لون الإمبد (الافتراضي: رمادي داكن)', en: 'Embed colour' }, choices: COLORS.map(c => ({ name: { ar: AR[c], en: c }, value: c })) },
        { name: 'image', type: 'string', pos: 2, description: { ar: 'رابط صورة تظهر داخل الإمبد (يبدأ بـ https)', en: 'Image link shown inside the embed' } },
    ],
    async run(ctx) {
        const target = ctx.getChannel('channel') || ctx.channel;
        if (!target.isTextBased() || !target.send) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
        if (target.id !== ctx.channel.id && !target.permissionsFor(ctx.member)?.has([P.Flags.ViewChannel, P.Flags.SendMessages])) return ctx.deny(ctx.t({ ar: 'لا تملك صلاحية الكتابة في ذلك الروم.', en: "You can't send messages in that channel." }));
        if (!target.permissionsFor(ctx.guild.members.me)?.has([P.Flags.ViewChannel, P.Flags.SendMessages, P.Flags.EmbedLinks])) return ctx.fail(ctx.t({ ar: 'لا أملك صلاحية الإرسال أو الإمبد في ذلك الروم.', en: "I can't send embeds in that channel." }));
        const image = ctx.getString('image'); if (image && !isUrl(image)) return ctx.warn(ctx.t({ ar: 'رابط الصورة غير صالح، يجب أن يبدأ بـ https.', en: 'Invalid image link.' }));

        const r = await askForm(ctx, { title: 'إنشاء إمبد', fields: [
            { id: 'title', label: 'العنوان', style: 'short', max: 256, required: false },
            { id: 'description', label: 'الوصف', style: 'paragraph', max: 4000, required: true }] });
        if (!r) return;
        const e = new EmbedBuilder().setDescription(r.values.description.slice(0, 4000)).setColor(ctx.getString('color') || '#2b2d31');
        if (r.values.title) e.setTitle(r.values.title.slice(0, 256)); if (image) e.setImage(image);
        const allowedMentions = { parse: ctx.member.permissions.has(P.Flags.MentionEveryone) ? ['users', 'roles', 'everyone'] : ['users', 'roles'] };
        await target.send({ embeds: [e], allowedMentions }); ctx.log('embed', { extra: `#${target.name}` });
        return r.done(`✅ ${ctx.t({ ar: `تم إرسال الإمبد في ${target}`, en: `Embed sent in ${target}` })}`);
    },
};
