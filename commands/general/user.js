const { EmbedBuilder } = require('discord.js'); const E = require('../../config/emojis');
module.exports = {
    name: 'user', aliases: ['معلومات', 'userinfo'], discordPermissions: [],
    description: { ar: 'معلومات حساب عضو: تاريخ إنشاء الحساب والانضمام للسيرفر والرتب (له أو لشخص آخر)', en: "A member's account info: creation date, server join date and roles (yours or someone else's)" },
    options: [{ name: 'user', type: 'user', description: { ar: 'العضو (الافتراضي: أنت)', en: 'The member (default: you)' } }],
    async run(ctx) {
        const u = (await ctx.getUser('user')) || ctx.user; const m = await ctx.guild.members.fetch(u.id).catch(() => null);
        const ts = (d) => `<t:${Math.floor(d / 1000)}:R>`; const e = new EmbedBuilder().setColor(m?.displayColor || '#2b2d31')
            .setAuthor({ name: u.username, iconURL: u.displayAvatarURL() }).setThumbnail(u.displayAvatarURL({ size: 1024 }))
            .addFields({ name: `${E.id} المعرّف`, value: `\`${u.id}\``, inline: true }, { name: `${E.calendar} أُنشئ الحساب`, value: ts(u.createdTimestamp), inline: true });
        if (m) {
            const roles = [...m.roles.cache.filter(r => r.id !== ctx.guild.id).sort((a, b) => b.position - a.position).values()];
            e.addFields({ name: `${E.members} انضم للسيرفر`, value: m.joinedTimestamp ? ts(m.joinedTimestamp) : '—', inline: true },
                { name: 'أعلى رتبة', value: roles[0] ? `${roles[0]}` : '—', inline: true }, ...(m.nickname ? [{ name: 'اللقب', value: m.nickname, inline: true }] : []),
                { name: `الرتب (${roles.length})`, value: roles.slice(0, 15).map(r => `${r}`).join(' ') + (roles.length > 15 ? ` +${roles.length - 15}` : '') || '—', inline: false });
        } else e.setDescription('هذا الشخص ليس في السيرفر.');
        e.setFooter({ text: `طلب بواسطة ${ctx.user.username}`, iconURL: ctx.user.displayAvatarURL() });
        return ctx.reply({ embeds: [e], allowedMentions: { parse: [] } });
    },
};
