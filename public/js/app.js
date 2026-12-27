'use strict';
/* The shell: lobby, online play, input, the game loop, results, chat. */

const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem('sofa.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('sofa.' + k, JSON.stringify(v)); } catch { } } };
const STAKES = ['Loser makes breakfast in bed', 'Winner controls the thermostat for a week', 'Winner picks the next film, no vetoes', 'Loser does the washing-up until Sunday', 'Loser gives a ten-minute foot rub', 'Loser writes a four-line poem about the winner', 'Winner picks the next takeaway', 'Loser takes the bins out for two weeks', 'Loser performs a victory song for the winner', 'Winner gets the good side of the sofa for a month'];
const EMO = ['😂', '😘', '🔥', '😱', '👏', '❤️', '😈', '🥲', '🙄', '🤯', '💪', '🐌', '🧦', '🛋️', '🏆', '🫠', '🤝', '🎉', '👀', '🥱', '🍿', '😤', '🙈', '💋'];

const App = {
  mode: 'local', me: 0, wire: null, on: false, code: '', err: '', S: null, G: null, cd: 0, blobs: [null, null], loc: {}, dq: [], rtt: 90, shake: 0, mute: false, passed: '', filter: 'all', face: null, joining: false,
  meta: { scr: 'lobby', gid: null, n: 0, seed: 1, first: 0, ready: [0, 0], names: LS.get('names', ['Tomato', 'Cobalt']), looks: LS.get('looks', [{ s: 0, f: 0 }, { s: 1, f: 1 }]), wins: [0, 0], stars: 0, night: null, res: null }
};
const isHost = () => App.mode !== 'guest', mine = p => App.mode === 'local' || p === App.me, online = () => App.mode === 'host' || App.mode === 'guest';
const nm = p => App.meta.names[p] || ['Tomato', 'Cobalt'][p];
const app = $('#app'), play = $('#play');

/* ================= shared state: the host decides, the guest asks ================= */
function act(a, x) { if (App.mode === 'guest') App.wire.send({ k: 'act', a, x }); else apply(a, App.me, x); }
function apply(a, p, x) {
  const m = App.meta;
  switch (a) {
    case 'pick': if (!byId(x) || m.scr === 'play') return; m.gid = x; m.scr = 'intro'; m.ready = [0, 0]; break;
    case 'ready': if (m.scr !== 'intro') return; m.ready[App.mode === 'local' ? x : p] = 1; if (m.ready[0] && m.ready[1]) return launch(); break;
    case 'lobby': m.night = null; m.scr = 'lobby'; m.res = null; break;
    case 'again': if (m.scr === 'result' && !m.night) { m.scr = 'intro'; m.ready = [0, 0]; } break;
    case 'random': { const l = GAMES.filter(g => g.id !== m.gid); m.gid = l[Math.random() * l.length | 0].id; m.scr = 'intro'; m.ready = [0, 0]; break; }
    case 'night': {
      const by = c => { const l = GAMES.filter(g => g.cat === c); return l[Math.random() * l.length | 0].id; };
      m.night = { list: [by('arcade'), by('mind'), by('olympic'), by('together'), by('words'), by('luck')], i: 0, won: [], stake: String(x || STAKES[0]).slice(0, 90) };
      m.gid = m.night.list[0]; m.scr = 'intro'; m.ready = [0, 0]; break;
    }
    case 'next': if (!m.night || m.scr !== 'result') return; m.night.i++; if (m.night.i >= m.night.list.length) m.scr = 'final'; else { m.gid = m.night.list[m.night.i]; m.scr = 'intro'; m.ready = [0, 0]; } break;
    case 'name': m.names[p] = String(x).slice(0, 14); LS.set('names', App.mode === 'local' ? m.names : [m.names[0], LS.get('names', [])[1] || 'Cobalt']); push(true); return;
    case 'look': m.looks[p] = { s: x.s % 6, f: x.f % 4 }; push(true); return;
    default: return;
  }
  push(); render();
}
/* This tab remembers its seat, because phones reload pages whenever they like. */
const Seat = {
  save() { if (!App.wire || App.mode === 'local' && !App.joining) return; try { sessionStorage.setItem('sofa.seat', JSON.stringify({ t: Date.now(), code: App.code, role: App.mode === 'host' ? 'host' : 'guest', sid: App.sid, meta: App.mode === 'host' ? App.meta : null })); } catch { } },
  clear() { try { sessionStorage.removeItem('sofa.seat'); } catch { } },
  load() { try { const s = JSON.parse(sessionStorage.getItem('sofa.seat')); return s && Date.now() - s.t < 36e5 && /^[A-Z]{4}$/.test(s.code) ? s : null; } catch { return null; } }
};
function push(soft) { Seat.save(); if (App.mode === 'host' && App.wire) App.wire.send({ k: 'meta', m: App.meta, soft: !!soft }); if (soft) paintNames(); }
function launch() { const m = App.meta; m.n++; m.seed = Math.random() * 2 ** 31 | 0; m.first ^= 1; m.scr = 'play'; m.res = null; push(); begin(); render(); }

/* ================= a round of one game ================= */
function begin() {
  const m = App.meta, G = App.G = byId(m.gid);
  App.S = { seed: m.seed, first: m.first, p: [{}, {}], over: null }; if (App.mode === 'solo') App.S.solo = 1; App.blobs = [null, null]; App.loc = {}; App.dq = []; App.passed = ''; App.mute = false; Bits.list = []; held.clear();
  G.init(App.S); alone(App.S); App.cd = G.lay === 'panel' ? 0 : 3.3; App.endT = 0; App.lastSent = ''; buildPlay();
}
/* Playing apart, the empty seat mirrors yours, so an event that waits for both players never waits. */
const alone = S => { if (S.solo) S.p[1 - App.me] = S.p[App.me]; };
function finish(S, r) { if (!isHost() || S.over) return; S.over = r; App.endT = App.G.hold ?? 1.5; }
function conclude() {
  if (App.S.solo) return Apart.done(App.S);
  const m = App.meta, r = App.S.over, g = App.G; m.res = { ...r, gid: g.id };
  if (g.kind === 'co') m.stars += r.stars; else if (r.win >= 0) m.wins[r.win]++;
  if (m.night) m.night.won.push(g.kind === 'co' ? 2 : r.win);
  m.scr = 'result'; push(); render();
}
const winner = (a, b) => a === b ? -1 : a > b ? 0 : 1;

/* Effects run on the device that decides them, then get echoed to the partner. */
function fx(n, o = {}) { if (App.mute) return; doFx(n, o); if (App.mode === 'host' && App.on && App.G.auth !== 'own') App.wire.send({ k: 'fx', n, o }); }
/* For 'own' games: something the referee (the host) decided, so both sides should see it. */
function shout(n, o = {}) { doFx(n, o); if (App.mode === 'host' && App.on) App.wire.send({ k: 'fx', n, o }); }
function doFx(n, o) {
  if (n === 'bits') Bits.add(o.x, o.y, o.c || C.sun, o.n || 14, o.p, o.v); else if (n === 'say') Bits.say(o.x, o.y, o.t, o.c, o.p, o.z);
  else if (n === 'shake') { App.shake = CALM ? 0 : o.v || 8; navigator.vibrate?.(30); } else if (SFX[n]) SFX[n]();
}

/* ================= input ================= */
const held = new Set();
const KEYS = { KeyA: [0, 'left'], KeyD: [0, 'right'], KeyW: [0, 'up'], KeyS: [0, 'down'], Space: [0, 'act'], KeyF: [0, 'act'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], Enter: [1, 'act'], Slash: [1, 'act'], KeyL: [1, 'act'] };
const mapKey = (ctl, b) => ctl === 'act' ? 'act' : ctl === 'lr' ? (b === 'left' || b === 'right' ? b : 'act') : ctl === 'two' ? (b === 'left' || b === 'right' ? b : null) : ctl === 'axis' ? (b === 'act' ? null : b === 'left' || b === 'up' ? 'neg' : 'pos') : b;
const seen = b => flipped() ? FLIP[b] || b : b;
function press(p, b, dn, x) {
  const S = App.S, G = App.G; if (!S || S.over || App.meta.scr !== 'play' || App.cd > 0 || !mine(p)) return;
  const id = p + b; if (dn) { if (held.has(id)) return; held.add(id); } else { if (!held.has(id)) return; held.delete(id); }
  if (x === undefined && G.sample) x = G.sample(S, p);
  if (G.auth === 'own' || App.mode === 'local') return G.input(S, p, b, dn, x);
  if (App.mode === 'guest') return App.wire.send({ k: 'in', b, d: dn ? 1 : 0, x, n: App.meta.n });
  // The host waits one round trip so both players feel the same delay.
  if (G.live) App.dq.push({ at: performance.now() + clamp(App.rtt, 0, 140), f: () => App.S === S && !S.over && G.input(S, p, b, dn, x) }); else G.input(S, p, b, dn, x);
}
/* Panels and pointers send one-shot actions. */
function tell(p, b, x) { held.delete(p + b); press(p, b, true, x ?? null); held.delete(p + b); }
/* A game can bring its own keys, such as the six numbers in Hand Cricket. */
const keyOf = e => { const own = App.meta.scr === 'play' && App.G?.keymap, k = (own || KEYS)[e.code]; return k && [App.mode === 'local' ? k[0] : App.me, own ? k[1] : seen(mapKey(App.G?.ctl, k[1])), k[0]]; };
addEventListener('keydown', e => {
  Snd.wake(); if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = keyOf(e); if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
  const scr = App.meta.scr;
  if (scr === 'intro' && !e.repeat && e.target.tagName !== 'BUTTON') { act('ready', App.mode === 'local' ? k[2] : 0); return; }
  if (scr !== 'play' || !App.G || !App.G.ctl) return; if (App.G.lay === 'panel' && e.target.tagName === 'BUTTON') return; e.preventDefault(); if (e.repeat) return;
  if (k[1]) press(k[0], k[1], true);
});
addEventListener('keyup', e => { const k = keyOf(e); if (k?.[1] && App.G && App.meta.scr === 'play') press(k[0], k[1], false); });
addEventListener('blur', () => { for (const id of [...held]) press(+id[0], id.slice(1), false); });
addEventListener('pointerdown', () => Snd.wake(), true);

/* ================= building the play screen ================= */
let panes = [], viewKey = '', padKey = ['', ''];
/* A game with flip:1 shows the online guest the board from their own end. */
const flipped = () => App.mode === 'guest' && !!App.G?.flip;
const isFace = () => App.mode === 'local' && (App.face ?? (innerHeight > innerWidth && innerWidth < 820));
function buildPlay() {
  const G = App.G; play.innerHTML = ''; play.style.background = ''; panes = []; viewKey = ''; padKey = ['', '']; $('#bFace').hidden = App.mode !== 'local' || G.lay === 'panel';
  play.className = G.lay + (isFace() ? ' face' : '') + (App.mode === 'local' ? '' : ' solo');
  if (G.lay === 'panel') { play.innerHTML = '<div id="panel"></div>'; return; }
  const mk = (p, host, small) => { const d = document.createElement('div'); d.className = small ? 'pip' : 'cv'; const cv = document.createElement('canvas'); d.append(cv); host.append(d); const o = { cv, p, small }; panes.push(o); if (!small) wirePointer(o); };
  const pad = (p, host) => { const d = document.createElement('div'); d.className = 'pads ' + (G.padCls || ''); d.dataset.p = p; host.append(d); };
  if (G.lay === 'arena') { mk(null, play); for (const p of [0, 1]) if (mine(p)) pad(p, play); }
  else { for (const p of App.mode === 'local' ? [0, 1] : [App.me]) { const h = document.createElement('div'); h.className = 'half'; h.dataset.p = p; play.append(h); mk(p, h); pad(p, h); } if (online()) mk(1 - App.me, play, true); }
}
function wirePointer(o) {
  const at = e => { const r = o.cv.getBoundingClientRect(), v = o.v; let x = e.clientX - r.left, y = e.clientY - r.top; if (o.p === 1 && isFace()) { x = r.width - x; y = r.height - y; } if (!v) return [0, 0]; x = (x - v.ox) / v.k; y = (y - v.oy) / v.k; return flipped() ? [App.G.vw - x, App.G.vh - y] : [x, y]; };
  const down = new Map();
  o.cv.addEventListener('pointerdown', e => {
    const G = App.G, S = App.S; if (!S) return; const [x, y] = at(e); try { o.cv.setPointerCapture(e.pointerId); } catch { }
    let p = o.p; if (p == null) { if (online()) p = App.me; else if (G.who) p = G.who(x, y); else if (S.turn != null) p = S.turn; else { const r = o.cv.getBoundingClientRect(); p = isFace() ? +(e.clientY < r.top + r.height / 2) : +(e.clientX > r.left + r.width / 2); } }
    if (G.point) { G.point(S, p, x, y, 'down'); down.set(e.pointerId, [p, 0]); } else if (G.ctl === 'act') { press(p, 'act', true); down.set(e.pointerId, [p, 1]); }
  });
  o.cv.addEventListener('pointermove', e => { const d = down.get(e.pointerId); if (d && !d[1] && App.S) { const [x, y] = at(e); App.G.point(App.S, d[0], x, y, 'move'); } });
  for (const ev of ['pointerup', 'pointercancel']) o.cv.addEventListener(ev, e => { const d = down.get(e.pointerId); down.delete(e.pointerId); if (!d || !App.S) return; if (d[1]) press(d[0], 'act', false); else { const [x, y] = at(e); App.G.point(App.S, d[0], x, y, 'up'); } });
}
const HINT = { act: ['S or space', '↓ or enter'], lr: ['A D, then S', '← →, then ↓'], two: ['A and D', '← and →'], axis: ['W A S D', 'arrow keys'], lrud: ['W A S D, space', 'arrows, enter'] };
const defaultPads = G => ({ act: [['act', 'Tap']], lr: [['left', '◀'], ['act', 'Go', 1], ['right', '▶']], two: [['left', '◀'], ['right', '▶']] }[G.ctl] || []);
const FLIP = { left: 'right', right: 'left', neg: 'pos', pos: 'neg', up: 'down', down: 'up' };
const MOUSE = matchMedia('(hover:hover)').matches;
function pads() {
  const { S, G } = App; if (G.lay === 'panel') return;
  for (const d of $$('.pads', play)) {
    const p = +d.dataset.p, l = G.pads ? G.pads(S, p) : defaultPads(G), key = JSON.stringify(l);
    d.classList.toggle('off', S.turn != null && S.turn !== p); if (key === padKey[p]) continue; padKey[p] = key; d.innerHTML = '';
    // Face to face on a shared board, player 2 sees it upside down, so their left is the board's right.
    const turned = p === 1 && G.lay === 'arena' && isFace() && !G.asis;
    l.forEach(([k, t, big]) => {
      const b = turned ? FLIP[k] || k : k;
      const e = document.createElement('button'); e.type = 'button'; e.tabIndex = -1; e.className = big ? 'big' : ''; e.innerHTML = esc(t) + (MOUSE && (big || l.length === 1) ? '<small>' + (App.mode === 'local' ? HINT[G.ctl][p] : 'arrows, WASD or space') + '</small>' : MOUSE && G.tip ? '<small>' + G.tip(p, k) + '</small>' : '');
      e.addEventListener('pointerdown', ev => { ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch { } e.classList.add('dn'); press(p, b, true); });
      for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { e.classList.remove('dn'); press(p, b, false); });
      e.addEventListener('contextmenu', ev => ev.preventDefault()); d.append(e);
    });
  }
}

/* ---- panels: word and secret games built from HTML ---- */
function panel() {
  const { S, G } = App, el = $('#panel'); if (!el) return;
  const need = G.need ? G.need(S) : [], open = G.open?.(S); let key, make;
  if (need.length) {
    if (online()) {
      if (need.includes(App.me)) { key = 'me' + G.key(S); make = () => G.priv(S, App.me, el, (b, x) => tell(App.me, b, x)); }
      else { key = 'wait' + G.key(S); make = () => { el.innerHTML = `<h2>Waiting for ${esc(nm(1 - App.me))}</h2><p>${G.waitLine || 'They are still deciding. Send an emoji to hurry them along.'}</p>`; }; }
    } else {
      const p = need[0], tag = p + G.key(S);
      if (!open && App.passed !== tag) {
        key = 'pass' + tag; make = () => { play.style.background = PC[p]; el.innerHTML = `<h2 style="color:#fff">Pass the screen to ${esc(nm(p))}</h2><p style="color:#fff">${esc(nm(1 - p))}, look away. This part is secret.</p><button class="btn soft" type="button">I am ${esc(nm(p))}</button>`; $('button', el).onclick = () => { App.passed = tag; SFX.pop(); }; };
      } else { key = 'do' + tag; make = () => G.priv(S, p, el, (b, x) => tell(p, b, x)); }
    }
  } else { key = 'pub' + G.key(S); make = () => G.pub(S, el, (b, x, p) => tell(p ?? (online() ? App.me : 0), b, x)); }
  if (key !== viewKey) { viewKey = key; play.style.background = G.bg; el.innerHTML = ''; play.scrollTop = 0; make(); }
  G.refresh?.(S, el);
}

/* ================= loop ================= */
let last = performance.now(), acc = 0, netT = 0;
function step(dt) {
  const { S, G } = App; if (App.meta.scr !== 'play' || !S) return;
  if (App.cd > 0) { const a = Math.ceil(App.cd - .3); App.cd -= dt; const b = Math.ceil(App.cd - .3); if (a !== b) b > 0 ? SFX.tick() : SFX.go(); return; }
  if (online() && !App.on) return;
  if (S.over) { if (isHost() && App.endT > 0) { App.endT -= dt; if (App.endT <= 0) conclude(); } return; }
  if (G.auth === 'own') { for (const p of [0, 1]) if (mine(p)) G.step(S, p, dt); alone(S); if (isHost()) G.tick(S, dt); }
  else { App.mute = App.mode === 'guest'; G.tick(S, dt); App.mute = false; }
}
function pump(now) {
  const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; acc += dt;
  while (acc >= 1 / 60) { acc -= 1 / 60; step(1 / 60); Bits.step(1 / 60); App.shake *= .88; }
  while (App.dq.length && App.dq[0].at <= now) App.dq.shift().f();
  if (App.wire && App.on && now - netT > 50) { netT = now; sync(now); }
}
function frame(now) {
  requestAnimationFrame(frame); pump(now);
  Voice.tick();
  if (App.meta.scr === 'play' && App.S) { if (App.G.lay === 'panel') panel(); else { drawAll(); pads(); } hud(); } else drawStage(now / 1000);
}
requestAnimationFrame(frame);
/* Browsers freeze animation in hidden tabs. A worker clock keeps the game alive for the other player. */
const tock = () => { if (document.hidden && online()) pump(performance.now()); };
try { new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)']))).onmessage = tock; } catch { setInterval(tock, 50); }

const round = (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;
let pingT = 0;
function sync(now) {
  if (now - pingT > 1000) { pingT = now; App.wire.send({ k: 'ping', t: Math.round(now) }); }
  const { S, G, meta } = App; if (meta.scr !== 'play' || !S) return;
  let d;
  if (App.mode === 'host') { d = { ...S }; for (const k of G.fixed || []) delete d[k]; if (G.auth === 'own') d.p = [S.p[0], 0]; if (G.pack) G.pack(d); }
  else { if (G.auth !== 'own') return; d = { p: [0, S.p[1]] }; }
  const s = JSON.stringify(d, round); if (s === App.lastSent && now - (App.sentAt || 0) < 900) return;
  App.lastSent = s; App.sentAt = now; App.wire.state({ k: 's', n: meta.n, d: JSON.parse(s) });
}
function absorb(m) {
  const { S, G, meta } = App; if (!S || m.n !== meta.n || meta.scr !== 'play') return; const d = JSON.parse(JSON.stringify(m.d));
  if (App.mode === 'host') { if (G.auth === 'own' && d.p?.[1]) { G.heard?.(S, 1, d.p[1]); S.p[1] = d.p[1]; } return; }
  if (G.unpack) G.unpack(d);
  if (G.auth === 'own') { const own = S.p[1]; if (d.p[0]) G.heard?.(S, 0, d.p[0]); Object.assign(S, d); S.p = [d.p[0], own]; } else Object.assign(S, d);
}

/* ================= drawing ================= */
function fit(cv) { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return [c, w, h]; }
function drawAll() {
  const { S, G } = App;
  for (const o of panes) {
    const [c, w, h] = fit(o.cv); if (!w || !h) continue; c.fillStyle = G.bg; c.fillRect(0, 0, w, h);
    const k = Math.min(w / G.vw, h / G.vh), ox = (w - G.vw * k) / 2, oy = (h - G.vh * k) / 2; o.v = { k, ox, oy };
    c.save(); c.translate(ox + (App.shake > .5 ? (Math.random() - .5) * App.shake : 0), oy); c.scale(k, k);
    const v = { L: -ox / k, T: -oy / k, R: G.vw + ox / k, B: G.vh + oy / k, p: o.p, t: performance.now() / 1000, small: o.small, turned: flipped() };
    c.save(); if (v.turned) { c.translate(G.vw, G.vh); c.rotate(Math.PI); } G.draw(c, S, v); if (!o.small) Bits.draw(c, o.p, v.turned); c.restore();
    if (App.cd > 0 && !o.small) { const n = Math.ceil(App.cd - .3); txt(c, n > 0 ? n : 'Go!', G.vw / 2, G.vh / 2, 130, C.ink, { out: C.pap }); }
    if (online() && !App.on && !o.small) { box(c, v.L, G.vh / 2 - 40, v.R - v.L, 80, 0, C.ink); txt(c, nm(1 - App.me) + ' dropped out. Waiting for them.', G.vw / 2, G.vh / 2, 20, C.pap); }
    c.restore();
  }
}
let hudKey = '';
function hud() {
  const { S, G } = App, h = G.hud(S), t = S.turn, k = JSON.stringify([h, t, App.meta.names]); if (k === hudKey) return; hudKey = k;
  const chip = p => G.kind === 'co' || !mine(p) && !online() ? '' : `<div class="chip c${p} ${t === p ? 'turn' : ''}"><span>${esc(nm(p))}</span><b>${esc(h[p])}</b></div>`;
  $('#hud').innerHTML = chip(0) + `<div class="mid">${esc(h[2] || '')}</div>` + chip(1);
}

/* The sofa scene used in the lobby and on result screens. */
const stripes = (c, x, y, r, cols, by) => cols.forEach((k, i) => circ(c, x, y, r - i * by, k));
function drawStage(t) {
  const m = App.meta;
  for (const cv of $$('canvas[data-scene]')) {
    const [c, w, h] = fit(cv), kind = cv.dataset.scene; c.clearRect(0, 0, w, h);
    if (kind === 'lobby') {
      const s = Math.min(w * .9, h * .98, 760), fy = h * .9, cy = fy - s * .26;
      stripes(c, w / 2, fy - s * .1, s * .86, [C.deep, C.sun, C.pink, C.sun, C.tom, C.sun], s * .062); c.fillStyle = C.rose; c.fillRect(0, fy, w, h - fy); oval(c, w / 2, fy + 6, s * .56, h * .03, '#C9506B');
      sofa(c, w / 2, cy, s, 0, C.mint, C.teal);
      for (const p of [0, 1]) {
        const x = w / 2 + (p ? 1 : -1) * s * .175, r = s * .1, hop = CALM ? 0 : Math.abs(Math.sin(t * 2.1 + p * 1.3)) * r * .14, y = cy - s * .075 - hop;
        if (p === 1 - App.me && online() && !App.on) { c.setLineDash([8, 8]); circ(c, x, y, r, null, C.ink, 4); c.setLineDash([]); txt(c, '?', x, y, r * 1.1, C.ink); }
        else cushion(c, x, y, r, p, { mood: ((t + p * 4) % 9) < 1.4 ? 'joy' : 'ok', lx: p ? -1 : 1, rot: CALM ? 0 : Math.sin(t * 1.4 + p * 2) * .05, sq: hop ? 0 : .03 });
      }
    } else {
      const r = m.res || {}, co = byId(r.gid)?.kind === 'co' && kind !== 'final'; let win = r.win; if (kind === 'final') win = winner(...nightScore());
      const s = Math.min(w * .5, h * .62), fy = h * .92;
      stripes(c, w / 2, fy, h * .9, [C.sun, C.pap, C.pink, C.sun], h * .1);
      const up = p => co || win < 0 || win === p;
      for (const p of [0, 1]) {
        const x = w / 2 + (p ? 1 : -1) * s * .52, big = up(p), hgt = kind === 'final' ? (big ? h * .22 : h * .1) : h * .07;
        box(c, x - s * .36, fy - hgt, s * .72, hgt + 60, 10, C.ink); if (kind === 'final') txt(c, big ? (win < 0 ? '=' : '1') : '2', x, fy - hgt * .5, hgt * .6, '#fff');
        const j = big && !CALM ? Math.abs(Math.sin(t * 5 + p)) * s * .16 : 0, sad = !big || (co && !r.stars); cushion(c, x, fy - hgt - s * .23 - (sad ? -s * .04 : j), s * .23, p, { mood: sad ? (r.wait ? 'sleep' : 'sad') : 'joy', sq: sad ? .14 : -.03, rot: big ? Math.sin(t * 5 + p) * .12 : (p ? .16 : -.16) });
      }
      if (co) for (let i = 0; i < 3; i++) { c.save(); c.translate(w / 2 + (i - 1) * h * .2, h * .13 + (i === 1 ? -h * .03 : 0)); cushionPath(c, 2, h * .075); c.fillStyle = i < r.stars ? C.sun : '#2a153322'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(); c.restore(); }
      if (!CALM && (!co || r.stars > 0)) for (let i = 0; i < 46; i++) { const a = (i * 97.3) % 1000 / 1000, y = ((t * (.12 + a * .16) + a * 3) % 1.1) * h; c.save(); c.translate(((i * 61.7) % 100) / 100 * w + Math.sin(t * 2 + i) * 12, y); c.rotate(t * 3 + i); c.fillStyle = [C.tom, C.cob, C.sun, C.mint, C.pink][i % 5]; c.fillRect(-4, -7, 8, 14); c.restore(); }
    }
  }
}

/* ================= screens ================= */
const nightScore = () => { const w = App.meta.night?.won || []; return [w.filter(x => x === 0).length, w.filter(x => x === 1).length]; };
let lobbyKey = '';
function render() {
  const m = App.meta, s = m.scr; play.hidden = s !== 'play'; app.hidden = s === 'play'; $('#bHome').hidden = s === 'lobby'; $('#bChat').hidden = !App.on; Voice.show(); Install.guard(); if (s !== 'play') $('#bFace').hidden = true;
  if (s !== 'play') { hudKey = ''; $('#hud').innerHTML = s === 'lobby' ? `<span class="mark">The Sofa Games</span>${m.wins[0] + m.wins[1] ? `<div class="chip c0"><b>${m.wins[0]}</b></div><div class="chip c1"><b>${m.wins[1]}</b></div>` : ''}` : m.night ? tally() : ''; }
  if (s === 'lobby') return lobby(); lobbyKey = ''; if (s === 'intro') intro(); if (s === 'result') result(); if (s === 'final') final(); if (s === 'dare') Apart.dare(); if (s === 'verdict') Apart.verdict();
}
const tally = () => { const n = App.meta.night; return `<div class="tally">${n.list.map((id, i) => { const w = n.won[i]; return `<i class="${w === 0 ? 't0' : w === 1 ? 't1' : w === 2 ? 't2' : ''}" title="${esc(byId(id).name)}">${w == null ? i + 1 : w === 2 ? '★' : w < 0 ? '=' : esc(nm(w)[0].toUpperCase())}</i>`; }).join('')}</div>`; };
const tile = g => `<button class="tile seam" type="button" data-g="${g.id}" style="background:${CATS[g.cat][1]}">${g.isNew ? '<i class="nu">New</i>' : ''}<svg viewBox="0 0 120 90" aria-hidden="true">${g.art}</svg><b>${g.name}</b><span>${g.line}</span><em>${CATS[g.cat][0]}, ${g.mins} min</em></button>`;

function lobby() {
  const k = JSON.stringify([App.mode, App.on, App.wire?.slow, App.code, App.err, Net.kind, Net.info, Net.sofas, App.filter, App.joining, App.want, Apart.key()]); if (k === lobbyKey) return paintNames(); const top = lobbyKey ? app.scrollTop : 0, code = $('#jc')?.value || '', paste = $('#ac')?.value || ''; lobbyKey = k;
  const lock = p => online() && p !== App.me ? 'disabled' : '', want = App.want || online();
  app.innerHTML = `
  <div class="hero"><canvas data-scene="lobby"></canvas><h1>The Sofa Games</h1><p class="sub">${GAMES.length} ridiculous events for exactly two people</p></div>
  <div class="who">${[0, 1].map(p => `<div><input id="name${p}" class="n${p}" maxlength="14" autocomplete="off" aria-label="Name of player ${p + 1}" ${lock(p)}>${lock(p) ? '' : `<div class="sw"><button type="button" data-look="${p}s">Shape</button><button type="button" data-look="${p}f">Fabric</button></div>`}</div>`).join('')}</div>
  <section class="band mode"><div class="seg"><button class="seam" type="button" data-m="local" aria-pressed="${!want}"><b>Same sofa</b><span>Two people, one screen. Lay a phone flat between you, or share a keyboard.</span></button><button class="seam" type="button" data-m="online" aria-pressed="${!!want}"><b>Different sofas</b><span>Two screens, anywhere. ${Net.kind === 'room' ? 'Chat' : 'Voice, chat'} and reactions included.</span></button></div>${want ? linkUp() : ''}</section>${Apart.html()}${Install.later ? '' : Install.html()}
  <section class="band night"><h2>Play a medal night</h2><p>Six events: one arcade, one mind, one Olympic, one together, one words, one luck. Whoever wins the most collects the stake.</p><div class="row"><label for="stake">What is at stake<input id="stake" list="stakes" maxlength="90" autocomplete="off"><datalist id="stakes">${STAKES.map(s => `<option value="${s}">`).join('')}</datalist></label><button class="btn soft" type="button" id="shuf">Another stake</button><button class="btn sun" type="button" id="goNight">Start the night</button></div></section>
  <section class="band"><h2>Or pick one event</h2><div class="chips"><button type="button" data-f="all" aria-pressed="${App.filter === 'all'}">All ${GAMES.length}</button><button type="button" data-f="new" aria-pressed="${App.filter === 'new'}">New</button>${Object.entries(CATS).map(([k, v]) => `<button type="button" data-f="${k}" aria-pressed="${App.filter === k}">${v[0]}</button>`).join('')}</div><div class="grid">${GAMES.filter(g => App.filter === 'all' || (App.filter === 'new' ? g.isNew : g.cat === App.filter)).map(tile).join('')}</div></section>${Install.later ? Install.html() : ''}`;
  app.scrollTop = top; Install.paint(); paintNames(); $('#stake').value = App.stake ||= STAKES[Math.random() * STAKES.length | 0]; if ($('#jc')) $('#jc').value = code; if ($('#ac') && Apart.err) $('#ac').value = paste;
  for (const p of [0, 1]) $('#name' + p).oninput = e => App.mode === 'guest' ? (act('name', e.target.value), LS.set('names', [e.target.value.slice(0, 14), LS.get('names', [])[1] || 'Cobalt'])) : apply('name', p, e.target.value);
}
function linkUp() {
  if (App.on) return `<div class="link-up"><div><h3>You are connected to <span data-him></span></h3><p>Either of you can pick the next event. Delay is evened out so neither side gets a head start.</p>${App.wire?.slow ? '<p class="via">Your networks blocked a direct link, so you are on the backup route. Fast events and voices may arrive a little late.</p>' : ''}</div><div>${Voice.can ? '<button class="btn" type="button" id="vOn"></button> ' : ''}<button class="link" type="button" id="bye">Leave this sofa</button></div></div>`;
  if (Net.kind === 'wait') return '<div class="link-up"><p>Connecting to the live room.</p></div>';
  if (Net.kind === 'none') return `<div class="link-up"><p><b>Online play is not reachable from here.</b> ${window.claude ? 'Both of you need to be signed in to Claude, and this page has to be shared with your partner by invitation.' : 'Start the game with "node server.js" and open the address it prints.'} Same-sofa play works without a connection.</p></div>`;
  const link = Net.info?.url || (Net.kind === 'ws' ? location.origin + '/' : Net.kind === 'peer' ? location.origin + location.pathname : '');
  if (App.mode === 'host') return `<div class="link-up"><div><h3>Your sofa code</h3><div class="code">${App.code}</div></div><div><h3>Now ask your partner to</h3><p>${link ? `open <span class="url">${esc(link)}#${App.code}</span> on their device.${Net.info?.url ? ' That address works on the same Wi-Fi.' : ''}` : 'open this same page, choose Different sofas, and sit down on yours. Invite them first with the Share button at the top.'}</p>${link ? '<button class="link" type="button" id="copy">Copy the link</button>' : ''}<button class="link" type="button" id="bye">Cancel</button></div></div>`;
  return `<div class="link-up"><div><h3>Start a sofa</h3><p>You get a four-letter code to give your partner.</p><p style="margin-top:10px"><button class="btn p0" type="button" id="open">Open a sofa</button></p></div><div><h3>Join your partner</h3>${Net.sofas.map(s => `<p style="margin-bottom:8px"><button class="btn p1" type="button" data-sofa="${esc(s.code)}">Sit with ${esc(s.name)}</button></p>`).join('')}<form class="join" id="jf"><input id="jc" maxlength="4" autocomplete="off" placeholder="CODE" aria-label="Sofa code"><button class="btn" type="submit" ${App.joining ? 'disabled' : ''}>${App.joining ? 'Joining' : 'Join'}</button></form>${App.err ? `<p class="err" role="alert">${esc(App.err)}</p>` : ''}</div></div>`;
}
function paintNames() { for (const p of [0, 1]) { const i = $('#name' + p); if (i && document.activeElement !== i) i.value = nm(p); } const h = $('[data-him]'); if (h) h.textContent = nm(1 - App.me); $('#chTitle').textContent = 'Chat with ' + nm(1 - App.me); Voice.show(); }

const CTLTXT = { act: 'the big button', lr: 'the arrows and the button', two: 'the two buttons', axis: 'the two buttons', lrud: 'the picture' };
function intro() {
  const m = App.meta, g = byId(m.gid), local = App.mode === 'local';
  const kb = g.ctl && !(g.keys === 'local' && !local) ? `<div class="keys">${[0, 1].filter(mine).map(p => `<div class="k${p}"><b>${esc(nm(p))}</b>${MOUSE ? (local ? (g.hint || HINT[g.ctl])[p] : g.hint ? g.hint[2] || 'Arrows or WASD' : 'Arrows, WASD or space') + ', or ' : 'Use '}${g.touch || CTLTXT[g.ctl]}</div>`).join('')}</div>` : '';
  app.innerHTML = `<div class="card"><div class="art" style="background:${CATS[g.cat][1]}"><svg viewBox="0 0 120 90" aria-hidden="true">${g.art}</svg></div><div class="say"><h2>${g.name}</h2><p><b>${g.line}</b></p><ol>${g.how.map(h => `<li>${h}</li>`).join('')}</ol>${kb}<div class="acts">${[0, 1].map(p => mine(p) ? `<button class="btn p${p} ${m.ready[p] ? 'done' : ''}" type="button" data-r="${p}">${m.ready[p] ? esc(nm(p)) + ' is ready' : online() ? 'I am ready' : esc(nm(p)) + ', ready?'}</button>` : `<span><b>${esc(nm(p))}</b> ${m.ready[p] ? 'is ready' : 'is reading the rules'}</span>`).join('')}</div>${m.night ? `<p>Event ${m.night.i + 1} of ${m.night.list.length}. At stake: ${esc(m.night.stake)}.</p>` : ''}</div></div>`; app.scrollTop = 0;
}
function result() {
  const m = App.meta, r = m.res, g = byId(r.gid), co = g.kind === 'co', t = co ? ['A noble disaster', 'You got there', 'Lovely teamwork', 'Two minds, one sofa'][r.stars] : r.win < 0 ? 'A dead heat' : nm(r.win) + ' wins';
  app.innerHTML = `<div class="res ${co ? 'b-mint' : r.win < 0 ? 'b-pink' : r.win ? 'b-cob' : 'b-tom'}"><canvas data-scene="result"></canvas><h2>${esc(t)}</h2>${r.score && !co ? `<div class="score">${esc(r.score[0])} to ${esc(r.score[1])}</div>` : ''}<p>${esc(r.line || '')}</p>${m.night ? '' : `<p>Tonight: ${esc(nm(0))} ${m.wins[0]}, ${esc(nm(1))} ${m.wins[1]}, together ${m.stars} ${m.stars === 1 ? 'star' : 'stars'}</p>`}<div class="acts">${m.night ? `<button class="btn soft" type="button" data-a="next">${m.night.i + 1 < m.night.list.length ? 'Next event' : 'Go to the ceremony'}</button>` : '<button class="btn soft" type="button" data-a="again">Rematch</button><button class="btn sun" type="button" data-a="random">Surprise us</button><button class="btn" type="button" data-a="lobby">All events</button>'}</div></div>`;
  app.scrollTop = 0; if (co && !r.stars) SFX.bad(); else SFX.win();
}
function final() {
  const m = App.meta, [a, b] = nightScore(), w = winner(a, b);
  app.innerHTML = `<div class="res ${w < 0 ? 'b-pink' : w ? 'b-cob' : 'b-tom'}"><canvas data-scene="final"></canvas><h2>${w < 0 ? 'You share the sofa' : esc(nm(w)) + ' takes the night'}</h2><div class="score">${a} to ${b}</div>${tally()}<p>${w < 0 ? 'A tie, so the stake is owed by both of you: ' : 'The stake is now owed: '}${esc(m.night.stake)}.</p><div class="acts"><button class="btn soft" type="button" data-a="lobby">Back to the sofa</button></div></div>`; SFX.win();
}

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; SFX.tap();
  if (d.ap) Apart.tap(d.ap); else if (d.g) act('pick', d.g); else if (d.f) { App.filter = d.f; lobby(); }
  else if (d.look) { const p = +d.look[0], l = { ...App.meta.looks[p] }; l[d.look[1]]++; if (App.mode === 'guest') { act('look', l); LS.set('looks', [{ s: l.s % 6, f: l.f % 4 }, LS.get('looks', [])[1] || { s: 1, f: 1 }]); } else { apply('look', p, l); if (App.mode === 'local') LS.set('looks', App.meta.looks); } }
  else if (d.m) { App.err = ''; if (d.m === 'local') { App.want = false; if (online() || App.wire) hangUp(); } else App.want = true; lobby(); }
  else if (d.r) act('ready', +d.r); else if (d.a) act(d.a);
  else if (d.sofa) connect(d.sofa, 'guest');
  else if (b.id === 'vOn') Voice.toggle(); else if (b.id === 'inGo') Install.go(); else if (b.id === 'inNo') Install.notNow(); else if (b.id === 'open') connect(newCode(), 'host'); else if (b.id === 'bye') { App.want = true; hangUp(); lobby(); }
  else if (b.id === 'shuf') { App.stake = STAKES[(STAKES.indexOf($('#stake').value) + 1 + (Math.random() * 3 | 0)) % STAKES.length]; $('#stake').value = App.stake; }
  else if (b.id === 'goNight') { App.stake = $('#stake').value; act('night', App.stake); }
  else if (b.id === 'copy') navigator.clipboard?.writeText($('.url').textContent).then(() => { b.textContent = 'Copied'; }, () => { });
});
app.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'af') { const t = $('#ac').value; if (t.trim()) Apart.open(t); return; } const v = $('#jc').value.trim().toUpperCase(); if (v.length === 4) connect(v, 'guest'); });
app.addEventListener('input', e => { if (e.target.id === 'stake') App.stake = e.target.value; });
const goHome = () => App.mode === 'solo' ? Apart.leave() : act('lobby');
$('#bHome').onclick = goHome;
$('#bFace').onclick = () => { App.face = !isFace(); buildPlay(); };
$('#bSnd').onclick = e => { Snd.mute = !Snd.mute; e.currentTarget.classList.toggle('off', Snd.mute); };

/* ================= connecting ================= */
function connect(code, role, back) {
  hangUp(true); App.sid = back?.sid || newCode() + newCode(); App.err = ''; App.code = code; App.want = true; const m = App.meta;
  App.mode = role === 'host' ? 'host' : 'local'; App.me = 0; App.joining = role === 'guest'; App.myName = m.names[0]; App.myLook = m.looks[0];
  const w = App.wire = Net.make(code, role, App.sid, !!back);
  w.onerr = t => { if (App.wire !== w) return; hangUp(true); App.err = t; App.want = true; App.meta.scr = 'lobby'; render(); };
  w.onpeer = on => {
    if (App.wire !== w) return; const was = App.on; App.on = on;
    if (on && role === 'guest') { if (App.mode !== 'guest') { App.mode = 'guest'; App.me = 1; App.joining = false; } w.send({ k: 'hi', name: App.myName, look: App.myLook }); }
    if (on) Voice.meet(); else if (was) Voice.part();
    if (!on && was) { toast(nm(1 - App.me) + ' lost the connection. The game waits for them.'); SFX.bad(); }
    if (role === 'host') { if (on) Net.announce(null); else if (!was) return; }
    render();
  };
  w.onmsg = m => { if (App.wire === w) hear(m); };
  w.open(); if (role === 'host') { m.wins = [0, 0]; m.stars = 0; if (back?.meta) { Object.assign(m, back.meta, { ready: [0, 0] }); if (m.scr === 'play') m.scr = 'intro'; if (!known(m)) { m.scr = 'lobby'; m.night = null; } } Net.announce(code, nm(0)); } Seat.save(); render();
}
/* A copy of the page from before an update can name an event this one does not have. */
const known = m => m.scr === 'lobby' || [m.gid, m.res?.gid, ...(m.night?.list || [])].every(id => !id || byId(id));
function hangUp(quiet) {
  const was = App.mode; Seat.clear(); App.wire?.close(); App.wire = null; App.on = false; App.code = ''; App.joining = false; App.mode = 'local'; App.me = 0; App.dq = []; Net.announce(null); Voice.end(); talk(false);
  if (was === 'guest') { const m = App.meta; m.names = [App.myName, m.names[0]]; m.looks = [App.myLook, m.looks[0]]; m.wins = [0, 0]; m.night = null; }
  if (!quiet) { App.meta.scr = 'lobby'; render(); }
}
function hear(m) {
  switch (m.k) {
    case 'ping': App.wire.send({ k: 'pong', t: m.t }); break;
    case 'pong': App.rtt = lerp(App.rtt, clamp(performance.now() - m.t, 0, 1000), .3); break;
    case 'hi': if (App.mode !== 'host') break; App.meta.names[1] = String(m.name || 'Cobalt').slice(0, 14); if (App.meta.names[1] === App.meta.names[0]) App.meta.names[1] = App.meta.names[0] === 'Tomato' ? 'Cobalt' : (App.meta.names[1].slice(0, 12) + ' 2');
      if (m.look) { const a = App.meta.looks[0], b = App.meta.looks[1] = { s: Math.abs(m.look.s | 0) % 6, f: Math.abs(m.look.f | 0) % 4 }; if (a.s === b.s && a.f === b.f) { b.s = (b.s + 1) % 6; b.f = (b.f + 1) % 4; } }
      toast(nm(1) + ' sat down', 1); SFX.good(); push(); App.lastSent = ''; render(); break;
    case 'act': if (App.mode === 'host') apply(String(m.a), 1, m.x); break;
    case 'meta': {
      if (App.mode !== 'guest') break; const o = App.meta; App.meta = m.m; App.myName = m.m.names[1]; App.myLook = m.m.looks[1]; if (!known(m.m)) { m.m.scr = 'lobby'; m.m.night = null; toast('One of you has an older copy of the game. Refresh the page on both sides.'); } if (m.soft) { paintNames(); break; }
      if (m.m.scr === 'play' && (o.n !== m.m.n || !App.S || o.scr !== 'play')) begin(); render(); break;
    }
    case 'in': if (App.mode === 'host' && App.S && m.n === App.meta.n && !App.S.over && App.cd <= 0 && App.G.auth !== 'own') App.G.input(App.S, 1, m.b, !!m.d, m.x); break;
    case 's': absorb(m); break;
    case 'fx': if (App.meta.scr === 'play') doFx(m.n, m.o); break;
    case 'blob': if (App.meta.n === m.n) App.blobs[m.p] = m.d; break;
    case 'chat': addChat(1 - App.me, String(m.t).slice(0, 280)); break;
    case 'typing': $('#typing').textContent = nm(1 - App.me) + ' is typing'; clearTimeout(App.tt); App.tt = setTimeout(() => { $('#typing').textContent = ''; }, 2200); break;
    case 'vhi': case 'mic': case 'rtc': case 'voc': Voice.hear(m); break;
    case 'emo': fly(String(m.e).slice(0, 8), 1 - App.me); break;
  }
}
function shareBlob(p, d) { App.blobs[p] = d; if (online() && App.wire) App.wire.send({ k: 'blob', p, d, n: App.meta.n }); }

/* ================= chat and reactions ================= */
let unread = 0;
function talk(on) { $('#chat').hidden = !on; document.body.classList.toggle('talk', on); if (on) { unread = 0; $('#unread').hidden = true; $('#log').scrollTop = 1e6; if (MOUSE) $('#chT').focus(); } }
function addChat(p, t) {
  const d = document.createElement('div'), lone = /^[\p{Extended_Pictographic}\uFE0F\u200D]{1,6}$/u.test(t); d.className = `m${p} ${p === App.me ? 'me' : 'you'}${lone ? ' jumbo' : ''}`; d.textContent = t; $('#log .none')?.remove(); $('#log').append(d); $('#log').scrollTop = 1e6; $('#typing').textContent = '';
  if (p !== App.me) { SFX.pop(); if ($('#chat').hidden) { unread++; $('#unread').hidden = false; $('#unread').textContent = unread; toast(nm(p) + ': ' + t, p); } }
}
function toast(t, p) { const d = document.createElement('div'); d.textContent = t; if (p != null) d.className = 'm' + p; $('#toast').append(d); setTimeout(() => d.remove(), 4200); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); }
function fly(e, p) { const n = CALM ? 1 : 5; for (let i = 0; i < n; i++) { const s = document.createElement('span'); s.textContent = e; s.style.left = clamp((online() ? (p ? 72 : 18) : 45) + (Math.random() - .5) * 34, 2, 88) + '%'; s.style.animationDelay = i * .09 + 's'; s.style.fontSize = 40 + Math.random() * 44 + 'px'; s.style.setProperty('--r', (Math.random() - .5) * 80 + 'deg'); $('#air').append(s); setTimeout(() => s.remove(), 2900); } SFX.pop(); }
function react(e) { fly(e, App.me); if (App.on) App.wire.send({ k: 'emo', e }); }
$('#emos').innerHTML = EMO.map(e => `<button type="button">${e}</button>`).join(''); $('#chEmo').innerHTML = EMO.slice(0, 12).map(e => `<button type="button" aria-label="Send ${e}">${e}</button>`).join('');
$('#log').innerHTML = '<div class="none">Say hello, gloat, or negotiate. Messages are not saved. They vanish when you close the page.</div>';
$('#bEmo').onclick = () => { $('#emos').hidden = !$('#emos').hidden; };
$('#emos').onclick = e => { if (e.target.tagName === 'BUTTON') react(e.target.textContent); };
document.addEventListener('pointerdown', e => { if (!e.target.closest('#emos,#bEmo')) $('#emos').hidden = true; });
$('#bChat').onclick = () => talk($('#chat').hidden); $('#chX').onclick = () => talk(false);
const sendChat = t => { t = t.trim(); if (!t || !App.on) return; addChat(App.me, t); App.wire.send({ k: 'chat', t }); };
$('#chEmo').onclick = e => { if (e.target.tagName === 'BUTTON') sendChat(e.target.textContent); };
$('#chF').onsubmit = e => { e.preventDefault(); sendChat($('#chT').value); $('#chT').value = ''; };
let typeT = 0; $('#chT').oninput = () => { if (App.on && Date.now() - typeT > 1500) { typeT = Date.now(); App.wire.send({ k: 'typing' }); } };

render(); Apart.arrive();
Net.probe(() => {
  if (App.meta.scr !== 'lobby') return;
  if (['ws', 'room', 'peer'].includes(Net.kind) && !App.wire && !App.tried) {
    App.tried = true; const seat = Seat.load(), tag = Net.kind !== 'room' && /^#[A-Za-z]{4}$/.test(location.hash) ? location.hash.slice(1).toUpperCase() : '';
    if (seat && (!tag || tag === seat.code || seat.role === 'host')) return connect(seat.code, seat.role, seat);
    if (tag) return connect(tag, 'guest');
  }
  lobby();
});
