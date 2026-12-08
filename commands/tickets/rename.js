const { base, fail, T } = require('./_helpers');
module.exports = {
    name: 'rename', aliases: ['اسم'], discordPermissions: [],
    description: { ar: 'تغيير اسم التذكرة الحالية', en: 'Rename the current ticket' },
    options: [{ name: 'name', type: 'string', required: true, rest: true, description: { ar: 'الاسم الجديد', en: 'New name' } }],
    async run(ctx) { const r = await T.renameTicket({ ...base(ctx), name: ctx.getString('name') }); return r.ok ? ctx.reply(r.text) : fail(ctx, r); },
};
