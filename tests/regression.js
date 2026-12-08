const os=require('os'),fsx=require('fs'),pathx=require('path'); process.env.HOP_LOCAL_DB_DIR=fsx.mkdtempSync(pathx.join(os.tmpdir(),'hop-test-'));   // الاختبار ما يلمسش بياناتك
process.env.DISCORD_TOKEN='x'; delete process.env.MONGODB_URI; delete process.env.SLASH_ENGLISH_LOCALIZATION; process.env.OWNER_ID='999';
const assert=require('assert'); const { EventEmitter } = require('events'); const { Collection, PermissionsBitField: PB } = require('discord.js'); const fs=require('fs'),path=require('path');
const core=require('../core/commands'); const SL=require('../core/slashlang'); const H=require('../core/helpview');
const client=new EventEmitter(); client.user={id:'777777777777777777',displayAvatarURL:()=>'https://x/b.png'}; client.one4allSlashCommands=new Collection(); const slash=[];
for(const d of fs.readdirSync(path.join(__dirname,'..','slashcommand27'))){const dir=path.join(__dirname,'..','slashcommand27',d); if(!fs.statSync(dir).isDirectory())continue; for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js'))){const c=require(path.join(dir,f)); client.one4allSlashCommands.set(c.data.name,c); slash.push(c.data.toJSON());}}
core.mount(client,slash,'999');
// 1) Discord payload is valid
const names=slash.map(j=>j.name); assert.strictEqual(new Set(names).size,names.length); assert(slash.length<=100);
const NAME=/^[\p{Ll}\p{Lo}\p{N}_-]{1,32}$/u;
for(const j of slash){ assert(NAME.test(j.name),'name '+j.name); assert(j.description&&j.description.length<=100,'desc '+j.name);
  const chk=(opts)=>{let seenOpt=false; for(const o of opts||[]){ assert(NAME.test(o.name),'opt '+o.name); assert(o.description&&o.description.length<=100,`optdesc ${j.name}.${o.name}`); if(o.type<=2){chk(o.options);continue;} if(!o.required) seenOpt=true; else assert(!seenOpt,`required after optional in ${j.name}.${o.name}`);} assert((opts||[]).length<=25);}; chk(j.options); assert(JSON.stringify(j).length<6000,'too large '+j.name); }
// 2) descriptions: Arabic for everyone — no localizations attached, no invalid "ar" locale
const has=(o)=>!!(o.description_localizations||o.name_localizations||(o.options||[]).some(has)||(o.choices||[]).some(c=>c.name_localizations));
assert(!slash.some(has),'no localizations in the mounted payload'); const ar=SL.build(slash,'ar'); assert(!ar.some(has),'no localizations in the registered payload'); assert(ar.every(c=>/[\u0600-\u06FF]/.test(c.description)),'all Arabic');
assert(/^[A-Za-z]/.test(SL.build(slash,'en').find(c=>c.name==='warn').description));
// 3) say = plain text, embed = its own command
assert.deepStrictEqual(slash.find(j=>j.name==='say').options.map(o=>o.name).sort(),['channel','form','sentence']); assert.deepStrictEqual(slash.find(j=>j.name==='embed').options.map(o=>o.name).sort(),['channel','color','image']);
const G='555555555555555555', C1='333333333333333331', C2='333333333333333332', sent={}; let queue=[];
const mk=(id)=>({id,name:id.slice(-1),isTextBased:()=>true,toString:()=>`<#${id}>`,permissionsFor:()=>({has:()=>true}),send:async(p)=>{(sent[id]=sent[id]||[]).push(p);return {delete:async()=>{}};},
  messages:{fetch:async(a)=>a===botMsg.id?botMsg:null}, awaitMessages:async()=>queue.length?new Collection([['a',{content:queue.shift(),delete:async()=>{}}]]):new Collection()});
const botMsg={id:'999000999000999000',author:{id:client.user.id},content:'القديم',embeds:[],edit:async(p)=>{botMsg.edited=p;}};
const chans=new Collection([[C1,mk(C1)],[C2,mk(C2)]]); const guild={id:G,name:'P',ownerId:'o',channels:{cache:chans},members:{me:{permissions:{has:()=>true}}},roles:{cache:new Collection()}};
const me={id:'111111111111111111',username:'me',displayAvatarURL:()=>'https://x/m.png'}; const flags=new Set([PB.Flags.ManageMessages]);
const member={id:me.id,guild,roles:{cache:{has:()=>false},highest:{position:3}},permissions:{has:(f)=>flags.has(f)}}; const replies=[];
const wait=()=>new Promise(r=>setTimeout(r,90)); const say=async(c,m=member)=>{client.emit('messageCreate',{content:c,guild,guildId:G,channel:chans.get(C1),attachments:new Map(),author:me,member:m,mentions:{users:new Collection()},delete:async()=>{},react:async()=>{},reply:async(p)=>{replies.push(p);return {}}});await wait();};
(async()=>{
  queue=['عنوان الإعلان','الوصف الكامل\nفي سطرين']; await say(`h!embed <#${C2}> Blue https://x/i.png`); let e=sent[C2][0].embeds[0].data; assert.strictEqual(e.title,'عنوان الإعلان'); assert(e.description.includes('سطرين')); assert.strictEqual(e.image.url,'https://x/i.png'); assert.strictEqual(e.color,0x3498db); assert.deepStrictEqual(sent[C2][0].allowedMentions.parse,['users','roles']);
  queue=['تخطي','وصف بدون عنوان']; await say('h!embed'); e=sent[C1].filter(p=>p.embeds).at(-1).embeds[0].data; assert(!e.title&&e.description==='وصف بدون عنوان');
  const n=(sent[C1]||[]).length; queue=['إلغاء']; await say('h!embed'); assert(!sent[C1].slice(n).some(p=>p.embeds)&&sent[C1].slice(n).some(p=>typeof p==='string'&&p.includes('تم الإلغاء')));
  await say(`h!embed <#${C2}> Red not-a-url`); assert(replies.at(-1).content.includes('غير صالح'));
  await say(`h!say <#${C2}> نص عادي`); assert.strictEqual(sent[C2].at(-1).content,'نص عادي'); assert(!sent[C2].at(-1).embeds);
  // 4) edit (text) through the shared asker
  queue=['النص الجديد']; await say(`h!edit say ${botMsg.id}`); assert.strictEqual(botMsg.edited.content,'النص الجديد');
  // 5) help respects permissions and lists embed
  const ctxOf=(f)=>({client,lang:'ar',prefix:'h!',guild:{...guild,iconURL:()=>null},user:me,member:{...member,permissions:{has:(x)=>f.has(x)}}});
  const listed=(f)=>H.catalog(client,ctxOf(f)).flatMap(c=>c.groups.flatMap(g=>g.list.map(x=>x.name))); assert(listed(new Set([PB.Flags.ManageMessages])).includes('embed')); assert(!listed(new Set()).includes('embed')&&!listed(new Set()).includes('say'));
  console.log('regression ok:',slash.length,'slash,',client.hopCommands.size,'commands'); process.exit(0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
