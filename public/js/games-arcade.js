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
  tea: { t: () => 'Remember the tea, then pour the same strength', make: o => rr(o, .1, .92), err: (v, x) => Math.abs(v - x) * 100, k: 5, show: 1.7, u: v => v < .2 ? 'Milky' : v < .4 ? 'Pale' : v < .6 ? 'Proper' : v < .8 ? 'Strong' : 'Tar' },
  middle: { t: () => 'Put the lamp in the exact middle of the table', make: o => rr(o, .3, .7), err: (v, x) => Math.abs(v - x) * 100, k: 11, show: 0, u: (v, x) => Math.abs(v - x) < .005 ? 'Dead centre' : Math.round(Math.abs(v - x) * 300) + ' cm off' },
  tunnel: { t: () => 'Tap when the cat comes out the other side', make: o => rr(o, .26, .5), err: (v, x) => Math.abs(v - x) * 100, k: 7, show: 0, tap: 1, u: v => (v * 10).toFixed(2) + ' s' },
  juice: { t: x => `Hold to pour until the glass is ${Math.round(x * 100)}% full`, make: o => Math.round(rr(o, .5, .93) * 100) / 100, err: (v, x) => Math.abs(v - x) * 100, k: 7, show: 0, tap: 1, u: v => Math.round(v * 100) + '%' }
};
game({
  id: 'eyeball', name: 'Eyeball It', cat: 'arcade', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'lr', vw: 420, vh: 400, bg: '#9ADBC5', fixed: ['q'],
  line: 'Slice, pour, count and time things by gut feeling alone.',
  how: ['Six kitchen challenges, identical for both of you.', 'Slide with the arrows or your finger, then press the button to lock in.', 'Up to 100 points each for being exactly right. No tape measures.'],
  art: '<rect x="8" y="58" width="104" height="8" rx="4" fill="#FFF8E7"/><path d="M20 58V36q0-12 14-12h50q14 0 14 12v22z" fill="#C98A4B"/><path d="M26 58V38q0-8 10-8h46q10 0 10 8v20z" fill="#F6D9A0"/><path d="M71 14v50" stroke="#2A1533" stroke-width="3" stroke-dasharray="6 4"/><circle cx="44" cy="44" r="8" fill="#fff" stroke="#2A1533" stroke-width="2.500"/><circle cx="46" cy="44" r="3.600" fill="#2A1533"/><circle cx="96" cy="76" r="7" fill="#E63B2E"/><circle cx="24" cy="76" r="7" fill="#2A4BD8"/><path d="M24 76h72" stroke="#2A1533" stroke-width="3"/>',
  init(S) { const o = { seed: S.seed }; S.q = shuffle(o, Object.keys(EYE)).slice(0, 6).map(k => [k, EYE[k].make(o), ri(o, 1, 1e6)]); S.r = 0; S.ph = 0; S.w = 0; S.sum = [0, 0]; S.log = []; S.p = [this.me(0), this.me(0)]; },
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
    if (k === 'egg' || k === 'tunnel') m.v = m.t / 10; else if (k === 'juice') { if (m.hp) { m.ht = (m.ht || 0) + dt; m.v = Math.min(1, m.v + dt * (.1 + m.ht * .2)); if (m.v >= 1) this.lock(S, p); } else if (m.t < .1) m.v = 0; }
    else if (m.d && m.t > E.show) { m.ht = (m.ht || 0) + dt; m.v = clamp(m.v + m.d * dt * (.07 + Math.min(.55, m.ht * .5)), 0, 1); }
    if (m.t > this.pace + E.show) this.lock(S, p);
  },
  tick(S, dt) {
    const a = S.p[0], b = S.p[1];
    if (!S.ph) { if (a?.lk && b?.lk && a.r === S.r && b.r === S.r) { S.ph = 1; S.w = 3.4; S.sum = [S.sum[0] + a.s, S.sum[1] + b.s]; shout('good'); } }
    else { S.w -= dt; if (S.w <= 0) { if (S.r === 5) return finish(S, { win: winner(...S.sum), score: S.sum, line: 'Out of 600. The loaf has been informed.' }); S.r++; S.ph = 0; } }
  },
  hud: S => [S.sum[0], S.sum[1], 'Round ' + (S.r + 1) + ' of 6'], hold: .4,
  pads: S => { const k = S.q[S.r][0]; return k === 'egg' ? [['act', 'Lift it out', 1]] : k === 'tunnel' ? [['act', 'Now!', 1]] : k === 'juice' ? [['act', 'Hold to pour', 1]] : [['left', '◀'], ['act', 'Lock it in', 1], ['right', '▶']]; },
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
    if (k === 'tea') { const mix = a => `rgb(${lerp(244, 78, a) | 0},${lerp(226, 34, a) | 0},${lerp(198, 12, a) | 0})`, cup = (x, a) => { c.beginPath(); c.arc(x + 88, 186, 26, -1.5, 1.5); c.strokeStyle = '#fff'; c.lineWidth = 13; c.stroke(); circ(c, x, 186, 98, '#fff'); circ(c, x, 186, 82, mix(a)); oval(c, x - 26, 158, 24, 10, '#ffffff30', -.5); }; cup(200, peek ? x : val); if (show) { c.save(); c.beginPath(); c.rect(200, 80, 200, 220); c.clip(); circ(c, 200, 186, 82, mix(x)); c.restore(); line(c, 200, 104, 200, 268, '#fff', 4); } }
    if (k === 'middle') { const o = { seed: sd }, w = rr(o, 52, 80), X = 60 + x * 300, l = rr(o, 8, w * .8), r = rr(o, 8, w * .8); box(c, X - w, 214, w * 2, 16, 4, C.wood2); c.fillStyle = C.pink; c.fillRect(X - w + l, 214, w * 2 - l - r, 34); for (const q of [X - w + rr(o, 6, 26), X + w - rr(o, 6, 26)]) c.fillRect(q - 5, 230, 10, 70); c.fillStyle = C.wood; c.fillRect(X - w + 10, 248, 9, 52); c.fillRect(X + w - 19, 248, 9, 52); thing(c, 1, 60 + val * 300, 214, 1.5, p); if (show) { line(c, X, 100, X, 300, '#fff', 4); } }
    if (k === 'tunnel') { const s = 270 / x, X = 60 + s * (m.lk || show ? val : m.t / 10); c.fillStyle = C.wood; c.fillRect(v.L, 292, v.R - v.L, 10); const kit = () => { c.save(); c.translate(X, 272); c.scale(-1, 1); cat(c, 0, 0, 25, p, 0, false); c.restore(); }; kit(); sofa(c, 232, 232, 236, 0, PL[p], PC[p]); if (show) { line(c, 350, 130, 350, 300, '#fff', 4); kit(); } }
    if (k === 'juice') { const top = 110, H = 180; c.save(); c.beginPath(); c.moveTo(140, top); c.lineTo(280, top); c.lineTo(264, top + H); c.lineTo(156, top + H); c.closePath(); c.fillStyle = '#ffffff70'; c.fill(); c.clip(); c.fillStyle = C.deep; c.fillRect(130, top + H * (1 - val), 160, H); c.fillStyle = C.sun; c.fillRect(130, top + H * (1 - val), 160, 8); if (show) { c.fillStyle = '#fff'; c.fillRect(130, top + H * (1 - x) - 2, 160, 5); } c.restore(); poly(c, [[140, top], [156, top + H], [264, top + H], [280, top]], null, '#fff', 7); if (m.hp) line(c, 210, 70, 210, top + H * (1 - val), C.deep, 10 + (m.ht || 0) * 5); }
    if (!E.tap && !peek && !show) { box(c, 60, 326, 300, 14, 7, C.pap); circ(c, 60 + val * 300, 333, 17, PC[p], '#fff', 5); if (k !== 'peas' && !m.lk) txt(c, 'Slide, then lock it in', 210, 370, 16, C.pap, { body: 1 }); }
    if (peek) { box(c, 60, 326, 300 * (1 - m.t / E.show), 14, 7, C.sun); txt(c, 'Look closely', 210, 364, 20, C.pap); }
    if (m.lk && !show) txt(c, 'Locked. Waiting for ' + nm(1 - p), 210, 370, 18, C.sun);
    if (show) { txt(c, E.u(val, x), 105, 345, 26, C.pap); if (k !== 'middle') txt(c, 'It was ' + E.u(x), 105, 376, 16, C.pap, { body: 1 }); txt(c, '+' + m.s, 310, 354, 52, C.sun); }
  }
});


/* ---------------- Pancake Hockey ---------------- */
game({
  id: 'hockey', isNew: 1, name: 'Pancake Hockey', cat: 'arcade', kind: 'vs', mins: 2, auth: 'host', live: true, lay: 'arena', ctl: 'lrud', touch: 'drag your pan', hint: ['W A S D', 'arrow keys'], flip: 1, vw: 420, vh: 640, bg: '#2F8F83',
  line: 'Air hockey on the kitchen table, with frying pans.',
  how: ['Drag your pan around your half of the table, or steer it with the keys.', 'Knock the pancake off your partner&#39;s end. First to 5.', 'Dawdle and another pancake lands. Whoever is behind gets a bigger pan.'],
  art: '<rect x="8" y="6" width="104" height="78" rx="8" fill="#FFF8E7"/><path d="M60 6v78" stroke="#FF9FB2" stroke-width="4" stroke-dasharray="7 6"/><path d="M8 30h7v30H8z" fill="#E63B2E"/><path d="M105 30h7v30h-7z" fill="#2A4BD8"/><path d="M14 70L30 54" stroke="#2A1533" stroke-width="7" stroke-linecap="round"/><circle cx="36" cy="46" r="17" fill="#2A1533"/><circle cx="36" cy="46" r="11" fill="#E63B2E"/><path d="M108 18L96 30" stroke="#2A1533" stroke-width="7" stroke-linecap="round"/><circle cx="90" cy="38" r="17" fill="#2A1533"/><circle cx="90" cy="38" r="11" fill="#2A4BD8"/><g fill="#fff"><circle cx="33" cy="44" r="2.600"/><circle cx="40" cy="44" r="2.600"/><circle cx="87" cy="36" r="2.600"/><circle cx="94" cy="36" r="2.600"/></g><circle cx="63" cy="62" r="12" fill="#C98A4B"/><circle cx="63" cy="60" r="12" fill="#E9B872"/><rect x="59" y="56" width="8" height="8" rx="2" fill="#FFC22E"/><path d="M50 66l-6 4M50 58l-7 0" stroke="#2A1533" stroke-width="2.500" stroke-linecap="round"/>',
  who: (x, y) => +(y < 320),
  init(S) { S.sc = [0, 0]; S.b = []; S.t = 0; S.o = S.first; S.k = [[0, 0, 0, 0], [0, 0, 0, 0]]; S.d = [0, 1].map(p => ({ x: 210, y: p ? 100 : 540, vx: 0, vy: 0, tx: null, ty: 0 })); this.serve(S, S.first); },
  serve(S, p) { S.b.push({ x: 210, y: 320, vx: rr(S, -90, 90), vy: (p ? -1 : 1) * 170, w: .8 }); },
  rad: (S, p) => 34 + 5 * clamp(S.sc[1 - p] - S.sc[p], 0, 3),
  input(S, p, b, dn, x) {
    const d = S.d[p]; if (b === 'to') { if (Array.isArray(x)) { d.tx = clamp(+x[0] || 0, 0, 420); d.ty = clamp(+x[1] || 0, 0, 640); } return; }
    const i = ['left', 'right', 'up', 'down'].indexOf(b); if (i >= 0) { S.k[p][i] = dn ? 1 : 0; d.tx = null; }
  },
  point(S, p, x, y, e) {
    if (e === 'up') return; const n = performance.now(); App.loc['to' + p] = [x, y]; clearTimeout(App.loc.tT); const go = () => { App.loc.at = performance.now(); if (App.S === S) tell(p, 'to', [Math.round(x), Math.round(y)]); }, gap = 33 - (n - (App.loc.at || 0));
    // Online, send 30 a second, and always the last one, so the pan ends up where the finger did.
    if (online() && e === 'move' && gap > 0) App.loc.tT = setTimeout(go, gap); else go(); },
  tick(S, dt) {
    S.t += dt;
    S.d.forEach((d, p) => {
      const r = this.rad(S, p), k = S.k[p], ox = d.x, oy = d.y; let wx, wy, g = .2;
      if (d.tx != null) { const dx = d.tx - d.x, dy = d.ty - d.y, l = hyp(dx, dy) || 1, v = Math.min(820, l * 18); wx = dx / l * v; wy = dy / l * v; g = .6; } else { const a = k[1] - k[0], b = k[3] - k[2], l = hyp(a, b) || 1; wx = a / l * 430; wy = b / l * 430; }
      d.vx = lerp(d.vx, wx, g); d.vy = lerp(d.vy, wy, g); d.x = clamp(d.x + d.vx * dt, 14 + r, 406 - r); d.y = clamp(d.y + d.vy * dt, p ? 14 + r : 320 + r * .6, p ? 320 - r * .6 : 626 - r); d.vx = (d.x - ox) / dt; d.vy = (d.y - oy) / dt;
    });
    for (const b of S.b) {
      if (b.w > 0) { b.w -= dt; continue; }
      const f = Math.exp(-.2 * dt); b.vx *= f; b.vy *= f;
      for (let h = 0; h < 3; h++) {
        b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
        // Take the pans in alternate order. Always checking red first handed red most of the clashes.
        S.o ^= 1; for (const p of [S.o, 1 - S.o]) {
          const d = S.d[p], r = this.rad(S, p) + 20; let nx = b.x - d.x, ny = b.y - d.y, l = hyp(nx, ny); if (l >= r) continue; if (l < .01) { nx = 0; ny = p ? 1 : -1; l = 1; } nx /= l; ny /= l; b.x = d.x + nx * r; b.y = d.y + ny * r;
          const v = (b.vx - d.vx) * nx + (b.vy - d.vy) * ny; if (v < 0) { b.vx -= 1.92 * v * nx; b.vy -= 1.92 * v * ny; if (v < -90) { fx('boing'); fx('bits', { x: b.x - nx * 20, y: b.y - ny * 20, c: '#fff', n: 5 }); } if (v < -620) fx('shake', { v: 7 }); }
        }
        const mouth = Math.abs(b.x - 210) < 76; if (b.x < 34 || b.x > 386) { b.vx = (b.x < 34 ? 1 : -1) * Math.abs(b.vx) * .94; b.x = clamp(b.x, 34, 386); fx('tap'); }
        if (b.y < 14 || b.y > 626) b.x = clamp(b.x, 154, 266); if (!mouth && (b.y < 34 || b.y > 606)) { b.vy = (b.y < 34 ? 1 : -1) * Math.abs(b.vy) * .94; b.y = clamp(b.y, 34, 606); fx('tap'); }
      }
      const v = hyp(b.vx, b.vy); if (v > 860) { b.vx *= 860 / v; b.vy *= 860 / v; }
      b.q = v < 45 ? (b.q || 0) + dt : 0; if (b.q > 2.5) { const l = hyp(210 - b.x, 320 - b.y) || 1, k = rr(S, 190, 260); b.vx = (210 - b.x) / l * k + rr(S, -70, 70); b.vy = (320 - b.y) / l * k + (rnd(S) < .5 ? -1 : 1) * 90; b.q = 0; fx('boing'); fx('say', { x: b.x, y: b.y - 34, t: 'Flip!', z: 22 }); }
    }
    for (let i = 0; i < S.b.length; i++) for (let j = i + 1; j < S.b.length; j++) { const a = S.b[i], b = S.b[j], l = hyp(b.x - a.x, b.y - a.y) || 1; if (l > 40 || a.w > 0 || b.w > 0) continue; const nx = (b.x - a.x) / l, ny = (b.y - a.y) / l, o = (40 - l) / 2, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (v > 0) { a.vx -= v * nx; a.vy -= v * ny; b.vx += v * nx; b.vy += v * ny; } }
    const out = S.b.find(b => b.y < -24 || b.y > 664);
    if (out) { const w = out.y < 0 ? 0 : 1; S.b = S.b.filter(b => b !== out); S.sc[w]++; S.t = 0; fx('crash'); fx('shake', { v: 14 }); fx('bits', { x: 210, y: w ? 620 : 20, c: '#E9B872', n: 26, v: 260 }); fx('say', { x: 210, y: 320, t: S.sc[w] === 4 ? 'One more!' : 'Off the table!', c: PD[w], z: 38 }); if (S.sc[w] > 4) return finish(S, { win: w, score: S.sc, line: 'The floor has been fed.' }); if (!S.b.length) this.serve(S, 1 - w); }
    else if (S.t > 16 && S.b.length < 3) { S.t = 5; this.serve(S, S.sc[0] === S.sc[1] ? ri(S, 0, 1) : +(S.sc[1] > S.sc[0])); fx('pop'); fx('say', { x: 210, y: 270, t: 'Another one!', z: 34 }); }
  },
  hud: S => [S.sc[0], S.sc[1], 'First to 5'], pads: () => [],
  draw(c, S, v) {
    for (let i = Math.floor(v.L / 60); i < v.R / 60; i++) if (i & 1) { c.fillStyle = '#2A8176'; c.fillRect(i * 60, v.T, 60, v.B - v.T); }
    box(c, 0, 8, 420, 640, 26, '#1F6B61'); box(c, 0, 0, 420, 640, 26, C.wood2); box(c, 12, 12, 396, 616, 16, C.pap); c.save(); c.beginPath(); c.roundRect(12, 12, 396, 616, 16); c.clip();
    c.fillStyle = '#FF9FB23c'; for (let i = 0; i < 9; i += 2) c.fillRect(12 + i * 44, 12, 44, 616); for (let i = 0; i < 14; i += 2) c.fillRect(12, 12 + i * 44, 396, 44); c.restore();
    c.setLineDash([14, 12]); line(c, 20, 320, 400, 320, C.rose, 5); c.setLineDash([]); circ(c, 210, 320, 54, '#fff', C.rose, 5); circ(c, 210, 320, 36, null, '#F3D9DE', 3);
    for (const p of [0, 1]) { const y = p ? 0 : 624; box(c, 130, y, 160, 16, 0, PC[p]); for (const x of [130, 290]) circ(c, x, p ? 8 : 632, 11, C.ink); }
    S.d.forEach((d, p) => {
      const r = this.rad(S, p), a = (p ? -1 : 1) * 1.15 + (210 - d.x) * .0016 * (p ? 1 : -1), turn = v.turned || (p && isFace()) ? Math.PI : 0; oval(c, d.x + 4, d.y + 9, r, r, '#2a153326'); line(c, d.x + Math.cos(a) * r, d.y + Math.sin(a) * r, d.x + Math.cos(a) * (r + 34), d.y + Math.sin(a) * (r + 34), C.ink, 13); circ(c, d.x, d.y, r, C.ink); circ(c, d.x, d.y, r - 6, '#4A3358');
      let n = null, best = 1e9; for (const b of S.b) { const l = hyp(b.x - d.x, b.y - d.y); if (l < best) { best = l; n = b; } } const q = turn ? -1 : 1; cushion(c, d.x, d.y, r * .56, p, { rot: turn, mood: best < 95 ? 'push' : 'ok', lx: n ? q * clamp((n.x - d.x) / 90, -1, 1) : 0, ly: n ? q * clamp((n.y - d.y) / 90, -1, 1) : 0 });
      if (online() && p === App.me && App.loc['to' + p] && d.tx != null) circ(c, clamp(App.loc['to' + p][0], 14 + r, 406 - r), clamp(App.loc['to' + p][1], p ? 14 + r : 320 + r * .6, p ? 320 - r * .6 : 626 - r), r, null, PC[p] + '66', 4);
    });
    for (const b of S.b) { const h = b.w > 0 ? 1 + b.w * 1.4 : 1; oval(c, b.x + 3 * h, b.y + 6 * h, 20, 20, '#2a153330'); c.save(); c.translate(b.x, b.y); c.scale(h, h); c.rotate(b.x * .02); circ(c, 0, 0, 20, '#A8662B'); circ(c, 0, -1, 18, '#E9B872'); circ(c, -5, -5, 9, '#F2CB8D'); box(c, -6, -6, 12, 12, 3, C.sun, C.deep, 1.5); c.restore(); }
  }
});

/* ---------------- Hoover Duel ---------------- */
/* A cord is a string: three characters per point, so it stays small on the wire. Three spaces mark a gap. */
const cordPt = (x, y) => { const n = Math.round(clamp(x, 0, 600)) * 601 + Math.round(clamp(y, 0, 600)); return String.fromCharCode(35 + n % 90, 35 + (n / 90 | 0) % 90, 35 + (n / 8100 | 0)); };
const cords = [{ s: '', l: [] }, { s: '', l: [] }];
function cord(p, s) {
  const k = cords[p]; if (!s.startsWith(k.s)) { k.s = ''; k.l = []; }
  for (let i = k.s.length; i < s.length; i += 3) { if (s[i] === ' ') { k.l.push(null); continue; } const n = s.charCodeAt(i) - 35 + 90 * (s.charCodeAt(i + 1) - 35) + 8100 * (s.charCodeAt(i + 2) - 35); k.l.push([n / 601 | 0, n % 601]); }
  k.s = s; return k.l;
}
game({
  id: 'hoover', isNew: 1, name: 'Hoover Duel', cat: 'arcade', kind: 'vs', mins: 2, auth: 'host', live: true, lay: 'arena', ctl: 'two', asis: 1, vw: 600, vh: 600, bg: '#8F74D6',
  line: 'Two vacuum cleaners, two endless cords. Touch a cord and you are unplugged.',
  how: ['You never stop. Hold a button to steer, let go to go straight.', 'Your cord stays on the floor. Hitting any cord, even your own, ends the round. Slip through the gaps.', 'The plug clears every cord. The sock clogs your partner&#39;s steering. First to 4.'],
  art: '<rect width="120" height="90" fill="#C9B3F5"/><path d="M4 74C40 78 60 60 46 42S14 34 26 18s40-8 50 0" fill="none" stroke="#A01C15" stroke-width="7" stroke-linecap="round"/><path d="M4 74C40 78 60 60 46 42S14 34 26 18s40-8 50 0" fill="none" stroke="#E63B2E" stroke-width="4" stroke-linecap="round"/><path d="M116 14c-22 0-30 22-20 34s2 30-22 28" fill="none" stroke="#172C8C" stroke-width="7" stroke-linecap="round"/><path d="M116 14c-22 0-30 22-20 34s2 30-22 28" fill="none" stroke="#2A4BD8" stroke-width="4" stroke-linecap="round"/><circle cx="82" cy="22" r="13" fill="#2A1533"/><circle cx="82" cy="22" r="9" fill="#E63B2E"/><circle cx="66" cy="74" r="13" fill="#2A1533"/><circle cx="66" cy="74" r="9" fill="#2A4BD8"/><g fill="#fff"><circle cx="79" cy="20" r="2.400"/><circle cx="85" cy="20" r="2.400"/><circle cx="63" cy="72" r="2.400"/><circle cx="69" cy="72" r="2.400"/></g>',
  init(S) { S.sc = [0, 0]; S.r = 0; this.fresh(S); },
  fresh(S) { S.t = 0; S.stop = 0; S.c = ['', '']; S.it = 0; S.nx = 5; const y = rr(S, 210, 390); S.d = [0, 1].map(p => ({ x: p ? 520 : 80, y: p ? 600 - y : y, a: p ? Math.PI : 0, l: S.d?.[p].l || 0, r: S.d?.[p].r || 0, g: rr(S, 1.2, 2.2), lx: -99, ly: -99, rev: 0, out: 0 })); },
  input(S, p, b, dn) { S.d[p][b === 'left' ? 'l' : 'r'] = dn ? 1 : 0; },
  tick(S, dt) {
    if (S.stop > 0) { S.stop -= dt; if (S.stop <= 0) { if (Math.max(...S.sc) > 3) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'The carpet has never looked worse.' }); S.r++; this.fresh(S); } return; }
    S.t += dt; const v = Math.min(215, 128 + S.t * 3.6);
    S.d.forEach((d, p) => {
      d.rev -= dt; d.a += (d.r - d.l) * (d.rev > 0 ? -1 : 1) * 3.2 * dt; d.x += Math.cos(d.a) * v * dt; d.y += Math.sin(d.a) * v * dt; d.g -= dt; if (d.g < -34 / v) d.g = rr(S, 1.2, 2.4);
      if (hyp(d.x - d.lx, d.y - d.ly) >= 9) { S.c[p] += d.g > 0 ? cordPt(d.x, d.y) : S.c[p].endsWith('   ') ? '' : '   '; d.lx = d.x; d.ly = d.y; }
    });
    const [a, b] = S.d; if (hyp(a.x - b.x, a.y - b.y) < 24) a.out = b.out = 1;
    S.d.forEach((d, p) => { if (d.x < 20 || d.y < 20 || d.x > 580 || d.y > 580) d.out = 1; for (const q of [0, 1]) { const l = cord(q, S.c[q]), n = l.length - (q === p ? 4 : 0); for (let i = 0; i < n; i++) if (l[i] && Math.abs(l[i][0] - d.x) < 12 && hyp(l[i][0] - d.x, l[i][1] - d.y) < 12) { d.out = 1; break; } } });
    S.nx -= dt; if (S.nx <= 0 && !S.it) { let x, y, g = 0; do { x = rr(S, 80, 520); y = rr(S, 80, 520); } while (g++ < 20 && S.d.some(d => hyp(d.x - x, d.y - y) < 130)); S.it = [ri(S, 0, 1), x, y]; fx('pop'); }
    if (S.it) S.d.forEach((d, p) => { if (!S.it || hyp(d.x - S.it[1], d.y - S.it[2]) > 32) return; if (S.it[0]) { S.d[1 - p].rev = 3.5; fx('say', { x: S.d[1 - p].x, y: S.d[1 - p].y - 36, t: 'Clogged!', c: C.tom }); } else { S.c = ['', '']; for (const q of S.d) q.lx = -99; fx('say', { x: 300, y: 300, t: 'Unplugged and tidy', z: 34 }); } fx('best'); S.it = 0; S.nx = 6; });
    if (a.out || b.out) { S.stop = 1.7; const w = a.out && b.out ? -1 : a.out ? 1 : 0; if (w >= 0) S.sc[w]++; for (const d of S.d) if (d.out) fx('bits', { x: d.x, y: d.y, c: C.sun, n: 24, v: 240 }); fx('burn'); fx('shake', { v: 14 }); fx('say', { x: 300, y: 280, t: w < 0 ? 'Both unplugged' : nm(w) + ' keeps the power', z: 36 }); }
  },
  hud: S => [S.sc[0], S.sc[1], 'First to 4'], pads: () => [['left', '↺'], ['right', '↻']],
  draw(c, S, v) {
    box(c, -8, -8, 616, 616, 22, '#6B52AD'); box(c, 0, 0, 600, 600, 16, C.lil); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { c.save(); c.translate(30 + i * 60, 30 + j * 60); c.rotate(Math.PI / 4); c.fillStyle = (i + j) & 1 ? '#BFA6F0' : '#D3C1F9'; c.fillRect(-13, -13, 26, 26); c.restore(); } box(c, 9, 9, 582, 582, 10, null, C.pap, 4);
    for (const [k, w] of [[PD, 9], [PC, 5]]) for (const p of [0, 1]) { const l = cord(p, S.c[p]); c.beginPath(); let up = true; for (const q of l) { if (!q) { up = true; continue; } up ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); up = false; } if (!up && S.d[p].g > 0) c.lineTo(S.d[p].x, S.d[p].y); c.strokeStyle = k[p]; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
    if (S.it) { const [k, x, y] = S.it, s = 1 + Math.sin(v.t * 6) * .07; c.save(); c.translate(x, y); c.scale(s, s); circ(c, 0, 0, 24, C.pap, C.ink, 4); if (k) { c.scale(.75, .75); poly(c, [[-9, -18], [7, -18], [7, 2], [17, 8], [14, 18], [0, 17], [-9, 6]], C.tom); line(c, -6, -11, 5, -11, '#fff', 4); } else { box(c, -8, -7, 16, 15, 4, C.teal); line(c, -4, -8, -4, -14, C.ink, 4); line(c, 4, -8, 4, -14, C.ink, 4); line(c, 0, 8, 0, 15, C.teal, 5); } c.restore(); }
    S.d.forEach((d, p) => { oval(c, d.x + 3, d.y + 6, 19, 19, '#2a153333'); c.save(); c.translate(d.x, d.y); c.rotate(d.a); box(c, 6, -17, 15, 34, 6, C.ink); c.restore(); circ(c, d.x, d.y, 18, C.ink); cushion(c, d.x, d.y, 11, p, { mood: d.out ? 'sad' : d.rev > 0 ? 'wow' : 'ok', lx: Math.cos(d.a), ly: Math.sin(d.a), rot: d.out ? v.t * 6 : 0 }); if (d.rev > 0) txt(c, '?', d.x, d.y - 32 + Math.sin(v.t * 12) * 3, 26, C.tom, { out: '#fff' }); });
  }
});

/* ---------------- Five Seconds Flat ---------------- */
/* Tiny one-button challenges. go() rolls the details from the shared seed, dn/up react to the button,
   st() runs every frame, end() decides what happens when time runs out. m.k: 0 playing, 1 done it, 2 blew it. */
const tri = x => { x = ((x % 2) + 2) % 2; return x < 1 ? x : 2 - x; };
const MICRO = {
  swat: {
    s: 'Swat the fly!', T: 4.8, bg: C.mint, at: (q, t) => [210 + Math.sin(t * 2.3 + q.a) * 140, 226 + Math.sin(t * 3.4 + q.b) * 92],
    go(o) { let q, ok; do { q = { a: rr(o, 0, TAU), b: rr(o, 0, TAU) }; ok = 0; for (let t = 1.1; t < 4; t += .05) if (hyp(this.at(q, t)[0] - 210, this.at(q, t)[1] - 226) < 24) ok = 1; } while (!ok); return q; },
    dn(m, q) { const [x, y] = this.at(q, m.t); m.k = hyp(x - 210, y - 226) < 46 ? 1 : 2; },
    d(c, m, q, v) { box(c, 40, 100, 340, 230, 14, C.sky, '#fff', 12); line(c, 210, 100, 210, 330, '#fff', 8); c.setLineDash([9, 8]); circ(c, 210, 226, 46, '#ffffff66', C.ink, 4); c.setLineDash([]); const [x, y] = this.at(q, m.t), f = m.k ? 0 : Math.sin(v.t * 70) * 7; if (m.k) { line(c, 210, 226, 330, 380, C.wood2, 10); box(c, 162, 184, 96, 84, 18, C.tom, PD[0], 4); for (let i = 0; i < 4; i++) { line(c, 172, 200 + i * 18, 248, 200 + i * 18, PD[0], 3); } } if (m.k !== 1) { oval(c, x - 9, y - 7 + f * .4, 9, 5, '#ffffffcc', -.5); oval(c, x + 9, y - 7 - f * .4, 9, 5, '#ffffffcc', .5); oval(c, x, y, 8, 11, C.ink); circ(c, x - 4, y - 9, 3, C.tom); circ(c, x + 4, y - 9, 3, C.tom); } }
  },
  candles: {
    s: 'Blow them all out!', T: 4, bg: '#4A2A6B', pad: 'Puff, puff', go: () => ({}), dn(m) { m.n++; if (m.n > 13) m.k = 1; },
    d(c, m, q, v) { box(c, 70, 250, 280, 96, 16, C.pink); box(c, 70, 250, 280, 30, [16, 16, 0, 0], '#fff'); for (let i = 0; i < 7; i++) circ(c, 90 + i * 40, 281, 14, '#fff'); oval(c, 210, 350, 170, 16, C.pap); for (let i = 0; i < 7; i++) { const x = 96 + i * 38, on = m.n < i * 2 + 2; box(c, x - 6, 196, 12, 56, 3, TINTS[i % 6]); if (on) { const w = m.n > i * 2 ? .6 : 1, b = Math.sin(v.t * 20 + i) * 3; circ(c, x, 180, 24 * w, '#FFC22E30'); oval(c, x + b, 180, 7 * w, 14 * w, C.deep); oval(c, x + b, 184, 3.5 * w, 7 * w, '#fff'); } else circ(c, x + Math.sin(v.t * 3 + i) * 5, 176 - (v.t * 20 + i * 9) % 26, 5, '#ffffff40'); } }
  },
  nope: {
    s: 'Do not press it.', T: 4.4, bg: C.sun, pad: 'Do not', go: o => ({ w: ri(o, 0, 4) }), dn(m) { m.k = 2; }, end: () => 1,
    d(c, m, q, v) { box(c, 100, 270, 220, 70, 14, C.ink); oval(c, 210, 268, 92, 26, '#5B4168'); const h = m.k === 2 ? 14 : 44; c.fillStyle = PD[0]; c.fillRect(140, 262 - h, 140, h); oval(c, 210, 262, 70, 20, PD[0]); oval(c, 210, 262 - h, 70, 20, C.tom); oval(c, 194, 256 - h, 26, 6, '#ffffff66'); if (m.t > 1.3 && !m.k) { const s = ['Go on. Just once.', 'Nobody would know.', 'It is probably fine.', 'Your partner did.', 'It looks so soft.'][q.w]; box(c, 90, 118, 240, 48, 20, '#fff'); poly(c, [[196, 164], [224, 164], [210, 184]], '#fff'); txt(c, s, 210, 143, 21); } }
  },
  lift: {
    s: '', T: 4.8, bg: '#B9C4D6', pad: 'Get out', cmd: q => 'Get out at floor ' + q.f, go: o => { const s = ri(o, 0, 8); return { s, f: (s + ri(o, 4, 9)) % 9 + 1 }; }, fl: (q, t) => (Math.floor(t * 3.1) + q.s) % 9 + 1, dn(m, q) { m.k = this.fl(q, m.t) === q.f ? 1 : 2; },
    d(c, m, q) { const f = this.fl(q, m.t), o = m.k === 1 ? 56 : m.k ? 12 : 0; box(c, 100, 110, 220, 236, 6, '#6B7890'); box(c, 116, 176, 188, 170, 2, '#FFE9A8'); c.save(); c.beginPath(); c.rect(116, 176, 188, 170); c.clip(); c.fillStyle = '#93A1BA'; c.fillRect(116 - o, 176, 93, 170); c.fillRect(211 + o, 176, 93, 170); c.fillStyle = '#7F8EA8'; c.fillRect(200 - o, 176, 9, 170); c.fillRect(211 + o, 176, 9, 170); c.restore(); box(c, 160, 118, 100, 50, 8, C.ink); txt(c, f, 210, 144, 38, f === q.f ? C.sun : C.tom); }
  },
  hurdle: {
    s: 'Mind the cats!', T: 5, bg: C.pink, pad: 'Jump', go: o => { const a = rr(o, 1.3, 1.8); return { o: [a, a + rr(o, 1, 1.7)] }; }, dn(m) { if (!(m.a > 0)) { m.a = .66; fx('boing'); } }, y: m => m.a > 0 ? Math.sin(m.a / .66 * Math.PI) * 82 : 0,
    st(m, q, dt) { if (m.a > 0) m.a -= dt; if (q.o.some(o => Math.abs(m.t - o) < .1) && this.y(m) < 32) m.k = 2; else if (m.t > q.o[1] + .35) m.k = 1; },
    d(c, m, q, v, p) { c.fillStyle = C.wood; c.fillRect(v.L, 316, v.R - v.L, 90); c.fillStyle = C.wood2; for (let i = -1; i < 9; i++) c.fillRect(i * 70 - (m.t * 200) % 70, 316, 4, 90); for (const o of q.o) { const x = 130 + (o - m.t) * 280; if (x > v.L - 40 && x < v.R + 40) cat(c, x, 300, 25, 1, 0, m.k !== 2); } const y = this.y(m); oval(c, 130, 320, 30 - y * .1, 7, '#2a153330'); cushion(c, 130, 284 - y, 33, p, { mood: m.k === 2 ? 'sad' : y ? 'wow' : 'ok', lx: 1, rot: y * .003 }); }
  },
  pump: {
    s: 'Hold until the ring!', T: 5.5, bg: C.sky, pad: 'Hold to blow', go: o => ({ z: rr(o, .5, .82), v: rr(o, .3, .44) }), dn(m) { m.h = 1; }, up(m, q) { if (!m.h) return; m.k = m.b >= q.z - .06 && m.b <= q.z + .075 ? 1 : 2; }, st(m, q, dt) { if (m.h) { m.b += dt * q.v; if (m.b > 1) m.k = 2; } },
    d(c, m, q, v, p) { const r = 24 + m.b * 118, pop = m.b > 1; line(c, 210, 230, 210, 372, C.ink, 4); c.lineWidth = 4; circ(c, 210, 226, 24 + q.z * 118, '#ffffff40', '#fff', 15); if (pop) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9; oval(c, 210 + Math.cos(a) * 100, 226 + Math.sin(a) * 90, 18, 9, PC[p], a); } txt(c, 'Pop', 210, 226, 50, C.ink); } else { const w = m.h && !m.k ? Math.sin(v.t * 50) * m.b * 3 : 0; circ(c, 210 + w, 226, r, PC[p] + 'E6'); oval(c, 210 - r * .35 + w, 226 - r * .4, r * .2, r * .3, '#ffffff80', .5); } }
  },
  toast: {
    s: 'Catch the toast!', T: 4.6, bg: '#F6D9A0', pad: 'Catch', go: o => ({ p: rr(o, 1.1, 3.5) }), dn(m, q) { const u = m.t - q.p; m.k = u > .05 && u < .68 ? 1 : 2; if (u <= .05) m.e = 1; },
    d(c, m, q, v) { const u = m.t - q.p, h = u > 0 && u < .78 ? Math.sin(u / .78 * Math.PI) * 150 : 0, sh = u < 0 && u > -.7 && Math.sin(v.t * 40) > 0 ? 2 : 0; c.fillStyle = C.wood2; c.fillRect(v.L, 338, v.R - v.L, 90); if (h > 0 || u < 0) { const y = 236 - h; box(c, 176, y, 68, 64, [22, 22, 6, 6], '#A8662B'); box(c, 182, y + 6, 56, 54, [18, 18, 4, 4], '#F2CB8D'); } box(c, 120 + sh, 246, 180, 96, 24, '#93A1BA', C.ink, 4); box(c, 160 + sh, 242, 100, 10, 5, C.ink); box(c, 306 + sh, u < 0 ? 300 : 262, 18, 22, 5, C.ink); if (m.k) { const y = m.k === 1 ? 210 - h : 180; line(c, 330, 380, 246, y + 26, PC[1], 20); circ(c, 240, y + 24, 20, PL[1]); } txt(c, u < 0 ? '...' : '', 210, 296, 30, '#fff'); }
  },
  creep: {
    s: 'Creep past Grandma!', T: 6.4, bg: '#3B2A6B', pad: 'Hold to creep', go: o => { const a = rr(o, .9, 1.7), b = a + rr(o, 1.6, 2.4); return { w: [[a, a + .85], [b, b + .85]] }; }, look: (q, t) => q.w.some(w => t > w[0] && t < w[1]), dn(m) { m.h = 1; }, up(m) { m.h = 0; }, st(m, q, dt) { if (m.h) { m.b += dt * .4; m.o = (m.o || 0) + dt; } if (m.h && this.look(q, m.t - .2) && this.look(q, m.t)) m.k = 2; else if (m.b >= 1) m.k = 1; },
    d(c, m, q, v, p) { const L = this.look(q, m.t), w = !L && this.look(q, m.t + .28); c.fillStyle = '#2C1E54'; c.fillRect(v.L, 320, v.R - v.L, 90); if (L) { c.globalAlpha = .45; poly(c, [[330, 150], [v.L, 210], [v.L, 380], [330, 200]], '#FFE9A8'); c.globalAlpha = 1; } box(c, 292, 180, 96, 144, 20, C.wood2); circ(c, 340, 158, 34, '#F6D2B8'); circ(c, 340, 122, 17, '#D9D4E6'); c.beginPath(); c.arc(340, 152, 36, Math.PI, 0); c.fillStyle = '#D9D4E6'; c.fill(); if (L) { for (const x of [326, 350]) { circ(c, x, 162, 11, '#fff', C.ink, 3); circ(c, x - 3, 163, 4, C.ink); } } else txt(c, w ? '!' : 'Zzz', w ? 340 : 372, w ? 84 : 98, w ? 44 : 24, w ? C.tom : '#fff'); box(c, 300, 192, 80, 60, 12, C.rose); const x = 60 + m.b * 210; cushion(c, x, 292 - Math.abs(Math.sin((m.o || 0) * 9)) * 7, 28, p, { mood: m.k === 2 ? 'wow' : m.h ? 'push' : 'sleep', lx: 1 }); box(c, 270, 306, 36, 14, 4, C.pap); circ(c, 288, 300, 10, '#A8662B'); }
  },
  needle: {
    s: 'Thread the needle!', T: 4.8, bg: C.rose, pad: 'Poke', go: o => ({ a: rr(o, 0, TAU), w: rr(o, 3, 4.2) }), y: (q, t) => 230 + Math.sin(t * q.w + q.a) * 96, dn(m, q) { m.k = Math.abs(this.y(q, m.t) - 230) < 19 ? 1 : 2; },
    d(c, m, q, v, p) { const y = this.y(q, m.t), e = m.k === 1 ? 372 : m.k ? 286 : 200 + Math.sin(v.t * 9) * 6; c.beginPath(); c.moveTo(v.L, y + 40); c.bezierCurveTo(80, y - 40, 120, y + 50, e, y); c.strokeStyle = PC[p]; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); line(c, 310, 290, 310, 384, '#DDE3EE', 16); box(c, 294, 180, 32, 116, 16, null, '#DDE3EE', 13); if (m.k === 1) line(c, 310, y, 372, y, PC[p], 8); }
  },
  sheep: {
    s: 'Tap once per sheep!', T: 5, bg: '#8CC043', pad: 'Baa', go: o => ({ n: ri(o, 3, 7), sd: ri(o, 1, 1e6) }), dn(m, q) { m.n++; if (m.n > q.n) m.k = 2; }, end: (m, q) => m.n === q.n,
    d(c, m, q, v) { const o = { seed: q.sd }, cells = shuffle(o, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, q.n); c.fillStyle = '#79AD35'; for (let i = 0; i < 20; i++) c.fillRect(v.L + (i * 97) % (v.R - v.L), 90 + (i * 61) % 270, 4, 12); for (const i of cells) { const x = 90 + (i % 3) * 120 + rr(o, -22, 22), y = 138 + (i / 3 | 0) * 84 + rr(o, -10, 10), b = Math.abs(Math.sin(v.t * 4 + i)) * 4; for (const l of [-14, -5, 8, 16]) line(c, x + l, y + 12, x + l, y + 29, C.ink, 5); for (const [a, d] of [[-18, 0], [-6, -11], [9, -11], [19, 0], [8, 9], [-8, 9], [0, 0]]) circ(c, x + a, y + d - b, 14, '#fff'); oval(c, x - 27, y - 5 - b, 10, 13, C.ink); circ(c, x - 30, y - 8 - b, 2.4, '#fff'); } txt(c, m.n, 380, 366, 46, C.pap, { out: C.ink }); }
  },
  sugar: {
    s: 'Drop it in the tea!', T: 4.8, bg: '#E9B872', pad: 'Drop', go: o => ({ a: rr(o, 0, 2), v: rr(o, 1, 1.35), x: rr(o, 130, 290) }), x: (q, t) => 40 + 340 * tri(t * q.v + q.a), dn(m, q) { if (m.e) return; m.e = 1; m.a = this.x(q, m.t); m.b = m.t; }, st(m, q) { if (m.e && m.t - m.b > .42) m.k = Math.abs(m.a - q.x) < 36 ? 1 : 2; },
    d(c, m, q, v) { c.fillStyle = C.wood2; c.fillRect(v.L, 340, v.R - v.L, 90); line(c, v.L, 104, v.R, 104, C.ink, 5); const x = m.e ? m.a : this.x(q, m.t), y = m.e ? 130 + Math.min(1, ((m.k ? .43 : m.t - m.b) / .42) ** 2) * (m.k === 2 ? 196 : 160) : 130; const X = this.x(q, m.t); line(c, X - 14, 104, X - 14, 122, C.ink, 5); line(c, X + 14, 104, X + 14, 122, C.ink, 5); if (m.k !== 1) box(c, x - 13, y - 13, 26, 26, 4, '#fff', '#D9CDB4', 3); thing(c, 0, q.x, 342, 1.7, 1); oval(c, q.x, 281, 31, 7, '#A8662B'); if (m.k === 1) for (const a of [-1, 0, 1]) circ(c, q.x + a * 22, 258 - Math.abs(a - 1) * 9, 7, '#A8662B'); }
  },
  socks: {
    s: 'Tap when they match!', T: 5.4, bg: C.lil, pad: 'Match', go(o) { const a = ri(o, 0, 4), l = []; let k = ri(o, 3, 6); for (let i = 0; i < 12; i++) { let x; do x = ri(o, 0, 4); while (x === l[i - 1] || x === a); l.push(i === k ? a : x); if (i === k) k += 4; } return { a, l }; }, i: (q, t) => q.l[Math.max(0, Math.floor(t / .52))] ?? 0, dn(m, q) { m.k = this.i(q, m.t) === q.a || this.i(q, m.t - .12) === q.a ? 1 : 2; },
    sock(c, x, k) { c.save(); c.translate(x, 226); c.scale(3.1, 3.1); c.beginPath(); c.moveTo(-14, -26); c.lineTo(8, -26); c.lineTo(8, 4); c.lineTo(22, 12); c.quadraticCurveTo(27, 27, 12, 26); c.quadraticCurveTo(-10, 22, -14, 8); c.closePath(); c.fillStyle = ['#E63B2E', '#2A4BD8', '#2F8F83', '#FFC22E', '#fff'][k]; c.fill(); c.save(); c.clip(); c.fillStyle = k === 4 ? C.ink : '#fff'; if (k === 0) for (let i = -3; i < 4; i++) c.fillRect(-20, i * 9, 60, 4); if (k === 1) for (let i = -3; i < 5; i++) for (let j = -2; j < 4; j++) { c.beginPath(); c.arc(j * 9, i * 9, 2.4, 0, TAU); c.fill(); } if (k === 2) for (let i = -3; i < 5; i++) c.fillRect(i * 9, -30, 3.5, 70); if (k === 3) for (let i = -4; i < 5; i++) for (let j = -3; j < 5; j++) if ((i + j) & 1) c.fillRect(j * 7, i * 7, 7, 7); if (k === 4) c.fillRect(-20, -8, 60, 14); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.stroke(); c.restore(); },
    d(c, m, q, v) { line(c, v.L, 128, v.R, 118, C.ink, 4); for (const x of [104, 296]) box(c, x - 8, 112, 14, 36, 4, C.wood); this.sock(c, 110, q.a); this.sock(c, 302, this.i(q, m.t)); }
  }
};
game({
  id: 'flat', isNew: 1, name: 'Five Seconds Flat', cat: 'arcade', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'act', vw: 420, vh: 400, bg: '#9ADBC5', fixed: ['q'],
  line: 'Ten tiny emergencies, about five seconds each. One button.',
  how: ['Read the order, then do it. Sometimes you tap, sometimes you hold, sometimes you must not.', 'You both get the same emergency at the same time. A point each if you manage it.', 'They get faster. The tenth is worth 3, and a tie goes to sudden death.'],
  art: '<rect width="120" height="90" fill="#FF9FB2"/><circle cx="60" cy="50" r="33" fill="#2A1533"/><circle cx="60" cy="50" r="26" fill="#fff"/><path d="M60 50V24a26 26 0 0 1 25 33z" fill="#FFC22E"/><path d="M60 50V31M60 50l12 6" stroke="#2A1533" stroke-width="4.500" stroke-linecap="round"/><rect x="54" y="6" width="12" height="12" rx="3" fill="#2A1533"/><path d="M86 20l7-7" stroke="#2A1533" stroke-width="6" stroke-linecap="round"/><g transform="translate(20 24)"><rect x="-12" y="-9" width="24" height="24" rx="7" fill="#A8662B"/><rect x="-8" y="-5" width="16" height="17" rx="4" fill="#F2CB8D"/></g><ellipse cx="101" cy="68" rx="14" ry="6" fill="#A01C15"/><ellipse cx="101" cy="63" rx="14" ry="6" fill="#E63B2E"/><g transform="translate(20 70)"><ellipse cx="-6" cy="-6" rx="7" ry="4" fill="#fff"/><ellipse cx="6" cy="-6" rx="7" ry="4" fill="#fff"/><ellipse rx="5" ry="8" fill="#2A1533"/></g>',
  init(S) { const o = { seed: S.seed }, l = shuffle(o, Object.keys(MICRO)); S.q = [...l, ...shuffle(o, l).slice(0, S.solo ? 10 : 2), ...(S.solo ? shuffle(o, l) : [])].map(k => [k, MICRO[k].go(o)]); S.r = 0; S.ph = 0; S.w = 0; S.sum = [0, 0]; S.p = [this.me(0), this.me(0)]; },
  me: r => ({ r, t: -1.15, k: 0, kt: 0, n: 0, h: 0, a: 0, b: 0, e: 0 }), worth: S => S.r === 9 && !S.solo ? 3 : 1, pace: S => 1 + S.r * (S.solo ? .065 : .045),
  input(S, p, b, dn) { const m = S.p[p]; if (b !== 'act' || m.k || S.ph || m.r !== S.r || m.t < 0) return; const [k, q] = S.q[S.r], M = MICRO[k], n = m.n; if (dn) M.dn(m, q); else M.up?.(m, q); if (!m.k && m.n > n) fx('tick'); this.after(m); },
  /* Playing apart: rounds finished, less the ones that went well. */
  slips: S => S.r + (S.ph ? 1 : 0) - S.sum[App.me],
  after(m) { if (m.k && !m.kt) { m.kt = .001; fx(m.k === 1 ? 'best' : 'bad'); } },
  step(S, p, dt) {
    let m = S.p[p]; if (m.r !== S.r) m = S.p[p] = this.me(S.r); if (S.ph) return; if (m.k) { m.kt += dt; return; } const [k, q] = S.q[S.r], M = MICRO[k]; m.t += dt * (m.t < 0 ? 1 : this.pace(S)); if (m.t < 0) return;
    if (held.has(p + 'act') && !m.h && M.up && m.t < .05) M.dn(m, q); M.st?.(m, q, dt * this.pace(S)); if (!m.k && m.t > M.T) m.k = M.end?.(m, q) ? 1 : 2; this.after(m);
  },
  tick(S, dt) {
    const [a, b] = S.p; if (!S.ph) { if (a?.k && b?.k && a.r === S.r && b.r === S.r) { S.ph = 1; S.w = 1.5; const n = this.worth(S); S.sum = [S.sum[0] + (a.k === 1 ? n : 0), S.sum[1] + (b.k === 1 ? n : 0)]; } return; }
    S.w -= dt; if (S.w > 0) return; if (S.solo && (this.slips(S) > 2 || S.r === 29)) return finish(S, {}); if (!S.solo && S.r >= 9 && (S.sum[0] !== S.sum[1] || S.r === 13)) return finish(S, { win: winner(...S.sum), score: S.sum, line: 'The flat survived. The toast did not.' }); S.r++; S.ph = 0;
  },
  hud: S => [S.sum[0], S.sum[1], S.solo ? ['No mistakes yet', 'One mistake', 'Two mistakes', 'Three mistakes'][byId('flat').slips(S)] : S.r < 9 ? 'Number ' + (S.r + 1) + ' of 10' : S.r === 9 ? 'Last one, for 3' : 'Sudden death'], hold: .3, pads: S => [['act', MICRO[S.q[S.r][0]].pad || 'Tap']],
  draw(c, S, v) {
    const p = v.p, m = S.p[p], [k, q] = S.q[S.r], M = MICRO[k], cmd = M.cmd ? M.cmd(q) : M.s; if (!m) return; c.fillStyle = M.bg; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T); const cur = m.r === S.r ? m : this.me(S.r);
    if (cur.t < 0) { const s = Math.min(1, (cur.t + 1.15) * 6); c.fillStyle = C.ink; c.fillRect(v.L, 130, v.R - v.L, 150); c.save(); c.translate(210, 205); c.scale(s, s); c.rotate(-.03); wrapTxt(c, cmd, 0, 0, 380, 46, C.sun); c.restore(); if (S.r === 9 && !S.solo) txt(c, 'Worth 3 points', 210, 310, 24, C.ink, { out: C.pap }); return; }
    M.d(c, cur, q, v, p); box(c, 20, 22, 380 - (v.p === App.me && online() ? 90 : 0), 48, 16, C.ink); txt(c, cmd, 210 - (v.p === App.me && online() ? 45 : 0), 47, Math.min(25, 560 / cmd.length), C.pap);
    if (!cur.k) { c.fillStyle = '#2a153333'; c.fillRect(v.L, 390, v.R - v.L, 12); c.fillStyle = cur.t > M.T * .7 ? C.tom : C.ink; c.fillRect(v.L, 390, (v.R - v.L) * clamp(1 - cur.t / M.T, 0, 1), 12); }
    else { const s = Math.min(1, (S.ph ? 1 : cur.kt * 6)); c.save(); c.translate(210, 226); c.scale(s, s); c.rotate(cur.k === 1 ? -.08 : .08); box(c, -118, -50, 236, 100, 26, cur.k === 1 ? C.teal : C.tom, '#fff', 7); txt(c, cur.k === 1 ? 'Done!' : cur.e && k === 'toast' ? 'Too soon' : 'Oh no', 0, 2, 50, '#fff'); c.restore(); cushion(c, 210, 128, 34, p, { mood: cur.k === 1 ? 'joy' : 'sad', rot: Math.sin(v.t * 8) * .1 }); }
  }
});
