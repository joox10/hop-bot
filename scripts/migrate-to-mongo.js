/**
 * نقل بياناتك المحلية (Json-db/**.json) إلى MongoDB Atlas — مرة واحدة.
 *
 *   1) حطي MONGODB_URI في ملف .env
 *   2) جرّبي الأول:   node scripts/migrate-to-mongo.js --dry-run
 *   3) انقلي فعلياً:  node scripts/migrate-to-mongo.js
 *
 * الملفات المحلية بتفضل زي ما هي (نسخة احتياطية). لو شغّلتيه تاني بيحدّث نفس المفاتيح من غير تكرار.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');

const dry = process.argv.includes('--dry-run');
const root = path.join(__dirname, '..', 'Json-db');

(async () => {
    if (!process.env.MONGODB_URI) { console.error('❌ MONGODB_URI غير موجود في .env'); process.exit(1); }
    const files = [];
    for (const dir of fs.existsSync(root) ? fs.readdirSync(root) : []) {
        const full = path.join(root, dir);
        if (!fs.statSync(full).isDirectory()) continue;
        for (const f of fs.readdirSync(full).filter(f => f.endsWith('.json'))) files.push(path.join(full, f));
    }
    if (!files.length) { console.log('مفيش ملفات في Json-db'); return; }

    const client = dry ? null : new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
    if (client) await client.connect();
    const db = client ? client.db(process.env.MONGODB_DB || 'hopbot') : null;

    let total = 0;
    for (const file of files) {
        const name = path.basename(file, '.json');
        let data; try { data = JSON.parse(fs.readFileSync(file, 'utf8') || '{}'); } catch (e) { console.log(`⚠️  ${name}: ملف تالف، اتخطى (${e.message})`); continue; }
        const entries = Object.entries(data);
        if (!entries.length) { console.log(`⏭️  ${name}: فاضي`); continue; }
        if (db) {
            await db.collection(name).bulkWrite(entries.map(([k, v]) => ({ replaceOne: { filter: { _id: k }, replacement: { _id: k, v }, upsert: true } })), { ordered: false });
        }
        total += entries.length;
        console.log(`${dry ? '🔍' : '✅'} ${name}: ${entries.length} مفتاح`);
    }
    console.log(`\n${dry ? '(تجربة فقط — ما اتكتبش حاجة)' : 'تم النقل'} — إجمالي ${total} مفتاح من ${files.length} ملف.`);
    if (client) await client.close();
})().catch(e => { console.error('❌', e.message); process.exit(1); });
