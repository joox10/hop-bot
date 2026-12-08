const E = require('../config/emojis');
/**
 * دمج الأوامر القديمة المتشابهة في أمر واحد بأوامر فرعية (action) من غير ما نعيد كتابة منطقها.
 * كل أمر فرعي بيستدعي الأمر القديم نفسه (اللي بقى «موديول داخلي» ومش مسجل لوحده في ديسكورد).
 * بيشتغل بالسلاش (/protection ban) وبالبريفكس (h!protection ban on 3).
 */
const { ApplicationCommandOptionType: T } = require('discord.js');

const cut = (s, n = 100) => String(s || '-').slice(0, n);
const opt = (type, name, description, required = false, extra = {}) => ({ type, name, description, required, ...extra });

// أوامر اتحذفت نهائيًا (بقرار منك) أو اتحل محلها أمر جديد مكتوب من جديد
const REMOVE = [
    'tax', 'set-tax-room', 'set-tax-line', 'tax-mode',          // نظام الضريبة (اتشال)
    'setup-rating',                                              // التقييم بقى جوه التذاكر
    'mute', 'userinfo', 'set-shortcut', 'hide-all',              // مكرر / بديله موجود / hide all بقى خيار في hide
    'say', 'say-channel', 'embed', 'send', 'come',               // اتحل محلهم say / dm
    'autoreply-add', 'autoreply-list', 'autoreply-remove',       // اتحل محلهم autoreply
    'setup-quotes',                                              // اتحل محله quotes
    'set-ticket-log',                                            // بقى جوه logs
    'copy-emoji',                                                // اتكتب من جديد للإدارة فقط (commands/system/copy-emoji.js)
];


// النصوص الإنجليزية للأوامر المدموجة (تُصدَّر إلى locales/en.json ويقدر الداشبورد يعدّلها)
const EN = {
    rolepanel: ['Role panels: a message with buttons that give roles', { create: 'Create a new role panel', add: 'Add a role button to an existing panel' }],
    infobutton: ['Info buttons: a button that answers with an info message', { add: 'Add an info button to a message', edit: 'Edit the info button message' }],
    apply: ['Applications: setup, forms, and accepting or rejecting applicants', { setup: 'Set the application channels and the staff role', new: 'Create a new application form (up to 5 questions + role)', close: 'Close the open application', dm: 'DM the applicant on accept / reject (on/off)' }],
    'ticket-setup': ['Ticket setup: panel, buttons, select menu, welcome message and staff ratings', { panel: 'Create a new ticket panel with a button', button: 'Add a new ticket button to an existing panel', select: 'Turn ticket buttons into a select menu', welcome: 'Edit the in-ticket welcome message of a panel: embed ⇄ text, add or remove an image', ratings: 'Staff star ratings after a ticket closes: channel, mention role, on/off/status' }],
};

const MERGES = [
    { name: 'rolepanel', description: 'بنلات الرتب: رسالة فيها أزرار يضغط عليها العضو ليأخذ الرتبة',
      subs: [{ name: 'create', from: 'new-panel', description: 'إنشاء بنل رتب جديد (رسالة بزر رتبة)' }, { name: 'add', from: 'add-button', description: 'إضافة زر رتبة جديد على بنل موجود' }] },
    { name: 'infobutton', description: 'أزرار المعلومات: زر يرد برسالة معلومات عند الضغط عليه',
      subs: [{ name: 'add', from: 'add-info-button', description: 'إضافة زر معلومات على رسالة' }, { name: 'edit', from: 'edit-button-info', description: 'تعديل رسالة زر المعلومات' }] },
    { name: 'apply', description: 'نظام التقديمات: إعداد الرومات ونماذج التقديم وقبول/رفض المتقدمين',
      subs: [
        { name: 'setup', from: 'setup-apply', description: 'إعداد رومات التقديم والنتائج ورتبة الإدارة' },
        { name: 'new', from: 'new-apply', description: 'إنشاء نموذج تقديم جديد (حتى 5 أسئلة + الرتبة)' },
        { name: 'close', from: 'close-apply', description: 'إنهاء التقديم المفتوح' },
        { name: 'dm', from: 'dm-mode', description: 'إرسال رسالة في خاص المتقدم عند القبول أو الرفض (تشغيل/إيقاف)' },
      ] },
    { name: 'ticket-setup', description: 'إعداد نظام التذاكر: البانل، الأزرار، قائمة الاختيار، وتقييم الإداريين',
      subs: [
        { name: 'panel', from: 'setup-ticket', description: 'إنشاء بانل تذاكر جديد بزر' },
        { name: 'button', from: 'add-ticket-button', description: 'إضافة زر تذكرة جديد على بانل موجود' },
        { name: 'select', from: 'to-select', description: 'تحويل أزرار التذاكر إلى قائمة اختيار' },
        { name: 'welcome', native: {
            description: 'تعديل رسالة الترحيب داخل التذكرة لبانل موجود: تحويلها من إمبد إلى نص أو العكس، وإضافة صورة أو إزالتها',
            admin: true,
            options: [opt(T.String, 'message_id', 'آيدي رسالة البانل (الرسالة اللي فيها زر/قائمة التذاكر)', true),
                      opt(T.String, 'type', 'شكل رسالة الترحيب', false, { choices: [{ name: 'إمبد', value: 'embed' }, { name: 'نص عادي', value: 'text' }] }),
                      opt(T.String, 'image', 'رابط صورة داخل رسالة الترحيب، أو اكتب none لإزالتها'),
                      opt(T.String, 'text', 'نص الترحيب الجديد (اختياري)'),
                      opt(T.Channel, 'channel', 'الروم الموجود فيه البانل (الافتراضي: الروم الحالي)')],
            async execute(i) {
                const { db } = require('./tickets'); const W = require('./welcome');
                if (!i.member.permissions.has('ManageGuild')) return i.reply({ content: '❌ تحتاج صلاحية إدارة السيرفر.', ephemeral: true });
                const ch = i.options.getChannel('channel') || i.channel; const msg = await ch.messages.fetch(i.options.getString('message_id').trim()).catch(() => null);
                if (!msg) return i.reply({ content: '⚠️ لم أجد رسالة البانل في هذا الروم.', ephemeral: true });
                const ids = []; for (const row of msg.components || []) for (const c of row.components || []) { if (c.customId?.startsWith('ticket_')) ids.push(c.customId); for (const o of c.options || []) if (o.value?.startsWith('ticket_')) ids.push(o.value); }
                const keys = [...new Set(ids)].map(id => `Ticket_${ch.id}_${id}`).filter(k => db.has(k));
                if (!keys.length) return i.reply({ content: '⚠️ هذه الرسالة ليست بانل تذاكر معروفًا.', ephemeral: true });
                const type = i.options.getString('type'); const image = i.options.getString('image'); const text = i.options.getString('text');
                if (!type && !image && !text) return i.reply({ content: '⚠️ اختر ما تريد تغييره: الشكل أو الصورة أو النص.', ephemeral: true });
                if (image && image.toLowerCase() !== 'none' && !W.isUrl(image)) return i.reply({ content: '❌ رابط الصورة غير صالح.', ephemeral: true });
                let last;
                for (const k of keys) { last = { ...db.get(k) }; if (type) last.Type = type; if (text) last.Internal = text; if (image) last.Image = image.toLowerCase() === 'none' ? null : image; await db.set(k, last); }
                const preview = W.render({ user: i.user, guild: i.guild, data: last });
                await i.reply({ content: `✅ تم تحديث رسالة الترحيب (${keys.length} زر/خيار). هذه معاينة:`, ephemeral: true });
                return i.followUp({ ...preview, ephemeral: true, allowedMentions: { parse: [] } }).catch(() => {});
            } } },
        { name: 'ratings', native: {
            description: 'تقييم الإداريين بالنجوم بعد إغلاق التذكرة: تحديد الروم أو التشغيل/الإيقاف/الحالة',
            admin: true,
            options: [opt(T.String, 'action', 'العملية', true, { choices: [{ name: 'تحديد الروم', value: 'set' }, { name: 'منشن رتبة', value: 'role' }, { name: 'تشغيل', value: 'on' }, { name: 'إيقاف', value: 'off' }, { name: 'الحالة', value: 'status' }] }),
                      opt(T.Channel, 'channel', 'روم التقييمات (مع العملية: تحديد الروم)'),
                      opt(T.Role, 'role', 'الرتبة التي يمنشنها البوت مع كل تقييم جديد (مع العملية: منشن رتبة)')],
            async execute(i) {
                const { db } = require('./tickets'); const g = i.guild.id; const a = i.options.getString('action'); const ch = i.options.getChannel('channel');
                if (!i.member.permissions.has('ManageGuild')) return i.reply({ content: `${E.error} تحتاج صلاحية إدارة السيرفر.`, ephemeral: true });
                if (a === 'set') { if (!ch) return i.reply({ content: `${E.warn} حدد الروم.`, ephemeral: true }); await db.set(`RatingsRoom_${g}`, ch.id); return i.reply(`${E.success} تم تحديد ${ch} كروم لتقييمات الإداريين.`); }
                if (a === 'role') { const r = i.options.getRole('role'); if (!r) { await db.delete(`RatingsRole_${g}`); return i.reply('✅ تم إلغاء منشن الرتبة مع التقييمات.'); } await db.set(`RatingsRole_${g}`, r.id); return i.reply({ content: `✅ سيمنشن البوت ${r} مع كل تقييم جديد.`, allowedMentions: { parse: [] } }); }
                if (a === 'on' || a === 'off') { await db.set(`RatingsEnabled_${g}`, a === 'on'); return i.reply(a === 'on' ? `${E.success} تم تشغيل تقييم الإداريين.` : `${E.success} تم إيقاف تقييم الإداريين.`); }
                const room = db.get(`RatingsRoom_${g}`); const on = db.get(`RatingsEnabled_${g}`) !== false;
                const role = db.get(`RatingsRole_${g}`); return i.reply({ content: `التقييم: **${on ? 'شغّال' : 'متوقف'}** — الروم: ${room ? `<#${room}>` : 'غير محدد'} — منشن: ${role ? `<@&${role}>` : 'لا يوجد'}`, allowedMentions: { parse: [] } });
            } } },
      ] },
    // أوامر بخيار بدل أمر فرعي (عشان h!avatar @شخص و h!server يفضلوا مباشرين)
];

function mount(client, slashJsonList) {
    const col = client.one4allSlashCommands; const src = {};
    const take = (name) => { const e = col.get(name); if (e) { src[name] = e; col.delete(name); const i = slashJsonList.findIndex(j => j.name === name); if (i >= 0) slashJsonList.splice(i, 1); } return e; };
    for (const n of REMOVE) take(n);

    const merged = [];
    for (const m of MERGES) {
        const base = m.base ? take(m.base) : null; const targets = {}; let admin = !!base?.adminsOnly; let owner = false;
        let options = [];
        if (m.route) {                                                           // نوع الخيارات + route
            for (const n of m.sources) { const e = take(n); if (e) targets[n] = e; }
            options = m.options;
            const exec = async (i, c) => { const t = targets[m.route(i)] || targets[m.sources[0]]; return t.execute(i, c); };
            col.set(m.name, mk(m.name, m.description, options, exec, false)); slashJsonList.push(col.get(m.name).data.toJSON()); merged.push(m.name); continue;
        }
        if (base) { const bj = base.data.toJSON(); options.push(...(bj.options || [])); for (const o of bj.options || []) targets[o.name] = base; }
        for (const s of m.subs) {
            if (s.native) {
                options.push({ type: T.Subcommand, name: s.name, description: cut(s.native.description), options: s.native.options });
                targets[s.name] = { execute: s.native.execute }; admin = admin || !!s.native.admin; continue;
            }
            const e = take(s.from); if (!e) continue;
            const j = e.data.toJSON(); admin = admin || !!e.adminsOnly; owner = owner || !!e.ownersOnly;
            options.push({ type: T.Subcommand, name: s.name, description: cut(s.description || j.description), options: j.options || [] });
            targets[s.name] = e;
        }
        if (!options.length) continue;
        const exec = async (i, c) => { const t = targets[i.options.getSubcommand()]; if (!t) return i.reply({ content: `${E.error} أمر فرعي غير معروف.`, ephemeral: true }); return t.execute(i, c); };
        const entry = mk(m.name, m.description, options, exec, admin); entry.ownersOnly = owner; col.set(m.name, entry); slashJsonList.push(entry.data.toJSON()); merged.push(m.name);
    }
    return merged;
}

function mk(name, description, options, execute, admin) {
    const json = { name, description: cut(description), options, dm_permission: false };
    return { data: { name, description: json.description, toJSON: () => json }, execute, adminsOnly: !!admin };
}

module.exports = { mount, MERGES, REMOVE, EN };
