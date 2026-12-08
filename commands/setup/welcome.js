const { Database } = require('../../db'); const { panel } = require('../../core/ui'); const E = require('../../config/emojis');
const { isUrl, textChannel, room } = require('./_util');
const systemDB = new Database('/Json-db/Bots/systemDB.json'); const nadekoDB = new Database('/Json-db/Bots/nadekoDB.json');
module.exports = {
    name: 'welcome', aliases: ['ترحيب'], discordPermissions: ['Administrator'], botPermissions: ['SendMessages'],
    description: { ar: 'الترحيب بالأعضاء الجدد (رسالة وصورة ورتبة)، ورومات المنشن التي ينادي فيها البوت العضو الجديد ثم يمسح الرسالة', en: 'Welcome new members (message, image, role), plus mention rooms where the bot pings the new member then deletes the message' },
    subcommands: [
        { name: 'set', description: { ar: 'إعداد الترحيب: الروم والرتبة والصورة (ما لا تكتبه يُمسح من الإعدادات)', en: 'Set up the welcome: channel, role and image (anything you omit is cleared)' }, options: [
            { name: 'channel', type: 'channel', required: true, description: { ar: 'روم الترحيب', en: 'Welcome channel' } },
            { name: 'role', type: 'role', description: { ar: 'رتبة تُعطى للعضو الجديد تلقائيًا', en: 'Role given to every new member' } },
            { name: 'image', type: 'string', description: { ar: 'رابط صورة تظهر في رسالة الترحيب', en: 'Image link shown in the welcome message' } }] },
        { name: 'message', description: { ar: 'نص الرسالة التي تظهر مع منشن العضو الجديد في رومات المنشن', en: 'Text shown with the new member mention in the mention rooms' }, options: [{ name: 'message', type: 'string', required: true, rest: true, description: { ar: 'نص الرسالة', en: 'Message text' } }] },
        { name: 'mention-add', description: { ar: 'إضافة روم منشن: يمنشن البوت العضو الجديد فيه ثم يمسح الرسالة', en: 'Add a mention room: the bot pings the new member there then deletes the message' }, options: [room('روم المنشن', 'The mention room')] },
        { name: 'mention-remove', description: { ar: 'إزالة روم منشن', en: 'Remove a mention room' }, options: [room('الروم المراد إزالته', 'The room to remove')] },
        { name: 'status', description: { ar: 'عرض إعدادات الترحيب الحالية', en: 'Show the current welcome settings' }, options: [] },
    ],
    async run(ctx) {
        const g = ctx.guild.id;
        if (ctx.sub === 'set') {
            const ch = ctx.getChannel('channel'); if (!textChannel(ch)) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
            const role = ctx.getRole('role'); const image = ctx.getString('image')?.trim();
            if (image && !isUrl(image)) return ctx.warn(ctx.t({ ar: 'رابط الصورة غير صالح، يجب أن يبدأ بـ https.', en: 'Invalid image link.' }));
            if (role && (role.managed || role.id === g)) return ctx.warn(ctx.t({ ar: 'لا يمكن استخدام هذه الرتبة.', en: "That role can't be used." }));
            if (role && role.position >= ctx.guild.members.me.roles.highest.position) return ctx.fail(ctx.t({ ar: 'هذه الرتبة أعلى من رتبة البوت، ارفع رتبة البوت أولًا.', en: 'That role is above mine — move my role higher first.' }));
            await systemDB.set(`welcome_channel_${g}`, ch.id);
            if (role) await systemDB.set(`welcome_role_${g}`, role.id); else await systemDB.delete(`welcome_role_${g}`);
            if (image) await systemDB.set(`welcome_image_${g}`, image); else await systemDB.delete(`welcome_image_${g}`);
            return ctx.ok(ctx.t({ ar: `تم تحديث الترحيب: ${ch}${role ? ` — الرتبة ${role.name}` : ''}${image ? ' — مع صورة' : ''}`, en: `Welcome updated: ${ch}` }));
        }
        if (ctx.sub === 'message') { await nadekoDB.set(`message_${g}`, ctx.getString('message').trim().slice(0, 1500)); return ctx.ok(ctx.t({ ar: 'تم تحديد الرسالة.', en: 'Message saved.' })); }
        if (ctx.sub === 'mention-add') {
            const ch = ctx.getChannel('room'); if (!textChannel(ch)) return ctx.warn(ctx.t({ ar: 'اختر روم كتابي.', en: 'Choose a text channel.' }));
            const rooms = nadekoDB.get(`rooms_${g}`) || []; if (rooms.includes(ch.id)) return ctx.warn(ctx.t({ ar: 'هذا الروم مضاف بالفعل.', en: 'Already added.' }));
            await nadekoDB.set(`rooms_${g}`, [...rooms, ch.id]); return ctx.ok(ctx.t({ ar: `تمت إضافة ${ch}.`, en: `${ch} added.` }));
        }
        if (ctx.sub === 'mention-remove') {
            const ch = ctx.getChannel('room'); const rooms = nadekoDB.get(`rooms_${g}`) || [];
            if (!ch || !rooms.includes(ch.id)) return ctx.warn(ctx.t({ ar: 'هذا الروم غير مضاف أصلًا.', en: "That room isn't added." }));
            await nadekoDB.set(`rooms_${g}`, rooms.filter(x => x !== ch.id)); return ctx.ok(ctx.t({ ar: `تمت إزالة ${ch}.`, en: `${ch} removed.` }));
        }
        const wc = systemDB.get(`welcome_channel_${g}`), wr = systemDB.get(`welcome_role_${g}`), wi = systemDB.get(`welcome_image_${g}`), rooms = nadekoDB.get(`rooms_${g}`) || [], msg = nadekoDB.get(`message_${g}`);
        return ctx.reply({ ...panel({ title: `${E.notification} ${ctx.t({ ar: 'إعدادات الترحيب', en: 'Welcome settings' })}`, accent: 0x5865f2, thumbnail: wi && isUrl(wi) ? wi : undefined,
            body: `**روم الترحيب:** ${wc ? `<#${wc}>` : 'غير محدد'}\n**الرتبة:** ${wr ? `<@&${wr}>` : 'لا توجد'}\n**رومات المنشن (${rooms.length}):** ${rooms.map(c => `<#${c}>`).join(' ') || 'لا يوجد'}\n**رسالة المنشن:** ${msg ? msg.slice(0, 200) : 'غير محددة'}` }), allowedMentions: { parse: [] } });
    },
};
