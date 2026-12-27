'use strict';
/* The Olympic programme, as held in a flat. */

/* ---------------- Duvet War (tug of war) ---------------- */
let beatKey = '', beatList = [];
function beats(S) { // shared rhythm for this round, with fake "snore" beats mixed in
  const k = S.seed + ':' + S.r; if (k === beatKey) return beatList; beatKey = k; beatList = [];
  const o = { seed: (S.seed ^ (S.r * 7919 + 13)) | 0 }; let t = 1.6, gap = .86, run = 0;
  while (t < 34) { const z = run > 2 && rnd(o) < .24 ? 1 : 0; run = z ? 0 : run + 1; beatList.push({ t, z }); t += gap * (rnd(o) < .22 ? .5 : 1); gap = Math.max(.42, gap * .975); }
  return beatList;
}
game({
  id: 'duvet', name: 'Duvet War', cat: 'olympic', kind: 'vs', mins: 2, auth: 'own', lay: 'arena', ctl: 'act', vw: 640, vh: 520, bg: '#3B2A6B',
  line: 'Tug of war at 3 a.m. Rhythm beats strength.',
  how: ['Tap when the closing ring meets your circle. Dead centre pulls hardest.', 'A grey Zzz ring is a snore. Leave it alone or you wake the cat.', 'Haul the duvet to your side, or lead when the alarm goes. Best of 3.'],
  art: '<rect x="10" y="20" width="100" height="58" rx="8" fill="#C98A4B"/><rect x="15" y="25" width="90" height="48" rx="6" fill="#FFF8E7"/><path d="M34 32q26-10 56 2 6 18-2 34-28 10-54 0-6-18 0-36z" fill="#9ADBC5"/><path d="M42 34q4 16 0 33M60 30q4 20 0 40M78 32q4 18 0 36" stroke="#2F8F83" stroke-width="2.500" fill="none"/><circle cx="24" cy="49" r="12" fill="#E63B2E"/><circle cx="97" cy="49" r="12" fill="#2A4BD8"/><path d="M19 46l4 2-4 2M30 46l-4 2 4 2M92 46l4 2-4 2M103 46l-4 2 4 2" stroke="#fff" stroke-width="1.800" fill="none"/><path d="M46 12h8l-8 7h8M62 6h6l-6 5h6" stroke="#2A1533" stroke-width="2" fill="none"/>',
  init(S) { S.r = 0; S.sc = [0, 0]; S.pos = 0; S.stop = 0; S.p = [this.me(0), this.me(0)]; },
  me: r => ({ r, t: 0, i: 0, pull: 0, s: '', st: 0, hit: -1, good: 0 }),
  input(S, p, b, dn) {
    const m = S.p[p]; if (!dn || S.stop > 0 || m.r !== S.r) return; const B = beats(S); let best = -1, bd = .19;
    for (let i = Math.max(0, m.i - 1); i < B.length && B[i].t < m.t + .3; i++) { const d = Math.abs(B[i].t - m.t); if (i > m.hit && d < bd) { bd = d; best = i; } }
    const x = p ? 520 : 120, say = (t, c) => { m.s = t; m.st = .6; fx('say', { x, y: 330, t, c }); };
    if (best < 0) { m.pull -= .8; say('Cold feet', '#7F93CF'); fx('bad'); return; }
    m.hit = best; if (B[best].z) { m.pull -= 2.4; say('Woke the cat!', C.tom); fx('meow'); return; }
    if (bd < .055) { m.pull += 3; m.good++; say('Heave!', C.deep); fx('best'); fx('bits', { x, y: 400, c: C.sun, n: 10 }); } else if (bd < .11) { m.pull += 1.8; say('Good', C.teal); fx('good'); } else { m.pull += .7; say('Meh', C.ink); fx('tap'); }
  },
  step(S, p, dt) { let m = S.p[p]; if (m.r !== S.r) m = S.p[p] = this.me(S.r); if (S.stop > 0) return; m.t += dt; m.st -= dt; const B = beats(S); while (B[m.i] && B[m.i].t + .19 < m.t) { if (!B[m.i].z && m.hit < m.i) { m.pull -= .5; if (m.hit < m.i) m.hit = m.i; } m.i++; } },
  tick(S, dt) {
    const [a, b] = S.p; if (!a || !b) return;
    if (S.stop > 0) { S.stop -= dt; if (S.stop <= 0) { if (Math.max(...S.sc) > 1) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'The other one gets the decorative throw.' }); S.r++; S.pos = 0; } return; }
    if (a.r !== S.r || b.r !== S.r) return; const d = b.pull - a.pull; S.pos = lerp(S.pos, clamp(d / 16, -1, 1), .09);
    const late = Math.min(a.t, b.t) > 28, w = d <= -16 ? 0 : d >= 16 ? 1 : late && Math.abs(d) > .01 ? (d < 0 ? 0 : 1) : -1; if (w >= 0) { S.sc[w]++; S.stop = 2.4; S.pos = w ? 1 : -1; shout('thud'); shout('say', { x: 320, y: 200, t: nm(w) + ' has the duvet', z: 34 }); }
  },
  hud: S => [S.sc[0], S.sc[1], S.p[0] ? 'Alarm in ' + Math.max(0, Math.ceil(28 - (S.p[App.me]?.t || 0))) : ''], pads: () => [['act', 'Tap the beat']],
  draw(c, S, v) {
    for (let i = 0; i < 26; i++) circ(c, v.L + ((i * 137) % 100) / 100 * (v.R - v.L), v.T + ((i * 53) % 100) / 100 * 120, 1.6, '#FFE9A8'); circ(c, 560, 50, 26, '#FFE9A8'); circ(c, 550, 44, 24, '#3B2A6B');
    c.fillStyle = '#2C1E54'; c.fillRect(v.L, 440, v.R - v.L, v.B - 440); box(c, 30, 90, 580, 60, 24, C.wood2); box(c, 46, 120, 548, 180, 18, C.wood); box(c, 56, 126, 528, 160, 14, C.pap);
    box(c, 74, 134, 150, 60, 22, '#fff', '#E2D6BC', 3); box(c, 416, 134, 150, 60, 22, '#fff', '#E2D6BC', 3);
    const cx = 320 + S.pos * 120, sway = Math.sin(v.t * 6) * 4; c.beginPath(); c.moveTo(cx - 175, 168); c.bezierCurveTo(cx - 60, 150 + sway, cx + 60, 176 - sway, cx + 175, 168); c.bezierCurveTo(cx + 188, 210, cx + 186, 250, cx + 172, 292); c.bezierCurveTo(cx + 60, 306 - sway, cx - 60, 284 + sway, cx - 172, 292); c.bezierCurveTo(cx - 188, 250, cx - 188, 210, cx - 175, 168); c.fillStyle = C.mint; c.fill(); c.save(); c.clip(); for (let i = -4; i < 5; i++) for (let j = 0; j < 4; j++) circ(c, cx + i * 42 + (j & 1) * 21, 180 + j * 34, 7, C.teal); c.restore();
    line(c, 320, 296, 320, 312, C.sun, 5);
    const B = beats(S), lost = p => S.stop > 0 && (S.pos > 0) !== !!p;
    [0, 1].forEach(p => {
      const m = S.p[p] || this.me(0), hx = clamp(cx + (p ? 178 : -178), p ? 395 : 85, p ? 555 : 245), pull = m.st > 0 ? .1 : 0; cushion(c, hx + (p ? 1 : -1) * pull * 90, 222, 42, p, { mood: S.stop > 0 ? (lost(p) ? 'sad' : 'joy') : m.st > 0 ? 'push' : 'ok', rot: (p ? 1 : -1) * (.1 + pull * 2) });
      const x = p ? 520 : 120, y = 400; circ(c, x, y, 44, p ? '#22389E' : '#9C2219'); circ(c, x, y, 34, PC[p], '#fff', 4);
      if (S.stop <= 0) for (let i = m.i; i < B.length && B[i].t < m.t + 1.15; i++) { if (i <= m.hit) continue; const d = B[i].t - m.t, r = 34 + Math.max(-.1, d) * 105; c.globalAlpha = clamp(1.25 - d, .15, 1); circ(c, x, y, r, null, B[i].z ? '#A79CC9' : C.sun, B[i].z ? 5 : 8); if (B[i].z) txt(c, 'Zzz', x, y - r - 2, 20, '#D5CCF0'); c.globalAlpha = 1; }
      txt(c, nm(p), x, 470, 20, '#fff');
    });
  }
});

/* ---------------- Sofa Fling (hammer throw) ---------------- */
game({
  id: 'fling', name: 'Sofa Fling', cat: 'olympic', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'act', vw: 440, vh: 400, bg: '#9CCBF2',
  line: 'Hammer throw, but it is a three-seater.',
  how: ['Tap each time the sofa swings through the green patch. Five taps build speed.', 'Then the patch turns yellow, up on the left. Tap there to let go.', 'Three throws each. Longest one counts.'],
  art: '<path d="M0 72h120v18H0z" fill="#8CC043"/><circle cx="34" cy="50" r="27" fill="none" stroke="#2A1533" stroke-width="2.500" stroke-dasharray="4 5"/><circle cx="34" cy="50" r="12" fill="#2A4BD8"/><circle cx="30" cy="48" r="2.600" fill="#fff"/><circle cx="38" cy="48" r="2.600" fill="#fff"/><path d="M42 40q12-14 30-20" stroke="#2A1533" stroke-width="3" fill="none"/><g transform="rotate(-24 88 24)"><rect x="68" y="12" width="40" height="20" rx="5" fill="#2F8F83"/><rect x="64" y="20" width="9" height="16" rx="4" fill="#9ADBC5"/><rect x="103" y="20" width="9" height="16" rx="4" fill="#9ADBC5"/><rect x="73" y="24" width="30" height="11" rx="3" fill="#9ADBC5"/></g><path d="M58 32l-9 6M62 40l-8 7" stroke="#E63B2E" stroke-width="3" stroke-linecap="round"/>',
  init(S) { S.p = [0, 1].map(() => ({ n: 0, best: 0, ...this.spin() })); },
  spin: () => ({ ph: 0, a: -1.2, w: 2.7, taps: 0, lap: 0, t: 0, d: 0, foul: 0 }),
  half: n => .56 - n * .06,
  input(S, p, b, dn) {
    const m = S.p[p]; if (!dn || m.ph > 1) return; const a = ((m.a % TAU) + TAU) % TAU, x = 150, y = 250;
    if (m.ph === 0) {
      if (m.lap) return; m.lap = 1; const e = Math.abs(a - Math.PI / 2), h = this.half(m.taps); m.taps++;
      if (e < h * .35) { m.w *= 1.38; fx('best'); fx('say', { x, y: y - 100, t: 'Perfect!', p }); } else if (e < h) { m.w *= 1.24; fx('good'); fx('say', { x, y: y - 100, t: 'Faster', p }); } else { m.w *= .86; fx('bad'); fx('say', { x, y: y - 100, t: 'Wobble', c: C.tom, p }); }
      if (m.taps === 5) m.ph = 1; return;
    }
    const vx = -Math.sin(a), vy = -Math.cos(a), el = Math.atan2(vy, vx), good = vx > 0 && vy > 0; m.d = good ? Math.round((m.w / 11.5) ** 2 * 900 * Math.sin(2 * el)) / 10 : Math.round(m.w * 4) / 10; m.foul = good ? 0 : 1; m.ph = 2; m.t = 0; m.el = good ? el : 1.3; fx('whoosh'); fx('shake', { v: 8 });
  },
  step(S, p, dt) {
    const m = S.p[p]; if (m.n > 2) return; m.t += dt;
    if (m.ph < 2) { const o = m.a; m.a += m.w * dt; if (Math.floor((o + Math.PI / 2) / TAU) !== Math.floor((m.a + Math.PI / 2) / TAU)) m.lap = 0; if (m.ph === 0) m.w = Math.max(2.4, m.w - dt * .06); else m.w -= dt * .22 * m.w * .3; if (m.t > 24) { m.ph = 2; m.d = .5; m.t = 0; m.el = 1.3; m.foul = 1; } }
    else if (m.ph === 2 && m.t > this.fly(m)) { m.ph = 3; m.t = 0; if (m.d > m.best) m.best = m.d; fx('thud'); fx('shake', { v: 14 }); fx('bits', { x: 220, y: 320, c: C.mint, n: 24, p }); }
    else if (m.ph === 3 && m.t > 1.9) { const b = m.best, n = m.n + 1; Object.assign(m, this.spin(), { best: b, n }); }
  },
  fly: m => .9 + Math.min(1.5, m.d / 60),
  tick(S) { const [a, b] = S.p; if (a?.n > 2 && b?.n > 2) finish(S, { win: winner(a.best, b.best), score: [a.best.toFixed(1) + ' m', b.best.toFixed(1) + ' m'], line: 'The downstairs neighbours have questions.' }); },
  hud: S => [S.p[0]?.best.toFixed(1) || 0, S.p[1]?.best.toFixed(1) || 0, 'Best throw, metres'],
  pads: (S, p) => [['act', S.p[p]?.ph === 1 ? 'Let go!' : 'Tap on green']],
  draw(c, S, v) {
    const p = v.p, m = S.p[p], o = S.p[1 - p]; circ(c, 380, 60, 34, C.sun); const cam = m.ph >= 2 ? (m.ph === 2 ? Math.min(1, m.t / this.fly(m)) : 1) * m.d * 9 : 0, far = -cam * .25;
    for (let i = -1; i < 5; i++) { const x = ((i * 260 + far) % 1300 + 1300) % 1300 - 200; oval(c, x, 330, 170, 70, '#B7DD7E'); } c.fillStyle = '#8CC043'; c.fillRect(v.L, 320, v.R - v.L, v.B - 320); c.fillStyle = '#79AD35'; c.fillRect(v.L, 320, v.R - v.L, 7);
    const X = d => 150 + d * 9 - cam; for (let d = 0; d <= 160; d += 10) { const x = X(d); if (x < v.L - 30 || x > v.R + 30) continue; line(c, x, 320, x, 342, '#fff', 4); txt(c, d, x, 358, 17, '#3F6414'); }
    for (const [q, col] of [[m.best, PC[p]], [o?.best || 0, PC[1 - p]]]) if (q && (col === PC[p] || o !== m)) { const x = X(q); line(c, x, 322, x, 262, C.ink, 3); poly(c, [[x, 262], [x + 30, 272], [x, 284]], col); }
    if (m.n > 2) { txt(c, 'Best: ' + m.best.toFixed(1) + ' m', 220, 150, 44, C.ink, { out: C.pap }); if (o?.n < 3) txt(c, 'Waiting for ' + nm(1 - p), 220, 200, 20, C.ink); cushion(c, X(0), 282, 38, p, { mood: 'joy' }); return; }
    txt(c, 'Throw ' + (m.n + 1) + ' of 3', v.L + 14, v.T + 26, 22, C.ink, { a: 'left' });
    if (m.ph < 2) {
      const h = m.ph ? .34 : this.half(m.taps), mid = m.ph ? Math.PI * 1.25 : Math.PI / 2; c.beginPath(); c.arc(150, 226, 104, mid - h, mid + h); c.strokeStyle = m.ph ? C.sun : '#4E8A1E'; c.lineWidth = 26; c.lineCap = 'butt'; c.stroke(); c.beginPath(); c.arc(150, 226, 104, mid - h * .35, mid + h * .35); c.strokeStyle = m.ph ? '#fff' : '#C6F07E'; c.stroke();
      const x = 150 + Math.cos(m.a) * 104, y = 226 + Math.sin(m.a) * 104; line(c, 150, 226, x, y, C.ink, 5); for (let i = 1; i < 5; i++) { c.globalAlpha = .12; const a = m.a - i * m.w * .02; sofa(c, 150 + Math.cos(a) * 104, 226 + Math.sin(a) * 104, 76, a + Math.PI / 2); } c.globalAlpha = 1; sofa(c, x, y, 76, m.a + Math.PI / 2); cushion(c, 150, 226, 38, p, { mood: 'push', rot: m.a });
      for (let i = 0; i < 5; i++) circ(c, 300 + i * 26, 214, 9, i < m.taps ? C.ink : '#ffffff80'); txt(c, m.ph ? 'Tap in the yellow to let go!' : 'Swing up speed', 352, 188, 15, C.ink, { body: 1 }); box(c, 292, 236, 120, 14, 7, '#ffffff80'); box(c, 292, 236, 120 * clamp(m.w / 13, 0, 1), 14, 7, C.tom);
    } else {
      cushion(c, X(0), 282, 38, p, { mood: m.foul ? 'wow' : 'joy' }); const f = m.ph === 3 ? 1 : m.t / this.fly(m), H = Math.min(230, 40 + m.d * 2.6 * Math.tan(m.el)); sofa(c, X(m.d * f), 290 - 4 * H * f * (1 - f) - 60 * (1 - f), 84, m.ph === 3 ? .06 : f * TAU * 2);
      if (m.ph === 3) txt(c, m.foul ? 'Dropped it' : m.d.toFixed(1) + ' m', 220, 130, 56, C.ink, { out: C.pap });
    }
  }
});

/* ---------------- Plunger Archery ---------------- */
game({
  id: 'archery', name: 'Plunger Archery', cat: 'olympic', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'act', vw: 420, vh: 400, bg: '#F6D9A0', fixed: ['q'],
  line: 'Five plungers, one bathroom door, a serious draught.',
  how: ['Hold to draw and steady your aim. Let go to shoot.', 'Hold too long and your arm starts to shake.', 'The hanging sock shows the draught. It pushes your plunger that way.'],
  art: '<rect x="66" y="6" width="44" height="80" rx="4" fill="#C98A4B"/><circle cx="88" cy="42" r="19" fill="#fff"/><circle cx="88" cy="42" r="13" fill="#2A4BD8"/><circle cx="88" cy="42" r="7" fill="#E63B2E"/><path d="M10 62L76 45" stroke="#C98A4B" stroke-width="5" stroke-linecap="round"/><path d="M72 36q12 2 12 6t-8 12q-7-8-4-18z" fill="#E63B2E" stroke="#A01C15" stroke-width="2"/><path d="M18 34q24 14 12 50" fill="none" stroke="#2A1533" stroke-width="4" stroke-linecap="round"/><path d="M18 34L12 62 30 84" stroke="#2A1533" stroke-width="1.500" fill="none"/>',
  init(S) { const o = { seed: S.seed }; S.q = Array.from({ length: 5 }, (_, i) => ({ w: Math.round(rr(o, -3.4, 3.4) * 10) / 10, a: rnd(o) * TAU, b: rnd(o) * TAU, mv: i > 1 ? rr(o, 20, 30) * (i - 1) : 0, sp: rr(o, .8, 1.3) })); S.p = [0, 1].map(() => ({ i: 0, ph: 0, t: 0, h: 0, sc: 0, x: 0, y: 0, l: [], g: 0 })); },
  tx: (q, t) => 210 + Math.sin(t * q.sp) * q.mv,
  aim(q, m) { const A = m.h > 0 ? (m.h < 1.2 ? lerp(92, 19, 1 - (1 - m.h / 1.2) ** 2) : m.h < 2.4 ? 19 : 19 + (m.h - 2.4) * 60) : 92; return [this.tx(q, m.t) + Math.sin(m.t * 1.9 + q.a) * A + (m.h > 2.4 ? Math.sin(m.t * 41) * (m.h - 2.4) * 6 : 0), 170 + Math.sin(m.t * 2.7 + q.b) * A * .85]; },
  input(S, p, b, dn) { const m = S.p[p]; if (m.i > 4 || m.ph) return; if (dn) m.h = .001; else if (m.h > 0) this.shoot(S, p); },
  shoot(S, p) { const m = S.p[p], q = S.q[m.i], [x, y] = this.aim(q, m); m.x = x + q.w * 11; m.y = y; m.fx = x; m.ph = 1; m.f = 0; m.h = 0; fx('whoosh'); },
  step(S, p, dt) {
    const m = S.p[p]; if (m.i > 4) return; const q = S.q[m.i];
    if (m.ph < 2) m.t += dt; if (m.ph === 0 && m.h > 0) { m.h += dt; if (m.h > 3.8) this.shoot(S, p); }
    if (m.ph === 1) { m.f += dt; if (m.f > .32) { const d = hyp(m.x - this.tx(q, m.t), m.y - 170); m.g = d > 100 ? 0 : Math.max(1, 10 - Math.floor(d / 10)); m.sc += m.g; m.l = [...m.l, m.g]; m.ph = 2; m.f = 0; fx(m.g > 8 ? 'best' : m.g ? 'pop' : 'bad'); fx('say', { x: 210, y: 70, t: m.g === 10 ? 'Bullseye!' : m.g ? '+' + m.g : 'Missed the door', p, z: 34 }); if (m.g > 8) fx('bits', { x: m.x, y: m.y, c: C.sun, n: 20, p }); } }
    if (m.ph === 2) { m.f += dt; if (m.f > 1.4) { m.i++; m.ph = 0; m.t = 0; m.h = 0; } }
  },
  tick(S) { const [a, b] = S.p; if (a?.i > 4 && b?.i > 4) finish(S, { win: winner(a.sc, b.sc), score: [a.sc, b.sc], line: 'Out of 50. The door will never be the same.' }); },
  hud: S => [S.p[0]?.sc ?? 0, S.p[1]?.sc ?? 0, 'Five shots'], pads: () => [['act', 'Hold, release']],
  draw(c, S, v) {
    const p = v.p, m = S.p[p], q = S.q[Math.min(4, m.i)]; for (let y = 0; y < 9; y++) for (let x = Math.floor(v.L / 60); x < v.R / 60; x++) { c.fillStyle = (x + y) & 1 ? '#F0CD8C' : '#F6D9A0'; c.fillRect(x * 60, y * 48 - 30, 60, 48); } c.fillStyle = '#A86B34'; c.fillRect(v.L, 330, v.R - v.L, v.B - 330);
    box(c, 40, 6, 340, 326, 8, C.wood); box(c, 54, 20, 312, 312, 6, '#B97B40'); circ(c, 350, 200, 9, C.sun);
    if (m.i > 4) { txt(c, m.sc + ' points', 210, 150, 54, C.pap); if (S.p[1 - p]?.i < 5) txt(c, 'Waiting for ' + nm(1 - p), 210, 205, 20, C.pap); return; }
    const tx = this.tx(q, m.t); line(c, tx, 14, tx, 80, C.ink, 3);[[100, '#fff'], [80, C.sky], [60, C.cob], [40, C.tom], [20, C.sun]].forEach(([r, k]) => circ(c, tx, 170, r, k)); for (let i = 1; i < 10; i++) circ(c, tx, 170, i * 10, null, '#2a153322', 1); circ(c, tx, 170, 4, C.ink);
    // draught sock
    const sx = 78, sw = q.w * 9 + Math.sin(v.t * 5) * 4 * Math.abs(q.w); line(c, sx, 30, sx, 44, C.ink, 3); c.beginPath(); c.moveTo(sx - 9, 44); c.lineTo(sx + 9, 44); c.quadraticCurveTo(sx + 9 + sw * .4, 76, sx + 9 + sw, 100); c.lineTo(sx + sw + 24 * Math.sign(q.w || 1), 106); c.lineTo(sx + sw + 18 * Math.sign(q.w || 1), 120); c.lineTo(sx - 9 + sw, 116); c.quadraticCurveTo(sx - 9 + sw * .4, 80, sx - 9, 44); c.fillStyle = PC[p]; c.fill(); txt(c, (q.w < 0 ? '◀ ' : '') + Math.abs(q.w).toFixed(1) + (q.w > 0 ? ' ▶' : ''), sx + 4, 142, 17, C.pap, { body: 1 });
    const pl = (x, y, s, r = 0) => { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(r); box(c, -4, 0, 8, 70, 4, '#E9B872'); c.beginPath(); c.ellipse(0, 0, 22, 18, 0, 0, TAU); c.fillStyle = PC[p]; c.fill(); c.strokeStyle = PD[p]; c.lineWidth = 3; c.stroke(); circ(c, -6, -5, 5, PL[p]); c.restore(); };
    if (m.ph === 0) { const [x, y] = this.aim(q, m), r = m.h > 0 ? 14 : 22; circ(c, x, y, r, null, C.ink, 7); circ(c, x, y, r, null, '#fff', 3.5); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, x + a * (r - 5), y + b * (r - 5), x + a * (r + 9), y + b * (r + 9), '#fff', 3); pl(210, 350 + Math.min(1.2, m.h) * 14, 1.1); if (m.h > 2.4) txt(c, 'Shaking!', 330, 345, 22, C.pap); }
    else { const f = m.ph === 1 ? m.f / .32 : 1; pl(lerp(210, m.x + (m.ph === 2 ? this.tx(q, m.t) - tx : 0), f), lerp(340, m.y, f), lerp(1.1, .8, f), Math.sin(m.f * 30) * (m.ph === 2 ? Math.max(0, .2 - m.f * .3) : 0)); }
    for (let i = 0; i < 5; i++) { const x = 130 + i * 40; circ(c, x, 376, 15, i < m.l.length ? PC[p] : '#ffffff55'); if (i < m.l.length) txt(c, m.l[i], x, 377, 16, '#fff'); }
  }
});

/* ---------------- Cat Curling ---------------- */
game({
  id: 'curling', name: 'Cat Curling', cat: 'olympic', kind: 'vs', mins: 3, auth: 'host', lay: 'arena', ctl: 'act', vw: 560, vh: 640, bg: '#E9B872',
  line: 'Slide sleepy cats to the warm rug. Knock rivals into the skirting board.',
  how: ['Tap to stop the aim, tap again to stop the power.', 'While your cat slides, tap fast to sweep the floor so it glides further.', 'The floor slopes a little, see the marble. Cats nearest the heart of the rug score. Two rounds.'],
  art: '<rect width="120" height="90" rx="6" fill="#E9B872"/><path d="M0 22h120M0 44h120M0 66h120" stroke="#D9A45C" stroke-width="2"/><circle cx="72" cy="34" r="29" fill="#E63B2E"/><circle cx="72" cy="34" r="20" fill="#FFF8E7"/><circle cx="72" cy="34" r="10" fill="#FFC22E"/><g><ellipse cx="72" cy="36" rx="16" ry="12" fill="#F0913F"/><path d="M56 32l1-12 7 6zM70 27l5-9 2 11z" fill="#F0913F"/><circle cx="65" cy="31" r="9" fill="#F0913F"/><path d="M60 31q2 2 4 0M67 31q2 2 4 0" stroke="#2A1533" stroke-width="1.600" fill="none"/></g><g><ellipse cx="28" cy="72" rx="15" ry="11" fill="#7F93CF"/><path d="M36 62l4-10 4 9zM46 62l6-8 0 11z" fill="#7F93CF"/><circle cx="43" cy="66" r="9" fill="#7F93CF"/><path d="M38 66q2 2 4 0M45 66q2 2 4 0" stroke="#2A1533" stroke-width="1.600" fill="none"/></g><path d="M6 60l-4-6M4 76l-6 2M50 56l8-9" stroke="#fff" stroke-width="3"/>',
  init(S) { S.e = 0; S.sc = [0, 0]; S.near = [999, 999]; this.end(S); },
  end(S) { S.k = 0; S.cats = []; S.rx = 280 + rr(S, -80, 80); S.ry = 170; S.sl = Math.round(rr(S, -26, 26)); S.f = S.first ^ S.e; this.next(S); },
  next(S) { S.turn = S.f ^ (S.k & 1); S.ph = 0; S.t = 0; S.ang = 0; S.pw = 0; S.sw = 0; },
  sample: S => S.ph === 0 ? { ph: 0, v: S.ang } : S.ph === 1 ? { ph: 1, v: S.pw } : { ph: 2 },
  input(S, p, b, dn, x) {
    if (!dn || p !== S.turn || (x && x.ph !== S.ph)) return;
    if (S.ph === 0) { if (x) S.ang = clamp(x.v, -.5, .5); S.ph = 1; S.t = 0; fx('tap'); }
    else if (S.ph === 1) { if (x) S.pw = clamp(x.v, 0, 1); const v = 150 + S.pw * 125; S.cats.push({ x: 280, y: 560, vx: Math.sin(S.ang) * v, vy: -Math.cos(S.ang) * v, p, r: 0 }); S.ph = 2; S.t = 0; fx('meow'); }
    else if (S.ph === 2) { S.sw = Math.min(.5, S.sw + .16); fx('tick'); }
  },
  tick(S, dt) {
    S.t += dt; if (S.ph === 0) S.ang = Math.sin(S.t * 1.9) * .36; if (S.ph === 1) S.pw = .5 - Math.cos(S.t * 2.6) / 2;
    if (S.ph === 2) {
      S.sw = Math.max(0, S.sw - dt); let mv = false; const last = S.cats[S.cats.length - 1];
      for (const c of S.cats) { const v = hyp(c.vx, c.vy); if (v < 5) { c.vx = c.vy = 0; continue; } mv = true; const f = Math.max(0, v - (c === last && S.sw > 0 ? 34 : 62) * dt) / v; c.vx = c.vx * f + S.sl * dt * .55; c.vy *= f; c.x += c.vx * dt; c.y += c.vy * dt; c.r += v * dt * .012; if (c.x < 40 || c.x > 520) { c.vx *= -.6; c.x = clamp(c.x, 40, 520); fx('thud'); } }
      for (let i = 0; i < S.cats.length; i++) for (let j = i + 1; j < S.cats.length; j++) { const a = S.cats[i], b = S.cats[j], l = hyp(b.x - a.x, b.y - a.y) || 1; if (l < 52) { const nx = (b.x - a.x) / l, ny = (b.y - a.y) / l, o = (52 - l) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 0) { const q = v * .95; a.vx -= q * nx; a.vy -= q * ny; b.vx += q * nx; b.vy += q * ny; mv = true; if (v > 12) { fx('boing'); fx('meow'); } } } }
      const n = S.cats.length; S.cats = S.cats.filter(c => c.y > 24); if (S.cats.length < n) { fx('bad'); fx('say', { x: 280, y: 60, t: 'Under the cooker!' }); }
      if (!mv && S.t > .5) { S.k++; if (S.k < 6) this.next(S); else { S.ph = 3; S.t = 0; this.count(S); } }
    }
    if (S.ph === 3 && S.t > 3.6) { S.e++; if (S.e > 1) { const w = winner(...S.sc), n = winner(-S.near[0], -S.near[1]); return finish(S, { win: w < 0 ? n : w, score: S.sc, line: w < 0 && n >= 0 ? 'Level on points, so the single closest cat decides it.' : 'All cats remained asleep throughout.' }); } this.end(S); }
  },
  count(S) { const d = S.cats.map(c => ({ p: c.p, d: hyp(c.x - S.rx, c.y - S.ry) })).filter(x => x.d < 146).sort((a, b) => a.d - b.d); S.turn = null; if (!d.length) { S.pts = [-1, 0]; fx('bad'); return; } for (const x of d) S.near[x.p] = Math.min(S.near[x.p], x.d); const w = d[0].p; let n = 0; for (const x of d) { if (x.p !== w) break; n++; } S.sc[w] += n; S.pts = [w, n]; fx('best'); },
  hud: S => [S.sc[0], S.sc[1], 'Round ' + Math.min(2, S.e + 1) + ' of 2'], pads: S => [['act', S.ph === 0 ? 'Stop the aim' : S.ph === 1 ? 'Stop the power' : 'Sweep, sweep!']],
  draw(c, S, v) {
    for (let i = 0; i < 18; i++) { c.fillStyle = i & 1 ? '#E3AE63' : '#E9B872'; c.fillRect(v.L, i * 40 - 40, v.R - v.L, 40); } c.fillStyle = '#fff'; c.fillRect(v.L, v.T, v.R - v.L, 22 - v.T); c.fillStyle = '#D9CDB4'; c.fillRect(v.L, 20, v.R - v.L, 5); c.fillStyle = C.wood2; c.fillRect(v.L, v.T, 14 - v.L, v.B - v.T); c.fillRect(546, v.T, v.R - 546, v.B - v.T);
    const { rx, ry } = S;[[128, C.tom], [112, C.pap], [86, C.pink], [58, C.pap], [32, C.sun]].forEach(([r, k]) => circ(c, rx, ry, r, k)); for (let i = 0; i < 40; i++) { const a = i * TAU / 40; line(c, rx + Math.cos(a) * 128, ry + Math.sin(a) * 128, rx + Math.cos(a) * 137, ry + Math.sin(a) * 137, C.tom, 3); }
    line(c, 40, 500, 520, 500, '#ffffff90', 4); box(c, 30, 590, 110, 32, 16, C.pap); circ(c, 85 + S.sl * 1.5, 606, 9, C.teal); txt(c, S.sl < -4 ? 'Slopes left' : S.sl > 4 ? 'Slopes right' : 'Nearly flat', 85, 634, 14, C.ink, { body: 1 });
    for (const k of S.cats) { oval(c, k.x + 3, k.y + 9, 28, 20, '#2a153326'); cat(c, k.x, k.y, 28, k.p, k.r, hyp(k.vx, k.vy) < 90); }
    if (S.ph < 2) { const p = S.turn; if (S.ph === 1 || S.ph === 0) { c.save(); c.translate(280, 560); c.rotate(S.ang); c.setLineDash([12, 12]); line(c, 0, -40, 0, -210, PC[p], 5); c.setLineDash([]); poly(c, [[-12, -210], [0, -232], [12, -210]], PC[p]); c.restore(); } cat(c, 280, 560, 28, p, 0, false); if (S.ph === 1) { box(c, 330, 440, 24, 160, 12, C.pap); box(c, 330, 600 - 160 * S.pw, 24, 160 * S.pw, 12, PC[p]); } txt(c, nm(p) + ', cat ' + ((S.k >> 1) + 1) + ' of 3', 280, 618, 20, C.ink); }
    if (S.ph === 2 && S.sw > 0) { const k = S.cats[S.cats.length - 1]; if (k) { const w = Math.sin(v.t * 30) * 14; line(c, k.x + w, k.y - 50, k.x + w + 40, k.y - 100, C.wood2, 6); box(c, k.x + w - 18, k.y - 56, 36, 12, 4, C.sun); } }
    if (S.ph === 3) { box(c, 60, 330, 440, 96, 26, S.pts[0] < 0 ? C.ink : PC[S.pts[0]]); txt(c, S.pts[0] < 0 ? 'No cat made the rug' : nm(S.pts[0]) + ' scores ' + S.pts[1], 280, 378, 34, '#fff'); }
  }
});


/* ---------------- Stair Bobsleigh ---------------- */
const STAIRS = 860; let runKey = null, runVal = null;
function stairs(seed) { // the course: a bend for every step, plus things left on the stairs. Built from the shared seed.
  if (seed === runKey) return runVal; runKey = seed; const o = { seed: seed ^ 0x51ed }, bend = [], ob = []; let cur = 0, want = 0, left = 34;
  for (let i = 0; i < STAIRS + 90; i++) { if (--left < 0) { want = i > STAIRS - 40 ? 0 : rnd(o) < .22 ? 0 : (rnd(o) < .5 ? -1 : 1) * rr(o, .45, 1.15); left = ri(o, 34, 72); } cur += clamp(want - cur, -.045, .045); bend.push(cur); }
  for (let z = 46; z < STAIRS - 24; z += ri(o, 13, 24)) { const r = rnd(o), k = r < .34 ? 'soap' : r < .7 ? 'basket' : 'cat', x = rr(o, -.72, .72); ob.push([z, x, k]); if (r > .86) ob.push([z, x > 0 ? x - .8 : x + .8, 'soap']); }
  return runVal = { bend, ob };
}
game({
  id: 'bob', isNew: 1, name: 'Stair Bobsleigh', cat: 'olympic', kind: 'vs', mins: 1, auth: 'own', lay: 'split', ctl: 'two', vw: 420, vh: 400, bg: '#F6D9A0',
  line: 'Two mattresses, one very long staircase.',
  how: ['Lean left and right through the bends. They throw you outwards.', 'Press both sides at once to tuck: faster, but you cannot steer.', 'Soap makes you fly. Laundry baskets and cats do not. First one down wins.'],
  art: '<rect width="120" height="90" fill="#F6D9A0"/><path d="M48 14h24l48 76H0z" fill="#A86B34"/><path d="M52 14h16l34 76H18z" fill="#E8708A"/><g fill="#C9506B"><path d="M50.500 19h19l2.500 6H48zM45 33h30l4 8H41zM36 51h48l5 11H31zM25 75h70l7 15H18z"/></g><g transform="rotate(-8 60 58)"><rect x="34" y="54" width="52" height="19" rx="8" fill="#fff" stroke="#2A1533" stroke-width="3"/><path d="M42 58v11M52 58v11M68 58v11M78 58v11" stroke="#9CCBF2" stroke-width="4"/><circle cx="60" cy="44" r="16" fill="#E63B2E"/><circle cx="55" cy="41" r="4" fill="#fff"/><circle cx="66" cy="41" r="4" fill="#fff"/><circle cx="55" cy="40" r="2" fill="#2A1533"/><circle cx="66" cy="40" r="2" fill="#2A1533"/><ellipse cx="60" cy="52" rx="4" ry="5" fill="#2A1533"/></g><g transform="translate(74 21)"><circle r="6" fill="#2A4BD8"/><rect x="-9" y="4" width="18" height="5" rx="2" fill="#fff"/></g><path d="M14 40l-8 10M20 56L8 72M106 40l8 10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  init(S) { S.sd = S.seed; S.w = 0; S.p = [0, 1].map(p => ({ z: 0, x: S.solo ? 0 : p ? .35 : -.35, v: 0, l: 0, r: 0, bo: 0, ow: 0, t: 0, dn: 0, i: 0 })); },
  input(S, p, b, dn) { S.p[p][b === 'left' ? 'l' : 'r'] = dn ? 1 : 0; },
  step(S, p, dt) {
    const m = S.p[p], o = S.p[1 - p]; if (m.dn) return; m.t += dt; const T = stairs(S.sd), k = T.bend[m.z | 0] || 0, tuck = m.l && m.r, tow = o && o.z > m.z + 2 ? Math.min(2.4, (o.z - m.z) * .07) : 0; m.bo -= dt; m.ow -= dt;
    let want = (m.ow > 0 ? 11 : tuck ? 28.5 : 24) + tow + (m.bo > 0 ? 10 : 0); const edge = Math.abs(m.x) > .98; if (edge) want *= .62; m.v = lerp(m.v, want, m.bo > 0 ? .09 : .028);
    m.s = lerp(m.s || 0, tuck ? 0 : m.r - m.l, .16); m.x = clamp(m.x + (m.s * 1.95 - k * m.v * .05) * dt, -1.12, 1.12); if (edge && Math.random() < .25) fx('bits', { x: 210 + Math.sign(m.x) * 60, y: 330, c: C.wood2, n: 2, p });
    m.z += m.v * dt; while (T.ob[m.i] && T.ob[m.i][0] < m.z) { const [, x, kind] = T.ob[m.i++]; if (Math.abs(x - m.x) > .27) continue; if (kind === 'soap') { m.bo = 1.25; fx('best'); fx('say', { x: 210, y: 180, t: 'Wheee!', p, z: 34 }); } else { m.ow = .75; m.v *= .4; m.bo = 0; fx(kind === 'cat' ? 'meow' : 'crash'); fx('shake', { v: 12 }); fx('bits', { x: 210, y: 310, c: kind === 'cat' ? '#F0913F' : C.pap, n: 22, p }); fx('say', { x: 210, y: 180, t: kind === 'cat' ? 'Sorry, cat!' : 'Laundry!', c: C.tom, p, z: 34 }); } }
    if (m.z >= STAIRS) { m.z = STAIRS; m.dn = Math.round(m.t * 100) / 100; fx('win'); }
  },
  tick(S, dt) {
    const [a, b] = S.p; if (!a || !b || !(a.dn || b.dn)) return; S.w += dt; if (!(a.dn && b.dn) && S.w < 9) return; const f = m => m.dn ? m.dn.toFixed(2) + ' s' : 'on the stairs';
    finish(S, { win: a.dn && b.dn ? winner(b.dn, a.dn) : a.dn ? 0 : 1, score: [f(a), f(b)], line: 'There were ' + STAIRS + ' steps. The surveyor is baffled.' });
  },
  hud: S => { const q = S.p.map(m => m ? Math.floor(m.z / STAIRS * 100) + '%' : ''); return [q[0], q[1], 'To the bottom']; }, hold: 1.6, pads: () => [['left', '◀ Lean'], ['right', 'Lean ▶']],
  draw(c, S, v) {
    const p = v.p, m = S.p[p], o = S.p[1 - p]; if (!m) return; const T = stairs(S.sd), K = 408, H = 128, near = 2.4, cam = m.x * .72, z0 = Math.floor(m.z), fr = m.z - z0, k0 = T.bend[z0] || 0;
    c.fillStyle = '#FFE9C4'; c.fillRect(v.L, v.T, v.R - v.L, H - v.T + 4); for (let i = -2; i < 9; i++) { const x = i * 74 - ((m.z * k0 * 3) % 74); c.fillStyle = '#F9D79B'; c.fillRect(x, v.T, 37, H - v.T + 4); } c.fillStyle = C.wood; c.fillRect(v.L, H, v.R - v.L, v.B - H);
    // Walk the bend outwards to place every step, then paint from far to near.
    const N = 58, P = []; let X = 0, dx = 0; for (let i = -1; i <= N; i++) { const d = near + i - fr, k = T.bend[z0 + i] || 0; if (i >= 0) { dx += k * .026; X += dx; } if (d > .9) P[i + 1] = [210 + (X - cam) * K / d, H + 430 / d, K / d, z0 + i]; }
    const quad = (a, b, w, col) => { c.beginPath(); c.moveTo(a[0] - a[2] * w, a[1]); c.lineTo(a[0] + a[2] * w, a[1]); c.lineTo(b[0] + b[2] * w, b[1] - .6); c.lineTo(b[0] - b[2] * w, b[1] - .6); c.closePath(); c.fillStyle = col; c.fill(); };
    const things = {}; for (const q of T.ob) if (q[0] > m.z - 1 && q[0] < m.z + N) (things[Math.floor(q[0])] ||= []).push(q); if (o && o.z > m.z + .6 && o.z < m.z + N) (things[Math.floor(o.z)] ||= []).push([o.z, o.x, 'you']);
    for (let i = N; i > 0; i--) {
      const a = P[i], b = P[i + 1]; if (!a || !b) continue; const n = a[3], on = n >= STAIRS; quad(a, b, 1.55, n & 1 ? '#B9773D' : '#A86B34'); quad(a, b, 1.13, on ? (n & 1 ? '#fff' : C.ink) : C.pap); if (!on) quad(a, b, 1.04, (n >> 1) & 1 ? '#C9506B' : C.rose); if (a[2] > 26) line(c, a[0] - a[2] * 1.55, a[1], a[0] + a[2] * 1.55, a[1], '#2a153322', Math.min(4, a[2] * .02));
      if (n % 5 === 0) for (const s of [-1, 1]) { const x = a[0] + s * a[2] * 1.6, h = a[2] * .85; line(c, x, a[1], x, a[1] - h, '#7A4A20', Math.max(1, a[2] * .07)); circ(c, x, a[1] - h, a[2] * .07, C.sun); }
      for (const [, x, kind] of things[n] || []) { const s = a[2] / 100, X1 = a[0] + x * a[2], Y = a[1]; if (kind === 'soap') { oval(c, X1, Y - 3 * s, 25 * s, 8 * s, '#ffffffb0'); box(c, X1 - 15 * s, Y - 17 * s, 30 * s, 15 * s, 6 * s, C.mint, C.teal, 2.5 * s); circ(c, X1 + 15 * s, Y - 20 * s, 5 * s, '#ffffffc0'); circ(c, X1 - 12 * s, Y - 25 * s, 4 * s, '#ffffffc0'); } else if (kind === 'basket') { circ(c, X1 - 9 * s, Y - 36 * s, 11 * s, C.pink); circ(c, X1 + 9 * s, Y - 38 * s, 13 * s, C.sky); box(c, X1 - 25 * s, Y - 36 * s, 50 * s, 36 * s, [3 * s, 3 * s, 10 * s, 10 * s], C.pap, C.ink, 3 * s); for (const j of [-12, 0, 12]) line(c, X1 + j * s, Y - 28 * s, X1 + j * s, Y - 8 * s, C.wood, 3 * s); } else if (kind === 'cat') cat(c, X1, Y - 15 * s, 24 * s, 0, 0, a[2] < 90); else { box(c, X1 - 30 * s, Y - 16 * s, 60 * s, 16 * s, 6 * s, '#fff', C.ink, 2 * s); cushion(c, X1, Y - 34 * s, 22 * s, 1 - p, { mood: 'joy' }); } }
    }
    const x = 210 + (m.x - cam) * K / near, y = 322 + (m.bo > 0 ? Math.sin(v.t * 40) * 3 - 8 : Math.sin(m.z * 3.1) * 2), tuck = m.l && m.r, w = m.ow > 0 ? Math.sin(v.t * 30) * .25 : 0;
    c.save(); c.translate(x, y); c.rotate((m.s || 0) * .16 + w); oval(c, 0, 34, 70, 10, '#2a153340'); box(c, -62, 2, 124, 32, 13, '#fff', C.ink, 4); for (let i = -2; i < 3; i++) box(c, i * 24 - 4, 5, 8, 26, 2, PL[p]); cushion(c, 0, tuck ? -8 : -18, 33, p, { mood: m.ow > 0 ? 'wow' : m.dn || m.bo > 0 ? 'joy' : tuck ? 'push' : 'ok', lx: m.s || 0, ly: -.4, sq: tuck ? .2 : 0 }); c.restore();
    if (m.bo > 0 && !CALM) for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + v.t, r = 150 + (v.t * 400 + i * 40) % 90; line(c, 210 + Math.cos(a) * r, 230 + Math.sin(a) * r, 210 + Math.cos(a) * (r + 40), 230 + Math.sin(a) * (r + 40), '#ffffffb0', 5); }
    box(c, 24, 14, 250, 12, 6, '#2a153340'); for (const q of [1 - p, p]) if (S.p[q]) circ(c, 30 + 238 * S.p[q].z / STAIRS, 20, 10, PC[q], '#fff', 3); if (k0 && Math.abs(k0) > .5) txt(c, k0 > 0 ? '▶' : '◀', k0 > 0 ? 385 : 35, 200, 34, C.tom, { out: '#fff' });
    if (m.dn) { txt(c, m.dn.toFixed(2) + ' s', 210, 150, 60, C.ink, { out: C.pap }); if (!o?.dn) txt(c, nm(1 - p) + ' is still falling', 210, 200, 20, C.ink, { out: C.pap }); }
  }
});

/* ---------------- Laundry Dive ---------------- */
const LEDGES = [['Off the wardrobe', 1.8], ['Out of the loft', 2.2], ['From the roof', 2.7]], FLIPV = [0, 1.1, 2.4, 3.4, 4.2, 4.7, 5];
game({
  id: 'dive', isNew: 1, name: 'Laundry Dive', cat: 'olympic', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'act', vw: 420, vh: 400, bg: '#9CCBF2',
  line: 'High diving into a basket of clean towels.',
  how: ['Tap to jump when the bounce is at its highest.', 'In the air, hold to tuck and spin. Let go to stretch out and slow down.', 'More flips score more, but only if you land straight: feet first or head first. Sideways is a flop. Three dives.'],
  art: '<rect width="120" height="90" fill="#9CCBF2"/><path d="M0 14h34v8H0z" fill="#A86B34"/><path d="M0 22h12v68H0z" fill="#C98A4B"/><path d="M34 12C74-2 92 24 86 50" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 8" stroke-linecap="round"/><g transform="translate(66 22) rotate(130)"><path d="M-6 12v13M6 12v13" stroke="#2A1533" stroke-width="5" stroke-linecap="round"/><circle r="15" fill="#E63B2E"/><circle cx="-5" cy="-3" r="3.500" fill="#fff"/><circle cx="6" cy="-3" r="3.500" fill="#fff"/><circle cx="-5" cy="-3" r="1.800" fill="#2A1533"/><circle cx="6" cy="-3" r="1.800" fill="#2A1533"/></g><circle cx="76" cy="66" r="11" fill="#FF9FB2"/><circle cx="96" cy="65" r="12" fill="#FFF8E7"/><path d="M58 66h56l-6 24H64z" fill="#C98A4B"/><path d="M61 74h50M63 82h46" stroke="#A86B34" stroke-width="3"/><g fill="#FFF8E7" stroke="#2A1533" stroke-width="2"><rect x="18" y="56" width="16" height="20" rx="3"/><rect x="37" y="56" width="16" height="20" rx="3"/></g><path d="M23 70v-9h6l-3 9M42 61h6v9h-6z" stroke="#2A1533" stroke-width="2" fill="none"/>',
  init(S) { S.sd = S.seed; S.p = [0, 1].map(() => ({ n: 0, tot: 0, ...this.top() })); }, top: () => ({ ph: 0, t: 0, a: 0, w: 0, h: 0, up: 0, T: 2, js: 0, f: 0 }),
  judge(S, m) { const e = Math.abs(m.a / Math.PI - Math.round(m.a / Math.PI)) * Math.PI, n = Math.round(m.a / Math.PI), flop = e > .85, entry = 5 * clamp(1 - (e - .1) / .75, 0, 1), q = (FLIPV[Math.min(6, n)] || 0) * (flop ? .3 : 1) + entry, o = { seed: S.sd + m.n * 77 }; m.f = n; m.e = flop ? 2 : e < .22 ? 0 : 1; m.js = [0, 1, 2].map(() => clamp(Math.round((q + rr(o, -.4, .4)) * 2) / 2, 0, 10)); m.tot = Math.round((m.tot + m.js[0] + m.js[1] + m.js[2]) * 10) / 10; },
  input(S, p, b, dn) { const m = S.p[p]; if (m.n > 2) return; if (m.ph === 0) { if (dn) { m.up = .5 - Math.cos(m.t * 4.4) / 2; m.T = LEDGES[m.n][1] * (.86 + .18 * m.up); m.ph = 1; m.t = 0; m.h = 0; fx('boing'); if (m.up > .9) fx('say', { x: 210, y: 110, t: 'Huge bounce!', p }); } } else if (m.ph === 1) m.h = dn ? 1 : 0; },
  step(S, p, dt) {
    const m = S.p[p]; if (m.n > 2) return; m.t += dt; if (m.ph === 0) { if (m.t > 9) this.input(S, p, 'act', 1); return; }
    if (m.ph === 1) { m.w = lerp(m.w, m.h ? 9.6 : 1.7, m.h ? .16 : .24); m.a += m.w * dt; if (m.t >= m.T) { m.t = 0; m.ph = 2; this.judge(S, m); fx('thud'); fx(m.e === 2 ? 'bad' : m.e ? 'good' : 'best'); fx('shake', { v: m.e === 2 ? 16 : 6 }); fx('bits', { x: 210, y: 300, c: C.pink, n: 14, p }); fx('bits', { x: 210, y: 300, c: '#fff', n: m.e === 2 ? 26 : 8, p, v: 240 }); } return; }
    if (m.t > 2.6) { const n = m.n + 1, tot = m.tot; Object.assign(m, this.top(), { n, tot }); }
  },
  tick(S) { const [a, b] = S.p; if (a?.n > 2 && b?.n > 2) finish(S, { win: winner(a.tot, b.tot), score: [a.tot.toFixed(1), b.tot.toFixed(1)], line: 'Out of 90. All of it will need washing again.' }); },
  hud: S => [S.p[0]?.tot.toFixed(1) ?? 0, S.p[1]?.tot.toFixed(1) ?? 0, 'Three dives'], pads: (S, p) => [['act', S.p[p]?.ph === 1 ? 'Hold to spin' : 'Jump']],
  body(c, x, y, a, p, tuck, mood) { c.save(); c.translate(x, y); c.rotate(a); if (!tuck) { for (const s of [-1, 1]) { line(c, s * 11, 24, s * 11, 50, C.ink, 8); oval(c, s * 11, 53, 9, 6, PC[p]); line(c, s * 26, -6, s * 38, -30, C.ink, 7); } } else for (const s of [-1, 1]) line(c, s * 14, 26, s * 24, 14, C.ink, 8); cushion(c, 0, 0, tuck ? 28 : 31, p, { mood, sq: tuck ? .06 : -.1 }); c.restore(); },
  draw(c, S, v) {
    const p = v.p, m = S.p[p], o = S.p[1 - p]; if (!m) return; const n = Math.min(2, m.n), H = [430, 640, 900][n], u = m.ph === 1 ? m.t / m.T : m.ph === 2 ? 1 : 0, y = H * (1.28 * u * u - .28 * u) - (m.ph === 1 ? Math.sin(u * Math.PI) * 26 * m.up : 0), cam = m.n > 2 ? 0 : clamp(y - 130, -60, H - 178), Y = q => 130 + q - cam;
    const g = Y(H + 44); c.fillStyle = [C.sky, '#A9B8F0', '#FFC9A3'][n]; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T); for (let i = 0; i < 9; i++) { const q = ((i * 173 - cam * .35) % 520 + 520) % 520 - 60; oval(c, (i * 131) % 460 - 10, q, 40, 13, '#ffffff80'); oval(c, (i * 131) % 460 + 14, q - 9, 24, 13, '#ffffff80'); }
    if (m.n > 2) { txt(c, m.tot.toFixed(1), 210, 160, 78, C.ink, { out: C.pap }); if (o?.n < 3) txt(c, 'Waiting for ' + nm(1 - p), 210, 222, 20, C.ink); cushion(c, 210, 300, 42, p, { mood: 'joy' }); return; }
    c.fillStyle = [C.wood, '#E8A05C', '#C9506B'][n]; c.fillRect(v.L, Y(44), 74 - v.L, H + 400); c.fillStyle = '#2a153322'; for (let i = 0; i < H / 90; i++) { if (n === 0) c.fillRect(v.L, Y(110 + i * 150), 74 - v.L, 5); else box(c, v.L + 14, Y(80 + i * 110), 40 - v.L * .4, 56, 6, '#FFE9A8', C.ink, 3); }
    const b = m.ph === 0 ? Math.cos(m.t * 4.4) : 0; c.beginPath(); c.moveTo(v.L, Y(38)); c.quadraticCurveTo(120, Y(38), 178, Y(40 + (m.ph === 0 ? b * 9 : 0))); c.strokeStyle = C.wood2; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
    c.fillStyle = C.teal; c.fillRect(v.L, g + 34, v.R - v.L, 500); for (const [a, r, k] of [[-44, 26, C.pink], [-14, 31, '#fff'], [20, 28, C.sun], [48, 24, C.lil]]) circ(c, 210 + a, g - 14 + (m.ph === 2 ? Math.sin(m.t * 18) * Math.max(0, .5 - m.t) * 16 : 0), r, k); if (m.ph === 2) this.body(c, 210, g - 34 + (m.e === 2 ? 4 : 0), m.a, p, 0, m.e === 2 ? 'sad' : 'joy'); poly(c, [[124, g - 14], [296, g - 14], [280, g + 62], [140, g + 62]], C.wood); for (const q of [4, 22, 40]) line(c, 128 + q * .2, g + q, 292 - q * .2, g + q, C.wood2, 4);
    if (m.ph === 0) { const j = .5 - Math.cos(m.t * 4.4) / 2; this.body(c, 160, Y(-16 - j * 46), 0, p, 0, 'ok'); box(c, 300, 130, 26, 180, 13, '#2a153326'); box(c, 300, 130, 26, 30, [13, 13, 0, 0], '#4E8A1E'); circ(c, 313, 296 - j * 152, 17, PC[p], '#fff', 4); txt(c, LEDGES[n][0], 40, 62, 25, C.ink, { a: 'left', out: C.pap }); txt(c, 'Dive ' + (n + 1) + ' of 3', 40, 34, 17, C.ink, { a: 'left', out: C.pap }); }
    if (m.ph === 1) { const X = lerp(160, 210, Math.min(1, u * 1.5)); c.setLineDash([6, 10]); line(c, X, Y(y) - 74, X, Y(y) + 74, '#ffffffa0', 3); c.setLineDash([]); if (m.w > 5 && !CALM) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(X, Y(y), 46 + i * 7, m.a + i * 2.1, m.a + i * 2.1 + 1); c.strokeStyle = '#ffffffa0'; c.lineWidth = 4; c.stroke(); } this.body(c, X, Y(y), m.a, p, m.h, m.h ? 'push' : 'wow'); const f = Math.floor(m.a / Math.PI + .5); if (f) txt(c, f / 2 + (f === 2 ? ' flip' : ' flips'), 330, 200, 24, C.ink, { out: C.pap }); const left = clamp(1 - u, 0, 1); box(c, 388, 90, 14, 240, 7, '#2a153326'); box(c, 388, 90 + 240 * (1 - left), 14, 240 * left, 7, left < .3 ? C.tom : C.pap); }
    if (m.ph === 2) { txt(c, m.e === 2 ? 'Belly flop!' : (m.f ? m.f / 2 + (m.f === 2 ? ' flip' : ' flips') + (m.e ? ', bit wonky' : ', perfect') : 'Just fell, really'), 200, 58, 28, C.ink, { out: C.pap }); m.js.forEach((j, i) => { if (m.t < .5 + i * .3) return; const x = 110 + i * 100; line(c, x, 170, x, 210, C.wood2, 8); box(c, x - 38, 96, 76, 78, 12, '#fff', C.ink, 4); txt(c, j, x, 137, 36, j > 7.9 ? C.teal : j < 4 ? C.tom : C.ink); }); }
  }
});
