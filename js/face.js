// 臉：真人掃描統計模型做的頭，每個角色骨架都不同。會眨眼、轉眼珠、呼吸、做表情、對嘴型
// 共用拓樸在 face/base.js，角色在 face/<名稱>.js（用到才載入）
'use strict';
const FACE = {
  B: null, D: new Map(), names: new Set(), alias: {}, cache: new Map(),
  has(k) { return this.names.has(this.alias[k] || k); },
  // ── 共用拓樸 ──
  base(o) {
    const A = HB.arr.bind(HB), U = Uint16Array, B = this.B = { vid: A(o.vid, U), t: o.t.map(q => new THREE.BufferAttribute(A(q, U), 1)), mt: o.mt.map(q => new THREE.BufferAttribute(A(q, U), 1)), mv: A(o.mv, U), lt: new THREE.BufferAttribute(A(o.lt, U), 1), mo: {} }, uv = q => { const a = A(q, U), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 65535; return new THREE.BufferAttribute(f, 2); };
    B.uv = uv(o.uv); B.lu = uv(o.lu); B.n = B.vid.length; { const q = A(o.mp, Int16Array); B.mp = new Float32Array(q.length); for (let i = 0; i < q.length; i++) B.mp[i] = q[i] / 1000; B.ear = A(o.ear, Int8Array); } B.nm = B.mv.length; let m = 0; for (const v of B.vid) m = Math.max(m, v); B.nv = m + 1;
    for (const k in o.mo) { const [s, i, d] = o.mo[k]; B.mo[k] = { s, i: A(i, U), d: A(d, Int8Array) }; }
  },
  get(k) { k = this.alias[k] || k; let e = this.D.get(k); if (!e) { e = { k, ok: false, on: [] }; e.wait = new Promise(r => { e.done = r; }); this.D.set(k, e); const s = document.createElement('script'); s.src = 'face/' + k + '.js'; s.onerror = () => e.done(); document.head.appendChild(s); } return e; },
  ready() { return Promise.all([...this.D.values()].map(e => e.wait)); },
  // 法線：貼圖接縫兩側的頂點共用同一個法線
  normals(P, T3, N, n) { const B = this.B, V = B.vid, a = this.acc || (this.acc = new Float32Array(B.nv * 3)); a.fill(0); for (let i = 0; i < T3.length; i += 3) { const p = T3[i] * 3, q = T3[i + 1] * 3, r = T3[i + 2] * 3, ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const c of [T3[i], T3[i + 1], T3[i + 2]]) { const o = V[c] * 3; a[o] += x; a[o + 1] += y; a[o + 2] += z; } } for (let i = 0; i < n; i++) { const o = V[i] * 3, l = Math.hypot(a[o], a[o + 1], a[o + 2]) || 1; N[i * 3] = a[o] / l; N[i * 3 + 1] = a[o + 1] / l; N[i * 3 + 2] = a[o + 2] / l; } },
  lod() { return isTouch ? 1 : Kit.level > 1 ? 0 : 1; },
  // ── 建立一顆頭：資料到了才長出來 ──
  make(k, uB, opt = {}) {
    const G = new THREE.Group(), e = this.get(k); G.face = new Face(G, e, uB, opt); if (e.ok) G.face.build(); else e.on.push(() => G.face.build()); return G;
  }
};
async function FCB(o) { FACE.base(o); o.names.forEach(n => FACE.names.add(n)); }
async function FC(k, d) {
  const e = FACE.D.get(k), A = HB.arr.bind(HB), F = (s, q) => { const a = A(s, Int16Array), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 40000; return f; };
  e.p = F(d.p); e.m = F(d.m); e.l = F(d.l); e.e = d.e; e.o = d.o || {}; e.s = d.k * 100;
  [e.map, e.h, e.r] = await Promise.all([CVP.tex(d.c, 1), CVP.tex(d.h), CVP.tex(d.r)]);
  const B = FACE.B, N = new Float32Array(e.p.length); FACE.normals(e.p, B.t[0].array, N, B.n); e.N = N; e.ok = true; for (const f of e.on) f(); e.on = []; e.done();
}

/* 皮膚：毛孔與皺紋來自高度圖，光會滲進皮膚（紅光走得比較遠），耳朵和鼻翼薄的地方透紅 */
FACE.skin = function (e, uB, o) {
  const m = liveMat({ map: e.map, roughness: 1, metalness: o.metal || 0 }, uB), b0 = m.onBeforeCompile, L = Kit.level > 0 && !isTouch ? 1 : 0, sss = o.sss == null ? 1 : o.sss, wet = o.wet || 0, bump = o.bump == null ? 1 : o.bump; m.extensions = { derivatives: true }; if (o.dim) m.color.setScalar(o.dim);
  m.onBeforeCompile = function (s) {
    b0.call(this, s); s.uniforms.hMap = { value: e.h }; s.uniforms.rMap = { value: e.r }; s.uniforms.uCut = { value: o.cut == null ? -.145 : o.cut }; s.uniforms.fk = { value: new THREE.Vector4(sss, wet, bump, 0) };
    s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = 'uniform sampler2D hMap,rMap;uniform float uCut;uniform vec4 fk;varying vec3 vO;vec3 fmap;\nfloat fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float fn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(/vec3 irradiance = dotNL \* directLight\.color;/, 'float nlR=dot(geometry.normal,directLight.direction);vec3 wr=vec3(.25,.09,.06)*fk.x*(.55+fmap.g);vec3 wrp=clamp((vec3(nlR)+wr)/(1.+wr),0.,1.);vec3 irradiance=wrp*wrp*(3.-2.*wrp)*.25*directLight.color+wrp*.75*directLight.color;').replace('* irradiance * BRDF_Specular_GGX(', '* irradiance * smoothstep(0., .1, nlR) * BRDF_Specular_GGX('))
      .replace('#include <map_fragment>', '#include <map_fragment>\n{float ny=smoothstep(uCut-.004,uCut-.045,vO.y+(fn(vO*160.)-.5)*.02);if(ny>0.&&fn(vO*2600.)*.5+fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.5<ny)discard;}').replace('#include <roughnessmap_fragment>', 'fmap=texture2D(rMap,vUv).rgb;float hv=texture2D(hMap,vUv).r;float roughnessFactor=clamp(fmap.r+(.5-hv)*.35-fk.y*.34,.13,1.);')
      .replace('#include <normal_fragment_maps>', `{vec2 tx=vec2(1./1536.,1./1024.);float hx=texture2D(hMap,vUv+vec2(tx.x,0.)).r-texture2D(hMap,vUv-vec2(tx.x,0.)).r,hy=texture2D(hMap,vUv+vec2(0.,tx.y)).r-texture2D(hMap,vUv-vec2(0.,tx.y)).r;
vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vUv),s1=dFdy(vUv);float dt=s0.x*s1.y-s1.x*s0.y;vec3 S1=normalize((q0*s1.y-q1*s0.y)*sign(dt)),T1=normalize((q1*s0.x-q0*s1.x)*sign(dt));
normal=normalize(normal-(S1*hx+T1*hy)*fk.z*3.2);${L ? 'float fw=1.-smoothstep(.0002,.0011,length(fwidth(vO)));if(fw>0.){vec3 w=vO*1500.;normal=normalize(normal+(vec3(fn(w),fn(w+19.),fn(w+37.))-.5)*.20*fw*fk.z);}' : ''}}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float lm=dot(reflectedLight.directDiffuse,vec3(.3,.59,.11));reflectedLight.directDiffuse/=1.+1.5*lm;reflectedLight.directSpecular/=1.+1.1*dot(reflectedLight.directSpecular,vec3(.33));float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);reflectedLight.directDiffuse+=reflectedLight.directDiffuse*vec3(.32,.08,.05)*fr*fk.x;}`);
  }; m.customProgramCacheKey = () => 'face' + L; return m;
};

/* 眼睛：虹膜在角膜後面（有折射位移），上眼瞼在眼球上投影，眼珠轉動在著色器裡算 */
FACE.iris = function (o) {
  const k = 'iris' + JSON.stringify(o); if (this.cache.has(k)) return this.cache.get(k); const t = new THREE.CanvasTexture(Tex.canvas(512, 512, (c, w) => {
    const r = makeRng(k.length * 7 + 3), h = w / 2, S = o.sclera || '#cfc6bc', cx = (a, l) => { const q = new THREE.Color(a).multiplyScalar(l); return `rgb(${[q.r, q.g, q.b].map(v => Math.min(255, v * 255 | 0))})`; }, al = (a, v) => { const q = new THREE.Color(a); return `rgba(${q.r * 255 | 0},${q.g * 255 | 0},${q.b * 255 | 0},${v})`; }; const g = c.createRadialGradient(h, h, 60, h, h, h); g.addColorStop(0, S); g.addColorStop(.55, cx(S, .93)); g.addColorStop(.8, o.rim || cx(S, .72)); g.addColorStop(1, o.rim2 || '#7a3f36'); c.fillStyle = g; c.fillRect(0, 0, w, w);
    const nb = Math.round(40 + 170 * (o.blood || 0)); for (let i = 0; i < nb; i++) { c.lineWidth = .5 + r() * (1 + 1.3 * (o.blood || 0)); c.strokeStyle = `rgba(${130 + r() * 50 | 0},${20 + r() * 20 | 0},18,${.10 + r() * (.22 + .3 * (o.blood || 0))})`; c.beginPath(); let a = r() * 7, q = h * 1.05; c.moveTo(h + Math.cos(a) * q, h + Math.sin(a) * q); const n = 5 + r() * 7; for (let j = 0; j < n; j++) { q -= 8 + r() * 12; a += (r() - .5) * .2; c.lineTo(h + Math.cos(a) * q, h + Math.sin(a) * q); } c.stroke(); }
    if (o.none) return; const R = 92 * (o.size || 1), P = R * (o.pupil == null ? .4 : o.pupil), I = o.iris || '#3a2314', J = o.iris2 || cx(I, 1.9), G2 = c.createRadialGradient(h, h, P * .8, h, h, R); G2.addColorStop(0, J); G2.addColorStop(.35, cx(I, 1.35)); G2.addColorStop(.8, I); G2.addColorStop(1, '#0b0706'); c.save(); c.shadowColor = '#100a08'; c.shadowBlur = 9; c.fillStyle = G2; c.beginPath(); c.arc(h, h, R, 0, 7); c.fill(); c.restore();
    for (let i = 0; i < 420; i++) { const a = r() * 6.283, v = r() < .5, q0 = P * (.95 + r() * .25), q1 = R * (.62 + r() * .33); c.strokeStyle = v ? al(J, .10 + r() * .28) : `rgba(8,5,3,${.08 + r() * .28})`; c.lineWidth = .6 + r() * 1.3; c.beginPath(); c.moveTo(h + Math.cos(a) * q0, h + Math.sin(a) * q0); const b = a + (r() - .5) * .16; c.quadraticCurveTo(h + Math.cos(b) * (q0 + q1) / 2, h + Math.sin(b) * (q0 + q1) / 2, h + Math.cos(a + (r() - .5) * .05) * q1, h + Math.sin(a + (r() - .5) * .05) * q1); c.stroke(); }
    c.lineWidth = R * .11; c.strokeStyle = 'rgba(10,7,6,.42)'; c.beginPath(); c.arc(h, h, R * .95, 0, 7); c.stroke(); const pg = c.createRadialGradient(h, h, P * .82, h, h, P * 1.08); pg.addColorStop(0, o.pc || '#020202'); pg.addColorStop(1, 'rgba(2,2,2,0)'); c.fillStyle = pg; c.beginPath(); c.arc(h, h, P * 1.1, 0, 7); c.fill();
    if (o.cloud) { const q = c.createRadialGradient(h, h, 0, h, h, R * 1.15); q.addColorStop(0, `rgba(188,192,184,${o.cloud})`); q.addColorStop(.7, `rgba(170,174,166,${o.cloud * .8})`); q.addColorStop(1, 'rgba(170,174,166,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++) { const x = h + (r() - .5) * R * 1.6, y = h + (r() - .5) * R * 1.6, z = c.createRadialGradient(x, y, 0, x, y, 8 + r() * 26); z.addColorStop(0, `rgba(205,208,198,${o.cloud * .25})`); z.addColorStop(1, 'rgba(205,208,198,0)'); c.fillStyle = z; c.fillRect(0, 0, w, w); } }
  })); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.keep = true; this.cache.set(k, t); return t;
};
FACE.eye = function (o, uB) {
  const t = this.iris(o), m = liveMat({ map: t, roughness: .07 }, uB), b0 = m.onBeforeCompile; m.uG = { value: new THREE.Matrix3() }; m.uL = { value: new THREE.Vector4(.42, .34, o.glow || 0, 0) }; m.extensions = { derivatives: true };
  m.onBeforeCompile = function (s) {
    b0.call(this, s); s.uniforms.uG = m.uG; s.uniforms.uL = m.uL; s.vertexShader = 'varying vec3 vO,vE,n0,n1,n2;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vE=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)/dot(modelMatrix[0].xyz,modelMatrix[0].xyz);n0=normalMatrix[0];n1=normalMatrix[1];n2=normalMatrix[2];');
    s.fragmentShader = 'varying vec3 vO,vE,n0,n1,n2;uniform mat3 uG;uniform vec4 uL;vec3 gq;float gr;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec3 od=normalize(vO);gq=uG*od;gr=length(gq.xy);vec3 ev=uG*normalize(vE-vO);vec2 par=gq.z>0.?ev.xy*.16*smoothstep(.42,.12,gr):vec2(0.);vec2 euv=gq.z>0.?.5+(gq.xy-par)*.44:vec2(.02,.5);vec4 tc=mapTexelToLinear(texture2D(map,euv));diffuseColor*=tc;float ao=smoothstep(uL.x+.10,uL.x-.34,od.y)*smoothstep(-uL.y-.16,-uL.y+.20,od.y)*smoothstep(.98,.62,abs(od.x));diffuseColor.rgb*=mix(vec3(.16,.10,.09),vec3(1.),ao);')
      .replace('#include <normal_fragment_maps>', 'if(gq.z>0.){float cb=smoothstep(.46,.36,gr);vec3 bn=normalize(vec3(gq.xy*1.9,gq.z));vec3 on=transpose(uG)*bn;normal=normalize(mix(normal,normalize(mat3(n0,n1,n2)*on),cb));}')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float lm=dot(reflectedLight.directDiffuse,vec3(.3,.59,.11));reflectedLight.directDiffuse/=1.+2.4*lm;reflectedLight.directSpecular*=1.5;totalEmissiveRadiance+=tc.rgb*uL.z*smoothstep(.45,.3,gr);}');
  }; m.customProgramCacheKey = () => 'faceeye'; return m;
};
FACE.eyeGeo = () => FACE.cache.get('eg') || (FACE.cache.set('eg', (() => { const g = new THREE.SphereGeometry(1, 28, 20); g.keep = true; return g; })()), FACE.cache.get('eg'));

/* 控制一張臉：眨眼、視線、表情、說話、呼吸 */
class Face {
  constructor(G, e, uB, opt) { Object.assign(this, { G, e, uB, opt, w: {}, tgt: {}, t: Math.random() * 9, nb: 1 + Math.random() * 3, bl: 0, gx: 0, gy: 0, sx: 0, sy: 0, ns: 0, talk: 0, last: 0, key: '' }); }
  build() {
    const e = this.e, B = FACE.B, o = Object.assign({}, e.o, this.opt), G = this.G, keep = g => { g.keep = true; return g; }; this.o = o;
    const g = this.g = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(e.p.slice(), 3); this.N = new THREE.BufferAttribute(e.N.slice(), 3); this.P.usage = this.N.usage = THREE.DynamicDrawUsage; g.setAttribute('position', this.P); g.setAttribute('normal', this.N); g.setAttribute('uv', B.uv); g.setIndex(B.t[FACE.lod()]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -.02, 0), .24); this.ld = FACE.lod();
    const s = this.skin = part(g, FACE.skin(e, this.uB, o)); G.add(s);
    // 牙齦與牙齒
    if (!o.noMouth) { const mg = this.mg = new THREE.BufferGeometry(), n = B.nm, C = new Float32Array(n * 3), gc = lin(o.gum || '#6a2a26'), tc = lin(o.tooth || '#b8a98c'), rc = lin(o.root || '#6b4a2c'), q = new THREE.Color(), tm = [0, 0, 0, 0]; let y0 = 0, c0 = 0; for (let i = 0; i < n; i++) if (B.mv[i] + 14000 > 17038) { y0 += e.m[i * 3 + 1]; c0++; } y0 /= c0; for (let i = 0; i < n; i++) { const x = e.m[i * 3], y = e.m[i * 3 + 1], z = e.m[i * 3 + 2], tooth = B.mv[i] + 14000 > 17038, d = clamp((z - .025) / .045, .12, 1); if (tooth) q.copy(tc).lerp(rc, clamp((Math.abs(y - y0) - .006) / .006, 0, 1) * (o.rootK == null ? .5 : o.rootK)); else q.copy(gc); q.multiplyScalar(d * (.9 + .2 * (Math.sin(x * 900) * .5 + .5))); q.toArray(C, i * 3); }
      this.MP = new THREE.BufferAttribute(e.m.slice(), 3); mg.setAttribute('position', this.MP); mg.setAttribute('color', new THREE.BufferAttribute(C, 3)); mg.setIndex(B.mt[isTouch ? 2 : FACE.lod()]); mg.computeVertexNormals(); const m = this.mouth = part(mg, liveMat({ vertexColors: true, roughness: .46 }, this.uB)); m.castShadow = false; G.add(m); }
    // 睫毛
    if (!o.noLash) { const lg = this.lg = new THREE.BufferGeometry(); this.LP = new THREE.BufferAttribute(e.l.slice(), 3); lg.setAttribute('position', this.LP); lg.setAttribute('uv', B.lu); lg.setIndex(B.lt); lg.computeVertexNormals(); const l = this.lash = part(lg, FACE.lashMat(this.uB, o)); l.castShadow = l.receiveShadow = false; G.add(l); }
    this.eyes = []; e.e.forEach(([x, y, z, r], i) => { const eo = o.eyes && o.eyes[i] || o.eye || {}; if (eo.hide) return; const m = FACE.eye(eo, this.uB), q = part(FACE.eyeGeo(), m, x, y, z); q.scale.setScalar(r * (eo.scale || .985)); q.castShadow = false; m.uL.value.set(eo.up == null ? .42 : eo.up, eo.lo == null ? .34 : eo.lo, eo.glow || 0, 0); G.add(q); this.eyes.push(q); this.aim(q, 0, 0); });
    if (FACE.hairs[e.k] && !this.opt.noHair) FACE.hairs[e.k](this); if (this.opt.onBuild) this.opt.onBuild(this); if (!isTouch || Kit.level > 0) s.onBeforeRender = (R, S2, cam) => this.frame(cam); if (this.gl) this.glow(this.gl); if (Object.keys(this.w).length) this.apply(true);
  }
  aim(q, yaw, pit) { const s = q.position.x < 0 ? -1 : 1, E = FACE.eu || (FACE.eu = new THREE.Euler(0, 0, 0, 'YXZ')), a = FACE.m4 || (FACE.m4 = new THREE.Matrix4()); E.set(-pit, yaw + s * (this.o.walleye || 0), 0); a.makeRotationFromEuler(E); q.material.uG.value.setFromMatrix4(a).transpose(); }
  /* 每次畫到才更新；太遠只換低面數 */
  frame(cam) {
    const n = performance.now(), dt = Math.min(.1, (n - this.last) / 1000); if (dt < .012 || this.lock) return; this.last = n;
    const v = FACE.v || (FACE.v = new THREE.Vector3()), c = FACE.c || (FACE.c = new THREE.Vector3()); v.setFromMatrixPosition(this.G.matrixWorld); c.setFromMatrixPosition(cam.matrixWorld);
    const d = v.distanceTo(c) * Math.tan((cam.fov || 60) * Math.PI / 360) * 1.6; let L = FACE.lod(); if (d > 4) L = Math.max(L, 1); if (d > 9) L = Math.max(L, 2); if (d > 18) L = 3; if (this.nx) { this.nx = 0; this.lodSet(); } if (L !== this.ld) { const finer = L < this.ld; this.ld = L; if (finer) { this.nx = 1; this.apply(true); } else this.lodSet(); } if (d < 12) this.step(dt, c);
  }
  // 換成高面數要晚一格：法線得先算好、送進顯示卡
  lodSet() { const L = this.ld; this.g.setIndex(FACE.B.t[L]); if (this.mg) this.mg.setIndex(FACE.B.mt[Math.min(2, L)]); if (this.lash) this.lash.visible = L < 2; }
  step(dt, cam) {
    const o = this.o, w = this.w, T3 = this.tgt, t = this.t += dt, k = 1 - Math.exp(-dt * (this.rate || 7)), ps = o.pose || {}; if (this.mob) this.think(this.mob);
    // 眨眼：快閉慢開，偶爾連眨兩下
    let bl = 0; if (o.blink !== 0) { if ((this.nb -= dt * (o.blink || 1)) < 0) { this.bl = .001; this.nb = Math.random() < .16 ? .34 : 1.8 + Math.random() * 4.2; } if (this.bl > 0) { this.bl += dt; const u = this.bl; bl = u < .07 ? u / .07 : u < .1 ? 1 : 1 - (u - .1) / .16; if (u > .26) this.bl = bl = 0; } }
    const tk = this.talk > 0 ? this.talk * (.35 + .65 * Math.abs(Math.sin(t * 11.3) * Math.sin(t * 6.1 + 1))) : 0, br = Math.sin(t * 1.7) * .02 * (o.breath == null ? 1 : o.breath);
    const live = { open: tk * .42 + br + (o.tremble || 0) * Math.sin(t * 23) * .05, oo: tk * .5 * Math.max(0, Math.sin(t * 7.7)), brow: tk * .35 * Math.sin(t * 2.3) + .04 * Math.sin(t * .7), smile: .03 * Math.sin(t * .43) };
    for (const n of FACE_KEYS) { const g = (T3[n] || 0) + (ps[n] || 0) + (live[n] || 0); w[n] = (w[n] || 0) + (g - (w[n] || 0)) * k; } w.blink = clamp(Math.max(bl, (T3.blink || 0) + (ps.blink || 0)), 0, 1);
    // 視線：看著你，或自己亂飄
    let yx = 0, yy = 0; if (this.look) { const v = this.v0 || (this.v0 = new THREE.Vector3()); v.copy(this.look === 1 ? cam : this.look); this.G.worldToLocal(v); v.y -= .0085; v.z -= .06; if (v.z > .05) { yx = clamp(Math.atan2(v.x, v.z), -.5, .5); yy = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -.36, .32); } }
    if ((this.ns -= dt) < 0) { this.ns = .3 + Math.random() * (this.look ? 1.6 : 2.6); const a = o.stare ? .01 : this.look ? .035 : .24; this.sx = (Math.random() - .5) * 2 * a; this.sy = (Math.random() - .5) * a; }
    const ks = 1 - Math.exp(-dt * 26); this.gx += (yx + this.sx - this.gx) * ks; this.gy += (yy + this.sy - this.gy) * ks; if (o.gaze !== 0) for (const q of this.eyes) this.aim(q, this.gx, this.gy); this.apply();
  }
  // 怪物的情緒：追人時張嘴瞪眼，平常慢慢恢復
  think(m) {
    if (m.folk) { // 活人：睡著、說話、害怕、死去
      const s = m.state, T = this.tgt; for (const n of FACE_KEYS) T[n] = 0; this.look = null; if (s === 'sleep') { T.blink = 1; T.open = .16 + .1 * Math.sin(m.g.time * 1.85); return; } if (s === 'down' || s === 'dead') { T.blink = s === 'dead' ? (m.took ? 1 : .35) : 0; T.open = .7; T.wide = s === 'down' ? 1 : 0; T.brow = .8; this.talk = 0; this.o.blink = 0; return; }
      if (m.distTo(m.g.p) < 9) this.look = 1; const u = m.sayT ? m.sayT - m.g.time : 0; this.talk = u > 0 ? 1 : 0; if (s === 'pre') { T.wide = .9; T.brow = 1; T.open = .25; } else if (s === 'lead') { T.brow = .45; T.wide = .15; T.open = .05; } else if (u > 0) { T.brow = .35 + .25 * Math.sin(m.g.time * .9); T.frown = .2; } else T.brow = .25; return;
    }
    { const k = m.g && m.g.killer === m; if (k !== !!this.lit && this.skin) { this.lit = k; this.skin.material.color.multiplyScalar(k ? 1.6 : 1 / 1.6); } }   // 抓到你的那張臉要看得清楚
    const T3 = this.tgt, ch = m.state === 'chase' || m.mad, near = m.g && m.g.p && m.distTo(m.g.p) < 10, c = this.o.chase || { open: .5, snarl: .5, wide: .6, frown: .5 }; this.look = ch || near ? 1 : null; for (const n of FACE_KEYS) T3[n] = ch ? c[n] || 0 : 0;
  }
  apply(force) {
    const w = this.w; let key = ''; for (const n of FACE_KEYS) key += Math.round((w[n] || 0) * 90) + ','; if (key === this.key && !force) return; this.key = key;
    const e = this.e, B = FACE.B, P = this.P.array, M = this.MP && this.MP.array, L = this.LP && this.LP.array, n1 = B.n, n2 = n1 + B.nm; P.set(e.p); if (M) M.set(e.m); if (L) L.set(e.l);
    for (const n of FACE_KEYS) { const a = w[n] || 0; if (Math.abs(a) < .004) continue; const { s, i, d } = B.mo[n], f = a * s * e.s * ((this.o.amp && this.o.amp[n]) || 1); for (let q = 0; q < i.length; q++) { let v = i[q], A = P; if (v >= n2) { A = L; v -= n2; } else if (v >= n1) { A = M; v -= n1; } if (!A) continue; const j = q * 3; v *= 3; A[v] += d[j] * f; A[v + 1] += d[j + 1] * f; A[v + 2] += d[j + 2] * f; } }
    FACE.normals(P, B.t[Math.min(1, this.ld)].array, this.N.array, n1); { const N = this.N.array, N0 = e.N; for (let v = 0, q = n1 * 3; v < q; v += 3) if (!(N[v] || N[v + 1] || N[v + 2])) { N[v] = N0[v]; N[v + 1] = N0[v + 1]; N[v + 2] = N0[v + 2]; } } this.P.needsUpdate = this.N.needsUpdate = true; if (M) this.MP.needsUpdate = true; if (L) this.LP.needsUpdate = true;
  }
  glow(v) { this.gl = v; for (const q of this.eyes || []) q.material.uL.value.z = v; }
  set(o, now) { this.tgt = Object.assign({}, o); if (now) { for (const n of FACE_KEYS) this.w[n] = (o[n] || 0) + ((this.o && this.o.pose && this.o.pose[n]) || 0); if (this.g) this.apply(true); } return this; }
}
const FACE_KEYS = ['blink', 'open', 'smile', 'snarl', 'brow', 'frown', 'oo', 'wide'];
// 睫毛：上排長、下排短而疏，每根由粗到細
FACE.lashMat = (uB, o) => { let t = FACE.cache.get('lash'); if (!t) { t = new THREE.CanvasTexture(Tex.canvas(1024, 256, (c, w, h) => { const r = makeRng(41); c.clearRect(0, 0, w, h); c.lineCap = 'round'; for (const [n, y0, L, lw] of [[78, 0, 122, 5.2], [46, 128, 70, 3.6]]) for (let i = 0; i < n; i++) { const x = (i + .2 + r() * .6) / n * w, e = Math.sin(clamp(i / n, .06, .94) * Math.PI) ** .4, l = L * e * (.6 + r() * .4), b = (x / w - .5) * 60 + (r() - .5) * 22; let q = [x, y0 + 126]; for (let j = 1; j <= 8; j++) { const v = j / 8, p = [x + b * v * v, y0 + 126 - l * v]; c.lineWidth = lw * (1 - v * .82); c.strokeStyle = `rgba(255,255,255,${.95 - v * .35})`; c.beginPath(); c.moveTo(...q); c.lineTo(...p); c.stroke(); q = p; } } })); t.keep = true; t.anisotropy = 4; FACE.cache.set('lash', t); } return liveMat({ color: lin(o.lash || '#0a0706'), map: t, roughness: .9, side: 2, transparent: true, opacity: o.lashA == null ? .6 : o.lashA, depthWrite: false }, uB); };

/* 頭髮：從頭皮的三角形長出來的髮片。comb 決定每個位置往哪裡梳，len 決定多長 */
FACE.hair = function (F, o) {
  const e = F.e, key = 'fh:' + e.k + (o.tag || ''); if (!this.cache.has(key)) this.cache.set(key, (() => {
    const B = this.B, r = makeRng(o.seed || 7), I = B.t[2].array, MP = B.mp, V = e.p, Nn = e.N, A = [], T = []; let sum = 0; const hl = (o.hl || 9.6), line = o.line || ((x, Y, Z) => { const X = Math.abs(x), f = Y - hl - (o.rec || 0) * 2.2 * Math.exp(-(((X - 3.6) / 1.5) ** 2)); if (Z > 5.4) return f + Math.max(0, X - 5.2) * 2.2; const ear = (Math.hypot((Z - 2) / 2, (Y - 1.6) / 3.2) - 1) * 2.2; return Math.max(Math.min((3.6 - Z) * .9 + (Y - 1.5) * .55, Y - (o.nape == null ? -3 : o.nape), ear + Math.max(X - 9, 0)), f); });
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = (MP[a] + MP[b] + MP[c]) / 3, y = (MP[a + 1] + MP[b + 1] + MP[c + 1]) / 3, z = (MP[a + 2] + MP[b + 2] + MP[c + 2]) / 3; if (line(x, y, z) < .1 || B.ear[I[i]] + B.ear[I[i + 1]] + B.ear[I[i + 2]] > 30) continue; const ar = Math.hypot((V[b + 1] - V[a + 1]) * (V[c + 2] - V[a + 2]) - (V[b + 2] - V[a + 2]) * (V[c + 1] - V[a + 1]), (V[b + 2] - V[a + 2]) * (V[c] - V[a]) - (V[b] - V[a]) * (V[c + 2] - V[a + 2]), (V[b] - V[a]) * (V[c + 1] - V[a + 1]) - (V[b + 1] - V[a + 1]) * (V[c] - V[a])); A.push(sum += ar); T.push(i); }
    const N = Math.round((o.n || 1500) * (isTouch ? .55 : Kit.level > 0 ? 1 : .7)), seg = o.seg || 7, P = [], N1 = [], U = [], K = [], X = [], sk = skullMap({ attributes: { position: new THREE.BufferAttribute(V, 3) } }), C = sk.C;
    for (let q = 0; q < N; q++) {
      let v = r() * sum, lo = 0, hi = A.length - 1; while (lo < hi) { const m = lo + hi >> 1; A[m] < v ? lo = m + 1 : hi = m; } const i = T[lo]; let s = r(), t = r(); if (s + t > 1) { s = 1 - s; t = 1 - t; } const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, at = (Q, k) => Q[a + k] * (1 - s - t) + Q[b + k] * s + Q[c + k] * t; let p = [at(V, 0), at(V, 1), at(V, 2)]; const n = [at(Nn, 0), at(Nn, 1), at(Nn, 2)], edge = clamp(line(at(MP, 0), at(MP, 1), at(MP, 2)) / 1.4, .25, 1);
      const w = o.comb(p, n, r), ln = w[3] * (.75 + r() * .5) * (o.fade === 0 ? 1 : edge), lift = (w[4] == null ? .35 : w[4]) * (.6 + r() * .8), cu = o.curl || 0, ph = r() * 7, kind = r() < .45 ? 0 : r() < .7 ? 1 : 2; let d = [w[0] + (r() - .5) * (o.messy || .3), w[1] + (r() - .5) * (o.messy || .3), w[2] + (r() - .5) * (o.messy || .3)]; const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = d.map((g, j) => g - n[j] * dn); let l = Math.hypot(...d) || 1; d = d.map((g, j) => g / l + n[j] * lift); const w0 = (o.w || .0055) * (.7 + r() * .6), off = P.length / 3, tn = .55 + r() * .75, g0 = o.grav == null ? .25 : o.grav; p = p.map((g, j) => g - n[j] * .001);
      for (let j = 0; j <= seg; j++) {
        const u = j / seg; l = Math.hypot(...d) || 1; const D = d.map(g => g / l), rx = p[0] - C[0], ry = p[1] - C[1], rz = p[2] - C[2], rl = Math.hypot(rx, ry, rz) || 1, O2 = [rx / rl, ry / rl, rz / rl]; let sd = [D[1] * O2[2] - D[2] * O2[1], D[2] * O2[0] - D[0] * O2[2], D[0] * O2[1] - D[1] * O2[0]]; const sl = Math.hypot(...sd) || 1; sd = sd.map(g => g / sl); const ww = w0 * Math.min(1, .6 + u * 5) * (1 - u * u * .6), sh = tn * (.42 + .58 * Math.min(1, u * 3)); for (const k of [-1, 1]) { P.push(p[0] + sd[0] * ww * k, p[1] + sd[1] * ww * k, p[2] + sd[2] * ww * k); N1.push(O2[0] + sd[0] * k * .4, O2[1] + sd[1] * k * .4, O2[2] + sd[2] * k * .4); U.push((kind + .5 + k * .47) / 4, 1 - u * .985); K.push(sh, sh, sh); } if (j < seg) { const z = off + j * 2; X.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); }
        const st = ln / seg; p = p.map((g, k) => g + D[k] * st); d = D; d[1] -= g0 * (.4 + u); if (cu) { d[0] += Math.sin(u * 9 + ph) * cu; d[1] += Math.cos(u * 9 + ph) * cu; d[2] += Math.sin(u * 9 + ph * 2) * cu * .7; } const lim = sk.f(...p) + .0012 + .004 * lift * u + r() * .001, R2 = Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]); if ((o.cling && R2 > lim) || (R2 < lim && p[1] > -.1)) p = p.map((g, k) => C[k] + (g - C[k]) * lim / R2);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N1, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(X); g.keep = true; return g;
  })());
  const m = part(this.cache.get(key), strandMat({ color: o.color, wet: o.wet }, F.uB)); m.customDepthMaterial = hairDepth || (hairDepth = cutDepth(hairMap())); swayHair(m); F.G.add(m); F.hair = m; return m;
};
{ // 梳理方向：[x, y, z, 長度, 蓬度]
  const side = p => clamp((p[1] - .06) / .03, 0, 1);
  FACE.hairs = {
    zhou: F => FACE.hair(F, { n: 1100, hl: 10.4, rec: .8, color: '#5f5b55', messy: .4, comb: p => { const t = side(p); return [p[0] > .02 ? .5 : -.8 * t, -.8 * (1 - t), .3 * t - .4 * (1 - t), lerp(.012, .026, t), .25]; } }),
    lin: F => FACE.hair(F, { n: 1500, hl: 10.6, rec: .9, color: '#8d8a84', messy: .25, comb: p => { const t = side(p); return [p[0] > .028 ? .7 : -1 * t, -.9 * (1 - t), -.35 * t - .3 * (1 - t), lerp(.018, .055, t), .3]; } }),
    huang: F => FACE.hair(F, { n: 1700, hl: 9.6, color: '#15100d', messy: .8, comb: p => { const t = side(p); return [p[0] * 4, -.7 * (1 - t) + .1, .9 * t - .3 * (1 - t), lerp(.014, .036, t), lerp(.3, .8, t)]; } }),
    hiker: F => FACE.hair(F, { n: 1900, hl: 9.6, color: '#1c1410', messy: .45, comb: p => { const t = side(p); return [-.55 * t + p[0] * 5 * (1 - t), -.9 * (1 - t), 1 * t - .2 * (1 - t), lerp(.028, .058, t), .5]; } }),
    police: F => FACE.hair(F, { n: 1100, hl: 9.8, color: '#141110', messy: .3, comb: p => { const t = side(p); return [p[0] * 3, -.8 * (1 - t), .6 * t - .4 * (1 - t), lerp(.009, .02, t), .3]; } }),
    runner0: F => FACE.hair(F, { n: 1800, hl: 9.6, color: '#14100e', messy: .5, wet: 1, comb: p => { const t = side(p); return [p[0] * 5, -.6 * (1 - t), 1 * t - .2 * (1 - t), lerp(.016, .046, t), .3]; } }),
    upper0: F => FACE.hair(F, { n: 2100, hl: 9.7, color: '#15110e', messy: .4, comb: p => { const t = side(p); return [p[0] > .025 ? .8 : -.95 * t, -.9 * (1 - t), .55 * t - .2 * (1 - t), lerp(.026, .06, t), .5]; } }),
    lost0: F => FACE.hair(F, { n: 1600, hl: 9.8, color: '#1a1713', messy: .5, comb: p => { const t = side(p); return [p[0] * 4, -.8 * (1 - t), .7 * t - .3 * (1 - t), lerp(.022, .035, t), .3]; } }),
    lost1: F => FACE.hairs.lost0(F),
    pianist0: F => FACE.hair(F, { n: 2300, cling: 1, hl: 9.6, nape: -4.4, color: '#15100f', messy: .05, fade: 0, seg: 9, grav: 0, w: .0065, comb: (p, n) => [-p[0] * 2, clamp((.055 - p[1]) * 10, -1, 1), -1.2, clamp((p[2] + .11) * .85, .025, .15), .12] }),
    landlord0: F => { FACE.hair(F, { n: 620, tag: 'b', hl: 0, color: '#a39d90', messy: .16, w: .0045, seg: 10, grav: .3, fade: 0, line: (x, y, z) => Math.min(-5.4 - y, z - 5.5, 2.7 - Math.abs(x), y + 9.6), comb: p => [-p[0] * 9, -1, .25, .14 - Math.abs(p[0]) * 1.6, .12] }); FACE.hair(F, { n: 260, tag: 'm', hl: 0, color: '#a39d90', messy: .2, w: .003, grav: .3, fade: 0, line: (x, y, z) => Math.min(-1.0 - y, y + 2.5, 2.6 - Math.abs(x), z - 7), comb: p => [Math.sign(p[0]) * 1.1, -.9, .1, .034, .25] }); },
    pupa: F => FACE.hair(F, { n: 1500, hl: 9.6, color: '#12100e', messy: .3, comb: p => { const t = side(p); return [p[0] * 3, -.8 * (1 - t), .8 * t - .4 * (1 - t), lerp(.01, .024, t), .35]; } }),
    auntie: F => FACE.hair(F, { n: 2300, hl: 9.9, nape: -4, color: '#2a1a14', messy: 1.1, curl: .75, seg: 9, w: .0075, grav: .12, fade: 0, comb: (p, n) => [n[0] * .5, .1, n[2] * .5, .062, .9] })
  };
  const bob = (o) => F => { const q = strands(F.e.k, o, F.uB, F.g); F.G.add(q); F.hair = q; };
  // 長髮的分線：把頭頂補滿，順著分線往兩側梳
  const part2 = (c, wet) => F => FACE.hair(F, { n: 1000, hl: 9.9, cling: 1, color: c, wet, messy: .12, fade: 0, seg: 8, grav: .1, w: .006, line: (x, y, z) => Math.min(y - 10.1 + Math.max(0, Math.abs(x) - 4) * 1.4, z + 7), comb: p => [(p[0] < 0 ? -1 : 1) * 1.1, -.25, p[2] > .05 ? .12 : -.1, .13, .06] });
  for (const k of ['hachi0', 'long', 'kuchi0', 'kuchi1', 'senior0', 'bride0', 'bride1', 'drowned0', 'lintou0', 'toilet0', 'fbride0']) FACE.hairs[k] = part2('#100c0b', /drowned|toilet|senior/.test(k));
  FACE.hairs.jia = bob({ len: .235, n: 330, part: .022, front: .5, frontLen: .55, color: '#1a120f', messy: .15, clump: .5 });
  FACE.hairs.pupb = bob({ len: .19, n: 330, part: -.01, front: .8, frontLen: .42, color: '#0c0a0a', messy: .15, clump: .45 });
}

// 細框眼鏡：鏡腳架在耳朵上，鏡片有淡淡的反光
FACE.glasses = (h, u) => { const m = liveMat({ color: lin('#1b1917'), roughness: .3, metalness: .6 }, u), g = new THREE.Group(), tube = (a, r) => { const q = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map(v => new THREE.Vector3(...v))), 18, r, 6), m); q.castShadow = false; g.add(q); }; for (const s of [-1, 1]) { const f = new THREE.Group(), c = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.2832; c.push([Math.cos(a) * .0225, Math.sin(a) * .0185 * (Math.sin(a) < 0 ? 1.06 : .94), 0]); } const r = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.map(v => new THREE.Vector3(...v)), true), 40, .0011, 6), m); r.castShadow = false; f.add(r); const l = part(new THREE.CircleGeometry(.0215, 28).scale(1, .86, 1), liveMat({ color: 0x8fa0a8, roughness: .06, metalness: .1, transparent: true, opacity: .045, depthWrite: false }, u)); l.castShadow = l.receiveShadow = false; f.add(l); f.position.set(s * .031, .0055, .0905); f.rotation.y = s * .13; g.add(f); tube([[s * .053, .010, .088], [s * .0665, .0115, .07], [s * .0745, .011, .03], [s * .0785, .009, -.004], [s * .078, -.012, -.016]], .0012); } tube([[-.0085, .008, .0925], [0, .0105, .0945], [.0085, .008, .0925]], .0011); h.heads[0].add(g); return g; };

// 身體原本的脖子縮進臉的脖子裡面，衣領收到貼著脖子
FACE.tuck = (root, G) => {
  if (!G) return; const T4 = new THREE.Matrix4(); let q = G; while (q && q !== root) { q.updateMatrix(); T4.premultiply(q.matrix); q = q.parent; } const I = new THREE.Matrix4().copy(T4).invert(), v = new THREE.Vector3();
  const run = (M, f) => { const g = M && M.geometry; if (!g || g.tucked || !g.attributes.position) return; g.tucked = 1; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(I); if (!f(v)) continue; v.applyMatrix4(T4); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; if (M === root.clothM) g.computeVertexNormals(); };
  run(root.skinM, v => { if (v.y < -.150 || Math.hypot(v.x, v.z + .015) > .1) return 0; const k = lerp(1, .7, clamp((v.y + .150) / .02, 0, 1)); v.x *= k; v.z = -.015 + (v.z + .015) * k; return 1; });
  if (!root.mh) run(root.clothM, v => { if (v.y < -.235) return 0; const r = Math.hypot(v.x, v.z + .018); if (r > .13) return 0; const t = clamp((v.y + .235) / .085, 0, 1), m = .0625 + .06 * (1 - t) ** 2, k = r > m ? lerp(1, m / r, t) : 1; v.x *= k; v.z = -.018 + (v.z + .018) * k; if (v.y > -.142) v.y = -.142 + (v.y + .142) * .12; return 1; });
};
// 襯衫領：立領加翻領，領尖在前面
FACE.collar = (h, u, o = {}) => {
  const R = h.heads[0], g = new THREE.BufferGeometry(), P = [], X = [], nu = 44, V = 7, op = o.open || .16, w = o.w || .034; for (let i = 0; i <= nu; i++) { const t = i / nu * 2 - 1, a = Math.PI + t * (Math.PI - op), f = Math.max(0, Math.abs(t) - .72) / .28, s = Math.sin(a), c = Math.cos(a), dn = -.012 * Math.cos(a) - .006; for (let j = 0; j <= V; j++) { const q = j / V; let r, y; if (q < .4) { r = .0605; y = -.166 + q / .4 * .036; } else { const e = (q - .4) / .6; r = .0605 + .004 * Math.sin(Math.min(1, e * 3) * Math.PI) + e * (.021 + f * .008); y = -.130 - e * (w + f * .022) + .003 * Math.sin(Math.min(1, e * 4) * 1.57); } P.push(s * r * 1.03 - (q > .4 ? Math.sign(s) * f * (q - .4) * -.012 : 0), y + dn, -.016 + c * r * 1.04); if (i < nu && j < V) { const b = i * (V + 1) + j; X.push(b, b + 1, b + V + 1, b + 1, b + V + 2, b + V + 1); } } }
  const K = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= V; j++) { K.push(i / nu * 2.2, j / V * .45); if (o.dirt && j === V) P[(i * (V + 1) + j) * 3 + 1] += .004 * Math.sin(i * 2.7) + .005 * Math.sin(i * 1.13 + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(X); g.computeVertexNormals(); const m = part(g, liveMat({ color: lin(o.color || '#a5a294').multiplyScalar(o.dirt ? .7 : 1), map: o.dirt ? Tex.grime(o.dirt, '#cfc8b8', 40) : null, roughness: .95, side: 2 }, u)); const s = R.scale.x; m.scale.setScalar(o.s || 1); h.root.updateMatrixWorld(true); const T4 = new THREE.Matrix4().copy(h.B.chest.matrixWorld).invert().multiply(new THREE.Matrix4().makeTranslation(...new THREE.Vector3().setFromMatrixPosition(R.matrixWorld).toArray())); m.position.setFromMatrixPosition(T4); h.B.chest.add(m); return m;
};
