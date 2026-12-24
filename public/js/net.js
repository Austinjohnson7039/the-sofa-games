'use strict';
/* Three ways to connect two devices, behind one small interface:
     wire.send(obj)   reliable, in order
     wire.state(obj)  latest wins, may be dropped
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
  close() { this.dead = true; this.r?.leave().catch(() => { }); }
}

/* WebRTC. The free PeerJS service only introduces the two browsers to each other by sofa code.
   After that, game data and chat travel over an encrypted direct link. There is no relay, so a few strict
   networks cannot connect. To cover those, add a TURN server of your own to ICE. */
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const PEERJS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
const PEERJS_HASH = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
const NOBODY = 'Nobody is on that sofa. Check the code with your partner.';
let peerLib = null;
const loadPeer = () => peerLib ||= PEERJS.reduce((p, src) => p.catch(() => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = src; s.integrity = PEERJS_HASH; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.append(s);
})), Promise.reject()).catch(() => { peerLib = null; throw 0; });

class PeerWire {
  constructor(code, role, sid, back) { this.patience = back ? 4 : 1; this.id = 'the-sofa-games-' + code.toLowerCase(); this.role = role; this.sid = sid; this.dead = this.here = this.met = false; this.tries = 0; this.onmsg = this.onpeer = this.onerr = () => { }; }
  fail(t) { if (this.dead) return; this.close(); this.onerr(t); }
  async open() {
    try { await loadPeer(); } catch { return this.fail('Could not load the connection library. Check your internet and try again.'); }
    if (this.dead) return;
    addEventListener('pagehide', this.bye = () => this.raw({ k: '_bye' }));
    this.tick = setInterval(() => { if (this.here && Date.now() - this.heard > 7000) this.drop(); }, 1000);
    this.start();
  }
  start() {
    if (this.dead) return; const host = this.role === 'host';
    // The token lets a reloaded page claim the same address again.
    const p = this.peer = host ? new Peer(this.id, { token: this.sid, config: ICE }) : new Peer({ token: this.sid, config: ICE });
    p.on('open', () => { this.ready = true; if (!host) this.dial(); });
    if (host) p.on('connection', c => c.on('open', () => {
      const sid = c.metadata?.sid;
      if (this.here && this.him !== sid) { c.send('0' + JSON.stringify({ k: '_err', m: 'That sofa already has two people on it.' })); setTimeout(() => c.close(), 600); return; }
      this.him = sid; this.take(c);
    }));
    p.on('disconnected', () => { if (!this.dead && this.peer === p) setTimeout(() => { if (!this.dead && this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => {
      if (this.dead || this.peer !== p) return;
      if (e.type === 'peer-unavailable') return this.again(NOBODY);
      if (e.type === 'unavailable-id') return ++this.tries > 6 ? this.fail('That code is taken. Open another sofa.') : this.restart();
      if (e.type === 'browser-incompatible') return this.fail('This browser cannot make direct connections. Try a current Chrome, Edge, Firefox or Safari.');
      if (!this.here && p.destroyed) return this.ready || this.tries < 4 ? (this.tries++, this.restart()) : this.fail('Could not reach the matchmaking service. Check your internet and try again.');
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
    this.wait = setTimeout(() => answered() ? this.wait = setTimeout(() => stop('Your two networks would not connect to each other. Try another Wi-Fi, or mobile data on one side.'), 9000) : stop(NOBODY), 6500);
  }
  /* A returning player gets a few tries, because the partner may be reloading too. Once you have met, never give up. */
  again(why) { clearTimeout(this.wait); if (!this.met && ++this.tries >= this.patience) return this.fail(why); this.wait = setTimeout(() => this.dial(), 1200); }
  take(c) {
    const old = this.c; this.c = c; this.part = ''; this.heard = Date.now(); if (old && old !== c) old.close();
    if (this.here) this.onpeer(false); this.here = this.met = true; this.tries = 0;
    c.on('data', s => {
      if (this.c !== c || typeof s !== 'string') return; this.heard = Date.now(); this.part += s.slice(1); if (s[0] === '1') { if (this.part.length > 400000) c.close(); return; }
      let m; try { m = JSON.parse(this.part); } catch { } this.part = ''; if (!m) return;
      if (m.k === '_err') this.fail(String(m.m).slice(0, 120)); else if (m.k === '_bye') this.drop(); else this.onmsg(m);
    });
    c.on('close', () => { if (this.c === c) this.drop(); });
    this.onpeer(true);
  }
  drop() { const c = this.c; this.c = null; c?.close(); if (!this.here) return; this.here = false; if (this.dead) return; this.onpeer(false); if (this.role === 'guest') this.wait = setTimeout(() => this.dial(), 1200); }
  raw(o) { const c = this.c; if (!c?.open) return; const s = JSON.stringify(o).replace(/[^\x20-\x7e]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0')); try { for (let i = 0; i < s.length; i += 4000) c.send((i + 4000 < s.length ? '1' : '0') + s.slice(i, i + 4000)); } catch { } }
  send(o) { this.raw(o); }
  state(o) { if ((this.c?.dataChannel?.bufferedAmount ?? 0) < 20000) this.raw(o); }
  close() { this.raw({ k: '_bye' }); this.dead = true; clearInterval(this.tick); clearTimeout(this.wait); if (this.bye) removeEventListener('pagehide', this.bye); const p = this.peer; setTimeout(() => p?.destroy(), 300); }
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
    if (window.RTCPeerConnection) { this.kind = 'peer'; changed(); }
  },
  make(code, role, sid, back) { return this.kind === 'room' ? new RoomWire(this.room, code, role) : this.kind === 'peer' ? new PeerWire(code, role, sid, back) : new WsWire(code, role, sid); },
  announce(code, name) { if (this.kind === 'room') this.room.presence({ sofa: code || null, nm: code ? name : null }).catch(() => { }); }
};
