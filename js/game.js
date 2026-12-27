// 主程式：玩家、流程、感知、畫面
'use strict';
const DIFF = { easy: { name: ['簡單', 'Easy'], speed: .8, blink: 15, gaze: .7 }, normal: { name: ['標準', 'Normal'], speed: 1, blink: 11, gaze: 1 }, hard: { name: ['困難', 'Hard'], speed: 1.14, blink: 8, gaze: 1.45 } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 每一區會用到的造型：進區之前先雕好，遊戲中才不會卡
const WARM = [['wax', 'senior', 'imp', 'portrait', 'landlord', 'toilet', 'zhou'], ['listener', 'doll', 'hachi', 'lost', 'model'], ['stitch', 'skin', 'brood', 'mimic', 'upper', 'jia'], ['zombie', 'longneck', 'clown'], ['soldier', 'girl', 'bride', 'groom', 'fbride', 'mourner', 'huang'], ['drowned', 'fish', 'lin'], ['statue', 'moth', 'kuchi', 'lintou', 'lamp', 'raincoat', 'runner', 'pianist'], ['instructor', 'toilet']];

// 每一區的調色：[亮部色偏, 暗部色偏, 泛光]
const LOOKZ = [[[1, 1, .97], [0, .0027, .0036], .2], [[1.02, 1, .95], [.0036, .0018, 0], .24], [[.96, 1.02, .97], [0, .0045, .0023], .26], [[.96, 1, 1.04], [0, .0018, .0054], .24], [[1.04, .99, .92], [.0045, .0018, 0], .3], [[.96, 1.02, .98], [0, .0036, .0032], .24], [[.97, 1, 1.04], [0, .0023, .0063], .3], [[.99, 1, .92], [.0027, .0027, 0], .26]];
const Game = Object.assign({
  state: 'boot', time: 0, world: null, mobs: [], killer: null, shake: 0, gaze: 0, fade: 0, keys: {}, diff: DIFF.normal, diffId: 'normal', docs: [], lid: 0, stats: { time: 0, deaths: 0 }, fx: {}, inv: {}, used: new Set(), timers: [], air: 1, dex: {}, turn: 0,
  opt: { sens: 1, vol: .8, bright: 1, q: 1, gfx: isTouch ? 1 : 2 },

  /* ── 啟動 ── */
  boot() {
    setLang(lang); try { Object.assign(this.opt, JSON.parse(localStorage.getItem('lab7.opt') || '{}')); } catch (e) { } this.dex = store.get('dex') || {}; try { if (!store.get('dex')) this.dex = JSON.parse(localStorage.getItem('yegui.v3.dex') || '{}'); } catch (e) { }
    let R; try { R = this.R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('load').textContent = tr('這個瀏覽器無法使用 WebGL，請改用新版的 Chrome、Edge、Firefox 或 Safari。', 'This browser cannot use WebGL. Please try a recent Chrome, Edge, Firefox or Safari.'); return; }
    R.outputEncoding = THREE.sRGBEncoding; Gfx.init(R); R.toneMapping = Gfx.ok ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; this.res = Math.min(devicePixelRatio || 1, 1.5);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020202); this.scene.fog = new THREE.FogExp2(0x030303, .045);
    this.cam = new THREE.PerspectiveCamera(72, 1, .04, 60); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam);
    const L = this.torch = new THREE.SpotLight(0xfff1d8, 2.5, 26, .52, .55, 1.4); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.camera.near = .15; L.shadow.camera.far = 22; L.shadow.bias = -.002; L.shadow.normalBias = .02; this.scene.add(L, L.target);
    this.halo = new THREE.PointLight(0xffe9cc, .3, 5.5, 1.6); this.scene.add(this.halo); this.lantern = new THREE.PointLight(0xff7a3a, 0, 9, 1.4); this.scene.add(this.lantern); this.glowL = new THREE.PointLight(0x9dff7a, 0, 9, 1.3); this.scene.add(this.glowL); Gfx.dust(this.scene);
    this.p = { x: 0, z: 0, yaw: 0, pitch: 0, speed: 0, eye: 1.62, stam: 1, batt: 1, blink: 1, light: true, crouch: false, hidden: null, card: 0, step: 0, bob: 0, vx: 0, vz: 0 }; this.freshInv();
    this.lagYaw = 0; this.lagPitch = 0; this.shots = []; this.ui(); this.input(); new ResizeObserver(() => this.resize()).observe($('stage')); this.resize(); this.applyOpt();
    this.state = 'load'; this.show('lang'); const jobs = [() => this.makeWorld(20417), () => this.world.buildZone(0), ...['hachi', 'girl', 'wax', 'instructor'].map(n => () => this.warm([n])), () => Cut.build()]; let i = 0;
    const work = () => { if (i < jobs.length) { jobs[i++](); $('load').textContent = tr('載入中 ', 'Loading ') + Math.round(i / jobs.length * 100) + '%'; setTimeout(work, 16); return; } this.state = 'lang'; $('load').hidden = true; $('langB').hidden = false; }; setTimeout(work, 60);
    let last = performance.now(); const tick = now => { requestAnimationFrame(tick); if (this.manual) return; const dt = Math.min(.05, (now - last) / 1000); last = now; this.autoQ(dt); this.step(dt); this.render(dt); }; requestAnimationFrame(tick);
  },
  freshInv() { this.inv = { coin: 1, candy: 0, cake: 0, slipper: 0, snack: 0, bottle: 0, amulet: 0, red: 0, key: 0, gas: 0, helmet: 0, key5: 0, zongzi: 0, paper: 0, incense: 0, salt: 0, cracker: 0, glow: 0, bento: 0, ext: 0, tissue: 0, heart: 0, baton: 0, sheet: 0, buoy: 0 }; this.hand = null; this.fx = { ward: 0, fog: 0, boost: 0, crash: 0, dry: 0, bright: 0, flick: 0, xray: 0, reveal: 0, calm: 0 }; },
  warm(names) { for (const n of names) { const h = LOOKS[n]({ value: new THREE.Color() }); disposeTree(h.root); if (h.far) disposeTree(h.far); } },
  resize() { const s = $('stage'), w = s.clientWidth || 1, h = s.clientHeight || 1; this.asp = w / h; this.R.setPixelRatio(this.res * this.opt.q); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 82 : 72; if (this.state === 'title') this.cam.setViewOffset(w, h, w > 640 ? -w * .2 : 0, w > 640 ? 0 : h * .16, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); },
  applyOpt() { this.expo(); if (Gfx.level !== this.opt.gfx) this.setGfx(this.opt.gfx); this.gfxText(); Sound.setVol(this.opt.vol); for (const k of ['sens', 'vol', 'bright']) $('o-' + k).value = this.opt[k]; try { localStorage.setItem('lab7.opt', JSON.stringify(this.opt)); } catch (e) { } },
  expo() { this.R.toneMappingExposure = 1.25 * this.opt.bright * (this.fx.bright > 0 && this.state !== 'title' ? 1.9 : 1); },
  setGfx(l) { this.opt.gfx = l; Gfx.setLevel(l); const n = l > 1 ? 2048 : l ? 1024 : 512, s = this.torch.shadow; if (s.mapSize.x !== n) { s.mapSize.set(n, n); if (s.map) { s.map.dispose(); s.map = null; } } },
  gfxText() { document.querySelectorAll('#o-gfx button').forEach((b, i) => b.setAttribute('aria-pressed', i === this.opt.gfx)); },
  autoQ(dt) { if (this.state !== 'play' || document.hidden) return; this.fa = lerp(this.fa || .016, dt, .03); this.ft = (this.ft || 0) + dt; if (this.ft > 3 && this.fa > .029 && (this.opt.q > .5 || this.opt.gfx)) { this.ft = 0; this.fa = .016; if (this.opt.q > .68 || !this.opt.gfx) this.opt.q = Math.max(.5, this.opt.q - .17); else { this.setGfx(this.opt.gfx - 1); this.opt.q = .84; this.gfxText(); } this.resize(); } },

  /* ── 建立世界 ── */
  clearMobs() { for (const m of this.mobs) m.remove(); this.mobs = []; this.lantern.intensity = 0; },
  makeWorld(seed) {
    this.clearMobs(); if (this.world) { this.scene.remove(this.world.group); disposeTree(this.world.group); }
    for (const s of this.shots) this.scene.remove(s.m); this.shots = []; this.timers = []; this.sticks = []; this.folk = {}; this.used = new Set(); const w = this.world = new World(seed); this.scene.add(w.group); this.seen = new Uint8Array(W * ROWS); this.placeItems();
  },

  /* ── 流程 ── */
  intro() { this.state = 'cut'; this.show('cut'); $('black').style.opacity = 1; Cut.start(() => this.title()); },
  title() {
    if (!this.world || this.world.seed !== 20417) this.makeWorld(20417); this.freshInv(); const w = this.world, p = this.p; w.buildZone(0); this.zone = 0; this.power = false; this.exitT = null; this.state = 'title'; const j = zoneTop(0), z = (j + .5) * T; Object.assign(p, { x: 3 * T, z, yaw: -Math.PI / 2, pitch: -.02, eye: 1.5, light: true, batt: 1, hidden: null, crouch: false }); this.outdoor(false);
    this.lagYaw = p.yaw; this.lagPitch = p.pitch; this.tN = 0; this.shake = 0; this.fade = 0; $('black').style.opacity = 0; this.menuTexts(); this.resize(); this.expo(); this.titlePose(); this.show('title'); w.zoneGroups.forEach((g, k) => g.visible = k === 0); w.zu[0].uS.value = .8;
  },
  // 標題畫面：每眨一次眼，走廊上站的東西就換一個、更靠近一點
  titlePose() {
    const [C, d, st] = [[Hachi, 6.2, 'roam'], [Girl, 4.2, 'follow'], [Instructor, 4.4, 'roam'], [Wax, 3.2, 4], [Hachi, 2.7, 'chase'], [Instructor, 2.6, 'chase']][this.tN % 6]; this.clearMobs(); const f = this.tFig = new C(this, 0); this.mobs = [f]; f.x = this.p.x + d; f.z = this.p.z; f.dir = -Math.PI / 2;
    if (f.pose) f.pose(st); else { f.state = st; for (let i = 0; i < 40; i++) f.animate(.05, 0); } f.sync(0);
  },
  start(s) {
    Sound.init(); this.busy(tr('正在封鎖出口', 'Sealing the exits'), () => {
      const fresh = !s; if (fresh) s = { seed: Math.floor(Math.random() * 1e9), zone: 0, diff: this.diffId, time: 0, deaths: 0, docs: [] }; this.diffId = s.diff; this.diff = DIFF[s.diff]; this.docs = s.docs.slice(); this.stats = { time: s.time, deaths: s.deaths }; this.makeWorld(s.seed); this.reset(s, fresh); this.lock(); if (fresh) { this.noteDoc('rules'); this.save('auto'); this.read('rules'); }
    });
  },
  busy(t, f) { this.state = 'busy'; this.show('busy'); $('busyT').textContent = t; setTimeout(f, 60); },
  reset(s, fresh) {
    const w = this.world, p = this.p, k = s.zone; this.freshInv(); Object.assign(this, { zone: k, killer: null, power: false, exitT: null, padN: '', lid: 0, shake: 0, keys: {}, crouchT: false, sayT: 0, air: 1, rollDone: false, darkT: 0, bellT: 0, caught: null, danger: 0, airLock: 0, bow: 0, rude: 0 }); $('say').textContent = ''; $('toast').hidden = true;
    Object.assign(p, { hidden: null, stam: 1, batt: 1, blink: 1, light: true, crouch: false, card: 0, speed: 0, pitch: 0, eye: 1.62, vx: 0, vz: 0, tired: false });
    if (fresh) { const q = w.start, d = q.doors[0], c = [4 + 6 * q.blocks[0][0], zoneTop(0) + 6 * q.blocks[0][1] + 3]; p.x = (c[0] + .5) * T; p.z = (c[1] + .5) * T; p.yaw = Math.atan2(-(d.x - p.x), -(d.z - p.z)); } else { this.restore(s); p.x = s.x; p.z = s.z; p.yaw = s.yaw; }
    if (k === FORB) this.dressZone(YARD); this.dressZone(k); this.warm(WARM[k]); this.lagYaw = p.yaw; this.lagPitch = 0; this.state = 'play'; this.resize(); this.expo(); this.show(null); this.arrive(k); w.collide(p, .3); this.fade = 1;
  },
  // 進入一區：封門、放怪物、廣播
  arrive(k) {
    this.zone = k; const w = this.world; this.clearMobs(); this.outdoor(k === YARD); if (k && k < FORB) for (const d of w.doors) if (d.inner === k - 1 || d.gate === 'ABCDEF'[k - 1]) { if (d.open) this.setDoor(d, false); d.unlocked = false; d.sealed = true; if (d.leaves) w.paintLed(d); }
    const p = this.p, c = p.card, A = [
      () => { this.addMob(Portrait, 0); this.addMob(Landlord, 9); this.addMob(Toilet, 0); if (c > 0) { this.addMob(Wax, 9); this.addMob(Senior, 12); } if (c > 1) this.addMob(Imp, 12); },
      () => { this.addMob(Listener, 14); this.addMob(Doll, 8); this.addMob(Lost, 14); this.addMob(Model, 12); if (w.gens.some(g => g.on)) this.addMob(Hachi, 13); },
      () => { this.addMob(Stitch, 16); this.addMob(Skin, 9); this.addMob(Skin, 16); this.addMob(Brood, 14); this.addMob(Mimic, 14); this.addMob(Upper, 12); },
      () => { this.addMob(Zombie, 14); this.addMob(Clown, 12); if (c > 3) this.addMob(LongNeck, 12); },
      () => { this.addMob(Troop, 14); this.addMob(Girl, 14); this.addMob(Funeral, 16); this.addMob(Groom, 14); if (this.inv.red) this.addMob(Bride, 12); },
      () => { this.addMob(Drowned, 12); this.addMob(Fish, 10); this.addMob(Imp, 14); },
      () => { this.addMob(Statue, 9); this.addMob(Moth, 0); this.addMob(Kuchi, 14); this.addMob(Lintou, 10); this.addMob(Lamp, 10); this.addMob(Raincoat, 16); this.addMob(Runner, 16); this.addMob(Pianist, 0); },
      () => { this.addMob(Instructor, 16); this.addMob(Toilet, 0); }]; A[k](); this.addFolk(k);
    const L = [['夜間廣播：大門已於二十三時上鎖，早上六點開放。還留在研究所的人，請不要發出聲音。', 'Night broadcast: the main entrance was locked at 23:00 and will open at 06:00. Anyone still inside, please make no sound.'], ['夜間廣播：地下標本庫主電源中斷。', 'Night broadcast: main power failure in the Specimen Vault.'], ['夜間廣播：培育區的失敗品已全數銷毀。以上是三年前的錄音。', 'Night broadcast: all failed specimens in the Cultivation Wing have been destroyed. This recording is three years old.'], ['夜間廣播：禁物庫內請保持安靜，不要大口呼吸。', 'Night broadcast: please stay quiet in the Forbidden Vault, and breathe lightly.'], ['夜間廣播：坑道內請勿回頭，也不要撿拾任何東西。', 'Night broadcast: in the tunnels, do not look back and do not pick anything up.'], ['夜間廣播：排水道水位過高。請勿涉水。水裡的人不是同事。', 'Night broadcast: high water in the storm drains. Do not wade. The people in the water are not staff.'], ['風從山下吹上來，盆地的燈火都看得見。校門口停著一台機車。', 'Wind from below. You can see the lights of the basin. A motorbike is parked by the gate.'], ['沒有廣播。黑板上寫著今天的日期，和你的名字。', 'No broadcast here. On the blackboard: today\'s date, and your name.']]; this.say(tr(...L[k]), 7, k < YARD);
    const z = $('zone'); z.textContent = zname(k); z.classList.remove('on'); void z.offsetWidth; z.classList.add('on');
  },
  enterZone(k) { const old = this.zone; if (k === YARD && old === FORB) { this.arrive(k); return; } this.arrive(k); this.save('auto'); if (k < FORB) this.dropT = 2.5; },
  outdoor(on) { this.cam.far = on ? 400 : 60; this.scene.fog.density = on ? .017 : this.zone === FORB ? .07 : .045; this.scene.fog.color.set(on ? 0x06080c : 0x030303); this.torch.distance = on ? 34 : 26; this.cam.updateProjectionMatrix(); },
  openGate(d) {
    const k = this.zone, w = this.world; if (w.built[k + 1]) { this.gateGo(d); return; } this.busy(tr('氣密艙減壓中', 'Airlock cycling'), () => { this.dressZone(k + 1); this.warm(WARM[k + 1]); this.state = 'play'; this.show(null); if (!this.locked) this.lock(); this.gateGo(d); });
  },
  gateGo(d) { Sound.ok(); d.unlocked = true; this.world.version++; if (d.leaves) this.world.paintLed(d); this.setDoor(d, true); this.noise(d.x, d.z, 7); },
  addMob(C, far) { const m = new C(this, this.zone); m.spawnFar(far); this.mobs.push(m); return m; },
  goal() {
    const p = this.p, V = this.inv, w = this.world, z = this.zone; if (z === RES) return p.card < 1 ? (this.folk.front ? tr('大門鎖了，對講機沒人接。找到 1 級卡，去保全室請保全開門', 'The main door is locked and no one answers the intercom. Find the Level 1 card and get the guard in Security to open it') : tr('去大門看看能不能出去，順便找 1 級門禁卡', 'See if the main door will open, and look for the Level 1 keycard')) : p.card < 2 ? tr('用 1 級卡進保全室，請保全開大門', 'Use the Level 1 card to enter Security and ask the guard to open the main door') : !this.docs.includes('plan') && w.items.some(i => i.id === 'plan') ? tr('保全叫不醒。看看保全室裡的那張圖', 'The guard will not wake up. Look at the map in the Security room') : tr('研究所另一邊還有出口。從南側氣密門往下走', 'There is another way out on the far side of the institute. Take the south airlock down');
    if (z === SPEC) { const n = w.gens.filter(g => g.on).length; return n < 3 ? tr(`重新啟動發電機（${n}/3）`, `Restart the generators (${n}/3)`) + (p.card < 3 ? tr('，並找到 3 級卡', ' and find the Level 3 card') : '') : p.card < 3 ? tr('在需要 2 級權限的標本室找到 3 級門禁卡', 'Find the Level 3 card in the Level 2 specimen lab') : tr('電力恢復，前往南側氣密門', 'Power is back. Go to the south airlock'); }
    if (z === LAB) return this.folk.jia === 2 ? tr('掌紋鎖開了，穿過南側氣密門', 'The palm lock is open. Go through the south airlock') : this.folk.jia ? tr('跟著佳瑜走到南側氣密門', 'Follow Jiayu to the south airlock') : tr(`有人還活著。去觀察室 ${w.watch.label} 找她`, `Someone is alive. Find her in the Observation Room, ${w.watch.label}`);
    if (z === DRAIN) { const n = w.valves.filter(v => v.on).length; return n < 3 ? tr(`在抽水機房轉開水閥，把水排掉（${n}/3）`, `Open the valves in the pump rooms to drain the water (${n}/3)`) : tr('水退了。穿過南側的洩洪門', 'The water is down. Go through the south floodgate'); }
    if (z === VAULT) return p.card < 4 ? tr('在精煉室把 3 級卡升成 4 級卡', 'Upgrade the Level 3 card to Level 4 in the Refinery') : tr('前往南側氣密門', 'Go to the south airlock');
    if (z === TUN) { const a = this.docs.includes('codeA'), b = this.docs.includes('codeB'), c = w.code; return a && b ? tr(`到坑道出口輸入密碼 ${c}`, `Enter code ${c} at the tunnel exit`) : tr('找出坑道密碼（', 'Find the tunnel code (') + (a ? c.slice(0, 2) : '??') + (b ? c.slice(2) : '??') + tr('）', ')'); }
    if (z === FORB) return this.rollDone ? tr('你的名字不在上面了。回到校園', 'Your name is gone. Return to the campus') : tr('找到教官室的點名簿，把自己的名字劃掉', "Find the roll book in the Instructor's Office and cross out your name");
    if (this.exitT != null) return this.exitT > 0 ? tr(`撐到引擎熱好：${Math.ceil(this.exitT)} 秒`, `Survive until the engine is warm: ${Math.ceil(this.exitT)} s`) : tr('引擎熱好了，騎車下山！', 'The engine is warm. Ride!');
    const m = ['key', 'gas', 'helmet'].filter(k => !V[k]); return m.length ? tr('找齊機車需要的東西：', 'Find what the motorbike needs: ') + m.map(iname).join(tr('、', ', ')) : tr('到校門口發動機車', 'Start the motorbike at the school gate');
  },
  die(mob) {
    if (!['play', 'pad', 'ask'].includes(this.state)) return; const p = this.p;
    if (mob.name === 'drowned' && this.inv.buoy > 0) { this.inv.buoy--; this.caught = null; mob.mad = false; mob.stun = 3; mob.spawnFar(14); this.fade = .8; Sound.splash(p); this.say(tr('救生圈把你拉回水面。水裡那隻手抓走的是救生圈。', 'The lifebuoy hauls you back to the surface. The hand in the water took it instead of you.'), 5); return; }
    if (this.inv.amulet > 0) { this.inv.amulet--; this.caught = null; if (p.hidden) this.leaveHide(); mob.mad = false; mob.stun = 2; if (mob.hunt) mob.hunt = 0; mob.spawnFar(14); this.fade = .9; this.shake = .8; Sound.sting(); Sound.crack(); this.say(tr('平安符燒成了灰。它不見了，暫時。', 'The amulet burns to ash. It is gone, for now.'), 5); return; }
    this.state = 'dying'; this.show(null); this.dieT = 0; this.killer = mob; if (mob.face2 && mob.heads && mob.heads.length === 2) mob.face2(true); p.hidden = null; Sound.death(); if (mob.name === 'troop') Sound.shot(); this.stats.deaths++; const s = store.get('auto'); if (s) { s.deaths = this.stats.deaths; s.time = this.stats.time; store.set('auto', s); } this.markDex(mob.name, 2);
    const a = Math.atan2(mob.x - p.x, mob.z - p.z), r = mob.name === 'instructor' ? .85 : mob.name === 'troop' ? .75 : (mob.dieR || .56) * (mob.h && mob.h.near || 1); mob.y = 0; mob.crawl = 0; mob.x = p.x + Math.sin(a) * r; mob.z = p.z + Math.cos(a) * r; mob.dir = a + Math.PI; if (mob.face2) mob.face2(true); if (mob.h && mob.h.veil) mob.h.veil.visible = false; if (mob.h && mob.h.bare) mob.h.bare(); mob.sync(0); mob.root.position.y = mob.dieY || 0; if (mob.dieScene) mob.dieScene();
    if (mob.name === 'longneck') { const b = Math.atan2(mob.hx - p.x, mob.hz - p.z) || a; mob.root.visible = false; mob.h.far.position.set(p.x + Math.sin(b) * .55, 1.6, p.z + Math.cos(b) * .55); mob.h.far.rotation.set(0, b + Math.PI, .25); }
  },
  // 下山：先放天亮的過場，活人只出現在這裡
  ride() { this.clearMobs(); this.unlock(); Sound.engine(); this.busy(tr('下山', 'Riding down'), () => { Cut.buildEnd(); this.state = 'cut'; this.show('cut'); $('black').style.opacity = 1; Cut.start(() => this.finish(), this.rollDone ? 'true' : this.docs.includes('log3') ? 'log' : 'road'); }); },
  finish() {
    this.state = 'end'; const s = this.stats, n = this.docs.length, E = this.rollDone ? 'true' : this.docs.includes('log3') ? 'log' : 'road'; this.stats.end = E; $('endH').textContent = E === 'true' ? tr('你不在名單上', 'You are not on the list') : tr('你下山了', 'You left the mountain'); $('black').style.opacity = 0;
    $('endT').textContent = E === 'true' ? tr(`阿姨端來一碗熱豆漿，員警問你叫什麼名字，要幫你通知家人。你說了，他寫在新的一頁，前後都沒有別人。山上沒有哨音。${this.folk.zhou === 2 ? '老周、' : ''}佳瑜、小黃和張濬智教授，還有江怡萱、曾嘉豪、張家瑋，你一個一個唸給他聽，請他寫下來。${this.folk.zhou === 2 ? '' : '保全室裡還有一個人在睡覺，你請他們天亮以後上去叫他起床。'}後棟那一班學生，還有最早的那個村子，你不知道名字，請他留了幾行空白。店裡的鐘是一點四十八分，然後是一點四十九分。`, `The auntie brings hot soy milk. The officer asks your name so he can call your family. You tell him, and he writes it on a new page with no one before or after it. No whistle blows on the mountain. You read him the others too: ${this.folk.zhou === 2 ? 'Old Chou, ' : ''}Jiayu, Huang, Professor Chang Chun-chih, and Chiang Yi-hsuan, Tseng Chia-hao and Chang Chia-wei. He writes them all down.${this.folk.zhou === 2 ? '' : ' There is still a man asleep in the Security room. You ask them to go up after sunrise and wake him.'} You do not know the names of the class in the rear building, or of the village that was there first, so you ask him to leave some lines blank. The clock in the shop says 1:48, and then 1:49.`) : E === 'log' ? tr('員警替你披上外套，回車上翻登記簿。他看了很久，走回來，聲音變得很小：「同學，你昨天就登記下山了。」阿姨手裡的碗停在半空中。他們三個都是活人，有腳，有影子，有體溫。現在換他們低頭看你的腳。山上傳來一聲哨音，有人替你答了有。', 'The officer puts his coat round you and goes to check the log in his car. He is a long time. He comes back speaking very quietly: "You were signed out yesterday." The auntie stops with a bowl in mid-air. All three of them are alive. They have feet, shadows, warmth. Now they are the ones looking down at your feet. A whistle blows up on the mountain, and someone answers for you.') : tr('他們是活人。你第一眼看的是他們的腳，第二眼看影子，都有。阿姨把蛋餅推過來，多擺了一雙筷子，對著你身後的空位問：「你後面那個妹妹，要不要也吃一點？」', 'They are alive. You check their feet first, then their shadows. All there. The auntie slides an egg crepe across to you, sets out a second pair of chopsticks, and asks the empty space behind you: "And your little friend at the back, is she hungry too?"');
    $('endS').textContent = tr(`用時 ${Math.floor(s.time / 60)} 分 ${Math.floor(s.time % 60)} 秒，死亡 ${s.deaths} 次，文件 ${n} / ${Object.keys(DOC).length}，圖鑑 ${Object.keys(this.dex).length} / ${DEX.length}，難度：${this.diff.name[0]}。`, `Time ${Math.floor(s.time / 60)} min ${Math.floor(s.time % 60)} s, deaths ${s.deaths}, documents ${n} / ${Object.keys(DOC).length}, field guide ${Object.keys(this.dex).length} / ${DEX.length}, difficulty: ${this.diff.name[1]}.`) + (this.rollDone ? '' : tr('那三個人都是真的活人。但是名單還在山上，校園南側有一扇沒開過的門。', ' The three of them were truly alive. But the list is still up there, behind an unopened door on the south side of the campus.')); this.unlock(); this.show('end');
  },

  /* ── 感知 ── */
  lidShut() { return this.lid > .6; },
  lit(m) { const c = m.uB.value, d = m.distTo(this.p); return d < 2.6 || this.fx.bright > 0 || c.r + c.g + c.b > .12 || (this.p.light && this.p.batt > 0 && d < 17); },
  eyePos() { const h = this.p.hidden; return h ? { x: h.fx, z: h.fz } : this.p; },
  canSee(m, h) {
    if (this.lidShut() || this.state === 'dying') return false; const e = this.eyePos(); if (m.asleep) return false; if (!this.lit(m)) return false; const v = this._v || (this._v = new THREE.Vector3()); let on = false;
    for (const y of [.25, h, 1.85]) for (const s of [-.28, 0, .28]) { v.set((m.hx != null ? m.hx : m.x) + Math.cos(this.p.yaw) * s, y, (m.hz != null ? m.hz : m.z) - Math.sin(this.p.yaw) * s).project(this.cam); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) on = true; }
    if (!on) return false; const c = Math.cos(this.p.yaw) * .24, q = -Math.sin(this.p.yaw) * .24, w = this.world; return w.los(e.x, e.z, m.x, m.z) || w.los(e.x, e.z, m.x + c, m.z + q) || w.los(e.x, e.z, m.x - c, m.z - q);
  },
  lookingAt(m, h, cone) { if (this.lidShut() || !this.lit(m)) return false; const p = this.p, e = this.eyePos(), dx = m.x - p.x, dy = h - p.eye, dz = m.z - p.z, l = Math.hypot(dx, dy, dz) || 1, cp = Math.cos(p.pitch), dot = (-Math.sin(p.yaw) * cp * dx + Math.sin(p.pitch) * dy - Math.cos(p.yaw) * cp * dz) / l; return dot > Math.cos(cone) && this.world.los(e.x, e.z, m.x, m.z); },
  noise(x, z, r) { this.noiseV = Math.max(this.noiseV || 0, Math.min(1, r / 18)); for (const m of this.mobs) if (m.hear) m.hear(x, z, r); },

  // 正在追人的怪物
  hot(m) { return m.stun > 0 ? false : m.mad || m.state === 'chase' || m.state === 'rage' || m.state === 'dive' || (m.name === 'wax' && m.hunt > 5) || (m.name === 'longneck' && m.hot > 0 && m.state === 'seek') || (m.name === 'bride' && this.inv.red > 0); },
  meetDex() { for (const m of this.mobs) { if (this.dex[m.name] || m.asleep || m.folk) continue; if (m.met || (m.state !== 'perch' && this.canSee(m, m.headY) && m.distTo(this.p) < 13)) this.markDex(m.name, 1); } },

  /* ── 互動 ── */
  setDoor(d, open) { if (d.open === open) return; d.open = open; Sound.door(d); },
  findFocus() {
    const p = this.p, w = this.world; if (p.hidden) return { t: tr('離開置物櫃', 'Leave the locker'), use: () => this.leaveHide() }; const cp = Math.cos(p.pitch), fx = -Math.sin(p.yaw) * cp, fy = Math.sin(p.pitch), fz = -Math.cos(p.yaw) * cp; let best = null, bs = 0;
    const C = (x, y, z, max, min, o) => { const dx = x - p.x, dy = y - p.eye, dz = z - p.z, d = Math.hypot(dx, dy, dz); if (d > max) return; const dot = (dx * fx + dy * fy + dz * fz) / (d || 1); if (dot < min) return; const s = dot + (o.pri || 0) - d * .03; if (s > bs) { bs = s; best = o; } };
    for (const it of w.items) if (it.zone === this.zone && Math.hypot(it.x - p.x, it.z - p.z) < 2.4 && w.los(p.x, p.z, it.x, it.z, 2.05)) { const near = Math.hypot(it.x - p.x, it.z - p.z) < 1; C(it.x, it.y + .05, it.z, 2.3, near ? .72 : .86, { pri: .12, t: it.kind === 'card' ? tr(`拿起 ${it.id} 級門禁卡`, `Take the Level ${it.id} keycard`) : it.kind === 'doc' ? tr('閱讀文件', 'Read the document') : it.kind === 'red' ? tr('地上有個紅包', 'A red envelope') : tr('拿起', 'Take: ') + iname(it.kind), use: () => this.take(it) }); }
    for (const d of w.doors) { if (Math.abs(d.x - p.x) > 3 || Math.abs(d.z - p.z) > 3) continue; const o = this.doorAct(d); if (o) C(d.x, p.eye - .1, d.z, 2.5, .62, o); }
    if (this.zone === DRAIN) for (const v of w.valves) if (!v.on) C(v.x, v.y, v.z, 2.2, .7, { pri: .05, t: tr('按住：轉開水閥', 'Hold: turn the valve'), hold: v });
    if (this.zone === SPEC) for (const g of w.gens) if (!g.on) C(g.x, 1.1, g.z, 2.2, .7, { pri: .05, t: this.inv.snack ? tr('按住：放上乖乖，啟動發電機', 'Hold: leave the Kuai Kuai and start the generator') : tr('按住：啟動發電機', 'Hold: start the generator'), hold: g });
    for (const u of w.uses) if (u.zone === this.zone && Math.abs(u.x - p.x) < 3 && Math.abs(u.z - p.z) < 3) { const t = this.useLabel(u); if (t) C(u.x, u.y, u.z, u.kind === 'shrine' || u.kind === 'bell' ? 2.9 : 2.3, .74, u.kind === 'roll' ? { t, pri: .06, hold: u.h || (u.h = { p: 0, u }) } : { t, use: () => this.useThing(u) }); }
    for (const h of w.hides) if (Math.abs(h.x - p.x) < 2.2 && Math.abs(h.z - p.z) < 2.2 && w.los(p.x, p.z, h.fx, h.fz)) C(h.x, 1.4, h.z, 2, .78, { t: tr('躲進置物櫃', 'Hide in the locker'), use: () => this.enterHide(h) });
    for (const m of this.mobs) if (m.name === 'doll' && m.state === 'sit') C(m.x, .5, m.z, 2.8, .7, { pri: .2, t: tr('跟她說「你好」', 'Say hello to her'), use: () => m.greet() });
    for (const m of this.mobs) if (m.focus) { const o = m.focus(); if (o && w.los(p.x, p.z, m.x, m.z)) C(m.x, m.focusY || 1.2, m.z, o.r || 2.8, .7, Object.assign({ pri: .2 }, o)); }
    return best;
  },
  doorAct(d) {
    const p = this.p; if (d.sealed) return { t: tr('氣密門已封鎖', 'Airlock sealed') }; if (d.gate === 'C' && !d.unlocked) return { t: this.folk.jia === 2 ? tr('推開氣密門', 'Push the airlock open') : tr('掌紋鎖，限研究人員', 'Palm lock, staff only'), use: () => { if (this.folk.jia === 2) this.openGate(d); else { Sound.deny(); this.say(tr(`掌紋不符。觀察室 ${this.world.watch.label} 的燈還亮著。`, `No match. A light is still on in the Observation Room, ${this.world.watch.label}.`), 4); } } }; if (d.gate === 'F' && !d.unlocked) return { t: this.world.wetOn ? tr('水位過高，洩洪門上鎖', 'High water. The floodgate is locked') : tr('拉開洩洪門', 'Pull the floodgate open'), use: () => { if (!this.world.wetOn) this.openGate(d); else { Sound.deny(); this.say(tr('水壓頂著門。三間抽水機房的水閥都要轉開。', 'The water is holding it shut. Open the valves in all three pump rooms.'), 4); } } }; if (d.gate === 'E' && !d.unlocked) return { t: tr('輸入坑道密碼', 'Enter the tunnel code'), use: () => this.openPad() };
    if (d.gate === 'G' && !d.unlocked) return { t: this.inv.key5 ? tr('用鑰匙打開後棟', 'Unlock the rear building') : tr('未開放，門鎖著', 'Closed. The door is locked'), use: () => { if (!this.inv.key5) { Sound.deny(); this.say(tr('門板上有人用指甲刻了一整排名字。鎖需要一把舊鑰匙。', 'Names are scratched into the door by fingernail. The lock needs an old key.'), 4); return; } this.ask(tr('未開放區域。傳說裡面是整座學校最可怕的地方。進去之後還是可以從這裡出來。', 'The Unopened Area. They say it is the worst place in the school. You can still come back out this way.'), [[tr('打開', 'Open it'), 1], [tr('離開', 'Walk away'), 0]], 0, v => { if (v) this.openGate(d); }); } };
    if (d.unlocked) return { t: d.open ? tr('關門', 'Close') : tr('開門', 'Open'), use: () => { if (d.open) { const a = d.axis === 'x' ? Math.abs(p.z - d.z) : Math.abs(p.x - d.x); if (a < .42) return; } this.setDoor(d, !d.open); this.noise(d.x, d.z, 7); } };
    const need = d.lvl, power = d.gate !== 'B' || this.power, deny = !power ? tr('門沒有反應。得先讓三座發電機恢復運轉。', 'No response. All three generators must be running first.') : tr(`這扇門需要 ${need} 級門禁卡。`, `This door needs a Level ${need} keycard.`); return { t: !power ? tr('沒有電力', 'No power') : p.card >= need ? tr(`刷 ${need} 級門禁卡`, `Swipe Level ${need} card`) : tr(`需要 ${need} 級門禁卡`, `Needs a Level ${need} keycard`), use: () => { if (!power || p.card < need) { Sound.deny(); this.say(deny, 3); return; } if (d.gate) this.openGate(d); else this.gateGo(d); } };
  },
  read(id, back) { if (!back) { this.noteDoc(id); if (id === 'plan') this.later(.1, () => this.save('auto')); } $('docH').textContent = docT(id); $('docM').textContent = docM(id); $('docB').innerHTML = docBody(id, this.world).map(t => `<p>${t}</p>`).join(''); this.docBack = back || null; Sound.paper(); this.state = 'doc'; this.show('doc'); },
  closeDoc() { if (this.docBack) { this.state = 'pause'; this.show('pause'); return; } this.state = 'play'; this.show(null); if (!this.locked) this.lock(); },
  enterHide(h) { const p = this.p; Sound.locker(h); this.noise(h.x, h.z, 4); let caught = null; for (const m of this.mobs) if (!['moth', 'doll', 'zombie', 'imp', 'longneck'].includes(m.name) && !m.fixed && this.hot(m) && m.distTo(p) < 4.5 && this.world.los(m.x, m.z, p.x, p.z)) caught = m; p.hidden = h; p.x = h.x; p.z = h.z; p.yaw = Math.atan2(-(h.fx - h.x), -(h.fz - h.z)); p.pitch = 0; p.speed = 0; this.caught = caught ? { m: caught, t: 1.3 } : null; if (caught) this.say(tr('它看見你躲進來了。', 'It saw you hide.'), 2); },
  leaveHide() { const p = this.p, h = p.hidden; p.x = h.fx; p.z = h.fz; p.hidden = null; this.caught = null; Sound.locker(h); this.noise(h.x, h.z, 4); },
  // 被魔神仔帶走：醒來時在別的地方
  astray(m) { const p = this.p, q = m.randomGoal(18, p) || m.randomGoal(); Sound.giggle(); Sound.burst({ f: 300, d: 1.2, v: .8 }); this.lid = 1; this.closing = 1.5; p.blink = 1; if (q) { p.x = q.x; p.z = q.z; p.vx = p.vz = 0; } p.yaw = Math.random() * 6.28; this.lagYaw = p.yaw; p.batt = Math.max(.08, p.batt - .25); m.spawnFar(12); this.say(tr('你回過神來，人在別的地方，嘴裡都是泥土。', 'You come to somewhere else, with your mouth full of dirt.'), 5); },
  openPad() { this.state = 'pad'; this.padN = ''; this.padDraw(); this.unlock(); this.show('pad'); },
  padKey(k) { if (this.state !== 'pad') return; if (k === 'x') { this.state = 'play'; this.show(null); this.lock(); return; } if (k === '<') this.padN = this.padN.slice(0, -1); else if (this.padN.length < 4) this.padN += k; Sound.click(); this.padDraw(); if (this.padN.length === 4) { if (this.padN === this.world.code) { this.state = 'play'; this.show(null); this.lock(); this.openGate(this.world.doors.find(d => d.gate === 'E')); } else { Sound.deny(); this.padN = ''; $('padO').textContent = tr('密碼錯誤', 'Wrong code'); } } },
  padDraw() { $('padO').textContent = this.padN.padEnd(4, '·').split('').join(' '); },

  /* ── 每一格更新 ── */
  step(dt) {
    this.time += dt; if (this.world) this.flicker(dt);
    if (this.state === 'title') { this.titleT = (this.titleT || 0) + dt; const t = this.titleT % 6; this.lid = t > 5.7 ? 1 : Math.max(0, this.lid - dt * 9); if (t > 5.85 && !this.tDone) { this.tDone = true; this.tN++; this.titlePose(); } if (t < 1) this.tDone = false; if (this.tFig.animate) this.tFig.animate(dt, 0); else this.tFig.sync(0); return; }
    if (this.state === 'dying') { this.dieT += dt; this.shake = Math.max(0, 1.2 - this.dieT); if (this.dieT > 1.25) this.lid = 1; if (this.dieT > 1.9) this.showDead(); return; }
    if (this.state === 'ask') { const a = this.askO; if (a.time) { a.t -= dt; $('askT').firstElementChild.style.transform = `scaleX(${Math.max(0, a.t / a.time)})`; if (a.t <= 0) this.answer(-1); } return; }
    if (this.state !== 'play' && this.state !== 'pad') return;
    this.stats.time += dt; this.gaze = 0; this.fade = Math.max(0, this.fade - dt * .8); this.shake = Math.max(0, this.shake - dt); this.noiseV = Math.max(0, (this.noiseV || 0) - dt * 1.4); this.turn = lerp(this.turn, (this.turnA || 0) / Math.max(dt, .001), Math.min(1, dt * 12)); this.turnA = 0;
    this.effects(dt); if (this.state !== 'play' && this.state !== 'pad') return; this.player(dt); if (this.state !== 'play' && this.state !== 'pad') return; this.blink(dt); this.syncCam(dt); this.expo();
    for (const m of this.mobs.slice()) { if (m.stun > 0) { m.stun -= dt; m.moving = false; m.sync(0); if (m.y) m.root.position.y = m.y; continue; } m.update(dt); if (this.state !== 'play' && this.state !== 'pad') return; }
    this.director(dt); if ((this.dexT = (this.dexT || 0) - dt) < 0) { this.dexT = .35; this.meetDex(); } this.objects(dt); if (this.state !== 'play' && this.state !== 'pad') return; this.audio(dt); this.hud(dt);
  },
  // 太久沒有東西靠近時，讓其中一隻往玩家附近走
  director(dt) {
    const p = this.p, free = this.mobs.filter(m => !['moth', 'statue', 'parade'].includes(m.name) && !m.fixed && !m.folk); if (!free.length || p.hidden || free.some(m => m.distTo(p) < 15)) { this.quiet = 0; return; } this.quiet = (this.quiet || 0) + dt; if (this.quiet < 22 / this.diff.gaze) return; this.quiet = 0; const m = free[Math.floor(Math.random() * free.length)];
    if (m.name === 'doll') { if (m.state === 'sit') m.move(); return; } if (m.name === 'longneck') { if (m.state === 'idle') for (let i = 0; i < 12; i++) { m.spawnFar(10); if (Math.hypot(m.x - p.x, m.z - p.z) < 22) break; } return; } const a = Math.random() * 6.28, q = m.reach(p.x + Math.cos(a) * 5, p.z + Math.sin(a) * 5) || m.reach(p.x, p.z); if (q) { m.goal = { x: (q[0] + .5) * T, z: (q[1] + .5) * T }; m.waitT = 0; }
  },
  flicker() {
    const zs = this.world.zu, t = this.time, dark = this.darkT > 0; for (let k = 0; k < NZ; k++) {
      if (k !== this.zone && k !== this.zone + 1) continue; let near = 0; if (k === this.zone) for (const m of this.mobs) near = Math.max(near, 1 - m.distTo(this.p) / 9); const on = k !== SPEC || this.power, n = Math.sin(t * 13 + k) * Math.sin(t * 31.7) + Math.sin(t * 3.1 + k * 2); let s = on ? .95 * (near > .3 && Math.random() < near * .08 ? .3 : 1) : .05, f = on ? (n > .1 ? 1 : n > -.5 ? .25 : .04) : 0; if (dark && k === this.zone) { s *= .04; f = 0; }
      zs[k].uS.value = s; zs[k].uF.value = f; zs[k].uE.value = k === SPEC && !on ? .95 + Math.sin(t * 2.6) * .3 : 0;
    }
  },
  player(dt) {
    const p = this.p, K = this.keys, w = this.world; if (this.state === 'pad') { p.speed = 0; return; }
    // 憋氣
    this.wade = this.zone === DRAIN && w.isWet(p.x, p.z); const want = (K.KeyQ || this.breathHold) && !this.choke; if (this.choke > 0) this.choke = Math.max(0, this.choke - dt); this.holding = !!want && this.air > 0; if (this.holding) { this.air = Math.max(0, this.air - dt / 9); if (this.air === 0) { this.holding = false; this.choke = 3; Sound.gasp(); this.noise(p.x, p.z, 12); this.say(tr('你忍不住大口喘氣。', 'You gasp for air.'), 2.5); } } else this.air = Math.min(1, this.air + dt / 7);
    if (p.hidden) { if (this.caught) { this.caught.t -= dt; const m = this.caught.m; m.go(p.hidden.fx, p.hidden.fz, 6, dt, .3); if (this.caught.t < 0) { const h = p.hidden; p.x = h.fx; p.z = h.fz; this.caught = null; this.die(m); } } p.stam = Math.min(1, p.stam + dt * .2); p.eye = lerp(p.eye, 1.55, dt * 8); return; }
    let mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), mz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); if (this.joy) { mx += this.joy.x; mz -= this.joy.y; } const l = Math.hypot(mx, mz), mag = Math.min(1, l); if (l > 0) { mx /= l; mz /= l; }
    p.crouch = !!(K.KeyC || K.ControlLeft || this.crouchT); const wantRun = (K.ShiftLeft || K.ShiftRight || (this.joy && this.joy.run)) && mag > .5 && !p.crouch && !this.holding; if (p.tired && p.stam > .3) p.tired = false; const run = wantRun && !p.tired && p.stam > 0;
    p.stam = clamp(p.stam + (run ? -dt / 6.5 : dt / (mag > .1 ? 11 : 6)), 0, 1); if (p.stam <= 0) p.tired = true; const sp = (p.crouch ? 1.25 : run ? 4.7 : 2.6) * mag * (this.fx.crash > 0 ? .8 : 1) * (this.wade ? .72 : 1), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), k = Math.min(1, dt * 11);
    p.vx = lerp(p.vx, (-sy * mz + cy * mx) * sp, k); p.vz = lerp(p.vz, (-cy * mz - sy * mx) * sp, k); const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; w.collide(p, .3); p.speed = Math.hypot(p.x - ox, p.z - oz) / dt; p.eye = lerp(p.eye, p.crouch ? 1 : 1.62, Math.min(1, dt * 9));
    p.step += p.speed * dt; const len = run ? 1.75 : p.crouch ? .95 : 1.25; p.bob += p.speed * dt / len * Math.PI; if (p.step > len) { p.step = 0; Sound.step(run ? 1 : p.crouch ? .14 : .42); this.noise(p.x, p.z, (run ? 17 : p.crouch ? 1.1 : 5.5) * (this.wade ? 1.4 : 1)); if (this.wade) Sound.splash(null, run ? 1 : .5); }
    if (p.light && p.batt > 0) { p.batt = Math.max(0, p.batt - dt / 600); if (p.batt === 0) this.say(tr('手電筒沒電了。', 'Your flashlight is dead.'), 3); }
    const j = Math.floor(p.z / T), i = Math.floor(p.x / T); if (this.zone < FORB && j >= zoneTop(this.zone + 1)) this.enterZone(this.zone + 1); else if (this.zone === FORB && j <= zoneTop(FORB) - 2) this.enterZone(YARD);
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const I = i + a, J = j + b; if (w.at(I, J) && !this.seen[J * W + I] && a * a + b * b < 18 && (Math.abs(a) + Math.abs(b) < 2 || w.los(p.x, p.z, (I + .5) * T, (J + .5) * T, 9))) this.seen[J * W + I] = 1; }
  },
  blink(dt) { const p = this.p; if (this.keys.Space || this.blinkHold) { this.lid = Math.min(1, this.lid + dt * 14); p.blink = 1; this.closing = 0; return; } if (this.fx.dry > 0) p.blink = 1; else p.blink -= dt / this.diff.blink; if (p.blink <= 0) { this.closing = .2; p.blink = 1; } if (this.closing > 0) { this.lid = Math.min(1, this.lid + dt * 16); if (this.lid >= 1) this.closing -= dt; } else this.lid = Math.max(0, this.lid - dt * 9); },
  syncCam(dt) {
    const p = this.p, c = this.cam, b = calm || p.hidden ? 0 : Math.min(1, p.speed / 3), s = calm ? 0 : this.shake * .03, t = this.time; c.position.set(p.x + Math.cos(p.yaw) * Math.sin(p.bob) * .022 * b, p.eye + Math.abs(Math.cos(p.bob)) * .045 * b + Math.sin(t * 1.4) * .006, p.z - Math.sin(p.yaw) * Math.sin(p.bob) * .022 * b); const sw = this.fx.dry > 0 && !calm ? 1 : 0; c.rotation.set(p.pitch + Math.sin(t * 47) * s + Math.sin(t * .9) * .05 * sw, p.yaw + Math.sin(t * 39) * s + Math.sin(t * .7) * .06 * sw, Math.sin(p.bob) * .004 * b + Math.sin(t * .8) * .09 * sw);
    if (this.state === 'dying') { const m = this.killer, h = new THREE.Vector3(); if (m.uB && m.uB.value.r < .1) m.uB.value.addScalar(.11); m.head.getWorldPosition(h); h.y += m.h && m.h.aim || 0; c.position.y = lerp(p.eye, h.y - .04, Math.min(1, this.dieT * 7)); if (m.scare !== 0) { const u = c.position.clone().sub(h), l = u.length(), r = lerp(.5, .3, Math.min(1, this.dieT)) * Math.max(1, m.root.scale.y) * (m.h && m.h.near || 1); if (l > r) c.position.copy(h).addScaledVector(u, lerp(l, r, Math.min(1, this.dieT * 6) ** 2) / l); } c.lookAt(h); c.rotation.z += Math.sin(t * 50) * .05 + this.dieT * .25; p.yaw = c.rotation.y; p.pitch = c.rotation.x; this.lagYaw = p.yaw; this.lagPitch = p.pitch; }
    c.updateMatrixWorld(); const k = Math.min(1, dt * 13), dy = Math.atan2(Math.sin(p.yaw - this.lagYaw), Math.cos(p.yaw - this.lagYaw)); this.lagYaw += dy * k; this.lagPitch += (p.pitch - this.lagPitch) * k;
    const L = this.torch, on = p.light && p.batt > 0, weak = p.batt < .12 || this.fx.flick > 0 ? .45 + .4 * Math.sin(t * 23) * Math.sin(t * 7) : 1; L.intensity = on ? 2.5 * weak * (this.state === 'dying' ? .7 : 1) : 0; const y = this.lagYaw, q = this.lagPitch; L.position.set(c.position.x + Math.cos(y) * .16, c.position.y - .14, c.position.z - Math.sin(y) * .16); if (p.hidden) L.position.set(p.hidden.fx, 1.4, p.hidden.fz); L.target.position.set(L.position.x - Math.sin(y) * Math.cos(q) * 5, L.position.y + Math.sin(q) * 5, L.position.z - Math.cos(y) * Math.cos(q) * 5); this.halo.position.copy(c.position);
  },
  objects(dt) {
    const w = this.world, p = this.p, z = this.zone; let gate = null, inner = null; for (const d of w.doors) { const g = d.open ? 1 : 0; if (d.t !== g) { d.t = clamp(d.t + Math.sign(g - d.t) * dt * 2.6, 0, 1); if (d.leaves) d.leaves.forEach((l, i) => l.position.x = (i ? 1 : -1) * (.38 + d.t * .74)); } if (d.gate === 'ABCDEFG'[z]) gate = d; if (d.inner === z - 1) inner = d; if (d.leaves && zoneOf(d.j) === z) w.ambient(d.x, d.z, d.mat.uB.value); }
    if (this.dropT > 0) { this.dropT -= dt; if (this.dropT <= 0) w.dropZone(z - 1); } w.zoneGroups.forEach((g, k) => g.visible = w.built[k] === true && (k === z || (k === z + 1 && !!gate && gate.t > 0) || (k === z - 1 && (!inner || inner.t > 0 || z === FORB && p.z < zoneTop(FORB) * T))));
    if (w.tick && z >= YARD) w.tick(this.time); this.shotsStep(dt);
    const f = this.focus = this.state === 'play' ? this.findFocus() : null, hold = f && f.hold, press = hold && (this.keys.KeyE || this.useHold);
    if (press && hold.u) { hold.p += dt / 5; if (!hold.snd) { hold.snd = 1; Sound.whisper(); } if (hold.p >= 1) { this.rollDone = true; Sound.sting(); this.noise(p.x, p.z, 40); this.say(tr('你把自己的名字劃掉了。整棟樓的椅子同時往後推了一下。', 'You cross out your name. Every chair in the building scrapes back at once.'), 7); for (const m of this.mobs) if (m.name === 'instructor' && m.phase === 'walk') m.t = Math.min(m.t, 5); } }
    else if (press && hold.wheel) { hold.p += dt / 4; hold.wheel.rotation.z = -hold.p * 9; if (!hold.snd) { hold.snd = 1; Sound.valve(hold); this.noise(hold.x, hold.z, 9); } if (hold.p >= 1) { hold.on = true; const n = w.valves.filter(v => v.on).length; Sound.drain(); this.noise(hold.x, hold.z, 20); if (n === 3) { w.wetOn = false; this.say(tr('水退下去了。有個東西被留在走道上，正在爬起來。', 'The water drops away. Something is left lying on the walkway, and it is getting up.'), 6); } else this.say(tr(`水閥轉開了（${n}/3）。水位降了一點。`, `The valve is open (${n}/3). The water drops a little.`), 4); this.save('auto'); } }
    else if (press) { hold.p += dt / 3; hold.lever.rotation.z = -.9 + hold.p * 1.8; const q = hold.quiet || (hold.quiet = this.inv.snack > 0 ? (this.inv.snack--, 1) : 2); if (!hold.snd) { hold.snd = 1; Sound.gen(hold); this.noise(hold.x, hold.z, q === 1 ? 3 : 9); } if (hold.p >= 1) { hold.on = true; hold.lamp.color.set(0x55dd99); Sound.ok(); this.noise(hold.x, hold.z, q === 1 ? 7 : 32); const n = w.gens.filter(g => g.on).length; if (n === 1) this.addMob(Hachi, 13); if (n === 3) { this.power = true; this.say(tr('夜間廣播：主電源已恢復。', 'Night broadcast: main power restored.'), 5, true); } else this.say(q === 1 ? tr(`發電機乖乖地運轉（${n}/3）。`, `The generator behaves itself (${n}/3).`) : tr(`發電機運轉中（${n}/3）。這聲音整層都聽得到。`, `Generator running (${n}/3). The whole floor can hear it.`), 4); this.save('auto'); } }
    for (const g of w.gens) if (!g.on && g !== (press ? hold : null) && g.p > 0) { g.p = Math.max(0, g.p - dt * .5); g.lever.rotation.z = -.9 + g.p * 1.8; if (g.p === 0) g.snd = 0; }
    for (const v of w.valves) if (!v.on && v !== (press ? hold : null) && v.p > 0) { v.p = Math.max(0, v.p - dt * .5); if (v.p === 0) v.snd = 0; } if (z === DRAIN && w.waterG) { const n = w.valves.filter(v => v.on).length; w.waterG.position.y = lerp(w.waterG.position.y, [.34, .22, .11, -.2][n], Math.min(1, dt * .8)) + Math.sin(this.time * 1.1) * .0006; for (const v of w.valves) w.ambient(v.x, v.z, v.uB.value); }
    this.stickStep(dt);
    if (z === SPEC) for (const g of w.gens) w.ambient(g.x, g.z, g.uB.value);
    if (this.exitT > 0) { this.exitT -= dt; this.engT -= dt; const e = w.exit; w.scooter.position.y = Math.abs(Math.sin(this.time * 34)) * .008; w.scooter.userData.lamp.color.set(0xffe2a8); if (this.engT < 0) { this.engT = 3.2; Sound.engine(e); this.lure(e.x, e.z, 45); } if (this.exitT <= 0) { this.exitT = 0; this.say(tr('引擎的聲音穩了。騎上去，下山。', 'The engine settles. Get on and ride.'), 6, true); } }
  },
  audio(dt) {
    const p = this.p; let near = 99, chase = 0, scr = null; for (const m of this.mobs) { const h = this.hot(m), d = m.distTo(p) + (h ? 0 : m.state === 'perch' || m.state === 'sit' || m.x < 0 ? 30 : m.folk || m.asleep || m.name === 'landlord' ? 40 : m.name === 'portrait' && !m.wake ? 40 : m.name === 'bride' || m.name === 'statue' || m.name === 'skin' ? 5 : 0); near = Math.min(near, d); if (h && d < 18) chase = Math.max(chase, m.name === 'wax' ? .5 : 1); if (m.name === 'parade' || m.name === 'funeral') chase = Math.max(chase, d < 9 ? .4 : 0); if (m.name === 'wax' && m.moving) scr = m; if (m.phase === 'call' || m.phase === 'sweep') { near = Math.min(near, 5); chase = Math.max(chase, .35); } }
    this.danger = clamp(1 - (near - 1.5) / 11, 0, 1); Sound.frame({ x: p.x, z: p.z, yaw: p.yaw, world: this.world }, { chase, danger: this.danger, scrape: scr, gaze: this.gaze }); this.hbT = (this.hbT || 0) - dt; if (this.danger > .25 && this.hbT < 0) { this.hbT = 1.15 - this.danger * .62; Sound.heart(this.danger); } this.disT = (this.disT == null ? 12 : this.disT) - dt; if (this.disT < 0) { this.disT = 14 + Math.random() * 22; Sound.distant(); }
  },
  // 室內的霧在 34 公尺外幾乎全黑，遠處的門與家具就不畫，手機比較順
  cullFar() { const w = this.world, p = this.cam.position; if (!w || this.state === 'title') return; w.zoneGroups.forEach((g, k) => { if (g.visible && k !== YARD) for (const o of g.children) { const q = o.position; if ((q.x || q.z) && !o.isLight) o.visible = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 1156; } }); },
  view() { const z = this.state === 'title' ? 0 : this.zone, L = LOOKZ[z]; this.gT = (this.gT || 0) + .016; Gfx.dustStep(this.torch, this.cam, this.gT); Gfx.render(this.scene, this.cam, this.torch, { time: this.gT, wet: WET[z], tint: L[0], lift: L[1], bloom: L[2] }); },
  render(dt = .016) { this.cullFar();
    if (!this.world) return; if (this.state === 'cut') Cut.frame(dt, this.R, this.asp); else if (this.state === 'dex') this.dexRender(dt); else if (!['load', 'lang', 'busy', 'end'].includes(this.state)) { if (this.state !== 'play' && this.state !== 'pad') this.syncCam(.016); this.view(dt); }
    const l = this.state === 'cut' || this.state === 'dex' ? 0 : Math.max(this.lid, 0); if (l !== this._l) { this._l = l; $('lidA').style.transform = `scaleY(${l})`; $('lidB').style.transform = `scaleY(${l})`; }
  },
  showDead() { this.state = 'dead'; this.unlock(); $('black').style.opacity = 0; const d = DEX.find(q => q.id === this.killer.name); $('deadT').textContent = tr(...d.dead); $('deadH').textContent = this.rule(d); this.show('dead'); },
  toTitle() { this.busy(tr('載入中', 'Loading'), () => this.title()); }
}, Items, UI, People);
Game.boot();
