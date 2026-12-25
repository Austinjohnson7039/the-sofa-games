'use strict';
/* Shared helpers: maths, seeded random, sound, particles, the cushion characters. */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Seeded random. The seed lives inside the object, so both players' devices roll the same numbers. */
function rnd(o) {
  o.seed = (o.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(o.seed ^ o.seed >>> 15, 1 | o.seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const rr = (o, a, b) => a + rnd(o) * (b - a);
const ri = (o, a, b) => Math.floor(rr(o, a, b + 1));
const pick = (o, arr) => arr[Math.floor(rnd(o) * arr.length)];
function shuffle(o, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const C = { sun: '#FFC22E', deep: '#F59A12', ink: '#2A1533', tom: '#E63B2E', cob: '#2A4BD8', pap: '#FFF8E7', pink: '#FF9FB2', rose: '#E8708A', mint: '#9ADBC5', teal: '#2F8F83', lil: '#C9B3F5', sky: '#9CCBF2', wood: '#C98A4B', wood2: '#A86B34' };
const PC = [C.tom, C.cob], PL = ['#FF8A78', '#8CA3FF'], PD = ['#A01C15', '#172C8C'];
const HEAD = '"Bagel Fat One","Arial Rounded MT Bold",system-ui,sans-serif', BODY = 'Figtree,system-ui,sans-serif';

/* ---------- canvas helpers ---------- */
function box(c, x, y, w, h, r, f, s, l) { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = l || 2; c.stroke(); } }
function circ(c, x, y, r, f, s, l) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = l || 2; c.stroke(); } }
function oval(c, x, y, a, b, f, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); c.fillStyle = f; c.fill(); }
function line(c, x1, y1, x2, y2, s, l = 3) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = s; c.lineWidth = l; c.lineCap = 'round'; c.stroke(); }
function poly(c, pts, f, s, l) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = l || 2; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
function txt(c, s, x, y, size, col = C.ink, o = {}) {
  c.font = (o.body ? '700 ' : '') + size + 'px ' + (o.body ? BODY : HEAD);
  c.textAlign = o.a || 'center'; c.textBaseline = 'middle';
  if (o.out) { c.strokeStyle = o.out; c.lineWidth = size * .22; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}

/* Centred text that breaks onto new lines at width w. */
function wrapTxt(c, s, x, y, w, size, col = C.ink, o = {}) {
  c.font = (o.body ? '700 ' : '') + size + 'px ' + (o.body ? BODY : HEAD); const l = [''];
  for (const q of s.split(' ')) { const n = l.length - 1, t = l[n] ? l[n] + ' ' + q : q; if (l[n] && c.measureText(t).width > w) l.push(q); else l[n] = t; }
  l.forEach((t, i) => txt(c, t, x, y + (i - (l.length - 1) / 2) * size * 1.18, size, col, o)); return l.length;
}

/* ---------- household objects, about 60 tall, standing on (x, y) ---------- */
const THINGS = 12, TINTS = [C.tom, C.cob, C.sun, C.teal, C.rose, '#8A5BD6'];
function thing(c, k, x, y, s = 1, tint = 0, over = 0) {
  const col = TINTS[tint], sh = '#2a153326'; c.save(); c.translate(x, y); c.scale(s, s); if (over) { c.translate(0, -56); c.scale(1, -1); }
  if (k === 0) { c.beginPath(); c.arc(19, -19, 10, -1.5, 1.5); c.strokeStyle = col; c.lineWidth = 6; c.stroke(); box(c, -20, -36, 40, 36, [3, 3, 11, 11], col); box(c, -20, -26, 40, 8, 0, '#fff'); }
  if (k === 1) { line(c, 0, -4, 0, -30, C.wood2, 6); box(c, -15, -6, 30, 6, 3, C.wood2); poly(c, [[-12, -58], [12, -58], [24, -26], [-24, -26]], col); }
  if (k === 2) { box(c, -8, -52, 16, 36, 8, '#5E8F2B'); box(c, -21, -42, 9, 18, 4, '#5E8F2B'); box(c, 12, -47, 9, 18, 4, '#5E8F2B'); line(c, -16, -27, 0, -27, '#5E8F2B', 6); line(c, 16, -32, 0, -32, '#5E8F2B', 6); box(c, -17, -21, 34, 21, [3, 3, 9, 9], col); }
  if (k === 3) { line(c, -12, -6, -17, 0, C.ink, 5); line(c, 12, -6, 17, 0, C.ink, 5); circ(c, -14, -49, 8, col); circ(c, 14, -49, 8, col); circ(c, 0, -27, 25, col); circ(c, 0, -27, 18, '#fff'); line(c, 0, -27, 0, -39, C.ink, 4); line(c, 0, -27, 9, -22, C.ink, 4); }
  if (k === 4) { box(c, -26, -14, 52, 14, 2, col); box(c, -22, -27, 46, 13, 2, '#fff'); box(c, -22, -27, 10, 13, 2, C.wood2); box(c, -25, -41, 44, 14, 2, col); box(c, 8, -41, 5, 14, 0, '#fff'); }
  if (k === 5) { circ(c, 0, -26, 26, '#D6EEFB', '#7FB7DA', 3); c.save(); c.beginPath(); c.arc(0, -26, 23, 0, TAU); c.clip(); c.fillStyle = '#8CCBEF'; c.fillRect(-26, -34, 52, 40); c.restore(); oval(c, -2, -20, 11, 7, col); poly(c, [[7, -20], [17, -28], [17, -12]], col); circ(c, -7, -22, 1.8, C.ink); }
  if (k === 6) { circ(c, -14, -50, 8, col); circ(c, 14, -50, 8, col); oval(c, 0, -14, 20, 16, col); oval(c, 0, -12, 11, 10, '#ffffff80'); circ(c, 0, -38, 18, col); oval(c, 0, -33, 9, 7, '#fff'); circ(c, 0, -36, 3, C.ink); circ(c, -8, -42, 2.6, C.ink); circ(c, 8, -42, 2.6, C.ink); }
  if (k === 7) { for (const [a, b] of [[-13, -52], [0, -60], [13, -52]]) { line(c, 0, -26, a, b, '#5E8F2B', 3); circ(c, a, b, 7, '#fff', C.deep, 3); } c.beginPath(); c.moveTo(-8, -32); c.lineTo(8, -32); c.quadraticCurveTo(26, -14, 11, 0); c.lineTo(-11, 0); c.quadraticCurveTo(-26, -14, -8, -32); c.fillStyle = col; c.fill(); }
  if (k === 8) { line(c, 14, -36, 26, -60, C.ink, 3); box(c, -28, -38, 56, 38, 7, col); circ(c, -11, -19, 12, C.ink); circ(c, -11, -19, 5, '#fff'); box(c, 7, -31, 15, 9, 2, '#fff'); circ(c, 14, -11, 5, '#fff'); }
  if (k === 9) { oval(c, 0, -2, 20, 5, C.wood2); box(c, -10, -40, 20, 39, 4, col); line(c, 0, -40, 0, -46, C.ink, 3); oval(c, 0, -53, 5, 9, C.deep); oval(c, 0, -51, 2.5, 5, '#fff'); }
  if (k === 10) { oval(c, 3, -15, 25, 15, col); circ(c, -14, -38, 13, col); poly(c, [[-25, -40], [-38, -34], [-25, -31]], C.deep); circ(c, -17, -41, 2.6, C.ink); oval(c, 9, -17, 11, 7, sh); }
  if (k === 11) { c.beginPath(); c.arc(0, -36, 16, Math.PI, 0); c.strokeStyle = C.ink; c.lineWidth = 6; c.stroke(); line(c, 16, -14, 33, -32, col, 8); box(c, -22, -38, 44, 38, [18, 18, 6, 6], col); circ(c, 0, -40, 4, C.ink); oval(c, -9, -20, 4, 10, '#ffffff70'); }
  c.restore();
}

/* ---------- the cushions ---------- */
const SHAPES = ['Square', 'Round', 'Star', 'Scallop', 'Bolster', 'Heart'];
const PATTERNS = ['Stripes', 'Dots', 'Checks', 'Plain'];
function cushionPath(c, s, r) {
  c.beginPath();
  if (s === 0) {
    const q = r * .98, k = r * .8;
    c.moveTo(-q, -q); c.quadraticCurveTo(0, -k, q, -q); c.quadraticCurveTo(k, 0, q, q); c.quadraticCurveTo(0, k, -q, q); c.quadraticCurveTo(-k, 0, -q, -q);
  } else if (s === 1) c.arc(0, 0, r, 0, TAU);
  else if (s === 2) {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * TAU / 5, b = a + TAU / 10, R = r * 1.22, q = r * .82;
      if (!i) c.moveTo(Math.cos(a - TAU / 10) * q, Math.sin(a - TAU / 10) * q);
      c.quadraticCurveTo(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12, Math.cos(b) * q, Math.sin(b) * q);
    }
  } else if (s === 3) {
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9; c.arc(Math.cos(a) * r * .74, Math.sin(a) * r * .74, r * .33, a - 1.25, a + 1.25); }
  } else if (s === 4) c.roundRect(-r * 1.2, -r * .74, r * 2.4, r * 1.48, r * .6);
  else {
    c.moveTo(0, r * 1.02); c.bezierCurveTo(-r * 1.7, r * .05, -r * 1.05, -r * 1.25, 0, -r * .55); c.bezierCurveTo(r * 1.05, -r * 1.25, r * 1.7, r * .05, 0, r * 1.02);
  }
  c.closePath();
}
/* mood: ok, joy, push, wow, sad, sleep */
function cushion(c, x, y, r, p, o = {}) {
  const look = o.look || App.meta.looks[p] || { s: 0, f: 0 }, col = PC[p], lt = PL[p], dk = PD[p];
  c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(1 + (o.sq || 0), 1 - (o.sq || 0));
  if (o.alpha != null) c.globalAlpha = o.alpha;
  if (look.s === 0) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) circ(c, a * r * 1.02, b * r * 1.02, r * .13, C.sun);
  cushionPath(c, look.s, r); c.fillStyle = col; c.fill();
  c.save(); c.clip();
  c.fillStyle = lt; c.globalAlpha *= .55;
  if (look.f === 0) for (let i = -2; i <= 2; i++) c.fillRect(i * r * .56 - r * .12, -r * 1.4, r * .24, r * 2.8);
  if (look.f === 1) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { c.beginPath(); c.arc(i * r * .46 + (j & 1) * r * .23, j * r * .4, r * .09, 0, TAU); c.fill(); }
  if (look.f === 2) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((i + j) & 1) c.fillRect(i * r * .4 - r * .2, j * r * .4 - r * .2, r * .4, r * .4);
  c.globalAlpha = (o.alpha ?? 1) * .35; c.fillStyle = dk;
  c.beginPath(); c.arc(-r * .35, -r * .4, r * 1.45, 0, TAU); c.rect(r * 2, -r * 2, -r * 4, r * 4); c.fill('evenodd');
  c.restore();
  if (o.alpha != null) c.globalAlpha = o.alpha;
  cushionPath(c, look.s, r); c.strokeStyle = dk; c.lineWidth = Math.max(1, r * .06); c.lineJoin = 'round'; c.stroke();
  // face
  const m = o.mood || 'ok', t = performance.now() / 1000, blink = m !== 'sleep' && ((t + p * 1.7) % 3.7) < .12;
  const ex = r * .3, ey = -r * .12, er = r * .19;
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (m === 'sleep' || blink) { c.beginPath(); c.arc(s * ex, ey, er * .8, .2, Math.PI - .2); c.strokeStyle = C.ink; c.lineWidth = r * .07; c.stroke(); continue; }
    if (m === 'push') { c.beginPath(); c.moveTo(s * (ex + er), ey - er * .7); c.lineTo(s * (ex - er * .5), ey); c.lineTo(s * (ex + er), ey + er * .7); c.strokeStyle = C.pap; c.lineWidth = r * .09; c.stroke(); continue; }
    circ(c, s * ex, ey, er * (m === 'wow' ? 1.25 : 1), '#fff');
    circ(c, s * ex + (o.lx || 0) * er * .4, ey + (o.ly || 0) * er * .4 + (m === 'sad' ? er * .3 : 0), er * (m === 'wow' ? .45 : .58), C.ink);
  }
  c.strokeStyle = C.ink; c.lineWidth = r * .08; c.beginPath();
  // On a voice call the cushion's mouth moves with its player's voice.
  const loud = m === 'sleep' ? 0 : Voice.loud(p);
  if (loud > .08) { c.ellipse(0, r * .34, r * (.15 + .07 * loud), r * (.05 + .2 * loud), 0, 0, TAU); c.fillStyle = C.ink; c.fill(); }
  else if (m === 'joy') { c.arc(0, r * .24, r * .27, 0, Math.PI); c.closePath(); c.fillStyle = C.ink; c.fill(); }
  else if (m === 'wow') { c.ellipse(0, r * .4, r * .11, r * .16, 0, 0, TAU); c.fillStyle = C.ink; c.fill(); }
  else if (m === 'sad') { c.arc(0, r * .56, r * .2, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  else if (m === 'push') { c.moveTo(-r * .18, r * .36); c.lineTo(r * .18, r * .36); c.stroke(); }
  else if (m === 'sleep') { c.ellipse(0, r * .36, r * .08, r * .06, 0, 0, TAU); c.fillStyle = C.ink; c.fill(); }
  else { c.arc(0, r * .2, r * .2, .25, Math.PI - .25); c.stroke(); }
  c.restore();
}

/* A cat, seen from above, curled or stretched. */
function cat(c, x, y, r, p, rot = 0, asleep = true) {
  const fur = p ? '#7F93CF' : '#F0913F', dk = p ? '#5568A8' : '#C76A1E';
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.arc(0, 0, r * .92, .3, 3.6); c.strokeStyle = dk; c.lineWidth = r * .34; c.lineCap = 'round'; c.stroke();
  oval(c, 0, 0, r * .92, r * .78, fur);
  for (let i = -1; i < 2; i++) { c.beginPath(); c.arc(i * r * .32 + r * .15, r * .45, r * .5, -2, -1.2); c.strokeStyle = dk; c.lineWidth = r * .11; c.stroke(); }
  c.translate(-r * .5, -r * .18);
  poly(c, [[-r * .42, -r * .18], [-r * .4, -r * .66], [-r * .04, -r * .38]], fur); poly(c, [[r * .42, -r * .18], [r * .4, -r * .66], [r * .04, -r * .38]], fur);
  circ(c, 0, 0, r * .47, fur); c.beginPath(); c.arc(0, r * .02, r * .47, .35, Math.PI - .35); c.strokeStyle = PC[p]; c.lineWidth = r * .16; c.stroke();
  c.strokeStyle = C.ink; c.lineWidth = r * .07;
  for (const s of [-1, 1]) { if (asleep) { c.beginPath(); c.arc(s * r * .19, -r * .04, r * .09, .2, Math.PI - .2); c.stroke(); } else circ(c, s * r * .19, -r * .04, r * .09, C.ink); }
  poly(c, [[-r * .05, r * .1], [r * .05, r * .1], [0, r * .16]], C.rose);
  c.restore();
}
/* The sofa, side or front on. Draws around the centre. */
function sofa(c, x, y, w, rot = 0, col = C.mint, dk = C.teal) {
  c.save(); c.translate(x, y); c.rotate(rot); const h = w * .5;
  box(c, -w * .4, h * .42, w * .08, h * .2, 3, C.wood2); box(c, w * .32, h * .42, w * .08, h * .2, 3, C.wood2);
  box(c, -w * .42, -h * .55, w * .84, h * .9, w * .1, dk);
  box(c, -w * .36, -h * .02, w * .35, h * .3, w * .05, col); box(c, w * .01, -h * .02, w * .35, h * .3, w * .05, col);
  box(c, -w * .5, -h * .16, w * .16, h * .66, w * .07, col); box(c, w * .34, -h * .16, w * .16, h * .66, w * .07, col);
  box(c, -w * .4, h * .24, w * .8, h * .22, w * .04, col);
  c.restore();
}

/* ---------- particles ---------- */
const Bits = {
  list: [],
  add(x, y, col, n = 12, p = null, sp = 160) {
    if (CALM) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random()); this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 260, l: .5 + Math.random() * .5, t: 0, col, r: 2.5 + Math.random() * 4, p }); }
  },
  say(x, y, s, col = C.ink, p = null, size = 24) { this.list.push({ x, y, vx: 0, vy: -46, g: 0, l: 1.05, t: 0, col, s, p, r: size }); },
  step(dt) { for (const b of this.list) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.list = this.list.filter(b => b.t < b.l); },
  draw(c, p, turned) {
    for (const b of this.list) {
      if (p != null && b.p != null && b.p !== p) continue;
      c.globalAlpha = clamp((b.l - b.t) * 3, 0, 1);
      if (b.s) { c.save(); c.translate(b.x, b.y); if (turned) c.rotate(Math.PI); txt(c, b.s, 0, 0, b.r * Math.min(1, .5 + b.t * 5), b.col, { out: C.pap }); c.restore(); } else circ(c, b.x, b.y, b.r, b.col);
    }
    c.globalAlpha = 1;
  }
};

/* ---------- sound, all synthesised ---------- */
const Snd = {
  ctx: null, mute: false,
  wake() { if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { }); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createGain(); this.out.gain.value = .55; this.out.connect(this.ctx.destination); } catch { } },
  tone(f, d = .12, type = 'sine', vol = .2, at = 0, to = 0) {
    if (!this.ctx || this.mute) return; const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02);
  },
  hiss(d = .2, vol = .2, f = 1200, at = 0) {
    if (!this.ctx || this.mute) return; const t = this.ctx.currentTime + at, n = this.ctx.sampleRate * d | 0, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), q = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = vol; s.connect(q).connect(g).connect(this.out); s.start(t);
  },
  piano(m, vol = .26, d = .9) { const f = 440 * 2 ** ((m - 69) / 12); this.tone(f, d, 'triangle', vol); this.tone(f * 2, d * .5, 'sine', vol * .35); this.tone(f * 3, d * .25, 'sine', vol * .12); }
};
const SFX = {
  tap: () => Snd.tone(420, .06, 'triangle', .16), tick: () => Snd.tone(900, .035, 'square', .05), go: () => Snd.tone(880, .3, 'triangle', .25),
  good: () => { Snd.tone(620, .09, 'triangle', .2); Snd.tone(930, .14, 'triangle', .2, .06); }, best: () => [660, 880, 1320].forEach((f, i) => Snd.tone(f, .16, 'triangle', .2, i * .06)),
  bad: () => Snd.tone(210, .22, 'sawtooth', .12, 0, 110), coin: () => { Snd.tone(990, .06, 'square', .08); Snd.tone(1480, .2, 'square', .08, .06); },
  boing: () => Snd.tone(170, .28, 'sine', .35, 0, 420), whoosh: () => Snd.hiss(.22, .35, 900), thud: () => { Snd.tone(120, .2, 'sine', .5, 0, 45); Snd.hiss(.08, .3, 300); },
  splash: () => { Snd.hiss(.35, .4, 1800); Snd.tone(300, .2, 'sine', .15, 0, 90); }, creak: () => Snd.tone(320, .3, 'sawtooth', .06, 0, 230), crash: () => { Snd.hiss(.6, .55, 2400); Snd.tone(90, .4, 'sine', .4, 0, 40); [1900, 2500, 1500].forEach((f, i) => Snd.tone(f, .1, 'square', .05, i * .07)); },
  bite: () => { Snd.hiss(.05, .4, 1500); Snd.hiss(.05, .3, 1100, .09); }, burn: () => { Snd.hiss(.5, .4, 3000); Snd.tone(500, .4, 'sawtooth', .1, 0, 1200); }, buzz: () => Snd.tone(160, .25, 'square', .14),
  win: () => [523, 659, 784, 1047].forEach((f, i) => Snd.tone(f, .28, 'triangle', .24, i * .11)), meow: () => { Snd.tone(620, .18, 'sawtooth', .07, 0, 900); Snd.tone(900, .3, 'sawtooth', .07, .16, 480); }, pop: () => Snd.tone(700, .07, 'sine', .2, 0, 1100)
};

/* Pack a grid of 0/1/2 into a short string for sending. */
const pack3 = g => { let s = ''; for (let i = 0; i < g.length; i += 3) s += String.fromCharCode(65 + g[i] + 3 * (g[i + 1] | 0) + 9 * (g[i + 2] | 0)); return s; };
const unpack3 = (s, n) => { const g = new Array(n); for (let i = 0; i < n; i++) { const v = s.charCodeAt(i / 3 | 0) - 65; g[i] = [v % 3, (v / 3 | 0) % 3, v / 9 | 0][i % 3]; } return g; };
function near(a, b) { // small edit distance, for forgiving typed answers
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
  return d[a.length][b.length];
}

/* ---------- game registry ---------- */
const GAMES = [], byId = id => GAMES.find(g => g.id === id);
const game = d => GAMES.push(d);
const CATS = { arcade: ['Arcade', C.pink], olympic: ['Olympic', C.pap], mind: ['Mind', C.mint], luck: ['Luck', C.lil], words: ['Words', C.sky], trad: ['Traditional', '#B9D86C'], together: ['Together', '#FF8A5C'] };
