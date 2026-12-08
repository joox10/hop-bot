/**
 * أسئلة تفاعلية مشتركة (للأوامر اللي بتحتاج نص طويل أو أكتر من حقل):
 *  - في السلاش: نافذة (Modal) واحدة بكل الحقول (ومعبّأة بالقيم الحالية).
 *  - في البريفكس: البوت يسأل خطوة خطوة في الشات والمستخدم يجاوب بالكتابة (تخطي / إلغاء متاحين).
 * fields: [{ id, label, style: 'short'|'paragraph', max, required, current }]
 */
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
const E = require('../../config/emojis');
const SKIP = ['تخطي', 'skip'], CANCEL = ['إلغاء', 'الغاء', 'cancel'];

async function askForm(ctx, { title, fields }) {
    if (ctx.isSlash) {
        const mid = `ask_${ctx.interaction.id}`;
        await ctx.interaction.showModal(new ModalBuilder().setCustomId(mid).setTitle(title.slice(0, 45)).addComponents(...fields.map(f => new ActionRowBuilder().addComponents(
            new TextInputBuilder().setCustomId(f.id).setLabel(f.label.slice(0, 45)).setStyle(f.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
                .setMaxLength(f.max || 4000).setRequired(!!f.required).setValue(String(f.current || '').slice(0, f.max || 4000))))));
        const sub = await ctx.interaction.awaitModalSubmit({ time: 300000, filter: (i) => i.customId === mid && i.user.id === ctx.user.id }).catch(() => null);
        if (!sub) return null;
        const values = {}; for (const f of fields) values[f.id] = sub.fields.getTextInputValue(f.id);
        return { values, done: (c) => sub.reply({ content: c, ephemeral: true }) };
    }
    const values = {};
    for (const [i, f] of fields.entries()) {
        const hint = f.required ? '' : ctx.t({ ar: ' (أو اكتب `تخطي`)', en: ' (or type `skip`)' });
        const prompt = await ctx.channel.send(`${E.write} **${i + 1}/${fields.length}** — ${ctx.t({ ar: `اكتب ${f.label}${hint}. للإلغاء اكتب \`إلغاء\`.`, en: `Write the ${f.label}${hint}. Type \`cancel\` to stop.` })}`);
        const got = (await ctx.channel.awaitMessages({ filter: (m) => m.author.id === ctx.user.id, max: 1, time: 120000 }).catch(() => null))?.first();
        prompt.delete().catch(() => {});
        if (!got) { await ctx.channel.send(`${E.warn} ${ctx.t({ ar: 'انتهى الوقت.', en: 'Timed out.' })}`); return null; }
        const text = got.content.trim(); got.delete().catch(() => {});
        if (CANCEL.includes(text.toLowerCase())) { await ctx.channel.send(`${E.info} ${ctx.t({ ar: 'تم الإلغاء.', en: 'Cancelled.' })}`); return null; }
        values[f.id] = !f.required && SKIP.includes(text.toLowerCase()) ? (f.current || '') : text;
    }
    return { values, done: (c) => ctx.channel.send(c) };
}
/** حقل نص واحد (للتعديل) */
async function askText(ctx, { title, label, current, max, allowSkip }) {
    const r = await askForm(ctx, { title, fields: [{ id: 't', label, style: 'paragraph', max, required: !allowSkip, current }] });
    return r ? { text: r.values.t, done: r.done } : null;
}
module.exports = { askForm, askText };
