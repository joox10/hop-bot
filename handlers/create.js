const E = require('../config/emojis');
const { Database } = require('../db');
const db = new Database('/Json-db/Bots/ticketDB');
const { 
    StringSelectMenuOptionBuilder,
    StringSelectMenuBuilder,
    SlashCommandBuilder,
    Events,
    ActivityType,
    ModalBuilder,
    TextInputStyle,
    EmbedBuilder,
    PermissionsBitField,
    ButtonStyle,
    TextInputBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    MessageComponentCollector,
    Embed
} = require("discord.js");

module.exports = (client27) => {
    client27.on(Events.InteractionCreate, async (interaction) => {
        if ((interaction.isButton() || interaction.isStringSelectMenu()) && interaction.customId.startsWith('ticket')) {
            const customId = interaction.isStringSelectMenu() ? interaction.values[0] : interaction.customId;
        if (customId === 'reset') {
            return; 
        }
            const data = db.get(`Ticket_${interaction.channel.id}_${customId}`);
            if (!data) return interaction.reply({ content: `${E.warn} هذه اللوحة غير مضبوطة، تواصل مع الإدارة لإعادة إعدادها.`, ephemeral: true });

            if (data.Ask === 'on') {
                const modal = new ModalBuilder()
                    .setCustomId(customId + '_modal')
                    .setTitle('سبب فتح التذكرة')
                    .addComponents(
                        new ActionRowBuilder().addComponents(
                            new TextInputBuilder()
                                .setCustomId('ticket_reason')
                                .setLabel('ما هو سبب فتح التكت')
                                .setStyle(TextInputStyle.Short)
                                .setRequired(true)
                        )
                    );
                await interaction.showModal(modal);
            } else {
                createTicketChannel(interaction, data);
            }
        }

        if (interaction.isModalSubmit() && interaction.customId.endsWith('_modal')) {
            const buttonCustomId = interaction.customId.replace('_modal', '');
            const data = db.get(`Ticket_${interaction.channel.id}_${buttonCustomId}`);
            if (!data) return interaction.reply({ content: `${E.warn} هذه اللوحة غير مضبوطة، تواصل مع الإدارة لإعادة إعدادها.`, ephemeral: true });
            
            const ticketReason = interaction.fields.getTextInputValue('ticket_reason');
            createTicketChannel(interaction, data, ticketReason);
        }

    });
};

async function createTicketChannel(interaction, data, ticketReason = null) {
    await interaction.deferReply({ ephemeral: true });
    const channel = await interaction.guild.channels.create({
        name: `ticket-${interaction.user.username}`,
        type: 0,
        parent: data.Category,
        permissionOverwrites: [
            {
                id: interaction.guild.roles.everyone.id,
                deny: ['ViewChannel'],
            },
            {
                id: data.Support,
                allow: ['ViewChannel', 'SendMessages'],
            },
            {
                id: interaction.user.id,
                allow: ['ViewChannel', 'SendMessages'],
            },
        ],
    });

    const ticketTid = await require('../core/ticketid').register(interaction.guild.id, channel.id, interaction.user.id);
    await db.set(`TICKET-PANEL_${channel.id}`, { author: interaction.user.id, Support: data.Support, status: 'open', createdAt: Date.now(), tid: ticketTid });
    await channel.setTopic(`TicketOwner:${interaction.user.id}`).catch(() => {});
    await interaction.editReply({ content: `${E.success} تم إنشاء تذكرتك: ${channel}` });

    const [row, row2] = require('../core/tickets').panelRows({}, require('../core/store').getLang(interaction.guild.id));
    // رسالة الترحيب: إمبد أو نص عادي (حسب إعداد البانل) وفي الحالتين مع صورة لو متحددة
    const welcome = require('../core/welcome').render({ user: interaction.user, guild: interaction.guild, data });
    try { await channel.send({ ...welcome, components: [row, row2] }); }
    catch (e) {                                   // لو تحميل الصورة فشل نبعت من غير مرفق ومعاه الرابط
        console.error('[ticket welcome]', e.message);
        await channel.send({ ...welcome, files: [], content: `${welcome.content || ''}${data.Image ? `\n${data.Image}` : ''}`.slice(0, 2000), components: [row, row2] });
    }

    if (ticketReason) {
        const reasonEmbed = new EmbedBuilder()
            .setColor(0x5865f2)
            .setDescription(`**ما سبب فتح التذكرة ؟  : \`\`\` ${ticketReason} \`\`\`**`)
            .setTimestamp();
        
        await channel.send({ embeds: [reasonEmbed] });
    }
}