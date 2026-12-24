'use strict';
/* Arcade events. Each game is one object:
   auth 'host'  the host runs tick() and input(); the guest predicts and is corrected
   auth 'own'   each player runs step()/input() on their own p[i], so reflexes are timed on their own device */

/* ---------------- Pillow Sumo ---------------- */
game({
  id: 'sumo', name: 'Pillow Sumo', cat: 'arcade', kind: 'vs', mins: 2, auth: 'host', live: true, lay: 'arena', ctl: 'act', vw: 600, vh: 600, bg: '#E8708A',
  line: 'Shove your partner off a round bed that keeps shrinking.',
  how: ['Your arrow spins by itself.', 'Hold to lock the aim and wind up. Let go to launch.', 'A biscuit makes you heavy for a few seconds. First to 4 falls wins.'],
  art: '<circle cx="60" cy="50" r="38" fill="#C9506B"/><circle cx="60" cy="46" r="38" fill="#FFF8E7"/><circle cx="60" cy="46" r="31" fill="none" stroke="#9ADBC5" stroke-width="5"/><path d="M26 30q14 4 26-2 4 14-1 27-13-4-26 1-4-13 1-26z" fill="#E63B2E"/><circle cx="80" cy="50" r="15" fill="#2A4BD8"/><path d="M32 40l6 3-6 3M46 40l-6 3 6 3" stroke="#FFF8E7" stroke-width="2.4" fill="none"/><circle cx="75" cy="47" r="3.4" fill="#fff"/><circle cx="85" cy="47" r="3.4" fill="#fff"/><circle cx="74.500" cy="47" r="1.700" fill="#2A1533"/><circle cx="84.500" cy="47" r="1.700" fill="#2A1533"/><ellipse cx="80" cy="57" rx="2.500" ry="3.500" fill="#2A1533"/><path d="M58 24l5-7M61 71l5 7M55 74l1 8" stroke="#2A1533" stroke-width="3" stroke-linecap="round"/>',
  init(S) { S.sc = [0, 0]; this.fresh(S); },
  fresh(S) { S.R = 235; S.t = 0; S.wait = .7; S.fall = 0; S.bis = null; S.bt = 5; S.d = [0, 1].map(p => ({ x: 300 + (p ? 110 : -110), y: 300, vx: 0, vy: 0, a: p ? Math.PI : 0, h: 0, ch: 0, big: 0, out: 0 })); },
  input(S, p, b, dn) { const d = S.d[p]; if (S.fall || d.out) return; if (dn) { d.h = 1; d.ch = 0; } else if (d.h) this.go(S, d); },
  go(S, d) { const k = 130 + d.ch * 440; d.vx += Math.cos(d.a) * k; d.vy += Math.sin(d.a) * k; d.h = 0; d.ch = 0; fx('whoosh'); },
  tick(S, dt) {
    S.t += dt; S.wait -= dt;
    if (S.fall > 0) { S.fall -= dt; for (const d of S.d) if (d.out) d.out = Math.min(1, d.out + dt * 1.4); if (S.fall <= 0) { if (S.sc[0] > 3 || S.sc[1] > 3) { const w = winner(...S.sc); return finish(S, { win: w, score: S.sc, line: 'The bed belongs to one person now.' }); } this.fresh(S); } return; }
    S.R = Math.max(120, 235 - S.t * 3.2);
    S.bt -= dt; if (S.bt <= 0 && !S.bis) { const a = rnd(S) * TAU, r = rnd(S) * S.R * .5; S.bis = [300 + Math.cos(a) * r, 300 + Math.sin(a) * r]; }
    S.d.forEach((d, p) => {
      if (d.h) { d.ch = Math.min(1, d.ch + dt * 1.15); d.over = (d.over || 0) + dt; if (d.over > 1.7) { this.go(S, d); } } else { d.over = 0; d.a += (p ? -1 : 1) * 2.9 * dt; }
      const f = Math.exp(-1.55 * dt); d.vx *= f; d.vy *= f; d.x += d.vx * dt; d.y += d.vy * dt; if (d.big > 0) d.big -= dt;
      if (S.bis && hyp(d.x - S.bis[0], d.y - S.bis[1]) < 48) { d.big = 6; S.bis = null; S.bt = 9; fx('bite'); fx('say', { x: d.x, y: d.y - 50, t: 'Heavy!' }); }
    });
    const [a, b] = S.d, ra = a.big > 0 ? 44 : 34, rb = b.big > 0 ? 44 : 34; let dx = b.x - a.x, dy = b.y - a.y, l = hyp(dx, dy) || 1;
    if (l < ra + rb) {
      dx /= l; dy /= l; const ma = a.big > 0 ? 2.2 : 1, mb = b.big > 0 ? 2.2 : 1, o = (ra + rb - l) / (ma + mb); a.x -= dx * o * mb; a.y -= dy * o * mb; b.x += dx * o * ma; b.y += dy * o * ma;
      const v = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy; if (v > 0) { const j = 2.15 * v / (1 / ma + 1 / mb); a.vx -= j / ma * dx; a.vy -= j / ma * dy; b.vx += j / mb * dx; b.vy += j / mb * dy; fx('boing'); fx('shake', { v: clamp(v / 30, 3, 14) }); fx('bits', { x: a.x + dx * ra, y: a.y + dy * ra, c: '#fff', n: clamp(v / 30, 5, 18) }); }
    }
    const o = S.d.map(d => hyp(d.x - 300, d.y - 300) - S.R - 8); if (o[0] > 0 || o[1] > 0) { const p = o[0] > o[1] ? 0 : 1; S.d[p].out = .01; S.sc[1 - p]++; S.fall = 1.5; fx('thud'); fx('say', { x: 300, y: 150, t: nm(1 - p) + ' keeps the bed', z: 34 }); }
  },
  hud: S => [S.sc[0], S.sc[1], 'First to 4'], pads: () => [['act', 'Hold, release']],
  draw(c, S, v) {
    for (let x = Math.floor(v.L / 60) * 60; x < v.R; x += 60) { c.fillStyle = '#DD5F7B'; c.fillRect(x, v.T, 28, v.B - v.T); }
    circ(c, 306, 318, 262, '#B84660'); circ(c, 300, 300, 262, C.wood2); circ(c, 300, 292, 258, C.wood); circ(c, 300, 300, S.R + 6, '#D8CFBB'); circ(c, 300, 296, S.R, C.pap);
    c.save(); c.beginPath(); c.arc(300, 296, S.R, 0, TAU); c.clip(); for (let i = -5; i <= 5; i++) line(c, 300 + i * 48, 40, 300 + i * 48, 560, '#F2E4C4', 10); c.restore(); circ(c, 300, 296, S.R - 12, null, C.mint, 6);
    if (S.bis) { circ(c, S.bis[0], S.bis[1] + 4, 17, C.wood2); circ(c, S.bis[0], S.bis[1], 17, '#E9B872'); for (const [a, b] of [[-6, -4], [5, -6], [0, 5], [8, 4], [-8, 6]]) circ(c, S.bis[0] + a, S.bis[1] + b, 2.6, '#5B2B22'); }
    S.d.forEach((d, p) => {
      const r = (d.big > 0 ? 44 : 34) * (1 - d.out * .75); if (d.out >= 1) return;
      if (!d.out) { oval(c, d.x + 5, d.y + r * .8, r, r * .4, '#2a153326'); const L = r + 16 + d.ch * 62, x = d.x + Math.cos(d.a) * L, y = d.y + Math.sin(d.a) * L; line(c, d.x + Math.cos(d.a) * r, d.y + Math.sin(d.a) * r, x, y, PD[p], 9 + d.ch * 5); c.save(); c.translate(x, y); c.rotate(d.a); poly(c, [[-4, -15], [20, 0], [-4, 15]], PD[p]); c.restore(); }
      cushion(c, d.x + (d.h ? (Math.random() - .5) * d.ch * 5 : 0), d.y, r, p, { mood: d.out ? 'wow' : d.h ? 'push' : 'ok', rot: d.out * 5 + d.vx * .0006, sq: d.h ? d.ch * .16 : 0 });
    });
  }
});

/* ---------------- Wet Paint ---------------- */
const PN = 40, PCELL = 14;
game({
  id: 'paint', name: 'Wet Paint', cat: 'arcade', kind: 'vs', mins: 1, auth: 'host', live: true, lay: 'arena', ctl: 'act', vw: 560, vh: 560, bg: '#C98A4B',
  line: 'Paint more of the living room floor. You can only steer badly.',
  how: ['You always roll forward and always drift left. Hold to drift right.', 'Draw a closed loop and everything inside becomes yours.', 'Your partner&#39;s paint is sticky and slows you. Most floor after 45 seconds wins.'],
  art: '<rect x="12" y="10" width="96" height="70" rx="6" fill="#C98A4B"/><path d="M12 28h96M12 46h96M12 64h96" stroke="#A86B34" stroke-width="2"/><path d="M22 66c10-34 34-46 44-30s-14 26-22 14" fill="none" stroke="#E63B2E" stroke-width="13" stroke-linecap="round"/><path d="M98 22c-2 26-16 40-34 44" fill="none" stroke="#2A4BD8" stroke-width="13" stroke-linecap="round"/><circle cx="44" cy="48" r="10" fill="#E63B2E" stroke="#A01C15" stroke-width="2"/><circle cx="62" cy="66" r="10" fill="#2A4BD8" stroke="#172C8C" stroke-width="2"/><circle cx="41" cy="46" r="2.200" fill="#fff"/><circle cx="47" cy="46" r="2.200" fill="#fff"/><circle cx="59" cy="64" r="2.200" fill="#fff"/><circle cx="65" cy="64" r="2.200" fill="#fff"/>',
  init(S) { S.t = 45; S.g = Array(PN * PN).fill(0); S.lt = 0; S.d = [0, 1].map(p => ({ x: p ? 470 : 90, y: 280, a: p ? 0 : Math.PI, h: 0, k: 1 })); S.n = [0, 0]; },
  pack(d) { d.g = pack3(d.g); }, unpack(d) { d.g = unpack3(d.g, PN * PN); },
  input(S, p, b, dn) { S.d[p].h = dn ? 1 : 0; },
  tick(S, dt) {
    S.t -= dt; const W = PN * PCELL;
    S.d.forEach((d, p) => {
      // Mirrored starts, same physics: both drift left until held.
      d.a += (d.h ? 1 : -1) * 2.75 * dt; const cx = clamp(d.x / PCELL | 0, 0, PN - 1), cy = clamp(d.y / PCELL | 0, 0, PN - 1), u = S.g[cy * PN + cx]; d.k = lerp(d.k, u === 2 - p ? .62 : 1, .12);
      const sp = 172 * d.k; d.x += Math.cos(d.a) * sp * dt; d.y += Math.sin(d.a) * sp * dt;
      if (d.x < 16 || d.x > W - 16) { d.a = Math.PI - d.a; d.x = clamp(d.x, 16, W - 16); } if (d.y < 16 || d.y > W - 16) { d.a = -d.a; d.y = clamp(d.y, 16, W - 16); }
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = cx + i, Y = cy + j; if (X >= 0 && Y >= 0 && X < PN && Y < PN && hyp((X + .5) * PCELL - d.x, (Y + .5) * PCELL - d.y) < 21) S.g[Y * PN + X] = p + 1; }
    });
    const [a, b] = S.d, l = hyp(a.x - b.x, a.y - b.y) || 1; if (l < 40) { const x = (b.x - a.x) / l, y = (b.y - a.y) / l; a.x -= x * (40 - l) / 2; a.y -= y * (40 - l) / 2; b.x += x * (40 - l) / 2; b.y += y * (40 - l) / 2; a.a = Math.atan2(-y, -x); b.a = Math.atan2(y, x); fx('boing'); }
    S.lt -= dt; if (S.lt <= 0) { S.lt = .3; const f = Math.floor(S.t * 3) & 1; this.loop(S, f); this.loop(S, 1 - f); S.n = [1, 2].map(k => S.g.filter(x => x === k).length); }
    if (S.t <= 0) { S.n = [1, 2].map(k => S.g.filter(x => x === k).length); const q = S.n.map(n => Math.round(n / PN / PN * 1000) / 10); finish(S, { win: winner(...S.n), score: q.map(x => x + '%'), line: 'Nobody sit down until Thursday.' }); }
  },
  loop(S, p) { // anything the outside cannot reach without crossing my paint is mine
    const m = p + 1, seen = new Uint8Array(PN * PN), st = []; for (let i = 0; i < PN; i++) st.push(i, i * PN, (PN - 1) * PN + i, i * PN + PN - 1);
    while (st.length) { const i = st.pop(); if (seen[i] || S.g[i] === m) continue; seen[i] = 1; const x = i % PN; if (x) st.push(i - 1); if (x < PN - 1) st.push(i + 1); if (i >= PN) st.push(i - PN); if (i < PN * (PN - 1)) st.push(i + PN); }
    let n = 0; for (let i = 0; i < seen.length; i++) if (!seen[i] && S.g[i] !== m) { S.g[i] = m; n++; }
    if (n > 5) { const d = S.d[p]; fx('good'); fx('say', { x: d.x, y: d.y - 30, t: 'Loop! +' + n, c: PD[p], z: 28 }); }
  },
  hud: S => { const s = S.t > 10 || S.t <= 0, q = S.n.map(n => s ? Math.round(n / PN / PN * 100) + '%' : '??'); return [q[0], q[1], Math.max(0, Math.ceil(S.t)) + ' s']; },
  pads: () => [['act', 'Hold to go right']],
  draw(c, S, v) {
    c.fillStyle = C.wood2; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T); const W = PN * PCELL; c.fillStyle = '#D79A5B'; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 14; i++) { c.fillStyle = i & 1 ? '#CE9050' : '#D79A5B'; c.fillRect(0, i * 40, W, 40); c.fillStyle = '#B87A3E'; c.fillRect((i * 173) % W, i * 40, 3, 40); c.fillRect((i * 173 + 300) % W, i * 40, 3, 40); }
    c.save(); c.beginPath(); c.rect(0, 0, W, W); c.clip();
    // Overlapping blobs give the paint a wet, rounded edge. Dark first, then colour on top.
    for (const [dy, r, tone] of [[4, 10.4, PD], [0, 10.4, PC]]) for (const k of [1, 2]) { c.beginPath(); for (let i = 0; i < S.g.length; i++) if (S.g[i] === k) { const x = (i % PN + .5) * PCELL, y = ((i / PN | 0) + .5) * PCELL + dy; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fillStyle = tone[k - 1]; c.fill(); }
    c.restore();
    S.d.forEach((d, p) => { const x = d.x + Math.cos(d.a) * 27, y = d.y + Math.sin(d.a) * 27; oval(c, d.x + 3, d.y + 9, 24, 18, '#2a153333'); c.save(); c.translate(x, y); c.rotate(d.a); box(c, -6, -19, 12, 38, 6, PL[p], PD[p], 3); c.restore(); cushion(c, d.x, d.y, 19, p, { mood: d.k < .8 ? 'sad' : 'joy', rot: Math.sin(v.t * 9 + p) * .12 }); });
  }
});

/* ---------------- Eyeball It ---------------- */
const EYE = {
  loaf: { t: x => `Slice off exactly ${Math.round(x * 100)}% of the loaf`, make: o => { let v; do v = rr(o, .12, .88); while (Math.abs(v - .5) < .08); return Math.round(v * 100) / 100; }, err: (v, x) => Math.abs(v - x) * 100, k: 7, show: 0, u: v => Math.round(v * 100) + '%' },
  frame: { t: () => 'Remember the tilt, then hang it the same way', make: o => rr(o, .12, .88), err: (v, x) => Math.abs(v - x) * 100, k: 5, show: 1.7, u: v => Math.round((v - .5) * 100) + '°' },
  plate: { t: () => 'Remember the plate, then match its size', make: o => rr(o, .2, .92), err: (v, x) => Math.abs(v - x) * 100, k: 5, show: 1.7, u: v => Math.round(v * 30) + ' cm' },
  peas: { t: () => 'How many peas were on the plate?', make: o => ri(o, 12, 52) / 60, err: (v, x) => Math.abs(Math.round(v * 60) - Math.round(x * 60)), k: 6, show: 1.7, u: v => Math.round(v * 60) + ' peas' },
  egg: { t: x => `Lift the egg out at exactly ${(x * 10).toFixed(1)} seconds`, make: o => Math.round(rr(o, 4.2, 7.9) * 10) / 100, err: (v, x) => Math.abs(v - x) * 100, k: 6, show: 0, tap: 1, u: v => (v * 10).toFixed(2) + ' s' },
  juice: { t: x => `Hold to pour until the glass is ${Math.round(x * 100)}% full`, make: o => Math.round(rr(o, .5, .93) * 100) / 100, err: (v, x) => Math.abs(v - x) * 100, k: 7, show: 0, tap: 1, u: v => Math.round(v * 100) + '%' }
};
game({
  id: 'eyeball', name: 'Eyeball It', cat: 'arcade', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'lr', vw: 420, vh: 400, bg: '#9ADBC5', fixed: ['q'],
  line: 'Slice, pour, count and time things by gut feeling alone.',
  how: ['Six kitchen challenges, identical for both of you.', 'Slide with the arrows or your finger, then press the button to lock in.', 'Up to 100 points each for being exactly right. No tape measures.'],
  art: '<rect x="8" y="58" width="104" height="8" rx="4" fill="#FFF8E7"/><path d="M20 58V36q0-12 14-12h50q14 0 14 12v22z" fill="#C98A4B"/><path d="M26 58V38q0-8 10-8h46q10 0 10 8v20z" fill="#F6D9A0"/><path d="M71 14v50" stroke="#2A1533" stroke-width="3" stroke-dasharray="6 4"/><circle cx="44" cy="44" r="8" fill="#fff" stroke="#2A1533" stroke-width="2.500"/><circle cx="46" cy="44" r="3.600" fill="#2A1533"/><circle cx="96" cy="76" r="7" fill="#E63B2E"/><circle cx="24" cy="76" r="7" fill="#2A4BD8"/><path d="M24 76h72" stroke="#2A1533" stroke-width="3"/>',
  init(S) { const o = { seed: S.seed }; S.q = shuffle(o, Object.keys(EYE)).map(k => [k, EYE[k].make(o), ri(o, 1, 1e6)]); S.r = 0; S.ph = 0; S.w = 0; S.sum = [0, 0]; S.log = []; S.p = [this.me(0), this.me(0)]; },
  me: r => ({ r, v: .5, t: 0, d: 0, hp: 0, lk: 0, s: 0 }),
  pace: 11,
  input(S, p, b, dn, x) {
    const m = S.p[p], [k] = S.q[S.r], E = EYE[k]; if (m.lk || S.ph || m.r !== S.r) return;
    if (b === 'left' || b === 'right') { m.d = dn ? (b === 'left' ? -1 : 1) : 0; m.ht = 0; return; }
    if (b === 'set') { if (m.t > E.show && !E.tap) m.v = clamp(x, 0, 1); return; }
    if (m.t < E.show) return;
    if (k === 'juice') { if (dn) m.hp = 1; else if (m.hp) this.lock(S, p); } else if (dn) this.lock(S, p);
  },
  point(S, p, x, y, e) { const [k] = S.q[S.r]; if (EYE[k].tap) { if (e !== 'move') press(p, 'act', e === 'down'); } else tell(p, 'set', clamp((x - 60) / 300, 0, 1)); },
  lock(S, p) { const m = S.p[p], [k, x] = S.q[S.r]; m.lk = 1; m.hp = 0; m.s = Math.round(clamp(100 - EYE[k].err(m.v, x) * EYE[k].k, 0, 100)); fx('tap'); },
  step(S, p, dt) {
    let m = S.p[p]; if (m.r !== S.r) m = S.p[p] = this.me(S.r); if (m.lk || S.ph) return; const [k] = S.q[S.r], E = EYE[k]; m.t += dt;
    if (k === 'egg') m.v = m.t / 10; else if (k === 'juice') { if (m.hp) { m.ht = (m.ht || 0) + dt; m.v = Math.min(1, m.v + dt * (.1 + m.ht * .2)); if (m.v >= 1) this.lock(S, p); } else if (m.t < .1) m.v = 0; }
    else if (m.d && m.t > E.show) { m.ht = (m.ht || 0) + dt; m.v = clamp(m.v + m.d * dt * (.07 + Math.min(.55, m.ht * .5)), 0, 1); }
    if (m.t > this.pace + E.show) this.lock(S, p);
  },
  tick(S, dt) {
    const a = S.p[0], b = S.p[1];
    if (!S.ph) { if (a?.lk && b?.lk && a.r === S.r && b.r === S.r) { S.ph = 1; S.w = 3.4; S.sum = [S.sum[0] + a.s, S.sum[1] + b.s]; shout('good'); } }
    else { S.w -= dt; if (S.w <= 0) { if (S.r === 5) return finish(S, { win: winner(...S.sum), score: S.sum, line: 'Out of 600. The loaf has been informed.' }); S.r++; S.ph = 0; } }
  },
  hud: S => [S.sum[0], S.sum[1], 'Round ' + (S.r + 1) + ' of 6'], hold: .4,
  pads: S => { const k = S.q[S.r][0]; return k === 'egg' ? [['act', 'Lift it out', 1]] : k === 'juice' ? [['act', 'Hold to pour', 1]] : [['left', '◀'], ['act', 'Lock it in', 1], ['right', '▶']]; },
  draw(c, S, v) {
    const p = v.p, m = S.p[p], [k, x, sd] = S.q[S.r], E = EYE[k], show = S.ph, peek = m.t < E.show && !show, val = m.v;
    c.fillStyle = C.teal; c.fillRect(v.L, 300, v.R - v.L, v.B - 300); c.fillStyle = '#84C9B2'; for (let i = Math.floor(v.L / 70) * 70; i < v.R; i += 70) c.fillRect(i, v.T, 34, 300 - v.T);
    box(c, v.L + 8, 10, v.R - v.L - 16, 52, 14, C.pap); txt(c, E.t(x), 210, 36, Math.min(18, (v.R - v.L - 40) / E.t(x).length * 2), C.ink, { body: 1 });
    const ghost = (f) => { c.save(); c.globalAlpha = .55; f(); c.restore(); };
    if (k === 'loaf') {
      const L = 70, W = 280; oval(c, 210, 302, 170, 16, '#1F6B61'); box(c, L, 160, W, 140, [60, 60, 14, 14], '#B9743A'); box(c, L + 12, 172, W - 24, 118, [48, 48, 8, 8], '#F6D9A0'); for (let i = 0; i < 16; i++) circ(c, L + 26 + (i * 53) % 230, 190 + (i * 37) % 86, 4, '#E8C27E');
      const cx = L + W * val; c.save(); c.beginPath(); c.rect(L - 5, 100, W * val + 5, 220); c.clip(); c.fillStyle = PC[p] + '55'; c.fillRect(L, 160, W * val, 140); c.restore(); line(c, cx, 140, cx, 306, C.ink, 4); poly(c, [[cx - 9, 104], [cx + 9, 104], [cx + 3, 142], [cx - 3, 142]], C.ink); if (show) line(c, L + W * x, 150, L + W * x, 306, '#fff', 5);
    }
    if (k === 'frame') {
      const fr = (a, col) => { c.save(); c.translate(210, 190); c.rotate((a - .5) * 100 * Math.PI / 180); box(c, -84, -62, 168, 124, 6, col); box(c, -70, -48, 140, 96, 3, C.sky); oval(c, -20, 48, 60, 34, C.teal); circ(c, 38, -18, 14, C.sun); c.fillStyle = col; c.fillRect(-70, 48, 140, 40 - 26); c.restore(); };
      circ(c, 210, 92, 5, C.ink); if (peek) fr(x, C.sun); else { if (show) ghost(() => fr(x, '#fff')); fr(val, PC[p]); }
    }
    if (k === 'plate') { const pl = (a, col) => { const r = 26 + a * 92; circ(c, 210, 186, r, col); circ(c, 210, 186, r * .7, null, '#2a153322', 4); }; if (peek) pl(x, '#fff'); else { pl(val, PL[p]); if (show) circ(c, 210, 186, 26 + x * 92, null, '#fff', 6); } }
    if (k === 'peas') {
      circ(c, 210, 186, 116, '#fff'); circ(c, 210, 186, 96, '#F1EBDD'); const o = { seed: sd }, n = Math.round(x * 60);
      if (peek || show) { const pts = []; let g = 0; while (pts.length < n && g++ < 4000) { const a = rnd(o) * TAU, r = Math.sqrt(rnd(o)) * 88, q = [210 + Math.cos(a) * r, 186 + Math.sin(a) * r]; if (pts.every(z => hyp(z[0] - q[0], z[1] - q[1]) > 14)) pts.push(q); } for (const q of pts) { circ(c, q[0], q[1] + 2, 7, '#5E8F2B'); circ(c, q[0], q[1], 7, '#8CC043'); circ(c, q[0] - 2, q[1] - 2, 2, '#D3EE9A'); } }
      if (!peek) txt(c, Math.round(val * 60), 210, 186, 74, PC[p], { out: '#fff' });
    }
    if (k === 'egg') { box(c, 130, 200, 160, 100, 18, '#5F6B8A'); box(c, 122, 190, 176, 20, 10, '#7C89AB'); box(c, 288, 200, 90, 14, 7, C.ink); for (let i = 0; i < 5; i++) circ(c, 150 + i * 30, 186 - ((v.t * 40 + i * 17) % 40), 5, '#ffffff99'); oval(c, 210, m.lk ? 120 : 176, 24, 31, '#FFF1DC'); if (m.lk) line(c, 210, 152, 260, 172, C.ink, 5); const vis = m.t < 2 || m.lk; txt(c, vis ? (show ? E.u(val) : (Math.floor(val * 100) / 10).toFixed(1)) : '...', 330, 130, 44, C.ink); }
    if (k === 'juice') { const top = 110, H = 180; c.save(); c.beginPath(); c.moveTo(140, top); c.lineTo(280, top); c.lineTo(264, top + H); c.lineTo(156, top + H); c.closePath(); c.fillStyle = '#ffffff70'; c.fill(); c.clip(); c.fillStyle = C.deep; c.fillRect(130, top + H * (1 - val), 160, H); c.fillStyle = C.sun; c.fillRect(130, top + H * (1 - val), 160, 8); if (show) { c.fillStyle = '#fff'; c.fillRect(130, top + H * (1 - x) - 2, 160, 5); } c.restore(); poly(c, [[140, top], [156, top + H], [264, top + H], [280, top]], null, '#fff', 7); if (m.hp) line(c, 210, 70, 210, top + H * (1 - val), C.deep, 10 + (m.ht || 0) * 5); }
    if (!E.tap && !peek && !show) { box(c, 60, 326, 300, 14, 7, C.pap); circ(c, 60 + val * 300, 333, 17, PC[p], '#fff', 5); if (k !== 'peas' && !m.lk) txt(c, 'Slide, then lock it in', 210, 370, 16, C.pap, { body: 1 }); }
    if (peek) { box(c, 60, 326, 300 * (1 - m.t / E.show), 14, 7, C.sun); txt(c, 'Look closely', 210, 364, 20, C.pap); }
    if (m.lk && !show) txt(c, 'Locked. Waiting for ' + nm(1 - p), 210, 370, 18, C.sun);
    if (show) { txt(c, E.u(val), 105, 345, 26, C.pap); txt(c, 'It was ' + E.u(x), 105, 376, 16, C.pap, { body: 1 }); txt(c, '+' + m.s, 310, 354, 52, C.sun); }
  }
});
