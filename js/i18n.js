// 中英文切換與所有長篇文字（文件、圖鑑、致謝）
'use strict';
let lang = 'zh'; try { lang = localStorage.getItem('yegui.lang') === 'en' ? 'en' : 'zh'; } catch (e) { }
const tr = (zh, en) => lang === 'en' ? en : zh;
const isTouch = matchMedia('(pointer: coarse)').matches;
function setLang(l) {
  lang = l; try { localStorage.setItem('yegui.lang', l); } catch (e) { } document.documentElement.lang = l === 'en' ? 'en' : 'zh-Hant';
  for (const e of document.querySelectorAll('[data-en]')) { if (e.dataset.zh == null) e.dataset.zh = e.textContent; e.textContent = l === 'en' ? e.dataset.en : e.dataset.zh; }
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === l);
}

const DOC = {
  rules: ['夜間守則', 'Night Rules', '事故後訂定，貼在實驗室門後。你今晚才第一次讀完', 'Written after the incident and taped behind your lab door. Tonight is the first time you read all of it',
    ['一、晚上十一點停止所有實驗，回宿舍，鎖門。', '二、走廊的蠟像如果不在原位，看著它，退到門後。', '三、有人跟在你後面走，不要回頭看她。', '四、有人問你問題，想清楚再回答。', '五、看到地上的紅包，不要撿。', '六、舊校舍後棟尚未開放。它沒有開放的計畫。', '現在是凌晨一點四十七分。你的離心機還在轉。'],
    ['1. Stop all experiments at 11 p.m. Return to the dormitory. Lock the door.', '2. If the wax figure in the hallway is not in its place, watch it and back away behind a door.', '3. If someone is walking behind you, do not look back at her.', '4. If someone asks you a question, think before you answer.', '5. If there is a red envelope on the floor, do not pick it up.', '6. The rear school building has not been opened. There is no plan to open it.', 'It is 1:47 a.m. Your centrifuge is still spinning.']],
  memo: ['學長留的便條', "Your Senior's Note", '夾在你的實驗記錄本裡', 'Tucked inside your lab notebook',
    ['聽說教授也叫你來山上「支援計畫」。我去年也是這樣上來的。', '這裡以前是一所高中，教室直接改成實驗室。中間還放過別的東西，沒有人肯講是什麼。趕進度沒關係，但別超過十一點。', '真的出事就去保全室拿 2 級卡，保全室要用 1 級卡開。走路就好，別跑。來不及就躲進置物櫃，別讓它們看到你躲進去。', '我最近老是喘不過氣。脖子後面癢癢的。'],
    ['So the professor sent you up here to "support the project" too. That is how I got here last year.', 'This used to be a high school, and the labs are just old classrooms. Something else was kept here in between. No one will say what. Work late if you must, but never past eleven.', 'If it goes wrong, get the Level 2 card from Security. You need a Level 1 card to open it. Walk, do not run. If there is no time, hide in a locker, but not while they are watching.', 'I have been short of breath lately. The back of my neck itches.']],
  closure: ['停課公告', 'Notice of Closure', '霧嶺高中，貼在川堂，紙已經脆了', 'Wuling High School. Posted in the entrance hall. The paper is brittle',
    ['因校舍結構受損，本校自即日起停課，學生轉往山下就讀。', '全校的鐘都停在一點四十七分。校長說不要修，讓它們停在那裡。', '後棟教室封閉，非經許可不得進入。教官自願留校看守。'],
    ['Due to structural damage, classes are suspended from today. Students will transfer to schools down the mountain.', 'Every clock in the school stopped at 1:47. The principal asked that they not be repaired. Let them rest there.', 'The rear building is sealed. No entry without permission. The military instructor has volunteered to stay and keep watch.']],
  order: ['改制公文', 'Conversion Order', '密件，抄本。關防蓋在字上面', 'Classified, copy. The seal is stamped over the text',
    ['主旨：原霧嶺高級中學廢校後，校舍撥作國家禁物保管所。教室改為庫房，地下室與舊坑道一併納入。', '說明一：保管所於某夜一點四十七分發生事故，值勤人員四十三名，清點後剩一名。禁物無法移出，也不宜再移動。', '說明二：即日起對外改稱「霧嶺生物研究所」，辦理一般生物研究。訂定夜間守則，張貼於各室門後。', '說明三：研究人員到職時，不必告知本案。'],
    ['Subject: following its closure, the former Wuling High School is assigned for use as the State Depository of Forbidden Objects. Classrooms become storerooms. The basement and the old tunnels are included.', 'Note 1: an incident occurred at the depository one night at 1:47. Of forty-three staff on duty, one was accounted for. The objects cannot be removed and should not be moved again.', 'Note 2: effective today the site will be known as the Wuling Institute of Biology and conduct ordinary biological research. Night rules are to be drawn up and posted behind every door.', 'Note 3: researchers need not be told of this matter on arrival.']],
  ledger: ['國家禁物清冊', 'Register of Forbidden Objects', '保管所時期，最後一次清點', 'From the depository years. The final count',
    ['294 販賣機：在庫。914 齒輪機：在庫，運轉中，未通電。07 蠟像：在庫，位置與昨日不同。', '鈕扣眼布娃娃：不在庫。紅包一封：不在庫。銅像：非本所禁物，但是自己走進來了。', '後棟封存物：教官一名。門從外面鎖上，點名簿留在裡面。', '備註欄是另一種字跡：不是我們在保管它們。'],
    ['294, vending machine: present. 914, clockwork machine: present, running, not plugged in. 07, wax figure: present, not where it was yesterday.', 'Cloth doll with button eyes: absent. Red envelope: absent. Bronze statue: not one of ours, but it walked in by itself.', 'Sealed in the rear building: one instructor. Door locked from outside. Roll book left inside.', 'In the remarks, a different hand: We are not the ones doing the keeping.']],
  e07: ['標本紀錄 07「蠟像」', 'Specimen 07: "The Wax Figure"', '來源：不明', 'Origin: unknown',
    ['禁物保管所時期就在地下室的等身像，改制後沒有移走。成分含動物油脂與骨質，表面有生長紋。', '有人注視時完全靜止。視線一中斷，包括眨眼，它便會高速接近最近的人。', '它會開門，但比人慢。關上門可以爭取幾秒鐘。'],
    ['A life-size figure kept in the basement since the depository years and never moved out. Contains animal fat and bone. The surface shows growth rings.', 'Completely still while observed. The moment sight is broken, blinking included, it closes on the nearest person at speed.', 'It can open doors, but slowly. A shut door buys a few seconds.']],
  imp: ['田野訪談：魔神仔', 'Field Interview: Moo-sin-a', '訪談對象：山下村落的長者', 'Subject: an elder from the village below',
    ['「個子矮矮的，會學小孩叫，跟你招手。你跟過去，就回不來了。」', '「以前有人失蹤三天，在山溝裡找到，人沒事，嘴裡塞滿泥土，說有人請他吃飯。」', '「它不愛光，怕吵。你丟個東西，大聲一點，它就跑了。」'],
    ['"Short little thing. Cries like a child and beckons to you. Follow it and you will not come back."', '"A man went missing three days. They found him in a gully, unhurt, mouth packed with mud. He said someone had treated him to dinner."', '"It hates light and noise. Throw something, make a racket, and it runs."']],
  senior: ['實驗室留言簿', 'Lab Guestbook', '最後幾頁都是同一個人的字', 'The last few pages are all in one hand',
    ['「離心機旁邊那個學姊是哪個實驗室的？她每天都在，一直背對著我們。」', '「沒有那個學姊。三年前有一個，趕論文，十一點以後沒有回去。」', '「她只站在暗的地方。我拿手電筒照著她，大概兩秒，她就不見了。不要只照一下，要一直照著。」'],
    ['"Which lab is that senior by the centrifuge from? She is here every day with her back to us."', '"There is no such person. There was one three years ago. She was finishing her thesis and did not go back at eleven."', '"She only stands where it is dark. I held my flashlight on her for about two seconds and she was gone. A quick flash is not enough. Hold it."']],
  e31: ['標本紀錄 31「聆聽者」', 'Specimen 31: "The Listener"', '來源：本所培育', 'Origin: cultivated here',
    ['我們把蝙蝠的聽覺基因放進不該放的東西裡。它沒有眼睛，也不需要。', '它聽得見十幾公尺外的跑步聲，聽不見靜止的人，也幾乎聽不見蹲著走的人。', '玻璃碎裂聲特別能吸引它。不要碰到它。'],
    ['We put the hearing genes of a bat into something we should not have. It has no eyes. It does not need them.', 'It hears running from over ten metres away. It cannot hear someone standing still, and barely hears someone crouch-walking.', 'Breaking glass draws it especially well. Do not touch it.']],
  gen: ['停電應變程序', 'Power Failure Procedure', '工務組', 'Maintenance',
    ['主電源中斷時，通往禁物庫的氣密門不會動作，有卡也沒用。', '地下標本庫有三座發電機，三座都要重新啟動。', '壓住拉桿直到指示燈亮起。發電機非常吵。', '舊習慣還是有用：機器上放一包綠色的乖乖，它會運轉得比較安靜。'],
    ['With main power down, the airlock to the Forbidden Vault will not move, card or no card.', 'There are three generators in the vault. All three must be restarted.', 'Hold the lever until the lamp lights. The generators are very loud.', 'The old habit still works: leave a green bag of Kuai Kuai snacks on the machine and it runs quieter.']],
  hachi: ['值班日誌：八尺大人', 'Duty Log: Hachishakusama', '第三任夜間管理員', 'Third night warden',
    ['很高，非常高，戴白帽，穿白洋裝，經過門口時要彎腰。先聽到聲音才會看到它：啵、啵、啵。', '在走廊上跑不贏它。但它從來沒有自己打開過關著的門。', '它會敲門，會用你認識的人的聲音叫你。撐過去，它就會走。', '昨晚它用的是我女兒的聲音。我女兒三年前就不在了。'],
    ['Tall. Very tall. White hat, white dress. It stoops through doorways. You hear it before you see it: po, po, po.', 'You cannot outrun it in a hallway. But it has never once opened a closed door by itself.', 'It knocks. It calls in the voice of someone you know. Hold out and it leaves.', "Last night it used my daughter's voice. My daughter has been gone three years."]],
  doll: ['失物招領單', 'Lost and Found Slip', '物品：布娃娃一個。領取人：空白', 'Item: one cloth doll. Claimed by: blank',
    ['在教室角落撿到，眼睛是鈕扣。放進櫃子，隔天在另一間教室的椅子上。', '有禮貌的學生沒事。跟她說「你好」，她還會推東西給你。', '裝作沒看見的那個學生，連續三天沒有打招呼。第四天他的座位空了。'],
    ['Found in a classroom corner. Button eyes. We put it in the cabinet. Next day it was on a chair in another classroom.', 'Polite students are fine. Say hello and she may even push something your way.', 'One student pretended not to see her and did not greet her three days running. On the fourth day his seat was empty.']],
  zombie: ['相驗紀錄：協助研究生', 'Examination Record: Graduate Assistant', '禁物編號 88', 'Forbidden object no. 88',
    ['死亡時間：去年十一月。目前仍會移動，關節無法彎曲，只能跳。', '角膜已完全壞死，看不見。它循著活人的呼吸前進。', '憋住氣，它就停下來嗅聞，然後離開。憋不住的人會喘，喘氣聲更大。', '額頭上的符是工友貼的。我們試著拿掉一次，不會再試第二次。'],
    ['Time of death: November last year. Still moving. Joints will not bend, so it hops.', 'The corneas are gone. It is blind. It follows the breath of the living.', 'Hold your breath and it stops, sniffs, and leaves. Those who run out of air gasp, and gasping is louder.', 'The janitor put the talisman on its forehead. We tried removing it once. We will not try again.']],
  longneck: ['夜班對話紀錄', 'Night Shift Transcript', '禁物庫 02:10', 'Forbidden Vault, 02:10',
    ['甲：走廊有人把頭探出來看我，等一下，她的身體呢？', '乙：身體在別的房間。那只有頭，後面全是脖子。別往死路跑，跑遠一點，她的脖子有極限。', '甲：她轉彎了。', '乙：進房間，等脖子伸進門裡再關門。夾到一次，她會縮回去好一陣子。'],
    ['A: Someone is peeking at me round the corner. Wait. Where is her body?', 'B: In another room. That is just the head. The rest is neck. Do not run into a dead end. Run far. The neck has a limit.', 'A: She just turned the corner.', 'B: Go through a door and shut it on the neck. Once it is pinched she stays away for a good while.']],
  refine: ['禁物 914「齒輪機」操作卡', 'Object 914 "The Clockworks" Card', '警語欄被人塗掉了', 'The warning box has been blacked out',
    ['放入物品，選擇設定：粗糙、一比一、精細、超精細。', '精細：3 級卡會變成 4 級卡。需要大約六秒，運轉聲很大。', '超精細：不建議。成品會更好，但機器會叫醒某個東西來收費。'],
    ['Insert an object and choose a setting: Rough, 1:1, Fine, Very Fine.', 'Fine: a Level 3 card becomes a Level 4 card. Takes about six seconds. Loud.', 'Very Fine: not advised. The result is better, but the machine wakes something up to collect the fee.']],
  vend: ['禁物 294「販賣機」使用心得', 'Object 294 "The Machine": User Notes', '貼在交誼廳冰箱上', 'Stuck to the break room fridge',
    ['投十元，打什麼它就給什麼，杯子裡的東西不一定是飲料。', '珍珠奶茶：精神很好，三十秒後會很慘。高粱：眼睛不酸了，但地板會晃。', '有人點了「不想死」。它真的給了一杯。他沒死，只是從那天起所有東西都知道他在哪裡。'],
    ['Insert NT$10 and type anything. It will pour it. What comes out is not always a drink.', 'Bubble tea: you feel great, then thirty seconds later you do not. Kaoliang: your eyes stop stinging, but the floor sways.', 'Someone typed "not dying". It really poured a cup. He did not die. But since then, everything knows where he is.']],
  girl: ['登山隊的錄影帶說明', "Hikers' Videotape Label", '由山友寄存', 'Left by a hiking club',
    ['影片裡我們一共六個人。走在最後面，穿紅衣服的那個小女孩，不是我們的人。', '拍的時候沒有人發現。只有走在最後的阿姨一直說，後面有人在哼歌。', '阿姨回頭看了一眼。看得太久了。', '不要回頭。她只是想跟著走。'],
    ['There were six of us in the video. The little girl in red walking at the back is not one of us.', 'No one noticed while filming. Only the auntie at the rear kept saying someone was humming behind her.', 'She looked back. She looked too long.', 'Do not look back. The girl only wants to walk with you.']],
  troop: ['衛哨守則', 'Sentry Orders', '昭和十九年，墨跡暈開', 'Shōwa 19 (1944). The ink has run',
    c => ['夜間通行一律查問口令。答錯或不答，就地處置。', `本隊口令：<b class="code">${WORDS[c.word][0]}</b>`, '後面用鉛筆寫著：隧道塌了以後，他們還在巡邏。找不到頭，但是記得口令。'],
    c => ['All persons moving at night will be challenged for the password. Wrong answer or no answer: deal with them on the spot.', `This unit's password: <b class="code">${WORDS[c.word][1]}</b>`, 'In pencil below: After the tunnel collapsed they kept patrolling. They never found their heads, but they remember the password.']],
  bride: ['喜堂的字條', 'Note in the Bridal Hall', '壓在供桌底下', 'Found under the altar table',
    ['她過世時還沒出嫁，家裡把八字和頭髮放進紅包，擺在路邊，等人撿。', '誰撿了，誰就是新郎。男的女的她不介意。', '後悔的話，把紅包放回喜堂的供桌上，跟她說對不起。'],
    ['She died unmarried. Her family put her birth details and a lock of hair in a red envelope and left it by the road for someone to find.', 'Whoever picks it up is the groom. Man or woman, she does not mind.', 'If you regret it, put the envelope back on the altar in the Bridal Hall and say you are sorry.']],
  codeA: ['坑道密碼交接單（上聯）', 'Tunnel Code Slip (Upper Half)', '保全組', 'Security',
    c => ['本週坑道出口密碼已更新。依規定拆成兩聯，分開保管。', `前兩碼：<b class="code">${c.code.slice(0, 2)} _ _</b>`, '下聯存放於需要 4 級門禁卡的通信室。'], c => ['The tunnel exit code has been changed. As required, it is split into two slips and stored separately.', `First two digits: <b class="code">${c.code.slice(0, 2)} _ _</b>`, 'The lower half is in the Signal Room. Level 4 keycard required.']],
  codeB: ['坑道密碼交接單（下聯）', 'Tunnel Code Slip (Lower Half)', '保全組', 'Security',
    c => [`後兩碼：<b class="code">_ _ ${c.code.slice(2)}</b>`, '出口通往舊校園。警衛室外停著一台打檔車，還能騎，但要先找到鑰匙、汽油和安全帽。'], c => [`Last two digits: <b class="code">_ _ ${c.code.slice(2)}</b>`, 'The exit leads to the old campus. An old motorbike is parked by the school gate. It still runs, but you will need the key, petrol and a helmet.']],
  statue: ['訓導處公告', 'Discipline Office Notice', '主旨：校園銅像', 'Re: the campus statue',
    ['本校蔣公銅像多次於夜間離開基座，請同學勿驚慌。', '銅像轉頭看向你時，請立正站好，手腳與視線都不要動。它轉回去以後，才可以離開。', '不要對它丟東西。上次丟的同學，現在是基座的一部分。'],
    ['The Chiang Kai-shek statue has left its pedestal at night on several occasions. Students are asked to remain calm.', 'When the statue turns its head toward you, stand at attention. Do not move your body or your eyes. Leave only after it has looked away.', 'Do not throw anything at it. The last student who did is now part of the pedestal.']],
  moth: ['氣象觀測簿', 'Weather Log', '水塔旁的觀測坪', 'Observation deck by the water tower',
    ['凌晨兩點，水塔上面有兩個紅點，間隔約三十公分。以為是航空警示燈。', '紅點眨了一下。', '它跟著光走。同事打開手電筒找路，我把我的關掉了。所以是我在寫這一頁。'],
    ['2 a.m. Two red points on top of the water tower, about 30 cm apart. I took them for aircraft warning lights.', 'They blinked.', 'It follows light. My colleague turned on his flashlight to find the path. I turned mine off. That is why I am the one writing this.']],
  kuchi: ['放學安全宣導', 'After-School Safety Leaflet', '家長會印製', 'Printed by the parents\' association',
    ['戴口罩、拿剪刀的女人會問：「我漂亮嗎？」', '說漂亮，她會把口罩拿下來再問一次。說不漂亮，也不行。', '說「普普通通」。她會想很久，趁那個時候走。', '身上帶一顆麥芽糖更好。'],
    ['A woman with a mask and scissors will ask: "Am I pretty?"', 'If you say yes, she takes off the mask and asks again. Saying no is no better.', 'Say "so-so". She will think about it for a long time. Leave while she does.', 'Better still, carry some malt candy.']],
  parade: ['剪報：百鬼夜行', 'Clipping: Night Parade of a Hundred Demons', '影印本，沒有日期', 'Photocopy, undated',
    ['村裡的老人說，這座山的山腹是一條路，每年有幾個晚上，會有東西提著燈從裡面走過。', '學校正好蓋在那條路上。它們聽到引擎聲就會出來。', '遇到隊伍要關燈、別動、別擋路。最好待在關著門的房間裡。'],
    ['The elders say there is a road through the belly of this mountain. A few nights each year, things carrying lanterns walk along it.', 'The school was built right on that road. The sound of an engine brings them out.', 'If you meet the procession: lights off, stay still, stay out of the way. A room with a closed door is best.']],
  forb: ['沒有寄出的信', 'Unsent Letter', '在訓導處抽屜裡，和一把鑰匙放在一起', 'In a Discipline Office drawer, next to a key',
    ['後棟不是因為危險才封起來。是因為裡面的學生還在上課。', '教官每天晚上吹哨點名。哨聲響了就要進教室，留在走廊上的人他都看得見。', '教官室裡有一本點名簿。名字在上面的人，走到哪裡都會被點回來。', '我不敢進去。如果你要進去，把你自己的名字劃掉。'],
    ['The rear building was not sealed because it is dangerous. It was sealed because the students inside are still in class.', "Every night the instructor blows his whistle for roll call. When it sounds, get inside a classroom. He sees everyone left in the hallway.", "There is a roll book in the Instructor's Office. If your name is in it, you will be called back from anywhere.", 'I do not dare go in. If you do, cross out your own name.']],
  log1: ['林教授的錄音稿 其一', "Prof. Lin's Recording, Part 1", '自動轉錄', 'Auto-transcribed', ['新的學生今天到了。生科所，二年級，很認真，也很會熬夜。', '我把守則貼在實驗室的門後面。我沒有提醒他看。'], ['The new student arrived today. Life sciences, second year. Diligent. Good at staying up late.', 'I put the rules up behind the lab door. I did not mention them.']],
  log2: ['林教授的錄音稿 其二', "Prof. Lin's Recording, Part 2", '自動轉錄', 'Auto-transcribed', ['守則是事故之後寫的，條條是真的，但不是為了保護學生。', '只要有人在半夜還醒著，它們就會去找那個人，其他人就能好好睡覺。', '所以每年都需要一個很會熬夜的學生。'], ['The rules were written after the incident. Every one of them is true. But they were never meant to protect the students.', 'As long as one person is still awake at night, they go looking for that person, and everyone else can sleep.', 'That is why we need one student a year who is good at staying up late.']],
  log3: ['計畫人員簽到表', 'Project Sign-in Sheet', '最後一頁', 'Last page', ['協助研究生，第一年：已下山。第二年：已下山。第三年：已下山。', '「已下山」三個字都是同一個人的筆跡，日期都填在報到的前一天。', '最下面一行是你的名字。後面已經寫好了：已下山。'], ['Graduate assistant, year one: left the mountain. Year two: left the mountain. Year three: left the mountain.', 'All in the same handwriting, all dated the day before the student arrived.', 'The bottom line is your name. It is already filled in: left the mountain.']]
};
const docT = id => DOC[id][lang === 'en' ? 1 : 0], docM = id => DOC[id][lang === 'en' ? 3 : 2], docBody = (id, w) => { const b = DOC[id][lang === 'en' ? 5 : 4]; return typeof b === 'function' ? b(w) : b; };

/* 怪物圖鑑：名稱、來源、樣貌、守則、死亡時的標題、哪份文件會解鎖守則 */
const DEX = [
  ['wax', '蠟像', 'The Wax Figure', '取材自 SCP-173 的規則，外型為原創', 'Rule inspired by SCP-173, original design', '像融化後又凝固的人。每次眨眼，它就近一點。', 'A person who melted and set again. Each time you blink, it is a little closer.', '看著它倒退走，退到門後把門關上。按住空白鍵可以自己決定什麼時候眨眼。', 'Watch it and back away behind a door. Hold Space to choose when you blink.', '你眨了眼，它沒有。', 'You blinked. It did not.', 'e07'],
  ['senior', '鬼學姊', 'The Senior', '校園怪談', 'Campus ghost story', '背對著你站在暗處，白袍上有血。論文還沒寫完。', 'She stands in the dark with her back to you, blood on her lab coat. The thesis is not finished.', '用手電筒持續照她兩秒，她就會消失一陣子。', 'Hold your flashlight on her for two seconds and she vanishes for a while.', '「數據還沒跑完。」', '"The data isn\'t done."', 'senior'],
  ['imp', '魔神仔', 'Moo-sin-a', '台灣民間傳說', 'Taiwanese folklore', '矮小、紅髮，會向你招手。', 'Small, red-haired, and beckoning.', '不要靠近。丟東西或製造聲響能趕走它。被帶走不會死，但會迷路。', 'Keep away. Noise or a thrown object scares it. It will not kill you, but you will be lost.', '', '', 'imp'],
  ['listener', '聆聽者', 'The Listener', '本作原創，研究所培育', 'Original. Bred by the institute', '沒有眼睛，兩片巨大的耳朵一直在轉。', 'No eyes. Two huge ears, always turning.', '蹲著走幾乎沒有聲音。丟玻璃瓶可以把它引到別的地方。', 'Crouch-walking is nearly silent. Throw a bottle to send it elsewhere.', '它聽見你了。', 'It heard you.', 'e31'],
  ['doll', '鬼娃娃', 'The Ghost Doll', '校園怪談，外型為原創', 'Campus ghost story, original design', '縫過的布娃娃，鈕扣眼睛會跟著你轉。', 'A stitched cloth doll. The button eyes follow you.', '看到她就走過去打招呼。不理她三次就來不及了。', 'When you see her, go and say hello. Ignore her three times and it is too late.', '你都不理她。', 'You never said hello.', 'doll'],
  ['hachi', '八尺大人', 'Hachishakusama', '日本網路怪談', 'Japanese internet legend', '兩公尺四十公分高，白帽、白洋裝。先聽到啵、啵、啵。', 'Eight feet tall, white hat, white dress. First you hear it: po, po, po.', '走廊上跑不贏它。躲進房間關門，不管外面是誰的聲音都別開。', 'You cannot outrun it. Shut yourself in a room, and do not open up for any voice.', '啵、啵、啵。', 'Po. Po. Po.', 'hachi'],
  ['zombie', '殭屍學長', 'The Zombie Senior', '華人殭屍傳說', 'Chinese jiangshi legend', '去年的協助研究生。額頭貼著符，伸直手臂跳過來。', "Last year's assistant. A talisman on his forehead, arms straight out, hopping.", '他循著呼吸找人。按住 Q 憋氣，他會停下來嗅聞，然後離開。', 'He follows your breath. Hold Q to hold it. He stops, sniffs, and leaves.', '你喘了一口氣。', 'You took a breath.', 'zombie'],
  ['longneck', '長頸女', 'The Long-Necked Woman', '東亞妖怪傳說', 'East Asian yokai lore', '身體坐在房間裡，頭沿著走廊找你。', 'Her body sits in a room. Her head comes down the hallway for you.', '脖子長度有限，跑遠就追不到。關門夾住脖子，她會縮回去。', 'The neck has a limit, so run far. Shut a door on it and she pulls back.', '她的頭轉過了彎。', 'Her head came round the corner.', 'longneck'],
  ['troop', '無頭部隊', 'The Headless Troop', '日治時期軍營怪談', 'Wartime barracks ghost story', '六個沒有頭的士兵，還在巡邏塌掉的坑道。', 'Six soldiers without heads, still patrolling the collapsed tunnel.', '他們會問口令，答案在衛哨守則裡。也可以躲進置物櫃等他們走過。', 'They ask for a password. It is in the Sentry Orders. Or hide until they pass.', '口令錯誤。', 'Wrong password.', 'troop'],
  ['girl', '紅衣小女孩', 'The Little Girl in Red', '台灣都市傳說', 'Taiwanese urban legend', '走在隊伍最後面，臉色發青，一直在哼歌。', 'She walks at the back of the line, blue-faced, humming.', '聽到哼歌聲就別回頭。她抬頭之後有兩秒可以找置物櫃。', 'When you hear humming, do not look back. Once she raises her head you have two seconds to hide.', '你回頭看了她。', 'You looked back at her.', 'girl'],
  ['bride', '紅衣新娘', 'The Bride in Red', '台灣冥婚習俗', 'Taiwanese ghost marriage custom', '紅蓋頭，嫁衣拖在地上，腳沒有碰到地面。', 'Red veil, trailing gown, feet not quite touching the floor.', '不要撿紅包。撿了就放回喜堂的供桌。', 'Do not pick up the red envelope. If you did, return it to the altar in the Bridal Hall.', '吉時已到。', 'It is time for the wedding.', 'bride'],
  ['statue', '蔣中正銅像', 'The Bronze Statue', '台灣校園怪談', 'Taiwanese campus ghost story', '半夜會離開基座的校園銅像。', 'The campus statue that leaves its pedestal at night.', '它轉頭看你時，站著別動，連視線都不要轉。', 'When it turns to look at you, freeze. Do not even turn your view.', '你動了。', 'You moved.', 'statue'],
  ['moth', '飛蛾人', 'Mothman', '美國都市傳說', 'American urban legend', '水塔頂端的一對紅眼睛。', 'A pair of red eyes on top of the water tower.', '它追光。在戶外關掉手電筒，或走進屋裡。', 'It chases light. Turn off your flashlight outdoors, or go inside.', '你的燈太亮了。', 'Your light was too bright.', 'moth'],
  ['kuchi', '裂口女', 'Kuchisake-onna', '日本都市傳說', 'Japanese urban legend', '戴口罩，拿剪刀，問你她漂不漂亮。', 'A mask, a pair of scissors, and a question.', '回答「普普通通」，或給她麥芽糖。', 'Answer "so-so", or give her malt candy.', '「這樣也漂亮嗎？」', '"Even like this?"', 'kuchi'],
  ['parade', '百鬼夜行', 'Night Parade', '日本妖怪傳說', 'Japanese yokai lore', '提著燈籠的隊伍，帶著鼓聲走過校園。', 'A lantern procession crossing the campus to the beat of a drum.', '關燈、站著別動，或躲進屋裡關上門。', 'Lights off, stand still, or shut yourself indoors.', '你也走進了隊伍。', 'You joined the procession.', 'parade'],
  ['instructor', '異形教官', 'The Instructor', '未開放區域。沒有活人的紀錄', 'Unopened Area. No living witness', '六隻手臂，帽子底下沒有眼睛，整張臉是一張嘴。', 'Six arms. No eyes beneath the cap. The whole face is a mouth.', '哨聲響起，九秒內進教室。點名結束之前不要踏出去。', 'When the whistle blows, get into a classroom within nine seconds. Do not step out until roll call ends.', '有。', 'Present.', 'forb']
].map(a => ({ id: a[0], n: [a[1], a[2]], src: [a[3], a[4]], look: [a[5], a[6]], rule: [a[7], a[8]], dead: [a[9], a[10]], doc: a[11] }));

const CREDITS = [
  ['本遊戲依 <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.zh-hant" target="_blank" rel="noopener">CC BY-SA 3.0</a> 授權釋出，因為其中幾項設定改編自 SCP 基金會 Wiki：', 'This game is released under <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a> because parts of it adapt ideas from the SCP Wiki:'],
  ['<a href="https://scp-wiki.wikidot.com/scp-914" target="_blank" rel="noopener">SCP-914 The Clockworks</a>，作者 Dr Gears（齒輪機）', '<a href="https://scp-wiki.wikidot.com/scp-914" target="_blank" rel="noopener">SCP-914 "The Clockworks"</a> by Dr Gears (the refinery)'],
  ['<a href="https://scp-wiki.wikidot.com/scp-294" target="_blank" rel="noopener">SCP-294 The Coffee Machine</a>，作者 Arcibi（販賣機）', '<a href="https://scp-wiki.wikidot.com/scp-294" target="_blank" rel="noopener">SCP-294 "The Coffee Machine"</a> by Arcibi (the vending machine)'],
  ['<a href="https://scp-wiki.wikidot.com/scp-173" target="_blank" rel="noopener">SCP-173 The Sculpture</a>，作者 Moto42（蠟像的「別移開視線」規則；造型為原創）', '<a href="https://scp-wiki.wikidot.com/scp-173" target="_blank" rel="noopener">SCP-173 "The Sculpture"</a> by Moto42 (the wax figure\'s "don\'t look away" rule; the design is original)'],
  ['霧嶺高中、霧嶺生物研究所與所有人物皆為虛構。3D 使用 three.js。', 'Wuling High School, the Wuling Institute and all characters are fictional. 3D by three.js.']
];
