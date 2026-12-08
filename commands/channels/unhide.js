const all = require('./_all');
module.exports = {
    name: 'unhide', aliases: ['اظهار'],
    description: { ar: 'إظهار روم مخفي (أو كل الرومات مع خيار all وتأكيد)', en: 'Show a hidden channel (or every channel with all, with confirmation)' },
    discordPermissions: ['ManageChannels'], botPermissions: ['ManageChannels'],
    options: [
        { name: 'channel', type: 'channel', description: { ar: 'الروم (الافتراضي: الحالي)', en: 'Channel (default: current)' } },
        { name: 'all', type: 'boolean', description: { ar: 'تطبيق على كل الرومات (يطلب تأكيد)', en: 'Apply to every channel (asks for confirmation)' } },
    ],
    async run(ctx) {
        if (ctx.getBoolean('all')) return all(ctx, false);
        const ch = ctx.getChannel('channel') || ctx.channel;
        if (!ch.permissionOverwrites) return ctx.warn(ctx.t({ ar: 'هذا النوع من الرومات غير مدعوم.', en: 'This channel type is not supported.' }));
        // null = يرجّع الصلاحية للوضع الافتراضي (مش true) عشان ما نكسرش صلاحيات الكاتيجوري
        await ch.permissionOverwrites.edit(ctx.guild.roles.everyone, { ViewChannel: null }, { reason: `unhide by ${ctx.user.tag}` });
        ctx.log('unhide', { extra: `#${ch.name}` });
        return ctx.reply(ctx.t({ ar: `تم إظهار الروم: ${ch}`, en: `${ch} is visible again` }));
    },
};
