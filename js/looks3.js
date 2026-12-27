// 造型（三）：第九版，改用雕刻模型的怪物
'use strict';
// 原本用程式捏的帽子、道具沿用：從舊造型裡只取配件
const old = {}; for (const k of Object.keys(LOOKS)) old[k] = LOOKS[k];
Object.assign(LOOKS, {
  hachi(u) { const h = actor('hachi', u); hachiHat(h, u); return actHair(h, u, { len: .95, wet: 1, n: 330, color: '#1a1513', front: .45, frontLen: .8 }); }
});
function hachiHat(h, u) {
  const cl = '#8b877c', hat = sdfPart('hat', (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), w = Math.sin(a * 2 + 1) * .018 * r / .3; return Math.min(S.smax(Math.abs(y - w + r * .05) - .005, r - .31 - S.noise(Math.cos(a) * 3, Math.sin(a) * 3, 0) * .012, .006), S.smax(S.ell(x, y, z, [0, .02, 0], [.108, .105, .12]), -y, .01)) + S.noise(x * 30, y * 30, z * 30) * .001; }, [-.34, -.06, -.34], [.34, .14, .34], .0095, (x, y, z, k) => { k.copy(lin(cl)); if (y > .012 && y < .045 && Math.hypot(x, z) < .14) k.copy(lin('#120e0d')); }, flesh(u, Object.assign({ side: 2 }, clothFM)));
  hat.position.set(0, .115, -.012); hat.rotation.x = .1; h.heads[0].add(hat); return hat;
}
Object.assign(LOOKS, {
  girl(u) { return actHair(actor('girl', u), u, { len: .5, wet: 1, n: 320, front: .5, frontLen: .55, color: '#120e0d' }); },
});
/* 其餘的怪物：沿用舊造型的配件與動作接口，身體換成雕刻模型。
   hair 長髮參數｜face 沿用真人臉（HUM.head）｜wipe 不要舊的頭部配件｜cap 沿用真人短髮 */
const ACTO = {
  senior: { hair: { len: .56, front: .6, frontLen: .75, n: 330, wet: 1, color: '#141012' } }, zombie: {}, listener: {},
  wax: { wipe: 1 }, imp: { wipe: 1, hair: { len: .1, n: 170, color: '#6a1e0e', wet: 1, front: 0 } }, doll: {}, inst: {}, longneck: {}, kuchi: { hair: { len: .66, n: 300, color: '#130f0e', wet: 1 } }, bride: { wipe: 1 }, statue: { face: 1 }, soldier: {}, moth: {},
  landlord: { wipe: 1 }, stitch: { wipe: 1 }, skin: { wipe: 1 }, brood: {}, mimic: {}, upper: { face: 1, cap: 1 }, lost: { face: 1 }, clown: {}, groom: {}, fbride: { hair: { len: .85, n: 300, wet: 1, color: '#110d0c' }, wipe: 1 },
  mourner: { face: 1, wipe: 1 }, raincoat: {}, fish: {}, drowned: { hair: { len: .7, n: 260, wet: 1, color: '#10140f' } }, lintou: { hair: { len: .78, n: 300, wet: 1, front: .3, frontLen: .55, color: '#12100d' } }, lamp: { hair: { len: .34, n: 300, front: .6, frontLen: .35, wet: 1, color: '#0f0d0d' } },
  toilet: { hair: { len: .66, n: 300, front: .3, frontLen: .5, wet: 1, color: '#0b0a0a' } }, runner: {}, pianist: { cap: 1 }, model: {}
};
const human8 = human, humHead8 = humHead, hairCap8 = hairCap, hairMesh8 = hairMesh, strands8 = strands, humLimb8 = humLimb, HEADS = { sunrage: 1, fishh: 1, long0: 'longh' };
human = function (key, u, o) {
  const A = ACTO[key]; if (!A || !ACTP[key]) return human8(key, u, o); const h = actor(key, u); if (A.hair) actHair(h, u, A.hair);
  if (A.face) { const H = Array.isArray(o.head) ? o.head[0] : o.head; const F = humHead8(key + '0', H, u, Object.assign({}, o.fm, { rough: Math.max(.5, (o.fm && o.fm.rough) || .5) })); for (const m of F) m.userData.keep = true; h.heads[0].add(...F); if (HUM.head[key + '0'].h) h.cap = 1; } return h;
};
// 單獨的一顆頭（畫像、人面魚、長頸女）
let oval;
function actHead(k, u) { const h = actor(k, u), G = new THREE.Group(); G.scale.setScalar(1 / h.hs); h.root.position.set(-h.P.head[0], -h.P.head[1] - .03, -h.P.head[2]); G.add(h.root); return G; }
humHead = function (k, H, u, fm) { const q = HEADS[k]; if (q) return [actHead(q === 1 ? k : q, u)]; return /^stitch/.test(k) ? [new THREE.Group()] : humHead8(k, H, u, fm); };
hairCap = function (h, key, u, c, o) { if (h.key && ACTO[key]) { if (ACTO[key].cap) humHair(key + '0', u, h.heads[0]); return null; } return hairCap8(h, key, u, c, o); };
hairMesh = function (k, o, u) { return k === 'sunrage' || k === 'skin' ? new THREE.Group() : hairMesh8(k, o, u); };
humLimb = function (k, u, fm) { return k === 'stitch' ? new THREE.Group() : humLimb8(k, u, fm); };
strands = function (k, o, u, g, sh) { if (/^stitch/.test(k)) return new THREE.Group(); return strands8(k, o, u, g || (oval = oval || new THREE.SphereGeometry(1, 40, 28).scale(.076, .108, .096).translate(0, .034, -.018)), sh); };
for (const k of Object.keys(ACTO)) { const name = k === 'inst' ? 'instructor' : k, f = old[name]; if (!f) continue; LOOKS[name] = u => { const h = f(u), A = ACTO[k]; if (A.wipe) for (const G of h.heads) for (const c of [...G.children]) if (!c.userData.keep) G.remove(c); h.near = NEAR[name] || 1; if (ACTX[name]) ACTX[name](h, u); return h; }; }
const redDim = (o, k) => o.traverse(m => { if (m.isMesh) { m.material = m.material.clone ? m.material : m.material; m.material.color.multiplyScalar(k); } });
// 斷頸：肉、氣管和一截頸椎
function stump(u) { return part(S.get('stump', () => { const fl = lin('#2c0504'), dk = lin('#160202'), bn = lin('#a89878'); return S.mesh((x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); let d = Math.max(r - .052 - Math.sin(a * 5 + y * 40) * .004 - S.noise(x * 40, y * 30, z * 40) * .005, y - .03 - S.noise(x * 34, 3, z * 34) * .012, -.09 - y) * .7; d = S.smax(d, -S.cap(x, y, z, [.004, -.02, .018], [.004, .1, .02], .011, .012), .004); return S.smin(d, S.smin(S.cap(x, y, z, [0, -.05, -.02], [.002, .045, -.022], .015, .012), Math.abs(y - .038) < .02 ? S.ell(x, y, z, [.004, .04, -.024], [.02, .012, .014]) : 1, .004), .004); }, [-.08, -.1, -.08], [.08, .08, .08], .0042, (x, y, z, c) => { const n = S.noise(x * 60, y * 60, z * 60); c.copy(fl).lerp(dk, clamp(n * 2 + (Math.hypot(x, z - .019) < .014 ? 1 : 0), 0, 1)); if (Math.hypot(x, z + .022) < .024 && y > .014) c.copy(bn).multiplyScalar(.7 + n * .5); }); }), flesh(u, { rough: .28, vein: 1, wet: 1, sss: .5 })); }
const headPart = (h, f, ty) => { for (const G of h.heads) for (const m of G.children) if (m.isMesh && m.geometry.type && ty.test(m.geometry.type)) f(m); };
// 突臉時鏡頭要退多遠
const NEAR = { listener: 2.1, moth: 1.9, drowned: 1.6, stitch: 1.3, instructor: 1.25, imp: 1.15, senior: 1.15 };
// 縫起來的眼睛
function sewn(h, u, k = 1) { const m = liveMat({ color: lin('#120807'), roughness: .9 }, u); for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { const q = part(new THREE.CylinderGeometry(.0011, .0011, .02 - Math.abs(i) * .002, 5), m, s * .031 + i * .0052, .0075 - Math.abs(i) * .0008, .0835 - Math.abs(i * .0052 + s * .008) * .35); q.rotation.z = (i % 2 ? .35 : -.3) * k; h.heads[0].add(q); } }
const ACTX = {
  doll(h) { for (const m of [...h.heads[0].children]) if (m.geometry && m.geometry.type === 'BoxGeometry') m.parent.remove(m); else if (m.geometry && m.geometry.type === 'CylinderGeometry') { m.position.z -= .026; m.scale.multiplyScalar(.82); } },
  pianist(h, u) { sewn(h, u); },
  zombie(h) { h.fu.position.set(.03, .02, .086); h.fu.rotation.set(-.05, .1, .05); },
  listener(h) { for (const e of h.ears) e.pv.scale.multiplyScalar(.78); },
  fish(h) { h.B.head.position.z += .11; h.B.head.scale.multiplyScalar(.94); },
  model(h) { const g = h.heart.parent; for (const c of g.children) if (c !== h.heart) c.visible = false; g.position.z += .05; },
  raincoat(h) { for (const m of h.B.head.children) if (m.isMesh && m.material.color && m.geometry.type === 'BufferGeometry') { m.material.color.multiplyScalar(.62); m.scale.set(1, 1, 1); } },
  lost(h) { headPart(h, m => { m.position.y = m.position.y * .95 - .01; m.scale.multiply(new THREE.Vector3(.92, .85, .92)); m.material.color.multiplyScalar(.55); }, /Sphere|Cylinder/); },
  groom(h) { headPart(h, m => { m.position.y -= .004; }, /Sphere/); },
  clown(h) { for (const G of h.heads) for (const q of G.children) if (q.isGroup && Math.abs(q.position.x - .036) < .001) q.position.y -= .03; },
  soldier(h, u) { const s = stump(u); s.position.set(0, .012, -.004); h.B.neck.add(s); },
  instructor(h) { for (const { g } of h.extra) redDim(g, .3); const c = h.heads[0].children[0]; c.position.y -= .004; c.scale.set(1.08, 1.2, 1.12); },
  bride(h) { if (h.veil && h.veil.parent) h.veil.parent.remove(h.veil); h.veil = h.heads.pop(); h.veil.visible = true; }
};
