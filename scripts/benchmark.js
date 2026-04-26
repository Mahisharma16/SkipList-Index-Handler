const { SkipList } = require('../src/skiplist/skiplist');

function now() {
  return Number(process.hrtime.bigint());
}

function bench() {
  const N = 50000;
  const keys = [];
  for (let i = 0; i < N; i++) keys.push(String(i));

  const arr = keys.map((k) => ({ key: k, value: k }));

  const sl = new SkipList(32, 0.5);
  for (let i = 0; i < N; i++) sl.insert(keys[i], keys[i]);

  const Q = 20000;
  const queries = new Array(Q).fill(0).map(() => String(Math.floor(Math.random() * N)));

  const t0 = now();
  for (const q of queries) {
    arr.find((x) => x.key === q);
  }
  const t1 = now();

  const t2 = now();
  for (const q of queries) {
    sl.search(q);
  }
  const t3 = now();

  console.log('Items:', N);
  console.log('Queries:', Q);
  console.log('Linear search total ms:', (t1 - t0) / 1e6);
  console.log('Skiplist search total ms:', (t3 - t2) / 1e6);
  console.log('Skiplist length:', sl.length);
}

bench();
