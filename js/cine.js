// 片頭與結局的導演：分鏡、鏡頭、景深、燈光、表演與聲音。
// 每個場景是一串鏡頭 [開始秒數, 畫面函式]；畫面函式拿到 (鏡頭內秒數, 0–1 進度, 場景秒數)，用 shot() 交代機位。
'use strict';
const EZ = u => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const V3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

const CINE = {
  o: {}, scene: null, mists: [],

  /* ───────── 鏡頭 ───────── */
  // p 機位、at 看向、fov 視角、focus 對焦距離、ap 光圈（越大背景越糊）、hand 手持晃動、roll 傾斜
  shot(p, at, { fov = 40, focus = 0, ap = 0, max = .022, hand = .5, roll = 0 } = {}) {
    const c = this.cam, t = this.clock, n = (a, b) => (Math.sin(t * a) * .6 + Math.sin(t * a * 2.31 + b) * .3 + Math.sin(t * a * 4.7 + b * 2) * .1) * hand;
    c.fov = this.asp < 1 ? Math.min(88, fov * 1.55) : fov; c.position.set(p[0] + n(.9, 1) * .012, p[1] + n(1.13, 4) * .014, p[2]);
    c.lookAt(at[0] + n(.71, 2) * .018, at[1] + n(.83, 5) * .016, at[2]); c.rotateZ(roll + n(.6, 3) * .004);
    if (ap) this.o.dof = { f: focus || Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]), a: ap, m: max };
  },
  grade(tint, lift, sat, con, vig) { Object.assign(this.o, { tint, lift, sat, con, vig }); },
  at(h, dx = 0, dy = 0, dz = 0) { h.root.updateMatrixWorld(true); const v = this.v || (this.v = new THREE.Vector3()); h.B.head.getWorldPosition(v); return [v.x + dx, v.y + dy, v.z + dz]; },

  /* ───────── 佈景 ───────── */
  mist(s, list, color, op) {
    if (!this.mistT) this.mistT = [1, 2, 3].map(k => { const t = new THREE.CanvasTexture(Tex.canvas(256, 128, (g, w, h) => { const r = makeRng(70 + k); g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = w * (.18 + r() * .64), y = h * (.32 + r() * .36), R = 14 + r() * 34, q = g.createRadialGradient(x, y, 0, x, y, Math.min(R, x, w - x, y, h - y)); q.addColorStop(0, `rgba(255,255,255,${.05 + r() * .09})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } })); t.keep = true; return t; });
    list.forEach(([x, y, z, w, h, v = .3], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.mistT[i % 3], color, transparent: true, opacity: op, depthWrite: false, side: 2 })); m.position.set(x, y, z); m.renderOrder = 3; m.userData = { x, v, op, k: i * 1.7 }; s.add(m); this.mists.push(m); });
  },
  // 遠山：越遠越淡
  ridges(s, z, cols, dir = 1, base = 0) {
    cols.forEach((c, k) => { const r = makeRng(40 + k), sh = new THREE.Shape(), W = 420, H = 13 + k * 11; sh.moveTo(-W / 2, -20); const a = r() * 6, b = r() * 6; for (let i = 0; i <= 90; i++) { const x = (i / 90 - .5) * W; sh.lineTo(x, base + H * (.55 + .3 * Math.sin(x * .021 + a) + .2 * Math.sin(x * .053 + b) + .05 * Math.sin(x * .31 + a) + r() * .035)); } sh.lineTo(W / 2, -20); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: lin(c), fog: false, side: 2 })); m.position.set(0, 0, z + dir * k * 16); m.renderOrder = -4 - k * .1; s.add(m); });
  },
  // 直式招牌
  plate(txt, bg, fg, wear, en) {
    const t = new THREE.CanvasTexture(Tex.canvas(160, 720, (g, w, h) => { const r = makeRng(txt.length * 7 + wear * 10), F = '"Noto Serif TC","Songti TC","PMingLiU",serif'; g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(30,20,10,${.05 + r() * .12})`; g.beginPath(); const x = r() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * .3, x - 6, h * .7, x + 3, h); g.stroke(); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (en) { g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); let z = 76; do { g.font = `700 ${z -= 4}px ${F}`; } while (g.measureText(en).width > h - 60); g.fillText(en, 0, 4); g.restore(); } else { const q = [...txt], st = Math.min(104, (h - 70) / q.length); g.font = `900 ${st * .86 | 0}px ${F}`; q.forEach((c, i) => g.fillText(c, w / 2, h / 2 + (i - (q.length - 1) / 2) * st)); }
      for (let i = 0; i < 260 * wear; i++) { g.fillStyle = r() < .5 ? `rgba(46,34,22,${.25 + r() * .5})` : `rgba(96,86,66,${.2 + r() * .4})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 9 * wear, 1 + r() * 16 * wear, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 20 * wear; i++) { g.fillStyle = 'rgba(40,24,14,.28)'; g.fillRect(r() * w, 0, 1 + r() * 4, h * r()); } })); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const G = new THREE.Group(); G.add(part(new THREE.BoxGeometry(.42, 1.88, .045), liveMat({ color: lin('#3c2f22'), roughness: .85 }, moonU)), part(new THREE.PlaneGeometry(.4, 1.8), liveMat({ map: t, roughness: .6 + wear * .3 }, moonU), 0, 0, .0235)); return G;
  },
  // 夜車車廂
  cabin() {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x05070b); s.fog = new THREE.FogExp2(0x05070b, .05); const u = this.busU = { value: new THREE.Color(.05, .052, .05) }, L = [], G = [], B = (w, h, d, x, y, z, c, q = L) => q.push([new THREE.BoxGeometry(w, h, d), M4(x, y, z), c]), R = (r, h, x, y, z, c, rx = 0, rz = 0) => G.push([new THREE.CylinderGeometry(r, r, h, 10), mx(x, y, z, rx, 0, rz), c]);
    B(2.4, .06, 9, 0, -.03, 0, '#3a3c3a'); B(2.4, .05, 9, 0, 2.12, 0, '#a5a596'); for (const x of [-1.2, 1.2]) { B(.05, .92, 9, x, .46, 0, '#7d8474'); B(.05, .36, 9, x, 1.96, 0, '#a5a596'); for (let i = 0; i < 9; i++) B(.06, .9, .09, x, 1.36, -4 + i, '#5b5f56'); R(.016, 9, x * .52, 1.9, 0, '#a7a9a4', Math.PI / 2); } B(2.4, 2.2, .06, 0, 1.1, 4.42, '#7d8474'); B(1.5, .62, .03, 0, 1.45, 4.37, '#06080c');
    for (let i = 0; i < 6; i++) for (const x of [-.74, .74]) { const z = -2.6 + i * 1; L.push([new THREE.BoxGeometry(.86, .13, .46), M4(x, .42, z), '#31504c'], [new THREE.BoxGeometry(.86, .74, .1), mx(x, .82, z + .27, .13), '#31504c'], [new THREE.BoxGeometry(.8, .2, .115), mx(x, 1.1, z + .307, .13), '#8a8672']); R(.018, .8, x, 1.225, z + .325, '#a7a9a4', 0, Math.PI / 2); for (const q of [-.35, .35]) R(.02, .4, x + q, .2, z, '#6d706c'); }
    B(2.3, .13, .5, 0, .42, 3.95, '#31504c'); B(2.3, .8, .1, 0, .86, 4.25, '#31504c'); for (const [x, z] of [[-.3, -1.35], [.3, .65], [-.3, 2.65]]) R(.017, 2.1, x, 1.05, z, '#b0a04a'); for (let i = 0; i < 10; i++) { const z = -3 + i * .7; for (const x of [-.62, .62]) { B(.02, .2, .003, x, 1.78, z, '#4a4a40'); G.push([new THREE.TorusGeometry(.055, .009, 6, 18), mx(x, 1.62, z, 0, .2), '#c9c4b0']); } }
    s.add(part(merge(L), liveMat({ vertexColors: true, roughness: .75 }, u)), part(merge(G), liveMat({ vertexColors: true, roughness: .3, metalness: .7 }, u)));
    this.tube = [-2.4, .4, 3.0].map(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .03, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(0, 2.085, z); s.add(m); const p = new THREE.PointLight(0xdce8c8, .5, 5, 1.6); p.position.set(0, 1.95, z); s.add(p); return [m, p]; });
    const pane = new THREE.MeshStandardMaterial(Object.assign({ color: 0x0a1014, roughness: .08, metalness: .2, transparent: true, opacity: .26, depthWrite: false }, envOf())); for (const x of [-1.2, 1.2]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(9, .9), pane); g.position.set(x, 1.36, 0); g.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; s.add(g); }
    const r = makeRng(77), list = []; for (let i = 0; i < 90; i++) list.push([(i % 2 ? -1 : 1) * r.range(3.4, 11), -44 + i, r.range(6, 11)]); this.passing = trees(list); s.add(this.passing);
    this.kick = new THREE.PointLight(0xc8dcc8, 0, 2.4, 1.5); s.add(this.kick); const lamp = this.street = new THREE.SpotLight(0xffc27a, 0, 16, .7, .7, 1.2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.0012; lamp.shadow.normalBias = .025; s.add(lamp, lamp.target); const mo = new THREE.DirectionalLight(0x86a4cc, .35); mo.position.set(8, 5, -2); s.add(mo); return s;
  },
  dress(C, end) {
    this.rect(); if (end) { this.day(C); return; } if (this.ready) return; this.ready = true; const S = C.S;
    { // 山路：車頭燈有影子，霧氣橫過路面
      const s = S.road; this.head = C.bus.children.find(o => o.isSpotLight); Object.assign(this.head, { castShadow: true, intensity: 5, angle: .42, penumbra: .7, distance: 46 }); this.head.shadow.mapSize.set(1024, 1024); this.head.shadow.bias = -.002; this.head.shadow.camera.near = .5; this.ridges(s, -120, ['#0b1016', '#10161e', '#171e27'], -1, 4); this.ridges(s, 110, ['#0b1016', '#10161e'], 1, 4);
      this.mist(s, [[-6, 1.2, 14, 26, 5], [7, 1.4, 4, 24, 5, -.3], [-3, 1, -6, 26, 4.4, .4], [5, 1.6, -16, 30, 6, -.25], [0, 1.2, 26, 30, 5, .3], [-8, 2.2, -30, 36, 8, .2]], 0x8fa3b8, .2); const li = C.bus.children.find(o => o.isPointLight); li.color.set(0xd6e2c0); for (const o of C.bus.children) if (o.isMesh && o.position.y > 2.3 && o.material.isMeshBasicMaterial) o.material.color.setRGB(.06, .064, .046); const sg = s.children.find(o => o.material && o.material.map && o.position.y === 2.75); if (sg) sg.rotation.y = -.12;
    }
    { // 水塔上蹲著的東西
      const h = this.moth = LOOKS.moth({ value: new THREE.Color(.02, .022, .03) }); h.root.position.set(12.5, 12.95, -6.7); h.root.rotation.y = -.42; h.legs.forEach(({ a, f, s }) => { a.rotation.set(-1.5, 0, s * .4); f.rotation.x = 2.1; }); h.root.position.y -= .12; h.arms.forEach(({ a, f, s }) => { a.rotation.set(-.7, 0, s * .3); f.rotation.x = -.7; }); h.B.spine.rotation.x = .5; h.B.neck.rotation.x = -.3; S.school.add(h.root); this.red = []; h.heads[0].traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) this.red.push(o); });
    }
    this.cab = this.cabin();
    { // 校門：現在的招牌釘在柱子上，舊的靠在牆腳
      const s = S.school, en = !tr(1, 0), P = (z, e, x, y, zz, rx, rz, bg, fg, w) => { const q = this.plate(z, bg, fg, w, en && e); q.position.set(x, y, zz); q.rotation.set(rx, 0, rz); s.add(q); }; P('霧嶺生物研究所', 'WULING INSTITUTE OF BIOLOGY', 3.1, 1.72, 9.44, 0, 0, '#d9d4c4', '#15171a', .18); P('國家禁物保管所', 'DEPOSITORY OF BANNED ITEMS', 3.72, .9, 9.62, -.2, -.07, '#a89f88', '#3a1410', .75); P('霧嶺高級中學', 'WULING HIGH SCHOOL', 4.2, .88, 9.72, -.24, -.12, '#5d6f60', '#b9b08c', .9); P('霧嶺營區', 'WULING CAMP', 4.72, .84, 9.82, -.28, -.2, '#6d6a4c', '#8a2018', 1.2);
      this.ridges(s, -75, ['#090d12', '#0e141b', '#151c25'], -1, 5); this.mist(s, [[-5, 1, 5, 24, 4], [6, 1.2, 1, 26, 4.6, -.3], [0, 1.5, -7, 34, 6, .25], [-9, 2.2, -11, 30, 7, -.2], [9, 5, -10, 24, 7, .22], [2, .8, 12, 18, 3, .3]], 0x8b9db0, .19);
      const t = this.torch = new THREE.SpotLight(0xfff0d2, 3.4, 26, .36, .6, 1.3); t.castShadow = true; t.shadow.mapSize.set(1024, 1024); t.shadow.bias = -.002; s.add(t, t.target); const rim = this.rim = new THREE.DirectionalLight(0x9db8da, .55); rim.position.set(-6, 9, -10); s.add(rim);
    }
    { // 實驗室：背後的儀器燈在失焦時變成光點
      const s = S.clock, r = makeRng(12); C.clkL.shadow.bias = -.006; C.clkL.shadow.normalBias = .09; for (let i = 0; i < 26; i++) { const c = ['#6dff9a', '#ff5a3a', '#ffd27a', '#8ab4ff'][i % 4], m = new THREE.Mesh(new THREE.BoxGeometry(.03, .018, .01), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6) })); let x = r.range(-2.6, 2.6); if (Math.abs(x - .34) < .46) x += x < .34 ? -.5 : .5; m.position.set(x, r.range(1, 2.5), r.range(4.4, 6)); s.add(m); }
      const k = this.key = new THREE.SpotLight(0xe8f2e2, 0, 5, .42, .8, 1.3); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.camera.near = .2; k.shadow.bias = -.002; k.shadow.normalBias = .006; k.shadow.radius = 2; s.add(k, k.target); const p = this.warm = new THREE.PointLight(0xffb066, .5, 3, 1.6); p.position.set(1.5, 1.35, 1.2); s.add(p);
    }
    { // 走廊牆上的守則
      const s = S.hall, doc = new THREE.CanvasTexture(Tex.canvas(512, 720, (g, w, h) => { const r = makeRng(9); g.fillStyle = '#cfc7ae'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1916'; g.font = '900 64px "Noto Serif TC","PMingLiU",serif'; g.textAlign = 'center'; g.fillText(tr('夜間守則', 'NIGHT RULES'), w / 2, 96); g.textAlign = 'left'; g.font = '600 25px "Noto Serif TC","PMingLiU",serif'; const D = this.rules(); let y = 160; for (const q of D) { let l = ''; for (const c of tr(1, 0) ? [...q] : q.split(/(?<= )/)) { if (g.measureText(l + c).width > w - 80) { g.fillText(l, 40, y); y += 33; l = ''; } l += c; } g.fillText(l, 40, y); y += 44; if (y > h - 60) break; } for (let i = 0; i < 40; i++) { const x = r() * w, v = r() * h, R = 20 + r() * 90, q = g.createRadialGradient(x, v, 0, x, v, R); q.addColorStop(0, `rgba(96,70,34,${r() * .2})`); q.addColorStop(1, 'rgba(96,70,34,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } })); doc.encoding = THREE.sRGBEncoding; doc.anisotropy = 8;
      const q = this.sheet = part(new THREE.PlaneGeometry(.42, .59, 8, 8), new THREE.MeshStandardMaterial({ map: doc, roughness: .9, side: 2 }), -1.422, 1.5, .1); { const p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, y < -.12 ? (-.12 - y) ** 2 * (1.2 + x * 3) : .002); } q.geometry.computeVertexNormals(); } q.rotation.y = Math.PI / 2; s.add(q);
      const f = this.face1 = new THREE.SpotLight(0xdfe9ea, 0, 7, .5, .9, 1.2); s.add(f, f.target); this.mist(s, [[0, .5, -9, 6, 2.4, .12], [0, .5, -17, 6, 2.6, -.1], [0, .6, -25, 6, 3, .1]], 0x9aa6a0, .16);
    }
    const u = this.youU = { value: new THREE.Color(.06, .06, .065) }; this.you = LOOKS.you(u); const g = this.girlU = { value: new THREE.Color(.05, .05, .05) }; this.girl = LOOKS.girl(g);
  },
  rules() { const d = DOC.rules; const q = tr(d[4], d[5]) || []; return (Array.isArray(q) ? q : [q]).filter(x => typeof x === 'string').slice(0, 8); },
  rect() { this.o = {}; this.scene = null; },

  /* ───────── 表演 ───────── */
  fc(h) { return h.heads[0] && h.heads[0].fc; },
  sit(h, x, y, z, ry) { h.root.position.set(x, y, z); h.root.rotation.set(0, ry, 0); h.legs.forEach(({ a, f, s }) => { a.rotation.set(-1.5, 0, s * .1); f.rotation.x = 1.45; }); h.arms.forEach(({ a, f, s }) => { a.rotation.set(-.42, 0, s * .1); f.rotation.x = -.85; }); h.B.spine.rotation.set(.05, 0, 0); },
  stand(h, x, y, z, ry) { h.root.position.set(x, y, z); h.root.rotation.set(0, ry, 0); h.legs.forEach(({ a, f, s }) => { a.rotation.set(0, 0, s * .03); f.rotation.x = 0; }); },
  breathe(h, t, k = 1) { h.B.spine.rotation.x += Math.sin(t * 1.65) * .011 * k; h.B.chest && (h.B.chest.rotation.x = Math.sin(t * 1.65 + .5) * .012 * k); },
  // 走路：腳跟先著地，膝蓋在擺動時彎，手臂跟對側的腳
  walk(h, ph, k = 1) {
    h.legs.forEach(({ a, f, s }) => { const q = ph + (s > 0 ? Math.PI : 0), sw = Math.sin(q); a.rotation.set(-sw * .42 * k - .06, 0, s * .02); f.rotation.x = (.1 + Math.max(0, Math.sin(q - 1.75)) * .95) * k; });
    h.arms.forEach(({ a, f, s }) => { const q = ph + (s > 0 ? 0 : Math.PI); a.rotation.set(-Math.sin(q) * .3 * k, 0, s * -.03); f.rotation.x = -.25 - Math.max(0, Math.sin(q)) * .25; });
    h.root.position.y += Math.abs(Math.cos(ph)) * .028 * k - .02; h.B.spine.rotation.set(.05, Math.sin(ph) * .07 * k, Math.cos(ph) * .015); h.B.neck.rotation.set(-.03, -Math.sin(ph) * .05, 0);
  },
  lamps(k) { for (const [m, p] of this.tube) { m.material.color.setScalar(.03 + k); p.intensity = .5 * k; } this.busU.value.setRGB(.012 + .04 * k, .014 + .04 * k, .02 + .03 * k); },

  /* ───────── 聲音：連續的底，切鏡頭不斷 ───────── */
  enter(C, id) {
    const B = { logo: [.25, 0, .5, 0], road: [.35, .75, .55, 0], school: [.85, 0, .6, 0], clock: [.05, 0, .5, .4], hall: [.05, 0, .35, .5], title: [0, 0, 0, 0], dawn: [.4, .35, 0, 0], shop: [.18, 0, 0, 0], near: [.12, 0, 0, 0] }[id]; Sound.bed(...B); this.clock = 0; this.k = -1;
    if (id === 'logo') { Sound.tone({ f: 73, d: 3.4, a: 1, v: .3 }); Sound.tone({ f: 110, d: 3, a: 1.4, v: .1, delay: .5 }); }
    if (id === 'school') Sound.whisper(); if (id === 'title') Sound.slam(); if (id === 'dawn') Sound.engine();
  },
  leave() { Sound.bed(0, 0, 0, 0); this.rect(); },

  /* ───────── 剪接 ───────── */
  frame(C, id, t, len, c, asp, dt) {
    this.C = C; this.cam = c; this.asp = asp; this.clock = (this.clock || 0) + dt; this.scene = null; this.o = { wet: C.end ? .12 : .45, time: t, bloom: .24 };
    for (const m of this.mists) { const d = m.userData; m.position.x = d.x + Math.sin(this.clock * .05 * Math.abs(d.v) * 4 + d.k) * 2.2 * Math.sign(d.v) + this.clock * d.v * .5; m.material.opacity = d.op * (.8 + .2 * Math.sin(this.clock * .4 + d.k)); }
    const L = this.shots[id === 'near' ? 'near' : id]; if (!L) return; let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++; const a = L[k][0], b = k + 1 < L.length ? L[k + 1][0] : len; L[k][1].call(this, t - a, (t - a) / (b - a), t, C); if (k !== this.k) this.k = k;
  },

  shots: {
    road: [
      // 大遠景：升降機從樹梢降下來，山裡只有一對車燈
      [0, function (t, u, T, C) { const q = EZ(u * .85 + .08); C.bus.position.set(1.4, 0, 46 - t * 5.2); this.head.visible = true; this.grade([.93, .99, 1.09], [.004, .01, .026], .8, .2, .8); this.shot(V3([-2.4, 12.5, -24], [-1.9, 3.4, -14], q), V3([0, 8.5, 40], [1.2, 1.7, C.bus.position.z], q), { fov: 40, hand: .35 }); this.o.light = this.head; this.o.beam = .012; C.once('eng', () => Sound.engine()); }],
      // 跟車：車燈掃過路標，轉進鄉道
      [4.4, function (t, u, T, C) { const z = 21.5 - t * 7.6; C.bus.position.set(1.4 + Math.sin(t * 9) * .008, Math.sin(t * 13) * .012, z); this.grade([.95, .99, 1.07], [.004, .009, .022], .84, .2, .8); this.shot([3.02, 1.35 + u * .12, 13.4 - u * .5], [lerp(2.7, 3.1, EZ(u)), 2.25, 0], { fov: 50, hand: 1.6 + 2.4 * Math.max(0, 1 - Math.abs(t - 1.1) * 2) }); this.o.light = this.head; this.o.beam = .01; C.once('by', () => Sound.burst({ f: 240, f2: 1100, d: 2.4, a: 1, v: .7 })); }],
      // 車廂：你靠著窗，路燈一盞一盞滑過去
      [7.1, function (t, u, T) { this.ride(T); const y = this.you; y.B.neck.rotation.set(.1, -.95, .16); this.lamps(.55); this.grade([.98, 1.02, .98], [.004, .01, .016], .82, .22, .85); const h = this.at(y); this.shot([h[0] - 1.05 + u * .16, h[1] + .04, h[2] - .82 + u * .1], [h[0] - .02, h[1] - .05, h[2]], { fov: 30, ap: .034, hand: .9, max: .02 }); }],
      // 焦點從你的肩膀移到最後一排
      [9.3, function (t, u, T, C) { this.ride(T); const y = this.you, g = this.girl; y.B.neck.rotation.set(.12, -.7, .1); g.root.visible = true; const k = t > 1.25 && t < 1.55 ? .06 : .5 + (Math.sin(t * 60) > .7 ? -.18 : 0); this.lamps(k); this.grade([.98, 1.02, .98], [.004, .01, .016], .8, .24, .9); const h = this.at(y), q = this.at(g), f = EZ(t / 1.1); this.shot([h[0] - .62, h[1] + .1, h[2] - .95 - u * .06], [lerp(h[0] - .4, q[0] + .18, f), lerp(h[1] - .02, q[1], f), q[2]], { fov: 34 - u * 5, focus: lerp(.95, h[2] - 0 + q[2] - h[2] + .95, f), ap: .05, hand: .6, max: .026 }); C.once('hush', () => Sound.bed(.15, .3, .2, .5)); if (t > 1.25) C.once('fl', () => { Sound.click(); Sound.buzz(); }); }],
      // 特寫：她抬起眼睛
      [11.05, function (t, u, T, C) { this.ride(T); const g = this.girl, F = this.fc(g); this.you.root.visible = false; g.root.visible = t < 1.02; g.B.neck.rotation.set(lerp(.3, -.12, EZ(t / .7)), 0, .07); if (F) { F.look = t > .28 ? 1 : null; F.tgt.wide = t > .4 ? .7 : 0; F.tgt.smile = t > .5 ? .55 : 0; } if (F) F.glow(t > .4 ? 1.6 : 0); this.lamps(t > .98 && t < 1.14 ? 0 : 1); this.girlU.value.setRGB(.1, .105, .11); this.grade([.96, 1.02, 1], [.004, .01, .016], .74, .3, 1); const q = this.gh || (this.gh = this.at(g)); this.kick.position.set(q[0] - .5, q[1] - .25, q[2] - .8); this.kick.intensity = t > .98 && t < 1.14 ? 0 : 1.1; this.shot([q[0] + .1, q[1] + .0, q[2] - .78 + u * .1], [q[0], q[1] + .0, q[2]], { fov: 25, ap: .03, hand: .5 }); const hr = g.hair || (g.hair = (() => { const L = []; g.heads[0].traverse(o => { if (o.isMesh && o.customDepthMaterial) L.push(o); }); return L; })()); for (const o of hr) { o.rotation.x = -.34; o.position.set(0, .004, -.004); } if (t > .98) C.once('gone', () => { Sound.click(); Sound.bed(.35, .75, .3, 0); }); if (t > .3) C.once('gig', () => Sound.tone({ f: 1244, f2: 1190, type: 'triangle', d: 1.1, a: .4, v: .05 })); }],
      // 燈再亮的時候，最後一排是空的
      [12.02, function (t, u, T) { this.ride(T); this.you.root.visible = true; this.lamps(t < .1 ? 0 : .75); this.grade([.98, 1.02, .98], [.004, .01, .016], .8, .24, .9); this.shot([.2, 1.24, -.62], [-.04, .86, 3.9], { fov: 29, ap: .05, focus: 4.4, hand: .6, max: .026 }); }]
    ],
    school: [
      // 跟在你身後走向校門
      [0, function (t, u, T, C) { this.yard(T, C); const y = this.you; y.root.visible = true; this.youU.value.setRGB(.07, .08, .1); if (y.root.parent !== C.S.school) C.S.school.add(y.root); const z = 16.4 - t * .92; this.stand(y, .1, 0, z, Math.PI); this.walk(y, t * 4.7); if (this.stp !== Math.floor(t * 4.7 / Math.PI)) { this.stp = Math.floor(t * 4.7 / Math.PI); Sound.step(.5); } const q = EZ(u); this.beam([.42, 1.12, z - .3], [Math.sin(t * .9) * 1.1, 1.2 + q * 2.4, z - 9]); this.shot(V3([.85, .62, 18.9], [.55, 1.75, 14.3], q), V3([.2, 1.9, 9], [0, 4.3, -10], q), { fov: 42, focus: 2.6 + q * 5, ap: .012, hand: 1.1 }); if (T > .4) C.once('wh', () => Sound.burst({ f: 420, f2: 260, type: 'bandpass', d: 4, a: 1.6, v: .5 })); }],
      // 盪鞦韆自己在晃，焦點移到樓上，有一扇窗亮了
      [4.8, function (t, u, T, C) { this.yard(T, C); this.you.root.visible = false; this.torch.visible = false; const f = EZ((t - 1.2) / 1.3); this.shot(V3([-8.7, .92, .75], [-8.45, 1.02, .55], u), V3([-7.7, 1.0, -2], [-6.9, 4.6, -13], EZ((t - .9) / 1.9)), { fov: 40, focus: lerp(2.7, 15, f), ap: .055, hand: .6, max: .026 }); C.once('sw', () => { for (const d of [.1, 1.65, 3.1]) Sound.tone({ f: 640, f2: 520, type: 'triangle', vib: 9, vd: .05, d: .5, a: .1, v: .05, delay: d }); }); if (t > 2.2) C.once('win', () => Sound.click()); }],
      // 手電筒往上照：舊招牌、舊招牌、現在的招牌
      [8.7, function (t, u, T, C) { this.yard(T, C); const q = EZ(t / 2.2); this.torch.visible = true; this.beam([1.7, 1.45, 12.9], V3([4.75, .8, 9.7], [3.15, 1.75, 9.4], q), 1.05); this.shot(V3([4.0, .95, 11.75], [2.75, 1.35, 12.15], q), V3([4.35, .86, 9.7], [3.2, 1.72, 9.4], q), { fov: 38, ap: .018, hand: 1.3 }); }],
      // 水塔上有東西睜開眼睛
      [11.9, function (t, u, T, C) { this.yard(T, C); this.torch.visible = false; const q = EZ(u); this.shot(V3([7.6, 1.5, 5.4], [8.3, 1.9, 3.6], q), V3([11.4, 8.6, -7], [12.5, 13.3, -7], EZ(t / 1.7)), { fov: 40 - q * 20, hand: .9 }); if (t > 1.35) C.once('e', () => { Sound.sting(); Sound.bed(.2, 0, .9, 0); }); }]
    ],
    clock: [
      [0, function (t, u, T, C) { this.lab(t, C, 0); this.shot(V3([-1.15, 1.72, 1.75], [-.95, 1.82, 1.3], EZ(u)), [-.6, 2.06, 0], { fov: 34, ap: .02, hand: .35, roll: -.05 }); for (const k of [.4, 1.4, 2.4]) if (t > k) C.once('k' + k, () => Sound.click()); }],
      // 桌面推軌：離心機轉著，你站在後面
      [2.7, function (t, u, T, C) { this.lab(t + 2.7, C, 0); const y = this.you; this.shot(V3([2.25, 1.68, 1.75], [2.0, 1.62, 1.55], EZ(u)), [.55, 1.42, .95], { fov: 36, focus: lerp(1.5, 1.95, EZ((t - .5) / 1)), ap: .035, hand: .5 }); y.B.neck.rotation.set(.38, .3, 0); for (const n of ['L', 'R']) y.B['hand' + n].rotation.set(.5, 0, 0); C.once('spin', () => Sound.tone({ f: 210, f2: 330, type: 'triangle', vib: 30, vd: .02, d: 2.4, a: .5, v: .07 })); }],
      // 大特寫：低頭看，抬眼，看到鐘
      [4.7, function (t, u, T, C) { this.lab(t + 4.7, C, t > 1.05 ? 2 : 0); const y = this.you, F = this.fc(y), k = EZ((t - .85) / .5); y.B.neck.rotation.set(lerp(.22, -.06, k), lerp(0, -.06, k), 0); const h = this.at(y), fl = t > 1.2 && Math.sin(t * 51) < -.1 ? .35 : 1; this.key.intensity = 1.0 * fl; this.key.position.set(-.75, 2.35, .6); this.key.target.position.set(h[0], h[1], h[2]); if (F) { const v = this.lk || (this.lk = new THREE.Vector3()); if (t < .85) v.set(h[0] + .34, h[1] - .3, h[2] - 1); else v.set(h[0] - .2, h[1] + .05, h[2] - 1); F.look = v; F.tgt = { wide: t > 1.05 ? .85 : 0, brow: t > 1 ? .6 : .1, blink: t < .85 ? .14 : t > .86 && t < .97 ? 1 : 0, open: t > 1.3 ? .12 : 0 }; F.rate = 16; F.nb = 2; } const tall = this.asp < 1, ex = tall ? .034 : 0; this.shot([h[0] + .06 - u * .03 + ex, h[1] + .035, h[2] - 1.02 + u * .06], [h[0] - .004 + ex, h[1] + .026, h[2]], { fov: tall ? 5.4 : 5.8, focus: .93, ap: .05, hand: .22 }); this.grade([.98, 1.02, .99], [.002, .007, .008], .82, .28, 1); if (t > .85) C.once('br', () => Sound.gasp()); }],
      [6.7, function (t, u, T, C) { const n = t < .75 ? 2 : 3; this.lab(t + 6.7, C, n); this.shot([-.72 + u * .06, 1.95, 1.62 - EZ(u) * .52], [-.56, 2.08, 0], { fov: 34, ap: .018, hand: .8, roll: .05 }); if (t > .75) C.once('h', () => { Sound.bed(0, 0, .2, .8); Sound.heart(1); }); if (t > 1.55) C.once('h2', () => Sound.heart(1.2)); }]
    ],
    hall: [
      // 牆上的守則很清楚，走廊盡頭很模糊；然後反過來
      [0, function (t, u, T, C) { this.corridor(T, C); const f = EZ((t - 1.35) / 1), q = EZ(t / 2.8); this.shot(V3([-.98, 1.53, .72], [-.86, 1.55, .9], q), V3([-1.5, 1.5, .02], [-.1, 1.5, -14], EZ((t - 1.2) / 1.3)), { fov: 42, focus: lerp(.78, 20, f), ap: lerp(.022, .05, f), hand: .5, max: .028 }); if (t > .1) C.once('pp', () => Sound.paper()); }],
      // 燈從盡頭一盞一盞熄滅；鏡頭後退、畫面拉近，走廊好像變短了
      [2.8, function (t, u, T, C) { this.corridor(T, C); const q = u * u * (3 - 2 * u); this.shot([0, 1.55, lerp(-.8, 2.6, q)], [0, 1.62, -20], { fov: lerp(62, 27, q), hand: .5 }); this.o.vig = .7 + u * .7; }],
      // 全黑，只剩呼吸
      [7.5, function (t, u, T, C) { this.corridor(T, C); this.shot([0, 1.55, 2.6], [0, 1.6, -8], { fov: 40 }); C.once('dark', () => { Sound.bed(0, 0, 0, 0); Sound.gasp(); }); }],
      // 她已經彎下腰，在你面前
      [8.6, function (t, u, T, C) { const h = C.fig, F = this.fc(h); this.corridor(T, C); h.root.visible = true; h.root.position.set(0, 0, 0); h.root.rotation.y = 0; h.B.spine.rotation.x = .42 + t * .05; h.B.neck.rotation.set(-.3, 0, lerp(.25, .06, EZ(t / .5))); h.arms.forEach(({ a, f, s }) => { a.rotation.set(-1.25 - EZ(t / 1.1) * .25, 0, s * .14); f.rotation.x = -.35; }); if (F) { F.look = 1; F.rate = 12; F.tgt = t > .35 ? { open: .9, wide: 1, snarl: .4, smile: .5 } : {}; } const p = this.at(h), fl = t < .12 || (t > .2 && t < .27) ? 0 : 1; this.face1.position.set(p[0] - .9, p[1] - .75, p[2] + 1.5); this.face1.target.position.set(p[0], p[1], p[2]); this.face1.intensity = 2.1 * fl; this.shot([p[0] + .05, p[1] - .1, p[2] + 1.2 - EZ(t / 1.05) * .62], [p[0], p[1] - .0, p[2]], { fov: 36, focus: 1.05 - EZ(t / 1.05) * .62, ap: .014, hand: 2.2 }); this.o.vig = 1.2; C.once('b', () => { Sound.po(null, 1); Sound.death(); }); if (t > 1.1) $('black').style.opacity = 1; }]
    ],
    dawn: [
      [0, function (t, u, T, C) { this.grade([1.04, 1, .95], [.01, .008, .012], .9, .08, .6); const z = 26 - T * 9, w = Math.sin(T * 1.1) * .3, k = EZ((T - 3.2) / 2.4); this.shot([w, 1.45 + Math.sin(T * 21) * .006, z], [w * .5 - k * 1.6, 1.05 + k * 1.5, z - 8], { fov: 48 - k * 6, hand: 1.2, roll: -Math.cos(T * 1.1) * .035 }); C.bar.position.set(w, 1.08, z - .62); C.bar.rotation.z = -Math.cos(T * 1.1) * .035; for (const m of this.dayMist) m.material.opacity = m.userData.op * (1 - k * .75); }]
    ],
    shop: [
      // 蒸籠的熱氣在前景，阿姨在後面忙
      [0, function (t, u, T, C) { this.cook(T, C, 0); const a = this.at(C.cast.auntie); this.shot(V3([-3.7, 1.32, 1.5], [-2.6, 1.42, 1.15], EZ(u)), [a[0], a[1] - .1, a[2]], { fov: 40, focus: lerp(1.5, 2.9, EZ((t - .7) / 1.2)), ap: .022, hand: .8 }); }],
      // 三個人同時抬頭看你
      [3.34, function (t, u, T, C) { this.cook(T, C, EZ((t - .5) / .9)); this.shot(V3([1.7, 1.5, 6.6], [1.15, 1.5, 5.1], EZ(u)), [.35, 1.18, -.4], { fov: 40, focus: 5.6 - u * 1.4, ap: .02, hand: 1 }); }],
      // 你先看他們的腳，再往上看臉
      [6.68, function (t, u, T, C) { this.cook(T, C, 1); const p = this.at(C.cast.police), q = EZ((t - 1.1) / 1.4); this.shot([lerp(.05, .7, q), lerp(.36, 1.5, q), lerp(2.35, 1.9, q)], [p[0] + .1, lerp(.1, p[1] - .02, q), p[2]], { fov: 34, ap: .024, hand: .7 }); }]
    ],
    near: [
      [0, function (t, u, T, C) { const E = C.end, who = E === 'log' ? 'police' : 'auntie'; this.cook(T + 20, C, 1); const P = C.cast[who], F = this.fc(P), h = this.at(P); if (F) { F.talk = T > .35 && T < 3.1 ? 1 : 0; F.tgt = E === 'log' ? { frown: .35, brow: .3 } : { smile: T < 3.2 ? .55 : .2, brow: .3 }; F.look = E === 'road' && T > 1.3 ? this.back : 1; } if (T > .35) C.once('talk', () => { Sound.mumble(null); if (E === 'log') Sound.whistle(); else if (E === 'road') Sound.hum(); }); this.shot([h[0] + .22 - u * .06, h[1] + .0, h[2] + 1.5 - u * .22], [h[0], h[1] - .05, h[2]], { fov: 28, ap: .02, hand: .5 }); }],
      [3.9, function (t, u, T, C) { const E = C.end; this.cook(T + 20, C, 1); const P = C.cast[E === 'log' ? 'hiker' : 'police'], F = this.fc(P), h = this.at(P); if (F) { F.look = E === 'road' ? this.back : 1; F.tgt = E === 'true' ? { smile: .3, brow: .4 } : { wide: .3, brow: .5, open: .1 }; } this.shot([h[0] - .2, h[1] + .02, h[2] + 1.45 - u * .15], [h[0], h[1] - .04, h[2]], { fov: 28, ap: .02, hand: .5 }); }]
    ]
  },

  /* ───────── 每個場景每一幀的共同動作 ───────── */
  ride(T) {
    this.scene = this.cab; const s = this.cab, y = this.you, g = this.girl; if (y.root.parent !== s) { s.add(y.root, g.root); this.gh = null; } const b = Math.sin(T * 11) * .004 + Math.sin(T * 6.3) * .006; y.root.visible = true; this.youU.value.setRGB(.05, .055, .06); this.sit(y, .82, -.4 + b, .32, Math.PI); this.breathe(y, T); y.B.spine.rotation.z = -.07;
    this.kick.intensity = 0; g.root.visible = false; this.sit(g, -.06, -.12 + b * 1.2, 3.86, Math.PI); g.B.neck.rotation.set(.34, 0, .07); const F = this.fc(y); if (F) { F.look = null; F.tgt = { blink: .25 }; } this.passing.position.z = (T * 9) % 30 - 6; this.passing.position.y = -.6;
    const p = ((T * .52) % 1), L = this.street; L.position.set(4.6, 3.3, -6 + p * 13); L.target.position.set(-.4, .8, -3.4 + p * 7.5); L.intensity = 4.2 * Math.sin(p * Math.PI) ** 2; this.o.light = L; this.o.beam = .006; this.o.wet = .1;
  },
  yard(T, C) {
    for (const f of C.cutTick) f(T); const m = C.block.userData.lit; m[0].color.setRGB(.5, .4, .2); m[1].color.setRGB(...(T > 7 ? [.5, .4, .2] : [.007, .007, .005])); m[2].color.set(T > 7 && Math.sin(T * 40) > -.7 ? 0xa02410 : 0x0a0a0a); for (const e of C.eyes) e.visible = false; const o = T > 13.25 ? clamp((T - 13.25) * 5, .05, 1) * (T > 13.85 && T < 13.95 ? .1 : 1) : 0; for (const e of this.red) { e.visible = o > 0; e.scale.set(2, 2 * o, 2); } this.moth.wings.forEach(({ pv, s }) => { pv.rotation.y = -s * (1.05 - .75 * EZ((T - 13.3) / .8)); });
    this.grade([.94, .99, 1.08], [.004, .009, .024], .8, .2, .85); this.rim.intensity = .55;
  },
  beam(p, q, k = 3.4) { const t = this.torch; t.visible = true; t.position.set(...p); t.target.position.set(...q); t.intensity = k; this.o.light = t; this.o.beam = .01; },
  lab(T, C, n) {
    C.rotor.rotation.y = T * 26; if (C.face.material.map !== C.clk[n]) { C.face.material.map = C.clk[n]; C.face.material.needsUpdate = true; Sound.click(); } C.clkL.intensity = n > 1 ? (Math.sin(T * 47) > 0 ? 1.7 : .3) : 2.2; this.key.intensity = 0; const y = this.you, s = C.S.clock; if (y.root.parent !== s) s.add(y.root); y.root.visible = true; this.youU.value.setRGB(.03, .034, .034); this.stand(y, .28, 0, 1.62, Math.PI); y.B.spine.rotation.set(.12, 0, 0); this.breathe(y, T, 1.3); y.B.neck.rotation.set(.3, 0, 0);
    y.arms.forEach(({ a, f, s: q }) => { a.rotation.set(-.26, 0, q * .02); f.rotation.x = -.98; }); this.grade([.97, 1.03, .98], [.003, .009, .007], .8, .2, .85); this.o.light = C.clkL; this.o.beam = .0025; this.o.wet = 0;
  },
  corridor(T, C) {
    const f = C.fig, a = 2.9, off = Math.floor((T - a - .5) / .47), N = C.hallL.length; f.root.visible = T > a - .4 && T < 8.6; C.hallL.forEach(([m, p], i) => { const on = N - 1 - i > off, fl = on && N - 2 - i <= off ? (Math.sin(T * 61) > -.2 ? 1 : .25) : 1; m.material.color.setScalar(on ? fl : .02); p.intensity = on ? .85 * fl : 0; if (!on && T < 8) C.once('l' + i, () => { Sound.locker(); if (i % 3 === 1) Sound.po(null, 1); }); });
    // 她永遠站在還亮著的最後一盞燈後面
    const i = clamp(N - 1 - off, 1, N), z = -Math.max(0, i - 1) * 4 - .9; f.root.position.set(0, 0, z); f.root.rotation.y = 0; f.B.spine.rotation.x = 0; f.B.neck.rotation.set(.22, 0, Math.sin(T * 1.3) * .09 + (i % 2 ? .12 : -.08)); f.arms.forEach(({ a, f: g, s }) => { a.rotation.set(-.04, 0, s * .07); g.rotation.x = -.08; }); this.face1.intensity = 0; this.grade([.95, 1.02, .98], [.002, .008, .007], .72, .28, .9); this.o.wet = .5;
  },
  day(C) {
    if (this.dayOk) return; this.dayOk = true; this.back = new THREE.Vector3(.2, 1.0, 4.4); const n = this.mists.length; this.ridges(C.S.dawn, -190, ['#6d7a80', '#838e92', '#969d9e'], -1, 8); this.mist(C.S.dawn, [...Array(14)].map((_, i) => [i % 2 ? -5 : 6, 1.3 + (i % 3) * .5, 20 - i * 8, 26, 5, i % 2 ? .3 : -.3]), 0xb8b4aa, .24); this.dayMist = this.mists.slice(n); const find = (s, k) => s.children.find(o => o[k]), a = C.S.dawn, d = find(a, 'isDirectionalLight'); d.color.set(0xffb878); d.intensity = 2.2; d.position.set(-12, 7, -14); find(a, 'isHemisphereLight').intensity = .4; a.background.set(0x7f878b); a.fog.color.set(0x7f878b); a.fog.density = .013;
    const sun = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.1, 1.1), fog: false })); sun.position.set(-20, 21, -188); sun.renderOrder = -4.05; a.add(sun);
    { // 早餐店：太陽從左前方斜照進來，櫃檯上一盞暖燈
      const s = C.S.shop, l = find(s, 'isDirectionalLight'); l.position.set(-9, 6.2, 10); l.color.set(0xffcf9a); l.intensity = 1.9; l.shadow.normalBias = .06; l.shadow.bias = -.004; find(s, 'isHemisphereLight').intensity = .26; C.day.value.setRGB(.17, .175, .19); s.background.set(0x8b9294); s.fog.color.set(0x8b9294); const p = new THREE.PointLight(0xffca94, 1.5, 6, 1.4); p.position.set(-1.25, 2.55, .1); s.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.1, 1.1) })); b.position.copy(p.position); s.add(b);
      const u = C.day, towel = part(new THREE.TorusGeometry(.082, .021, 14, 60), liveMat({ color: lin('#c9c3b2'), roughness: 1 }, u)), g = towel.geometry.attributes.position, r = makeRng(3); for (let i = 0; i < g.count; i++) { const x = g.getX(i), y = g.getY(i), a = Math.atan2(y, x); g.setXYZ(i, x * (1 + .05 * Math.sin(a * 5)), y * 1.1, g.getZ(i) + Math.sin(a * 7) * .004 + (r() - .5) * .002); } towel.geometry.computeVertexNormals(); towel.rotation.x = Math.PI / 2 + .22; const A = C.cast.auntie.B; towel.position.copy(A.head.position); towel.position.y -= .118; towel.position.z += .004; A.neck.add(towel); for (const q of [-1, 1]) { const e = part(new THREE.BoxGeometry(.062, .24, .016, 4, 12, 1), towel.material, q * .058, -.235, .098); e.rotation.set(-.2, q * .3, q * .1); towel.parent.add(e); e.position.add(A.head.position); e.position.y += .0; }
    }
  },
  cook(T, C, look) {
    const P = C.cast; this.grade([1.05, 1.0, .93], [.012, .008, .004], .96, .1, .6); this.o.wet = .15; C.steam.forEach((m, i) => { if (!m.userData.m) { m.userData.m = 1; m.geometry = new THREE.PlaneGeometry(1, 1); m.material.map = this.mistT ? this.mistT[i % 3] : null; m.material.needsUpdate = true; } const a = (T * .3 + i / 9) % 1; m.position.set(-2.9 + (i % 3) * .66 + Math.sin(T + i) * .05, 1.4 + a * 1.1, -.5 + i * .01); m.quaternion.copy(this.cam.quaternion); m.scale.setScalar(.7 + a * 1.7); m.material.opacity = .75 * (1 - a) * Math.min(1, a * 5); });
    for (const k in P) { const h = P[k], F = this.fc(h), a = Math.atan2(this.cam.position.x - h.root.position.x, this.cam.position.z - h.root.position.z) - h.root.rotation.y; h.B.neck.rotation.set((1 - look) * (k === 'police' ? .12 : .34) + Math.sin(T * 1.1 + a) * .015, clamp(a, -1.1, 1.1) * .75 * look, 0); h.B.spine.rotation.set(k === 'hiker' ? .1 : .02, 0, Math.sin(T * .6 + a) * .008); this.breathe(h, T + a, 1); if (F) { F.look = look > .4 ? 1 : null; F.talk = 0; F.tgt = look > .4 ? { brow: .35, wide: .15 } : { blink: .2 }; } }
    P.auntie.arms.forEach(({ a, f, s }) => { const w = (1 - look) * .16; a.rotation.set(-.5 + Math.sin(T * 3 + s) * w, 0, s * .1); f.rotation.x = -1.05 + Math.sin(T * 3 + s + 1) * w; }); P.police.arms.forEach(({ a, f, s }) => { a.rotation.set(-.08 + Math.sin(T * .8) * .01, 0, s * -.06); f.rotation.x = -.3; }); P.hiker.arms.forEach(({ a, f, s }) => { a.rotation.set(-.5, 0, s * .06); f.rotation.x = -1.1; });
  }
};

/* 主角：只出現背影、側面與眼睛 */
LOOKS.you = u => {
  const h = LOOKS.huang(u), G = h.heads[0]; for (const c of G.children.slice()) G.remove(c); const F = FACE.make('you', u); G.add(F); G.fc = F.face;
  h.root.traverse(o => { if (o.isSkinnedMesh && o !== h.root.skinM && o.material.color) o.material.color.multiply(new THREE.Color(.3, .5, .86)); });
  // 圍巾：兩圈，前面垂一段
  const m = liveMat({ color: lin('#77766e'), roughness: 1, side: 2 }, u), r = makeRng(6), ring = (R, y, w, tilt) => { const P = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; P.push(new THREE.Vector3(Math.sin(a) * R * (1 + Math.sin(a * 3 + y * 90) * .05), y + Math.cos(a) * tilt + Math.sin(a * 2 + 1) * .006, Math.cos(a) * R * 1.06 - .014)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 110, w, 16, true), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = (Math.sin(i % 17 * 2.4 + Math.floor(i / 17) * .22) * .0022 + (r() - .5) * .0012); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); return part(g, m); };
  const S1 = new THREE.Group(); S1.add(ring(.071, -.142, .026, -.012), ring(.083, -.172, .029, -.02)); const e = part(new THREE.BoxGeometry(.085, .26, .02, 4, 14, 2), m, .035, -.32, .092); e.rotation.set(-.12, .1, .06); S1.add(e); S1.position.copy(h.B.head.position); S1.position.y += .03; h.B.neck.add(S1); return h;
};
FACE.hairs.you = F => FACE.hair(F, { n: 2300, hl: 9.6, nape: -4.6, color: '#17110e', messy: .5, comb: p => { const t = clamp((p[1] - .06) / .03, 0, 1); return [-.5 * t + p[0] * 4 * (1 - t), -.9 * (1 - t), .95 * t - .3 * (1 - t), lerp(.04, .07, t), p[2] > .04 ? .75 : .45]; } });

/* 連續的背景聲：風、引擎、低音弦、耳鳴 */
Sound.bed = function (wind, eng, pad, ring) {
  if (!this.ctx) return; const c = this.ctx; if (!this.bd) {
    const w = this.loop('bandpass', 330, .7), e = this.loop('lowpass', 120, 1.2), mk = (fs, type, lp) => { const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = lp; f.connect(g); g.connect(this.master); for (const q of fs) { const o = c.createOscillator(); o.type = type; o.frequency.value = q; o.connect(f); o.start(); } return g; };
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .13; lg.gain.value = 130; l.connect(lg); lg.connect(w.f.frequency); l.start(); this.bd = [w.g, e.g, mk([46, 46.7, 92.3], 'sawtooth', 150), mk([55, 82.4, 110.4, 130.8], 'triangle', 420), mk([3136, 3151], 'sine', 6000)];
  }
  const t = c.currentTime; [wind * .5, eng * .55, eng * .14, pad * .085, ring * .012].forEach((v, i) => this.bd[i].gain.setTargetAtTime(v, t, i > 2 ? .9 : .45));
};
