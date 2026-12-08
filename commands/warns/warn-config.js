const { panel } = require('../../core/ui'); const C = require('../../core/cases'); const E = require('../../config/emojis');
module.exports = {
    name: 'warn-config', aliases: ['اعدادات-التحذيرات'], discordPermissions: ['ManageGuild'],
    description: { ar: 'إعدادات التحذيرات: المدة الافتراضية، وإرسال إشعار الخاص للعضو (لا توجد عقوبات تلقائية)', en: 'Warning settings: default length and DM notice (no automatic punishments)' },
    options: [
        { name: 'action', type: 'string', required: true, pos: 0, description: { ar: 'الإعداد المراد تغييره', en: 'The setting to change' },
          choices: [{ name: { ar: 'المدة الافتراضية بالأيام', en: 'default days' }, value: 'days' }, { name: { ar: 'إشعار الخاص للعضو', en: 'DM notice' }, value: 'dm' }, { name: { ar: 'عرض الإعدادات', en: 'show' }, value: 'list' }] },
        { name: 'value', type: 'integer', min: 0, max: 365, pos: 1, description: { ar: 'القيمة: عدد الأيام، أو 1 للتشغيل و0 للإيقاف مع إشعار الخاص', en: 'Value: days, or 1 on / 0 off for the DM notice' } },
    ],
    async run(ctx) {
        const g = ctx.guild.id; const a = ctx.getString('action'); const v = ctx.getInteger('value');
        if (a === 'days') { if (v == null) return ctx.warn(ctx.t({ ar: 'اكتب عدد الأيام.', en: 'Provide the number of days.' })); await C.setConf(g, { days: v }); return ctx.ok(ctx.t({ ar: `المدة الافتراضية للتحذير: ${C.daysText(v)}.`, en: `Default warning length: ${v} day(s).` })); }
        if (a === 'dm') { if (v == null) return ctx.warn(ctx.t({ ar: 'اكتب 1 للتشغيل أو 0 للإيقاف.', en: 'Write 1 (on) or 0 (off).' })); await C.setConf(g, { dm: v !== 0 }); return ctx.ok(ctx.t({ ar: v !== 0 ? 'سيصل العضو إشعار في الخاص.' : 'لن يصل العضو إشعار في الخاص.', en: v !== 0 ? 'Members will get a DM.' : 'No DM will be sent.' })); }
        const c = C.conf(g);
        return ctx.reply(panel({ accent: 0xfee75c, title: `${E.warn} ${ctx.t({ ar: 'إعدادات التحذيرات', en: 'Warning settings' })}`, body: `**المدة الافتراضية:** ${C.daysText(c.days)}\n**إشعار الخاص:** ${c.dm ? E.success : E.error}\n-# لا توجد عقوبات تلقائية؛ النظام توثيق وقضايا فقط.` }));
    },
};
