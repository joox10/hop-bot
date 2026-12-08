const { base, fail, T } = require('./_helpers');
module.exports = {
    name: 'ticket-user', aliases: ['عضو-تذكرة'], discordPermissions: [],
    description: { ar: 'إضافة عضو للتذكرة الحالية أو إزالته منها (لفريق الدعم)', en: 'Add or remove a member from the current ticket (support team)' },
    subcommands: [
        { name: 'add', description: { ar: 'إضافة عضو للتذكرة الحالية', en: 'Add a member to this ticket' }, options: [{ name: 'user', type: 'user', required: true, description: { ar: 'العضو أو الآيدي', en: 'Member or ID' } }] },
        { name: 'remove', description: { ar: 'إزالة عضو من التذكرة الحالية', en: 'Remove a member from this ticket' }, options: [{ name: 'user', type: 'user', required: true, description: { ar: 'العضو أو الآيدي', en: 'Member or ID' } }] },
    ],
    async run(ctx) {
        const u = await ctx.getUser('user'); if (!u) return ctx.fail(ctx.sys('userNotFound'));
        const r = await T.setMember({ ...base(ctx), memberId: u.id, add: ctx.sub === 'add' }); return r.ok ? ctx.reply(r.text) : fail(ctx, r);
    },
};
