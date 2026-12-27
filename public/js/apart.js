'use strict';
/* Play apart: the two of you play the same short course alone, one go each, whenever you are free.
   Scores travel inside a link you send each other, after the #, so no server ever sees them. The record lives on your two devices. */

/* The events that work alone: v is the score, n shows it, u is the unit. With low, the smaller score wins. */
const SOLO = {
  archery: { v: (S, m) => m.sc, n: v => v, u: 'of 50', end: 'The door will never be the same.' },
  eyeball: { v: S => S.sum[App.me], n: v => v, u: 'of 600', end: 'The loaf has been informed.', how: ['Six kitchen challenges, by gut feeling alone.', 'Slide with the arrows or your finger, then press the button to lock in.', 'Up to 100 points each for being exactly right. No tape measures.'] },
  bob: { low: 1, v: (S, m) => Math.round(m.dn * 100), n: v => (v / 100).toFixed(2), u: 'seconds', end: 'The surveyor is still baffled by those stairs.', line: 'One mattress, one very long staircase.', how: ['Lean left and right through the bends. They throw you outwards.', 'Press both sides at once to tuck: faster, but you cannot steer.', 'Soap makes you fly. Laundry baskets and cats do not. The quickest time wins.'] },
  moved: { v: S => S.sum[App.me], n: v => v, u: 'of 600', end: 'It was the cat. It is always the cat.', how: ['Memorise the shelves before the lights go out.', 'When they come back, one thing has changed. Tap it.', 'Faster is worth more. A wrong tap costs 20 points and a short sulk. Six rounds.'] },
  fling: { v: (S, m) => Math.round(m.best * 10), n: v => (v / 10).toFixed(1), u: 'metres', end: 'The downstairs neighbours have questions.' },
  flat: { v: S => S.sum[App.me], n: v => v, u: 'handled', end: 'The flat survived. The toast did not.', line: 'Tiny emergencies, about five seconds each. One button.', how: ['Read the order, then do it. Sometimes you tap, sometimes you hold, sometimes you must not.', 'They keep getting faster.', 'Three mistakes and you are out. Whoever handles more wins.'] },
  dive: { v: (S, m) => Math.round(m.tot * 10), n: v => (v / 10).toFixed(1), u: 'of 90', end: 'All of it will need washing again.' }
};
const DAILY = Object.keys(SOLO);
const hash32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const again = r => r ? `restarted ${r === 1 ? 'once' : r === 2 ? 'twice' : r + ' times'}` : '';

const Apart = {
  data: null, cur: null, err: '', home: null,
  /* log entries: g event, s seed, d day (0 if not a daily one), a starts, me and th {v score, r restarts}, sent, kn (they have my score), done (counted in w) */
  all() { return this.data ||= { id: newCode() + newCode(), seat: null, them: null, w: [0, 0, 0], log: [], ...LS.get('apart', {}) }; },
  save() { const d = this.all(); d.log.sort((a, b) => b.t - a.t); d.log.length = Math.min(60, d.log.length); LS.set('apart', d); },
  find(q) { return this.all().log.find(x => x.g === q.g && x.s === q.s); },
  him(cap) { return this.all().them?.n || (cap ? 'Your' : 'your') + ' partner'; },
  day: () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5),
  today() { const d = this.day(); return { g: DAILY[d % 7], s: hash32('sofa' + d) | 0, d }; },
  score: (e, w) => SOLO[e.g].n(e[w].v) + ' ' + SOLO[e.g].u,
  /* 0 I won, 1 they won, 2 a tie */
  won(e) { const a = e.me.v, b = e.th.v; return a === b ? 2 : (a > b) === !SOLO[e.g].low ? 0 : 1; },
  settle(e) { if (e.me && e.th && !e.done) { this.all().w[this.won(e)]++; e.done = 1; } },
  owes: e => !!(e.me && e.th && !e.kn && !e.sent),
  /* My name and cushion, changed if they would be the same as my partner's. */
  who() { const m = this.home || App.meta, t = this.all().them, l = m.looks[0]; let n = m.names[0]; if (t && t.n === n) n = n === 'Tomato' ? 'Cobalt' : n.slice(0, 12) + ' 2'; const twin = t && t.s === l.s && t.f === l.f ? 1 : 0; return { n, s: (l.s + twin) % 6, f: (l.f + twin) % 4 }; },

  /* ---- the link ---- */
  code(e) {
    const d = this.all(), me = this.who(), run = x => [x.g, x.s, x.d, x.me.v, x.me.r, ...(x.th ? [x.th.v, x.th.r] : [])], more = d.log.filter(x => x !== e && x.me && x.th && !x.kn).slice(0, 2);
    const s = JSON.stringify([1, d.id, d.seat || 0, me.n, me.s, me.f, d.them?.n || '', d.w, [e, ...more].map(run)]), b = btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return b + '.' + hash32(b).toString(36).slice(-5);
  },
  /* Inside Claude the page has no address of its own to share, so there only the code is copied, and pasted in the lobby. */
  link(e) { const c = this.code(e); return window.claude || !/^https?:$/.test(location.protocol) ? c : (Net.info?.url || location.origin + location.pathname) + '#go=' + c; },
  /* Links come from outside, so nothing in them is trusted until it has been checked. */
  read(text) {
    text = String(text).trim(); const cut = { err: 'That link looks cut off. Ask for it again, and copy all of it.' }, m = text.match(/#go=([\w-]+)\.([a-z0-9]{1,5})/) || text.match(/^([\w-]{40,})\.([a-z0-9]{1,5})$/);
    if (!m) return text.includes('#go=') ? cut : { err: 'That is not a Play apart link.' }; if (hash32(m[1]).toString(36).slice(-5) !== m[2]) return cut;
    try {
      const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (a[0] !== 1) return { err: 'That link is from a newer copy of the game. Refresh this page and open it again.' };
      const int = (x, hi, lo = 0) => { if (!Number.isInteger(x) || x < lo || x > hi) throw 0; return x; }, name = x => String(x).replace(/\s+/g, ' ').trim().slice(0, 14), res = (v, r) => ({ v: int(v, 1e6, -1e6), r: int(r, 999) });
      const runs = a[8].slice(0, 3).map(q => { if (!Object.hasOwn(SOLO, q[0])) throw 0; return { g: q[0], s: int(q[1], 2 ** 32, -(2 ** 32)), d: int(q[2], 1e6), th: res(q[3], q[4]), me: q.length > 5 ? res(q[5], q[6]) : null }; }); if (!runs.length) throw 0;
      return { id: String(a[1]).slice(0, 8), seat: int(a[2], 1), n: name(a[3]) || 'Your partner', s: int(a[4], 5), f: int(a[5], 3), to: name(a[6]), w: [0, 1, 2].map(i => int(a[7][i], 1e5)), runs };
    } catch { return cut; }
  },
  /* Files away what a link brought, and returns the entry it is about. */
  take(p) {
    const d = this.all(), sum = w => w[0] + w[1] + w[2]; if (d.seat == null) d.seat = 1 - p.seat; d.them = { n: p.n, s: p.s, f: p.f };
    const l = p.runs.map((q, i) => {
      let e = this.find(q); if (!e) d.log.push(e = { g: q.g, s: q.s, d: q.d, a: 0, t: Date.now() - i }); if (!e.th) { e.th = q.th; e.t = Date.now() - i; }
      if (q.me) { e.me ||= q.me; e.kn = 1; } this.settle(e); return e;
    });
    // The longer record wins, so a new phone or a second browser catches up by itself.
    const w = [p.w[1], p.w[0], p.w[2]]; if (sum(w) > sum(d.w)) d.w = w; this.save(); return l[0];
  },
  open(text) {
    const p = this.read(text); this.err = ''; if (p.err) { this.err = p.err; toast(p.err); return this.paint(); }
    if (p.id === this.all().id) { const e = this.find(p.runs[0]); toast('That is your own link. Send it to ' + this.him() + '.'); return e?.me && !this.busy() ? this.enter('verdict', e) : this.paint(); }
    if (!LS.get('names') && p.to && App.mode === 'local' && !/^your partner$/i.test(p.to)) { App.meta.names[0] = p.to; LS.set('names', App.meta.names); }
    const e = this.take(p); if (this.busy()) { toast(p.n + ' sent you a go. It is waiting under Play apart.'); return this.paint(); }
    SFX.good(); this.enter(e.me ? 'verdict' : 'dare', e);
  },
  busy: () => App.meta.scr === 'play' || !!App.wire || App.joining || App.mode !== 'solo' && App.meta.scr !== 'lobby',
  arrive() { if (!location.hash.startsWith('#go=')) return; const h = location.hash; history.replaceState(history.state, '', location.pathname + location.search); this.open(h); },
  paint() { if (App.meta.scr === 'lobby') { lobbyKey = ''; lobby(); } },

  /* ---- playing it ---- */
  enter(scr, e) {
    const home = this.home ||= App.meta, d = this.all(), p = d.seat || 0, me = this.who(), t = d.them, names = [], looks = []; App.mode = 'solo'; App.me = p; this.cur = e;
    names[p] = me.n; names[1 - p] = this.him(1); looks[p] = { s: me.s, f: me.f }; looks[1 - p] = t ? { s: t.s, f: t.f } : home.looks[1]; const w = scr === 'verdict' && e.th ? this.won(e) : 0;
    App.meta = { scr, gid: e.g, n: 0, seed: e.s, first: 0, ready: [0, 0], names, looks, wins: [0, 0], stars: 0, night: null, res: { gid: e.g, win: w === 2 ? -1 : w ? 1 - p : p, wait: !e.th } }; render();
  },
  start() { let e = this.find(this.cur); if (e?.me) return this.enter('verdict', e); if (!e) this.all().log.push(e = { g: this.cur.g, s: this.cur.s, d: this.cur.d, a: 0 }); e.a++; e.t = Date.now(); this.save(); App.meta.scr = 'play'; begin(); render(); },
  done(S) { const d = this.all(), e = this.find(this.cur); d.seat ??= 0; e.me = { v: SOLO[e.g].v(S, S.p[App.me]), r: Math.min(999, e.a - 1) }; e.t = Date.now(); this.settle(e); this.save(); this.enter('verdict', e); if (e.th && this.won(e) === 1) SFX.bad(); else SFX.win(); },
  leave() { App.meta = this.home || App.meta; this.home = null; App.meta.scr = 'lobby'; App.mode = 'local'; App.me = 0; App.S = null; render(); },
  fresh(g) { this.enter('dare', { g, s: Math.random() * 2 ** 31 | 0, d: 0 }); },
  next() { const t = this.today(), e = this.find(t), l = DAILY.filter(g => g !== this.cur?.g); if (!e?.me) this.enter('dare', e || t); else this.fresh(l[Math.random() * l.length | 0]); },
  async send(e, copy) {
    const url = this.link(e), n = byId(e.g).name, text = e.th ? `${n}: we have a result.` : `${n}: I have had my go. Your turn.`;
    try {
      if (!copy && navigator.share) await navigator.share(/^http/.test(url) ? { text, url } : { text: text + ' ' + url });
      else { try { await navigator.clipboard.writeText(url); toast(`Copied. Now paste it to ${this.him()}.`); } catch { prompt('Copy this and send it to your partner:', url); } }
    } catch (x) { if (x.name === 'AbortError') return; return this.send(e, 1); }
    for (const x of this.all().log) if (x === e || x.me && x.th && !x.kn) x.sent = 1; this.save(); if (App.meta.scr === 'verdict') this.verdict(); else this.paint();
  },
  tap(a) {
    const [k, g, s] = a.split(':'), e = s && this.find({ g, s: +s });
    if (k === 'today') { const t = this.today(), x = this.find(t); this.enter(x?.me ? 'verdict' : 'dare', x || t); } else if (k === 'new') this.fresh(g); else if (k === 'open') this.enter(e.me ? 'verdict' : 'dare', e); else if (k === 'send') this.send(e); else if (k === 'copy') this.send(e, 1);
    else if (k === 'start') this.start(); else if (k === 'next') this.next(); else if (k === 'leave') this.leave();
  },

  /* ---- screens ---- */
  key() { const d = this.all(); return [this.day(), d.log.map(e => [e.g, e.s, e.a, e.me, e.th, e.sent, e.kn]), d.w, d.them, this.err]; },
  state(e) {
    const id = e.g + ':' + e.s, him = esc(this.him()), Him = esc(this.him(1)); if (!e.me) return e.th ? [`${Him} has played. Your turn.`, 'Take your go', 'open:' + id] : ['One go each.', 'Take your go', 'today'];
    if (!e.th) return [`${this.score(e, 'me')}. ${e.sent ? `Waiting for ${him}.` : `Not sent yet.`}`, e.sent ? 'Send again' : 'Send it', 'send:' + id];
    const w = this.won(e), n = SOLO[e.g].n; return [`${w === 2 ? 'Dead heat' : w ? Him + ' won' : 'You won'}, ${w === 1 ? n(e.th.v) + ' to ' + n(e.me.v) : n(e.me.v) + ' to ' + n(e.th.v)}`, this.owes(e) ? 'Send the result' : 'See it', (this.owes(e) ? 'send:' : 'open:') + id];
  },
  tally() { const w = this.all().w; return w[0] + w[1] + w[2] ? `Play apart so far: you ${w[0]}, ${esc(this.him())} ${w[1]}${w[2] ? `, ${w[2]} tied` : ''}.` : ''; },
  html() {
    if (online() || App.wire || App.joining) return ''; const d = this.all(), q = this.today(), t = this.find(q) || q, art = g => `<svg viewBox="0 0 120 90" aria-hidden="true" style="background:${CATS[byId(g).cat][1]}">${byId(g).art}</svg>`;
    const rank = e => !e.me ? 0 : this.owes(e) ? 1 : !e.th ? 2 : 3, row = d.log.filter(e => e !== t && (e.me || e.th)).sort((a, b) => rank(a) - rank(b) || b.t - a.t).slice(0, 4), s = this.state(t);
    return `<section class="band apart"><h2>Play apart</h2><p>For days when you are not free at the same time. Take one go each at the same short course, whenever it suits you. Scores stay sealed until you have both played.</p>
    <div class="now seam">${art(t.g)}<div><em>Today's challenge</em><b>${byId(t.g).name}</b><span>${s[0]}</span></div><button class="btn" type="button" data-ap="${s[2]}">${s[1]}</button></div>
    ${row.length ? `<ul>${row.map(e => { const s = this.state(e); return `<li>${art(e.g)}<div><b>${byId(e.g).name}</b><span>${s[0]}</span></div><button type="button" data-ap="${s[2]}">${s[1]}</button></li>`; }).join('')}</ul>` : ''}${this.tally() ? `<p class="so">${this.tally()}</p>` : ''}
    <div class="more"><div><h3>Or set a different one</h3><div class="chips">${DAILY.map(g => `<button type="button" data-ap="new:${g}">${byId(g).name}</button>`).join('')}</div></div>
    <form id="af"><label for="ac">Sent a link that opened somewhere else? Paste it here.</label><div class="join"><input id="ac" autocomplete="off" placeholder="Paste the link"><button class="btn" type="submit">Open</button></div>${this.err ? `<p class="err" role="alert">${esc(this.err)}</p>` : ''}</form></div></section>`;
  },
  dare() {
    const e = this.cur, g = byId(e.g), o = SOLO[e.g], p = App.me, him = esc(this.him()), Him = esc(this.him(1));
    app.innerHTML = `<div class="card"><div class="art" style="background:${CATS[g.cat][1]}"><svg viewBox="0 0 120 90" aria-hidden="true">${g.art}</svg></div><div class="say"><h2>${g.name}</h2><p><b>${o.line || g.line}</b></p><p>${e.th ? `${Him} has had a go. You will see the score when you finish yours.` : `You go first. Then send ${him} the link to play the same course.`} One go only.${e.a ? ` You have already started this one, so it will say that you ${again(e.a)}.` : ''}</p><ol>${(o.how || g.how).map(h => `<li>${h}</li>`).join('')}</ol><div class="keys"><div class="k${p}"><b>How to play</b>${MOUSE ? 'Arrows, WASD or space, or ' : 'Use '}${g.touch || CTLTXT[g.ctl]}</div><label class="k${p}">Playing as<input id="an" maxlength="14" autocomplete="off"></label></div><div class="acts"><button class="btn p${p}" type="button" data-ap="start">Start my go</button><button class="link" type="button" data-ap="leave">Not now</button></div></div></div>`; app.scrollTop = 0;
    const i = $('#an'); i.value = nm(p); i.onchange = () => { const v = i.value.trim().slice(0, 14); if (!v) { i.value = nm(p); return; } App.meta.names[p] = v; this.home.names[0] = v; LS.set('names', this.home.names); };
  },
  verdict() {
    const e = this.find(this.cur) || this.cur, id = e.g + ':' + e.s, p = App.me, o = SOLO[e.g], him = esc(this.him()), Him = esc(this.him(1)), w = e.th ? this.won(e) : 0, mine = again(e.me.r), share = !!navigator.share;
    const side = (q, x) => `<div class="c${q}"><span>${esc(nm(q))}</span><b>${o.n(x.v)}</b><span>${o.u}</span>${x.r ? `<i>${again(x.r)}</i>` : ''}</div>`, send = (t, c) => `<button class="btn ${c}" type="button" data-ap="${share ? 'send' : 'copy'}:${id}">${t}</button>`, bye = '<button class="btn soft" type="button" data-ap="leave">Back to the sofa</button>', keep = app.scrollTop;
    app.innerHTML = e.th ? `<div class="res ${w === 2 ? 'b-pink' : (w ? 1 - p : p) ? 'b-cob' : 'b-tom'}"><canvas data-scene="result"></canvas><h2>${w === 2 ? 'A dead heat' : esc(nm(w ? 1 - p : p)) + ' wins'}</h2><div class="duel">${p ? side(1 - p, e.th) + side(p, e.me) : side(p, e.me) + side(1 - p, e.th)}</div><p>${byId(e.g).name}. ${o.end}</p><p>${this.tally()}</p><div class="acts">${this.owes(e) ? send(`Send ${him} the result`, 'sun') : ''}<button class="btn ${this.owes(e) ? '' : 'sun'}" type="button" data-ap="next">Play the next one</button>${bye}</div>${this.owes(e) ? `<p class="tip">Or play the next one first. That link brings this result along too.</p>` : ''}</div>`
      : `<div class="res ${p ? 'b-cob' : 'b-tom'}"><canvas data-scene="result"></canvas><h2>${this.score(e, 'me')}</h2><p>${byId(e.g).name}. ${e.sent ? `Sent. You will see who won when ${him} sends it back.` : `Now send it to ${him}. Your score stays sealed until they have had a go.`}${mine ? ` The link says that you ${mine}.` : ''}</p><div class="acts">${send(e.sent ? 'Send it again' : `Send it to ${him}`, 'sun')}${share ? `<button class="btn" type="button" data-ap="copy:${id}">Copy the link</button>` : ''}${bye}</div></div>`;
    app.scrollTop = keep;
  }
};
addEventListener('hashchange', () => Apart.arrive());
/* Coming back to a page left open overnight: there is a new challenge. */
document.addEventListener('visibilitychange', () => { if (!document.hidden && App.meta.scr === 'lobby') lobby(); });
/* Another tab of the game changed the record. */
addEventListener('storage', e => { if (e.key === 'sofa.apart') { Apart.data = null; Apart.paint(); } });
