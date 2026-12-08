const E = require('../../config/emojis');
const { SlashCommandBuilder } = require('@discordjs/builders');
const cloudinary = require('cloudinary').v2;
const config = require('../../config'); // استدعاء إعدادات البوت
const { Database } = require('../../db');
const uploadsDB = new Database('/Json-db/Bots/uploadsDB.json');
const DAILY_LIMIT = parseInt(process.env.UPLOAD_DAILY_LIMIT || '5', 10);      // حد الرفع اليومي لكل عضو (الأدمن بلا حد)
const MAX_BYTES = 8 * 1024 * 1024;

// إعداد Cloudinary باستخدام config.js
cloudinary.config({
    cloud_name: config.cloudinary.cloud_name,
    api_key: config.cloudinary.api_key,
    api_secret: config.cloudinary.api_secret
});

module.exports = {
    data: new SlashCommandBuilder()
        .setName('uploadimage')
        .setDescription('ارفع صورة واحصل على رابط دائم (حد يومي لكل عضو)')
        .addAttachmentOption(option =>
            option.setName('image')
                .setDescription('الصورة التي تريد رفعها')
                .setRequired(true)
        ),
    async execute(interaction) {
        const image = interaction.options.getAttachment('image');

        // التحقق من أن الملف صورة (وحجمه مقبول)
        if (!image.contentType || !/^image\/(png|jpe?g|gif|webp)$/i.test(image.contentType)) {
            return interaction.reply({ content: `${E.error} يجب رفع صورة بصيغة PNG أو JPG أو GIF أو WEBP فقط.`, ephemeral: true });
        }
        if (image.size > MAX_BYTES) return interaction.reply({ content: `${E.error} حجم الصورة أكبر من 8 ميجابايت.`, ephemeral: true });

        // الحد اليومي لكل عضو (بيتصفّر مع بداية اليوم UTC)، والأدمن بلا حد
        const today = new Date().toISOString().slice(0, 10); const key = `u_${interaction.guild?.id || 'dm'}_${interaction.user.id}`;
        const rec = uploadsDB.get(key); const used = rec && rec.day === today ? rec.n : 0;
        const unlimited = interaction.member?.permissions?.has('Administrator');
        if (!unlimited && used >= DAILY_LIMIT) {
            const reset = Math.floor((Date.parse(today) + 864e5) / 1000);
            return interaction.reply({ content: `${E.deny} وصلت للحد اليومي (${DAILY_LIMIT} صور). يتجدد <t:${reset}:R>.`, ephemeral: true });
        }

        await interaction.deferReply(); // تأخير الرد أثناء رفع الصورة

        try {
            // رفع الصورة إلى Cloudinary
            const uploadResult = await cloudinary.uploader.upload(image.url, {
                folder: "discord_uploads", // يمكن تغييره حسب الحاجة
                resource_type: "image",
                context: { uploader: interaction.user.id, guild: interaction.guild?.id || '' }      // لتتبع إساءة الاستخدام
            });
            await uploadsDB.set(key, { day: today, n: used + 1 });                                  // نحسب الرفع الناجح فقط

            // إرسال رابط الصورة الدائم داخل Embed
            const embed = {
                color: 0x00ff00,
                title: `${E.camera} تم رفع الصورة بنجاح!`,
                description: `${E.link} **رابط الصورة:**\n\`\`\`${uploadResult.secure_url}\`\`\` `, // عرض الرابط مباشرة
                image: { url: uploadResult.secure_url },
                footer: { text: `تم الرفع بواسطة: ${interaction.user.tag}${unlimited ? '' : ` • المتبقي اليوم: ${Math.max(0, DAILY_LIMIT - used - 1)}`}` }
            };
            
            await interaction.editReply({ embeds: [embed] });            

        } catch (error) {
            console.error("خطأ أثناء رفع الصورة:", error);
            await interaction.editReply({ content: `${E.error} حدث خطأ أثناء رفع الصورة، حاول مرة أخرى لاحقًا!` });
        }
    }
};
