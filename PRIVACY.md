# Privacy Policy — HOP-Bot / سياسة الخصوصية

**Last updated / آخر تحديث:** November 22, 2026

> English first, Arabic follows. / الإنجليزية أولًا ثم العربية.

---

## English

This policy explains what data **HOP-Bot** ("the Bot", "we") processes when it is added to a Discord server and how that data is used. By adding or using the Bot you agree to this policy.

### 1. Data we process
| Data | Why | Stored? |
|---|---|---|
| Discord IDs (users, servers, channels, roles, messages) | To run commands and features | Yes (IDs only) |
| Server settings (prefix, language, shortcuts, role permissions, log/ticket channels, warning rules) | To apply each server's configuration | Yes |
| **Tickets**: ticket owner ID, claiming staff ID, status, timestamps | Ticket system | Yes, until the ticket is deleted |
| **Ticket transcripts** (conversation of a ticket) | Generated on request or when a ticket is deleted, and posted to the transcript channel chosen by the server admins | No — we do not keep a copy; it lives in the server's own channel |
| **Staff ratings**: user ID, staff ID, stars, optional comment, time | Rating system | Yes |
| **Warnings**: user ID, moderator ID, reason, time | Warning system | Yes |
| **Giveaways**: host ID, prize text, entrant user IDs | Giveaways | Yes |
| **Auto-reply / suggestions / applications / feedback / AFK / welcome** content that users or admins submit | The related feature | Yes, as submitted |
| **Message content and events** (edits, deletions, joins, leaves, bans, role/channel changes, voice activity) | To post **server logs** to the log channels chosen by the server admins and to run prefix commands, shortcuts and auto-replies | Message content is **not** saved in our database; it is only held in the bot's memory cache while running and forwarded to the server's own log channel |
| Images you upload with the image-upload command | To host the image and return a link | Yes, on Cloudinary |
| Technical logs on the host (errors, IDs) | Debugging and security | Temporarily |

At startup the Bot owner receives a short report with the **names and member counts** of the servers the Bot is in. We do **not** collect private messages, passwords, payment data, or precise location. The Bot does not create invite links to your server.

### 2. How we use data
Only to provide and secure the features above. We do **not** sell, rent or trade data, do **not** show ads, and do **not** use data to train AI/ML models.

### 3. Where data is stored (processors)
- **MongoDB Atlas** — cloud database that stores the data marked "Yes".
- **Our hosting provider** — runs the Bot (and may keep technical logs).
- **Cloudinary** — only if you use the image-upload feature.
- **Discord** — the platform itself, under Discord's own policies.

### 4. Retention and deletion
Data is kept while the Bot is in your server and is controlled by your server's administrators (e.g. ticket deletion, `clearwarns`, `unwarn`, removing giveaways). Server owners and users may request deletion of their data at any time by contacting us (see §7); we will delete it within **30 days**. Removing the Bot stops all processing, but stored settings remain until a deletion request is made.

### 5. Server administrators' responsibility
Log channels, transcripts and ratings can contain members' messages. Administrators decide where this data goes and who can read it, and are responsible for informing their members as required by Discord's rules and local law.

### 6. Children
Discord requires users to be at least 13 (or the minimum age in their country). We do not knowingly collect data from children under that age.

### 7. Contact
Questions or deletion requests: **[SUPPORT_SERVER_URL]** or **[EMAIL]** *(replace with your real contact details)*.

### 8. Changes
We may update this policy; the date above will change and significant changes will be announced in the support server.

---

## العربية

توضح هذه السياسة البيانات التي يعالجها بوت **HOP-Bot** عند إضافته لسيرفر ديسكورد وكيف تُستخدم. باستخدامك للبوت أو إضافته فأنت توافق على هذه السياسة.

### 1) البيانات التي نعالجها
| البيانات | الغرض | هل تُخزَّن؟ |
|---|---|---|
| معرّفات ديسكورد (الأعضاء، السيرفرات، الرومات، الرتب، الرسائل) | تشغيل الأوامر والمزايا | نعم (معرّفات فقط) |
| إعدادات السيرفر (البريفكس، اللغة، الاختصارات، صلاحيات الرتب، رومات اللوج والتذاكر، قواعد التحذيرات) | تطبيق إعدادات كل سيرفر | نعم |
| **التذاكر**: معرّف صاحب التذكرة، معرّف الإداري المستلم، الحالة، الأوقات | نظام التذاكر | نعم، حتى حذف التذكرة |
| **نسخة محادثة التذكرة (Transcript)** | تُنشأ عند الطلب أو عند حذف التذكرة وتُرسل لروم الـ Transcript الذي حدده إداريو السيرفر | لا — لا نحتفظ بنسخة، وتبقى داخل السيرفر نفسه |
| **تقييم الإداريين**: معرّف العضو، معرّف الإداري، النجوم، تعليق اختياري، الوقت | نظام التقييم | نعم |
| **التحذيرات**: معرّف العضو، معرّف المشرف، السبب، الوقت | نظام التحذيرات | نعم |
| **الجيف أواي**: معرّف المنظّم، نص الجائزة، معرّفات المشاركين | الجيف أواي | نعم |
| محتوى **الرد التلقائي / الاقتراحات / التقديمات / الفيدباك / AFK / الترحيب** الذي يرسله الأعضاء أو الإدارة | المزية المعنية | نعم كما أُدخل |
| **محتوى الرسائل والأحداث** (التعديل، الحذف، الدخول، الخروج، الحظر، تغييرات الرتب والرومات، النشاط الصوتي) | لإرسال **سجلات السيرفر** إلى رومات اللوج التي يحددها الإداريون ولتشغيل أوامر البريفكس والاختصارات والرد التلقائي | محتوى الرسائل **لا** يُحفظ في قاعدة بياناتنا؛ يبقى في ذاكرة البوت المؤقتة أثناء التشغيل ويُرسل إلى روم اللوج داخل سيرفرك |
| الصور التي ترفعها عبر أمر رفع الصور | استضافة الصورة وإرجاع رابط | نعم، على Cloudinary |
| سجلات تقنية على الاستضافة (أخطاء، معرّفات) | تصحيح الأخطاء والأمان | بشكل مؤقت |

عند تشغيل البوت يصل مالك البوت تقرير مختصر بـ **أسماء وأعداد أعضاء** السيرفرات التي يوجد بها. **لا** نجمع الرسائل الخاصة أو كلمات المرور أو بيانات الدفع أو الموقع الدقيق. والبوت **لا ينشئ روابط دعوة** لسيرفرك.

### 2) كيف نستخدم البيانات
فقط لتقديم المزايا أعلاه وتأمينها. **لا** نبيع البيانات ولا نؤجرها ولا نعرض إعلانات ولا نستخدمها لتدريب نماذج الذكاء الاصطناعي.

### 3) أماكن التخزين (الأطراف المعالجة)
- **MongoDB Atlas** — قاعدة بيانات سحابية تحفظ البيانات المعلّمة بـ«نعم».
- **مزوّد الاستضافة** — يشغّل البوت وقد يحتفظ بسجلات تقنية.
- **Cloudinary** — فقط عند استخدام رفع الصور.
- **Discord** — المنصة نفسها وفق سياساتها.

### 4) الاحتفاظ والحذف
تبقى البيانات طالما البوت في سيرفرك ويتحكم بها إداريو السيرفر (مثل حذف التذكرة، `clearwarns`، `unwarn`). يمكن لمالك السيرفر أو العضو طلب حذف بياناته في أي وقت بالتواصل معنا (البند 7) وسنحذفها خلال **30 يومًا**. إزالة البوت توقف المعالجة لكن الإعدادات المخزنة تبقى حتى يصل طلب حذف.

### 5) مسؤولية إداريي السيرفر
قد تحتوي رومات اللوج والـ Transcript والتقييمات على رسائل الأعضاء. الإداريون هم من يحددون وجهتها ومن يقرؤها، وعليهم إعلام الأعضاء كما تقتضي قواعد ديسكورد والقوانين المحلية.

### 6) الأطفال
يشترط ديسكورد ألا يقل العمر عن 13 سنة (أو الحد الأدنى في بلد المستخدم). لا نجمع بيانات عن أقل من هذا العمر عن علم.

### 7) التواصل
للأسئلة وطلبات الحذف: **[SUPPORT_SERVER_URL]** أو **[EMAIL]** *(استبدلها ببيانات التواصل الحقيقية)*.

### 8) التعديلات
قد نحدّث هذه السياسة، وسيتغير التاريخ أعلاه وسنعلن التغييرات المهمة في سيرفر الدعم.
