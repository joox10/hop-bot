/**
 * تهذيب النصوص العربية للأوصاف (أوصاف الأوامر والخيارات والاختيارات) إلى الفصحى — مركزيًا لكل الأوامر
 * (القديمة والجديدة) من غير تعديل كل ملف. الأوصاف الإنجليزية الجاهزة للداشبورد في locales/en.json.
 */
const MASC = '(?:الروم|العضو|الزر|الخط|النص|الأمر|البوت|الإداري|الإمبد|المستخدم|الاسم|الشخص|الرابط|السيرفر)';
const W = (w) => new RegExp(`(?<![\\u0600-\\u06FF])${w}(?![\\u0600-\\u06FF])`, 'g');     // حدود الكلمة العربية (\\b لا تعمل مع العربية)
const RULES = [
    [/(?:ا|أ|آ)يدي/g, 'معرّف'], [/\bID\b/g, 'المعرّف'],
    [new RegExp(`(${MASC}) (?:اللي|الذي)`, 'g'), '$1 الذي'], [/اللي|اللى/g, 'التي'],
    [/ لو /g, ' إذا '], [/^لو /g, 'إذا '], [W('لما'), 'عندما'], [W('تاني'), 'آخر'], [W('عشان'), 'لكي'], [W('دلوقتي'), 'الآن'],
    [/ويتلغى|ويتلغي/g, 'ويُلغى'], [/يتلغى|يتلغي/g, 'يُلغى'], [W('كمان'), 'أيضًا'], [W('مش'), 'ليس'], [W('عايز'), 'تريد'], [W('يعني'), 'أي'],
];
// أسماء الاختيارات (choices) اللي كانت إنجليزية
const CHOICE = { Off: 'إيقاف', On: 'تشغيل', Red: 'أحمر', Green: 'أخضر', Blue: 'أزرق', Gray: 'رمادي', Grey: 'رمادي', Gold: 'ذهبي', Black: 'أسود', Embed: 'إمبد', Message: 'رسالة نصية', Normal: 'عادية',
    'Gray (Default)': 'رمادي (الافتراضي)', 'Dark / Black': 'داكن / أسود', English: 'English' };

function normalize(text) { let t = String(text || ''); for (const [re, to] of RULES) t = t.replace(re, to); return t.replace(/\s{2,}/g, ' ').trim(); }
function choiceName(name) { if (CHOICE[name]) return CHOICE[name]; return String(name).replace(/\s*\((?:Members|Bots|Transcript)\)/g, '').trim(); }

/** يطبّق التهذيب على JSON الأوامر بالكامل (الوصف + الخيارات + أسماء الاختيارات) في نفس المصفوفة */
function applyAll(list) {
    const walk = (o) => { if (o.description) o.description = normalize(o.description).slice(0, 100); for (const c of o.choices || []) c.name = choiceName(c.name); (o.options || []).forEach(walk); };
    list.forEach(walk); return list;
}
module.exports = { normalize, choiceName, applyAll };
