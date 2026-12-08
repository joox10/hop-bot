const { base, fail, T } = require('./_helpers');
const { EmbedBuilder } = require('discord.js');
module.exports = {
    name: 'claim', aliases: ['استلام', 'unclaim', 'الغاء-استلام'], discordPermissions: [],
    description: { ar: 'استلام التذكرة الحالية، وإذا كنت مستلمها بالفعل يلغي الاستلام (تبديل)', en: 'Claim the current ticket; if you already claimed it, releases it (toggle)' },
    async run(ctx) {
        const t = T.getTicket(ctx.channel); const mine = t && t.claimedBy === ctx.user.id;
        const r = await (mine ? T.unclaimTicket(base(ctx)) : T.claimTicket(base(ctx))); if (!r.ok) return fail(ctx, r);
        const msgs = await ctx.channel.messages.fetch({ limit: 50 }).catch(() => null);
        const panel = msgs?.find(m => m.author.id === ctx.client.user.id && m.components.some(row => row.components.some(c => ['claim', 'unclaim'].includes(c.customId))));
        if (panel) await panel.edit({ components: r.rows }).catch(() => {});
        return ctx.reply({ embeds: [new EmbedBuilder().setColor(0x5865f2).setDescription(r.text)] });
    },
};
