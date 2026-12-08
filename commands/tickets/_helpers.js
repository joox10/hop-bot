// أدوات مشتركة لأوامر التذاكر (الملفات اللي بتبدأ بـ _ مش بتتحمل كأمر)
const E = require('../../config/emojis');
const T = require('../../core/tickets');
const base = (ctx) => ({ client: ctx.client, guild: ctx.guild, channel: ctx.channel, user: ctx.user, member: ctx.member });
const fail = (ctx, r) => ctx.fail(T.tx(ctx.lang, r.key, r.vars));
// أوامر التذاكر بتنشر النتيجة في القناة نفسها، فهنا بنأكد بس (سلاش: رد مخفي / بريفكس: ريأكشن)
const done = (ctx, text) => ctx.isSlash ? ctx.reply({ content: `${E.success} ${text}`, ephemeral: true }) : ctx.message.react(E.success).catch(() => {});
module.exports = { base, fail, done, T, E };
