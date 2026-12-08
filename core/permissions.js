const { PermissionsBitField } = require('discord.js');
const { getPerms, setPerms } = require('./store');

/**
 * ترتيب القرار:
 *  1) صاحب البوت / صاحب السيرفر / الأدمن  → مسموح دايماً (إلا لو الأمر متعطل)
 *  2) الأمر متعطل من الإعدادات              → ممنوع
 *  3) رتبة في deny                           → ممنوع
 *  4) فيه allow للأمر                        → لازم رتبة منهم
 *  5) مفيش إعدادات                           → صلاحية ديسكورد الافتراضية للأمر
 */
function check(member, cmd, ownerId) {
    const cfg = (getPerms(member.guild.id)[cmd.name]) || {};
    if (cfg.enabled === false) return { ok: false, reason: 'disabled' };
    if (ownerId && member.id === ownerId) return { ok: true };
    if (member.id === member.guild.ownerId || member.permissions.has(PermissionsBitField.Flags.Administrator)) return { ok: true };

    const roles = member.roles.cache;
    if ((cfg.deny || []).some(r => roles.has(r))) return { ok: false, reason: 'denied' };
    if ((cfg.allow || []).length) {
        return (cfg.allow.some(r => roles.has(r))) ? { ok: true } : { ok: false, reason: 'role' };
    }
    const need = cmd.discordPermissions || [];
    if (need.length && !need.every(p => member.permissions.has(PermissionsBitField.Flags[p]))) return { ok: false, reason: 'discord', need };
    return { ok: true };
}

function update(guildId, cmdName, fn) {
    const all = getPerms(guildId);
    const cur = all[cmdName] || { enabled: true, allow: [], deny: [] };
    fn(cur);
    const empty = cur.enabled !== false && !(cur.allow || []).length && !(cur.deny || []).length;
    if (empty) delete all[cmdName]; else all[cmdName] = cur;
    return setPerms(guildId, all);
}

module.exports = { check, update };
