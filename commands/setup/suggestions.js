const { Database } = require('../../db'); const { isUrl, textChannel, room, line } = require('./_util');
const db = new Database('/Json-db/Bots/suggestionsDB.json');
module.exports = {
    name: 'suggestions', aliases: ['اقتراحات'], discordPermissions: ['Administrator'], botPermissions: ['SendMessages', 'ManageMessages'],
    description: { ar: 'اقتراحات الأعضاء: كل رسالة في روم الاقتراحات تتحول إلى اقتراح للتصويت (أزرار أو رياكشن)', en: 'Member suggestions: every message in the suggestions channel becomes a votable suggestion (buttons or reactions)' },
    subcommands: [
        { name: 'room', description: { ar: 'تحديد روم الاقتراحات', en: 'Set the suggestions channel' }, options: [room('روم الاقتراحات', 'The suggestions channel')] },
        { name: 'line', description: { ar: 'تحديد الخط الذي يُرسَل بعد كل اقتراح', en: 'Set the line sent after each suggestion' }, options: [line('الخط', 'the line')] },
        { name: 'mode', description: { ar: 'شكل الاقتراحات: أزرار أو رياكشن، مع خيار فتح خيط للنقاش', en: 'Style: buttons or reactions, with an optional discussion thread' }, options: [
            { name: 'mode', type: 'string', required: true, description: { ar: 'طريقة التصويت', en: 'Voting method' }, choices: [{ name: { ar: 'أزرار', en: 'buttons' }, value: 'buttons' }, { name: { ar: 'رياكشن', en: 'reactions' }, value: 'reactions' }] },
            { name: 'thread', type: 'string', description: { ar: 'فتح خيط نقاش لكل اقتراح', en: 'Open a discussion thread for each suggestion' }, choices: [{ name: { ar: 'تفعيل', en: 'enabled' }, value: 'enabled' }, { name: { ar: 'تعطيل', en: 'disabled' }, value: 'disabled' }] }] },
    ],
    async run(ctx) {
        const g = ctx.guild.id;
        if (ctx.sub === 'room') { const ch = ctx.getChannel('room'); if (!textChannel(ch)) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' })); await db.set(`suggestions_room_${g}`, ch.id); return ctx.ok(ctx.t({ ar: `روم الاقتراحات: ${ch}`, en: `Suggestions channel: ${ch}` })); }
        if (ctx.sub === 'line') { const u = ctx.getString('line').trim(); if (!isUrl(u)) return ctx.warn(ctx.t({ ar: 'الرابط غير صالح، يجب أن يبدأ بـ https.', en: 'Invalid link.' })); await db.set(`line_${g}`, u); return ctx.ok(ctx.t({ ar: 'تم تحديد الخط.', en: 'Line saved.' })); }
        const mode = ctx.getString('mode'); const thread = ctx.getString('thread'); await db.set(`suggestion_mode_${g}`, mode); if (thread) await db.set(`thread_mode_${g}`, thread);
        return ctx.ok(ctx.t({ ar: `الاقتراحات: ${mode === 'buttons' ? 'أزرار' : 'رياكشن'}${thread ? ` — الخيط ${thread === 'enabled' ? 'مفعّل' : 'معطّل'}` : ''}`, en: `Suggestions: ${mode}${thread ? ` — thread ${thread}` : ''}` }));
    },
};
