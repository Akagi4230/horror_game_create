// 寫實道具與材質：讀取 kit/ 的圖集與幾何，放進各區並烘焙光照，遠的換低面數。只有外觀，不動亂數、碰撞與規則
'use strict';
const Kit = {
  dir: 'kit/', texs: {}, mats: [], tri: new Set(), level: 2, geo: {}, zones: [], wait: [],
  names: { d: true, n: false, m: false },
  /* 貼圖：名稱_d 顏色、_n 法線、_m（R 遮蔽 G 粗糙 B 金屬）。低畫質只載顏色而且縮半 */
  tex(name, e, col = '#555') {
    const id = name + '_' + e; let t = this.texs[id]; if (t) return t;
    t = this.texs[id] = new THREE.Texture(Tex.canvas(4, 4, g => { g.fillStyle = e === 'n' ? '#8080ff' : e === 'm' ? '#ffb000' : col; g.fillRect(0, 0, 4, 4); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.keep = true; t.kid = id; if (e === 'd') t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; this.load(t); return t;
  },
  load(t) {
    const lv = this.level, col = t.kid.endsWith('_d'), half = lv < 1 || lv < 2 && !col && t.kid[0] === 'K'; t.anisotropy = lv > 1 ? 8 : lv ? 4 : 1; if (lv < 1 && !col) return; if (t.lvl === (half ? 0 : 1) || t.busy) return; t.busy = true;
    this.wait.push(new Promise(ok => { const im = new Image(); im.onload = () => { t.busy = false; t.lvl = half ? 0 : 1; t.image = half ? Tex.canvas(im.width >> 1, im.height >> 1, (g, w, h) => g.drawImage(im, 0, 0, w, h)) : im; t.needsUpdate = true; ok(); }; im.onerror = () => { t.busy = false; ok(); }; im.src = this.dir + t.kid + '.webp'; }));
  },
  ready() { const w = this.wait; this.wait = []; return Promise.all(w); },
  // 一組三張貼圖接到材質上
  bind(m, name, col, rep, ns = 1) {
    m.kit = { name, rep, ns, r: m.roughness, col }; this.fit(m); this.mats.push(m); m.addEventListener('dispose', () => { this.mats = this.mats.filter(q => q !== m); }); return m;
  },
  fit(m) {
    const { name, rep, ns, r, col } = m.kit, hi = this.level > 0, C = t => { if (!rep) return t; t.repeat.set(rep[0], rep[1]); return t; };
    m.map = C(this.tex(name, 'd', col)); m.normalMap = hi ? this.tex(name, 'n') : null; m.roughnessMap = m.metalnessMap = hi ? this.tex(name, 'm') : null; m.normalScale.set(ns, ns); m.roughness = hi ? 1 : r; m.metalness = hi ? 1 : .06; m.needsUpdate = true;
  },
  setLevel(l) { if (l === this.level) return; this.level = l; for (const id in this.texs) { const t = this.texs[id]; if (l < 1 && !id.endsWith('_d')) { t.dispose(); continue; } this.load(t); } this.mats.forEach(m => this.fit(m)); this.tri.forEach(m => { m.needsUpdate = true; }); this.zones.forEach(z => z && z.G.children.forEach(o => { if (o.fx) o.visible = l > 0; })); this.lodAt = null; },
  // 換區時把用不到的表面貼圖從顯示卡卸下
  trim(k) { const use = new Set(); for (let z = k - 1; z <= k + 1; z++) (SURF[z] || []).forEach(n => use.add(n)); for (const id in this.texs) { const n = id.slice(0, -2); if (/^[wfc]\w$/.test(n) && !use.has(n)) { this.texs[id].dispose(); delete this.texs[id]; } } },
  /* 幾何：base64 → 陣列 */
  get(n) {
    if (this.geo[n]) return this.geo[n]; const d = KIT_DATA[n], D = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
    return this.geo[n] = { a: d.a, b: d.b, leaf: d.l, g: d.g.map(q => ({ p: D(q[0], Int16Array), n: D(q[1], Int8Array), u: D(q[2], Uint16Array), i: D(q[3], Uint16Array) })) };
  },
  put(w, k, n, x, y, z, ry = 0, s = 1, tint = '#ffffff', rx = 0, rz = 0) { if (n === 'plant') this.put(w, k, 'plantp', x, y, z, ry, s, tint); const S0 = Array.isArray(s) ? s : [s, s, s]; (w.kit[k] = w.kit[k] || []).push([n, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...S0)), tint]); },
  // 發亮的螢幕：同一張圖集，整區畫一次。c 是格子編號，8 欄 4 列
  screen(w, k, x, y, z, a, W0, H0, c, dim = 1) { (w.scr[k] = w.scr[k] || []).push([x, y, z, a, W0, H0, c, dim]); },
  build(w, k, G, u) {
    const L = w.kit[k] || [], CELL = 18, B = new Map(), V = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3(), memo = new Map();
    const lit = (x, y, z, nx, ny, nz) => { const a = Math.round(nx * 1.3), b = Math.round(ny * 1.3), c = Math.round(nz * 1.3), key = `${Math.round(x * 3.3)},${Math.round(y * 2.5)},${Math.round(z * 3.3)},${a}${b}${c}`; let q = memo.get(key); if (!q) { const l = Math.hypot(a, b, c) || 1; memo.set(key, q = w.light(x, y, z, a / l, b / l, c / l)); } return q; };
    for (const [n, M, tint] of L) {
      const g = this.get(n), e = M.elements, lf = g.leaf || g.a === 'Y' ? 1 : 0, ck = g.a + (lf ? 'l' : '') + ',' + Math.floor(e[12] / CELL) + ',' + Math.floor(e[14] / CELL); let c = B.get(ck); if (!c) B.set(ck, c = { a: g.a, leaf: lf, x: (Math.floor(e[12] / CELL) + .5) * CELL, z: (Math.floor(e[14] / CELL) + .5) * CELL, L: [{ p: [], n: [], u: [], c: [], s: [], f: [], e: [], i: [] }, { p: [], n: [], u: [], c: [], s: [], f: [], e: [], i: [] }] });
      nm.getNormalMatrix(M); const col = lin(tint), flip = M.determinant() < 0;
      g.g.forEach((q, h) => {
        const o = c.L[h], base = o.p.length / 3, P = q.p, Q = q.n, U = q.u;
        for (let i = 0, E = P.length / 3; i < E; i++) {
          V.set(P[i * 3] / 2000, P[i * 3 + 1] / 2000, P[i * 3 + 2] / 2000).applyMatrix4(M); N.set(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]).applyMatrix3(nm).normalize();
          o.p.push(V.x, V.y, V.z); o.n.push(N.x * 127, N.y * 127, N.z * 127); o.u.push(U[i * 2] * 2, U[i * 2 + 1] * 2); o.c.push(col.r * 255, col.g * 255, col.b * 255); const l = lit(V.x, V.y, V.z, N.x, g.leaf ? Math.abs(N.y) : N.y, N.z); o.s.push(l[0], l[1], l[2]); o.f.push(l[3], l[4], l[5]); o.e.push(l[6]);
        }
        for (let i = 0; i < q.i.length; i += 3) flip ? o.i.push(q.i[i] + base, q.i[i + 2] + base, q.i[i + 1] + base) : o.i.push(q.i[i] + base, q.i[i + 1] + base, q.i[i + 2] + base);
      });
    }
    const M = {}, mat = (a, leaf) => M[a + leaf] || (M[a + leaf] = this.bind(bakedMat(Object.assign({ roughness: .7, kitAO: 1 }, leaf ? { alphaTest: .45, side: 2 } : {}), u, 0, .0008, 0, k === RES ? .12 : .5), 'K' + a, '#5a564e', null, .9));
    const out = this.zones[k] = { L: [], G }; for (const c of B.values()) {
      const ms = c.L.map((o, h) => { const g = new THREE.BufferGeometry(), A = (n, a, T, s, nz) => g.setAttribute(n, new THREE.BufferAttribute(new T(a), s, nz)); A('position', o.p, Float32Array, 3); A('normal', o.n, Int8Array, 3, true); A('uv', o.u, Uint16Array, 2, true); A('color', o.c, Uint8Array, 3, true); A('aS', o.s, Float32Array, 3); A('aF', o.f, Float32Array, 3); A('aE', o.e, Float32Array, 1); g.setIndex(o.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(o.i), 1) : new THREE.BufferAttribute(new Uint16Array(o.i), 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat(c.a, c.leaf)); m.castShadow = !h && (!c.leaf || c.a === 'Y'); m.receiveShadow = true; m.visible = !h; G.add(m); return m; }); out.L.push({ x: c.x, z: c.z, ms });
    }
    const S0 = w.scr[k]; if (S0) { const P = [], U = [], C = []; for (const [x, y, z, a, W0, H0, c, dim] of S0) { const tx = Math.cos(a) * W0 / 2, tz = -Math.sin(a) * W0 / 2, h = H0 / 2, cx = (c % 8) / 8, cy = 1 - Math.floor(c / 8) / 4; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x + tx * s, y + h * t, z + tz * s); U.push(cx + (s + 1) / 2 * .121 + .002, cy - .246 + (t + 1) / 2 * .242); C.push(dim, dim, dim); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.tex('scr', 'd', '#0a1412'), vertexColors: true, side: 2 }))); }
    this.shafts(w, k, G, u); w.kit[k] = null; w.scr[k] = null;
  },
  // 燈下的光束：一區一次繪製；低畫質不畫
  shafts(w, k, G, u) {
    const L = w.lamps.filter(q => q.k === k && (q.kind === 'S' || q.kind === 'F')); if (!L.length) return; const P = [], A = [], K = [], c = ZONES[k].lamp, top = k === TUN ? .6 : .08;
    for (const q of L) { const out = k === YARD && w.at(Math.floor(q.x / T), Math.floor(q.z / T)) === HALL, a = out || k === TUN ? .08 : q.along ? .6 : .15, b = out || k === TUN ? .08 : q.along ? .15 : .6, y1 = out ? 3.1 : H - top, y0 = .05, g = out ? 1.1 : .62, R0 = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [p, r] = R0[i], [s, t] = R0[(i + 1) % 4], V = [[p * a, r * b, 1], [s * a, t * b, 1], [s * (a + g), t * (b + g), 0], [p * (a + g), r * (b + g), 0]]; for (const v of [0, 1, 2, 0, 2, 3]) { const e = V[v]; P.push(q.x + e[0], e[2] ? y1 : y0, q.z + e[1]); A.push(e[2]); K.push(q.kind === 'S' ? 0 : 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(A, 1)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { uS: u.uS, uF: u.uF, uC: { value: new THREE.Vector3(...c).multiplyScalar(k === RES ? .035 : .075) }, uT: this.uT }, vertexShader: 'attribute float aH,aK;uniform float uS,uF;varying float vH,vL,vD;varying vec3 vP;void main(){vH=aH;vL=mix(uS,uF,aK);vP=position;vec4 e=viewMatrix*vec4(position,1.);vD=-e.z;gl_Position=projectionMatrix*e;}', fragmentShader: `uniform vec3 uC;uniform float uT;varying float vH,vL,vD;varying vec3 vP;${GLSL_NOISE}
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float f=abs(dot(n,normalize(cameraPosition-vP)));float a=vH*vH*(.55+.9*vn(vec2(vP.x+vP.z,vP.y*1.4+uT*.07)*2.1+uT*.05))*smoothstep(0.,.7,f)*smoothstep(.4,2.2,vD)*smoothstep(26.,12.,vD);gl_FragColor=vec4(uC*vL*a,1.);}` }); m.extensions = { derivatives: true };
    const q = new THREE.Mesh(g, m); q.renderOrder = 4; q.frustumCulled = false; q.fx = true; q.visible = this.level > 0; G.add(q);
  },
  uT: { value: 0 },
  // 貼地的薄霧：三層，跟著鏡頭走
  fog(scene) {
    this.mist = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { uC: { value: new THREE.Color(0, 0, 0) }, uA: { value: 0 }, uT: this.uT, uO: { value: i * 17.3 } }, vertexShader: 'varying vec3 vP;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 e=viewMatrix*w;vD=length(e.xyz);gl_Position=projectionMatrix*e;}', fragmentShader: `uniform vec3 uC;uniform float uA,uT,uO;varying vec3 vP;varying float vD;${GLSL_NOISE}
void main(){vec2 p=vP.xz*.55+uO+vec2(uT*.045,uT*.02);float n=vn(p)*.5+vn(p*2.3+uT*.04)*.3+vn(p*5.1-uT*.05)*.2;gl_FragColor=vec4(uC,uA*smoothstep(.42,.85,n)*smoothstep(1.2,3.5,vD)*smoothstep(14.,7.,vD));}` })); m.renderOrder = 3; m.frustumCulled = false; m.position.y = [.16, .38, .66][i]; scene.add(m); return m; });
  },
  step(w, k, cam, dt) { this.uT.value += dt; if (!this.mist) return; const A = [0, .2, .16, .1, .3, .34, .34, .3][k] * (this.level > 0 ? 1 : 0); const c = this.mc = this.mc || new THREE.Color(); w.ambient(cam.position.x, cam.position.z, c); this.mist.forEach((m, i) => { m.visible = A > 0; m.position.x = cam.position.x; m.position.z = cam.position.z; if (k === DRAIN) m.position.y = .42 + i * .16; else m.position.y = [.16, .38, .66][i]; m.material.uniforms.uA.value = A; m.material.uniforms.uC.value.setRGB(c.r * .5 + .012, c.g * .5 + .014, c.b * .5 + .016); }); },
  // 遠近換面數
  lod(x, z) { const q = this.lodAt; if (q && Math.abs(q[0] - x) + Math.abs(q[1] - z) < 1.5) return; this.lodAt = [x, z]; if (typeof Game !== 'undefined' && Game.world && Game.zone === FORB) Game.world.placePupils(x, z); const R = this.level > 1 ? 17 : this.level ? 12 : 8; for (const o of this.zones) if (o) for (const c of o.L) { const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - 9, near = d < R - 6; if (c.ms[0].visible !== near) { c.ms[0].visible = near; c.ms[1].visible = !near; } } }
};
// 每一區的牆、地板、天花板：[貼圖, 牆的橫向格數倒數…]
const SURF = [['w0', 'f0', 'c0'], ['w1', 'f1', 'c1'], ['w2', 'f2', 'c2'], ['w3', 'f3', 'c3'], ['w4', 'f4', 'w4'], ['w5', 'f5', 'c5'], ['w6', 'f6', 'c6', 'wf', 'f7'], ['w7', 'f7', 'c7']];

/* ───────── 家具對照：把原本的方塊換成模型，位置、碰撞、可搜的點都沿用 ───────── */
// put(名稱,u,y,d,轉角,縮放,色)：u 沿牆、d 離牆，0 度面向房間
const REPL = {
  desk: { hide: 1, add(q) {
    const ro = q.k === TUN || q.k === DRAIN || q.k === YARD && q.h(1) < .5; if (ro) q.put('wtable', 0, 0, .42, 0, [1.5, .955, 1.08], '#b9ad9c'); else q.put('odesk', 0, 0, .42, 0, [.85, .97, .84], q.k === RES ? '#ffffff' : '#b5b09f');
    if (!(q.k === TUN || q.k === DRAIN)) { q.put('crt', -.25, .765, .43, .1 * (q.h(2) - .5), 1, q.k === RES ? '#ffffff' : '#a59c86'); const on = q.k !== FORB && q.k !== YARD && q.h(3) < (q.k === RES ? .7 : .4); q.scr(-.25, .765 + .302, .43 + .076, .325, .25, on ? 16 + Math.floor(q.h(4) * 5) : 23, on ? .8 : 1); q.put('ochair', -.2 + (q.h(5) - .5) * .4, 0, 1.1, Math.PI + (q.h(6) - .5) * 1.6, 1, q.k === RES ? '#ffffff' : '#8f897a'); }
    else { q.put('oil', -.55, .765, .3, 0, 1); q.put('stool', -.2, 0, 1.05, q.h(6) * 6, 1); q.put('ammo', -.2, .765, .4, q.h(7) * 2, 1); }
    q.put('binder', .1, .765, .5, q.h(8) * 2 - 1, .6); if (q.h(9) < .5) q.put('books', -.62, .765, .2, 0, .75); else q.put('clip', .12, .765, .28, q.h(10), .9); if (q.h(11) < .45) q.put('box', .62, .765, .18, q.h(12), .6); if (q.h(13) < .4) q.put('can', -1.05, 0, .3, q.h(14) * 6, .62);
  } },
  shelf: { hide: 1, add(q) {
    const wood = q.k === RES || q.k === YARD || q.k === FORB || q.room && q.room.type === 'lib', vault = q.k === VAULT;
    if (vault && q.h(1) < .35) { q.put('vcab', 0, 0, .28, 0, [.95, .92, .8]); return; }
    if (wood) { q.put('bshelf', 0, 0, .26, 0, [1.42, .97, .8], q.k === RES ? '#ffffff' : '#9c9284'); for (const y of [.12, .39, .955, 1.25, 1.62]) for (let c = 0; c < 3; c++) { const u = -.6 + c * .58; if (q.h(y * 97 + c) < .62) q.put('books', u + q.h(y * 31 + c) * .08, y, .3, 0, [1, .98, 1], ['#ffffff', '#8fa09a', '#a58a80', '#c9c0a8'][Math.floor(q.h(y * 13 + c * 5) * 4)]); else if (q.h(y * 53 + c) < .5) q.put('box', u, y, .27, 1.57, [.62, .62, .8]); } }
    else { for (const s of [-1, 1]) q.put('rack', s * .49, 0, .27, 0, [1.05, 1.05, .78], q.k === DRAIN ? '#9a8a78' : '#d8d6d0'); const T0 = { [SPEC]: ['box', 'blue', 'medbox', 'pc2'], [LAB]: ['blue', 'pc1', 'box', 'chem', 'kettle'], [VAULT]: ['box', 'scase', 'chest', 'vase', 'tbox', 'binder'], [TUN]: ['ammo', 'crate1', 'jerry', 'tbox', 'gmask'], [DRAIN]: ['pc2', 'tbox', 'bucket', 'jerry', 'boots'] }[q.k] || ['box', 'tbox']; for (const y of [.46, .97, 1.485]) for (let c = 0; c < 4; c++) { const u = -.72 + c * .48; if (q.h(y * 71 + c) > .74 || y === .46 && u > .2 && u < .9) continue; const n = T0[Math.floor(q.h(y * 37 + c) * T0.length)], b = KIT_DATA[n].b, s = Math.min(.42 / b[0], .4 / b[1], .4 / b[2], 1); q.put(n, u, y, .27, (q.h(y + c) - .5) * .5, s); } }
  } },
  locker: { hide: 1, add(q) { q.put('locker', 0, 0, .345, 0, [1, 1.02, .98], q.k === RES ? ['#ffffff', '#d5dccf', '#e2ddcc'][Math.floor(q.h(1) * 3)] : q.k === TUN ? '#9aa07c' : q.k === FORB || q.k === DRAIN ? ['#a3937c', '#8f9482'][Math.floor(q.h(1) * 2)] : ['#c9d2cc', '#b7bdb2', '#c8bda6'][Math.floor(q.h(1) * 3)]); const v = q.h(2); if (v < .3) q.put('box', .1, 2.04, .34, q.h(3), [1, .8, 1]); else if (v < .4) q.put('scase', 0, 2.04, .34, .1, .8); } },
  cabinet: { hide: 1, add(q) { for (const u of [-.55, 0, .55]) q.put('fcab', u, 0, .31, (q.h(u + 3) - .5) * .05, [1, 1, .96], q.k === RES ? '#ffffff' : ['#b3aa94', '#a5ada3', '#b9b4a5'][Math.floor(q.h(u + 5) * 3)]); q.put('books', -.55, 1.32, .3, .1, .9); if (q.h(9) < .6) q.put('box', 0, 1.32, .3, q.h(10), .8); if (q.k === RES) q.put('plant2', .72, 1.32, .2, 1, 1); } },
  bench: { hide: 1, add(q) { if (q.k === RES) for (const u of [-.54, 0, .54]) q.put('mono', u, 0, .33, (q.h(u + 2) - .5) * .3, [.82, .84, .82], '#e6e8e6'); else q.put('wbench', 0, 0, .26, 0, [1.36, .92, .8], q.k === TUN ? '#9a8a70' : '#c9bfb4'); } },
  barrels: { hide: 1, add(q) { [[-.4, .36], [.35, .4], [0, .95]].forEach(([u, d], i) => q.put(['drum1', 'drum2', 'drum3'][Math.floor(q.h(i + 1) * 3)], u, 0, d, q.h(i + 7) * 6, [.98, .99, .98], q.k === RES ? '#ffffff' : '#a59d90')); if (q.h(11) < .6) q.put('jerry', .86, 0, .3, q.h(12) * 3, 1); } },
  barrel: { hide: 1, add(q) { q.put(['drum1', 'drum2', 'drum3', 'can', 'gas'][Math.floor(q.h(1) * 5)], 0, 0, .36, q.h(2) * 6, 1, '#b5ada0'); if (q.h(3) < .5) q.put(q.k === TUN ? 'jerry' : 'pc2', .55, 0, .26, q.h(4) * 2, .9, '#c5c0b4'); if (q.h(5) < .4) q.put('bag', -.55, 0, .28, q.h(6) * 6, .9); } },
  crates: { hide: 1, add(q) {
    const army = q.k === TUN || q.k === VAULT; if (army) { q.put('mcrate', -.45, 0, .5, 0, [.66, .87, 1.4]); q.put('mcrate2', -.45, .4, .5, .06, [1, 1.33, 1.35]); q.put('crate1', .45, 0, .45, 0, [.86, .857, 1.6]); q.put('crate1', .45, .3, .45, Math.PI, [.84, .857, 1.55]); if (q.tall) q.put('mcrate', -.5, .8, .45, .15, [.55, .9, 1.1]); if (q.h(1) < .5) q.put('ammo', .95, 0, .3, q.h(2) * 3, 1); }
    else { q.put('box', -.45, 0, .5, 1.57, [1.5, 1.17, 2.0]); q.put('box', -.45, .4, .5, 1.62, [1.45, 1.17, 1.9]); q.put('pc2', .45, 0, .45, 0, [1.35, 1.18, 1.6]); q.put('pc2', .45, .3, .45, .05, [1.33, 1.18, 1.6]); if (q.tall) q.put('box', -.5, .8, .45, 1.4, [1.1, 1.5, 1.35]); if (q.h(1) < .5) q.put('bag', 1, 0, .32, q.h(2) * 6, 1); }
  } },
  bed: { hide: 1, add(q) { q.put('gurney', 0, 0, .5, Math.PI, [1, .89, 1], '#e8e4d8'); } },
  bunk: { hide: 1, add(q) { const t = q.k === TUN ? '#8f8a74' : '#c5bfae'; q.put('bedf', 0, 0, .5, 1.571, [1, .95, 1.02], t); q.put('bedf', 0, .9, .5, 1.571, [1, .95, 1.02], t); q.put('mattress', 0, .42, .5, 1.571, [.97, .85, 1], t); q.put('mattress', 0, 1.32, .5, 1.571, [.97, .85, 1], t); for (const u of [-.98, .98]) for (const d of [.08, .92]) q.box(u, .95, d, .035, 1.9, .035, '#4b463c'); if (q.h(1) < .5) q.put('scase', -.5, 0, .62, .1, .9); if (q.h(2) < .5) q.put('boots', .3, 0, .95, q.h(3), 1); } },
  stall: { hide: ['#b6b6ac'], add(q) { q.put('toilet', 0, 0, .37, 0, 1, q.k === RES ? '#ffffff' : '#b0a88e'); } },
  sink: { hide: ['#a9ada6', '#c9ccc4', '#3a3d3b', '#888'], add(q) { for (const u of [-.36, .36]) q.put('sink', u, 0, .24, 0, [1.1, 1.02, 1.05], q.k === RES ? '#ffffff' : '#b9b19a'); } },
  mirror: { hide: ['#8d918a', '#b9bcb4', '#3a3d3b'], add(q) { for (const u of [-.42, .42]) q.put('sink', u, 0, .24, 0, [1.1, 1.02, 1.05], q.k === RES ? '#ffffff' : '#b0a78e'); } },
  tank: { hide: 1, add(q) { q.put('tank', 0, 0, .6, 0, [1, 1, 1]); q.put('unborn', 0, .62 + q.h(1) * .12, .6, q.h(2) * 6, .95 + q.h(3) * .2); } },
  rack: { hide: 1, keepGlow: 1, add(q) { for (const u of [-.43, .43]) q.put('server', u, 0, .45, 0, [1.04, 1, .97]); } },
  fuse: { hide: 1, add(q) { q.put('fuse', 0, 1.08, .18, 0, [1.3, 1.45, .8], q.k === RES ? '#ffffff' : '#c0b8a5'); } },
  ext: { hide: ['#a32018', '#1a1a1a'], add(q) { q.put('exting', 0, .74, .16, 0, [1.05, 1.12, 1.05]); if (q.h(1) < .5) q.put('alarm', .42, 1.35, .015, 0, 1.15); } },
  phone: { hide: 1, add(q) { q.put('payphone', 0, 1.02, .16, 0, 1, q.k === RES ? '#ffffff' : '#b5ab95'); } },
  tv: { hide: 1, add(q) { q.put('wtable', 0, 0, .35, 0, [1, .76, .8]); q.put('tv1', 0, .61, .36, 0, [1.25, 1.2, 1.1]); q.scr(-.075, .61 + .295, .36 + .262, .43, .33, 22, .5); } },
  radio: { hide: 1, add(q) { q.put('wtable', 0, 0, .35, 0, [1.08, .955, .85]); q.put('radio', 0, .765, .33, 0, 1.15); } },
  mic: { hide: ['#4b4d4b', '#33302b', '#23262a'], keepGlow: 0, add(q) { q.put('odesk', 0, 0, .4, 0, [.76, .97, .78]); q.put('radio', -.3, .765, .28, 0, 1.05); q.put('laptop', .45, .765, .4, 0, .6); } },
  scope: { hide: 1, add(q) { q.put('odesk', 0, 0, .38, 0, [.66, 1.1, .74], '#d6dcd6'); q.put('scope', 0, .867, .38, 2.6, .95); q.put('chem', -.36, .867, .2, 0, .45); q.put('stool', .1, 0, .95, q.h(1) * 6, 1.1); } },
  fridge: { hide: 1, add(q) { q.put('fridge', 0, 0, .37, 0, [1, 1, 1], q.k === RES ? '#ffffff' : '#a59d86'); } },
  cctv: { hide: 1, keepGlow: 0, add(q) { q.cctv(1); } }, monitors: { hide: 1, add(q) { q.cctv(.55); } },
  morgue: { hide: 1, add(q) { q.put('morgue', 0, 0, .4, 0, [1, 1, .95]); } },
  valve: { hide: 1, add(q) { q.put('valvep', 0, 0, .18, 0, 1); } },
  incense: { hide: ['#5e1a12', '#7a2a1c', '#9a7434'], keepGlow: 1, add(q) { q.put('ctable', 0, 0, .35, 0, [.6, 1.4, 1.65], '#c9a99a'); q.put('vase2', -.4, .925, .32, 0, .5); q.put('vase2', .4, .925, .32, 0, .5); q.cyl(0, .985, .38, .11, .12, '#9a7434', 20); } },
  fortune: { hide: ['#5e1a12'], keepGlow: 1, add(q) { q.put('ctable', 0, 0, .35, 0, [.6, 1.4, 1.65], '#c9a99a'); } },
  vend: { hide: ['#5b1712', '#1a1a1a', '#0c0c0c', '#a33', '#b98', '#575', '#357', '#cb8'], keepGlow: 1, add(q) { q.put('vend', 0, 0, .455, 0, 1, q.k === RES ? '#ffffff' : '#c9c0b4'); } },
  claw: { hide: ['#7a3550', '#b7a9a0', '#999', '#8d6c4a', '#7e2f2a', '#a79a80', '#4c5a48'], keepGlow: 1, add(q) { q.put('claw', 0, 0, .45, 0, 1, q.k === RES ? '#ffffff' : '#d5ccc6'); } },
  copier: { hide: 1, keepGlow: 1, add(q) { q.put('copier', 0, 0, .4, 0, 1, q.k === RES ? '#ffffff' : '#b9b09a'); } },
  piano: { hide: 1, add(q) { q.put('piano', 0, 0, .27, 0, 1, '#d8cfc4'); } },
  altar: { hide: ['#5e100d', '#3b0a08', '#8e1a14'], keepGlow: 1, add(q) { q.put('ctable', 0, 0, .45, 0, [1.15, 1.56, 2.3], '#d98f80'); q.put('candle', -.55, 1.03, .3, .3, .8); q.put('vase', .75, 1.03, .32, 0, .8); q.put('screen', 1.6, 0, .35, -.3, 1.1); q.put('screen', -1.6, 0, .35, .3, 1.1); } }
};
// 房間中央的大件
const REPLC = {
  table: { hide: ['#33403f', '#8fb0ab', '#a05a42'], add(q) { q.put('chem', -.1, .93, -.1, 0, .95); q.put('mscope', .72, .93, -.25, .6, 1); q.put('clip', -.6, .93, .28, .4, 1); q.put('stool', -.35, 0, .78, 1, 1.1); q.put('stool', .5, 0, -.8, 3, 1.1); } },
  racks: { hide: 1, keepGlow: 1, add(q) { for (const a of [-.48, .48]) for (const s of [0, 1]) q.put('server', a, 0, s ? -.22 : .22, s ? Math.PI : 0, [1.15, 1, .52]); } },
  gen: { hide: ['#8c3127', '#333', '#4a1d18', '#4a4a47'], add(q) { q.put('gener', -.25, .24, 0, 0, [1.75, 1.75, 1.75]); q.put('ubox2', .68, .24, 0, 1.571, [.95, .9, 1.1]); } },
  cage: { add(q) { const L = q.k === VAULT ? ['statue', 'ccab', 'chest', 'lion', 'bust', 'screen', 'vase', 'wheel'] : ['wheel', 'gurney0', 'chest', 'bag', 'schair'], n = L[Math.floor(q.h(1) * L.length)]; if (n === 'gurney0') { q.put('mattress', 0, .12, 0, .4, 1, '#8a7a60'); q.put('bucket', .6, .12, .5, 0, .9); return; } if (n === 'lion' || n === 'bust' || n === 'vase') { q.put('mcrate', 0, .12, 0, .1, [1, 1.3, 1.2]); q.put(n, 0, .725, 0, q.h(2) - .5, 1.35); } else q.put(n, 0, .12, 0, (q.h(2) - .5) * 1.2, n === 'ccab' ? [.95, .8, 1] : n === 'statue' ? .95 : 1.05); } },
  class: { hide: 1, add(q) { const f = q.k === FORB; for (const a of [-.72, .72]) for (const b of [-.75, .65]) { const i = a * 3 + b; q.put('sdesk', a, 0, b - .4, Math.PI + (q.h(i) - .5) * .14, [.92, .82, .8], f ? '#a3967c' : '#d9cfb8'); q.put('schair', a, 0, b + .13, Math.PI + (q.h(i + 9) - .5) * .2, [.76, .84, .7], f ? '#8c8a80' : '#cfd2d2'); } } }
};
// 走廊與地面的雜物：[名稱, 縮放, 離牆, 高度(選), 機率權重]
const LITTER = [
  [['plant', 1, .4, 0, 4], ['wet', 1, .6, 0, 2], ['can', .8, .3, 0, 3], ['mono', .9, .35, 0, 3], ['box', 1, .3, 0, 2], ['cam', 1.1, .3, 2.45, 4], ['alarm', 1.2, .015, 1.35, 3], ['broom', 1, .12, 0, 1], ['chalk', .9, .45, 0, 1]],
  [['bag', 1, .32, 0, 3], ['pc2', 1, .3, 0, 2], ['box', 1.1, .3, 0, 3], ['cam', 1.1, .3, 2.45, 3], ['crutch', 1, .13, 0, 1], ['drum2', .9, .35, 0, 2], ['bucket', .8, .35, 0, 2], ['medbox', 1, .25, 0, 1], ['boots', 1, .2, 0, 1], ['rat', 1, .25, 0, 2]],
  [['blue', 1, .35, 0, 3], ['gas', 1.2, .25, 0, 3], ['pc1', 1, .3, 0, 2], ['cam', 1.1, .3, 2.45, 3], ['drum2', .9, .35, 0, 3], ['bag', 1, .3, 0, 2], ['boots', 1, .2, 0, 2], ['tbox', 1, .25, 0, 1], ['rat', 1, .25, 0, 2]],
  [['scase', 1, .25, 0, 2], ['box', 1.2, .32, 0, 4], ['cam', 1.1, .3, 2.45, 5], ['ubox1', .9, .25, 0, 3], ['ladder', 1, .4, 0, 1], ['htruck', 1, .35, 0, 1], ['ammo', 1, .2, 0, 1], ['vase', 1, .25, 0, 1]],
  [['mrock0', .13, .16, -.04, 4], ['mrock1', .16, .16, -.05, 4], ['mrock3', .15, .16, -.05, 4], ['pick', 1, .1, 0, 1], ['spade', 1, .08, 0, 1], ['sledge', 1, .08, 0, 1], ['ammo', 1, .2, 0, 3], ['gmask', .45, .2, 0, 1], ['jerry', 1, .2, 0, 2], ['cement', 1, .3, 0, 3], ['lantern', 1.2, .2, 0, 1], ['boots', 1, .2, 0, 2], ['bold1', .3, .3, -.05, 3]],
  [['tyre', 1, .2, 0, 3], ['bag', 1, .32, 0, 4], ['rat', 1.1, .25, 0, 4], ['bucket', .9, .35, 0, 2], ['debris', 1, .4, 0, 3], ['rim', 1, .3, 0, 1], ['branch0', 1, .3, 0, 2], ['drum3', .95, .36, 0, 2], ['pc2', 1, .3, 0, 2]],
  [['tyre', 1, .2, 0, 2], ['bag', 1, .3, 0, 2], ['bucket', 1, .35, 0, 1], ['ac', 1, .22, 0, 2], ['broom', 1, .12, 0, 1], ['schair', 1, .4, 0, 2], ['nettle0', 1.5, .2, 0, 6], ['nettle1', 1.6, .2, 0, 6], ['grass0', 1.6, .2, 0, 8], ['fern2', 1.2, .3, 0, 5], ['peri0', 1.5, .25, 0, 3]],
  [['schair', 1, .45, 0, 4], ['sdesk', 1, .4, 0, 3], ['bag', 1, .3, 0, 2], ['broom', 1, .12, 0, 2], ['box', 1, .3, 0, 2], ['crutch', 1, .13, 0, 1], ['bucket', .8, .3, 0, 1], ['rat', 1, .25, 0, 2], ['wheel', 1, .6, 0, 1]]
];
Kit.wrap = function (w, type, s, room, R) {
  const k = zoneOf(s.j), [nx, nz] = s.n, tx = -nz, tz = nx, ox = (s.i + .5) * T - nx * T / 2, oz = (s.j + .5) * T - nz * T / 2, a = Math.atan2(nx, nz), P = (u, d) => [ox + tx * u + nx * d, oz + tz * u + nz * d];
  const h = n => { const v = Math.sin((s.i * 12.9898 + s.j * 78.233 + n * 37.719 + w.seed % 977) * 1.013) * 43758.5453; return v - Math.floor(v); };
  const q = { k, room, h, tall: R.some(b => b > 1.5 && b < 1.7), put: (n, u, y, d, ry = 0, sc = 1, c, rx, rz) => { const [x, z] = P(u, d); this.put(w, k, n, x, y, z, a + ry, sc, c, rx, rz); }, scr: (u, y, d, W0, H0, c, dim) => { const [x, z] = P(u, d); this.screen(w, k, x, y, z, a, W0, H0, c, dim); }, box: (u, y, d, W0, H0, D, c) => { const [x, z] = P(u, d); w.box(k, x, y, z, nx ? D : W0, H0, nx ? W0 : D, c); }, cyl: (u, y, d, r, H0, c, n = 14) => { const [x, z] = P(u, d); w.props[k].later(new THREE.CylinderGeometry(r, r * .8, H0, n), M4(x, y, z), c); } };
  q.cctv = v => { q.put('odesk', 0, 0, .42, 0, [.9, .97, .84]); for (let c = 0; c < 3; c++) for (let b = 0; b < 2; b++) { const u = (c - 1) * .58, y = 1.12 + b * .44; q.box(u, y, .2, .56, .42, .3, '#24272a'); q.box(u, y, .352, .52, .38, .012, '#0b0d0e'); q.scr(u, y + .008, .3605, .47, .33, h(c + b * 3) < (v === 1 ? .9 : .6) ? (c + b * 3 + Math.floor(h(9) * 6)) % 12 : 21, v); } q.put('ochair', .1, 0, 1.15, Math.PI + h(4) - .5, 1); q.put('binder', .55, .765, .6, .3, .6); q.box(-.1, .785, .62, .46, .03, .17, '#23241f'); };
  return q;
};
const NUL = { later() { } }, sieve = (b, hide) => hide === 1 ? NUL : { later(g, m, c, e) { if (!hide || !hide.includes(c)) b.later(g, m, c, e); } };
// 包在原本的 piece／center 外面：亂數、碰撞、互動點照舊，只換看得到的東西
Kit.hook = function (W0) {
  const p0 = W0.prototype.piece, c0 = W0.prototype.center, a0 = W0.prototype.addBox;
  W0.prototype.addBox = function (x0, z0, x1, z1, h, o) { if (this.boxLog) this.boxLog.push(h); return a0.call(this, x0, z0, x1, z1, h, o); };
  W0.prototype.piece = function (type, s, room) { const K = REPL[type]; if (!K) return p0.call(this, type, s, room); const k = zoneOf(s.j), P = this.props[k], G = this.glow[k]; this.props[k] = sieve(P, K.hide); if (!K.keepGlow) this.glow[k] = NUL; this.boxLog = []; p0.call(this, type, s, room); this.props[k] = P; this.glow[k] = G; const L = this.boxLog; this.boxLog = null; K.add(Kit.wrap(this, type, s, room, L)); };
  W0.prototype.center = function (type, i, j, room) { const K = REPLC[type]; if (!K) return c0.call(this, type, i, j, room); const k = zoneOf(j), P = this.props[k], G = this.glow[k]; this.props[k] = sieve(P, K.hide); if (!K.keepGlow) this.glow[k] = NUL; c0.call(this, type, i, j, room); this.props[k] = P; this.glow[k] = G; const x = (i + .5) * T, z = (j + .5) * T, h = n => { const v = Math.sin((i * 12.9898 + j * 78.233 + n * 37.719 + this.seed % 977) * 1.013) * 43758.5453; return v - Math.floor(v); }; K.add({ k, room, h, put: (n, a, y, b, ry = 0, sc = 1, c, rx, rz) => Kit.put(this, k, n, x + a, y, z + b, ry, sc, c, rx, rz) }); };
};
// 走廊雜物、戶外植物：用自己的亂數，靠牆放，不擋路
Kit.litter = function (w, k) {
  const r = makeRng(w.seed * 7 + k * 131 + 5), J = zoneTop(k), L = LITTER[k], W0 = L.reduce((a, q) => a + q[4], 0), pick = () => { let v = r() * W0; for (const q of L) if ((v -= q[4]) <= 0) return q; return L[0]; }, dens = [.16, .2, .2, .18, .36, .3, .3, .3][k];
  for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) {
    const g = w.at(i, j); if (g !== HALL || w.block[j * W + i]) continue; const x = (i + .5) * T, z = (j + .5) * T, near = DIRS.some(([a, b]) => w.at(i + a, j + b) === DOOR || w.at(i + a, j + b) === LOCK);
    for (const [a, b] of DIRS) { if (w.at(i + a, j + b) !== WALL || near || w.wallUse.has(`${i},${j},${-a},${-b}`) || r() > dens) continue; if (k === DRAIN && w.wet[j * W + i]) continue; const [n, s, d, y] = pick(), u = r.range(-.8, .8), nx = -a, nz = -b, X = x + a * T / 2 + nx * d - nz * u, Z = z + b * T / 2 + nz * d + nx * u, lean = ['broom', 'pick', 'spade', 'sledge', 'crutch'].includes(n); this.put(w, k, n, X, y, Z, Math.atan2(nx, nz) + (y > 0 || lean ? 0 : r.range(-.7, .7)), s * (y > 0 ? 1 : r.range(.9, 1.1)), k === RES ? '#ffffff' : '#bdb6a8', lean ? -.1 : 0, k === FORB && (n === 'schair') && r() < .5 ? 1.5 : 0); }
    if (k === YARD) { const n = 1 + r.int(3); for (let q = 0; q < n; q++) { const v = r(), e = r.pick(['grass0', 'grass1', 'grass2', 'grass3', 'weed0', 'weed1', 'grass4', 'nettle2']); if (v < .75) this.put(w, k, e, x + r.range(-1.1, 1.1), 0, z + r.range(-1.1, 1.1), r() * 6, r.range(1, 1.9), r.pick(['#9aa283', '#8d9478', '#a59f7e'])); } if (r() < .06) this.put(w, k, r.pick(['branch0', 'branch1', 'debris', 'branch2']), x + r.range(-.9, .9), .01, z + r.range(-.9, .9), r() * 6, 1, '#a59c8c'); }
    if (k === TUN && r() < .3) this.put(w, k, r.pick(['debris2', 'mrock2']), x + r.range(-.9, .9), -.02, z + r.range(-.9, .9), r() * 6, r() < .5 ? .7 : .05, '#a8988a');
  }
  // 遊樂設施、水池、古井腳邊的雜草
  if (k === YARD) for (const q of w.rides) { const n = { court: 6, stage: 8, bus: 16, truck: 14, pond: 20, well: 14, banyan: 18, pav: 10 }[q.kind] || 12, R = { pond: 3.6, banyan: 1.8, well: 1.25, bus: 1.35, god: 1.2, tower: 1.3 }[q.kind] || 2.4; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = R + r() * r() * 1.4, x = q.x + Math.cos(a) * d * (q.kind === 'bus' ? 2.6 : 1), z = q.z + Math.sin(a) * d; if (w.at(Math.floor(x / T), Math.floor(z / T)) !== HALL) continue; this.put(w, k, r.pick(['grass0', 'grass1', 'grass3', 'grass4', 'nettle0', 'nettle1', 'fern2', 'fern3', 'peri1']), x, 0, z, r() * 6, r.range(1.2, 2.2), r.pick(['#9aa283', '#8d9478', '#a59f7e'])); } if (q.kind === 'banyan') { this.put(w, k, 'root2', q.x + .3, -.04, q.z + .5, 1, .9, '#9c8f7c'); this.put(w, k, 'vase2', q.x - .5, 0, q.z + 2.1, 0, .5); this.put(w, k, 'candle', q.x - .1, 0, q.z + 2.2, 0, .7); } if (q.kind === 'play') this.put(w, k, 'tyre', q.x + .4, 0, q.z + 2.6, 1, 1.1); if (q.kind === 'truck') { this.put(w, k, 'jerry', q.x - 1.5, 0, q.z + 1.6, .4, 1); this.put(w, k, 'ammo', q.x + 1.4, 0, q.z + 2, 1.2, 1); } }
};
if (typeof World !== 'undefined') Kit.hook(World);
