'use strict';
/* Co-op events. You win or fail as a pair and earn up to three stars. */

/* ---------------- Three-Legged Dash ---------------- */
const TRIPS = ['brick', 'cat', 'basket'];
game({
  id: 'dash', name: 'Three-Legged Dash', cat: 'together', kind: 'co', mins: 1, auth: 'host', live: true, lay: 'arena', ctl: 'act', vw: 640, vh: 420, bg: '#FFC22E', fixed: ['ob'],
  line: 'You are tied at the ankle and late for a train.',
  how: ['Tap in turns, one then the other, at a steady trot. That is how you run.', 'Tap together at the same moment to jump.', 'Clear the toy bricks, the cat and the laundry. 100 metres, as fast as you can.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><path d="M0 74h120v16H0z" fill="#A86B34"/><circle cx="44" cy="36" r="19" fill="#E63B2E"/><circle cx="76" cy="36" r="19" fill="#2A4BD8"/><g stroke="#2A1533" stroke-width="5" stroke-linecap="round" fill="none"><path d="M38 54l-12 18M52 54l8 18M68 54l-8 18M82 54l14 14"/></g><path d="M54 62h12" stroke="#FFC22E" stroke-width="8"/><g fill="#fff"><circle cx="40" cy="33" r="4"/><circle cx="50" cy="33" r="4"/><circle cx="72" cy="33" r="4"/><circle cx="82" cy="33" r="4"/></g><g fill="#2A1533"><circle cx="41.500" cy="33" r="2"/><circle cx="51.500" cy="33" r="2"/><circle cx="73.500" cy="33" r="2"/><circle cx="83.500" cy="33" r="2"/></g><rect x="100" y="66" width="14" height="8" fill="#9ADBC5"/>',
  init(S) { S.ob = []; let x = 13; while (x < 94) { S.ob.push([Math.round(x * 10) / 10, ri(S, 0, 2)]); x += rr(S, 8.5, 13.5); } S.x = 0; S.v = 0; S.t = 0; S.last = -1; S.lt = -9; S.tp = [-9, -9]; S.j = 0; S.down = 0; S.falls = 0; S.st = 0; S.i = 0; },
  input(S, p, b, dn) {
    if (!dn || S.down > 0) return; const now = S.t; S.tp[p] = now;
    if (now - S.tp[1 - p] < (online() ? .19 : .15) && S.j <= 0) { S.j = .72; S.last = -1; S.lt = now; S.v = Math.max(S.v, 3); fx('boing'); return; } if (S.j > 0) return;
    if (p === S.last) { S.v *= .55; fx('bad'); fx('say', { x: 230 + p * 60, y: 170, t: 'Other foot!' }); S.lt = now; return; }
    const g = now - S.lt; S.v = Math.min(8.2, S.v + (g > .9 ? 1.1 : clamp(1.35 - Math.abs(g - .27) * 3.2, .25, 1.35))); S.last = p; S.lt = now; S.st++; fx('tap');
  },
  tick(S, dt) {
    S.t += dt; if (S.down > 0) { S.down -= dt; S.v = 0; if (S.t > 75) this.end(S); return; } if (S.j > 0) S.j -= dt; S.v *= Math.exp(-(S.j > 0 ? .15 : .62) * dt); S.x += S.v * dt;
    const o = S.ob[S.i]; if (o && S.x > o[0] - .35) { const h = Math.sin(clamp(1 - S.j / .72, 0, 1) * Math.PI); if (S.j > 0 && h > .25) { if (S.x > o[0] + .35) { S.i++; fx('good'); fx('say', { x: 260, y: 130, t: 'Cleared!' }); } } else if (S.x <= o[0] + .35 || S.j <= 0) { S.i++; S.falls++; S.down = 1.15; S.v = 0; S.last = -1; S.j = 0; fx(o[1] === 1 ? 'meow' : 'crash'); fx('shake', { v: 14 }); fx('bits', { x: 260, y: 300, n: 16, c: C.tom }); } }
    if (S.x >= 100 || S.t > 75) this.end(S);
  },
  end(S) { const d = S.x >= 100, s = !d ? 0 : S.t < 28 ? 3 : S.t < 40 ? 2 : 1; finish(S, { win: -1, stars: s, line: d ? `${S.t.toFixed(1)} seconds with ${S.falls} ${S.falls === 1 ? 'tumble' : 'tumbles'}. Under 28 is three stars.` : `The train left without you at ${Math.floor(S.x)} metres.` }); },
  hud: S => ['', '', Math.min(100, Math.floor(S.x)) + ' m in ' + S.t.toFixed(0) + ' s'], pads: () => [['act', 'Step']],
  draw(c, S, v) {
    const k = 62, ox = 250 - S.x * k, G = 320; for (let i = Math.floor((v.L - ox * .5) / 150); i < (v.R - ox * .5) / 150; i++) { const x = i * 150 + ox * .5; c.fillStyle = '#FFB30F'; c.fillRect(x, v.T, 75, G - v.T); if (((i % 3) + 3) % 3 === 1) { box(c, x + 14, 60, 92, 70, 4, C.wood2); box(c, x + 21, 67, 78, 56, 2, [C.sky, C.pink, C.mint][((i % 9) + 9) % 9 / 3 | 0]); circ(c, x + 78, 84, 8, '#fff'); } }
    c.fillStyle = C.wood2; c.fillRect(v.L, G, v.R - v.L, v.B - G); c.fillStyle = C.wood; c.fillRect(v.L, G, v.R - v.L, 14); for (let m = 0; m <= 100; m += 10) { const x = ox + m * k; if (x > v.L - 40 && x < v.R + 40) { box(c, x - 26, G + 32, 52, 28, 8, C.pap); txt(c, m, x, G + 47, 18); } }
    const fin = ox + 100 * k; if (fin < v.R + 200) { box(c, fin, 120, 150, 200, 8, C.teal); box(c, fin + 18, 144, 48, 60, 6, C.sky); txt(c, 'TRAIN', fin + 75, 236, 24, '#fff'); }
    S.ob.forEach(([m, t], i) => { const x = ox + m * k; if (x < v.L - 60 || x > v.R + 60) return; if (t === 0) { box(c, x - 22, G - 16, 26, 16, 2, C.tom); box(c, x - 18, G - 20, 7, 4, 1, C.tom); box(c, x - 7, G - 20, 7, 4, 1, C.tom); box(c, x + 4, G - 14, 22, 14, 2, C.cob); box(c, x - 10, G - 34, 24, 15, 2, C.mint); } else if (t === 1) cat(c, x, G - 15, 23, 0, 0, i >= S.i); else { box(c, x - 26, G - 34, 52, 34, [4, 4, 10, 10], C.pap, C.ink, 3); circ(c, x - 10, G - 36, 10, C.pink); circ(c, x + 8, G - 38, 12, C.lil); } });
    const h = S.j > 0 ? Math.sin(clamp(1 - S.j / .72, 0, 1) * Math.PI) * 92 : 0, ph = S.st * Math.PI, sw = S.down > 0 ? 0 : Math.sin(v.t * 3 * Math.max(1, S.v)) * Math.min(1, S.v / 3), y = G - 78 - h + (S.down > 0 ? 38 : 0); oval(c, 262, G + 4, 60 - h * .3, 8, '#2a153330');
    if (S.down <= 0) { const leg = (x, a) => line(c, x, y + 26, x + a, G - 4 - h * (h > 0 ? 1 : 0) + (h > 0 ? 6 : 0), C.ink, 8); leg(218, -sw * 26); leg(306, sw * 26); leg(246, sw * 20 + 8); leg(278, sw * 20 - 8); line(c, 254 + sw * 14, y + 56, 270 + sw * 14, y + 56, C.pap, 11); }
    const m = S.down > 0 ? 'sad' : S.j > 0 ? 'wow' : S.v > 5 ? 'joy' : 'ok', r = S.down > 0 ? 1.1 : 0; cushion(c, 230, y + (S.last === 0 ? -4 : 2), 36, 0, { mood: m, rot: r + sw * .08, lx: 1 }); cushion(c, 294, y + (S.last === 1 ? -4 : 2), 36, 1, { mood: m, rot: r + sw * .08, lx: 1 });
    const nx = S.ob[S.i]; if (nx && nx[0] - S.x < 3.4 && S.down <= 0 && S.j <= 0) txt(c, 'Jump together!', 262, 80, 34, C.ink, { out: C.pap }); else if (S.x < 6 && S.last >= 0) txt(c, nm(1 - S.last) + ' next', 262, 80, 28, PC[1 - S.last], { out: C.pap });
    box(c, 40, 22, 560, 14, 7, '#2a153326'); box(c, 40, 22, 560 * clamp(S.x / 100, 0.02, 1), 14, 7, C.ink); for (const o of S.ob) circ(c, 40 + o[0] * 5.6, 29, 4, C.tom);
  }
});

/* ---------------- Bathtub Rapids ---------------- */
const RIV = 4200, bend = y => 260 + 95 * Math.sin(y / 330) + 50 * Math.sin(y / 171 + 1);
game({
  id: 'tub', name: 'Bathtub Rapids', cat: 'together', kind: 'co', mins: 1, auth: 'host', lay: 'arena', ctl: 'act', vw: 520, vh: 600, bg: '#8CC043', fixed: ['rk', 'dk'],
  line: 'One bathtub, two oars, one oar each.',
  how: ['Each tap is one stroke. The left oar turns the tub right, the right oar turns it left.', 'Stroke together to go straight and fast.', 'Collect rubber ducks and miss the rocks. Five dents and you sink.'],
  art: '<rect width="120" height="90" fill="#8CC043"/><path d="M34 0q-24 24-6 46t-8 44h76q20-20 2-46T96 0z" fill="#5DB1EA"/><path d="M40 14q8 6 16 0M72 80q8 6 16 0M78 12q6 4 12 0" stroke="#fff" stroke-width="3" fill="none"/><g transform="rotate(10 60 46)"><rect x="42" y="22" width="36" height="50" rx="18" fill="#fff" stroke="#2A1533" stroke-width="3"/><circle cx="60" cy="37" r="9" fill="#E63B2E"/><circle cx="60" cy="57" r="9" fill="#2A4BD8"/><path d="M42 40L22 52M78 56l20 10" stroke="#A86B34" stroke-width="5" stroke-linecap="round"/></g><path d="M96 34q12-6 10 6-2 8-12 6-8-4-4-8z" fill="#FFC22E"/><circle cx="96" cy="30" r="5" fill="#FFC22E"/><path d="M90 30l-5 2 5 2z" fill="#F59A12"/>',
  init(S) { S.rk = []; S.dk = []; for (let y = 460; y < RIV - 160; y += rr(S, 210, 300)) S.rk.push([bend(y) + (S.rk.length & 1 ? 1 : -1) * rr(S, 0, 100), y, rr(S, 18, 28)]); for (let i = 0; i < 20; i++) { let y = 260 + i * 190, x, g = 0; do { x = bend(y) + rr(S, -110, 110); g++; } while (g < 30 && S.rk.some(r => hyp(r[0] - x, r[1] - y) < r[2] + 34)); S.dk.push([x, y]); } S.x = bend(0); S.y = 0; S.a = 0; S.w = 0; S.v = 0; S.oar = [0, 0]; S.hull = 5; S.safe = 0; S.got = []; S.t = 0; },
  input(S, p, b, dn) { if (!dn || S.oar[p] > .12) return; S.oar[p] = .3; const both = S.oar[1 - p] > .12; S.v = Math.min(120, S.v + 28); S.w += p ? -1.15 : 1.15; if (both) { S.w *= .35; S.v = Math.min(140, S.v + 14); } fx('splash'); },
  tick(S, dt) {
    S.t += dt; S.safe -= dt; S.oar = S.oar.map(o => Math.max(0, o - dt)); S.v *= Math.exp(-.85 * dt); S.w *= Math.exp(-2.6 * dt); S.a = clamp(S.a + S.w * dt, -1.25, 1.25); S.a *= Math.exp(-.12 * dt); S.x += Math.sin(S.a) * S.v * dt; S.y += (66 + Math.cos(S.a) * S.v) * dt;
    const m = bend(S.y), e = 128; if (Math.abs(S.x - m) > e) { const s = Math.sign(S.x - m); S.x = m + s * e; if (S.a * s > 0) { S.a *= -.35; S.w *= -.3; S.v *= .7; fx('thud'); } }
    for (const r of S.rk) if (Math.abs(r[1] - S.y) < 70) { const l = hyp(S.x - r[0], S.y - r[1]), q = r[2] + 21; if (l < q && S.safe <= 0) { const sd = Math.sign(S.x - r[0]) || 1; S.w += sd * 1.6; S.v *= .5; { S.hull--; S.safe = 1.8; fx('crash'); fx('shake', { v: 16 }); fx('say', { x: 260, y: 240, t: 'Dent!', c: C.tom, z: 36 }); } } }
    S.dk.forEach((d, i) => { if (!S.got.includes(i) && hyp(S.x - d[0], S.y - d[1]) < 42) { S.got.push(i); fx('coin'); fx('say', { x: 260, y: 300, t: 'Quack!' }); } });
    const n = S.got.length; if (S.hull < 1) finish(S, { win: -1, stars: 0, line: `Sunk with ${n} ducks aboard. The ducks are fine.` }); else if (S.y > RIV) finish(S, { win: -1, stars: n > 13 ? 3 : n > 8 ? 2 : 1, line: `${n} of 20 ducks rescued. Fourteen earns three stars.` });
  },
  hud: S => ['', '', S.got.length + ' ducks, ' + Math.max(0, S.hull) + ' dents left'], pads: (S, p) => [['act', p ? 'Right oar' : 'Left oar']],
  draw(c, S, v) {
    const Y = y => 430 - (y - S.y), a = S.y - (v.B - 430) - 40, z = S.y + 430 - v.T + 40; const bank = (w, k) => { c.beginPath(); for (let y = a; y <= z; y += 20) c.lineTo(bend(y) - w, Y(y)); for (let y = z; y >= a; y -= 20) c.lineTo(bend(y) + w, Y(y)); c.closePath(); c.fillStyle = k; c.fill(); };
    for (let y = Math.floor(a / 90) * 90; y < z; y += 90) for (const s of [-1, 1]) { const x = bend(y) + s * (226 + (y * 7 % 60)); circ(c, x, Y(y) + 5, 26, '#5E8F2B'); circ(c, x, Y(y), 26, '#75AA33'); } bank(174, '#E9D79A'); bank(160, '#3E98D6'); bank(146, '#5DB1EA');
    for (let y = Math.floor(a / 64) * 64; y < z; y += 64) { const x = bend(y) + ((y * 13) % 200) - 100, q = Y(y) + ((v.t * 40) % 64); c.beginPath(); c.arc(x, q, 11, .3, Math.PI - .3); c.strokeStyle = '#ffffff90'; c.lineWidth = 3; c.stroke(); }
    if (z > RIV) { for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) & 1 ? '#fff' : C.ink; c.fillRect(bend(RIV) - 160 + i * 16, Y(RIV) - j * 16, 16, 16); } }
    S.dk.forEach((d, i) => { if (S.got.includes(i) || d[1] < a || d[1] > z) return; const x = d[0], y = Y(d[1]) + Math.sin(v.t * 3 + i) * 3; oval(c, x, y + 8, 18, 6, '#2a7fb8'); oval(c, x, y, 17, 12, C.sun); circ(c, x - 10, y - 12, 9, C.sun); poly(c, [[x - 18, y - 13], [x - 28, y - 10], [x - 18, y - 7]], C.deep); circ(c, x - 12, y - 14, 2, C.ink); });
    for (const r of S.rk) if (r[1] > a && r[1] < z) { const y = Y(r[1]); oval(c, r[0], y + r[2] * .5, r[2] * 1.25, r[2] * .7, '#ffffff80'); circ(c, r[0], y, r[2], '#6C6478'); circ(c, r[0] - r[2] * .25, y - r[2] * .25, r[2] * .6, '#8E859C'); }
    c.save(); c.translate(S.x, 430); c.rotate(S.a); if (S.safe > 0 && Math.sin(v.t * 40) > 0) c.globalAlpha = .5; [0, 1].forEach(p => { const s = p ? 1 : -1, o = S.oar[p] / .3; c.save(); c.translate(s * 24, 0); c.rotate(s * (.5 - o * 1.1)); line(c, 0, 0, s * 38, 0, C.wood2, 6); oval(c, s * 44, 0, 13, 7, PC[p]); c.restore(); });
    box(c, -26, -40, 52, 82, 26, '#fff', C.ink, 4); box(c, -18, -32, 36, 66, 18, C.sky); const m = S.safe > 0 ? 'wow' : 'joy'; cushion(c, -1, -14, 14, 0, { mood: m }); cushion(c, 1, 16, 14, 1, { mood: m }); circ(c, 0, -40, 5, C.sun); c.restore();
    for (let i = 0; i < 5; i++) box(c, 20 + i * 26, 16, 20, 28, [4, 4, 10, 10], i < S.hull ? '#fff' : '#2a153340', C.ink, 3);
  }
});

/* ---------------- One Pen ---------------- */
const DOODLES = [[['Staircase', '12,86 12,66 32,66 32,46 52,46 52,26 72,26 72,86 12,86'], ['House', '20,90 20,45 50,15 65,30 65,16 74,16 74,39 80,45 80,90 20,90'], ['Envelope', '10,25 90,25 90,80 10,80 10,25 50,56 90,25'], ['Arrow', '10,40 55,40 55,20 90,50 55,80 55,60 10,60 10,40']], [['Boat', '10,64 90,64 74,84 26,84 10,64 48,64 48,12 84,54 48,54'], ['Crown', '15,80 15,30 35,55 50,20 65,55 85,30 85,80 15,80'], ['Rocket', '50,8 66,32 66,66 84,86 62,80 38,80 16,86 34,66 34,32 50,8'], ['Mushroom', '14,52 20,30 36,16 64,16 80,30 86,52 62,52 66,86 34,86 38,52 14,52']], [['Cat', '20,20 36,34 64,34 80,20 84,56 68,82 50,88 32,82 16,56 20,20'], ['Fish', '12,30 30,48 50,28 72,30 90,50 72,70 50,72 30,52 12,70 12,30'], ['Snail', '8,84 84,84 92,62 92,40 84,30 78,52 72,66 68,44 54,28 34,28 18,42 18,62 32,74 48,72 56,58 48,46 36,50'], ['Swan', '18,30 28,16 40,20 40,36 30,52 32,60 52,50 88,44 80,70 60,84 34,84 18,70 18,54 30,36 28,26 8,34 18,30'], ['Teapot', '30,40 44,34 44,26 56,26 56,34 70,40 88,34 78,60 68,78 32,78 24,62 10,58 10,44 26,46 30,40']]];
const dots = s => { const p = s.split(' ').map(q => q.split(',').map(n => +n * 4.6 + 20)), o = []; for (let i = 1; i < p.length; i++) { const l = hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.round(l / 13)); for (let k = 0; k < n; k++) o.push([lerp(p[i - 1][0], p[i][0], k / n), lerp(p[i - 1][1], p[i][1], k / n)]); } return o; };
game({
  id: 'pen', name: 'One Pen', cat: 'together', kind: 'co', mins: 2, auth: 'host', lay: 'arena', ctl: 'axis', vw: 500, vh: 520, bg: '#FF8A5C', fixed: ['q'],
  line: 'One of you moves the pen sideways, the other up and down.',
  how: ['Trace the dotted drawing together. Neither of you can draw a diagonal alone.', 'Cover the whole line and stay on it. Wandering costs points.', 'Three drawings, about 35 seconds each. You swap directions every time.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><rect x="24" y="6" width="72" height="78" rx="4" fill="#fff"/><path d="M38 72V40l22-20 22 20v32z" fill="none" stroke="#C9B3F5" stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M38 72V40l22-20" fill="none" stroke="#2A1533" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(60 20) rotate(38)"><path d="M-5-8h10l-5 9z" fill="#F6D9A0"/><rect x="-5" y="-38" width="10" height="30" fill="#FFC22E"/></g><path d="M4 46h14M8 42l-5 4 5 4M14 42l5 4-5 4" stroke="#E63B2E" stroke-width="3" fill="none"/><path d="M108 38v16M104 42l4-5 4 5M104 50l4 5 4-5" stroke="#2A4BD8" stroke-width="3" fill="none"/>',
  init(S) { S.q = DOODLES.map(l => pick(S, l)); S.k = 0; S.sc = []; this.fresh(S); },
  fresh(S) { const d = dots(S.q[S.k][1]); S.x = d[0][0]; S.y = d[0][1]; S.vx = S.vy = 0; S.dir = [0, 0]; S.cv = d.map(() => 0).join(''); S.e = 0; S.l = 0; S.w = 0;
    // On a slow connection the pen moves slower, so letting go still stops it close to the line.
    S.sp = online() ? Math.round(128 * (1 - clamp(App.rtt, 0, 250) / 480)) : 128; S.t = Math.round(35 * Math.min(1.35, 128 / S.sp)); }, isX: (S, p) => ((p + S.first + S.k) & 1) === 0,
  pts(S) { if (App.loc.k !== S.k) App.loc = { k: S.k, d: dots(S.q[S.k][1]), tr: [] }; return App.loc.d; },
  input(S, p, b, dn) { const v = b === 'neg' ? -1 : 1; if (dn) S.dir[p] = v; else if (S.dir[p] === v) S.dir[p] = 0; },
  score: S => Math.round(clamp(100 * [...S.cv].filter(x => x === '1').length / S.cv.length - Math.max(0, S.e / Math.max(1, S.l) - 3) * 3.2, 0, 100)),
  tick(S, dt) {
    if (S.w > 0) { S.w -= dt; if (S.w <= 0) { if (S.k === 2) { const a = Math.round(S.sc.reduce((x, y) => x + y, 0) / 3); return finish(S, { win: -1, stars: a > 84 ? 3 : a > 64 ? 2 : a > 39 ? 1 : 0, line: `${S.sc.join(', ')} out of 100. An average of ${a}.` }); } S.k++; this.fresh(S); } return; }
    S.t -= dt; const d = this.pts(S); let tx = 0, ty = 0;[0, 1].forEach(p => { if (this.isX(S, p)) tx = S.dir[p]; else ty = S.dir[p]; }); S.vx = lerp(S.vx, tx * S.sp, .22); S.vy = lerp(S.vy, ty * S.sp, .22);
    const ox = S.x, oy = S.y; S.x = clamp(S.x + S.vx * dt, 8, 492); S.y = clamp(S.y + S.vy * dt, 8, 492); const mv = hyp(S.x - ox, S.y - oy); let near = 999, cv = null; d.forEach((q, i) => { const l = hyp(q[0] - S.x, q[1] - S.y); if (l < near) near = l; if (l < 13 && S.cv[i] === '0') { cv = cv || [...S.cv]; cv[i] = '1'; } }); if (cv) S.cv = cv.join(''); if (mv > .05) { S.l += mv; S.e += near * mv; }
    if (S.t <= 0 || !S.cv.includes('0')) { S.sc = [...S.sc, this.score(S)]; S.w = 2.6; fx(S.sc[S.k] > 64 ? 'best' : 'good'); }
  },
  hud: S => ['', '', S.q[S.k][0] + ', ' + Math.max(0, Math.ceil(S.t)) + ' s'], pads: (S, p) => !byId('pen').isX(S, p) ? [['neg', '▲ Up'], ['pos', '▼ Down']] : [['neg', '◀ Left'], ['pos', 'Right ▶']],
  draw(c, S, v) {
    const d = this.pts(S), tr = App.loc.tr; if (!tr.length || hyp(tr[tr.length - 1][0] - S.x, tr[tr.length - 1][1] - S.y) > 1.5) tr.push([S.x, S.y]);
    c.save(); c.translate(250, 250); c.rotate(-.012); c.translate(-250, -250); box(c, 6, 10, 496, 500, 10, '#B9502B'); box(c, 0, 0, 500, 500, 8, '#fff'); for (let i = 1; i < 16; i++) { line(c, 0, i * 31, 500, i * 31, '#E8EEF7', 1.5); } d.forEach((q, i) => circ(c, q[0], q[1], 4.5, S.cv[i] === '1' ? '#D8CDF0' : '#A98BEA')); poly(c, tr, null, C.ink, 7);
    circ(c, d[0][0], d[0][1], 9, null, C.teal, 3); const px = S.x, py = S.y; c.save(); c.translate(px, py); c.rotate(.6 + S.vx * .0012); poly(c, [[0, 0], [-10, -24], [10, -24]], '#F6D9A0'); poly(c, [[0, 0], [-4, -9], [4, -9]], C.ink); box(c, -10, -96, 20, 72, 2, C.sun); box(c, -10, -112, 20, 18, 5, C.pink); c.restore(); c.restore();
    [0, 1].forEach(p => { const X = this.isX(S, p), k = S.dir[p]; c.globalAlpha = k ? 1 : .35; if (X) poly(c, k < 0 ? [[px - 60, py], [px - 40, py - 12], [px - 40, py + 12]] : [[px + 60, py], [px + 40, py - 12], [px + 40, py + 12]], PC[p]); else poly(c, k < 0 ? [[px, py - 60], [px - 12, py - 40], [px + 12, py - 40]] : [[px, py + 60], [px - 12, py + 40], [px + 12, py + 40]], PC[p]); c.globalAlpha = 1; });
    if (S.w > 0) { box(c, 90, 190, 320, 110, 26, C.ink); txt(c, S.sc[S.k] + ' out of 100', 250, 232, 36, C.sun); txt(c, S.k < 2 ? 'Now swap directions' : 'Signed by both artists', 250, 272, 19, '#fff'); }
  }
});

/* ---------------- Four Hands ---------------- */
const SONGS = [['Ode to Joy', .42, '64 64 65 67 67 65 64 62 60 60 62 64 64:1.5 62:.5 62:2 64 64 65 67 67 65 64 62 60 60 62 64 62:1.5 60:.5 60:2 62 62 64 60 62 64:.5 65:.5 64 60 62 64:.5 65:.5 64 62 60 62 55:2 64 64 65 67 67 65 64 62 60 60 62 64 62:1.5 60:.5 60:2'], ['Für Elise', .27, '76 75 76 75 76 71 74 72 69:3 60 64 69 71:3 64 68 71 72:3 64 76 75 76 75 76 71 74 72 69:3 60 64 69 71:3 64 72 71 69:4 76 75 76 75 76 71 74 72 69:3 60 64 69 71:3 64 68 71 72:3 64 76 75 76 75 76 71 74 72 69:3 60 64 69 71:3 64 72 71 69:4'], ['The Can-Can', .25, '72:2 74 77 76 74 79:2 79:2 79 81 76 77 74:2 74:2 74 77 76 74 72 84 83 81 79 77 76 74 72:2 74 77 76 74 79:2 79:2 79 81 76 77 74:2 74:2 74 77 76 74 72 79 74 76 72:4'], ['Jingle Bells', .4, '64 64 64:2 64 64 64:2 64 67 60:1.5 62:.5 64:4 65 65 65:1.5 65:.5 65 64 64 64:.5 64:.5 64 62 62 64 62:2 67:2 64 64 64:2 64 64 64:2 64 67 60:1.5 62:.5 64:4 65 65 65:1.5 65:.5 65 64 64 64:.5 64:.5 67 67 65 62 60:4'], ['Hall of the Mountain King', .28, '57 59 60 62 64 60 64:2 63 59 63:2 62 58 62:2 57 59 60 62 64 60 64 69 67 64 60 64 67:4 69 71 72 74 76 72 76:2 75 71 75:2 74 70 74:2 69 71 72 74 76 72 76 81 79 76 72 76 79:2 81:4']];
let chartKey = '', chartVal = null;
function chart(S) {
  const k = S.seed0 + ''; if (k === chartKey) return chartVal; chartKey = k; const [name, u, s] = SONGS[S.song], n = [[], []]; let t = 2.6, prev = 0, lane = [0, 1], i = 0;
  for (const q of s.split(' ')) { const [m, b] = q.split(':').map(Number), g = i >> 2, p = (g + S.first) & 1; if (m > prev) lane[p] = 1; else if (m < prev) lane[p] = 0; n[p].push([t, lane[p], m]); if (i % 8 === 0 && i) { lane[1 - p] ^= 1; n[1 - p].push([t, lane[1 - p], m - 12]); } prev = m; t += (b || 1) * u; i++; }
  return chartVal = { name, n, end: t + 1.2 };
}
game({
  id: 'piano', name: 'Four Hands', cat: 'together', kind: 'co', mins: 1, auth: 'own', lay: 'arena', ctl: 'two', vw: 480, vh: 560, bg: '#2F8F83',
  line: 'Play one famous tune between you. Miss a note and it goes missing.',
  how: ['You each have two keys. Hit them as the notes reach the line.', 'The melody passes back and forth, so listen for your partner&#39;s phrase.', 'The music only exists if you both play it. 85% earns three stars.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><rect x="8" y="44" width="104" height="40" rx="4" fill="#fff"/><g stroke="#2A1533" stroke-width="2"><path d="M23 44v40M38 44v40M53 44v40M68 44v40M83 44v40M98 44v40"/></g><g fill="#2A1533"><rect x="18" y="44" width="10" height="23"/><rect x="33" y="44" width="10" height="23"/><rect x="63" y="44" width="10" height="23"/><rect x="78" y="44" width="10" height="23"/><rect x="93" y="44" width="10" height="23"/></g><g fill="#E63B2E"><ellipse cx="28" cy="32" rx="8" ry="6"/><rect x="33" y="8" width="3.500" height="24"/></g><g fill="#2A4BD8"><ellipse cx="78" cy="30" rx="8" ry="6"/><ellipse cx="98" cy="26" rx="8" ry="6"/><rect x="83" y="6" width="3.500" height="24"/><rect x="103" y="2" width="3.500" height="24"/><path d="M83 6l23.500-4v7L83 13z"/></g>',
  init(S) { S.seed0 = S.seed; S.song = ri(S, 0, SONGS.length - 1); const C0 = chart(S); S.p = [0, 1].map(p => ({ t: 0, h: '0'.repeat(C0.n[p].length), c: 0, b: 0, f: [0, 0] })); },
  mark(m, i, k) { m.h = m.h.slice(0, i) + k + m.h.slice(i + 1); },
  input(S, p, b, dn) {
    if (!dn) return; const m = S.p[p], N = chart(S).n[p], l = b === 'right' ? 1 : 0; m.f[l] = .14; let bi = -1, bd = .17; N.forEach((n, i) => { if (m.h[i] !== '0' || n[1] !== l) return; const d = Math.abs(n[0] - m.t); if (d < bd) { bd = d; bi = i; } });
    if (bi < 0) { m.c = 0; Snd.tone(110, .08, 'square', .05); return; } this.mark(m, bi, bd < .075 ? '2' : '1'); m.c++; m.b = Math.max(m.b, m.c); Snd.piano(N[bi][2]); fx('bits', { x: 90 + (p * 2 + l) * 100, y: 430, c: bd < .075 ? C.sun : '#fff', n: 8 }); if (bd < .075 && m.c % 8 === 0) fx('say', { x: 140 + p * 200, y: 380, t: m.c + ' in a row' });
  },
  step(S, p, dt) { const m = S.p[p]; m.t += dt; m.f = m.f.map(x => Math.max(0, x - dt)); chart(S).n[p].forEach((n, i) => { if (m.h[i] === '0' && n[0] < m.t - .18) { this.mark(m, i, '3'); m.c = 0; } }); },
  heard(S, p, d) { const o = S.p[p]?.h || '', N = chart(S).n[p]; for (let i = 0; i < d.h.length; i++) if ('12'.includes(d.h[i]) && o[i] === '0') Snd.piano(N[i][2], .2); },
  acc(S) { let a = 0, n = 0; for (const m of S.p) for (const k of m?.h || '') { if (k !== '0') { n++; a += k === '2' ? 1 : k === '1' ? .7 : 0; } } return n ? Math.round(a / n * 100) : 100; },
  tick(S) { const E = chart(S).end; if (S.p[0]?.t > E && S.p[1]?.t > E) { const a = this.acc(S); finish(S, { win: -1, stars: a > 84 ? 3 : a > 64 ? 2 : a > 39 ? 1 : 0, line: `${chart(S).name}, ${a}% accurate. Longest runs: ${nm(0)} ${S.p[0].b}, ${nm(1)} ${S.p[1].b}.` }); } },
  hud: S => ['', '', chart(S).name + ', ' + byId('piano').acc(S) + '%'], hold: .6,
  draw(c, S, v) {
    const H = 440, t = S.p[App.me].t, ch = chart(S); c.fillStyle = '#26776D'; c.fillRect(v.L, v.T, v.R - v.L, 60 - v.T);[0, 1].forEach(p => { box(c, 40 + p * 200, 0, 200, H, 0, p ? '#22389E' : '#9C2219'); line(c, 140 + p * 200, 0, 140 + p * 200, H, '#ffffff30', 2); });
    line(c, 40, H - 20, 440, H - 20, C.sun, 8);[0, 1].forEach(p => ch.n[p].forEach((n, i) => { const k = S.p[p]?.h[i], y = H - 20 - (n[0] - t) * 250; if (y < -30 || y > H + 24 || k === '1' || k === '2') return; const x = 90 + (p * 2 + n[1]) * 100; c.globalAlpha = k === '3' ? .3 : 1; box(c, x - 38, y - 14, 76, 28, 12, PL[p], '#fff', 3); poly(c, n[1] ? [[x - 5, y - 7], [x + 8, y], [x - 5, y + 7]] : [[x + 5, y - 7], [x - 8, y], [x + 5, y + 7]], C.ink); c.globalAlpha = 1; }));
    c.fillStyle = C.ink; c.fillRect(v.L, H, v.R - v.L, v.B - H); for (let i = 0; i < 4; i++) { const p = i >> 1, f = S.p[p]?.f?.[i & 1] > 0; box(c, 44 + i * 100, H + 4 + (f ? 5 : 0), 92, 92, [0, 0, 12, 12], f ? C.sun : '#fff'); if (f) { c.globalAlpha = .3; c.fillStyle = C.sun; c.fillRect(40 + i * 100, 0, 100, H); c.globalAlpha = 1; } } for (const i of [0, 1, 2]) box(c, 118 + i * 100, H, 44, 52, [0, 0, 8, 8], C.ink);
    [0, 1].forEach(p => { const m = S.p[p]; if (!m) return; const y = 46 + (CALM ? 0 : Math.abs(Math.sin(t * 7.5)) * -6); cushion(c, p ? 462 : 18, y + 20, 26, p, { mood: m.c > 5 ? 'joy' : 'ok', rot: Math.sin(t * 7.5) * .1 }); }); if (t < 2.2) txt(c, ch.name, 240, 200, 44, '#fff');
  }
});

/* ---------------- Mind Meld ---------------- */
const SPARKS = [['ocean', 'office'], ['honey', 'thunder'], ['castle', 'sandwich'], ['winter', 'guitar'], ['robot', 'grandmother'], ['forest', 'elevator'], ['pirate', 'library'], ['volcano', 'birthday'], ['moon', 'bicycle'], ['coffee', 'dragon'], ['hospital', 'circus'], ['desert', 'piano'], ['wedding', 'submarine'], ['teacher', 'tornado'], ['chocolate', 'spaceship'], ['mirror', 'jungle'], ['cheese', 'royalty'], ['train', 'garden']];
const stem = w => { w = bare(w); return w.length > 4 ? w.replace(/(es|s)$/, '') : w; };
game({
  id: 'meld', name: 'Mind Meld', cat: 'together', kind: 'co', mins: 4, auth: 'host', lay: 'panel', bg: '#FF9FB2',
  line: 'Start with two unrelated words. End up thinking the same one.',
  how: ['Secretly type one word that links the two words on screen.', 'Both answers appear at once and become the next pair to link.', 'Keep going until you type the same word. No repeats, no hints. Four rounds or fewer is genius.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><circle cx="34" cy="52" r="24" fill="#E63B2E"/><circle cx="86" cy="52" r="24" fill="#2A4BD8"/><path d="M34 26q26-30 52 0" fill="none" stroke="#FFF8E7" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M62 0L50 18h9l-4 14 14-19h-9z" fill="#FFC22E" stroke="#2A1533" stroke-width="2"/><g stroke="#2A1533" stroke-width="3" fill="none" stroke-linecap="round"><path d="M22 50q4 4 8 0M38 50q4 4 8 0M74 50q4 4 8 0M90 50q4 4 8 0M30 62q4 4 8 0M82 62q4 4 8 0"/></g>',
  init(S) { S.h = [shuffle(S, pick(S, SPARKS))]; S.w = ['', '']; S.show = 0; S.ok = 0; }, key: S => S.h.length + '.' + S.show, need: S => S.show ? [] : [0, 1].filter(p => !S.w[p]), waitLine: 'Try to think what they are thinking. No hints in the chat.',
  input(S, p, b, dn, x) {
    if (b === 'word' && !S.show && !S.w[p]) { S.w[p] = String(x).slice(0, 18); if (S.w[0] && S.w[1]) { S.show = 1; const [a, d] = S.w.map(stem); S.ok = a === d || (a.length > 5 && near(a, d) < 2) ? 1 : 0; fx(S.ok ? 'win' : 'pop'); } }
    if (b === 'next' && S.show) { const n = S.h.length; if (S.ok) return finish(S, { win: -1, stars: n < 5 ? 3 : n < 8 ? 2 : 1, line: `You both said "${S.w[0]}" in round ${n}.` }); S.h = [...S.h, S.w]; S.w = ['', '']; S.show = 0; if (n > 9) finish(S, { win: -1, stars: 0, line: 'Ten rounds and still two separate brains. Quite healthy, really.' }); }
  },
  tick() { }, hud: S => ['', '', 'Round ' + S.h.length], hold: .1,
  hist: S => S.h.length < 2 ? '' : `<div class="hist">${S.h.slice(-4, -1).map(([a, b]) => `<div><span>${esc(a)}</span><i>and</i><span>${esc(b)}</span></div>`).join('')}</div>`,
  priv(S, p, el, send) {
    const [a, b] = S.h[S.h.length - 1], used = new Set(S.h.flat().map(stem)); el.innerHTML = `${this.hist(S)}<p>What single word sits between</p><div class="big">${esc(a)} <span style="font-size:.5em">and</span> ${esc(b)}</div><form><input type="text" id="mw" maxlength="18" autocomplete="off" aria-label="Your word"><p id="me" style="min-height:26px;margin:8px 0"></p><button class="btn p${p}" type="submit">Beam it over</button></form>`;
    $('form', el).onsubmit = e => { e.preventDefault(); const v = $('#mw').value.trim(); if (!bare(v)) return; if (/\s/.test(v)) { $('#me').textContent = 'One word only.'; return; } if (used.has(stem(v))) { $('#me').textContent = 'That word has been used already.'; return; } send('word', v.toLowerCase()); }; if (MOUSE) $('#mw').focus();
  },
  pub(S, el, send) { el.innerHTML = `<p>Linking ${esc(S.h[S.h.length - 1].join(' and '))}</p><div class="two" style="width:min(760px,100%)">${[0, 1].map(p => `<div class="sheet p${p}"><p>${esc(nm(p))} said</p><div class="big">${esc(S.w[p])}</div></div>`).join('')}</div><h2>${S.ok ? 'You melded!' : 'Not yet. Now link these two.'}</h2><button class="btn" type="button">${S.ok ? 'Collect your stars' : 'Think again'}</button>`; $('.btn', el).onclick = () => send('next'); }
});

/* ---------------- Half a Beast ---------------- */
const LAIRS = ['lives under the sofa', 'eats only single socks', 'guards the good biscuits', 'is afraid of the hoover', 'comes out on bin day', 'was left in the fridge too long', 'only delivers bad news', 'sings in the shower', 'steals the covers', 'judges your outfits', 'answers the door when you are out'];
const INKS = [C.ink, C.tom, C.cob, C.sun, '#8CC043', C.pink, '#8A4A32', '#ffffff'];
function strokes(c, l) { for (const s of l || []) { if (!Array.isArray(s) || s.length < 4) continue; c.beginPath(); c.moveTo(s[2], s[3]); if (s.length < 6) c.lineTo(s[2] + .1, s[3]); for (let i = 4; i < s.length; i += 2) c.lineTo(s[i], s[i + 1]); c.strokeStyle = INKS[s[0]] || C.ink; c.lineWidth = s[1]; c.lineCap = c.lineJoin = 'round'; c.stroke(); } }
game({
  id: 'beast', name: 'Half a Beast', cat: 'together', kind: 'co', mins: 4, auth: 'host', lay: 'panel', bg: '#9ADBC5',
  line: 'Each of you draws half a creature without seeing the other half.',
  how: ['One draws the top half, the other the bottom half, in secret.', 'Bring your lines to the two marks on the join so the halves meet.', 'Give it half a name as well. Then meet your beast.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><rect x="26" y="3" width="68" height="84" rx="4" fill="#fff"/><path d="M44 45q-8-34 16-34t16 34z" fill="#8CC043"/><circle cx="54" cy="28" r="5" fill="#fff"/><circle cx="67" cy="26" r="7" fill="#fff"/><circle cx="54" cy="28" r="2" fill="#2A1533"/><circle cx="67" cy="26" r="3" fill="#2A1533"/><path d="M50 12l-8-7M70 12l8-7" stroke="#2A1533" stroke-width="3" stroke-linecap="round"/><path d="M44 47q-6 20 2 22h30q6-4 0-22z" fill="#FF9FB2"/><path d="M50 68v12M60 68v14M70 68v12" stroke="#2A4BD8" stroke-width="5" stroke-linecap="round"/><path d="M20 46h80" stroke="#2A1533" stroke-width="2.500" stroke-dasharray="6 5"/>',
  init(S) { S.q = pick(S, LAIRS); S.d = [0, 0]; S.n = ['', '']; }, key: S => S.d.join(''), need: S => [0, 1].filter(p => !S.d[p]), top: (S, p) => (p ^ S.first) === 0, waitLine: 'They are adding the finishing touches. Possibly tentacles.',
  input(S, p, b, dn, x) { if (b === 'done' && !S.d[p]) { S.d[p] = 1; S.n[p] = String(x).slice(0, 10); if (S.d[0] && S.d[1]) fx('best'); } if (b === 'next' && S.d[0] && S.d[1]) finish(S, { win: -1, stars: 3, line: `${this.title(S)} has moved in and is not paying rent.` }); },
  title(S) { const t = this.top(S, 0) ? 0 : 1, s = (S.n[t] + S.n[1 - t].toLowerCase()) || 'Beast'; return s[0].toUpperCase() + s.slice(1); }, tick() { }, hud: () => ['', '', 'Half a Beast'], hold: .1,
  priv(S, p, el, send) {
    const top = this.top(S, p); let list = [], ink = 0, w = 7, cur = null;
    el.innerHTML = `<h2>Draw the ${top ? 'top' : 'bottom'} half of a beast that ${esc(S.q)}</h2><canvas class="easel" width="800" height="600" aria-label="Drawing area"></canvas><div class="ink">${INKS.map((k, i) => `<button type="button" data-k="${i}" aria-label="Colour ${i + 1}" aria-pressed="${!i}" style="background:${k}"></button>`).join('')}<button class="t" type="button" id="bw">Thicker</button><button class="t" type="button" id="bu">Undo</button></div><input type="text" id="bn" maxlength="10" autocomplete="off" placeholder="${top ? 'First half of its name' : 'Second half of its name'}" aria-label="Half of its name"><button class="btn p${p}" type="button">Finished</button>`;
    const cv = $('.easel', el), c = cv.getContext('2d'), paint = () => { c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 300); strokes(c, list); const y = top ? 298 : 2; c.setLineDash([8, 7]); line(c, 0, y, 400, y, C.teal, 3); c.setLineDash([]); for (const x of [140, 260]) poly(c, top ? [[x - 8, 300], [x + 8, 300], [x, 286]] : [[x - 8, 0], [x + 8, 0], [x, 14]], C.tom); };
    const at = e => { const r = cv.getBoundingClientRect(); return [Math.round(clamp((e.clientX - r.left) / r.width * 400, 0, 400)), Math.round(clamp((e.clientY - r.top) / r.height * 300, 0, 300))]; };
    cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { } if (list.reduce((a, s) => a + s.length, 0) > 5000) return; cur = [ink, w, ...at(e)]; list.push(cur); paint(); }; cv.onpointermove = e => { if (!cur) return; const [x, y] = at(e), n = cur.length; if (hyp(x - cur[n - 2], y - cur[n - 1]) > 3) { cur.push(x, y); paint(); } }; cv.onpointerup = cv.onpointercancel = () => { cur = null; };
    $('.ink', el).onclick = e => { const k = e.target.dataset.k; if (k != null) { ink = +k; $$('[data-k]', el).forEach(b => b.setAttribute('aria-pressed', b === e.target)); } }; $('#bw').onclick = e => { w = w === 7 ? 18 : w === 18 ? 34 : 7; e.target.textContent = w === 7 ? 'Thicker' : w === 18 ? 'Huge' : 'Thin again'; }; $('#bu').onclick = () => { list.pop(); paint(); };
    $('.btn', el).onclick = () => { if (!list.length) { toast('Draw something first, even a leg.'); return; } shareBlob(p, list); send('done', $('#bn').value.trim()); }; paint();
  },
  pub(S, el, send) { App.loc.r0 = performance.now(); el.innerHTML = `<h2>Meet ${esc(this.title(S))}</h2><canvas class="easel" id="bc" width="800" height="1200" style="width:min(400px,100%,44vh)"></canvas><p>The beast that ${esc(S.q)}.</p><button class="btn" type="button">Welcome it home</button>`; $('.btn', el).onclick = () => send('next'); },
  refresh(S) {
    const cv = $('#bc'); if (!cv) return; const c = cv.getContext('2d'), t = CALM ? 1 : clamp((performance.now() - App.loc.r0) / 1200, 0, 1), g = (1 - t) ** 2 * 200, a = this.top(S, 0) ? 0 : 1; c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 600);
    c.save(); c.translate(0, -g); c.beginPath(); c.rect(0, 0, 400, 300); c.clip(); strokes(c, App.blobs[a]); c.restore(); c.save(); c.translate(0, 300 + g); c.beginPath(); c.rect(0, 0, 400, 300); c.clip(); strokes(c, App.blobs[1 - a]); c.restore();
  }
});


/* ---------------- Cursed Crayons ---------------- */
const SCRIBBLE = ['octopus', 'snowman', 'vampire', 'hedgehog', 'toilet', 'traffic jam', 'spaghetti', 'wedding', 'submarine', 'giraffe', 'birthday cake', 'pirate', 'umbrella', 'volcano', 'bathtub', 'skeleton', 'camping', 'penguin', 'hairdryer', 'mermaid', 'burger', 'lighthouse', 'snail', 'robot', 'moustache', 'hot air balloon', 'dinosaur', 'cactus', 'tooth', 'sandcastle', 'ghost', 'fishing', 'helicopter', 'banana', 'witch', 'bicycle', 'crocodile', 'sofa', 'angel', 'football', 'castle', 'haircut', 'elephant', 'rainbow', 'scissors', 'duck', 'mousetrap', 'sunburn', 'waiter', 'karate', 'lollipop', 'butterfly', 'igloo', 'jellyfish', 'unicorn', 'fireworks', 'handcuffs', 'windmill', 'pineapple', 'dentist'];
const CURSES = {
  one: ['One long line', 'The crayon never leaves the paper, even when you lift your hand.'], fade: ['Vanishing wax', 'Everything you draw disappears after four seconds.'], mirror: ['Mirror hand', 'Your crayon comes out on the opposite side.'], fat: ['Enormous crayon', 'It is far too big, and there is only one.'],
  ruler: ['Straight lines only', 'Drag to place a line. No curves whatsoever.'], rings: ['Circles only', 'Drag outwards to place a circle. That is all you get.'], shaky: ['Three coffees', 'Your hand will not stay still.'], over: ['Upside down', 'Everything you draw comes out the other way up.']
};
const DRAW_T = 55;
game({
  id: 'crayon', isNew: 1, name: 'Cursed Crayons', cat: 'together', kind: 'co', mins: 5, auth: 'host', lay: 'panel', bg: '#C9B3F5', fixed: ['q'],
  line: 'One draws, one guesses, and something is always wrong with the crayon.',
  how: ['The artist sees a secret word and a curse, such as circles only.', 'Draw it while your partner guesses. On one sofa they shout, on two they type.', 'No letters, no numbers. Six drawings, 55 seconds each, taking turns. Five right is three stars.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><rect x="14" y="6" width="80" height="72" rx="4" fill="#fff" transform="rotate(-3 54 42)"/><g fill="none" stroke="#2A4BD8" stroke-width="4"><circle cx="46" cy="50" r="17"/><circle cx="46" cy="26" r="10"/></g><g fill="none" stroke="#E63B2E" stroke-width="4"><circle cx="75" cy="58" r="8"/><circle cx="42" cy="24" r="1.500"/><circle cx="50" cy="24" r="1.500"/></g><g transform="translate(76 48) rotate(38)"><path d="M-9-10h18L3 0h-6z" fill="#B07BE0"/><rect x="-9" y="-50" width="18" height="40" fill="#8A5BD6"/><rect x="-9" y="-42" width="18" height="6" fill="#2A1533"/><rect x="-9" y="-22" width="18" height="6" fill="#2A1533"/><circle cx="-3.500" cy="-31" r="2.500" fill="#fff"/><circle cx="4" cy="-31" r="2.500" fill="#fff"/></g><path d="M104 8l-5 9h7l-5 10" stroke="#FFC22E" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  init(S) { const w = shuffle(S, SCRIBBLE), c = shuffle(S, Object.keys(CURSES)); S.q = Array.from({ length: 6 }, (_, i) => [w[i], c[i]]); S.r = 0; S.ok = 0; this.fresh(S); },
  fresh(S) { S.ph = 0; S.t = DRAW_T; S.gu = []; S.won = 0; }, who_draws: S => (S.first + S.r) & 1,
  need(S) { return S.ph === 0 ? [this.who_draws(S)] : []; }, key: S => S.r + '.' + S.ph, waitLine: 'They are looking at a secret word and a terrible crayon.',
  input(S, p, b, dn, x) {
    const d = this.who_draws(S); if (b === 'go' && S.ph === 0) { S.ph = 1; fx('go'); return; }
    if (b === 'guess' && S.ph === 1 && p !== d) { const g = String(x).slice(0, 30), a = bare(S.q[S.r][0]), k = bare(g); if (!k) return; S.gu = [...S.gu, g].slice(-5); if (k === a || k === a + 's' || (a.length > 4 && near(a, k) < 2)) this.end(S, 1); else fx('tap'); return; }
    if (b === 'got' && S.ph === 1 && !online()) return this.end(S, 1); if (b === 'skip' && S.ph === 1) return this.end(S, 0);
    if (b === 'next' && S.ph === 2) { if (S.r === 5) { const n = S.ok; return finish(S, { win: -1, stars: n > 4 ? 3 : n > 2 ? 2 : n ? 1 : 0, line: `${n} of 6 guessed. The crayons are going back in the cursed box.` }); } S.r++; this.fresh(S); }
  },
  end(S, w) { S.ph = 2; S.won = w; if (w) S.ok++; fx(w ? 'win' : 'bad'); },
  tick(S, dt) { if (S.ph !== 1) return; const o = Math.ceil(S.t); S.t -= dt; if (S.t < 10 && Math.ceil(S.t) !== o) fx('tick'); if (S.t <= 0) this.end(S, 0); },
  hud: S => ['', '', S.ph === 1 ? Math.max(0, Math.ceil(S.t)) + ' seconds' : S.ok + ' right, drawing ' + (S.r + 1) + ' of 6'], hold: .1,
  priv(S, p, el, send) { const [w, k] = S.q[S.r]; el.innerHTML = `<p>Your secret word is</p><div class="big">${esc(w)}</div><div><span class="curse">${CURSES[k][0]}</span></div><p>${CURSES[k][1]}</p><button class="btn p${p}" type="button">${online() ? 'Start drawing' : 'Hide the word and start'}</button>`; $('.btn', el).onclick = () => send('go'); },
  pub(S, el, send) {
    const d = this.who_draws(S), [w, k] = S.q[S.r];
    if (S.ph === 2) { el.innerHTML = `<h2>${S.won ? (online() ? esc(nm(1 - d)) + ' got it!' : 'Got it!') : 'Not this time'}</h2><p>It was</p><div class="big">${esc(w)}</div><canvas class="easel live" id="cc" width="800" height="600"></canvas><button class="btn" type="button">${S.r === 5 ? 'Collect your stars' : 'Next drawing'}</button>`; $('.btn', el).onclick = () => send('next'); return; }
    const L = App.loc.art = { r: S.r, l: [], dirty: 1, sent: 0, ts: new Map() }, head = `<div class="crayon-row"><span class="curse">${CURSES[k][0]}</span></div><div class="timer"><i></i></div><canvas class="easel live" id="cc" width="800" height="600" aria-label="Drawing"></canvas>`;
    if (online() && App.me !== d) {
      el.innerHTML = head + `<form class="crayon-row"><input type="text" id="cg" maxlength="30" autocomplete="off" autocapitalize="off" placeholder="What is it?" aria-label="Your guess" style="flex:1"><button class="btn p${1 - d}" type="submit">Guess</button></form><p id="cl" style="min-height:26px"></p>`;
      $('form', el).onsubmit = e => { e.preventDefault(); const t = $('#cg').value; if (bare(t)) send('guess', t); $('#cg').value = ''; }; if (MOUSE) $('#cg').focus(); return;
    }
    el.innerHTML = head + `<div class="ink">${INKS.slice(0, 7).map((q, i) => `<button type="button" data-k="${i}" aria-label="Colour ${i + 1}" aria-pressed="${!i}" style="background:${q}"></button>`).join('')}<button class="t" type="button" id="cx">Start over</button></div>` + (online() ? `<p>Your word is <b>${esc(w)}</b></p><p id="cl" style="min-height:26px"></p>` : `<div class="crayon-row"><button class="btn p${1 - d}" type="button" id="cy">They got it!</button><button class="link" type="button" id="cn">Give up</button></div>`);
    let ink = 0, cur = null, from = null, end = null, j = [0, 0]; const cv = $('#cc'), size = k === 'fat' ? 46 : 8;
    const at = e => { const r = cv.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 400, y = (e.clientY - r.top) / r.height * 300; if (k === 'mirror') x = 400 - x; if (k === 'over') y = 300 - y; if (k === 'shaky') { j = j.map(q => lerp(q, (Math.random() - .5) * 74, .5)); x += j[0]; y += j[1]; } return [Math.round(clamp(x, 0, 400)), Math.round(clamp(y, 0, 300))]; };
    const add = s => { L.l.push(s); L.ts.set(s, performance.now()); L.dirty = 1; return s; }, room = () => L.l.reduce((a, s) => a + s.length, 0) < 3600;
    cv.onpointerdown = e => { e.preventDefault(); if (!room()) { toast('The crayon has run out. Start over if you need to.'); return; } try { cv.setPointerCapture(e.pointerId); } catch { } from = at(e); cur = add(k === 'one' && end ? [ink, size, ...end, ...from] : [ink, size, ...from]); end = from; };
    cv.onpointermove = e => {
      if (!cur) return; const q = at(e), n = cur.length;
      if (k === 'ruler') cur.splice(2, n, ...from, ...q);
      else if (k === 'rings') { const r = Math.max(3, hyp(q[0] - from[0], q[1] - from[1])), o = []; for (let i = 0; i < 25; i++) o.push(Math.round(from[0] + Math.cos(i * TAU / 24) * r), Math.round(from[1] + Math.sin(i * TAU / 24) * r)); cur.splice(2, n, ...o); }
      else { if (hyp(q[0] - cur[n - 2], q[1] - cur[n - 1]) < 4) return; if (!room()) { cur = null; return; } if (k === 'fade') cur = add([ink, size, cur[n - 2], cur[n - 1], ...q]); else cur.push(...q); }
      end = q; L.dirty = 1;
    };
    cv.onpointerup = cv.onpointercancel = () => { cur = null; }; $('.ink', el).onclick = e => { const i = e.target.dataset.k; if (i != null) { ink = +i; $$('[data-k]', el).forEach(b => b.setAttribute('aria-pressed', b === e.target)); } };
    $('#cx').onclick = () => { L.l = []; cur = end = null; L.dirty = 1; }; if ($('#cy')) { $('#cy').onclick = () => send('got'); $('#cn').onclick = () => send('skip'); }
  },
  refresh(S, el) {
    const cv = $('#cc', el); if (!cv || S.ph === 0) return; const d = this.who_draws(S), now = performance.now(), own = !online() || App.me === d, L = own && App.loc.art?.r === S.r ? App.loc.art : null, b = $('.timer i', el); if (b) b.style.width = clamp(S.t / DRAW_T, 0, 1) * 100 + '%';
    if (L && S.ph === 1) { if (S.q[S.r][1] === 'fade' && L.l.length && now - L.ts.get(L.l[0]) > 4000) { L.l = L.l.filter(s => now - L.ts.get(s) < 4000); L.dirty = 1; } if (online() && L.dirty && now - L.sent > 110 + L.l.length * .25) { L.dirty = 0; L.sent = now; shareBlob(d, { r: S.r, l: L.l }); } }
    const g = $('#cl', el); if (g) { const t = S.gu.length ? (own ? nm(1 - d) + ' guessed: ' : 'Not ') + S.gu.slice(-3).join(', ') : ''; if (g.textContent !== t) g.textContent = t; }
    const B = App.blobs[d], l = L ? L.l : B?.r === S.r ? B.l : [], c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 300); strokes(c, l); if (L && S.ph === 1 && !l.length) txt(c, 'Draw here', 200, 150, 30, '#2a153340');
  }
});

/* ---------------- Which One of Us ---------------- */
const WHICH = ['would survive longest on a desert island', 'takes longer to get ready', 'would talk to the ghost', 'is more likely to cry at an advert', 'would accidentally join a cult', 'hogs the duvet', 'would win a hot-dog eating contest', 'gets lost in a car park', 'would be a better spy', 'is more likely to adopt a goat on impulse', 'says five minutes and means forty', 'would read the instructions', 'snores, and denies it', 'would be recognised by a waiter', 'laughs at their own jokes first', 'would get arrested by mistake', 'is better in a crisis', 'finishes the biscuits', 'falls asleep during the film', 'would write a strongly worded letter', 'is secretly more competitive', 'would befriend a crow', 'packs four outfits for one night', 'would press the red button', 'is worse at leaving parties', 'would become famous first', 'has more tabs open right now', 'would haggle over a teaspoon', 'talks to other people’s dogs more', 'would survive a zombie outbreak', 'is more dramatic when ill', 'would lose their passport', 'gives better presents', 'would sing karaoke sober', 'kills more houseplants', 'is the better driver', 'would start a feud with a neighbour', 'orders the wrong thing, then eats yours', 'would win a staring contest', 'sends more voice notes', 'fell first', 'would forget their own birthday', 'could live without the internet for a month', 'steals the other one’s jumpers'];
game({
  id: 'which', isNew: 1, name: 'Which One of Us', cat: 'together', kind: 'co', mins: 2, auth: 'host', lay: 'arena', ctl: 'two', asis: 1, touch: 'the two names', vw: 560, vh: 480, bg: '#FF9FB2', fixed: ['q'],
  line: 'Which of you hogs the duvet? Answer at the same time, and agree.',
  how: ['Each round asks which of you fits. Pick a name, yours or theirs.', 'Neither of you sees the other&#39;s answer until you have both chosen.', 'Agree on 8 out of 10 for three stars. Then argue about the other two.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><path d="M60 4v82" stroke="#2A1533" stroke-width="3" stroke-dasharray="6 6"/><circle cx="30" cy="58" r="21" fill="#E63B2E"/><circle cx="90" cy="58" r="21" fill="#2A4BD8"/><g fill="#fff"><circle cx="25" cy="54" r="5"/><circle cx="38" cy="54" r="5"/><circle cx="82" cy="54" r="5"/><circle cx="95" cy="54" r="5"/></g><g fill="#2A1533"><circle cx="27" cy="54" r="2.600"/><circle cx="40" cy="54" r="2.600"/><circle cx="80" cy="54" r="2.600"/><circle cx="93" cy="54" r="2.600"/></g><path d="M44 40q8-14 26-8" fill="none" stroke="#2A1533" stroke-width="5" stroke-linecap="round"/><path d="M68 22l10 13-15 4z" fill="#2A1533"/><path d="M76 70q-6 8-22 4" fill="none" stroke="#2A1533" stroke-width="5" stroke-linecap="round"/><path d="M58 64l-12 8 13 8z" fill="#2A1533"/><path d="M22 68q8 7 15 0M83 68q8 7 15 0" stroke="#2A1533" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 16q0-9 9-9t9 8q0 6-8 8v5" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="32" cy="36" r="3.500" fill="#fff"/>',
  init(S) { S.q = shuffle(S, WHICH).slice(0, 10); S.r = 0; S.hit = 0; S.v = [0, 0]; this.fresh(S); }, fresh(S) { S.ph = 0; S.t = 11; S.ch = [-1, -1]; },
  input(S, p, b, dn) { if (!dn || S.ph) return; S.ch[p] = b === 'left' ? 0 : 1; if (S.ch[1 - p] >= 0) S.t = Math.min(S.t, .9); fx('tap'); },
  tick(S, dt) {
    const o = Math.ceil(S.t); S.t -= dt; if (!S.ph && S.t < 4 && S.t > 0 && Math.ceil(S.t) !== o) fx('tick'); if (S.t > 0) return;
    if (!S.ph) { const [a, b] = S.ch; S.ph = 1; S.t = 2.8; S.ok = a >= 0 && a === b ? 1 : 0; if (S.ok) { S.hit++; fx('best'); fx('bits', { x: 280, y: 250, c: C.sun, n: 26, v: 240 }); } else fx('bad'); for (const x of S.ch) if (x >= 0) S.v[x]++; return; }
    if (S.r === 9) { const n = S.hit, w = winner(...S.v), all = S.v[0] + S.v[1]; return finish(S, { win: -1, stars: n > 7 ? 3 : n > 5 ? 2 : n > 3 ? 1 : 0, line: `You agreed ${n} times out of 10. ` + (w < 0 ? 'The votes split evenly, which is suspicious.' : `${nm(w)} got ${S.v[w]} of the ${all} votes and would like a recount.`) }); } S.r++; this.fresh(S);
  },
  hud: S => ['', '', 'Agreed ' + S.hit + ', question ' + (S.r + 1) + ' of 10'], hold: .3, pads: () => [['left', nm(0)], ['right', nm(1)]],
  draw(c, S, v) {
    for (let i = Math.floor(v.L / 60); i < v.R / 60; i++) if (i & 1) { c.fillStyle = '#F792A6'; c.fillRect(i * 60, v.T, 60, v.B - v.T); } c.fillStyle = C.rose; c.fillRect(v.L, 420, v.R - v.L, v.B - 420);
    box(c, 24, 16, 512, 158, 30, C.pap); txt(c, 'Which one of you', 280, 48, 21, C.ink, { body: 1 }); wrapTxt(c, S.q[S.r] + '?', 280, 112, 460, 32); sofa(c, 280, 338, 380);
    if (!S.ph) { box(c, 150, 186, 260, 12, 6, '#2a153326'); box(c, 150, 186, 260 * clamp(S.t / 11, 0, 1), 12, 6, S.t < 4 ? C.tom : C.ink); }
    [0, 1].forEach(p => {
      const x = p ? 360 : 200, k = S.ch[p], hop = S.ph && S.ok && !CALM ? Math.abs(Math.sin(v.t * 8 + p)) * 14 : 0; cushion(c, x, 322 - hop, 40, p, { mood: S.ph ? (S.ok ? 'joy' : 'wow') : k >= 0 ? 'ok' : 'push', lx: S.ph && k >= 0 ? (k === p ? 0 : p ? -1 : 1) : p ? -.4 : .4, ly: S.ph ? 0 : -.7 });
      const X = p ? 462 : 98, show = S.ph && k >= 0; line(c, X, 300, X, 400, C.wood2, 9); box(c, X - 68, 220, 136, 92, 20, show ? PC[k] : C.ink, '#fff', 5); if (show) { cushion(c, X, 254, 19, k, { mood: 'joy' }); txt(c, nm(k), X, 294, Math.min(21, 200 / nm(k).length), '#fff'); } else txt(c, S.ph ? 'No answer' : k >= 0 ? 'Chosen' : '?', X, 268, S.ph || k >= 0 ? 23 : 52, k >= 0 ? C.sun : '#fff');
    });
    if (S.ph) { c.save(); c.translate(280, 216); c.rotate(-.04); txt(c, S.ok ? 'Agreed!' : 'Discuss.', 0, 0, 46, S.ok ? C.teal : C.tom, { out: '#fff' }); c.restore(); }
  }
});

/* ---------------- Breakfast in Bed ---------------- */
game({
  id: 'tray', isNew: 1, name: 'Breakfast in Bed', cat: 'together', kind: 'co', mins: 3, auth: 'host', lay: 'arena', ctl: 'axis', vw: 460, vh: 640, bg: '#F6D9A0', fixed: ['hl', 'tg'],
  line: 'One egg, one tray, one end each. Mind the mouse holes.',
  how: ['You each raise and lower your own end of the tray. The egg rolls downhill.', 'Steer it up the wall and into the glowing egg cup.', 'Every other hole eats your egg. Four eggs, six cups, each higher than the last.'],
  art: '<rect width="120" height="90" fill="#FF8A5C"/><rect x="22" y="0" width="76" height="90" fill="#F6D9A0"/><g fill="#5B2B22"><circle cx="38" cy="22" r="8"/><circle cx="82" cy="44" r="8"/><circle cx="56" cy="50" r="8"/><circle cx="58" cy="8" r="8"/></g><circle cx="80" cy="18" r="11" fill="#FFC22E"/><circle cx="80" cy="18" r="8" fill="#fff"/><path d="M12 76L108 60" stroke="#2A1533" stroke-width="6" stroke-linecap="round"/><ellipse cx="52" cy="59" rx="8" ry="10" fill="#fff" stroke="#2A1533" stroke-width="2"/><circle cx="50" cy="57" r="1.500" fill="#2A1533"/><circle cx="55" cy="57" r="1.500" fill="#2A1533"/><circle cx="11" cy="76" r="11" fill="#E63B2E"/><circle cx="109" cy="60" r="11" fill="#2A4BD8"/><path d="M11 58v-14M6 49l5-6 5 6M109 78v10M104 84l5 6 5-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  init(S) {
    const h = []; let g = 0; while (h.length < 21 && g++ < 3000) { const x = rr(S, 74, 386), y = rr(S, 84, 492); if (h.every(q => hyp(q[0] - x, q[1] - y) > 71)) h.push([Math.round(x), Math.round(y)]); }
    h.sort((a, b) => b[1] - a[1]); S.hl = h; S.tg = [0, 1, 2, 3, 4, 5].map(i => Math.round(i * (h.length - 1) / 5)); S.i = 0; S.eg = 4; S.t = 0; S.u = [0, 0]; this.reset(S);
  },
  reset(S) { S.L = S.R = 588; S.x = 230; S.v = 0; S.f = 0; }, yAt: S => lerp(S.L, S.R, (S.x - 40) / 380) - 15,
  input(S, p, b, dn) { const k = b === 'neg' ? -1 : 1; if (dn) S.u[p] = k; else if (S.u[p] === k) S.u[p] = 0; },
  tick(S, dt) {
    S.t += dt; if (S.f) { S.f.t += dt; if (S.f.t > 1) { if (S.i > 5 || S.eg < 1) return this.end(S); this.reset(S); } return; } if (S.t > 170) return this.end(S);
    const sp = 112 * dt; S.L = clamp(S.L + S.u[0] * sp, 50, 592); S.R = clamp(S.R + S.u[1] * sp, 50, 592); const d = S.R - S.L; if (Math.abs(d) > 96) { const o = (Math.abs(d) - 96) * Math.sign(d); if (S.u[1] * d > 0) S.R -= o; else S.L += o; }
    S.v += (S.R - S.L) / 380 * 820 * dt; S.v *= Math.exp(-.55 * dt); S.x += S.v * dt; if (S.x < 54 || S.x > 406) { S.x = clamp(S.x, 54, 406); if (Math.abs(S.v) > 30) fx('tap'); S.v *= -.3; }
    const y = this.yAt(S), k = S.hl.findIndex(q => hyp(q[0] - S.x, q[1] - y) < 14); if (k < 0) return; const ok = k === S.tg[S.i]; S.f = { t: 0, k, ok: ok ? 1 : 0, x: S.x, y };
    if (ok) { S.i++; fx('best'); fx('bits', { x: S.hl[k][0], y: S.hl[k][1], c: C.sun, n: 24 }); fx('say', { x: S.hl[k][0], y: S.hl[k][1] - 40, t: S.i > 5 ? 'Breakfast is served!' : 'Cup ' + S.i + '!', z: 30 }); } else { S.eg--; fx('splash'); fx('shake', { v: 10 }); fx('say', { x: 230, y: S.hl[k][1] - 40, t: 'The mice say thanks', c: C.tom, z: 26 }); }
  },
  end(S) { const n = S.i; finish(S, { win: -1, stars: n > 5 ? 3 : n > 3 ? 2 : n > 1 ? 1 : 0, line: n > 5 ? `All six cups, with ${S.eg} ${S.eg === 1 ? 'egg' : 'eggs'} to spare.` : `${n} of 6 cups filled. Toast it is.` }); },
  hud: S => ['', '', 'Cup ' + Math.min(6, S.i + 1) + ' of 6, ' + S.eg + (S.eg === 1 ? ' egg' : ' eggs')], hold: .6, pads: () => [['neg', '▲'], ['pos', '▼']],
  draw(c, S, v) {
    c.fillStyle = '#EBC988'; for (let i = Math.floor(v.L / 46); i < v.R / 46; i++) if (i & 1) c.fillRect(i * 46, v.T, 46, v.B - v.T); box(c, 26, 26, 408, 586, 18, C.wood2); box(c, 34, 34, 392, 570, 12, '#FFF3DC'); for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) circ(c, 60 + i * 48 + (j & 1) * 24, 60 + j * 48, 3, '#F2DDB4');
    S.hl.forEach(([x, y], i) => {
      const n = S.tg.indexOf(i), on = n === S.i && !(S.f && S.f.ok), done = n >= 0 && n < S.i;
      if (on) { circ(c, x, y, 33 + Math.sin(v.t * 6) * 4, '#FFC22E66'); circ(c, x, y, 24, C.sun, C.deep, 4); circ(c, x, y, 17, '#fff'); txt(c, n + 1, x, y + 1, 20, C.ink); } else if (done) { circ(c, x, y, 20, C.teal); oval(c, x, y, 9, 12, '#fff'); circ(c, x, y + 1, 5, C.sun); }
      else { circ(c, x, y, 20, C.wood); circ(c, x, y, 17, '#4A2A1B'); if ((i * 7 + Math.floor(v.t * .7)) % 5 === 0) for (const s of [-5, 5]) circ(c, x + s, y - 1, 2.6, C.sun); }
    });
    for (const x of [30, 430]) line(c, x, 40, x, 600, '#2a153322', 5); line(c, 30, S.L + 5, 430, S.R + 5, '#2a153330', 9); line(c, 30, S.L, 430, S.R, C.ink, 11); line(c, 40, S.L - 1, 420, S.R - 1, '#93A1BA', 4);
    [[30, S.L, 0], [430, S.R, 1]].forEach(([x, y, p]) => cushion(c, x, y, 25, p, { mood: S.f ? (S.f.ok ? 'joy' : 'sad') : S.u[p] ? 'push' : 'ok', lx: p ? -1 : 1, ly: S.u[p] }));
    if (!S.f) { c.save(); c.translate(S.x, this.yAt(S)); c.rotate(Math.atan2(S.R - S.L, 380) + (S.x - 230) * .05); oval(c, 0, 0, 12.5, 15, C.ink); oval(c, 0, 0, 10.5, 13, '#fff'); circ(c, -3.5, -2, 1.7, C.ink); circ(c, 3.5, -2, 1.7, C.ink); c.restore(); }
    else if (!S.f.ok) { const s = Math.max(0, 1 - S.f.t * 1.8), h = S.hl[S.f.k]; c.save(); c.translate(lerp(h[0], S.f.x, s), lerp(h[1], S.f.y, s)); c.scale(s, s); c.rotate(S.f.t * 9); oval(c, 0, 0, 12.5, 15, '#fff'); c.restore(); }
  }
});
