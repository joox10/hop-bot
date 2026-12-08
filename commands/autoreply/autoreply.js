const AR = require('../../core/autoreply');
const E = require('../../config/emojis');
module.exports = {
    name: 'autoreply', aliases: ['رد', 'ردود'], discordPermissions: ['ManageGuild'],
    description: { ar: 'الردود التلقائية: لما يكتب عضو كلمة معينة يرد البوت عليه تلقائيًا', en: 'Auto replies: when a member writes a trigger word the bot answers automatically' },
    subcommands: [
        { name: 'add', description: { ar: 'إضافة رد تلقائي جديد (يدعم {user} و {username} و {server} و {channel} داخل الرد)', en: 'Add an auto reply' }, options: [
            { name: 'word', type: 'string', required: true, pos: 1, description: { ar: 'الكلمة أو الجملة اللي يرد عليها البوت (بين علامتي تنصيص لو فيها مسافات)', en: 'Trigger word or phrase (in quotes if it has spaces)' } },
            { name: 'reply', type: 'string', required: true, rest: true, pos: 2, description: { ar: 'نص الرد (يدعم {user} {username} {server} {channel})', en: 'Reply text' } },
            { name: 'match', type: 'string', pos: 0, description: { ar: 'نوع المطابقة (الافتراضي: مطابقة تامة)', en: 'Match type (default: exact)' },
              choices: [{ name: { ar: 'مطابقة تامة', en: 'exact' }, value: 'exact' }, { name: { ar: 'يحتوي الكلمة', en: 'contains' }, value: 'contains' }, { name: { ar: 'يبدأ بالكلمة', en: 'starts with' }, value: 'starts' }] },
        ] },
        { name: 'list', description: { ar: 'عرض كل الردود التلقائية بصفحات', en: 'List all auto replies' }, options: [] },
        { name: 'remove', description: { ar: 'حذف رد تلقائي (برقمه أو بكلمته)', en: 'Remove an auto reply (by number or word)' }, options: [
            { name: 'target', type: 'string', required: true, rest: true, description: { ar: 'رقم الرد (من القائمة) أو الكلمة', en: 'Reply number (from the list) or the word' } },
        ] },
    ],
    async run(ctx) {
        const g = ctx.guild.id;
        if (ctx.sub === 'list') return ctx.reply(AR.listPayload(ctx.guild, 0, ctx.user.id));
        if (ctx.sub === 'add') {
            const word = ctx.getString('word').trim().slice(0, 100); const reply = ctx.getString('reply').trim().slice(0, 1900);
            if (!word || !reply) return ctx.warn(ctx.t({ ar: 'اكتب الكلمة والرد.', en: 'Provide the word and the reply.' }));
            const r = await AR.add(g, { word, reply, match: ctx.getString('match') || 'exact', by: ctx.user.id });
            if (!r.ok) return ctx.warn(ctx.t(r.key === 'limit' ? { ar: `وصلت للحد الأقصى (${AR.MAX} رد).`, en: `Limit reached (${AR.MAX}).` } : { ar: 'هذه الكلمة موجودة بنفس نوع المطابقة.', en: 'That word already exists with the same match type.' }));
            return ctx.ok(ctx.t({ ar: `تم إضافة الرد **#${r.id}** للكلمة \`${word}\`.`, en: `Reply **#${r.id}** added for \`${word}\`.` }));
        }
        if (ctx.sub === 'remove') {
            const hit = await AR.remove(g, ctx.getString('target').trim());
            return hit ? ctx.ok(ctx.t({ ar: `تم حذف الرد **#${hit.id}** (\`${hit.word}\`).`, en: `Reply **#${hit.id}** removed.` })) : ctx.warn(ctx.t({ ar: 'لم أجد ردًا بهذا الرقم أو الكلمة.', en: 'No reply with that number or word.' }));
        }
    },
};
