// 第七版的互動物件：每一區兩種。build 是造型，label 是提示，use 是效果
'use strict';
const only = (used, zh, en) => used ? null : tr(zh, en);
// 讓符合條件的怪物愣住，回傳數量
const freezeMobs = (g, t, f) => { let n = 0; for (const m of g.mobs) if (!m.folk && !m.asleep && f(m)) { m.stun = Math.max(m.stun, t); n++; } return n; };
const EXTRA_AT = [['trophy', 'suggest'], ['shower', 'jars'], ['uv', 'incuctl'], ['gramo', 'bookcart'], ['fieldtel', 'footlocker'], ['buoy', 'pipebang'], ['flag', 'basin'], ['rollcall', 'schoolbag']];
const EXTRA = {
  /* 教學大樓 */
  trophy: {
    build({ B, L, C, use, plane, r, geo }) { B(0, .4, .24, 1.7, .8, .46, '#4a3524'); B(0, 2.16, .24, 1.76, .24, .5, '#4a3524'); for (const u of [-.83, .83]) B(u, 1.44, .24, .05, 1.24, .46, '#4a3524'); B(0, 1.44, .02, 1.66, 1.24, .03, '#2a2018'); B(0, 1.42, .24, 1.6, .02, .4, '#6b5a45'); for (let q = 0; q < 8; q++) { const u = -.62 + (q % 4) * .41, y = q < 4 ? .82 : 1.44, h = .2 + r() * .14, c = r.pick(['#a8842c', '#9a9a92', '#8a5a2a']); B(u, y + .03, .25, .13, .06, .13, '#1d1712'); geo(new THREE.CylinderGeometry(.018, .03, h * .5, 10), u, y + .06 + h * .25, .25, c); geo(new THREE.SphereGeometry(.07, 14, 9, 0, 7, 1.5, 1.7), u, y + .13 + h * .7, .25, c); for (const s of [-1, 1]) geo(new THREE.TorusGeometry(.034, .007, 6, 14), u + s * .075, y + .1 + h * .6, .25, c); } plane(0, 2.16, .495, .9, .16, Tex.text([[tr('榮　譽　櫃', 'TROPHIES'), 52, 42, tr(1, 0) ? 96 : 120]], 480, 84, '#5b1712', '#d8c27a')); C(0, .24, 1.7, .48, 2.1); use('trophy', 0, 1.3, .5); },
    label: (g, u, d) => only(d, '打開榮譽櫃', 'Open the trophy case'),
    use(g, u, done) { done(); Sound.glass(u); g.noise(u.x, u.z, 16); g.gain('baton'); g.say(tr('玻璃掉了一地，聲音很大。你拿到一根接力棒，上面刻著：後棟班，大隊接力，第一名。', 'The glass shatters loudly. You take a relay baton. Engraved on it: Rear Building Class, relay race, first place.'), 6); }
  },
  suggest: {
    build({ B, use, plane }) { B(0, 1.35, .1, .42, .5, .2, '#6b2f1e'); B(0, 1.62, .11, .46, .05, .24, '#4a2016'); B(0, 1.5, .205, .26, .02, .012, '#0c0806'); B(.13, 1.2, .21, .05, .06, .03, '#b59a4a'); plane(0, 1.36, .206, .32, .12, Tex.text([[tr('意見箱', 'SUGGESTIONS'), tr(1, 0) ? 50 : 28, 34, 14]], 190, 68, '#d9d2bb', '#5b1712')); use('suggest', 0, 1.4, .25); },
    label: () => tr('從意見箱抽一張紙', 'Pull a slip from the suggestion box'),
    use(g, u) { Sound.paper(); const n = u.n = (u.n || 0) + 1; g.say(n === 1 ? tr('「', '"') + g.hint(1) + tr('」字跡是你的。', '" The handwriting is yours.') : pick([tr('「建議晚上不要再點名了。我們都在。」', '"Suggestion: please stop calling the roll at night. We are all here."'), tr('「廁所沒有衛生紙。拜託不要再問我要什麼顏色。」', '"There is no paper in the restroom. Please stop asking me what colour I want."'), tr('「人體模型又換位置了。值日生說不是他搬的。」', '"The anatomy model has moved again. The student on duty says it was not him."'), tr('「合作社的麥芽糖漲價了。戴口罩的大姊姊很生氣。」', '"The school store raised the price of malt candy. The lady in the mask is very upset."')]), 6); }
  },
  /* 標本庫 */
  shower: {
    build({ B, cyl, use, plane, geo }) { cyl(0, H / 2 + .3, .12, .03, H - .6, '#2f6a4a'); B(0, 2.36, .34, .05, .05, .5, '#2f6a4a'); geo(new THREE.CylinderGeometry(.05, .15, .09, 18), 0, 2.3, .56, '#c9a227'); B(.24, 1.75, .34, .012, 1.1, .012, '#8d9090'); geo(new THREE.TorusGeometry(.07, .01, 8, 20), .24, 1.16, .34, '#c9a227'); B(0, 1.05, .16, .4, .05, .3, '#2f6a4a'); geo(new THREE.SphereGeometry(.16, 18, 8, 0, 7, 1.57, 1.57), 0, 1.13, .28, '#c9ccc4'); plane(-.5, 1.8, .04, .62, .3, Tex.text([[tr('緊急沖淋', 'SAFETY SHOWER'), tr(1, 0) ? 62 : 32, 66, 20]], 280, 132, '#1f6b46', '#dfe8d8')); use('shower', .1, 1.3, .35); },
    label: () => tr('拉下緊急沖淋', 'Pull the safety shower'),
    use(g, u) { if ((u.cd || 0) > g.time) { g.say(tr('只剩幾滴水。等水塔補水。', 'Only a few drops. The tank needs time to refill.'), 3); return; } u.cd = g.time + 60; Sound.splash(u); g.noise(u.x, u.z, 9); g.p.stam = 1; g.p.tired = false; g.fx.calm = 45; g.fx.crash = 0; g.say(tr('冷水從頭淋下來。你的心跳慢下來了，四十五秒內聽不到。', 'Cold water hits you. Your heartbeat slows. For forty-five seconds nothing can hear it.'), 5); }
  },
  jars: {
    build({ B, cyl, L, C, use, geo, r }) { for (const u of [-.85, .85]) for (const d of [.06, .4]) B(u, .95, d, .045, 1.9, .045, '#4b4643'); for (const y of [.5, 1.08, 1.66]) B(0, y, .23, 1.74, .03, .38, '#6b655c'); for (let q = 0; q < 10; q++) { const u = -.64 + (q % 5) * .32, y = q < 5 ? 1.095 : .515, h = .27 + r() * .12; cyl(u, y + h / 2, .24, .1, h, r.pick(['#7a7f58', '#8a7a48', '#5f7a6a', '#7a5f48']), 18); cyl(u, y + h + .02, .24, .105, .035, '#1c1a18', 18); geo(new THREE.SphereGeometry(.034, 16, 12), u, y + h * .5, .318, '#b9b196'); geo(new THREE.CylinderGeometry(.014, .014, .004, 14), u, y + h * .5, .351, '#3a2a14', 1.57); geo(new THREE.CylinderGeometry(.006, .006, .005, 10), u, y + h * .5, .353, '#050505', 1.57); B(u, y + .05, .343, .07, .04, .004, '#c9c2a8'); } C(0, .23, 1.8, .46, 1.9); use('jars', 0, 1.3, .4); },
    label: () => tr('敲一下標本罐', 'Tap a specimen jar'),
    use(g, u) { Sound.tone({ f: 1900, d: .3, v: .14, src: u }); g.noise(u.x, u.z, 6); const R = Math.random(); if (R < .4) { g.fx.xray = Math.max(g.fx.xray, 9); g.say(tr('罐子裡的眼睛一起轉過去，看著牠們在的方向。打開地圖。', 'Every eye in the jars turns to look at where they are. Open the map.'), 5); } else if (R < .75) g.say(tr('標籤：第七號，指名要給今年的研究生。罐子是空的。', 'Label: Number 7, reserved for this year\'s researcher. The jar is empty.'), 5); else { Sound.sting(); g.shake = .4; g.noise(u.x, u.z, 14); g.say(tr('裡面的東西也敲了一下。', 'Something inside taps back.'), 4); } }
  },
  /* 培育區 */
  uv: {
    build({ B, L, use, plane }) { B(0, 1.4, .07, .4, .56, .12, '#7d857f'); B(0, 1.36, .15, .09, .22, .05, '#a3281c'); L(0, 2.3, .08, 1.3, .05, .05, '#8468d8'); B(0, 2.36, .06, 1.4, .05, .1, '#3a403d'); plane(0, 1.8, .05, .62, .16, Tex.text([[tr('紫外線殺菌燈', 'UV STERILISER'), tr(1, 0) ? 44 : 36, 36, 16]], 300, 76, '#4a3a7a', '#e4dfd2')); use('uv', 0, 1.4, .2); },
    label: (g, u, d) => only(d, '打開紫外線殺菌燈', 'Turn on the UV steriliser'),
    use(g, u, done) { done(); Sound.buzz(u); Sound.siren(u); g.noise(u.x, u.z, 8); const n = freezeMobs(g, 14, m => !SPIRIT.includes(m.name)); g.say(tr(`整區亮起紫光。${n ? '那些從培養槽爬出來的東西縮成一團，十四秒動不了。' : '什麼都沒發生。'}對鬼沒有用。`, `Violet light floods the wing. ${n ? 'The things that crawled out of the tanks curl up and cannot move for fourteen seconds.' : 'Nothing happens.'} It does nothing to ghosts.`), 6); }
  },
  incuctl: {
    build({ B, L, C, use, r }) { B(0, .45, .3, 1.1, .9, .5, '#5f6b64'); B(0, .96, .34, 1.14, .1, .56, '#79857d'); for (let q = 0; q < 12; q++) L(-.42 + (q % 6) * .17, 1.02, .22 + Math.floor(q / 6) * .14, .06, .02, .05, r.pick(['#d5402e', '#7fdf9f', '#c9a23a', '#2a3a34'])); B(0, 1.3, .1, .9, .5, .12, '#22282a'); L(0, 1.3, .165, .8, .4, .004, '#0c2a1e'); for (let q = 0; q < 6; q++) { const w = .1 + r() * .24; L(-.36 + w / 2, 1.45 - q * .055, .168, w, .014, .002, q === 3 ? '#a8402c' : '#3f9a70'); const v = .05 + r() * .22; B(.09 + q * .05, 1.14 + v / 2, .168, .03, v, .003, '#3f9a70'); } C(0, .3, 1.14, .56, 1.1); use('incuctl', 0, 1.1, .5); },
    label: (g, u, d) => only(d, '打開最遠的培養槽', 'Open the farthest tank'),
    use(g, u, done) { done(); Sound.machine(u); const q = g.farRoom(u); g.later(1.5, () => { Sound.drain && Sound.drain(q); g.lure(q.x, q.z, 90); }); g.say(tr(`${q.label} 的培養槽排水了，警報一直響。牠們都往那邊去了。`, `The tank in ${q.label} is draining and its alarm will not stop. They are all heading there.`), 5); }
  },
  /* 禁物庫 */
  gramo: {
    build({ B, C, use, geo, cyl }) { B(0, .38, .32, .8, .76, .5, '#4a2f1c'); B(0, .84, .32, .46, .16, .42, '#6a4020'); cyl(0, .935, .32, .17, .02, '#0c0c0c', 28); cyl(0, .95, .32, .05, .012, '#8e2018', 16); for (const [s, c] of [[1, '#a8842c'], [.97, '#5a3a14']]) { const g = new THREE.LatheGeometry([[.022, 0], [.03, .1], [.05, .2], [.1, .31], [.18, .39], [.29, .44], [.31, .435]].map(([x, y]) => new THREE.Vector2(x * s, y)), 32); if (s < 1) { const I = g.index.array; for (let q = 0; q < I.length; q += 3) { const t = I[q]; I[q] = I[q + 1]; I[q + 1] = t; } const N = g.attributes.normal; for (let q = 0; q < N.count * 3; q++) N.array[q] *= -1; } geo(g, .06, 1.24, .2, c, .95, 0, 0); } geo(new THREE.CylinderGeometry(.018, .022, .36, 12), .06, 1.09, .17, '#a8842c', .16); geo(new THREE.CylinderGeometry(.01, .01, .24, 8), .02, .99, .26, '#a7a9a4', 1.3); C(0, .32, .82, .52, 1.2); use('gramo', 0, 1, .5); },
    label: (g, u, d) => only(d, '放那張沒有標籤的唱片', 'Play the record with no label'),
    use(g, u, done) { done(); [523, 587, 659, 587, 523, 440, 523, 392].forEach((f, i) => Sound.tone({ f, d: .9, v: .1, type: 'triangle', delay: i * .75, src: u, vib: 5 })); g.noise(u.x, u.z, 12); const n = freezeMobs(g, 13, m => SPIRIT.includes(m.name) && m.distTo(u) < 40); g.say(n ? tr('是一首被禁的老歌。所有的鬼都停下來聽，十三秒。', 'A banned old song. Every ghost stops to listen, for thirteen seconds.') : tr('是一首被禁的老歌。沒有人在聽。', 'A banned old song. No one is listening.'), 6); }
  },
  bookcart: {
    build({ B, C, use, r, cyl }) { for (const y of [.25, .68, 1.1]) B(0, y, .3, 1.1, .03, .46, '#5b5f62'); for (const u of [-.54, .54]) for (const d of [.1, .5]) B(u, .66, d, .035, 1.2, .035, '#3d4144'); for (const u of [-.48, .48]) for (const d of [.12, .48]) cyl(u, .05, d, .045, .05, '#161616'); for (const y of [.27, .7, 1.12]) for (let u = -.5; u < .44;) { const w = .025 + r() * .035, h = .2 + r() * .1; if (r() < .9) B(u + w / 2, y + h / 2, .3, w * .92, h, .2, r.pick(['#4a1c16', '#22303a', '#5b5038', '#2c3a2c', '#8a7f66'])); u += w; } C(0, .3, 1.14, .5, 1.3); use('bookcart', 0, 1.2, .45); },
    label: () => tr('翻開一本禁書', 'Open a banned book'),
    use(g, u) { Sound.paper(); const n = u.n || 0, L = [tr('詩集，夾著一張字條：「如果有一天要點我的名，請用我自己取的那個名字。」', 'Poems. A slip inside: "If the day comes that you call my name, use the one I chose for myself."'), tr('地方志。寫到日治以前的那幾頁，全部被割走了。', 'A local history. Every page from before the Japanese years has been cut out.'), tr('音樂課本。有一首歌被墨塗掉，旁邊用鉛筆寫著：老師說可以小聲唱。', 'A music textbook. One song is inked out. In pencil beside it: Teacher says we may sing it quietly.'), tr('小說。最後一頁多了一段，寫的是你現在站在這裡。', 'A novel. Someone has added a paragraph to the last page. It describes you, standing here.')]; g.say(L[n % 4], 7); u.n = n + 1; if (n === 3 && !g.used.has(u.id)) { g.used.add(u.id); g.later(.5, () => g.gain('amulet')); } }
  },
  /* 坑道 */
  fieldtel: {
    build({ B, cyl, use, geo }) { B(0, 1.35, .12, .36, .5, .2, '#4a4a2c'); B(0, 1.63, .13, .4, .05, .26, '#3a3a22'); geo(new THREE.CylinderGeometry(.012, .012, .16, 8), .26, 1.35, .12, '#8d9090', 0, 0, 1.57); B(.34, 1.41, .12, .02, .14, .02, '#8d9090'); geo(new THREE.CylinderGeometry(.026, .026, .24, 12), 0, 1.72, .15, '#141414', 0, 0, 1.57); for (const s of [-1, 1]) geo(new THREE.CylinderGeometry(.045, .035, .05, 14), s * .12, 1.7, .17, '#141414'); cyl(0, 2.3, .1, .008, 1.2, '#1a1612', 5); use('fieldtel', 0, 1.4, .25); },
    label: g => tr('搖軍用電話', 'Crank the field telephone'),
    use(g, u) { if ((u.cd || 0) > g.time) { g.say(tr('線路忙。話筒裡有很多人的呼吸聲。', 'The line is busy. You can hear many people breathing.'), 3); return; } Sound.dial(u); const a = g.world.word, o = [a, WRONG, WRONG + 1].sort(() => Math.random() - .5); g.ask(tr('「安全士官。口令？」', '"Duty sergeant. Password?"'), o.map(i => [tr(...WORDS[i]), i === a ? 1 : 0]).concat([[tr('掛斷', 'Hang up'), 2]]), 9, v => { u.cd = g.time + 70; const m = g.mobs.find(m => m.name === 'troop'); if (v === 1) { if (m) { m.mad = false; m.cool = 90; m.spawnFar(20); } Sound.boots(u); g.say(tr('「口令正確。全班回哨位。」九十秒內，那班兵不會來找你。', '"Correct. Squad, back to your post." For ninety seconds they will leave you alone.'), 6); } else if (v !== 2) { if (m) { m.cool = 0; m.goal = { x: g.p.x, z: g.p.z }; m.waitT = 0; } Sound.siren(u); g.noise(u.x, u.z, 30); g.say(tr('「抓起來。」坑道深處，皮靴聲一起轉了向。', '"Arrest them." Deep in the tunnel, the boots all turn at once.'), 5); } }); }
  },
  footlocker: {
    build({ B, C, use }) { B(0, .26, .34, 1.1, .5, .56, '#4a4a2c'); B(0, .54, .34, 1.14, .08, .6, '#3d3d24'); for (const u of [-.38, .38]) { B(u, .28, .625, .06, .52, .02, '#23231a'); B(u, .46, .64, .07, .08, .03, '#8d8a6a'); } B(0, .34, .625, .3, .1, .01, '#a9a27a'); C(0, .34, 1.14, .6, .58); use('footlocker', 0, .5, .5); },
    label: (g, u, d) => only(d, '打開彈藥箱', 'Open the ammunition box'),
    use(g, u, done) { done(); Sound.locker(u); g.noise(u.x, u.z, 7); g.gain('cracker', 2); g.gain('glow'); g.say(tr('沒有子彈。有兩串鞭炮、一根螢光棒，和六塊沒有名字的兵籍牌。', 'No bullets. Two strings of firecrackers, a glow stick, and six dog tags with no names on them.'), 6); }
  },
  /* 排水道 */
  buoy: {
    build({ B, use, geo }) { B(0, 1.45, .03, .9, .9, .04, '#5a5a4c'); for (let q = 0; q < 8; q++) geo(new THREE.TorusGeometry(.28, .07, 10, 8, Math.PI / 4 + .01), 0, 1.45, .11, q % 2 ? '#b8b4a4' : '#a8371f', 0, 0, q * Math.PI / 4); B(0, 1.83, .08, .06, .1, .12, '#2c2b22'); use('buoy', 0, 1.45, .2); },
    label: (g, u, d) => only(d, '拿下救生圈', 'Take the lifebuoy'),
    use(g, u, done) { done(); g.gain('buoy'); }
  },
  pipebang: {
    build({ B, cyl, use, geo }) { cyl(-.1, H / 2, .2, .13, H, '#5a4a30', 16); for (const y of [.6, 1.7, 2.4]) cyl(-.1, y, .2, .16, .07, '#3a3222', 16); B(.28, 1.3, .06, .05, .46, .04, '#8d9090'); B(.28, 1.55, .06, .13, .07, .05, '#8d9090'); B(.28, 1.62, .04, .02, .08, .05, '#2a2a22'); use('pipebang', .1, 1.35, .25); },
    label: () => tr('用扳手敲水管', 'Bang the pipe with the wrench'),
    use(g, u) { if ((u.cd || 0) > g.time) { g.say(tr('手還在麻。', 'Your hand is still numb.'), 2); return; } u.cd = g.time + 35; for (let i = 0; i < 4; i++) Sound.tone({ f: 330, f2: 300, d: .7, v: .3, type: 'triangle', delay: i * .35, src: u }); const q = g.farRoom(u); g.lure(q.x, q.z, 80); g.say(tr(`聲音沿著水管傳到 ${q.label}。水裡的東西跟著游過去了。`, `The sound runs along the pipe to ${q.label}. Whatever is in the water follows it.`), 5); }
  },
  /* 舊校園 */
  flag: {
    build({ B, C, cyl, use, geo }) { B(0, .14, .5, .7, .28, .7, '#6d695e'); cyl(0, 3.6, .5, .04, 7, '#9a9d98', 12); geo(new THREE.SphereGeometry(.09, 14, 10), 0, 7.12, .5, '#b59a4a'); cyl(.06, 3.4, .5, .006, 6.6, '#c9c2ae', 5); for (const [c, a, b] of [['#3a6a52', 0, .38], ['#b9b28a', .38, .72], ['#3a6a52', .72, 1.1]]) { const g = new THREE.PlaneGeometry(b - a, .74, 10, 6), A = g.attributes.position; for (let q = 0; q < A.count; q++) { const x = A.getX(q) + (a + b) / 2, y = A.getY(q); A.setXYZ(q, x, y - x * x * .16 + Math.sin(x * 9 + y * 2) * .012, Math.sin(x * 7 + y * 1.5) * .07 * Math.min(1, x * 3)); } g.computeVertexNormals(); const h = g.clone(), I = h.index.array; for (let q = 0; q < I.length; q += 3) { const t = I[q]; I[q] = I[q + 1]; I[q + 1] = t; } h.computeVertexNormals(); geo(g, .07, 2.42, .5, c); geo(h, .07, 2.42, .498, c); } C(0, .5, .7, .7, 1.2); use('flag', 0, 1.2, .6); },
    label: (g, u, d) => only(d, '升旗', 'Raise the school flag'),
    use(g, u, done) { done(); [392, 392, 523, 523, 659, 523, 784].forEach((f, i) => Sound.tone({ f, d: .5, v: .16, type: 'sawtooth', delay: i * .42, src: u })); const n = freezeMobs(g, 11, m => m.name !== 'moth'); g.say(tr('廣播響起升旗曲。「全體，立正。」校園裡的東西全部站直了，十一秒。', 'A bugle plays over the speakers. "All stand to attention." Everything on the campus stands up straight, for eleven seconds.'), 6); g.noise(u.x, u.z, 5); return n; }
  },
  basin: {
    build({ B, C, use, geo, cyl }) { B(0, .72, .32, 2, .12, .56, '#8a867a'); B(0, .36, .3, 1.8, .7, .42, '#75726a'); B(0, 1, .06, 2, .5, .1, '#a7a392'); B(0, .8, .32, 1.86, .06, .42, '#4a4b45'); for (let q = 0; q < 4; q++) { const u = -.72 + q * .48; geo(new THREE.CylinderGeometry(.016, .016, .16, 10), u, 1.08, .17, '#a8a99c', 1.57); cyl(u, 1.03, .25, .014, .09, '#a8a99c', 10); B(u, 1.12, .17, .08, .016, .02, '#8a5a2a'); } B(.45, .87, .4, .1, .035, .06, '#c98f8f'); C(0, .32, 2, .6, 1); use('basin', 0, 1, .4); },
    label: () => tr('洗把臉', 'Wash your face'),
    use(g, u) { Sound.splash(u); g.noise(u.x, u.z, 5); g.p.blink = 1; g.p.stam = Math.min(1, g.p.stam + .5); g.fx.flick = 0; g.fx.crash = 0; g.fx.calm = Math.max(g.fx.calm || 0, 15); g.say(pick([tr('水是冰的，眼睛沒那麼乾了。', 'The water is ice cold. Your eyes feel better.'), tr('你抬起頭，旁邊的水龍頭也開著。剛剛是關的。', 'You look up. The tap beside yours is running too. It was off a moment ago.')]), 4); }
  },
  /* 未開放區域 */
  rollcall: {
    build({ B, use, plane }) { B(0, 1.55, .04, 2, 1.16, .05, '#4a3524'); plane(0, 1.55, .072, 1.88, 1.04, Tex.text([[tr('應到　四十五', 'ENROLLED   45'), 60, 90, 60], [tr('實到　　　　', 'PRESENT'), 60, 190, 60], [tr('缺席　全　班', 'ABSENT   ALL'), 60, 290, 60]], 620, 344, '#1d3226', '#b9b8a4')); B(0, .94, .09, 1.9, .03, .1, '#4a3524'); B(.4, .965, .09, .09, .02, .02, '#d8d4c4'); B(-.5, .975, .09, .16, .05, .06, '#3a3a44'); use('rollcall', 0, 1.4, .2); },
    label: (g, u, d) => only(d, '在黑板寫上「全班到齊」', 'Write "all present" on the blackboard'),
    use(g, u, done) { done(); Sound.paper(); const m = g.mobs.find(m => m.name === 'instructor'); if (m) { m.stun = 26; m.mad = false; } g.say(tr('遠處的哨聲停了。教官站在原地，把那四個字看了很久。大概二十五秒。', 'Far off, the whistle stops. The instructor stands still and reads the words again and again. About twenty-five seconds.'), 7); }
  },
  schoolbag: {
    build({ B, use, r }) { B(0, 1.62, .03, 1.7, .1, .04, '#4a3524'); for (let q = 0; q < 5; q++) { const u = -.68 + q * .34; B(u, 1.6, .08, .02, .03, .08, '#8d8a7a'); if (q !== 2) { B(u, 1.42, .08, .02, .3, .02, '#3a3a2c'); B(u, 1.14, .11, .27, .3, .1, q % 2 ? '#4a5038' : '#54583f'); B(u, 1.2, .165, .27, .18, .015, '#3f452f'); B(u, 1.11, .176, .04, .05, .01, '#a9a27a'); } } use('schoolbag', 0, 1.25, .2); },
    label: (g, u, d) => only(d, '看看沒帶走的書包', 'Look through the bags left behind'),
    use(g, u, done) { done(); Sound.paper(); g.gain('bento'); g.gain('tissue'); g.say(tr('便當還是溫的。書包蓋裡寫著名字，你唸了一遍，走廊裡有人小聲應了：「有。」', 'The lunch box is still warm. A name is written under the flap. You read it aloud, and someone in the hallway answers softly: "Here."'), 7); }
  },
  /* 音樂教室的鋼琴（造型在 world.js） */
  piano: {
    label: (g, u, d) => d ? null : g.inv.sheet ? tr('把樂譜放上譜架', 'Put the sheet music on the stand') : g.mobs.some(m => m.name === 'pianist' && !m.mad) ? null : tr('按一個琴鍵', 'Press a key'),
    use(g, u, done) { if (!g.inv.sheet) { Sound.tone({ f: 262, d: 1.4, v: .2, type: 'triangle', src: u }); g.noise(u.x, u.z, 10); return; } g.inv.sheet--; done(); const m = g.mobs.find(m => m.name === 'pianist'); if (m) m.finale(); else g.gain('amulet'); }
  }
};
World.prototype.extras = function () {
  const old = this.rng, r = this.rng = makeRng(this.seed * 7 + 4242);
  for (let k = 0; k < NZ; k++) {
    const J = zoneTop(k), c = []; for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) { if (this.at(i, j) !== HALL || this.block[j * W + i] || ((i - 1) % 6 === 0 && (j - J) % 6 === 0) || DIRS.some(([a, b]) => this.at(i + a, j + b) === DOOR)) continue; for (const [a, b] of DIRS) if (this.at(i + a, j + b) === WALL && (k !== YARD || (i + a > 0 && i + a < W - 1 && j + b >= J && j + b < J + ZI)) && ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => DIRS.some(([e, f]) => this.wallUse.has(`${i + p},${j + q},${e},${f}`)))) c.push({ i, j, n: [-a, -b] }); }
    const put = []; for (const t of EXTRA_AT[k]) for (let n = 0; n < (['shower', 'pipebang', 'uv', 'basin', 'suggest'].includes(t) ? 2 : 1); n++) { const s = r.shuffle(c).find(s => put.every(q => Math.abs(q.i - s.i) + Math.abs(q.j - s.j) > 6)) || c.find(s => put.every(q => q.i !== s.i || q.j !== s.j)); if (s) { put.push(s); this.piece(t, s, null); } }
  }
  if (this.piano) this.uses.push({ kind: 'piano', x: this.piano.kx, y: .9, z: this.piano.kz, zone: YARD }); this.rng = old;
};
