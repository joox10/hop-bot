/**
 * جسر الأوامر القديمة
 * ------------------------------------------------------------
 * أي أمر سلاش قديم في slashcommand27/ بيتحوّل تلقائيًا لأمر موحد:
 *   - بيشتغل كمان بالبريفكس  h!اسم_الأمر  وبالاختصارات المخصصة (h!shortcut add ...)
 *   - بيدخل تحت نظام الصلاحيات (h!perms) سواء استُخدم بالسلاش أو البريفكس
 * من غير ما نعيد كتابة الأمر نفسه: بنبني "interaction" وهمي من رسالة البريفكس.
 * الأوامر اللي بتستخدم Modal (new-panel, say-channel, new-apply) بتشتغل بالسلاش فقط.
 * في الأوامر اللي فيها أكتر من كلمة في النص اكتب النص بين علامتي تنصيص "هكذا".
 */
const { ApplicationCommandOptionType: T, PermissionsBitField } = require('discord.js');
const E = require('../config/emojis');
const { t } = require('./i18n');
const { getLang, getPrefix } = require('./store');
const perms = require('./permissions');

const BOOL_T = ['true', 'yes', 'on', '1', 'نعم', 'ايوه', 'تشغيل'], BOOL_F = ['false', 'no', 'off', '0', 'لا', 'ايقاف'];

/* ------------------------------ parsing ------------------------------ */
function tokenize(text) {
    const out = []; const re = /"([^"]*)"|“([^”]*)”|(\S+)/g; let m;
    while ((m = re.exec(text))) out.push({ value: m[1] ?? m[2] ?? m[3], quoted: m[3] === undefined, end: re.lastIndex, start: m.index });
    return out;
}
const idOf = (tok, kind) => {
    const re = kind === 'user' ? /^<@!?(\d{15,21})>$|^(\d{15,21})$/ : kind === 'role' ? /^<@&(\d{15,21})>$|^(\d{15,21})$/ : /^<#(\d{15,21})>$|^(\d{15,21})$/;
    const m = String(tok).match(re); return m ? (m[1] || m[2]) : null;
};

/** options = JSON من data.toJSON().options */
function parse(options, text, message) {
    let toks = tokenize(text.trim()); let list = options || []; let sub = null, group = null;
    const hasSub = list.some(o => o.type === T.Subcommand || o.type === T.SubcommandGroup);
    if (hasSub) {
        const pick = (arr, tok) => arr.find(o => (o.type === T.Subcommand || o.type === T.SubcommandGroup) && o.name === tok?.value.toLowerCase());
        let o = pick(list, toks[0]); if (!o) return { error: 'sub', choices: list.filter(x => x.type <= 2).map(x => x.name) };
        toks = toks.slice(1);
        if (o.type === T.SubcommandGroup) { group = o.name; const s = pick(o.options || [], toks[0]); if (!s) return { error: 'sub', choices: (o.options || []).map(x => x.name) }; sub = s.name; list = s.options || []; toks = toks.slice(1); }
        else { sub = o.name; list = o.options || []; }
    }
    const values = {}; const ids = { user: {}, channel: {}, role: {} }; let i = 0; let atts = [...(message.attachments?.values() || [])];
    // نص الباقي بعد التوكن i (بنحسب موقعه من التوكنز الأصلية)
    const all = tokenize(text.trim()); const offset = all.length - toks.length;
    const remainder = (idx) => { const t0 = all[offset + idx]; return t0 ? text.trim().slice(t0.start).replace(/^["“]|["”]$/g, '') : ''; };
    for (let k = 0; k < list.length; k++) {
        const o = list[k]; const last = k === list.length - 1;
        if (o.type === T.Attachment) { const a = atts.shift(); if (a) values[o.name] = a; else if (o.required) return { error: o.name }; continue; }
        if (i >= toks.length) { if (o.required) return { error: o.name }; continue; }
        const tok = toks[i];
        if ([T.User, T.Role, T.Channel, T.Mentionable].includes(o.type)) {
            const kind = o.type === T.User ? 'user' : o.type === T.Role ? 'role' : o.type === T.Channel ? 'channel' : 'user';
            const id = idOf(tok.value, kind) || (o.type === T.Mentionable ? idOf(tok.value, 'role') : null);
            if (!id) { if (o.required) return { error: o.name }; continue; }
            values[o.name] = id; (ids[kind] = ids[kind] || {})[o.name] = id; i++;
        } else if (o.type === T.Integer || o.type === T.Number) {
            const n = o.type === T.Integer ? parseInt(tok.value, 10) : parseFloat(tok.value);
            if (Number.isNaN(n)) { if (o.required) return { error: o.name }; continue; }
            if ((o.min_value !== undefined && n < o.min_value) || (o.max_value !== undefined && n > o.max_value)) return { error: o.name };
            values[o.name] = n; i++;
        } else if (o.type === T.Boolean) {
            const v = tok.value.toLowerCase(); if (BOOL_T.includes(v) || v === o.name) values[o.name] = true;   // اكتب اسم الخيار نفسه (مثال: h!server roles) else if (BOOL_F.includes(v)) values[o.name] = false;
            else { if (o.required) return { error: o.name }; continue; } i++;
        } else {                                            // String
            if (o.choices?.length) {
                const c = o.choices.find(c => String(c.value).toLowerCase() === tok.value.toLowerCase() || String(c.name).toLowerCase() === tok.value.toLowerCase());
                if (!c) { if (o.required) return { error: o.name }; continue; }
                values[o.name] = c.value; i++;
            } else if (last) { values[o.name] = remainder(i); i = toks.length; }
            else { values[o.name] = tok.value; i++; }
        }
    }
    return { values, ids, sub, group };
}

function usage(cmd, guildId) {
    const p = getPrefix(guildId); const fmt = (o) => (o.required ? `<${o.name}>` : `[${o.name}]`);
    const opts = cmd._json || [];
    if (opts.some(o => o.type <= 2)) return `${p}${cmd.name} <${opts.filter(o => o.type <= 2).map(o => o.name).join('|')}> ...`;
    return `${p}${cmd.name} ${opts.map(fmt).join(' ')}`.trim();
}

/* ------------------------------ fake interaction ------------------------------ */
class FakeOptions {
    constructor(parsed, res) { this.p = parsed; this.res = res; }
    _v(n) { return this.p.values?.[n] ?? null; }
    getString(n) { const v = this._v(n); return v == null ? null : String(v); }
    getInteger(n) { return this._v(n); } getNumber(n) { return this._v(n); } getBoolean(n) { return this._v(n); }
    getUser(n) { return this.res.users[n] || null; } getMember(n) { return this.res.members[n] || null; }
    getChannel(n) { return this.res.channels[n] || null; } getRole(n) { return this.res.roles[n] || null; }
    getMentionable(n) { return this.res.roles[n] || this.res.members[n] || this.res.users[n] || null; }
    getAttachment(n) { return this._v(n); }
    getSubcommand() { return this.p.sub; } getSubcommandGroup() { return this.p.group; }
    get data() { return Object.entries(this.p.values || {}).map(([name, value]) => ({ name, value })); }
}

class FakeInteraction {
    constructor(client, message, cmd, parsed, res) {
        Object.assign(this, { client, message, commandName: cmd.name, user: message.author, member: message.member, guild: message.guild, guildId: message.guildId,
            channel: message.channel, channelId: message.channelId, createdTimestamp: message.createdTimestamp, id: message.id, locale: 'ar', replied: false, deferred: false, ephemeral: false, _reply: null, fromMessage: true });
        this.options = new FakeOptions(parsed, res); this.memberPermissions = message.member?.permissions; this.appPermissions = message.guild?.members.me?.permissions;
        this._slashOnly = cmd.name;
    }
    isChatInputCommand() { return true; } isCommand() { return true; } isRepliable() { return true; } inGuild() { return !!this.guild; }
    isButton() { return false; } isModalSubmit() { return false; } isStringSelectMenu() { return false; } isAutocomplete() { return false; } isContextMenuCommand() { return false; }
    _clean(o) { if (typeof o === 'string') o = { content: o }; const { ephemeral, flags, fetchReply, ...rest } = o || {}; return { allowedMentions: { repliedUser: false }, ...rest }; }
    async _send(o) { try { return await this.message.reply(this._clean(o)); } catch { return this.channel.send(this._clean(o)); } }
    async reply(o) { this.replied = true; this._reply = await this._send(o); return this._reply; }
    async deferReply() { this.deferred = true; this.channel.sendTyping?.().catch(() => {}); }
    async editReply(o) { if (this._reply) { this._reply = await this._reply.edit(this._clean(o)).catch(() => this._send(o)); return this._reply; } this.replied = true; this._reply = await this._send(o); return this._reply; }
    async followUp(o) { return this.channel.send(this._clean(o)); }
    async fetchReply() { return this._reply; }
    async deleteReply() { if (this._reply) await this._reply.delete().catch(() => {}); }
    async showModal() { await this._send({ content: `${E.warn} هذا الأمر يعمل بالسلاش فقط: \`/${this._slashOnly}\`` }); }
}

/* ------------------------------ resolving mentions to real objects ------------------------------ */
async function resolve(client, message, parsed) {
    const res = { users: {}, members: {}, channels: {}, roles: {} };
    for (const [n, id] of Object.entries(parsed.ids?.user || {})) {
        const u = await client.users.fetch(id).catch(() => null); if (u) { res.users[n] = u; res.members[n] = await message.guild.members.fetch(id).catch(() => null); }
    }
    for (const [n, id] of Object.entries(parsed.ids?.channel || {})) res.channels[n] = message.guild.channels.cache.get(id) || null;
    for (const [n, id] of Object.entries(parsed.ids?.role || {})) res.roles[n] = message.guild.roles.cache.get(id) || null;
    return res;
}

/* ------------------------------ mounting ------------------------------ */
function flatForHelp(json) {
    const out = [];
    for (const o of json || []) { if (o.type <= 2) { out.push({ name: o.name, required: false, description: { ar: o.description, en: o.description } }); continue; }
        out.push({ name: o.name, required: !!o.required, description: { ar: o.description || '-', en: o.description || '-' } }); }
    return out;
}

// أوامر قديمة بتفحص صلاحيتها جوه الكود من غير علم adminsOnly؛ بنعلنها هنا عشان تتخفي من قائمة / والـ help عن اللي ما يقدرش يستخدمها
const LEGACY_PERMS = { automod: ['Administrator'], autorole: ['ManageRoles'], edit: ['ManageMessages'] };

/** بيحوّل كل أوامر السلاش القديمة لأوامر موحدة (بريفكس + اختصارات + صلاحيات) */
function folderMap() {
    const fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..', 'slashcommand27'); const map = {};
    for (const d of fs.existsSync(root) ? fs.readdirSync(root) : []) {
        const dir = path.join(root, d); if (!fs.statSync(dir).isDirectory()) continue;
        for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) { try { map[require(path.join(dir, f)).data.name] = d; } catch {} }
    }
    return map;
}

function mount(client, commands, ownerId) {
    let n = 0; const folders = folderMap();
    for (const [name, entry] of client.one4allSlashCommands) {
        if (commands.has(name) || !entry.data || typeof entry.execute !== 'function') continue;
        const json = entry.data.toJSON(); const original = entry.execute;
        const cmd = {
            name, legacy: true, slash: false, category: folders[name] || 'other', hasSlash: true, _json: json.options || [],
            description: { ar: json.description || '-', en: json.description || '-' },
            options: flatForHelp(json.options), aliases: [],
            discordPermissions: entry.adminsOnly ? ['Administrator'] : (LEGACY_PERMS[name] || []), ownerOnly: !!entry.ownersOnly,
            usage: (guildId) => usage(cmd, guildId),
            parse: (text, message) => parse(json.options, text, message),
            async run(ctx) {
                const res = await resolve(ctx.client, ctx.message, ctx.values);
                const fake = new FakeInteraction(ctx.client, ctx.message, cmd, ctx.values, res);
                await original(fake, ctx.client);
            },
        };
        commands.set(name, cmd);
        // السلاش: نفس نظام الصلاحيات (h!perms). adminsOnly بيتحول لصلاحية افتراضية عشان الرتب المسموح لها تقدر تستخدمه.
        entry.adminsOnly = false;
        entry.execute = async (interaction, c) => {
            if (interaction.guild && interaction.member) {
                const r = perms.check(interaction.member, cmd, ownerId);
                if (!r.ok) {
                    const lang = getLang(interaction.guild.id);
                    return interaction.reply({ content: `${E.deny} ${t(lang, r.reason === 'disabled' ? 'disabled' : r.reason === 'role' || r.reason === 'denied' ? 'noRole' : 'noPerm')}`, ephemeral: true });
                }
            }
            return original(interaction, c);
        };
        n++;
    }
    return n;
}

module.exports = { mount, parse, tokenize, usage, FakeInteraction };
