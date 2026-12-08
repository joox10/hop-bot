const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js'); const E = require('../../config/emojis');
module.exports = {
    name: 'avatar', aliases: ['افتار', 'صورة', 'banner', 'بانر'], discordPermissions: [],
    description: { ar: 'الصورة الشخصية أو البانر لك أو لشخص آخر بأعلى جودة', en: 'A profile picture or banner, yours or someone else\'s, in full quality' },
    options: [
        { name: 'user', type: 'user', pos: 0, description: { ar: 'العضو (الافتراضي: أنت)', en: 'The member (default: you)' } },
        { name: 'type', type: 'string', pos: 1, description: { ar: 'النوع (الافتراضي: الصورة الشخصية)', en: 'Type (default: avatar)' }, choices: [{ name: { ar: 'الصورة الشخصية', en: 'avatar' }, value: 'avatar' }, { name: { ar: 'البانر', en: 'banner' }, value: 'banner' }] },
    ],
    async run(ctx) {
        const asked = (await ctx.getUser('user')) || ctx.user; const wantBanner = ctx.getString('type') === 'banner' || /banner|بانر/.test(ctx.message?.content?.split(/\s/)[0] || '');
        const foot = { text: `طلب بواسطة ${ctx.user.username}`, iconURL: ctx.user.displayAvatarURL() };
        if (!wantBanner) {
            const url = asked.displayAvatarURL({ extension: 'png', size: 1024, forceStatic: false }); const m = await ctx.guild.members.fetch(asked.id).catch(() => null); const srv = m?.avatar ? m.displayAvatarURL({ extension: 'png', size: 1024, forceStatic: false }) : null;
            const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('فتح الصورة').setStyle(ButtonStyle.Link).setURL(url)); if (srv) row.addComponents(new ButtonBuilder().setLabel('صورته في هذا السيرفر').setStyle(ButtonStyle.Link).setURL(srv));
            return ctx.reply({ embeds: [new EmbedBuilder().setColor('#2b2d31').setAuthor({ name: asked.username, iconURL: asked.displayAvatarURL() }).setTitle(`${E.camera} الصورة الشخصية`).setURL(url).setImage(url).setFooter(foot)], components: [row] });
        }
        const full = await ctx.client.users.fetch(asked.id, { force: true }).catch(() => null); const url = full?.bannerURL({ extension: 'png', size: 2048, forceStatic: false });
        if (!url) return ctx.reply({ embeds: [new EmbedBuilder().setColor(full?.accentColor || '#2b2d31').setAuthor({ name: asked.username, iconURL: asked.displayAvatarURL() }).setTitle(`${E.palette} لا يملك بانر`).setDescription(full?.accentColor ? `لونه المميز: \`#${full.accentColor.toString(16).padStart(6, '0')}\`` : 'لم يضع بانر ولا لونًا مميزًا.').setFooter(foot)] });
        return ctx.reply({ embeds: [new EmbedBuilder().setColor(full.accentColor || '#2b2d31').setAuthor({ name: asked.username, iconURL: asked.displayAvatarURL() }).setTitle(`${E.pin} البانر`).setURL(url).setImage(url).setFooter(foot)],
            components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('فتح البانر').setStyle(ButtonStyle.Link).setURL(url))] });
    },
};
