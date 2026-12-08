/**
 * يصدّر نصوص كل الأوامر إلى locales/ar.json و locales/en.json (لتعديلها أو للداشبورد).
 *   npm run locales
 * المفاتيح: "اسم_الأمر" و "اسم_الأمر/الفرعي" و "اسم_الأمر/الفرعي/الخيار" (وصف) و "…#القيمة" (اسم اختيار بالإنجليزي).
 * اللي قيمته فاضية في en.json بيرجع للعربي لحد ما تترجمه.
 */
process.env.DISCORD_TOKEN = process.env.DISCORD_TOKEN || 'x'; delete process.env.MONGODB_URI;
const { EventEmitter } = require('events'); const { Collection } = require('discord.js'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const core = require(path.join(root, 'core/commands')); const { EN } = require(path.join(root, 'core/merge')); const { M } = require(path.join(root, 'core/i18n'));
const client = new EventEmitter(); client.user = { id: '0' }; client.one4allSlashCommands = new Collection(); const list = [];
for (const d of fs.readdirSync(path.join(root, 'slashcommand27'))) { const dir = path.join(root, 'slashcommand27', d); if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) { const c = require(path.join(dir, f)); client.one4allSlashCommands.set(c.data.name, c); list.push(c.data.toJSON()); } }
core.mount(client, list, '0');

const ar = { sys: {}, commands: {} }, en = { sys: {}, commands: {} };
for (const [k, v] of Object.entries(M)) { ar.sys[k] = v.ar; en.sys[k] = v.en; }
const walk = (node, key) => { ar.commands[key] = node.description; en.commands[key] = ''; for (const c of node.choices || []) { ar.commands[`${key}#${c.value}`] = c.name; en.commands[`${key}#${c.value}`] = ''; } for (const o of node.options || []) walk(o, `${key}/${o.name}`); };
for (const j of list) walk(j, j.name);
// الإنجليزي: من تعريفات الأوامر الجديدة
const uni = client.hopCommands;
for (const [name, c] of uni) {
    if (c.legacy) continue; if (c.description?.en) en.commands[name] = c.description.en;
    const optsOf = (base, opts) => { for (const o of opts || []) { if (o.description?.en) en.commands[`${base}/${o.name}`] = o.description.en; for (const ch of o.choices || []) if (ch.name?.en) en.commands[`${base}/${o.name}#${ch.value}`] = ch.name.en; } };
    optsOf(name, c.options); for (const s of c.subcommands || []) { if (s.description?.en) en.commands[`${name}/${s.name}`] = s.description.en; optsOf(`${name}/${s.name}`, s.options); }
}
for (const [name, [desc, subs]] of Object.entries(EN)) { en.commands[name] = desc; for (const [s, d] of Object.entries(subs)) en.commands[`${name}/${s}`] = d; }
fs.mkdirSync(path.join(root, 'locales'), { recursive: true });
fs.writeFileSync(path.join(root, 'locales/ar.json'), JSON.stringify(ar, null, 2)); fs.writeFileSync(path.join(root, 'locales/en.json'), JSON.stringify(en, null, 2));
const missing = Object.values(en.commands).filter(v => !v).length;
console.log(`locales exported: ${Object.keys(ar.commands).length} keys — English filled: ${Object.keys(en.commands).length - missing}, empty (falls back to Arabic): ${missing}`);
process.exit(0);
