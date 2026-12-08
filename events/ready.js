const E = require('../config/emojis');
const { Client, ActivityType, Events, EmbedBuilder } = require("discord.js");

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        const logChannelId = "1290693445609853010";
        const logChannel = await client.channels.fetch(logChannelId).catch(() => null);

        if (!logChannel) {
            console.error("❌ لم يتم العثور على الروم المحدد.");
            return;
        }

        const embed = new EmbedBuilder()
            .setTitle(`${E.stats} تقرير تشغيل البوت - السيرفرات والأعضاء`)
            .setColor(0x00FF00)
            .setTimestamp()
            .setFooter({ text: `إجمالي السيرفرات: ${client.guilds.cache.size}` });

        let description = "";

        for (const [id, guild] of client.guilds.cache) {
            // تقرير مختصر فقط (الاسم + عدد الأعضاء). تم إيقاف إنشاء روابط دعوة دائمة لكل سيرفر:
            // ده بيخالف سياسة مطوري ديسكورد ومش مناسب للخصوصية (ممكن يتفعل يدويًا من الأدمن بس).
            description += `${E.success} **${guild.name}**\n${E.members} الأعضاء: \`${guild.memberCount}\`\n\n`;
        }

        // التأكد من عدم تجاوز حد الـ 4096 حرف للـ Embed
        embed.setDescription(description.slice(0, 4096));
        await logChannel.send({ embeds: [embed] });

        // تفعيل الـ Activity
        const statuses = ['Developer: joox.10', '/help'];
        setInterval(() => {
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
            client.user.setActivity(randomStatus, { type: ActivityType.Playing });
        }, 10000);

        client.user.setStatus("online");
        console.log(`🎉 البوت يعمل الآن باسم ${client.user.tag}`);
    },
};