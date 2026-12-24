'use strict';

/* ---------------- Fridge Raid ---------------- */
const NOISE = ['Creaky floorboard', 'Clinking jar', 'Cat underfoot', 'Fridge beep'];
const FOODS = [[3, 'Cold chips'], [4, 'Olives'], [5, 'Leftover curry'], [6, 'Good cheese'], [7, 'Trifle'], [8, 'Half a pizza'], [9, 'Birthday cake'], [11, 'The last tiramisu'], [4, 'Pickles'], [6, 'Cold dumplings'], [5, 'Grapes'], [7, 'Roast potatoes'], [3, 'A lone sausage'], [10, 'Cheesecake']];
game({
  id: 'fridge', name: 'Fridge Raid', cat: 'luck', kind: 'vs', mins: 3, auth: 'host', lay: 'arena', ctl: 'act', vw: 560, vh: 560, bg: '#241A45',
  line: 'Midnight snacking. Stay for one more bite, or tiptoe off with your loot?',
  how: ['Keep holding your button to stay by the fridge. Let go to sneak to bed and bank your loot.', 'Food is shared by whoever is still there. Leave alone and you also pocket the crumbs.', 'Two noises of the same kind wake Grandma, and anyone still there drops everything. Four nights.'],
  art: '<rect width="120" height="90" fill="#241A45"/><path d="M70 12L10 84h50z" fill="#FFE9A8" opacity=".5"/><rect x="66" y="6" width="44" height="80" rx="5" fill="#FFF8E7"/><rect x="71" y="11" width="34" height="70" rx="3" fill="#9CCBF2"/><path d="M71 32h34M71 54h34" stroke="#fff" stroke-width="3"/><rect x="75" y="20" width="10" height="12" rx="2" fill="#E63B2E"/><path d="M88 32l14-10v10z" fill="#FFC22E"/><circle cx="82" cy="47" r="7" fill="#8CC043"/><rect x="92" y="42" width="10" height="12" rx="2" fill="#F59A12"/><circle cx="26" cy="68" r="12" fill="#E63B2E"/><circle cx="50" cy="70" r="12" fill="#2A4BD8"/><g fill="#fff"><circle cx="24" cy="65" r="3"/><circle cx="32" cy="65" r="3"/><circle cx="48" cy="67" r="3"/><circle cx="56" cy="67" r="3"/></g><g fill="#2A1533"><circle cx="25" cy="65" r="1.500"/><circle cx="33" cy="65" r="1.500"/><circle cx="49" cy="67" r="1.500"/><circle cx="57" cy="67" r="1.500"/></g>',
  init(S) { S.n = 0; S.bank = [0, 0]; S.h = [0, 0]; this.night(S); },
  night(S) { S.deck = shuffle(S, [...FOODS.keys(), ...[0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3].map(x => -1 - x)]); const i = S.deck.findLastIndex(x => x >= 0); S.deck.push(S.deck.splice(i, 1)[0]); S.in = [1, 1]; S.loot = [0, 0]; S.floor = 0; S.seen = [0, 0, 0, 0]; S.bust = 0; S.msg = ''; this.card(S); },
  card(S) {
    const x = S.deck.pop(); S.last = x; S.ph = 2; S.t = 1.7; S.k = (S.k || 0) + 1;
    if (x >= 0) { const v = FOODS[x][0], n = S.in[0] + S.in[1], sh = Math.floor(v / n); S.in.forEach((a, p) => { if (a) S.loot[p] += sh; }); S.floor += v - sh * n; fx('bite'); }
    else { const k = -1 - x; if (S.seen[k]) { S.bust = 1; S.in.forEach((a, p) => { if (a) S.loot[p] = 0; }); fx('crash'); fx('shake', { v: 14 }); S.t = 2.4; } else { S.seen[k] = 1; fx('creak'); } }
  },
  input(S, p, b, dn) { S.h[p] = dn ? 1 : 0; },
  tick(S, dt) {
    const o = Math.ceil(S.t); S.t -= dt; if (S.ph === 0 && Math.ceil(S.t) !== o && S.t > 0) fx('tick');
    if (S.ph === 2 && S.t <= 0) { if (S.bust) { S.ph = 3; S.t = .8; } else { S.ph = 0; S.t = 3.4; } }
    else if (S.ph === 0 && S.t <= (online() ? -.2 : 0)) {
      const out = [0, 1].filter(p => S.in[p] && !S.h[p]), sh = out.length ? Math.floor(S.floor / out.length) : 0; if (out.length) { S.floor -= sh * out.length; out.forEach(p => { S.loot[p] += sh; S.bank[p] += S.loot[p]; S.in[p] = 0; }); fx('coin'); S.msg = out.length > 1 ? 'Both sneak off to bed' : nm(out[0]) + ' sneaks off with ' + S.loot[out[0]]; } else S.msg = 'Still here, both of you';
      if (S.in[0] || S.in[1]) this.card(S); else { S.ph = 3; S.t = 1.8; }
    } else if (S.ph === 3 && S.t <= 0) { S.n++; if (S.n > 3) return finish(S, { win: winner(...S.bank), score: S.bank, line: 'Calories eaten standing up do not count.' }); this.night(S); }
  },
  hud: S => [S.bank[0], S.bank[1], 'Night ' + Math.min(4, S.n + 1) + ' of 4'], pads: (S, p) => [['act', S.in[p] ? 'Hold to stay' : 'In bed']],
  draw(c, S, v) {
    c.fillStyle = '#3A2C66'; c.fillRect(v.L, 430, v.R - v.L, v.B - 430); for (let i = Math.floor(v.L / 70); i < v.R / 70; i++) for (let j = 0; j < 4; j++) if ((i + j) & 1) { c.fillStyle = '#33265C'; c.fillRect(i * 70, 430 + j * 46, 70, 46); }
    if (S.bust) { c.fillStyle = '#FFE9A855'; c.fillRect(v.L, v.T, v.R - v.L, v.B - v.T); } else { c.globalAlpha = .3; poly(c, [[210, 40], [350, 40], [540, 560], [20, 560]], '#FFE9A8'); c.globalAlpha = 1; }
    box(c, 176, 24, 208, 330, 16, C.pap); box(c, 190, 38, 180, 302, 8, '#BFE3FA'); for (const y of [130, 224]) { c.fillStyle = '#fff'; c.fillRect(190, y, 180, 7); } box(c, 384, 30, 34, 318, 10, '#E2D6BC'); [[206, 96, 26, 34, C.tom], [240, 80, 20, 50, '#8CC043'], [270, 104, 46, 26, C.sun], [330, 90, 26, 40, C.lil], [208, 186, 50, 38, C.deep], [276, 178, 24, 46, C.pink], [312, 196, 44, 28, C.mint], [204, 292, 60, 40, '#8CC043'], [284, 284, 70, 48, C.tom]].forEach(([x, y, w, h, k], i) => { if (i < 9 - Math.min(6, S.k % 7)) box(c, x, y, w, h, 6, k); });
    NOISE.forEach((n, i) => { const y = 44 + i * 74, x = v.L + 14 < 20 ? 20 : 20; box(c, x, y, 140, 60, 14, S.seen[i] ? (S.bust && S.last === -1 - i ? C.tom : C.sun) : '#ffffff1c'); const w = n.split(' '); txt(c, w[0], x + 70, y + 21, 17, S.seen[i] ? C.ink : '#ffffffb8'); txt(c, w.slice(1).join(' '), x + 70, y + 41, 17, S.seen[i] ? C.ink : '#ffffffb8'); });
    txt(c, 'Crumbs', 486, 70, 18, C.pap); txt(c, S.floor, 486, 104, 40, C.sun); txt(c, 'for whoever', 486, 140, 15, '#ffffffc0', { body: 1 }); txt(c, 'leaves next', 486, 159, 15, '#ffffffc0', { body: 1 }); txt(c, 'Noises tonight', 90, 22, 18, C.pap);
    if (S.ph === 2) { const f = S.last >= 0, s = Math.min(1, (S.bust ? 2.4 - S.t : 1.7 - S.t) * 5); c.save(); c.translate(280, 200); c.scale(s, s); c.rotate(-.04); box(c, -120, -62, 240, 124, 20, S.bust ? C.tom : f ? '#fff' : C.sun, C.ink, 5); txt(c, S.bust ? 'Grandma is up!' : f ? FOODS[S.last][1] : NOISE[-1 - S.last], 0, f ? -22 : -14, 25, S.bust ? '#fff' : C.ink); txt(c, S.bust ? NOISE[-1 - S.last] + ', again' : f ? '+' + FOODS[S.last][0] : 'Shhh. Not twice.', 0, 22, f ? 42 : 19, S.bust ? '#fff' : f ? C.teal : C.ink); c.restore(); }
    if (S.ph === 0) { const t = Math.max(0, S.t); circ(c, 280, 200, 60, C.ink); c.beginPath(); c.moveTo(280, 200); c.arc(280, 200, 60, -Math.PI / 2, -Math.PI / 2 + TAU * t / 3.4); c.fillStyle = C.sun; c.fill(); circ(c, 280, 200, 42, C.ink); txt(c, Math.ceil(t), 280, 202, 46, '#fff'); txt(c, 'Stay or sneak?', 280, 290, 28, C.ink, { out: C.pap }); }
    if (S.ph === 3 && !S.bust) txt(c, 'All asleep by 1 a.m.', 280, 200, 32, C.ink, { out: C.pap }); if (S.msg && S.ph === 2) txt(c, S.msg, 280, 382, 20, C.pap);
    [0, 1].forEach(p => { const x = p ? 390 : 170, on = S.in[p], show = mine(p) && on; if (on && !(S.bust && S.ph === 3)) { cushion(c, x, 440, 44, p, { mood: S.bust ? 'wow' : S.last < 0 && S.ph === 2 ? 'wow' : 'joy', ly: -1, lx: p ? -.6 : .6 }); if (show && S.ph === 0) txt(c, S.h[p] ? 'Staying' : 'Leaving', x, 382, 20, S.h[p] ? C.mint : C.pink); } else { cushion(c, x + (p ? 90 : -90), 440, 34, p, { mood: S.bust && on ? 'sad' : 'sleep', alpha: .7 }); }
      box(c, x - 66, 498, 132, 46, 14, PC[p]); txt(c, on ? 'Carrying ' + S.loot[p] : 'Banked', x, 522, 20, '#fff'); });
  }
});

/* ---------------- Chilli Box ---------------- */
game({
  id: 'chilli', name: 'Chilli Box', cat: 'luck', kind: 'vs', mins: 3, auth: 'host', lay: 'panel', bg: '#C9B3F5',
  line: 'Somebody has hidden chillies in the chocolates. It was both of you.',
  how: ['In secret, each of you slips three chillies into the same box.', 'Take turns eating one. A safe one shows how many chillies touch it, yours included.', 'Every chilli costs a glass of milk. Run out of all three and you lose.'],
  art: '<rect width="120" height="90" fill="#C9B3F5"/><rect x="16" y="10" width="88" height="70" rx="10" fill="#5B2B22"/><g fill="#8A4A32"><circle cx="34" cy="28" r="9"/><rect x="51" y="19" width="18" height="18" rx="5"/><rect x="25" y="51" width="18" height="18" rx="5"/><circle cx="60" cy="60" r="9"/></g><circle cx="86" cy="28" r="9" fill="#EAD2B0"/><rect x="77" y="51" width="18" height="18" rx="5" fill="#45201A"/><path d="M80 66q14 0 14-18 4 24-14 22z" fill="#E63B2E"/><path d="M94 48l3-6" stroke="#5E8F2B" stroke-width="3.500" stroke-linecap="round"/><path d="M30 26q4-4 8 0M56 58q4-4 8 0" stroke="#C98A4B" stroke-width="2.500" fill="none"/>',
  init(S) { S.c = [0, 0]; S.ate = {}; S.ml = [3, 3]; S.turn = null; S.n = 0; S.msg = 'Pick a chocolate'; S.lk = 0; },
  need: S => [0, 1].filter(p => !S.c[p]), key: S => S.n + '.' + (S.turn ?? 'x'),
  heat(S, i) { let n = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const X = i % 5 + x, Y = (i / 5 | 0) + y; if ((x || y) && X >= 0 && Y >= 0 && X < 5 && Y < 5 && S.c.some(c => c.includes(Y * 5 + X))) n++; } return n; },
  input(S, p, b, dn, x) {
    if (b === 'hide' && !S.c[p] && Array.isArray(x) && x.length === 3) { S.c[p] = x; if (S.c[0] && S.c[1]) S.turn = S.first; return; }
    if (b !== 'eat' || S.turn == null || (online() && p !== S.turn) || S.ate[x] || !(x >= 0 && x < 25)) return; p = S.turn;
    const hot = S.c.some(c => c.includes(x)); S.n++; if (hot) { S.ate[x] = ['x', p]; S.ml[p]--; fx('burn'); fx('shake', { v: 12 }); S.msg = nm(p) + (S.c[p].includes(x) ? ' ate their own chilli. Magnificent.' : ' found a chilli!'); } else { const h = this.heat(S, x); S.ate[x] = [h, p]; fx('bite'); S.msg = h ? nm(p) + ' is fine. ' + h + (h > 1 ? ' chillies touch' : ' chilli touches') + ' that one.' : nm(p) + ' is fine. Nothing spicy nearby.'; }
    S.turn = 1 - p; const all = new Set(S.c.flat()), safe = 25 - all.size - Object.values(S.ate).filter(a => a[0] !== 'x').length;
    if (!(S.n & 1) && (Math.min(...S.ml) < 1 || safe < 2)) { S.turn = null; finish(S, { win: winner(...S.ml.map(m => Math.max(0, m))), score: S.ml.map(m => Math.max(0, m)), line: S.ml[0] === S.ml[1] ? 'Equal amounts of milk, equal amounts of regret.' : 'Measured in glasses of milk still standing.' }); }
  },
  tick() { }, hud: S => [Math.max(0, S.ml[0]), Math.max(0, S.ml[1]), 'Glasses of milk'], hold: 2.4,
  priv(S, p, el, send) {
    const set = new Set(); el.innerHTML = `<h2>${esc(nm(p))}, hide three chillies</h2><p>${online() ? 'Yours will stay outlined on your screen only.' : 'Remember where they are. They bite you too.'}</p><div class="choc">${Array.from({ length: 25 }, (_, i) => `<button type="button" data-i="${i}" aria-label="Chocolate ${i + 1}"></button>`).join('')}</div><button class="btn" type="button" id="cgo" disabled>Close the lid</button>`;
    $('.choc', el).onclick = e => { const i = e.target.dataset.i; if (i == null) return; set.has(+i) ? set.delete(+i) : set.size < 3 && set.add(+i); $$('.choc button', el).forEach((b, k) => { b.classList.toggle('hot', set.has(k)); b.textContent = set.has(k) ? '!' : ''; }); $('#cgo').disabled = set.size !== 3; SFX.tap(); }; $('#cgo').onclick = () => send('hide', [...set]);
  },
  pub(S, el, send) {
    const my = online() ? S.c[App.me] || [] : [], end = S.turn == null, t = end ? 'The box is finished' : online() && S.turn !== App.me ? nm(S.turn) + ' is choosing' : nm(S.turn) + ', eat one';
    el.innerHTML = `<h2 ${end ? '' : `style="color:${PD[S.turn]}"`}>${esc(t)}</h2><div class="choc">${Array.from({ length: 25 }, (_, i) => { const a = S.ate[i], hid = end && !a && S.c.some(c => c.includes(i)); return `<button type="button" data-i="${i}" aria-label="Chocolate ${i + 1}" ${a ? 'disabled' : ''} class="${a ? a[0] === 'x' ? 'hot' : 'gone' : hid ? 'hot' : my.includes(i) ? 'mine' : ''}">${a ? a[0] === 'x' ? '!' : a[0] || '·' : ''}</button>`; }).join('')}</div><p><b>${esc(S.msg)}</b></p>`;
    $('.choc', el).onclick = e => { const i = e.target.dataset.i; if (i != null) send('eat', +i); };
  }
});

/* ---------------- Sock Drop ---------------- */
game({
  id: 'socks', name: 'Sock Drop', cat: 'luck', kind: 'vs', mins: 3, auth: 'host', lay: 'arena', ctl: 'lr', vw: 560, vh: 640, bg: '#FF9FB2',
  line: 'A laundry chute full of flaps. Every sock changes the route for the next.',
  how: ['Choose a hole and drop your sock. Each flap sends it the way it leans, then flips over.', 'Take all the coins in the basket you hit. Every other basket gains one.', 'Six flaps hide under tea towels, so there is always a gamble. Five socks each.'],
  art: '<rect width="120" height="90" fill="#C9B3F5"/><rect x="22" y="4" width="76" height="60" rx="6" fill="#FFF8E7"/><g stroke="#2F8F83" stroke-width="5" stroke-linecap="round"><path d="M36 22l10 8M66 30l10-8M50 48l10-8M82 40l8 8M34 52l8-8"/></g><path d="M54 6h11v13l10 6q3 7-5 7-9-1-16-9z" fill="#E63B2E"/><path d="M54 9h11" stroke="#fff" stroke-width="3"/><g fill="#C98A4B"><path d="M18 68h24l-3 18H21zM48 68h24l-3 18H51zM78 68h24l-3 18H81z"/></g><g fill="#FFC22E"><circle cx="30" cy="68" r="5"/><circle cx="60" cy="68" r="5"/><circle cx="55" cy="65" r="4"/><circle cx="65" cy="65" r="4"/><circle cx="90" cy="68" r="5"/></g>',
  init(S) { S.fl = Array.from({ length: 6 }, (_, r) => Array.from({ length: r & 1 ? 8 : 7 }, () => rnd(S) < .5 ? -1 : 1)); for (const r of [1, 3, 5]) { S.fl[r][0] = 1; S.fl[r][7] = -1; } S.fog = []; while (S.fog.length < 6) { const r = ri(S, 1, 5), i = r & 1 ? ri(S, 1, 6) : ri(S, 0, 6), k = r * 10 + i; if (!S.fog.includes(k)) S.fog.push(k); } S.pot = Array.from({ length: 7 }, () => ri(S, 1, 4)); S.sc = [0, 0]; S.k = 0; S.b = 0; S.w = 0; S.cur = 3; this.next(S); },
  next(S) { S.turn = S.first ^ [0, 1, 1, 0, 0, 1, 1, 0, 0, 1][S.k]; },
  input(S, p, b, dn, x) { if (!dn || p !== S.turn || S.b || S.w > 0) return; if (b === 'left') S.cur = Math.max(0, S.cur - 1); if (b === 'right') S.cur = Math.min(6, S.cur + 1); if (b === 'col') { if (x === S.cur) this.drop(S); else S.cur = clamp(x, 0, 6); } if (b === 'act') this.drop(S); fx('tick'); },
  drop(S) { S.b = { r: -1, x: S.cur * 2 + 1, px: S.cur * 2 + 1, t: 0 }; fx('whoosh'); },
  point(S, p, x, y, e) { if (e === 'down' && p === S.turn) tell(p, 'col', clamp(Math.round((x - 70) / 70), 0, 6)); },
  tick(S, dt) {
    if (S.w > 0) { S.w -= dt; if (S.w <= 0) { if (S.k > 9) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'Eleven socks went in. Nobody can explain that.' }); this.next(S); } return; }
    const b = S.b; if (!b) return; b.t += dt * 4.6; if (b.t < 1) return; b.t = 0; b.r++; b.px = b.x;
    if (b.r > 5) { const i = (b.x - 1) / 2, n = S.pot[i]; S.sc[S.turn] += n; S.pot = S.pot.map((q, j) => j === i ? 0 : q + 1); S.b = 0; S.k++; S.w = 1.1; fx('coin'); fx('bits', { x: 70 + i * 70, y: 540, c: C.sun, n: 8 + n * 3 }); fx('say', { x: 70 + i * 70, y: 500, t: '+' + n, z: 40 }); return; }
    const i = b.r & 1 ? b.x / 2 : (b.x - 1) / 2, f = S.fl[b.r]; b.x += f[i]; if (!(b.r & 1 && (i === 0 || i === 7))) f[i] *= -1; S.fog = S.fog.filter(k => k !== b.r * 10 + i); fx('pop');
  },
  hud: S => [S.sc[0], S.sc[1], 'Socks left: ' + (10 - S.k)], pads: () => [['left', '◀'], ['act', 'Drop', 1], ['right', '▶']],
  draw(c, S, v) {
    const X = x => 35 + x * 35, Y = r => 150 + r * 62; for (let i = Math.floor(v.L / 60); i < v.R / 60; i++) { c.fillStyle = '#F792A6'; c.fillRect(i * 60, v.T, 30, v.B - v.T); } box(c, 8, 92, 544, 440, 26, C.ink); box(c, 16, 98, 528, 430, 20, C.pap);
    for (let i = 0; i < 7; i++) { const x = X(i * 2 + 1); oval(c, x, 98, 25, 9, C.ink); if (S.turn != null && S.cur === i && !S.b && S.w <= 0) { c.fillStyle = PC[S.turn] + '22'; c.fillRect(x - 28, 98, 56, 426); this.sock(c, x, 56 + Math.sin(v.t * 5) * 5, S.turn, 0); poly(c, [[x - 8, 80], [x + 8, 80], [x, 91]], PC[S.turn]); } }
    S.fl.forEach((row, r) => row.forEach((f, i) => { const x = X(r & 1 ? i * 2 : i * 2 + 1), y = Y(r); if (r & 1 && (i === 0 || i === 7)) { line(c, x + (i ? -4 : 4), y - 16, x + (i ? -18 : 18), y + 10, C.ink, 7); return; } if (S.fog.includes(r * 10 + i)) { box(c, x - 21, y - 19, 42, 38, 6, C.lil); for (const d of [-10, 0, 10]) line(c, x + d, y - 16, x + d, y + 16, '#fff', 2); txt(c, '?', x, y + 1, 25, C.ink); return; } line(c, x - f * 14, y - 12, x + f * 14, y + 12, C.teal, 9); circ(c, x, y, 5, C.pap, C.ink, 3); }));
    for (let i = 0; i < 7; i++) { const x = X(i * 2 + 1); poly(c, [[x - 32, 542], [x + 32, 542], [x + 25, 606], [x - 25, 606]], C.wood); for (const d of [558, 574, 590]) line(c, x - 28 + (d - 542) * .1, d, x + 28 - (d - 542) * .1, d, C.wood2, 2); for (let k = 0; k < Math.min(8, S.pot[i]); k++) circ(c, x - 18 + (k % 4) * 12, 540 - (k >> 2) * 8, 7, C.sun, C.deep, 2); circ(c, x, 578, 16, '#fff'); txt(c, S.pot[i], x, 579, 20, C.ink); }
    if (S.b) { const b = S.b, y0 = b.r < 0 ? 60 : Y(b.r), y1 = b.r > 4 ? 540 : Y(b.r + 1), t = b.t; this.sock(c, X(lerp(b.px === b.x && b.r >= 0 ? b.x : b.px, b.x, t)), lerp(y0, y1, t * t * .6 + t * .4), S.turn, t * 3); }
    if (S.turn != null) txt(c, nm(S.turn) + ' to drop', 280, 625, 18, C.ink);
  },
  sock(c, x, y, p, r) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.moveTo(-9, -19); c.lineTo(8, -19); c.lineTo(8, 2); c.lineTo(20, 9); c.quadraticCurveTo(24, 21, 11, 20); c.quadraticCurveTo(-5, 17, -9, 5); c.closePath(); c.fillStyle = PC[p]; c.fill(); c.strokeStyle = PD[p]; c.lineWidth = 2.5; c.stroke(); line(c, -7, -14, 6, -14, '#fff', 4); line(c, -7, -6, 6, -6, '#fff', 3); c.restore(); }
});
