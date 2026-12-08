// إخفاء/إظهار كل الرومات مرة واحدة — مع تأكيد وشريط تقدم
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const E = require('../../config/emojis');

module.exports = async function bulkVisibility(ctx, hide) {
    const word = hide ? 'إخفاء' : 'إظهار';
    const channels = [...ctx.guild.channels.cache.filter(c => c.permissionOverwrites && !c.isThread?.()).values()];
    const id = `all_${ctx.user.id}_${Date.now()}`;
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`${id}_yes`).setLabel(`تأكيد ${word} ${channels.length} روم`).setStyle(hide ? ButtonStyle.Danger : ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`${id}_no`).setLabel('إلغاء').setStyle(ButtonStyle.Secondary));
    const sent = await ctx.reply({ content: `${E.warn} **تأكيد:** سيتم ${word} **${channels.length}** روم ${hide ? 'عن @everyone' : 'لـ @everyone'}.\nلا يوجد زر تراجع تلقائي (استخدم الأمر العكسي).`, components: [row], ephemeral: true });
    const msg = ctx.isSlash ? await ctx.interaction.fetchReply().catch(() => null) : sent;
    const click = await msg?.awaitMessageComponent({ time: 30000, filter: (i) => i.user.id === ctx.user.id && i.customId.startsWith(id) }).catch(() => null);
    if (!click || click.customId.endsWith('_no')) { if (click) await click.update({ content: 'تم الإلغاء.', components: [] }); else await msg?.edit({ content: 'انتهى وقت التأكيد.', components: [] }).catch(() => {}); return; }
    await click.update({ content: `${E.loading} جاري ${word} الرومات... 0/${channels.length}`, components: [] });
    let ok = 0, fail = 0, n = 0;
    for (const c of channels) {
        try { await c.permissionOverwrites.edit(ctx.guild.roles.everyone, { ViewChannel: hide ? false : null }, { reason: `${hide ? 'hide' : 'unhide'} all by ${ctx.user.tag}` }); ok++; } catch { fail++; }
        if (++n % 8 === 0) await click.editReply({ content: `${E.loading} جاري ${word} الرومات... ${n}/${channels.length}` }).catch(() => {});
    }
    ctx.log(hide ? 'hide' : 'unhide', { extra: `all (${ok})` });
    await click.editReply({ content: `${E.success} تم ${word} **${ok}** روم${fail ? ` — تعذر ${fail} (صلاحيات)` : ''}.` }).catch(() => {});
};
