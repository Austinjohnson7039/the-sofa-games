'use strict';
/* Voice chat between the two sofas.
   Normally this is an ordinary browser call (WebRTC audio), introduced over the link the game already has.
   Where the networks refuse a direct link, small compressed slices of sound travel with the game's own
   messages instead, encrypted like everything else on that route. Nothing is ever recorded. */

/* Runs on the audio thread. "ear" cuts the microphone into slices of 20 ms. "mouth" plays slices that arrive in
   uneven bunches: each burst of speech starts after the wait it is given, long enough for the slowest slices to make it. */
const VOICE_WORK = `
registerProcessor('sofa-ear', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.r = o.processorOptions.rate; this.k = sampleRate / this.r; this.buf = new Float32Array(this.r / 50); this.n = this.pos = this.sum = this.cnt = this.prev = 0; this.port.onmessage = () => { this.dead = true; }; }
  put(v) { this.buf[this.n++] = v; if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice()); this.n = 0; } }
  process(inp) {
    const a = inp[0][0]; if (this.dead) return false; if (!a) return true;
    for (const x of a) {
      if (this.k > 1.5) { this.sum += x; this.cnt++; if (++this.pos >= this.k) { this.pos -= this.k; this.put(this.sum / this.cnt); this.sum = this.cnt = 0; } }
      else { while (this.pos < 1) { this.put(this.prev + (x - this.prev) * this.pos); this.pos += this.k; } this.pos -= 1; this.prev = x; }
    }
    return true;
  }
});
registerProcessor('sofa-mouth', class extends AudioWorkletProcessor {
  constructor() {
    super(); this.q = []; this.have = this.pos = this.wait = this.last = this.gain = 0; this.r = 48000; this.lead = .1;
    this.port.onmessage = ({ data: m }) => {
      if (!m) { this.dead = true; return; }
      if (!this.have) this.wait = m.wait; this.lead = m.lead; this.r = m.r; this.q.push(m.a); this.have += m.a.length;
      if (this.have / this.r > 1.2) while (this.q.length > 1 && this.have / this.r > this.lead + .1) { this.have -= this.q.shift().length; this.pos = 0; }
    };
  }
  process(_, out) {
    const o = out[0][0]; if (this.dead) return false;
    if (!this.on && this.have) { this.wait -= o.length / sampleRate; if (this.wait <= 0) { this.on = true; this.gain = 0; } }
    // Playing a touch faster catches up after a hiccup, and is too slight to notice.
    const v = this.r / sampleRate * (this.have / this.r > this.lead + .25 ? 1.04 : 1);
    for (let i = 0; i < o.length; i++) {
      while (this.on && this.pos >= this.q[0].length) { this.pos -= this.q[0].length; this.have -= this.q.shift().length; if (!this.q.length) { this.on = false; this.have = this.pos = 0; } }
      if (!this.on) { o[i] = this.last *= .98; continue; }
      const a = this.q[0], j = this.pos | 0, x = a[j], y = j + 1 < a.length ? a[j + 1] : this.q[1] ? this.q[1][0] : x;
      this.gain = Math.min(1, this.gain + .004); o[i] = this.last = (x + (y - x) * (this.pos - j)) * this.gain; this.pos += v;
    }
    return true;
  }
});`;

/* A tiny codec for browsers without a built-in one: 4 bits a sample (ADPCM) at 12 kHz. Each slice starts with the state it needs, so a lost one does no harm. */
const Squash = {
  steps: Array.from({ length: 89 }, (_, i) => Math.round(7 * 1.1 ** i)), v: 0, i: 0,
  next(s, n) { const st = this.steps[s.i], d = n & 7; s.v = clamp(s.v + (n & 8 ? -1 : 1) * (st * (2 * d + 1) >> 3), -32768, 32767); s.i = clamp(s.i + (d < 4 ? -1 : (d - 3) * 2), 0, 88); return s.v; },
  pack(a) { const b = new Uint8Array(3 + a.length / 2); b[0] = this.v & 255; b[1] = this.v >> 8 & 255; b[2] = this.i; for (let k = 0; k < a.length; k++) { const e = clamp(a[k], -1, 1) * 32767 - this.v, n = Math.min(7, Math.abs(e) * 4 / this.steps[this.i] | 0) | (e < 0 ? 8 : 0); this.next(this, n); b[3 + (k >> 1)] |= k & 1 ? n << 4 : n; } return b; },
  open(b) { const s = { v: (b[0] | b[1] << 8) << 16 >> 16, i: Math.min(88, b[2]) }, a = new Float32Array((b.length - 3) * 2); for (let k = 0; k < a.length; k++) a[k] = this.next(s, b[3 + (k >> 1)] >> (k & 1 ? 4 : 0) & 15) / 32768; return a; }
};
const OPUS = { codec: 'opus', sampleRate: 48000, numberOfChannels: 1 }, OPUS_OUT = { ...OPUS, bitrate: 20000, opus: { frameDuration: 20000, application: 'voip', signal: 'voice' } };
const to64 = b => btoa(String.fromCharCode(...b)), from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const voiceId = () => { try { return sessionStorage.vid ||= Math.random().toString(36).slice(2); } catch { return ''; } };

const Voice = {
  on: false, busy: false, quiet: false, him: { on: false, can: null, id: '' }, lv: [0, 0], n: 0, seen: 0, pre: [], nums: [], base: 1e15, jit: 120, hang: 0, floor: .002, tries: 0, chain: Promise.resolve(),
  get can() { return Net.kind === 'peer' || Net.kind === 'ws'; },
  tell(o) { if (App.on && this.can) App.wire.send(o); },

  /* ---------- the button ---------- */
  async toggle() {
    if (this.busy) return; if (this.on) { this.stop(); return; }
    const md = navigator.mediaDevices; if (!md?.getUserMedia) return toast('Browsers only allow the microphone on secure (https) pages.');
    this.busy = true; this.show(); let s = null;
    try { s = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { toast(e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this page in your browser, then tap the microphone again.' : e.name === 'NotFoundError' ? 'No microphone found on this device.' : 'The microphone did not start. Another app may be using it.'); }
    this.busy = false; if (s && !App.on) { s.getTracks().forEach(t => t.stop()); s = null; } if (!s) return this.show();
    this.mic = s; this.track = s.getAudioTracks()[0]; this.track.onended = () => { if (this.on && this.mic === s) { this.stop(); toast('Your microphone was switched off.'); } };
    this.on = true; this.t0 = performance.now(); this.tell({ k: 'mic', on: 1 }); this.arrange(); this.tx?.replaceTrack(this.track).catch(() => { }); this.listen(); this.show();
    clearTimeout(this.oldT); this.oldT = setTimeout(() => { if (this.on && App.on && !this.him.can) toast(nm(1 - App.me) + ' has an older version of this page open. Ask them to refresh it to hear you.'); }, 5000);
  },
  /* Off really is off: the browser lets go of the microphone. */
  stop() {
    if (!this.on) return; this.on = false; this.mic.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.mic = this.track = null; this.tx?.replaceTrack(null).catch(() => { });
    this.near?.disconnect(); this.near = null; this.deaf(); this.tell({ k: 'mic', on: 0 }); this.show();
  },
  hush(q) { this.quiet = q; if (this.el) this.el.muted = q; if (this.farGain) this.farGain.gain.value = q ? 0 : 1; this.show(); },

  /* ---------- partner comes and goes ---------- */
  async meet() { if (!this.can) return; clearTimeout(this.awayT); this.tries = 0; await this.ready; this.hello(1); },
  hello(ask) { this.tell({ k: 'vhi', ask, on: this.on ? 1 : 0, can: this.opus ? 'ao' : 'a', id: voiceId() }); },
  part() {
    this.shut(); this.him.on = false; this.him.can = null; this.seen = 0; this.base = 1e15; this.lv = [0, 0]; this.lvK = ''; Snd.out?.gain.setTargetAtTime(.55, Snd.ctx.currentTime, .08); clearTimeout(this.awayT);
    if (this.on) this.awayT = setTimeout(() => { if (this.on && !App.on) { this.stop(); toast('Your microphone is off while your partner is away.'); } }, 60000); this.show();
  },
  end() { clearTimeout(this.awayT); this.stop(); this.part(); this.him.id = ''; this.hush(false); },
  hear(m) {
    if (!this.can) return;
    if (m.k === 'voc') return this.hearSlices(m.v);
    if (m.k === 'rtc') { this.chain = this.chain.then(() => this.signal(m)).catch(() => { }); return; }
    const was = this.him.on; this.him.on = !!m.on;
    if (m.k === 'vhi') {
      const id = String(m.id).slice(0, 20), other = this.him.id && this.him.id !== id; this.him.id = id; this.him.can = String(m.can).slice(0, 8);
      if (other && this.on) { this.stop(); toast('Someone new sat down, so your microphone is off.'); }
      if (m.ask) { this.seen = 0; this.base = 1e15; this.shut(); this.hello(0); } if (this.on) this.listen();
    }
    if (this.him.on && !was) { const p = 1 - App.me; toast(nm(p) + (this.on ? ' is on the microphone too' : ' is on the microphone. Tap yours to talk back.'), p); SFX.pop(); if (Snd.ctx?.state !== 'running') toast('Tap anywhere to hear them.'); }
    this.arrange(); this.show();
  },

  /* ---------- the ordinary call: the host always rings, and muting only swaps the track ---------- */
  arrange() { if (App.mode === 'host' && App.on && !this.pc && this.him.can && (this.on || this.him.on)) this.ring(); },
  line(n) {
    const pc = this.pc = new RTCPeerConnection(ICE); pc.n = n; this.t0 = performance.now();
    pc.onicecandidate = e => { if (e.candidate && this.pc === pc) this.tell({ k: 'rtc', n, i: e.candidate.toJSON() }); };
    pc.ontrack = e => { if (this.pc !== pc) return; const s = new MediaStream([e.track]); this.far = s; this.el ||= new Audio(); this.el.autoplay = true; this.el.srcObject = s; this.el.muted = this.quiet; this.play(); };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return; const s = pc.connectionState; this.live = s === 'connected'; if (this.live) this.tries = 0;
      if (s === 'failed' && App.mode === 'host' && ++this.tries < 4) setTimeout(() => { if (this.pc === pc) { this.shut(); this.arrange(); } }, 4000 * this.tries); this.show();
    };
    return pc;
  },
  async ring() {
    if (!window.RTCPeerConnection) return; const n = Date.now(), pc = this.line(n); this.tx = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender; if (this.track) this.tx.replaceTrack(this.track).catch(() => { });
    try { await pc.setLocalDescription(await pc.createOffer()); if (this.pc === pc) this.tell({ k: 'rtc', n, d: { type: 'offer', sdp: pc.localDescription.sdp } }); } catch { }
  },
  async signal(m) {
    if (m.d?.type === 'offer') {
      if (App.mode !== 'guest' || !window.RTCPeerConnection) return; this.shut(); const pc = this.line(m.n); await pc.setRemoteDescription(m.d); if (this.pc !== pc) return;
      const t = pc.getTransceivers()[0]; t.direction = 'sendrecv'; this.tx = t.sender; if (this.track) await t.sender.replaceTrack(this.track);
      await pc.setLocalDescription(await pc.createAnswer()); if (this.pc === pc) this.tell({ k: 'rtc', n: m.n, d: { type: 'answer', sdp: pc.localDescription.sdp } }); return;
    }
    const pc = this.pc; if (!pc || pc.n !== m.n) return; if (m.d) await pc.setRemoteDescription(m.d); else if (m.i) await pc.addIceCandidate(m.i);
  },
  shut() { const pc = this.pc; this.pc = this.tx = this.far = null; this.live = false; if (pc) { pc.onconnectionstatechange = pc.onicecandidate = pc.ontrack = null; pc.close(); } if (this.el) this.el.srcObject = null; this.farRtc?.src.disconnect(); this.farRtc = null; },
  play() { this.el.play().then(() => { this.stuck = false; }, () => { this.stuck = !!this.far; }); },

  /* ---------- the backup way: slices of sound inside the game's messages ---------- */
  mod() { const c = Snd.ctx; if (!c?.audioWorklet) return Promise.reject(); return this.modP ||= c.audioWorklet.addModule(URL.createObjectURL(new Blob([VOICE_WORK], { type: 'text/javascript' }))); },
  async listen() {
    const c = Snd.ctx, s = this.mic; if (!c || !s) return; if (!this.near) { this.near = c.createMediaStreamSource(s); this.near.connect(this.nearAn = this.meter()); }
    const code = this.opus && this.him.can?.includes('o') ? 'o' : 'a'; if (this.ear && this.code === code) return; this.deaf(); this.code = code;
    try { await this.mod(); } catch { return; } if (this.mic !== s || this.ear || this.code !== code) return;
    const e = this.ear = new AudioWorkletNode(c, 'sofa-ear', { outputChannelCount: [1], processorOptions: { rate: code === 'o' ? 48000 : 12000 } }); e.port.onmessage = m => { if (this.ear === e) this.slice(m.data); };
    this.near.connect(e); e.connect(this.sink ||= new GainNode(c, { gain: 0 })); this.sink.connect(c.destination);
  },
  deaf() { if (this.ear) { this.ear.port.postMessage(0); this.ear.disconnect(); this.ear = null; } if (this.enc?.state === 'configured') this.enc.close(); this.enc = null; this.pre = []; this.nums = []; this.hang = 0; },
  /* Only speech is sent. Silence costs nothing. The number on a slice says when it was spoken, in steps of 20 ms. */
  slice(a) {
    const n = ++this.n;
    if (!App.on || !this.him.can || this.live || !App.wire.slow && performance.now() - this.t0 < 2500) { this.pre = []; this.hang = 0; return; }
    let e = 0; for (const x of a) e += x * x; e = Math.sqrt(e / a.length); this.floor = e < this.floor ? lerp(this.floor, e, .2) : Math.min(.02, this.floor * 1.003 + 1e-6);
    const was = this.hang > 0; if (e > Math.max(.004, this.floor * 2.5)) this.hang = 20; else this.hang--;
    if (this.hang <= 0) { this.pre.push([n, a]); if (this.pre.length > 2) this.pre.shift(); return; }
    if (!was) { const l = this.pre; this.pre = []; for (const b of l) this.pack(...b); } this.pack(n, a);
  },
  pack(n, a) {
    if (this.code === 'a') return this.post(n, Squash.pack(a));
    if (this.enc?.state !== 'configured') { this.nums = []; this.enc = new AudioEncoder({ output: k => { const b = new Uint8Array(k.byteLength); k.copyTo(b); const n = this.nums.shift(); if (n) this.post(n, b); }, error: () => { this.enc = null; } }); this.enc.configure(OPUS_OUT); }
    const d = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: a.length, numberOfChannels: 1, timestamp: this.ts = (this.ts || 0) + 20000, data: a }); this.nums.push(n); this.enc.encode(d); d.close();
  },
  post(n, b) { if (App.on && this.on) App.wire.voice([n, this.code, to64(b)]); },
  async mouth() {
    const c = Snd.ctx; if (this.lips || this.lipsT) return; this.lipsT = true; try { await this.mod(); const m = new AudioWorkletNode(c, 'sofa-mouth', { numberOfInputs: 0, outputChannelCount: [1] }); this.farGain = new GainNode(c, { gain: this.quiet ? 0 : 1 }); m.connect(this.farGain).connect(c.destination); m.connect(this.farAn = this.meter()); this.lips = m; } catch { } this.lipsT = false;
  },
  hearSlices(l) {
    if (!Array.isArray(l) || l.length > 60 || !this.him.on || Snd.ctx?.state !== 'running') return; if (!this.lips) return this.mouth();
    for (const f of l) {
      if (!Array.isArray(f) || !Number.isInteger(f[0]) || typeof f[2] !== 'string' || f[2].length > 2000 || f[0] <= this.seen) continue; this.seen = f[0]; this.time(f[0]);
      let b; try { b = from64(f[2]); } catch { continue; } if (b.length < 1) continue; if (f[1] !== 'o') { if (b.length > 3) this.say(Squash.open(b), 12000); continue; } if (!this.opus) continue;
      if (this.dec?.state !== 'configured') { this.dec = new AudioDecoder({ output: d => { const a = new Float32Array(d.numberOfFrames); d.copyTo(a, { planeIndex: 0, format: 'f32-planar' }); this.say(a, d.sampleRate); d.close(); }, error: () => { this.dec = null; } }); this.dec.configure(OPUS); }
      this.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: f[0] * 20000, data: b }));
    }
  },
  /* How late is this slice, next to the quickest ones? The wait settles where 49 out of 50 arrive in time. */
  time(n) {
    const late = Date.now() - n * 20; this.base = Math.min(this.base + .1, late); const x = late - this.base; this.jit = clamp(this.jit + (x > this.jit ? 24.5 : -.5), 80, 500); this.wait = Math.max(0, this.jit + 20 - x) / 1000;
  },
  say(a, r) { this.lips?.port.postMessage({ a, r, wait: this.wait, lead: this.jit / 1000 }); },

  /* ---------- how loud each of you is, for the button and the cushions' mouths ---------- */
  meter() { return new AnalyserNode(Snd.ctx, { fftSize: 1024 }); },
  level(an) { if (!an) return 0; const b = this.buf ||= new Float32Array(1024); an.getFloatTimeDomainData(b); let e = 0; for (const x of b) e += x * x; return clamp((Math.sqrt(e / b.length) - .006) * 9, 0, 1); },
  loud(p) { return online() && App.on ? this.lv[p === App.me ? 0 : 1] : 0; },
  tick() {
    if (!App.on || !this.can) return; if (this.far && !this.farRtc && Snd.ctx?.state === 'running') { const src = Snd.ctx.createMediaStreamSource(this.far), an = this.meter(); src.connect(an); this.farRtc = { src, an }; }
    const a = this.on ? this.level(this.nearAn) : 0, b = this.him.on && !this.quiet ? Math.max(this.level(this.farRtc?.an), this.level(this.farAn)) : 0;
    this.lv = [Math.max(a, this.lv[0] * .85), Math.max(b, this.lv[1] * .85)].map(x => x < .02 ? 0 : x);
    const s = this.lv.map(x => Math.round(x * 12) / 12), k = s.join(); if (k === this.lvK) return; this.lvK = k; const st = $('#bMic').style; st.setProperty('--me', s[0]); st.setProperty('--him', s[1]);
    // Game sounds step back while your partner speaks.
    Snd.out?.gain.setTargetAtTime(s[1] > .1 ? .25 : .55, Snd.ctx.currentTime, .08);
  },
  show() {
    const b = $('#bMic'), him = nm(1 - App.me), t = this.on ? 'Turn your microphone off' : 'Talk to ' + him; b.hidden = !App.on || !this.can; b.classList.toggle('live', this.on); b.classList.toggle('wait', this.busy); b.classList.toggle('him', this.him.on); b.classList.toggle('h1', App.me === 0);
    b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', this.on); b.title = t + (this.him.on ? ' (' + him + ' is on)' : '');
    $('#vox').hidden = !App.on || !this.him.on; $('#vox span').textContent = this.quiet ? 'You have silenced ' + him : him + ' is on the microphone'; $('#vox button').textContent = this.quiet ? 'Hear them again' : 'Silence them';
    const v = $('#vOn'); if (v) { v.textContent = this.busy ? 'Asking your browser' : t; v.classList.toggle('sun', this.on); }
  }
};
Voice.ready = (async () => { try { Voice.opus = !!(window.AudioEncoder && window.AudioDecoder && (await AudioEncoder.isConfigSupported(OPUS_OUT)).supported && (await AudioDecoder.isConfigSupported(OPUS)).supported); } catch { Voice.opus = false; } })();
$('#bMic').onclick = () => Voice.toggle();
$('#vox button').onclick = () => Voice.hush(!Voice.quiet);
addEventListener('pointerdown', () => setTimeout(() => { if (Voice.stuck) Voice.play(); }), true);
