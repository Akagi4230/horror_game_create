# 夜間守則 Night Rules

**[▶ 開始玩 Play now](https://akagi4230.github.io/horror_game_create/)**

第一人稱 3D 恐怖逃脫遊戲，用瀏覽器就能玩，支援電腦與手機，中文／英文。

你是生科所的研究生，臨時被派到南投霧社附近的山裡，從台14線轉進一條鄉道，開到底就是霧嶺。這裡先是原住民的村莊，後來是日本村、軍營、高中、收容禁書與禁物的地方，現在叫生物研究所。每出一次事，就換一塊招牌。守則說十一點後停止實驗，現在是凌晨一點四十七分。大門十一點就上鎖，保全在裡面睡死了，怎麼叫都不醒。你撿到一張地圖，研究所的另一邊還有一個出口。

八區地圖、36 種各有規則的怪物、57 份文件、四個撐不到天亮的活人、三種結局。

A first-person 3D horror escape game that runs in the browser, on desktop and mobile, in Chinese and English. It is set near Wushe in Nantou, Taiwan, on ground that has been an Indigenous village, a Japanese village, an army camp, a high school, a store for banned books and objects, and now an institute of biology. Eight zones, 36 monsters that each follow their own rule, 57 documents, four living people who will not see the morning, and three endings.

## 實際畫面 Screenshots

| | |
| --- | --- |
| ![研究棟走廊](docs/res-hall.jpg) | ![培育區](docs/lab.jpg) |
| ![國家禁物庫](docs/vault.jpg) | ![舊軍用坑道](docs/tunnel.jpg) |
| ![鬼學姐](docs/senior.jpg) | ![裂口女](docs/kuchi.jpg) |
| ![異形教官](docs/instructor.jpg) | ![黃色雨衣](docs/raincoat.jpg) |

建議戴耳機。含突然的巨響、閃爍與驚嚇畫面。
Headphones recommended. Contains sudden loud sounds, flashing and jump scares.

## 操作 Controls

| 按鍵 Key | 動作 Action |
| --- | --- |
| W A S D | 移動 Move |
| 滑鼠 Mouse | 轉頭 Look |
| Shift | 跑步 Run |
| C | 蹲下 Crouch |
| E / 左鍵 Left click | 互動 Interact |
| 空白鍵 Space | 眨眼 Blink |
| Q | 憋氣 Hold breath |
| F | 手電筒 Flashlight |
| G / 右鍵 Right click | 丟或用手上的東西 Throw or use the item in hand |
| T / 滾輪 Wheel | 換手上的東西 Switch item |
| R | 吃東西 Eat |
| M | 地圖 Map |
| P / Esc | 暫停、存檔 Pause, save |

手機用螢幕上的按鈕。On mobile, use the on-screen buttons.

畫面太慢的話，在暫停選單把畫質改成「低」。If the game runs slowly, set Graphics to Low in the pause menu.

## 在自己的電腦執行 Run locally

不需要安裝或編譯。在這個資料夾執行 `python3 -m http.server`，再用瀏覽器打開 `http://localhost:8000`。

No build step. Run `python3 -m http.server` in this folder and open `http://localhost:8000`.

## 授權 License

本遊戲依 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 釋出，因為部分設定改編自 SCP Wiki。
This game is released under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) because parts of it adapt ideas from the SCP Wiki:

- [SCP-914 "The Clockworks"](https://scp-wiki.wikidot.com/scp-914) by Dr Gears
- [SCP-294 "The Coffee Machine"](https://scp-wiki.wikidot.com/scp-294) by Arcibi
- [SCP-173 "The Sculpture"](https://scp-wiki.wikidot.com/scp-173) by Moto42 (rule only, original design)

3D 使用 [three.js](https://threejs.org/) r128（MIT，見 `lib/three-LICENSE.txt`）。
人物的基礎模型與部分衣服、頭髮、皮膚材質改自 [MakeHuman](http://www.makehumancommunity.org/)（CC0）。Base human meshes and some clothes, hair and skin textures are adapted from MakeHuman (CC0).
怪物的身體、頭與衣服改自 Sketchfab 上以 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 分享的模型（在 Blender 裡重新綁骨架、改比例、重畫顏色並組合），這些部分維持 CC BY 4.0。The monsters are adapted from models shared on Sketchfab under CC BY 4.0 (re-rigged, reshaped, repainted and combined in Blender); those parts stay under CC BY 4.0.

- [Creepy Lady Bust Statue Scan](https://sketchfab.com/3d-models/780e3b32b5554bbc90a495b246221286) by alex.toporowicz
- [zombie Butcher](https://sketchfab.com/3d-models/c3066d1fded84c9997d5d95492710cf6) by antx
- [Horror mask](https://sketchfab.com/3d-models/c548becf104644dd802e158848c8f6b4) by Bulat.Shakirov
- [a set of clothes "maniac's cloak" HIGH POLY](https://sketchfab.com/3d-models/880bea7e2614458194e72acebe23f652) by DEYMAR
- [Male Full Body Ecorche](https://sketchfab.com/3d-models/ab11ebff89224f03bd75efede1164cf6) by Diego Luján García
- [Crawling mutated human](https://sketchfab.com/3d-models/a87532a3e89947159cc1303008c06eaf) by Elisey
- [ZOMBIE](https://sketchfab.com/3d-models/45ab99f3bd4648b7b445898372d47510) by hask191919
- [Village head](https://sketchfab.com/3d-models/600e821c90e74cc8ae1bb078609327f0) by Hipuff
- [Zombie](https://sketchfab.com/3d-models/a90cff35ea3e490786ae7be0863acacd) by Izaskun_Arraiz
- [Nosferatu](https://sketchfab.com/3d-models/c69a5ce4d6144dc6a47203817f28721c) by jau
- [zombie](https://sketchfab.com/3d-models/c70594d211fc43ffb9a043956d82d78d) by jhon pulecio
- [Zombie Head](https://sketchfab.com/3d-models/f9598fedee9f43ad9c8e90345aef1590) by Jonathan Baker
- [Lady of the Asylum](https://sketchfab.com/3d-models/03c5802f43bb4fa7b7aef87ae290b9e6) by Kelo
- [.fuse female zombie 1](https://sketchfab.com/3d-models/98415df5d3124381a46ccef5c2e02b71) by Leonardo Carvalho
- [Scary Ghost - #3December2020 Day18](https://sketchfab.com/3d-models/317f12294b6f4fd5ba6a99153caf99e6) by LordDiego
- [Horror Doll](https://sketchfab.com/3d-models/5c9c1294796144249021535eea25aef2) by Lukas Bobor
- [Clothes test set](https://sketchfab.com/3d-models/bd8d71dbe5044597bce5ca25358acc62) by mahrcheen
- [Blobb Man](https://sketchfab.com/3d-models/c65bfc754c93428b9b9aecbddaa8275e) by Robin.Mikalsen
- [Zombie Woman](https://sketchfab.com/3d-models/4cd9c13dabcc4181b4546e976e444068) by samsikua
- [ManThing](https://sketchfab.com/3d-models/afad51522f28489aa4ce7f50caf0cf66) by Shedmon
- [Scary Creature](https://sketchfab.com/3d-models/b996bf84da3d49edb52202cb4fab457c) by Shedmon
- [WW2 US Army Ranger](https://sketchfab.com/3d-models/dcbe89cd5de243af8e4677b769a831c6) by Tactical_Gamer
- [[ENTRY] Sketchfab Texturing #ZombieChallenge](https://sketchfab.com/3d-models/6050907066cd41c7877d0b1e92ac7535) by Théo Domon
- [Fishman](https://sketchfab.com/3d-models/8e5403aa51c94a0bb03c845882cd02a8) by w7w728115
- [zombie monster](https://sketchfab.com/3d-models/d2f9be4f379a410f8c88745921bde6a0) by wojciechmiedziocha

畫像與銅像取材自台灣校園怪談，與歷史人物的真實言行無關。The portrait and the statue come from Taiwanese school ghost stories and do not depict the real words or deeds of historical figures.
故事設定在南投霧社附近，但是霧嶺、村莊與屠村事件、學校、研究所與所有人物皆為虛構，與霧社事件及任何真實部落、學校無關。The story is set near Wushe, Nantou, but Wuling, its village and the massacre, the school, the institute and all characters are fictional and not based on the Wushe Incident or any real community.
