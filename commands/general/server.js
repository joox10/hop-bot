const { EmbedBuilder, ChannelType, PermissionsBitField: P } = require('discord.js'); const E = require('../../config/emojis'); const { panel } = require('../../core/ui');
const LEVEL = ['بدون', 'منخفض', 'متوسط', 'عالٍ', 'عالٍ جدًا'];
module.exports = {
    name: 'server', aliases: ['سيرفر'], discordPermissions: [],
    description: { ar: 'معلومات السيرفر: التاريخ والمالك والأعضاء والرومات، أو قائمة رتبه مع عدد أعضاء كل رتبة', en: 'Server info: dates, owner, members and channels — or its roles with member counts' },
    options: [{ name: 'roles', type: 'boolean', description: { ar: 'اعرض رتب السيرفر وعدد أعضاء كل رتبة (يحتاج إدارة الرتب)', en: 'Show the roles with member counts (needs Manage Roles)' } }],
    async run(ctx) {
        const g = ctx.guild;
        if (ctx.getBoolean('roles')) {
            if (!ctx.member.permissions.has(P.Flags.ManageRoles)) return ctx.deny(ctx.t({ ar: 'عرض الرتب يحتاج صلاحية إدارة الرتب.', en: 'Viewing roles needs Manage Roles.' }));
            if (g.memberCount <= 3000) await g.members.fetch().catch(() => {});                    // عشان العدّ يبقى دقيق
            const roles = [...g.roles.cache.filter(r => r.id !== g.id).sort((a, b) => b.position - a.position).values()];
            const lines = roles.slice(0, 40).map(r => `${r} — **${r.members.size}**`);
            return ctx.reply({ ...panel({ title: `${E.administrator} رتب ${g.name} (${roles.length})`, accent: 0x5865f2, body: lines.join('\n') + (roles.length > 40 ? `\n-# +${roles.length - 40} رتب أخرى` : '') + (g.memberCount > 3000 ? '\n-# الأعداد تقريبية في السيرفرات الكبيرة' : '') }), allowedMentions: { parse: [] } });
        }
        const n = (t) => g.channels.cache.filter(c => c.type === t).size;
        return ctx.reply({ embeds: [new EmbedBuilder().setColor('#2b2d31').setAuthor({ name: g.name, iconURL: g.iconURL() || undefined }).setThumbnail(g.iconURL({ size: 1024 }) || null).addFields(
            { name: `${E.id} المعرّف`, value: `\`${g.id}\``, inline: true }, { name: `${E.owner} المالك`, value: `<@${g.ownerId}>`, inline: true }, { name: `${E.calendar} أُنشئ`, value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>`, inline: true },
            { name: `${E.members} الأعضاء (${g.memberCount})`, value: `${E.sparkle} ${g.premiumSubscriptionCount || 0} بوست (المستوى ${g.premiumTier})`, inline: true },
            { name: `${E.thread} الرومات (${g.channels.cache.size})`, value: `**${n(ChannelType.GuildText)}** كتابي • **${n(ChannelType.GuildVoice)}** صوتي • **${n(ChannelType.GuildCategory)}** تصنيف`, inline: true },
            { name: `${E.administrator} الرتب`, value: `${g.roles.cache.size - 1}`, inline: true }, { name: `${E.globe} مستوى التحقق`, value: LEVEL[g.verificationLevel] ?? '—', inline: true }, { name: 'الإيموجي', value: `${g.emojis.cache.size}`, inline: true })] });
    },
};
