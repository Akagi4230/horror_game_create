// 世界:隨機產生研究所地圖、材質貼圖、烘焙光照、家具與碰撞
'use strict';
const T = 2.4, H = 2.9, W = 39;                      // 每格 2.4 公尺
const NZ = 8, BX = 6, BY = 4, ZI = BY * 6 + 1, ZP = ZI + 3, ROWS = 1 + ZP * NZ;   // 八個區，每區 6×4 個街廓
const WALL = 0, HALL = 1, ROOM = 2, DOOR = 3, LOCK = 4;
const zoneTop = k => 1 + k * ZP;
const zoneOf = j => Math.max(0, Math.min(NZ - 1, Math.floor(j / ZP)));
const RES = 0, SPEC = 1, LAB = 2, VAULT = 3, TUN = 4, DRAIN = 5, YARD = 6, FORB = 7;   // 研究棟、標本庫、培育區、禁物庫、坑道、排水道、戶外校園、未開放區域
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const lin = h => new THREE.Color(h).convertSRGBToLinear();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

function makeRng(seed) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n);
  r.pick = a => a[r.int(a.length)];
  r.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  r.range = (a, b) => a + r() * (b - a);
  return r;
}

/* ───────── 貼圖(全部用程式畫) ───────── */
const Tex = {
  canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; },
  wrap(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; },
  speckle(g, w, h, n, a, r) { for (let i = 0; i < n; i++) { const v = r() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r() * a})`; const s = 1 + r() * 2.5; g.fillRect(r() * w, r() * h, s, s); } },
  stains(g, w, h, n, r, col = '30,24,16') { for (let i = 0; i < n; i++) { const X = r() * w, Y = r() * h, R = 20 + r() * 90, a = .05 + r() * .16; for (const x of [X - w, X, X + w]) for (const y of [Y - h, Y, Y + h]) { if (x + R < 0 || x - R > w || y + R < 0 || y - R > h) continue; const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); } } },
  canvas2(w, h, f) { return this.canvas(w * 2, h * 2, g => { g.scale(2, 2); f(g, w, h); }); },
  wall(top, low, stripe, seed, wear = 1) {
    const r = makeRng(seed);
    const col = this.canvas2(512, 512, (g, w, h) => {
      g.fillStyle = top; g.fillRect(0, 0, w, h);
      g.fillStyle = low; g.fillRect(0, h * .6, w, h * .4);
      g.fillStyle = stripe; g.fillRect(0, h * .575, w, h * .03);
      this.stains(g, w, h, wear ? 16 : 3, r); this.speckle(g, w, h, 5000, wear ? .05 : .025, r);
      for (let i = 0; i < (wear ? 26 : 3); i++) { const x = r() * w, y = r() < .5 ? 0 : h * .6, L = 30 + r() * 170, q = g.createLinearGradient(0, y, 0, y + L); q.addColorStop(0, 'rgba(35,24,14,.28)'); q.addColorStop(1, 'rgba(35,24,14,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + r() * 5, L); }
      for (let i = 0; i < (wear ? 12 : 0); i++) { g.fillStyle = 'rgba(70,66,60,.55)'; g.beginPath(); const x = r() * w, y = h * (.55 + r() * .43); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x + (r() - .5) * 34, y + (r() - .5) * 22); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 2, h); g.fillRect(0, h * .3, w, 2);
      g.fillStyle = '#1b1a19'; g.fillRect(0, h * .955, w, h * .045);
    });
    const b = makeRng(seed + 1);
    const bump = this.canvas2(256, 256, (g, w, h) => {
      g.fillStyle = '#999'; g.fillRect(0, 0, w, h); this.speckle(g, w, h, 7000, .16, b); this.stains(g, w, h, 10, b, '0,0,0');
      g.fillStyle = '#111'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 2, h); g.fillRect(0, h * .3, w, 2);
      g.fillStyle = '#ddd'; g.fillRect(0, h * .575, w, h * .03); g.fillRect(0, h * .95, w, h * .05);
      for (const x of [12, 116, 140, 244]) for (const y of [12, 66, 90, 140]) { g.fillStyle = '#eee'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
    });
    return [this.wrap(col), this.wrap(bump, false)];
  },
  // 各區的牆：tile 磁磚、metal 鋼板、rock 岩壁、booth 褪色木板、fence 鐵皮
  wall2(kind, seed) {
    const r = makeRng(seed), N = 512, col = this.canvas2(N, N, g => {
      if (kind === 'tile') { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const v = r() * 16 | 0; g.fillStyle = b > 4 ? `rgb(${78 + v},${92 + v},${86 + v})` : `rgb(${150 + v},${150 + v},${138 + v})`; g.fillRect(a * 64, b * 64, 64, 64); if (r() < .06) { g.fillStyle = '#4b463e'; g.fillRect(a * 64 + 3, b * 64 + 3, 58, 58); } } g.fillStyle = '#2b2823'; for (let a = 0; a < 8; a++) { g.fillRect(a * 64, 0, 3, N); g.fillRect(0, a * 64, N, 3); } this.stains(g, N, N, 26, r, '46,20,10'); }
      if (kind === 'metal') { g.fillStyle = '#5b6066'; g.fillRect(0, 0, N, N); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .05})`; g.fillRect(0, r() * N, N, 1); } g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, 5, N); g.fillRect(256, 0, 5, N); g.fillRect(0, 200, N, 5); g.fillStyle = '#a8842c'; g.fillRect(0, 300, N, 26); g.fillStyle = '#17181a'; for (let i = -1; i < 17; i++) { g.beginPath(); g.moveTo(i * 32, 326); g.lineTo(i * 32 + 16, 326); g.lineTo(i * 32 + 34, 300); g.lineTo(i * 32 + 18, 300); g.fill(); } this.stains(g, N, N, 26, r, '70,34,12'); }
      if (kind === 'rock') { g.fillStyle = '#5d5247'; g.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { const v = 58 + r() * 40; g.fillStyle = `rgba(${v},${v * .87},${v * .74},.3)`; g.beginPath(); const x = r() * N, y = r() * N, R = 10 + r() * 46; for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos(k * .785) * R * (.6 + r() * .6), y + Math.sin(k * .785) * R * (.5 + r() * .5)); g.fill(); } for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(16,12,9,${.15 + r() * .3})`; g.lineWidth = 1 + r() * 1.6; g.beginPath(); let x = r() * N, y = r() * N; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += (r() - .5) * 50, y += (r() - .4) * 34); g.stroke(); } this.stains(g, N, N, 22, r, '10,14,8'); }
      if (kind === 'booth') { for (let a = 0; a < 16; a++) { const v = r() * 22 | 0, c = a % 4 < 2; g.fillStyle = c ? `rgb(${134 + v},${62 + v},${50 + v})` : `rgb(${168 + v},${158 + v},${134 + v})`; g.fillRect(a * 32, 0, 32, N); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(a * 32, 0, 2, N); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(74,62,50,${.4 + r() * .5})`; g.fillRect(r() * N, r() * N, 3 + r() * 16, 4 + r() * 40); } this.stains(g, N, N, 26, r, '22,30,12'); g.fillStyle = 'rgba(24,34,14,.55)'; for (let i = 0; i < 60; i++) { const h = r() * 110; g.fillRect(r() * N, N - h, 8 + r() * 26, h); } }
      if (kind === 'brick') { g.fillStyle = '#24251f'; g.fillRect(0, 0, N, N); for (let b = 0; b < 16; b++) for (let a = -1; a < 8; a++) { const v = r() * 26 | 0, x = a * 64 + (b % 2) * 32, m = b > 10 ? 1 : 0; g.fillStyle = `rgb(${(86 + v) * (m ? .62 : 1)},${(80 + v) * (m ? .82 : 1)},${(66 + v) * (m ? .6 : 1)})`; g.fillRect(x + 3, b * 32 + 3, 58, 26); } this.stains(g, N, N, 40, r, '16,22,10'); for (let i = 0; i < 46; i++) { const L = 40 + r() * 230; g.fillStyle = `rgba(20,30,12,${r() * .4})`; g.fillRect(r() * N, 0, 2 + r() * 9, L); } g.fillStyle = 'rgba(14,20,8,.55)'; g.fillRect(0, 392, N, 120); g.fillStyle = 'rgba(150,150,110,.18)'; g.fillRect(0, 386, N, 6); }
      if (kind === 'fence') { for (let x = 0; x < N; x++) { const v = 92 + Math.sin(x / N * Math.PI * 32) * 22; g.fillStyle = `rgb(${v * .86},${v * .95},${v})`; g.fillRect(x, 0, 1, N); } this.stains(g, N, N, 40, r, '96,44,16'); for (let i = 0; i < 70; i++) { const L = 40 + r() * 260; g.fillStyle = `rgba(110,52,20,${r() * .4})`; g.fillRect(r() * N, 0, 2 + r() * 7, L); } }
      this.speckle(g, N, N, 5000, .06, r);
    });
    const b = makeRng(seed + 1), bump = this.canvas2(256, 256, (g, w, h) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); this.speckle(g, w, h, 6000, .18, b); g.fillStyle = '#1a1a1a'; if (kind === 'tile') for (let a = 0; a < 8; a++) { g.fillRect(a * 32, 0, 2, h); g.fillRect(0, a * 32, w, 2); } if (kind === 'metal') { g.fillRect(0, 0, 3, h); g.fillRect(128, 0, 3, h); g.fillRect(0, 100, w, 3); g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) for (const y of [92, 112, 246]) g.fillRect(6 + i * 16, y, 4, 4); } if (kind === 'booth') for (let a = 0; a < 16; a++) g.fillRect(a * 16, 0, 2, h); if (kind === 'brick') for (let b = 0; b < 16; b++) { g.fillRect(0, b * 16, w, 2); for (let a = 0; a < 9; a++) g.fillRect(a * 32 + (b % 2) * 16, b * 16, 2, 16); } if (kind === 'fence') for (let x = 0; x < w; x++) { const v = 128 + Math.sin(x / w * Math.PI * 32) * 120 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } if (kind === 'rock') { this.stains(g, w, h, 70, b, '0,0,0'); this.stains(g, w, h, 60, b, '255,255,255'); } });
    return [this.wrap(col), this.wrap(bump, false)];
  },
  floor(base, seed, chips, wear = 1) {
    const r = makeRng(seed);
    const col = this.canvas2(512, 512, (g, w, h) => {
      if (chips) { g.fillStyle = base; g.fillRect(0, 0, w, h); const q = makeRng(seed + 9); for (let i = 0; i < 15000; i++) { const x = q() * w, y = q() * h, s = .7 + q() * q() * 3.4, v = q(); g.fillStyle = v < .4 ? 'rgba(214,208,190,.55)' : v < .7 ? 'rgba(48,46,42,.55)' : v < .88 ? 'rgba(132,96,70,.5)' : 'rgba(88,108,92,.55)'; g.beginPath(); g.moveTo(x - s, y - s * q()); g.lineTo(x + s * q(), y - s); g.lineTo(x + s, y + s * q()); g.lineTo(x - s * q(), y + s); g.fill(); } }
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { if (!chips) { g.fillStyle = base; g.fillRect(a * 128, b * 128, 128, 128); } g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .09})`; g.fillRect(a * 128, b * 128, 128, 128); }
      this.stains(g, w, h, wear ? 24 : 4, r); this.speckle(g, w, h, 6000, wear ? .07 : .04, r);
      g.strokeStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < (wear ? 40 : 14); i++) { g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 120, y + (r() - .5) * 120); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.6)'; for (let a = 0; a < 4; a++) { g.fillRect(a * 128, 0, 2, h); g.fillRect(0, a * 128, w, 2); }
    });
    const bump = this.canvas2(256, 256, (g, w, h) => { g.fillStyle = '#aaa'; g.fillRect(0, 0, w, h); this.speckle(g, w, h, 5000, .1, r); g.fillStyle = '#222'; for (let a = 0; a < 4; a++) { g.fillRect(a * 64, 0, 2, h); g.fillRect(0, a * 64, w, 2); } });
    return [this.wrap(col), this.wrap(bump, false)];
  },
  grime(seed, base = '#fff', lines = 22) { const r = makeRng(seed); return this.wrap(this.canvas(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); this.stains(g, w, h, 26, r); this.speckle(g, w, h, 4500, .12, r); for (let i = 0; i < lines; i++) { g.fillStyle = `rgba(0,0,0,${r() * .3})`; g.fillRect(r() * w, r() * h, 1 + r() * 26, 1); } })); },
  skin(seed) { const r = makeRng(seed); return this.wrap(this.canvas(256, 256, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); this.stains(g, w, h, 30, r, '0,0,0'); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() < .5 ? 0 : 255},${0},${0},${r() * .35})`; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .5) * 16; y += r() * 18; g.lineTo(x, y); } g.stroke(); } this.speckle(g, w, h, 3000, .2, r); }), false); },
  blood(seed) { const r = makeRng(seed); const t = new THREE.CanvasTexture(this.canvas(256, 256, (g, w) => { for (let i = 0; i < 46; i++) { const a = r() * 7, d = r() * r() * 110, s = (1 - d / 125) * 30 * r() + 2; g.fillStyle = `rgba(${50 + r() * 30},4,4,${.55 + r() * .4})`; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, s, s * (.4 + r() * .6), a, 0, 7); g.fill(); } })); t.encoding = THREE.sRGBEncoding; return t; },
  text(lines, w, h, bg, fg, bar) { const t = new THREE.CanvasTexture(this.canvas(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (bar) { g.fillStyle = bar; g.fillRect(0, 0, 14, h); } g.fillStyle = fg; g.textBaseline = 'middle'; lines.forEach(([s, size, y, x = 30]) => { g.font = `700 ${size}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`; g.fillText(s, x, y, w - x - 8); }); })); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
};

const clockTex = (h, m) => { const t = new THREE.CanvasTexture(Tex.canvas(256, 256, g => { g.fillStyle = '#1a1917'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d6cfbb'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = '#1a1917'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i < 13; i++) g.fillText(i, 128 + Math.sin(i * .5236) * 90, 128 - Math.cos(i * .5236) * 90); const L = (a, l, w) => { g.lineWidth = w; g.strokeStyle = '#1a1917'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; L((h % 12 + m / 60) * .5236, 54, 9); L(m * .10472, 82, 5); })); t.encoding = THREE.sRGBEncoding; return t; };
const disposeTree = G => G.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); if (o.material) { for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap']) if (o.material[k] && !o.material[k].keep) o.material[k].dispose(); if (!o.material.keep) o.material.dispose(); } });
// 把許多小零件併成一個網格：[幾何, 矩陣, 顏色]
function merge(list) { const P = [], N = [], C = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); for (const [g0, m, col] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, c = lin(col); nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
const M4 = (...a) => new THREE.Matrix4().makeTranslation(...a);
const mx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function part(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; return m; }

/* ───────── 會吃烘焙光的材質 ───────── */
// 靜態物件:每個頂點存三種光(穩定燈、閃爍燈、紅色緊急燈),用 uniform 控制開關
const envOf = () => typeof Gfx !== 'undefined' && Gfx.envTex ? { envMap: Gfx.envTex } : {};
function bakedMat(opts, u, wet = 0, amp = .0022, peel = 0, dirt = 1) {
  opts = Object.assign({}, opts); const ao = opts.kitAO; delete opts.kitAO; const tx = !!opts.surf || !!ao, m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .8, metalness: .05 }, envOf(), (delete opts.surf, opts))); m.customProgramCacheKey = () => [wet, amp, peel, dirt, tx].join(); m.extensions = { derivatives: true };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec3 aS;attribute vec3 aF;attribute float aE;uniform float uS,uF,uE;varying vec3 vB,vW,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vN=normal;vB=aS*uS+aF*uF+vec3(1.0,.07,.04)*aE*uE;');
    // 近看的細節：凹凸、污漬、粗糙度變化與地面積水
    s.fragmentShader = `varying vec3 vB,vW,vN;float gPud;${GLSL_NOISE}
float pl(vec3 p){if(abs(vN.y)>.5)return 0.;vec2 a=abs(vN.x)>.6?p.zy:p.xy;a.x+=floor((abs(vN.x)>.6?p.x:p.z)/1.2+.5)*7.37;float n=vn(a*1.15+3.)*.5+vn(a*3.1)*.28+vn(a*9.)*.15+vn(a*27.)*.07,t=mix(.6,.68,smoothstep(.2,1.7,a.y))+smoothstep(1.9,2.5,a.y)*-.04;return smoothstep(t,t+.012,n)*${peel.toFixed(2)};}
float mh(vec3 p){vec3 n=abs(vN);vec2 a=n.y>.6?p.xz:n.x>.6?p.zy:p.xy;return vn(a*7.)*.5+vn(a*23.)*.3+vn(a*71.)*.2;}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
gPud=${wet.toFixed(2)}>0.&&vN.y>.9?puddle(vW.xz,${wet.toFixed(2)}):0.;{vec3 n=abs(vN);vec2 a=n.y>.6?vW.xz:n.x>.6?vW.zy:vW.xy;float g=vn(a*.9)*.5+vn(a*3.7)*.3+vn(a*13.)*.2;diffuseColor.rgb*=mix(1.,.7+.6*g,${dirt.toFixed(2)});if(n.y<.5){float d=vn(vec2(a.x*9.,a.y*.6))*vn(vec2(a.x*2.3,3.));diffuseColor.rgb*=1.-.55*${(tx ? 0 : dirt).toFixed(2)}*smoothstep(.3,.62,d);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.5,.46,.4),vec3(1.),smoothstep(0.,.55,vW.y+g*.35-.12)),${dirt.toFixed(2)});}diffuseColor.rgb*=1.-.5*gPud;}
${peel ? 'float gPl=pl(vW);{vec2 a=abs(vN.x)>.6?vW.zy:vW.xy;float q=vn(a*31.)*.5+vn(a*11.)*.5;q=mix(q,step(.12,fract(a.y*8.3))*step(.06,fract(a.x*3.9+step(.5,fract(a.y*4.15))*.5))*.75+q*.25,.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.165,.15,.13)*(.55+.9*q),gPl);}' : ''}`)
      .replace('#include <roughnessmap_fragment>', `
#ifdef USE_ROUGHNESSMAP
vec3 gM=texture2D(roughnessMap,vUv).rgb;float roughnessFactor=clamp(gM.g*(.85+.3*mh(vW)),.05,1.);
#else
vec3 gM=vec3(1.);float roughnessFactor=clamp(roughness*(.55+.9*mh(vW)),.05,1.);
#endif
roughnessFactor=mix(roughnessFactor,.05,gPud);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float fd=1.-smoothstep(2.,9.,vViewPosition.z),h0=(mh(vW)*${amp.toFixed(4)}${peel ? '-gPl*.006' : ''})*fd*(1.-gPud);vec2 dh=vec2(dFdx(h0),dFdy(h0));float lim=length(dx)*0.8;dh=clamp(dh,-lim,lim);vec3 q1=cross(dy,normal),q2=cross(normal,dx);float det=dot(dx,q1);normal=normalize(abs(det)*normal-sign(det)*(dh.x*q1+dh.y*q2));normal=normalize(mix(normal,geometryNormal,gPud));}`)
      .replace('#include <lights_fragment_end>', `#ifdef USE_ENVMAP
iblIrradiance=vec3(0.);radiance*=vB*0.8*gM.r;
#endif
#include <lights_fragment_end>
{vec3 bL=vB*gM.r;
#ifdef USE_NORMALMAP
{vec3 nd=inverseTransformDirection(normal,viewMatrix)-normalize(vN)*(gl_FrontFacing?1.:-1.);float lm=dot(vB,vec3(.33));vec3 px=dFdx(vW),py=dFdy(vW);vec3 g=px*dFdx(lm)/max(1e-6,dot(px,px))+py*dFdy(lm)/max(1e-6,dot(py,py));vec3 ld=vec3(0.,.55,0.)+clamp(g/(lm+.02)*1.1,-.9,.9);bL*=clamp(1.+1.5*dot(nd,ld),.35,1.9);}
#endif
reflectedLight.indirectDiffuse+=diffuseColor.rgb*bL;}`);
  };
  return m;
}
// 會動的物件:整個物件共用一個環境光顏色
function liveMat(opts, uB) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .75 }, envOf(), opts));
  m.uB = uB || { value: new THREE.Color(0, 0, 0) };
  m.onBeforeCompile = function (s) {
    s.uniforms.uB = m.uB;
    s.fragmentShader = 'uniform vec3 uB;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#ifdef USE_ENVMAP
iblIrradiance=vec3(0.);radiance*=uB*1.1;
#endif
#include <lights_fragment_end>
reflectedLight.indirectDiffuse+=diffuseColor.rgb*uB*(.65+.35*normal.y);`);
  };
  return m;
}

/* ───────── 幾何累積器 ───────── */
class Batch {
  constructor(world) { this.w = world; this.q = []; this.p = []; this.n = []; this.t = []; this.c = []; this.s = []; this.f = []; this.e = []; }
  vert(x, y, z, nx, ny, nz, u, v, r, g, b, glow) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.t.push(u, v); this.c.push(r, g, b);
    if (glow) { this.s.push(...glow.s); this.f.push(...glow.f); this.e.push(glow.e); return; }
    const L = this.w.light(x, y, z, nx, ny, nz); this.s.push(L[0], L[1], L[2]); this.f.push(L[3], L[4], L[5]); this.e.push(L[6]);
  }
  // 平面:原點 o、兩個邊向量 a b、細分 n
  quad(o, a, b, nor, n, uv, shade, glow) {
    const V = (s, t) => { const k = shade ? shade(s, t) : 1; this.vert(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, ...nor, ...uv(s, t), k, k, k, glow); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = i / n, t = j / n, S = (i + 1) / n, U = (j + 1) / n; V(s, t); V(S, t); V(S, U); V(s, t); V(S, U); V(s, U); }
  }
  later(g, m, color, glow) { this.q.push([g, m, color, glow]); }
  bake() { for (const a of this.q) this.geo(...a); this.q = []; }
  geo(g, m, color, glow) {
    const ix = g.index ? g.index.array : null, memo = ix ? [] : null, P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), c = lin(color);
    for (let e = 0, E = ix ? ix.length : P.count; e < E; e++) {
      const i = ix ? ix[e] : e, M = memo && memo[i]; if (M) { this.p.push(M[0], M[1], M[2]); this.n.push(M[3], M[4], M[5]); this.t.push(M[6], M[7]); this.c.push(c.r, c.g, c.b); this.s.push(M[8], M[9], M[10]); this.f.push(M[11], M[12], M[13]); this.e.push(M[14]); continue; }
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      const u = ax > ay && ax > az ? v.z : v.x, w = ay > ax && ay > az ? v.z : v.y;
      this.vert(v.x, v.y, v.z, n.x, n.y, n.z, u * .7, w * .7, c.r, c.g, c.b, glow); if (memo) { const s = this.s.length, f = this.f.length; memo[i] = [v.x, v.y, v.z, n.x, n.y, n.z, u * .7, w * .7, this.s[s - 3], this.s[s - 2], this.s[s - 1], this.f[f - 3], this.f[f - 2], this.f[f - 1], this.e[this.e.length - 1]]; }
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    A('position', this.p, 3); A('normal', this.n, 3); A('uv', this.t, 2); A('color', this.c, 3); A('aS', this.s, 3); A('aF', this.f, 3); A('aE', this.e, 1);
    // 依位置切成幾塊，看不到的就不畫
    const N = this.p.length / 9, cell = new Map(), out = new THREE.Group(); for (let i = 0; i < N; i++) { const k = Math.floor(this.p[i * 9] / 24) + Math.floor(this.p[i * 9 + 2] / 24) * 99; (cell.get(k) || cell.set(k, []).get(k)).push(i * 3, i * 3 + 1, i * 3 + 2); }
    for (const ix of cell.values()) { const q = new THREE.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], s = a.itemSize, src = a.array, d = new Float32Array(ix.length * s); for (let i = 0; i < ix.length; i++) for (let e = 0; e < s; e++) d[i * s + e] = src[ix[i] * s + e]; q.setAttribute(n, new THREE.BufferAttribute(d, s)); } q.computeBoundingSphere(); const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; out.add(m); }
    return out;
  }
}

/* ───────── 世界 ───────── */
const ROOM_TYPES = {
  start: [['你的實驗室', 'Your Lab'], ['desk', 'sink', 'shelf', 'board', 'cabinet']],
  office: [['辦公室', 'Office'], ['desk', 'cabinet', 'copier', 'board', 'locker', 'shelf']],
  store: [['儲藏室', 'Storage'], ['shelf', 'crates', 'shelf', 'barrels', 'locker', 'crates']],
  lab: [['標本室', 'Specimen Lab'], ['desk', 'tank', 'sink', 'tank', 'cabinet', 'locker'], 'table'],
  cell: [['禁物封存室', 'Sealed Object Cell'], ['desk', 'locker', 'pipes', 'pipes'], 'cage'],
  server: [['機房', 'Server Room'], ['rack', 'desk', 'rack', 'rack', 'locker', 'rack'], 'racks'],
  med: [['醫務室', 'Infirmary'], ['bed', 'desk', 'sink', 'bed', 'cabinet', 'locker']],
  gen: [['發電機房', 'Generator Room'], ['crates', 'locker', 'pipes', 'barrels', 'pipes'], 'gen'],
  sec: [['保全室', 'Security'], ['desk', 'cctv', 'locker', 'cabinet', 'locker']],
  wc: [['廁所', 'Restroom'], ['mirror', 'stall', 'stall', 'stall', 'pipes']],
  lounge: [['交誼廳', 'Break Room'], ['vend', 'tv', 'claw', 'fridge', 'phone', 'locker']],
  morgue: [['冰存室', 'Cold Morgue'], ['morgue', 'bed', 'morgue', 'locker', 'sink', 'morgue']],
  refine: [['精煉室', 'Refinery'], ['desk', 'pipes', 'locker', 'pipes', 'cabinet'], 'refine'],
  bunk: [['兵舍', 'Barracks'], ['bunk', 'bunk', 'crates', 'locker', 'bunk']],
  ammo: [['彈藥庫', 'Magazine'], ['crates', 'barrels', 'crates', 'locker', 'crates']],
  altar: [['喜堂', 'Bridal Hall'], ['altar', 'bench', 'locker', 'bench']],
  comms: [['通信室', 'Signal Room'], ['radio', 'desk', 'monitors', 'locker']],
  guard: [['警衛室', 'Guard Hut'], ['desk', 'monitors', 'locker', 'shelf']],
  snack: [['合作社', 'School Store'], ['vend', 'shelf', 'claw', 'locker', 'sink']],
  music: [['音樂教室', 'Music Room'], ['mirror', 'piano', 'locker', 'board', 'shelf']],
  dean: [['訓導處', 'Discipline Office'], ['desk', 'cabinet', 'locker', 'board', 'desk']],
  fix: [['工友室', "Janitor's Room"], ['shelf', 'barrels', 'cabinet', 'locker']],
  sport: [['體育器材室', 'Gym Storage'], ['crates', 'shelf', 'barrels', 'locker']],
  class: [['教室', 'Classroom'], ['board', 'locker', 'cabinet', 'bench'], 'class'],
  inst: [['教官室', "Instructor's Office"], ['desk', 'roll', 'cabinet', 'locker', 'board']],
  cast: [['廣播室', 'Broadcast Room'], ['mic', 'rack', 'locker', 'desk', 'radio']],
  watch: [['觀察室', 'Observation Room'], ['cctv', 'desk', 'locker', 'scope', 'cabinet']],
  incub: [['培育室', 'Incubation Room'], ['tank', 'scope', 'tank', 'tank', 'locker', 'tank']],
  op: [['手術室', 'Operating Room'], ['sink', 'bed', 'cabinet', 'locker', 'scope'], 'table'],
  waste: [['廢棄物室', 'Disposal Room'], ['barrels', 'morgue', 'locker', 'crates', 'fuse']],
  pump: [['抽水機房', 'Pump Room'], ['valve', 'pipes', 'locker', 'pipes', 'barrels']],
  dorm: [['學生宿舍', 'Dormitory'], ['bunk', 'locker', 'bunk', 'desk', 'mirror']],
  lib: [['圖書室', 'Library'], ['shelf', 'shelf', 'desk', 'shelf', 'copier', 'locker']],
  kitchen: [['廚房', 'Kitchen'], ['fridge', 'sink', 'shelf', 'locker', 'crates']],
  shrine: [['神明廳', 'Shrine Room'], ['incense', 'bench', 'locker', 'fortune']]
};
const ZONES = [
  { n: ['教學大樓（研究棟）', 'Classroom Block (Research Wing)'], f: '#a3a59c', lamp: [.9, .97, 1], frame: '#7f8784', w: ['#d3d6cf', '#7da894'], c: '#b3b2aa', rg: .55, rf: .34, dim: 1, wear: 0, L: 'R', pipe: '#a3a69f' },
  { n: ['地下標本庫', 'Specimen Vault'], kind: 'tile', f: '#54524e', lamp: [1, .86, .68], frame: '#4a4643', c: '#3b3a38', rg: .35, rf: .4, dim: .9, L: 'V', pipe: '#6d3a30' },
  { n: ['培育區', 'Cultivation Wing'], kind: 'tile', f: '#5a625c', lamp: [.72, 1, .8], frame: '#40504a', c: '#39413d', rg: .3, rf: .35, dim: .7, L: 'L', pipe: '#4c6a58' },
  { n: ['國家禁物庫', 'State Forbidden Vault'], kind: 'metal', f: '#45484c', lamp: [.8, .93, 1], frame: '#3d4247', c: '#4a4d50', rg: .4, rf: .38, dim: .8, L: 'C', pipe: '#44505a' },
  { n: ['舊軍用坑道', 'Old Army Tunnels'], kind: 'rock', f: '#4b4036', lamp: [1, .68, .38], frame: '#4a3524', c: '#4a4036', rg: .95, rf: .8, dim: .62, L: 'T' },
  { n: ['地下排水道', 'Storm Drains'], kind: 'brick', f: '#3a3d38', lamp: [.8, .95, .75], frame: '#38403a', c: '#33352f', rg: .5, rf: .3, dim: .6, L: 'D', pipe: '#50452f' },
  { n: ['霧嶺高中舊校園', 'Old Wuling High Campus'], f: '#4c4b44', lamp: [1, .82, .55], frame: '#51564c', w: ['#8f9184', '#566f62'], c: '#5a5448', rg: .9, rf: .85, dim: .5, L: 'S' },
  { n: ['未開放區域', 'The Unopened Area'], f: '#3d3a33', lamp: [.75, .85, .6], frame: '#2f3a33', w: ['#777a68', '#33493d'], c: '#45443c', rg: .8, rf: .6, dim: .1, L: 'X' }
];
const zname = k => tr(...ZONES[k].n), rname = q => q.zone === VAULT && q.type === 'store' ? tr('禁書庫', 'Banned Books') : tr(...ROOM_TYPES[q.type][0]);
const SQ = [2, 3, 4].flatMap(j => [2, 3, 4].map(i => [i, j]));
const RIDES = { tower: { tiles: [[3, 3]], h: 6 }, play: { tiles: SQ, h: 1.3 }, swing: { tiles: [[2, 3], [3, 3], [4, 3]], h: 1.3 }, banyan: { tiles: [[3, 3]], h: 6 }, pond: { tiles: SQ, h: .4 }, plaza: { tiles: [[3, 3]], h: 1.2 }, court: { tiles: [[3, 1], [3, 5]], h: 3 }, stage: { tiles: [[2, 2], [3, 2], [4, 2]], h: 1.2 }, god: { tiles: [[3, 2]], h: 2 }, lintou: { tiles: [[2, 2], [4, 3], [3, 4]], h: 2.2 }, bus: { tiles: [[2, 3], [3, 3], [4, 3]], h: 2.6 }, well: { tiles: [[3, 3]], h: 1 }, pav: { tiles: [[2, 2], [4, 2], [2, 4], [4, 4]], h: 2.4 }, truck: { tiles: [[3, 2], [3, 3]], h: 2.4 } };

const DOORC = ['#dfe3dd', '#a8a090', '#a9bcae', '#a3abb3', '#8d7f68', '#8d958a', '#a39c86', '#8c8a78'];
class World {
  constructor(seed) {
    this.seed = seed; this.rng = makeRng(seed);
    this.grid = new Uint8Array(W * ROWS); this.block = new Uint8Array(W * ROWS); this.roomAt = new Int16Array(W * ROWS).fill(-1);
    this.doorAt = new Map(); this.kit = []; this.scr = []; this.uses = []; this.wallUse = new Set(); this.rides = []; this.version = 0; this.built = []; this.live = []; this.seats = {}; this.doors = []; this.rooms = []; this.lamps = []; this.boxes = new Map(); this.hides = []; this.items = []; this.gens = []; this.valves = []; this.pics = []; this.wet = new Uint8Array(W * ROWS); this.wetOn = true;
    this.zu = ZONES.map((z, k) => ({ uS: { value: 1 }, uF: { value: 1 }, uE: { value: k === SPEC ? 1 : .0 } }));
    this.group = new THREE.Group(); this.zoneGroups = ZONES.map(() => { const g = new THREE.Group(); this.group.add(g); return g; });
    this.code = String(1000 + this.rng.int(9000));
    this.word = this.rng.int(6); this.props = ZONES.map(() => new Batch(this)); this.glow = ZONES.map(() => new Batch(this)); this.cardCol = ['#8c918e', '#d8c26a', '#d07a35', '#b8322a', '#7a5fb0']; this.layout(); this.flood(); this.assign(); this.furnish(); this.placeLamps();
  }
  at(i, j) { return i < 0 || j < 0 || i >= W || j >= ROWS ? WALL : this.grid[j * W + i]; }
  set(i, j, v) { this.grid[j * W + i] = v; }

  /* 走廊是格狀路網,中間填房間;隨機拆掉幾段走廊,把相鄰房間併成大房間 */
  layout() {
    const r = this.rng, xs = Array.from({ length: BX + 1 }, (_, n) => 1 + 6 * n); this.gateX = ZONES.map(() => r.pick(xs.slice(1, -1)));
    for (let k = 0; k < NZ; k++) {
      const J = zoneTop(k), ys = Array.from({ length: BY + 1 }, (_, n) => J + 6 * n);
      for (let i = 1; i < W - 1; i++) for (const j of ys) this.set(i, j, HALL);
      for (const i of xs) for (let j = J; j < J + ZI; j++) this.set(i, j, HALL);
      const own = {}, units = []; let rides = null;
      if (k === YARD) { const free = []; for (let a = 0; a < BX; a++) for (let b = 0; b < BY; b++) if (a !== 2 || b !== 1) free.push([a, b]); r.shuffle(free); rides = { '2,1': 'tower' }; ['play', 'swing', 'banyan', 'pond', 'plaza', 'court', 'stage', 'god', 'lintou', 'bus', 'well', 'pav', 'truck'].forEach((n, q) => rides[free[q].join()] = n); }
      for (let bx = 0; bx < BX; bx++) for (let by = 0; by < BY; by++) {
        const ride = rides && rides[bx + ',' + by]; if (ride) { const def = RIDES[ride]; for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) this.set(1 + 6 * bx + i, J + 6 * by + j, HALL); for (const [i, j] of def.tiles) { const a = 1 + 6 * bx + i, b = J + 6 * by + j; this.block[b * W + a] = 1; this.addBox(a * T + .05, b * T + .05, (a + 1) * T - .05, (b + 1) * T - .05, def.h); } this.rides.push({ kind: ride, x: (4.5 + 6 * bx) * T, z: (J + 6 * by + 3.5) * T }); continue; }
        const u = { zone: k, blocks: [[bx, by]], tiles: [], doors: [], lvl: 0, spots: [], slots: [] }; own[bx + ',' + by] = u; units.push(u);
      }
      const cuts = [], deg = {}; let done = 0; if (k !== YARD) { for (let a = 1; a < BX; a++) for (let b = 0; b < BY; b++) cuts.push([a, b, 0]); for (let a = 0; a < BX; a++) for (let b = 0; b < BY - 1; b++) cuts.push([a, b, 1]); r.shuffle(cuts); }
      for (const [a, b, hor] of cuts) {
        if (done >= 6) break;
        const A = hor ? own[a + ',' + b] : own[(a - 1) + ',' + b], B = hor ? own[a + ',' + (b + 1)] : own[a + ',' + b], g = J + 6 * (b + 1);
        if (A === B || A.blocks.length + B.blocks.length > 2) continue;
        const ends = hor ? [a + ',' + (b + 1), (a + 1) + ',' + (b + 1)] : [a + ',' + b, a + ',' + (b + 1)];
        if (ends.some(e => deg[e])) continue; ends.forEach(e => deg[e] = 1);
        if (hor) { for (let i = 1; i <= 5; i++) this.set(1 + 6 * a + i, g, WALL); for (let i = 2; i <= 4; i++) for (let j = -1; j <= 1; j++) this.carve(A, 1 + 6 * a + i, g + j); }
        else { for (let j = 1; j <= 5; j++) this.set(1 + 6 * a, J + 6 * b + j, WALL); for (let j = 2; j <= 4; j++) for (let i = -1; i <= 1; i++) this.carve(A, 1 + 6 * a + i, J + 6 * b + j); }
        A.blocks.push(...B.blocks); own[B.blocks[0].join()] = A; units.splice(units.indexOf(B), 1); done++;
      }
      for (const u of units) { u.id = this.rooms.length; this.rooms.push(u); for (const [bx, by] of u.blocks) for (let i = 2; i <= 4; i++) for (let j = 2; j <= 4; j++) this.carve(u, 1 + 6 * bx + i, J + 6 * by + j); u.tiles.forEach(([i, j]) => this.roomAt[j * W + i] = u.id); }
      // 區域之間的氣密艙；第四區的校門在校園裡，第五區是死路
      if (k < NZ - 1) { const gx = this.gateX[k]; this.addDoor(gx, J + ZI, 'x', { gate: 'ABCDEFG'[k], lvl: [2, 3, 0, 4][k] || 0 }); this.set(gx, J + ZI + 1, LOCK); this.addDoor(gx, J + ZI + 2, 'x', { inner: k }); }
    }
  }
  carve(u, i, j) { if (this.at(i, j) !== ROOM) { this.set(i, j, ROOM); u.tiles.push([i, j]); } }
  addDoor(i, j, axis, o = {}) { const d = Object.assign({ i, j, axis, x: (i + .5) * T, z: (j + .5) * T, lvl: 0, open: false, t: 0, unlocked: false }, o); if (!d.lvl) d.unlocked = !d.gate; this.set(i, j, DOOR); this.doorAt.set(j * W + i, d); this.doors.push(d); return d; }

  assign() {
    const r = this.rng, by = k => r.shuffle(this.rooms.filter(q => q.zone === k)), set = (q, type, lvl = 0) => { q.type = type; q.lvl = lvl; return q; };
    const fill = [
      ['lounge', 'class', 'wc', 'shrine', 'lab', 'class', 'lib', 'med', 'office', 'class', 'store', 'cast', 'class', 'wc', 'office', 'lab'],
      ['lounge', 'morgue', 'cell', 'store', 'morgue', 'lab', 'server', 'wc', 'morgue', 'waste', 'lab', 'store', 'med'],
      ['incub', 'op', 'incub', 'waste', 'lounge', 'incub', 'cell', 'op', 'server', 'incub', 'wc', 'store', 'incub', 'med', 'waste'],
      ['cell', 'lounge', 'cell', 'server', 'cell', 'store', 'sec', 'cell', 'wc', 'waste', 'cell', 'shrine', 'server', 'store'],
      ['bunk', 'ammo', 'bunk', 'store', 'ammo', 'med', 'kitchen', 'bunk', 'cast', 'ammo', 'shrine', 'bunk', 'store'],
      ['store', 'lounge', 'waste', 'wc', 'store', 'cell', 'waste', 'kitchen', 'store', 'shrine', 'waste', 'wc'],
      ['store'], ['class', 'class', 'wc', 'class', 'class', 'cast', 'class', 'store', 'class', 'lib', 'class', 'wc', 'class', 'dorm']];
    const Z = ZONES.map((_, k) => by(k)), single = z => z.sort((a, b) => a.blocks.length - b.blocks.length);
    const st = Z[RES].find(q => q.blocks.length === 1 && q.blocks[0][1] === 0) || Z[RES].find(q => q.blocks.length === 1); Z[RES].splice(Z[RES].indexOf(st), 1); this.start = set(st, 'start');
    this.key1 = set(Z[RES][0], 'office'); this.key2 = set(Z[RES][1], 'sec', 1);
    single(Z[SPEC]); for (let i = 0; i < 3; i++) set(Z[SPEC][i], 'gen'); this.key3 = set(Z[SPEC][3], 'lab', 2);
    this.watch = set(Z[LAB].slice().sort((a, b) => b.blocks[0][1] - a.blocks[0][1])[0], 'watch');
    single(Z[VAULT]); this.refine = set(Z[VAULT][0], 'refine');
    this.codeA = set(Z[TUN][0], 'bunk'); this.codeB = set(Z[TUN][1], 'comms', 4); this.altar = set(Z[TUN][2], 'altar'); this.hideout = set(Z[TUN][3], 'bunk');
    single(Z[DRAIN]); for (let i = 0; i < 3; i++) set(Z[DRAIN][i], 'pump');
    ['guard', 'snack', 'music', 'dean', 'fix', 'sport', 'dorm', 'lib', 'kitchen', 'shrine'].forEach((n, i) => Z[YARD][i] && set(Z[YARD][i], n)); this.parts = Z[YARD].slice(0, 9); this.guard = Z[YARD][0]; this.dean = this.parts[3]; this.inst = set(Z[FORB].sort((a, b) => b.blocks[0][1] - a.blocks[0][1])[0], 'inst');
    Z.forEach((z, k) => { let n = 0; for (const q of z) if (!q.type) set(q, fill[k][n++ % fill[k].length]); });
    const cnt = {};
    for (const q of this.rooms) {
      const c = cnt[q.zone] = (cnt[q.zone] || 0) + 1; q.label = `${ZONES[q.zone].L}-${String(c).padStart(2, '0')}`;
      const cand = r.shuffle(q.tiles.flatMap(([i, j]) => DIRS.filter(([a, b]) => this.at(i + a, j + b) === WALL && this.at(i + 2 * a, j + 2 * b) === HALL).map(([a, b]) => ({ i: i + a, j: j + b, a, b }))));
      const put = c => { const d = this.addDoor(c.i, c.j, c.a ? 'z' : 'x', { lvl: q.lvl, room: q, side: [c.a, c.b] }); q.doors.push(d); };
      put(cand[0]);
      if (!q.lvl && q.type !== 'start') { const s = cand.slice(1).sort((a, b) => Math.hypot(b.i - cand[0].i, b.j - cand[0].j) - Math.hypot(a.i - cand[0].i, a.j - cand[0].j)).find(c => c.a !== cand[0].a || c.b !== cand[0].b); if (s) put(s); }
    }
  }

  placeLamps() {
    const r = this.rng;
    const add = (i, j, kind, y = H - .06) => this.lamps.push({ x: (i + .5) * T, z: (j + .5) * T, y, k: zoneOf(j), kind, along: this.at(i + 1, j) === HALL || this.at(i - 1, j) === HALL });
    for (let k = 0; k < NZ; k++) {
      const J = zoneTop(k), dim = ZONES[k].dim;
      for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) {
        const a = (i - 1) % 6, b = (j - J) % 6; if (this.at(i, j) !== HALL || (a && b)) continue; const node = !a && !b, mid = a === 3 || b === 3;
        if (node) add(i, j, r() < .62 * dim ? 'S' : r() < (k === FORB ? .2 : .5) ? 'F' : 'X'); else if (mid && k !== YARD) add(i, j, r() < .3 * dim ? 'S' : r() < (k === FORB ? .12 : .35) ? 'F' : 'X');
        if (k === SPEC && node && r() < .6) add(i, j, 'E', H - .35);
      }
      if (k < NZ - 1) add(this.gateX[k], J + ZI + 1, 'S'); if (k === SPEC) add(this.gateX[k], J + ZI - 1, 'E', H - .35);
    }
    for (const q of this.rooms) for (const [bx, by] of q.blocks) { const i = 4 + 6 * bx, j = zoneTop(q.zone) + 6 * by + 3, u = r(); add(i, j, q.zone === FORB ? (u < .12 ? 'F' : 'X') : q.type === 'start' || q.type === 'refine' ? 'S' : u < .5 ? 'S' : u < .75 ? 'F' : 'X'); if (q.zone === SPEC && r() < .7) add(i, j, 'E', H - .35); }
    // 研究棟還有人在用：壞掉的燈少很多（不動亂數，舊存檔的位置不變）
    this.lamps.forEach((L, n) => { if (L.k === RES && (L.kind === 'X' || L.kind === 'F')) { const h = Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1; if (h < (L.kind === 'X' ? .72 : .7)) L.kind = 'S'; } });
    this.lampBins = new Map();
    for (const L of this.lamps) if (L.kind !== 'X') for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const key = (Math.floor(L.z / T) + b) * W + Math.floor(L.x / T) + a; (this.lampBins.get(key) || this.lampBins.set(key, []).get(key)).push(L); }
  }
  tileClear(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .5); for (let s = 0; s <= n; s++) { const x = lerp(ax, bx, s / n), z = lerp(az, bz, s / n), g = this.at(Math.floor(x / T), Math.floor(z / T)); if (g === WALL || g === DOOR) return false; } return true; }
  light(x, y, z, nx, ny, nz) {
    const o = zoneOf(Math.floor(z / T)) === YARD && this.at(Math.floor(x / T), Math.floor(z / T)) === HALL ? [.027 + .03 * Math.max(0, ny), .035 + .038 * Math.max(0, ny), .052 + .052 * Math.max(0, ny), 0, 0, 0, 0] : [.006, .006, .007, 0, 0, 0, .006]; x += nx * .12; z += nz * .12; y += ny * .05;
    const i = Math.floor(x / T), j = Math.floor(z / T), bin = this.lampBins.get(j * W + i); if (!bin) return o;
    const inDoor = this.at(i, j) === DOOR;
    for (const L of bin) {
      const dx = L.x - x, dy = L.y - .15 - y, dz = L.z - z, d = Math.hypot(dx, dy, dz); if (d > 9) continue;
      const nd = nx || ny || nz ? Math.max(0, (dx * nx + dy * ny + dz * nz) / (d || 1)) * .85 + .15 : .6;
      if (!inDoor && !this.tileClear(x, z, L.x, L.z)) continue; if (inDoor && d > 5) continue;
      const a = nd * (1 - d / 9) ** 2 / (1 + d * d * .16) * (L.kind === 'E' ? 1.5 : 1.25) * (inDoor ? .45 : 1), c = ZONES[L.k].lamp;
      if (L.kind === 'S') { o[0] += a * c[0]; o[1] += a * c[1]; o[2] += a * c[2]; } else if (L.kind === 'F') { o[3] += a * c[0]; o[4] += a * c[1]; o[5] += a * c[2]; } else o[6] += a;
    }
    return o;
  }
  ambient(x, z, out) { const L = this.light(x, 1.2, z, 0, 0, 0), u = this.zu[zoneOf(Math.floor(z / T))], e = L[6] * u.uE.value; out.setRGB(L[0] * u.uS.value + L[3] * u.uF.value + e, L[1] * u.uS.value + L[4] * u.uF.value + e * .07, L[2] * u.uS.value + L[5] * u.uF.value + e * .04); return out; }

  /* 碰撞盒 */
  addBox(x0, z0, x1, z1, h, o) { const b = Object.assign({ x0, z0, x1, z1, h }, o); for (let j = Math.floor(z0 / T); j <= Math.floor(z1 / T); j++) for (let i = Math.floor(x0 / T); i <= Math.floor(x1 / T); i++) { const k = j * W + i; (this.boxes.get(k) || this.boxes.set(k, []).get(k)).push(b); } return b; }
  solidAt(x, z, tall = 1.5) {
    const i = Math.floor(x / T), j = Math.floor(z / T), g = this.at(i, j); if (g === WALL) return true;
    if (g === DOOR) { const d = this.doorAt.get(j * W + i), a = d.axis === 'x' ? x - d.x : z - d.z, b = d.axis === 'x' ? z - d.z : x - d.x; if (Math.abs(a) > .75) return true; if (d.t < .6 && Math.abs(b) < .12) return true; }
    const bs = this.boxes.get(j * W + i); if (bs) for (const b of bs) if (b.h > tall && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true;
    return false;
  }
  los(ax, az, bx, bz, tall = 1.5) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .15); for (let s = 1; s < n; s++) if (this.solidAt(lerp(ax, bx, s / n), lerp(az, bz, s / n), tall)) return false; return true; }
  collide(p, R) {
    const push = (x0, z0, x1, z1) => { const cx = clamp(p.x, x0, x1), cz = clamp(p.z, z0, z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= R) return; if (d > 1e-5) { p.x = cx + dx / d * R; p.z = cz + dz / d * R; } else { const m = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], q = m.indexOf(Math.min(...m)); if (q === 0) p.x = x0 - R; else if (q === 1) p.x = x1 + R; else if (q === 2) p.z = z0 - R; else p.z = z1 + R; } };
    for (let pass = 0; pass < 2; pass++) {
      const i = Math.floor(p.x / T), j = Math.floor(p.z / T);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const I = i + a, J = j + b, g = this.at(I, J);
        if (g === WALL) push(I * T, J * T, (I + 1) * T, (J + 1) * T);
        if (g === DOOR) { const d = this.doorAt.get(J * W + I), h = T / 2; if (d.axis === 'x') { push(d.x - h, d.z - h, d.x - .75, d.z + h); push(d.x + .75, d.z - h, d.x + h, d.z + h); if (d.t < .7) push(d.x - .75, d.z - .09, d.x + .75, d.z + .09); } else { push(d.x - h, d.z - h, d.x + h, d.z - .75); push(d.x - h, d.z + .75, d.x + h, d.z + h); if (d.t < .7) push(d.x - .09, d.z - .75, d.x + .09, d.z + .75); } }
        const bs = this.boxes.get(J * W + I); if (bs) for (const q of bs) push(q.x0, q.z0, q.x1, q.z1);
      }
    }
  }

  // 排水道的水：東西向的主渠都是水，南北向是乾的走道
  flood() { const J = zoneTop(DRAIN); for (let y = 1; y < BY; y++) for (let i = 1; i < W - 1; i++) { const j = J + 6 * y; if (this.at(i, j) === HALL) this.wet[j * W + i] = 1; } }
  isWet(x, z) { return this.wetOn && this.wet[Math.floor(z / T) * W + Math.floor(x / T)] === 1; }
  water(G) { this.waterG = new THREE.Group(); const m = this.waterM = liveMat({ color: lin('#0d1a14'), roughness: .06, metalness: .35, transparent: true, opacity: .86 }, { value: new THREE.Color(.05, .07, .055) }), g = new THREE.PlaneGeometry(T, T).rotateX(-Math.PI / 2), J = zoneTop(DRAIN), L = []; for (let j = J; j < J + ZI; j++) for (let i = 0; i < W; i++) if (this.wet[j * W + i]) L.push([i, j]); const I = new THREE.InstancedMesh(g, m, L.length), q = new THREE.Matrix4(); L.forEach(([i, j], n) => I.setMatrixAt(n, q.makeTranslation((i + .5) * T, 0, (j + .5) * T))); I.frustumCulled = false; I.receiveShadow = true; this.waterG.add(I); this.waterG.position.y = this.wetOn ? .34 : -.2; G.add(this.waterG); }

  /* 建模 */
  buildZone(k) {
    if (this.built[k]) return; this.built[k] = true; const Z = ZONES[k], G = this.zoneGroups[k], u = this.zu[k], J0 = k * ZP, J1 = k === NZ - 1 ? ROWS : (k + 1) * ZP, rock = k === TUN;
    const wb = new Batch(this), fb = new Batch(this), cb = new Batch(this), fb2 = new Batch(this), fence = new Batch(this), edge = (s, t) => .62 + .38 * Math.min(1, Math.min(t, 1 - t) * 5);
    for (let j = J0; j < J1; j++) for (let i = 0; i < W; i++) {
      const g = this.at(i, j); if (g === WALL) continue; const x = i * T, z = j * T, n = rock ? 5 : 4, out = k === YARD && g === HALL;
      const wl = DIRS.map(([a, b]) => this.at(i + a, j + b) === WALL), ao = (s, t) => { let v = 1; if (wl[0]) v *= .6 + .4 * Math.min(1, (1 - s) * 4); if (wl[1]) v *= .6 + .4 * Math.min(1, s * 4); if (wl[2]) v *= .6 + .4 * Math.min(1, (1 - t) * 4); if (wl[3]) v *= .6 + .4 * Math.min(1, t * 4); return v; };
      (k === YARD && !out ? fb2 : fb).quad([x, 0, z + T], [T, 0, 0], [0, 0, -T], [0, 1, 0], n, (s, t) => [i + s, j - t], (s, t) => ao(s, 1 - t));
      if (!out) cb.quad([x, H, z], [T, 0, 0], [0, 0, T], [0, -1, 0], n, (s, t) => [i + s, j + t], ao);
      if (g === DOOR) { this.doorway(this.doorAt.get(j * W + i), k); continue; }
      const B = (a, b) => k === YARD && (i + a === 0 || i + a === W - 1 || j + b < zoneTop(k) || j + b >= zoneTop(k) + ZI) ? fence : wb;
      if (wl[0]) B(1, 0).quad([x + T, 0, z], [0, 0, T], [0, H, 0], [-1, 0, 0], n, (s, t) => [j + s, t], edge);
      if (wl[1]) B(-1, 0).quad([x, 0, z + T], [0, 0, -T], [0, H, 0], [1, 0, 0], n, (s, t) => [-j - s, t], edge);
      if (wl[2]) B(0, 1).quad([x + T, 0, z + T], [-T, 0, 0], [0, H, 0], [0, 0, -1], n, (s, t) => [-i - s, t], edge);
      if (wl[3]) B(0, -1).quad([x, 0, z], [T, 0, 0], [0, H, 0], [0, 0, 1], n, (s, t) => [i + s, t], edge);
    }
    // 坑道的牆面依位置起伏，像手工開鑿的岩壁
    if (rock) for (const [b, a] of [[wb, .2], [cb, .24], [fb, .04]]) for (let i = 0; i < b.p.length; i += 3) { const x = b.p[i], y = b.p[i + 1], z = b.p[i + 2], f = b === fb ? 0 : Math.min(1, y * 2); b.p[i] += S.noise(x * 1.1, y * 1.1, z * 1.1) * a * f; b.p[i + 2] += S.noise(x * 1.1 + 9, y * 1.1, z * 1.1) * a * f; b.p[i + 1] += S.noise(x * .9, y * .9 + 5, z * .9) * a * (b === fb ? .6 : f); }
    for (const L of this.lamps) {
      if (L.k !== k) continue; const c = Z.lamp.map(v => v * 2.4), z3 = [0, 0, 0], g = L.kind === 'S' ? { s: c, f: z3, e: 0 } : L.kind === 'F' ? { s: z3, f: c, e: 0 } : null;
      if (L.kind === 'E') { this.box(k, L.x, H - .1, L.z, .2, .14, .2, '#e08070', { s: z3, f: z3, e: 3.2 }); this.box(k, L.x, H - .01, L.z, .3, .02, .3, '#222'); continue; }
      if (k === YARD && this.at(Math.floor(L.x / T), Math.floor(L.z / T)) === HALL) { const px = L.x + .95, pz = L.z + .95; this.box(k, px, 1.7, pz, .1, 3.4, .1, '#2f3330'); this.props[k].later(new THREE.CylinderGeometry(.02, .02, 1.35, 6), mx(px - .47, 3.38, pz - .47, Math.PI / 2, 0, -Math.PI / 4), '#2f3330'); this.props[k].later(new THREE.SphereGeometry(.15, 12, 9), M4(L.x, 3.2, L.z), g ? '#ffffff' : '#6b6a64', g); continue; }
      if (rock) { this.box(k, L.x, H - .3, L.z, .015, .6, .015, '#111'); this.props[k].later(new THREE.SphereGeometry(.07, 12, 9), M4(L.x, H - .62, L.z), g ? '#ffffff' : '#6b6a64', g); this.props[k].later(new THREE.ConeGeometry(.17, .1, 14, 1, true), M4(L.x, H - .53, L.z), '#2b2a28'); continue; }
      const [w, d] = L.along ? [1.2, .3] : [.3, 1.2]; this.box(k, L.x, H - .02, L.z, w + .12, .08, d + .12, '#3c3c3a'); this.box(k, L.x, H - .045, L.z, w, .06, d, g ? '#ffffff' : '#6b6a64', g);
    }
    Details.dress(this, k, m => G.add(m)); Kit.litter(this, k); this.props[k].bake(); this.glow[k].bake();
    const A = (b, o, ...q) => { if (b.p.length) { const m = bakedMat(o, u, ...q); if (o.surf) Kit.bind(m, ...o.surf); G.add(b.mesh(m)); } }, [sw, sf, sc] = SURF[k], old = Z.wear === 0 ? .15 : .6, F = (n, o) => Object.assign({ surf: n }, o);
    A(wb, F([sw, Z.w ? Z.w[1] : '#6a6a62', [.5, 1], 1], { roughness: Z.rg }), 0, rock ? .003 : .0006, 0, old * .7); A(fb, F([sf, Z.f, [.5, .5], 1], { roughness: Z.rf }), WET[k], .0006, 0, old); A(fb2, F(['f7', Z.f, [.5, .5], 1], { roughness: .7 }), .2, .0006, 0, old); A(cb, F([sc, Z.c, [.5, rock ? 1 : .5], 1], { roughness: .95 }), 0, .0006, 0, old);
    if (fence.p.length) { A(fence, F(['wf', '#75807f', [.5, 1], 1], { roughness: .6 })); } A(this.props[k], F(['pr', '#cfcfcf', null, .8], { roughness: .55, metalness: .25 }));
    if (this.glow[k].p.length) { const m = this.glow[k].mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); m.children.forEach(q => { q.castShadow = false; }); G.add(m); }
    Kit.build(this, k, G, u); if (k === DRAIN) this.water(G); if (k === YARD) buildYard(this, G); if (this.seats[k]) this.pupils(k, G); this.decals(k); this.buildDoors(k); this.props[k] = new Batch(this); this.glow[k] = new Batch(this);
  }
  dropZone(k) { if (this.built[k] !== true) return; const G = this.zoneGroups[k]; this.built[k] = 'gone'; disposeTree(G); G.clear(); Kit.zones[k] = null; Kit.trim(k + 1); for (const d of this.doors) if (zoneOf(d.j) === k) d.leaves = null; }
  box(k, x, y, z, w, h, d, col, glow) { this.props[k].later(softBox(w, h, d), new THREE.Matrix4().makeTranslation(x, y, z), col, glow); }
  doorway(d, k) {
    const c = ZONES[k].frame, s = (T - 1.5) / 2, off = .75 + s / 2;
    for (const q of [-off, off]) d.axis === 'x' ? this.box(k, d.x + q, H / 2, d.z, s, H, T, c) : this.box(k, d.x, H / 2, d.z + q, T, H, s, c);
    d.axis === 'x' ? this.box(k, d.x, (H + 2.25) / 2, d.z, 1.5, H - 2.25, T, c) : this.box(k, d.x, (H + 2.25) / 2, d.z, T, H - 2.25, 1.5, c);
    const col = d.gate ? '#a33327' : '#2c2d2c';
    for (const e of [-1, 1]) for (const q of [-.8, .8]) d.axis === 'x' ? this.box(k, d.x + q, 1.15, d.z + e * T / 2, .14, 2.3, .1, col) : this.box(k, d.x + e * T / 2, 1.15, d.z + q, .1, 2.3, .14, col);
    for (const e of [-1, 1]) d.axis === 'x' ? this.box(k, d.x, 2.32, d.z + e * T / 2, 1.74, .14, .1, col) : this.box(k, d.x + e * T / 2, 2.32, d.z, .1, .14, 1.74, col);
  }
  buildDoors(zone) {
    const ds = ['d0', 'd1', 'd0', 'd1', 'd1', 'd1', 'd0', 'd0'][zone];
    const lg = new THREE.BoxGeometry(.76, 2.25, .12), lgR = lg.clone(); for (const [g, o] of [[lg, 0], [lgR, .5]]) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * .5 + o); }
    for (const d of this.doors) {
      const k = zoneOf(d.j); if (k !== zone) continue; const g = new THREE.Group(); g.position.set(d.x, 0, d.z); if (d.axis === 'z') g.rotation.y = Math.PI / 2;
      const heavy = d.gate || d.lvl, m = Kit.bind(liveMat({ metalness: .4, roughness: .5, color: d.gate ? lin('#c98a7c') : lin(DOORC[k]).multiplyScalar(.8) }), heavy ? 'd1' : ds, '#8a8e8b', null, 1); d.mat = m;
      const fit = liveMat({ vertexColors: true, metalness: .5, roughness: .38, side: 2 }, m.uB); d.leaves = [-1, 1].map(s => { const q = new THREE.Mesh(s < 0 ? lg : lgR, m); q.position.set(s * .38, 1.125, 0); q.castShadow = q.receiveShadow = true; const h = new THREE.Mesh(doorGeo(), fit); h.scale.x = s; h.receiveShadow = true; q.add(h); g.add(q); return q; });
      const led = d.led = new THREE.MeshBasicMaterial({ color: 0xff2211 }), pad = liveMat({ color: lin('#262727') }, m.uB);
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(.16, .26, .05), pad); p.position.set(.94, 1.25, s * (T / 2 + .03)); g.add(p);
        const l = new THREE.Mesh(new THREE.BoxGeometry(.1, .04, .02), led); l.position.set(.94, 1.33, s * (T / 2 + .06)); g.add(l);
      }
      const need = d.lvl ? tr(`需要 ${d.lvl} 級門禁卡`, `Level ${d.lvl} keycard`) : tr('一般通行', 'Open access'), txt = d.gate === 'E' ? [tr('坑道出口', 'Tunnel exit'), tr('需要四位數密碼', '4-digit code')] : d.gate === 'C' ? [tr('往國家禁物庫', 'To the Forbidden Vault'), tr('掌紋辨識，限研究人員', 'Palm scan, staff only')] : d.gate === 'F' ? [tr('洩洪門，通往舊校園', 'Floodgate to the campus'), tr('水位過高時上鎖', 'Locked at high water')] : d.gate === 'G' ? [tr('未開放區域', 'Unopened Area'), tr('禁止進入', 'DO NOT ENTER')] : d.gate ? [tr(`往${zname(k + 1)}`, `To ${zname(k + 1)}`), need] : d.room ? [`${d.room.label} ${rname(d.room)}`, need] : null;
      if (txt) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .4), liveMat({ map: Tex.text([[txt[0], 58, 46], [txt[1], 34, 100]], 512, 136, '#e4dfd2', '#1b1a19', this.cardCol[d.gate && !d.lvl ? 3 : d.lvl]) }, { value: new THREE.Color(.5, .5, .48) })); const out = d.side ? (d.axis === 'x' ? d.side[1] : d.side[0]) : -1; s.position.set(0, 2.6, out * (T / 2 + .012)); if (out < 0) s.rotation.y = Math.PI; g.add(s); }
      d.leaves.forEach((l, i) => l.position.x = (i ? 1 : -1) * (.38 + d.t * .74)); this.zoneGroups[k].add(g); this.ambient(d.x, d.z, m.uB.value); this.paintLed(d);
    }
  }
  paintLed(d) { d.led.color.set(d.unlocked ? 0x55dd99 : 0xff2211); }
  decals(zone) {
    const r = makeRng(this.seed + zone * 77), mats = [1, 2, 3].map(s => new THREE.MeshStandardMaterial({ map: Tex.blood(s), transparent: true, roughness: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), paper = new THREE.MeshStandardMaterial({ color: lin('#a9a493'), side: 2 });
    for (let j = zoneTop(zone); j < zoneTop(zone) + ZI; j++) for (let i = 1; i < W; i++) {
      const g = this.at(i, j); if (g !== HALL && g !== ROOM) continue; const G = this.zoneGroups[zoneOf(j)], x = (i + .5) * T, z = (j + .5) * T;
      if (r() < (zone === RES ? .006 : .05)) { const s = r.range(.9, 2), m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), r.pick(mats)); m.rotation.set(-Math.PI / 2, 0, r() * 7); m.position.set(x + r.range(-.3, .3), .008, z + r.range(-.3, .3)); m.receiveShadow = true; G.add(m); }
      if (r() < (zone === RES ? .015 : .04)) for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.21, .3), paper); m.rotation.set(-Math.PI / 2, 0, r() * 7); m.position.set(x + r.range(-.8, .8), .006 + q * .002, z + r.range(-.8, .8)); m.receiveShadow = true; G.add(m); }
    }
  }

  /* 家具:每件都靠著一面牆放,u 是沿牆方向,d 是離牆距離 */
  furnish() {
    const r = this.rng;
    const nearDoor = (i, j) => DIRS.some(([a, b]) => this.at(i + a, j + b) === DOOR);
    for (const q of this.rooms) {
      const def = ROOM_TYPES[q.type], used = new Set(), slots = [];
      for (const [i, j] of r.shuffle(q.tiles.slice())) { if (nearDoor(i, j)) continue; const ds = DIRS.filter(([a, b]) => this.at(i + a, j + b) === WALL); if (ds.length) slots.push({ i, j, n: r.pick(ds).map(v => -v) }); }
      const n = Math.min(slots.length, def[1].length * q.blocks.length);
      for (let s = 0; s < n; s++) this.piece(def[1][s % def[1].length], slots[s], q);
      if (def[2]) for (const [bx, by] of q.blocks) this.center(def[2], 4 + 6 * bx, zoneTop(q.zone) + 6 * by + 3, q);
      if (!q.spots.length) { const [i, j] = q.tiles[0]; q.spots.push({ x: (i + .5) * T, y: .03, z: (j + .5) * T }); }
    }
    for (let k = 0; k < NZ; k++) { // 走廊的置物櫃與雜物
      const J = zoneTop(k), c = [], put = [];
      for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if (this.at(i, j) === HALL && !this.block[j * W + i] && !((i - 1) % 6 === 0 && (j - J) % 6 === 0) && !DIRS.some(([a, b]) => this.at(i + a, j + b) === DOOR)) { const ds = DIRS.filter(([a, b]) => this.at(i + a, j + b) === WALL); if (ds.length) c.push({ i, j, n: r.pick(ds).map(v => -v) }); }
      const near = k ? [this.gateX[k - 1], J] : [4 + 6 * this.start.blocks[0][0], J + 3], m = c.slice().sort((a, b) => Math.hypot(a.i - near[0], a.j - near[1]) - Math.hypot(b.i - near[0], b.j - near[1]))[0]; put.push(m); this.piece('map', m, null);
      const extra = [['phone', 'clock', 'ext', 'sunpic', 'sunpic', 'sunpic', 'frontdoor', 'fuse', 'ext'], ['phone', 'radio', 'ext', 'fuse', 'cctv'], ['ext', 'phone', 'fuse', 'ext', 'scope'], ['radio', 'phone', 'ext', 'fuse', 'incense'], ['radio', 'phone', 'incense', 'ext', 'fuse'], ['phone', 'radio', 'incense', 'fuse'], ['phone', 'radio', 'clock', 'incense'], ['clock', 'phone', 'clock', 'sunpic', 'sunpic']][k].slice();
      for (const s of r.shuffle(c)) { if (put.some(p => Math.abs(p.i - s.i) + Math.abs(p.j - s.j) < 4)) continue; if (put.length > 38) break; put.push(s); this.piece(extra.length ? extra.pop() : put.length <= 25 ? 'locker' : r.pick(k === TUN ? ['barrel', 'bench'] : ['pipes', 'barrel', 'bench', 'pipes']), s, null); }
      if (ZONES[k].pipe) for (let y = 0; y <= BY; y++) for (let i = 1; i < W - 1; i++) { const j = J + 6 * y; if (this.at(i, j) !== HALL) continue; const z = (j + .5) * T - .85; this.box(k, (i + .5) * T, H - .22, z, T, .14, .14, ZONES[k].pipe); this.box(k, (i + .5) * T, H - .16, z + .22, T, .07, .07, '#4b4c49'); if (i % 3 === 0) this.box(k, (i + .5) * T, H - .12, z + .1, .06, .24, .5, '#2b2b2a'); }
      if (k === TUN) for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) { const a = (i - 1) % 6, b = (j - J) % 6; if (this.at(i, j) !== HALL || (a && b) || (!a && !b) || (a + b) % 3 !== 2) continue; const x = (i + .5) * T, z = (j + .5) * T, al = !b, w = '#3d2a1a'; for (const q of [-1.08, 1.08]) this.box(k, al ? x : x + q, H / 2, al ? z + q : z, .17, H, .17, w); this.box(k, x, H - .12, z, al ? .2 : T, .2, al ? T : .2, w); }
    }
    const g = [1, 7, 13, 19, 25, 31, 37].filter(v => Math.abs(v - this.gateX[YARD]) > 8)[0]; this.exit = { x: (g + .5) * T, z: (zoneTop(YARD) + ZI - .8) * T }; this.uses.push({ kind: 'scooter', x: this.exit.x, y: .8, z: this.exit.z, zone: YARD });
    for (const q of this.rides) if (q.kind === 'god') this.uses.push({ kind: 'shrine', x: q.x, y: 1.1, z: q.z - T * .45, zone: YARD }); else if (q.kind === 'stage') this.uses.push({ kind: 'bell', x: q.x + T * 1.9, y: 1.5, z: q.z + T * .3, zone: YARD });
    this.extras(); this.uses.forEach((u, i) => u.id = i);
  }
  piece(type, s, room) {
    this.wallUse.add(`${s.i},${s.j},${s.n[0]},${s.n[1]}`); const r = this.rng, k = zoneOf(s.j), [nx, nz] = s.n, tx = -nz, tz = nx, ox = (s.i + .5) * T - nx * T / 2, oz = (s.j + .5) * T - nz * T / 2, cx = (s.i + .5) * T, cz = (s.j + .5) * T;
    const P = (u, d) => [ox + tx * u + nx * d, oz + tz * u + nz * d];
    const B = (u, y, d, w, h, dep, col, glow) => { const [x, z] = P(u, d); this.box(k, x, y, z, nx ? dep : w, h, nx ? w : dep, col, glow); };
    const L = (u, y, d, w, h, dep, col) => { const [x, z] = P(u, d); this.glow[k].later(new THREE.BoxGeometry(nx ? dep : w, h, nx ? w : dep), new THREE.Matrix4().makeTranslation(x, y, z), col, { s: [0, 0, 0], f: [0, 0, 0], e: 0 }); };
    const cyl = (u, y, d, rad, h, col, seg = 14) => { const [x, z] = P(u, d); this.props[k].later(new THREE.CylinderGeometry(rad, rad, h, seg), new THREE.Matrix4().makeTranslation(x, y, z), col); };
    const C = (u, d, w, dep, h, o) => { const [x, z] = P(u, d), a = (nx ? dep : w) / 2, b = (nx ? w : dep) / 2; return this.addBox(x - a, z - b, x + a, z + b, h, o); };
    const spot = (u, y, d) => { if (room) { const [x, z] = P(u, d); room.spots.push({ x, y, z }); } };
    const use = (kind, u, y, d) => { const [x, z] = P(u, d); this.uses.push({ kind, x, y, z, zone: k }); }, plane = (u, y, d, w, h, tex) => { const [x, z] = P(u, d), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), liveMat({ map: tex }, { value: new THREE.Color(.12, .12, .11) })); m.position.set(x, y, z); m.rotation.y = Math.atan2(nx, nz); this.zoneGroups[k].add(m); return m; };
    if (EXTRA[type] && EXTRA[type].build) { EXTRA[type].build({ B, L, C, cyl, use, plane, r, geo: (g, u, y, d, col, rx = 0, ry = 0, rz = 0) => { const [x, z] = P(u, d), a = Math.atan2(nx, nz); this.props[k].later(g, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(mx(0, 0, 0, rx, ry, rz)), col); } }); return; }
    switch (type) {
      case 'vend': B(0, .95, .42, 1, 1.9, .8, '#5b1712'); L(-.12, 1.25, .825, .62, .9, .01, '#8fa8a2'); for (let q = 0; q < 12; q++) B(-.35 + (q % 4) * .15, 1.55 - Math.floor(q / 4) * .28, .84, .07, .17, .03, r.pick(['#a33', '#b98', '#575', '#357', '#cb8'])); B(.36, 1.2, .83, .16, .4, .02, '#1a1a1a'); B(0, .35, .83, .7, .25, .02, '#0c0c0c'); C(0, .42, 1, .8, 1.9); plane(0, 1.79, .83, .9, .16, Tex.text([[tr('飲料　每罐十元', 'DRINKS  NT$10'), 34, 32, 16]], 360, 64, '#d8cfb8', '#5b1712')); use('vend', .1, 1.2, .8); break;
      case 'claw': B(0, .4, .45, .95, .8, .86, '#7a3550'); B(0, 1.95, .45, .95, .2, .86, '#7a3550'); for (const u of [-.45, .45]) for (const d of [.05, .85]) B(u, 1.32, d, .05, 1.1, .05, '#b7a9a0'); L(0, 1.83, .45, .8, .02, .7, '#d8b0a0'); for (let q = 0; q < 9; q++) { const [x, z] = P(r.range(-.32, .32), r.range(.15, .72)); this.props[k].later(new THREE.SphereGeometry(r.range(.08, .12), 9, 7), M4(x, .9, z), r.pick(['#8d6c4a', '#7e2f2a', '#a79a80', '#4c5a48'])); } B(.1, 1.6, .4, .02, .4, .02, '#999'); B(.1, 1.4, .4, .14, .04, .14, '#999'); C(0, .45, .95, .86, 2.05); use('claw', 0, 1.15, .85); break;
      case 'tv': B(0, .3, .35, 1.1, .6, .55, '#4a3a2a'); B(0, .92, .36, .74, .6, .55, '#1d1c1b'); L(-.07, .95, .64, .5, .4, .006, '#39423f'); B(.28, .95, .64, .07, .3, .02, '#555'); C(0, .35, 1.1, .6, 1.2); use('tv', 0, .95, .6); break;
      case 'phone': B(0, 1.4, .1, .4, .62, .2, '#2f5a4c'); B(-.09, 1.42, .23, .1, .42, .08, '#151515'); B(.09, 1.36, .21, .15, .2, .02, '#a9a9a0'); B(.09, 1.58, .21, .15, .07, .02, '#0d130f'); plane(0, 1.84, .06, .44, .16, Tex.text([[tr('公用電話', 'TELEPHONE'), 38, 32, 14]], 240, 64, '#2f5a4c', '#e4dfd2')); use('phone', 0, 1.4, .2); break;
      case 'radio': B(0, .74, .35, 1.2, .05, .6, '#5b4a36'); for (const u of [-.55, .55]) B(u, .36, .35, .05, .72, .5, '#463827'); B(0, .96, .3, .62, .38, .28, '#5a3d26'); B(-.13, .97, .445, .26, .26, .01, '#2a211a'); L(.16, 1.04, .446, .22, .07, .005, '#a8803c'); for (const u of [.09, .23]) cyl(u, .88, .45, .025, .03, '#c9b78f'); C(0, .35, 1.2, .6, 1.1); use('radio', 0, .96, .4); if (room) spot(.45, .78, .4); break;
      case 'map': plane(0, 1.5, .04, 1.5, .9, Tex.text([[zname(k), 50, 60], [tr('樓層平面圖', 'Floor plan'), 34, 130], ['▦ ▤ ▥ ▦ ▤ ▥', 60, 215], ['▥ ▦ ▤ ▥ ▦ ▤', 60, 275]], 512, 310, '#d5cfbd', '#26241f', '#8e2018')); use('map', 0, 1.5, .1); break;
      case 'clock': plane(0, 1.95, .05, .5, .5, clockTex(1, 47)); use('clock', 0, 1.9, .1); break;
      case 'mirror': B(0, .45, .3, 1.5, .9, .56, '#8d918a'); B(0, .91, .3, 1.54, .04, .6, '#b9bcb4'); B(0, .935, .32, .55, .012, .36, '#3a3d3b'); B(0, 1.55, .03, 1.3, .85, .03, '#2f3a39'); L(0, 1.55, .05, 1.22, .77, .004, '#0c1212'); C(0, .3, 1.5, .6, .95); use('mirror', 0, 1.5, .1); spot(.55, .95, .35); break;
      case 'stall': for (const u of [-.75, .75]) B(u, 1.05, .6, .04, 1.9, 1.2, '#6f7a72'); B(-.3, 1.05, 1.2, .8, 1.9, .04, '#7a857c'); B(0, .22, .4, .4, .44, .55, '#b6b6ac'); B(0, .62, .12, .42, .4, .2, '#b6b6ac'); C(-.75, .6, .06, 1.2, 1.9); C(.75, .6, .06, 1.2, 1.9); C(-.3, 1.2, .8, .06, 1.9); C(0, .35, .4, .6, .7); break;
      case 'morgue': B(0, 1.1, .4, 2.2, 2.2, .8, '#6b7272'); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const o = r() < .12; B((a - 1) * .72, .4 + b * .7, o ? 1.05 : .81, .66, .62, .03, '#8f9694'); if (o) B((a - 1) * .72, .25 + b * .7, .9, .56, .05, .3, '#777'); B((a - 1) * .72, .52 + b * .7, o ? 1.08 : .84, .2, .03, .03, '#222'); } C(0, .4, 2.2, .8, 2.2); use('search', 0, 1.1, .8); break;
      case 'bunk': for (const y of [.45, 1.35]) { B(0, y, .5, 2.1, .06, .9, '#4b3622'); B(0, y + .07, .5, 2, .08, .84, '#7a7055'); if (r() < .4) B(.2, y + .13, .5, .9, .07, .6, '#4f4d38'); } for (const u of [-1.02, 1.02]) for (const d of [.08, .92]) B(u, .95, d, .08, 1.9, .08, '#3b2a1a'); C(0, .5, 2.1, .92, 1.6); spot(.6, .58, .6); break;
      case 'altar': B(0, .5, .45, 1.9, 1, .75, '#5e100d'); B(0, 1.01, .45, 2, .05, .85, '#3b0a08'); plane(0, 1.95, .04, 1.2, 1.2, Tex.text([['囍', 400, 262, 56]], 512, 512, '#6d0d0a', '#c79a3c')); for (const u of [-.75, .75]) { cyl(u, 1.2, .4, .05, .34, '#8e1a14'); L(u, 1.41, .4, .02, .07, .02, '#ffb25a'); } B(0, 1.09, .5, .3, .1, .3, '#a07a30'); C(0, .45, 2, .85, 1.05); use('altar', 0, 1.1, .6); spot(.35, 1.05, .6); break;
      case 'cctv': B(0, .74, .42, 1.8, .05, .78, '#3d3f3f'); B(0, .36, .3, 1.7, .72, .4, '#2c2e2e'); for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { B((a - 1) * .58, 1.12 + b * .42, .2, .54, .38, .1, '#151616'); L((a - 1) * .58, 1.12 + b * .42, .253, .48, .32, .004, '#5d7a74'); } B(0, .79, .6, .6, .03, .22, '#1a1b1b'); C(0, .42, 1.8, .78, 1.9); use('cctv', 0, 1, .6); if (room) spot(.62, .78, .6); break;
      case 'ext': B(0, 1.05, .05, .4, .8, .06, '#8a8578'); cyl(0, .95, .17, .085, .5, '#a32018'); cyl(0, 1.24, .17, .035, .09, '#1a1a1a'); B(.05, 1.3, .2, .14, .03, .03, '#1a1a1a'); plane(0, 1.62, .05, .4, .16, Tex.text([[tr('滅火器', 'EXTINGUISHER'), tr(1, 0) ? 40 : 26, 34, 14]], 200, 68, '#8e2018', '#efe8d8')); use('ext', 0, 1.05, .2); break;
      case 'fuse': B(0, 1.45, .08, .6, .85, .14, '#5f6a66'); B(0, 1.45, .155, .5, .74, .01, '#79857f'); for (let q = 0; q < 6; q++) B(-.14 + (q % 3) * .14, 1.55 - Math.floor(q / 3) * .22, .17, .07, .13, .03, '#1c1d1d'); plane(0, 2, .05, .5, .16, Tex.text([[tr('配電箱', 'BREAKER'), tr(1, 0) ? 44 : 34, 34, 14]], 200, 68, '#c9a227', '#1a1917')); use('fuse', 0, 1.45, .2); break;
      case 'sunpic': { const [x, z] = P(0, .04); this.pics.push({ x, z, a: Math.atan2(nx, nz), fx: P(0, 1)[0], fz: P(0, 1)[1], zone: k }); plane(0, 2.62, .04, 1.7, .2, Tex.text([[tr('革命尚未成功　同志仍須努力', 'THE WORK IS NOT YET DONE'), tr(1, 0) ? 42 : 40, 38, 24]], 640, 76, '#5b1712', '#d8c27a')); break; }
      case 'frontdoor': B(0, 1.2, .06, 2.3, 2.4, .1, '#4d5250'); for (let q = 0; q < 14; q++) B(0, .12 + q * .17, .125, 2.24, .03, .03, '#6d736f'); B(0, .06, .16, 2.3, .12, .12, '#2b2d2c'); plane(0, 2.62, .05, 1.9, .28, Tex.text([[tr('大門　二十三時落鎖', 'MAIN ENTRANCE  LOCKS 23:00'), tr(1, 0) ? 58 : 44, 50, 26]], 680, 100, '#8e2018', '#efe8d8')); use('frontdoor', 0, 1.2, .2); break;
      case 'mic': B(0, .74, .4, 1.5, .05, .72, '#4b4d4b'); B(0, .36, .35, 1.4, .72, .5, '#33302b'); B(-.3, .95, .25, .7, .36, .3, '#23262a'); for (let q = 0; q < 6; q++) L(-.56 + q * .1, 1.02, .405, .05, .05, .01, q % 2 ? '#c9803a' : '#7fae9f'); cyl(.4, .86, .5, .012, .26, '#8d9090'); cyl(.4, 1.02, .5, .035, .1, '#1a1a1a'); C(0, .4, 1.5, .74, 1.1); use('mic', .3, 1, .5); if (room) spot(.6, .78, .55); break;
      case 'scope': B(0, .85, .38, 1.3, .06, .7, '#a9ada6'); B(0, .41, .35, 1.2, .82, .6, '#5f6663'); B(0, .9, .36, .22, .04, .28, '#1c1d1d'); B(0, 1.05, .28, .06, .3, .07, '#1c1d1d'); { const [x, z] = P(0, .38); this.props[k].later(new THREE.CylinderGeometry(.03, .025, .28, 12), new THREE.Matrix4().makeRotationX(.4).setPosition(x, 1.18, z), '#d8d2c2'); } C(0, .38, 1.3, .7, 1); use('scope', 0, 1.05, .4); if (room) spot(.45, .89, .4); break;
      case 'copier': B(0, .5, .4, .95, 1, .7, '#a8a698'); B(0, 1.03, .4, .98, .07, .72, '#6c6d68'); L(0, 1.07, .72, .6, .012, .05, '#9ff0c0'); B(.3, 1.1, .7, .24, .06, .12, '#22262a'); C(0, .4, .95, .72, 1.1); use('copier', 0, 1.05, .5); if (room) spot(-.3, 1.08, .4); break;
      case 'fridge': B(0, .95, .38, .8, 1.9, .72, '#b9bab0'); B(0, 1.32, .745, .78, 1.1, .015, '#c9cac0'); B(0, .4, .745, .78, .7, .015, '#c9cac0'); B(-.32, 1.2, .77, .03, .4, .03, '#555'); C(0, .38, .82, .74, 1.9); use('fridge', 0, 1.2, .7); break;
      case 'incense': B(0, .45, .35, .9, .9, .55, '#5e1a12'); B(0, .92, .35, 1, .05, .62, '#7a2a1c'); cyl(0, 1.03, .38, .13, .18, '#9a7434', 18); for (let q = 0; q < 3; q++) { cyl(-.05 + q * .05, 1.22, .38, .005, .24, '#8a5a2a', 5); L(-.05 + q * .05, 1.345, .38, .012, .012, .012, '#ff7a3a'); } C(0, .35, .95, .6, 1); use('incense', 0, 1.05, .45); break;
      case 'fortune': B(0, .45, .35, .9, .9, .55, '#5e1a12'); cyl(0, 1.06, .36, .1, .3, '#a87a34', 16); for (let q = 0; q < 7; q++) B(-.06 + q * .02, 1.26, .34 + (q % 3) * .025, .008, .2, .012, '#d8c28a'); C(0, .35, .95, .6, 1); use('fortune', 0, 1.1, .45); if (room) spot(.3, .92, .4); break;
      case 'valve': { for (const [u, a] of [[-.5, .11], [.5, .11]]) cyl(u, H / 2, .2, a, H, '#4a5a4e', 14); B(0, 1.1, .2, 1.1, .16, .16, '#4a5a4e'); C(0, .2, 1.3, .4, 2.5); const w = new THREE.Group(), uB = { value: new THREE.Color(.05, .05, .04) }, m = liveMat({ color: lin('#b8322a'), roughness: .4, metalness: .4 }, uB); w.add(new THREE.Mesh(new THREE.TorusGeometry(.24, .028, 10, 28), m)); for (let q = 0; q < 2; q++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.46, .035, .035), m); b.rotation.z = q * 1.571; w.add(b); } const [x, z] = P(0, .36); w.position.set(x, 1.1, z); w.rotation.y = Math.atan2(nx, nz); this.zoneGroups[k].add(w); if (!this.valves.some(v => v.room === room)) this.valves.push({ x, y: 1.1, z, wheel: w, uB, on: false, p: 0, room }); break; }
      case 'piano': { const [x, z] = P(0, 1.22), [a, b] = P(0, .75); this.piano = { x, z, kx: a, kz: b, a: Math.atan2(-nx, -nz) }; } B(0, .6, .35, 1.5, 1.2, .5, '#17110d'); B(0, .74, .68, 1.4, .06, .28, '#17110d'); B(0, .775, .7, 1.3, .012, .2, '#b9b09a'); for (let q = 0; q < 14; q++) B(-.6 + q * .09, .787, .66, .03, .014, .11, '#0c0a09'); C(0, .4, 1.5, .75, 1.2); break;
      case 'roll': B(0, .55, .4, .9, 1.1, .5, '#4a3a28'); B(0, 1.12, .42, 1, .05, .6, '#5b4832'); B(0, 1.16, .44, .3, .03, .4, '#7a1712'); plane(0, 2, .04, 1.1, .7, Tex.text([[tr('全班到齊', 'ALL PRESENT'), 88, 130, 40]], 480, 260, '#1d3226', '#b9b8a4')); C(0, .4, .95, .6, 1.15); use('roll', 0, 1.15, .45); break;
      case 'cof': B(0, .4, .55, 2.1, .7, .8, '#3a1f12'); B(0, .8, .55, 2.2, .1, .9, '#4b2a18'); C(0, .55, 2.2, .9, .9); spot(.5, .87, .6); break;
      case 'desk': B(0, .74, .42, 1.7, .05, .78, '#7b6a55'); B(-.8, .36, .42, .05, .72, .7, '#4e4f4d'); B(.6, .36, .42, .4, .72, .7, '#5c5e5b'); for (let q = 0; q < 3; q++) B(.6, .16 + q * .22, .78, .34, .18, .02, '#747672');
        B(-.25, .8, .28, .24, .04, .2, '#222'); B(-.25, 1.03, .24, .56, .36, .05, '#1c1d1d'); L(-.25, 1.03, .269, .5, .3, .004, r() < .4 ? '#3d6f74' : '#0b1011'); B(-.25, .78, .56, .42, .025, .15, '#2b2b2a');
        B(-.2 + r.range(-.2, .2), .46, 1.1, .44, .06, .42, '#3a3432'); B(-.2, .23, 1.1, .06, .42, .06, '#222'); C(0, .42, 1.7, .78, .8); spot(.35, .78, .5); spot(.62, .78, .4); if (r() < .55) use('search', .6, .4, .8); break;
      case 'shelf': for (const u of [-.95, .95]) for (const d of [.06, .46]) B(u, 1, d, .05, 2, .05, '#565a58'); for (const y of [.15, .7, 1.25, 1.85]) { B(0, y, .26, 1.92, .04, .44, '#6c706d'); for (let u = -.8; u < .75; u += r.range(.25, .5)) if (r() < .7 && !(y === .7 && u > .2)) { const h = r.range(.15, .38); B(u, y + h / 2 + .02, .26, r.range(.16, .3), h, r.range(.2, .36), r.pick(['#8f7350', '#6d6b62', '#4f5a5c', '#7d3a31', '#a39b86'])); } } if (room && room.zone === VAULT && room.type === 'store') { const q = makeRng(s.i * 71 + s.j * 13 + 5); for (const y of [.15, .7, 1.25, 1.85]) for (let u = -.88; u < .88;) { const w = .025 + q() * .035, h = .19 + q() * .1; if (q() < .86 && !(y === .7 && u > .2)) B(u + w / 2, y + h / 2 + .02, .4, w * .92, h, .17, ['#4a1c16', '#22303a', '#5b5038', '#2c3a2c', '#8a7f66', '#1d1b1a'][Math.floor(q() * 6)]); u += w; } } C(0, .26, 1.96, .46, 2); spot(.55, .73, .3); break;
      case 'locker': { const u = 0, c = r.pick(['#5a6b6a', '#6b5a50', '#666a66']); B(u, 1.02, .34, .92, 2.04, .66, c); B(u, 1.05, .675, .84, 1.9, .012, '#7f8986'); B(u, 1.05, .684, .012, 1.9, .01, '#161616'); for (let q = 0; q < 6; q++) for (const s2 of [-.21, .21]) B(u + s2, 1.55 + q * .06, .684, .26, .018, .008, '#0c0c0c'); B(.06, 1.05, .7, .03, .18, .04, '#c9c5b6'); C(0, .34, .92, .66, 2); const [x, z] = P(0, .76), [fx, fz] = P(0, 1.15); this.hides.push({ x, z, fx, fz, yaw: Math.atan2(-nx, -nz) }); break; }
      case 'cabinet': for (const u of [-.55, 0, .55]) { const h = 1.32; B(u, h / 2, .3, .5, h, .56, '#747a75'); for (let q = 0; q < 4; q++) { B(u, .18 + q * .32, .585, .44, .28, .015, '#8b918b'); B(u, .24 + q * .32, .6, .14, .025, .02, '#222'); } } C(0, .3, 1.62, .58, 1.32); spot(.5, 1.34, .3); use('search', 0, .8, .6); break;
      case 'rack': B(0, 1.05, .45, 1.7, 2.1, .86, '#1f2223'); for (const u of [-.43, .43]) for (let q = 0; q < 9; q++) { B(u, .22 + q * .21, .885, .72, .17, .01, '#33383a'); if (r() < .75) for (let v = 0; v < 4; v++) L(u - .3 + v * .05, .22 + q * .21, .895, .018, .018, .006, r() < .3 ? '#d5402e' : '#bfe4dd'); } if (r() < .6) plane(.4, 2.2, .7, .2, .24, Tex.text([['乖乖', 48, 60, 14]], 128, 150, '#2f7a35', '#f3e9c0')); C(0, .45, 1.7, .86, 2.1); break;
      case 'bed': B(0, .42, .5, 2.05, .08, .9, '#8f9490'); B(0, .53, .5, 1.95, .14, .84, '#b7b2a2'); B(-.72, .64, .5, .42, .1, .6, '#d2cdbd'); if (r() < .5) B(.3, .605, .5, .7, .02, .7, '#4a0d0b'); for (const u of [-.95, .95]) for (const d of [.12, .88]) B(u, .2, d, .05, .4, .05, '#444'); B(-1, .75, .5, .04, .7, .9, '#8f9490'); C(0, .5, 2.1, .92, .7); spot(.7, .62, .6); break;
      case 'crates': B(-.45, .4, .5, .8, .8, .8, '#7f6a48'); B(-.45, .4, .905, .8, .1, .02, '#5d4c32'); B(-.45, .74, .905, .8, .1, .02, '#5d4c32'); B(.45, .3, .45, .7, .6, .7, '#6a5a41'); if (r() < .6) { B(-.5, 1.1, .45, .6, .6, .6, '#75623f'); C(-.45, .5, .8, .8, 1.6); } else C(-.45, .5, .8, .8, .8); C(.45, .45, .7, .7, .6); spot(.45, .62, .45); break;
      case 'barrels': for (const [u, d] of [[-.4, .36], [.35, .4], [0, .95]]) { const c = r.pick(['#8c3127', '#5d6462', '#77694a']); cyl(u, .45, d, .3, .9, c); cyl(u, .3, d, .315, .04, '#333'); cyl(u, .62, d, .315, .04, '#333'); C(u, d, .56, .56, .9); } break;
      case 'barrel': cyl(0, .45, .36, .3, .9, '#6a6257'); cyl(0, .3, .36, .315, .04, '#333'); cyl(0, .62, .36, .315, .04, '#333'); C(0, .36, .56, .56, .9); break;
      case 'bench': B(0, .44, .25, 1.6, .06, .4, '#8a3b34'); for (const u of [-.7, .7]) B(u, .2, .25, .06, .42, .36, '#333'); C(0, .25, 1.6, .4, .47); break;
      case 'sink': B(0, .45, .3, 1.4, .9, .56, '#a9ada6'); B(0, .91, .3, 1.44, .04, .6, '#c9ccc4'); B(0, .935, .32, .55, .012, .36, '#3a3d3b'); B(0, 1.05, .1, .04, .26, .04, '#888'); B(0, 1.17, .18, .04, .03, .2, '#888'); B(0, 1.65, .03, .8, .7, .03, '#4f5a59'); C(0, .3, 1.44, .6, .95); spot(.5, .95, .35); break;
      case 'board': B(0, 1.5, .03, 1.7, 1, .03, '#d6d4ca'); B(0, 1.5, .02, 1.78, 1.08, .02, '#3b3b39'); for (let q = 0; q < 9; q++) B(r.range(-.6, .6), 1.15 + r() * .7, .05, r.range(.08, .3), r.range(.05, .22), .006, r.pick(['#5b5a55', '#8f2d24', '#a8a38f'])); break;
      case 'pipes': for (const [u, a] of [[-.4, .09], [-.12, .06], [.2, .12]]) { cyl(u, H / 2, .18, a, H, r.pick(['#6d3a30', '#6f7571', '#514f4a']), 10); for (const y of [.5, 1.6, 2.5]) cyl(u, y, .18, a + .03, .06, '#2c2c2b', 10); } C(0, .15, 1, .3, 2.5); break;
      case 'monitors': B(0, .74, .42, 1.8, .05, .78, '#3d3f3f'); B(0, .36, .3, 1.7, .72, .4, '#2c2e2e'); for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { B((a - 1) * .58, 1.12 + b * .42, .2, .54, .38, .1, '#151616'); L((a - 1) * .58, 1.12 + b * .42, .253, .48, .32, .004, r() < .5 ? '#51686a' : '#1b2628'); } C(0, .42, 1.8, .78, 1.9); spot(.5, .78, .55); break;
      case 'tank': { cyl(0, .2, .6, .5, .4, '#3c4140', 20); cyl(0, 2.2, .6, .5, .3, '#3c4140', 20); const [x, z] = P(0, .6), m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.66, 20), new THREE.MeshStandardMaterial({ color: lin('#7fb6b0'), emissive: lin('#2d5b58'), emissiveIntensity: .55, transparent: true, opacity: .45, roughness: .1, depthWrite: false })); m.position.set(x, 1.22, z); this.zoneGroups[k].add(m); this.props[k].later(new THREE.IcosahedronGeometry(.17, 1), new THREE.Matrix4().makeTranslation(x, 1.5, z), '#3b3a34'); this.props[k].later(new THREE.CylinderGeometry(.1, .03, .6, 7), new THREE.Matrix4().makeTranslation(x, 1.15, z), '#3b3a34'); C(0, .6, .9, .9, 2.4); break; }
    }
  }
  // 教室裡趴著的學生。未開放區域才有人坐
  pupils(k, G) {
    const L = this.seats[k], u = { value: new THREE.Color(.02, .021, .02) }; this.pupilM = []; HB.low = true;
    ['pupa', 'pupb'].forEach((n, v) => {
      const own = L.filter((q, i) => i % 2 === v); if (!own.length) return; const h = LOOKS[n](u); h.root.position.y = .5 - h.P.hip[1] * h.root.scale.y; h.root.rotation.y = Math.PI; h.B.spine.rotation.x = .1; h.B.neck.rotation.x = .22;
      for (const { a, f, s } of h.legs) { a.rotation.set(-1.5, 0, s * .05); f.rotation.x = 1.5; } for (const { a, f, s } of h.arms) { a.rotation.set(-.62, 0, -s * .06); f.rotation.set(-.82, 0, -s * .3); }
      for (const [g, m, c] of bakeLook(h)) { const q = new THREE.InstancedMesh(g, m, own.length); q.castShadow = c; q.frustumCulled = false; q.own = own; G.add(q); this.pupilM.push(q); }
    }); HB.low = false; for (const q of L) q.a = 0; this.turnPupils(null);
  }
  turnPupils(p) { if (!this.pupilM) return; for (const q of this.seats[FORB]) q.a = p ? Math.atan2(-(p.x - q.x), -(p.z - q.z)) : 0; this.placePupils(); }
  // 只畫玩家附近看得到的學生，其餘不送進顯示卡
  placePupils(x = this.pupX, z = this.pupZ) { if (!this.pupilM) return; this.pupX = x; this.pupZ = z; for (const m of this.pupilM) { let n = 0; for (const q of m.own) if (x == null || (q.x - x) ** 2 + (q.z - z) ** 2 < 420) m.setMatrixAt(n++, mx(q.x, 0, q.z, 0, q.a, 0)); m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } }
  center(type, i, j, room) {
    if (type === 'class') { const k = zoneOf(j), x = (i + .5) * T, z = (j + .5) * T; this.block[j * W + i] = 1; for (const a of [-.72, .72]) for (const b of [-.75, .65]) { const X = x + a, Z = z + b; this.box(k, X, .7, Z - .42, .62, .035, .42, '#7d6338'); this.box(k, X, .6, Z - .42, .56, .13, .36, '#55584f'); this.box(k, X, .44, Z + .06, .38, .03, .36, '#7d6338'); this.box(k, X, .72, Z + .23, .38, .26, .03, '#7d6338'); for (const u of [-.27, .27]) for (const v of [-.58, -.26]) this.box(k, X + u, .33, Z + v, .025, .66, .025, '#3c3f3b'); for (const u of [-.16, .16]) for (const v of [-.08, .2]) this.box(k, X + u, .22, Z + v, .022, .44, .022, '#3c3f3b'); if (k === FORB) (this.seats[k] = this.seats[k] || []).push({ x: X, z: Z }); } this.addBox(x - 1.08, z - 1.35, x + 1.08, z + .95, 1.2); return; }
    const r = this.rng, k = zoneOf(j), x = (i + .5) * T, z = (j + .5) * T, B = (a, y, b, w, h, d, c, g) => this.box(k, x + a, y, z + b, w, h, d, c, g); this.block[j * W + i] = 1;
    const cyl = (a, y, b, rad, h, c, rot) => { const m = new THREE.Matrix4(); if (rot) m.makeRotationZ(Math.PI / 2); m.setPosition(x + a, y, z + b); this.props[k].later(new THREE.CylinderGeometry(rad, rad, h, 18), m, c); };
    if (type === 'table') { B(0, .9, 0, 1.9, .06, 1, '#aeb2ab'); B(-.7, .44, 0, .4, .86, .9, '#5b615e'); B(.7, .44, 0, .4, .86, .9, '#5b615e'); B(-.4, 1.05, .1, .2, .24, .2, '#33403f'); cyl(.2, 1.02, -.2, .06, .2, '#8fb0ab'); cyl(.36, 1, -.1, .05, .15, '#a05a42'); this.addBox(x - .95, z - .5, x + .95, z + .5, .95); room.spots.push({ x: x + .6, y: .95, z: z + .2 }); }
    if (type === 'racks') { B(0, 1.05, 0, 1.9, 2.1, .9, '#1f2223'); for (const s of [-1, 1]) for (let q = 0; q < 9; q++) for (const a of [-.48, .48]) { B(a, .22 + q * .21, s * .455, .8, .17, .01, '#33383a'); for (let v = 0; v < 4; v++) if (r() < .7) this.glow[k].later(new THREE.BoxGeometry(.018, .018, .006), new THREE.Matrix4().makeTranslation(x + a - .3 + v * .05, .22 + q * .21, z + s * .465), r() < .3 ? '#d5402e' : '#bfe4dd', { s: [0, 0, 0], f: [0, 0, 0], e: 0 }); } this.addBox(x - .95, z - .45, x + .95, z + .45, 2.1); }
    if (type === 'cage') { B(0, .06, 0, 2, .12, 2, '#4a4b48'); B(0, 2.6, 0, 2, .12, 2, '#4a4b48'); for (const a of [-.95, .95]) for (const b of [-.95, .95]) B(a, 1.35, b, .1, 2.5, .1, '#3a3b39'); for (let q = -4; q <= 4; q++) { if (q < 1 || q > 3) B(q * .2, 1.35, -.95, .03, 2.5, .03, '#5a5b57'); B(q * .2, 1.35, .95, .03, 2.5, .03, '#5a5b57'); B(-.95, 1.35, q * .2, .03, 2.5, .03, '#5a5b57'); B(.95, 1.35, q * .2, .03, 2.5, .03, '#5a5b57'); } for (let q = 0; q < 7; q++) { this.props[k].later(new THREE.SphereGeometry(r.range(.06, .17), 8, 5), new THREE.Matrix4().makeScale(1, .3, 1).setPosition(x + r.range(-.6, .6), .13, z + r.range(-.6, .6)), '#cfc3a4'); } this.addBox(x - 1, z - 1, x + 1, z + 1, .5); }
    if (type === 'refine') {
      B(0, .1, 0, 2.2, .2, 1.4, '#2f2a24'); for (const s of [-1, 1]) { B(s * .82, 1.05, 0, .55, 1.7, 1, '#6e4a28'); B(s * .82, 1.05, .51, .4, 1.1, .03, '#120d0a'); this.glow[k].later(new THREE.BoxGeometry(.3, .02, .01), M4(x + s * .82, 1.65, z + .53), s < 0 ? '#c9803a' : '#7fae9f', { s: [0, 0, 0], f: [0, 0, 0], e: 0 }); } B(0, .8, 0, 1.1, 1.2, .8, '#3f3a34'); for (const [a, y, R] of [[-.2, 1.7, .34], [.25, 1.95, .24], [.02, 1.35, .2]]) { this.props[k].later(new THREE.TorusGeometry(R, .05, 8, 22), M4(x + a, y, z + .42), '#94703a'); for (let q = 0; q < 12; q++) B(a + Math.cos(q * .524) * (R + .05), y + Math.sin(q * .524) * (R + .05), .42, .06, .06, .08, '#94703a'); } cyl(0, 2.4, -.2, .12, 1, '#5b4a38'); this.addBox(x - 1.1, z - .7, x + 1.1, z + .7, 2); this.uses.push({ kind: 'refine', x, y: 1.1, z: z + .6, zone: k }, { kind: 'refine', x, y: 1.1, z: z - .6, zone: k });
    }
    if (type === 'gen') {
      B(0, .12, 0, 2, .24, 1.2, '#2b2c2b'); cyl(-.25, .75, 0, .5, 1.1, '#8c3127', true); cyl(-.85, .75, 0, .35, .15, '#333', true); for (let q = 0; q < 5; q++) cyl(-.65 + q * .2, .75, 0, .53, .04, '#4a1d18', true); B(.68, .75, 0, .5, 1, .9, '#575c59'); cyl(-.3, 1.9, -.3, .08, 1.9, '#4a4a47'); this.addBox(x - 1, z - .6, x + 1, z + .6, 1.3);
      const lever = new THREE.Group(), uB = { value: new THREE.Color(.05, .03, .03) }, rod = new THREE.Mesh(new THREE.BoxGeometry(.05, .34, .05), liveMat({ color: lin('#c9c5b6') }, uB)), knob = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshStandardMaterial({ color: lin('#b8322a'), emissive: lin('#6a120c') })); rod.position.y = .17; knob.position.y = .36; lever.add(rod, knob); lever.position.set(x + .95, .95, z); lever.rotation.z = -.9; this.zoneGroups[k].add(lever);
      const lamp = new THREE.MeshBasicMaterial({ color: 0xff2211 }), lm = new THREE.Mesh(new THREE.BoxGeometry(.18, .08, .5), lamp); lm.position.set(x + .68, 1.29, z); this.zoneGroups[k].add(lm);
      this.gens.push({ x: x + .95, z, y: 1, lever, lamp, on: false, p: 0, uB, room });
    }
  }
}
