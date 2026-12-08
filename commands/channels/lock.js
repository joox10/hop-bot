const E = require('../../config/emojis');
module.exports = {
    name: 'lock', aliases: ['قفل'],
    description: { ar: 'قفل روم (منع الأعضاء من الكتابة)', en: 'Lock a channel (members cannot send messages)' },
    discordPermissions: ['ManageChannels'], botPermissions: ['ManageChannels'],
    options: [{ name: 'channel', type: 'channel', description: { ar: 'الروم (الافتراضي: الحالي)', en: 'Channel (default: current)' } }],
    async run(ctx) {
        const ch = ctx.getChannel('channel') || ctx.channel;
        if (!ch.permissionOverwrites) return ctx.warn(ctx.t({ ar: 'هذا النوع من الرومات غير مدعوم.', en: 'This channel type is not supported.' }));
        // null = يرجّع الصلاحية للوضع الافتراضي (مش true) عشان ما نكسرش صلاحيات الكاتيجوري
        await ch.permissionOverwrites.edit(ctx.guild.roles.everyone, { SendMessages: false }, { reason: `lock by ${ctx.user.tag}` });
        ctx.log('lock', { extra: `#${ch.name}` });
        return ctx.reply(ctx.t({ ar: `${E.lock} تم قفل الروم: ${ch}`, en: `${ch} has been locked` }));
    },
};
