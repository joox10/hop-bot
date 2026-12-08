/**
 * إعدادات الأوامر لكل سيرفر (الداشبورد هتقرا وتكتب في نفس المفاتيح دي)
 *   triggers_<guild> : { ban: ['حظر', 'b'] }                 اختصارات مخصصة (كلمة كاملة بدون مسافات)
 *   perms_<guild>    : { ban: { enabled, allow:[roleIds], deny:[roleIds] } }
 *   prefix_<guild>   : 'h!'                                    بريفكس مخصص للسيرفر
 *   lang_<guild>     : 'ar' | 'en'                             لغة البوت في السيرفر
 */
const { Database } = require('../db');
const { prefix: defaultPrefix } = require('../config');
const settingsDB = new Database('/Json-db/Bots/settingsDB.json');
const legacyShortcutDB = new Database('/Json-db/Others/shortcutDB.json');

const getPrefix = (guildId) => settingsDB.get(`prefix_${guildId}`) || defaultPrefix;
const getLang = (guildId) => settingsDB.get(`lang_${guildId}`) || 'ar';
const setLang = (guildId, lang) => settingsDB.set(`lang_${guildId}`, lang === 'en' ? 'en' : 'ar');

const getTriggers = (guildId) => settingsDB.get(`triggers_${guildId}`) || {};
const setTriggers = (guildId, obj) => settingsDB.set(`triggers_${guildId}`, obj);

// الاختصار القديم (الأوامر القديمة كانت بتخزنه كـ <cmd>_cmd_<guild>)
const legacyTrigger = (guildId, cmdName) => legacyShortcutDB.get(`${cmdName}_cmd_${guildId}`) || null;

const getPerms = (guildId) => settingsDB.get(`perms_${guildId}`) || {};
const setPerms = (guildId, obj) => settingsDB.set(`perms_${guildId}`, obj);

module.exports = { settingsDB, getPrefix, getLang, setLang, getTriggers, setTriggers, legacyTrigger, getPerms, setPerms };
