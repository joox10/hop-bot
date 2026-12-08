const P = require('./_perms'), S = require('./_shortcut'), L = require('./_lang'), Q = require('./_quotes');
const parts = { shortcut: S, perms: P, lang: L, quotes: Q };
const SUBDESC = {
    shortcut: { ar: 'اختصارات الأوامر: إضافة كلمة مختصرة لأي أمر أو حذفها أو عرضها', en: 'Command shortcuts: add, remove or list a short word for any command' },
    perms: { ar: 'صلاحيات الرتب: حدّد أي رتبة تستطيع استخدام كل أمر، أو عطّل الأمر', en: 'Role permissions: choose which roles can use each command, or disable it' },
    lang: { ar: 'لغة البوت في هذا السيرفر: العربية أو الإنجليزية', en: "The bot's language in this server: Arabic or English" },
    quotes: { ar: 'الاقتباس التلقائي لروابط الرسائل: تشغيل أو إيقاف', en: 'Automatic quoting of message links: on or off' },
};
module.exports = {
    name: 'settings', aliases: ['اعدادات'], discordPermissions: ['ManageGuild'],
    // اختصارات قصيرة: h!perms و h!shortcut و h!lang و h!quotes بتشتغل زي ما اتعودت
    subAliases: { shortcut: 'shortcut', 'اختصار': 'shortcut', perms: 'perms', 'صلاحيات': 'perms', lang: 'lang', 'لغة': 'lang', quotes: 'quotes', 'اقتباس': 'quotes' },
    description: { ar: 'إعدادات السيرفر: الاختصارات، صلاحيات الرتب لكل أمر، لغة البوت، والاقتباس التلقائي', en: 'Server settings: shortcuts, per-command role permissions, bot language and auto quoting' },
    subcommands: Object.entries(parts).map(([name, m]) => ({ name, description: SUBDESC[name], options: m.options })),
    async run(ctx) {
        if (ctx.sub === 'perms' && !ctx.member.permissions.has('Administrator') && ctx.user.id !== ctx.guild.ownerId)
            return ctx.deny(ctx.t({ ar: 'صلاحيات الرتب لمدير السيرفر فقط.', en: 'Role permissions are for server administrators only.' }));
        return parts[ctx.sub].run(ctx);
    },
};
