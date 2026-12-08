/**
 * رسالة الترحيب داخل التذكرة: إمبد أو نص عادي، وفي الحالتين تقدر تضيف صورة.
 * Type = 'embed' | 'text'   • Image = رابط صورة (اختياري)   • Internal = نص الترحيب
 */
const { EmbedBuilder } = require('discord.js');

const isUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch { return false; } };

function render({ user, guild, data }) {
    const mention = `${user}${data.Support ? `,<@&${data.Support}>` : ''}`;
    const image = isUrl(data.Image) ? data.Image : null;
    const allowedMentions = { users: [user.id], roles: data.Support ? [String(data.Support)] : [] };
    if (data.Type === 'text') {
        // نص عادي + الصورة تحته كمرفق
        return { content: `${mention}\n${data.Internal || ''}`.slice(0, 2000), files: image ? [image] : [], allowedMentions };
    }
    const embed = new EmbedBuilder().setColor(0x5865f2).setDescription(`${data.Internal || '\u200b'}`.slice(0, 4000))
        .setFooter({ text: user.tag || user.username, iconURL: user.displayAvatarURL() })
        .setAuthor({ name: guild.name, iconURL: guild.iconURL() || undefined }).setTimestamp();
    if (image) embed.setImage(image);
    return { content: mention, embeds: [embed], allowedMentions };
}

module.exports = { render, isUrl };
