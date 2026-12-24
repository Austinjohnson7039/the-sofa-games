'use strict';

/* ---------------- Wobbly Shelf ---------------- */
function knick(c, w, x, y, p) { // objects sit with their base at y; heavier is bigger
  const k = p > 1 ? '#9C8F7A' : PC[p], d = p > 1 ? '#6E6351' : PD[p], l = p > 1 ? '#C2B59E' : PL[p]; c.save(); c.translate(x, y);
  if (w === 1) { box(c, -10, -16, 20, 16, [2, 2, 8, 8], k); c.beginPath(); c.arc(12, -9, 5, -1.6, 1.6); c.strokeStyle = k; c.lineWidth = 3; c.stroke(); }
  if (w === 2) { box(c, -9, -22, 18, 22, 3, k); line(c, 0, -22, 0, -29, C.ink, 2); oval(c, 0, -34, 4, 6, C.sun); }
  if (w === 3) { box(c, -11, -14, 22, 14, [2, 2, 6, 6], k); box(c, -7, -42, 14, 30, 7, '#5E8F2B'); box(c, -16, -34, 8, 14, 4, '#5E8F2B'); box(c, 8, -38, 8, 14, 4, '#5E8F2B'); }
  if (w === 4) { box(c, -19, -11, 38, 11, 2, k); box(c, -16, -22, 34, 11, 2, l); box(c, -18, -33, 32, 11, 2, d); box(c, -14, -43, 30, 10, 2, k); }
  if (w === 5) { circ(c, 0, -23, 23, '#BFE3FA', k, 4); c.save(); c.beginPath(); c.arc(0, -23, 20, 0, TAU); c.clip(); c.fillStyle = '#5DB1EA'; c.fillRect(-24, -30, 48, 40); c.restore(); oval(c, 0, -18, 8, 5, C.deep); poly(c, [[7, -18], [14, -23], [14, -13]], C.deep); }
  if (w === 6) { c.beginPath(); c.arc(0, -40, 13, Math.PI, 0); c.strokeStyle = d; c.lineWidth = 8; c.stroke(); circ(c, 0, -23, 24, k, d, 3); circ(c, -8, -31, 5, l); }
  box(c, -11, -14 - (w > 4 ? 5 : 0), 22, 18, 6, '#fff', C.ink, 2); txt(c, w, 0, -4 - (w > 4 ? 5 : 0), 15, C.ink); c.restore();
}
game({
  id: 'shelf', name: 'Wobbly Shelf', cat: 'mind', kind: 'vs', mins: 3, auth: 'host', lay: 'arena', ctl: 'lrud', vw: 640, vh: 560, bg: '#9ADBC5',
  line: 'One badly fitted shelf. Whoever brings it down loses.',
  how: ['You each own the same six objects, weighing 1 to 6. Take turns placing one.', 'Weight counts more the further it sits from the middle bracket.', 'Every object loosens the screws, so the shelf forgives less and less. Best of 3.'],
  art: '<rect width="120" height="90" fill="#9ADBC5"/><g transform="rotate(9 60 56)"><rect x="8" y="54" width="104" height="7" rx="2" fill="#A86B34"/><rect x="18" y="38" width="13" height="16" rx="2" fill="#E63B2E"/><circle cx="92" cy="40" r="14" fill="#2A4BD8"/><path d="M85 27a8 8 0 0 1 14 0" fill="none" stroke="#172C8C" stroke-width="5"/><rect x="50" y="46" width="20" height="8" fill="#FFC22E"/><rect x="52" y="38" width="17" height="8" fill="#E63B2E"/><rect x="74" y="42" width="4" height="12" rx="2" fill="#5E8F2B"/></g><path d="M54 61h12l-6 14z" fill="#2A1533"/><circle cx="60" cy="22" r="9" fill="#fff"/><path d="M60 16v6l4 3" stroke="#2A1533" stroke-width="2" fill="none"/>',
  init(S) { S.sc = [0, 0]; S.r = 0; this.fresh(S); },
  fresh(S) { S.sl = Array(13).fill(0); S.have = [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]; S.sl[6 + (rnd(S) < .5 ? -1 : 1) * ri(S, 2, 4)] = [2, 2]; S.n = 0; S.turn = (S.first + S.r) & 1; S.sel = 1; S.cur = 6; S.fall = 0; S.ang = 0; S.av = 0; S.wait = 0; },
  lim: S => 14 - S.n * .6, tq: S => S.sl.reduce((a, x, i) => a + (x ? (i - 6) * x[1] : 0), 0),
  input(S, p, b, dn, x) {
    if (!dn || p !== S.turn || S.fall || S.wait > 0) return; const H = S.have[p];
    if (b === 'left' || b === 'right') { let i = S.cur; const d = b === 'left' ? -1 : 1; do i += d; while (i >= 0 && i < 13 && S.sl[i]); if (i >= 0 && i < 13) S.cur = i; fx('tick'); }
    if (b === 'up' || b === 'down') { const i = H.indexOf(S.sel); S.sel = H[(i + (b === 'up' ? 1 : H.length - 1)) % H.length]; fx('tick'); }
    if (b === 'item' && H.includes(x)) { S.sel = x; fx('tick'); }
    if (b === 'slot' && x >= 0 && x < 13 && !S.sl[x]) { if (S.cur === x) return this.put(S, p); S.cur = x; fx('tick'); }
    if (b === 'act') this.put(S, p);
  },
  put(S, p) {
    if (S.sl[S.cur] || !S.have[p].includes(S.sel)) return; S.sl[S.cur] = [p, S.sel]; S.have[p] = S.have[p].filter(x => x !== S.sel); S.n++; fx('thud'); S.av += (S.cur - 6) * S.sel * .012; S.wait = .8;
    if (Math.abs(this.tq(S)) > this.lim(S)) { S.fall = 2.6; S.lose = p; S.turn = null; fx('creak'); return; }
    fx('creak'); if (!S.have[0].length && !S.have[1].length) { S.fall = 2.4; S.lose = -1; S.turn = null; return; }
    S.turn = 1 - p; S.sel = S.have[1 - p][0]; if (S.sl[S.cur]) { for (let d = 1; d < 13; d++) { if (S.sl[S.cur - d] === 0) { S.cur -= d; break; } if (S.sl[S.cur + d] === 0) { S.cur += d; break; } } }
  },
  point(S, p, x, y, e) { if (e !== 'down' || p !== S.turn) return; if (y > 440) { const i = Math.round((x - (p ? 352 : 38)) / 50); if (S.have[p].includes(i + 1)) tell(p, 'item', i + 1); } else tell(p, 'slot', Math.round((x - 320) / 45) + 6); },
  tick(S, dt) {
    S.wait -= dt; const L = this.lim(S), T = this.tq(S);
    if (S.fall > 0) { const was = S.fall; S.fall -= dt; if (S.lose >= 0) { S.av += Math.sign(T) * dt * 5; S.ang = clamp(S.ang + S.av * dt, -1.35, 1.35); if (was > 1.6 && S.fall <= 1.6) { fx('crash'); fx('shake', { v: 18 }); } } if (S.fall <= 0) { if (S.lose >= 0) S.sc[1 - S.lose]++; else { S.sc[0]++; S.sc[1]++; } if (Math.max(...S.sc) > 1) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'Seven years of bad luck, shared equally.' }); S.r++; this.fresh(S); } return; }
    S.av += ((T / L * .2 - S.ang) * 40 - S.av * 2.6) * dt; S.ang += S.av * dt;
  },
  hud: S => [S.sc[0], S.sc[1], S.turn == null ? '' : nm(S.turn) + ' to place'], pads: S => [['left', '◀'], ['act', 'Put down the ' + (S.sel || ''), 1], ['right', '▶']],
  draw(c, S, v) {
    for (let i = Math.floor(v.L / 80); i < v.R / 80; i++) { c.fillStyle = '#8CD0B8'; c.fillRect(i * 80, v.T, 40, v.B - v.T); } const Y = 300, danger = Math.abs(this.tq(S)) / this.lim(S);
    box(c, 270, 34, 100, 74, 8, C.wood); box(c, 278, 42, 84, 58, 4, C.sky); cat(c, 322, 76, 20, S.r & 1, 0, danger < .7); poly(c, [[292, Y + 8], [348, Y + 8], [320, Y + 66]], C.ink); for (const s of [-1, 1]) circ(c, 320 + s * 12, Y + 22 + (S.n * 1.2), 4, '#fff');
    c.save(); c.translate(320, Y); c.rotate(S.ang); box(c, -308, 0, 616, 16, 5, C.wood2); c.fillStyle = '#C98A4B'; c.fillRect(-304, 2, 608, 4); for (let i = 0; i < 13; i++) { const x = (i - 6) * 45; circ(c, x, 9, 2.5, '#5B3614'); const k = S.sl[i]; if (k) { const f = S.lose >= 0 && S.fall > 0 ? (2.6 - S.fall) : 0; knick(c, k[1], x + Math.sign(S.ang) * f * f * 130, f * f * f * 60, k[0]); } }
    if (S.turn != null && !S.sl[S.cur]) { c.globalAlpha = .55; knick(c, S.sel, (S.cur - 6) * 45, -14 - Math.abs(Math.sin(v.t * 4)) * 8, S.turn); c.globalAlpha = 1; poly(c, [[(S.cur - 6) * 45 - 9, 30], [(S.cur - 6) * 45 + 9, 30], [(S.cur - 6) * 45, 18]], PC[S.turn]); } c.restore();
    c.fillStyle = C.teal; c.fillRect(v.L, 440, v.R - v.L, v.B - 440);
    [0, 1].forEach(p => { const x0 = p ? 352 : 38; box(c, x0 - 32, 452, 314, 96, 18, S.turn === p ? C.pap : '#ffffff40'); S.have[p].forEach(w => { const x = x0 + (w - 1) * 50; if (S.turn === p && S.sel === w) box(c, x - 25, 458, 50, 84, 12, C.sun); knick(c, w, x, 532, p); }); });
    txt(c, danger > .75 ? 'It is creaking' : danger > .4 ? 'Leaning a bit' : 'Steady', 320, 402, 24, danger > .75 ? C.tom : C.ink);
    if (S.fall > 0 && S.fall < 1.5) txt(c, S.lose >= 0 ? nm(S.lose) + ' broke the shelf' : 'It held! A point each', 320, 190, 42, C.ink, { out: C.pap });
  }
});

/* ---------------- Thermostat Wars ---------------- */
const TOPICS = ['Karaoke in front of strangers', 'Camping in the rain', 'A surprise party in your honour', 'Three-hour naps', 'Ice baths', 'Matching outfits', 'Sleeping with the window open', 'People who talk during films', 'Moving to a lighthouse', 'Baby goats at a wedding', 'Board games that last all day', 'Getting a tattoo on a whim', 'Eating dessert first', 'Road trips with no plan', 'Being filmed while dancing', 'Breakfast for dinner', 'Watching horror films alone', 'Lending someone your toothbrush', 'Learning the accordion', 'Socks in bed', 'Raw onions', 'Six in the morning', 'Museum gift shops', 'Cold pizza', 'Small talk with neighbours', 'Reaching the airport four hours early', 'Adopting a third pet', 'Sharing a dessert', 'Swimming in a cold lake', 'Group chats', 'Being tickled', 'Assembling flat-pack furniture', 'Fancy dress', 'Reading the ending first', 'Haggling at a market', 'Singing in the car', 'Folding fitted sheets', 'Trying the spiciest thing on the menu', 'Phone calls from unknown numbers', 'Snow'];
const HEATS = v => v < 6 ? 'Absolutely not' : v < 13 ? 'Rather not' : v < 18 ? 'A bit chilly' : v < 23 ? 'Lukewarm' : v < 29 ? 'Warm to it' : v < 36 ? 'Love it' : 'Burning passion';
game({
  id: 'thermo', name: 'Thermostat Wars', cat: 'mind', kind: 'vs', mins: 4, auth: 'host', lay: 'panel', bg: '#FFC22E',
  line: 'Set how warm you feel about it. Then read your partner&#39;s temperature.',
  how: ['Each round names one thing, such as ice baths.', 'In secret, set your own honest temperature and guess your partner&#39;s.', 'Closest guesses score up to 10. Five rounds. Knowing them well is the whole skill.'],
  art: '<rect width="120" height="90" fill="#9ADBC5"/><circle cx="60" cy="46" r="36" fill="#FFF8E7"/><path d="M36 66a31 31 0 1 1 48 0" fill="none" stroke="#4E8FE8" stroke-width="8"/><path d="M60 15a31 31 0 0 1 24 51" fill="none" stroke="#E63B2E" stroke-width="8"/><circle cx="60" cy="46" r="18" fill="#2A1533"/><path d="M60 46l16-20" stroke="#FFC22E" stroke-width="5" stroke-linecap="round"/><path d="M60 46L44 30" stroke="#FF9FB2" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="46" r="5" fill="#fff"/>',
  init(S) { S.r = 0; S.q = shuffle(S, TOPICS).slice(0, 5); S.a = [0, 0]; S.show = 0; S.sc = [0, 0]; S.got = [0, 0]; },
  need: S => S.show ? [] : [0, 1].filter(p => !S.a[p]), key: S => S.r + '.' + S.show,
  input(S, p, b, dn, x) {
    if (b === 'set' && !S.show && x) { S.a[p] = [clamp(x[0] | 0, 0, 40), clamp(x[1] | 0, 0, 40)]; if (S.a[0] && S.a[1]) { S.got = [0, 1].map(q => Math.max(0, 10 - Math.floor(Math.abs(S.a[q][1] - S.a[1 - q][0]) / 2.5))); S.sc = S.sc.map((s, q) => s + S.got[q]); S.show = 1; fx('best'); } }
    if (b === 'next' && S.show) { if (S.r === 4) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'Out of 50. The heating stays where it is.' }); S.r++; S.a = [0, 0]; S.show = 0; }
  },
  tick() { }, hud: S => [S.sc[0], S.sc[1], 'Round ' + (S.r + 1) + ' of 5'], hold: .1,
  priv(S, p, el, send) {
    const o = esc(nm(1 - p)); el.innerHTML = `<h2>${esc(S.q[S.r])}</h2><div class="stack"><div class="sheet p${p}"><div class="dial"><span class="v" id="v0">20°</span><label for="d0">How warm do you feel about it?</label><input id="d0" type="range" min="0" max="40" value="20"><span id="h0"></span></div></div><div class="sheet"><div class="dial"><span class="v" id="v1">20°</span><label for="d1">What did ${o} set?</label><input id="d1" type="range" min="0" max="40" value="20"><span id="h1"></span></div></div></div><button class="btn" type="button">Lock it in</button>`;
    const up = () => [0, 1].forEach(i => { const v = +$('#d' + i).value; $('#v' + i).textContent = v + '°'; $('#h' + i).textContent = HEATS(v); }); el.oninput = up; up(); $('.btn', el).onclick = () => send('set', [+$('#d0').value, +$('#d1').value]);
  },
  pub(S, el, send) {
    const row = p => `<div class="sheet"><div class="thermo"><i style="left:${S.a[p][0] / .4}%"><span>${esc(nm(p))}: ${S.a[p][0]}°, ${HEATS(S.a[p][0]).toLowerCase()}</span></i><i class="g" style="left:${S.a[1 - p][1] / .4}%"><span>${esc(nm(1 - p))} guessed ${S.a[1 - p][1]}°</span></i></div><b>${esc(nm(1 - p))} scores ${S.got[1 - p]}</b></div>`;
    el.innerHTML = `<h2>${esc(S.q[S.r])}</h2><div class="stack">${row(0)}${row(1)}</div><button class="btn" type="button">${S.r === 4 ? 'See who won' : 'Next one'}</button>`; $('.btn', el).onclick = () => send('next');
    for (const s of $$('.thermo i span', el)) { const l = parseFloat(s.parentElement.style.left); if (l < 28) { s.style.left = '-4px'; s.style.transform = 'none'; } if (l > 72) { s.style.left = 'auto'; s.style.right = '-4px'; s.style.transform = 'none'; } }
  }
});


/* ---------------- Spin Cycle ---------------- */
const DN = 6, drumAt = (x, y) => y * DN + x;
function drumTurn(g, d) { return g.map((_, i) => { const x = i % DN, y = i / DN | 0; return d > 0 ? g[drumAt(y, DN - 1 - x)] : g[drumAt(DN - 1 - y, x)]; }); }
function drumFall(g) { const o = Array(DN * DN).fill(0), f = Array(DN * DN).fill(0); for (let x = 0; x < DN; x++) { let y = DN - 1; for (let q = DN - 1; q >= 0; q--) if (g[drumAt(x, q)]) { o[drumAt(x, y)] = g[drumAt(x, q)]; f[drumAt(x, y)] = y - q; y--; } } return [o, f]; }
function drumLines(g, k) { const s = new Set(); for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map(i => [x + a * i, y + b * i]); if (l.every(([X, Y]) => X >= 0 && Y >= 0 && X < DN && Y < DN && g[drumAt(X, Y)] === k)) l.forEach(([X, Y]) => s.add(drumAt(X, Y))); } return [...s]; }
game({
  id: 'spin', isNew: 1, name: 'Spin Cycle', cat: 'mind', kind: 'vs', mins: 3, auth: 'host', lay: 'arena', ctl: 'lr', vw: 560, vh: 620, bg: '#9CCBF2',
  line: 'Four in a row, inside a washing machine you are allowed to turn.',
  how: ['Take turns dropping a sock ball into the drum. Four in a row wins the round.', 'Or spend your turn spinning the drum a quarter turn. Everything tumbles to the new bottom.', 'You each get two spins a round. If a spin lines up both of you, you both score. First to 2.'],
  art: '<rect width="120" height="90" fill="#9ADBC5"/><rect x="18" y="2" width="84" height="88" rx="8" fill="#FFF8E7"/><circle cx="60" cy="50" r="35" fill="#2A1533"/><circle cx="60" cy="50" r="29" fill="#9CCBF2"/><g transform="rotate(14 60 50)"><g fill="#E63B2E"><circle cx="48" cy="62" r="6"/><circle cx="61" cy="62" r="6"/><circle cx="61" cy="49" r="6"/><circle cx="48" cy="36" r="6"/></g><g fill="#2A4BD8"><circle cx="74" cy="62" r="6"/><circle cx="48" cy="49" r="6"/><circle cx="74" cy="49" r="6"/></g></g><path d="M92 30a38 38 0 0 1 2 38" fill="none" stroke="#FFC22E" stroke-width="5" stroke-linecap="round"/><path d="M100 62l-8 12-6-12z" fill="#FFC22E"/><circle cx="28" cy="11" r="4" fill="#E63B2E"/><rect x="38" y="7" width="26" height="8" rx="3" fill="#2A1533"/>',
  init(S) { S.sc = [0, 0]; S.r = 0; this.fresh(S); },
  fresh(S) { S.g = Array(36).fill(0); S.sp = [2, 2]; S.turn = (S.first + S.r) & 1; S.mv = S.turn; S.cur = 2; S.an = 0; S.stop = 0; S.win = []; S.msg = ''; },
  input(S, p, b, dn, x) {
    if (!dn || p !== S.turn || S.an || S.stop > 0) return; if (b === 'left') S.cur = Math.max(-1, S.cur - 1); if (b === 'right') S.cur = Math.min(6, S.cur + 1);
    if (b === 'col' && x >= -1 && x <= 6) { if (x === S.cur) return this.go(S, p); S.cur = x | 0; } if (b === 'act') return this.go(S, p); fx('tick');
  },
  go(S, p) {
    const x = S.cur; if (x < 0 || x > 5) { if (!S.sp[p]) { fx('bad'); fx('say', { x: 280, y: 330, t: 'No spins left' }); return; } S.sp[p]--; S.an = { k: 's', d: x < 0 ? -1 : 1, t: 0 }; S.mv = p; fx('whoosh'); return; }
    let y = -1; while (y < 5 && !S.g[drumAt(x, y + 1)]) y++; if (y < 0) { fx('bad'); return; } S.g[drumAt(x, y)] = p + 1; S.an = { k: 'd', i: drumAt(x, y), t: 0 }; S.mv = p; fx('tap');
  },
  point(S, p, x, y, e) { if (e !== 'down' || p !== S.turn) return; tell(p, 'col', y > 540 || x < 62 || x > 498 ? (x < 280 ? -1 : 6) : clamp(Math.floor((x - 106) / 58), 0, 5)); },
  tick(S, dt) {
    if (S.stop > 0) { S.stop -= dt; if (S.stop <= 0) { if (Math.max(...S.sc) > 1) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'One sock ball is still missing.' }); S.r++; this.fresh(S); } return; }
    const a = S.an; if (!a) return; a.t += dt;
    if (a.k === 'd' && a.t > .12 + .06 * (a.i / 6 | 0)) { fx('thud'); this.check(S); }
    else if (a.k === 's' && a.t > .6) { const [g, f] = drumFall(drumTurn(S.g, a.d)); S.g = g; S.an = { k: 'f', t: 0, f: f.join('') }; }
    else if (a.k === 'f' && a.t > .42) { fx('thud'); fx('shake', { v: 6 }); this.check(S); }
  },
  check(S) {
    S.an = 0; const w = [1, 2].map(k => drumLines(S.g, k)); if (w[0].length || w[1].length) { S.win = [...w[0], ...w[1]]; if (w[0].length) S.sc[0]++; if (w[1].length) S.sc[1]++; S.msg = w[0].length && w[1].length ? 'A point each!' : nm(w[0].length ? 0 : 1) + ' has four'; S.turn = null; S.stop = 2.6; fx('best'); return; }
    if (S.g.every(Boolean)) { S.sc[0]++; S.sc[1]++; S.msg = 'Full load. A point each'; S.turn = null; S.stop = 2.4; fx('good'); return; } S.turn = 1 - S.mv; if (S.cur < 0 || S.cur > 5) S.cur = 2;
  },
  hud: S => [S.sc[0], S.sc[1], S.turn == null ? '' : nm(S.turn) + ' to move'], pads: S => [['left', '◀'], ['act', S.cur < 0 || S.cur > 5 ? 'Spin' : 'Drop', 1], ['right', '▶']],
  ball(c, x, y, r, k, hot, t) { const s = hot ? 1 + Math.sin(t * 9) * .07 : 1; c.save(); c.translate(x, y); c.scale(s, s); circ(c, 0, 2, r, PD[k]); circ(c, 0, 0, r, PC[k]); c.beginPath(); c.arc(-r * .2, r * .3, r * .75, -2.4, -.5); c.strokeStyle = PL[k]; c.lineWidth = r * .2; c.lineCap = 'round'; c.stroke(); if (k) circ(c, r * .3, r * .3, r * .22, PL[k]); else line(c, r * .05, r * .5, r * .5, r * .15, PL[k], r * .2); if (hot) circ(c, 0, 0, r + 3, null, C.sun, 6); c.restore(); },
  draw(c, S, v) {
    for (let i = Math.floor(v.L / 70); i < v.R / 70; i++) for (let j = Math.floor(v.T / 70); j < v.B / 70; j++) if ((i + j) & 1) { c.fillStyle = '#8FC0E8'; c.fillRect(i * 70, j * 70, 70, 70); }
    box(c, 8, 4, 544, 604, 30, '#D9CDB4'); box(c, 8, 0, 544, 600, 30, C.pap); const a = S.an, cx = 280, cy = 318, col = S.turn != null ? PC[S.turn] : C.ink; circ(c, cx, cy, 262, C.ink); circ(c, cx, cy, 250, '#5B4168');
    c.save(); c.translate(cx, cy); if (a && a.k === 's') { const u = clamp(a.t / .6, 0, 1), e = u * u * (3 - 2 * u); c.rotate(a.d * e * Math.PI / 2); } box(c, -182, -182, 364, 364, 22, '#BFE3FA'); for (let i = 0; i < 36; i++) circ(c, (i % 6 - 2.5) * 58, ((i / 6 | 0) - 2.5) * 58, 23, '#A3CFEC');
    S.g.forEach((k, i) => { if (!k) return; let y = (i / 6 | 0); if (a && a.k === 'd' && a.i === i) y = Math.min(y, -1 + a.t * a.t * 34 + a.t * 9); if (a && a.k === 'f') y -= Math.max(0, +a.f[i] - a.t * a.t * 60); this.ball(c, (i % 6 - 2.5) * 58, (y - 2.5) * 58, 23, k - 1, S.win.includes(i), v.t); }); c.restore();
    for (let i = 0; i < 5; i++) { const q = i * TAU / 5 + .3; circ(c, cx + Math.cos(q) * 256, cy + Math.sin(q) * 256, 5, '#93A1BA'); }
    if (S.turn != null && !a) { if (S.cur >= 0 && S.cur < 6) { c.fillStyle = col + '30'; c.fillRect(106 + S.cur * 58, 136, 58, 364); this.ball(c, 135 + S.cur * 58, 100 + Math.sin(v.t * 6) * 5, 23, S.turn, 0, 0); } }
    for (const s of [-1, 1]) { const x = cx + s * 226, on = S.turn != null && !a && S.cur === (s < 0 ? -1 : 6), n = S.sp[S.turn ?? S.mv], X = s < 0 ? 58 : 502; box(c, X - 46, 528, 92, 62, 18, on ? col : n ? C.ink : '#2a153340'); txt(c, s < 0 ? '↺' : '↻', X - 18, 559, 34, on ? '#fff' : C.sun); txt(c, 'Spin', X + 20, 559, 17, '#fff'); }
    [0, 1].forEach(p => { for (let i = 0; i < 2; i++) { const x = p ? 526 - i * 26 : 34 + i * 26; circ(c, x, 32, 10, i < S.sp[p] ? PC[p] : '#2a153322'); } txt(c, 'spins', p ? 512 : 48, 56, 13, C.ink, { body: 1 }); });
    if (S.msg) { box(c, 112, 526, 336, 66, 22, C.sun, C.ink, 5); txt(c, S.msg, 280, 560, 28, C.ink); }
  }
});

/* ---------------- Who Moved That? ---------------- */
const MOVED = { swap: 'Two things swapped places', tint: 'One thing changed colour', swop: 'One thing is a different thing', over: 'One thing is upside down' };
game({
  id: 'moved', isNew: 1, name: 'Who Moved That?', cat: 'mind', kind: 'vs', mins: 2, auth: 'own', lay: 'split', ctl: 'lrud', touch: 'the picture', vw: 420, vh: 400, bg: '#C9B3F5', fixed: ['q'],
  line: 'The lights go out for a second. Something on the shelves is not as it was.',
  how: ['Memorise the shelves before the lights go out.', 'When they come back, one thing has changed. Tap it before your partner does.', 'Faster is worth more. A wrong tap costs 20 points and a short sulk. Six rounds.'],
  art: '<rect width="120" height="90" fill="#9ADBC5"/><path d="M10 40h100v7H10zM10 80h100v7H10z" fill="#A86B34"/><rect x="18" y="20" width="18" height="20" rx="4" fill="#E63B2E"/><path d="M36 25q9 1 7 8-2 4-7 3" fill="none" stroke="#E63B2E" stroke-width="4"/><circle cx="62" cy="26" r="13" fill="#FFC22E"/><circle cx="62" cy="26" r="9" fill="#fff"/><path d="M62 26v-6M62 26l5 2" stroke="#2A1533" stroke-width="2.500"/><path d="M86 12h16l7 18H79z" fill="#2A4BD8"/><path d="M94 30v10" stroke="#A86B34" stroke-width="4"/><rect x="16" y="68" width="30" height="12" fill="#2A4BD8"/><rect x="20" y="58" width="25" height="10" fill="#fff"/><g transform="rotate(180 68 68)"><path d="M56 56h24l-4 24H60z" fill="#E8708A"/></g><path d="M99 80q-16-10-7-26h14q9 16-7 26z" fill="#2F8F83"/><circle cx="68" cy="67" r="17" fill="none" stroke="#2A1533" stroke-width="4" stroke-dasharray="6 5"/>',
  init(S) {
    const o = { seed: S.seed }, kinds = shuffle(o, Object.keys(MOVED)); S.q = Array.from({ length: 6 }, (_, r) => {
      const pool = shuffle(o, Array.from({ length: THINGS }, (_, i) => i)), used = pool.slice(0, 9), a = shuffle(o, [...used.map(k => [k, ri(o, 0, 5), 0])]);
      // Three kinds appear twice in different colours, and three stay off the shelf, so a newcomer is never obvious.
      for (const k of used.slice(0, 3)) a.push([k, (a.find(x => x[0] === k)[1] + ri(o, 1, 5)) % 6, 0]); const mix = shuffle(o, a); a.splice(0, 12, ...mix); const b = a.map(x => x.slice()), t = kinds[r % 4], i = ri(o, 0, 11); let h = [i];
      if (t === 'swap') { let j; do j = ri(o, 0, 11); while (j === i); [b[i], b[j]] = [b[j], b[i]]; h = [i, j]; } if (t === 'tint') b[i][1] = (b[i][1] + ri(o, 1, 5)) % 6; if (t === 'over') b[i][2] = 1;
      if (t === 'swop') b[i][0] = pick(o, pool.slice(9)); return { a, b, t, h };
    }); S.r = 0; S.ph = 0; S.w = 0; S.sum = [0, 0]; S.p = [this.me(0), this.me(0)];
  },
  me: r => ({ r, t: 0, cur: 5, lk: 0, s: 0, no: 0, ban: 0 }), look: r => [5, 4.5, 4, 3.6, 3.2, 3][r], at: i => [66 + (i % 4) * 96, 146 + (i / 4 | 0) * 98],
  input(S, p, b, dn, x) {
    const m = S.p[p]; if (!dn || m.lk || S.ph || m.r !== S.r) return; const go = { left: -1, right: 1, up: -4, down: 4 }[b]; if (go) { m.cur = (m.cur + go + 12) % 12; return; } if (b === 'spot') m.cur = clamp(x | 0, 0, 11); else if (b !== 'act') return;
    if (m.t < this.look(S.r) + .8 || m.ban > 0) return; const [X, Y] = this.at(m.cur); if (S.q[S.r].h.includes(m.cur)) { m.s = Math.max(20, 100 - Math.floor((m.t - this.look(S.r) - .8) * 7)); m.lk = 1; fx('best'); fx('say', { x: X, y: Y - 60, t: '+' + m.s, p, z: 32 }); } else { m.no++; m.ban = 1.3; fx('bad'); fx('say', { x: X, y: Y - 60, t: 'No, −20', c: C.tom, p }); }
  },
  point(S, p, x, y, e) { if (e !== 'down') return; const i = clamp(Math.round((x - 66) / 96), 0, 3) + 4 * clamp(Math.round((y - 118) / 98), 0, 2); tell(p, 'spot', i); },
  step(S, p, dt) { let m = S.p[p]; if (m.r !== S.r) m = S.p[p] = this.me(S.r); if (m.lk || S.ph) return; const L = this.look(S.r), was = m.t; m.t += dt; m.ban -= dt; if (was < L && m.t >= L) fx('buzz'); if (was < L + .8 && m.t >= L + .8) fx('pop'); if (m.t > L + 13) { m.lk = 1; m.s = 0; fx('bad'); } },
  tick(S, dt) { const [a, b] = S.p; if (!S.ph) { if (a?.lk && b?.lk && a.r === S.r && b.r === S.r) { S.ph = 1; S.w = 2.4; S.sum = [S.sum[0] + a.s - 20 * a.no, S.sum[1] + b.s - 20 * b.no]; } return; } S.w -= dt; if (S.w > 0) return; if (S.r === 5) return finish(S, { win: winner(...S.sum), score: S.sum, line: 'It was the cat. It is always the cat.' }); S.r++; S.ph = 0; },
  hud: S => [S.sum[0], S.sum[1], 'Round ' + (S.r + 1) + ' of 6'], hold: .3, pads: () => [],
  draw(c, S, v) {
    const p = v.p, m0 = S.p[p]; if (!m0) return; const m = m0.r === S.r ? m0 : this.me(S.r), Q = S.q[S.r], L = this.look(S.r), dark = m.t >= L && m.t < L + .8 && !S.ph, after = m.t >= L + .8 || S.ph; for (let i = Math.floor(v.L / 64); i < v.R / 64; i++) if (i & 1) { c.fillStyle = '#BDA4EF'; c.fillRect(i * 64, v.T, 64, v.B - v.T); }
    box(c, 12, 72, 396, 306, 14, C.wood2); for (let r = 0; r < 3; r++) { box(c, 22, 82 + r * 98, 376, 86, 6, ['#FFE9C4', '#FFF3DC', '#FFE9C4'][r]); }
    (after ? Q.b : Q.a).forEach(([k, t, o], i) => { const [x, y] = this.at(i), hit = S.ph && Q.h.includes(i); if (hit) { circ(c, x, y - 32, 42 + Math.sin(v.t * 8) * 2, C.sun, C.ink, 4); } thing(c, k, x, y + 21, 1.12, t, o); if (after && !S.ph && !m.lk && m.cur === i && MOUSE && p === (online() ? App.me : p)) box(c, x - 44, y - 62, 88, 84, 12, null, PC[p], 5); });
    if (dark) { c.fillStyle = C.ink; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T); for (const s of [-1, 1]) { circ(c, 210 + s * 26, 210, 15, C.sun); oval(c, 210 + s * 26, 210, 4, 12, C.ink); } return; }
    const t = S.ph ? MOVED[Q.t] : m.lk ? (m.s ? 'Got it. Waiting for ' + nm(1 - p) : 'Never mind') : after ? (m.ban > 0 ? 'Sulking' : MOVED[Q.t]) : 'Remember all of this'; const w = online() && !v.small ? 290 : 396; box(c, 12, 14, w, 46, 14, after ? PC[p] : C.ink); txt(c, t, 12 + w / 2, 38, Math.min(21, w * 1.75 / t.length), '#fff'); if (!after) { c.fillStyle = C.sun; c.fillRect(24, 53, (w - 24) * (1 - m.t / L), 4); } if (m.ban > 0) { c.globalAlpha = .45; c.fillStyle = C.ink; c.fillRect(12, 72, 396, 306); c.globalAlpha = 1; }
  }
});
