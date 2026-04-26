const { spawn } = require('child_process');
const path = require('path');
const WebSocket = require('ws');
const fetch = require('node-fetch');
const { expect } = require('chai');
const { MongoMemoryServer } = require('mongodb-memory-server');

describe('Integration: WebSocket and benchmark (with in-memory MongoDB)', function() {
  this.timeout(40000);
  let proc;
  const cwd = path.join(__dirname, '..');
  const PORT = 4002;
  let mongoServer;

  before(async function() {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    // start server with real MongoDB URI
    proc = spawn('node', ['src/server.js'], { cwd, env: Object.assign({}, process.env, { MONGO_URI: uri, PORT: String(PORT) }) });
    await new Promise((resolve, reject)=>{
      const to = setTimeout(()=>reject(new Error('server start timeout')), 20000)
      proc.stdout.on('data', (d)=>{
        const s = d.toString();
        if (s.includes('Server listening on port')) { clearTimeout(to); resolve() }
      });
      proc.stderr.on('data',(d)=>{});
    });
  });

  after(async ()=>{
    if (proc) proc.kill();
    if (mongoServer) await mongoServer.stop();
  });

  it('receives initial state over WebSocket and reacts to insert', (done)=>{
    const ws = new WebSocket(`ws://localhost:${PORT}`);
    let gotState = false;
    ws.on('message', (data)=>{
      const msg = JSON.parse(data);
      if (msg.type === 'state' && !gotState) {
        gotState = true;
        // now insert an item
        fetch(`http://localhost:${PORT}/api/insert`, { method:'POST', body: JSON.stringify({ key: 'test123', value: { test: true } }), headers: { 'Content-Type': 'application/json' } })
          .then(()=>{})
          .catch(()=>{});
      }
      if (msg.type === 'notification' && msg.data && msg.data.type === 'insert') {
        ws.close();
        return done();
      }
    });
  });

  it('benchmark endpoint returns metrics', async ()=>{
    const res = await fetch(`http://localhost:${PORT}/api/benchmark`, { method:'POST', body: JSON.stringify({ sampleSize:100, queries:50 }), headers: { 'Content-Type': 'application/json' } });
    const json = await res.json();
    expect(json).to.have.property('skiplist_ms');
    expect(json).to.have.property('array_ms');
    // mongodb_ms should be a number when using in-memory server
    expect(json.mongodb_ms).to.be.a('number');
  });
});
