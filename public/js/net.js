'use strict';
/* Three ways to connect two devices, behind one small interface:
     wire.send(obj)   reliable, in order
     wire.state(obj)  latest wins, may be dropped
     wire.voice(v)    a slice of sound, may be dropped
     wire.onmsg(obj), wire.onpeer(isHere), wire.onerr(text)
   RoomWire runs inside a published Claude artifact. WsWire talks to server.js.
   PeerWire links two browsers directly, for static hosts such as GitHub Pages. */

const newCode = () => Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.random() * 20 | 0]).join('');

class WsWire {
  constructor(code, role, sid) { this.code = code; this.role = role; this.dead = false; this.sid = sid; this.onmsg = this.onpeer = this.onerr = () => { }; }
  open() {
    if (this.dead) return;
    const w = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws?code=' + this.code + '&role=' + this.role + '&sid=' + this.sid);
    w.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.k === '_peer') this.onpeer(m.on); else if (m.k === '_err') { this.dead = true; this.onerr(m.m); } else this.onmsg(m);
    };
    w.onclose = () => { if (this.dead) return; this.onpeer(false); setTimeout(() => this.open(), 1200); };
  }
  send(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  state(o) { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 20000) this.ws.send(JSON.stringify(o)); }
  voice(v) { this.state({ k: 'voc', v: [v] }); }
  close() { this.dead = true; this.ws?.close(); }
}

/* Everyone who can open the page may set "presence", so everything travels there:
   a small acknowledged queue (q, a) for messages and one slot (s) for live state. */
class RoomWire {
  constructor(room, code, role) { this.room = room; this.code = code; this.role = role; this.onmsg = this.onpeer = this.onerr = () => { }; this.sid = Math.random().toString(36).slice(2, 10); this.reset(''); }
  reset(to) { this.to = to; this.seq = 0; this.got = 0; this.out = []; this.part = ''; this.lastS = null; }
  async open() {
    try { this.r = await this.room.join('sofa-' + this.code.toLowerCase()); } catch { this.onerr('Could not reach the live room. Check that you are signed in and try again.'); return; }
    if (this.dead) { this.r.leave(); return; }
    this.r.presence({ role: this.role, sid: this.sid, to: '', q: [], a: 0, s: null });
    this.r.onPeers(ch => this.look(ch.peers), () => { this.onpeer(false); this.onerr('The live room closed. Reload the page to reconnect.'); });
    if (this.role === 'guest') setTimeout(() => { if (!this.to && !this.dead) this.onerr('Nobody is on that sofa yet. Check the code, or ask your partner to open one.'); }, 7000);
  }
  look(peers) {
    const want = this.role === 'host' ? 'guest' : 'host', all = peers.filter(p => !p.sameTab && p.presence?.role === want && p.presence.sid);
    let him = all.find(p => p.presence.sid === this.to);
    if (!him && all.length) {
      him = all.sort((a, b) => b.updatedAt - a.updatedAt)[0]; this.reset(him.presence.sid);
      this.r.presence({ to: this.to, q: [], a: 0, s: null }); this.here = false;
    }
    if (!him) { if (this.here) { this.here = false; this.to = ''; this.onpeer(false); } return; }
    const m = him.presence; if (m.to !== this.sid) return;
    if (!this.here) { this.here = true; this.onpeer(true); }
    const before = this.out.length; this.out = this.out.filter(x => x[0] > (m.a | 0));
    let news = false;
    for (const [n, more, s] of Array.isArray(m.q) ? m.q : []) if (n === this.got + 1) {
      this.got = n; news = true; this.part += s;
      if (!more) { let o = null; try { o = JSON.parse(this.part); } catch { } this.part = ''; if (o) this.onmsg(o); }
    }
    if (news || before !== this.out.length) this.flush();
    if (m.s && m.s !== this.lastS) { this.lastS = m.s; this.onmsg(m.s); }
  }
  flush() { let size = 0; const q = []; for (const x of this.out) { size += x[2].length * 1.3 + 12; if (size > 1300 && q.length) break; q.push(x); } this.r?.presence({ q, a: this.got }).catch(() => { }); }
  send(o) { if (!this.to) return; const s = Array.from(JSON.stringify(o)); for (let i = 0; i < s.length; i += 500) this.out.push([++this.seq, i + 500 < s.length ? 1 : 0, s.slice(i, i + 500).join('')]); this.flush(); }
  state(o) { if (this.here) this.r.presence({ s: o }).catch(() => { }); }
  voice() { }
  close() { this.dead = true; this.r?.leave().catch(() => { }); }
}

/* WebRTC. The free PeerJS service only introduces the two browsers to each other by sofa code.
   After that, game data and chat travel over an encrypted direct link. If no direct link opens within
   a few seconds, the backup route below takes over. */
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const PEERJS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
const PEERJS_HASH = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
const NOBODY = 'Nobody is on that sofa. Check the code with your partner.';
let peerLib = null;
const loadPeer = () => peerLib ||= PEERJS.reduce((p, src) => p.catch(() => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = src; s.integrity = PEERJS_HASH; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.append(s);
})), Promise.reject()).catch(() => { peerLib = null; throw 0; });

/* The backup route. Some networks (mobile data, hotels, strict routers) refuse direct links. Then both browsers meet on a
   free public MQTT message service instead, over an ordinary secure connection. The service only carries scrambled bytes:
   the two pages agree on a fresh key between themselves (ECDH) and encrypt everything with it (AES-GCM). */
const POSTS = [['wss://broker.hivemq.com:8884/mqtt', 80], ['wss://broker.emqx.io:8084/mqtt', 130]]; // address, and the least time between two parcels
const utf = s => new TextEncoder().encode(s), glue = (...l) => { const o = new Uint8Array(l.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of l) { o.set(a, i); i += a.length; } return o; };
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), dice = n => crypto.getRandomValues(new Uint8Array(n)), mq = s => { const b = utf(s); return glue([b.length >> 8, b.length & 255], b); };

/* Just enough MQTT to subscribe and publish. */
class Post {
  constructor([url, gap]) { this.url = url; this.gap = gap; this.subs = new Map(); this.up = this.dead = false; this.lag = 1000; this.n = 0; this.open(); this.tick = setInterval(() => this.beat(), 25000); document.addEventListener('visibilitychange', this.vis = () => { if (!document.hidden) this.beat(3000); }); }
  open() {
    if (this.dead) return; let buf = new Uint8Array(0), w; const again = () => { if (this.w !== w || this.dead) return; this.up = false; this.w = null; setTimeout(() => this.open(), this.lag); this.lag = Math.min(20000, this.lag * 2); };
    try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer'; this.quit = again;
    w.onopen = () => this.put(0x10, mq('MQTT'), [4, 2, 0, 120], mq('s' + hex(dice(10)))); w.onclose = again;
    w.onmessage = e => {
      if (this.w !== w) return; clearTimeout(this.late); buf = glue(buf, new Uint8Array(e.data));
      for (; ;) {
        let n = 0, i = 1, more = true; for (; more && i < buf.length && i < 5; i++) { n += (buf[i] & 127) << 7 * (i - 1); more = buf[i] > 127; } if (more || buf.length < i + n) return;
        const type = buf[0] >> 4, b = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (type === 2) { if (b[1]) { w.close(); return; } this.up = true; this.lag = 1000; for (const t of this.subs.keys()) this.ask(t); }
        if (type === 3) { const l = b[0] << 8 | b[1]; this.subs.get(new TextDecoder().decode(b.subarray(2, 2 + l)))?.(b.slice(2 + l)); }
      }
    };
  }
  put(type, ...l) { if (this.w?.readyState !== 1) return; const b = glue(...l), h = [type]; let n = b.length; do { h.push(n % 128 | (n > 127 ? 128 : 0)); n = n >> 7; } while (n); this.w.send(glue(h, b)); }
  ask(t) { const n = this.n = this.n % 60000 + 1; this.put(0x82, [n >> 8, n & 255], mq(t), [0]); }
  sub(t, f) { this.subs.set(t, f); if (this.up) this.ask(t); }
  unsub(t) { if (this.subs.delete(t) && this.up) { const n = this.n = this.n % 60000 + 1; this.put(0xA2, [n >> 8, n & 255], mq(t)); } }
  pub(t, b) { if (this.up) this.put(0x30, mq(t), b); }
  /* Phones drop sockets without a word while the page is away, so check for a reply. */
  beat(ms = 9000) { if (!this.up) return; this.put(0xC0); clearTimeout(this.late); this.late = setTimeout(() => { const w = this.w; this.quit(); w?.close(); }, ms); }
  close() { this.dead = true; clearInterval(this.tick); clearTimeout(this.late); document.removeEventListener('visibilitychange', this.vis); this.w?.close(); }
}

/* Looks like a PeerJS connection to PeerWire. The free services limit how many messages a second they pass on, so everything
   leaves in parcels, at most one per "gap". A parcel holds what we have received so far, any messages the other side has not
   confirmed yet (a lost parcel heals with the next one), slices of voice and the newest live state. */
class RelayLink {
  constructor(post, k) { this.post = post; this.k = k; this.gap = post.gap; this.relay = this.open = true; this.f = { data: [], close: [], open: [], voice: [] }; this.vq = []; this.seq = this.got = this.ctr = this.last = this.at = 0; this.rtt = 400; this.out = new Map(); this.hold = new Map(); post.sub(k.into, b => this.hear(b)); this.tick = setInterval(() => { if (this.out.size) this.go(); }, 200); }
  on(e, f) { this.f[e].push(f); }
  say(e, x) { for (const f of [...this.f[e]]) f(x); }
  send(s) { this.out.set(++this.seq, { s, at: 0, last: 0 }); this.go(); }
  state(s) { this.next = s; this.go(); }
  voice(v) { this.vq.push(v); if (this.vq.length > 25) this.vq.shift(); this.go(); }
  go() { const w = this.gap - (Date.now() - this.at); if (w <= 0) this.parcel(); else this.pT ||= setTimeout(() => { this.pT = 0; if (Date.now() - this.at >= this.gap - 5) this.parcel(); }, w); }
  async parcel() {
    if (!this.open) return; const now = Date.now(), late = Math.max(350, Math.min(3000, this.rtt * 2 + 120)), q = []; let size = 0, w = 0;
    for (const [n, m] of this.out) { if (++w > 60 || size > 12000) break; if (m.at && now - m.last < late && size + m.s.length > 1200) continue; size += m.s.length; m.at ||= now; m.last = now; q.push([n, m.s]); }
    const free = (this.post.w?.bufferedAmount || 0) < 20000, s = free && this.next || '', v = free ? this.vq : []; if (!q.length && !s && !v.length && !this.owe) return; this.next = ''; this.vq = []; this.owe = false; this.at = now;
    const iv = new Uint8Array(12); new DataView(iv.buffer).setUint32(8, ++this.ctr);
    const b = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.k.tx, utf(JSON.stringify(v.length ? [this.got, this.seq, q, v] : [this.got, this.seq, q]) + '\n' + s)); this.post.pub(this.k.out, glue(iv.subarray(8), new Uint8Array(b)));
  }
  async hear(b) {
    if (b.length < 20) return; const iv = glue(new Uint8Array(8), b.subarray(0, 4)), i = new DataView(iv.buffer).getUint32(8); let s, h; try { s = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, this.k.rx, b.subarray(4))); h = JSON.parse(s.slice(0, s.indexOf('\n'))); } catch { return; }
    if (!this.open) return; const [ack, seq, q, v] = h; s = s.slice(s.indexOf('\n') + 1); if (!this.met) { this.met = true; this.say('open'); }
    for (const [n, m] of this.out) { if (n > ack) break; this.rtt += (Math.min(3000, Date.now() - m.at) - this.rtt) * .1; this.out.delete(n); }
    for (const [n, x] of q) if (n > this.got && n < this.got + 400) this.hold.set(n, x);
    while (this.hold.has(this.got + 1)) { const m = this.hold.get(++this.got); this.hold.delete(this.got); this.say('data', m); }
    // State only counts once every message sent before it has arrived.
    if (s && i > this.last && seq <= this.got) { this.last = i; this.say('data', '0' + s); }
    if (v) this.say('voice', v);
    if (q.length) this.owe = true; if (q.length || this.out.size) this.go();
  }
  close() { if (!this.open) return; this.open = false; clearInterval(this.tick); clearTimeout(this.pT); this.post.unsub(this.k.into); this.say('close'); }
}

/* Finds the partner on the message service by sofa code and hands over a finished RelayLink. */
class Relay {
  constructor(code, role, meet) { this.code = code.toUpperCase(); this.host = role === 'host'; this.meet = meet; this.posts = []; this.known = new Map(); this.can = !!(window.crypto?.subtle && window.WebSocket); }
  get up() { return this.posts.some(p => p.up); }
  keys() { return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']).then(async k => ({ k: k.privateKey, pub: new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)) })); }
  async wake() {
    if (!this.can || this.awake || this.dead) return; this.awake = true;
    this.base ||= 'sofa-games/1/' + hex(new Uint8Array(await crypto.subtle.digest('SHA-256', utf('the-sofa-games-' + this.code)))).slice(0, 24); if (this.host) this.me ||= await this.keys();
    if (!this.awake || this.posts.length) return; this.posts = POSTS.map(u => new Post(u)); if (this.host) for (const p of this.posts) p.sub(this.base, b => this.knock(p, b));
  }
  rest() { this.awake = false; this.hush(); for (const p of this.posts) p.close(); this.posts = []; this.known.clear(); }
  end() { this.dead = true; this.rest(); }
  async agree(me, pub) {
    const their = await crypto.subtle.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, false, []), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: their }, me.k, 256);
    const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: utf(this.base + this.code), info: utf('sofa') }, await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits']), 768));
    const key = i => crypto.subtle.importKey('raw', b.slice(i, i + 32), 'AES-GCM', false, ['encrypt', 'decrypt']), top = i => 'sofa-games/1/' + hex(b.subarray(i, i + 16)), h = this.host ? 0 : 1;
    return { tx: await key(h * 32), rx: await key(32 - h * 32), out: top(64 + h * 16), into: top(80 - h * 16) };
  }
  /* Host: someone gave our code. Answer, then wait for them to prove they hold the key. */
  async knock(p, b) {
    if (b[0] !== 1 || b.length !== 82) return; const id = hex(b.subarray(1, 17)), yo = () => p.pub(this.base + '/' + id, glue([2], this.me.pub)); if (this.known.has(id)) return this.known.get(id) && yo();
    if (this.known.size > 40) return; this.known.set(id, null); setTimeout(() => this.known.delete(id), 30000);
    try {
      const c = new RelayLink(p, await this.agree(this.me, b.slice(17))); let in_ = false; this.known.set(id, c); setTimeout(() => { if (!in_) c.close(); }, 12000);
      c.on('data', s => { if (in_) return; let m; try { m = JSON.parse(s.slice(1)); } catch { } if (m?.k === '_join') { in_ = true; this.meet(c, String(m.sid)); } }); yo();
    } catch { }
  }
  /* Guest: keep knocking until the host answers. */
  async ask(sid) {
    if (!this.can || this.asking || this.dead) return; const my = this.asking = {}; this.since ||= Date.now(); await this.wake(); const me = await this.keys(), id = dice(16), t = this.base + '/' + hex(id); if (this.asking !== my) return; let n = 0, heard = false;
    const go = () => { n++; this.posts.forEach((p, i) => { if (!heard && (!i || n > 8) && (n < 40 || n % 6 === 0)) p.pub(this.base, glue([1], id, me.pub)); }); }; my.stop = () => { clearInterval(my.i); for (const p of this.posts) p.unsub(t); };
    for (const p of this.posts) p.sub(t, async b => {
      if (heard || b[0] !== 2 || b.length !== 66) return; heard = true; let c;
      try { c = new RelayLink(p, await this.agree(me, b.slice(1))); } catch { heard = false; return; } if (this.asking !== my) return c.close();
      const late = setTimeout(() => { c.close(); if (this.asking === my) { this.hush(); this.ask(sid); } }, 7000);
      c.on('open', () => { clearTimeout(late); if (this.asking !== my) return c.close(); this.hush(); this.meet(c); }); c.send('0' + JSON.stringify({ k: '_join', sid }));
    });
    my.i = setInterval(go, 500); go();
  }
  hush() { this.asking?.stop?.(); this.asking = null; this.since = 0; }
}

class PeerWire {
  constructor(code, role, sid, back) { this.patience = back ? 4 : 1; this.id = 'the-sofa-games-' + code.toLowerCase(); this.role = role; this.sid = sid; this.dead = this.here = this.met = false; this.tries = 0; this.onmsg = this.onpeer = this.onerr = () => { }; this.relay = new Relay(code, role, (c, sid) => this.role === 'host' ? this.seat(c, sid) : this.viaRelay(c)); }
  fail(t) { if (this.dead) return; this.close(); this.onerr(t); }
  async open() {
    addEventListener('pagehide', this.bye = () => this.raw({ k: '_bye' }));
    this.tick = setInterval(() => { if (this.here && Date.now() - this.heard > 7000) this.drop(); }, 1000);
    if (navigator.onLine === false && this.patience === 1) return setTimeout(() => this.fail('There is no internet connection. Same-sofa events still work.'));
    if (this.role === 'host') this.relay.wake(); else this.backup(4500);
    try { await loadPeer(); } catch { return this.lost('Could not load the connection library. Check your internet and try again.'); }
    this.start();
  }
  get slow() { return !!this.c?.relay; }
  /* Guest: if there is still no link after a while, knock on the backup route too. Whichever opens first wins. */
  backup(ms) { clearTimeout(this.bt); if (this.role === 'guest') this.bt = setTimeout(() => { if (!this.here && !this.dead) this.relay.ask(this.sid); }, ms); }
  viaRelay(c) { if (this.dead || this.here) return c.close(); clearTimeout(this.wait); const t = this.trial; this.trial = null; t?.close(); this.take(c); }
  seat(c, sid) {
    if (this.here && this.him !== sid) { c.send('0' + JSON.stringify({ k: '_err', m: 'That sofa already has two people on it.' })); setTimeout(() => c.close(), 1500); return; }
    this.him = sid; this.take(c);
  }
  /* The usual way in is gone. Give the backup route a moment before giving up. */
  lost(why, ms = 9000) { if (this.dead || this.here) return; if (!this.relay.can) return this.fail(why); this.backup(0); clearTimeout(this.wait); this.wait = setTimeout(() => { if (!this.here && !this.met && !(this.role === 'host' && this.relay.up)) this.fail(why); }, Math.max(0, ms - (this.relay.since ? Date.now() - this.relay.since : 0))); }
  start() {
    if (this.dead) return; const host = this.role === 'host';
    // The token lets a reloaded page claim the same address again.
    const p = this.peer = host ? new Peer(this.id, { token: this.sid, config: ICE }) : new Peer({ token: this.sid, config: ICE });
    p.on('open', () => { this.ready = true; if (!host) this.dial(); });
    if (host) p.on('connection', c => c.on('open', () => this.seat(c, c.metadata?.sid)));
    p.on('disconnected', () => { if (!this.dead && this.peer === p) setTimeout(() => { if (!this.dead && this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => {
      if (this.dead || this.peer !== p) return;
      if (e.type === 'peer-unavailable') return this.again(NOBODY);
      if (e.type === 'unavailable-id') return ++this.tries > 6 ? this.fail('That code is taken. Open another sofa.') : this.restart();
      if (e.type === 'browser-incompatible') return this.lost('This browser cannot make direct connections. Try a current Chrome, Edge, Firefox or Safari.');
      if (!this.here && p.destroyed) return this.ready || this.tries < 4 ? (this.tries++, this.restart()) : this.lost('Could not reach the matchmaking service. Check your internet and try again.');
    });
  }
  restart() { const p = this.peer; this.peer = null; p?.destroy(); setTimeout(() => this.start(), 1500); }
  dial() {
    if (this.dead || this.here || !this.peer || this.peer.destroyed) return; clearTimeout(this.wait);
    if (this.peer.disconnected) { this.wait = setTimeout(() => this.dial(), 1500); return; }
    const c = this.peer.connect(this.id, { serialization: 'raw', reliable: true, metadata: { sid: this.sid } }); this.trial = c; if (!c) return this.again('Could not connect. Try again.');
    c.on('open', () => { clearTimeout(this.wait); if (this.trial === c) this.take(c); });
    // No answer at all means nobody is there. An answer but no link means a network is in the way.
    const answered = () => !!c.peerConnection?.remoteDescription, stop = why => { if (this.trial === c && !this.here) { this.trial = null; c.close(); this.again(why); } };
    this.wait = setTimeout(() => answered() ? this.wait = setTimeout(() => stop('Your two networks refused a direct link and the backup route did not answer. Try another Wi-Fi, or mobile data on one side.'), 9000) : stop(NOBODY), 6500);
  }
  /* A returning player gets a few tries, because the partner may be reloading too. Once you have met, never give up. */
  again(why) { clearTimeout(this.wait); if (!this.met && ++this.tries >= this.patience) return this.lost(why, 4000); this.wait = setTimeout(() => this.dial(), 1200); }
  take(c) {
    const old = this.c; this.c = c; this.part = ''; this.heard = Date.now(); if (old && old !== c) old.close();
    if (this.here) this.onpeer(false); this.here = this.met = true; this.tries = 0; clearTimeout(this.bt); if (!c.relay) this.relay.rest();
    c.on('data', s => {
      if (this.c !== c || typeof s !== 'string') return; this.heard = Date.now(); this.part += s.slice(1); if (s[0] === '1') { if (this.part.length > 400000) c.close(); return; }
      let m; try { m = JSON.parse(this.part); } catch { } this.part = ''; if (!m) return;
      if (m.k === '_err') this.fail(String(m.m).slice(0, 120)); else if (m.k === '_bye') this.drop(); else this.onmsg(m);
    });
    if (c.relay) c.on('voice', v => { if (this.c === c) this.onmsg({ k: 'voc', v }); });
    c.on('close', () => { if (this.c === c) this.drop(); });
    this.onpeer(true);
  }
  drop() { const c = this.c; this.c = null; c?.close(); if (!this.here) return; this.here = false; if (this.dead) return; this.relay.wake(); this.onpeer(false); if (this.role === 'guest') { this.backup(c?.relay ? 500 : 4500); this.wait = setTimeout(() => this.dial(), 1200); } }
  raw(o) { const c = this.c; if (!c?.open) return; const s = JSON.stringify(o).replace(/[^\x20-\x7e]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0')); try { for (let i = 0; i < s.length; i += 4000) c.send((i + 4000 < s.length ? '1' : '0') + s.slice(i, i + 4000)); } catch { } }
  send(o) { this.raw(o); }
  state(o) { if (this.c?.relay) return this.c.state(JSON.stringify(o)); if ((this.c?.dataChannel?.bufferedAmount ?? 0) < 20000) this.raw(o); }
  voice(v) { if (this.c?.relay) this.c.voice(v); else this.state({ k: 'voc', v: [v] }); }
  close() { this.raw({ k: '_bye' }); this.dead = true; clearInterval(this.tick); clearTimeout(this.wait); clearTimeout(this.bt); const c = this.c; setTimeout(() => { if (c?.relay) c.close(); this.relay.end(); }, 600); if (this.bye) removeEventListener('pagehide', this.bye); const p = this.peer; setTimeout(() => p?.destroy(), 300); }
}

const Net = {
  room: null, kind: 'none', info: null, sofas: [],
  async probe(changed) {
    if (window.claude?.use) {
      this.kind = 'wait'; changed();
      const r = await window.claude.use('room').catch(() => null);
      if (!r) { this.kind = 'none'; changed(); return; }
      this.room = r; this.kind = 'room'; changed();
      r.onPeers(ch => {
        const s = ch.peers.filter(p => !p.sameTab && typeof p.presence?.sofa === 'string').map(p => ({ code: p.presence.sofa.slice(0, 4), name: String(p.presence.nm || 'Someone').slice(0, 14) }));
        if (JSON.stringify(s) !== JSON.stringify(this.sofas)) { this.sofas = s; changed(); }
      }, () => { this.kind = 'none'; changed(); });
      return;
    }
    if (!location.protocol.startsWith('http')) return;
    try { const r = await fetch('info'); if (r.ok) { this.info = await r.json(); this.kind = 'ws'; changed(); return; } } catch { }
    if (window.RTCPeerConnection || window.crypto?.subtle) { this.kind = 'peer'; changed(); }
  },
  make(code, role, sid, back) { return this.kind === 'room' ? new RoomWire(this.room, code, role) : this.kind === 'peer' ? new PeerWire(code, role, sid, back) : new WsWire(code, role, sid); },
  announce(code, name) { if (this.kind === 'room') this.room.presence({ sofa: code || null, nm: code ? name : null }).catch(() => { }); }
};
