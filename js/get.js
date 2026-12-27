// 下載與離線：Windows 下載包連結、把遊戲整包存進瀏覽器、檢查新版本。存檔在 localStorage，這裡不會動到
'use strict';
const Get = {
  ask: null, state: 'idle', done: 0, all: 0,
  local: ['localhost', '127.0.0.1'].includes(location.hostname),
  get can() { return 'serviceWorker' in navigator && window.isSecureContext && window.top === window && (this.local ? /[?&]sw/.test(location.search) : location.href.startsWith(BUILD.site)); },
  init() {
    // 字型不擋畫面：連不到就用系統字型
    const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700;900&family=Noto+Serif+TC:wght@400;700&display=swap'; document.head.append(f);
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ask = e; this.draw(); });
    addEventListener('appinstalled', () => { this.ask = null; this.say(tr('已安裝。可以從桌面或主畫面開啟《夜間守則》。', 'Installed. Open Night Rules from your desktop or home screen.')); });
    if (!this.can) return; const S = navigator.serviceWorker;
    S.addEventListener('message', e => { const m = e.data; if (m.t === 'fill') { this.done = m.done; this.all = m.all; this.state = m.err ? 'error' : m.done >= m.all ? 'ready' : 'fill'; this.draw(); } });
    let had = !!S.controller; S.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
    S.register('sw.js', { updateViaCache: 'none' }).then(r => {
      this.reg = r; const seen = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && S.controller) this.fresh(); });
      if (r.waiting && S.controller) this.fresh(); seen(r.installing); r.addEventListener('updatefound', () => seen(r.installing));
      setInterval(() => r.update().catch(() => { }), 36e5); addEventListener('online', () => r.update().catch(() => { }));
      const n = navigator.connection || {}; S.ready.then(() => this.tell(n.saveData || n.type === 'cellular' ? 'count' : 'fill'));
    }).catch(() => { this.state = 'error'; });
  },
  // 整包存好要看畫面載入完再開始，不跟遊戲搶網路
  tell(t) { const go = () => { const w = navigator.serviceWorker.controller || this.reg && this.reg.active; if (w) w.postMessage({ t }); }; if (t === 'fill' && Game.state === 'load') setTimeout(() => this.tell(t), 3000); else go(); },
  // 新版本已經在背景下載好：只在標題畫面提示，不打斷遊戲
  fresh() { this.up = true; const b = $('b-up'); b.hidden = false; b.onclick = () => { const w = this.reg.waiting; if (w) w.postMessage({ t: 'go' }); else location.reload(); }; },
  open() { Game.show('get'); this.say(''); this.draw(); },
  draw() {
    if ($('get').hidden) return; $('getV').textContent = tr('版本 ', 'Version ') + BUILD.v; const a = $('g-win'), b = $('g-pwa'), t = $('g-pwaT'), bar = $('g-bar');
    a.hidden = !BUILD.zip; a.href = BUILD.zip || '#'; if (BUILD.zip) a.textContent = tr('下載 Windows 版', 'Download for Windows') + (BUILD.mb ? ` (${BUILD.mb} MB)` : '');
    bar.hidden = this.state !== 'fill'; bar.firstChild.style.transform = `scaleX(${this.all ? this.done / this.all : 0})`;
    const app = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone; b.disabled = false; b.textContent = tr('安裝離線版', 'Install offline version');
    if (this.local && !this.can) { t.textContent = tr('你玩的就是離線版，不用再安裝。', 'You are already playing an offline copy.'); b.disabled = true; }
    else if (!this.can) { t.textContent = tr('要到遊戲的正式網站安裝，按下去會開新分頁。', 'Install it from the official game site. This opens a new tab.'); b.textContent = tr('前往安裝', 'Go to site'); }
    else if (this.state === 'ready') { t.textContent = app ? tr('已安裝，內容都在這台裝置上，沒有網路也能玩。', 'Installed. Everything is on this device and works offline.') : tr('內容已經存好，沒有網路也能玩。可以把它加到桌面或主畫面。', 'Everything is stored. It works offline now. You can add it to your desktop or home screen.'); if (app) b.disabled = true; }
    else if (this.state === 'fill') t.textContent = tr(`正在存進這台裝置：${this.done} / ${this.all} 個檔案`, `Storing on this device: ${this.done} / ${this.all} files`);
    else if (this.state === 'error') t.textContent = tr('還沒存完，網路斷了或空間不夠。再按一次會從中斷處繼續。', 'Not finished: the connection dropped or storage is full. Press again to continue.');
  },
  say(t) { $('g-say').textContent = t; },
  async install() {
    if (!this.can) { open(BUILD.site, '_blank', 'noopener'); return; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    if (this.state !== 'ready') this.tell('fill');
    if (this.ask) { const e = this.ask; this.ask = null; e.prompt(); const r = await e.userChoice; if (r.outcome !== 'accepted') { this.ask = null; this.say(tr('沒有安裝。之後還是可以從瀏覽器選單安裝。', 'Not installed. You can still install it from the browser menu.')); } return; }
    this.say(/iPhone|iPad|Macintosh.*Mobile/.test(navigator.userAgent) ? tr('在 Safari 按「分享」，選「加入主畫面」。', 'In Safari, tap Share, then Add to Home Screen.') : tr('在瀏覽器選單裡選「安裝應用程式」或「加到主畫面」。', 'In the browser menu, choose Install app or Add to Home screen.'));
  }
};
