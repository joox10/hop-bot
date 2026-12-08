const E = require('../config/emojis');
const { 
  Events, ButtonBuilder, ActionRowBuilder, ButtonStyle 
} = require("discord.js");
const { Database } = require('../db');

const rolesDB = new Database("/Json-db/Bots/systemDB.json");

module.exports = (client27) => {
  client27.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isButton()) {
      const [prefix, guildId, roleId] = interaction.customId.split("_");

      if (prefix !== "getrole") return; 

      const role = interaction.guild.roles.cache.get(roleId);
      if (!role) {
        return interaction.reply({
          content: `${E.error} **عذرًا، هذه الرتبة غير موجودة.**`,
          ephemeral: true,
        });
      }

      const member = interaction.member;

      if (member.roles.cache.has(roleId)) {
        await member.roles.remove(roleId);
        await interaction.reply({
          content: `${E.trash} **تمت إزالة الرتبة ${role.name} منك.**`,
          ephemeral: true,
        });
      } else {
        await member.roles.add(roleId);
        await interaction.reply({
          content: `${E.success} **تم منحك الرتبة ${role.name}!**`,
          ephemeral: true,
        });
      }
    }
  });
};
