/**
 * لغة أوصاف أوامر السلاش (جاهز للداشبورد)
 * ------------------------------------------------------------
 * - النصوص في locales/ar.json و locales/en.json (تُصدَّر بـ npm run locales) + تعديلات الداشبورد في القاعدة.
 * - build(list, lang): ينتج Payload بلغة محددة: الوصف الأساسي بتلك اللغة + setDescriptionLocalizations للغتين (ar / en-US / en-GB).
 * - ملاحظة مهمة: وصف أمر السلاش في ديسكورد "عام للتطبيق كله" وليس لكل سيرفر. عشان صاحب السيرفر يختار لغة الأوصاف
 *   لازم تسجيل الأوامر لكل سيرفر لوحده (COMMAND_SCOPE=guild) بدل التسجيل العام، وده اللي registerForGuild بيعمله.
 */
const fs = require('fs'); const path = require('path');
const { REST, Routes } = require('discord.js');
const { settingsDB } = require('./store');

const load = (lang) => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'locales', `${lang}.json`), 'utf8')); } catch { return { commands: {} }; } };
const locales = { ar: load('ar'), en: load('en') };
const reload = () => { locales.ar = load('ar'); locales.en = load('en'); };

// تعديل من الداشبورد: i18n_<guild>_<lang>_<path> ثم ملف اللغة
function text(lang, pathKey, guildId, fallback) {
    return (guildId && settingsDB.get(`i18n_${guildId}_${lang}_${pathKey}`)) || locales[lang]?.commands?.[pathKey] || fallback;
}

/** يبني Payload بلغة معيّنة. pathKey مثل: protection أو protection/ban أو protection/ban/status */
function build(list, lang = 'ar', guildId = null) {
    const clone = JSON.parse(JSON.stringify(list));
    const walk = (node, key) => {
        const ar = text('ar', key, guildId, node.description); const en = text('en', key, guildId, null);
        node.description = String((lang === 'en' ? (en || ar) : ar)).slice(0, 100);
        // ديسكورد ما فيهوش لغة "ar" للترجمة (العربية مش ضمن لغاته)، فالوصف الأساسي هو اللي بيظهر لكل المستخدمين.
        // الترجمة الإنجليزية اختيارية (SLASH_ENGLISH_LOCALIZATION=true) وبتظهر بس لمن يستخدم ديسكورد بالإنجليزي.
        delete node.description_localizations;
        if (lang === 'ar' && process.env.SLASH_ENGLISH_LOCALIZATION === 'true' && en) node.description_localizations = { 'en-US': String(en).slice(0, 100), 'en-GB': String(en).slice(0, 100) };
        for (const c of node.choices || []) { delete c.name_localizations; if (lang === 'ar' && process.env.SLASH_ENGLISH_LOCALIZATION === 'true') { const cn = text('en', `${key}#${c.value}`, guildId, null); if (cn) c.name_localizations = { 'en-US': cn, 'en-GB': cn }; } }
        for (const o of node.options || []) walk(o, `${key}/${o.name}`);
    };
    for (const c of clone) walk(c, c.name);
    return clone;
}

async function registerForGuild(client, list, guildId, lang) {
    const rest = new REST().setToken(client.token);
    return rest.put(Routes.applicationGuildCommands(client.user.id, guildId), { body: build(list, lang, guildId) });
}
/** COMMAND_SCOPE=guild: كل سيرفر ياخد أوامره بلغته (والتسجيل العام يتفرّغ لتفادي التكرار) */
async function registerAll(client, list) {
    const rest = new REST().setToken(client.token);
    await rest.put(Routes.applicationCommands(client.user.id), { body: [] });
    for (const g of client.guilds.cache.values()) await registerForGuild(client, list, g.id, settingsDB.get(`cmdlang_${g.id}`) || settingsDB.get(`lang_${g.id}`) || 'ar').catch(e => console.error(`[slashlang] ${g.id}:`, e.message));
}
module.exports = { build, registerForGuild, registerAll, reload, text };
