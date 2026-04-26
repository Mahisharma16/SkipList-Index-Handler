// Skiplist implementation
// Time complexities:
// Search: Average O(log n), Worst O(n)
// Insert: Average O(log n), Worst O(n)
// Delete: Average O(log n), Worst O(n)

class SkipNode {
  constructor(key = null, value = null, level = 0) {
    this.key = key;
    this.value = value;
    // forward[i] points to next node at level i
    this.forward = new Array(level + 1).fill(null);
  }

  // Reconfigure probability and/or maxLevel. Rebuilds internal header and reinserts all elements.
  reconfigure({ maxLevel = this.maxLevel, p = this.p } = {}) {
    const items = this.toArray();
    this.maxLevel = maxLevel;
    this.p = p;
    this.clear();
    this.header = new SkipNode(null, null, this.maxLevel);
    for (const it of items) this.insert(it.key, it.value);
  }
}

class SkipList {
  constructor(maxLevel = 16, p = 0.5) {
    this.maxLevel = maxLevel;
    this.p = p; // probability for level increase
    this.level = 0; // current highest level
    this.header = new SkipNode(null, null, maxLevel);
    this.length = 0;
  }

  // Generates random level for a new node.
  // Expected level is O(1/(1-p)).
  randomLevel() {
    let lvl = 0;
    while (Math.random() < this.p && lvl < this.maxLevel) {
      lvl++;
    }
    return lvl;
  }

  // Search for a key. Returns node or null.
  // Average O(log n)
  search(key) {
    let x = this.header;
    for (let i = this.level; i >= 0; i--) {
      while (x.forward[i] && x.forward[i].key < key) {
        x = x.forward[i];
      }
    }
    x = x.forward[0];
    if (x && x.key === key) return x;
    return null;
  }

  // Insert or update a (key, value)
  // Average O(log n)
  insert(key, value) {
    const update = new Array(this.maxLevel + 1);
    let x = this.header;
    for (let i = this.level; i >= 0; i--) {
      while (x.forward[i] && x.forward[i].key < key) {
        x = x.forward[i];
      }
      update[i] = x;
    }
    x = x.forward[0];
    if (x && x.key === key) {
      x.value = value; // update
      return x;
    } else {
      const lvl = this.randomLevel();
      if (lvl > this.level) {
        for (let i = this.level + 1; i <= lvl; i++) update[i] = this.header;
        this.level = lvl;
      }
      const newNode = new SkipNode(key, value, lvl);
      for (let i = 0; i <= lvl; i++) {
        newNode.forward[i] = update[i].forward[i];
        update[i].forward[i] = newNode;
      }
      this.length++;
      return newNode;
    }
  }

  // Delete a key. Returns true if deleted.
  // Average O(log n)
  delete(key) {
    const update = new Array(this.maxLevel + 1);
    let x = this.header;
    for (let i = this.level; i >= 0; i--) {
      while (x.forward[i] && x.forward[i].key < key) x = x.forward[i];
      update[i] = x;
    }
    x = x.forward[0];
    if (!x || x.key !== key) return false;
    for (let i = 0; i <= this.level; i++) {
      if (update[i].forward[i] !== x) break;
      update[i].forward[i] = x.forward[i];
    }
    while (this.level > 0 && !this.header.forward[this.level]) this.level--;
    this.length--;
    return true;
  }

  // Range query: return array of {key, value} where min<=key<=max
  // Complexity: O(log n + k) where k is results
  range(min, max) {
    const res = [];
    let x = this.header;
    for (let i = this.level; i >= 0; i--) {
      while (x.forward[i] && x.forward[i].key < min) x = x.forward[i];
    }
    x = x.forward[0];
    while (x && x.key <= max) {
      if (x.key >= min) res.push({ key: x.key, value: x.value });
      x = x.forward[0];
    }
    return res;
  }

  // Utility: clear list
  clear() {
    this.header = new SkipNode(null, null, this.maxLevel);
    this.level = 0;
    this.length = 0;
  }

  // For debugging: convert to array
  toArray() {
    const arr = [];
    let x = this.header.forward[0];
    while (x) {
      arr.push({ key: x.key, value: x.value, level: x.forward.length - 1 });
      x = x.forward[0];
    }
    return arr;
  }
}

module.exports = { SkipList, SkipNode };
