const { getPrefix, getTriggers, setTriggers, legacyTrigger } = require('./store');

/** كل الكلمات اللي بتشغّل الأمر في السيرفر (الافتراضي + المخصص + القديم) */
function triggersOf(guildId, cmd) {
    const prefix = getPrefix(guildId);
    const set = new Set([`${prefix}${cmd.name}`, ...(cmd.aliases || []).map(a => `${prefix}${a}`)]);
    for (const t of [...(cmd.defaultTriggers || []), ...(cmd.exactTriggers || [])]) set.add(t);
    for (const a of Object.keys(cmd.subAliases || {})) set.add(`${prefix}${a}`);        // h!perms ← settings perms
    for (const t of (getTriggers(guildId)[cmd.name] || [])) set.add(t);
    const old = legacyTrigger(guildId, cmd.name);
    if (old) set.add(old);
    return [...set];
}

/** بيدوّر على الأمر اللي الرسالة بتبدأ باختصاره (الأطول أولاً عشان ما يتلخبطوش) */
function resolve(content, guildId, commands) {
    const text = content.trim(); const low = text.toLowerCase();
    let best = null;
    for (const cmd of commands.values()) {
        for (const t of triggersOf(guildId, cmd)) {
            const lt = t.toLowerCase(); const exact = (cmd.exactTriggers || []).includes(t);
            if ((low === lt || (!exact && (low.startsWith(lt + ' ') || low.startsWith(lt + '\n')))) && (!best || t.length > best.trigger.length)) best = { cmd, trigger: t };
        }
    }
    if (best && best.cmd.subAliases) { const pf = getPrefix(guildId); const a = best.trigger.startsWith(pf) ? best.trigger.slice(pf.length).toLowerCase() : null; if (a && best.cmd.subAliases[a]) best.sub = best.cmd.subAliases[a]; }
    return best;
}

/** تحقق إن الاختصار الجديد ما بيتعارضش مع أمر أو اختصار تاني */
function validate(guildId, word, cmdName, commands) {
    word = String(word || '').trim();
    if (!word) return { ok: false, reason: 'empty' };
    if (/\s/.test(word)) return { ok: false, reason: 'spaces' };
    if (word.length > 20) return { ok: false, reason: 'long' };
    for (const cmd of commands.values()) {
        if (cmd.name === cmdName) continue;
        if (triggersOf(guildId, cmd).includes(word)) return { ok: false, reason: 'conflict', with: cmd.name };
    }
    return { ok: true, word };
}

function add(guildId, cmdName, word) {
    const all = getTriggers(guildId);
    all[cmdName] = [...new Set([...(all[cmdName] || []), word])];
    return setTriggers(guildId, all);
}
function remove(guildId, cmdName, word) {
    const all = getTriggers(guildId);
    all[cmdName] = (all[cmdName] || []).filter(w => w !== word);
    if (!all[cmdName].length) delete all[cmdName];
    return setTriggers(guildId, all);
}

module.exports = { triggersOf, resolve, validate, add, remove };
