const { Database } = require('../../db'); const { panel } = require('../../core/ui'); const E = require('../../config/emojis');
const { isUrl, textChannel, room, line } = require('./_util');
const db = new Database('/Json-db/Bots/autolineDB.json');
const K = { chans: (g) => `line_channels_${g}`, line: (g) => `line_${g}`, mode: (g) => `line_mode_${g}` };
module.exports = {
    name: 'autoline', aliases: ['خط-تلقائي'], discordPermissions: ['Administrator'], botPermissions: ['SendMessages'],
    description: { ar: 'الخط التلقائي: يرسل البوت خطًا (صورة أو رابط) أسفل كل رسالة في الرومات التي تختارها', en: 'Auto line: the bot sends a line (image or link) under every message in the channels you choose' },
    subcommands: [
        { name: 'channel-add', description: { ar: 'إضافة روم إلى الخط التلقائي', en: 'Add a channel to the auto line' }, options: [room('الروم الذي يُرسَل فيه الخط', 'The channel that gets the line')] },
        { name: 'channel-remove', description: { ar: 'إزالة روم من الخط التلقائي', en: 'Remove a channel from the auto line' }, options: [room('الروم المراد إزالته', 'The channel to remove')] },
        { name: 'line', description: { ar: 'تحديد الخط (رابط صورة)', en: 'Set the line (image link)' }, options: [line('الخط', 'the line')] },
        { name: 'mode', description: { ar: 'طريقة إرسال الخط: صورة أو رابط', en: 'How the line is sent: image or link' }, options: [{ name: 'mode', type: 'string', required: true, description: { ar: 'طريقة الإرسال', en: 'Sending method' }, choices: [{ name: { ar: 'صورة', en: 'image' }, value: 'image' }, { name: { ar: 'رابط', en: 'link' }, value: 'link' }] }] },
        { name: 'status', description: { ar: 'عرض إعدادات الخط التلقائي الحالية', en: 'Show the current auto line settings' }, options: [] },
    ],
    async run(ctx) {
        const g = ctx.guild.id;
        if (ctx.sub === 'channel-add') {
            const ch = ctx.getChannel('room'); if (!textChannel(ch)) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
            const list = db.get(K.chans(g)) || []; if (list.includes(ch.id)) return ctx.warn(ctx.t({ ar: 'هذا الروم مضاف بالفعل.', en: 'That channel is already added.' }));
            await db.set(K.chans(g), [...list, ch.id]); return ctx.ok(ctx.t({ ar: `تمت إضافة ${ch} إلى الخط التلقائي.`, en: `${ch} added to the auto line.` }));
        }
        if (ctx.sub === 'channel-remove') {
            const ch = ctx.getChannel('room'); const list = db.get(K.chans(g)) || [];
            if (!ch || !list.includes(ch.id)) return ctx.warn(ctx.t({ ar: 'هذا الروم غير مضاف أصلًا.', en: "That channel isn't added." }));
            await db.set(K.chans(g), list.filter(x => x !== ch.id)); return ctx.ok(ctx.t({ ar: `تمت إزالة ${ch}.`, en: `${ch} removed.` }));
        }
        if (ctx.sub === 'line') {
            const url = ctx.getString('line').trim(); if (!isUrl(url)) return ctx.warn(ctx.t({ ar: 'الرابط غير صالح، يجب أن يبدأ بـ https.', en: 'Invalid link — it must start with https.' }));
            await db.set(K.line(g), url); return ctx.ok(ctx.t({ ar: 'تم تحديد الخط.', en: 'Line saved.' }));
        }
        if (ctx.sub === 'mode') { const m = ctx.getString('mode'); await db.set(K.mode(g), m); return ctx.ok(ctx.t({ ar: `سيُرسَل الخط الآن كـ ${m === 'image' ? 'صورة' : 'رابط'}.`, en: `The line will now be sent as ${m}.` })); }
        const list = db.get(K.chans(g)) || []; const l = db.get(K.line(g));
        return ctx.reply({ ...panel({ title: `${E.robot} ${ctx.t({ ar: 'الخط التلقائي', en: 'Auto line' })}`, accent: 0x5865f2, thumbnail: l && isUrl(l) ? l : undefined,
            body: `**الخط:** ${l ? `[الرابط](${l})` : 'غير محدد'}\n**الإرسال:** ${(db.get(K.mode(g)) || 'image') === 'image' ? 'صورة' : 'رابط'}\n**الرومات (${list.length}):** ${list.map(c => `<#${c}>`).join(' ') || 'لا يوجد'}` }), allowedMentions: { parse: [] } });
    },
};
