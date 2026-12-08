// رسائل النظام المشتركة (عربي افتراضي / إنجليزي حسب لغة السيرفر)
const M = {
  noPerm:      { ar: 'ليس لديك صلاحية لاستخدام هذا الأمر.', en: "You don't have permission to use this command." },
  noRole:      { ar: 'هذا الأمر مخصص لرتب معينة في هذا السيرفر.', en: 'This command is restricted to specific roles in this server.' },
  disabled:    { ar: 'هذا الأمر معطّل في هذا السيرفر.', en: 'This command is disabled in this server.' },
  guildOnly:   { ar: 'هذا الأمر يعمل داخل السيرفرات فقط.', en: 'This command only works inside servers.' },
  ownerOnly:   { ar: 'هذا الأمر لصاحب البوت فقط.', en: 'This command is for the bot owner only.' },
  botNoPerm:   { ar: 'ليس لدي الصلاحيات اللازمة لتنفيذ هذا الأمر.', en: "I don't have the permissions needed to run this command." },
  usage:       { ar: 'الاستخدام', en: 'Usage' },
  unexpected:  { ar: 'حدث خطأ غير متوقع أثناء تنفيذ الأمر.', en: 'An unexpected error occurred while running the command.' },
  userNotFound:{ ar: 'لم أجد هذا المستخدم.', en: 'I could not find that user.' },
};
// نصوص النظام: الداشبورد (مفتاح i18n_<guild>_<lang>_sys.<key>) ← ملف locales ← النص الافتراضي هنا
let files = {}; const loadFiles = () => { for (const l of ['ar', 'en']) { try { files[l] = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'locales', `${l}.json`), 'utf8')).sys || {}; } catch { files[l] = {}; } } };
loadFiles();
const t = (lang, key, vars = {}, guildId = null) => {
  const m = M[key]; if (!m) return key;
  let over = null; if (guildId) { try { over = require('./store').settingsDB.get(`i18n_${guildId}_${lang}_sys.${key}`); } catch {} }
  return (over || files[lang]?.[key] || m[lang] || m.ar).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
};
module.exports = { t, M, reloadLocales: loadFiles };
