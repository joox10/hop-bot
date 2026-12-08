/**
 * نظام التقديمات (مُعاد كتابته) — بنفس مفاتيح البيانات القديمة عشان إعداداتك تفضل شغالة:
 *   apply_settings_<g> = { applyroom, appliesroom, resultsroom, adminrole }
 *   apply_<g>          = { roleid, ask1..ask5 }       (التقديم المفتوح)       dm_<g> = true/false
 * جديد: apply_app_<g>_<messageId> = { userId, status, answers } و apply_pending_<g>_<userId>
 * الإصلاحات: منع التقديم المكرر • القبول/الرفض مرة واحدة فقط • العضو لو خرج من السيرفر • الروم/الرتبة المحذوفة • عناوين الأسئلة الطويلة • بدون تخزين الآيدي كعنوان.
 */
const { Events, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const db = new Database('/Json-db/Bots/applyDB.json');

const settings = (g) => db.get(`apply_settings_${g}`);
const isStaff = (i, s) => i.member.permissions.has(PermissionsBitField.Flags.Administrator) || (s?.adminrole && i.member.roles.cache.has(String(s.adminrole)));
const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
const reply = (i, content) => ((i.replied || i.deferred) ? i.followUp({ content, ephemeral: true }) : i.reply({ content, ephemeral: true }));
const decisionRow = (disabled) => new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('apply_accept').setLabel('قبول').setEmoji(E.accept).setStyle(ButtonStyle.Success).setDisabled(disabled),
    new ButtonBuilder().setCustomId('apply_reject').setLabel('رفض').setEmoji(E.reject).setStyle(ButtonStyle.Danger).setDisabled(disabled),
    new ButtonBuilder().setCustomId('apply_reject_with_reason').setLabel('رفض مع سبب').setEmoji(E.idea).setStyle(ButtonStyle.Danger).setDisabled(disabled));

/** صاحب التقديم من السجل الجديد، أو من عنوان الإمبد (للرسائل القديمة) */
function applicantOf(i) {
    const rec = db.get(`apply_app_${i.guild.id}_${i.message.id}`);
    if (rec) return { userId: rec.userId, rec };
    const t = i.message.embeds[0]?.title; return { userId: /^\d{15,21}$/.test(t || '') ? t : null, rec: null };
}

async function openForm(i) {
    const s = settings(i.guild.id); if (!s) return reply(i, `${E.warn} لم يتم إعداد نظام التقديمات بعد.`);
    const open = db.get(`apply_${i.guild.id}`); if (!open) return reply(i, `${E.warn} لا يوجد تقديم مفتوح في الوقت الحالي.`);
    if (open.roleid && i.member.roles.cache.has(String(open.roleid))) return reply(i, `${E.warn} لديك الرتبة <@&${open.roleid}> بالفعل.`);
    if (db.get(`apply_pending_${i.guild.id}_${i.user.id}`)) return reply(i, `${E.warn} لديك تقديم قيد المراجعة بالفعل، انتظر قرار الإدارة.`);
    const qs = [1, 2, 3, 4, 5].map(n => open[`ask${n}`]).filter(Boolean);
    if (!qs.length) return reply(i, `${E.warn} التقديم الحالي بلا أسئلة.`);
    const modal = new ModalBuilder().setCustomId('modal_apply').setTitle('التقديم على رتبة');
    [1, 2, 3, 4, 5].forEach(n => { if (open[`ask${n}`]) modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(`ask_${n}`).setLabel(String(open[`ask${n}`]).slice(0, 45)).setStyle(TextInputStyle.Paragraph).setMaxLength(1000).setRequired(true))); });
    return i.showModal(modal);
}

async function submit(i) {
    const g = i.guild.id; const open = db.get(`apply_${g}`); const s = settings(g);
    if (!open || !s) return reply(i, `${E.warn} التقديم غير متاح الآن.`);
    if (db.get(`apply_pending_${g}_${i.user.id}`)) return reply(i, `${E.warn} لديك تقديم قيد المراجعة بالفعل.`);
    const room = i.guild.channels.cache.get(String(s.appliesroom));
    if (!room) return reply(i, `${E.error} روم التقديمات غير موجود، أبلغ الإدارة.`);
    const answers = {}; const e = new EmbedBuilder().setColor('#2b2d31').setTitle('تقديم جديد').setTimestamp()
        .setAuthor({ name: i.user.username, iconURL: i.user.displayAvatarURL() }).setThumbnail(i.user.displayAvatarURL())
        .setDescription(`**صاحب التقديم:** ${i.user}\n**الآيدي:** \`${i.user.id}\``);
    [1, 2, 3, 4, 5].forEach(n => { if (open[`ask${n}`]) { const a = i.fields.getTextInputValue(`ask_${n}`); answers[n] = a; e.addFields({ name: `السؤال ${ORD[n - 1]}: ${String(open[`ask${n}`]).slice(0, 200)}`, value: `\`\`\`${a.slice(0, 900)}\`\`\``, inline: false }); } });
    e.addFields({ name: 'أنشأ حسابه', value: `<t:${Math.floor(i.user.createdTimestamp / 1000)}:R>`, inline: true }, { name: 'انضم للسيرفر', value: i.member?.joinedTimestamp ? `<t:${Math.floor(i.member.joinedTimestamp / 1000)}:R>` : '-', inline: true });
    const msg = await room.send({ embeds: [e], components: [decisionRow(false)] }).catch(() => null);
    if (!msg) return reply(i, `${E.error} لا أستطيع الإرسال في روم التقديمات (صلاحيات).`);
    await db.set(`apply_app_${g}_${msg.id}`, { userId: i.user.id, status: 'pending', answers, at: Date.now() });
    await db.set(`apply_pending_${g}_${i.user.id}`, msg.id);
    return reply(i, `${E.success} تم إرسال تقديمك بنجاح، انتظر قرار الإدارة.`);
}

async function decide(i, accept, reason) {
    const g = i.guild.id; const s = settings(g);
    if (!isStaff(i, s)) return reply(i, `${E.deny} لا تمتلك صلاحية البتّ في التقديمات.`);
    const { userId, rec } = applicantOf(i); if (!userId) return reply(i, `${E.error} لا أستطيع تحديد صاحب التقديم.`);
    if (rec && rec.status !== 'pending') return reply(i, `${E.warn} تم البتّ في هذا التقديم من قبل.`);
    if (rec) await db.set(`apply_app_${g}_${i.message.id}`, { ...rec, status: accept ? 'accepted' : 'rejected', by: i.user.id, reason: reason || null });   // نقفله قبل أي حاجة (منع الضغط المزدوج)
    await db.delete(`apply_pending_${g}_${userId}`);

    const open = db.get(`apply_${g}`); const member = await i.guild.members.fetch(userId).catch(() => null);
    let note = null;
    if (accept) {
        const role = open?.roleid ? i.guild.roles.cache.get(String(open.roleid)) : null;
        if (!member) note = 'العضو غادر السيرفر';
        else if (!role) note = 'الرتبة المحددة غير موجودة';
        else { try { await member.roles.add(role, `Apply accepted by ${i.user.tag}`); } catch { note = 'تعذر إعطاء الرتبة (رتبة البوت أقل من الرتبة)'; } }
    }
    const ok = accept && !note;
    const resultsRoom = i.guild.channels.cache.get(String(s?.resultsroom));
    const res = new EmbedBuilder().setTimestamp().setColor(ok ? 'Green' : 'Red').setTitle(accept ? '**تم قبول تقديم**' : '**تم رفض تقديم**')
        .setAuthor({ name: i.guild.name, iconURL: i.guild.iconURL() || undefined }).setThumbnail(member?.user.displayAvatarURL() || null)
        .setDescription(`**صاحب التقديم:** <@${userId}>\n**الإداري:** ${i.user}${reason ? `\n**السبب:** ${reason}` : ''}${note ? `\n${E.warn} ${note}` : ''}`);
    if (resultsRoom) resultsRoom.send({ content: `<@${userId}>`, embeds: [res], allowedMentions: { users: [userId] } }).catch(() => {});
    if (member && db.get(`dm_${g}`) === true) {
        member.send({ embeds: [new EmbedBuilder().setAuthor({ name: i.guild.name, iconURL: i.guild.iconURL() || undefined }).setTitle(accept ? `تم قبول تقديمك ${E.party}` : 'تم رفض تقديمك')
            .setDescription(`**> الإداري : ${i.user}**${reason ? `\n**> السبب : ${reason}**` : ''}`).setColor(accept ? 'Green' : 'Red')] }).catch(() => {});
    }
    const edited = EmbedBuilder.from(i.message.embeds[0]).setColor(ok ? 'Green' : 'Red').addFields({ name: 'القرار', value: `${accept ? `${E.accept} مقبول` : `${E.reject} مرفوض`} بواسطة ${i.user}${reason ? `\n${reason}` : ''}${note ? `\n${E.warn} ${note}` : ''}` });
    const text = `${accept ? E.success : E.error} ${accept ? 'تم قبول التقديم' : 'تم رفض التقديم'}${note ? ` (${note})` : ''}.`;
    if (i.isModalSubmit()) { await i.message?.edit({ embeds: [edited], components: [decisionRow(true)] }).catch(() => {}); return reply(i, text); }
    await i.update({ embeds: [edited], components: [decisionRow(true)] }); return i.followUp({ content: text, ephemeral: true });
}

function mount(client) {
    client.on(Events.InteractionCreate, async (i) => {
        try {
            if (!i.guild) return;
            if (i.isButton()) {
                if (i.customId === 'apply_button') return await openForm(i);
                if (i.customId === 'apply_accept') return await decide(i, true);
                if (i.customId === 'apply_reject') return await decide(i, false);
                if (i.customId === 'apply_reject_with_reason') {
                    if (!isStaff(i, settings(i.guild.id))) return reply(i, `${E.deny} لا تمتلك صلاحية البتّ في التقديمات.`);
                    return i.showModal(new ModalBuilder().setCustomId('modal_reject_with_reason').setTitle('رفض مع سبب')
                        .addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reason').setLabel('السبب').setStyle(TextInputStyle.Paragraph).setMaxLength(500).setRequired(true))));
                }
            }
            if (i.isModalSubmit()) {
                if (i.customId === 'modal_apply') return await submit(i);
                if (i.customId === 'modal_reject_with_reason') return await decide(i, false, i.fields.getTextInputValue('reason'));
            }
        } catch (e) { console.error('[apply]', e); try { if (i.isRepliable()) await reply(i, `${E.error} حدث خطأ غير متوقع.`); } catch {} }
    });
}
module.exports = { mount, db };
