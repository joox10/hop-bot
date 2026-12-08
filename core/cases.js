/**
 * نظام التحذيرات والقضايا (Cases) — توثيق فقط، بدون عقوبات تلقائية.
 *   case_<guild>_<id>        : { id, userId, modId, reason, days, createdAt, expiresAt, evidence, messageLink, channelId, dm, panel, status }
 *   usercases_<guild>_<user> : [caseId, ...]
 *   warnconf_<guild>         : { days: 3, dm: true }
 */
const crypto = require('crypto');
const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const E = require('../config/emojis');
const { Database } = require('../db');
const { panel } = require('./ui');
const perms = require('./permissions');
const { owner } = require('../config');
const db = new Database('/Json-db/Bots/warnsDB.json');

const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'; const DAY = 864e5;
const CK = (g, id) => `case_${g}_${id}`; const UK = (g, u) => `usercases_${g}_${u}`;
const conf = (g) => ({ days: 3, dm: true, ...(db.get(`warnconf_${g}`) || {}) });
const setConf = (g, patch) => db.set(`warnconf_${g}`, { ...conf(g), ...patch });

function newId(g) {                       // رقم قضية قصير وعشوائي مثل 51FeoMb
    for (let i = 0; i < 30; i++) { let id = ''; for (const b of crypto.randomBytes(16)) { if (b >= 248) continue; id += ALPHA[b % 62]; if (id.length === 7) break; } if (id.length === 7 && !db.has(CK(g, id))) return id; }
    throw new Error('case id generation failed');
}
const get = (g, id) => db.get(CK(g, String(id).trim())) || null;
const isActive = (c) => !!c && c.status === 'active' && (!c.expiresAt || c.expiresAt > Date.now());
const forUser = (g, u) => (db.get(UK(g, u)) || []).map(id => get(g, id)).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);

async function create(g, { userId, modId, reason, days, evidence, messageLink, channelId }) {
    const id = newId(g); const now = Date.now();
    const c = { id, userId, modId, reason: reason || null, days, createdAt: now, expiresAt: days > 0 ? now + days * DAY : null, evidence: evidence || null, messageLink: messageLink || null, channelId: channelId || null, status: 'active', dm: null, panel: null };
    await db.set(CK(g, id), c); await db.set(UK(g, userId), [...(db.get(UK(g, userId)) || []), id]); return c;
}
const save = (g, c) => db.set(CK(g, c.id), c);
async function remove(g, id) { const c = get(g, id); if (!c) return null; await db.delete(CK(g, id)); await db.set(UK(g, c.userId), (db.get(UK(g, c.userId)) || []).filter(x => x !== id)); return c; }

const daysText = (d) => (d <= 0 ? 'دائم' : d === 1 ? 'يوم واحد' : d === 2 ? 'يومان' : d <= 10 ? `${d} أيام` : `${d} يومًا`);
const link = (u) => (/^https?:\/\//i.test(u || '') ? u : null);

/* ---------- المرحلة 1: رد الشات للإداري (Container أخضر + أزرار) ---------- */
function modPanel(c, { state = 'active', by, dmFailed } = {}) {
    const rows = [];
    if (state === 'active') {
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`case_del:${c.id}`).setEmoji(E.delete).setLabel('إلغاء التحذير').setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId(`case_view:${c.id}`).setEmoji(E.view).setLabel('تفاصيل / تعديل').setStyle(ButtonStyle.Secondary));
        if (link(c.messageLink)) row.addComponents(new ButtonBuilder().setEmoji(E.link).setLabel('الرسالة الأصلية').setStyle(ButtonStyle.Link).setURL(c.messageLink));
        rows.push(row);
    }
    if (state === 'deleted') return panel({ accent: 0x99aab5, title: `${E.delete} تم إلغاء التحذير`, body: `القضية \`${c.id}\` حُذفت من السجل${by ? ` بواسطة <@${by}>` : ''}.` });
    return panel({ accent: 0x57f287, title: `${E.success} تم تحذير <@${c.userId}>`,
        body: `**السبب:** ${c.reason || '—'}\n**المدة:** ${daysText(c.days)}`, footer: `${E.case} القضية: ${c.id}${dmFailed ? ' • تعذّر إرسال الخاص للعضو' : ''}`, rows });
}
/* ---------- المرحلة 2: إشعار الخاص للعضو (بدون هوية الإداري) ---------- */
function dmPanel(c, guild, state = 'active') {
    if (state === 'deleted') return panel({ accent: 0x99aab5, title: `${E.delete} تم إلغاء تحذيرك - القضية ${c.id}`, body: `تم إلغاء هذا التحذير في **${guild.name}**.` });
    return panel({ accent: 0xf39c12, title: `${E.warn} لقد تم تحذيرك - القضية ${c.id}`,
        body: `**السبب:** ${c.reason || '—'}\n**انتهاء تلقائي:** ${c.expiresAt ? `<t:${Math.floor(c.expiresAt / 1000)}:R>` : 'لا ينتهي'}`, footer: guild.name });
}
function infoPanel(c) {
    const st = c.status === 'active' ? (isActive(c) ? `${E.online} نشطة` : `${E.neutral} منتهية`) : `${E.offline} ${c.status}`;
    return panel({ accent: 0x5865f2, title: `${E.case} القضية ${c.id}`, blocks: [
        { value: `**${E.user} العضو:** <@${c.userId}> (\`${c.userId}\`)\n**${E.staff} الإداري:** <@${c.modId}>` },
        { value: `**السبب:** ${c.reason || '—'}\n**${E.duration} المدة:** ${daysText(c.days)}\n**الانتهاء:** ${c.expiresAt ? `<t:${Math.floor(c.expiresAt / 1000)}:R>` : 'لا ينتهي'}\n**الحالة:** ${st}` },
        { value: `**الدليل:** ${c.evidence || '—'}\n**${E.link} الرسالة الأصلية:** ${link(c.messageLink) ? `[اذهب للرسالة](${c.messageLink})` : '—'}\n**أُنشئت:** <t:${Math.floor(c.createdAt / 1000)}:F>` }] });
}

async function pushDm(client, guild, c, state = 'active') {
    if (!c.dm) return false;
    try { const ch = await client.channels.fetch(c.dm.channelId); const m = await ch.messages.fetch(c.dm.messageId); await m.edit(dmPanel(c, guild, state)); return true; } catch { return false; }
}

/* ---------- الأزرار والمودال ---------- */
const canManage = (client, member) => !!member && perms.check(member, client.hopCommands?.get('warn') || { name: 'warn', discordPermissions: ['ModerateMembers'] }, owner).ok;
function mount(client) {
    client.on(Events.InteractionCreate, async (i) => {
        try {
            if (!i.guild) return;
            const isBtn = i.isButton() && /^case_(del|view):/.test(i.customId); const isModal = i.isModalSubmit() && i.customId.startsWith('case_edit:');
            if (!isBtn && !isModal) return;
            const [kind, id] = i.customId.split(':'); const g = i.guild.id;
            if (!canManage(client, i.member)) return i.reply({ content: `${E.deny} هذا الإجراء للإداريين فقط.`, ephemeral: true });
            const c = get(g, id); if (!c) return i.reply({ content: `${E.warn} هذه القضية غير موجودة (ربما حُذفت).`, ephemeral: true });

            if (kind === 'case_del') {
                await remove(g, id); await pushDm(client, i.guild, c, 'deleted');
                client.emit('hopAction', { guild: i.guild, action: 'case-delete', moderator: i.user, command: 'case', target: await client.users.fetch(c.userId).catch(() => null), extra: `القضية ${id}` });
                return i.update(modPanel(c, { state: 'deleted', by: i.user.id }));
            }
            if (kind === 'case_view') {
                const modal = new ModalBuilder().setCustomId(`case_edit:${id}`).setTitle(`القضية ${id}`.slice(0, 45)).addComponents(
                    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('days').setLabel('مدة التحذير بالأيام (0 = دائم)').setStyle(TextInputStyle.Short).setValue(String(c.days)).setMaxLength(3).setRequired(true)),
                    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reason').setLabel('السبب / وصف التحذير').setStyle(TextInputStyle.Paragraph).setValue((c.reason || '').slice(0, 1000)).setMaxLength(1000).setRequired(true)),
                    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('evidence').setLabel('رابط أو ملاحظة الدليل').setStyle(TextInputStyle.Paragraph).setValue((c.evidence || '').slice(0, 1000)).setMaxLength(1000).setRequired(false)));
                return i.showModal(modal);
            }
            // case_edit
            const days = parseInt(i.fields.getTextInputValue('days'), 10);
            if (Number.isNaN(days) || days < 0 || days > 365) return i.reply({ content: `${E.warn} المدة من 0 إلى 365 يومًا.`, ephemeral: true });
            const upd = { ...c, days, reason: i.fields.getTextInputValue('reason').trim(), evidence: i.fields.getTextInputValue('evidence').trim() || null, expiresAt: days > 0 ? c.createdAt + days * DAY : null };
            await save(g, upd); await pushDm(client, i.guild, upd);
            client.emit('hopAction', { guild: i.guild, action: 'case-edit', moderator: i.user, command: 'case', target: await client.users.fetch(c.userId).catch(() => null), extra: `القضية ${id}` });
            if (i.isFromMessage()) return i.update(modPanel(upd));
            return i.reply({ content: `${E.success} تم تعديل القضية ${id}.`, ephemeral: true });
        } catch (e) { console.error('[cases]', e); try { if (!i.replied && !i.deferred) await i.reply({ content: `${E.error} حدث خطأ غير متوقع.`, ephemeral: true }); } catch {} }
    });
}

/** نقل تحذيرات النظام القديم (warns_<g>_<u>) إلى قضايا (مرة واحدة) */
async function migrateLegacy() {
    let n = 0; for (const key of db.keys('warns_')) {
        const m = key.match(/^warns_(\d+)_(\d+)$/); if (!m) continue; const [, g, u] = m; const exp = conf(g).expireDays || 0;
        for (const w of db.get(key) || []) {
            const id = newId(g); const days = exp > 0 ? exp : 0;
            await db.set(CK(g, id), { id, userId: u, modId: w.mod, reason: w.reason || null, days, createdAt: w.at, expiresAt: days ? w.at + days * DAY : null, evidence: null, messageLink: null, channelId: null, status: 'active', dm: null, panel: null, legacy: true });
            await db.set(UK(g, u), [...(db.get(UK(g, u)) || []), id]); n++;
        }
        await db.delete(key);
    }
    if (n) console.log(`📁 ${n} legacy warning(s) migrated to cases`); return n;
}

module.exports = { db, conf, setConf, get, create, save, remove, forUser, isActive, daysText, modPanel, dmPanel, infoPanel, pushDm, mount, migrateLegacy, newId };
