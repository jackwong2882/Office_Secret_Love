import comic1Url from './assets/comic1.webp';
import comic2Url from './assets/comic2.webp';
import comic3Url from './assets/comic3.webp';
import comic4Url from './assets/comic4.webp';
import { sound } from './audio.js';

const PANELS = [
  {
    img: comic1Url,
    num: '1',
    caption: '外表超認真的小老闆，每天埋頭苦幹…',
    revealAtMs: 0,
  },
  {
    img: comic2Url,
    num: '2',
    caption: '其實他偷偷暗戀隔壁的可愛女同事 ♥',
    revealAtMs: 2000,
  },
  {
    img: comic3Url,
    num: '3',
    caption: '只要沒人，就按住按鈕偷偷放閃聊天！',
    revealAtMs: 3000,
  },
  {
    img: comic4Url,
    num: '4',
    caption: '噓！有人進來馬上「放開」裝忙工作！',
    revealAtMs: 4000,
  },
];

export class ComicIntroController {
  constructor(overlayEl, onComplete) {
    this.overlay = overlayEl;
    this.onComplete = onComplete;
    this.timers = [];
    this.revealedCount = 0;
    this.finished = false;

    this.gridEl = overlayEl.querySelector('#comic-grid');
    this.continueBtn = overlayEl.querySelector('#comic-continue-btn');
    this.skipBtn = overlayEl.querySelector('#comic-skip-btn');
    this.progressHint = overlayEl.querySelector('#comic-progress-hint');

    this._buildDom();
    this._bindEvents();
  }

  _buildDom() {
    this.gridEl.innerHTML = '';
    this.panelEls = PANELS.map((p, idx) => {
      const card = document.createElement('div');
      card.className = 'comic-panel hidden-panel';
      card.dataset.index = String(idx);
      card.innerHTML = `
        <div class="comic-badge">${p.num}</div>
        <img src="${p.img}" alt="${p.caption}" draggable="false" />
        <div class="comic-caption">${p.caption}</div>
      `;
      this.gridEl.appendChild(card);
      return card;
    });
  }

  _bindEvents() {
    this.continueBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playUiClick();
      this.closeAndProceed();
    });

    this.skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playUiClick();
      this.closeAndProceed();
    });

    // Tapping anywhere on the comic grid reveals the next panel immediately if desired
    this.gridEl.addEventListener('click', () => {
      if (this.revealedCount < PANELS.length) {
        this._clearTimers();
        this._revealPanel(this.revealedCount);
        this._scheduleRemaining(this.revealedCount);
      }
    });
  }

  start() {
    this._clearTimers();
    this.revealedCount = 0;
    this.finished = false;
    this.continueBtn.classList.remove('ready');
    this.progressHint.textContent = '故事播放中…（點擊畫面可加速）';

    this.panelEls.forEach((el) => {
      el.classList.remove('revealed', 'focused');
      el.classList.add('hidden-panel');
    });

    this.overlay.classList.remove('hidden');

    // Exact requested cadence: Panel 1 at 0s, Panel 2 at 2s, Panel 3 at 3s, Panel 4 at 4s
    this._revealPanel(0);
    this._scheduleRemaining(1);
  }

  _scheduleRemaining(fromIdx) {
    const nowOffset = fromIdx === 1 ? 0 : PANELS[fromIdx - 1]?.revealAtMs || 0;
    for (let i = fromIdx; i < PANELS.length; i++) {
      const delay = Math.max(300, PANELS[i].revealAtMs - nowOffset);
      const t = window.setTimeout(() => {
        this._revealPanel(i);
      }, delay);
      this.timers.push(t);
    }
  }

  _revealPanel(idx) {
    if (idx < this.revealedCount || idx >= PANELS.length) return;
    this.revealedCount = idx + 1;

    this.panelEls.forEach((el, i) => {
      if (i < idx) {
        el.classList.remove('hidden-panel', 'focused');
        el.classList.add('revealed');
      } else if (i === idx) {
        el.classList.remove('hidden-panel');
        el.classList.add('revealed', 'focused');
      }
    });

    sound.playComicPop(idx);

    if (this.revealedCount >= PANELS.length) {
      const t = window.setTimeout(() => {
        this.finished = true;
        this.continueBtn.classList.add('ready');
        this.progressHint.textContent = '準備好了嗎？一鍵開玩！';
      }, 450);
      this.timers.push(t);
    }
  }

  _clearTimers() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
  }

  closeAndProceed() {
    this._clearTimers();
    this.overlay.classList.add('hidden');
    if (this.onComplete) this.onComplete();
  }
}
