// 音效:全部用 WebAudio 即時合成,沒有任何音檔
'use strict';
const Sound = {
  ctx: null, vol: .8,
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = this.vol;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 8; this.master.connect(lim); lim.connect(c.destination);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 短殘響,讓走廊有空間感
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .28; this.rev.connect(rg); rg.connect(this.master);
    // 環境低鳴
    const g = this.droneG = c.createGain(); g.gain.value = .11; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 130; f.connect(g); g.connect(this.master);
    for (const h of [41, 41.6, 61.8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); }
    const air = this.loop('bandpass', 420, .6); air.g.gain.value = .012;
    // 追逐層
    const cg = this.chaseG = c.createGain(); cg.gain.value = 0; const cf = c.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 520; const am = c.createGain(); am.gain.value = .5; const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 4.6; const lg = c.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(am.gain); lfo.start();
    for (const h of [55, 58.3, 82.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(cf); o.start(); } cf.connect(am); am.connect(cg); cg.connect(this.master);
    this.scrape = this.loop('bandpass', 260, 2.4); this.gaze = this.loop('highpass', 2600, .5); this.alarm = null;
  },
  loop(type, freq, q) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.connect(f); f.connect(g); g.connect(p); p.connect(this.master); s.start(); return { g, p, f }; },
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
  suspend(b) { if (this.ctx) b ? this.ctx.suspend() : this.ctx.resume(); },
  // 依玩家位置換算音量與左右聲道
  place(src) { if (!src || !this.ear) return { g: 1, p: 0, lp: 20000 }; const e = this.ear, dx = src.x - e.x, dz = src.z - e.z, d = Math.hypot(dx, dz), r = (dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw)) / (d || 1), clear = e.world ? e.world.los(e.x, e.z, src.x, src.z, 9) : true; return { g: 1 / (1 + d * d * .035) * (clear ? 1 : .6), p: clamp(r * Math.min(1, d / 2), -1, 1) * .85, lp: clear ? 9000 : 1100 }; },
  out(src, gain, wet = true) { const c = this.ctx, a = this.place(src), g = c.createGain(); g.gain.value = gain * a.g; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = a.lp; const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = a.p; f.connect(g); g.connect(p); p.connect(this.master); if (wet) p.connect(this.rev); return f; },
  burst(o) { if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime + (o.delay || 0), s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = o.rate || 1; const f = c.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); f.Q.value = o.q || 1; const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.001, t + o.d); s.connect(f); f.connect(g); g.connect(this.out(o.src, o.v || .3)); s.start(t, Math.random()); s.stop(t + o.d + .05); },
  tone(o) { if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime + (o.delay || 0), s = c.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.f * (o.vd || .05); l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + o.d); } const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.001, t + o.d); s.connect(g); g.connect(this.out(o.src, o.v || .2)); s.start(t); s.stop(t + o.d + .05); },
  step(loud, src) { this.burst({ f: 300 + Math.random() * 160, d: .13, v: .5 * loud, src }); this.burst({ f: 1900, type: 'bandpass', d: .05, v: .12 * loud, src }); },
  door(src) { this.burst({ f: 900, f2: 180, d: .55, v: .5, src, a: .03 }); this.burst({ f: 3800, type: 'bandpass', d: .3, v: .16, src }); this.tone({ f: 62, f2: 45, d: .35, v: .4, src, delay: .3 }); },
  deny() { this.tone({ f: 190, type: 'square', d: .13, v: .08 }); this.tone({ f: 150, type: 'square', d: .2, v: .08, delay: .16 }); },
  ok() { this.tone({ f: 720, d: .1, v: .12 }); this.tone({ f: 1080, d: .16, v: .12, delay: .1 }); },
  pick() { this.burst({ f: 2600, type: 'bandpass', d: .08, v: .25 }); this.tone({ f: 520, f2: 780, d: .12, v: .08 }); },
  paper() { this.burst({ f: 4200, type: 'bandpass', d: .22, v: .2, a: .06 }); },
  click() { this.burst({ f: 3000, type: 'bandpass', d: .03, v: .35 }); },
  glass(src) { for (let i = 0; i < 8; i++) this.tone({ f: 2200 + Math.random() * 4200, d: .1 + Math.random() * .3, v: .12, delay: i * .018, src }); this.burst({ f: 5000, type: 'highpass', d: .25, v: .4, src }); },
  locker(src) { this.burst({ f: 700, type: 'bandpass', q: 3, d: .22, v: .6, src }); this.tone({ f: 210, f2: 120, type: 'triangle', d: .3, v: .2, src }); },
  chime() { [659, 523, 587].forEach((f, i) => this.tone({ f, d: .9, v: .07, delay: i * .28 })); },
  heart(v) { this.tone({ f: 58, f2: 38, d: .16, v: .55 * v }); this.tone({ f: 52, f2: 34, d: .18, v: .4 * v, delay: .2 }); },
  sting() { for (const f of [233, 247, 466, 494]) this.tone({ f, f2: f * 1.03, type: 'sawtooth', d: 1.1, v: .06, a: .01 }); this.burst({ f: 200, d: .8, v: .7 }); },
  clicks(src, fast) { const n = fast ? 7 : 4; for (let i = 0; i < n; i++) this.burst({ f: 1500 + Math.random() * 900, type: 'bandpass', q: 7, d: .035, v: 1.1, src, delay: i * (fast ? .045 : .09) + Math.random() * .02 }); },
  snore(src) { this.burst({ f: 190, f2: 330, type: 'bandpass', q: 3, d: 1.1, a: .5, v: .8, src }); this.tone({ f: 62, f2: 78, type: 'sawtooth', vib: 24, vd: .3, d: 1, a: .4, v: .16, src }); this.burst({ f: 700, f2: 420, d: .9, a: .2, v: .12, delay: 1.5, src }); },
  musicBox(src, k = 1) { [1047, 1319, 1568, 1319, 1175, 1397, 1760, 1397].forEach((f, i) => this.tone({ f: f * (k > 1.5 ? .94 : 1), f2: f * (k > 1.5 ? .9 : .998), type: 'triangle', d: .5, v: .3 * Math.min(1, k), delay: i * .36 / k, src })); },
  applause(src) { for (let i = 0; i < 46; i++) this.burst({ f: 900 + Math.random() * 1500, type: 'bandpass', q: 1.2, d: .05, v: .14, delay: .3 + Math.random() * 3.2, src: i % 3 ? null : src }); },
  mumble(src) { let t = 0; for (let i = 0; i < 6; i++) { const f = 120 + Math.random() * 30; this.tone({ f, f2: f * .85, type: 'sawtooth', vib: 5, vd: .06, d: .16, v: .16, delay: t, src }); this.burst({ f: 500 + Math.random() * 700, type: 'bandpass', q: 5, d: .15, v: .3, delay: t, src }); t += .17 + Math.random() * .12; } },
  growl(src) { this.tone({ f: 92, f2: 60, type: 'sawtooth', vib: 23, vd: .25, d: .9, v: .4, src }); this.burst({ f: 700, f2: 240, type: 'bandpass', q: 2, d: .9, v: .5, src, a: .1 }); },
  po(src, n) { for (let i = 0; i < n; i++) { this.tone({ f: 210, f2: 92, d: .09, v: 1, src, delay: i * .24 }); this.burst({ f: 420, type: 'bandpass', q: 3, d: .04, v: .8, src, delay: i * .24 }); } },
  knock(src) { for (let i = 0; i < 3; i++) { this.tone({ f: 130, f2: 70, type: 'triangle', d: .12, v: 1, src, delay: i * .32 }); this.burst({ f: 520, d: .07, v: 1.1, src, delay: i * .32 }); } },
  hum(src) { [440, 523, 587, 523, 440, 392].forEach((f, i) => this.tone({ f, type: 'triangle', vib: 5.5, vd: .012, d: .55, a: .09, v: .2, delay: i * .42, src })); },
  giggle(src) { for (let i = 0; i < 6; i++) this.tone({ f: 760 - i * 34 + Math.random() * 60, f2: 560 - i * 20, type: 'triangle', d: .11, a: .02, v: .3, delay: i * .13, src }); },
  drum(src) { for (const [t, v] of [[0, 1.5], [.42, .8], [.63, .8]]) { this.tone({ f: 88, f2: 46, d: .42, v, src, delay: t }); this.burst({ f: 300, d: .08, v: v * .7, src, delay: t }); } for (const f of [1760, 2637]) this.tone({ f, d: 1.4, v: .14, src, delay: .85 }); this.tone({ f: 466, f2: 440, type: 'triangle', vib: 6, vd: .02, d: 1.1, a: .2, v: .16, src, delay: .3 }); },
  scream(src) { for (const f of [820, 870, 1240]) this.tone({ f, f2: f * .55, type: 'sawtooth', vib: 31, vd: .09, d: 2, a: .05, v: .16, src }); this.burst({ f: 2400, f2: 700, type: 'bandpass', d: 1.9, v: .6, src }); },
  crack(src) { for (let i = 0; i < 4; i++) this.burst({ f: 900 + Math.random() * 700, type: 'bandpass', q: 4, d: .05, v: .9, delay: i * .05, src }); },
  death() { this.burst({ f: 1200, f2: 90, d: .6, v: 1.2 }); this.crack(); for (const f of [98, 104, 415, 440, 622]) this.tone({ f, f2: f * .7, type: 'sawtooth', d: 1.7, v: .1 }); },
  gen(src) { this.tone({ f: 34, f2: 72, type: 'sawtooth', d: 2.6, a: .4, v: .35, src }); this.burst({ f: 180, f2: 800, d: 2.4, a: .5, v: .5, src }); },
  siren(src) { this.tone({ f: 440, f2: 620, type: 'square', d: .7, a: .05, v: .1, src }); this.tone({ f: 620, f2: 440, type: 'square', d: .7, a: .05, v: .1, src, delay: .7 }); },
  distant() { const e = this.ear; if (!e) return; const a = Math.random() * 7, s = { x: e.x + Math.cos(a) * 11, z: e.z + Math.sin(a) * 11 }; const k = Math.random(); if (k < .4) this.burst({ f: 260, d: 1.1, v: 1.6, src: s }); else if (k < .7) this.tone({ f: 170, f2: 120, type: 'triangle', vib: 3, d: 2.4, a: .5, v: .5, src: s }); else for (let i = 0; i < 3; i++) this.burst({ f: 500, type: 'bandpass', q: 3, d: .14, v: 1.5, delay: i * .32, src: s }); },
  frame(ear, st) {
    this.ear = ear; if (!this.ctx) return; const t = this.ctx.currentTime, S = (p, v) => p.setTargetAtTime(v, t, .08);
    S(this.chaseG.gain, st.chase * .16); S(this.droneG.gain, .1 + st.danger * .1);
    const a = this.place(st.scrape); S(this.scrape.g.gain, st.scrape ? 1.1 * a.g : 0); if (this.scrape.p.pan) S(this.scrape.p.pan, a.p); S(this.gaze.g.gain, st.gaze * .22);
  }
};
// 新增的聲音
Object.assign(Sound, {
  melt(src) { this.burst({ f: 500, f2: 120, type: 'bandpass', q: 5, d: 1.1, v: .8, src, a: .1 }); },
  whisper(src) { for (let i = 0; i < 6; i++) this.burst({ f: 2600 + Math.random() * 2600, type: 'bandpass', q: 5, d: .16 + Math.random() * .16, v: .5, a: .05, delay: i * .19, src }); },
  sniff(src) { for (let i = 0; i < 3; i++) this.burst({ f: 900, f2: 2400, type: 'bandpass', q: 2.5, d: .28, a: .14, v: .8, delay: i * .36, src }); },
  thud(src) { this.tone({ f: 74, f2: 38, d: .22, v: 1.4, src }); this.burst({ f: 420, d: .1, v: 1, src }); },
  boots(src) { for (let i = 0; i < 4; i++) { this.burst({ f: 260 + Math.random() * 120, d: .11, v: .8, delay: i * .025 + Math.random() * .01, src }); this.burst({ f: 2300, type: 'bandpass', d: .04, v: .22, delay: i * .025, src }); } },
  snip(src) { for (const d of [0, .11]) this.tone({ f: 3900 - d * 6000, f2: 5200, type: 'triangle', d: .07, v: .3, delay: d, src }); this.burst({ f: 6200, type: 'highpass', d: .09, v: .35, src }); },
  bronze(src, v = 1) { for (const [f, k] of [[118, .6], [271, .3], [402, .2], [655, .1]]) this.tone({ f, d: 1.3, v: k * v, src }); this.burst({ f: 700, f2: 300, type: 'bandpass', q: 6, d: .7, v: .5 * v, src, a: .08 }); },
  suona(src) { [587, 659, 784, 659, 587, 494].forEach((f, i) => this.tone({ f, f2: f * .985, type: 'sawtooth', vib: 6.5, vd: .022, d: .5, a: .06, v: .1, delay: i * .36, src })); },
  flap(src) { this.burst({ f: 360, f2: 130, d: .22, v: 1, a: .05, src }); },
  screech(src) { for (const f of [1900, 2140]) this.tone({ f, f2: f * .6, type: 'sawtooth', vib: 44, vd: .12, d: 1.1, a: .03, v: .16, src }); },
  whistle(src) { for (const [t, d] of [[0, .22], [.3, .9]]) { this.tone({ f: 2850, type: 'square', vib: 34, vd: .035, d, a: .02, v: .12, delay: t, src }); this.burst({ f: 3200, type: 'bandpass', q: 3, d, v: .25, delay: t, src }); } },
  schoolBell() { [523, 415, 466, 311, 311, 466, 523, 415].forEach((f, i) => this.tone({ f, d: 1.1, v: .12, delay: 1.1 + i * .42 + (i > 3 ? .4 : 0) })); },
  handBell(src) { for (const f of [880, 1760, 2217, 3520]) for (let i = 0; i < 5; i++) this.tone({ f, d: .7, v: .13, delay: i * .24, src }); },
  coin() { for (const [f, t] of [[2700, 0], [3500, .06], [2300, .24]]) this.tone({ f, type: 'triangle', d: .16, v: .16, delay: t }); },
  machine(src) { this.tone({ f: 48, f2: 92, type: 'sawtooth', d: 5, a: 1, v: .4, src }); for (let i = 0; i < 26; i++) this.burst({ f: 1600 + (i % 3) * 500, type: 'bandpass', q: 6, d: .05, v: .5, delay: i * .19, src }); },
  tvOn(src) { this.burst({ f: 5000, type: 'highpass', d: 2.6, v: .4, src }); this.tone({ f: 7800, d: 1.4, v: .03, src }); },
  dial(src) { for (let i = 0; i < 3; i++) this.tone({ f: 440, d: .8, v: .12, delay: i * 1.2, src }); },
  radioSong(src) { [392, 440, 523, 587, 523, 440, 392, 330, 392].forEach((f, i) => this.tone({ f, type: 'triangle', vib: 5, vd: .015, d: .7, a: .08, v: .2, delay: .4 + i * .5, src })); this.burst({ f: 1700, type: 'bandpass', d: 5, v: .14, src }); },
  poe() { for (const t of [0, .13, .34, .41]) this.burst({ f: 1300 + Math.random() * 500, type: 'bandpass', q: 5, d: .07, v: .9, delay: t }); },
  gasp() { this.burst({ f: 700, f2: 2100, type: 'bandpass', q: 1.6, d: .6, a: .2, v: .8 }); },
  slam() { this.tone({ f: 52, f2: 26, d: 2.2, v: 1.3 }); this.burst({ f: 900, f2: 60, d: 1.4, v: 1 }); for (const f of [98, 104, 147]) this.tone({ f, type: 'sawtooth', d: 2.4, v: .07 }); },
  engine(src) { this.tone({ f: 46, f2: 88, type: 'sawtooth', vib: 13, vd: .2, d: 3.4, a: .1, v: .3, src }); this.burst({ f: 300, d: 3, v: .4, src }); },
  kick(src) { this.burst({ f: 500, d: .2, v: .8, src }); this.tone({ f: 60, f2: 42, type: 'sawtooth', vib: 14, vd: .3, d: .7, v: .3, src }); },
  eat() { for (let i = 0; i < 4; i++) this.burst({ f: 1100 + Math.random() * 800, type: 'bandpass', d: .07, v: .35, delay: i * .15 }); },
  shot(src) { this.burst({ f: 3000, f2: 90, d: .7, v: 2.2, src }); },
  splash(src, v = 1) { this.burst({ f: 900, f2: 380, type: 'bandpass', q: 1.2, d: .28, a: .04, v: .55 * v, src }); this.burst({ f: 2600, type: 'bandpass', d: .16, v: .22 * v, delay: .05, src }); },
  valve(src) { for (let i = 0; i < 9; i++) this.tone({ f: 420 + (i % 3) * 60, f2: 300, type: 'sawtooth', vib: 17, vd: .06, d: .3, a: .08, v: .07, delay: i * .42, src }); },
  drain() { this.tone({ f: 96, f2: 40, type: 'sine', vib: 7, vd: .3, d: 3.6, a: .5, v: .5 }); this.burst({ f: 700, f2: 160, type: 'bandpass', d: 4, a: .6, v: .8 }); },
  bang(src) { this.burst({ f: 3600, f2: 500, d: .08, v: 1.5, src }); },
  salt() { for (let i = 0; i < 9; i++) this.burst({ f: 5200 + Math.random() * 2000, type: 'bandpass', d: .05, v: .3, delay: i * .025 }); },
  spray() { this.burst({ f: 3400, f2: 1500, type: 'bandpass', q: .6, d: 1.5, a: .05, v: 1.1 }); },
  cry(src) { for (let i = 0; i < 3; i++) this.tone({ f: 610 + Math.random() * 60, f2: 430, type: 'sawtooth', vib: 8, vd: .05, d: .55, a: .1, v: .09, delay: i * .7, src }); },
  moan(src) { for (const f of [104, 131, 156]) this.tone({ f, f2: f * .8, type: 'sawtooth', vib: 5, vd: .04, d: 1.7, a: .4, v: .12, src }); },
  buzz(src) { this.tone({ f: 120, type: 'sawtooth', d: .8, a: .02, v: .07, src }); this.burst({ f: 6400, type: 'highpass', d: .3, v: .12, src }); }
});
