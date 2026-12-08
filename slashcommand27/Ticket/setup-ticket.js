const E = require('../../config/emojis');
const { 
    SlashCommandBuilder, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    PermissionsBitField, 
    ChannelType,
    MessageFlags
} = require('discord.js');
const crypto = require('crypto');
const { Database } = require('../../db');
const db = new Database("/Json-db/Bots/ticketDB");

const isValidUrl = (url) => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-ticket')
        .setDescription('تثبيت التذكرة')
        .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator)
        .addStringOption(option =>
            option.setName('button_name')
                .setDescription('اسم الزر')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('button_color')
                .setDescription('لون الزر')
                .addChoices(
                    { name: 'Red', value: 'Danger' },
                    { name: 'Green', value: 'Success' },
                    { name: 'Blue', value: 'Primary' },
                    { name: 'Gray', value: 'Secondary' }
                )
                .setRequired(true))
        .addRoleOption(option =>
            option.setName('support_role')
                .setDescription('رتبة الدعم')
                .setRequired(true))
        .addChannelOption(option =>
            option.setName('category')
                .setDescription('الكاتيجوري')
                .addChannelTypes(ChannelType.GuildCategory)
                .setRequired(true))
        .addStringOption(option =>
            option.setName('welcome-type')
                .setDescription('نوع رسالة الترحيب')
                .setRequired(true)
                .addChoices(
                    { name: 'Embed', value: 'embed' },
                    { name: 'Message', value: 'message' }
                ))
        .addStringOption(option =>
            option.setName('ask')
                .setDescription('السؤال عن سبب فتح التكت ؟')
                .setRequired(true)
                .addChoices(
                    { name: 'On', value: 'on' },
                    { name: 'Off', value: 'off' }
                ))
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('الروم المراد إرسال البانل فيه (اختياري - الافتراضي نفس الروم)')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(false))
        .addStringOption(option =>
            option.setName('ticket_name')
                .setDescription('عنوان الامبد')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('ticket_color')
                .setDescription('لون الامبد')
                .addChoices(
                    { name: 'Gray (Default)', value: '#808080' },
                    { name: 'Blue', value: '#3498db' },
                    { name: 'Green', value: '#2ecc71' },
                    { name: 'Red', value: '#e74c3c' },
                    { name: 'Gold', value: '#f1c40f' },
                    { name: 'Dark / Black', value: '#2b2d31' }
                )
                .setRequired(false))
        .addBooleanOption(option =>
            option.setName('thumbnail')
                .setDescription('إظهار صورة السيرفر كصورة مصغرة؟')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('ticket_image')
                .setDescription('رابط صورة الامبد')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('welcome_image')
                .setDescription('رابط صورة تظهر داخل رسالة الترحيب في التذكرة (إمبد أو نص)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('emoji')
                .setDescription('إيموجي للزر')
                .setRequired(false)),

    async execute(interaction) {
        const targetChannel = interaction.options.getChannel('channel') || interaction.channel;
        const name = interaction.options.getString('ticket_name');
        const color = interaction.options.getString('ticket_color') || '#808080';
        const buttonName = interaction.options.getString('button_name');
        const supportRole = interaction.options.getRole('support_role');
        const category = interaction.options.getChannel('category');
        const image = interaction.options.getString('ticket_image');
        const buttonColor = interaction.options.getString('button_color');
        const thumbnail = interaction.options.getBoolean('thumbnail') ?? false;
        const emoji = interaction.options.getString('emoji');
        const messageType = interaction.options.getString('welcome-type');
        const askOption = interaction.options.getString('ask');
        const welcomeImage = interaction.options.getString('welcome_image');
        if (welcomeImage && !isValidUrl(welcomeImage)) {
            return interaction.reply({ content: `${E.error} رابط صورة الترحيب غير صالح.`, flags: MessageFlags.Ephemeral });
        }

        // 1. التحقق من رابط الصورة
        if (image && !isValidUrl(image)) {
            return interaction.reply({ content: `${E.error} رابط الصورة غير صالح.`, flags: MessageFlags.Ephemeral });
        }

        // 2. تجهيز الزر والتحقق من الإيموجي مبكراً
        const randomId = `ticket_${crypto.randomUUID().slice(0, 8)}`;
        const button = new ButtonBuilder()
            .setCustomId(randomId)
            .setLabel(buttonName)
            .setStyle(ButtonStyle[buttonColor]);

        if (emoji) {
            try {
                button.setEmoji(emoji);
            } catch {
                return interaction.reply({ content: `${E.error} الإيموجي المدخل غير صالح.`, flags: MessageFlags.Ephemeral });
            }
        }

        const filter = m => m.author.id === interaction.user.id;

        try {
            // الخطوة الأولى: طلب محتوى البانل
            await interaction.reply({ 
                content: '1️⃣ من فضلك قم بإرسال **محتوى رسالة بانل التكت** الآن في الشات (لديك دقيقة):', 
                flags: MessageFlags.Ephemeral 
            });

            const panelCollected = await interaction.channel.awaitMessages({ filter, max: 1, time: 60000, errors: ['time'] });
            const panelMsg = panelCollected.first();
            const panelContent = panelMsg.content;
            await panelMsg.delete().catch(() => {}); // حذف رسالة الأدمن لتنظيف الشات

            // الخطوة الثانية: طلب رسالة الترحيب الداخلية
            await interaction.followUp({ 
                content: '2️⃣ الآن، قم بإرسال **رسالة الترحيب داخل التذكرة** في الشات (لديك دقيقة):', 
                flags: MessageFlags.Ephemeral 
            });

            const welcomeCollected = await interaction.channel.awaitMessages({ filter, max: 1, time: 60000, errors: ['time'] });
            const welcomeMsg = welcomeCollected.first();
            const welcomeContent = welcomeMsg.content;
            await welcomeMsg.delete().catch(() => {}); // حذف رسالة الأدمن لتنظيف الشات

            // بناء وإرسال الـ Embed
            const guildIcon = interaction.guild.iconURL();
            const embed = new EmbedBuilder()
                .setColor(color)
                .setDescription(panelContent)
                .setAuthor({ name: interaction.guild.name, iconURL: guildIcon })
                .setFooter({ text: interaction.guild.name, iconURL: guildIcon })
                .setTimestamp();

            if (name) embed.setTitle(name);
            if (thumbnail && guildIcon) embed.setThumbnail(guildIcon);
            if (image) embed.setImage(image);

            const row = new ActionRowBuilder().addComponents(button);
            await targetChannel.send({ embeds: [embed], components: [row] });

            // الحفظ في قاعدة البيانات (لاحظ استخدام targetChannel.id ليتطابق مع مكان إرسال البانل)
            await db.set(`Ticket_${targetChannel.id}_${randomId}`, {
                Support: supportRole.id,
                Category: category.id,
                Internal: welcomeContent,
                Type: messageType,
                Image: welcomeImage || null,
                Ask: askOption
            });

            await interaction.followUp({ 
                content: `${E.success} تم تثبيت التذكرة بنجاح في ${targetChannel}!`, 
                flags: MessageFlags.Ephemeral 
            });

        } catch (err) {
            // في حال انتهاء الوقت (60 ثانية بدون رد)
            await interaction.followUp({ 
                content: `${E.duration} انتهى الوقت المحدد ولم يتم إرسال الرسالة، حاول مجدداً.`, 
                flags: MessageFlags.Ephemeral 
            }).catch(() => {});
        }
    }
};