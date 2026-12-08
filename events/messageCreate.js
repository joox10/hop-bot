const messageLinkRegex = /https:\/\/(?:ptb\.|canary\.)?discord\.com\/channels\/(\d+)\/(\d+)\/(\d+)/;

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    if (message.author.bot || message.webhookId || !message.guild) return;

    // إنشاء قفل مشترك على مستوى البوت بالكامل (client)
    if (!message.client._quoteLock) {
      message.client._quoteLock = new Set();
    }

    // إذا كان هناك مستمع آخر في index.js بدأ بمعالجة هذه الرسالة للتو، توقف فوراً
    if (message.client._quoteLock.has(message.id)) return;

    const match = message.content.match(messageLinkRegex);
    if (!match) return;

    // حجز ID الرسالة فوراً على مستوى البوت كله
    message.client._quoteLock.add(message.id);
    setTimeout(() => message.client._quoteLock.delete(message.id), 15000);

    const [, guildId, channelId, messageId] = match;
    if (guildId !== message.guild.id) return;
    // الاقتباس يتوقف لو الأدمن عمل h!quotes off
    if (require('../core/store').settingsDB.get(`quotes_off_${message.guild.id}`)) return;

    try {
      const targetChannel = await message.guild.channels.fetch(channelId).catch(() => null);
      if (!targetChannel || !targetChannel.isTextBased()) return;

      // حماية الخصوصية: ما نقتبسش من روم صاحب الرابط ما يقدرش يشوفه
      const need = require('discord.js').PermissionsBitField.Flags;
      if (!targetChannel.permissionsFor(message.member)?.has([need.ViewChannel, need.ReadMessageHistory])) return;
      const targetMessage = await targetChannel.messages.fetch(messageId).catch(() => null);
      if (!targetMessage) return;

      const webhooks = await message.channel.fetchWebhooks();
      let webhook = webhooks.find(
        (wh) => wh.owner?.id === message.client.user.id || wh.name === 'Auto-Quote'
      );

      if (!webhook) {
        webhook = await message.channel.createWebhook({ name: 'Auto-Quote' });
      }

      const displayName =
        targetMessage.member?.displayName ||
        targetMessage.author.globalName ||
        targetMessage.author.username;

      const webhookUsername = `${displayName} (@${targetMessage.author.username})`.slice(0, 80);

      await webhook.send({
        content: targetMessage.content || null,
        username: webhookUsername,
        avatarURL: targetMessage.author.displayAvatarURL({ extension: 'png', size: 256 }),
        files: targetMessage.attachments.map((att) => att.url),
        embeds: targetMessage.embeds,
        allowedMentions: { parse: [] }
      });
    } catch (error) {
      console.error('خطأ في نظام اقتباس الرسائل:', error);
    }
  },
};