'use strict';

/** Central HOP-Bot activity logger. Sends compact Discord embeds to one owner log room. */
const { EmbedBuilder, Events, AuditLogEvent, PermissionsBitField } = require('discord.js');
const LOG_CHANNEL_ID = '1577734112075059350';
const COLORS = { info: 0x5865f2, success: 0x57f287, warning: 0xfee75c, error: 0xed4245, event: 0x99aab5 };
const SECRET_KEY = /(token|password|passwd|secret|api.?key|authorization|cookie)/i;
const clean = (value, max = 950) => {
  let s;
  try { s = typeof value === 'string' ? value : JSON.stringify(value); } catch { s = String(value); }
  return (s || '-')
    .replace(/```/g, "'''")
    .replace(/(Bot\s+)[A-Za-z0-9._-]{20,}/gi, '$1[REDACTED]')
    .replace(/((?:token|password|passwd|secret|api[_-]?key|mongodb_uri)\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]')
    .slice(0, max) || '-';
};
const userLabel = u => u ? `${u.tag || u.username || 'Unknown'}\nID: \`${u.id}\`` : 'غير معروف';
const guildLabel = g => g ? `${g.name}\nID: \`${g.id}\`` : 'DM / غير متاح';
const channelLabel = c => c ? `${c.name ? `#${c.name}` : 'Channel'}\nID: \`${c.id}\`` : 'غير متاح';
const timestamp = () => new Date().toLocaleString('en-GB', { timeZone: 'Africa/Cairo', hour12: true });

function mount(client) {
  let queue = Promise.resolve();
  let disabled = false;
  async function deliver(embed) {
    if (disabled) return;
    queue = queue.then(async () => {
      try {
        const channel = await client.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
        if (!channel?.isTextBased() || !channel.send) { disabled = true; console.error(`[botLogger] Cannot access log channel ${LOG_CHANNEL_ID}`); return; }
        await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
      } catch (error) { console.error('[botLogger] send failed:', error?.message || error); }
    });
    return queue;
  }
  function record({ title, color = COLORS.event, description, fields = [], actor, guild, channel, footer }) {
    const embed = new EmbedBuilder().setColor(color).setTitle(`HOP-Bot • ${title}`).setTimestamp().setFooter({ text: `Egypt time: ${timestamp()}${footer ? ` • ${footer}` : ''}` });
    if (description) embed.setDescription(clean(description, 3500));
    const all = [];
    if (actor) all.push({ name: 'User / Actor', value: clean(userLabel(actor)), inline: true });
    if (guild) all.push({ name: 'Server', value: clean(guildLabel(guild)), inline: true });
    if (channel) all.push({ name: 'Channel', value: clean(channelLabel(channel)), inline: true });
    for (const f of fields) all.push({ name: clean(f.name, 240), value: clean(f.value), inline: f.inline ?? true });
    for (let i = 0; i < all.length; i += 5) embed.addFields(all.slice(i, i + 5));
    return deliver(embed);
  }
  function logCommand({ command, source, user, guild, channel, options, status = 'Started', error }) {
    const flatten = (items, prefix = '') => (items || []).flatMap(o => {
      const key = prefix ? `${prefix}.${o.name}` : o.name;
      if (o.options?.length) return flatten(o.options, key);
      const value = SECRET_KEY.test(key) ? '[REDACTED]' : (o.user?.id ? `${o.user.username} (${o.user.id})` : o.member?.id ? `${o.member.user?.username || 'Member'} (${o.member.id})` : o.channel?.id ? `${o.channel.name || 'Channel'} (${o.channel.id})` : o.role?.id ? `${o.role.name} (${o.role.id})` : o.value ?? o.attachment?.name ?? '-');
      return [{ name: key, value }];
    });
    const safeOptions = flatten(options);
    const fields = [
      { name: 'Command', value: `\`${source === 'slash' ? '/' : ''}${command || 'unknown'}\``, inline: true },
      { name: 'Invocation', value: source || 'unknown', inline: true },
      { name: 'Status', value: status, inline: true },
      { name: 'User ID', value: user?.id || '-', inline: true },
      { name: 'Server ID', value: guild?.id || '-', inline: true },
      { name: 'Channel ID', value: channel?.id || '-', inline: true },
      { name: 'Arguments', value: safeOptions.length ? safeOptions.map(x => `**${clean(x.name, 80)}:** ${clean(x.value, 220)}`).join('\n') : 'No arguments', inline: false },
    ];
    if (error) fields.push({ name: 'Error', value: clean(error?.stack || error?.message || error, 900), inline: false });
    return record({ title: 'Command Activity', color: error ? COLORS.error : status.startsWith('Failed') ? COLORS.error : COLORS.info, actor: user, guild, channel, fields });
  }
  client.botLogger = { record, logCommand };

  client.once(Events.ClientReady, async readyClient => {
    const totalMembers = readyClient.guilds.cache.reduce((n, g) => n + (g.memberCount || 0), 0);
    await record({ title: 'Bot Started', color: COLORS.success, description: `**${readyClient.user.tag}** is online and ready.`, fields: [
      { name: 'Bot ID', value: readyClient.user.id }, { name: 'Servers', value: String(readyClient.guilds.cache.size) },
      { name: 'Approx. Members', value: String(totalMembers) }, { name: 'Database', value: readyClient.dbStatus || 'Status unavailable' }, { name: 'Website', value: 'https://joox.is-a.dev' },
      { name: 'Developer', value: 'joox.10' }, { name: 'Log Channel ID', value: LOG_CHANNEL_ID },
    ] });
  });
  client.on(Events.GuildCreate, g => record({ title: 'Bot Joined a Server', color: COLORS.success, guild: g, fields: [
    { name: 'Owner ID', value: g.ownerId || 'Unavailable' }, { name: 'Members', value: String(g.memberCount ?? 'Unknown') },
    { name: 'Total Servers', value: String(client.guilds.cache.size) },
  ] }));
  client.on(Events.GuildDelete, g => record({ title: 'Bot Left / Removed from Server', color: COLORS.warning, guild: g, fields: [
    { name: 'Members at last cache', value: String(g.memberCount ?? 'Unknown') }, { name: 'Remaining Servers', value: String(client.guilds.cache.size) },
  ] }));

  // Central audit-style activity across every server the bot can observe.
  const auditActor = async (guild, type, targetId) => {
    try {
      if (!guild.members.me?.permissions.has(PermissionsBitField.Flags.ViewAuditLog)) return null;
      const logs = await guild.fetchAuditLogs({ type, limit: 5 });
      return logs.entries.find(e => (!targetId || e.targetId === targetId) && Date.now() - e.createdTimestamp < 15000) || null;
    } catch { return null; }
  };
  const actorFields = a => a?.executor ? [{ name: 'Action by', value: userLabel(a.executor), inline: false }, { name: 'Reason', value: a.reason || '-', inline: false }] : [{ name: 'Action by', value: 'Unknown (Audit Log unavailable)', inline: false }];

  client.on(Events.MessageDelete, m => {
    if (!m.guild || m.author?.bot) return;
    record({ title: 'Message Deleted', color: COLORS.warning, actor: m.author, guild: m.guild, channel: m.channel,
      fields: [{ name: 'Message ID', value: m.id }, { name: 'Content', value: m.partial ? 'Unavailable (partial)' : (m.content || '[No text / attachment only]'), inline: false },
        { name: 'Attachments', value: [...(m.attachments?.values() || [])].map(a => a.url).join('\n') || 'None', inline: false }] });
  });
  client.on(Events.MessageUpdate, (oldM, newM) => {
    if (!newM.guild || newM.author?.bot || oldM.partial || oldM.content == null || oldM.content === newM.content) return;
    record({ title: 'Message Edited', color: COLORS.info, actor: newM.author, guild: newM.guild, channel: newM.channel,
      fields: [{ name: 'Message ID', value: newM.id }, { name: 'Before', value: oldM.content || '-', inline: false }, { name: 'After', value: newM.content || '-', inline: false }, { name: 'Jump URL', value: newM.url, inline: false }] });
  });
  client.on(Events.MessageBulkDelete, (messages, ch) => ch.guild && record({ title: 'Bulk Message Delete', color: COLORS.warning, guild: ch.guild, channel: ch, fields: [{ name: 'Deleted count', value: String(messages.size) }] }));
  client.on(Events.GuildMemberAdd, m => record({ title: m.user.bot ? 'Bot Added to Server' : 'Member Joined', color: COLORS.success, actor: m.user, guild: m.guild,
    fields: [{ name: 'User ID', value: m.id }, { name: 'Account Created', value: `<t:${Math.floor(m.user.createdTimestamp / 1000)}:F>` }, { name: 'Member Count', value: String(m.guild.memberCount) }] }));
  client.on(Events.GuildMemberRemove, async m => {
    const kick = await auditActor(m.guild, AuditLogEvent.MemberKick, m.id);
    if (!kick && await auditActor(m.guild, AuditLogEvent.MemberBanAdd, m.id)) return; // Ban event has its own record.
    record({ title: kick ? 'Member Kicked' : 'Member Left', color: kick ? COLORS.warning : COLORS.event, actor: m.user, guild: m.guild,
      fields: [{ name: 'User ID', value: m.id }, ...actorFields(kick)] });
  });
  client.on(Events.GuildBanAdd, async b => { const a = await auditActor(b.guild, AuditLogEvent.MemberBanAdd, b.user.id); record({ title: 'Member Banned', color: COLORS.error, actor: b.user, guild: b.guild, fields: actorFields(a) }); });
  client.on(Events.GuildBanRemove, async b => { const a = await auditActor(b.guild, AuditLogEvent.MemberBanRemove, b.user.id); record({ title: 'Member Unbanned', color: COLORS.success, actor: b.user, guild: b.guild, fields: actorFields(a) }); });
  client.on(Events.GuildMemberUpdate, async (oldM, newM) => {
    if (oldM.nickname !== newM.nickname) { const a = await auditActor(newM.guild, AuditLogEvent.MemberUpdate, newM.id); record({ title: 'Nickname Changed', actor: newM.user, guild: newM.guild, fields: [{ name: 'Before', value: oldM.nickname || '-' }, { name: 'After', value: newM.nickname || '-' }, ...actorFields(a)] }); }
    const added = newM.roles.cache.filter(r => !oldM.roles.cache.has(r.id)); const removed = oldM.roles.cache.filter(r => !newM.roles.cache.has(r.id));
    if (added.size || removed.size) { const a = await auditActor(newM.guild, AuditLogEvent.MemberRoleUpdate, newM.id); record({ title: 'Member Roles Updated', actor: newM.user, guild: newM.guild, fields: [{ name: 'Added', value: added.map(r => `${r.name} (${r.id})`).join('\n') || 'None', inline: false }, { name: 'Removed', value: removed.map(r => `${r.name} (${r.id})`).join('\n') || 'None', inline: false }, ...actorFields(a)] }); }
  });
  for (const [ev, title, auditType] of [
    [Events.ChannelCreate, 'Channel Created', AuditLogEvent.ChannelCreate], [Events.ChannelDelete, 'Channel Deleted', AuditLogEvent.ChannelDelete],
    [Events.RoleCreate, 'Role Created', AuditLogEvent.RoleCreate], [Events.RoleDelete, 'Role Deleted', AuditLogEvent.RoleDelete],
  ]) client.on(ev, async obj => { const g = obj.guild; if (!g) return; const a = await auditActor(g, auditType, obj.id); record({ title, guild: g, fields: [{ name: 'Target', value: `${obj.name || 'Unknown'} (${obj.id})` }, ...actorFields(a)] }); });
  client.on(Events.ChannelUpdate, async (oldC, newC) => { if (!newC.guild) return; const changes = []; for (const k of ['name', 'topic', 'parentId', 'rateLimitPerUser', 'nsfw']) if (oldC[k] !== newC[k]) changes.push(`${k}: ${oldC[k] ?? '-'} → ${newC[k] ?? '-'}`); if (!changes.length) return; const a = await auditActor(newC.guild, AuditLogEvent.ChannelUpdate, newC.id); record({ title: 'Channel Updated', guild: newC.guild, channel: newC, fields: [{ name: 'Changes', value: changes.join('\n'), inline: false }, ...actorFields(a)] }); });
  client.on(Events.RoleUpdate, async (oldR, newR) => { const a = await auditActor(newR.guild, AuditLogEvent.RoleUpdate, newR.id); record({ title: 'Role Updated', guild: newR.guild, fields: [{ name: 'Role', value: `${newR.name} (${newR.id})` }, { name: 'Before', value: oldR.name }, { name: 'After', value: newR.name }, ...actorFields(a)] }); });
  client.on(Events.VoiceStateUpdate, (oldS, newS) => { if (oldS.channelId === newS.channelId) return; record({ title: 'Voice State Changed', guild: newS.guild, actor: newS.member?.user, fields: [{ name: 'From', value: oldS.channel?.name || 'Not connected' }, { name: 'To', value: newS.channel?.name || 'Disconnected' }, { name: 'User ID', value: newS.id }] }); });
  client.on(Events.GuildUpdate, (oldG, newG) => { const changes = []; for (const k of ['name', 'description', 'icon', 'verificationLevel', 'preferredLocale']) if (oldG[k] !== newG[k]) changes.push(`${k}: ${oldG[k] ?? '-'} → ${newG[k] ?? '-'}`); if (changes.length) record({ title: 'Server Settings Updated', guild: newG, fields: [{ name: 'Changes', value: changes.join('\n'), inline: false }] }); });
  client.on(Events.InviteCreate, i => record({ title: 'Invite Created', guild: i.guild, channel: i.channel, actor: i.inviter, fields: [{ name: 'Invite Code', value: i.code }, { name: 'Uses Limit', value: String(i.maxUses || 'Unlimited') }, { name: 'Expires', value: i.expiresAt ? `<t:${Math.floor(i.expiresAt.getTime() / 1000)}:F>` : 'Never' }] }));
  client.on(Events.InviteDelete, i => record({ title: 'Invite Deleted', guild: i.guild, channel: i.channel, fields: [{ name: 'Invite Code', value: i.code }] }));
  client.on(Events.Error, e => record({ title: 'Discord Client Error', color: COLORS.error, fields: [{ name: 'Error', value: e?.stack || e?.message || e, inline: false }] }));
  client.on(Events.ShardError, (e, shardId) => record({ title: 'Discord Shard Error', color: COLORS.error, fields: [{ name: 'Shard ID', value: String(shardId) }, { name: 'Error', value: e?.stack || e?.message || e, inline: false }] }));
  client.on(Events.Warn, warning => record({ title: 'Discord Warning', color: COLORS.warning, fields: [{ name: 'Warning', value: warning, inline: false }] }));
  process.on('unhandledRejection', reason => record({ title: 'Unhandled Promise Rejection', color: COLORS.error, fields: [{ name: 'Reason', value: reason?.stack || reason?.message || reason, inline: false }] }));
  process.on('uncaughtExceptionMonitor', error => record({ title: 'Uncaught Exception (process monitor)', color: COLORS.error, fields: [{ name: 'Error', value: error?.stack || error?.message || error, inline: false }] }));

  client.on('hopAction', action => record({ title: 'Internal Bot Action', color: COLORS.info, actor: action.moderator, guild: action.guild,
    fields: [{ name: 'Action', value: action.action || '-' }, { name: 'Command', value: action.command || '-' }, { name: 'Target', value: userLabel(action.target) }, { name: 'Details', value: action.reason || action.extra || '-' }] }));
}

module.exports = { mount };
