// 第七版的學校怪談：人體模型、廁所裡的聲音、跑操場的人、彈琴的老師
'use strict';
Object.assign(LOOKS, {
  /* 人體模型：左半是皮，右半是肌肉，胸腔打開，心臟不見了 */
  model(u) {
    const red = lin('#7a2018'), pale = lin('#b0906e'), fat = lin('#c9a868'), sk = (x, y, z, c) => { if (x > .004) { const n = Math.sin(y * 190 + x * 60 + S.noise(x * 16, y * 6, z * 16) * 5); c.copy(red).multiplyScalar(.7 + .34 * n); if (n > .9) c.lerp(fat, .13); } else { c.copy(pale); if (x > -.004) c.copy(lin('#5a1a12')); } };
    const h = human('model', u, { bare: 1, leg: .44, tor: .5, sh: .165, arm: .3, w: .92, chest: .13, ribs: .5, skin: '#b0906e', cloth: '#777', fm: { rough: .24, vein: .5, sss: .25, wet: .5, blot: .3, bump: .0007 }, paint: (x, y, z, c, P) => { sk(x, y, z, c); if (z > .02 && S.ell(x, y, z, [.018, P.chest[1] + .03, .11], [.085, .17, .1]) < .004) c.copy(lin('#2a0806')); }, disp: (x, y, z) => { const X = x > .004 && Math.abs(y - .95) < .9 ? Math.sin(y * 95 + x * 40) * .0026 : 0, e = S.ell(x, y, z, [.018, 1.18, .12], [.075, .155, .085]); return X + (e < 0 ? Math.min(.055, -e) : 0); }, hands: { nail: .6, long: 1.05 }, head: { eye: 1.55, sock: 1.1, iris: 'live', eyeS: 1.08, open: .25, grin: 1.1, gaunt: .5, teeth: 14, mouth: .03, noLid: 1, bags: .1, color: '#b0906e', toothC: '#c9bf9a', paint: (x, y, z, c) => { if (x > .002) { const n = Math.sin((x * .7 + y) * 260 + S.noise(x * 30, y * 30, z * 30) * 4); c.copy(red).multiplyScalar(.75 + .28 * n); if (n > .93) c.lerp(fat, .13); if (y > .075) c.lerp(lin('#cfc4a4'), clamp((y - .075) * 60, 0, .9)); } } } });
    const g = new THREE.Group(), O = (geo, c, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const m = part(geo, liveMat({ color: lin(c), roughness: .18 }, u), x, y, z, sx, sy, sz); m.rotation.set(rx, 0, rz); m.castShadow = false; g.add(m); return m; }, sp = new THREE.SphereGeometry(1, 20, 14);
    for (const s of [-1, 1]) O(sp, s < 0 ? '#8a3a34' : '#93423a', s * .043 + .016, .105, .062, .034, .07, .036, 0, s * .12); O(sp, '#4f1a12', .012, .005, .07, .066, .03, .036, 0, .15); O(sp, '#5b7a3a', .036, -.012, .1, .012, .02, .012);
    for (let i = 0; i < 15; i++) { const a = i * 1.3; O(new THREE.TorusGeometry(.018, .0095, 8, 14), i % 2 ? '#b07a66' : '#a56c58', .012 + Math.sin(a) * .034, -.058 - (i % 5) * .013, .072 + Math.cos(a * 2) * .008, 1, 1, 1, a, a * 2); }
    for (let i = 0; i < 0; i++) { const t = O(new THREE.TorusGeometry(.078 - i * .003, .0058, 7, 20, 1.9), '#cfc4a4', .012, .165 - i * .03, .03, 1, .72, 1, 1.25, 0); t.rotation.z = -.4; }
    h.heart = new THREE.Group(); const hm = liveMat({ color: lin('#a01c14'), roughness: .15, emissive: lin('#3a0604'), emissiveIntensity: .4 }, u); h.heart.add(part(new THREE.SphereGeometry(.03, 18, 14), hm, 0, 0, 0, 1, 1.25, .9), part(new THREE.CylinderGeometry(.008, .01, .05, 10), hm, .008, .042, 0)); h.heart.position.set(-.005, .085, .1); h.heart.visible = false; g.add(h.heart); O(sp, '#1a0504', .012, .04, .022, .08, .165, .045); g.position.set(0, -.12, .062); h.B.chest.add(g);
    const st = part(new THREE.CylinderGeometry(.2, .22, .04, 32), liveMat({ color: lin('#1d1712'), roughness: .4 }, u), 0, .02, 0); h.base = st; h.root.add(st); return h;
  },
  /* 廁所裡的人：濕透的舊制服，上半身雪白、下半身染紅，手很長 */
  toilet(u) {
    return human('toilet', u, { leg: .5, tor: .48, sh: .15, arm: .43, nk: .15, w: .7, waist: .074, chest: .1, skin: '#a9aca6', cloth: '#b8b8ae', fm: { rough: .2, vein: 1, wet: 1, sss: .5 }, dress: { top: .96, hem: .42, waist: .09, r1: .11, r2: .24, folds: 14, fold: .11, sleeve: 1, collar: 1, inf: .02, stain: .4, dirt: '#3a0a08', torn: .05, fm: { rough: .4, wet: .8 }, paint: (x, y, z, c, P) => { const e = y - P.spine[1] - .04 + S.noise(x * 14, y * 3, z * 14) * .09 + Math.sin(x * 60) * .02; if (e < 0) c.lerp(lin('#6a0c0a'), clamp(-e * 14, 0, .96)); } }, hands: { nail: 1.7, long: 1.85, nailC: '#4a0c0a' }, head: { eye: 1.7, sock: 1.3, iris: 'pin', open: .75, gaunt: 1, teeth: 15, mouth: .032, color: '#b4b8b0', dark: '#1a0808', lip: '#6a1410' }, hair: { len: .62, n: 270, front: .5, frontLen: .5, color: '#0b0a0a', wet: 1 } });
  },
  /* 跑操場的學生：體育服、號碼布，跑了四十幾年 */
  runner(u) {
    const h = human('runner', u, { leg: .5, tor: .47, sh: .158, arm: .32, nk: .11, w: .78, waist: .078, chest: .112, skin: '#8a7a6a', cloth: '#b9b5a4', trousers: '#1d2c46', shoes: '#8d897a', fm: { rough: .3, vein: .9, wet: .9, sss: .5 }, dress: { top: .95, hem: .86, waist: .08, r1: .118, r2: .165, folds: 9, fold: .05, sleeve: .5, collar: 0, inf: .02, stain: .8, dirt: '#4a3826', paint: (x, y, z, c, P) => { const b = Math.abs(y - P.neck[1] + .02); if (b < .018) c.copy(lin('#1f2f4a')); } }, hands: { nail: .7, long: 1.1 }, head: { eye: 1.6, sock: 1.1, iris: 'live', open: 1.25, gaunt: 1.15, teeth: 13, mouth: .032, brow: .8, color: '#8f7d6c', lip: '#4a2420', dark: '#2a1410' } });
    hairCap(h, 'runner', u, '#12100e', { fringe: .004 }); const bib = part(new THREE.PlaneGeometry(.17, .13), liveMat({ map: Tex.text([['45', 92, 66, 34]], 170, 130, '#c9c4b0', '#1a1816'), side: 2, roughness: .9 }, u), 0, .0, .152); bib.rotation.x = -.1; bib.castShadow = false; h.B.chest.add(bib); return h;
  },
  /* 彈琴的老師：墨綠旗袍、髮髻，眼睛被縫起來，手指很長 */
  pianist(u) {
    const st = (x, y, z, c) => { const X = Math.abs(x); if (z > .04 && Math.abs(y - .012) < .003 && Math.abs(X - .031) < .017) c.copy(lin('#180a0a')); if (z > .04 && Math.abs(y - .012) < .011 && Math.abs(X - .031) < .017 && Math.sin(X * 1500) > .45) c.copy(lin('#180a0a')); };
    const h = human('pianist', u, { leg: .47, tor: .49, sh: .148, arm: .3, nk: .14, w: .76, waist: .076, bust: .85, skin: '#a3988a', cloth: '#1d3a2e', fm: { rough: .4, vein: .7, sss: .5 }, dress: { top: .99, hem: .3, waist: .09, r1: .108, r2: .15, folds: 5, fold: .03, sleeve: .5, collar: 1, inf: .014, wr: .003, stain: .25, dirt: '#0e1a14', fm: { rough: .4, bump: .0006 }, paint: (x, y, z, c, P) => { const f = Math.sin(x * 46 + S.noise(x * 7, y * 7, z * 7) * 5) * Math.sin(y * 38); if (f > .72) c.lerp(lin('#8a7a3a'), .22); if (z > 0 && y > P.chest[1] && Math.abs(x + (P.neck[1] - y) * .6 - .01) < .006) c.copy(lin('#a08a3a')); if (y < P.hip[1] - .1 && Math.abs(x) > .11) c.multiplyScalar(.4); } }, hands: { nail: 1.1, long: 2.1, nailC: '#5a1414' }, head: { blind: 1, sock: .4, gaunt: .35, mouth: .026, color: '#aa9e90', lip: '#7a1a18', dark: '#5a4640', nose: .8, paint: st } });
    hairCap(h, 'pianist', u, '#141010', { part: 1, fringe: -.004 }); const m = liveMat({ color: lin('#1a1514'), roughness: .5 }, u), G = h.heads[0]; const b = part(S.get('bun', () => { const g = new THREE.TorusKnotGeometry(.026, .017, 90, 12, 2, 3); return g; }), m, 0, .055, -.125); G.add(b); const pin = part(new THREE.CylinderGeometry(.0024, .0024, .17, 8), liveMat({ color: lin('#a08a3a'), metalness: .8, roughness: .25 }, u), 0, .06, -.128); pin.rotation.z = 1.2; G.add(pin); return h;
  }
});
SPIRIT.push('toilet', 'runner', 'pianist');
const roomOf = (w, p) => w.roomAt[Math.floor(p.z / T) * W + Math.floor(p.x / T)];

/* ───────── 人體模型：聽得到喘氣時的心跳。把心臟還給牠就不再動 ───────── */
class Model extends Walker {
  build() { this.use('model'); this.stepV = .7; this.state = 'stand'; this.t = 0; this.bT = 0; this.ok = this.g.folk && this.g.folk.model === 2; this.h.heart.visible = !!this.ok; }
  focus() { if (this.ok) return { t: tr('人體模型，胸口有心跳', 'The anatomy model. Its chest is beating'), use: () => this.g.say(tr('牠把一隻手放在胸口，沒有再動。', 'It rests one hand on its chest and does not move again.'), 4) }; return this.g.inv.heart ? { t: tr('把心臟放回去', 'Put the heart back'), use: () => this.mend() } : this.state === 'stand' ? { t: tr('看看人體模型', 'Look at the anatomy model'), use: () => { this.g.markDex('model', 1); this.g.say(tr('胸腔是空的。底座刻著：心臟遺失，請歸還。', 'The chest is empty. The base is engraved: heart missing, please return.'), 5); } } : null; }
  mend() { const g = this.g; g.inv.heart--; this.ok = true; g.folk.model = 2; this.state = 'stand'; this.mad = false; this.h.heart.visible = true; Sound.heart(1); Sound.chime(); g.markDex('model', 2); g.say(tr('塑膠心臟「喀」一聲卡進去，開始跳。牠握住你的手，放了一張平安符。', 'The plastic heart clicks into place and begins to beat. It takes your hand and leaves an amulet in it.'), 6); g.inv.amulet++; }
  update(dt) {
    const g = this.g, p = g.p, d = this.distTo(p); this.moving = false; let sp = 3.7 * g.diff.speed; const loud = !(g.fx.calm > 0) && !p.hidden && (p.stam < .6 || g.air < .35);
    if (this.ok) { this.pose(dt, sp); return; } if (d < 9 && g.canSee(this, 1.4)) this.meet(tr('生物教室的人體模型。牠聽得到心跳，不要跑到喘。', 'The anatomy model from the biology room. It can hear a heartbeat. Do not run yourself out of breath.'), 6);
    if (loud && d < 22) { if (this.state !== 'chase') { this.state = 'chase'; Sound.crack(this); if (d < 12) Sound.sting(); } this.t = 3.5; this.last = { x: p.x, z: p.z }; }
    if (this.state === 'chase') { this.t -= dt; if ((this.bT -= dt) < 0) { this.bT = .55; Sound.heart(clamp(1.3 - d / 18, .1, 1)); } const r = this.go(this.last.x, this.last.z, sp, dt, 1); this.touch(.9); if (this.t < 0 || (r !== 'move' && r !== 'door' && !loud)) { this.state = 'stand'; Sound.crack(this); } } this.pose(dt, sp);
  }
  pose(dt, sp) { const ch = this.state === 'chase' || this.g.killer === this; this.gait(dt, sp, 2.1); this.h.base.visible = !ch; const k = Math.min(1, dt * 9); this.armsTo(this.ok ? -.1 : ch ? -1.35 : -.12, this.ok ? .05 : .1, this.ok ? -1.9 : -.25, k, ch ? .25 : 0); this.neck.rotation.set(0, ch ? 0 : clamp(wrapA(Math.atan2(this.g.p.x - this.x, this.g.p.z - this.z) - this.dir), -1.1, 1.1) * (this.distTo(this.g.p) < 10 ? 1 : 0), ch ? Math.sin(this.g.time * 21) * .14 : 0); if (this.ok) this.h.heart.scale.setScalar(1 + Math.max(0, Math.sin(this.g.time * 7)) * .12); this.sync(dt); if (!ch) this.root.position.y = .04; }
}

/* ───────── 廁所裡的聲音：要紅色還是白色 ───────── */
class Toilet extends Asker {
  build() { this.use('toilet'); this.stepV = .4; this.cool = 3; this.leave = 0; this.fixed = true; this.root.visible = false; }
  spawnFar() { const w = this.w, c = w.rooms.filter(q => q.zone === this.zone && q.type === 'wc'); this.room = this.room || pick(c); this.mad = false; this.leave = 0; if (this.room) { const t = this.room.tiles.filter(([i, j]) => !w.block[j * W + i] && DIRS.some(([a, b]) => w.at(i + a, j + b) === WALL)), s = pick(t.length ? t : this.room.tiles); this.x = (s[0] + .5) * T; this.z = (s[1] + .5) * T; } this.root.visible = false; this.sync(0); }
  update(dt) {
    const g = this.g, p = g.p, w = this.w; this.moving = false; if (!this.room) return; if (this.mad) { this.root.visible = true; this.approach(dt, 1, 0); if (!this.mad) { this.cool = 40; this.spawnFar(); } this.animate(dt); return; }
    this.cool -= dt; const q = w.rooms[roomOf(w, p)], inn = q && q.type === 'wc' && q.zone === this.zone && !p.hidden;
    if (this.leave > 0) { this.leave -= dt; if (!inn) { this.leave = 0; this.cool = 70; g.markDex('toilet', 2); g.say(tr('背後的門自己關上了。裡面傳來沖水聲。', 'The door swings shut behind you. Inside, something flushes.'), 4); Sound.splash(this); } else if (this.leave <= 0) this.show(tr('「你還沒回答。」', '"You did not answer."')); }
    else if (inn && this.cool < 0) { if (q !== this.room) { this.room = q; this.spawnFar(); } this.cool = 5; this.met = true; g.markDex('toilet', 1); Sound.whisper(this); const o = [[tr('紅色', 'Red'), 0], [tr('白色', 'White'), 1], [tr('不回答，趕快離開', 'Say nothing and get out'), 2]]; if (g.inv.tissue) o.push([tr('我自己有帶', 'I brought my own'), 3]);
      g.ask(tr('最裡面那一間有人小聲問：「要紅色衛生紙，還是白色衛生紙？」', 'From the last stall, a whisper: "Red paper, or white paper?"'), o, 9, v => {
        if (v === 0) this.show(tr('「那就給你紅色的。」門底下伸出一隻很長的手。', '"Red it is." A very long hand reaches out from under the door.'));
        else if (v === 1) { p.stam = 0; p.tired = true; g.fx.crash = 14; g.blackout(7); Sound.scream(this); g.markDex('toilet', 2); this.cool = 70; g.say(tr('你的臉一下子白了，腿沒有力氣，燈也滅了。', 'The blood leaves your face. Your legs go weak, and the lights go out.'), 5); }
        else if (v === 3) { g.inv.tissue--; g.markDex('toilet', 2); this.cool = 9999; g.gain('coin', 3); g.say(tr('隔間裡安靜了很久。「……終於有人帶了。」門縫底下推出三枚硬幣。', 'A long silence. "...Someone finally brought some." Three coins slide out under the door.'), 6); }
        else { this.leave = 6; g.say(tr('不要回頭，六秒內離開廁所。', 'Do not look back. Leave the restroom within six seconds.'), 4); } }); }
    this.sync(dt);
  }
  show(t) { const p = this.g.p; this.root.visible = true; this.g.say(t, 4); this.g.markDex('toilet', 2); if (this.distTo(p) < 2.2) { const c = this.room.tiles.map(([i, j]) => ({ x: (i + .5) * T, z: (j + .5) * T, b: this.w.block[j * W + i] })).filter(q => !q.b).sort((a, b) => this.distTo.call(b, p) - this.distTo.call(a, p))[0]; if (c) { this.x = c.x; this.z = c.z; } } this.rageUp(); this.madT = 9; }
  animate(dt) { this.gait(dt, 5, 2); const t = this.g.time, k = Math.min(1, dt * 6); this.torso.rotation.x = .5; this.neck.rotation.set(-.45, 0, .5 + Math.sin(t * 24) * .12); this.armsTo(-1.7, .2, -.3, k, .3); this.sync(dt); }
}

/* ───────── 跑操場的人：你跑他就追，你停他就過去 ───────── */
class Runner extends Walker {
  build() { this.use('runner'); this.stepV = .8; this.state = 'lap'; this.run = 0; this.cool = 12; this.goal = null; }
  spawnFar(f) { super.spawnFar(f); this.state = 'lap'; this.run = 0; this.cool = 12; }
  update(dt) {
    const g = this.g, p = g.p, S0 = g.diff.speed, fast = p.speed > 3.4 && !p.hidden; this.moving = false; let sp = 4.4 * S0; this.cool -= dt; const d = this.distTo(p);
    if (d < 13 && g.canSee(this, 1.4) && !this.met) { this.meet(tr('有人在跑操場。不要跟他一起跑。他追上來的時候，停下來。', 'Someone is running laps. Do not run with him. When he comes up behind you, stop.'), 6); }
    if (this.state === 'lap') { this.run = Math.max(0, this.run + (fast ? dt : -dt)); if (this.run > 2.6 && this.cool < 0 && g.exitT == null && !this.done) this.race(); else { this.waitT = 0; this.wander(sp, dt, 1); } }
    else { sp = 5.7 * S0; this.t -= dt; if (fast) this.still = 0; else this.still += dt; if (this.still > .35) { this.state = 'lap'; this.cool = 26; this.run = 0; g.markDex('runner', 2); this.goal = this.randomGoal(18, p); g.say(tr('你停下來。他從你旁邊跑過去，沒有回頭：「……還有一圈。」', 'You stop. He runs past without looking back: "...One more lap."'), 5); } else { this.go(p.x, p.z, sp, dt, .6); if (p.speed > 3 && this.distTo(p) < .95 && this.w.los(this.x, this.z, p.x, p.z, 9)) { this.kill(); return; } if (this.t < 0 || p.hidden) { this.state = 'lap'; this.cool = 22; this.run = 0; } } }
    this.animate(dt, sp);
  }
  race() {
    const g = this.g, p = g.p; let s = null; for (const r of [8.5, 7, 5.6]) for (const b of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2]) { const x = p.x + Math.sin(p.yaw + b) * r, z = p.z + Math.cos(p.yaw + b) * r; if (!s && !this.w.solidAt(x, z, .35) && this.w.los(p.x, p.z, x, z)) s = { x, z }; } if (!s) { this.run = 1.5; return; }
    this.x = s.x; this.z = s.z; this.dir = Math.atan2(p.x - s.x, p.z - s.z); this.state = 'race'; this.t = 11; this.still = 0; this.met = true; g.markDex('runner', 1); Sound.gasp(this); Sound.sting(); g.say(tr('背後有人跟著你跑，越來越近。', 'Someone is running behind you, and getting closer.'), 4);
    if (g.inv.baton) g.ask(tr('他伸出一隻手，像在等什麼。', 'He holds out one hand, as if waiting for something.'), [[tr('把接力棒交給他', 'Pass him the baton'), 1], [tr('繼續跑', 'Keep running'), 0]], 6, v => { if (v !== 1) return; g.inv.baton--; this.done = true; this.state = 'lap'; this.cool = 9999; g.markDex('runner', 2); const q = g.farRoom(p); this.goal = { x: q.x, z: q.z }; g.lure(q.x, q.z, 90); g.p.stam = 1; g.fx.boost = Math.max(g.fx.boost, 20); g.say(tr('他握住棒子，笑了，用盡全力往前衝。校園裡其他東西都跟著追了過去。', 'He grips the baton, smiles, and sprints with everything he has. Everything else on the campus goes after him.'), 7); });
  }
  animate(dt, sp) { this.gait(dt, sp, 1.75); const k = Math.min(1, dt * 8), R = this.state === 'race'; this.torso.rotation.x = R ? .28 : .16; this.neck.rotation.set(R ? -.3 : -.05, 0, Math.sin(this.ph) * .1); for (const { a, f, s } of this.arms) { a.rotation.x = lerp(a.rotation.x, Math.sin(this.ph + (s > 0 ? 0 : 3.14)) * .95 * this.amp, k); a.rotation.z = s * .1; f.rotation.x = -1.5; } this.sync(dt); }
}

/* ───────── 彈琴的老師：她彈的時候不要動 ───────── */
class Pianist extends Asker {
  build() { this.use('pianist'); this.stepV = .5; this.fixed = true; this.play = 0; this.rest = 3; this.miss = 0; this.bad = 0; this.nT = 0; this.nI = 0; const m = this.mat({ color: lin('#17110d'), roughness: .3 }); this.stool = new THREE.Group(); this.stool.add(part(softBox(.5, .07, .34), m, 0, .47, 0)); for (const x of [-.2, .2]) for (const z of [-.12, .12]) this.stool.add(part(new THREE.CylinderGeometry(.02, .016, .45, 8), m, x, .23, z)); this.w.group.add(this.stool); this.gone = false; }
  remove() { super.remove(); this.w.group.remove(this.stool); disposeTree(this.stool); }
  spawnFar() { const q = this.w.piano; this.mad = false; this.rest = 5; this.play = 0; if (!q || (this.w.uses.some(u => u.kind === 'piano' && this.g.used && this.g.used.has(u.id)))) { this.gone = true; this.x = this.z = -99; this.stool.visible = false; this.sync(0); return; } this.x = q.x; this.z = q.z; this.dir = q.a; this.stool.position.set(q.x, 0, q.z); this.stool.rotation.y = q.a; this.sit(1); this.sync(0); }
  sit(k) { this.legs.forEach(({ a, f }) => { a.rotation.x = -1.45 * k; f.rotation.x = 1.4 * k; }); this.body.position.y = -.42 * k; }
  finale() { this.end = 9; this.play = 9; this.nT = 0; Sound.chime(); this.g.markDex('pianist', 2); this.g.say(tr('她摸到譜上的字，手抖了一下，然後從頭彈到尾。隔壁教室有很多人在小聲地唱。', 'Her fingers find the notes on the page. They tremble once. Then she plays it from beginning to end. Next door, many voices are singing quietly.'), 9); }
  update(dt) {
    const g = this.g, p = g.p, w = this.w; if (this.gone) return; this.moving = false;
    if (this.mad) { this.approach(dt, 1.4, 0); if (!this.mad) this.spawnFar(); this.animate(dt); return; }
    const near = this.distTo(p) < 11 && (roomOf(w, p) === roomOf(w, this) || w.los(p.x, p.z, this.x, this.z)) && !p.hidden;
    if (this.end) { this.end -= dt; this.notes(dt); if (this.end <= 0) { this.gone = true; this.x = this.z = -99; this.stool.visible = false; g.gain('amulet'); g.say(tr('琴蓋自己闔上了。譜架上留著一張平安符，寫著：下課。', 'The lid closes by itself. An amulet is left on the stand. It says: class dismissed.'), 7); } this.animate(dt); return; }
    if (this.play > 0) {
      this.play -= dt; this.notes(dt); if (near) { this.heard = true; if (p.speed > .4) this.miss += dt * g.diff.gaze; if (this.miss > .55) { this.miss = 0; this.bad++; Sound.tone({ f: 98, d: 1, v: .4, type: 'sawtooth', src: this }); Sound.tone({ f: 104, d: 1, v: .4, type: 'sawtooth', src: this }); if (this.bad >= 3) { g.say(tr('琴蓋重重闔上。「上課不要走動。」', 'The lid slams. "No walking about in my class."'), 4); Sound.slam(); this.bad = 0; this.rageUp(); this.madT = 12; return; } g.say(this.bad === 1 ? tr('她彈錯了一個音，停了一下。站好，聽她彈完。', 'She hits a wrong note and pauses. Stand still until she finishes.') : tr('又錯了一個音。她把頭轉向你。', 'Another wrong note. Her head turns toward you.'), 4); } }
      if (this.play <= 0) { this.rest = 9; if (near && this.heard && this.bad < 2) { g.markDex('pianist', 2); this.rest = 55; this.bad = 0; g.fx.calm = 20; p.stam = 1; g.say(tr('她彈完了，微微點頭。你覺得沒那麼怕了。', 'She finishes and gives a small nod. You feel a little less afraid.'), 5); } this.heard = false; }
    } else { this.rest -= dt; if (near && this.rest < 0) { this.play = 8; this.nT = 0; this.miss = -.6; if (!this.met) { this.met = true; g.markDex('pianist', 1); g.say(tr('音樂教室沒有開燈，但是有人在彈琴。她彈的時候，不要走動。', 'The music room is dark, but someone is playing the piano. While she plays, do not move.'), 6); } } }
    this.animate(dt);
  }
  notes(dt) { if ((this.nT -= dt) > 0) return; const L = [392, 440, 523, 587, 523, 440, 392, 330, 294, 330, 392, 440, 392, 330, 294, 262]; const f = L[this.nI++ % L.length]; this.nT = this.nI % 4 === 0 ? .8 : .42; Sound.tone({ f, d: 1.5, v: .2, type: 'triangle', src: this }); if (this.nI % 4 === 1) Sound.tone({ f: f / 2, d: 1.8, v: .12, type: 'sine', src: this }); }
  animate(dt) { const t = this.g.time, k = Math.min(1, dt * 7); if (this.mad) { this.gait(dt, 5, 2.2); this.torso.rotation.x = .2; this.neck.rotation.set(-.1, 0, .45); this.armsTo(-1.6, .12, -.2, k, .1); } else { this.sit(1); this.torso.rotation.x = .06 + Math.sin(t * 1.5) * .03; this.neck.rotation.set(.12, this.bad > 1 ? 1.1 : 0, Math.sin(t * .9) * .08); this.arms.forEach(({ a, f, s }) => { a.rotation.x = -.55 + (this.play > 0 ? Math.sin(t * 5 + s) * .07 : 0); a.rotation.z = -s * .02; f.rotation.x = -.95 - (this.play > 0 ? Math.max(0, Math.sin(t * 7 + s * 2)) * .16 : 0); }); } this.sync(dt); }
}
