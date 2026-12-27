// 怪物:尋路、AI 與模型
'use strict';
/* ───────── 共用:尋路與移動 ───────── */
class Mob {
  constructor(game, zone) {
    this.g = game; this.w = game.world; this.zone = zone; this.x = 0; this.z = 0; this.dir = 0; this.uB = { value: new THREE.Color() };
    this.root = new THREE.Group(); this.w.group.add(this.root); this.stun = 0; this.headY = 1.55; this.dist = new Int16Array(W * ROWS); this.dt = -1; this.doorT = 0; this.stuck = 0; this.moving = false; this.dead = false; this.goal = null; this.waitT = 0;
    this.build();
  }
  mat(o) { return liveMat(o, this.uB); }
  passable(i, j) { const w = this.w, J = zoneTop(this.zone); if (j < J || j >= J + ZI) return false; const g = w.at(i, j); if (g === WALL || w.block[j * W + i]) return false; if (g === DOOR) { const d = w.doorAt.get(j * W + i); return d.unlocked && !d.gate; } return true; }
  flood(ti, tj) { const D = this.dist.fill(-1), q = [tj * W + ti]; D[q[0]] = 0; for (let h = 0; h < q.length; h++) { const c = q[h], i = c % W, j = (c - i) / W; for (const [a, b] of DIRS) { const n = (j + b) * W + i + a; if (D[n] < 0 && this.passable(i + a, j + b)) { D[n] = D[c] + 1; q.push(n); } } } }
  tile() { return [Math.floor(this.x / T), Math.floor(this.z / T)]; }
  distTo(p) { return Math.hypot(p.x - this.x, p.z - this.z); }
  // 找玩家旁邊能走到的格子(玩家可能貼著家具)
  reach(x, z) { let i = Math.floor(x / T), j = Math.floor(z / T); if (this.passable(i, j)) return [i, j]; let best = null, bd = 9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (this.passable(i + a, j + b)) { const d = Math.hypot((i + a + .5) * T - x, (j + b + .5) * T - z); if (d < bd) { bd = d; best = [i + a, j + b]; } } return best; }
  clearLine(tx, tz) { const d = Math.hypot(tx - this.x, tz - this.z), n = Math.ceil(d / .3), px = -(tz - this.z) / d * .32, pz = (tx - this.x) / d * .32; for (let s = 0; s <= n; s++) for (const e of [-1, 1]) { const x = lerp(this.x, tx, s / n) + px * e, z = lerp(this.z, tz, s / n) + pz * e, i = Math.floor(x / T), j = Math.floor(z / T); if (!this.passable(i, j) || this.w.solidAt(x, z, .4)) return false; } return true; }
  // 往目標前進;回傳 'there' | 'move' | 'door' | 'no'
  go(tx, tz, speed, dt, doorTime = 1) {
    this.moving = false; const d = Math.hypot(tx - this.x, tz - this.z); if (d < .25) return 'there';
    let gx, gz;
    if (d < 14 && this.clearLine(tx, tz)) { gx = tx; gz = tz; }
    else {
      const t = this.reach(tx, tz); if (!t) return 'no'; const key = t[1] * W + t[0] + this.w.version * 20000; if (key !== this.dt) { this.dt = key; this.flood(t[0], t[1]); }
      const [i, j] = this.tile(), c = this.dist[j * W + i]; if (c < 0) return 'no'; if (c === 0) { gx = d < 1.7 ? tx : (t[0] + .5) * T; gz = d < 1.7 ? tz : (t[1] + .5) * T; if (Math.hypot(gx - this.x, gz - this.z) < .2) return 'there'; }
      else { let n = null; for (const [a, b] of DIRS) if (this.dist[(j + b) * W + i + a] === c - 1) { n = [i + a, j + b]; break; } if (!n) return 'no';
        const cx = (i + .5) * T, cz = (j + .5) * T; gx = (n[0] + .5) * T; gz = (n[1] + .5) * T; const lat = n[0] !== i ? Math.abs(this.z - cz) : Math.abs(this.x - cx); if (lat > .3) { if (n[0] !== i) gx = this.x; else gz = this.z; }
        for (const [a, b] of [n, [i, j]]) { const D = this.w.doorAt.get(b * W + a); if (D && D.t < .7 && Math.hypot(D.x - this.x, D.z - this.z) < T * .75) { this.dir = Math.atan2(D.x - this.x, D.z - this.z); if (D.open) return 'door'; this.doorT += dt; if (this.doorT > doorTime) { this.doorT = 0; this.g.setDoor(D, true); } return 'door'; } }
      }
    }
    this.doorT = 0; const L = Math.hypot(gx - this.x, gz - this.z) || 1, s = Math.min(L, speed * dt); this.x += (gx - this.x) / L * s; this.z += (gz - this.z) / L * s; this.moving = s > 0; this.face(Math.atan2(gx - this.x, gz - this.z), dt * 9); return 'move';
  }
  face(a, k) { let d = a - this.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); this.dir += d * Math.min(1, k); }
  randomGoal(far = 0, from) { const J = zoneTop(this.zone), t = this.reach(this.x, this.z); if (t) { this.dt = -1; this.flood(t[0], t[1]); } const c = []; for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if ((!t || this.dist[j * W + i] >= 0) && this.passable(i, j) && this.w.at(i, j) !== DOOR) { const x = (i + .5) * T, z = (j + .5) * T; if (!from || Math.hypot(from.x - x, from.z - z) >= far) c.push({ x, z }); } this.dt = -1; return c.length ? c[Math.floor(Math.random() * c.length)] : null; }
  spawnAt(p) { this.x = p.x; this.z = p.z; this.sync(0); }
  spawnFar(far) { const J = zoneTop(this.zone), P = this.g.p, c = []; for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if (this.w.at(i, j) === HALL) { const x = (i + .5) * T, z = (j + .5) * T; if (Math.hypot(P.x - x, P.z - z) > far && !this.w.los(P.x, P.z, x, z)) c.push({ x, z }); } this.spawnAt(c[Math.floor(Math.random() * c.length)] || { x: T * 1.5, z: (J + .5) * T }); this.goal = null; }
  sync(dt) { this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.dir; this.w.ambient(this.x, this.z, this.uB.value); }
  sees(p) { return !p.hidden && this.distTo(p) < 20 && this.w.los(this.x, this.z, p.x, p.z); }
  wander(speed, dt, doorTime) { if (this.waitT > 0) { this.waitT -= dt; this.moving = false; return; } if (!this.goal) this.goal = this.randomGoal(); if (!this.goal) return; const r = this.go(this.goal.x, this.goal.z, speed, dt, doorTime); if (r === 'there' || r === 'no') { this.goal = null; this.waitT = 1 + Math.random() * 3; } }
  kill() { this.g.die(this); }
  remove() { this.w.group.remove(this.root); disposeTree(this.root); }
}

const pick = a => a[Math.floor(Math.random() * a.length)];
// 重算法線並把接縫兩側的法線平均,避免模型上出現直線
function smooth(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Map(); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`; let a = M.get(k); if (!a) M.set(k, a = [0, 0, 0, []]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); a[3].push(i); } for (const [x, y, z, l] of M.values()) { const d = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / d, y / d, z / d); } return g; }
function warp(g, amp, f, seed = 0) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * f + seed) * Math.cos(v.y * f * 1.3 + seed * 2) + Math.sin(v.z * f * 1.7 + v.y * f * .6 + seed * 3) * .6, l = v.length() || 1; v.multiplyScalar(1 + n * amp / l); p.setXYZ(i, v.x, v.y, v.z); } return smooth(g); }

/* ───────── 蠟像：只有沒被看見時才會動 ───────── */
class Wax extends Mob {
  build() { this.name = 'wax'; this.hunt = 0; this.seenT = 0; this.hop = 0; const h = LOOKS.wax(this.uB); this.root.add(h.root); this.h = h; this.head = h.B.head; this.arms = h.arms; this.pose(0); }
  pose(n) { const P = [[-.1, .16, -.15, .1, 0], [-1.45, .12, -.4, .1, .35], [-2.5, .3, -.5, -.15, -.4], [-1.25, .7, -1.5, .22, .5], [-.5, .15, -2, -.1, -.6]][n % 5]; for (const { a, f, s } of this.arms) { const k = n === 4 && s > 0 ? 2.7 : 1; a.rotation.set(P[0] * k, 0, s * P[1]); f.rotation.set(P[2], 0, 0); } this.h.B.neck.rotation.set(P[3], 0, P[4]); this.h.B.spine.rotation.set(n ? .14 : 0, 0, n === 3 ? .14 : 0); this.poseN = n; }
  update(dt) {
    const g = this.g, p = g.p, d = this.distTo(p), seen = g.canSee(this, 1.3); this.moving = false; this.isSeen = seen;
    if (seen) { this.seenT += dt; if (d < 9 && !this.met) { this.met = true; Sound.sting(); g.say(tr('別眨眼。它只在沒人看著的時候移動。', 'Don\'t blink. It only moves when no one is looking.'), 5); } if (this.jump && d < 5) { this.jump = false; Sound.sting(); } this.sync(dt); return; }
    const los = this.sees(p) || (d < 3 && !p.hidden && this.w.los(this.x, this.z, p.x, p.z)); const S = g.diff.speed;
    if (los) { this.hunt = 7; this.last = { x: p.x, z: p.z }; }
    if (this.hunt > 0 && this.last) {
      this.hunt -= dt; const r = this.go(this.last.x, this.last.z, (los ? 7.2 : 3) * S, dt, 3 / S); if (r === 'there' && !los) this.hunt = 0;
      if (los && d < 1) { this.pose(3); this.face(Math.atan2(p.x - this.x, p.z - this.z), 9); this.kill(); }
    } else { // 沒看到玩家時，慢慢朝玩家大略的位置靠近
      if (!this.goal) { const a = Math.random() < .6 && !p.hidden ? this.reach(p.x + (Math.random() - .5) * 12, p.z + (Math.random() - .5) * 12) : null; this.goal = a ? { x: (a[0] + .5) * T, z: (a[1] + .5) * T } : null; }
      this.wander(1.9 * S, dt, 4 / S);
    }
    if (los) this.face(Math.atan2(p.x - this.x, p.z - this.z), 1);
    if (this.moving) { this.hop += dt; if (this.hop > .3) { this.hop = 0; this.pose(los ? 1 + Math.floor(Math.random() * 4) : 0); this.jump = true; } }
    this.sync(dt);
  }
}


/* ───────── 會走路的人形 ───────── */
class Walker extends Mob {
  use(name) { const h = this.h = LOOKS[name](this.uB); this.name = name; this.root.add(h.root); this.root.scale.setScalar(1); this.body = h.root; this.legs = h.legs; this.arms = h.arms; this.torso = h.B.spine; this.neck = h.B.neck; this.head = h.B.head; this.heads = h.heads; (h.heads || []).forEach(G => { if (G.fc) G.fc.mob = this; }); this.ph = 0; this.amp = 0; this.stepV = .55; this.headY = (h.ty + .15) * h.root.scale.x; return h; }
  face2(rage) { if (this.heads && this.heads.length > 1) { this.heads[0].visible = !rage; this.heads[1].visible = !!rage; } }
  /* 頭會跟著你轉；隔一陣子突然抽動；追人時不停細抖 */
  alive(dt) {
    const H = this.head, p = this.g.p; if (!H || this.still || !p) return; const k = Math.min(1, dt * 4), ch = this.state === 'chase' || this.state === 'race', d = this.distTo(p); let y = 0, x = 0, z = 0;
    if (d < 9 && !p.hidden) { let a = Math.atan2(p.x - this.x, p.z - this.z) - this.dir; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 2.2) y = clamp(a, -1.05, 1.05) * .85; x = clamp((this.headY * this.root.scale.y - (p.eye || 1.6)) * .45 / Math.max(1, d), -.35, .4); z = Math.sin(this.g.time * .6 + this.x) * .1; }
    this.lk = this.lk || [0, 0, 0]; this.lk[0] = lerp(this.lk[0], x, k); this.lk[1] = lerp(this.lk[1], y, k); this.lk[2] = lerp(this.lk[2], z, k);
    this.twT = (this.twT == null ? 1 + Math.random() * 3 : this.twT) - dt * (ch ? 2.2 : 1); if (this.twT < 0) { this.twT = 1.6 + Math.random() * 4.5; this.tw = .16 + Math.random() * .3; this.twA = [(Math.random() - .5) * .5, (Math.random() - .5) * .9, (Math.random() < .5 ? -1 : 1) * (.3 + Math.random() * .5)]; }
    this.tw = Math.max(0, (this.tw || 0) - dt); const q = this.tw > 0 ? (Math.sin(this.g.time * 61) > -.2 ? 1 : .25) : 0, j = ch ? .02 : .004, A = this.twA || [0, 0, 0], r = () => (Math.random() - .5) * j;
    H.rotation.set(this.lk[0] + A[0] * q + r(), this.lk[1] + A[1] * q + r(), this.lk[2] + A[2] * q + r()); if (this.arms && q) for (const { f, s } of this.arms) f.rotation.z = s * A[1] * .3; else if (this.arms) for (const { f } of this.arms) f.rotation.z *= .8;
  }
  gait(dt, speed, stride) { this.alive(dt); const m = this.moving ? 1 : 0; this.amp = lerp(this.amp, m, Math.min(1, dt * 6)); const run = this.v_run = lerp(this.v_run || 0, m ? clamp((speed - 2.8) / 2.6, 0, 1) : 0, Math.min(1, dt * 5)), before = Math.sin(this.ph); this.ph += dt * speed * stride * m; if (m && Math.sign(before) !== Math.sign(Math.sin(this.ph))) this.footfall(); for (const { a, f, s } of this.legs) { const q = this.ph + (s > 0 ? Math.PI : 0); a.rotation.x = (-Math.sin(q) * (.55 + run * .32) - run * .16) * this.amp - .06; f.rotation.x = (Math.max(0, Math.cos(q)) * (.85 + run * .7) + .06 + Math.max(0, -Math.sin(q - .5)) * .12) * this.amp + .1; } this.body.position.y = (-Math.abs(Math.sin(this.ph)) * .03 + Math.abs(Math.cos(this.ph)) * .055 * run) * this.amp - .01; this.body.rotation.z = Math.sin(this.ph) * .025 * this.amp; }
  footfall() { Sound.step(this.stepV, this); }
  sync(dt) { super.sync(dt); if (dt) this.flow(dt); }
  /* 疊在每隻怪自己動作上的身體細節，只動胸、骨盆、上臂轉角與手掌：
     呼吸起伏、走路時骨盆與肩膀反向扭轉、跑步前傾、轉彎時身體先轉、剛發現你的那一下抽直與顫抖、貼近時伸手亂抓 */
  flow(dt) {
    const B = this.h && this.h.B; if (!B || !B.chest || !B.chest.isBone || this.still === true) return; const g = this.g, t = g.time + (this.v_seed0 = this.v_seed0 || Math.random() * 50), k = Math.min(1, dt * 7), end = g.killer === this ? 0 : 1, amp = this.amp || 0, run = this.v_run || 0, S = Math.sin(this.ph || 0);
    const hot = this.mad === true || ['chase', 'race', 'rage', 'scream'].includes(this.state); if (hot && !this.v_hot) this.v_spot = .7; this.v_hot = hot; this.v_spot = Math.max(0, (this.v_spot || 0) - dt); const e = this.v_spot > 0 ? 1 - this.v_spot / .7 : 1, up = e < 1 ? Math.sin(Math.min(1, e * 2.2) * Math.PI) : 0, sh = e < 1 ? (1 - e) * Math.sin(t * 47) * .07 : 0;
    let tn = this.dir - (this.v_dir0 == null ? this.dir : this.v_dir0); this.v_dir0 = this.dir; tn = Math.atan2(Math.sin(tn), Math.cos(tn)) / Math.max(dt, .008); this.v_turn = lerp(this.v_turn || 0, clamp(tn * .09, -.32, .32), k);
    const d = this.distTo(g.p), re = this.v_rch = lerp(this.v_rch || 0, hot && d < 2.8 && !g.p.hidden ? clamp((2.8 - d) / 1.6, 0, 1) : 0, k), br = Math.sin(t * (hot ? 3.4 : 1.25)) * (hot ? .02 : .014) * (1 - amp * .5), q = (this.v_fl = this.v_fl || [0, 0, 0, 0, 0]), to = [br - up * .3 + run * .13 + re * .16, S * -.13 * amp * (1 + run * .5) + this.v_turn, S * -.035 * amp + sh, S * .09 * amp, Math.cos(this.ph || 0) * .03 * amp]; if (this.stiff) to[0] *= .2;
    for (let i = 0; i < 5; i++) q[i] = lerp(q[i], to[i] * end, i < 1 || e < 1 ? Math.min(1, dt * 14) : k); B.chest.rotation.set(q[0], q[1], q[2]); B.hip.rotation.set(0, q[3], q[4]);
    // 殭屍的手永遠僵直往前伸，不跟著抓
    if (!this.stiff) for (const { a, h, s } of this.arms || []) { const c = Math.sin(t * 11 + s * 1.7); a.rotation.y = s * (br * 2 + up * .45 + re * c * .3) * end; if (h) { h.rotation.x = lerp(h.rotation.x, (-.12 - amp * .06 * S * s - up * .7 - re * (.35 + c * .45)) * end, k); h.rotation.z = lerp(h.rotation.z, s * (hot ? .22 : .05) * end, k); } }
  }
  // 手臂姿勢：x 往前抬、z 往外張、e 手肘
  armsTo(x, z, e, k, sw = 0) { z -= .2 * clamp(-x / 1.5, 0, 1); for (const { a, f, s } of this.arms) { a.rotation.x = lerp(a.rotation.x, x + Math.sin(this.ph + (s > 0 ? 0 : 3.1)) * sw, k); a.rotation.z = lerp(a.rotation.z, s * z, k); f.rotation.x = lerp(f.rotation.x, e, k); } }
  touch(r = .95) { const p = this.g.p; if (this.distTo(p) < r && !p.hidden && this.w.los(this.x, this.z, p.x, p.z, 9)) this.kill(); }
  meet(t, d = 5) { if (!this.met) { this.met = true; Sound.sting(); this.g.say(t, d); } }
}
class Shut extends Walker { passable(i, j) { if (!super.passable(i, j)) return false; if (this.knock) return true; const d = this.w.doorAt.get(j * W + i); return !d || d.t > .5; } }

/* ───────── 聆聽者：沒有眼睛，只追聲音 ───────── */
class Listener extends Walker {
  build() { this.use('listener'); this.state = 'roam'; this.t = 0; this.clickT = 2; }
  hear(x, z, loud) { // loud = 可聽半徑（公尺)
    if (this.stun > 0) return; const d = Math.hypot(x - this.x, z - this.z), eff = this.w.los(this.x, this.z, x, z, 9) ? loud : loud * .72; if (d > eff) return;
    const hot = this.state === 'chase' || d < eff * .45; this.target = { x, z }; this.t = 0;
    if (hot) { if (this.state !== 'chase') { Sound.growl(this); if (this.distTo(this.g.p) < 9) Sound.sting(); } this.state = 'chase'; this.heat = 4.5; } else if (this.state !== 'chase') { if (this.state !== 'check') Sound.clicks(this, true); this.state = 'check'; }
  }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed; let sp = 1.5 * S; this.moving = false;
    if (!this.met && g.canSee(this, 1.4) && this.distTo(p) < 12) { this.met = true; Sound.sting(); g.say(tr('它沒有眼睛。蹲下、慢慢走，別出聲。', 'It has no eyes. Crouch, go slow, stay quiet.'), 5); }
    if (this.state === 'roam') { this.wander(sp, dt, 1.4); if (Math.random() < dt * .02) this.goal = null; }
    else if (this.state === 'check') { sp = 3 * S; const r = this.go(this.target.x, this.target.z, sp, dt, .9); if (r === 'there' || r === 'no') { this.t += dt; this.dir += Math.sin(this.t * 2.2) * dt * 1.4; if (this.t > 4) { this.state = 'roam'; this.goal = null; } } }
    else { sp = 5.1 * S; this.heat -= dt; const r = this.go(this.target.x, this.target.z, sp, dt, .7); if (r === 'there' || r === 'no') { this.t += dt; if (this.t > 1) this.state = 'check'; } if (this.heat < 0 && r !== 'move') this.state = 'check'; }
    const d = this.distTo(p); if (d < .85 && !p.hidden && this.w.los(this.x, this.z, p.x, p.z, 9)) { this.kill(); }
    if (d < 1.7 && !p.hidden && p.speed < .2 && this.state !== 'chase' && !this.warned) { this.warned = true; Sound.clicks(this, true); }
    if (d > 4) this.warned = false;
    this.clickT -= dt; if (this.clickT < 0) { this.clickT = this.state === 'roam' ? 2.5 + Math.random() * 3 : 1.1; Sound.clicks(this, this.state === 'chase'); }
    this.animate(dt, sp);
  }
  animate(dt, sp = 1) {
    this.gait(dt, sp, 2.5); const ch = this.state === 'chase', tm = this.g.time, k = Math.min(1, dt * 5); this.torso.rotation.x = lerp(this.torso.rotation.x, ch ? .7 : .38, k); this.neck.rotation.x = lerp(this.neck.rotation.x, ch ? -.5 : -.05, k); this.neck.rotation.z = Math.sin(tm * 1.7) * .25 + (Math.random() < .04 ? .3 : 0);
    const open = ch ? .5 : this.state === 'check' ? .25 : Math.max(0, Math.sin(tm * 1.1)) * .12; for (const { pv, s } of this.h.ears) { pv.rotation.y = s * (.35 - open) + Math.sin(tm * 2.3 + s) * .12; pv.rotation.z = Math.sin(tm * 17) * .012; } this.armsTo(ch ? -1.4 : -.4, .16, ch ? -.45 : -.35, k, ch ? .4 : .3); this.sync(dt);
  }
}

/* ───────── 八尺大人：走廊上跑不贏它，但它進不了關著的門 ───────── */
class Hachi extends Shut {
  build() { this.use('hachi'); this.state = 'roam'; this.poT = 3; this.t = 0; this.heat = 0; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 15; let sp = 1.9 * S; this.moving = false;
    if (see) { if (this.state !== 'chase') { this.state = 'chase'; Sound.sting(); Sound.po(this, 5); if (!this.met) { this.met = true; g.say(tr('啵、啵、啵……進房間，把門關上。', 'Po… po… po… Get in a room and shut the door.'), 5); } } this.heat = 6; this.last = { x: p.x, z: p.z }; }
    if (this.state === 'chase') {
      sp = 4.35 * S; this.heat -= dt; this.knock = true; const r = this.go(this.last.x, this.last.z, sp, dt, 1e9); this.knock = false;
      if (r === 'door') { this.state = 'knock'; this.t = 0; this.kT = 0; } else if ((r === 'there' || r === 'no') && !see) this.heat -= dt * 2; if (this.heat < 0) { this.state = 'roam'; this.goal = null; }
    } else if (this.state === 'knock') {
      this.t += dt; this.kT -= dt; if (this.kT < 0) { this.kT = 2.6; Sound.knock(this); if (this.t > 2.4 && !this.called && d < 9) { this.called = true; g.say(pick([tr('門外是張濬智教授的聲音：「開門，我來帶你下山。」', 'Professor Chang\'s voice, outside: "Open up. I\'ll take you down the mountain."'), tr('門外是你媽媽的聲音：「怎麼這麼晚還不回家？」', 'Your mother\'s voice, outside: "Why aren\'t you home yet?"'), tr('門外是你自己的聲音：「開門。」', 'Your own voice, outside: "Open the door."')]), 5); } }
      const [i, j] = this.tile(), open = DIRS.some(([a, b]) => { const D = this.w.doorAt.get((j + b) * W + i + a); return D && D.t > .5; }); if (this.t > 9 || (open && see)) { this.state = 'roam'; this.goal = null; this.called = false; }
    } else this.wander(sp, dt, 1e9);
    if (d < .95 && !p.hidden && this.w.los(this.x, this.z, p.x, p.z, 9)) this.kill();
    this.poT -= dt; if (this.poT < 0) { this.poT = this.state === 'chase' ? .9 : 3 + Math.random() * 2; Sound.po(this, 3); } this.animate(dt, sp);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 1.9); const ch = this.state === 'chase', k = Math.min(1, dt * 5), [i, j] = this.tile(), stoop = this.w.at(i, j) === DOOR ? .6 : 0; this.torso.rotation.x = lerp(this.torso.rotation.x, (ch ? .26 : .04) + stoop, k); this.neck.rotation.x = lerp(this.neck.rotation.x, (ch ? -.08 : .18) - stoop * .5, k); this.neck.rotation.z = Math.sin(this.g.time * .8) * .12; this.armsTo(ch ? -1.4 : -.05, .1, ch ? -.25 : -.1, k, ch ? .15 : .14); this.sync(dt); }
}

/* ───────── 紅衣小女孩：會跟在你後面，不能回頭看她 ───────── */
class Girl extends Walker {
  build() { this.use('girl'); this.state = 'away'; this.rage = 0; this.humT = 2; this.t = 8; }
  footfall() { if (this.state === 'rage') Sound.step(1, this); else if (this.state === 'follow') Sound.step(.3, this); }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p); this.moving = false; let sp = 2.5 * S;
    if (this.state === 'away' || this.state === 'follow') {
      const look = g.lookingAt(this, 1, .42); g.gaze = Math.max(g.gaze, this.rage);
      if (look && d < 16) { this.rage += dt * (d < 6 ? .68 : .4) * g.diff.gaze; if (!this.met) { this.met = true; Sound.sting(); g.say(tr('她跟在你後面。轉回去，不要看她。', 'She is behind you. Turn away. Do not look at her.'), 4); } } else this.rage = Math.max(0, this.rage - dt * .35);
      if (d < .7 && !p.hidden) this.rage += dt;
      if (this.rage >= 1) { this.state = 'scream'; this.t = 1.7; Sound.giggle(this); Sound.scream(this); g.shake = 1; g.say(tr('她抬起頭了。快躲起來！', 'She raised her head. Hide, now!'), 4); }
      else if (this.state === 'away') { this.t -= dt; this.wander(sp * .5, dt, 2.5); if (this.t < 0) { this.state = 'follow'; this.t = 28; if (d > 14 && !g.canSee(this, 1)) this.behind(); } }
      else { this.t -= dt; if (d > 3.8 && !p.hidden && !look) this.go(p.x, p.z, sp, dt, 1.8); else if (!look) this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 5); if (this.t < 0 && !g.canSee(this, 1)) { this.state = 'away'; this.t = 14 + Math.random() * 10; this.spawnFar(10); } }
      this.humT -= dt; if (this.humT < 0) { this.humT = 5 + Math.random() * 3; this.state === 'follow' && Math.random() < .4 ? Sound.giggle(this) : Sound.hum(this); }
    } else if (this.state === 'scream') { this.t -= dt; this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 5); g.shake = Math.max(g.shake, .6); if (this.t < 0) { this.state = 'rage'; this.t = 16 / g.diff.gaze + 2; } }
    else {
      sp = 5.6 * S; this.t -= dt; if (!p.hidden && ((d < 16 && this.sees(p)) || !this.last || Math.random() < dt * .8)) this.last = { x: p.x, z: p.z };
      if (this.last) { const r = this.go(this.last.x, this.last.z, sp, dt, 1.2); if (r === 'there' || r === 'no') { this.last = p.hidden ? null : { x: p.x, z: p.z }; if (p.hidden) this.t -= dt * 3; } } else { this.t -= dt * 2; this.wander(2.5, dt, 1); }
      if (d < .95 && !p.hidden && this.w.los(this.x, this.z, p.x, p.z, 9)) this.kill();
      if (this.t < 0) { this.state = 'away'; this.t = 20; this.rage = 0; this.goal = this.last = null; g.say(tr('哼歌的聲音又回來了。', 'The humming is back.'), 3); }
    }
    this.animate(dt, sp);
  }
  // 出現在玩家背後的走廊
  behind() { const p = this.g.p, J = zoneTop(this.zone), c = []; for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if (this.passable(i, j) && this.w.at(i, j) !== DOOR) { const x = (i + .5) * T, z = (j + .5) * T, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l > 5 && l < 12 && (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / l < .2) c.push({ x, z }); } if (c.length) { const q = c[Math.floor(Math.random() * c.length)]; this.x = q.x; this.z = q.z; } }
  animate(dt, sp = 1) { this.gait(dt, sp, this.state === 'rage' ? 2.6 : 3.4); const mad = this.state === 'rage' || this.state === 'scream', k = Math.min(1, dt * 6); this.face2(mad); this.armsTo(mad ? -1.5 : 0, .1, mad ? -.2 : -.06, k, mad ? .25 : .05); this.neck.rotation.x = lerp(this.neck.rotation.x, mad ? -.25 : .5, k); this.neck.rotation.z = mad ? Math.sin(this.g.time * 31) * .14 : .3; this.torso.rotation.x = lerp(this.torso.rotation.x, mad ? .3 : .03, k); this.sync(dt); }
}

/* ───────── 魔神仔：不會殺人，會把靠近的人帶去別的地方 ───────── */
class Imp extends Walker {
  build() { this.use('imp'); this.state = 'roam'; this.t = 0; this.cool = 12; this.callT = 0; this.darkT = 0; }
  footfall() { Sound.step(.25, this); }
  hear(x, z, loud) { if (loud > 18 && Math.hypot(x - this.x, z - this.z) < 7) this.flee(); }
  flee() { this.state = 'flee'; this.t = 5; this.cool = 20; this.goal = this.randomGoal(14, this.g.p); Sound.giggle(this); }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 15; let sp = 1.6; this.moving = false; this.cool -= dt; this.wave = false; const lit = p.light && p.batt > 0; this.darkT = lit ? 0 : this.darkT + dt;
    if (this.state === 'flee') { sp = 4.6; this.t -= dt; this.wander(sp, dt, .5); if (this.t < 0) this.state = 'roam'; }
    else if (this.state === 'call') { this.t -= dt; this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 5); this.wave = true; this.callT -= dt; if (this.callT < 0) { this.callT = 3; Sound.giggle(this); } if (this.t < 0 || !see) { this.state = 'roam'; this.cool = 15; this.goal = null; } }
    else if (this.darkT > 7 && see && this.cool < 0) { sp = 3.1 * S; this.go(p.x, p.z, sp, dt, 1); }
    else { this.wander(sp, dt, 1.5); if (see && d > 4 && this.cool < 0 && g.canSee(this, .7)) { this.state = 'call'; this.t = 11; this.callT = 0; if (!this.met) { this.met = true; g.say(tr('有個矮小的東西在對你招手。別過去。丟東西可以嚇跑它。', 'Something small is beckoning you. Stay back. Throwing things scares it.'), 5); } } }
    if (d < (this.state === 'call' ? 2 : 1.2) && this.state !== 'flee' && !p.hidden && this.cool < 6 && this.w.los(this.x, this.z, p.x, p.z, 9)) { g.astray(this); this.cool = 40; this.state = 'roam'; } this.animate(dt, sp);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 4); const k = Math.min(1, dt * 7), t = this.g.time; this.torso.rotation.x = .3; this.neck.rotation.x = -.28; this.neck.rotation.z = Math.sin(t * 1.6) * .25; this.armsTo(-.3, .14, -.4, k, .25); if (this.wave) { const { a, f } = this.arms[1]; a.rotation.x = -1.7; a.rotation.z = .2; f.rotation.x = -.9 + Math.sin(t * 5) * .5; } this.sync(dt); }
}

/* ───────── 鬼學姐：只在暗處走動，用手電筒照她兩秒就會消失 ───────── */
class Senior extends Walker {
  build() { this.use('senior'); this.stepV = .2; this.state = 'roam'; this.burn = 0; this.callT = 4; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 17, beam = p.light && p.batt > 0 && g.lookingAt(this, 1.3, .36) && d < 15; let sp = 1.5 * S; this.moving = false;
    if (see) this.meet(tr('江怡萱學姐的聲音：「數據還沒跑完，不可以走。」用手電筒照她。', 'Yi-hsuan\'s voice: "The data isn\'t done. You can\'t leave." Keep your flashlight on her.'));
    if (beam) { this.burn += dt; this.shiver = 1; if (this.burn > 2) { Sound.scream(this); this.burn = 0; this.spawnFar(15); this.state = 'roam'; this.calm = 16; } }
    else { this.burn = Math.max(0, this.burn - dt * .5); this.shiver = 0; this.calm = (this.calm || 0) - dt; if (see && this.calm < 0) { sp = 3.5 * S; this.state = 'chase'; this.last = { x: p.x, z: p.z }; this.heat = 6; } if (this.state === 'chase') { this.heat -= dt; const r = this.go(this.last.x, this.last.z, sp, dt, 1.6); if (this.heat < 0 || (r !== 'move' && r !== 'door' && !see)) { this.state = 'roam'; this.goal = null; } } else this.wander(sp, dt, 2.5); this.touch(.9); }
    this.callT -= dt; if (this.callT < 0) { this.callT = 6 + Math.random() * 5; Sound.whisper(this); } this.animate(dt, sp);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 2.6); const ch = this.state === 'chase', k = Math.min(1, dt * 5), t = this.g.time, j = this.shiver ? Math.sin(t * 60) * .08 : 0; this.torso.rotation.set(.18 + j, 0, j); this.neck.rotation.set(.35, 0, .75 + Math.sin(t * .9) * .1 + j * 2); this.armsTo(ch ? -1.35 : -.08, .08, ch ? -.3 : -.15, k, .08); if (this.shiver) this.armsTo(-1.9, -.1, -1.6, .3); this.sync(dt); }
}

/* ───────── 殭屍學長：看不見，靠呼吸找人。憋氣他就停下來 ───────── */
class Zombie extends Walker {
  build() { this.use('zombie'); this.stiff = true; this.stepV = 0; this.state = 'roam'; this.t = 0; this.hopT = 1; this.air = 0; this.callT = 5; this.armsTo(-1.55, .02, -.04, 1); }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), sm = !g.holding && !p.hidden && d < (p.speed > 3 ? 13 : 9) && (d < 3.2 || this.w.los(this.x, this.z, p.x, p.z)); this.hopT -= dt; this.moving = false;
    if (d < 10 && g.canSee(this, 1.5)) this.meet(tr(`是家瑋學長。他的眼睛早就爛了，靠呼吸找人。${isTouch ? '按住「憋氣」' : '按住 Q 憋氣'}。`, `It's Chia-wei. His eyes are long gone. He hunts by breath. Hold ${isTouch ? '"Breath"' : 'Q'} to hold yours.`), 6);
    if (sm) { this.state = 'chase'; this.t = 2.2; this.last = { x: p.x, z: p.z }; } else if (this.state === 'chase') { this.t -= dt; if (this.t < 0) { this.state = 'sniff'; this.t = 4.5; Sound.sniff(this); } }
    if (g.holding && d < 4.5 && this.state === 'roam' && this.sniffed !== 1) { this.state = 'sniff'; this.t = 3.2; this.sniffed = 1; Sound.sniff(this); } if (d > 7) this.sniffed = 0;
    if (this.air <= 0 && this.hopT < 0 && this.state !== 'sniff') { this.air = .42; this.hopT = this.state === 'chase' ? .55 : 1.25; }
    if (this.air > 0) { this.air -= dt; const v = (this.state === 'chase' ? 7.6 : 3.4) * S; if (this.state === 'chase') this.go(this.last.x, this.last.z, v, dt, .4); else this.wander(v, dt, 1.2); if (this.air <= 0) { Sound.thud(this); if (d < 5) g.shake = Math.max(g.shake, .22); } }
    if (this.state === 'sniff') { this.t -= dt; this.dir += Math.sin(g.time * 1.8) * dt * 1.2; if (this.t < 0) { this.state = 'roam'; for (let i = 0; i < 14; i++) { this.goal = this.randomGoal(10, p); if (!this.goal || (this.goal.x - this.x) * (p.x - this.x) + (this.goal.z - this.z) * (p.z - this.z) < 0) break; } this.waitT = 0; } } if (!g.holding || d < .5) this.touch(.9); this.callT -= dt; if (this.callT < 0) { this.callT = 6 + Math.random() * 5; Sound.sniff(this); }
    this.sync(dt); const k = this.air > 0 ? Math.sin((1 - this.air / .42) * Math.PI) : 0; this.root.position.y = k * .2; for (const { a, f } of this.legs) { a.rotation.x = -k * .35 - .02; f.rotation.x = k * .6 + .04; } this.torso.rotation.x = -.02 + k * .1; this.neck.rotation.set(this.state === 'sniff' ? -.2 + Math.sin(g.time * 9) * .05 : .05, 0, Math.sin(g.time * .7) * .1); this.armsTo(-1.55 + k * .12, .02, -.04, .3); this.h.fu.rotation.x = -k * .5 + Math.sin(g.time * 2) * .05;
  }
  footfall() { }
}

/* ───────── 異形教官：未開放區域。哨聲一響就點名，沒進教室的人會被找到 ───────── */
class Instructor extends Walker {
  build() { this.use('instructor'); this.stepV = 1; this.phase = 'walk'; this.t = 14; this.crawl = 0; this.cnt = 0; this.state = 'roam'; }
  spawnFar(f) { super.spawnFar(f); this.sync(0); }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 15, inHall = this.w.at(Math.floor(p.x / T), Math.floor(p.z / T)) !== ROOM && !p.hidden; this.t -= dt; this.moving = false; let sp = 1.5 * S;
    if (this.phase === 'walk' && this.t < 0) { this.phase = 'call'; this.t = 9; this.cnt++; Sound.whistle(); Sound.schoolBell(); this.w.turnPupils(p); g.say(this.cnt < 3 ? tr('「點名！」九秒內進教室。留在走廊上的人，他都看得見。', '"ROLL CALL!" Get inside a classroom within nine seconds. He sees everyone left in the hallway.') : tr('「點名！」', '"ROLL CALL!"'), 6); g.noiseV = 1; }
    else if (this.phase === 'call' && this.t < 0) { this.phase = 'sweep'; this.t = 13; Sound.growl(); }
    else if (this.phase === 'sweep' && this.t < 0) { this.phase = 'walk'; this.t = (g.rollDone ? 13 : 22) + Math.random() * 8; Sound.whistle(this); this.w.turnPupils(null); this.state = 'roam'; this.goal = null; }
    if (this.phase === 'call') { this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 3); this.state = 'call'; }
    else if (this.phase === 'sweep' && inHall) { this.state = 'chase'; this.last = { x: p.x, z: p.z }; sp = 6.3 * S; this.go(p.x, p.z, sp, dt, 2); }
    else if (see) { this.state = 'chase'; this.heat = 5; this.last = { x: p.x, z: p.z }; sp = 4.15 * S; this.go(p.x, p.z, sp, dt, 1.4); this.meet(tr('他的帽子底下沒有眼睛，整張臉是一張嘴。', 'Beneath the cap there are no eyes. The whole face is a mouth.')); }
    else if (this.state === 'chase') { this.heat = (this.heat || 0) - dt; sp = 3.6 * S; const r = this.go(this.last.x, this.last.z, sp, dt, 2); if (this.heat < 0 || (r !== 'move' && r !== 'door')) { this.state = 'roam'; this.goal = null; } }
    else { if (!this.goal && Math.random() < .5) this.goal = this.randomGoal(6, p) || null; this.wander(sp, dt, 1.6); }
    this.touch(1.15); this.grT = (this.grT || 4) - dt; if (this.grT < 0) { this.grT = this.state === 'chase' ? 2 : 7; Sound.growl(this); } this.crawl = lerp(this.crawl, this.phase === 'sweep' && this.state === 'chase' ? 1 : 0, dt * 4); this.animate(dt, sp);
  }
  animate(dt, sp = 1) { const g = this.g, t = g.time, ch = this.state === 'chase', k = Math.min(1, dt * 6), [i, j] = this.tile(), low = this.w.at(i, j) === DOOR ? .5 : 0, c = this.crawl || 0; this.gait(dt, sp, 1.45); this.torso.rotation.x = lerp(this.torso.rotation.x, .14 + c * .95 + low * .6 + (ch ? .25 : 0), k); this.neck.rotation.set(-c * .9 + (this.state === 'call' ? -.4 : .1), 0, Math.sin(t * (ch ? 19 : .9)) * (ch ? .16 : .1)); this.armsTo(ch ? -1.5 : -.12, .12 + c * .25, ch ? -.5 : -.25, k, ch ? .6 : .12); this.h.extra.forEach(({ g: q, s, y }, n) => { const w = Math.sin(this.ph * 1.3 + n * 1.6), o = this.state === 'call' ? 1 : 0; q.rotation.set((ch ? w * .7 - c * .5 : Math.sin(t * .8 + n) * .08), s * (ch ? -.5 : -.95 + Math.sin(t * .6 + n * 2) * .1 + o * .8), s * (o * .55 + (ch ? w * .3 : 0) - .12)); }); this.sync(dt); this.root.position.y = -c * .28; }
}

/* ───────── 鬼娃娃：看到她要打招呼，不理她會生氣 ───────── */
class Doll extends Walker {
  build() { this.use('doll'); this.state = 'sit'; this.miss = 0; this.wait = 0; this.t = 12; for (const { a, f } of this.legs) { a.rotation.x = -1.5; f.rotation.x = .25; } this.armsTo(-.35, .1, -.3, 1); this.neck.rotation.z = .3; this.body.position.y = -.24; }
  update(dt) {
    const g = this.g, p = g.p, d = this.distTo(p), seen = g.canSee(this, .5) && d < 11; this.moving = false;
    if (this.state === 'sit') {
      if (seen && !this.noticed) { this.noticed = true; this.wait = 9 / g.diff.gaze; Sound.giggle(this); this.meet(tr('那個娃娃在看你。走過去跟她打招呼。', 'That doll is watching you. Go and say hello.')); }
      if (this.noticed) { this.wait -= dt; this.neck.rotation.y = clamp(Math.atan2(Math.sin(Math.atan2(p.x - this.x, p.z - this.z) - this.dir), Math.cos(Math.atan2(p.x - this.x, p.z - this.z) - this.dir)), -1.4, 1.4); if (this.wait < 0) { this.miss++; Sound.sting(); Sound.giggle(); g.blackout(6); g.noise(p.x, p.z, 26); g.say(this.miss >= 3 ? tr('「你都不理我。」', '"You never say hello."') : tr('燈滅了。有人在笑：「為什麼不理我？」', 'Lights out. Someone giggles: "Why won\'t you say hi?"'), 5); if (this.miss >= 3) { const a = p.yaw; this.x = p.x - Math.sin(a) * .7; this.z = p.z - Math.cos(a) * .7; this.kill(); return; } this.move(); } }
    } else { this.t -= dt; if (this.t < 0) this.move(); }
    this.sync(dt);
  }
  greet() { Sound.giggle(this); this.g.say(pick([tr('「你好。」她把一顆電池推給你。', '"Hello." She nudges a battery toward you.'), tr('「下次還要跟我打招呼喔。」', '"Say hello next time, too."')]), 4); this.g.p.batt = Math.min(1, this.g.p.batt + .25); this.miss = Math.max(0, this.miss - 1); this.state = 'gone'; this.noticed = false; this.t = 22; this.x = -99; }
  move() { const p = this.g.p, c = []; for (const q of this.w.rooms) if (q.zone === this.zone && !q.lvl) for (const [i, j] of q.tiles) if (!this.w.block[j * W + i]) c.push([i, j]); const J = zoneTop(this.zone); for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if (this.w.at(i, j) === HALL) c.push([i, j]); const ok = c.map(([i, j]) => ({ x: (i + .5) * T, z: (j + .5) * T })).filter(q => { const l = Math.hypot(q.x - p.x, q.z - p.z); return l > 7 && l < 18 && !this.w.los(p.x, p.z, q.x, q.z); }); const q = pick(ok); if (q) { this.x = q.x; this.z = q.z; this.dir = Math.random() * 6.28; } this.noticed = false; this.state = 'sit'; }
  spawnFar() { this.move(); }
}

/* ───────── 長頸女：身體不動，頭沿著走廊找人；關門夾住脖子就會縮回去 ───────── */
class LongNeck extends Walker {
  build() {
    this.use('longneck'); this.state = 'idle'; this.t = 6; this.path = []; this.len = 0; this.max = 24; this.w.group.add(this.h.far); this.head = this.h.farHead; this.hx = 0; this.hz = 0; this.N = 110; const n = this.N, R = 9, g = this.tube = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * R * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * R * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * R * 3).fill(.15), 3)); const ix = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < R; k++) { const a = i * R + k, b = i * R + (k + 1) % R; ix.push(a, b, a + R, b, b + R, a + R); } g.setIndex(ix); this.neckM = part(g, flesh(this.uB, { rough: .45, vein: 1.3, sss: .6 })); this.neckM.frustumCulled = false; this.w.group.add(this.neckM); this.R = R;
  }
  remove() { super.remove(); this.w.group.remove(this.h.far); disposeTree(this.h.far); this.w.group.remove(this.neckM); this.tube.dispose(); }
  spawnFar(f) { const q = pick(this.w.rooms.filter(r => r.zone === this.zone && !r.lvl && Math.hypot((r.tiles[4][0] + .5) * T - this.g.p.x, (r.tiles[4][1] + .5) * T - this.g.p.z) > 10)); const t = q ? pick(q.tiles.filter(([i, j]) => !this.w.block[j * W + i])) : null; if (t) { this.x = (t[0] + .5) * T; this.z = (t[1] + .5) * T; } else super.spawnFar(f); this.reset(); }
  reset() { this.hx = this.x; this.hz = this.z; this.path = [{ x: this.x, z: this.z }]; this.len = 0; this.state = 'idle'; this.t = 5; }
  passable(i, j) { if (!super.passable(i, j)) return false; const d = this.w.doorAt.get(j * W + i); return !d || d.t > .5 || this.body2; }
  distTo(p) { return Math.hypot(p.x - this.hx, p.z - this.hz); }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, bx = this.x, bz = this.z; this.t -= dt; const see = !p.hidden && this.distTo(p) < 13 && this.w.los(this.hx, this.hz, p.x, p.z);
    for (let i = 4; i < this.path.length; i += 2) { const q = this.path[i], D = this.w.doorAt.get(Math.floor(q.z / T) * W + Math.floor(q.x / T)); if (D && D.t < .5 && this.state !== 'back') { this.state = 'back'; Sound.scream({ x: this.hx, z: this.hz }); g.say(tr('門夾住了它的脖子，頭縮回去了。', 'The door caught its neck. The head snaps back.'), 4); this.cool = 30; } }
    if (this.state === 'idle' && this.t < 0) { this.state = 'seek'; this.goal = null; for (const D of this.w.doors) if (!D.gate && D.unlocked && Math.hypot(D.x - bx, D.z - bz) < 7 && !D.open) g.setDoor(D, true); }
    if (this.state === 'seek') {
      if (see) { this.meet(tr('那只是頭，後面是一整條脖子。跑出它的長度，或關門夾住。', 'That\'s only the head, on a very long neck. Outrun its reach, or slam a door on it.')); this.goal = { x: p.x, z: p.z }; this.hot = 3; } this.hot = (this.hot || 0) - dt; if (!this.goal) { this.goal = Math.random() < .5 && Math.hypot(p.x - bx, p.z - bz) < 26 ? { x: p.x, z: p.z } : this.randomGoalNear(); }
      this.x = this.hx; this.z = this.hz; const r = this.go(this.goal.x, this.goal.z, (this.hot > 0 ? 4.1 : 2.1) * S, dt, 1e9); this.hx = this.x; this.hz = this.z; this.x = bx; this.z = bz; if (r === 'there' || r === 'no') this.goal = null;
      const l = this.path[this.path.length - 1]; if (Math.hypot(l.x - this.hx, l.z - this.hz) > .22) { this.path.push({ x: this.hx, z: this.hz }); this.len += .22; } if (this.len > this.max) { this.state = 'back'; this.cool = 9; }
      if (this.distTo(p) < .85 && !p.hidden && this.w.los(this.hx, this.hz, p.x, p.z, 9)) { this.kill(); return; }
    } else if (this.state === 'back') { let k = Math.ceil(dt * 40); while (k-- > 0 && this.path.length > 1) { this.path.pop(); this.len -= .22; } const l = this.path[this.path.length - 1]; this.hx = l.x; this.hz = l.z; if (this.path.length < 2) { this.reset(); this.t = this.cool; if (Math.random() < .6) this.spawnFar(10); } }
    this.animate(dt);
  }
  randomGoalNear() { this.x = this.hx; this.z = this.hz; const q = this.randomGoal(); return q; }
  animate(dt) { const bx = this.path[0] ? this.path[0].x : this.x, bz = this.path[0] ? this.path[0].z : this.z; this.x = bx; this.z = bz; this.sync(dt); const t = this.g.time, H0 = this.h.ty, n = this.N, P = this.path, A = this.tube.attributes.position.array, Nn = this.tube.attributes.normal.array, pt = i => { const u = i / (n - 1), q = u * (P.length - 1), a = Math.floor(q), f = q - a, m = P[a] || P[0], b = P[Math.min(P.length - 1, a + 1)] || m, s = u * this.len; return [lerp(m.x, b.x, f) + Math.sin(s * 1.3 + t * 1.4) * .16 * Math.min(1, s), H0 + .02 + Math.min(.22, u * .4) + Math.sin(s * .9 + t) * .18 * Math.min(1, s), lerp(m.z, b.z, f) + Math.cos(s * 1.1 + t * 1.2) * .16 * Math.min(1, s)]; }; let a = pt(0); for (let i = 0; i < n; i++) { const b = pt(Math.min(n - 1, i + 1)); let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz); if (l < 1e-4) { dx = 0; dy = 1; dz = 0; } else { dx /= l; dy /= l; dz /= l; } let ux = -dz, uz = dx, ul = Math.hypot(ux, uz); if (ul < .05) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul; const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux, r = .042 + Math.sin(i * 1.9) * .004; for (let k = 0; k < this.R; k++) { const q = k / this.R * 6.2832, c = Math.cos(q), s = Math.sin(q), o = (i * this.R + k) * 3, X = ux * c + vx * s, Y = vy * s, Z = uz * c + vz * s; A[o] = a[0] + X * r; A[o + 1] = a[1] + Y * r; A[o + 2] = a[2] + Z * r; Nn[o] = X; Nn[o + 1] = Y; Nn[o + 2] = Z; } a = b; } this.tube.attributes.position.needsUpdate = this.tube.attributes.normal.needsUpdate = true; const e = pt(n - 1), p = this.g.p; this.h.far.position.set(e[0], e[1] + .1, e[2]); this.h.far.rotation.set(0, Math.atan2(p.x - e[0], p.z - e[2]), Math.sin(t * .9) * .3); this.armsTo(-.2, .06, -.3, .1); }
}

/* ───────── 選擇題型的鬼共用：靠近時開口問話 ───────── */
class Asker extends Walker {
  approach(dt, sp, range) { const p = this.g.p, S = this.g.diff.speed, d = this.distTo(p), see = this.sees(p) && d < 16; this.cool = (this.cool || 0) - dt; if (this.mad) { if ((this.windup -= dt) > 0) return see; this.go(p.x, p.z, 5 * S, dt, 1); this.touch(.95); if (p.hidden || (this.madT -= dt) < 0) { this.mad = false; this.cool = 25; } return see; } if (see && this.cool < 0) { this.go(p.x, p.z, sp * 1.5 * S, dt, 1.5); if (d < range) return 'ask'; } else this.wander(sp * S, dt, 1.8); return see; }
  rageUp() { this.mad = true; this.windup = 1.2; this.madT = 14; Sound.scream(this); this.g.shake = 1; }
}

/* ───────── 裂口女：「我漂亮嗎？」 ───────── */
class Kuchi extends Asker {
  build() { this.use('kuchi'); this.stepV = .7; this.snT = 3; }
  update(dt) {
    this.moving = false; const g = this.g, r = this.approach(dt, 1.5, 2.3); this.snT -= dt; if (this.snT < 0) { this.snT = this.mad ? .5 : 3.5; Sound.snip(this); }
    if (r === 'ask') { this.meet(tr('她戴著口罩，手裡拿著剪刀。', 'She wears a mask. There are scissors in her hand.'), 3); const so = [tr('普普通通', 'So-so'), 1], opts = n => [[n ? tr('還是很漂亮', 'Still pretty') : tr('漂亮', 'Yes, pretty'), 0], so, [tr('不漂亮', 'No'), 2]].concat(g.inv.candy ? [[tr('給她麥芽糖', 'Offer malt candy'), 3]] : []);
      const end = v => { if (v === 1) { g.say(tr('她愣住了，歪著頭走開。', 'She falters, tilts her head, and walks away.'), 4); this.cool = 45; this.goal = this.randomGoal(12, g.p); } else if (v === 3) { g.inv.candy--; g.say(tr('她蹲下來撿糖吃。快走。', 'She crouches to gather the candy. Go.'), 4); this.cool = 80; } else { this.face2(true); this.rageUp(); } };
      g.ask(tr('「我漂亮嗎？」', '"Am I pretty?"'), opts(0), 7, v => { if (v === 0) { this.face2(true); Sound.sting(); g.ask(tr('她拿下口罩。「這樣……也漂亮嗎？」', 'She takes off the mask. "Even… like this?"'), opts(1), 6, end); } else end(v); }); }
    if (!this.mad && this.cool > 0 && this.cool < 40) this.face2(false); this.animate(dt, this.mad ? 5 : 1.8);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 2.6); const k = Math.min(1, dt * 6), t = this.g.time; this.torso.rotation.x = this.mad ? .3 : .06; this.neck.rotation.set(.1, 0, Math.sin(t * .8) * .2); this.armsTo(this.mad ? -1.9 : -.1, .1, this.mad ? -.5 : -.2, k, this.mad ? .5 : .15); this.sync(dt); }
}

/* ───────── 無頭部隊：沿走廊行軍，遇到人會問口令 ───────── */
const WORDS = [['山河', 'Mountain'], ['梅花', 'Plum Blossom'], ['鐵橋', 'Bridge'], ['大坑', 'Dakeng'], ['夜霧', 'Fog'], ['白鷺', 'Egret'], ['櫻花', 'Cherry Blossom'], ['新中國萬歲', 'Long Live New China']], WRONG = 6;   // 最後兩個永遠是錯的
class Troop extends Asker {
  build() { this.use('soldier'); this.name = 'troop'; this.trail = []; this.men = [this.h]; for (let i = 1; i < 6; i++) { const h = LOOKS.soldier(this.uB); this.root.add(h.root); this.men.push(h); } this.head = this.h.B.neck; this.stT = 0; this.headY = 1.4; }
  spawnFar(f) { super.spawnFar(f); this.trail = [{ x: this.x, z: this.z }]; }
  update(dt) {
    this.moving = false; const g = this.g, p = g.p, r = this.approach(dt, 1.55, 4.2); if (this.cool > 0 && !this.mad && this.waitT > .4) this.waitT = .4;
    if (r === 'ask') { this.meet(tr('皮靴聲停了。領口上面什麼都沒有。', 'The boots stop. There is nothing above the collars.'), 3); const w = this.w.word, o = [w, WRONG, WRONG + 1].sort(() => Math.random() - .5); g.ask(tr('「口令！」', '"Password!"'), o.map(i => [tr(...WORDS[i]), i === w ? 1 : 0]), 8, v => { if (v === 1) { g.say(tr('他們敬了禮，繼續往前走。', 'They salute and march on.'), 4); Sound.boots(this); this.cool = 60; this.salute = 16; } else { g.say(tr('槍栓拉動的聲音。', 'Rifle bolts slide back.'), 3); this.rageUp(); } }); }
    this.salute = (this.salute || 0) - dt; if (!p.hidden && this.salute < 0) for (const h of this.men)   // 答對口令後，隊伍從身邊走過不會撞死人
      if (h.wx != null && Math.hypot(h.wx - p.x, h.wz - p.z) < .75 && this.w.los(h.wx, h.wz, p.x, p.z, 9)) { this.kill(); return; }
    const l = this.trail[0]; if (!l || Math.hypot(l.x - this.x, l.z - this.z) > .1) { this.trail.unshift({ x: this.x, z: this.z }); if (this.trail.length > 70) this.trail.pop(); } this.stT -= dt; if (this.stT < 0 && this.moving) { this.stT = this.mad ? .3 : .55; Sound.boots(this); } this.sync(dt);
  }
  footfall() { }
  sync(dt) { this.root.position.set(0, 0, 0); this.root.rotation.y = 0; this.w.ambient(this.x, this.z, this.uB.value); this.ph += (this.moving ? (this.mad ? 10 : 5.7) : 0) * dt; this.amp = lerp(this.amp, this.moving ? 1 : 0, .15); const T0 = this.trail; this.men.forEach((h, n) => { const q = n ? T0[n * 11] : this; h.root.visible = !!q; if (!q) { h.wx = null; return; } const nx = n ? T0[Math.max(0, n * 11 - 4)] : null; if (n && Math.hypot(nx.x - q.x, nx.z - q.z) > .05) h.wd = Math.atan2(nx.x - q.x, nx.z - q.z); else if (!n) h.wd = this.dir; h.wx = q.x; h.wz = q.z; h.root.position.set(q.x, -Math.abs(Math.sin(this.ph)) * .03 * this.amp, q.z); h.root.rotation.y = h.wd || 0; for (const { a, f, s } of h.legs) { const w = this.ph + (s > 0 ? Math.PI : 0); a.rotation.x = -Math.sin(w) * .5 * this.amp; f.rotation.x = Math.max(0, Math.cos(w)) * .8 * this.amp; } for (const { a, f, s } of h.arms) { a.rotation.x = Math.sin(this.ph + (s > 0 ? Math.PI : 0)) * .5 * this.amp * (this.mad ? 0 : 1) + (this.mad ? -1.2 : 0); a.rotation.z = s * .06; f.rotation.x = -.25; } }); }
}

/* ───────── 紅衣新娘：撿了紅包才會追你，放回喜堂供桌就會停 ───────── */
class Bride extends Walker {
  build() { this.use('bride'); this.stepV = 0; this.humT = 3; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p); this.moving = false; let sp = 1.1;
    if (g.inv.red) { sp = (2.15 + Math.min(1.3, (this.age = (this.age || 0) + dt) * .012)) * S; if (!p.hidden) this.go(p.x, p.z, sp, dt, .1); else this.wander(1, dt, .5); if (d < 14) this.meet(tr('你收了紅包，就是答應了。把紅包放回喜堂的供桌。', 'You took the envelope, so you said yes. Return it to the altar in the Bridal Hall.'), 6); this.touch(.9); }
    else { this.age = 0; this.wander(sp, dt, .1); if (d < 6 && g.canSee(this, 1.4)) this.meet(tr('地上的紅包，不要撿。', 'Do not pick up the red envelope.')); }
    this.humT -= dt; if (this.humT < 0) { this.humT = g.inv.red ? 4 : 9; Sound.suona(this); } this.animate(dt, sp);
  }
  animate(dt, sp = 1) { this.gait(dt, sp, 1.6); this.body.position.y = .05 + Math.sin(this.g.time * 1.5) * .03; this.body.rotation.z = 0; const k = Math.min(1, dt * 3); this.armsTo(this.g.inv && this.g.inv.red ? -1.3 : -.55, -.02, this.g.inv && this.g.inv.red ? -.15 : -1.25, k); this.neck.rotation.x = .15; this.h.veil.visible = this.g.killer !== this; this.sync(dt); }
}

/* ───────── 銅像：一二三木頭人，它轉頭看你的時候不能動 ───────── */
class Statue extends Walker {
  build() { this.use('statue'); this.state = 'back'; this.t = 4; this.stepV = 1.3; }
  spawnFar() { const q = this.w.rides.find(r => r.kind === 'plaza'); if (q && !this.home) { this.home = q; this.x = q.x; this.z = q.z; this.y = 1.3; } else super.spawnFar(12); }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, d = this.distTo(p), near = d < 15 && !p.hidden && this.w.los(this.x, this.z, p.x, p.z, this.y ? 1.35 : 1.5); this.moving = false; const h = this.h, to = Math.atan2(p.x - this.x, p.z - this.z);
    if (this.mad) { this.y = Math.max(0, (this.y || 0) - dt * 2); this.madT -= dt; if (!p.hidden) this.go(p.x, p.z, 3.9 * S, dt, .6); this.touch(1); if (this.madT < 0 || p.hidden) { this.mad = false; this.state = 'back'; this.t = 6; } }
    else if (near) { this.meet(tr('銅像轉頭的時候，不要動。', 'When the statue turns its head, do not move.')); this.t -= dt; if (this.t < 0) { this.state = this.state === 'back' ? 'warn' : this.state === 'warn' ? 'look' : 'back'; this.t = { warn: .9, look: 2.6, back: 3 + Math.random() * 2.5 }[this.state]; if (this.state === 'warn') Sound.bronze(this); } if (this.state === 'look' && (p.speed > .35 || g.turn > 1.6)) { this.mad = true; this.madT = 11; Sound.bronze(this); Sound.sting(); g.say(tr('它走下來了。', 'It steps down.'), 3); } }
    else { this.state = 'back'; this.t = 2; if (!this.y && d > 9 && !g.canSee(this, 1.5)) this.wander(1.2, dt, 1); }
    const look = this.state !== 'back' || this.mad, rel = Math.atan2(Math.sin(to - this.dir), Math.cos(to - this.dir)); this.neck.rotation.y = lerp(this.neck.rotation.y, look ? clamp(rel, -2.9, 2.9) : clamp(-rel, -1.2, 1.2), Math.min(1, dt * 5)); for (const e of h.glow) e.visible = this.state === 'look' || !!this.mad; this.gait(dt, 3.9, 1.7); this.armsTo(this.mad ? -.9 : -.05, .08, this.mad ? -.6 : -.1, Math.min(1, dt * 3)); this.sync(dt); this.root.position.y = this.y || 0;
  }
  footfall() { Sound.bronze(this, .5); }
}

/* ───────── 飛蛾人：追光。關掉手電筒它就找不到你 ───────── */
class Moth extends Walker {
  build() { this.use('moth'); this.state = 'perch'; this.y = 13; this.on = 0; this.t = 0; this.flT = 0; const q = this.w.rides.find(r => r.kind === 'tower'); this.px = q ? q.x : 20; this.pz = q ? q.z : 20; this.x = this.px; this.z = this.pz; }
  spawnFar() { this.x = this.px; this.z = this.pz; this.y = 14.2; this.state = 'perch'; this.on = 0; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, lit = p.light && p.batt > 0 && !p.hidden, out = this.w.at(Math.floor(p.x / T), Math.floor(p.z / T)) === HALL, d = this.distTo(p); this.t += dt; this.moving = false;
    if (this.state === 'perch') { this.x = lerp(this.x, this.px, dt); this.z = lerp(this.z, this.pz, dt); this.y = lerp(this.y, 14.2, dt * .8); this.face(Math.atan2(p.x - this.x, p.z - this.z), dt * 2); this.on = lit && out ? this.on + dt : Math.max(0, this.on - dt * 2); if (this.on > 2 && !this.met) { this.met = true; Sound.sting(); g.say(tr('水塔頂端有一對紅眼睛。它在看你的光。關燈。', 'Two red eyes on top of the water tower, watching your light. Turn it off.'), 6); } if (this.on > 7 / g.diff.gaze) { this.state = 'dive'; Sound.screech(this); this.last = { x: p.x, z: p.z }; } }
    else if (this.state === 'dive') { if (lit && out) this.last = { x: p.x, z: p.z }; const dx = this.last.x - this.x, dz = this.last.z - this.z, l = Math.hypot(dx, dz) || 1, v = Math.min(l, 9.5 * S * dt); this.x += dx / l * v; this.z += dz / l * v; this.y = lerp(this.y, l < 7 ? .5 : 5, dt * 2.4); this.face(Math.atan2(dx, dz), dt * 6); if (d < 1.15 && this.y < 1.9 && !p.hidden && out) { this.kill(); return; } if (l < .4) { this.state = 'circle'; this.t = 0; } }
    else { const a = this.t * 1.3; this.x = lerp(this.x, this.last.x + Math.cos(a) * 6, dt * 2); this.z = lerp(this.z, this.last.z + Math.sin(a) * 6, dt * 2); this.y = lerp(this.y, 4.2, dt * 2); this.dir = -a; if (lit && out && d < 16) { this.state = 'dive'; Sound.screech(this); } else if (this.t > 5) { this.state = 'perch'; this.on = 0; } }
    this.flT -= dt; if (this.state !== 'perch' && this.flT < 0) { this.flT = .33; Sound.flap(this); } this.animate(dt); this.root.position.y = this.y;
  }
  animate(dt) { const f = this.state !== 'perch', t = this.g.time, a = f ? Math.sin(t * 19) * .8 : .9 + Math.sin(t * 1.2) * .06; for (const { pv, s } of this.h.wings) pv.rotation.y = -s * a * (f ? 1 : -1) * .9 + s * (f ? .1 : 0); this.torso.rotation.x = f ? .7 : .25; this.neck.rotation.x = f ? -.7 : .2; for (const { a: l, f: q } of this.legs) { l.rotation.x = f ? .5 : -.9; q.rotation.x = f ? .5 : 1.3; } this.armsTo(f ? -1.2 : -.5, .2, -.7, .2); this.sync(dt); }
}

/* ───────── 百鬼夜行 ───────── */
class Parade extends Shut {
  build() {
    this.name = 'parade'; this.trail = []; this.drumT = 0; this.crew = []; const M = (c, o) => this.mat(Object.assign({ color: lin(c), roughness: .8, side: 2 }, o));
    const robe = ['#1f1e26', '#3a1512', '#2a2a22'].map(c => M(c, { map: Tex.grime(35, '#ddd') })), mask = M('#6f6756', { roughness: .5 }), dark = M('#060404'), red = M('#4d140f', { map: Tex.grime(34, '#ddd') }), straw = M('#6b5835', { map: Tex.grime(33, '#ddd') }), paper = Tex.lamp || (Tex.lamp = Object.assign(new THREE.CanvasTexture(Tex.canvas(256, 256, (q, w) => { const G = q.createLinearGradient(0, 0, 0, w); G.addColorStop(0, '#3a2a20'); G.addColorStop(.45, '#a89a88'); G.addColorStop(.62, '#fff'); G.addColorStop(1, '#4a3428'); q.fillStyle = G; q.fillRect(0, 0, w, w); for (let i = 0; i < 70; i++) { const x = i * 97 % 256, y = i * 61 % 256, r = 8 + i * 13 % 34, g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(24,8,4,.38)'); g.addColorStop(1, 'rgba(24,8,4,0)'); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); } q.fillStyle = '#080302'; for (let i = 0; i < 5; i++) { const x = i * 83 % 256, y = 60 + i * 47 % 120; q.beginPath(); for (let k = 0; k < 9; k++) q.lineTo(x + Math.cos(k * .7) * (7 + k * 5 % 11), y + Math.sin(k * .7) * (10 + k * 7 % 17)); q.fill(); } })), { encoding: THREE.sRGBEncoding, keep: true })), glow = new THREE.MeshBasicMaterial({ color: lin('#e8763a'), map: paper }), glowR = new THREE.MeshBasicMaterial({ color: lin('#c22c18'), map: paper });
    const lantern = (m, s = 1) => { const g = new THREE.Group(); g.add(part(new THREE.SphereGeometry(.13 * s, 16, 12), m, 0, 0, 0, 1, 1.3, 1)); for (const y of [-.165, .165]) g.add(part(new THREE.CylinderGeometry(.06 * s, .06 * s, .03, 12), dark, 0, y * s, 0)); for (let i = -2; i <= 2; i++) { const q = part(new THREE.TorusGeometry(.13 * s * Math.sqrt(1 - i * i / 9), .004, 4, 18), dark, 0, i * .055 * s, 0); q.rotation.x = Math.PI / 2; g.add(q); } return g; };
    for (let n = 0; n < 9; n++) {
      const g = new THREE.Group(), type = n === 0 ? 0 : [0, 1, 0, 2][n % 4]; this.root.add(g);
      if (type === 0) { // 戴面具、斗笠的長袍行者
        const H0 = n ? 1.35 + (n % 3) * .16 : 1.72; const rb = new THREE.CylinderGeometry(.15, .34, H0 * .84, 40, 16, true).translate(0, H0 * .42, 0), p = rb.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 8 + n) * .08 * (1 - y / H0); p.setXYZ(i, x * k, y, z * k); } g.add(part(smooth(rb), robe[n % 3]), part(new THREE.SphereGeometry(.19, 16, 10), robe[n % 3], 0, H0 * .83, 0, 1.15, .5, .85));
        const h = new THREE.Group(); h.position.y = H0; g.add(h); const o = [{ grin: 2.4, open: .9, eye: 1.6, sock: 1.7, teeth: 17, fang: .012, gaunt: 1.2 }, { open: 1.6, eye: 1.8, sock: 1.8, teeth: 11, gaunt: 1.5, nose: .3 }, { slit: 1, open: .8, teeth: 19, eye: 1.4, sock: 1.6, nose: 1.8, gaunt: .8 }][n % 3], H = Object.assign({ noEye: 1, mouth: .038, color: '#a39a86', dark: '#050303', lip: '#3a0c08', toothC: '#6d5a34', age: 1.2 }, o), hd = new THREE.Group(); hd.add(...humHead('pa' + n % 3, H, this.uB, { rough: .45, wet: .3 })); hd.scale.setScalar(1.25); h.add(hd, part(new THREE.ConeGeometry(.33, .17, 26, 1, true), straw, 0, .2, 0)); if (n === 0) this.head = h;
        const pole = part(new THREE.CylinderGeometry(.012, .012, .75, 6), dark, .27, H0 * .75, .3); pole.rotation.x = 1.2; const la = lantern(n % 2 ? glow : glowR); la.position.set(.27, H0 * .62, .62); g.add(pole, la, part(new THREE.SphereGeometry(.05, 8, 6), mask, .25, H0 * .72, .1));
      } else if (type === 1) { // 唐傘
        // 破傘：傘骨外露、裂開的嘴裡長牙、一顆充血的人眼、垂到地上的舌頭
        const c = new THREE.ConeGeometry(.4, 1, 32, 14, true), cp = c.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(z, x), t = .5 - y, k = 1 - Math.pow(Math.abs(Math.sin(a * 4 + .8)), .6) * .16 * t; cp.setXYZ(i, x * k, y - (t > .97 ? .05 + .13 * Math.abs(Math.sin(a * 7.3 + n) * Math.sin(a * 3.1)) : 0), z * k); } c.computeVertexNormals();
        const flesh = M('#3a1512', { roughness: .3 }), tooth = M('#8d7a4c', { roughness: .4 }), bone = M('#241a12'), eyeT = Tex.kasa || (Tex.kasa = Object.assign(new THREE.CanvasTexture(Tex.canvas(256, 128, (q, w, e) => { q.fillStyle = '#a39680'; q.fillRect(0, 0, w, e); q.strokeStyle = 'rgba(120,14,8,.75)'; for (let i = 0; i < 46; i++) { const a = i * .137 * Math.PI, r = 60 + (i * 37 % 60); q.lineWidth = .8 + i % 3 * .7; q.beginPath(); q.moveTo(128 + Math.cos(a) * 130, 64 + Math.sin(a) * 90); q.quadraticCurveTo(128 + Math.cos(a + .3) * r, 64 + Math.sin(a + .2) * r * .6, 128 + Math.cos(a) * 34, 64 + Math.sin(a) * 30); q.stroke(); } const G = q.createRadialGradient(128, 64, 4, 128, 64, 30); G.addColorStop(0, '#020101'); G.addColorStop(.3, '#060202'); G.addColorStop(.36, '#5e4a22'); G.addColorStop(.85, '#2c1c0c'); G.addColorStop(1, 'rgba(60,20,12,0)'); q.fillStyle = G; q.beginPath(); q.arc(128, 64, 30, 0, 7); q.fill(); })), { encoding: THREE.sRGBEncoding, keep: true }));
        const eye = part(new THREE.SphereGeometry(.105, 24, 16, 0, Math.PI, .6, 1.94), M('#b3a596', { map: eyeT, roughness: .12 }), 0, 1.06, .175, 1, .8, .7); g.add(part(c, red, 0, 1.1, 0), eye);
        for (const s of [-1, 1]) { const l = part(new THREE.SphereGeometry(.117, 24, 8, 0, 6.3, 0, 1.2), flesh, 0, 1.06 + s * .004, .17, 1, s * .78, .78); l.rotation.z = .12; g.add(l); }
        g.add(part(new THREE.SphereGeometry(.17, 24, 12), M('#080202', { roughness: .6 }), 0, .8, .275, 1, .46, .36)); for (let i = 0; i < 22; i++) { const u = (i % 11) / 5 - 1, up = i < 11, k = Math.sqrt(Math.max(.04, 1 - u * u)), t = part(new THREE.ConeGeometry(.0085, .036 + (i * 7 % 5) * .008, 5), tooth, u * .15, .8 + (up ? 1 : -1) * k * .058, .29 + k * .05); t.rotation.set(up ? Math.PI : 0, 0, ((i * 13) % 7 - 3) * .07); g.add(t); }
        const tg = new THREE.CylinderGeometry(.028, .012, .62, 10, 14).translate(0, -.31, 0), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = -tp.getY(i); tp.setXYZ(i, tp.getX(i) * 1.5 + Math.sin(y * 9 + n) * .025 * y * 2, -y, tp.getZ(i) * .5 + Math.min(.09, y * .8) + Math.sin(y * 12) * .008); } tg.computeVertexNormals(); g.add(part(tg, flesh, .02, .785, .325));
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, r = part(new THREE.CylinderGeometry(.004, .004, 1.08, 4), bone, Math.cos(a) * .2, 1.09, Math.sin(a) * .2); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.cos(a) * .4, 1, -Math.sin(a) * .4).normalize()); g.add(r); }
        const lg = new THREE.CylinderGeometry(.05, .026, .66, 12, 12), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const y = lp.getY(i), b = 1 + .5 * Math.exp(-Math.pow((y - .02) / .05, 2)) + Math.sin(y * 60 + i) * .03; lp.setXYZ(i, lp.getX(i) * b, y, lp.getZ(i) * b); } lg.computeVertexNormals(); const sk = M('#5a5044', { roughness: .5 }); g.add(part(lg, sk, 0, .36, 0), part(new THREE.SphereGeometry(.05, 14, 8), sk, 0, .035, .05, .9, .6, 1.9)); for (let i = 0; i < 5; i++) { const t = part(new THREE.ConeGeometry(.011, .075, 6), bone, (i - 2) * .02, .022, .165 - Math.abs(i - 2) * .012); t.rotation.x = 1.75; g.add(t); }
      } else { const la = lantern(glow, 2.6); la.position.y = 1.35; g.add(la, part(new THREE.SphereGeometry(.09, 14, 10), dark, 0, 1.45, .3, 1.2, .7, .4), part(new THREE.SphereGeometry(.13, 14, 8), dark, 0, 1.2, .27, 1.3, .35, .5), part(new THREE.SphereGeometry(.07, 12, 8), red, 0, 1.03, .34, .8, 2.2, .3)); }
      this.crew.push({ g, n, type, x: 0, z: 0, d: 0 });
    }
  }
  spawnFar(f) { super.spawnFar(f); this.trail = [{ x: this.x, z: this.z }]; }
  update(dt) {
    const g = this.g, p = g.p, S = g.diff.speed, see = this.sees(p) && this.distTo(p) < 11 && (p.speed > .4 || (p.light && p.batt > 0)); this.moving = false;
    if (see) { this.goal = { x: p.x, z: p.z }; this.waitT = 0; if (!this.met) { this.met = true; Sound.sting(); g.say(tr('隊伍朝你走過來了。關燈，別動，或躲進屋裡關上門。', 'The procession is coming. Lights off and freeze, or shut yourself indoors.'), 5); } }
    if (!this.goal && Math.random() < .5) this.goal = this.randomGoal(); this.waitT = Math.min(this.waitT, .3); this.wander((see ? 3 : 1.9) * S, dt, 1e9);
    const l = this.trail[0]; if (!l || Math.hypot(l.x - this.x, l.z - this.z) > .12) { this.trail.unshift({ x: this.x, z: this.z }); if (this.trail.length > 110) this.trail.pop(); }
    this.drumT -= dt; if (this.drumT < 0) { this.drumT = 1.7; Sound.drum(this); } this.sync(dt);
    if (!p.hidden && (p.speed > .2 || (p.light && p.batt > 0))) for (const c of this.crew) if (c.on && Math.hypot(c.x - p.x, c.z - p.z) < .85 && this.w.los(c.x, c.z, p.x, p.z, 9)) { this.x = c.x; this.z = c.z; this.kill(); return; }
  }
  sync(dt) {
    this.root.position.set(0, 0, 0); this.w.ambient(this.x, this.z, this.uB.value); this.uB.value.r += .22; this.uB.value.g += .09; this.uB.value.b += .04; const t = this.g.time, L = this.g.lantern; if (L) { L.position.set(this.x, 1.5, this.z); L.intensity = .6 + Math.sin(t * 9) * .08; }
    for (const c of this.crew) { const q = this.g.killer === this && c.n === 0 ? this : this.trail[c.n * 9]; c.on = !!q; c.g.visible = !!q; if (!q) continue; const nx = c.n ? this.trail[Math.max(0, c.n * 9 - 3)] : q; if (c.n && Math.hypot(nx.x - q.x, nx.z - q.z) > .05) c.d = Math.atan2(nx.x - q.x, nx.z - q.z); else if (!c.n) c.d = this.dir; c.x = q.x; c.z = q.z; c.g.position.set(q.x, c.type === 1 ? Math.abs(Math.sin(t * 5 + c.n)) * .22 : c.type === 2 ? Math.sin(t * 2 + c.n) * .1 : Math.abs(Math.sin(t * 3 + c.n)) * .03, q.z); c.g.rotation.set(0, c.d, Math.sin(t * 3 + c.n) * .05); }
  }
  remove() { super.remove(); if (this.g.lantern) this.g.lantern.intensity = 0; }
}
