const os = require('os'); const { version } = require('discord.js'); const { panel, duration } = require('../../core/ui'); const E = require('../../config/emojis'); const { links } = require('../../config');
module.exports = {
    name: 'bot', aliases: ['البوت'], discordPermissions: [],
    description: { ar: 'معلومات البوت: الحالة العامة، سرعة الاستجابة، رابط الدعوة، وسيرفر الدعم', en: 'Bot info: overview, response speed, invite link and support server' },
    subcommands: [
        { name: 'info', description: { ar: 'معلومات عن البوت', en: 'Information about the bot' }, options: [] },
        { name: 'ping', description: { ar: 'سرعة استجابة البوت', en: 'Bot response speed' }, options: [] },
        { name: 'invite', description: { ar: 'رابط دعوة البوت إلى سيرفرك', en: 'Invite the bot to your server' }, options: [] },
        { name: 'support', description: { ar: 'رابط سيرفر الدعم الفني', en: 'Support server link' }, options: [] },
    ],
    async run(ctx) {
        if (ctx.sub === 'invite') return ctx.reply(ctx.t({ ar: `رابط دعوة البوت: ${links.invite}`, en: `Bot invite: ${links.invite}` }));
        if (ctx.sub === 'support') return ctx.reply(ctx.t({ ar: `سيرفر الدعم الفني: ${links.support}`, en: `Support server: ${links.support}` }));
        if (ctx.sub === 'ping') {
            const t0 = Date.now(); const m = await ctx.reply(`${E.loading} ...`); const msg = ctx.isSlash ? await ctx.interaction.fetchReply().catch(() => null) : m;
            const api = Math.max(0, Math.round(ctx.client.ws.ping)); const round = Date.now() - t0; const text = `${E.success} **${ctx.t({ ar: 'سرعة البوت', en: 'Bot latency' })}:** \`${round}ms\` — API: \`${api}ms\``;
            return ctx.isSlash ? ctx.interaction.editReply({ content: text }) : msg?.edit({ content: text }).catch(() => {});
        }
        const mem = process.memoryUsage().heapUsed / 1048576; const c = ctx.client;
        return ctx.reply(panel({ title: `${E.hop} ${ctx.t({ ar: 'معلومات البوت', en: 'Bot information' })}`, accent: 0x00ae86, thumbnail: c.user.displayAvatarURL?.() || undefined, body:
            `**السيرفرات:** ${c.guilds.cache.size}\n**المستخدمون:** ${c.guilds.cache.reduce((n, g) => n + (g.memberCount || 0), 0)}\n**الذاكرة المستخدمة:** ${mem.toFixed(1)} MB\n**مدة التشغيل:** ${duration(process.uptime() * 1000)}\n**الإصدارات:** Node ${process.version} • discord.js ${version}` }));
    },
};
