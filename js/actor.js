// 職業美術雕刻的怪物模型：骨架在 actor/index.js，網格與貼圖在 actor/<名稱>.js（用到才載入）
'use strict';
const HA = { d: new Map(), all: [],
  get(k) { let e = this.d.get(k); if (!e) { e = { ok: false, on: [] }; e.wait = new Promise(r => { e.done = r; }); this.d.set(k, e); const s = document.createElement('script'); s.src = 'actor/' + k + '.js'; s.onerror = () => e.done(); document.head.appendChild(s); } return e; },
  tex(src, srgb) { return new Promise(r => { const t = new THREE.Texture(), i = new Image(); t.flipY = false; t.keep = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = isTouch ? 2 : 8; if (srgb) t.encoding = THREE.sRGBEncoding; i.onload = () => { let q = i; if (isTouch && !srgb && i.width > 512) { q = document.createElement('canvas'); q.width = 512; q.height = Math.round(512 * i.height / i.width); q.getContext('2d').drawImage(i, 0, 0, q.width, q.height); } t.image = q; t.needsUpdate = true; r(t); }; i.onerror = () => r(null); i.src = src; }); },
  geo(m) {
    const A = HB.arr.bind(HB), q = A(m.v, Int16Array), n = q.length / 3, P = new Float32Array(q.length), o = A(m.n, Int8Array), N = new Float32Array(q.length), w = A(m.w, Uint8Array), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), u = A(m.u, Uint16Array), U = new Float32Array(u.length), us = m.us || 1;
    for (let i = 0; i < q.length; i++) P[i] = q[i] / 8000; for (let i = 0; i < u.length; i++) U[i] = u[i] / 65535 * us;
    for (let i = 0; i < n; i++) {
      let x = o[i * 2] / 127, y = o[i * 2 + 1] / 127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const X = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(X)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
      const b = i * 5, k = i * 4; si[k] = w[b] & 15; si[k + 1] = w[b] >> 4; si[k + 2] = w[b + 1] & 15; si[k + 3] = w[b + 1] >> 4; sw[k] = w[b + 2] / 255; sw[k + 1] = w[b + 3] / 255; sw[k + 2] = w[b + 4] / 255; sw[k + 3] = Math.max(0, 1 - sw[k] - sw[k + 1] - sw[k + 2]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(A(m.f, Uint16Array), 1)); g.keep = true; return g;
  },
  // 顯示卡記憶體：一陣子沒出現在畫面上的貼圖先放掉，下次看到時會自動再傳
  sweep() { const n = performance.now(); for (const e of this.d.values()) if (e.L && e.used && n - e.used > (isTouch ? 15000 : 60000)) { e.used = 0; for (const m of e.L) for (const t of [m.c, m.n, m.r]) if (t) t.dispose(); } },
  // 每隻都載入完（截圖與測試用）
  ready() { return Promise.all([...this.d.values()].map(e => e.wait)); }
};
window.HA0 = HA; setInterval(() => HA.sweep(), 5000);
async function ACT(k, ms) {
  const e = HA.get(k), L = []; for (const m of ms) { const s = typeof m.t === 'number' ? L[m.t] : 0, [c, n, r] = s ? [s.c, s.n, s.r] : await Promise.all([HA.tex(m.t.c, 1), m.t.n ? HA.tex(m.t.n) : null, m.t.r ? HA.tex(m.t.r) : null]); L.push({ g: HA.geo(m), c, n, r, o: m.o, h: m.h }); }
  e.L = L; e.ok = true; for (const f of e.on) f(L); e.on = []; e.done();
}
/* 材質：顏色、法線、粗糙度貼圖；近距離被手電筒照到時壓住過亮的地方 */
function actMat(q, uB) {
  const o = q.o, p = { map: q.c, roughness: o.rough == null ? (q.r ? 1 : .6) : o.rough, metalness: o.metal || 0, side: o.side || THREE.FrontSide, skinning: true }; if (q.n) { p.normalMap = q.n; const s = o.ns_ || 1; p.normalScale = new THREE.Vector2(s, -s); } if (q.r && o.rough == null) p.roughnessMap = q.r; if (o.alpha) p.alphaTest = o.cutoff || .35;
  const m = liveMat(p, uB), base = m.onBeforeCompile, sss = (o.sss || 0).toFixed(2), gl = o.glow || 0, hair = o.hair ? 1 : 0;
  m.onBeforeCompile = function (s) {
    base.call(this, s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5);reflectedLight.directDiffuse+=reflectedLight.directDiffuse*vec3(1.,.28,.2)*fr*${sss};float lm=dot(reflectedLight.directDiffuse,vec3(.3,.59,.11));reflectedLight.directDiffuse/=1.+2.6*lm;reflectedLight.directSpecular/=1.+${hair ? '3.' : '1.4'}*dot(reflectedLight.directSpecular,vec3(.33));}`);
    if (gl) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*${gl.toFixed(2)};`);
  }; m.customProgramCacheKey = () => 'act' + [sss, gl, hair].join(); return m;
}
/* 建一隻：立刻有骨架，網格載入後自動掛上。回傳的東西和 human() 一樣 */
function actor(key, uB, o = {}) {
  const d = ACTP[key], P = d.P, par = { hip: null, spine: 'hip', chest: 'spine', neck: 'chest', head: 'neck', armL: 'chest', foreL: 'armL', handL: 'foreL', armR: 'chest', foreR: 'armR', handR: 'foreR', legL: 'hip', shinL: 'legL', legR: 'hip', shinR: 'legR' }, B = {}, root = new THREE.Group();
  const bones = BN.map(n => { const b = B[n] = new THREE.Bone(), q = par[n]; b.position.set(...(q ? P[n].map((v, i) => v - P[q][i]) : P[n])); if (q) B[q].add(b); return b; }), sk = new THREE.Skeleton(bones); root.add(bones[0]); bones[0].updateMatrixWorld(true); sk.calculateInverses();
  // 平常的頭與發怒的頭：看哪一組要顯示
  const heads = []; for (let i = 0; i < Math.max(1, d.n, o.heads || 1); i++) { const G = new THREE.Group(); G.position.y = .03; G.scale.setScalar(d.hs || 1); let on = !i; G.vis = []; Object.defineProperty(G, 'visible', { get: () => on, set: v => { on = v; for (const m of G.vis) m.visible = v; } }); B.head.add(G); heads.push(G); } const HG = heads.slice();
  const h = { root, B, P, heads, legs: [{ a: B.legL, f: B.shinL, s: -1 }, { a: B.legR, f: B.shinR, s: 1 }], arms: [{ a: B.armL, f: B.foreL, h: B.handL, s: -1 }, { a: B.armR, f: B.foreR, h: B.handR, s: 1 }], hy: d.hy, ty: d.ty, meshes: [], key, hs: d.hs || 1 };
  const E = HA.get(key), seen = () => { E.used = performance.now(); }, put = L => { for (const q of L) { const m = new THREE.SkinnedMesh(q.g, actMat(q, uB)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.onBeforeRender = seen; if (q.o.cast === 0) m.castShadow = false; if (q.o.alpha) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: q.c, alphaTest: .35, side: 2, skinning: true }); root.add(m); m.bind(sk, new THREE.Matrix4()); h.meshes.push(m); if (q.h != null) { HG[q.h].vis.push(m); m.visible = HG[q.h].visible; } if (o.each) o.each(m, q, h); } if (h.onload) h.onload(h); };
  const e = HA.get(key); if (e.ok) put(e.L); else e.on.push(put); return h;
}

/* 頭皮的形狀：從模型裡取出頭的頂點，讓頭髮貼著長 */
function skullOf(h, L) { const O = [], c = h.P.head, k = h.hs; for (const q of L) { if (q.h || q.o.side) continue; const s = q.g.attributes, P = s.position, W = s.skinWeight, I = s.skinIndex; for (let i = 0; i < P.count; i++) if (I.getX(i) === 4 && W.getX(i) > .8) O.push((P.getX(i) - c[0]) / k, (P.getY(i) - c[1] - .03) / k, (P.getZ(i) - c[2]) / k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O, 3)); return g; }
// 長髮：載入後才長出來。hd = 只跟著哪一顆頭
function actHair(h, u, o, hd) { const f = () => { const m = HA.d.get(h.key), g = m.skull || (m.skull = skullOf(h, m.L)), s = strands('act_' + h.key + (o.id || ''), o, u, g, { y: -(h.P.head[1] - h.P.neck[1] + .03) / h.hs, w: (h.P.armR[0]) * .95 / h.hs }); if (o.drop) s.position.y = o.drop; if (hd != null) h.heads[hd].add(s); else { s.position.y += .03; s.scale.multiplyScalar(h.hs); s.position.multiplyScalar(1); if (o.drop) s.position.y = .03 + o.drop * h.hs; h.B.head.add(s); } h.hair = s; }; const p = h.onload; h.onload = x => { if (p) p(x); f(); }; if (h.meshes.length) h.onload(h); return h; }
