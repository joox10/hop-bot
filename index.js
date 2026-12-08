const E = require('./config/emojis');
const { Client, Collection, GatewayIntentBits, AuditLogEvent, Partials, EmbedBuilder, Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const moment = require('moment');
const { Database } = require('./db')
const { PermissionsBitField } = require('discord.js')
const autolineDB = new Database("/Json-db/Bots/autolineDB.json")
const autoroleDB = new Database("/Json-db/Bots/autoroleDB.json");
const suggestionsDB = new Database("/Json-db/Bots/suggestionsDB.json")
const feedbackDB = new Database("/Json-db/Bots/feedbackDB.json")
const systemDB = new Database("/Json-db/Bots/systemDB.json")
const protectDB = new Database("/Json-db/Bots/protectDB.json")
const nadekoDB = new Database("/Json-db/Bots/nadekoDB.json")

const path = require('path');
const { readdirSync } = require("fs");
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord-api-types/v10');
const { token, owner } = require('./config');
global.theowner = owner;

const client27 = new Client({intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildModeration, GatewayIntentBits.GuildInvites] , shards: "auto", partials: [Partials.Message, Partials.Channel, Partials.GuildMember,]});
client27.commands = new Collection();
client27.events = new Collection();
require(`./handlers/events`)(client27);
const rest = new REST({ version: '10' }).setToken(token);
client27.setMaxListeners(1000)

let slashCommandsRegistered = false;
client27.on("ready", async () => {
    if (slashCommandsRegistered) return;
    try {
        if (process.env.COMMAND_SCOPE === 'guild') {            // لكل سيرفر أوامره بلغته (الداشبورد)
            client27.token = client27.token || token;
            await require('./core/slashlang').registerAll(client27, one4allSlashCommands);
        } else {                                                 // الافتراضي: تسجيل عام (الوصف بالعربي + English كترجمة)
            await rest.put(Routes.applicationCommands(client27.user.id), { body: require('./core/slashlang').build(one4allSlashCommands, 'ar') });
        }
        slashCommandsRegistered = true;
        console.log(`✅ Registered ${one4allSlashCommands.length} global slash commands.`);
    } catch (error) {
        console.error("❌ Failed to register slash commands:", error);
    }
});

client27.once('ready', () => {
    client27.guilds.cache.forEach(guild => {
        guild.members.fetch().then(members => {
            if (members.size < 10) {
                console.log(`one4all bot : Guild: ${guild.name} has less than 10 members`);
            }
        }).catch(console.error);
    });
});

//------------- التحقق من وقت البوتHandlers --------------//

require("./handlers/autorole")(client27)
;
require(`./handlers/create`)(client27);
require(`./handlers/reset`)(client27);
require('./core/botLogger').mount(client27);

require(`./handlers/info`)(client27)
 
const folderPath = path.join(__dirname, 'slashcommand27');
client27.one4allSlashCommands = new Collection();
const one4allSlashCommands = [];
const ascii = require("ascii-table");
const table = new ascii("one4all commands").setJustify();

for (let folder of readdirSync(folderPath).filter((folder) => !folder.includes("."))) {
    for (let file of readdirSync(`${folderPath}/` + folder).filter((f) => f.endsWith(".js"))) {
        let command = require(`${folderPath}/${folder}/${file}`);
        if (command) {
            one4allSlashCommands.push(command.data.toJSON());
            client27.one4allSlashCommands.set(command.data.name, command);
            if (command.data.name) {
                table.addRow(`/${command.data.name}`, `${E.online} Working`);
            } else {
                table.addRow(`/${command.data.name}`, `${E.offline} Not Working`);
            }
        }
    }
}

const folderPath2 = path.join(__dirname, 'slashcommand27');
for(let foldeer of readdirSync(folderPath2).filter((folder) => !folder.includes("."))) {
    for(let fiee of(readdirSync(`${folderPath2}/${foldeer}`).filter((fi) => fi.endsWith(".js")))) {
        const commander = require(`${folderPath2}/${foldeer}/${fiee}`)
    }
}

// الأوامر الموحدة (/ + h!)
require('./core/commands').mount(client27, one4allSlashCommands, owner);
require('./core/giveaway').mount(client27);
require('./core/tickets').mount(client27);
require('./core/logger').mount(client27);

// (handlers/events كان بيتحمّل مرتين فكل حدث كان بيتسجل مرتين — اتشال التكرار)

for (let file of readdirSync('./events/').filter(f => f.endsWith('.js'))) {
    const event = require(`./events/${file}`);
    if (event.once) {
        client27.once(event.name, (...args) => event.execute(...args));
    } else {
        client27.on(event.name, (...args) => event.execute(...args));
    }
}

//------------- نظام الـ AFK --------------//
// (اتشال: afkDB.)

// (اتشال: message.content == "test")

//------------- تشغيل أوامر السلاش --------------//
client27.on("interactionCreate" , async(interaction) => {
    if (interaction.isChatInputCommand()) {
        if(interaction.user.bot) return;

        const command = client27.one4allSlashCommands.get(interaction.commandName);
        if (!command) return;

        if (command.ownersOnly === true) {
            if (owner != interaction.user.id) {
                return interaction.reply({content: `${E.important} ***لا تستطيع استخدام هذا الامر***`, ephemeral: true});
            }
        }
        if (command.adminsOnly === true) {
            if (!interaction.inGuild() || !interaction.member?.permissions?.has(PermissionsBitField.Flags.Administrator)) {
                return interaction.reply({ content: `${E.important} ***يجب أن تمتلك صلاحية الأدمن لاستخدام هذا الأمر***`, ephemeral: true });
            }
        }
        try {
            await command.execute(interaction);
        } catch (error) {
            console.error("🔴 | error in one4all bot", error);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: `${E.error} حدث خطأ أثناء تنفيذ الأمر.`, ephemeral: true }).catch(() => {});
            } else {
                await interaction.followUp({ content: `${E.error} حدث خطأ أثناء تنفيذ الأمر.`, ephemeral: true }).catch(() => {});
            }
        }
    }
})

//------------- نظام الـ Giveaway: انتقل إلى core/giveaway.js --------------//

//------------- نظام الـ Tax --------------//
// (اتشال: taxDB.get)

//------------- نظام الـ Auto-Role --------------//
client27.on(Events.GuildMemberAdd, async (member) => {
    try {
        if (member.user.bot) {
            const botRoleId = autoroleDB.get(`botRole_${member.guild.id}`);
            if (botRoleId) {
                const role = member.guild.roles.cache.get(botRoleId);
                if (role) {
                    await member.roles.add(role).catch(err => console.log(`فشل إعطاء رتبة البوت: ${err.message}`));
                }
            }
        } else {
            const memberRoleId = autoroleDB.get(`memberRole_${member.guild.id}`);
            if (memberRoleId) {
                const role = member.guild.roles.cache.get(memberRoleId);
                if (role) {
                    await member.roles.add(role).catch(err => console.log(`فشل إعطاء رتبة العضو: ${err.message}`));
                }
            }
        }
    } catch (error) {
        console.error("حدث خطأ في نظام الـ Auto-Role:", error);
    }
});

//------------- معالجة الأخطاء --------------//
process.on('uncaughtException', (err) => {
    console.log(err)
});
process.on('unhandledRejection', (reason, promise) => {
    console.log(reason)
});
process.on("uncaughtExceptionMonitor", (reason) => { 
    console.log(reason)
});

  
// (اتشال: message.content === "خط")
  


client27.on("messageCreate", async (message) => {
      if (!message.guild) return;
if (message.author.bot) return;

  const autoChannels = autolineDB.get(`line_channels_${message.guild.id}`);
  if (autoChannels) {
    if (autoChannels.length > 0) {
      if (autoChannels.includes(message.channel.id)) {
        const line = autolineDB.get(`line_${message.guild.id}`);
        const lineMode = autolineDB.get(`line_mode_${message.guild.id}`) || 'image'; // Default to link if not set

        if (line) {
          if (lineMode === 'link') {
            return message.channel.send({ content: `${line}` });
          } else if (lineMode === 'image') {
            return message.channel.send({ files: [line] });
          }
        }
      }
    }
  }
});


//------------- تقييم  --------------//


// (اتشال: قيمني)


// (اتشال: rate_cmd_)

//------------- الاقتراحات   --------------//


client27.on("messageCreate", async (message) => {
      if (!message.guild) return;
if (message.author.bot) return;
  const line = suggestionsDB.get(`line_${message.guild.id}`);
  const chan = suggestionsDB.get(`suggestions_room_${message.guild.id}`);
  const suggestionMode = suggestionsDB.get(`suggestion_mode_${message.guild.id}`) || 'buttons'; // Default to buttons if not set
  const threadMode = suggestionsDB.get(`thread_mode_${message.guild.id}`) || 'enabled'; // Default to enabled if not set

  if (chan) {
    if (message.channel.id !== chan) return;
    if (!message.content && !message.attachments.size) return;
    if (client27.hopCommands && require('./core/triggers').resolve(message.content || '', message.guild.id, client27.hopCommands)) return;    // رسائل الأوامر ما تتحولش لرأي
    const embed = new EmbedBuilder()
      .setColor('Random')
      .setTimestamp()
      .setTitle(`** > ${message.content.slice(0, 240)} **`)
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .setAuthor({ name: message.author.username, iconURL: message.author.displayAvatarURL({ dynamic: true }) })
      .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL({ dynamic: true }) });

    if (suggestionMode === 'buttons') {
      const button1 = new ButtonBuilder()
        .setCustomId(`ok_button`)
        .setLabel(`0`)
        .setEmoji(E.success)
        .setStyle(ButtonStyle.Success);
      const button2 = new ButtonBuilder()
        .setCustomId(`no_button`)
        .setLabel(`0`)
        .setEmoji(E.error)
        .setStyle(ButtonStyle.Danger);
      const row = new ActionRowBuilder().addComponents(button1, button2);
      let send = await message.channel.send({ embeds: [embed], components: [row] }).catch(() => { return; });
      if (!send) return;

      if (threadMode === 'enabled') {
        await send.startThread({
          name: `Comments - تعليقات`
        }).then(async (thread) => {
          thread.send(`** - هذا المكان مخصص لمشاركة رايك حول هذا الاقتراح : \`${message.content}\` **`);
        }).catch(() => {});
      }

      if (line) {
        await message.channel.send({ files: [line] }).catch((err) => { return; });
      }
      await require('./core/suggestions').init(send.id, message.author.id);
      return message.delete().catch(() => {});
    } else if (suggestionMode === 'reactions') {
      let send = await message.channel.send({ embeds: [embed] }).catch(() => { return; });
      if (!send) return;
      await send.react(E.success);
      await send.react(E.error);

      if (threadMode === 'enabled') {
        await send.startThread({
          name: `Comments - تعليقات`
        }).then(async (thread) => {
          thread.send(`** - هذا المكان مخصص لمشاركة رايك حول هذا الاقتراح : \`${message.content}\` **`);
        }).catch(() => {});
      }

      if (line) {
        await message.channel.send({ files: [line] }).catch((err) => { return; });
      }
      return message.delete().catch(() => {});
    }
  }
});


//------------- فيدباك الاراء   --------------//

client27.on("messageCreate", async (message) => {
      if (!message.guild) return;
if (message.author.bot) return;
  
  const line = feedbackDB.get(`line_${message.guild.id}`);
  const chan = feedbackDB.get(`feedback_room_${message.guild.id}`);
  const feedbackMode = feedbackDB.get(`feedback_mode_${message.guild.id}`) || 'embed'; 
  const feedbackEmoji = feedbackDB.get(`feedback_emoji_${message.guild.id}`) || E.heart; 

  if (chan) {
    if (message.channel.id !== chan) return;

    const embed = new EmbedBuilder()
      .setColor('Random')
      .setTimestamp()
      .setTitle(`** > ${message.content.slice(0, 240)} **`)
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .setAuthor({ name: message.author.username, iconURL: message.author.displayAvatarURL({ dynamic: true }) })
      .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL({ dynamic: true }) });

    if (feedbackMode === 'embed') {
      if (message.content.length > 240) embed.setDescription(message.content.slice(240, 3800));
      const img = message.attachments.find(a => a.contentType?.startsWith('image/')); if (img) embed.setImage(img.url);
      await message.delete().catch(() => {});
      const themsg = await message.channel.send({ content: `**<@${message.author.id}> شكرًا لمشاركتنا رأيك :tulip:**`, embeds: [embed] });
      await themsg.react(E.handshake).catch(() => {});
      await themsg.react(E.opinion).catch(() => {});
      if (line) {
        await message.channel.send({ files: [line] });
      }
    } else if (feedbackMode === 'reactions') {
      await message.react(feedbackEmoji).catch(() => {});
      if (line) {
        await message.channel.send({ files: [line] });
      }
    }
  }
});

//------------- نظام التذاكر: انتقل إلى core/tickets.js --------------//

//------------- اختصار البان--------------//

// (تم نقل أمر ban إلى commands/moderation)


// (تم نقل أمر kick إلى commands/moderation)




// (أمر user اتنقل لنظام الأوامر الموحد: core/legacy.js)





// (أمر avatar اتنقل لنظام الأوامر الموحد: core/legacy.js)




// (أمر banner اتنقل لنظام الأوامر الموحد: core/legacy.js)




// (تم نقل أمر nickname إلى commands/)


//------------- اختصار ساي   --------------//



// (أمر say اتنقل لنظام الأوامر الموحد: core/legacy.js)

//------------- اختصار حذف رسائل    --------------//

// (تم نقل أمر clear إلى commands/)


//------------- اختصار ضريبه بروبوت    --------------//

// (أمر tax اتنقل لنظام الأوامر الموحد: core/legacy.js)
 
//------------- اختصار فك بان     --------------//


// (تم نقل أمر unban إلى commands/moderation)


//------------- اختصار امر كمي    --------------//


// (أمر come اتنقل لنظام الأوامر الموحد: core/legacy.js)

//-------------  اختصار امر غلق روم وفتحها    --------------//

// (تم نقل أمر lock إلى commands/)


// (تم نقل أمر unlock إلى commands/)

 
//------------- اختصار اخفاء روم او اظهارها    --------------//

// (تم نقل أمر hide إلى commands/)


// (تم نقل أمر unhide إلى commands/)

//------------- اختصار معلومات عن سيرفر     --------------//

// (أمر server اتنقل لنظام الأوامر الموحد: core/legacy.js)



  // بداية الحماية من البوتات
client27.on("guildMemberAdd" , async(member) => {
  if(protectDB.has(`antibots_status_${member.guild.id}`)) {
    let antibotsstatus = protectDB.get(`antibots_status_${member.guild.id}`)
    if(antibotsstatus == "on") {
      if(member.user.bot) {
        try {
          const logRoom = await protectLogRoom(member.guild.id)
          if(logRoom){
            const theLogRoom = await member.guild.channels.cache.find((ch) => ch.id == logRoom);
            theLogRoom.send({embeds : [new EmbedBuilder().setTitle('نظام الحماية').addFields({name : `العضو :` , value : `${member.user.username} \`${member.id}\``} , {name : `السبب :` , value : `نظام الحماية من البوتات`} , {name : `العقاب :` , value : `طرد البوت`})]})
          }
          member.kick()
        } catch(err){
          return console.log('error' , err);
        }
      }
    }
  }
})
// نهاية الحماية من البوتات

//-

// بداية الحماية من حذف الرومات

/**
 * مراقبة حدود أنظمة الحماية وإعادة ضبط العدادات يوميًا.
 * تعمل على جميع السيرفرات بدل الاعتماد على أول سيرفر فقط.
 */
async function processProtectionResetType(guild, statusKey, usersKey, limitKey) {
    try {
        const guildid = guild.id;
        const status = protectDB.get(`${statusKey}_${guildid}`);
        if (!status || status === 'off') return;

        const users = protectDB.get(`${usersKey}_${guildid}`) || [];
        if (!Array.isArray(users) || users.length === 0) return;

        const now = moment();
        const nextDay = now.clone().add(1, 'day').format('YYYY-MM-DD');
        let changed = false;

        for (const user of users) {
            if (!user?.userid) continue;

            if (user.newReset && (now.isSame(user.newReset, 'day') || now.isAfter(user.newReset, 'day'))) {
                user.limit = 0;
                user.newReset = nextDay;
                changed = true;
            }
        }

        if (changed) {
            await protectDB.set(`${usersKey}_${guildid}`, users);
        }

        const limitValue = Number(protectDB.get(`${limitKey}_${guildid}`));
        if (!Number.isFinite(limitValue)) return;

        for (const user of users) {
            if (!user?.userid || Number(user.limit) <= limitValue) continue;

            const member = guild.members.cache.get(user.userid) ||
                await guild.members.fetch(user.userid).catch(() => null);

            if (!member || !member.kickable) continue;

            await member.kick().catch(() => {});
        }
    } catch (error) {
        console.error(`[PROTECT] Reset monitor error in ${guild.id}:`, error);
    }
}

let protectionMonitorStarted = false;

client27.once('ready', () => {
    if (protectionMonitorStarted) return;
    protectionMonitorStarted = true;

    const runProtectionMonitors = async () => {
        for (const guild of client27.guilds.cache.values()) {
            await processProtectionResetType(guild, 'antideleterooms_status', 'roomsdelete_users', 'antideleterooms_limit');
            await processProtectionResetType(guild, 'antideleteroles_status', 'rolesdelete_users', 'antideleteroles_limit');
            await processProtectionResetType(guild, 'ban_status', 'ban_users', 'ban_limit');
        }
    };

    runProtectionMonitors().catch(console.error);
    setInterval(() => runProtectionMonitors().catch(console.error), 60 * 1000);
});

client27.on('channelDelete' , async(channel) => {
  if (!channel?.guild) return;
  let guildid = channel.guild.id
  let status = protectDB.get(`antideleterooms_status_${guildid}`)
  if(!status)return;
  if(status == "off") return;
  const fetchedLogs = await channel.guild.fetchAuditLogs({
    limit: 1,
    type: AuditLogEvent.ChannelDelete
  });
  const channelDeleteLog = fetchedLogs.entries.first();
  const executor = channelDeleteLog?.executor;
  if (!executor?.id || executor.id === client27.user?.id) return;
  const users = protectDB.get(`roomsdelete_users_${guildid}`) || []
  const endTime = moment().add(1 , 'day').format('YYYY-MM-DD')
  if(users.length <= 0) {
    await protectDB.push(`roomsdelete_users_${guildid}` , {userid:executor.id , limit:1 , newReset:endTime})
    return;
  }
  let executordb = users.find(user => user.userid == executor.id)
  if(!executordb) {
      await protectDB.push(`roomsdelete_users_${guildid}` , {userid:executor.id , limit:1 , newReset:endTime})
      return;
  }
  let oldexecutorlimit = executordb.limit
  let newexecutorlimit = oldexecutorlimit + 1
  executordb = {userid:executor.id,limit:newexecutorlimit,newReset:endTime}
  const index = users.findIndex(user => user.userid === executor.id);
users[index] = executordb;
  let deletelimit = protectDB.get(`antideleterooms_limit_${guildid}`)
  if(Number.isFinite(Number(deletelimit)) && newexecutorlimit > Number(deletelimit)) {
    let guild = client27.guilds.cache.find(gu => gu.id == guildid)
    let member = guild.members.cache.find(ex => ex.id == executor.id)
   try {
    const logRoom = await protectLogRoom(member.guild.id)
    if(logRoom){
      const theLogRoom = await member.guild.channels.cache.find((ch) => ch.id == logRoom);
      theLogRoom.send({embeds : [new EmbedBuilder().setTitle('نظام الحماية').addFields({name : `العضو :` , value : `${member.user.username} \`${member.id}\``} , {name : `السبب :` , value : `حذف رومات`} , {name : `العقاب :` , value : `طرد العضو`})]})
    }
    member.kick()
   } catch  {
    return;
   }
    let filtered = users.filter(a => a.userid != executor.id)
    await protectDB.set(`roomsdelete_users_${guildid}` , filtered)
  } else {
    await protectDB.set(`roomsdelete_users_${guildid}` , users)
  }
})
// نهاية الحماية من حذف الرومات

//-

// بداية الحماية من حذف الرتب
client27.on('roleDelete' , async(role) => {
  if (!role?.guild) return;
  let guildid = role.guild.id
  let status = protectDB.get(`antideleteroles_status_${guildid}`)
  if(!status)return;
  if(status == "off") return;
  const fetchedLogs = await role.guild.fetchAuditLogs({
    limit: 1,
    type: AuditLogEvent.RoleDelete
  });
  const channelDeleteLog = fetchedLogs.entries.first();
  const executor = channelDeleteLog?.executor;
  if (!executor?.id || executor.id === client27.user?.id) return;
  const users = protectDB.get(`rolesdelete_users_${guildid}`) || []
  const endTime = moment().add(1 , 'day').format('YYYY-MM-DD')
  if(users.length <= 0) {
    await protectDB.push(`rolesdelete_users_${guildid}` , {userid:executor.id , limit:1 , newReset:endTime})
    return;
  }
  let executordb = users.find(user => user.userid == executor.id)
  if(!executordb) {
      await protectDB.push(`rolesdelete_users_${guildid}` , {userid:executor.id , limit:1 , newReset:endTime})
      return;
  }
  let oldexecutorlimit = executordb.limit
  let newexecutorlimit = oldexecutorlimit + 1
  executordb = {userid:executor.id,limit:newexecutorlimit,newReset:endTime}
  const index = users.findIndex(user => user.userid === executor.id);
users[index] = executordb;
  let deletelimit = protectDB.get(`antideleteroles_limit_${guildid}`)
  if(Number.isFinite(Number(deletelimit)) && newexecutorlimit > Number(deletelimit)) {
    let guild = client27.guilds.cache.find(gu => gu.id == guildid)
    let member = guild.members.cache.find(ex => ex.id == executor.id)
   try {
    const logRoom = await protectLogRoom(member.guild.id)
    if(logRoom){
      const theLogRoom = await member.guild.channels.cache.find((ch) => ch.id == logRoom);
      theLogRoom.send({embeds : [new EmbedBuilder().setTitle('نظام الحماية').addFields({name : `العضو :` , value : `${member.user.username} \`${member.id}\``} , {name : `السبب :` , value : `حذف رتب`} , {name : `العقاب :` , value : `طرد العضو`})]})
    }
    member.kick()
   } catch  {
    return;
   }
    let filtered = users.filter(a => a.userid != executor.id)
    await protectDB.set(`rolesdelete_users_${guildid}` , filtered)
  } else {
    await protectDB.set(`rolesdelete_users_${guildid}` , users)
  }
})

// نهاية الحماية من حذف الرتب

//-

// بداية الحماية من البان
client27.on('guildBanAdd', async (ban) => {
  if (!ban?.guild) return;

  const guildid = ban.guild.id;
  const status = protectDB.get(`ban_status_${guildid}`);
  if (!status || status === "off") return;

  try {
    const fetchedLogs = await ban.guild.fetchAuditLogs({
      limit: 5,
      type: AuditLogEvent.MemberBanAdd
    });

    const auditEntry = fetchedLogs.entries.find(
      entry => entry.target?.id === ban.user?.id
    ) || fetchedLogs.entries.first();

    const executor = auditEntry?.executor;
    if (!executor?.id) return;
    if (executor.id === client27.user?.id) return;

    const users = protectDB.get(`ban_users_${guildid}`) || [];
    const endTime = moment().add(1, 'day').format('YYYY-MM-DD');

    const existing = users.find(user => user.userid === executor.id);

    if (!existing) {
      await protectDB.push(
        `ban_users_${guildid}`,
        { userid: executor.id, limit: 1, newReset: endTime }
      );
      return;
    }

    existing.limit = Number(existing.limit) + 1;
    existing.newReset = endTime;

    const limit = Number(protectDB.get(`ban_limit_${guildid}`));
    await protectDB.set(`ban_users_${guildid}`, users);

    if (!Number.isFinite(limit) || existing.limit <= limit) return;

    const executorMember = await ban.guild.members.fetch(executor.id).catch(() => null);
    if (!executorMember || !executorMember.kickable) return;

    const logRoom = protectLogRoom(guildid);
    const logChannel = logRoom ? ban.guild.channels.cache.get(logRoom) : null;

    if (logChannel?.isTextBased?.()) {
      await logChannel.send({
        embeds: [
          new EmbedBuilder()
            .setTitle('نظام الحماية')
            .addFields(
              { name: 'العضو :', value: `${executor.username ?? executor.tag ?? 'Unknown'} \`${executor.id}\`` },
              { name: 'السبب :', value: 'حظر اعضاء' },
              { name: 'العقاب :', value: 'طرد العضو' }
            )
        ]
      }).catch(() => {});
    }

    await executorMember.kick().catch(() => {});
    await protectDB.set(
      `ban_users_${guildid}`,
      users.filter(entry => entry.userid !== executor.id)
    );
  } catch (error) {
    console.error('[PROTECT] guildBanAdd error:', error);
  }
});

// نهاية الحماية من البان

// --- نظام اللوج: انتقل إلى core/logger.js (الكود القديم كان بيستدعي دالة getLogChannel غير موجودة فمكانش بيشتغل) ---

// لوج الحماية عبر نظام اللوج الموحد (روم النوع «protect» ← الروم الافتراضي للوج ← مفتاح الحماية القديم)، ويحترم إيقاف النوع
const protectLogRoom = (guildId) => { const L = require('./core/logger'); return L.isOff(guildId, 'protect') ? null : L.roomOf(guildId, 'protect'); };
const invites = Object.create(null);

client27.once('ready', async () => {
    for (const guild of client27.guilds.cache.values()) {
        try {
            const fetched = await guild.invites.fetch();
            invites[guild.id] = new Map(
                fetched.map(invite => [invite.code, invite.uses ?? 0])
            );
        } catch (error) {
            console.warn(`[INVITES] Could not initialize invites for ${guild.id}:`, error?.message || error);
            invites[guild.id] = new Map();
        }
    }
});

client27.on('inviteCreate', async invite => {
    if (!invites[invite.guild.id]) {
        invites[invite.guild.id] = new Map();
    }
    invites[invite.guild.id].set(invite.code, invite.uses);
});

client27.on('inviteDelete', async invite => {
    if (invites[invite.guild.id]) {
        invites[invite.guild.id].delete(invite.code);
    }
});

client27.on('guildMemberAdd', async member => {
    try {
        if (member.user.bot) return;                                  // البوتات ليها لوج «إضافة بوت» (مش بنرحب بيها)
        const g = member.guild; const en = require('./core/store').getLang(g.id) === 'en';
        const welcomeChannelId = systemDB.get(`welcome_channel_${g.id}`);
        const welcomeRoleId = systemDB.get(`welcome_role_${g.id}`);
        const welcomeImage = systemDB.get(`welcome_image_${g.id}`);

        if (welcomeRoleId) {                                          // فشل إعطاء الرتبة ما يوقفش الترحيب
            const role = g.roles.cache.get(welcomeRoleId);
            if (role) await member.roles.add(role).catch(e => console.error('[welcome] role:', e.message));
        }

        // تتبع الدعوة يحتاج صلاحية إدارة السيرفر؛ لو مش متاحة نكمل الترحيب من غيره
        let newInvites = null; try { newInvites = await g.invites.fetch(); } catch { }
        const oldInvites = invites[g.id] || new Map();
        const usedInvite = newInvites ? newInvites.find(inv => inv.uses > (oldInvites.get(inv.code) || 0)) : null;
        const unknown = en ? 'Unknown' : 'غير معروف';
        const inviterMention = usedInvite?.inviter ? `<@${usedInvite.inviter.id}>` : unknown;
        const fullUser = await client27.users.fetch(member.user.id, { force: true }).catch(() => null);

        const welcomeEmbed = new EmbedBuilder()
            .setAuthor({ name: g.name, iconURL: g.iconURL({ dynamic: true }) || undefined })
            .setFooter({ text: g.name, iconURL: g.iconURL({ dynamic: true }) || undefined })
            .setColor('#787575')
            .setTitle(en ? 'Welcome to the Server!' : 'أهلًا بك في السيرفر!')
            .setDescription(en ? `Hello ${member}, welcome to **${g.name}**! Enjoy your stay.` : `مرحبًا ${member}، نورتنا في **${g.name}**! نتمنى لك وقتًا ممتعًا.`)
            .addFields(
                { name: en ? 'Username' : 'اسم المستخدم', value: member.user.tag, inline: true },
                { name: en ? 'Invited By' : 'دعاه', value: inviterMention, inline: true },
                { name: en ? 'Invite Used' : 'الدعوة المستخدمة', value: usedInvite ? `||${usedInvite.code}||` : (en ? 'Direct Join' : 'دخول مباشر'), inline: true },
                { name: en ? "You're Member" : 'ترتيبك بين الأعضاء', value: `${g.memberCount}`, inline: true }
            )
            .setThumbnail(fullUser?.displayAvatarURL?.() || member.user.displayAvatarURL())
            .setTimestamp();
        if (welcomeImage) welcomeEmbed.setImage(welcomeImage);

        const welcomeChannel = g.channels.cache.get(welcomeChannelId);
        if (welcomeChannel) await welcomeChannel.send({ embeds: [welcomeEmbed] });

        if (newInvites) invites[g.id] = new Map(newInvites.map(invite => [invite.code, invite.uses]));
    } catch (error) {
        console.error('Error handling guildMemberAdd event:', error);
    }
});


client27.on("guildMemberAdd" , async(member) => {
  if (member.user.bot) return;
  const theeGuild = member.guild
  let rooms = nadekoDB.get(`rooms_${theeGuild.id}`)
  const message = nadekoDB.get(`message_${theeGuild.id}`)
  if(!rooms) return;
  if(rooms.length <= 0) return;
  if(!message) return;
  for (const room of rooms) {
    const theRoom = theeGuild.channels.cache.get(room);
    if (!theRoom || typeof theRoom.send !== 'function') continue;

    const sent = await theRoom.send({ content: `${member} - ${message}` }).catch(() => null);
    if (sent) {
      setTimeout(() => {
        sent.delete().catch(() => {});
      }, 3000);
    }
  }
})

// (الرد التلقائي انتقل إلى core/autoreply.js)
;



; // (قائمة help القديمة اتشالت — الـ help الجديد في commands/general/help.js)

  //-------------------------- جميع الاكواد هنا ----------------------//

  (async () => {
    try {
      await require('./db').init();      // يتصل بـ MongoDB ويحمّل البيانات قبل ما البوت يشتغل
    } catch (e) {
      console.error('❌ Database connection failed:', e.message);
      process.exit(1);
    }
    client27.login(token);
  })();