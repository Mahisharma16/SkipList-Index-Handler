const { expect } = require('chai');
const { SkipList } = require('../src/skiplist/skiplist');

describe('SkipList basic operations', function() {
  it('inserts and searches values', function() {
    const sl = new SkipList(16, 0.5);
    sl.insert('a', 1);
    sl.insert('b', 2);
    const n = sl.search('a');
    expect(n).to.have.property('value', 1);
    expect(sl.length).to.equal(2);
  });

  it('updates existing key', function() {
    const sl = new SkipList(16, 0.5);
    sl.insert('x', 10);
    sl.insert('x', 20);
    const n = sl.search('x');
    expect(n.value).to.equal(20);
    expect(sl.length).to.equal(1);
  });

  it('deletes keys', function() {
    const sl = new SkipList(16, 0.5);
    sl.insert('1', 'one');
    sl.insert('2', 'two');
    const removed = sl.delete('1');
    expect(removed).to.be.true;
    expect(sl.search('1')).to.be.null;
    expect(sl.length).to.equal(1);
  });

  it('performs range queries', function() {
    const sl = new SkipList(16, 0.5);
    ['a','b','c','d','e'].forEach((k,i)=>sl.insert(k,i));
    const r = sl.range('b','d');
    expect(r.map(x=>x.key)).to.deep.equal(['b','c','d']);
  });
});
