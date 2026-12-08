// أدوات مشتركة لأوامر الإعداد
const isUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch { return false; } };
const textChannel = (c) => !!c && !!c.isTextBased?.() && !c.isVoiceBased?.() && !c.isThread?.();
const onOff = [{ name: { ar: 'تشغيل', en: 'on' }, value: 'on' }, { name: { ar: 'إيقاف', en: 'off' }, value: 'off' }];
const room = (ar, en) => ({ name: 'room', type: 'channel', required: true, description: { ar, en } });
const line = (what) => ({ name: 'line', type: 'string', required: true, description: { ar: `رابط صورة ${what} (يبدأ بـ https)`, en: `Image link for ${what} (starts with https)` } });
module.exports = { isUrl, textChannel, onOff, room, line };
