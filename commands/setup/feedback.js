const { Database } = require('../../db'); const { panel } = require('../../core/ui'); const E = require('../../config/emojis');
const { isUrl, textChannel, room, line } = require('./_util');
const db = new Database('/Json-db/Bots/feedbackDB.json');
module.exports = {
    name: 'feedback', aliases: ['اراء'], discordPermissions: ['Administrator'], botPermissions: ['SendMessages', 'ManageMessages'],
    description: { ar: 'آراء الأعضاء: كل رسالة في روم الآراء تتحول إلى رأي منسق (إمبد أو رياكشن فقط)', en: 'Member feedback: every message in the feedback channel becomes a styled opinion (embed or reaction only)' },
    subcommands: [
        { name: 'room', description: { ar: 'تحديد روم الآراء', en: 'Set the feedback channel' }, options: [room('روم الآراء', 'The feedback channel')] },
        { name: 'line', description: { ar: 'تحديد الخط الذي يُرسَل بعد كل رأي', en: 'Set the line sent after each opinion' }, options: [line('الخط', 'the line')] },
        { name: 'mode', description: { ar: 'شكل الآراء: إمبد، أو رياكشن فقط', en: 'Opinion style: embed, or reaction only' }, options: [
            { name: 'mode', type: 'string', required: true, description: { ar: 'الشكل', en: 'Style' }, choices: [{ name: { ar: 'إمبد', en: 'embed' }, value: 'embed' }, { name: { ar: 'رياكشن فقط', en: 'reaction only' }, value: 'reactions' }] },
            { name: 'emoji', type: 'string', description: { ar: 'الإيموجي المستخدم (الافتراضي: القلب)', en: 'The emoji used (default: heart)' } }] },
    ],
    async run(ctx) {
        const g = ctx.guild.id;
        if (ctx.sub === 'room') { const ch = ctx.getChannel('room'); if (!textChannel(ch)) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' })); await db.set(`feedback_room_${g}`, ch.id); return ctx.ok(ctx.t({ ar: `روم الآراء: ${ch}`, en: `Feedback channel: ${ch}` })); }
        if (ctx.sub === 'line') { const u = ctx.getString('line').trim(); if (!isUrl(u)) return ctx.warn(ctx.t({ ar: 'الرابط غير صالح، يجب أن يبدأ بـ https.', en: 'Invalid link.' })); await db.set(`line_${g}`, u); return ctx.ok(ctx.t({ ar: 'تم تحديد الخط.', en: 'Line saved.' })); }
        const mode = ctx.getString('mode'); const emoji = (ctx.getString('emoji') || E.heart).trim().slice(0, 60);
        await db.set(`feedback_mode_${g}`, mode); await db.set(`feedback_emoji_${g}`, emoji);
        return ctx.ok(ctx.t({ ar: `شكل الآراء: ${mode === 'embed' ? 'إمبد' : 'رياكشن فقط'} ${emoji}`, en: `Opinion style: ${mode} ${emoji}` }));
    },
};
