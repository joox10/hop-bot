const { settingsDB } = require('../../core/store');
module.exports = {
    name: 'quotes', aliases: ['اقتباس'], discordPermissions: ['ManageGuild'],
    description: { ar: 'اقتباس روابط الرسائل تلقائيًا (يعمل في كل الرومات حتى الجديدة): تشغيل أو إيقاف', en: 'Automatic message-link quoting (works in every channel, including new ones): on or off' },
    options: [{ name: 'action', type: 'string', required: true, description: { ar: 'العملية', en: 'Action' },
        choices: [{ name: { ar: 'تشغيل', en: 'on' }, value: 'on' }, { name: { ar: 'إيقاف', en: 'off' }, value: 'off' }, { name: { ar: 'الحالة', en: 'status' }, value: 'status' }] }],
    async run(ctx) {
        const g = ctx.guild.id; const a = ctx.getString('action');
        if (a === 'on') { await settingsDB.delete(`quotes_off_${g}`); return ctx.ok(ctx.t({ ar: 'تم تشغيل الاقتباس التلقائي: أي رابط رسالة من هذا السيرفر يتحول لاقتباس.', en: 'Auto quoting is on.' })); }
        if (a === 'off') { await settingsDB.set(`quotes_off_${g}`, true); return ctx.ok(ctx.t({ ar: 'تم إيقاف الاقتباس التلقائي.', en: 'Auto quoting is off.' })); }
        return ctx.reply(ctx.t({ ar: `الاقتباس التلقائي: **${settingsDB.get(`quotes_off_${g}`) ? 'متوقف' : 'شغّال'}**`, en: `Auto quoting: **${settingsDB.get(`quotes_off_${g}`) ? 'off' : 'on'}**` }));
    },
};
