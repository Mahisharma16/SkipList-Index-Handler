#!/usr/bin/env bash
node - <<'NODE'
const { SkipList } = require('../src/skiplist/skiplist');
function sample(p, trials=100000) {
  const sl = new SkipList(32, p);
  const dist = {};
  for (let i = 0; i < trials; i++) {
    const l = sl.randomLevel();
    dist[l] = (dist[l] || 0) + 1;
  }
  console.log(`p=${p} trials=${trials}`);
  const keys = Object.keys(dist).map(k => Number(k)).sort((a,b)=>a-b);
  for (const k of keys) console.log(`level ${k}: ${dist[k]}`);
  console.log('---');
}
sample(0.5, 200000);
NODE
