
const E = require('../config/emojis');
const { ActivityType, Events, EmbedBuilder } = require("discord.js");

module.exports = {
    name: Events.ClientReady,
    once: true,

    async execute(client) {
        //------------- تقرير تشغيل البوت --------------//
        const logChannelId = "1577734112075059350";
        const logChannel = await client.channels.fetch(logChannelId).catch(() => null);

        if (!logChannel) {
            console.error("❌ لم يتم العثور على روم اللوج.");
        } else {
            const embed = new EmbedBuilder()
                .setTitle(`${E.stats} تقرير تشغيل البوت - السيرفرات والأعضاء`)
                .setColor(0x00FF00)
                .setTimestamp()
                .setFooter({
                    text: `إجمالي السيرفرات: ${client.guilds.cache.size}`
                });

            let description = "";

            for (const guild of client.guilds.cache.values()) {
                const entry =
                    `${E.success} **${guild.name}**\n` +
                    `${E.members} الأعضاء: \`${guild.memberCount}\`\n\n`;

                if (description.length + entry.length > 4000) {
                    description += "\n... تم اختصار القائمة بسبب حد طول الرسالة.";
                    break;
                }

                description += entry;
            }

            embed.setDescription(description || "لا توجد سيرفرات.");
            await logChannel.send({ embeds: [embed] }).catch(console.error);
        }

        //------------- Presence البوت --------------//
        const applyPresence = () => {
            const statuses = [
                `/help • joox.is-a.dev • ${client.guilds.cache.size} servers`,
                `Developer: @joox.10 • h!help`,
            ];

            client.user.setPresence({
                status: "online",
                activities: [{
                    name: statuses[Math.floor(Math.random() * statuses.length)],
                    type: ActivityType.Playing
                }],
            });
        };

        applyPresence();
        setInterval(applyPresence, 15000);

        console.log(`🎉 البوت يعمل الآن باسم ${client.user.tag}`);
    },
};
