const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const routes = require('./routes/skiplistRoutes');
const { loadAllIntoSkiplist, skiplist } = require('./controllers/skiplistController');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(morgan('dev'));
const cors = require('cors');
const stateEmitter = require('./events/stateEmitter');

app.use((req, res, next) => {
  if (req.method === 'POST' && req.is('application/json') === false) {
    return res.status(415).json({ error: 'Content-Type must be application/json' });
  }
  next();
});

app.use('/api', routes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'internal error' });
});

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://mdhaquecs23:waleed12@cluster0.h75vlan.mongodb.net/?appName=Cluster0';
const PORT = process.env.PORT || 3000;
const PERSIST_FILE = process.env.SKIPLIST_PERSIST_FILE || path.join(__dirname, '..', 'data', 'skiplist_dump.json');

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function start() {
  let server;
  try {
    await mongoose.connect(MONGO_URI, { dbName: 'skiplist_index_handler' });
    console.log('Connected to MongoDB');

    try {
      if (fs.existsSync(PERSIST_FILE)) {
        const raw = fs.readFileSync(PERSIST_FILE, 'utf8');
        const arr = JSON.parse(raw);
        skiplist.clear();
        for (const it of arr) skiplist.insert(String(it.key), it.value);
        console.log(`Loaded skiplist from persist file (${arr.length} entries)`);
      }
    } catch (e) {
      console.warn('Failed to load skiplist persist file:', e.message);
    }

    const count = await loadAllIntoSkiplist();
    console.log(`Loaded ${count} items into skiplist index (DB authoritative)`);

    // create HTTP+WebSocket server (using 'ws')
    const http = require('http');
    const server = http.createServer(app);
    const WebSocket = require('ws');
    const wss = new WebSocket.Server({ server });

    // broadcast state via ws
    const broadcastState = () => {
      const payload = JSON.stringify({ type: 'state', data: { items: skiplist.toArray(), length: skiplist.length, maxLevel: skiplist.maxLevel, p: skiplist.p } });
      wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(payload); });
    };

    // broadcast notifications
    const broadcastNotification = (note) => {
      try{
        const payload = JSON.stringify({ type: 'notification', data: note });
        wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(payload); });
      }catch(e){}
    };

    stateEmitter.on('stateChange', broadcastState);
    stateEmitter.on('notification', broadcastNotification);

    wss.on('connection', (ws) => {
      ws.send(JSON.stringify({ type: 'state', data: { items: skiplist.toArray(), length: skiplist.length, maxLevel: skiplist.maxLevel, p: skiplist.p } }));
    });

    // Serve client build if exists
    const clientDist = path.join(__dirname, '..', 'client', 'dist');
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
    }

    server = app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));

    const shutdown = async (signal) => {
      console.log(`Received ${signal} - shutting down`);
      try {
        ensureDir(PERSIST_FILE);
        fs.writeFileSync(PERSIST_FILE, JSON.stringify(skiplist.toArray()), 'utf8');
        console.log('Skiplist persisted to', PERSIST_FILE);
      } catch (e) {
        console.error('Failed to persist skiplist:', e.message);
      }
      try {
        if (server) server.close(() => console.log('HTTP server closed'));
        await mongoose.disconnect();
        console.log('MongoDB disconnected');
      } catch (e) {
        console.error('Error during shutdown:', e.message);
      } finally {
        process.exit(0);
      }
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

  } catch (err) {
    console.error('Startup error', err);
    process.exit(1);
  }
}

start();
