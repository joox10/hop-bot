/**
 * بيانات أقسام الـ help — الشكل الأصلي بتاعك، بس سطور الأوامر بتتعبّى تلقائيًا من الأوامر نفسها.
 * ------------------------------------------------------------
 * لو عايز تضيف قسم: زوّد عنصر جديد في المصفوفة. لو أضفت أمر جديد: اكتب اسمه في groups.commands
 * للقسم المناسب (لو نسيت، البوت بيحطه تلقائيًا في قسم «أخرى» عشان ما يضيعش).
 *
 *  id               : معرّف فريد (قيمة القائمة)
 *  emoji            : مفتاح من emojis.js
 *  label / selectDescription / title / embedDescription : {ar, en}
 *  groups           : [{ name: {ar,en} | null, emoji: مفتاح من emojis.js | null, commands: ['اسم', ...] }]
 */
module.exports = [
    {
        id: 'public', emoji: 'set',
        label: { ar: 'اوامر عامه', en: 'General' }, selectDescription: { ar: 'أوامر متاحة للجميع', en: 'Commands for everyone' },
        title: { ar: 'الأوامر العامة', en: 'General commands' }, embedDescription: { ar: 'أوامر متاحة للجميع لاستخدامها بحرية', en: 'Commands available to everyone' },
        groups: [
            { name: { ar: 'معلومات', en: 'Info' }, emoji: 'user', commands: ['user', 'avatar', 'server', 'bot'] },
            { name: { ar: 'أدوات', en: 'Tools' }, emoji: 'robot', commands: ['uploadimage'] },
            { name: { ar: 'أخرى', en: 'Other' }, emoji: 'attach', commands: ['nickname', 'afk', 'help'] },
        ],
    },
    {
        id: 'ticket', emoji: 'ticket',
        label: { ar: 'تكت', en: 'Tickets' }, selectDescription: { ar: 'إدارة نظام التذاكر', en: 'Ticket system' },
        title: { ar: 'أوامر التكت', en: 'Ticket commands' }, embedDescription: { ar: 'إدارة نظام التذاكر (تكت) في السيرفر', en: 'Manage the ticket system' },
        groups: [{ name: null, emoji: null, commands: ['ticket-setup', 'ticket-user', 'rename', 'close', 'delete', 'claim', 'ratings'] }],
    },
    {
        id: 'apply', emoji: 'clipboard',
        label: { ar: 'تقديمات', en: 'Applications' }, selectDescription: { ar: 'إدارة نظام التقديمات', en: 'Application system' },
        title: { ar: 'أوامر التقديمات', en: 'Application commands' }, embedDescription: { ar: 'إدارة نظام التقديمات في السيرفر', en: 'Manage applications' },
        groups: [{ name: null, emoji: null, commands: ['apply'] }],
    },
    {
        id: 'giveaway', emoji: 'gift',
        label: { ar: 'جيف اوي', en: 'Giveaways' }, selectDescription: { ar: 'إدارة السحوبات', en: 'Giveaways' },
        title: { ar: 'أوامر الجيف اوي', en: 'Giveaway commands' }, embedDescription: { ar: 'إدارة السحوبات والجيف اوي', en: 'Manage giveaways' },
        groups: [{ name: null, emoji: null, commands: ['gstart', 'giveaway'] }],
    },
    {
        id: 'suggestion', emoji: 'bulb',
        label: { ar: 'اقتراحات', en: 'Suggestions' }, selectDescription: { ar: 'إدارة اقتراحات الأعضاء', en: 'Member suggestions' },
        title: { ar: 'أوامر الاقتراحات', en: 'Suggestion commands' }, embedDescription: { ar: 'إدارة نظام استقبال اقتراحات الأعضاء', en: 'Manage suggestions' },
        groups: [{ name: null, emoji: null, commands: ['suggestions'] }],
    },
    {
        id: 'feedback', emoji: 'handshake',
        label: { ar: 'اراء', en: 'Feedback' }, selectDescription: { ar: 'إدارة آراء الأعضاء', en: 'Member feedback' },
        title: { ar: 'أوامر الآراء', en: 'Feedback commands' }, embedDescription: { ar: 'إدارة نظام آراء الأعضاء (تقييم الإداريين صار داخل نظام التذاكر)', en: 'Manage member feedback' },
        groups: [{ name: null, emoji: null, commands: ['feedback'] }],
    },
    {
        id: 'autoline', emoji: 'robot',
        label: { ar: 'خط تلقائي', en: 'Auto line' }, selectDescription: { ar: 'إدارة الخط التلقائي', en: 'Auto line' },
        title: { ar: 'أوامر الخط التلقائي', en: 'Auto line commands' }, embedDescription: { ar: 'إدارة نظام الخط التلقائي في السيرفر', en: 'Manage the auto line' },
        groups: [{ name: null, emoji: null, commands: ['autoline', 'line'] }],
    },
    {
        id: 'autoreply', emoji: 'robot',
        label: { ar: 'رد تلقائي', en: 'Auto reply' }, selectDescription: { ar: 'إدارة الردود التلقائية', en: 'Auto replies' },
        title: { ar: 'أوامر الرد التلقائي', en: 'Auto reply commands' }, embedDescription: { ar: 'إدارة نظام الردود التلقائية', en: 'Manage auto replies' },
        groups: [{ name: null, emoji: null, commands: ['autoreply'] }],
    },
    {
        id: 'autorole', emoji: 'robot',
        label: { ar: 'رتب تلقائية', en: 'Auto roles' }, selectDescription: { ar: 'إدارة الرتب التلقائية وبنلات الرتب', en: 'Auto roles & role panels' },
        title: { ar: 'أوامر الرتب التلقائية', en: 'Auto role commands' }, embedDescription: { ar: 'إدارة رتب الدخول وبنلات التفاعل التلقائية', en: 'Join roles and role panels' },
        groups: [{ name: null, emoji: null, commands: ['autorole', 'rolepanel', 'infobutton'] }],
    },
    {
        id: 'nadeko', emoji: 'notification',
        label: { ar: 'ترحيب وناديكو', en: 'Welcome' }, selectDescription: { ar: 'الترحيب ورسائل ناديكو', en: 'Welcome & mention rooms' },
        title: { ar: 'أوامر الترحيب وناديكو', en: 'Welcome commands' }, embedDescription: { ar: 'إدارة الترحيب والرسائل والرومات المرتبطة بناديكو', en: 'Welcome messages and mention rooms' },
        groups: [{ name: null, emoji: null, commands: ['welcome'] }],
    },
    {
        id: 'logs', emoji: 'log',
        label: { ar: 'لوج', en: 'Logs' }, selectDescription: { ar: 'إدارة سجل الأحداث', en: 'Event logs' },
        title: { ar: 'أوامر اللوج', en: 'Log commands' }, embedDescription: { ar: 'إدارة نظام تسجيل الأحداث (اللوج): روم لكل نوع حدث', en: 'Manage event logging' },
        groups: [{ name: null, emoji: null, commands: ['logs'] }],
    },
    {
        id: 'protection', emoji: 'shieldids',
        label: { ar: 'حماية', en: 'Protection' }, selectDescription: { ar: 'إدارة أنظمة الحماية', en: 'Server protection' },
        title: { ar: 'أوامر الحماية', en: 'Protection commands' }, embedDescription: { ar: 'إدارة أنظمة حماية السيرفر', en: 'Manage server protection' },
        groups: [{ name: null, emoji: null, commands: ['protection', 'automod'] }],
    },
    {
        id: 'system', emoji: 'administrator',
        label: { ar: 'اوامر اداره', en: 'Moderation' }, selectDescription: { ar: 'أوامر التحكم والإدارة', en: 'Control & moderation' },
        title: { ar: 'أوامر الإدارة', en: 'Moderation commands' }, embedDescription: { ar: 'أوامر التحكم والإدارة الخاصة بالسيرفر', en: 'Server control and moderation' },
        groups: [
            { name: { ar: 'عام', en: 'General' }, emoji: 'public', commands: ['settings'] },
            { name: { ar: 'الرسائل', en: 'Messages' }, emoji: 'opinion', commands: ['say', 'embed', 'edit', 'dm', 'clear'] },
            { name: { ar: 'القنوات', en: 'Channels' }, emoji: 'clipboardAlt', commands: ['hide', 'unhide', 'lock', 'unlock'] },
            { name: { ar: 'الأعضاء', en: 'Members' }, emoji: 'administrator', commands: ['ban', 'unban', 'kick', 'timeout', 'role'] },
            { name: { ar: 'التحذيرات', en: 'Warnings' }, emoji: 'warn', commands: ['warn', 'warnings', 'case', 'warn-config'] },
            { name: { ar: 'أدوات الإدارة', en: 'Staff tools' }, emoji: 'robot', commands: ['copy-emoji'] },
        ],
    },
];
