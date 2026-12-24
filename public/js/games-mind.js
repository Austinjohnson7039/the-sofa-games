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
