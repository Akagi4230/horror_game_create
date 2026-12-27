# 夜間守則 Night Rules

**[▶ 開始玩 Play now](https://akagi4230.github.io/horror_game_create/)**

**[⬇ 下載 Windows 版 Download for Windows（ZIP，67 MB）](https://akagi4230.github.io/horror_game_create/download/NightRules-v12.1.0-Windows.zip)**

第一人稱 3D 恐怖逃脫遊戲，用瀏覽器就能玩，支援電腦與手機，中文／英文。

你是生科所的研究生，臨時被派到南投霧社附近的山裡，從台14線轉進一條鄉道，開到底就是霧嶺。這裡先是原住民的村莊，後來是日本村、軍營、高中、收容禁書與禁物的地方，現在叫生物研究所。每出一次事，就換一塊招牌。守則說十一點後停止實驗，現在是凌晨一點四十七分。大門十一點就上鎖，保全在裡面睡死了，怎麼叫都不醒。你撿到一張地圖，研究所的另一邊還有一個出口。

八區地圖、36 種各有規則的怪物、57 份文件、四個撐不到天亮的活人、三種結局。

A first-person 3D horror escape game that runs in the browser, on desktop and mobile, in Chinese and English. It is set near Wushe in Nantou, Taiwan, on ground that has been an Indigenous village, a Japanese village, an army camp, a high school, a store for banned books and objects, and now an institute of biology. Eight zones, 36 monsters that each follow their own rule, 57 documents, four living people who will not see the morning, and three endings.

## 實際畫面 Screenshots

| | |
| --- | --- |
| ![片頭：霧嶺高中校門](docs/opening.jpg) | ![片頭：車窗](docs/opening2.jpg) |
| ![研究棟走廊](docs/res-hall.jpg) | ![培育區](docs/lab.jpg) |
| ![國家禁物庫](docs/vault.jpg) | ![舊軍用坑道](docs/tunnel.jpg) |
| ![地下標本庫](docs/spec.jpg) | ![未開放區域](docs/forbidden.jpg) |
| ![裂口女](docs/kuchi.jpg) | ![拼接體](docs/stitch.jpg) |
| ![異形教官](docs/instructor.jpg) | ![主選單](docs/title.jpg) |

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

## 下載與離線遊玩 Download and play offline

- **Windows 版**：下載 ZIP，先全部解壓縮，再點兩下 `Start_Game.bat`。不用安裝任何東西，也不用網路。
  Download the ZIP, extract everything, then double-click `Start_Game.bat`. Nothing to install, no internet needed.
- **離線版**：在遊戲首頁按「下載遊戲」，再按「安裝離線版」。存好以後，沒有網路也能玩，電腦和手機都可以。
  On the title screen choose Download, then Install offline version. Works on desktop and mobile.

存檔留在你用的那個瀏覽器裡，網頁版和 Windows 版的存檔是分開的。
Saves stay in the browser you play in. The web and Windows versions keep separate saves.

## 用原始碼執行 Run from source

不需要安裝或編譯。在這個資料夾執行 `python3 -m http.server`，再用瀏覽器打開 `http://localhost:8000`。

No build step. Run `python3 -m http.server` in this folder and open `http://localhost:8000`.

## 授權 License

本遊戲依 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 釋出，因為部分設定改編自 SCP Wiki。
This game is released under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) because parts of it adapt ideas from the SCP Wiki:

- [SCP-914 "The Clockworks"](https://scp-wiki.wikidot.com/scp-914) by Dr Gears
- [SCP-294 "The Coffee Machine"](https://scp-wiki.wikidot.com/scp-294) by Arcibi
- [SCP-173 "The Sculpture"](https://scp-wiki.wikidot.com/scp-173) by Moto42 (rule only, original design)

3D 使用 [three.js](https://threejs.org/) r128（MIT，見 `lib/three-LICENSE.txt`）。
家具、道具與場景材質多數來自 [Poly Haven](https://polyhaven.com/)（CC0），完整來源見 [ASSETS.md](ASSETS.md)。Most props and surface textures come from Poly Haven (CC0). Full sources are in ASSETS.md.
人物的基礎模型與部分衣服、頭髮、皮膚材質改自 [MakeHuman](http://www.makehumancommunity.org/)（CC0）。Base human meshes and some clothes, hair and skin textures are adapted from MakeHuman (CC0).
臉部模型改自 [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit)（MIT，Copyright © 2020 USC Institute for Creative Technologies，見 `face/ICT-FaceKit-LICENSE.txt`）。Face models are adapted from ICT-FaceKit (MIT).
畫像與銅像取材自台灣校園怪談，與歷史人物的真實言行無關。The portrait and the statue come from Taiwanese school ghost stories and do not depict the real words or deeds of historical figures.
故事設定在南投霧社附近，但是霧嶺、村莊與屠村事件、學校、研究所與所有人物皆為虛構，與霧社事件及任何真實部落、學校無關。The story is set near Wushe, Nantou, but Wuling, its village and the massacre, the school, the institute and all characters are fictional and not based on the Wushe Incident or any real community.
