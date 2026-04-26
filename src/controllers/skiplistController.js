const Item = require('../models/itemModel');
const { SkipList } = require('../skiplist/skiplist');
const os = require('os');
const stateEmitter = require('../events/stateEmitter');

// Single in-memory skiplist used as index layer
const skiplist = new SkipList(32, 0.5);

// Load helper to sync DB -> skiplist on startup
async function loadAllIntoSkiplist() {
  const docs = await Item.find({}).lean().exec();
  skiplist.clear();
  for (const d of docs) {
    skiplist.insert(String(d.key), d.value);
  }
  // notify after initial load
  try { require('../events/stateEmitter').emit('stateChange'); } catch (e) {}
  return docs.length;
}

// POST /insert
async function insert(req, res, next) {
  try {
    const { key, value } = req.body;
    if (!key) return res.status(400).json({ error: 'key required' });
    const doc = await Item.findOneAndUpdate(
      { key: String(key) },
      { key: String(key), value },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
    skiplist.insert(String(doc.key), doc.value);
    // notify listeners (e.g., WebSocket)
    stateEmitter.emit('stateChange');
    stateEmitter.emit('notification', { type: 'insert', message: `Inserted key ${doc.key}` });
    return res.status(200).json({ ok: true, item: doc });
  } catch (err) {
    next(err);
  }
}

// GET /search/:key
async function search(req, res, next) {
  try {
    const key = String(req.params.key);
    const node = skiplist.search(key);
    if (node) return res.status(200).json({ found: true, item: { key: node.key, value: node.value } });
    const doc = await Item.findOne({ key }).lean().exec();
    if (doc) return res.status(200).json({ found: true, item: doc });
    return res.status(404).json({ found: false });
  } catch (err) {
    next(err);
  }
}

// DELETE /delete/:key
async function remove(req, res, next) {
  try {
    const key = String(req.params.key);
    const dbRes = await Item.findOneAndDelete({ key }).lean().exec();
    const removed = skiplist.delete(key);
    stateEmitter.emit('stateChange');
    stateEmitter.emit('notification', { type: 'delete', message: `Deleted key ${key}` });
    return res.status(200).json({ ok: true, removedFromDb: !!dbRes, removedFromIndex: removed });
  } catch (err) {
    next(err);
  }
}

// GET /range?min=&max=
async function rangeQuery(req, res, next) {
  try {
    const min = req.query.min !== undefined ? String(req.query.min) : '';
    const max = req.query.max !== undefined ? String(req.query.max) : String('\uffff');
    const results = skiplist.range(min, max);
    return res.status(200).json({ count: results.length, items: results });
  } catch (err) {
    next(err);
  }
}

// GET /state - return skiplist array for visualization
async function state(req, res, next) {
  try {
    return res.status(200).json({ items: skiplist.toArray(), length: skiplist.length, maxLevel: skiplist.maxLevel, p: skiplist.p });
  } catch (err) {
    next(err);
  }
}

// POST /config { p, maxLevel } - reconfigure skiplist
async function config(req, res, next) {
  try {
    const { p, maxLevel } = req.body;
    if (p !== undefined && (p <= 0 || p >= 1)) return res.status(400).json({ error: 'p must be between 0 and 1' });
    if (maxLevel !== undefined && (!Number.isInteger(maxLevel) || maxLevel <= 0)) return res.status(400).json({ error: 'maxLevel must be positive integer' });
    skiplist.reconfigure({ p: p !== undefined ? p : skiplist.p, maxLevel: maxLevel !== undefined ? maxLevel : skiplist.maxLevel });
    stateEmitter.emit('stateChange');
    stateEmitter.emit('notification', { type: 'config', message: `Reconfigured skiplist p=${skiplist.p} maxLevel=${skiplist.maxLevel}` });
    return res.status(200).json({ ok: true, maxLevel: skiplist.maxLevel, p: skiplist.p });
  } catch (err) {
    next(err);
  }
}

// GET /memory - return memory usage stats
async function memory(req, res, next) {
  try {
    const mem = process.memoryUsage();
    const osMem = {
      total: os.totalmem(),
      free: os.freemem()
    };
    return res.status(200).json({ process: mem, os: osMem });
  } catch (err) {
    next(err);
  }
}

// POST /benchmark { queries, sampleSize }
async function benchmark(req, res, next) {
  try {
    const N = req.body.sampleSize || 1000;
    const Q = req.body.queries || 1000;
    // ensure we have array of items
    const items = skiplist.toArray();
    const keys = items.length ? items.map(i=>i.key) : [];
    // If DB empty, create sample data in-memory
    if (keys.length === 0) {
      for (let i = 0; i < N; i++) {
        const k = String(i);
        skiplist.insert(k, { i });
        keys.push(k);
      }
    }
    // create array for binary search (sorted)
    const arr = keys.map(k => ({ key: k, value: null }));

    const queries = new Array(Q).fill(0).map(() => keys[Math.floor(Math.random() * keys.length)]);

    const now = () => Number(process.hrtime.bigint());

    // Benchmark skiplist
    const t0 = now();
    for (const q of queries) skiplist.search(q);
    const t1 = now();

    // Benchmark binary search (array linear scan) - worst
    const t2 = now();
    for (const q of queries) arr.find(x => x.key === q);
    const t3 = now();

    // Benchmark MongoDB indexed lookup
    const t4 = now();
    let mongodb_ms = null;
    try {
      // only benchmark MongoDB if connected
      const mongoose = require('mongoose');
      if (mongoose.connection && mongoose.connection.readyState === 1) {
        for (const q of queries) {
          // eslint-disable-next-line no-await-in-loop
          await Item.findOne({ key: q }).lean().exec();
        }
        const t5 = now();
        mongodb_ms = (t5 - t4) / 1e6;
      }
    } catch (e) {
      mongodb_ms = null;
    }

    return res.status(200).json({
      skiplist_ms: (t1 - t0) / 1e6,
      array_ms: (t3 - t2) / 1e6,
      mongodb_ms,
      queries: Q
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { insert, search, remove, rangeQuery, loadAllIntoSkiplist, skiplist, state, config, memory, benchmark };

module.exports = { insert, search, remove, rangeQuery, loadAllIntoSkiplist, skiplist };

