# HANDOFF — تسليم الشغل على HOP-Bot لجلسة جديدة

> ارفع `hop-bot-vXX.zip` الأخير في الشات الجديد وانسخ له الفقرة اللي تحت «ابدأ بالكلمات دي». الذاكرة بتحفظ قراراتك، لكن **الكود نفسه ما بيتحفظش** إلا في الـ zip.

## الحالة الحالية (v12)
- discord.js v14 + MongoDB Atlas (أو ملفات JSON محلية لو `MONGODB_URI` فاضي). 49 أمر سلاش + بريفكس `h!` + اختصارات + صلاحيات رتب (`h!settings perms`).
- شغّل الاختبار: `npm install && npm test` (بيشتغل على مجلد بيانات مؤقت). وتأكد من البوت: `DISCORD_TOKEN=fake node index.js` لازم يوصل لمرحلة الاتصال بديسكورد بدون أخطاء.

## خريطة المشروع
| المسار | الغرض |
|---|---|
| `core/commands.js` | نواة الأوامر: تعريف واحد ← سلاش + بريفكس + اختصارات. أوامر فرعية (`subcommands`)، `pos` لترتيب البريفكس، `slash:false`، `defaultTriggers/exactTriggers/subAliases`. |
| `core/legacy.js` + `core/merge.js` | جسر الأوامر القديمة (`slashcommand27/`) + دمجها في أوامر بعمليات. |
| `core/helpview.js` + `helpCategories.js` | الـ help بتصميمك الأصلي (لوحة + قائمة أقسام)، مفلتر حسب صلاحية السائل. |
| `core/tickets.js` `core/cases.js` `core/giveaway.js` `core/logger.js` `core/apply.js` `core/afk.js` `core/autoreply.js` `core/suggestions.js` | الأنظمة. |
| `commands/*/_ask.js` | أسئلة خطوة بخطوة (نافذة في السلاش / أسئلة في الشات في البريفكس). |
| `config/emojis.js` | كل الإيموجي (لا يوجد إيموجي مكتوب في الكود). |
| `locales/*.json` | نصوص الأوامر للداشبورد (`npm run locales`). |

## قواعد ثابتة اتفقنا عليها
- الأوصاف **بالعربية الفصحى** وتظهر للجميع عربي (بدون ترجمة English افتراضيًا؛ `SLASH_ENGLISH_LOCALIZATION=true` اختياري). `core/arabic.js` بيهذّب أي وصف تلقائيًا.
- إخفاء أوامر السلاش من قائمة `/` حسب الصلاحية (`HIDE_SLASH_BY_PERMISSION`)، وأوامر التذاكر الإدارية تفضل ظاهرة للجميع والفحص داخلي.
- `lock/unlock/hide/unhide` منفصلة، و`autorole/rolepanel/infobutton` منفصلة، و`ticket-setup panel` و`apply new` بخياراتها الحالية (لحد ما تقرر غير كده).
- `uploadimage` للكل بحد يومي (5)، `copy-emoji` للإدارة فقط.
- التقييم بالنجوم جوه التذاكر فقط (Container أخضر + خيط)، التحذيرات = قضايا بدون عقوبات تلقائية، لا يوجد نظام ضريبة.
- **اسأل المستخدم قبل أي قرار تصميم فيه أكتر من سيناريو.**

## المتبقي — 13 ملف في `slashcommand27/` (أعد كتابتها مباشرة ثم احذف المجلد)
| الأمر الحالي (مدموج) | الملفات | ملاحظات |
|---|---|---|
| `rolepanel create/add` | `Auto-role/new-panel.js` `add-button.js` | نافذة (Modal) لإنشاء بنل رتب بزر. |
| `infobutton add/edit` | `System/add-info-button.js` `edit-button-info.js` | زر معلومات يرد برسالة. |
| `apply setup/new/close/dm` | `apply/*.js` (4) | البيانات القديمة: `apply_settings_<g>` `apply_<g>` `dm_<g>`، والمعالج الجديد في `core/apply.js`. |
| `ticket-setup panel/button/select` | `Ticket/setup-ticket.js` `add-ticket-button.js` `to-select.js` | مفاتيح `Ticket_<channel>_<id>` = {Support, Category, Internal, Type, Image}. تحتاج أسئلة خطوة بخطوة (انظر أسفل). |
| `automod` | `System/automod.js` | قواعد AutoMod الرسمية من ديسكورد. |
| `uploadimage` | `General/uploadimage.js` | Cloudinary + حد يومي (`UPLOAD_DAILY_LIMIT`). |
بعد الإنجاز: احذف `slashcommand27/` و`core/legacy.js` و`core/merge.js`، وعدّل `index.js` (حلقة تحميل الأوامر القديمة) و`helpCategories.js`.

## سؤال مفتوح ينتظر قرارك
«تسطيب خطوة بخطوة بالشات» (معالج) للأوامر الطويلة: لو شغّلت `h!ticket-setup` (أو `apply new`, `rolepanel create`) **بدون خيارات** يبدأ البوت يسألك سؤالًا في كل خطوة (بالكتابة أو بأزرار/قوائم)، مع «تخطي / رجوع / إلغاء» وملخص وتأكيد في الآخر. المقترح: يشتغل المعالج لما تكتب الأمر بدون خيارات، والأمر الكامل يفضل شغال للسرعة. **محتاج منك:** أي الأوامر تتحول لمعالج؟ وهل الإجابات بالكتابة فقط ولا بأزرار كمان؟

## تنبيهات تقنية
- ديسكورد ما فيهوش لغة `ar` للترجمة؛ أي ترجمة English بتظهر لمن يستخدم ديسكورد بالإنجليزي (كانت سبب ظهور الأوصاف إنجليزي).
- إخفاء السلاش بالصلاحية يتعارض مع `h!perms allow` (رتبة مسموحة بدون الصلاحية لن ترى الأمر في `/` إلا لو الأدمن سمح لها من «الإدمجات»).
- بيئة العمل ممكن تتصفّر فجأة: **احتفظ دائمًا بآخر zip**.

## ابدأ بالكلمات دي في الشات الجديد
«ده مشروع HOP-Bot (مرفق الـ zip). اقرأ `HANDOFF.md` و`README.md` الأول، ثم شغّل `npm install && npm test`. كمّل من قسم المتبقي في HANDOFF، واسألني قبل أي قرار تصميم.»
