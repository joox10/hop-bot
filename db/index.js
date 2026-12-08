/**
 * HOP-Bot database layer
 * ----------------------------------------------------------------
 * Drop-in replacement for `st.db` (get / set / has / delete / push)
 *  - MongoDB Atlas when MONGODB_URI is set  (cloud)
 *  - local JSON files otherwise             (fallback / local testing)
 *
 * Every database name (ticketDB, systemDB, ...) is ONE shared instance
 * for the whole bot, so two files can never see different data.
 * Everything is cached in memory (data is small), reads are instant,
 * and writes go to the backend in the background (batched).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const instances = new Map();
let mongo = null;          // { client, db }
let ready = false;

const clone = (v) => (v !== null && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;

function localFileFor(name) {
    const base = process.env.HOP_LOCAL_DB_DIR || path.join(ROOT, 'Json-db');          // HOP_LOCAL_DB_DIR: لتشغيل الاختبارات على مجلد مؤقت
    const candidates = [
        path.join(base, 'Bots', `${name}.json`),
        path.join(base, 'Others', `${name}.json`),
    ];
    return candidates.find(fs.existsSync) || candidates[0];
}

class Database {
    constructor(p) {
        const name = path.basename(String(p)).replace(/\.json$/i, '');
        if (instances.has(name)) return instances.get(name);   // shared instance
        this.name = name;
        this.data = new Map();
        this.pending = new Map();   // key -> 'set' | 'del'
        this.timer = null;
        this.file = localFileFor(name);
        instances.set(name, this);
        // local mode: load immediately so the bot works even before init()
        if (!process.env.MONGODB_URI) this._loadLocal();
        else if (mongo) this._loadMongo().catch(e => console.error('[DB] late load failed:', e.message));
    }

    /* ---------- loading ---------- */
    _loadLocal() {
        try {
            if (fs.existsSync(this.file)) {
                const raw = JSON.parse(fs.readFileSync(this.file, 'utf8') || '{}');
                for (const [k, v] of Object.entries(raw)) this.data.set(k, v);
            }
        } catch (e) { console.error(`[DB] failed to read ${this.file}:`, e.message); }
    }
    _readLocalFile() {
        try { return fs.existsSync(this.file) ? JSON.parse(fs.readFileSync(this.file, 'utf8') || '{}') : {}; }
        catch (e) { console.error(`[DB] failed to read ${this.file}:`, e.message); return {}; }
    }
    async _loadMongo() {
        const col = mongo.db.collection(this.name);
        const docs = await col.find({}).toArray();
        for (const d of docs) this.data.set(d._id, d.v);
        // نقل تلقائي لمرة واحدة: لو الـ Collection فاضية وفيه ملف محلي بنفس الاسم → ننقله للسحابة
        if (!docs.length && process.env.AUTO_MIGRATE !== 'false') {
            const meta = mongo.db.collection('_meta'); const id = `migrated:${this.name}`;
            if (!(await meta.findOne({ _id: id }))) {
                const entries = Object.entries(this._readLocalFile());
                if (entries.length) {
                    await col.bulkWrite(entries.map(([k, v]) => ({ replaceOne: { filter: { _id: k }, replacement: { _id: k, v }, upsert: true } })), { ordered: false });
                    for (const [k, v] of entries) this.data.set(k, v);
                    await meta.replaceOne({ _id: id }, { _id: id, at: Date.now(), count: entries.length }, { upsert: true });
                    console.log(`⬆️  ${this.name}: ${entries.length} keys migrated from local file to MongoDB`);
                    // بعد التأكد إن كل المفاتيح وصلت السحابة، نمسح الملف المحلي (لإبقائه: KEEP_LOCAL=true)
                    if (process.env.KEEP_LOCAL !== 'true' && (await col.countDocuments({})) >= entries.length) {
                        try { fs.unlinkSync(this.file); console.log(`🗑️  ${this.name}: local file deleted (data is in the cloud)`); } catch (e) { console.error(`[DB] could not delete ${this.file}:`, e.message); }
                    }
                }
            }
        }
    }

    /* ---------- public API (same as st.db) ---------- */
    get(key) { return clone(this.data.get(key)); }
    has(key) { return this.data.has(key); }
    set(key, value) {
        if (!key || value === undefined) return Promise.resolve(undefined);
        this.data.set(key, clone(value));
        this._queue(key, 'set');
        return Promise.resolve(clone(value));
    }
    delete(key) {
        const had = this.data.delete(key);
        if (had) this._queue(key, 'del');
        return Promise.resolve(undefined);
    }
    push(key, value) {
        if (!key || value === undefined) return Promise.resolve(undefined);
        const cur = this.data.get(key);
        const arr = Array.isArray(cur) ? cur : [];
        if (Array.isArray(value)) arr.push(...clone(value)); else arr.push(clone(value));
        this.data.set(key, arr);
        this._queue(key, 'set');
        return Promise.resolve(clone(arr));
    }
    // extras (handy for the dashboard / migration)
    all() { return Object.fromEntries([...this.data].map(([k, v]) => [k, clone(v)])); }
    keys(prefix = '') { return [...this.data.keys()].filter(k => k.startsWith(prefix)); }

    /* ---------- background writes ---------- */
    _queue(key, op) {
        this.pending.set(key, op);
        if (!this.timer) this.timer = setTimeout(() => this.flush(), 400);
    }
    async flush() {
        clearTimeout(this.timer); this.timer = null;
        if (!this.pending.size) return;
        const batch = this.pending; this.pending = new Map();
        try {
            if (mongo) {
                const ops = [];
                for (const [k, op] of batch) {
                    if (op === 'del' || !this.data.has(k)) ops.push({ deleteOne: { filter: { _id: k } } });
                    else ops.push({ replaceOne: { filter: { _id: k }, replacement: { _id: k, v: this.data.get(k) }, upsert: true } });
                }
                await mongo.db.collection(this.name).bulkWrite(ops, { ordered: false });
            } else {
                fs.mkdirSync(path.dirname(this.file), { recursive: true });
                const tmp = this.file + '.tmp';
                fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(this.data), null, 2));
                fs.renameSync(tmp, this.file);
            }
        } catch (e) {
            console.error(`[DB] write failed for ${this.name}:`, e.message);
            for (const [k, op] of batch) if (!this.pending.has(k)) this.pending.set(k, op);   // retry later
            if (!this.timer) this.timer = setTimeout(() => this.flush(), 5000);
        }
    }
}

/**
 * Call once before client.login(). Connects to MongoDB (if configured)
 * and loads every collection that the code registered with `new Database()`.
 */
async function init() {
    if (ready) return;
    if (process.env.MONGODB_URI) {
        const { MongoClient } = require('mongodb');
        const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
        await client.connect();
        mongo = { client, db: client.db(process.env.MONGODB_DB || 'hopbot') };
        await Promise.all([...instances.values()].map(i => i._loadMongo()));
        console.log(`☁️  MongoDB connected — ${instances.size} collections loaded`);
    } else {
        console.log(`💾 MONGODB_URI not set — using local JSON files (${instances.size} databases)`);
    }
    ready = true;
}

async function flushAll() { await Promise.all([...instances.values()].map(i => i.flush())); }
async function close() { await flushAll(); if (mongo) await mongo.client.close().catch(() => {}); }

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { await close(); process.exit(0); });
process.on('beforeExit', flushAll);

module.exports = { Database, init, flushAll, close, instances };
