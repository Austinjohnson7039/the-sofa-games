'use strict';

/* ---------------- Word Smuggler ---------------- */
const CONTRABAND = ['walrus', 'invoice', 'trombone', 'yoghurt', 'ladder', 'volcano', 'pigeon', 'glitter', 'submarine', 'mustard', 'accountant', 'cactus', 'thunder', 'spatula', 'wizard', 'puddle', 'helmet', 'lobster', 'curtain', 'passport', 'marzipan', 'elevator', 'fossil', 'whisper', 'magnet', 'teapot', 'avalanche', 'stapler', 'coconut', 'detective', 'trampoline', 'gravy', 'lantern', 'octopus', 'postcard', 'turnip', 'umbrella', 'velvet', 'wrench', 'zebra', 'custard', 'harpoon', 'moustache', 'parachute', 'pyjamas', 'raccoon', 'scaffolding', 'tambourine'];
const COVERS = ['A voicemail to your landlord', 'A postcard from a disappointing holiday', 'A one-star hotel review', 'The first line of a crime novel', 'An apology to the neighbours', 'A weather forecast', 'A toast at a wedding', 'A complaint to an airline', 'A note left on the fridge', 'Advice to a new employee', 'A lost-pet poster', 'The small print of a gym contract', 'A horoscope for tomorrow', 'A school report about the headteacher', 'A recipe that went wrong'];
const bare = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
game({
  id: 'smuggle', name: 'Word Smuggler', cat: 'words', kind: 'vs', mins: 6, auth: 'host', lay: 'panel', bg: '#9CCBF2',
  line: 'Hide a ridiculous word in a sentence so well that your partner walks past it.',
  how: ['You each get a secret word and the same cover story, such as a hotel review.', 'Write 8 to 35 words that contain your secret word. Plant decoys if you like.', 'Then search your partner&#39;s luggage. Slip past customs for 2 points, make a catch for 1. Three rounds.'],
  art: '<rect width="120" height="90" fill="#9CCBF2"/><rect x="14" y="26" width="92" height="54" rx="9" fill="#C98A4B"/><path d="M44 26v-8q0-6 6-6h20q6 0 6 6v8" fill="none" stroke="#5B2B22" stroke-width="6"/><path d="M14 52h92" stroke="#A86B34" stroke-width="3"/><rect x="24" y="34" width="26" height="12" rx="3" fill="#FFF8E7"/><rect x="54" y="34" width="18" height="12" rx="3" fill="#FFF8E7"/><rect x="24" y="60" width="16" height="12" rx="3" fill="#FFF8E7"/><rect x="44" y="60" width="32" height="12" rx="3" fill="#E63B2E"/><rect x="80" y="60" width="18" height="12" rx="3" fill="#FFF8E7"/><circle cx="60" cy="66" r="17" fill="none" stroke="#2A1533" stroke-width="4.500"/><path d="M72 78l12 10" stroke="#2A1533" stroke-width="6" stroke-linecap="round"/>',
  init(S) { S.r = 0; S.w = shuffle(S, CONTRABAND).slice(0, 6); S.q = shuffle(S, COVERS).slice(0, 3); S.sc = [0, 0]; S.ph = 0; S.s = ['', '']; S.g = ['', '']; }, word: (S, p) => S.w[S.r * 2 + p],
  need: S => S.ph === 0 ? [0, 1].filter(p => !S.s[p]) : S.ph === 1 ? [0, 1].filter(p => !S.g[p]) : [], open: S => S.ph === 1, key: S => S.r + '.' + S.ph,
  waitLine: 'They are choosing their words very carefully.',
  input(S, p, b, dn, x) {
    if (b === 'write' && S.ph === 0 && !S.s[p] && typeof x === 'string') { S.s[p] = x.slice(0, 260); if (S.s[0] && S.s[1]) S.ph = 1; }
    if (b === 'guess' && S.ph === 1 && !S.g[p]) { S.g[p] = String(x); if (S.g[0] && S.g[1]) { S.ph = 2; [0, 1].forEach(q => { if (S.g[q] === this.word(S, 1 - q)) S.sc[q]++; else S.sc[1 - q] += 2; }); fx('best'); } }
    if (b === 'next' && S.ph === 2) { if (S.r === 2) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'Customs would like a word.' }); S.r++; S.ph = 0; S.s = ['', '']; S.g = ['', '']; }
  },
  tick() { }, hud: S => [S.sc[0], S.sc[1], 'Round ' + (S.r + 1) + ' of 3'], hold: .1,
  priv(S, p, el, send) {
    if (S.ph === 1) { el.innerHTML = `<h2>${esc(nm(p))}, which word did ${esc(nm(1 - p))} smuggle?</h2><p>Cover story: ${esc(S.q[S.r].toLowerCase())}. Tap one word.</p><div class="sheet p${1 - p}" style="max-width:760px"><div class="wordsrow">${S.s[1 - p].split(/\s+/).filter(bare).map(w => `<button type="button">${esc(w)}</button>`).join('')}</div></div>`; $('.wordsrow', el).onclick = e => { if (e.target.tagName === 'BUTTON') send('guess', bare(e.target.textContent)); }; return; }
    const w = this.word(S, p); el.innerHTML = `<p>${esc(S.q[S.r])}</p><h2>Smuggle the word <span style="color:${PD[p]}">${w}</span></h2><textarea id="sm" maxlength="260" aria-label="Your sentence" placeholder="Write 8 to 35 words and act natural"></textarea><p id="smh"></p><button class="btn p${p}" type="button" disabled>Send it through customs</button>`;
    const t = $('#sm'), b = $('.btn', el), chk = () => { const l = t.value.trim().split(/\s+/).filter(bare), has = l.some(x => bare(x) === w), ok = l.length > 7 && l.length < 36; b.disabled = !(has && ok); $('#smh').textContent = !has ? `Use "${w}" exactly as written.` : !ok ? `${l.length} words. It needs 8 to 35.` : `${l.length} words. Looks innocent.`; }; t.oninput = chk; chk(); b.onclick = () => send('write', t.value.trim()); if (MOUSE) t.focus();
  },
  pub(S, el, send) {
    const row = p => { const w = this.word(S, p), hit = S.g[1 - p] === w; return `<div class="sheet p${p}"><div class="wordsrow">${S.s[p].split(/\s+/).map(x => `<span class="${bare(x) === w ? 'hit' : ''}">${esc(x)}</span>`).join('')}</div><p style="margin-top:12px"><b>${hit ? `${esc(nm(1 - p))} caught it. 1 point.` : `${esc(nm(1 - p))} suspected "${esc(S.g[1 - p])}". ${esc(nm(p))} gets 2 points.`}</b></p></div>`; };
    el.innerHTML = `<h2>${esc(S.q[S.r])}</h2><div class="stack">${row(0)}${row(1)}</div><button class="btn" type="button">${S.r === 2 ? 'See who won' : 'Next round'}</button>`; $('.btn', el).onclick = () => send('next');
  }
});

/* ---------------- Moth Attack ---------------- */
const MOTHS = [['Said on a sofa', ['are you still watching', 'just one more episode', 'where is the remote', 'your feet are freezing', 'who ate the last one', 'five more minutes', 'budge up a bit']], ['For breakfast', ['scrambled eggs on toast', 'blueberry pancakes', 'burnt porridge', 'orange marmalade', 'avocado on toast', 'a bacon sandwich']], ['Found in a drawer', ['old phone charger', 'birthday candles', 'expired coupons', 'a mystery key', 'spare batteries', 'instruction manual', 'half a roll of tape']], ['Olympic events', ['synchronised swimming', 'figure skating', 'pole vault', 'artistic gymnastics', 'table tennis', 'javelin throw', 'beach volleyball']], ['Places', ['buenos aires', 'easter island', 'niagara falls', 'mount kilimanjaro', 'great barrier reef', 'the eiffel tower']], ['Animals', ['giant armadillo', 'emperor penguin', 'duck billed platypus', 'three toed sloth', 'electric eel', 'golden retriever', 'praying mantis']], ['Sayings', ['piece of cake', 'under the weather', 'raining cats and dogs', 'spill the beans', 'a storm in a teacup', 'bite off more than you can chew', 'butterflies in my stomach', 'let sleeping dogs lie']], ['Household jobs', ['descale the kettle', 'change the duvet cover', 'defrost the freezer', 'water the plants', 'unblock the sink', 'match the socks']]];
const MOTH = '<svg class="moth" viewBox="-30 -22 60 40" aria-hidden="true"><path d="M0 0q-20-20-28-6 0 16 18 12Q-4 16 0 4 4 16 10 6q18 4 18-12Q20-20 0 0z" fill="#C98A4B"/><circle cx="-15" cy="-3" r="4" fill="#5B2B22"/><circle cx="15" cy="-3" r="4" fill="#5B2B22"/><ellipse cy="3" rx="4" ry="11" fill="#5B2B22"/><path d="M-1-6l-7-12M1-6l7-12" stroke="#5B2B22" stroke-width="2"/></svg>';
const TYPE_T = 18, RACE_T = 32;
game({
  id: 'moths', name: 'Moth Attack', cat: 'words', kind: 'vs', mins: 3, auth: 'host', lay: 'panel', ctl: 'act', bg: '#FFF8E7', fixed: ['q'],
  line: 'Moths ate the vowels and dragged the spaces around. What did it say?',
  how: ['A phrase appears with every vowel eaten and the gaps moved.', 'Buzz first, then type the original. Small typos are forgiven.', 'Right is 2 points. Wrong hands your partner a free go. Seven phrases.'],
  art: '<rect width="120" height="90" fill="#9CCBF2"/><rect x="8" y="26" width="104" height="38" rx="5" fill="#FFF8E7"/><g fill="#2A1533" font-family="Bagel Fat One,Arial" font-size="25"><text x="16" y="54">S</text><text x="50" y="54">CKS</text></g><path d="M36 38q8-5 10 4t-6 12-8-4 4-12z" fill="#9CCBF2"/><g transform="translate(86 26) rotate(18)"><path d="M0 0q-20-18-24-2t24 10q22 8 24-6T0 0z" fill="#C98A4B"/><circle cx="-12" cy="-1" r="3" fill="#5B2B22"/><circle cx="12" cy="1" r="3" fill="#5B2B22"/><ellipse cx="0" cy="4" rx="3.500" ry="10" fill="#5B2B22"/><path d="M-1-5l-6-9M1-5l6-9" stroke="#5B2B22" stroke-width="2"/></g><g transform="translate(26 72) scale(.6) rotate(-20)"><path d="M0 0q-20-18-24-2t24 10q22 8 24-6T0 0z" fill="#C98A4B"/><ellipse cx="0" cy="4" rx="3.500" ry="10" fill="#5B2B22"/></g>',
  init(S) {
    S.q = shuffle(S, MOTHS).slice(0, 7).map(([k, l]) => { const a = pick(S, l), s = a.replace(/[aeiou\s]/g, '').toUpperCase(); let o = '', i = 0; while (i < s.length) { let n = ri(S, 2, 4); if (s.length - i - n === 1) n++; o += (o ? ' ' : '') + s.slice(i, i + n); i += n; } return [k, a, o]; });
    S.i = 0; S.sc = [0, 0]; this.race(S);
  },
  race(S) { S.ph = 0; S.t = RACE_T; S.b = -1; S.bz = 0; S.gr = 0; S.tried = [0, 0]; S.msg = ''; },
  key: S => S.i + '.' + S.ph + '.' + S.b, sample: () => Math.round(performance.now() - (App.loc.t0 || 0)),
  input(S, p, b, dn, x) {
    if (!dn) return;
    if (b === 'act' && S.ph === 0) { const t = x ?? 1e9; if (!S.bz) { S.bz = [p, t]; S.gr = online() ? .28 : 0; fx('buzz'); } else if (t < S.bz[1]) S.bz = [p, t]; }
    if (b === 'say' && S.ph === 1 && (!online() || p === S.b)) this.judge(S, String(x));
    if (b === 'next' && S.ph === 2) { if (S.i === 6) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'The moths have moved on to your jumpers.' }); S.i++; this.race(S); }
  },
  judge(S, x) {
    const a = bare(S.q[S.i][1]), g = bare(x), ok = a === g || (a.length > 7 && near(a, g) <= (a.length > 14 ? 2 : 1)), p = S.b;
    if (ok) { S.sc[p] += 2; S.msg = nm(p) + ' got it. 2 points.'; S.ph = 2; fx('best'); } else { S.tried[p] = 1; fx('bad'); if (S.tried[1 - p]) { S.msg = 'Neither of you. The moths win this one.'; S.ph = 2; } else { S.b = 1 - p; S.t = TYPE_T; } }
  },
  tick(S, dt) { if (S.ph === 2) return; S.t -= dt; if (S.ph === 0 && S.bz) { S.gr -= dt; if (S.gr <= 0) { S.b = S.bz[0]; S.ph = 1; S.t = TYPE_T; } return; } if (S.t <= 0) { if (S.ph === 0) { S.ph = 2; S.msg = 'Nobody buzzed. The moths win this one.'; fx('bad'); } else this.judge(S, ''); } },
  hud: S => [S.sc[0], S.sc[1], 'Phrase ' + (S.i + 1) + ' of 7'], hold: .1,
  pub(S, el, send) {
    const [k, a, o] = S.q[S.i], head = `<div>${MOTH}${MOTH}</div><p><b>${k}</b></p><div class="big">${o}</div>`; if (S.ph === 0) App.loc.t0 = performance.now();
    if (S.ph === 0) { el.innerHTML = head + `<div class="timer"><i></i></div><div class="two" style="width:min(560px,100%)">${[0, 1].filter(mine).map(p => `<button class="btn p${p}" type="button" data-p="${p}" style="min-height:110px;${online() ? 'grid-column:1/-1' : ''}">Buzz, ${esc(nm(p))}${MOUSE ? `<br><span style="font:600 15px Figtree,sans-serif">${online() ? 'space' : p ? '↓ or enter' : 'S or space'}</span>` : ''}</button>`).join('')}</div>`; $$('[data-p]', el).forEach(b => b.onpointerdown = () => press(+b.dataset.p, 'act', true) || held.delete(b.dataset.p + 'act')); }
    if (S.ph === 1) { if (mine(S.b)) { el.innerHTML = head + `<h2 style="color:${PD[S.b]}">${esc(nm(S.b))}, what is it?</h2><div class="timer"><i></i></div><form><input type="text" id="mo" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer"><br><button class="btn p${S.b}" type="submit" style="margin-top:12px">That is it</button></form>`; $('form', el).onsubmit = e => { e.preventDefault(); const v = $('#mo').value; if (v.trim()) send('say', v, S.b); }; $('#mo').focus(); } else el.innerHTML = head + `<h2>${esc(nm(S.b))} is answering</h2><div class="timer"><i></i></div>`; }
    if (S.ph === 2) { el.innerHTML = `<p><b>${k}</b></p><div class="big">${esc(a)}</div><p><b>${esc(S.msg)}</b></p><button class="btn" type="button">${S.i === 6 ? 'See who won' : 'Next phrase'}</button>`; $('.btn', el).onclick = () => send('next'); }
  },
  refresh(S, el) { const b = $('.timer i', el); if (b) b.style.width = clamp(S.t / (S.ph ? TYPE_T : RACE_T), 0, 1) * 100 + '%'; }
});


/* ---------------- Hot Potato ---------------- */
const HOTCATS = ['Things in a bathroom', 'Reasons to leave a party early', 'Things you can spread on toast', 'Animals smaller than a cat', 'Words for being tired', 'Things people say on the phone', 'Pizza toppings, good or bad', 'Things in a grandparent’s house', 'Jobs that need a uniform', 'Things that are always lost', 'Films with a sequel', 'Things that smell wonderful', 'Bad names for a baby', 'Things in the sea', 'Excuses for being late', 'Things you do on holiday', 'Vegetables', 'Things that beep', 'Fictional villains', 'Musical instruments', 'Things you should not microwave', 'Items on a wedding menu', 'Capital cities', 'Things that need batteries', 'Sports nobody watches', 'Things in this room', 'Sweets and chocolate bars', 'Things you say to a cat', 'Reasons to call in sick', 'Things that are round', 'Famous duos', 'Things you find at an airport', 'Breakfast foods', 'Things with a handle', 'Things that go wrong on a first date', 'Songs with a colour in the title'];
const POTATO = '<svg class="spud" viewBox="0 0 200 170" aria-hidden="true"><path data-skin d="M22 96C8 48 52 14 100 18s90 24 82 78-46 62-92 58-60-24-68-58z" fill="#D9A45C" stroke="#8A5A24" stroke-width="6"/><g fill="#8A5A24"><circle cx="46" cy="70" r="4"/><circle cx="150" cy="116" r="5"/><circle cx="138" cy="44" r="4"/><circle cx="60" cy="128" r="4"/></g><circle cx="78" cy="80" r="15" fill="#fff"/><circle cx="124" cy="80" r="15" fill="#fff"/><circle cx="80" cy="82" r="8" fill="#2A1533"/><circle cx="122" cy="82" r="8" fill="#2A1533"/><ellipse cx="101" cy="116" rx="11" ry="14" fill="#2A1533"/><path d="M58 58l26 8M144 58l-26 8" stroke="#2A1533" stroke-width="6" stroke-linecap="round"/></svg>';
game({
  id: 'potato', isNew: 1, name: 'Hot Potato', cat: 'words', kind: 'vs', mins: 3, auth: 'host', lay: 'panel', ctl: 'act', keys: 'local', bg: '#FFC22E', fixed: ['q'],
  line: 'Name one, throw it, and do not be holding it when it goes off.',
  how: ['You get a subject, such as things that beep. Whoever holds the potato names one, then throws it.', 'On one sofa, say it out loud and hit your button. On two, type it. No repeats.', 'Been thrown nonsense? Press No way! to send it straight back, once a round. Nobody knows when it blows. First to 3.'],
  art: '<rect width="120" height="90" fill="#9CCBF2"/><g transform="translate(26 6) rotate(-8 34 40) scale(.38)"><path d="M22 96C8 48 52 14 100 18s90 24 82 78-46 62-92 58-60-24-68-58z" fill="#E08A3C" stroke="#8A3A12" stroke-width="8"/><circle cx="78" cy="80" r="17" fill="#fff"/><circle cx="124" cy="80" r="17" fill="#fff"/><circle cx="80" cy="82" r="9" fill="#2A1533"/><circle cx="122" cy="82" r="9" fill="#2A1533"/><ellipse cx="101" cy="118" rx="13" ry="16" fill="#2A1533"/></g><path d="M26 18q-6-6 0-12M94 20q8-6 2-14M66 8q-5-5 1-9" stroke="#E63B2E" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M6 84q10-26 30-20l8 8" fill="none" stroke="#E63B2E" stroke-width="13" stroke-linecap="round"/><path d="M114 84q-10-26-30-20l-8 8" fill="none" stroke="#2A4BD8" stroke-width="13" stroke-linecap="round"/>',
  init(S) { S.q = shuffle(S, HOTCATS).slice(0, 5); S.r = 0; S.sc = [0, 0]; S.b = S.first; this.fresh(S); },
  // b holds the potato, from threw it, no counts the objections left, said lists the typed answers.
  fresh(S) { S.ph = 0; S.t = 0; S.fu = rr(S, 15, 34); S.bt = 0; S.hold = 0; S.said = []; S.no = [1, 1]; S.k = 0; S.from = -1; S.msg = ''; },
  key: S => S.r + '.' + S.ph + '.' + S.k + '.' + S.b, can: S => S.from === 1 - S.b && S.no[S.b] > 0,
  input(S, p, b, dn, x) {
    if (!dn) return; if (b === 'start' && S.ph === 0) { S.ph = 1; fx('go'); return; }
    if (b === 'next' && S.ph === 2) { if (Math.max(...S.sc) > 2) return finish(S, { win: winner(...S.sc), score: S.sc, line: 'There is potato on the ceiling.' }); S.r++; this.fresh(S); return; }
    if (S.ph !== 1 || p !== S.b || S.hold > 0) return;
    if (b === 'no') { if (!this.can(S)) return; S.no[p] = 0; S.msg = (S.said.length ? '“' + S.said[S.said.length - 1] + '”? ' : '') + nm(p) + ' says no way!'; S.from = -1; fx('buzz'); }
    else { if (b === 'say') { const w = String(x).trim().slice(0, 32), s = bare(w); if (!s || S.said.some(a => bare(a) === s)) return; S.said = [...S.said, w].slice(-30); } else if (b !== 'act' || online()) return; S.from = p; S.msg = ''; fx('whoosh'); }
    S.b = 1 - p; S.k++; S.hold = .35;
  },
  tick(S, dt) { if (S.ph !== 1) return; S.t += dt; S.hold -= dt; S.bt -= dt; if (S.bt <= 0) { S.bt = lerp(.85, .24, clamp(S.t / 34, 0, 1)); fx('tick'); } if (S.t >= S.fu) { S.ph = 2; S.sc[1 - S.b]++; S.k++; S.msg = nm(S.b) + ' is wearing it'; fx('crash'); fx('shake', { v: 16 }); } },
  hud: S => [S.sc[0], S.sc[1], 'First to 3'], hold: .1,
  pub(S, el, send) {
    const q = S.q[S.r], h = S.b, said = S.said.length ? `<p class="said">${S.said.slice(-6).map(esc).join(', ')}</p>` : '', no = this.can(S) ? '<button class="btn" type="button" data-x="no">No way! Send it back</button>' : '';
    if (S.ph === 0) { el.innerHTML = `<p>${esc(nm(h))} starts with the potato</p><div class="big">${q}</div>${POTATO}<button class="btn p${h}" type="button">Light it</button>`; $('.btn', el).onclick = () => send('start'); return; }
    if (S.ph === 2) { el.innerHTML = `<div class="big">Bang!</div><div class="spud-bits">${POTATO}</div><h2>${esc(S.msg)}</h2><p><b>A point to ${esc(nm(1 - h))}.</b></p>${said}<button class="btn" type="button">${Math.max(...S.sc) > 2 ? 'See who won' : 'Next potato'}</button>`; $('.btn', el).onclick = () => send('next'); return; }
    el.innerHTML = `<p><b>${q}</b></p><h2 style="color:${PD[h]}">${esc(nm(h))} has it</h2>${POTATO}<p style="min-height:26px"><b>${esc(S.msg)}</b></p>`; const add = s => el.insertAdjacentHTML('beforeend', s);
    if (!online()) add(`<div class="two" style="width:min(640px,100%)">${[0, 1].map(p => p === h ? `<div class="mitts"><button class="btn p${p}" type="button" data-x="act">Said it. Throw!${MOUSE ? `<br><span>${p ? '↓ or enter' : 'S or space'}</span>` : ''}</button>${no}</div>` : `<div class="mitts wait">${esc(nm(p))}, get ready</div>`).join('')}</div>`);
    else if (App.me === h) {
      add(`<form><input type="text" id="hp" maxlength="32" autocomplete="off" aria-label="Name one"><p id="hm" style="min-height:26px;margin:6px 0"></p><div class="crayon-row"><button class="btn p${h}" type="submit">Throw it</button>${no}</div></form>${said}`);
      $('form', el).onsubmit = e => { e.preventDefault(); const w = $('#hp').value; if (!bare(w)) return; if (S.said.some(a => bare(a) === bare(w))) { $('#hm').textContent = 'Already said. Quick, another!'; $('#hp').select(); return; } send('say', w); }; $('#hp').focus();
    } else add(`<p>They are thinking. Hands out.</p>${said}`);
    for (const b of $$('[data-x]', el)) b.onpointerdown = () => send(b.dataset.x, null, h);
  },
  refresh(S, el) {
    const s = $('.spud', el); if (!s) return; const h = S.ph === 1 ? clamp(S.t / 34, 0, 1) : S.ph, t = performance.now() / 1000, w = CALM ? 0 : h * 9 + (S.ph === 1 ? 2 : 0); s.style.transform = `rotate(${Math.sin(t * (6 + h * 26)) * w}deg) scale(${1 + h * .16 + Math.sin(t * (5 + h * 20)) * .03})`;
    const p = $('[data-skin]', s), k = `rgb(${lerp(217, 230, h) | 0},${lerp(164, 59, h) | 0},${lerp(92, 46, h) | 0})`; if (p.getAttribute('fill') !== k) p.setAttribute('fill', k);
  }
});
