/** يولّد COMMANDS.md من الأوامر الفعلية:  npm run docs */
process.env.DISCORD_TOKEN = process.env.DISCORD_TOKEN || 'x'; delete process.env.MONGODB_URI;
const { EventEmitter } = require('events'); const { Collection } = require('discord.js'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'); const core = require(path.join(root, 'core/commands')); const H = require(path.join(root, 'core/helpview')); const PERM = require(path.join(root, 'core/permnames')); const { normalize } = require(path.join(root, 'core/arabic'));
const client = new EventEmitter(); client.user = { id: '0' }; client.one4allSlashCommands = new Collection(); const list = [];
for (const d of fs.readdirSync(path.join(root, 'slashcommand27'))) { const dir = path.join(root, 'slashcommand27', d); if (!fs.statSync(dir).isDirectory()) continue; for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) { const c = require(path.join(dir, f)); client.one4allSlashCommands.set(c.data.name, c); list.push(c.data.toJSON()); } }
core.mount(client, list, '0');
const D = (d) => normalize(typeof d === 'string' ? d : (d.ar || '')); const esc = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
const total = client.hopCommands.size;
let md = `# أوامر HOP-Bot\n\n**${total} أمر.** كل أمر بيشتغل بالسلاش \`/\` وبالبريفكس \`h!\` وبالاختصارات المخصصة (\`h!shortcut\`)، وتتحكم في رتبه بـ \`h!perms\`، والكل ظاهر في \`h!help\`.\n\n> الأوامر ذات **العمليات** تُكتب: \`/protection ban\` أو \`h!protection ban on 3\`. النص الطويل في **منتصف** الأمر بين علامتي تنصيص "هكذا". الحقل المميز بـ \`*\` مطلوب.\n\n`;
for (const cat of H.catalog(client)) {
    md += `## ${cat.label.ar}\n| الأمر | ما يفعله | العمليات والخيارات | الصلاحية |\n|---|---|---|---|\n`;
    for (const g of cat.groups) for (const c of g.list) {
        const subs = H.subsOf(c); const opts = c.legacy ? (c._json || []).filter(o => o.type > 2).map(o => ({ name: o.name, required: o.required, description: o.description })) : (c.options || []);
        const detail = subs.length ? subs.map(s => `**${s.name}**: ${D(s.description)}`).join('<br>') : opts.map(o => `\`${o.name}\`${o.required ? '*' : ''}: ${D(o.description)}`).join('<br>');
        md += `| \`h!${c.name}\` \`/${c.name}\` | ${esc(D(c.description))} | ${esc(detail) || '—'} | ${(c.discordPermissions || []).map(x => PERM[x] || x).join('، ') || 'للجميع'} |\n`;
    }
    md += '\n';
}
fs.writeFileSync(path.join(root, 'COMMANDS.md'), md); console.log('COMMANDS.md:', total, 'commands'); process.exit(0);
