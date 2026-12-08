/**
 * عرض الـ help بالشكل الأصلي: لوحة تحكم + قائمة أقسام، وصفحة لكل قسم.
 * أقسام وإيموجيات وأوصاف القسم في helpCategories.js، وسطور الأوامر بتتعبّى تلقائيًا من الأوامر نفسها.
 */
const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, Events } = require('discord.js');
const E = require('../config/emojis');
const CATS = require('../helpCategories');
const PERM = require('./permnames');
const { getPrefix, getLang, getPerms } = require('./store');
const triggers = require('./triggers');
const perms = require('./permissions');
const { owner } = require('../config');

const { normalize } = require('./arabic');
const D = (lang, d) => { const t = typeof d === 'string' ? d : (d?.[lang] || d?.ar || ''); return lang === 'en' ? t : normalize(t); };
const emojiStr = (key) => (key ? E[key] || '' : '');
const extractId = (s) => { const m = String(s || '').match(/:(\d+)>/); return m ? m[1] : s; };

/* ---------- subcommands (native commands or merged/legacy ones) ---------- */
const conv = (o) => ({ name: o.name, description: o.description, required: !!o.required, choices: (o.choices || []).map(c => ({ name: c.name, value: c.value })) });
function subsOf(c) {
    if (c.subcommands) return c.subcommands.map(s => ({ name: s.name, description: s.description, options: s.options || [] }));
    const out = [];
    for (const o of c._json || []) {
        if (o.type === 1) out.push({ name: o.name, description: o.description, options: (o.options || []).map(conv) });
        else if (o.type === 2) for (const s of o.options || []) out.push({ name: `${o.name} ${s.name}`, description: s.description, options: (s.options || []).map(conv) });
    }
    return out;
}
const optsOf = (c) => (c.legacy ? (c._json || []).filter(o => o.type > 2).map(conv) : (c.options || []));

/* ---------- catalog: only categories that really contain commands + catch-all ---------- */
/** ما يقدر العضو يستخدمه فعلاً (نفس فحص الصلاحيات اللي بينفّذ الأمر) */
const canUse = (ctx, cmd) => { if (!ctx?.member) return true; try { return perms.check(ctx.member, cmd, owner).ok; } catch { return true; } };

function catalog(client, ctx = null) {
    const reg = client.hopCommands; const used = new Set(); const out = [];
    for (const cat of CATS) {
        const groups = cat.groups.map(g => ({ ...g, list: g.commands.map(n => reg.get(n)).filter(c => c && canUse(ctx, c)) })).filter(g => g.list.length);
        groups.forEach(g => g.list.forEach(c => used.add(c.name)));
        if (groups.length) out.push({ ...cat, groups });
    }
    const rest = [...reg.values()].filter(c => !used.has(c.name) && canUse(ctx, c)).sort((a, b) => a.name.localeCompare(b.name));
    if (rest.length) out.push({ id: 'other', emoji: 'public', label: { ar: 'أخرى', en: 'Other' }, selectDescription: { ar: 'أوامر إضافية', en: 'More commands' },
        title: { ar: 'أوامر أخرى', en: 'Other commands' }, embedDescription: { ar: 'أوامر لم تُصنَّف بعد', en: 'Uncategorised commands' }, groups: [{ name: null, emoji: null, list: rest }] });
    return out;
}
const totalCommands = (client) => [...client.hopCommands.values()].reduce((n, c) => n + Math.max(1, subsOf(c).length), 0);

/* ---------- overview (original design) ---------- */
function overview(ctx) {
    const lang = ctx.lang; const total = totalCommands(ctx.client); const plus = Math.max(10, Math.floor(total / 10) * 10);
    return new EmbedBuilder()
        .setAuthor({ name: ctx.guild?.name || 'HOP-Bot', iconURL: ctx.guild?.iconURL({ forceStatic: false }) || undefined })
        .setTitle(`${E.clipboardAlt} ${lang === 'en' ? 'Control & help panel' : 'لوحة التحكم والمساعدة'}`)
        .setDescription(lang === 'en'
            ? `${E.hop} *Hmm... let me see what I can help you with today!*\n\n> **Please choose a category from the menu below.**`
            : `${E.hop} *أممم... دعني أرى ما الذي يمكنني مساعدتك به اليوم!*\n\n> **يرجى اختيار القسم المراد معرفة أوامره من القائمة بالأسفل.**`)
        .addFields({ name: lang === 'en' ? ' Quick stats' : ' إحصائيات سريعة', value: lang === 'en' ? `\`\`\` | The bot has more than +${plus} ready-to-use commands\`\`\`` : `\`\`\` | يحتوي البوت على أكثر من +${plus} أمر جاهز لخدمتك\`\`\`` })
        .setTimestamp()
        .setFooter({ text: `Developed by joox.10 | Requested By ${ctx.user.username}`, iconURL: ctx.user.displayAvatarURL({ forceStatic: false }) })
        .setColor('#2b2d31');
}

function menu(ctx, userId) {
    const lang = ctx.lang;
    const select = new StringSelectMenuBuilder().setCustomId(`help_menu:${userId}`).setPlaceholder(lang === 'en' ? 'Choose a category to view its commands' : 'اختر قسم لعرض أوامره')
            .addOptions(catalog(ctx.client, ctx).map(c => ({ label: D(lang, c.label), value: c.id, emoji: extractId(emojiStr(c.emoji)) || undefined, description: D(lang, c.selectDescription).slice(0, 100) })));
    return new ActionRowBuilder().addComponents(select);
}

/* ---------- a category page ---------- */
function lineOf(c, lang, p) {
    const head = `\`/${c.name}\` | \`${p}${c.name}\` — ${D(lang, c.description)}`;
    const subs = subsOf(c);
    if (!subs.length) return head;
    return [head, ...subs.map(s => `┗ \`${s.name}\` — ${D(lang, s.description) || '-'}`)].join('\n');
}
function pushChunked(fields, name, lines) {
    let cur = ''; let first = true;
    const flush = () => { if (cur) { fields.push({ name: first ? name : '\u200b', value: cur }); first = false; cur = ''; } };
    for (const l of lines) { if ((cur + '\n\n' + l).length > 1000) flush(); cur += (cur ? '\n\n' : '') + l; }
    flush();
}
function categoryEmbed(ctx, id) {
    const lang = ctx.lang; const p = ctx.prefix; const cat = catalog(ctx.client, ctx).find(c => c.id === id);
    if (!cat) return overview(ctx);
    const fields = [];
    for (const g of cat.groups) {
        const list = g.list || g.commands.map(n => ctx.client.hopCommands.get(n)).filter(Boolean);
        pushChunked(fields, g.name ? `${emojiStr(g.emoji)} ${D(lang, g.name)}`.trim() : '\u200b', list.map(c => lineOf(c, lang, p)));
    }
    return new EmbedBuilder().setColor('#2b2d31').setTitle(`${emojiStr(cat.emoji)} ${D(lang, cat.title)}`).setDescription(D(lang, cat.embedDescription)).addFields(fields.slice(0, 25))
        .setFooter({ text: lang === 'en' ? `${p}help <command> for full details` : `${p}help <أمر> لعرض التفاصيل كاملة` });
}

/* ---------- one command: full details (options + choices) ---------- */
const clip = (s, n = 1000) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
function optLine(o, lang) {
    const ch = (o.choices || []).map(c => D(lang, c.name)).join(' / ');
    return `${o.required ? '•' : '◦'} \`${o.name}\`${o.required ? (lang === 'en' ? ' (required)' : ' (مطلوب)') : ''} — ${D(lang, o.description) || '-'}${ch ? `\n   ${lang === 'en' ? 'Choices' : 'الاختيارات'}: ${ch}` : ''}`;
}
function detail(ctx, c) {
    const lang = ctx.lang, p = ctx.prefix, g = ctx.guild?.id;
    const e = new EmbedBuilder().setColor('#2b2d31').setTitle(`${E.hop} ${c.name}`).setDescription(D(lang, c.description));
    const subs = subsOf(c);
    const defaults = [`${p}${c.name}`, ...(c.aliases || []).map(a => `${p}${a}`), ...(c.defaultTriggers || [])];
    const usage = c.usage ? c.usage(g) : `${p}${c.name} ${subs.length ? `<${subs.map(s => s.name).join('|')}> ...` : optsOf(c).map(o => (o.required ? `<${o.name}>` : `[${o.name}]`)).join(' ')}`.trim();
    e.addFields({ name: lang === 'en' ? 'Usage' : 'طريقة الاستخدام', value: `\`/${c.name}\`\n\`${usage}\`` });
    e.addFields({ name: lang === 'en' ? 'Other names' : 'أسماء التشغيل', value: defaults.map(x => `\`${x}\``).join(' ') });
    const custom = triggers.triggersOf(g, c).filter(x => !defaults.includes(x));
    if (custom.length) e.addFields({ name: lang === 'en' ? 'Server shortcuts' : 'اختصارات هذا السيرفر', value: custom.map(x => `\`${x}\``).join(' ') });
    if (subs.length) {
        const lines = subs.map(s => `**${s.name}** — ${D(lang, s.description) || '-'}${(s.options || []).length ? '\n' + s.options.map(o => optLine(o, lang)).join('\n') : ''}`);
        pushChunked(e.data.fields = e.data.fields || [], lang === 'en' ? 'Actions' : 'العمليات', lines);
    } else if (optsOf(c).length) pushChunked(e.data.fields, lang === 'en' ? 'Options' : 'الخيارات', optsOf(c).map(o => optLine(o, lang)));
    const need = (c.discordPermissions || []).map(x => PERM[x] || x).join('، ') || (lang === 'en' ? 'Everyone' : 'للجميع');
    const cfg = getPerms(g)[c.name] || {};
    let perm = need; if (cfg.enabled === false) perm += `\n${E.blocked} ${lang === 'en' ? 'Disabled in this server' : 'معطّل في هذا السيرفر'}`; if (cfg.allow?.length) perm += `\n${E.success} ${cfg.allow.map(r => `<@&${r}>`).join(' ')}`;
    e.addFields({ name: lang === 'en' ? 'Required permission' : 'الصلاحية المطلوبة', value: clip(perm) });
    e.data.fields = e.data.fields.slice(0, 25);
    return e;
}

function search(ctx, q) {
    const lang = ctx.lang; q = q.toLowerCase();
    return [...ctx.client.hopCommands.values()].filter(c => canUse(ctx, c)).filter(c => c.name.includes(q) || (c.aliases || []).some(a => a.includes(q)) || D(lang, c.description).toLowerCase().includes(q) || D('ar', c.description).includes(q)
        || subsOf(c).some(s => s.name.includes(q) || D('ar', s.description).includes(q)));
}
function resultsEmbed(ctx, q, found) {
    return new EmbedBuilder().setColor('#2b2d31').setTitle(`${E.search} ${q}`).setDescription(found.slice(0, 15).map(c => `\`${ctx.prefix}${c.name}\` — ${clip(D(ctx.lang, c.description), 70)}`).join('\n') + (found.length > 15 ? `\n… +${found.length - 15}` : ''));
}

/* ---------- persistent menu handler (works after restarts, for anyone) ---------- */
function mount(client) {
    client.on(Events.InteractionCreate, async (i) => {
        try {
            if (!i.isStringSelectMenu?.() || !i.customId.startsWith('help_menu') || !i.guild) return;
            const owner = i.customId.split(':')[1];
            const ctx = { client, guild: i.guild, user: i.user, member: i.member, lang: getLang(i.guild.id), prefix: getPrefix(i.guild.id) };
            const payload = { embeds: [categoryEmbed(ctx, i.values[0])], components: [menu(ctx, owner || i.user.id)] };
            if (!owner || owner === i.user.id) await i.update(payload); else await i.reply({ embeds: payload.embeds, ephemeral: true });
        } catch (e) { console.error('[help] menu error:', e.message); }
    });
}

module.exports = { overview, menu, categoryEmbed, detail, search, resultsEmbed, catalog, subsOf, totalCommands, canUse, mount };
