const { Database } = require('../../db');
const db = new Database('/Json-db/Bots/autolineDB.json');
module.exports = {
    name: 'line', slash: false, exactTriggers: ['-', 'خط'], discordPermissions: ['ManageMessages'], botPermissions: ['SendMessages', 'ManageMessages'],
    description: { ar: 'إرسال خط السيرفر: اكتب «خط» أو «-» لوحدها، فيرسل البوت الخط ثم يمسح رسالتك', en: 'Send the server line: type "خط" or "-" alone; the bot sends it and deletes your message' },
    async run(ctx) {
        const g = ctx.guild.id; const line = db.get(`line_${g}`); const mode = db.get(`line_mode_${g}`) || 'image';
        if (!line) return ctx.warn(ctx.t({ ar: 'لم يتم تحديد الخط بعد. استخدم `h!autoline line`.', en: 'No line is set. Use `h!autoline line`.' }));
        await (mode === 'link' ? ctx.channel.send({ content: `${line}` }) : ctx.channel.send({ files: [line] }));
        await ctx.message?.delete().catch(() => {});                 // نمسح «خط» / «-» بعد ما البوت يبعت الخط
    },
};
