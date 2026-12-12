import * as THREE from 'three';
import './style.css';
import { sound } from './audio.js';
import {
  LEVELS,
  getComboTier,
  WORK_LINES_BOSS,
  WORK_LINES_GIRL,
  SAFE_COWORKER_LINES,
  CAUGHT_COWORKER_LINES,
} from './levels.js';
import {
  createBossCharacter,
  createGirlCharacter,
  createCoffeeCoworker,
  createGossipCoworker,
  createOfficeChair,
} from './characters.js';
import { buildOfficeScene } from './officeScene.js';
import { ComicIntroController } from './comic.js';

// === DOM REFERENCES ===
const canvas = document.getElementById('scene-canvas');
const feverVignette = document.getElementById('fever-vignette');
const bubblesLayer = document.getElementById('bubbles-layer');

const titleOverlay = document.getElementById('title-overlay');
const menuNewGameBtn = document.getElementById('menu-new-game');
const menuLevelsToggle = document.getElementById('menu-levels-toggle');
const menuLevelsList = document.getElementById('menu-levels-list');
const menuComicBtn = document.getElementById('menu-comic-btn');
const menuHowtoToggle = document.getElementById('menu-howto-toggle');
const menuHowtoBox = document.getElementById('menu-howto-box');
const menuSoundBtn = document.getElementById('menu-sound-btn');
const menuSoundIcon = document.getElementById('menu-sound-icon');
const menuSoundText = document.getElementById('menu-sound-text');

const comicOverlay = document.getElementById('comic-overlay');

const gameHud = document.getElementById('game-hud');
const hudHomeBtn = document.getElementById('hud-home-btn');
const hudStageBadge = document.getElementById('hud-stage-badge');
const loveProgressFill = document.getElementById('love-progress-fill');
const scoreReadout = document.getElementById('score-readout');
const hudLives = document.getElementById('hud-lives');
const hudSoundBtn = document.getElementById('hud-sound-btn');
const comboPill = document.getElementById('combo-pill');
const dangerBanner = document.getElementById('danger-banner');
const dangerText = document.getElementById('danger-text');
const dangerBarFill = document.getElementById('danger-bar-fill');
const actionHoldBtn = document.getElementById('action-hold-btn');
const actionBtnIcon = document.getElementById('action-btn-icon');
const actionBtnLabel = document.getElementById('action-btn-label');

const resultOverlay = document.getElementById('result-overlay');
const resultEmoji = document.getElementById('result-emoji');
const resultTitle = document.getElementById('result-title');
const resultDesc = document.getElementById('result-desc');
const statScore = document.getElementById('stat-score');
const statMaxCombo = document.getElementById('stat-max-combo');
const statDodges = document.getElementById('stat-dodges');
const resultPrimaryBtn = document.getElementById('result-primary-btn');
const resultSecondaryBtn = document.getElementById('result-secondary-btn');

// === THREE.JS SETUP ===
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdcf4ff);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 80);

// Build Office Diorama
const officeEnv = buildOfficeScene(scene);

// Build Characters & Rolling Chairs
const bossChair = createOfficeChair(0xe8898b);
const girlChair = createOfficeChair(0xff9eb5);
scene.add(bossChair, girlChair);

const boss = createBossCharacter();
const girl = createGirlCharacter();
const coffeeGuy = createCoffeeCoworker();
const gossipLady = createGossipCoworker();
scene.add(boss.root, girl.root, coffeeGuy.root, gossipLady.root);

// Initial Desk Seat Coordinates
const BOSS_SEAT = new THREE.Vector3(-0.62, 0, -0.92);
const GIRL_SEAT = new THREE.Vector3(1.92, 0, -0.92);
const DOOR_OUTSIDE = new THREE.Vector3(-4.95, 0, -0.15);
const DOOR_INSIDE = new THREE.Vector3(-2.15, 0, -0.05);
const WINDOW_HIDE = new THREE.Vector3(1.85, -0.35, -2.8);
const WINDOW_PEEK = new THREE.Vector3(1.85, 0.92, -2.76);

coffeeGuy.root.position.copy(DOOR_OUTSIDE);
coffeeGuy.root.visible = false;
gossipLady.root.position.copy(DOOR_OUTSIDE);
gossipLady.root.visible = false;

// === FLOATING 3D SPEECH BUBBLES ===
function createSpeechBubbleEl() {
  const el = document.createElement('div');
  el.className = 'speech-bubble';
  bubblesLayer.appendChild(el);
  return el;
}

const bubbles = {
  boss: { el: createSpeechBubbleEl(), timer: 0, target: boss.root, offsetY: 2.05 },
  girl: { el: createSpeechBubbleEl(), timer: 0, target: girl.root, offsetY: 2.05 },
  coworker: { el: createSpeechBubbleEl(), timer: 0, target: coffeeGuy.root, offsetY: 2.05 },
};

function showBubble(who, text, style = '', duration = 2.0) {
  const b = bubbles[who];
  if (!b) return;
  b.el.textContent = text;
  b.el.className = `speech-bubble visible ${style}`;
  b.timer = duration;
}

function hideBubble(who) {
  const b = bubbles[who];
  if (!b) return;
  b.timer = 0;
  b.el.classList.remove('visible');
}

const projVec = new THREE.Vector3();
function updateBubbles(dt) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  Object.values(bubbles).forEach((b) => {
    if (b.timer > 0) {
      b.timer -= dt;
      if (b.timer <= 0) {
        b.el.classList.remove('visible');
        return;
      }
      projVec.copy(b.target.position);
      projVec.y += b.offsetY;
      projVec.project(camera);
      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;
      const clampedX = Math.max(76, Math.min(w - 76, sx));
      const clampedY = Math.max(74, Math.min(h - 110, sy));
      b.el.style.left = `${clampedX}px`;
      b.el.style.top = `${clampedY}px`;
    }
  });
}

// === SMART RESPONSIVE CAMERA (Mobile Portrait, Mobile Landscape, Desktop 16:9 & 16:10) ===
const baseCamPos = new THREE.Vector3();
const baseCamLook = new THREE.Vector3();

function updateResponsiveCamera() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);

  renderer.setSize(w, h, false);
  camera.aspect = aspect;

  if (aspect < 0.82) {
    // Mobile Portrait: compute exact distance from horizontal FOV so left door (-4.0) to right desk (+3.2) ALWAYS fit!
    camera.fov = 48;
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const hTan = Math.tan(vFovRad / 2) * aspect;
    const desiredHalfWidth = 4.45;
    const dist = Math.max(12.5, Math.min(22.5, desiredHalfWidth / Math.max(0.18, hTan)));
    baseCamLook.set(-0.25, 0.35, -0.2);
    baseCamPos.set(
      baseCamLook.x + dist * 0.14,
      baseCamLook.y + dist * 0.62,
      baseCamLook.z + dist * 0.84
    );
  } else if (aspect < 1.18) {
    // Tablet / Square
    camera.fov = 41;
    baseCamLook.set(-0.2, 0.72, -0.25);
    baseCamPos.set(1.4, 7.1, 9.6);
  } else if (h < 540) {
    // Mobile Landscape: push slightly lower in frame so slim top HUD & alert never cover faces
    camera.fov = 38;
    baseCamLook.set(-0.15, 1.12, -0.35);
    baseCamPos.set(1.45, 6.1, 8.75);
  } else {
    // Desktop 16:9 and 16:10
    camera.fov = aspect >= 1.7 ? 35 : 37;
    baseCamLook.set(-0.15, 0.9, -0.3);
    baseCamPos.set(1.75, 6.2, 8.75);
  }

  camera.updateProjectionMatrix();
}

window.addEventListener('resize', updateResponsiveCamera);
window.addEventListener('orientationchange', () => setTimeout(updateResponsiveCamera, 120));
updateResponsiveCamera();

// === GAME STATE ===
const state = {
  screen: 'title', // 'title' | 'comic' | 'playing' | 'result'
  hasSeenComic: false,
  levelIndex: 0,
  score: 0,
  lives: 3,
  isHolding: false,
  holdTime: 0,
  currentComboLevel: 0,
  maxComboReached: 1,
  dodges: 0,
  heartSpawnTimer: 0,
  petalSpawnTimer: 0,
  kissTimer: 0,
  lineTimer: 0,
  caughtFreezeTimer: 0,
  // Coworker Patrol AI
  patrol: {
    phase: 'idle', // 'idle' | 'warning' | 'entering' | 'watching' | 'leaving' | 'fakeout_warn' | 'fakeout_peek'
    mode: 'door', // 'door' | 'window'
    timer: 3.5,
    duration: 3.5,
    actor: coffeeGuy,
    didCatchThisVisit: false,
    willFakeOut: false,
  },
};

function currentLevel() {
  return LEVELS[state.levelIndex];
}

// === MENU & COMIC SETUP ===
function buildLevelSelectMenu() {
  menuLevelsList.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const btn = document.createElement('button');
    btn.className = 'level-pick-btn';
    btn.innerHTML = `
      <div class="level-pick-title">${lvl.name}</div>
      <div class="level-pick-desc">${lvl.subtitle}（目標 ${lvl.targetScore} 分）</div>
    `;
    btn.addEventListener('click', () => {
      sound.init();
      sound.playUiClick();
      startLevel(idx);
    });
    menuLevelsList.appendChild(btn);
  });
}
buildLevelSelectMenu();

const comicController = new ComicIntroController(comicOverlay, () => {
  state.hasSeenComic = true;
  startLevel(state.levelIndex);
});

menuNewGameBtn.addEventListener('click', () => {
  sound.init();
  sound.playUiClick();
  state.levelIndex = 0;
  if (!state.hasSeenComic) {
    showComic();
  } else {
    startLevel(0);
  }
});

menuLevelsToggle.addEventListener('click', () => {
  sound.init();
  sound.playUiClick();
  menuLevelsList.classList.toggle('hidden');
  menuHowtoBox.classList.add('hidden');
});

menuHowtoToggle.addEventListener('click', () => {
  sound.init();
  sound.playUiClick();
  menuHowtoBox.classList.toggle('hidden');
  menuLevelsList.classList.add('hidden');
});

menuComicBtn.addEventListener('click', () => {
  sound.init();
  sound.playUiClick();
  state.levelIndex = 0;
  showComic();
});

function syncSoundUi() {
  const icon = sound.muted ? '🔇' : '🔊';
  menuSoundIcon.textContent = icon;
  menuSoundText.textContent = sound.muted ? '音效：關閉' : '音效：開啟';
  hudSoundBtn.textContent = icon;
}

menuSoundBtn.addEventListener('click', () => {
  sound.init();
  sound.toggleMute();
  syncSoundUi();
});

hudSoundBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  sound.init();
  sound.toggleMute();
  syncSoundUi();
});

hudHomeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  sound.playUiClick();
  showTitleScreen();
});

function showTitleScreen() {
  state.screen = 'title';
  state.isHolding = false;
  setHolding(false);
  sound.setBgmMode('idle');
  officeEnv.applyTheme(LEVELS[0].theme);

  titleOverlay.classList.remove('hidden');
  comicOverlay.classList.add('hidden');
  gameHud.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  feverVignette.classList.remove('active');

  coffeeGuy.root.visible = false;
  gossipLady.root.visible = false;
  officeEnv.doorPivot.rotation.y = 0;
  officeEnv.paperPlane.visible = false;
  boss.rose.visible = false;
  hideBubble('boss');
  hideBubble('girl');
  hideBubble('coworker');
}

function showComic() {
  state.screen = 'comic';
  sound.setBgmMode('idle');
  titleOverlay.classList.add('hidden');
  gameHud.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  comicController.start();
}

// === LEVEL START & HUD UPDATES ===
function renderLives() {
  const maxL = currentLevel().maxLives;
  hudLives.innerHTML = '';
  for (let i = 0; i < maxL; i++) {
    const span = document.createElement('span');
    span.className = 'life-heart' + (i >= state.lives ? ' lost' : '');
    span.textContent = '❤️';
    hudLives.appendChild(span);
  }
}

function updateScoreHud() {
  const lvl = currentLevel();
  const clamped = Math.min(lvl.targetScore, Math.floor(state.score));
  const pct = Math.min(100, (state.score / lvl.targetScore) * 100);
  loveProgressFill.style.width = `${pct}%`;
  scoreReadout.textContent = `♥ ${clamped} / ${lvl.targetScore}`;
}

function scheduleNextCoworker() {
  const lvl = currentLevel();
  const p = state.patrol;
  p.phase = 'idle';
  p.timer =
    lvl.minSafeInterval + Math.random() * (lvl.maxSafeInterval - lvl.minSafeInterval);
  p.duration = p.timer;
  p.didCatchThisVisit = false;
  p.willFakeOut = Math.random() < lvl.fakeOutChance;
  p.mode = Math.random() < lvl.windowPeekChance ? 'window' : 'door';

  const type = lvl.coworkers[Math.floor(Math.random() * lvl.coworkers.length)];
  p.actor = type === 'gossip' ? gossipLady : coffeeGuy;
  bubbles.coworker.target = p.actor.root;

  coffeeGuy.root.visible = false;
  gossipLady.root.visible = false;
  dangerBanner.classList.remove('visible');
  actionHoldBtn.classList.remove('danger-pulse');
}

function startLevel(idx) {
  state.levelIndex = idx;
  const lvl = currentLevel();

  state.screen = 'playing';
  state.score = 0;
  state.lives = lvl.maxLives;
  state.isHolding = false;
  state.holdTime = 0;
  state.currentComboLevel = 0;
  state.maxComboReached = 1;
  state.dodges = 0;
  state.caughtFreezeTimer = 0;

  officeEnv.applyTheme(lvl.theme);
  officeEnv.doorPivot.rotation.y = 0;
  officeEnv.paperPlane.visible = false;
  boss.rose.visible = false;
  feverVignette.classList.remove('active');

  boss.root.position.copy(BOSS_SEAT);
  bossChair.position.copy(BOSS_SEAT);
  girl.root.position.copy(GIRL_SEAT);
  girlChair.position.copy(GIRL_SEAT);
  boss.setExpression('work');
  girl.setExpression('work');
  officeEnv.bossDesk.setScreenMode('work');
  officeEnv.girlDesk.setScreenMode('work');

  titleOverlay.classList.add('hidden');
  comicOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  gameHud.classList.remove('hidden');

  hudStageBadge.textContent = lvl.shortName;
  renderLives();
  updateScoreHud();
  updateHoldButtonUi();
  comboPill.classList.remove('visible');
  dangerBanner.classList.remove('visible');

  hideBubble('boss');
  hideBubble('girl');
  hideBubble('coworker');

  scheduleNextCoworker();
  // Give player a friendly initial breathing window on level start
  state.patrol.timer = Math.max(3.6, state.patrol.timer);
  showBubble('boss', `${lvl.shortName}開始！趁沒人按住放閃♥`, 'love', 2.4);

  sound.setBgmMode('play');
}

// === ONE-BUTTON HOLD INPUT (TOUCH + MOUSE + SPACEBAR) ===
function updateHoldButtonUi() {
  const isDanger =
    state.patrol.phase === 'warning' ||
    state.patrol.phase === 'entering' ||
    state.patrol.phase === 'watching' ||
    state.patrol.phase === 'fakeout_warn' ||
    state.patrol.phase === 'fakeout_peek';

  if (state.isHolding) {
    actionHoldBtn.classList.add('holding');
    if (isDanger) {
      actionHoldBtn.classList.add('danger-pulse');
      actionBtnIcon.textContent = '✋';
      actionBtnLabel.textContent = '有人來了！快放開！';
    } else {
      actionHoldBtn.classList.remove('danger-pulse');
      const tier = getComboTier(state.holdTime);
      actionBtnIcon.textContent = tier.icon;
      actionBtnLabel.textContent = `放閃中 (${tier.name})`;
    }
  } else {
    actionHoldBtn.classList.remove('holding');
    actionHoldBtn.classList.remove('danger-pulse');
    if (isDanger) {
      actionBtnIcon.textContent = '💻';
      actionBtnLabel.textContent = '正在裝忙…等同事走';
    } else {
      actionBtnIcon.textContent = '💖';
      actionBtnLabel.textContent = '按住偷偷放閃';
    }
  }
}

function setHolding(holding) {
  if (state.screen !== 'playing' || state.caughtFreezeTimer > 0) {
    state.isHolding = false;
    return;
  }
  if (state.isHolding === holding) return;
  state.isHolding = holding;

  if (holding) {
    sound.init();
    sound.playHoldStart();
    sound.setBgmMode(
      state.patrol.phase === 'warning' || state.patrol.phase === 'watching'
        ? 'danger'
        : 'love'
    );
    state.holdTime = 0;
    state.currentComboLevel = 1;
    state.heartSpawnTimer = 0.05;
    state.lineTimer = 0.25;
    officeEnv.bossDesk.setScreenMode('love');
    officeEnv.girlDesk.setScreenMode('love');
    boss.setExpression('love');
    girl.setExpression('love');
    const tier = getComboTier(0);
    comboPill.textContent = `${tier.icon} Lv.1 ${tier.name} ×${tier.multiplier.toFixed(1)}`;
    comboPill.style.background = tier.color;
    comboPill.classList.add('visible');
  } else {
    // Instant snap back to work!
    sound.playReleaseWork();
    if (
      state.patrol.phase === 'warning' ||
      state.patrol.phase === 'entering' ||
      state.patrol.phase === 'watching'
    ) {
      sound.setBgmMode('danger');
    } else {
      sound.setBgmMode('play');
    }
    state.holdTime = 0;
    state.currentComboLevel = 0;
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;
    feverVignette.classList.remove('active');
    comboPill.classList.remove('visible');
    officeEnv.bossDesk.setScreenMode('work');
    officeEnv.girlDesk.setScreenMode('work');

    const watchingNow =
      state.patrol.phase === 'entering' ||
      state.patrol.phase === 'watching' ||
      state.patrol.phase === 'fakeout_peek';
    boss.setExpression(watchingNow ? 'panic' : 'work');
    girl.setExpression(watchingNow ? 'panic' : 'work');

    showBubble(
      'boss',
      WORK_LINES_BOSS[Math.floor(Math.random() * WORK_LINES_BOSS.length)],
      '',
      1.3
    );
    if (Math.random() > 0.35) {
      showBubble(
        'girl',
        WORK_LINES_GIRL[Math.floor(Math.random() * WORK_LINES_GIRL.length)],
        '',
        1.2
      );
    }
  }
  updateHoldButtonUi();
}

// Bind Pointer events on both the big button AND the 3D canvas for effortless mobile tapping!
const onPressStart = (e) => {
  if (state.screen !== 'playing') return;
  if (e.target.closest('.hud-icon-btn')) return;
  e.preventDefault();
  setHolding(true);
};
const onPressEnd = () => {
  if (state.isHolding) setHolding(false);
};

actionHoldBtn.addEventListener('pointerdown', onPressStart);
canvas.addEventListener('pointerdown', onPressStart);
window.addEventListener('pointerup', onPressEnd);
window.addEventListener('pointercancel', onPressEnd);
window.addEventListener('blur', onPressEnd);

// Desktop keyboard support (Space / Enter)
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state.screen === 'playing' && !e.repeat) {
      e.preventDefault();
      setHolding(true);
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state.isHolding) setHolding(false);
  }
});

// === RESULT MODAL ===
function showResult(won) {
  state.screen = 'result';
  state.isHolding = false;
  feverVignette.classList.remove('active');
  comboPill.classList.remove('visible');
  dangerBanner.classList.remove('visible');
  officeEnv.paperPlane.visible = false;
  sound.setBgmMode('idle');

  const lvl = currentLevel();
  const isFinalLevel = state.levelIndex >= LEVELS.length - 1;

  statScore.textContent = String(Math.floor(state.score));
  statMaxCombo.textContent = `Lv.${state.maxComboReached}`;
  statDodges.textContent = `${state.dodges} 次`;

  if (won) {
    sound.playLevelWin();
    officeEnv.spawnBurst(new THREE.Vector3(0.65, 1.8, 0.5), 22);
    if (isFinalLevel) {
      resultEmoji.textContent = '💍';
      resultTitle.textContent = '全破！辦公室浪漫大結局！';
      resultDesc.textContent =
        '小老闆與小美成功躲過所有同事的目光，成為全公司最甜蜜的秘密情侶！';
      resultPrimaryBtn.textContent = '重玩第一關 ♥';
      resultPrimaryBtn.onclick = () => {
        sound.playUiClick();
        startLevel(0);
      };
    } else {
      resultEmoji.textContent = '💖';
      resultTitle.textContent = `${lvl.shortName} 甜蜜過關！`;
      resultDesc.textContent = `好感度達標！下一關「${LEVELS[state.levelIndex + 1].name}」等著你們挑戰！`;
      resultPrimaryBtn.textContent = '進入下一關 ▶';
      resultPrimaryBtn.onclick = () => {
        sound.playUiClick();
        startLevel(state.levelIndex + 1);
      };
    }
  } else {
    resultEmoji.textContent = '😱';
    resultTitle.textContent = '秘密戀情曝光啦！';
    resultDesc.textContent =
      '同事看到你們偷偷放閃了！記得看到門口或窗外警告就立刻「放開」裝忙喔！';
    resultPrimaryBtn.textContent = '再試一次 💪';
    resultPrimaryBtn.onclick = () => {
      sound.playUiClick();
      startLevel(state.levelIndex);
    };
  }

  resultSecondaryBtn.onclick = () => {
    sound.playUiClick();
    showTitleScreen();
  };

  resultOverlay.classList.remove('hidden');
}

// === CAUGHT HANDLER ===
function triggerCaught() {
  const p = state.patrol;
  if (p.didCatchThisVisit) return;
  p.didCatchThisVisit = true;

  state.lives = Math.max(0, state.lives - 1);
  renderLives();
  sound.playCaught();

  state.isHolding = false;
  state.holdTime = 0;
  state.currentComboLevel = 0;
  state.caughtFreezeTimer = 1.65;

  feverVignette.classList.remove('active');
  comboPill.classList.remove('visible');
  officeEnv.paperPlane.visible = false;
  boss.rose.visible = false;

  boss.setExpression('caught');
  girl.setExpression('caught');
  p.actor.setExpression('shocked');

  showBubble(
    'coworker',
    CAUGHT_COWORKER_LINES[Math.floor(Math.random() * CAUGHT_COWORKER_LINES.length)],
    'danger',
    1.7
  );
  showBubble('boss', '呀！被發現了！！', 'danger', 1.5);
  showBubble('girl', '完蛋了啦！！', 'danger', 1.5);
  updateHoldButtonUi();
}

// === COWORKER PATROL UPDATE ===
function updatePatrol(dt, elapsed) {
  const lvl = currentLevel();
  const p = state.patrol;
  const actor = p.actor;

  if (p.phase === 'idle') {
    officeEnv.doorPivot.rotation.y = THREE.MathUtils.lerp(
      officeEnv.doorPivot.rotation.y,
      0,
      dt * 7
    );
    p.timer -= dt;
    if (p.timer <= 0) {
      p.phase = 'warning';
      p.duration = lvl.warningDuration;
      p.timer = p.duration;
      sound.playWarning(false);
      sound.setBgmMode('danger');
      dangerText.textContent =
        p.mode === 'window'
          ? '👀 窗外有腳步聲！快放手！'
          : '🚪 有人要進門了！快放手！';
      dangerBanner.classList.add('visible');
      updateHoldButtonUi();
    }
    return;
  }

  if (p.phase === 'warning') {
    p.timer -= dt;
    const ratio = Math.max(0, p.timer / p.duration);
    dangerBarFill.style.width = `${ratio * 100}%`;

    if (p.mode === 'door') {
      // Rattle door handle visibly!
      officeEnv.doorPivot.rotation.y = Math.sin(elapsed * 42) * 0.055;
      officeEnv.knob.scale.setScalar(1 + Math.sin(elapsed * 32) * 0.2);
    } else {
      // Subtle shadow/bob peek hint at window
      actor.root.visible = true;
      actor.root.position.set(WINDOW_HIDE.x, WINDOW_HIDE.y + (1 - ratio) * 0.45, WINDOW_HIDE.z);
      actor.root.rotation.y = 0;
    }

    if (p.timer <= 0) {
      officeEnv.knob.scale.setScalar(1);
      p.phase = 'entering';
      p.duration = 0.45;
      p.timer = p.duration;
      actor.root.visible = true;
      actor.setExpression('suspicious');
      if (p.mode === 'door') {
        actor.root.position.copy(DOOR_OUTSIDE);
        actor.root.rotation.y = Math.PI / 2;
      }
      sound.playWarning(true);
    }
    return;
  }

  if (p.phase === 'entering') {
    p.timer -= dt;
    const t = 1 - Math.max(0, p.timer / p.duration);
    if (p.mode === 'door') {
      officeEnv.doorPivot.rotation.y = THREE.MathUtils.lerp(0, 1.38, t);
      actor.root.position.lerpVectors(DOOR_OUTSIDE, DOOR_INSIDE, t);
      // Cute waddling walk!
      actor.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 18)) * 0.12;
      actor.leftLeg.rotation.x = Math.sin(elapsed * 18) * 0.6;
      actor.rightLeg.rotation.x = -Math.sin(elapsed * 18) * 0.6;
    } else {
      actor.root.position.lerpVectors(WINDOW_HIDE, WINDOW_PEEK, t);
      actor.root.rotation.y = 0;
    }

    if (p.timer <= 0) {
      p.phase = 'watching';
      const [minS, maxS] = lvl.stayDuration;
      p.duration = minS + Math.random() * (maxS - minS);
      p.timer = p.duration;
      actor.bodyPivot.position.y = 0;
      actor.leftLeg.rotation.x = 0;
      actor.rightLeg.rotation.x = 0;
      dangerText.textContent =
        p.mode === 'window' ? '👀 同事正在窗外盯著！裝忙！' : '👀 同事在看！千萬別放閃！';
      dangerBarFill.style.width = '100%';
    }
    return;
  }

  if (p.phase === 'watching' || p.phase === 'fakeout_peek') {
    p.timer -= dt;
    dangerBarFill.style.width = `${Math.max(0, (p.timer / p.duration) * 100)}%`;

    // Coworker scans room suspiciously
    actor.headGroup.rotation.y = Math.sin(elapsed * 4.5) * 0.35;

    if (state.isHolding) {
      triggerCaught();
      return;
    }

    if (!state.isHolding) {
      boss.setExpression('panic');
      girl.setExpression('panic');
    }

    if (p.timer <= 0) {
      actor.headGroup.rotation.y = 0;
      actor.setExpression('work');
      p.phase = 'leaving';
      p.duration = 0.55;
      p.timer = p.duration;
      if (p.mode === 'door') {
        actor.root.rotation.y = -Math.PI / 2;
      }

      if (!p.didCatchThisVisit && p.phase === 'leaving') {
        // Safe praise & dodge bonus!
        state.dodges++;
        state.score += lvl.dodgeBonus;
        updateScoreHud();
        sound.playSafeDodge();
        showBubble(
          'coworker',
          SAFE_COWORKER_LINES[Math.floor(Math.random() * SAFE_COWORKER_LINES.length)],
          '',
          1.4
        );
        if (state.score >= lvl.targetScore) {
          showResult(true);
          return;
        }
      }
    }
    return;
  }

  if (p.phase === 'leaving') {
    p.timer -= dt;
    const t = 1 - Math.max(0, p.timer / p.duration);
    if (p.mode === 'door') {
      actor.root.position.lerpVectors(DOOR_INSIDE, DOOR_OUTSIDE, t);
      officeEnv.doorPivot.rotation.y = THREE.MathUtils.lerp(1.38, 0, t);
      actor.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 16)) * 0.1;
    } else {
      actor.root.position.lerpVectors(WINDOW_PEEK, WINDOW_HIDE, t);
    }

    // Fake-out turnback mechanic in Level 2 & 3!
    if (p.willFakeOut && !p.didCatchThisVisit && t >= 0.72) {
      p.willFakeOut = false;
      p.phase = 'fakeout_warn';
      p.duration = 0.78;
      p.timer = p.duration;
      sound.playWarning(true);
      dangerText.textContent = '⚠️ 假動作！同事突然回頭！！';
      dangerBanner.classList.add('visible');
      if (p.mode === 'door') {
        actor.root.rotation.y = Math.PI / 2;
        officeEnv.doorPivot.rotation.y = 1.25;
      }
      showBubble('coworker', '等等…我忘記拿東西了！', 'danger', 1.2);
      updateHoldButtonUi();
      return;
    }

    if (p.timer <= 0) {
      boss.setExpression(state.isHolding ? 'love' : 'work');
      girl.setExpression(state.isHolding ? 'love' : 'work');
      sound.setBgmMode(state.isHolding ? 'love' : 'play');
      scheduleNextCoworker();
      updateHoldButtonUi();
    }
    return;
  }

  if (p.phase === 'fakeout_warn') {
    p.timer -= dt;
    dangerBarFill.style.width = `${Math.max(0, (p.timer / p.duration) * 100)}%`;
    actor.headGroup.rotation.z = Math.sin(elapsed * 26) * 0.14;
    if (p.timer <= 0) {
      actor.headGroup.rotation.z = 0;
      actor.setExpression('suspicious');
      p.phase = 'fakeout_peek';
      p.duration = 1.15;
      p.timer = p.duration;
      if (p.mode === 'door') {
        actor.root.position.set(-2.65, 0, -0.08);
      } else {
        actor.root.position.copy(WINDOW_PEEK);
      }
    }
  }
}

// === CHARACTER & 5-TIER ROMANCE ANIMATIONS ===
function animateCharacters(dt, elapsed) {
  // Subtle ponytail bounce on Sweetheart
  if (girl.pigtails) {
    girl.pigtails.forEach((p, idx) => {
      p.rotation.z = Math.sin(elapsed * 5 + idx) * 0.08;
    });
  }

  // TITLE SCREEN LIVING DIORAMA ANIMATION
  if (state.screen === 'title' || state.screen === 'comic') {
    boss.root.position.set(-1.55, 0, 1.05);
    bossChair.position.set(-1.55, 0, 1.05);
    boss.root.rotation.y = 0.65;
    bossChair.rotation.y = 0.65;
    boss.setExpression('love');
    boss.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.2)) * 0.08;
    boss.rightArm.rotation.x = -1.2 + Math.sin(elapsed * 5) * 0.35;
    boss.leftArm.rotation.x = -0.3;

    girl.root.position.set(1.95, 0, 1.05);
    girlChair.position.set(1.95, 0, 1.05);
    girl.root.rotation.y = -0.65;
    girlChair.rotation.y = -0.65;
    girl.setExpression('love');
    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.2 + 1.1)) * 0.08;
    girl.leftArm.rotation.x = -1.2 + Math.sin(elapsed * 4) * 0.25;
    girl.rightArm.rotation.x = -1.2 + Math.sin(elapsed * 4) * 0.25;

    if (Math.random() < dt * 2.4) {
      officeEnv.spawnHeart(new THREE.Vector3(0.2, 1.8, 1.05), 0xff5e8e, 0.58);
    }
    return;
  }

  // CAUGHT FREEZE SHAKE
  if (state.caughtFreezeTimer > 0) {
    boss.headGroup.rotation.z = Math.sin(elapsed * 40) * 0.12;
    girl.headGroup.rotation.z = -Math.sin(elapsed * 40) * 0.12;
    return;
  }
  boss.headGroup.rotation.z = 0;
  girl.headGroup.rotation.z = 0;

  if (!state.isHolding) {
    // === FRANTIC PRETENDING TO WORK AT DESKS ===
    const snapSpeed = Math.min(1, dt * 18);
    boss.root.position.lerp(BOSS_SEAT, snapSpeed);
    bossChair.position.lerp(BOSS_SEAT, snapSpeed);
    boss.root.rotation.y = THREE.MathUtils.lerp(boss.root.rotation.y, 0.18, snapSpeed);
    bossChair.rotation.y = boss.root.rotation.y;

    girl.root.position.lerp(GIRL_SEAT, snapSpeed);
    girlChair.position.lerp(GIRL_SEAT, snapSpeed);
    girl.root.rotation.y = THREE.MathUtils.lerp(girl.root.rotation.y, -0.18, snapSpeed);
    girlChair.rotation.y = girl.root.rotation.y;

    boss.bodyPivot.position.y = 0.12 + Math.sin(elapsed * 22) * 0.015;
    girl.bodyPivot.position.y = 0.12 + Math.sin(elapsed * 20 + 1) * 0.015;

    // Rapid keyboard typing arms!
    boss.leftArm.rotation.x = -1.15 + Math.sin(elapsed * 32) * 0.25;
    boss.rightArm.rotation.x = -1.15 - Math.sin(elapsed * 32) * 0.25;
    boss.leftArm.rotation.z = 0.1;
    boss.rightArm.rotation.z = -0.1;

    girl.leftArm.rotation.x = -1.1 + Math.sin(elapsed * 28) * 0.22;
    girl.rightArm.rotation.x = -1.1 - Math.sin(elapsed * 28) * 0.22;
    girl.leftArm.rotation.z = 0.1;
    girl.rightArm.rotation.z = -0.1;

    // Seated legs bent forward
    boss.leftLeg.rotation.x = -1.25;
    boss.rightLeg.rotation.x = -1.25;
    girl.leftLeg.rotation.x = -1.25;
    girl.rightLeg.rotation.x = -1.25;

    boss.headGroup.rotation.x = 0.12;
    girl.headGroup.rotation.x = 0.12;
    return;
  }

  // === HOLDING: ESCALATING 5-TIER SECRET ROMANCE ANIMATIONS ===
  const tier = getComboTier(state.holdTime);
  const lerpK = Math.min(1, dt * 8.5);
  boss.headGroup.rotation.x = 0;
  girl.headGroup.rotation.x = 0;

  if (tier.level === 1) {
    // Lv.1: Boss peeks eagerly & launches a glowing 3D Love Paper Airplane across the office!
    boss.rose.visible = false;
    boss.root.position.lerp(new THREE.Vector3(-0.35, 0, -0.35), lerpK);
    bossChair.position.copy(boss.root.position);
    boss.root.rotation.y = THREE.MathUtils.lerp(boss.root.rotation.y, 1.15, lerpK);
    bossChair.rotation.y = boss.root.rotation.y;

    girl.root.position.lerp(new THREE.Vector3(1.7, 0, -0.35), lerpK);
    girlChair.position.copy(girl.root.position);
    girl.root.rotation.y = THREE.MathUtils.lerp(girl.root.rotation.y, -1.15, lerpK);
    girlChair.rotation.y = girl.root.rotation.y;

    boss.bodyPivot.position.y = 0.12 + Math.abs(Math.sin(elapsed * 7)) * 0.06;
    girl.bodyPivot.position.y = 0.12 + Math.abs(Math.sin(elapsed * 7 + 1)) * 0.06;
    boss.rightArm.rotation.x = -1.6 + Math.sin(elapsed * 8) * 0.45;
    boss.leftArm.rotation.x = -0.5;
    girl.leftArm.rotation.x = -1.5 + Math.sin(elapsed * 8) * 0.2;
    girl.rightArm.rotation.x = -1.5 + Math.sin(elapsed * 8) * 0.2;

    // Paper airplane arcing loop
    const pt = (elapsed * 1.15) % 1;
    officeEnv.paperPlane.visible = true;
    officeEnv.paperPlane.position.set(
      THREE.MathUtils.lerp(-0.1, 1.55, pt),
      1.35 + Math.sin(pt * Math.PI) * 0.85,
      -0.2 + Math.sin(pt * Math.PI * 2) * 0.25
    );
    officeEnv.paperPlane.rotation.y = Math.PI / 2;
    officeEnv.paperPlane.rotation.x = -Math.cos(pt * Math.PI) * 0.45;
  } else if (tier.level === 2) {
    // Lv.2: Rolling Chair Slide & Cozy Head-to-Head Giggle!
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;

    const targetB = new THREE.Vector3(0.32, 0, 0.72);
    const targetG = new THREE.Vector3(1.12, 0, 0.72);
    boss.root.position.lerp(targetB, lerpK);
    bossChair.position.copy(boss.root.position);
    boss.root.rotation.y = THREE.MathUtils.lerp(boss.root.rotation.y, 0.85, lerpK);
    bossChair.rotation.y = boss.root.rotation.y;

    girl.root.position.lerp(targetG, lerpK);
    girlChair.position.copy(girl.root.position);
    girl.root.rotation.y = THREE.MathUtils.lerp(girl.root.rotation.y, -0.85, lerpK);
    girlChair.rotation.y = girl.root.rotation.y;

    // Cute bouncy tilt towards each other
    boss.bodyPivot.position.y = 0.14 + Math.abs(Math.sin(elapsed * 9)) * 0.08;
    girl.bodyPivot.position.y = 0.14 + Math.abs(Math.sin(elapsed * 9 + 0.5)) * 0.08;
    boss.headGroup.rotation.z = -0.14 + Math.sin(elapsed * 6) * 0.06;
    girl.headGroup.rotation.z = 0.14 - Math.sin(elapsed * 6) * 0.06;
    boss.rightArm.rotation.x = -1.3;
    boss.leftArm.rotation.x = -1.3;
    girl.leftArm.rotation.x = -1.45;
    girl.rightArm.rotation.x = -1.45;
    // Happy kicking stubby feet!
    boss.leftLeg.rotation.x = -1.1 + Math.sin(elapsed * 12) * 0.3;
    boss.rightLeg.rotation.x = -1.1 - Math.sin(elapsed * 12) * 0.3;
  } else if (tier.level === 3) {
    // Lv.3: Boss hops off chair onto one stubby knee & presents a 3D Red Rose!
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = true;

    bossChair.position.lerp(BOSS_SEAT, lerpK);
    girlChair.position.lerp(GIRL_SEAT, lerpK);

    boss.root.position.lerp(new THREE.Vector3(0.25, 0, 1.05), lerpK);
    boss.root.rotation.y = THREE.MathUtils.lerp(boss.root.rotation.y, 1.32, lerpK);
    boss.bodyPivot.position.y = -0.14; // kneeling!
    boss.leftLeg.rotation.x = -0.85;
    boss.rightLeg.rotation.x = 0.7;
    boss.rightArm.rotation.x = -1.7 + Math.sin(elapsed * 6) * 0.12;
    boss.leftArm.rotation.x = -0.35;

    girl.root.position.lerp(new THREE.Vector3(1.25, 0, 1.05), lerpK);
    girl.root.rotation.y = THREE.MathUtils.lerp(girl.root.rotation.y, -1.32, lerpK);
    // Joyful jumping hops!
    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9.5)) * 0.28;
    girl.leftLeg.rotation.x = 0;
    girl.rightLeg.rotation.x = 0;
    girl.leftArm.rotation.x = -2.2 + Math.sin(elapsed * 10) * 0.2;
    girl.rightArm.rotation.x = -2.2 - Math.sin(elapsed * 10) * 0.2;
  } else if (tier.level === 4) {
    // Lv.4: Joyous Spinning Office Waltz in the center aisle with swirling petals!
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;

    const cx = 0.72;
    const cz = 1.05;
    const r = 0.44;
    const spin = elapsed * 2.8;

    boss.root.position.set(cx + Math.cos(spin) * r, 0, cz + Math.sin(spin) * r);
    girl.root.position.set(cx - Math.cos(spin) * r, 0, cz - Math.sin(spin) * r);
    boss.root.lookAt(girl.root.position.x, 0, girl.root.position.z);
    girl.root.lookAt(boss.root.position.x, 0, boss.root.position.z);

    boss.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8)) * 0.18;
    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8 + Math.PI / 2)) * 0.18;

    // Holding stubby hands out dancing!
    boss.leftArm.rotation.x = -1.45;
    boss.rightArm.rotation.x = -1.45;
    girl.leftArm.rotation.x = -1.45;
    girl.rightArm.rotation.x = -1.45;
    boss.leftLeg.rotation.x = Math.sin(elapsed * 10) * 0.45;
    boss.rightLeg.rotation.x = -Math.sin(elapsed * 10) * 0.45;
    girl.leftLeg.rotation.x = -Math.sin(elapsed * 10) * 0.45;
    girl.rightLeg.rotation.x = Math.sin(elapsed * 10) * 0.45;
  } else {
    // Lv.5 FEVER: Adorable Tiptoe Cheek Kiss (臉頰啾咪) + Heart Firework!
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;
    boss.setExpression('fever');
    girl.setExpression('fever');

    const kissPulse = Math.sin(elapsed * 7.5);
    const lean = Math.max(0, kissPulse) * 0.16;

    boss.root.position.lerp(new THREE.Vector3(0.42 + lean, 0, 1.12), lerpK * 1.4);
    girl.root.position.lerp(new THREE.Vector3(1.12, 0, 1.12), lerpK * 1.4);
    boss.root.rotation.y = THREE.MathUtils.lerp(boss.root.rotation.y, 1.42, lerpK);
    girl.root.rotation.y = THREE.MathUtils.lerp(girl.root.rotation.y, -1.05, lerpK);

    // Tiptoe bounce
    boss.bodyPivot.position.y = 0.08 + Math.max(0, kissPulse) * 0.15;
    boss.headGroup.rotation.x = Math.max(0, kissPulse) * 0.18;
    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.12;
    boss.leftLeg.rotation.x = 0;
    boss.rightLeg.rotation.x = 0;
    girl.leftLeg.rotation.x = 0;
    girl.rightLeg.rotation.x = 0;

    boss.leftArm.rotation.x = -1.35;
    boss.rightArm.rotation.x = -1.35;
    girl.leftArm.rotation.x = -1.85;
    girl.rightArm.rotation.x = -1.85;

    state.kissTimer -= dt;
    if (state.kissTimer <= 0) {
      state.kissTimer = 0.85;
      sound.playKiss();
      officeEnv.spawnBurst(new THREE.Vector3(0.8, 1.65, 1.12), 10);
    }
  }
}

// === MAIN ANIMATION LOOP ===
let lastTime = performance.now();
let elapsed = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (state.screen === 'playing') {
    if (state.caughtFreezeTimer > 0) {
      state.caughtFreezeTimer -= dt;
      if (state.caughtFreezeTimer <= 0) {
        if (state.lives <= 0) {
          showResult(false);
        } else {
          // Resume smoothly after coworker leaves
          state.patrol.phase = 'leaving';
          state.patrol.duration = 0.5;
          state.patrol.timer = 0.5;
          if (state.patrol.mode === 'door') {
            state.patrol.actor.root.rotation.y = -Math.PI / 2;
          }
          boss.setExpression('work');
          girl.setExpression('work');
          updateHoldButtonUi();
        }
      }
    } else {
      // Score & Romance Combo Accumulation
      if (state.isHolding) {
        state.holdTime += dt;
        const lvl = currentLevel();
        const tier = getComboTier(state.holdTime);

        if (tier.level > state.currentComboLevel) {
          state.currentComboLevel = tier.level;
          state.maxComboReached = Math.max(state.maxComboReached, tier.level);
          sound.playComboUp(tier.level);
          officeEnv.spawnBurst(new THREE.Vector3(0.75, 1.7, 0.9), 14);
          comboPill.textContent = `${tier.icon} Lv.${tier.level} ${tier.name} ×${tier.multiplier.toFixed(1)}`;
          comboPill.style.background = tier.color;
          updateHoldButtonUi();

          if (tier.level === 5) {
            feverVignette.classList.add('active');
            state.kissTimer = 0.1;
          }
        }

        state.score += lvl.baseScoreRate * tier.multiplier * dt;
        updateScoreHud();

        // Spawn 3D floating hearts
        state.heartSpawnTimer -= dt;
        if (state.heartSpawnTimer <= 0) {
          state.heartSpawnTimer = Math.max(0.14, 0.42 - tier.level * 0.06);
          const mid = new THREE.Vector3().lerpVectors(
            boss.root.position,
            girl.root.position,
            0.5
          );
          mid.y += 1.65;
          officeEnv.spawnHeart(
            mid,
            tier.level >= 4 ? 0xff2e63 : 0xff6b9d,
            0.5 + tier.level * 0.08
          );
          sound.playHeartTick(tier.level);
        }

        // Swirling petals during Waltz & Fever
        if (tier.level >= 4) {
          state.petalSpawnTimer -= dt;
          if (state.petalSpawnTimer <= 0) {
            state.petalSpawnTimer = 0.11;
            officeEnv.spawnPetal(new THREE.Vector3(0.75, 0, 1.05));
          }
        }

        // Cute floating comic romance chatter
        state.lineTimer -= dt;
        if (state.lineTimer <= 0) {
          state.lineTimer = 2.0;
          const bLine =
            tier.bossLines[Math.floor(Math.random() * tier.bossLines.length)];
          const gLine =
            tier.girlLines[Math.floor(Math.random() * tier.girlLines.length)];
          showBubble('boss', bLine, 'love', 1.75);
          window.setTimeout(() => {
            if (state.isHolding && state.screen === 'playing') {
              showBubble('girl', gLine, 'love', 1.75);
            }
          }, 420);
        }

        if (state.score >= lvl.targetScore) {
          showResult(true);
        }
      }

      // Coworker Patrol AI
      if (state.screen === 'playing') {
        updatePatrol(dt, elapsed);
      }
    }
  }

  // Update 3D Animations & Particles
  animateCharacters(dt, elapsed);
  officeEnv.updateParticles(dt, elapsed);

  // Smooth Camera Breathing + Gentle Fever Zoom + Caught Shake
  const feverZoom = state.screen === 'playing' && state.currentComboLevel >= 5 ? -0.9 : 0;
  const titleOrbitX = state.screen === 'title' ? Math.sin(elapsed * 0.55) * 0.75 : 0;
  const shakeX = state.caughtFreezeTimer > 0 ? Math.sin(elapsed * 55) * 0.12 : 0;

  camera.position.set(
    baseCamPos.x + titleOrbitX + shakeX,
    baseCamPos.y + Math.sin(elapsed * 1.1) * 0.08 + feverZoom * 0.35,
    baseCamPos.z + feverZoom
  );
  camera.lookAt(baseCamLook);

  updateBubbles(dt);
  renderer.render(scene, camera);
}

// Start on Cover / Title Screen
showTitleScreen();
syncSoundUi();
requestAnimationFrame(tick);
