const C = require('../../core/cases'); const E = require('../../config/emojis');
const idOpt = { name: 'id', type: 'string', required: true, pos: 0, description: { ar: 'رقم القضية (مثل 51FeoMb)', en: 'Case ID (e.g. 51FeoMb)' } };
module.exports = {
    name: 'case', aliases: ['قضية'], discordPermissions: ['ModerateMembers'],
    description: { ar: 'إدارة قضايا التحذير: عرض تفاصيل قضية أو تعديلها أو حذفها', en: 'Manage warning cases: view, edit or delete a case' },
    subcommands: [
        { name: 'info', description: { ar: 'عرض تفاصيل قضية بالكامل', en: 'Show the full details of a case' }, options: [idOpt] },
        { name: 'edit', description: { ar: 'تعديل قضية: السبب أو المدة بالأيام أو الدليل', en: 'Edit a case: reason, length in days or evidence' }, options: [idOpt,
            { name: 'days', type: 'integer', min: 0, max: 365, pos: 1, description: { ar: 'المدة الجديدة بالأيام (0 = دائم)', en: 'New length in days (0 = permanent)' } },
            { name: 'reason', type: 'string', rest: true, pos: 2, description: { ar: 'السبب الجديد', en: 'New reason' } },
            { name: 'evidence', type: 'string', pos: 3, description: { ar: 'الدليل الجديد (رابط أو ملاحظة)', en: 'New evidence (link or note)' } }] },
        { name: 'delete', description: { ar: 'حذف قضية نهائيًا من السجل (ويُلغى التحذير للعضو)', en: 'Delete a case permanently (the warning is cancelled)' }, options: [idOpt] },
    ],
    async run(ctx) {
        const g = ctx.guild.id; const id = ctx.getString('id').trim(); const c = C.get(g, id);
        if (!c) return ctx.warn(ctx.t({ ar: 'لم أجد قضية بهذا الرقم.', en: 'No case with that ID.' }));
        if (ctx.sub === 'info') return ctx.reply({ ...C.infoPanel(c), allowedMentions: { parse: [] } });
        const target = await ctx.client.users.fetch(c.userId).catch(() => null);
        if (ctx.sub === 'delete') {
            await C.remove(g, id); await C.pushDm(ctx.client, ctx.guild, c, 'deleted');
            if (c.panel) { try { const ch = await ctx.client.channels.fetch(c.panel.channelId); const m = await ch.messages.fetch(c.panel.messageId); await m.edit(C.modPanel(c, { state: 'deleted', by: ctx.user.id })); } catch {} }
            ctx.log('case-delete', { target, extra: `${E.case} ${id}` });
            return ctx.ok(ctx.t({ ar: `تم حذف القضية \`${id}\`.`, en: `Case \`${id}\` deleted.` }));
        }
        const days = ctx.getInteger('days'); const reason = ctx.getString('reason'); const evidence = ctx.getString('evidence');
        if (days == null && !reason && !evidence) return ctx.warn(ctx.t({ ar: 'اكتب شيئًا للتعديل: المدة أو السبب أو الدليل.', en: 'Provide something to change: days, reason or evidence.' }));
        const upd = { ...c, ...(reason ? { reason: reason.trim().slice(0, 1000) } : {}), ...(evidence ? { evidence: evidence.trim().slice(0, 1000) } : {}) };
        if (days != null) { upd.days = days; upd.expiresAt = days > 0 ? c.createdAt + days * 864e5 : null; }
        await C.save(g, upd); await C.pushDm(ctx.client, ctx.guild, upd);
        if (c.panel) { try { const ch = await ctx.client.channels.fetch(c.panel.channelId); const m = await ch.messages.fetch(c.panel.messageId); await m.edit(C.modPanel(upd)); } catch {} }
        ctx.log('case-edit', { target, extra: `${E.case} ${id}` });
        return ctx.ok(ctx.t({ ar: `تم تعديل القضية \`${id}\`.`, en: `Case \`${id}\` updated.` }));
    },
};
