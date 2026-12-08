/**
 * نواة الأوامر الموحدة
 * أمر واحد (ملف واحد في /commands) → يشتغل كـ  /سلاش  و  h!بريفكس  و  اختصارات السيرفر،
 * بنفس المنطق والصلاحيات. الـ help والداشبورد بيقروا من نفس التعريفات.
 */
const fs = require('fs');
const path = require('path');
const { Collection, SlashCommandBuilder, PermissionsBitField } = require('discord.js');
const E = require('../config/emojis');
const { t } = require('./i18n');
const { getLang, getPrefix } = require('./store');
const perms = require('./permissions');
const triggers = require('./triggers');

const commands = new Collection();

/** صلاحيات ديسكورد (أسماء) → رقم Bitfield. ownerOnly ← "0" (أدمن السيرفر فقط في القائمة؛ والبوت يفحص المالك بنفسه) */
const permBits = (list = []) => list.reduce((acc, p) => acc | (PermissionsBitField.Flags[p] || 0n), 0n);
const withEnglish = () => process.env.SLASH_ENGLISH_LOCALIZATION === 'true';        // افتراضيًا الأوصاف عربي للكل (ديسكورد بيعرض ترجمة اللغة اللي على جهاز المستخدم لو موجودة)
const loc = (d) => (withEnglish() ? { 'en-US': cut(d.en), 'en-GB': cut(d.en) } : null);
const hideSlash = () => process.env.HIDE_SLASH_BY_PERMISSION !== 'false';
function defaultPermsOf(cmd) { if (!hideSlash()) return null; if (cmd.ownerOnly) return '0'; const b = permBits(cmd.discordPermissions); return b > 0n ? String(b) : null; }

/* ------------------------------ loading ------------------------------ */
function load(dir = path.join(__dirname, '..', 'commands')) {
    for (const folder of fs.readdirSync(dir)) {
        const full = path.join(dir, folder);
        if (!fs.statSync(full).isDirectory()) continue;
        for (const file of fs.readdirSync(full).filter(f => f.endsWith('.js') && !f.startsWith('_'))) {
            const cmd = require(path.join(full, file));
            if (!cmd.name || typeof cmd.run !== 'function') { console.error(`[commands] skipped ${folder}/${file}`); continue; }
            cmd.category = cmd.category || folder;
            cmd.options = cmd.options || [];
            commands.set(cmd.name, cmd);
        }
    }
    return commands;
}

/* ------------------------------ slash ------------------------------ */
const cut = (s, n = 100) => String(s || '-').slice(0, n);
function addOption(b, o) {
    const add = { user: 'addUserOption', string: 'addStringOption', integer: 'addIntegerOption', role: 'addRoleOption', channel: 'addChannelOption', boolean: 'addBooleanOption', number: 'addNumberOption', attachment: 'addAttachmentOption' };
    b[add[o.type]]((opt) => {
        opt.setName(o.name).setDescription(cut(o.description.ar))
            .setDescriptionLocalizations(loc(o.description))
            .setRequired(!!o.required);
        if (o.choices) opt.addChoices(...o.choices.map(c => ({ name: c.name.ar || c.name, ...(withEnglish() ? { name_localizations: { 'en-US': c.name.en || c.name } } : {}), value: c.value })));
        if (o.type === 'integer' || o.type === 'number') { if (o.min !== undefined) opt.setMinValue(o.min); if (o.max !== undefined) opt.setMaxValue(o.max); }
        return opt;
    });
}
function buildSlash(cmd) {
    const b = new SlashCommandBuilder().setName(cmd.name)
        .setDescription(cut(cmd.description.ar))
        .setDescriptionLocalizations(loc(cmd.description));
    if (cmd.guildOnly !== false) b.setDMPermission(false);
    const dp = defaultPermsOf(cmd); if (dp !== null) b.setDefaultMemberPermissions(dp);       // مخفي عن اللي مالوش الصلاحية في قائمة /
    if (cmd.subcommands) {
        for (const s of cmd.subcommands) b.addSubcommand((sb) => {
            sb.setName(s.name).setDescription(cut(s.description.ar)).setDescriptionLocalizations(loc(s.description));
            for (const o of s.options || []) addOption(sb, o);
            return sb;
        });
    } else for (const o of cmd.options) addOption(b, o);
    return b;
}

/* ------------------------------ context ------------------------------ */
const idOf = (tok, kind) => {
    const m = tok.match(kind === 'user' ? /^<@!?(\d{15,21})>$|^(\d{15,21})$/ : kind === 'role' ? /^<@&(\d{15,21})>$|^(\d{15,21})$/ : /^<#(\d{15,21})>$|^(\d{15,21})$/);
    return m ? (m[1] || m[2]) : null;
};

function parseArgs(cmd, text) {
    let opts = cmd.options; let sub = null;
    if (cmd.subcommands) {
        const m = text.trim().match(/^(\S+)\s*([\s\S]*)$/); const word = m?.[1]?.toLowerCase();
        sub = cmd.subcommands.find(x => x.name === word || (x.aliases || []).includes(word));
        if (!sub) return { error: '__sub' };
        opts = sub.options || []; text = m[2];
    }
    if (opts.some(o => o.pos !== undefined)) opts = [...opts].sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0));     // ترتيب البريفكس (pos) ممكن يختلف عن ترتيب السلاش
    const toks = [], starts = []; { const re = /"([^"]+)"|“([^”]+)”|(\S+)/g; let m; while ((m = re.exec(text))) { toks.push(m[1] ?? m[2] ?? m[3]); starts.push(m.index); } }
    const out = {}; let i = 0; const subName = sub?.name;
    for (const o of opts) {
        if (i >= toks.length) break;
        if (o.type === 'string' && o.rest) { out[o.name] = text.slice(starts[i]).trim(); i = toks.length; continue; }
        const tok = toks[i];
        if (o.type === 'user' || o.type === 'role' || o.type === 'channel') {
            const id = idOf(tok, o.type); if (!id) { if (o.required) return { error: o.name, sub: subName }; continue; }
            out[o.name] = id; i++;
        } else if (o.type === 'integer' || o.type === 'number') {
            const n = o.type === 'integer' ? parseInt(tok, 10) : parseFloat(tok); if (Number.isNaN(n)) { if (o.required) return { error: o.name, sub: subName }; continue; }
            if ((o.min !== undefined && n < o.min) || (o.max !== undefined && n > o.max)) return { error: o.name, sub: subName };      // خارج المدى المسموح (زي ما ديسكورد بيمنعه في السلاش)
            out[o.name] = n; i++;
        } else if (o.type === 'boolean') {
            const v = tok.toLowerCase(); if (['true', 'yes', 'on', '1', 'نعم', 'ايوه', o.name].includes(v)) out[o.name] = true;     // اكتب اسم الخيار نفسه (مثال: h!hide all) else if (['false', 'no', 'off', '0', 'لا'].includes(v)) out[o.name] = false;
            else { if (o.required) return { error: o.name, sub: subName }; continue; } i++;
        } else {
            if (o.choices) {
                const c = o.choices.find(c => String(c.value).toLowerCase() === tok.toLowerCase() || [c.name.ar, c.name.en].some(x => x && x.toLowerCase() === tok.toLowerCase()));
                if (!c) { if (o.required) return { error: o.name, sub: subName }; continue; }
                out[o.name] = c.value; i++;
            } else { out[o.name] = tok; i++; }
        }
    }
    for (const o of opts) if (o.required && out[o.name] === undefined) return { error: o.name, sub: subName };
    if (subName) out.__sub = subName;
    return { values: out };
}

function usageOf(cmd, guildId, lang, subName) {
    const p = getPrefix(guildId);
    if (cmd.subcommands && !subName) return `${p}${cmd.name} <${cmd.subcommands.map(s => s.name).join('|')}> ...`;
    const opts = cmd.subcommands ? (cmd.subcommands.find(s => s.name === subName)?.options || []) : cmd.options;
    const o = opts.map(o => (o.required ? `<${o.name}>` : `[${o.name}]`)).join(' ');
    return `${p}${cmd.name}${subName ? ' ' + subName : ''} ${o}`.trim();
}

function makeContext({ client, cmd, interaction, message, values }) {
    const guild = (interaction || message).guild;
    const lang = guild ? getLang(guild.id) : 'ar';
    const user = interaction ? interaction.user : message.author;
    const ctx = {
        client, cmd, guild, lang, user, isSlash: !!interaction, interaction, message, values,
        member: interaction ? interaction.member : message.member,
        channel: interaction ? interaction.channel : message.channel,
        prefix: guild ? getPrefix(guild.id) : getPrefix('0'),
        t: (o) => (typeof o === 'string' ? o : (o[lang] || o.ar)),
        sys: (key, vars) => t(lang, key, vars, guild?.id),
    };
    ctx.sub = interaction ? (cmd.subcommands ? interaction.options.getSubcommand() : null) : (values?.__sub || null);
    ctx.getString = (n) => interaction ? interaction.options.getString(n) : (values?.[n] ?? null);
    ctx.getInteger = (n) => interaction ? interaction.options.getInteger(n) : (values?.[n] ?? null);
    ctx.getBoolean = (n) => interaction ? interaction.options.getBoolean(n) : (values?.[n] ?? null);
    ctx.getUser = async (n) => interaction ? interaction.options.getUser(n) : (values?.[n] ? client.users.fetch(values[n]).catch(() => null) : null);
    ctx.getMember = async (n) => {
        const u = await ctx.getUser(n); if (!u || !guild) return null;
        return guild.members.fetch(u.id).catch(() => null);
    };
    ctx.getRole = (n) => interaction ? interaction.options.getRole(n) : (values?.[n] ? guild.roles.cache.get(values[n]) || null : null);
    ctx.getChannel = (n) => interaction ? interaction.options.getChannel(n) : (values?.[n] ? guild.channels.cache.get(values[n]) || null : null);

    ctx.reply = async (payload) => {
        if (typeof payload === 'string') payload = { content: payload };
        if (interaction) {
            const p = { ...payload }; 
            if (interaction.replied || interaction.deferred) return interaction.followUp(p);
            return interaction.reply(p);
        }
        const { ephemeral, ...rest } = payload;
        return message.reply({ ...rest, allowedMentions: { repliedUser: false, parse: [] } });
    };
    ctx.ok = (text, o = {}) => ctx.reply({ content: `${E.success} ${text}`, ...o });
    ctx.fail = (text, o = {}) => ctx.reply({ content: `${E.error} ${text}`, ephemeral: true, ...o });
    ctx.warn = (text, o = {}) => ctx.reply({ content: `${E.warn} ${text}`, ephemeral: true, ...o });
    ctx.deny = (text, o = {}) => ctx.reply({ content: `${E.deny} ${text}`, ephemeral: true, ...o });
    // نقطة ربط نظام اللوج الموحد (المرحلة 3)
    ctx.log = (action, data = {}) => client.emit('hopAction', { guild, action, moderator: user, command: cmd.name, ...data });
    return ctx;
}

/* ------------------------------ dispatch ------------------------------ */
async function execute(cmd, ctx, ownerId) {
    const { guild } = ctx;
    if (cmd.guildOnly !== false && !guild) return ctx.fail(ctx.sys('guildOnly'));
    if (cmd.ownerOnly && ctx.user.id !== ownerId) return ctx.deny(ctx.sys('ownerOnly'));
    if (guild) {
        const res = perms.check(ctx.member, cmd, ownerId);
        if (!res.ok) return ctx.deny(ctx.sys(res.reason === 'disabled' ? 'disabled' : res.reason === 'role' || res.reason === 'denied' ? 'noRole' : 'noPerm'));
        const need = cmd.botPermissions || [];
        if (need.length && !need.every(p => guild.members.me.permissions.has(PermissionsBitField.Flags[p]))) return ctx.fail(ctx.sys('botNoPerm'));
    }
    try { await cmd.run(ctx); }
    catch (err) {
        console.error(`🔴 | error in command ${cmd.name}:`, err);
        await ctx.fail(ctx.sys('unexpected')).catch(() => {});
    }
}

/** يسجل الأوامر الجديدة جوه نظام السلاش القديم + يشغّل مستمع الرسائل (h!) */
function mount(client, slashJsonList, ownerId) {
    require('./merge').mount(client, slashJsonList);      // دمج الأوامر القديمة المتشابهة + حذف اللي اتشال
    load();
    for (const cmd of commands.values()) {
        if (cmd.slash === false) continue;       // أمر بريفكس فقط (ديسكورد بيسمح بـ 100 أمر سلاش كحد أقصى)
        const data = buildSlash(cmd);
        slashJsonList.push(data.toJSON());
        client.one4allSlashCommands.set(cmd.name, {
            data,
            execute: (interaction) => execute(cmd, makeContext({ client, cmd, interaction }), ownerId),
        });
    }
    // تهذيب كل الأوصاف للفصحى (القديم + الجديد) وتثبيت النتيجة في بيانات الأوامر
    require('./arabic').applyAll(slashJsonList);
    for (const j of slashJsonList) { const e = client.one4allSlashCommands.get(j.name); if (e && !e.__normalized) { e.data = { name: j.name, description: j.description, toJSON: () => j }; e.__normalized = true; } }
    client.hopCommands = commands;
    require('./helpview').mount(client);
    require('./autoreply').mount(client); require('./afk').mount(client); require('./apply').mount(client); require('./cases').mount(client); require('./suggestions').mount(client); require('./cases').migrateLegacy().catch(e => console.error('[cases] migrate:', e.message));
    const bridged = require('./legacy').mount(client, commands, ownerId);   // الأوامر القديمة: بريفكس + اختصارات + صلاحيات
    // نفس الإخفاء للأوامر القديمة/المدموجة (بعد ما اتحولت لأوامر موحدة وعرفنا صلاحياتها)
    for (const j of slashJsonList) { if (j.default_member_permissions != null) continue; const c = commands.get(j.name); const dp = c && defaultPermsOf(c); if (dp != null) j.default_member_permissions = dp; }
    if (slashJsonList.length > 100) console.warn(`⚠️  ${slashJsonList.length} slash commands — Discord's limit is 100! Mark some commands with slash:false.`);

    client.on('messageCreate', async (message) => {
        try {
            if (!message.guild || message.author.bot || !message.content) return;
            const hit = triggers.resolve(message.content, message.guild.id, commands);
            if (!hit) return;
            const rest = (hit.sub ? `${hit.sub} ` : '') + message.content.trim().slice(hit.trigger.length);
            const parsed = hit.cmd.parse ? await hit.cmd.parse(rest, message, client) : parseArgs(hit.cmd, rest);
            const lang = getLang(message.guild.id);
            if (parsed.error) {
                const u = hit.cmd.usage ? hit.cmd.usage(message.guild.id) : usageOf(hit.cmd, message.guild.id, lang, parsed.sub);
                return message.reply({ content: `${E.warn} **${t(lang, 'usage')}:** \`${u}\``, allowedMentions: { repliedUser: false } });
            }
            if (message.member?.partial) await message.member.fetch().catch(() => {});
            await execute(hit.cmd, makeContext({ client, cmd: hit.cmd, message, values: hit.cmd.parse ? parsed : parsed.values }), ownerId);
        } catch (err) { console.error('🔴 | prefix dispatcher error:', err); }
    });
    console.log(`✅ ${commands.size} commands ready (/ + prefix + shortcuts) — ${bridged} legacy commands bridged`);
}

module.exports = { commands, load, mount, buildSlash, parseArgs, makeContext, execute, usageOf };
