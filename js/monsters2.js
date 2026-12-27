// 怪物（二）：第四版新增的鬼與失敗實驗體
'use strict';
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ───────── 孫中山畫像：睜眼時要行三鞠躬 ───────── */
class Portrait extends Mob {
  build() { this.name = 'portrait'; this.fixed = true; this.headY = 1.95; this.strikes = 0; this.wake = 0; this.pics = this.w.pics.filter(q => q.zone === this.zone).map(q => { const u = { value: new THREE.Color() }, h = LOOKS.portrait(u); this.w.ambient(q.fx, q.fz, u.value); u.value.addScalar(.02); h.root.position.set(q.x, 0, q.z); h.root.rotation.y = q.a; this.root.add(h.root); return { q, h, cool: 0 }; }); if (!this.pics.length) { const h = LOOKS.portrait(this.uB); this.pics.push({ q: { x: -99, z: -99, fx: -99, fz: -99, a: 0 }, h, cool: 0 }); this.root.add(h.root); } this.pick(this.pics[0]); }
  pick(c) { this.cur = c; this.h = c.h; this.head = c.h.B.head; this.x = c.q.x; this.z = c.q.z; }
  spawnFar() { this.wake = 0; }
  update(dt) {
    const g = this.g, p = g.p; for (const c of this.pics) c.cool -= dt;
    if (this.wake > 0) { // 醒著：數鞠躬
      this.wake -= dt; if (p.crouch && !this.was) { this.bow++; Sound.click(); if (this.bow < 3) g.say(tr(`${this.bow === 1 ? '一' : '再'}鞠躬。`, this.bow === 1 ? 'First bow.' : 'Second bow.'), 2); } this.was = p.crouch;
      if (this.bow >= 3) { this.wake = 0; this.cur.cool = 90; Sound.chime(); if (!this.gave) { this.gave = 1; p.batt = Math.min(1, p.batt + .2); g.say(tr('三鞠躬。畫像閉上眼睛，手電筒亮了一點。', 'Third bow. The portrait closes its eyes, and your flashlight burns a little brighter.'), 4); } else g.say(tr('三鞠躬。畫像閉上了眼睛。', 'Third bow. The portrait closes its eyes.'), 3); }
      else if (this.wake <= 0) { this.strikes++; this.cur.cool = 45; if (this.strikes >= 3) { this.kill(); return; } Sound.siren(this); Sound.sting(); g.blackout(4); g.lure(p.x, p.z, 45); g.say(this.strikes === 1 ? tr('「不敬。」警報響了，它們都聽見了。', '"Disrespect." An alarm sounds. They all heard it.') : tr('「不敬。」畫布鼓了起來，有張臉在後面推。', '"Disrespect." The canvas bulges. A face is pushing from behind it.'), 5); }
    } else for (const c of this.pics) { if (c.cool > 0 || p.hidden) continue; const d = Math.hypot(c.q.fx - p.x, c.q.fz - p.z); if (d > 5.2 || !this.w.los(p.x, p.z, c.q.fx, c.q.fz)) continue; this.pick(c); if (!g.canSee(this, 1.95)) continue; this.met = true; this.wake = 13 / g.diff.gaze; this.bow = 0; this.was = p.crouch; Sound.bronze(this, .6); g.say(isTouch ? tr('國父遺像睜開了眼睛。行三鞠躬禮：按「蹲」三次。', 'The portrait opens its eyes. Bow three times: tap Crouch three times.') : tr('國父遺像睜開了眼睛。行三鞠躬禮：蹲下三次。', 'The portrait opens its eyes. Bow three times: crouch three times.'), 6); break; }
    this.sync(dt);
  }
  face2(r) { this.h.heads[0].visible = !r; this.h.heads[1].visible = !!r; }
  sync() {
    const g = this.g, p = g.p; for (const c of this.pics) { const on = c === this.cur && this.wake > 0; for (const l of c.h.lids) l.visible = !on; const a = clamp(wrapA(Math.atan2(p.x - c.q.x, p.z - c.q.z) - c.q.a), -1.2, 1.2); for (const [m, x] of c.h.pup) { m.visible = on; m.position.x = x + a * .011; } }
    if (g.killer === this && g.state === 'dying') { const r = this.h.root; r.position.set(this.x, -.3, this.z); r.rotation.y = this.dir; this.w.ambient(this.x, this.z, this.uB.value); }
  }
}

/* ───────── 地基主：不會殺人，拜了會幫忙，一直翻他的東西會生氣 ───────── */
class Landlord extends Walker {
  build() { this.use('landlord'); this.fixed = true; this.stepV = 0; this.state = 'stand'; this.t = 60; this.focusY = .9; }
  spawnFar() { const p = this.g.p, c = this.w.rooms.filter(r => r.zone === this.zone && !r.lvl && r !== this.w.start && Math.hypot((r.tiles[0][0] + .5) * T - p.x, (r.tiles[0][1] + .5) * T - p.z) > 6), q = pick(c); const t = q && pick(q.tiles.filter(([i, j]) => !this.w.block[j * W + i])); if (t) { this.x = (t[0] + .5) * T; this.z = (t[1] + .5) * T; } else super.spawnFar(8); this.sync(0); }
  focus() { const V = this.g.inv, f = V.bento ? 'bento' : V.zongzi ? 'zongzi' : V.cake ? 'cake' : ''; return { t: f ? tr(`拿${iname(f)}拜地基主`, `Offer the ${iname(f).toLowerCase()}`) : tr('跟老人家說打擾了', 'Apologise for the intrusion'), use: () => this.offer(f) }; }
  offer(f) { const g = this.g; if (!f) { g.say(tr('他摸了摸肚子，看著你空空的手。', 'He pats his stomach and looks at your empty hands.'), 4); return; } g.inv[f]--; g.rude = 0; Sound.chime(); g.markDex('landlord', 2); if (!this.gave) { this.gave = 1; g.inv.amulet++; g.say(tr('他吃完，把一張平安符放在桌上：「', 'He eats, and leaves an amulet on the table: "') + g.hint(1) + tr('」', '"'), 8); } else { g.p.batt = Math.min(1, g.p.batt + .4); g.say(tr('他點點頭，往你手電筒裡塞了一顆電池。', 'He nods and slips a battery into your flashlight.'), 5); } this.t = 1.5; }
  update(dt) {
    const g = this.g, p = g.p, d = this.distTo(p); this.moving = false; this.t -= dt; if (d < 7 && g.canSee(this, 1)) { this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 3); if (!this.met) { this.met = true; g.say(tr('一個矮小的老人家看著你，像在看闖進他家的人。', 'A tiny old man looks at you the way you look at someone who has walked into your house.'), 5); } }
    if (g.rude >= 7) { g.rude = 2; Sound.sting(); g.blackout(9); for (const D of this.w.doors) if (!D.gate && D.inner == null && zoneOf(D.j) === this.zone && D.open) g.setDoor(D, false); g.lure(p.x, p.z, 30); g.markDex('landlord', 1); g.say(tr('整層樓的門一起關上，燈滅了。老人的聲音：「翻夠了沒？」', 'Every door on the floor slams and the lights die. An old man\'s voice: "Finished going through my things?"'), 6); }
    if (this.t < 0 && !(d < 12 && g.canSee(this, 1))) { this.t = 60; this.spawnFar(); } this.gait(dt, 0, 1); this.neck.rotation.x = .1; this.armsTo(-.35, .02, -.9, .1); this.sync(dt);
  }
}

/* ───────── 拼接體：很慢、很大，門擋不住它 ───────── */
class Stitch extends Walker {
  build() { this.use('stitch'); this.stepV = 1.3; this.state = 'roam'; this.dieR = .95; this.mT = 3; this.heat = 0; }
  hear(x, z, l) { if (l > 13 && this.state === 'roam' && Math.hypot(x - this.x, z - this.z) < l * 1.1) { this.goal = { x, z }; this.waitT = 0; } }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 14; let sp = 1.5 * S; this.moving = false;
    if (see) { if (this.state !== 'chase') { this.state = 'chase'; Sound.moan(this); if (d < 11) Sound.sting(); } this.meet(tr('好幾個人縫成的一個。它很慢，但是門擋不住它。跑。', 'Several people sewn into one. It is slow, but no door will hold it. Run.')); this.heat = 6; this.last = { x: p.x, z: p.z }; }
    if (this.state === 'chase') { sp = 3.35 * S; this.heat -= dt; const r = this.go(this.last.x, this.last.z, sp, dt, .45); if (r === 'door' && !this.hit) { this.hit = 1; Sound.thud(this); g.noise(this.x, this.z, 10); } if (r === 'move') this.hit = 0; if (this.heat < 0 || ((r === 'there' || r === 'no') && !see)) { this.state = 'roam'; this.goal = null; } } else this.wander(sp, dt, .9);
    this.touch(1.15); this.mT -= dt; if (this.mT < 0) { this.mT = this.state === 'chase' ? 2.4 : 6; Sound.moan(this); } this.animate(dt, sp);
  }
  footfall() { Sound.thud(this); const d = this.distTo(this.g.p); if (d < 7) this.g.shake = Math.max(this.g.shake, .16); }
  animate(dt, sp = 1) { this.gait(dt, sp, 1.5); const ch = this.state === 'chase', t = this.g.time, k = Math.min(1, dt * 5); this.torso.rotation.set(.22 + (ch ? .15 : 0), Math.sin(this.ph) * .08, Math.sin(this.ph) * .07); this.neck.rotation.set(-.1, Math.sin(t * .7) * .4, Math.sin(t * 1.3) * .15); this.armsTo(ch ? -1.2 : -.25, .22, -.4, k, .3); this.h.more.forEach((q, i) => { q.rotation.y = Math.sin(t * (1.1 + i * .6) + i * 2) * .5; }); this.h.extra.forEach(({ g: q, s }, i) => { q.rotation.set(Math.sin(t * 2 + i * 2) * .25 - (ch ? .6 : 0), 0, s * Math.sin(t * 1.4 + i) * .2); }); this.sync(dt); }
}

/* ───────── 皮囊：倒掛在天花板，蹲著從底下過去 ───────── */
class Skin extends Walker {
  build() { this.use('skin'); this.fixed = true; this.state = 'hang'; this.t = 40; this.headY = 1.35; this.h.arms.forEach(({ a, f, s }) => { a.rotation.set(-2.85, 0, s * .3); f.rotation.x = -.15; }); this.drop = 0; }
  spawnFar(f) { const w = this.w, J = zoneTop(this.zone), p = this.g.p, c = []; for (let j = J + 1; j < J + ZI - 1; j++) for (let i = 1; i < W - 1; i++) { if (w.at(i, j) !== HALL || w.block[j * W + i]) continue; const h = w.at(i - 1, j) === HALL && w.at(i + 1, j) === HALL && w.at(i, j - 1) === WALL && w.at(i, j + 1) === WALL, v = w.at(i, j - 1) === HALL && w.at(i, j + 1) === HALL && w.at(i - 1, j) === WALL && w.at(i + 1, j) === WALL; if (!h && !v) continue; const x = (i + .5) * T, z = (j + .5) * T, d = Math.hypot(x - p.x, z - p.z); if (d > f && !w.los(p.x, p.z, x, z) && !this.g.mobs.some(m => m.name === 'skin' && m !== this && Math.hypot(m.x - x, m.z - z) < 9)) c.push({ x, z, a: h ? Math.PI / 2 : 0 }); } const q = pick(c); if (q) { this.x = q.x; this.z = q.z; this.dir = q.a; } this.sync(0); }
  update(dt) {
    const g = this.g, p = g.p, d = this.distTo(p), near = d < 3 && !p.hidden; this.t -= dt; if (d < 9 && g.canSee(this, 1.4)) this.meet(tr('天花板上掛著一張人皮，手在找東西。蹲下，從它底下過去。', 'A human skin hangs from the ceiling, its hands feeling around. Crouch and pass beneath it.'), 6);
    this.drop = lerp(this.drop, near && !p.crouch ? 1 : 0, Math.min(1, dt * 3)); if (near && !p.crouch && !this.rat) { this.rat = 1; Sound.crack(this); } if (d > 4) this.rat = 0; if (d < .95 && !p.hidden && !p.crouch) { this.kill(); return; }
    if (this.t < 0 && d > 12 && !g.canSee(this, 1.4)) { this.t = 40 + Math.random() * 20; this.spawnFar(9); } const t = g.time; this.h.flip.rotation.z = Math.PI + Math.sin(t * .9 + this.x) * .07; this.h.flip.position.y = H + .02 - this.drop * .16; this.h.arms.forEach(({ a, f, s }) => { a.rotation.set(-2.85 + Math.sin(t * 1.7 + s) * .16, 0, s * (.3 - this.drop * .15) + Math.sin(t * 1.1 + s * 2) * .1); f.rotation.x = -.15 - this.drop * .5 * Math.abs(Math.sin(t * 6 + s)); }); this.neck.rotation.z = Math.sin(t * 1.3) * .2; this.sync(dt);
  }
  sync(dt) { super.sync(dt); if (this.g.killer === this && this.g.state === 'dying') this.h.flip.position.y = H + .28; }
}

/* ───────── 嬰群：怕光，光一移開就撲上來 ───────── */
class Brood extends Mob {
  build() { this.name = 'brood'; this.headY = .4; this.state = 'roam'; this.kids = []; for (let i = 0; i < 6; i++) { const h = LOOKS.brood(this.uB); this.root.add(h.root); this.kids.push({ h, x: 0, z: 0, a: i * 1.05, r: i ? .45 + (i % 2) * .3 : 0, d: 0, ph: i * 1.7 }); } this.h = this.kids[0].h; this.head = this.h.B.head; this.cT = 2; this.fl = 0; }
  spawnFar(f) { super.spawnFar(f); for (const c of this.kids) { c.x = this.x; c.z = this.z; } }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 13, lit = g.lightAt(this); let sp = 1.7 * S; this.moving = false; this.fl -= dt;
    if (d < 11 && g.canSee(this, .4) && !this.met) { this.met = true; Sound.sting(); g.say(tr('地上全是。牠們怕光，手電筒對著牠們，不要移開。', 'The floor is covered in them. They hate light. Keep your flashlight on them.'), 6); }
    if (lit) { if (this.fl < 0) Sound.cry(this); this.fl = 1.6; if (this.state !== 'flee') { this.state = 'flee'; this.goal = this.randomGoal(Math.min(14, d + 6), p); } }
    if (this.state === 'flee') { sp = 3 * S; if (this.goal) this.go(this.goal.x, this.goal.z, d < 2 ? sp * .5 : sp, dt, 2); if (this.fl < 0) { this.state = 'roam'; this.goal = null; } }
    else if (see) { this.state = 'chase'; sp = 3.5 * S; this.go(p.x, p.z, sp, dt, 2.5); this.last = { x: p.x, z: p.z }; this.heat = 4; if (d < .85) { this.kill(); return; } }
    else if (this.state === 'chase') { this.heat -= dt; sp = 3 * S; const r = this.go(this.last.x, this.last.z, sp, dt, 2.5); if (this.heat < 0 || r === 'there' || r === 'no') { this.state = 'roam'; this.goal = null; } } else this.wander(sp, dt, 3);
    this.cT -= dt; if (this.cT < 0) { this.cT = this.state === 'chase' ? 1.6 : 5 + Math.random() * 3; Sound.cry(this); } this.sync(dt);
  }
  sync(dt) {
    this.root.position.set(0, 0, 0); this.root.rotation.y = 0; this.w.ambient(this.x, this.z, this.uB.value); const dying = this.g.killer === this && this.g.state === 'dying'; for (const c of this.kids) { const a = c.a + this.dir, tx = this.x + Math.cos(a) * c.r, tz = this.z + Math.sin(a) * c.r, k = Math.min(1, dt * 5), ox = c.x, oz = c.z; if (dying && c !== this.kids[0]) continue; if (dying) { c.x = this.x; c.z = this.z; c.d = this.dir; c.ph = 0; broodPose(c.h, 0); c.h.root.position.set(c.x, .95, c.z); c.h.root.rotation.y = c.d; continue; } c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; const v = Math.hypot(c.x - ox, c.z - oz); if (v > .003) c.d += wrapA(Math.atan2(c.x - ox, c.z - oz) - c.d) * .3; c.ph += v * 13; c.h.root.position.set(c.x, 0, c.z); broodPose(c.h, c.ph); c.h.root.position.x = c.x; c.h.root.position.z = c.z; c.h.root.rotation.y = c.d; }
  }
}

/* ───────── 仿生體：你動它才動。蹲著走，它學不會 ───────── */
class Mimic extends Walker {
  dieScene() { this.h.slit.visible = true; this.h.slit.scale.set(16, 1.1, 1); }
  build() { this.use('mimic'); this.state = 'roam'; this.stepV = .42; this.lost = 0; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 16; let sp = 1.3; this.moving = false;
    if (see) { this.lost = 0; if (this.state !== 'copy') { this.state = 'copy'; if (d < 12) this.meet(tr('它穿著你的白袍。你走一步，它走一步；你停，它停。蹲下來走，它學不會。', 'It is wearing your lab coat. You step, it steps. You stop, it stops. It has not learned to crouch.'), 7); } }
    if (this.state === 'copy') { this.lost += dt; const mv = p.speed > .5 && !p.crouch && !p.hidden; if (mv) { sp = Math.min(5.2, p.speed * 1.22) * S; this.go(p.x, p.z, sp, dt, .6); } else this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 2); if (this.lost > 7) { this.state = 'roam'; this.goal = null; } if (mv) this.touch(.92); if (d < 1.6 && mv) g.shake = Math.max(g.shake, .15); } else this.wander(sp, dt, 2);
    this.animate(dt, sp);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 2.5); const p = this.g.p, cp = this.state === 'copy', d = this.distTo(p); this.neck.rotation.set(cp ? clamp(-p.pitch, -.6, .6) : 0, 0, cp ? .22 : 0); this.torso.rotation.x = .03; this.armsTo(cp && d < 2.5 ? -1.1 : -.05, .07, -.2, Math.min(1, dt * 4), .35); this.h.slit.visible = d < 3.2 || this.g.killer === this; this.h.slit.scale.x = this.g.killer === this ? 9 : 1 + Math.max(0, 3.2 - d) * 1.6; this.sync(dt); }
}

/* ───────── 鬼學長：看起來是活人，低頭看他的腳 ───────── */
class Upper extends Asker {
  build() { this.use('upper'); this.stepV = 0; this.cool = 8; }
  update(dt) {
    this.moving = false; const g = this.g, r = this.approach(dt, 1.3, 2.4);
    if (r === 'ask') { this.met = true; g.markDex('upper', 1); g.ask(tr('一個戴眼鏡的學長：「我叫曾嘉豪。你也還沒走？我知道路，我帶你下山。」', 'A senior in glasses: "I\'m Tseng Chia-hao. Still here too? I know the way. I\'ll take you down the mountain."'), [[tr('太好了，一起走', 'Great, let\'s go together'), 0], [tr('學長，你的腳呢？', 'Where are your feet?'), 1], [tr('我還要把數據跑完', 'I need to finish my data first'), 2]], 9, v => {
      if (v === 1) { Sound.whisper(this); g.markDex('upper', 2); g.say(tr('他低頭看了很久。「原來……我沒有下山。」他淡掉了。', 'He looks down for a long time. "So... I never made it down." He fades away.'), 6); this.cool = 90; this.spawnFar(18); }
      else if (v === 2) { g.say(tr('「那我陪你做。」他站在你背後，燈一盞一盞暗掉。', '"Then I\'ll keep you company." He stands behind you. The lights go out one by one.'), 5); g.blackout(7); this.cool = 22; } else { g.say(tr('他笑了，嘴角沒有停在該停的地方。', 'He smiles, and the corners of his mouth do not stop where they should.'), 4); this.rageUp(); } }); }
    this.animate(dt, this.mad ? 5 : 1.6);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 2); this.body.position.y = .07 + Math.sin(this.g.time * 1.4) * .025; this.body.rotation.z = 0; const k = Math.min(1, dt * 5); this.torso.rotation.x = this.mad ? .3 : .04; this.neck.rotation.set(this.mad ? -.25 : .06, 0, this.mad ? Math.sin(this.g.time * 23) * .2 : .3); this.armsTo(this.mad ? -1.5 : -.1, .07, this.mad ? -.2 : -.3, k, .04); this.sync(dt); }
}

/* ───────── 問路人：送貨的司機，一直在找出口。指路給他，他會走回來找你 ───────── */
class Lost extends Asker {
  build() { this.use('lost'); this.stepV = .5; this.cool = 6; this.back = 0; this.mt = 4; }
  spawnFar(f) { super.spawnFar(f); this.back = 0; }
  update(dt) {
    this.moving = false; const g = this.g, p = g.p;
    if (this.back > 0) { // 照你指的方向走一趟，再從你背後回來
      this.x = -99; this.back -= dt; if (this.back <= 0) { const s = this.behind(); if (!s) { this.back = 1; } else { this.x = s.x; this.z = s.z; this.dir = Math.atan2(p.x - s.x, p.z - s.z); g.say(tr('背後有人小聲說：「你指的那邊沒有路。」', 'Someone behind you says quietly: "There was no road where you pointed."'), 5); this.rageUp(); this.windup = 1.9; } } this.sync(dt); return;
    }
    const r = this.approach(dt, 1.25, 2.5); if (!this.mad && (this.mt -= dt) < 0) { this.mt = 7 + Math.random() * 6; if (this.distTo(p) < 14) Sound.mumble(this); }
    if (r === 'ask') { this.met = true; g.markDex('lost', 1); const o = [[tr('往那邊走就到了', 'It\'s that way'), 0], [tr('我也在找路', 'I\'m looking for it too'), 1]]; if (g.docs.includes('plan')) o.splice(1, 0, [tr('拿地圖給他看', 'Show him the map'), 2]);
      g.ask(tr('一個戴鴨舌帽的男人：「不好意思，請問出口怎麼走？我貨卸完就找不到路了。」', 'A man in a flat cap: "Sorry to bother you. Which way is the exit? I unloaded the truck and now I can\'t find my way back."'), o, 9, v => {
        if (v === 1) { g.markDex('lost', 2); g.say(tr('他點點頭：「這樣啊。那你也辛苦了。」他往另一頭走掉了。', 'He nods. "I see. Good luck to you too, then." He walks off the other way.'), 5); this.cool = 90; this.goal = this.randomGoal(14, p); }
        else if (v === 2) { const J = zoneTop(this.zone); for (let j = J; j < J + ZI; j++) for (let i = 0; i < W; i++) g.seen[j * W + i] = 0; g.fx.flick = 3; g.say(tr('他看了很久很久。等他把地圖還給你，你已經認不得自己在哪裡了。', 'He studies it for a very long time. When he hands it back, you no longer know where you are.'), 6); this.cool = 90; this.goal = this.randomGoal(14, p); }
        else if (v !== 0) { g.say(tr('他等不到你的回答，自己挑了一個方向走了。', 'You give no answer. He picks a direction himself and goes.'), 5); this.cool = 25; this.goal = this.randomGoal(14, p); }
        else { g.say(tr('「謝謝你啊。」他照著你指的方向走過去，腳步聲越來越遠。', '"Thank you kindly." He sets off the way you pointed. The footsteps fade.'), 5); this.back = 11; } }); }
    this.animate(dt, this.mad ? 5 : 1.5);
  }
  behind() { const p = this.g.p, L = []; for (const r of [4.5, 3.6, 5.4]) for (const b of [0, .4, -.4, .8, -.8, 1.3, -1.3]) { const x = p.x + Math.sin(p.yaw + b) * r, z = p.z + Math.cos(p.yaw + b) * r; if (!this.w.solidAt(x, z, .35) && this.w.los(p.x, p.z, x, z)) return { x, z }; } return L[0]; }
  animate(dt, sp = 1) { this.gait(dt, sp, 2.5); const k = Math.min(1, dt * 5), t = this.g.time; this.torso.rotation.x = this.mad ? .32 : .17; this.tilt = lerp(this.tilt || 0, Math.sin(t * .45) > 0 ? .5 : -.12, Math.min(1, dt * 14)); this.neck.rotation.set(this.mad ? -.3 : .05, this.mad ? 0 : Math.sin(t * .7) * .3, this.mad ? Math.sin(t * 27) * .16 : this.tilt); this.armsTo(this.mad ? -1.5 : -.35, .08, this.mad ? -.3 : -.9, k, this.mad ? .35 : .08); this.sync(dt); }
}

/* ───────── 小丑：表演開始就要看到最後，看他鞠躬 ───────── */
class Clown extends Asker {
  build() { this.use('clown'); this.stepV = .8; this.cool = 5; this.show = 0; this.away = 0; this.bow = 0; this.jt = 0; this.box = 0; }
  spawnFar(f) { super.spawnFar(f); this.show = this.bow = 0; }
  update(dt) {
    this.moving = false; const g = this.g, p = g.p, d = this.distTo(p); let sp = 1.4;
    if (this.mad) { this.show = 0; sp = 5.2; this.approach(dt, 1.4, 0); if ((this.box -= dt) < 0) { this.box = 1.1; Sound.musicBox(this, 2.1); } }
    else if (this.bow > 0) { this.bow -= dt; if (this.bow <= 0) { this.cool = 80; this.goal = this.randomGoal(16, p); } }
    else if (this.show) {
      this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 5); if ((this.box -= dt) < 0) { this.box = 3.2; Sound.musicBox(this, 1); }
      const see = !p.hidden && g.canSee(this, 1.5); if (see) { this.show += dt; this.away = Math.max(0, this.away - dt * .5); } else this.away += dt * g.diff.gaze;
      if (this.away > 1.1 && !this.warned) { this.warned = true; g.say(tr('音樂走音了。「你沒有在看。」', 'The tune slips off key. "You are not watching."'), 3); Sound.giggle(this); }
      if (this.away > 2.6 || d > 17) { g.say(tr('「節目還沒結束。」', '"The show isn\'t over."'), 4); this.warned = false; this.rageUp(); this.madT = 13; }
      else if (this.show > 9) { this.show = 0; this.warned = false; this.bow = 3; Sound.applause(this); g.markDex('clown', 2); const k = pick(['batt', 'coin', 'candy', 'glow']); g.later(1.2, () => { if (this.g === g && g.state === 'play') { g.gain(k); g.say(tr('他深深一鞠躬。黑暗裡有很多人在拍手。他送你一樣小東西。', 'He takes a deep bow. In the dark, a great many people applaud. He hands you a small present.'), 6); } }); }
    } else { const r = this.approach(dt, 1.4, 5.5); if ((this.box -= dt) < 0) { this.box = 9; if (d < 20) Sound.musicBox(this, .8); }
      if (r === 'ask') { this.met = true; g.markDex('clown', 1); this.show = .01; this.away = 0; this.box = 0; Sound.sting(); g.say(tr('音樂盒響了，他開始丟球。看著他，看到他鞠躬為止。', 'The music box starts and he begins to juggle. Keep watching until he bows.'), 6); } }
    this.animate(dt, sp);
  }
  animate(dt, sp = 1) {
    this.gait(dt, sp, 2.7); const k = Math.min(1, dt * 7), t = this.g.time, on = this.show > 0; this.face2(this.mad); this.torso.rotation.x = lerp(this.torso.rotation.x, this.bow > .4 ? 1.25 : this.mad ? .3 : 0, k); this.neck.rotation.set(this.mad ? -.25 : .05, 0, on ? Math.sin(t * 2.1) * .3 : this.mad ? Math.sin(t * 25) * .2 : .22);
    if (on) { this.jt += dt; this.arms.forEach(({ a, f, s }) => { a.rotation.x = lerp(a.rotation.x, -.55, k); a.rotation.z = lerp(a.rotation.z, s * .12, k); f.rotation.x = -1 - Math.max(0, Math.sin(this.jt * 6 + (s > 0 ? 0 : 3.1))) * .5; }); } else this.armsTo(this.bow > .4 ? -.2 : this.mad ? -1.7 : -.12, this.bow > .4 ? .9 : .1, this.mad ? -.4 : -.2, k, this.mad ? .4 : .2);
    this.h.balls.forEach((b, i) => { const u = (this.jt * .95 + i / 3) % 1, a = u * 2 % 1, r = u < .5 ? 1 : -1; b.visible = on; b.position.set(r * (.24 - a * .48), 1.12 + Math.sin(a * Math.PI) * .72, .42); }); this.sync(dt);
  }
}

/* ───────── 一列隊伍共用：後面的人沿著前面的足跡走 ───────── */
class Funeral extends Shut {
  build() {
    this.name = 'funeral'; this.trail = []; this.crew = []; this.sT = 1; this.stare = 0; this.fast = 0; const M = (c, o) => this.mat(Object.assign({ color: lin(c), roughness: .6, side: 2 }, o)), add = (g, step, b) => { this.root.add(g); this.crew.push(Object.assign({ g, n: this.crew.length, step, x: 0, z: 0, d: 0 }, b)); };
    const b = LOOKS.fbride(this.uB); b.arms.forEach(({ a, f, s }) => { a.rotation.set(-.75, 0, s * -.1); f.rotation.x = -1.05; }); b.B.neck.rotation.x = .12; add(b.root, 0, { h: b }); this.h = b; this.head = b.B.head;
    const mourn = i => { const h = LOOKS.mourner(this.uB); h.arms.forEach(({ a, f, s }) => { a.rotation.set(i ? -2.5 : -1.1, 0, s * .1); f.rotation.x = i ? -.7 : -.5; }); return h; };
    const l = mourn(0), lt = new THREE.Group(), gw = new THREE.MeshBasicMaterial({ color: lin('#d8d2b8') }); lt.add(part(new THREE.CylinderGeometry(.13, .13, .34, 18), gw), part(new THREE.PlaneGeometry(.18, .22), new THREE.MeshBasicMaterial({ map: Tex.text([['奠', 110, 74, 10]], 130, 150, '#d8d2b8', '#1a1614') }), 0, 0, .134)); for (const y of [-.18, .18]) lt.add(part(new THREE.CylinderGeometry(.08, .08, .03, 14), M('#141210'), 0, y, 0)); lt.position.set(-.16, .95, .42); const pole = part(new THREE.CylinderGeometry(.01, .01, .8, 6), M('#1c1410'), -.16, 1.2, .2); pole.rotation.x = 1.1; l.root.add(lt, pole); add(l.root, 10, { h: l });
    add(mourn(1).root, 19); const cf = new THREE.Group(); cf.add(part(merge([[new THREE.CylinderGeometry(.31, .31, 1.9, 8), mx(0, 1.42, 0, Math.PI / 2, 0, .39), '#7a1410'], [new THREE.BoxGeometry(.5, .06, 2.02), M4(0, 1.7, 0), '#5d0d0a'], [new THREE.CylinderGeometry(.035, .035, 3.5, 8), mx(0, 1.86, 0, Math.PI / 2), '#3a2616'], [new THREE.TorusGeometry(.33, .02, 6, 18), mx(0, 1.5, .55), '#b8923c'], [new THREE.TorusGeometry(.33, .02, 6, 18), mx(0, 1.5, -.55), '#b8923c']]), M('#fff', { vertexColors: true, roughness: .3 })), part(new THREE.PlaneGeometry(.34, .34), M('#fff', { map: Tex.text([['囍', 104, 72, 12]], 130, 130, '#7a1410', '#c9a640') }), 0, 1.42, .965)); add(cf, 27, { box: 1 }); add(mourn(1).root, 35); add(mourn(0).root, 45); add(mourn(0).root, 54);
  }
  spawnFar(f) { super.spawnFar(f); this.trail = [{ x: this.x, z: this.z }]; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p); this.moving = false; this.cool = (this.cool || 0) - dt; this.fast -= dt; const look = this.cool < 0 && d < 12 && g.lookingAt(this, 1.4, .3) && !p.hidden;
    if (look) { this.stare += dt * g.diff.gaze; if (!this.met) { this.met = true; Sound.suona(this); g.say(tr('喜事跟喪事走在同一條隊伍裡。不要盯著新娘看，讓路，或撒冥紙。', 'A wedding and a funeral in the same procession. Do not stare at the bride. Step aside, or scatter spirit money.'), 7); } } else this.stare = Math.max(0, this.stare - dt * .6); g.gaze = Math.max(g.gaze, Math.min(1, this.stare / 2.4));
    if (this.stare > 2.4) { this.stare = 0; this.fast = 9; Sound.scream(this); g.say(tr('領頭的新娘抬起頭。整條隊伍開始跑。', 'The bride at the front raises her head. The whole procession starts to run.'), 4); } this.mad = this.fast > 0;
    if (this.mad) { if (p.hidden) this.fast = 0; else this.go(p.x, p.z, 4.1 * S, dt, 1e9); } else { if (!this.goal && Math.random() < .5) this.goal = this.randomGoal(); this.waitT = Math.min(this.waitT, .3); this.wander(1.55 * S, dt, 1e9); }
    const l = this.trail[0]; if (!l || Math.hypot(l.x - this.x, l.z - this.z) > .12) { this.trail.unshift({ x: this.x, z: this.z }); if (this.trail.length > 62) this.trail.pop(); } this.sT -= dt; if (this.sT < 0) { this.sT = this.mad ? 2.6 : 5; Sound.suona(this); Sound.drum(this); } this.sync(dt);
    if (!p.hidden && this.cool < 0) for (const c of this.crew) if (c.on && Math.hypot(c.x - p.x, c.z - p.z) < .72 && this.w.los(c.x, c.z, p.x, p.z, 9)) { if (g.inv.paper) { this.toll(); return; } this.x = c.x; this.z = c.z; this.kill(); return; }
  }
  focus() { const g = this.g; if (!g.inv.paper || this.cool > 0) return null; return { r: 6, t: tr('撒冥紙，請他們過去', 'Scatter spirit money and let them pass'), use: () => this.toll() }; }
  toll() { const g = this.g; g.inv.paper--; g.markDex('funeral', 2); Sound.paper(); Sound.suona(this); g.say(tr('冥紙飄了一地。隊伍從你身邊走過去，沒有人看你。', 'Spirit money drifts to the floor. The procession walks past, and no one looks at you.'), 5); this.fast = 0; this.stare = 0; this.cool = 50; this.goal = this.randomGoal(16, g.p); }
  sync() {
    this.root.position.set(0, 0, 0); this.root.rotation.y = 0; this.w.ambient(this.x, this.z, this.uB.value); this.uB.value.addScalar(.05); const t = this.g.time, dying = this.g.killer === this;
    for (const c of this.crew) { const q = c.n === 0 || !this.trail.length ? this : this.trail[c.step]; c.on = !!q; c.g.visible = !!q; if (!q) continue; if (c.n && this.trail.length) { const nx = this.trail[Math.max(0, c.step - 4)]; if (Math.hypot(nx.x - q.x, nx.z - q.z) > .05) c.d += wrapA(Math.atan2(nx.x - q.x, nx.z - q.z) - c.d) * .3; } else c.d = this.dir; c.x = q.x; c.z = q.z; c.g.position.set(q.x, c.n === 0 ? .03 + Math.sin(t * 1.3) * .03 : Math.abs(Math.sin(t * (this.mad ? 9 : 4) + c.n)) * .035, q.z); c.g.rotation.set(0, c.d, Math.sin(t * 2.4 + c.n) * (c.box ? .02 : .045)); }
    if (dying && this.h.tab) this.h.tab.visible = false;
  }
}

/* ───────── 鬼新郎：聽到鞭炮聲就往旁邊閃 ───────── */
class Groom extends Shut {
  build() { this.use('groom'); this.stepV = 0; this.state = 'roam'; this.cool = 6; this.t = 0; this.miss = 0; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 14; let sp = 1.2; this.moving = false; this.cool -= dt;
    if (this.state === 'aim') { this.t -= dt; if ((this.bT = (this.bT || 0) - dt) < 0) { this.bT = .11; Sound.bang(this); } if (this.t > .45 && !p.hidden) this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 12); if (this.t < 0) { this.state = 'chase'; this.t = 2.6; Sound.scream(this); } }
    else if (this.state === 'chase') { this.t -= dt; const v = 8.6 * S * dt, n = Math.ceil(v / .15); sp = 7; this.moving = true; for (let i = 0; i < n; i++) { const nx = this.x + Math.sin(this.dir) * v / n, nz = this.z + Math.cos(this.dir) * v / n, a = Math.floor((nx + Math.sin(this.dir) * .3) / T), b = Math.floor((nz + Math.cos(this.dir) * .3) / T); if (!this.passable(a, b) || this.w.solidAt(nx + Math.sin(this.dir) * .3, nz + Math.cos(this.dir) * .3, .5)) { this.crash(); break; } this.x = nx; this.z = nz; if (Math.hypot(p.x - nx, p.z - nz) < .62 && !p.hidden) { this.kill(); return; } } if (this.t < 0 && this.state === 'chase') this.crash(1); }
    else if (this.state === 'daze') { this.t -= dt; if (this.t < 0) { this.state = 'roam'; this.goal = null; } }
    else if (see && this.cool < 0 && d > 2) { this.meet(tr('鞭炮聲。他看準你了，衝過來的時候往旁邊閃。', 'Firecrackers. He has you in his sights. Sidestep when he charges.'), 5); this.state = 'aim'; this.t = 1.7 / Math.sqrt(S); } else this.wander(sp, dt, 1e9);
    if (this.state !== 'daze' && d < .7) this.touch(.7); this.animate(dt, sp);
  }
  crash(soft) { this.state = 'daze'; this.t = 3; this.miss++; if (!soft) { Sound.thud(this); Sound.crack(this); if (this.distTo(this.g.p) < 8) this.g.shake = .5; } this.cool = this.miss % 3 === 0 ? 26 : 5; }
  animate(dt, sp = 1) { this.gait(dt, sp, 1); this.body.position.y = .04 + Math.sin(this.g.time * 1.6) * .02; const s = this.state, k = Math.min(1, dt * 8); this.torso.rotation.x = lerp(this.torso.rotation.x, s === 'chase' ? .75 : s === 'aim' ? -.12 : s === 'daze' ? .5 : .05, k); this.neck.rotation.set(s === 'chase' ? -.6 : .05, 0, s === 'daze' ? 1 : Math.sin(this.g.time) * .06); this.armsTo(s === 'chase' ? -1.6 : -.75, s === 'chase' ? .5 : -.05, s === 'chase' ? -.1 : -1.1, k); this.sync(dt); }
}

/* ───────── 水鬼：只在水裡，抓交替 ───────── */
class Drowned extends Walker {
  build() { this.use('drowned'); this.stepV = 0; this.state = 'lurk'; this.deep = 1; this.far = 0; this.sT = 1; this.dieY = -.2; }
  passable(i, j) { if (!super.passable(i, j)) return false; return !this.w.wetOn || this.w.wet[j * W + i] === 1; }
  spawnFar(f) { if (!this.w.wetOn) { super.spawnFar(f); return; } const J = zoneTop(this.zone), P = this.g.p, c = [], row = Math.round((P.z / T - J) / 6) * 6 + J; for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if (this.w.wet[j * W + i] && this.w.at(i, j) === HALL && !this.w.block[j * W + i]) { const x = (i + .5) * T, z = (j + .5) * T, d = Math.hypot(P.x - x, P.z - z); if (d > f) c.push({ x, z, s: Math.abs(j - row) * 3 + d * .1 + Math.random() * 4 }); } c.sort((a, b) => a.s - b.s); this.spawnAt(c[0] || { x: T * 1.5, z: (J + 6.5) * T }); this.goal = null; }
  hear(x, z, l) { if (Math.hypot(x - this.x, z - this.z) < l * 1.4) { this.goal = { x, z }; this.waitT = 0; this.bait = l > 20 ? 5 : this.bait || 0; } }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), wet = this.w.wetOn, reach = !p.hidden && (wet ? g.wade : this.sees(p) && d < 13); let sp = 1.4 * S; this.moving = false; this.bait = Math.max(0, (this.bait || 0) - dt);
    if (reach && !this.bait && d < 20) { this.state = 'chase'; sp = (wet ? 3.05 : 2.25) * S; const r = this.go(p.x, p.z, sp, dt, 1.4); if (r === 'no') { this.far += dt; if (this.far > 2.2) { this.far = 0; if (!g.canSee(this, .6)) this.spawnFar(9); } } else this.far = 0; if (d < 9) this.meet(wet ? tr('水裡有東西抓住你的腳踝。上走道，牠離不開水。', 'Something in the water has your ankle. Get up on a dry walkway. It cannot leave the water.') : tr('水退了，牠爬出來了，但是在地上爬得很慢。', 'The water is gone and it has crawled out, but it is slow on dry ground.'), 6); if (d < .95 && this.w.los(this.x, this.z, p.x, p.z, 9)) { this.kill(); return; } }
    else { if (this.state === 'chase') this.goal = null; this.state = 'lurk'; if (wet && !this.bait && d > 24) { this.far += dt; if (this.far > 5 && !g.canSee(this, .6)) { this.far = 0; this.spawnFar(9); } } this.wander(this.bait ? 3.4 * S : sp, dt, 2); if (!wet) this.touch(.85); }
    this.deep = lerp(this.deep, wet ? (this.state === 'chase' && d < 3.4 ? .35 : 1) : 0, Math.min(1, dt * 3)); this.sT -= dt; if (this.sT < 0) { this.sT = this.state === 'chase' ? .8 : 4; Sound.splash(this, this.state === 'chase' ? 1.3 : .6); } this.animate(dt, sp);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 1.6); const ch = this.state === 'chase', t = this.g.time, k = Math.min(1, dt * 5), dry = !this.w.wetOn, c = dry && this.g.killer !== this ? 1 : 0; this.torso.rotation.x = lerp(this.torso.rotation.x, c ? 1.25 : .15, k); this.neck.rotation.set(c ? -1.05 : .1, 0, Math.sin(t * .9) * .25); this.armsTo(ch || c ? -1.5 : -.3, .2, c ? -.5 : -.3, k, c ? .7 : .2); this.sync(dt); this.low = lerp(this.low || 0, c ? .42 : 0, k); this.root.position.y = -this.deep * 1.18 - this.low; }
}

/* ───────── 人面魚：「魚肉好吃嗎？」 ───────── */
class Fish extends Mob {
  build() { this.name = 'fish'; this.fixed = true; const h = this.h = LOOKS.fish(this.uB); this.root.add(h.root); this.head = h.B.head; this.headY = .6; this.up = 0; this.cool = 5; this.dieR = .75; this.state = 'swim'; this.t = 20; }
  spawnFar(f) { const w = this.w, J = zoneTop(this.zone), P = this.g.p, c = []; for (let j = J; j < J + ZI; j++) for (let i = 2; i < W - 2; i++) if (w.wet[j * W + i] && !w.block[j * W + i] && w.wet[j * W + i - 1] && w.wet[j * W + i + 1]) { const x = (i + .5) * T, z = (j + .5) * T; if (Math.hypot(P.x - x, P.z - z) > f) c.push({ x, z }); } this.spawnAt(pick(c) || { x: T * 1.5, z: (J + 6.5) * T }); this.dir = Math.PI / 2; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), wet = this.w.wetOn, t = g.time; this.cool -= dt; this.moving = false;
    if (!wet) { this.mad = false; this.up = lerp(this.up, 1, dt); this.h.g.position.y = .32; this.h.g.rotation.z = 1.35 + Math.sin(t * 11) * (Math.sin(t * .8) > .6 ? .12 : .01); if (d < 6 && !this.dryS && g.canSee(this, .4)) { this.dryS = 1; g.say(tr('人面魚躺在乾掉的水道上，嘴巴一開一合：「水……水……」', 'The human-faced fish lies in the dry channel, its mouth opening and closing: "Water... water..."'), 5); } this.sync(dt); return; }
    if (this.mad) { this.madT -= dt; if (g.wade && this.madT < 7.4) { const l = d || 1, v = 5.2 * S * dt, nx = this.x + (p.x - this.x) / l * v, nz = this.z + (p.z - this.z) / l * v; if (this.w.isWet(nx, nz)) { this.x = nx; this.z = nz; } this.dir = Math.atan2(p.x - this.x, p.z - this.z); if (d < .9) { this.kill(); return; } } if (this.madT < 0) { this.mad = false; this.cool = 40; } }
    else { const near = d < 4.6 && g.wade && this.cool < 0; if (near) { this.dir += wrapA(Math.atan2(p.x - this.x, p.z - this.z) - this.dir) * Math.min(1, dt * 5); if (this.up > .75) this.talk(); } else { this.t -= dt; if (this.t < 0 && d > 10 && !g.canSee(this, .5)) { this.t = 25; this.spawnFar(8); } this.dir += Math.sin(t * .4) * dt * .3; } this.up = lerp(this.up, near ? 1 : .12, Math.min(1, dt * 1.8)); }
    if (this.mad) this.up = lerp(this.up, .9, dt * 5); this.h.g.rotation.set(-this.up * .35, Math.sin(t * (this.mad ? 11 : 2.2)) * .1, 0); this.h.g.position.y = -.28 + this.up * .55 + Math.sin(t * 1.7) * .03; this.h.fins.forEach((q, i) => { q.rotation.y = (i ? 1 : -1) * (.6 + Math.sin(t * 4) * .3); }); this.sync(dt);
  }
  talk() {
    const g = this.g, w = this.w; this.met = true; this.cool = 14; Sound.splash(this, 1.4); g.markDex('fish', 1); g.ask(tr('一張老人的臉浮出水面，後面連著魚的身體。「魚肉……好吃嗎？」', 'An old man\'s face breaks the surface, joined to the body of a fish. "The fish... did it taste good?"'), [[tr('很好吃', 'Delicious'), 0], [tr('我沒有吃，我放你走', 'I never ate it. You are free to go'), 1], [tr('魚不會說話', 'Fish cannot talk'), 2]], 9, v => {
      if (v === 1) { const q = w.valves.find(k => !k.on); g.markDex('fish', 2); g.say(q ? tr(`它嘆了一口氣：「水閥在 ${q.room.label}。水裡那個，是上一個說好吃的。」`, `It sighs. "There is a valve in ${q.room.label}. The one in the water is the last person who said delicious."`) : tr('它嘆了一口氣，沉下去了。', 'It sighs and sinks.'), 7); this.cool = 90; } else if (v === 2) { g.say(tr('它笑了。整條水道都是笑聲，把水裡的東西引過來了。', 'It laughs. The laughter fills the channel and draws the other thing in the water.'), 5); Sound.giggle(this); g.noise(g.p.x, g.p.z, 40); this.cool = 40; } else { Sound.scream(this); g.shake = .8; g.say(tr('「那換我吃你。」離開水！', '"Then it is my turn." Get out of the water!'), 4); this.mad = true; this.madT = 9; } });
  }
  sync(dt) { super.sync(dt); if (this.g.killer === this && this.g.state === 'dying') this.h.g.position.y = 1.15; }
}

/* ───────── 林投姐：要買肉粽 ───────── */
class Lintou extends Asker {
  build() { this.use('lintou'); this.stepV = 0; this.cool = 4; this.cT = 5; }
  spawnFar(f) { const q = this.w.rides.find(r => r.kind === 'lintou'); if (q && !this.home && Math.hypot(q.x - this.g.p.x, q.z - this.g.p.z) > f) { this.home = q; const t = this.reach(q.x, q.z); if (t) { this.spawnAt({ x: (t[0] + .5) * T, z: (t[1] + .5) * T }); return; } } super.spawnFar(f); }
  update(dt) {
    this.moving = false; const g = this.g, V = g.inv, r = this.approach(dt, 1.35, 2.5); this.cT -= dt; if (this.cT < 0) { this.cT = 7 + Math.random() * 4; Sound.cry(this); }
    if (r === 'ask') { this.met = true; g.markDex('lintou', 1); g.ask(tr('一個披頭散髮的女人遞來一疊錢：「頭家，我要買肉粽。孩子餓了。」', 'A woman with loose hair holds out a stack of money. "Sir, I want to buy rice dumplings. My children are hungry."'), [[tr('收下錢', 'Take the money'), 0], [tr('賣完了，明天請早', 'Sold out. Come early tomorrow'), 1]].concat(V.zongzi ? [[tr('給她肉粽，不收錢', 'Give her a dumpling, free'), 2]] : []), 9, v => {
      if (v === 2) { V.zongzi--; V.paper += 2; V.amulet++; g.markDex('lintou', 2); Sound.chime(); g.say(tr('她把肉粽抱在懷裡走進林投樹叢。你口袋裡多了兩疊冥紙和一張平安符。', 'She carries the dumpling into the pandanus thicket. In your pocket: two stacks of spirit money and an amulet.'), 7); this.cool = 200; } else if (v === 1) { g.say(tr('她點點頭，往林投樹的方向走。她還會再來。', 'She nods and walks toward the pandanus trees. She will be back.'), 4); this.cool = 40; this.goal = this.randomGoal(12, g.p); } else { g.say(tr('你手裡的錢變成了冥紙。她抬起頭，脖子上有繩子。', 'The money in your hand turns to spirit money. She raises her head. There is a rope around her neck.'), 4); V.paper++; this.rageUp(); } }); }
    this.animate(dt, this.mad ? 5 : 1.6);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 1.6); this.body.position.y = .04 + Math.sin(this.g.time * 1.2) * .03; const k = Math.min(1, dt * 5), t = this.g.time; this.torso.rotation.x = this.mad ? .35 : .08; this.neck.rotation.set(this.mad ? -.4 : .3, 0, .35 + Math.sin(t * .8) * .1); this.armsTo(this.mad ? -1.6 : -.85, .04, this.mad ? -.15 : -.7, k, .05); this.sync(dt); }
}

/* ───────── 路燈學姐：不要走進她的燈光裡 ───────── */
class Lamp extends Walker {
  build() {
    this.use('lamp'); this.fixed = true; this.state = 'stand'; this.t = 16; this.burn = 0; const G = this.post = new THREE.Group(), m = this.mat({ color: lin('#3a423e'), roughness: .5, metalness: .5 }); this.bulb = new THREE.MeshBasicMaterial({ color: lin('#ffd9a0') }); this.cone = new THREE.MeshBasicMaterial({ color: lin('#ffcf8a'), map: Tex.beam || (Tex.beam = (() => { const t = new THREE.CanvasTexture(Tex.canvas(8, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 8, 128); })); t.keep = true; return t; })()), transparent: true, opacity: .16, side: 2, depthWrite: false, blending: THREE.AdditiveBlending }); this.pool = new THREE.MeshBasicMaterial({ color: lin('#ffcf8a'), map: Tex.pool || (Tex.pool = (() => { const t = new THREE.CanvasTexture(Tex.canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.7, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); })); t.keep = true; return t; })()), transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending });
    G.add(part(new THREE.CylinderGeometry(.05, .08, 3.9, 10), m, -.75, 1.95, -.4), part(new THREE.CylinderGeometry(.035, .035, .8, 8).rotateZ(1.571), m, -.38, 3.85, -.4), part(new THREE.CylinderGeometry(.1, .2, .16, 16), m, 0, 3.8, -.4), part(new THREE.SphereGeometry(.09, 14, 10), this.bulb, 0, 3.7, -.4)); const c = part(new THREE.CylinderGeometry(.14, 2.6, 3.7, 32, 1, true), this.cone, 0, 1.86, -.2), f = part(new THREE.CircleGeometry(2.7, 40).rotateX(-Math.PI / 2), this.pool, 0, .035, -.2); c.castShadow = f.castShadow = false; G.add(c, f); this.root.add(G); this.neck.rotation.set(.3, 0, 1.25);
  }
  spawnFar(f) { const p = this.g.p, w = this.w, J = zoneTop(this.zone), c = []; for (let j = J; j < J + ZI; j++) for (let i = 2; i < W - 2; i++) if (w.at(i, j) === HALL && !w.block[j * W + i]) { const x = (i + .5) * T, z = (j + .5) * T, d = Math.hypot(x - p.x, z - p.z); if (d > f && d < f + 13 && Math.hypot(x - w.exit.x, z - w.exit.z) > 8 && !w.rides.some(q => q.kind === 'stage' && Math.hypot(q.x - x, q.z - z) < 6)) c.push({ x, z }); } const q = pick(c); if (q) this.spawnAt(q); else super.spawnFar(f); this.burn = 0; }
  update(dt) {
    const g = this.g, p = g.p, d = this.distTo(p), see = !p.hidden && this.w.los(this.x, this.z, p.x, p.z), inn = d < 2.75 && see; this.moving = false; this.t -= dt; if (d < 14 && g.canSee(this, 1.6)) this.meet(tr('路燈底下站著一個穿制服的女生，頭折在肩膀上。不要走進她的燈光。', 'A girl in uniform stands under the streetlight, her head folded onto her shoulder. Stay out of her light.'), 6);
    this.burn = inn ? this.burn + dt * g.diff.gaze : Math.max(0, this.burn - dt * .8); g.gaze = Math.max(g.gaze, Math.min(1, this.burn / 1.8)); if (this.burn > 0 && !this.bz) { this.bz = 1; Sound.buzz(this); } if (this.burn === 0) this.bz = 0; if (this.burn > 1.8) { this.kill(); return; }
    if (this.t < 0 && !inn) { this.t = 14 + Math.random() * 9; Sound.buzz(this); this.spawnFar(9); } const fl = this.t < 1.2 ? (Math.random() < .5 ? .1 : 1) : 1; this.cone.opacity = .16 * fl; this.pool.opacity = .3 * fl; this.bulb.color.setScalar(fl); this.lk = inn ? 1 : 0; this.animate(dt);
  }
  face2(r) { this.post.visible = !r; }
  animate(dt) { const p = this.g.p, t = this.g.time, k = Math.min(1, dt * 4); if (this.lk) this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 5); this.gait(dt, 0, 1); this.neck.rotation.z = lerp(this.neck.rotation.z, this.lk ? .15 : 1.25, k); this.neck.rotation.x = lerp(this.neck.rotation.x, this.lk ? -.1 : .3, k); this.armsTo(this.lk ? -1.3 : -.02, .05, this.lk ? -.2 : -.08, k); this.body.rotation.z = Math.sin(t * .6) * .02; this.sync(dt); this.uB.value.r += .3; this.uB.value.g += .24; this.uB.value.b += .15; this.post.rotation.y = -this.dir; }
}

/* ───────── 黃色雨衣：三個人在霧裡等你。別跟，閉眼三秒 ───────── */
class Raincoat extends Mob {
  build() { this.name = 'raincoat'; this.fixed = true; this.headY = 1.4; this.state = 'away'; this.asleep = true; this.t = 25; this.shut = 0; this.look = 0; this.fog = 0; this.men = [0, 1, 2].map(i => { const h = LOOKS.raincoat(this.uB); this.root.add(h.root); return { h, ox: [0, -1.05, 1.0][i], oz: [0, -.9, -1.2][i] }; }); this.h = this.men[0].h; this.head = this.h.B.head; this.root.visible = false; }
  spawnFar() { this.state = 'away'; this.asleep = true; this.t = 45; this.root.visible = false; this.shut = this.look = 0; }
  appear() { const p = this.g.p, w = this.w, J = zoneTop(this.zone), c = []; for (let j = J; j < J + ZI; j++) for (let i = 2; i < W - 2; i++) if (w.at(i, j) === HALL && !w.block[j * W + i]) { const x = (i + .5) * T, z = (j + .5) * T, d = Math.hypot(x - p.x, z - p.z); if (d > 7.5 && d < 13 && w.los(p.x, p.z, x, z)) c.push({ x, z }); } const q = pick(c); if (!q) return false; this.x = q.x; this.z = q.z; this.dir = Math.atan2(p.x - q.x, p.z - q.z); return true; }
  update(dt) {
    const g = this.g, p = g.p; this.t -= dt; const out = this.w.at(Math.floor(p.x / T), Math.floor(p.z / T)) === HALL;
    if (this.state === 'away') { this.fog = Math.max(0, this.fog - dt * .5); if (this.t < 0) { this.t = 3; if (out && !p.hidden && this.appear()) { this.state = 'lead'; this.asleep = false; this.root.visible = true; this.look = this.shut = 0; this.t = 24 / g.diff.gaze; Sound.whisper(this); if (!this.met) g.say(tr('霧來了。三個穿黃色雨衣的人在前面招手。不要跟，閉上眼睛三秒。', 'Fog rolls in. Three people in yellow raincoats wave you on. Do not follow. Close your eyes for three seconds.'), 7); this.met = true; } } }
    else {
      const d = this.distTo(p); this.fog = Math.min(1, this.fog + dt * .25); this.dir = Math.atan2(p.x - this.x, p.z - this.z); if (g.lidShut()) this.shut += dt; else { this.shut = Math.max(0, this.shut - dt * .25); if (g.canSee(this, 1.4)) this.look += dt * g.diff.gaze; }
      if (this.shut > 2.6) { g.say(tr('你睜開眼睛。前面是空的，再走兩步就是山溝。', 'You open your eyes. No one is there. Two more steps and you would have been in the ravine.'), 5); g.markDex('raincoat', 2); this.spawnFar(); this.t = 70; }
      else if (d < 5 && !g.lidShut()) { this.follow = (this.follow || 0) + 1; if (this.follow >= 3) { this.kill(); return; } Sound.giggle(this); if (!this.appear()) { this.spawnFar(); this.t = 15; } }
      else if (this.look > 13 || this.t < 0) { if (this.look > 13) { this.kill(); return; } this.spawnFar(); this.t = 40; } }
    g.scene.fog.density = .017 + this.fog * .055; this.sync(dt);
  }
  remove() { super.remove(); }
  sync(dt) { super.sync(dt); const t = this.g.time, solo = this.g.killer === this; this.men.forEach(({ h, ox, oz }, i) => { h.root.visible = !solo || i === 0; h.root.position.set(solo ? 0 : ox, Math.sin(t * 1.1 + i) * .02, solo ? 0 : oz); const R = h.arms[1], L = h.arms[0]; L.a.rotation.set(-.05, 0, -.08); L.f.rotation.x = -.15; if (i === 0 && !solo) { R.a.rotation.set(-2.2, 0, .3); R.f.rotation.x = -.6 + Math.sin(t * 2.4) * .45; } else { R.a.rotation.set(solo ? -1.4 : -.05, 0, .08); R.f.rotation.x = -.15; } h.B.neck.rotation.z = Math.sin(t * .7 + i * 2) * .1; }); }
}
