/**
 * يمسح ملفات Json-db المحلية القديمة بعد التأكد إن كل مفاتيحها موجودة في MongoDB.
 *   node scripts/cleanup-local.js          ← يعرض اللي هيتمسح فقط
 *   node scripts/cleanup-local.js --yes    ← يمسح فعليًا
 */
require('dotenv').config();
const fs = require('fs'); const path = require('path'); const { MongoClient } = require('mongodb');
const yes = process.argv.includes('--yes'); const root = path.join(__dirname, '..', 'Json-db');
(async () => {
    if (!process.env.MONGODB_URI) { console.error('❌ MONGODB_URI غير موجود'); process.exit(1); }
    const client = new MongoClient(process.env.MONGODB_URI); await client.connect(); const db = client.db(process.env.MONGODB_DB || 'hopbot');
    let safe = 0, unsafe = 0;
    for (const dir of fs.existsSync(root) ? fs.readdirSync(root) : []) {
        const full = path.join(root, dir); if (!fs.statSync(full).isDirectory()) continue;
        for (const f of fs.readdirSync(full).filter(f => f.endsWith('.json'))) {
            const name = path.basename(f, '.json'); const file = path.join(full, f);
            let keys = []; try { keys = Object.keys(JSON.parse(fs.readFileSync(file, 'utf8') || '{}')); } catch { }
            const cloud = new Set((await db.collection(name).find({}, { projection: { _id: 1 } }).toArray()).map(d => d._id));
            const missing = keys.filter(k => !cloud.has(k));
            if (missing.length) { unsafe++; console.log(`⚠️  ${name}: ${missing.length} مفتاح مش في السحابة — مش هيتمسح`); continue; }
            safe++; console.log(`${yes ? '🗑️ ' : '✔️ '} ${name}: كل ${keys.length} مفتاح في السحابة`); if (yes) fs.unlinkSync(file);
        }
    }
    console.log(`\n${yes ? 'تم مسح' : 'جاهز للمسح'}: ${safe} ملف — متروك: ${unsafe}`); await client.close();
})().catch(e => { console.error('❌', e.message); process.exit(1); });
