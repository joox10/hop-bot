/** مساعد Components V2 (بديل الإمبد): كونتينر فيه نصوص وفواصل وصورة جانبية وأزرار */
const { ContainerBuilder, TextDisplayBuilder, SectionBuilder, SeparatorBuilder, ThumbnailBuilder, SeparatorSpacingSize, MessageFlags } = require('discord.js');

const text = (c) => new TextDisplayBuilder().setContent(String(c).slice(0, 3900));
const sep = (big = false) => new SeparatorBuilder().setDivider(true).setSpacing(big ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small);

/**
 * panel({ title, body, blocks:[{name,value}], thumbnail, footer, accent, rows:[ActionRow], ephemeral })
 * بيرجّع Payload جاهز لـ reply/send (من غير content أو embeds — ده شرط Components V2)
 */
function panel({ title, body, blocks = [], thumbnail, footer, accent = 0x2b2d31, rows = [], ephemeral = false } = {}) {
    const c = new ContainerBuilder().setAccentColor(accent);
    const head = [title ? `## ${title}` : null, body].filter(Boolean).join('\n');
    if (head) {
        if (thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(head)).setThumbnailAccessory(new ThumbnailBuilder().setURL(thumbnail)));
        else c.addTextDisplayComponents(text(head));
    }
    for (const b of blocks) { c.addSeparatorComponents(sep()); c.addTextDisplayComponents(text(b.name ? `**${b.name}**\n${b.value}` : b.value)); }
    if (footer) { c.addSeparatorComponents(sep()); c.addTextDisplayComponents(text(`-# ${footer}`)); }
    for (const r of rows) c.addActionRowComponents(r);
    return { components: [c], flags: MessageFlags.IsComponentsV2 | (ephemeral ? MessageFlags.Ephemeral : 0) };
}

/** مدة بالعربي: 3 ساعات و 20 دقيقة */
function duration(ms) {
    const s = Math.max(1, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    const parts = [];
    const f = (n, one, two, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${many}` : `${n} ${one}`);
    if (d) parts.push(f(d, 'يوم', 'يومين', 'أيام')); if (h) parts.push(f(h, 'ساعة', 'ساعتين', 'ساعات')); if (m && d === 0) parts.push(f(m, 'دقيقة', 'دقيقتين', 'دقائق'));
    return parts.length ? parts.join(' و ') : 'أقل من دقيقة';
}

module.exports = { panel, duration, text, sep, MessageFlags };
