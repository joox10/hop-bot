const { PermissionsBitField: P } = require('discord.js');
const E = require('../../config/emojis');
const RE = /<(a?):(\w{2,32}):(\d{15,21})>/g;
const LIMIT = [50, 100, 150, 250];                               // عدد الإيموجي (العادي + المتحرك كل نوع لوحده) حسب مستوى البوست

module.exports = {
    name: 'copy-emoji', aliases: ['نسخ-ايموجي'], discordPermissions: ['ManageGuildExpressions'], botPermissions: ['ManageGuildExpressions'],
    description: { ar: 'نسخ إيموجي (عادي أو متحرك) أُرسل في روم إلى هذا السيرفر — للإدارة فقط', en: 'Copy a custom emoji (static or animated) sent in a channel into this server — staff only' },
    options: [
        { name: 'channel', type: 'channel', pos: 0, description: { ar: 'الروم الذي أُرسل فيه الإيموجي (الافتراضي: الروم الحالي)', en: 'The channel where the emoji was sent (default: this channel)' } },
        { name: 'message', type: 'string', pos: 1, description: { ar: 'رابط أو معرّف الرسالة التي تحتوي الإيموجي (الافتراضي: آخر رسالة فيها إيموجي)', en: 'Link or ID of the message with the emoji (default: the latest message that has one)' } },
    ],
    async run(ctx) {
        const { guild } = ctx; const ch = ctx.getChannel('channel') || ctx.channel;
        if (!ch?.messages) return ctx.warn(ctx.t({ ar: 'اختر روم نصي.', en: 'Choose a text channel.' }));
        const need = [P.Flags.ViewChannel, P.Flags.ReadMessageHistory];
        if (!ch.permissionsFor(ctx.member)?.has(need)) return ctx.deny(ctx.t({ ar: 'لا تملك صلاحية قراءة ذلك الروم.', en: "You can't read that channel." }));
        if (!ch.permissionsFor(guild.members.me)?.has(need)) return ctx.fail(ctx.t({ ar: 'لا أملك صلاحية قراءة ذلك الروم.', en: "I can't read that channel." }));

        let msg = null; const ref = ctx.getString('message')?.trim();
        if (ref) {
            const id = ref.match(/\/(\d{15,21})\/?$/)?.[1] || (/^\d{15,21}$/.test(ref) ? ref : null);
            msg = id ? await ch.messages.fetch(id).catch(() => null) : null;
            if (!msg) return ctx.warn(ctx.t({ ar: 'لم أجد هذه الرسالة في ذلك الروم.', en: 'I could not find that message in that channel.' }));
        } else {
            const recent = await ch.messages.fetch({ limit: 25 }).catch(() => null);
            msg = recent?.find(m => m.id !== ctx.message?.id && new RegExp(RE.source).test(m.content || '')) || null;
            if (!msg) return ctx.warn(ctx.t({ ar: 'لم أجد رسالة فيها إيموجي مخصص في آخر 25 رسالة. أرسل الإيموجي في الروم أو حدد الرسالة.', en: 'No message with a custom emoji in the last 25 messages. Send the emoji there or pick the message.' }));
        }
        const found = new Map(); for (const m of (msg.content || '').matchAll(RE)) if (!found.has(m[3])) found.set(m[3], { animated: !!m[1], name: m[2], id: m[3] });
        if (!found.size) return ctx.warn(ctx.t({ ar: 'هذه الرسالة لا تحتوي إيموجي مخصصًا.', en: 'That message has no custom emoji.' }));

        if (ctx.isSlash) await ctx.interaction.deferReply();
        const cap = LIMIT[guild.premiumTier] ?? 50; const made = [], failed = [];
        for (const e of [...found.values()].slice(0, 20)) {
            const used = guild.emojis.cache.filter(x => !!x.animated === e.animated).size;
            if (used >= cap) { failed.push(`${e.name} (${ctx.t({ ar: 'لا توجد خانات متاحة', en: 'no free slots' })})`); continue; }
            let name = e.name.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 32); if (name.length < 2) name = `emoji_${name}`;
            if (guild.emojis.cache.some(x => x.name === name)) name = `${name.slice(0, 28)}_${Math.floor(Math.random() * 900 + 100)}`;
            try { made.push(await guild.emojis.create({ attachment: `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? 'gif' : 'webp'}?size=128`, name, reason: `copy-emoji by ${ctx.user.tag}` })); }
            catch (err) { failed.push(`${e.name} (${err.code === 30008 ? ctx.t({ ar: 'تجاوزت الحد', en: 'limit reached' }) : ctx.t({ ar: 'فشل الرفع', en: 'upload failed' })})`); }
        }
        ctx.log('copy-emoji', { extra: `${made.length}/${found.size}` });
        const text = [made.length ? `${E.success} ${ctx.t({ ar: 'تم نسخ', en: 'Copied' })} ${made.length}: ${made.join(' ')}` : null, failed.length ? `${E.warn} ${ctx.t({ ar: 'تعذر', en: 'Failed' })}: ${failed.join('، ')}` : null].filter(Boolean).join('\n');
        return ctx.isSlash ? ctx.interaction.editReply({ content: text }) : ctx.reply(text);
    },
};
