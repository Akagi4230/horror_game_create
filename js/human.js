// 真人比例的頭與身體：資料在 human/geo.js，皮膚貼圖在 human/t/*.js（用到才載入）
'use strict';
const HB = { tex: new Map(), geo: new Map(),
  arr(s, T) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); },
  top(n) { const t = n === 'head' ? HUM.top : HUM.top[n]; if (!t.Q) { t.Q = this.arr(t.q, Uint16Array); t.V = this.arr(t.vm, Uint16Array); const u = this.arr(t.uv, Uint16Array); t.U = new Float32Array(u.length); for (let i = 0; i < u.length; i++) t.U[i] = u[i] / 65535; if (n === 'head') { let m = 0; for (const v of t.V) m = Math.max(m, v); this.sub(t, m + 1); } } return t; },
  /* 細分一次（Catmull–Clark）：先記下每個新頂點由哪些舊頂點組成 */
  sub(t, n) {
    const Q = t.Q, V = t.V, nf = Q.length / 4, E = new Map(), ev = [], ef = [], es = new Map(), esv = [], key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a, val = new Uint8Array(n), bd = new Uint8Array(n);
    const fe = new Uint32Array(Q.length), fs = new Uint32Array(Q.length); for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = Q[f * 4 + k], b = Q[f * 4 + (k + 1) % 4], K = key(V[a], V[b]); let e = E.get(K); if (e == null) { E.set(K, e = ev.length); ev.push([V[a], V[b]]); ef.push([]); } ef[e].push(f); fe[f * 4 + k] = e; const S2 = key(a, b); let q = es.get(S2); if (q == null) { es.set(S2, q = esv.length); esv.push([a, b, e]); } fs[f * 4 + k] = q; }
    ev.forEach(([a, b], e) => { if (ef[e].length < 2) bd[a] = bd[b] = 1; }); t.S = { n, nf, ev, ef, bd };
    const ns = V.length, U = new Float32Array((ns + esv.length + nf) * 2), VM = new Uint32Array(ns + esv.length + nf); U.set(t.U); VM.set(V); const en = ev.length; esv.forEach(([a, b, e], i) => { U[(ns + i) * 2] = (t.U[a * 2] + t.U[b * 2]) / 2; U[(ns + i) * 2 + 1] = (t.U[a * 2 + 1] + t.U[b * 2 + 1]) / 2; VM[ns + i] = n + e; });
    const X = new Uint32Array(nf * 16); for (let f = 0; f < nf; f++) { const c = ns + esv.length + f; VM[c] = n + en + f; for (let k = 0; k < 4; k++) { U[c * 2] += t.U[Q[f * 4 + k] * 2] / 4; U[c * 2 + 1] += t.U[Q[f * 4 + k] * 2 + 1] / 4; X.set([Q[f * 4 + k], ns + fs[f * 4 + k], c, ns + fs[f * 4 + (k + 3) % 4]], f * 16 + k * 4); } } t.Q2 = X; t.U2 = U; t.V2 = VM;
  },
  ref(t, P) {
    const { n, nf, ev, ef, bd } = t.S, Q = t.Q, V = t.V, en = ev.length, O = new Float32Array((n + en + nf) * 3), cnt = new Uint8Array(n), F = new Float32Array(n * 3), R = new Float32Array(n * 3), fo = (n + en) * 3;
    for (let f = 0; f < nf; f++) for (let c = 0; c < 3; c++) { let s = 0; for (let k = 0; k < 4; k++) s += P[V[Q[f * 4 + k]] * 3 + c]; s /= 4; O[fo + f * 3 + c] = s; for (let k = 0; k < 4; k++) { const v = V[Q[f * 4 + k]]; F[v * 3 + c] += s; if (!c) cnt[v]++; } }
    ev.forEach(([a, b], e) => { for (let c = 0; c < 3; c++) { const m = (P[a * 3 + c] + P[b * 3 + c]) / 2, f = ef[e]; O[(n + e) * 3 + c] = f.length > 1 ? (m + (O[fo + f[0] * 3 + c] + O[fo + f[1] * 3 + c]) / 2) / 2 : m; R[a * 3 + c] += m; R[b * 3 + c] += m; } });
    const ec = new Uint8Array(n); for (const [a, b] of ev) { ec[a]++; ec[b]++; } for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) { const k = cnt[v] || 1, i = v * 3 + c; O[i] = bd[v] ? P[i] : (F[i] / k + 2 * R[i] / ec[v] + (k - 3) * P[i]) / k; } return O;
  },
  build(t, P, Q, U, V) { const nv = P.length / 3, N = new Float32Array(P.length), X = []; for (let i = 0; i < Q.length; i += 4) { const a = V[Q[i]] * 3, b = V[Q[i + 1]] * 3, c = V[Q[i + 2]] * 3, d = V[Q[i + 3]] * 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[b], vy = P[d + 1] - P[b + 1], vz = P[d + 2] - P[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c, d]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } X.push(Q[i], Q[i + 1], Q[i + 2]); if (c !== d) X.push(Q[i], Q[i + 2], Q[i + 3]); }
    const m = V.length, p = new Float32Array(m * 3), n = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const q = V[i] * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; for (let c = 0; c < 3; c++) { p[i * 3 + c] = P[q + c]; n[i * 3 + c] = N[q + c] / l; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(X); g.keep = true; return g; },
  mesh(kind, src) { const t = this.top(kind), q = this.arr(src, Int16Array), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = q[i] / 8000; return t.S && !isTouch && !this.low ? this.build(t, this.ref(t, P), t.Q2, t.U2, t.V2) : this.build(t, P, t.Q, t.U, t.V); },
  /* 貼圖：先給一個灰色像素，腳本載入後換成真的 */
  skin(k) { let t = this.tex.get(k); if (!t) { const mk = (c, s) => { const d = document.createElement('canvas'); d.width = d.height = 1; const g = d.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const q = new THREE.Texture(d); q.flipY = false; q.keep = true; q.anisotropy = 4; if (s) q.encoding = THREE.sRGBEncoding; q.needsUpdate = true; return q; }; t = { map: mk('#6b645c', 1), h: mk('#808080'), ok: false }; this.tex.set(k, t); t.wait = new Promise(r => { t.done = r; }); const n = k.match(/^[a-z]+/)[0]; if (!this.req.has(n)) { this.req.add(n); const s = document.createElement('script'); s.src = 'human/t/' + n + '.js'; s.onerror = () => this.tex.forEach((q, j) => { if (j.match(/^[a-z]+/)[0] === n) q.done(); }); document.head.appendChild(s); } } return t; },
  // 身體網格只保留看得到的面（m 是每個面一個位元）
  cut(d, W) { const t = this.top('body'), m = this.arr(d.m, Uint8Array), q = this.arr(d.p, Int16Array), P = new Float32Array(q.length), sm = new Map(), mm = new Map(), Q = [], U = [], V = [], on = f => m[f >> 3] >> (f & 7) & 1, nf = t.Q.length / 4; for (let i = 0; i < q.length; i++) P[i] = q[i] / 4000; for (let f = 0; f < nf; f++) if (on(f)) for (let k = 0; k < 4; k++) mm.set(t.V[t.Q[f * 4 + k]], 0); [...mm.keys()].sort((a, b) => a - b).forEach((v, i) => mm.set(v, i)); for (let f = 0; f < nf; f++) if (on(f)) for (let k = 0; k < 4; k++) { const s = t.Q[f * 4 + k]; let i = sm.get(s); if (i == null) { sm.set(s, i = V.length); V.push(mm.get(t.V[s])); U.push(t.U[s * 2], t.U[s * 2 + 1]); } Q.push(i); } const g = this.build(t, P, Q, new Float32Array(U), V); return W ? W(g, V) : g; },
  req: new Set(), // 每個人物的貼圖併在一個檔裡，只要一次
  ready() { return Promise.all([...this.tex.values()].map(t => t.wait).concat(window.HA0 ? HA0.ready() : [], FACE.ready())); }
};
function HTEX(k, a, b) { const t = HB.skin(k); let n = 0; [[t.map, a], [t.h, b]].forEach(([q, u]) => { const i = new Image(); i.onload = () => { q.image = i; q.needsUpdate = true; if (++n === 2) { t.ok = true; t.done(); } }; i.src = u; }); }

/* 皮膚材質：顏色圖 + 高度圖（在著色器裡換成法線）+ 微細毛孔 + 皮下透光 */
function skinMat(k, uB, o = {}) {
  const t = HB.skin(k), m = liveMat({ map: t.map, roughness: o.rough == null ? .52 : o.rough, metalness: o.metal || 0, skinning: !!o.skin, side: o.side || THREE.FrontSide }, uB), base = m.onBeforeCompile, wet = (o.wet || 0).toFixed(2), sss = (o.sss == null ? .7 : o.sss).toFixed(2), bump = (o.bump == null ? 1 : o.bump).toFixed(2); m.extensions = { derivatives: true }; if (o.dim) m.color.setScalar(o.dim);
  m.onBeforeCompile = function (s) {
    base.call(this, s); s.uniforms.hMap = { value: t.h };
    s.fragmentShader = 'uniform sampler2D hMap;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `
{vec2 tx=vec2(1./512.);float hx=texture2D(hMap,vUv+vec2(tx.x,0.)).r-texture2D(hMap,vUv-vec2(tx.x,0.)).r,hy=texture2D(hMap,vUv+vec2(0.,tx.y)).r-texture2D(hMap,vUv-vec2(0.,tx.y)).r;
vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vUv),s1=dFdy(vUv);float dt=s0.x*s1.y-s1.x*s0.y;vec3 S1=normalize((q0*s1.y-q1*s0.y)*sign(dt)),T1=normalize((q1*s0.x-q0*s1.x)*sign(dt));
normal=normalize(normal-(S1*hx+T1*hy)*${bump}*5.5);}`)
      .replace('#include <roughnessmap_fragment>', `float hv=texture2D(hMap,vUv).r;float roughnessFactor=clamp(roughness-(hv-.5)*.5-${wet}*(.25+.5*smoothstep(.46,.56,hv)),.12,1.);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5);reflectedLight.directDiffuse+=reflectedLight.directDiffuse*vec3(1.,.28,.2)*fr*${sss};float lm=dot(reflectedLight.directDiffuse,vec3(.3,.59,.11));reflectedLight.directDiffuse/=1.+3.2*lm;reflectedLight.directSpecular/=1.+1.2*dot(reflectedLight.directSpecular,vec3(.33));}`);
  }; m.customProgramCacheKey = () => 'skin' + [wet, sss, bump].join(); return m;
}
/* 一顆頭：皮膚、眼球、牙齒、舌頭 */
function humHead(k, H, uB, fm) {
  const d = HUM.head[k], out = [], g = (n, s, f) => { const q = n + ':' + k; if (!HB.geo.has(q)) HB.geo.set(q, HB.mesh(f || n, s)); return HB.geo.get(q); };
  const s = part(g('head', d.p), skinMat(k, uB, fm)); out.push(s);
  if (d.e) { const q = eyeballs({ iris: d.e, noLid: 1, eyeS: d.R / .0148 * 1.0, walleye: H.walleye }, uB); out.push(q); }
  out.push(part(g('teeth', d.t), skinMat(d.gm || 'teeth', uB, { rough: .22, sss: .2, bump: .4 })), part(g('tong', d.g), liveMat({ color: lin(H.tongue || '#4a1613'), roughness: .3 }, uB))); out[out.length - 1].castShadow = out[out.length - 2].castShadow = false; return out;
}

// 身體膚色跟著臉走
const BODY_TONE = {"zhou": [1.062, 0.942, 0.787], "jia": [1.391, 1.361, 1.314], "huang": [1.225, 0.996, 0.766], "lin": [1.157, 1.217, 1.187], "police": [1.196, 1.044, 0.865], "auntie": [1.314, 1.327, 1.368], "hiker": [1.256, 1.05, 0.888], "pupa": [2.198, 2.423, 2.57], "pupb": [2.107, 2.271, 2.221]};
/* 整個身體與衣服：依照骨架擺好的網格，掛上 15 根骨頭 */
function humBody(key, uB, add, fm) {
  const d = HUM.body[key], O = [], W = (g, V, w) => { const b = HB.arr(w, Uint8Array), m = V.length, si = new Uint16Array(m * 4), sw = new Float32Array(m * 4); for (let q = 0; q < m; q++) { const v = V[q] * 2; si[q * 4] = b[v] & 15; si[q * 4 + 1] = b[v] >> 4; sw[q * 4] = b[v + 1] / 255; sw[q * 4 + 1] = 1 - sw[q * 4]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; }, pos = s => { const q = HB.arr(s, Int16Array), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = q[i] / 4000; return P; };
  const get = (k, f) => { if (!HB.geo.has(k)) HB.geo.set(k, f()); return HB.geo.get(k); };
  const bg = get('body:' + key, () => HB.cut(d, (g, V) => W(g, V, d.w)));
  { const m = skinMat(key + 'B', uB, Object.assign({ rough: .52 }, fm, { skin: true })), t = BODY_TONE[key]; if (t) m.color.setRGB(...t); O.push(add(bg, m)); }
  d.c.forEach((c, n) => { const g = get('wear:' + key + n, () => { const t = HB.top(c.t); return W(HB.build(t, pos(c.p), t.Q, t.U, t.V), t.V, c.w); }), o = Object.assign({ rough: .9, sss: 0, skin: true, side: THREE.DoubleSide }, c.o); const m = skinMat(c.x, uB, o); if (c.a) { m.alphaTest = .5; } O.push(add(g, m)); if (c.a) { const e = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: .5, side: 2, skinning: true }); O[O.length - 1].customDepthMaterial = e; } }); return O;
}
// 額外的手臂：同一個身體的右臂，彎好姿勢後單獨取出來
function humLimb(key, uB, fm) { const d = HUM.body[key]; if (!d || !d.l) return null; const k = 'limb:' + key; if (!HB.geo.has(k)) HB.geo.set(k, HB.cut(d.l)); return part(HB.geo.get(k), skinMat(key + 'B', uB, Object.assign({ rough: .5, side: THREE.DoubleSide }, fm))); }
// 短髮：貼著頭皮的髮片網格
function humHair(k, uB, G) { const h = HUM.head[k].h; if (!h) return; const n = 'mhair:' + k; if (!HB.geo.has(n)) HB.geo.set(n, HB.mesh(h.t, h.p)); const t = HB.skin('hair_' + h.t.slice(5)), m = skinMat('hair_' + h.t.slice(5), uB, { rough: .62, sss: 0, side: THREE.DoubleSide, bump: .7 }); m.alphaTest = .42; m.color = lin(h.c).multiplyScalar(3.4); const q = part(HB.geo.get(n), m); q.customDepthMaterial = cutDepth(t.map); G.add(q); return q; }

/* 頭髮：從頭皮長出來、貼著頭骨與肩膀垂下的細髮束 */
let hairTex, hairDepth;
function hairMap() {
  if (hairTex) return hairTex; hairTex = new THREE.CanvasTexture(Tex.canvas(512, 512, (g, w, h) => { const r = makeRng(17); g.clearRect(0, 0, w, h); for (let k = 0; k < 4; k++) { const n = [70, 44, 24, 9][k], x0 = k * 128; for (let i = 0; i < n; i++) { const x = x0 + 9 + r() * 110, v = 90 + r() * r() * 165 | 0, l = h * (k === 3 ? .8 + r() * .2 : .5 + r() * .5); g.strokeStyle = `rgb(${v},${v},${v})`; const a = [(r() - .5) * 16, (r() - .5) * 26, (r() - .5) * 34], cl = q => Math.max(x0 + 5, Math.min(x0 + 123, q)); let p = [x, 0]; for (let j = 1; j <= 18; j++) { const t = j / 18, q = [cl(x + a[0] * Math.sin(t * 3) + a[2] * t * t), l * t]; g.lineWidth = (k === 3 ? 2.6 : 1.4 + r() * 2.2) * (1 - t * .75); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); p = q; } } } })); hairTex.keep = true; hairTex.anisotropy = 8; hairTex.flipY = true; return hairTex;
}
function skullMap(g) {
  if (g.skull) return g.skull; const p = g.attributes.position, A = 48, E = 32, R = new Float32Array(A * E), C = [0, .025, -.012]; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - C[0], y = p.getY(i) - C[1], z = p.getZ(i) - C[2], r = Math.hypot(x, y, z), a = Math.round((Math.atan2(x, z) / 6.2832 + .5) * A) % A, e = clamp(Math.round((Math.asin(clamp(y / r, -1, 1)) / Math.PI + .5) * (E - 1)), 0, E - 1); if (r > R[e * A + a]) R[e * A + a] = r; }
  for (let q = 0; q < 6; q++) for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) if (!R[e * A + a]) { let s = 0, n = 0; for (const [d, f] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const v = R[clamp(e + d, 0, E - 1) * A + (a + f + A) % A]; if (v) { s += v; n++; } } if (n) R[e * A + a] = s / n; }
  const f = (x, y, z) => { const X = x - C[0], Y = y - C[1], Z = z - C[2], r = Math.hypot(X, Y, Z) || 1, a = (Math.atan2(X, Z) / 6.2832 + .5) * A, e = clamp((Math.asin(clamp(Y / r, -1, 1)) / Math.PI + .5) * (E - 1), 0, E - 1.001), a0 = Math.floor(a), e0 = Math.floor(e), g1 = (i, j) => R[j * A + (i % A + A) % A]; return lerp(lerp(g1(a0, e0), g1(a0 + 1, e0), a - a0), lerp(g1(a0, e0 + 1), g1(a0 + 1, e0 + 1), a - a0), e - e0); }; return g.skull = { f, C };
}
function strandMat(o, uB) {
  const mt = hairMap(), m = liveMat({ map: mt, vertexColors: true, alphaTest: .32, side: THREE.DoubleSide, color: lin(o.color || '#15100e').multiplyScalar(1.6), roughness: o.wet ? .4 : .62 }, uB), base = m.onBeforeCompile;
  m.onBeforeCompile = function (s) { base.call(this, s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);if(dot(normal,normalize(vViewPosition))<0.)normal=normalize(normal+normalize(vViewPosition)*.8);normal=normalize(normal+cross(normal,vec3(0.,1.,0.))*(hs-.4)*1.5);vec3 geometryNormal=normal;').replace('#include <roughnessmap_fragment>', 'float hs=texture2D(map,vUv).r;float roughnessFactor=roughness+(.5-hs)*.35;').replace('#include <normal_fragment_maps>', ''); }; { const b1 = m.onBeforeCompile; m.onBeforeCompile = function (s) { b1.call(this, s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=.42/(1.+4.*dot(reflectedLight.directSpecular,vec3(.33)));reflectedLight.directDiffuse/=1.+3.*dot(reflectedLight.directDiffuse,vec3(.33));'); }; } { // 髮絲跟著動作慢半拍甩動，越靠髮尾越明顯
    const b2 = m.onBeforeCompile; m.uSw = { value: new THREE.Vector4() }; m.onBeforeCompile = function (s) { b2.call(this, s); s.uniforms.uSw = m.uSw; s.vertexShader = 'uniform vec4 uSw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float st=1.-uv.y;float sl=smoothstep(.02,-.12,position.y);transformed+=(uSw.xyz+vec3(sin(uSw.w*1.3+position.y*9.+position.z*14.),0.,cos(uSw.w*1.1+position.y*8.+position.x*15.))*.0035)*st*st*sl;}'); }; }
  m.customProgramCacheKey = () => 'strand';
  return m;
}
function swayHair(q) {
  const m = q.material, S0 = { p: null, o: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 }, a = new THREE.Vector3(), d = new THREE.Vector3(), Q = new THREE.Quaternion(), sc = new THREE.Vector3(); if (!m.uSw) return q;
  q.onBeforeRender = () => { const n = performance.now(), dt = Math.min(.05, (n - S0.t) / 1000); if (dt < .008) return; S0.t = n; q.matrixWorld.decompose(a, Q, sc); a.set(0, -.12, .05).applyMatrix4(q.matrixWorld); if (!S0.p || S0.p.distanceTo(a) > 1.2) { S0.p = a.clone(); S0.o.set(0, 0, 0); S0.v.set(0, 0, 0); } d.copy(a).sub(S0.p).multiplyScalar(-1.15); S0.p.copy(a); S0.o.add(d); S0.v.addScaledVector(S0.o, -95 * dt).multiplyScalar(Math.exp(-7 * dt)); S0.o.addScaledVector(S0.v, dt); if (S0.o.length() > .13) S0.o.setLength(.13); d.copy(S0.o).applyQuaternion(Q.invert()).divideScalar(sc.x || 1); m.uSw.value.set(d.x, d.y * .5, d.z, n / 1000 % 1000); }; return q;
}
/* o: len 長度, front 遮臉的比例, part 分線位置, n 數量, messy 亂度, bald 露頭皮, clump 結塊 */
function strands(key, o, uB, head, sh) {
  const geo = S.get('strand:' + key, () => {
    const r = makeRng(key.length * 131 + key.charCodeAt(0)), sk = skullMap(head), C = sk.C, N = Math.round((o.n || 230) * 1.9 * (isTouch ? .6 : 1)), seg = isTouch ? 11 : 16, P = [], Nn = [], U = [], K = [], X = [], part = o.part || 0, messy = o.messy == null ? .35 : o.messy, cl = [];
    const run = (dir, len, off, ov, wob) => { const d0 = Math.hypot(...dir), n = dir.map(v => v / d0), R0 = sk.f(C[0] + n[0], C[1] + n[1], C[2] + n[2]) + .0015; let p = n.map((v, i) => C[i] + v * R0), sx = Math.sign(p[0] - part) || 1, d = [sx * (.5 - Math.max(0, -n[2]) * .6), -.15, ov ? .55 : -.35 - Math.max(0, n[2]) * .5], st = len / seg; const L = [p]; for (let s = 1; s <= seg; s++) { const t = s / seg; d[1] -= .32 + .35 * t; d[0] *= .8; d[2] *= .84; const l = Math.hypot(...d); p = p.map((v, i) => v + d[i] / l * st); p[0] += Math.sin(t * 7 + wob) * .0016 * (1 + messy * 3 * t); p[2] += Math.cos(t * 6 + wob * 2) * .0016 * (1 + messy * 2 * t);
      for (let it = 0; it < 2; it++) { const x = p[0] - C[0], y = p[1] - C[1], z = p[2] - C[2], q = Math.hypot(x, y, z); if (p[1] > -.13) { const lim = sk.f(...p) + off * (1 + t); if (q < lim) { const k = lim / q; p = [C[0] + x * k, y < 0 ? p[1] : C[1] + y * k, C[2] + z * k]; if (y < 0) { const f = Math.hypot(x, z) || 1e-3, w = Math.sqrt(Math.max(0, lim * lim - y * y)); if (f < w) { p[0] = C[0] + x / f * w; p[2] = C[2] + z / f * w; } } } } }
      if (sh) { const y0 = sh.y, ax = clamp(p[0], -sh.w, sh.w), dy = p[1] - y0, dz = p[2] + .01, rr = Math.hypot(p[0] - ax, dy, dz), m = .058 + off; if (rr < m) { p[1] = y0 + dy * m / rr; p[2] = -.01 + (dz || .01) * m / rr; } if (p[1] < y0) { const bz = (.115 + off) * Math.sqrt(Math.max(.15, 1 - (p[0] / (sh.w * 1.25)) ** 2)); if (Math.abs(p[0]) < sh.w * 1.2 && Math.abs(p[2]) < bz) p[2] = (p[2] >= -.01 ? 1 : -1) * bz; } }
      L.push(p.slice()); } return L; };
    for (let i = 0; i < N; i++) {
      const th = i * 2.39996 + r() * .4, v = Math.sqrt((i + .5) / N), front = Math.cos(th), low = front > .5 ? .62 : front > 0 ? .18 : -.28; let el = Math.PI / 2 - v * (Math.PI / 2 - low); const dir = [Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)]; if (o.bald && (r() < o.bald * .75 || (front > .1 && el < 1.15 - front * .1))) continue;
      const ov = front > .35 && el > .5 && r() < (o.front || 0), len = o.len * (.62 + r() * .5) * (ov ? (o.frontLen || 1) : 1), kind = r() < .5 ? 0 : r() < .6 ? 1 : r() < .7 ? 2 : 3, L = run(dir, len, .001 + r() * .009, ov, r() * 7);
      let c = cl.find(q => Math.hypot(q[0][0] - L[0][0], q[0][1] - L[0][1], q[0][2] - L[0][2]) < .022 && q.ov === ov); if (!c || cl.length < 8) { c = L; c.ov = ov; cl.push(c); } const ck = (o.clump == null ? .6 : o.clump) * r();
      const w0 = [.0075, .0065, .006, .004][kind] * (.7 + r() * .7) * (o.thick || 1) * (o.bald ? .55 : 1), base = P.length / 3, tn = .55 + r() * .75; for (let s = 0; s <= seg; s++) { const t = s / seg, p = L[s].map((q, j) => lerp(q, c[s][j], ck * t * .85)), a = L[Math.max(0, s - 1)], b = L[Math.min(seg, s + 1)], T3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ox = p[0] - C[0], oy = p[1] > 0 ? p[1] - C[1] : .02, oz = p[2] - C[2] + .001; let sd = [T3[1] * oz - T3[2] * oy, T3[2] * ox - T3[0] * oz, T3[0] * oy - T3[1] * ox]; const l = Math.hypot(...sd) || 1; sd = sd.map(q => q / l); let nn = [sd[1] * T3[2] - sd[2] * T3[1], sd[2] * T3[0] - sd[0] * T3[2], sd[0] * T3[1] - sd[1] * T3[0]]; const nl = (Math.hypot(...nn) || 1) * (nn[0] * ox + nn[1] * oy + nn[2] * oz < 0 ? -1 : 1), w = w0 * Math.min(1, .55 + t * 6) * (1 - t * t * .55), sh2 = tn * (.45 + .55 * Math.min(1, t * 5)) * (o.grey ? 1 : 1 - .25 * t); for (const e of [-1, 1]) { P.push(p[0] + sd[0] * w * e, p[1] + sd[1] * w * e, p[2] + sd[2] * w * e); Nn.push(nn[0] / nl + sd[0] * e * .45, nn[1] / nl + sd[1] * e * .45, nn[2] / nl + sd[2] * e * .45); U.push((kind + .5 + e * .47) / 4, 1 - t * .985); K.push(sh2, sh2, sh2); } if (s < seg) { const q = base + s * 2; X.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(X); return g;
  });
  const mt = hairMap(), m = strandMat(o, uB);
  const q = part(geo, m), g = new THREE.Group(); q.customDepthMaterial = hairDepth || (hairDepth = cutDepth(mt)); swayHair(q); g.add(q); return g;
}

/* 把擺好姿勢的人物烘成不動的網格，教室裡一整班的學生用同一份 */
function bakeLook(h) {
  const out = [], v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(); h.root.updateMatrixWorld(true);
  h.root.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.normal) return; const src = o.geometry, P = src.attributes.position, Q = src.attributes.normal, m = P.count, p = new Float32Array(m * 3), q = new Float32Array(m * 3), g = new THREE.BufferGeometry(), sk = o.isSkinnedMesh; let B; N3.getNormalMatrix(o.matrixWorld);
    if (sk) { o.skeleton.update(); B = o.skeleton.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(bn.matrixWorld, o.skeleton.boneInverses[i]).multiply(o.bindMatrix)); }
    for (let i = 0; i < m; i++) {
      if (sk) { a.set(0, 0, 0); b.set(0, 0, 0); for (let k = 0; k < 2; k++) { const w = src.attributes.skinWeight.array[i * 4 + k]; if (!w) continue; const T4 = B[src.attributes.skinIndex.array[i * 4 + k]]; a.addScaledVector(v.fromBufferAttribute(P, i).applyMatrix4(T4), w); b.addScaledVector(n.fromBufferAttribute(Q, i).transformDirection(T4), w); } } else { a.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(Q, i).applyMatrix3(N3); }
      b.normalize(); a.toArray(p, i * 3); b.toArray(q, i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); for (const k of ['uv', 'color']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); o.material.skinning = false; out.push([g, o.material, o.castShadow]);
  }); return out;
}
