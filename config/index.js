// كل الأسرار بتتقرا من ملف .env (أو من Environment Variables في الاستضافة)
// ما تكتبيش التوكن هنا أبداً.
require('dotenv').config();

const need = (name) => {
  const v = process.env[name];
  if (!v) console.warn(`⚠️  Missing environment variable: ${name}`);
  return v;
};

module.exports = {
  token: need('DISCORD_TOKEN'),
  owner: process.env.OWNER_ID,                 // ID بتاعك (للأوامر ownersOnly)
  prefix: process.env.PREFIX || 'h!',          // البريفكس الافتراضي
  links: {                                     // روابط أمر /bot invite و /bot support
    invite: process.env.INVITE_URL || 'https://bit.ly/invite-hop',
    support: process.env.SUPPORT_URL || 'https://discord.gg/vZhRwJbwnh',
  },
  cloudinary: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  },
};
