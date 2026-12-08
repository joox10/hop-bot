const giveaway = require('../../core/giveaway');
const id = { name: 'giveawayid', type: 'string', required: true, description: { ar: 'آيدي رسالة الجيف أواي', en: 'Giveaway message ID' } };
module.exports = {
    name: 'giveaway', aliases: ['جيف'], discordPermissions: ['ManageGuild'],
    description: { ar: 'إدارة الجيف أواي: إنهاء الآن، إعادة اختيار فائزين، أو عرض الشغّال', en: 'Manage giveaways: end now, reroll winners, or list the running ones' },
    subcommands: [
        { name: 'end', description: { ar: 'إنهاء جيف أواي الآن واختيار الفائزين', en: 'End a giveaway now and pick the winners' }, options: [id] },
        { name: 'reroll', description: { ar: 'اختيار فائزين جدد (من غير تكرار الفائزين السابقين)', en: 'Pick new winners (previous winners excluded)' }, options: [id,
            { name: 'count', type: 'integer', min: 1, max: 20, description: { ar: 'عدد الفائزين الجدد (الافتراضي: نفس العدد الأصلي)', en: 'How many new winners (default: original count)' } }] },
        { name: 'list', description: { ar: 'عرض الجيف أواي الشغّال حاليًا', en: 'List running giveaways' }, options: [] },
    ],
    async run(ctx) {
        if (ctx.sub === 'list') {
            const running = giveaway.all(ctx.guild.id).filter(g => !g.ended);
            if (!running.length) return ctx.reply(ctx.t({ ar: 'لا يوجد جيف أواي شغّال.', en: 'No running giveaways.' }));
            return ctx.reply(running.map(g => `**${g.prize}** — <#${g.channelid}> — <t:${Math.floor(g.endTime / 1000)}:R> — ${g.entries.length} ${ctx.t({ ar: 'مشارك', en: 'entries' })} — \`${g.messageid}\``).join('\n'));
        }
        const mid = ctx.getString('giveawayid').trim();
        if (ctx.sub === 'end') {
            const r = await giveaway.end(ctx.client, ctx.guild, mid);
            return r.ok ? ctx.ok(ctx.t({ ar: 'تم إنهاء الجيف أواي.', en: 'Giveaway ended.' }), { ephemeral: true }) : ctx.warn(giveaway.tr(ctx.lang, r.reason === 'over' ? 'over' : 'notfound'));
        }
        const r = await giveaway.reroll(ctx.client, ctx.guild, mid, ctx.getInteger('count'));
        if (!r.ok) { const m = { notfound: ['لم أجد هذا الجيف أواي.', 'Giveaway not found.'], running: ['هذا الجيف أواي لم ينتهِ بعد.', 'Still running.'], nobody: ['لا يوجد مشاركون متاحون.', 'No eligible entries left.'] }[r.reason]; return ctx.warn(ctx.t({ ar: m[0], en: m[1] })); }
        return ctx.ok(ctx.t({ ar: 'تم اختيار فائزين جدد.', en: 'New winners picked.' }), { ephemeral: true });
    },
};
