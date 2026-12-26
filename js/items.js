// 道具、互動物件、效果與存檔（會併入 Game）
'use strict';
const ITEM = { coin: ['十元硬幣', 'NT$10 coin'], candy: ['麥芽糖', 'Malt candy'], cake: ['太陽餅', 'Suncake'], slipper: ['藍白拖', 'Blue-white slipper'], snack: ['綠色乖乖', 'Green Kuai Kuai'], bottle: ['玻璃瓶', 'Glass bottle'], amulet: ['平安符', 'Amulet'], batt: ['電池', 'Battery'], red: ['紅包', 'Red envelope'], key: ['機車鑰匙', 'Motorbike key'], gas: ['一桶汽油', 'Can of petrol'], helmet: ['安全帽', 'Helmet'], key5: ['後棟的鑰匙', 'Rear building key'], doc: ['文件', 'Document'] };
const iname = k => tr(...ITEM[k]);
const SAVE = 'yegui.v3.', store = { get(k) { try { return JSON.parse(localStorage.getItem(SAVE + k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(SAVE + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };

const Items = {
  /* ── 擺放 ── */
  placeItems() {
    const w = this.world, r = makeRng(w.seed + 99), rooms = z => r.shuffle(w.rooms.filter(q => q.zone === z && q !== w.start && !q.lvl)), at = (a, i) => a[i % a.length];
    const put = (kind, room, id) => { let s = room.spots.length ? room.spots.splice(r.int(room.spots.length), 1)[0] : null; if (!s) { const c = room.tiles.filter(([i, j]) => !w.block[j * W + i]), [i, j] = r.pick(c); s = { x: (i + .5) * T + r.range(-.12, .12), y: .03, z: (j + .5) * T + r.range(-.12, .12) }; } w.items.push({ kind, id, x: s.x, y: s.y, z: s.z, zone: room.zone, idx: w.items.length }); };
    const Z = ZONES.map((_, k) => rooms(k)); put('card', w.key1, 1); put('card', w.key2, 2); put('card', w.key3, 3); put('doc', w.start, 'memo'); put('batt', w.start);
    [['closure', 'e07', 'imp', 'senior'], ['e31', 'gen', 'hachi', 'doll'], ['zombie', 'longneck', 'vend'], ['girl', 'troop', 'bride'], ['moth', 'kuchi', 'parade'], []].forEach((L, k) => L.forEach((d, i) => put('doc', at(Z[k], i), d)));
    put('doc', w.key2, 'log1'); put('doc', w.key3, 'log2'); put('doc', w.refine, 'refine'); put('doc', w.codeA, 'codeA'); put('doc', w.codeB, 'codeB'); put('doc', w.codeB, 'log3'); put('doc', w.dean, 'statue'); put('doc', w.dean, 'forb'); put('key5', w.dean);
    const P = r.shuffle(w.parts.filter(q => q !== w.dean)); ['key', 'gas', 'helmet'].forEach((n, i) => put(n, P[i]));
    const loot = [{ batt: 2, bottle: 2, coin: 3, cake: 1 }, { batt: 4, bottle: 5, coin: 2, snack: 1, cake: 1, slipper: 1 }, { batt: 3, bottle: 2, coin: 3, candy: 1, cake: 1 }, { batt: 4, bottle: 3, coin: 1, cake: 1, slipper: 1 }, { batt: 3, bottle: 2, coin: 2, candy: 1, cake: 1, slipper: 1 }, { batt: 3, bottle: 1, cake: 1 }];
    loot.forEach((L, k) => { let n = 3; for (const t in L) for (let i = 0; i < L[t]; i++) put(t, at(Z[k], n++)); });
    const h = []; for (let j = zoneTop(3); j < zoneTop(3) + ZI; j++) for (let i = 1; i < W - 1; i++) if (w.at(i, j) === HALL && !w.block[j * W + i] && Math.hypot(i - w.gateX[2], j - zoneTop(3)) > 9 && !DIRS.some(([a, b]) => w.at(i + a, j + b) === DOOR)) h.push([i, j]); const [i, j] = r.pick(h); w.items.push({ kind: 'red', x: (i + .5) * T, y: .02, z: (j + .5) * T, zone: 3, idx: w.items.length });
    put('doc', at(Z[0], 4), 'order'); put('doc', at(Z[2], 3), 'ledger');
  },
  itemMesh(it) {
    const g = new THREE.Group(), w = this.world, uB = { value: new THREE.Color() }; w.ambient(it.x, it.z, uB.value); uB.value.addScalar(.05); const M = (c, o) => liveMat(Object.assign({ color: lin(c) }, o), uB), A = (geo, m, x = 0, y = 0, z = 0) => { const q = part(geo, m, x, y, z); g.add(q); return q; }, B = (...a) => new THREE.BoxGeometry(...a), C = (...a) => new THREE.CylinderGeometry(...a), E = (c, k = .22) => M(c, { emissive: lin(c), emissiveIntensity: k });
    switch (it.kind) {
      case 'card': { const c = w.cardCol[it.id]; A(B(.2, .012, .13), M('#e8e2d2', { emissive: lin(c), emissiveIntensity: .25 }), 0, .01); A(B(.2, .014, .04), new THREE.MeshBasicMaterial({ color: lin(c) }), 0, .011, -.035); break; }
      case 'batt': for (const s of [-.04, .04]) { A(C(.03, .03, .13, 12), M('#2c2f30', { metalness: .4 }), s, .07); A(C(.031, .031, .04, 12), E('#c0552d'), s, .11); A(C(.012, .012, .02, 8), M('#ccc'), s, .145); } break;
      case 'bottle': { const m = M('#6d8a80', { transparent: true, opacity: .7, roughness: .08 }); A(C(.045, .045, .17, 14), m, 0, .085); A(C(.018, .043, .06, 12), m, 0, .2); A(C(.018, .018, .06, 10), m, 0, .255); break; }
      case 'coin': for (let i = 0; i < 3; i++) A(C(.032, .032, .007, 22), M('#b9b7ae', { metalness: .8, roughness: .3, emissive: lin('#777468'), emissiveIntensity: .25 }), i * .03 - .03, .005 + i * .007, i % 2 * .03); break;
      case 'candy': A(C(.05, .045, .1, 16), M('#b8792a', { transparent: true, opacity: .85, roughness: .1, emissive: lin('#7a4310'), emissiveIntensity: .3 }), 0, .05); A(C(.053, .053, .025, 16), M('#8d2a20'), 0, .11); break;
      case 'cake': A(C(.075, .08, .025, 24), E('#c99b52', .2), 0, .015); A(C(.05, .07, .01, 24), M('#dcb469'), 0, .032); A(B(.19, .004, .19), M('#d9d2bd'), 0, .002); break;
      case 'slipper': A(B(.1, .025, .26), M('#e6e4da'), 0, .013); A(B(.1, .008, .26), M('#2c5fa0'), 0, .004); for (const s of [-1, 1]) { const q = A(B(.018, .015, .13), E('#2c5fa0', .2), s * .025, .045, -.04); q.rotation.set(-.3, s * .4, 0); } break;
      case 'snack': A(new THREE.PlaneGeometry(.2, .25), M('#fff', { map: Tex.text([[tr('乖乖', 'KUAI KUAI'), tr(1, 0) ? 74 : 30, 90, tr(1, 0) ? 26 : 12], [tr('五香', 'quiet, please'), tr(1, 0) ? 34 : 24, 160, tr(1, 0) ? 62 : 14]], 200, 250, '#2f7a35', '#f3e9c0'), side: 2 }), 0, .125); A(B(.17, .2, .05), E('#2f7a35', .15), 0, .1, -.03); break;
      case 'red': A(B(.11, .008, .2), E('#a01410', .35), 0, .006); A(B(.04, .01, .04), E('#b8923c', .3), 0, .007); break;
      case 'key': case 'key5': { const c = it.kind === 'key' ? '#b9a25a' : '#a33327', m = M(c, { metalness: .7, roughness: .35, emissive: lin(c), emissiveIntensity: .3 }), t = A(new THREE.TorusGeometry(.028, .008, 8, 18), m, 0, .01); t.rotation.x = Math.PI / 2; A(B(.012, .008, .09), m, 0, .01, .07); A(B(.03, .008, .01), m, .012, .01, .1); A(B(.06, .006, .09), E(it.kind === 'key' ? '#d8cfb4' : '#7a1712'), -.06, .005, -.03); break; }
      case 'gas': A(B(.22, .3, .13), E('#8e2018', .15), 0, .15); A(C(.03, .03, .06, 12), M('#222'), .06, .33); A(B(.12, .03, .03), M('#8e2018'), -.03, .34); break;
      case 'helmet': { const h = A(new THREE.SphereGeometry(.14, 24, 16, 0, 6.283, 0, 1.75), M('#c9c4b4', { roughness: .25, emissive: lin('#6b675c'), emissiveIntensity: .2, side: 2 }), 0, .1); h.scale.set(.9, .95, 1.1); A(C(.128, .13, .02, 24), M('#7d1c16'), 0, .08).scale.z = 1.12; break; }
      default: A(B(.23, .008, .32), M('#dcd5c2', { emissive: lin('#8d8672'), emissiveIntensity: .22 }), 0, .005); for (let i = 0; i < 6; i++) A(B(.16 - (i % 3) * .02, .002, .008), M('#444'), -.01, .01, -.1 + i * .035); A(B(.05, .003, .03), M('#a52a20'), .07, .01, -.13);
    }
    g.position.set(it.x, it.y, it.z); g.rotation.y = it.x * 7; w.zoneGroups[it.zone].add(g); it.mesh = g;
  },
  // 建好一區時，把還沒被拿走的東西擺出來
  dressZone(k) { this.world.buildZone(k); for (const it of this.world.items) if (it.zone === k && !it.mesh) this.itemMesh(it); },

  take(it) {
    const w = this.world, p = this.p, V = this.inv; if (it.kind === 'red') { this.ask(tr('地上有一個紅包，摸起來裡面有頭髮。要撿嗎？', 'A red envelope on the floor. You can feel hair inside. Take it?'), [[tr('撿起來', 'Take it'), 1], [tr('不要撿', 'Leave it'), 0]], 0, v => { if (v === 1) { this.pull(it); V.red = 1; V.coin += 3; Sound.suona(); this.say(tr('紅包裡有三枚十元硬幣，一撮頭髮，還有一張寫著你名字的紅紙。', 'Inside: three coins, a lock of hair, and a slip of red paper with your name on it.'), 6); this.addMob(Bride, 12); } }); return; }
    this.pull(it);
    if (it.kind === 'card') { p.card = Math.max(p.card, it.id); Sound.pick(); this.say(tr(`取得 ${it.id} 級門禁卡。`, `Got the Level ${it.id} keycard.`), 3); this.noise(p.x, p.z, 3); if (it.id === 1) { this.addMob(Wax, 9); this.addMob(Senior, 12); this.later(1.8, () => { Sound.crack(this.mobs[0]); this.say(tr('外面傳來拖行的刮擦聲。', 'Something scrapes along the hallway outside.'), 4); }); } if (it.id === 2) this.addMob(Imp, 12); this.save('auto'); }
    else if (it.kind === 'batt') { p.batt = Math.min(1, p.batt + .5); Sound.pick(); this.say(tr('換上新電池。', 'Fresh batteries.'), 2); }
    else if (it.kind === 'doc') this.read(it.id);
    else this.gain(it.kind);
  },
  pull(it) { this.world.items.splice(this.world.items.indexOf(it), 1); if (it.mesh) { it.mesh.parent.remove(it.mesh); disposeTree(it.mesh); } },
  gain(k, n = 1) {
    this.inv[k] = (this.inv[k] || 0) + n; Sound[k === 'coin' ? 'coin' : 'pick']();
    const why = { bottle: isTouch ? tr('按「丟」可以引開聲音敏感的東西。', 'Tap Throw to lure things that hunt by sound.') : tr('按 G 或滑鼠右鍵丟出，可以引開聲音敏感的東西。', 'Press G or right-click to throw. Lures things that hunt by sound.'), slipper: tr('丟中會讓怪物愣住幾秒。阿嬤的傳統武器。', "A direct hit stuns a monster for a few seconds. Grandma's weapon of choice."), cake: isTouch ? tr('台中名產。按「吃」恢復體力。', 'A Taichung specialty. Tap Eat to restore stamina.') : tr('台中名產。按 R 吃掉，恢復體力。', 'A Taichung specialty. Press R to eat and restore stamina.'), snack: tr('放在發電機上，機器會安靜一點。要綠色的才有用。', 'Leave it on a generator and the machine behaves. Only the green ones work.'), candy: tr('有些東西喜歡吃糖。', 'Some things like sweets.'), coin: tr('可以用在販賣機和夾娃娃機。', 'For vending machines and claw machines.'), amulet: tr('可以擋下一次死亡。', 'Blocks one death.'), key5: tr('鑰匙牌上寫著：後棟，不要開。', 'The tag reads: Rear building. Do not open.') }[k];
    this.say(tr('取得', 'Got: ') + iname(k) + tr('。', '. ') + (why || ''), 4); if (['key', 'gas', 'helmet', 'key5'].includes(k)) this.save('auto');
  },
  noteDoc(id) { if (!this.docs.includes(id)) this.docs.push(id); for (const d of DEX) if (d.doc === id) this.markDex(d.id, 2); },

  /* ── 互動物件 ── */
  useLabel(u) {
    const used = this.used.has(u.id), V = this.inv; switch (u.kind) {
      case 'vend': return tr('使用販賣機（十元）', 'Use the vending machine (NT$10)'); case 'claw': return tr('夾娃娃（十元）', 'Play the claw machine (NT$10)'); case 'tv': return used ? null : tr('打開電視', 'Turn on the TV'); case 'phone': return tr('拿起話筒', 'Pick up the receiver'); case 'radio': return tr('打開收音機', 'Turn on the radio'); case 'map': return used ? null : tr('看樓層平面圖', 'Read the floor plan'); case 'clock': return tr('看時鐘', 'Look at the clock'); case 'mirror': return used ? null : tr('照鏡子', 'Look in the mirror');
      case 'search': return used ? null : tr('翻找', 'Search'); case 'refine': return tr('操作齒輪機', 'Operate the clockwork machine'); case 'altar': return V.red ? tr('把紅包放回供桌', 'Return the red envelope') : null; case 'shrine': return used ? null : tr('向土地公擲筊', 'Cast moon blocks to the Earth God'); case 'bell': return this.bellT > 0 ? null : tr('敲校鐘，引開牠們', 'Ring the school bell as a lure'); case 'roll': return this.rollDone ? null : tr('按住：把自己的名字劃掉', 'Hold: cross out your name'); case 'scooter': return this.exitT > 0 ? tr(`熱車中，還要 ${Math.ceil(this.exitT)} 秒`, `Warming up: ${Math.ceil(this.exitT)} s`) : this.exitT != null ? tr('騎上機車下山', 'Ride down the mountain') : tr('發動機車', 'Start the motorbike');
    } return null;
  },
  coin() { if (this.inv.coin > 0) { this.inv.coin--; Sound.coin(); return true; } Sound.deny(); this.say(tr('沒有十元硬幣。櫃子和抽屜裡也許有。', 'You have no coins. Try cabinets and drawers.'), 3); return false; },
  useThing(u) {
    const p = this.p, V = this.inv, fx = this.fx, w = this.world, R = Math.random(), done = () => this.used.add(u.id);
    switch (u.kind) {
      case 'search': { done(); Sound.paper(); this.noise(u.x, u.z, 4); const r = makeRng(w.seed * 7 + u.id * 31)(); if (r < .3) this.gain('coin'); else if (r < .44) { p.batt = Math.min(1, p.batt + .35); Sound.pick(); this.say(tr('找到一顆半滿的電池。', 'Found a half-used battery.'), 2.5); } else if (r < .58) this.gain('bottle'); else if (r < .68) this.gain('cake'); else if (r < .77) this.gain('candy'); else if (r < .82) this.gain('slipper'); else if (r < .86) this.gain('snack'); else if (r < .93) { this.shake = .5; Sound.sting(); this.noise(p.x, p.z, 12); this.say(tr('一隻蟑螂飛起來，直接撞在你臉上。', 'A cockroach takes flight and lands on your face.'), 3.5); } else this.say(tr('只有過期的點名條。', 'Nothing but expired attendance slips.'), 2.5); break; }
      case 'vend': if (!V.coin) { this.coin(); break; } this.ask(tr('禁物 294。鍵盤上可以打任何東西，已經有人按過的鍵特別亮。', 'Object 294. The keypad takes any request. Some keys are worn shiny.'), [[tr('珍珠奶茶', 'Bubble tea'), 1], [tr('金門高粱', 'Kaoliang liquor'), 2], [tr('眼藥水', 'Eye drops'), 3], [tr('不想死', '"Not dying"'), 4], [tr('先不要', 'Never mind'), 0]], 0, v => { if (!v) return; this.coin(); Sound.machine(u); this.noise(u.x, u.z, 8); this.later(2.2, () => { Sound.eat(); if (v === 1) { fx.boost = 30; this.say(tr('全糖。你覺得可以跑到天亮，大概三十秒。', 'Full sugar. You could run till dawn, or for about thirty seconds.'), 5); } if (v === 2) { fx.dry = 40; this.say(tr('五十八度。眼睛完全不想眨了，地板在晃。', '58 percent. You no longer need to blink. The floor sways.'), 5); } if (v === 3) { fx.bright = 40; this.say(tr('黑暗變得很清楚。有些東西也是。', 'The dark becomes very clear. So do some other things.'), 5); } if (v === 4) { V.amulet++; fx.reveal = 45; Sound.sting(); this.say(tr('杯子是空的。你不會死，下一次。但是現在它們都知道你在哪裡。', 'The cup is empty. You will not die, next time. But now they all know where you are.'), 6); } }); }); break;
      case 'claw': if (!this.coin()) break; Sound.machine(u); this.noise(u.x, u.z, 9); this.later(2.4, () => { const k = R < .2 ? 'bottle' : R < .36 ? 'slipper' : R < .5 ? 'snack' : R < .64 ? 'candy' : R < .74 ? 'cake' : ''; if (k) this.gain(k); else if (R < .87 && !this.mobs.some(m => m.name === 'doll')) { Sound.giggle(u); this.say(tr('夾到一個鈕扣眼睛的布娃娃。你一低頭，它就不見了。', 'You win a cloth doll with button eyes. You glance down, and it is gone.'), 5); this.addMob(Doll, 8); } else this.say(tr('爪子鬆了一下。跟每一台夾娃娃機一樣。', 'The claw goes limp at the last second. Like every claw machine.'), 3); }); break;
      case 'tv': done(); Sound.tvOn(u); fx.xray = 14; this.noise(u.x, u.z, 20); this.say(tr('雪花裡是監視器畫面，看得到它們在哪。電視的聲音也很大。', 'Security footage in the static. You can see where they are. The TV is also very loud.'), 5); this.map = false; this.toggleMap(); break;
      case 'mirror': done(); fx.xray = 16; Sound.whisper(); if (R < .45 && this.zone !== YARD && !this.mobs.some(m => m.name === 'senior')) { this.addMob(Senior, 6); this.blackout(3); this.say(tr('鏡子裡看得到它們的位置。鏡子裡的你身後，多了一個人。', 'The mirror shows where they are. There is one more person behind your reflection.'), 6); } else this.say(tr('鏡子裡的走廊有它們的影子。打開地圖看位置。', 'Their shadows move in the mirrored hallway. Open the map to see where.'), 5); break;
      case 'phone': { Sound.dial(u); this.noise(u.x, u.z, 5); this.later(1.6, () => { if (R < .3) { Sound.po(null, 3); this.say(tr('話筒裡只有：「啵、啵、啵。」', 'The receiver says only: "Po. Po. Po."'), 4); this.noise(u.x, u.z, 22); return; } this.say(this.hint(), 7); }); break; }
      case 'radio': Sound.radioSong(u); this.lure(u.x, u.z, 18); this.say(pick([tr('收音機在播老歌。主持人說：「現在時間，一點四十七分。」', 'An old song plays. The host says: "The time is now 1:47."'), tr('「山區大霧，請用路人減速慢行，後座乘客請繫好安全帶。」你沒有後座乘客。', '"Heavy fog in the mountains. Drive slowly. Back-seat passengers, buckle up." You have no back seat.'), tr('收音機說：「深夜還在做實驗的同學，辛苦了。這首歌送給你。」', '"To the student still in the lab at this hour: well done. This one is for you."')]), 6); break;
      case 'map': { done(); const J = zoneTop(this.zone); for (let j = J; j < J + ZI; j++) for (let i = 1; i < W - 1; i++) if (w.at(i, j)) this.seen[j * W + i] = 1; Sound.paper(); this.say(tr('記住了這一區的配置。', 'You memorise the layout of this area.'), 3); this.map = false; this.toggleMap(); break; }
      case 'clock': this.say(tr('停在一點四十七分。沒有人調過它。你安靜地站了一會兒。', 'Stopped at 1:47. No one has ever reset it. You stand quietly for a moment.'), 5); break;
      case 'shrine': { Sound.poe(); this.later(.9, () => { if (R < .5) { done(); this.gain('amulet'); this.say(tr('聖筊。土地公給你一張平安符。', 'One flat, one round: yes. The Earth God grants you an amulet.'), 5); } else if (R < .8) this.say(tr('笑筊。土地公笑而不答，再問一次。', 'Both flat: he only laughs. Ask again.'), 4); else { this.blackout(7); Sound.sting(); this.say(tr('陰筊。神明不肯，燈全滅了。', 'Both round: no. Every light goes out.'), 4); } }); break; }
      case 'bell': this.bellT = 45; Sound.handBell(u); this.lure(u.x, u.z, 45); this.say(tr('鐘聲傳遍整座校園。它們正往司令台走，快離開。', 'The bell carries across the campus. They are heading for the platform. Move.'), 4); break;
      case 'altar': V.red = 0; Sound.chime(); this.say(tr('你把紅包放回供桌，說了對不起。身後的嗩吶聲停了。', 'You return the envelope and say you are sorry. The horn behind you falls silent.'), 5); { const i = this.mobs.findIndex(m => m.name === 'bride'); if (i >= 0) { this.mobs[i].remove(); this.mobs.splice(i, 1); } } break;
      case 'refine': this.refineMenu(u); break;
      case 'scooter': this.scooter(u); break;
    }
  },
  refineMenu(u) {
    const p = this.p, V = this.inv, o = []; if (p.card === 3) o.push([tr('3 級卡，精細', 'Level 3 card, Fine'), 1], [tr('3 級卡，超精細', 'Level 3 card, Very Fine'), 2]); if (V.coin) o.push([tr('硬幣，一比一', 'Coin, 1:1'), 3], [tr('硬幣，粗糙', 'Coin, Rough'), 4]); o.push([tr('離開', 'Leave'), 0]);
    this.ask(tr('禁物 914。左邊放入，右邊取出，中間的齒輪還是溫的。', 'Object 914. In on the left, out on the right. The gears in the middle are still warm.'), o, 0, v => {
      if (!v) return; if (v > 2) V.coin--; Sound.machine(u); this.noise(u.x, u.z, 24); this.say(tr('齒輪開始轉動。', 'The gears begin to turn.'), 4);
      this.later(5.6, () => { Sound.ok(); if (v < 3) { p.card = 4; this.addMob(LongNeck, 12); if (v === 2) { V.amulet++; Sound.sting(); const z = this.mobs.find(m => m.name === 'zombie'); if (z) { z.x = p.x; z.z = p.z; const q = z.randomGoal(5, p); z.spawnFar(6); z.last = { x: p.x, z: p.z }; z.state = 'chase'; z.t = 6; } this.say(tr('4 級卡，外加一張平安符。門外傳來跳躍的聲音，越來越近。', 'A Level 4 card, plus an amulet. Outside, something hops closer.'), 6); } else this.say(tr('取得 4 級門禁卡。某個房間裡，有人伸長了脖子。', 'Got the Level 4 keycard. In some room, someone stretches her neck.'), 6); this.save('auto'); }
        else if (v === 3) { if (Math.random() < .5) this.gain('candy'); else this.gain('cake'); } else this.gain('bottle'); });
    });
  },
  scooter(u) {
    const V = this.inv, miss = ['key', 'gas', 'helmet'].filter(k => !V[k]); if (this.exitT > 0) return; if (this.exitT != null) { this.finish(); return; }
    if (miss.length) { Sound.kick(u); this.say(tr('還缺：', 'Still missing: ') + miss.map(iname).join(tr('、', ', ')) + tr('。', '.'), 4); return; }
    this.exitT = 40; this.engT = 0; Sound.engine(u); this.addMob(Parade, 14); this.say(tr('打檔車發動了，要熱車四十秒。山路的方向亮起了燈籠。', 'The engine catches. It needs forty seconds to warm up. Lanterns appear along the mountain road.'), 7);
  },
  hint() {
    const w = this.world, n = q => q.label + ' ' + rname(q), V = this.inv, p = this.p, z = this.zone; let t;
    if (z === 0) t = p.card < 1 ? tr(`1 級卡在 ${n(w.key1)}。`, `The Level 1 card is in ${n(w.key1)}.`) : p.card < 2 ? tr(`保全室是 ${n(w.key2)}。`, `Security is ${n(w.key2)}.`) : tr('氣密門在南邊，紅色的那扇。', 'The airlock is on the south side. The red door.');
    else if (z === 1) t = p.card < 3 ? tr(`3 級卡在 ${n(w.key3)}。`, `The Level 3 card is in ${n(w.key3)}.`) : tr('發電機的拉桿要壓到底。', 'Hold the generator lever all the way.');
    else if (z === 2) t = p.card < 4 ? tr(`把卡片放進 ${n(w.refine)}。`, `Put the card into ${n(w.refine)}.`) : tr('往南走，別看天花板。', 'Go south. Do not look at the ceiling.');
    else if (z === 3) t = !this.docs.includes('codeA') ? tr(`上聯在 ${n(w.codeA)}。`, `The upper slip is in ${n(w.codeA)}.`) : tr(`下聯在 ${n(w.codeB)}。`, `The lower slip is in ${n(w.codeB)}.`);
    else if (z === 4) { const it = w.items.find(i => ['key', 'gas', 'helmet'].includes(i.kind)); const q = it && w.rooms[w.roomAt[Math.floor(it.z / T) * W + Math.floor(it.x / T)]]; t = q ? tr(`${iname(it.kind)}在${rname(q)}。`, `The ${iname(it.kind).toLowerCase()} is in the ${rname(q)}.`) : tr('車在校門口，快走。', 'The bike is at the gate. Go.'); }
    else t = tr(`點名簿在 ${n(w.inst)}。快點，要打鐘了。`, `The roll book is in ${n(w.inst)}. Hurry. The bell is about to ring.`);
    return tr('話筒裡是學長的聲音：「', "Your senior's voice on the line: \"") + t + tr('」', '"');
  },
  lure(x, z, r) { this.noise(x, z, r); for (const m of this.mobs) if (!m.mad && m.state !== 'chase' && m.state !== 'rage' && m.distTo({ x, z }) < r * 1.6 && !['moth', 'doll', 'longneck'].includes(m.name)) { m.goal = { x, z }; m.waitT = 0; } },
  blackout(t) { this.darkT = Math.max(this.darkT || 0, t); },
  later(t, f) { this.timers.push({ t, f }); },
  eat() { if (this.state !== 'play') return; if (!this.inv.cake) { this.say(tr('沒有太陽餅了。', 'No suncakes left.'), 2); return; } this.inv.cake--; Sound.eat(); this.p.stam = 1; this.p.tired = false; this.fx.crash = 0; this.noise(this.p.x, this.p.z, 3); this.say(tr('酥皮掉了一地。體力恢復了。', 'Flaky crumbs everywhere. Stamina restored.'), 3); },
  effects(dt) {
    const fx = this.fx, p = this.p, was = Object.assign({}, fx); for (const k in fx) fx[k] = Math.max(0, fx[k] - dt); const end = k => was[k] > 0 && fx[k] === 0;
    if (end('boost')) { fx.crash = 18; this.say(tr('糖分退了，腿像灌了水泥。', 'The sugar wears off. Your legs turn to concrete.'), 4); } if (end('bright')) { fx.flick = 14; this.say(tr('眼前一陣一陣發黑。', 'Your vision pulses dark.'), 4); }
    if (fx.boost > 0) p.stam = 1; if (fx.crash > 0) p.stam = Math.min(p.stam, .25); if (fx.reveal > 0) { this.revT = (this.revT || 0) - dt; if (this.revT < 0) { this.revT = 4; this.lure(p.x, p.z, 60); } }
    this.darkT = Math.max(0, (this.darkT || 0) - dt); this.bellT = Math.max(0, (this.bellT || 0) - dt); for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; q.t -= dt; if (q.t <= 0) { this.timers.splice(i, 1); q.f(); if (this.state !== 'play') return; } }
  },
  throwItem() {
    const p = this.p, V = this.inv; if (this.state !== 'play' || p.hidden) return; const aim = this.mobs.some(m => m.distTo(p) < 10 && this.canSee(m, m.headY)), k = V.slipper && (aim || !V.bottle) ? 'slipper' : V.bottle ? 'bottle' : ''; if (!k) return; V[k]--;
    const m = k === 'bottle' ? part(new THREE.CylinderGeometry(.03, .045, .24, 10), new THREE.MeshStandardMaterial({ color: lin('#8fb0a4'), roughness: .1 })) : part(new THREE.BoxGeometry(.1, .03, .26), new THREE.MeshStandardMaterial({ color: lin('#2c5fa0') })), c = Math.cos(p.pitch), v = 11; this.scene.add(m); this.shots.push({ k, m, x: p.x, y: p.eye - .1, z: p.z, vx: -Math.sin(p.yaw) * c * v, vy: Math.sin(p.pitch) * v + 2, vz: -Math.cos(p.yaw) * c * v }); Sound.burst({ f: 900, type: 'bandpass', d: .16, v: .2, a: .05 });
  },
  shotsStep(dt) {
    const w = this.world; for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; s.vy -= 12 * dt; const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; s.y += s.vy * dt; const hit = this.mobs.find(m => m.distTo({ x: nx, z: nz }) < .65 && s.y < 2.4 && (m.y || 0) < 2);
      if (hit && s.k === 'slipper') { hit.stun = 5; Sound.burst({ f: 1500, type: 'bandpass', d: .09, v: 1.6, src: hit }); this.say(tr('啪。正中臉部，它愣住了。', 'Smack. Right in the face. It is stunned.'), 3); }
      if (hit || w.solidAt(nx, nz, s.y) || s.y < .05 || s.y > (this.zone === YARD ? 9 : H)) { if (s.k === 'bottle') { Sound.glass(s); this.noise(s.x, s.z, 22); } else if (!hit) this.noise(s.x, s.z, 8); this.scene.remove(s.m); disposeTree(s.m); this.shots.splice(i, 1); continue; } s.x = nx; s.z = nz; s.m.position.set(s.x, s.y, s.z); s.m.rotation.x += dt * 14; }
  },

  /* ── 存檔：自動一格、手動三格 ── */
  snapshot() { const w = this.world, p = this.p; return { v: 3, seed: w.seed, zone: this.zone, diff: this.diffId, time: this.stats.time, deaths: this.stats.deaths, docs: this.docs.slice(), card: p.card, batt: p.batt, inv: Object.assign({}, this.inv), items: w.items.map(i => i.idx), used: [...this.used], gens: w.gens.map(g => g.on ? 1 : 0), doors: w.doors.map((d, i) => d.lvl && !d.gate && d.unlocked ? i : -1).filter(i => i >= 0), power: this.power, roll: this.rollDone, x: p.x, z: p.z, yaw: p.yaw, seen: Array.from({ length: ZI + 3 }, (_, j) => { let s = ''; for (let i = 0; i < W; i++) s += this.seen[(zoneTop(this.zone) + j - 1) * W + i]; return parseInt(s, 2).toString(36); }), when: Date.now() }; },
  save(slot) { if (this.exitT != null) return false; const s = this.snapshot(); if (slot === 'auto') { this.saved = s; this.savedT = 2.5; } return store.set(slot, s); },
  canSave() { return this.exitT == null && !this.p.hidden && !this.mobs.some(m => this.hot(m) && m.distTo(this.p) < 16) && (this.danger || 0) < .55; },
  slots() { return ['auto', 'slot1', 'slot2', 'slot3'].map(k => ({ k, s: store.get(k) })); },
  slotText({ k, s }) { const n = k === 'auto' ? tr('自動存檔', 'Autosave') : tr('存檔 ', 'Slot ') + k.slice(4); if (!s) return [n, tr('空的', 'Empty')]; const d = new Date(s.when), z = v => String(v).padStart(2, '0'); return [n + tr('　', '  ') + zname(s.zone), `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}　${tr('遊玩', 'Played')} ${Math.floor(s.time / 60)} ${tr('分', 'min')}　${tr(...DIFF[s.diff].name)}`]; },
  restore(s) {
    const w = this.world, p = this.p; const keep = new Set(s.items); w.items = w.items.filter(i => keep.has(i.idx)); this.used = new Set(s.used); w.gens.forEach((g, i) => { if (s.gens[i]) { g.on = true; g.p = 1; g.lamp.color.set(0x55dd99); g.lever.rotation.z = .9; } }); for (const i of s.doors) w.doors[i].unlocked = true; Object.assign(this.inv, s.inv); p.card = s.card; p.batt = Math.max(.3, s.batt); this.power = s.power; this.rollDone = s.roll; w.version++;
    s.seen.forEach((r, j) => { const b = parseInt(r, 36).toString(2).padStart(W, '0'); for (let i = 0; i < W; i++) if (b[i] === '1') this.seen[(zoneTop(s.zone) + j - 1) * W + i] = 1; });
  }
};
