'use strict';
/* The Sofa Games server: serves /public and relays messages between two players.
   No dependencies. Run with:  node server.js   (PORT is optional) */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = +process.env.PORT || 4173, ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const lan = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
/* Virtual adapters (VMs, VPNs) also have addresses. Ask the system which one it would use to
   reach the internet. Connecting a UDP socket only picks a route; nothing is sent. */
let best = null;
function route(done) {
  const s = require('dgram').createSocket('udp4'), end = ip => { try { s.close(); } catch { } best = ip || lan()[0] || null; done?.(); };
  s.on('error', () => end()); s.connect(53, '1.1.1.1', e => end(e ? null : s.address().address));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/info') {
    const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || ''), ip = best;
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ url: local && ip ? `http://${ip}:${PORT}/` : null }));
  }
  let file; try { file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname))); } catch { res.writeHead(400); return res.end(); }
  if (url.pathname === '/') file = path.join(ROOT, 'index.html');
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, data) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(data);
  });
});

/* ---- minimal WebSocket relay ---- */
const rooms = new Map(); // code -> {host, guest}
function frame(op, data) {
  const n = data.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10);
  if (n >= 65536) { h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, data]);
}
const say = (s, o) => { if (s && !s.destroyed) s.write(frame(1, Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)))); };

server.on('upgrade', (req, s) => {
  const url = new URL(req.url, 'http://x'), code = (url.searchParams.get('code') || '').toUpperCase(), role = url.searchParams.get('role'), sid = url.searchParams.get('sid') || '', key = req.headers['sec-websocket-key'];
  if (url.pathname !== '/ws' || !key || !/^[A-Z]{4}$/.test(code) || !['host', 'guest'].includes(role)) return s.destroy();
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  s.setNoDelay(true); s.on('error', () => { }); s.on('end', () => s.end()); // the http server keeps half-closed sockets open otherwise
  const other = role === 'host' ? 'guest' : 'host';
  if (role === 'guest' && !rooms.get(code)) { say(s, { k: '_err', m: 'Nobody is on that sofa. Check the code with your partner.' }); return s.end(); }
  if (role === 'guest' && rooms.get(code).guest && !rooms.get(code).guest.destroyed && rooms.get(code).guest.sid !== sid) { say(s, { k: '_err', m: 'That sofa already has two people on it.' }); return s.end(); }
  const room = rooms.get(code) || {}; rooms.set(code, room);
  if (role === 'host' && room.host && !room.host.destroyed && room.host.sid !== sid) { say(s, { k: '_err', m: 'That code is taken. Open another sofa.' }); return s.end(); }
  if (room[role] && !room[role].destroyed) { say(room[role], { k: '_err', m: 'This seat was opened in another window.' }); room[role].end(); }
  room[role] = s; s.alive = true; s.sid = sid;
  if (room[other]) { say(room[other], { k: '_peer', on: true }); say(s, { k: '_peer', on: true }); }
  let buf = Buffer.alloc(0), parts = [];
  s.on('data', d => {
    buf = Buffer.concat([buf, d]); s.alive = true;
    while (buf.length >= 2) {
      const fin = buf[0] & 0x80, op = buf[0] & 15, masked = buf[1] & 0x80; let n = buf[1] & 127, at = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); at = 10; }
      if (!masked || n > 300000) return s.destroy();
      if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), data = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(at + 4 + n);
      if (op === 8) return s.end(frame(8, Buffer.alloc(0)));
      if (op === 9) { s.write(frame(10, data)); continue; }
      if (op === 10) continue;
      parts.push(data); if (fin) { const m = Buffer.concat(parts); parts = []; const o = room[other]; if (o && !o.destroyed) o.write(frame(1, m)); }
    }
  });
  s.on('close', () => {
    if (room[role] !== s) return; room[role] = null; say(room[other], { k: '_peer', on: false });
    setTimeout(() => { if (!room.host && !room.guest && rooms.get(code) === room) rooms.delete(code); }, 60000).unref();
  });
});
setInterval(() => { for (const r of rooms.values()) for (const s of [r.host, r.guest]) if (s) { if (!s.alive) { s.destroy(); continue; } s.alive = false; s.write(frame(9, Buffer.alloc(0))); } }, 15000).unref();

server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? '\n  Port ' + PORT + ' is already in use. The games may already be running at http://localhost:' + PORT + '\n' : e.message); process.exit(1); });
server.listen(PORT, () => route(() => {
  console.log('\n  The Sofa Games are open.\n\n  This computer:   http://localhost:' + PORT);
  if (best) console.log('  Same Wi-Fi:      http://' + best + ':' + PORT);
  const rest = lan().filter(ip => ip !== best); if (rest.length) console.log('  If that fails:   ' + rest.map(ip => 'http://' + ip + ':' + PORT).join('\n                   '));
  console.log('\n  Keep this window open while you play.\n');
}));
setInterval(() => route(), 30000).unref();
