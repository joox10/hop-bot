const { setLang } = require('../../core/store');
module.exports = {
    name: 'lang',
    description: { ar: 'تغيير لغة البوت في السيرفر (عربي / إنجليزي)', en: 'Change the bot language in this server (Arabic / English)' },
    aliases: ['لغة'],
    discordPermissions: ['ManageGuild'],
    options: [{ name: 'language', type: 'string', required: true, description: { ar: 'اللغة', en: 'Language' },
        choices: [{ name: { ar: 'العربية', en: 'Arabic' }, value: 'ar' }, { name: { ar: 'English', en: 'English' }, value: 'en' }] }],
    async run(ctx) {
        const lang = ctx.getString('language') === 'en' ? 'en' : 'ar';
        await setLang(ctx.guild.id, lang);
        return ctx.reply(lang === 'en' ? 'Language set to **English**.' : 'تم ضبط اللغة على **العربية**.');
    },
};
