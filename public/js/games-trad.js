'use strict';
/* Traditional games, with the rules people already know. */

/* ---------------- Four in a Row ---------------- */
const fourAt = (x, y) => y * 7 + x;
function fourLines(g, k) { // every cell that is part of a line of four, or longer
  const s = new Set(); for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map(i => [x + a * i, y + b * i]); if (l.every(([X, Y]) => X >= 0 && Y >= 0 && X < 7 && Y < 6 && g[fourAt(X, Y)] === k)) l.forEach(([X, Y]) => s.add(fourAt(X, Y))); } return [...s];
}
function coatButton(c, x, y, r, p, rot = 0) { // red ones have four holes, blue ones two, so colour is never the only clue
  c.save(); c.translate(x, y); c.rotate(rot); circ(c, 0, r * .08, r, PD[p]); circ(c, 0, 0, r, PC[p]); circ(c, 0, 0, r * .72, null, PL[p], r * .12);
  const h = p ? [[-.24, 0], [.24, 0]] : [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]; if (p) line(c, -r * .24, 0, r * .24, 0, C.pap, r * .13); else { line(c, -r * .22, -r * .22, r * .22, r * .22, C.pap, r * .1); line(c, r * .22, -r * .22, -r * .22, r * .22, C.pap, r * .1); } for (const [a, b] of h) circ(c, a * r, b * r, r * .12, PD[p]); c.restore();
}
game({
  id: 'four', isNew: 1, name: 'Four in a Row', cat: 'trad', kind: 'vs', mins: 3, auth: 'host', lay: 'arena', ctl: 'lr', touch: 'the board', vw: 560, vh: 650, bg: '#9ADBC5',
  line: 'Drop your buttons and line up four. The classic, sewn from spare coats.',
  how: ['Take turns dropping a button into a column. Slide along the board to aim, let go to drop.', 'Four in a row wins the round: across, down or diagonal.', 'Two rounds, and you each start one. If you win one each, the quicker win takes it.'],
  art: '<rect width="120" height="90" fill="#9ADBC5"/><rect x="14" y="16" width="92" height="66" rx="9" fill="#FFC22E"/><path d="M22 82v8M98 82v8" stroke="#F59A12" stroke-width="8"/><g fill="#B8700A"><circle cx="28" cy="28" r="7.500"/><circle cx="49" cy="28" r="7.500"/><circle cx="71" cy="28" r="7.500"/><circle cx="28" cy="49" r="7.500"/></g><g fill="#E63B2E"><circle cx="28" cy="70" r="7.500"/><circle cx="49" cy="49" r="7.500"/><circle cx="71" cy="49" r="7.500"/><circle cx="92" cy="49" r="7.500"/><circle cx="92" cy="7" r="7.500"/></g><g fill="#2A4BD8"><circle cx="49" cy="70" r="7.500"/><circle cx="71" cy="70" r="7.500"/><circle cx="92" cy="70" r="7.500"/></g><g fill="#FFF8E7"><circle cx="47" cy="47" r="1.500"/><circle cx="51" cy="51" r="1.500"/><circle cx="69" cy="47" r="1.500"/><circle cx="73" cy="51" r="1.500"/><circle cx="90" cy="47" r="1.500"/><circle cx="94" cy="51" r="1.500"/><circle cx="90" cy="5" r="1.500"/><circle cx="94" cy="9" r="1.500"/><circle cx="26" cy="68" r="1.500"/><circle cx="30" cy="72" r="1.500"/><circle cx="47" cy="70" r="1.500"/><circle cx="51" cy="70" r="1.500"/><circle cx="69" cy="70" r="1.500"/><circle cx="73" cy="70" r="1.500"/></g><path d="M92 19v12m-5-5l5 6 5-6" stroke="#2A1533" stroke-width="3" fill="none" stroke-linecap="round"/>',
  init(S) { S.sc = [0, 0]; S.r = 0; S.q = [0, 0]; this.fresh(S); },
  fresh(S) { S.g = Array(42).fill(0); S.turn = (S.first + S.r) & 1; S.cur = 3; S.an = 0; S.stop = 0; S.win = []; S.msg = ''; },
  input(S, p, b, dn, x) {
    if (!dn || p !== S.turn || S.an || S.stop > 0) return; const c = clamp(x | 0, 0, 6);
    if (b === 'left' || b === 'right') { S.cur = clamp(S.cur + (b === 'left' ? -1 : 1), 0, 6); fx('tick'); }
    if (b === 'col' && c !== S.cur) { S.cur = c; fx('tick'); } if (b === 'put') { S.cur = c; this.drop(S, p); } if (b === 'act') this.drop(S, p);
  },
  drop(S, p) { let y = 5; while (y >= 0 && S.g[fourAt(S.cur, y)]) y--; if (y < 0) { fx('bad'); fx('say', { x: 280, y: 300, t: 'That column is full' }); return; } S.g[fourAt(S.cur, y)] = p + 1; S.an = { i: fourAt(S.cur, y), t: 0 }; fx('tap'); },
  col: x => clamp(Math.floor((x - 35) / 70), 0, 6),
  // Slide to aim, let go to drop. Letting go well off the board drops nothing.
  point(S, p, x, y, e) { if (p !== S.turn) return; const c = this.col(x), off = x < -40 || x > 600 || y > 690 || y < -60; if (e === 'up') { if (!off && App.loc.dn === this.no(S)) tell(p, 'put', c); return; } if (e === 'down') { App.loc.dn = this.no(S); App.loc.c = -1; } if (c !== App.loc.c) { App.loc.c = c; tell(p, 'col', c); } },
  no: S => S.r * 100 + S.g.filter(Boolean).length,
  tick(S, dt) {
    if (S.stop > 0) { S.stop -= dt; if (S.stop <= 0) { if (S.r) return this.done(S); S.r++; this.fresh(S); } return; }
    if (S.an) { S.an.t += dt; if (S.an.t > .1 + .058 * (S.an.i / 7 | 0)) this.check(S); }
  },
  check(S) {
    const p = S.turn; S.an = 0; fx('thud'); const w = fourLines(S.g, p + 1); if (w.length) { S.win = w; S.sc[p]++; S.q[p] = S.g.filter(k => k === p + 1).length; S.msg = nm(p) + ' has four!'; S.turn = null; S.stop = 2.6; fx('best'); return; }
    if (S.g.every(Boolean)) { S.msg = 'Board full. No point'; S.turn = null; S.stop = 2.2; fx('buzz'); return; } S.turn = 1 - p;
  },
  done(S) { let w = winner(...S.sc), l = 'All buttons will be returned to their coats.'; if (w < 0 && S.sc[0]) { w = winner(S.q[1], S.q[0]); l = w < 0 ? 'One round each, with ' + S.q[0] + ' buttons each. Inseparable.' : 'One round each, but ' + nm(w) + ' needed only ' + S.q[w] + ' buttons.'; } finish(S, { win: w, score: S.sc, line: l }); },
  hud: S => [S.sc[0], S.sc[1], 'Round ' + (S.r + 1) + ' of 2'], pads: () => [['left', '◀'], ['act', 'Drop', 1], ['right', '▶']], hold: .2,
  draw(c, S, v) {
    for (let i = Math.floor(v.L / 56); i < v.R / 56; i++) if (i & 1) { c.fillStyle = '#8CD0B8'; c.fillRect(i * 56, v.T, 56, v.B - v.T); } const X = x => 70 + x * 70, Y = y => 145 + y * 70, a = S.an, on = S.turn != null && !a;
    for (const x of [44, 484]) { box(c, x, 520, 32, 68, 8, C.deep); box(c, x - 16, 574, 64, 18, 9, C.deep); }
    box(c, 22, 104, 516, 442, 30, C.deep); box(c, 30, 104, 500, 430, 24, '#B8700A'); if (on) { c.fillStyle = PC[S.turn] + '66'; c.fillRect(X(S.cur) - 35, 104, 70, 430); }
    S.g.forEach((k, i) => { if (!k) return; const y = i / 7 | 0, f = a && a.i === i ? Math.min(y, -1.2 + a.t * a.t * 40 + a.t * 9) : y, h = S.win.includes(i); coatButton(c, X(i % 7), Y(f), 30, k - 1, h ? v.t * 2 : i * .7); });
    c.beginPath(); c.roundRect(22, 96, 516, 442, 30); for (let i = 0; i < 42; i++) { const x = X(i % 7), y = Y(i / 7 | 0); c.moveTo(x + 27, y); c.arc(x, y, 27, 0, TAU, true); } c.fillStyle = C.sun; c.fill('evenodd');
    for (let i = 0; i < 42; i++) circ(c, X(i % 7), Y(i / 7 | 0), 27, null, C.deep, 4); for (const i of S.win) circ(c, X(i % 7), Y(i / 7 | 0), 29 + Math.sin(v.t * 9) * 2, null, '#fff', 6);
    if (on) { coatButton(c, X(S.cur), 58 + Math.sin(v.t * 5) * 4, 30, S.turn, 0); poly(c, [[X(S.cur) - 9, 106], [X(S.cur) + 9, 106], [X(S.cur), 118]], C.ink); }
    for (const p of [0, 1]) cushion(c, p ? 508 : 52, 612, 30, p, { mood: S.win.length ? (S.g[S.win[0]] === p + 1 ? 'joy' : 'sad') : S.turn === p ? 'ok' : 'wow', ly: -1, lx: p ? -.6 : .6, sq: S.turn === p && !CALM ? Math.sin(v.t * 6) * .04 : 0 });
    const t = S.msg || (S.turn == null ? '' : nm(S.turn) + ' to drop'); if (t) { box(c, 120, 586, 320, 52, 20, S.msg ? C.sun : PC[S.turn], S.msg ? C.ink : null, 4); txt(c, t, 280, 613, Math.min(26, 520 / t.length), S.msg ? C.ink : '#fff'); }
  }
});

/* ---------------- Hand Cricket ---------------- */
const CK = { wk: 2, balls: 18 }, SHOTS = ['', 'Nudged for one', 'Two, well run', 'Three!', 'Four! To the boundary', 'Five, somehow', 'Six! Into the crowd'];
/* A mitten showing n: 1 to 5 are fingers, 6 is a thumbs up, 0 is a fist. */
function mitt(c, x, y, s, n, p, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(p ? -s : s, s); const k = PC[p], d = PD[p]; box(c, -19, 26, 38, 26, 8, PL[p], d, 3);
  if (n === 5 || n === 6) { c.save(); c.translate(-20, 10); c.rotate(n === 6 ? -.12 : -.85); box(c, n === 6 ? -10 : -8, n === 6 ? -48 : -36, n === 6 ? 20 : 16, n === 6 ? 56 : 44, 9, k, d, 3); c.restore(); }
  for (let i = 0; i < 4; i++) { const up = n > i && n < 6; box(c, -25 + i * 12.6, up ? -56 + [6, 0, 3, 12][i] : -22, 12.4, up ? 60 : 24, 6.2, k, d, 3); }
  box(c, -26, -8, 52, 40, 13, k, d, 3); c.fillStyle = k; c.fillRect(-23, -10, 46, 12); if (n < 5) box(c, -26, 4, 34, 14, 7, k, d, 3); c.restore();
}
game({
  id: 'cricket', isNew: 1, name: 'Hand Cricket', cat: 'trad', kind: 'vs', mins: 2, auth: 'host', live: true, lay: 'arena', ctl: 'act', touch: 'the six buttons', padCls: 'six', asis: 1, vw: 560, vh: 520, bg: '#8CC043',
  hint: ['Q W E A S D', 'U I O J K L', '1 to 6'], keymap: Object.fromEntries([...['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD'].map((k, i) => [k, [0, 'n' + (i + 1)]]), ...['KeyU', 'KeyI', 'KeyO', 'KeyJ', 'KeyK', 'KeyL'].map((k, i) => [k, [1, 'n' + (i + 1)]]), ...[1, 2, 3, 4, 5, 6].flatMap(i => [['Digit' + i, [0, 'n' + i]], ['Numpad' + i, [0, 'n' + i]]])]),
  tip: (p, k) => App.mode === 'local' ? ['QWEASD', 'UIOJKL'][p][k[1] - 1] : '',
  line: 'The playground classic. Read their mind, or lose your wicket.',
  how: ['Both pick a number from 1 to 6 before the hands come out. You can change your mind until the last moment.', 'Different numbers: the batter scores the batter&#39;s number. Same number: out!', 'Two wickets or 18 balls each, then swap and chase. An odd or even toss decides who bats first.'],
  art: '<rect width="120" height="90" fill="#8CC043"/><path d="M0 62h120v28H0z" fill="#E9D3A0"/><path d="M14 30v44M22 30v44M30 30v44" stroke="#A86B34" stroke-width="4" stroke-linecap="round"/><path d="M12 28h10M22 28h10" stroke="#2A1533" stroke-width="3" stroke-linecap="round"/><g stroke="#A01C15" stroke-width="2.500"><rect x="46" y="14" width="9" height="34" rx="4.500" fill="#E63B2E"/><rect x="56" y="10" width="9" height="38" rx="4.500" fill="#E63B2E"/><rect x="66" y="38" width="9" height="16" rx="4.500" fill="#E63B2E"/><rect x="44" y="40" width="33" height="28" rx="9" fill="#E63B2E"/></g><g stroke="#172C8C" stroke-width="2.500"><path d="M108 44L97 18q-5-6-9 0l10 34z" fill="#2A4BD8"/><rect x="80" y="38" width="33" height="30" rx="9" fill="#2A4BD8"/></g><circle cx="83" cy="12" r="7" fill="#C9342B"/><path d="M79 8q4 4 8 8" stroke="#fff" stroke-width="1.600" fill="none"/>',
  init(S) { S.ph = 0; S.t = 0; S.odd = 1; S.turn = S.first; S.h = [0, 0]; S.sh = [0, 0]; S.run = [0, 0]; S.wk = [0, 0]; S.bl = [0, 0]; S.inn = 0; S.bat = 0; S.log = []; S.msg = ''; S.au = [0, 0]; },
  input(S, p, b, dn) {
    const n = +String(b).slice(1); if (!dn || b[0] !== 'n' || !(n > 0 && n < 7)) return;
    if (S.ph === 0 && p === S.turn && n < 3) { S.odd = n & 1; S.msg = nm(p) + ' says ' + (S.odd ? 'odd' : 'even'); S.turn = null; this.ask(S, 1, 4); fx('good'); }
    else if (S.ph === 2 && S.t <= 0 && p === S.turn && n < 3) { S.bat = n === 1 ? p : 1 - p; S.msg = nm(p) + (n === 1 ? ' will bat' : ' will bowl'); S.turn = null; this.ask(S, 3, 4); fx('good'); }
    else if (S.ph === 1 || S.ph === 3) { if (!S.h[p]) fx('tick'); S.h[p] = n; }
  },
  ask(S, ph, t) { S.ph = ph; S.t = S.T = t; S.h = [0, 0]; S.sh = [0, 0]; S.au = [0, 0]; },
  over(S) { const b = S.bat; return S.wk[b] >= CK.wk || S.bl[b] >= CK.balls || (S.inn && S.run[b] > S.run[1 - b]); },
  tick(S, dt) {
    const was = S.t; S.t -= dt; if ((S.ph === 1 || S.ph === 3) && S.t > 0 && S.t < 1.5 && Math.ceil(was * 2) !== Math.ceil(S.t * 2)) fx('tap'); if (S.t > 0) return;
    if (S.ph === 1 || S.ph === 3) {
      for (const p of [0, 1]) if (!S.h[p]) { S.h[p] = ri(S, 1, 6); S.au[p] = 1; } S.sh = S.h.slice(); const [a, b] = S.sh;
      if (S.ph === 1) { const w = ((a + b) & 1) === S.odd ? S.first : 1 - S.first; S.msg = a + ' and ' + b + ' make ' + (a + b) + '. ' + nm(w) + ' wins the toss'; S.ph = 2; S.t = 1.2; S.turn = w; fx('best'); return; }
      const p = S.bat, n = S.sh[p]; S.bl[p]++; S.ph = 4; S.t = 1.7;
      if (a === b) { S.wk[p]++; S.log.push(0); S.msg = 'Out! Both showed ' + a; S.t = 2.2; fx('crash'); fx('shake', { v: 14 }); fx('bits', { x: 462, y: 214, c: C.wood2, n: 16 }); }
      else { S.run[p] += n; S.log.push(n); S.msg = SHOTS[n]; fx(n > 3 ? 'best' : 'good'); if (n === 6) { S.t = 2; fx('bits', { x: 160, y: 80, c: C.sun, n: 24, v: 240 }); } }
    } else if (S.ph === 4) {
      if (!this.over(S)) return this.ask(S, 3, 2.5); if (S.inn) return this.end(S);
      S.ph = 5; S.t = 3.4; S.inn = 1; S.msg = nm(1 - S.bat) + ' needs ' + (S.run[S.bat] + 1) + ' to win'; S.bat = 1 - S.bat; S.log = []; S.sh = [0, 0]; fx('go');
    } else if (S.ph === 5) this.ask(S, 3, 3.5);
  },
  end(S) { const b = S.bat, w = winner(...S.run), l = CK.balls - S.bl[b], d = S.run[1 - b] - S.run[b]; finish(S, { win: w, score: S.run, line: w < 0 ? 'A tied match. Shake mittens.' : w === b ? nm(w) + ' chased it down with ' + l + (l === 1 ? ' ball' : ' balls') + ' to spare.' : nm(w) + ' wins by ' + d + (d === 1 ? ' run.' : ' runs.') }); },
  hud: S => [S.run[0] + '/' + S.wk[0], S.run[1] + '/' + S.wk[1], S.ph < 3 ? 'The toss' : S.inn ? 'Target ' + (S.run[1 - S.bat] + 1) : 'First innings'],
  pads: (S, p) => S.turn != null ? (p === S.turn ? (S.ph ? [['n1', 'Bat'], ['n2', 'Bowl']] : [['n1', 'Odd'], ['n2', 'Even']]) : []) : [1, 2, 3, 4, 5, 6].map(n => ['n' + n, n]), hold: .3,
  draw(c, S, v) {
    for (let i = Math.floor(v.T / 40); i < v.B / 40; i++) if (i & 1) { c.fillStyle = '#80B43A'; c.fillRect(v.L, i * 40, v.R - v.L, 40); } c.fillStyle = C.sky; c.fillRect(v.L, v.T, v.R - v.L, 74 - v.T); c.fillStyle = C.teal; c.fillRect(v.L, 60, v.R - v.L, 26); for (let i = Math.floor(v.L / 80); i < v.R / 80; i++) if (i & 1) { c.fillStyle = '#ffffff30'; c.fillRect(i * 80, 60, 80, 26); }
    const show = S.ph === 4, u = show ? 1 - clamp((S.t - .2) / 1.5, 0, 1) : 0, n = show ? S.sh[S.bat] : 0, out = show && S.sh[0] === S.sh[1], hop = show && (out || n > 3) && !CALM;
    for (let i = 0; i < 9; i++) thing(c, [3, 1, 6, 10, 0, 11, 2, 7, 5][i], 36 + i * 61, 64 - (hop ? Math.abs(Math.sin(v.t * 9 + i)) * 12 : 0), .72, i % 6); c.fillStyle = C.teal; c.fillRect(v.L, 64, v.R - v.L, 6);
    poly(c, [[60, 226], [520, 226], [540, 262], [40, 262]], '#E9D3A0'); line(c, 414, 230, 408, 258, '#fff', 4); line(c, 110, 230, 104, 258, '#fff', 4);
    const bat = S.bat, bowl = 1 - bat, on = S.ph > 2; const late = u > .28;
    // stumps
    for (let i = 0; i < 3; i++) { const f = out && late ? (u - .28) * 1.4 : 0; c.save(); c.translate(462 + i * 11 + f * (30 + i * 26), 246 - f * (90 - i * 20) + f * f * 90); c.rotate(f * (1 + i)); line(c, 0, 0, 0, -58, C.wood2, 5); c.restore(); } if (!(out && late)) line(c, 460, 188, 486, 188, C.ink, 4);
    if (on) {
      const run = S.ph === 3 ? clamp(1 - S.t / Math.min(S.T, 1.2), 0, 1) : 1; cushion(c, 66 + run * 34, 206 - Math.abs(Math.sin(run * 9)) * 10 * (run < 1 ? 1 : 0), 30, bowl, { mood: out ? 'joy' : show && n > 3 && late ? 'sad' : 'push', lx: 1, rot: show ? .2 * (1 - u) : 0 });
      const sw = show ? clamp((u - .12) * 5, 0, 1) : 0; cushion(c, 414, 206, 30, bat, { mood: out && late ? 'wow' : show && late ? 'joy' : 'ok', lx: -1, rot: sw * -.15 }); c.save(); c.translate(394, 214); c.rotate(lerp(.5, 2.5, sw)); line(c, 0, 0, 0, 16, C.ink, 6); box(c, -7, 14, 14, 46, 5, '#E9C48A', C.wood2, 3); c.restore();
      if (show) { let x, y; if (u < .28) { const k = u / .28; x = lerp(112, out ? 462 : 392, k); y = 196 + k * 26 - Math.sin(k * Math.PI) * 8; } else if (out) { const k = (u - .28) / .72; x = 470 + k * 60; y = 222 + k * 20; } else { const k = clamp((u - .28) / .6, 0, 1); x = lerp(392, [0, 330, 270, 200, 40, 90, 160][n], k); y = lerp(222, n === 6 ? 40 : 100 + (n < 4 ? 90 - n * 10 : 0), k) - Math.sin(k * Math.PI) * [0, 10, 20, 34, 30, 70, 120][n]; } circ(c, x, y, 8, '#C9342B', '#7E1812', 2); }
      txt(c, nm(bat) + ' bats', 414, 160, 17, C.ink, { out: C.pap });
    } else for (const p of [0, 1]) cushion(c, p ? 330 : 230, 206, 34, p, { mood: S.ph === 2 && S.turn === p ? 'joy' : 'ok', lx: p ? -.6 : .6 });
    // the two hands, on their own cards, bobbing to the count
    const ask = S.ph === 1 || S.ph === 3, bob = ask && !CALM ? Math.abs(Math.sin(Math.min(S.t, 1.5) * Math.PI * 2)) * (S.t < 1.5 ? 16 : 0) : 0;
    for (const p of [0, 1]) { const x = p ? 446 : 114; box(c, x - 92, 280, 184, 150, 26, C.pap, PC[p], 6); if (S.sh[p]) { mitt(c, x - (p ? -16 : 16), 368, 1.12, S.sh[p], p); circ(c, p ? x - 60 : x + 60, 312, 22, PC[p]); txt(c, S.sh[p], p ? x - 60 : x + 60, 313, 28, '#fff'); if (S.au[p]) txt(c, 'Too slow, so a random one', x, 418, 13, C.ink, { body: 1 }); } else { mitt(c, x, 342 - bob, 1, 0, p); if (ask) txt(c, S.h[p] ? 'Ready' : 'Pick a number', x, 414, 16, S.h[p] ? C.teal : C.ink, { body: 1 }); } }
    if (ask) { circ(c, 280, 354, 48, C.ink); c.beginPath(); c.moveTo(280, 354); c.arc(280, 354, 48, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(S.t / S.T, 0, 1)); c.fillStyle = C.sun; c.fill(); circ(c, 280, 354, 34, C.ink); txt(c, S.t < 1.5 ? 3 - Math.min(2, Math.floor(S.t * 2)) : '...', 280, 356, 34, '#fff'); }
    else if (show) { const q = Math.min(1, .5 + u * 4); c.save(); c.translate(280, 354); c.scale(q, q); circ(c, 0, 0, 50, out ? C.tom : n > 3 ? C.sun : '#fff', C.ink, 5); txt(c, out ? 'Out' : '+' + n, 0, 2, out ? 34 : 42, out ? '#fff' : C.ink); c.restore(); }
    const l = S.turn != null ? (S.ph ? S.msg : nm(S.turn) + ', call odd or even') : ask ? (S.ph === 1 ? S.msg : S.log.length ? (S.inn ? nm(bat) + ' needs ' + (S.run[bowl] + 1 - S.run[bat]) + ' from ' + (CK.balls - S.bl[bat]) : 'Ball ' + (S.bl[bat] + 1) + ' of ' + CK.balls) : S.inn ? 'Second innings. ' + nm(bat) + ' chases' : S.msg) : S.msg;
    box(c, 30, 444, 500, 46, 18, C.ink); txt(c, l, 280, 468, Math.min(24, 780 / l.length), '#fff'); if (S.ph === 2 && S.t <= 0) txt(c, 'Bat or bowl?', 280, 354, 22, C.ink, { out: C.pap });
    const o = S.log.slice(-8); o.forEach((k, i) => { const x = 280 + (i - (o.length - 1) / 2) * 30; circ(c, x, 118, 13, k ? k > 3 ? C.sun : '#fff' : C.tom, C.ink, 2.5); txt(c, k || 'W', x, 119, 15, k ? C.ink : '#fff'); });
  }
});

/* ---------------- Carrom ---------------- */
const CB = { L: 44, R: 556, T: 124, B: 636, r: 15, s: 19, each: 6, turns: 8, lo: 140, hi: 460 };
const POCKETS = [[57, 137], [543, 137], [57, 623], [543, 623]];
game({
  id: 'carrom', isNew: 1, name: 'Carrom', cat: 'trad', kind: 'vs', mins: 5, auth: 'host', lay: 'arena', ctl: 'lrud', touch: 'the board', hint: ['A D to slide, W S to aim, hold space', '← → to slide, ↑ ↓ to aim, hold enter', 'Left and right to slide, up and down to aim, hold space'], flip: 1, vw: 600, vh: 760, bg: '#2F8F83',
  line: 'Flick the striker, sink your coins, and mind the golden queen.',
  how: ['Slide the striker along the strip at your end. Then pull back anywhere on the board and let go to flick.', 'Pocket your own coin and you go again. Coins are 1 point. The queen is 3, but only if you pocket one of yours in the same or the next flick.', 'Pocket the striker and one of your coins comes back. Two boards, and you each start one.'],
  art: '<rect width="120" height="90" fill="#2F8F83"/><rect x="17" y="2" width="86" height="86" rx="8" fill="#A86B34"/><rect x="24" y="9" width="72" height="72" rx="3" fill="#F3DDB0"/><g fill="#2A1533"><circle cx="29" cy="14" r="6"/><circle cx="91" cy="14" r="6"/><circle cx="29" cy="76" r="6"/><circle cx="91" cy="76" r="6"/></g><path d="M38 68h44M38 22h44" stroke="#E63B2E" stroke-width="2"/><circle cx="60" cy="42" r="15" fill="none" stroke="#2A1533" stroke-width="1.500"/><g fill="#E63B2E"><circle cx="50" cy="36" r="5"/><circle cx="66" cy="50" r="5"/><circle cx="80" cy="30" r="5"/></g><g fill="#2A4BD8"><circle cx="54" cy="50" r="5"/><circle cx="68" cy="34" r="5"/><circle cx="38" cy="26" r="5"/></g><circle cx="60" cy="42" r="5" fill="#FFC22E" stroke="#2A1533" stroke-width="1.500"/><path d="M58 60L52 43" stroke="#2A1533" stroke-width="2.500" stroke-dasharray="4 3"/><circle cx="60" cy="68" r="7" fill="#FFF8E7" stroke="#2A1533" stroke-width="2"/><circle cx="60" cy="68" r="2.500" fill="#E63B2E"/>',
  by: p => p ? 196 : 564,
  init(S) { S.sc = [0, 0]; S.bd = 0; this.rack(S); },
  // Red and blue swap places when the board is turned round, so neither end has the better break.
  rack(S) { const a0 = rr(S, 0, TAU / 6); S.c = [[300, 380, 0, 0, 2]]; for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6; S.c.push([300 + Math.cos(a) * 31, 380 + Math.sin(a) * 31, 0, 0, i & 1]); } for (let i = 0; i < 6; i++) { const a = a0 + (i + .5) * TAU / 6; S.c.push([300 + Math.cos(a) * 55, 380 + Math.sin(a) * 55, 0, 0, i & 1]); } S.qn = -1; S.pend = 0; S.tn = 0; S.no = (S.no || 0) + 1; S.turn = (S.first + S.bd) & 1; S.msg = ''; this.next(S); },
  next(S) { S.ph = 0; S.t = 0; S.no++; S.b = 0; S.pw = 0; S.chg = 0; S.got = []; S.k = [[0, 0, 0, 0], [0, 0, 0, 0]]; S.sx = this.spot(S, S.turn, 300, 0); },
  left: (S, k) => S.c.filter(d => d[4] === k).length,
  pts(S, p) { return S.sc[p] + CB.each - this.left(S, p) + (S.qn === p ? 3 : 0); },
  // The nearest place on the baseline that is not on top of a coin. dir limits the search to one side.
  spot(S, p, x, dir) { const y = this.by(p), ok = q => q >= CB.lo && q <= CB.hi && !S.c.some(d => d[4] < 3 && hyp(d[0] - q, d[1] - y) < CB.r + CB.s + 1), x0 = clamp(x, CB.lo, CB.hi); for (let i = 0; i < 160; i++) for (const s of dir ? [dir] : [1, -1]) if (ok(x0 + s * i * 2)) return x0 + s * i * 2; return dir ? this.spot(S, p, x0, 0) : x0; },
  aim(S) { const l = App.loc.a; return l && l.no === S.no && performance.now() < l.till ? l.v : [S.sx, S.b, S.pw]; },
  input(S, p, b, dn, x) {
    const i = ['left', 'right', 'up', 'down'].indexOf(b); if (i >= 0) { S.k[p][i] = dn && p === S.turn ? 1 : 0; return; } if (p !== S.turn || S.ph) return;
    if (b === 'act') { if (dn) { S.chg = 1; S.ct = 0; } else if (S.chg) { S.chg = 0; if (S.pw > .04) this.shoot(S, p); } return; }
    if ((b === 'aim' || b === 'shoot') && dn && Array.isArray(x)) { S.sx = this.spot(S, p, +x[0] || 300, 0); S.b = clamp(+x[1] || 0, -1.4, 1.4); S.pw = clamp(+x[2] || 0, 0, 1); S.chg = 0; if (b === 'shoot' && S.pw > .04) this.shoot(S, p); }
  },
  shoot(S, p) { const v = 170 + 1330 * S.pw ** 1.35; S.c.push([S.sx, this.by(p), Math.sin(S.b) * v, (p ? 1 : -1) * Math.cos(S.b) * v, 3]); S.ph = 1; S.t = 0; S.got = []; S.msg = ''; S.pw = 0; fx('thud'); },
  // The strip slides the striker. Anywhere else is a slingshot: the flick goes the opposite way to the pull.
  point(S, p, x, y, e) {
    const L = App.loc; if (p !== S.turn || S.ph) { L.g = null; return; } if (e === 'down') { const [a, b] = this.aim(S); L.g = { slide: p ? y < 100 : y > 660, x, y, no: S.no, a, b }; } const g = L.g; if (!g || g.no !== S.no) return; let v;
    if (g.slide) v = [Math.round(this.spot(S, p, x, 0)), g.b, 0]; else { const dx = g.x - x, f = (p ? 1 : -1) * (g.y - y), l = hyp(dx, f), a = Math.atan2(dx, f), back = Math.abs(a) > 2; v = [g.a, l < 16 ? g.b : clamp(a, -1.4, 1.4), back ? 0 : clamp((l - 16) / 190, 0, 1)]; }
    v[1] = Math.round(v[1] * 1000) / 1000; v[2] = Math.round(v[2] * 100) / 100; clearTimeout(L.tT); L.a = { no: S.no, v, till: e === 'up' ? performance.now() + 500 : Infinity };
    if (e === 'up') { L.g = null; return tell(p, v[2] > .04 && !g.slide ? 'shoot' : 'aim', v); } const go = () => { L.at = performance.now(); if (App.S === S && L.g === g && !S.ph) tell(p, 'aim', v); }, gap = 60 - (performance.now() - (L.at || 0)); if (online() && gap > 0) L.tT = setTimeout(go, gap); else go();
  },
  tick(S, dt) {
    S.t += dt;
    if (S.ph === 0) { const k = S.k[S.turn], d = k[1] - k[0]; if (d) { S.hd = Math.min(1, (S.hd || 0) + dt * 1.6); S.sx = this.spot(S, S.turn, S.sx + d * (50 + 210 * S.hd) * dt, d); } else S.hd = 0; const a = k[3] - k[2]; if (a) { S.ha = Math.min(1, (S.ha || 0) + dt * 1.2); S.b = clamp(S.b + a * (.12 + .9 * S.ha) * dt, -1.4, 1.4); } else S.ha = 0; if (S.chg) { S.ct += dt; S.pw = .5 - Math.cos(S.ct * 2.4) / 2; } return; }
    if (S.ph === 1) { let mv = false; for (let i = 0; i < 6; i++) mv = this.move(S, dt / 6) || mv; if ((!mv && S.t > .25) || S.t > 9) this.settle(S); return; }
    if (S.t < (S.ph === 3 ? 3.2 : .9)) return; if (S.ph === 2) return S.end ? this.close(S) : this.next(S);
    if (S.bd) return finish(S, { win: winner(...S.sc), score: S.sc, line: S.sc[0] === S.sc[1] ? 'Level after two boards. Powder your hands and go again.' : 'The board has been wiped down for next time.' }); S.bd++; this.rack(S);
  },
  move(S, h) {
    let mv = false; const C1 = S.c; for (const d of C1) { const v = hyp(d[2], d[3]); if (v < 7) { d[2] = d[3] = 0; continue; } mv = true; const f = Math.max(0, v - (230 + v * .32) * h) / v; d[2] *= f; d[3] *= f; d[0] += d[2] * h; d[1] += d[3] * h; }
    for (let i = C1.length - 1; i >= 0; i--) { const d = C1[i]; if (!POCKETS.some(([x, y]) => hyp(d[0] - x, d[1] - y) < 23)) continue; C1.splice(i, 1); S.got.push(d[4]); fx('pop'); fx(d[4] === 3 ? 'bad' : 'coin'); fx('bits', { x: d[0], y: d[1], c: [C.tom, C.cob, C.sun, C.pap][d[4]], n: 14 }); }
    for (const d of C1) { const r = d[4] === 3 ? CB.s : CB.r; for (const [i, lo, hi] of [[0, CB.L + r, CB.R - r], [1, CB.T + r, CB.B - r]]) if (d[i] < lo || d[i] > hi) { const v = d[i + 2]; d[i] = clamp(d[i], lo, hi); d[i + 2] = (d[i] === lo ? 1 : -1) * Math.abs(v) * .78; if (Math.abs(v) > 160) fx('tick'); } }
    for (let i = 0; i < C1.length; i++) for (let j = i + 1; j < C1.length; j++) { const a = C1[i], b = C1[j], R = (a[4] === 3 ? CB.s : CB.r) + (b[4] === 3 ? CB.s : CB.r); let x = b[0] - a[0], y = b[1] - a[1]; const l = hyp(x, y) || .01; if (l >= R) continue; x /= l; y /= l; const ma = a[4] === 3 ? 2 : 1, mb = b[4] === 3 ? 2 : 1, o = (R - l) / (ma + mb); a[0] -= x * o * mb; a[1] -= y * o * mb; b[0] += x * o * ma; b[1] += y * o * ma; const v = (a[2] - b[2]) * x + (a[3] - b[3]) * y; if (v <= 0) continue; const q = 1.93 * v / (ma + mb); a[2] -= q * mb * x; a[3] -= q * mb * y; b[2] += q * ma * x; b[3] += q * ma * y; if (v > 90) fx('tap'); } return mv;
  },
  back(S, k) { for (let i = 0; i < 400; i++) { const a = i * 2.4, r = 3.2 * Math.sqrt(i) * 2, x = 300 + Math.cos(a) * r, y = 380 + Math.sin(a) * r; if (!S.c.some(d => hyp(d[0] - x, d[1] - y) < CB.r * 2 + 1)) { S.c.push([x, y, 0, 0, k]); return; } } },
  settle(S) {
    const p = S.turn, o = nm(p), own = S.got.filter(k => k === p).length, foul = S.got.includes(3), q = S.got.includes(2); S.c = S.c.filter(d => d[4] !== 3); for (const d of S.c) d[2] = d[3] = 0; let again = own > 0 && !foul; S.ph = 2; S.t = 0; S.end = 0; const m = [];
    if (foul) { m.push('Striker in the pocket'); if (this.left(S, p) < CB.each) { this.back(S, p); m[0] += ', a coin comes back'; } if (q || S.pend) { this.back(S, 2); S.pend = 0; } }
    else if (q || S.pend) { if (own) { S.qn = p; S.pend = 0; m.push('The queen is yours! +3'); fx('best'); } else if (q) { S.pend = 1; again = true; m.push('Queen! Now pocket one of yours to keep her'); } else { S.pend = 0; this.back(S, 2); m.push('Not covered. The queen goes back'); } }
    if (!m.length) m.push(own > 1 ? own + ' at once!' : own ? 'Pocketed! ' + o + ' goes again' : S.got.length ? 'Kind of you. That was ' + nm(1 - p) + '&#39;s' : ''); S.msg = m[0].replace('&#39;', '\u2019'); if (S.msg && (foul || S.pend)) S.t = -.7;
    if (!this.left(S, 0) || !this.left(S, 1)) { S.end = 1; S.msg = nm(this.left(S, 0) ? 1 : 0) + ' has cleared the board'; S.t = -.8; fx('best'); return; }
    if (!again) { S.tn++; if (S.tn >= CB.turns * 2) { S.end = 1; S.msg = 'That was the last turn'; S.t = -.8; return; } S.turn = 1 - p; }
  },
  close(S) { S.sc = [this.pts(S, 0), this.pts(S, 1)]; S.ph = 3; S.t = 0; S.turn = null; S.msg = ''; fx('win'); },
  hud(S) { const f = S.ph === 3 ? S.sc : [this.pts(S, 0), this.pts(S, 1)], l = CB.turns - (S.tn >> 1); return [f[0], f[1], S.ph !== 3 && l < 3 ? (l < 2 ? 'Last turns' : '2 turns left') : 'Board ' + (S.bd + 1) + ' of 2']; }, pads: () => [], hold: .2,
  // Where the striker first touches something, so the aim line can stop there.
  reach(S, x, y, b, p) { const dx = Math.sin(b), dy = (p ? 1 : -1) * Math.cos(b); for (let i = 0; i < 260; i++) { x += dx * 3; y += dy * 3; if (S.c.some(d => d[4] < 3 && hyp(d[0] - x, d[1] - y) < CB.r + CB.s) || x < CB.L + CB.s || x > CB.R - CB.s || y < CB.T + CB.s || y > CB.B - CB.s) break; } return [x, y]; },
  coin(c, x, y, k, p) {
    const r = k === 3 ? CB.s : CB.r; oval(c, x + 2, y + 4, r, r, '#2a153330'); if (k === 3) { circ(c, x, y, r, C.pap, C.ink, 3); circ(c, x, y, r * .62, null, p == null ? C.ink : PC[p], 3); circ(c, x, y, r * .26, p == null ? C.ink : PC[p]); return; }
    circ(c, x, y, r, k === 2 ? C.deep : PD[k]); circ(c, x, y, r - 2.5, k === 2 ? C.sun : PC[k]); if (k === 2) poly(c, [[x - 7, y + 5], [x - 8, y - 5], [x - 3.5, y - .5], [x, y - 7], [x + 3.5, y - .5], [x + 8, y - 5], [x + 7, y + 5]], C.ink); else if (k) { circ(c, x, y, r * .5, null, PL[1], 2.5); circ(c, x, y, 2.5, PL[1]); } else { line(c, x - 5, y, x + 5, y, PL[0], 3); line(c, x, y - 5, x, y + 5, PL[0], 3); }
  },
  draw(c, S, v) {
    for (let i = Math.floor(v.L / 60); i < v.R / 60; i++) if (i & 1) { c.fillStyle = '#2A8176'; c.fillRect(i * 60, v.T, 60, v.B - v.T); }
    box(c, 4, 88, 592, 592, 26, '#1F6B61'); box(c, 4, 82, 592, 592, 26, C.wood2); box(c, 12, 90, 576, 576, 20, C.wood); box(c, CB.L - 4, CB.T - 4, 520, 520, 8, '#7A4A1F'); box(c, CB.L, CB.T, 512, 512, 4, '#F3DDB0');
    circ(c, 300, 380, 74, null, C.ink, 2.5); circ(c, 300, 380, 66, null, C.tom, 1.5); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; oval(c, 300 + Math.cos(a) * 40, 380 + Math.sin(a) * 40, 17, 6, '#E8A54A80', a); } circ(c, 300, 380, 17, '#E8A54A80');
    for (let i = 0; i < 4; i++) { c.save(); c.translate(300, 380); c.rotate(i * Math.PI / 2); line(c, -150, 172, 150, 172, C.ink, 2.5); line(c, -150, 196, 150, 196, C.ink, 1.5); for (const s of [-1, 1]) { circ(c, s * 160, 184, 13, '#F3DDB0', C.ink, 2); circ(c, s * 160, 184, 8.5, C.tom); } c.rotate(Math.PI / 4); line(c, 0, 180, 0, 286, C.ink, 2); poly(c, [[-5, 276], [5, 276], [0, 290]], C.ink); c.restore(); }
    for (const [x, y] of POCKETS) { circ(c, x, y, 25, C.ink); circ(c, x, y, 25, null, '#7A4A1F', 3); }
    const act = S.turn != null && !S.ph, p = S.turn, [sx, b, pw] = act ? this.aim(S) : [300, 0, 0], me = act && mine(p);
    for (const q of [0, 1]) {
      const y = q ? 41 : 719, on = act && p === q, up = q && isFace() || v.turned ? Math.PI : 0; box(c, 118, y - 23, 364, 46, 23, on ? PC[q] : '#ffffff22'); line(c, CB.lo, y, CB.hi, y, on ? PL[q] : '#ffffff30', 5); if (on) { circ(c, sx, y + 2, 19, PD[q]); circ(c, sx, y, 19, '#fff', C.ink, 3); for (const s of [-1, 1]) poly(c, [[sx + s * 5, y - 6], [sx + s * 5, y + 6], [sx + s * 12, y]], C.ink); }
      c.save(); c.translate(q ? 540 : 60, y); c.rotate(up); cushion(c, 0, 0, 27, q, { mood: S.ph === 3 ? (S.sc[q] >= S.sc[1 - q] ? 'joy' : 'sad') : S.ph === 1 ? 'wow' : 'ok', ly: up ? 0 : q ? 1 : -1 }); c.restore();
      const n = CB.each - this.left(S, q); for (let i = 0; i < CB.each; i++) { const x = q ? 100 - (i % 3) * 22 : 500 + (i % 3) * 22, Y = y + ((i / 3 | 0) ? 11 : -11); circ(c, x, Y, 8.5, i < n ? PC[q] : '#ffffff25', i < n ? PD[q] : null, 2); } if (S.qn === q) circ(c, q ? 34 : 566, y, 9, C.sun, C.ink, 2.5);
    }
    if (act) {
      const y = this.by(p), [ex, ey] = this.reach(S, sx, y, b, p), dx = Math.sin(b), dy = (p ? 1 : -1) * Math.cos(b); c.setLineDash([9, 9]); line(c, sx + dx * 26, y + dy * 26, ex, ey, pw > .04 || S.chg ? C.ink : '#2a153360', 3.5); c.setLineDash([]); circ(c, ex, ey, CB.s, null, pw > .04 ? C.ink : '#2a153360', 2.5);
      if (pw > .04) { const l = 24 + pw * 74, k = pw > .8 ? C.tom : pw > .45 ? C.deep : C.teal; line(c, sx - dx * 24, y - dy * 24, sx - dx * l, y - dy * l, C.ink, 15); line(c, sx - dx * 24, y - dy * 24, sx - dx * l, y - dy * l, k, 9); }
    }
    for (const d of S.c) this.coin(c, d[0], d[1], d[4], S.turn); if (act) this.coin(c, sx, this.by(p), 3, p);
    const say = (t, y, k, z) => { c.save(); c.translate(300, y); if (v.turned) c.rotate(Math.PI); const w = Math.min(500, 60 + t.length * z * .56); box(c, -w / 2, -26, w, 52, 20, k, C.ink, 4); txt(c, t, 0, 2, Math.min(z, 440 / t.length / .54), k === C.ink || k === C.tom || k === C.cob ? '#fff' : C.ink); c.restore(); };
    if (S.ph === 2 && S.msg) say(S.msg, 380, C.sun, 24); if (S.ph === 3) say(S.bd ? 'Final board: ' + S.sc[0] + ' to ' + S.sc[1] : 'After one board: ' + S.sc[0] + ' to ' + S.sc[1], 380, C.sun, 28);
    if (act && me && S.t < 6 && S.no < 6) say(p && !online() ? 'Slide the strip, pull back, let go' : 'Slide the strip, then pull back and let go', p ? 500 : 260, C.pap, 19);
  }
});

/* ---------------- Battleships ---------------- */
const SEA = 8, FLEET = [4, 3, 3, 2], BOATS = ['bath liner', 'tugboat', 'submarine', 'rubber dinghy'], FLEETN = FLEET.reduce((a, b) => a + b);
/* A boat is [column, row, turned]. Its length comes from its place in the fleet. */
const boatCells = (b, i) => Array.from({ length: FLEET[i] }, (_, k) => (b[1] + (b[2] ? k : 0)) * SEA + b[0] + (b[2] ? 0 : k));
const boatFits = (b, i, fleet) => b[0] >= 0 && b[1] >= 0 && b[0] + (b[2] ? 1 : FLEET[i]) <= SEA && b[1] + (b[2] ? FLEET[i] : 1) <= SEA && !boatCells(b, i).some(x => fleet.some((o, j) => j !== i && o && boatCells(o, j).includes(x)));
function anyFleet() { for (; ;) { const f = []; FLEET.forEach((n, i) => { for (let k = 0; k < 200 && !f[i]; k++) { const b = [Math.random() * SEA | 0, Math.random() * SEA | 0, Math.random() < .5 ? 1 : 0]; if (boatFits(b, i, f)) f[i] = b; } }); if (f.filter(Boolean).length === FLEET.length) return f; } }
function boatArt(i, p, turned) { // drawn lying down, then turned
  const w = FLEET[i] * 40, k = PC[p], d = PD[p], l = PL[p], fun = x => `<circle cx="${x}" cy="20" r="8" fill="${C.sun}" stroke="${C.ink}" stroke-width="2.500"/><circle cx="${x}" cy="20" r="3.500" fill="${C.ink}"/>`;
  const hull = `<path d="M6 20Q8 7 22 6H${w - 26}Q${w - 10} 8 ${w - 4} 20 ${w - 10} 32 ${w - 26} 34H22Q8 33 6 20z" fill="${k}" stroke="${d}" stroke-width="3"/>`;
  const top = [`<rect x="26" y="12" width="98" height="16" rx="8" fill="${C.pap}"/>${fun(46)}${fun(75)}${fun(104)}`, `<rect x="22" y="12" width="38" height="16" rx="5" fill="${C.pap}"/>${fun(74)}<circle cx="96" cy="20" r="4" fill="${l}"/>`, `<rect x="40" y="13" width="34" height="14" rx="7" fill="${d}"/><circle cx="57" cy="20" r="4.500" fill="${C.sun}"/><path d="M14 13v14" stroke="${l}" stroke-width="5" stroke-linecap="round"/>`, `<ellipse cx="38" cy="20" rx="19" ry="7" fill="${C.pap}"/><path d="M30 13v14M44 13v14" stroke="${d}" stroke-width="3"/>`][i];
  return turned ? `<svg viewBox="0 0 40 ${w}" aria-hidden="true"><g transform="translate(40 0) rotate(90)">${hull}${top}</g></svg>` : `<svg viewBox="0 0 ${w} 40" aria-hidden="true">${hull}${top}</svg>`;
}
const boatBox = (b, i) => { const u = 100 / SEA; return `left:${b[0] * u}%;top:${b[1] * u}%;width:${(b[2] ? 1 : FLEET[i]) * u}%;height:${(b[2] ? FLEET[i] : 1) * u}%`; }, seaName = i => 'ABCDEFGH'[i % SEA] + ((i / SEA | 0) + 1);
game({
  id: 'ships', isNew: 1, name: 'Battleships', cat: 'trad', kind: 'vs', mins: 4, auth: 'host', lay: 'panel', bg: '#9CCBF2',
  line: 'Two fleets, one bathtub, no mercy. Find theirs before they find yours.',
  how: ['In secret, arrange your four boats. Drag to move one, tap to turn it.', 'Take turns firing at your partner&#39;s half of the bath. A hit means you fire again.', 'Sink all four to win. If whoever started does it first, the other gets one last turn.'],
  waitLine: 'They are still hiding their fleet. No peeking.',
  art: '<rect width="120" height="90" fill="#5DB1EA"/><g stroke="#8CCBEF" stroke-width="2"><path d="M20 0v90M40 0v90M60 0v90M80 0v90M100 0v90M0 15h120M0 35h120M0 55h120M0 75h120"/></g><path d="M24 25q2-8 10-8h38q9 1 13 8-4 7-13 8H34q-8 0-10-8z" fill="#E63B2E" stroke="#A01C15" stroke-width="2"/><rect x="34" y="21" width="36" height="8" rx="4" fill="#FFF8E7"/><g fill="#FFC22E" stroke="#2A1533" stroke-width="1.500"><circle cx="42" cy="25" r="4.500"/><circle cx="58" cy="25" r="4.500"/></g><path d="M44 65q2-8 10-8h20q8 1 11 8-3 7-11 8H54q-8 0-10-8z" fill="#2A4BD8" stroke="#172C8C" stroke-width="2"/><path d="M70 50l4 8 9-3-4 8 8 5-9 2 1 9-7-6-7 6 1-9-9-2 8-5-4-8 8 3z" fill="#FFC22E" stroke="#E63B2E" stroke-width="2.500" stroke-linejoin="round"/><g fill="none" stroke="#fff" stroke-width="3"><circle cx="30" cy="45" r="5"/><circle cx="110" cy="25" r="5"/><circle cx="90" cy="45" r="5"/><circle cx="10" cy="65" r="5"/></g>',
  init(S) { S.f = [0, 0]; S.s = ['0'.repeat(SEA * SEA), '0'.repeat(SEA * SEA)]; S.turn = null; S.n = 0; S.w = 0; S.go = 0; S.at = -1; S.msg = ''; },
  need: S => [0, 1].filter(p => !S.f[p]), key: S => S.n + '.' + (S.turn ?? 'x') + (S.over ? 'e' : ''),
  hits: (S, q) => [...S.s[q]].filter(x => x === '2').length, sunk: (S, q, i) => !!S.f[q] && boatCells(S.f[q][i], i).every(x => S.s[q][x] === '2'),
  input(S, p, b, dn, x) {
    if (b === 'hide') { if (!S.f[p] && Array.isArray(x) && x.length === FLEET.length && x.every(o => Array.isArray(o) && o.length === 3 && o.every(Number.isInteger)) && x.every((o, i) => boatFits(o, i, x))) { S.f[p] = x; if (S.f[0] && S.f[1]) { S.turn = S.first; S.msg = nm(S.turn) + ', fire first'; fx('go'); } } return; }
    if (b !== 'fire' || S.turn == null || S.w > 0 || (online() && p !== S.turn) || !Number.isInteger(x) || x < 0 || x >= SEA * SEA) return; p = S.turn; const q = 1 - p; if (S.s[q][x] !== '0') return;
    const i = S.f[q].findIndex((o, k) => boatCells(o, k).includes(x)); S.s[q] = S.s[q].slice(0, x) + (i < 0 ? 1 : 2) + S.s[q].slice(x + 1); S.n++; S.at = x;
    if (i < 0) { S.msg = seaName(x) + '. Splash!'; S.w = 1.25; S.go = 1; fx('splash'); return; } const all = this.hits(S, q) === FLEETN;
    if (this.sunk(S, q, i)) { S.msg = all ? nm(p) + ' sank the whole fleet!' : nm(p) + ' sank the ' + BOATS[i] + '!'; fx('crash'); fx('best'); } else { S.msg = seaName(x) + '. A hit! Fire again'; fx('thud'); fx('good'); } S.w = all ? 1.8 : .35; S.go = all ? 1 : 0;
  },
  tick(S, dt) {
    if (S.w <= 0 || S.turn == null) return; S.w -= dt; if (S.w > 0 || !S.go) return; S.go = 0; const p = S.turn, down = [0, 1].map(q => this.hits(S, q) === FLEETN);
    // Both sides get the same number of turns, so going first is no advantage.
    if (p !== S.first && (down[0] || down[1])) { const l = [0, 1].map(q => FLEETN - this.hits(S, q)); S.turn = null; return finish(S, { win: winner(...l), score: l, line: l[0] === l[1] ? 'Both fleets are at the bottom of the bath.' : 'Counted in pieces of boat still floating.' }); }
    S.turn = 1 - p; S.at = -1; S.msg = down[1 - p] ? nm(1 - p) + ', last turn. Hit everything!' : nm(1 - p) + ' to fire'; S.n++; fx('pop');
  },
  hud(S) { return [FLEETN - this.hits(S, 0), FLEETN - this.hits(S, 1), 'Pieces afloat']; }, hold: 3,
  priv(S, p, el, send) {
    let f = anyFleet(), g = null; el.innerHTML = `<h2>${esc(nm(p))}, hide your fleet</h2><p>Drag a boat to move it. Tap it to turn it.</p><div class="sea big" id="sset">${FLEET.map((n, i) => `<button class="boat" type="button" data-b="${i}" aria-label="${BOATS[i]}, ${n} squares. Arrow keys move it, enter turns it."></button>`).join('')}</div><div class="wordsact"><button class="btn soft" type="button" id="smix">Shuffle</button><button class="btn" type="button" id="sgo">Ready</button></div>`;
    const sea = $('#sset'), B = $$('.boat', sea), put = i => { B[i].style.cssText = boatBox(f[i], i); B[i].innerHTML = boatArt(i, p, f[i][2]); }, all = () => FLEET.forEach((_, i) => put(i)); all();
    // Turning keeps the boat as close as it can to where it was.
    const turn = i => { const o = f[i], t = o[2] ? 0 : 1; let best = null; for (let y = 0; y < SEA; y++) for (let x = 0; x < SEA; x++) { const b = [x, y, t], d = hyp(x - o[0], y - o[1]); if (boatFits(b, i, f) && (!best || d < best[1])) best = [b, d]; } if (best) { f[i] = best[0]; put(i); SFX.pop(); } else SFX.buzz(); };
    sea.onpointerdown = e => { const b = e.target.closest('.boat'); if (!b) return; const i = +b.dataset.b; try { b.setPointerCapture(e.pointerId); } catch { } g = { i, x: e.clientX, y: e.clientY, from: f[i].slice(), far: 0 }; b.classList.add('up'); };
    sea.onpointermove = e => { if (!g) return; const u = sea.clientWidth / SEA, dx = e.clientX - g.x, dy = e.clientY - g.y; if (hyp(dx, dy) > 8) g.far = 1; if (!g.far) return; const i = g.i, t = g.from[2], b = [clamp(g.from[0] + Math.round(dx / u), 0, SEA - (t ? 1 : FLEET[i])), clamp(g.from[1] + Math.round(dy / u), 0, SEA - (t ? FLEET[i] : 1)), t]; if (boatFits(b, i, f) && String(b) !== String(f[i])) { f[i] = b; put(i); SFX.tick(); } };
    sea.onpointerup = sea.onpointercancel = e => { if (!g) return; const { i, far } = g; g = null; B[i].classList.remove('up'); if (!far && e.type === 'pointerup') turn(i); };
    sea.onclick = e => { const b = e.target.closest('.boat'); if (b && e.detail === 0) turn(+b.dataset.b); };
    sea.onkeydown = e => { const b = e.target.closest('.boat'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!b || !d) return; e.preventDefault(); const i = +b.dataset.b, o = [f[i][0] + d[0], f[i][1] + d[1], f[i][2]]; if (boatFits(o, i, f)) { f[i] = o; put(i); SFX.tick(); } else SFX.buzz(); };
    $('#smix').onclick = () => { f = anyFleet(); all(); SFX.pop(); }; $('#sgo').onclick = () => send('hide', f);
  },
  pub(S, el, send) {
    const t = S.turn, end = t == null, my = online() ? App.me : -1, can = !end && (!online() || t === my);
    const sea = q => {
      const big = end || q === 1 - t, fire = big && can, boats = S.f[q].map((b, i) => end || q === my || this.sunk(S, q, i) ? `<i class="boat ${this.sunk(S, q, i) ? 'sunk' : ''}" style="${boatBox(b, i)}">${boatArt(i, q, b[2])}</i>` : '').join('');
      const cells = [...S.s[q]].map((h, i) => `<button type="button" data-i="${i}" ${fire && h === '0' ? '' : 'disabled'} class="${h === '1' ? 'miss' : h === '2' ? 'hit' : ''}${big && !end && i === S.at ? ' now' : ''}" aria-label="${seaName(i)}${h === '1' ? ', splash' : h === '2' ? ', hit' : ''}"></button>`).join('');
      return `<div class="water ${big ? 'big' : 'sm'}"><b class="p${q}">${esc(nm(q))}${big ? '&#39;s boats' : ''}</b><div class="sea ${fire ? 'aim' : ''}">${boats}${cells}</div><div class="fleet">${FLEET.map((n, i) => `<i class="${this.sunk(S, q, i) ? 'gone' : ''}" style="--n:${n}" title="${BOATS[i]}"></i>`).join('')}</div></div>`;
    };
    const say = end ? 'Someone pulled the plug' : S.msg; el.innerHTML = `<h2 class="call" style="font-size:min(40px, ${Math.min(8, 150 / say.length)}vw)${end ? '' : ';color:' + PD[t]}">${esc(say)}</h2><div class="seas ${end ? 'end' : ''}">${end ? sea(0) + sea(1) : sea(1 - t) + sea(t)}</div>`;
    const a = $('.sea.aim', el); if (a) a.onclick = e => { const i = e.target.dataset?.i; if (i != null) send('fire', +i); };
  }
});
