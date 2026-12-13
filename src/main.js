import * as THREE from 'three';
import './style.css';
import { sound } from './audio.js';
import {
  LEVELS,
  COMBO_TIERS,
  MAX_LOVE_HEAT,
  HEAT_GRACE_SECONDS,
  HEAT_RELEASE_PENALTY,
  HEAT_DECAY_IDLE,
  HEAT_DECAY_DANGER,
  getComboTier,
  WORK_LINES_BOSS,
  WORK_LINES_GIRL,
  COWORKER_LINES,
} from './levels.js';
import {
  createBossCharacter,
  createGirlCharacter,
  createCoffeeCoworker,
  createGossipCoworker,
  createJanitorCoworker,
  createDirectorCoworker,
  createOfficeChair,
} from './characters.js';
import { buildOfficeScene } from './officeScene.js';
import { ComicIntroController } from './comic.js';

// === CLEARED PROGRESS PERSISTENCE ===
const STORAGE_KEY = 'office_secret_love_cleared_v1';
function loadClearedLevels() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}
function saveClearedLevel(levelId) {
  clearedLevels.add(levelId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...clearedLevels]));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}
const clearedLevels = loadClearedLevels();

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
const comboPillText = document.getElementById('combo-pill-text');
const comboHeatFill = document.getElementById('combo-heat-fill');
const eventPill = document.getElementById('event-pill');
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
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdcf4ff);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 80);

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
const janitor = createJanitorCoworker();
const director = createDirectorCoworker();

const COWORKERS = {
  coffee: coffeeGuy,
  gossip: gossipLady,
  janitor,
  director,
};

scene.add(
  boss.root,
  girl.root,
  coffeeGuy.root,
  gossipLady.root,
  janitor.root,
  director.root
);

// Verified Zero-Clipping Seat & Exterior Waypoints
const BOSS_SEAT = new THREE.Vector3(-1.35, 0, -0.95);
const GIRL_SEAT = new THREE.Vector3(2.05, 0, -0.95);
const BOSS_AISLE_GATE = new THREE.Vector3(-0.3, 0, -0.9);
const GIRL_AISLE_GATE = new THREE.Vector3(1.0, 0, -0.9);

const DOOR_OUTSIDE = new THREE.Vector3(-4.85, 0, 0.25);
const DOOR_INSIDE = new THREE.Vector3(-2.45, 0, 0.55);

// Exterior hallway coordinates strictly behind back wall (z = -4.05, ledge top y = 0.88)
const WIN_RIGHT_HIDE = new THREE.Vector3(3.35, 0.88, -4.05);
const WIN_PEEK = new THREE.Vector3(1.85, 0.88, -4.05);
const WIN_LEFT_HIDE = new THREE.Vector3(0.35, 0.88, -4.05);

Object.values(COWORKERS).forEach((cw) => {
  cw.root.position.copy(DOOR_OUTSIDE);
  cw.root.visible = false;
});

// === MATH & SMOOTH ANIMATION HELPERS ===
function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function applyWalkPose(actor, walkPhase, movingFactor = 1) {
  const k = Math.max(0, Math.min(1, movingFactor));
  if (k <= 0.01) {
    actor.bodyPivot.position.y = THREE.MathUtils.lerp(actor.bodyPivot.position.y, 0, 0.25);
    actor.bodyPivot.rotation.z = THREE.MathUtils.lerp(actor.bodyPivot.rotation.z, 0, 0.25);
    actor.leftLeg.rotation.x = THREE.MathUtils.lerp(actor.leftLeg.rotation.x, 0, 0.25);
    actor.rightLeg.rotation.x = THREE.MathUtils.lerp(actor.rightLeg.rotation.x, 0, 0.25);
    actor.leftArm.rotation.x = THREE.MathUtils.lerp(actor.leftArm.rotation.x, 0, 0.25);
    actor.rightArm.rotation.x = THREE.MathUtils.lerp(actor.rightArm.rotation.x, 0, 0.25);
    return;
  }
  const s = Math.sin(walkPhase);
  actor.bodyPivot.position.y = Math.abs(s) * 0.085 * k;
  actor.bodyPivot.rotation.z = s * 0.055 * k;
  actor.leftLeg.rotation.x = s * 0.58 * k;
  actor.rightLeg.rotation.x = -s * 0.58 * k;
  actor.leftArm.rotation.x = -s * 0.42 * k;
  actor.rightArm.rotation.x = s * 0.42 * k;
}

/**
 * Route Boss & Sweetheart cleanly through the open center aisle so they NEVER clip through desks!
 */
function moveThroughAisle(charObj, chairObj, targetPos, targetYaw, dt, withChair = true) {
  const pos = charObj.root.position;
  const isBoss = charObj === boss;
  const gate = isBoss ? BOSS_AISLE_GATE : GIRL_AISLE_GATE;
  const deskZoneX = isBoss ? pos.x < -0.68 : pos.x > 1.38;
  const targetDeskZoneX = isBoss ? targetPos.x < -0.68 : targetPos.x > 1.38;

  let steer = targetPos;
  if (pos.z < -0.5 && deskZoneX && targetPos.z > -0.45) {
    // Exit desk sideways into open center aisle first
    steer = gate;
  } else if (pos.z > -0.45 && targetPos.z < -0.52 && targetDeskZoneX) {
    // Enter open center aisle first before sliding behind desk
    steer = gate;
  }

  const speed = steer === gate ? Math.min(1, dt * 13) : Math.min(1, dt * 10.5);
  pos.lerp(steer, speed);
  charObj.root.rotation.y = lerpAngle(charObj.root.rotation.y, targetYaw, Math.min(1, dt * 12));

  if (withChair) {
    chairObj.position.copy(pos);
    chairObj.rotation.y = charObj.root.rotation.y;
  }
}

// === FLOATING 3D SPEECH BUBBLES ===
function createSpeechBubbleEl() {
  const el = document.createElement('div');
  el.className = 'speech-bubble';
  bubblesLayer.appendChild(el);
  return el;
}

const bubbles = {
  boss: { el: createSpeechBubbleEl(), timer: 0, target: boss.root, offsetY: 2.15 },
  girl: { el: createSpeechBubbleEl(), timer: 0, target: girl.root, offsetY: 2.15 },
  coworker: { el: createSpeechBubbleEl(), timer: 0, target: coffeeGuy.root, offsetY: 2.15 },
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
      const clampedX = Math.max(82, Math.min(w - 82, sx));
      const clampedY = Math.max(76, Math.min(h - 108, sy));
      b.el.style.left = `${clampedX}px`;
      b.el.style.top = `${clampedY}px`;
    }
  });
}

// === SMART RESPONSIVE CAMERA (LOWER ELEVATION FOR CRYSTAL-CLEAR FACES & EYES) ===
const baseCamPos = new THREE.Vector3();
const baseCamLook = new THREE.Vector3();

function updateResponsiveCamera() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);

  renderer.setSize(w, h, false);
  camera.aspect = aspect;

  if (aspect < 0.82) {
    // Mobile Portrait: horizontal-FOV fit ensuring left doorway and right desk stay in view + clear faces
    camera.fov = 48;
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const hTan = Math.tan(vFovRad / 2) * aspect;
    const desiredHalfWidth = 4.35;
    const dist = Math.max(13.5, Math.min(22.0, desiredHalfWidth / Math.max(0.18, hTan)));
    baseCamLook.set(-0.22, 0.6, -0.2);
    baseCamPos.set(
      baseCamLook.x + dist * 0.11,
      baseCamLook.y + dist * 0.44,
      baseCamLook.z + dist * 0.88
    );
  } else if (aspect < 1.18) {
    // Tablet / Square
    camera.fov = 40;
    baseCamLook.set(0.05, 0.88, -0.25);
    baseCamPos.set(1.25, 5.9, 9.4);
  } else if (h < 540) {
    // Mobile Landscape: lower camera tilt so faces & eyes stay large and alerts stay neatly above heads
    camera.fov = 38;
    baseCamLook.set(0.12, 1.05, -0.25);
    baseCamPos.set(1.25, 5.15, 8.55);
  } else {
    // Desktop 16:9 and 16:10
    camera.fov = aspect >= 1.7 ? 35 : 37;
    baseCamLook.set(0.15, 0.96, -0.25);
    baseCamPos.set(1.35, 5.2, 8.65);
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
  loveHeat: 0, // Balanced momentum meter with grace + cool-down
  releaseGraceTimer: 0,
  currentComboLevel: 0,
  maxComboReached: 1,
  dodges: 0,
  heartSpawnTimer: 0,
  petalSpawnTimer: 0,
  kissTimer: 0,
  lineTimer: 0,
  caughtFreezeTimer: 0,
  fireworkTimer: 1.5,
  // Level Gimmicks
  goldenActive: false,
  blackoutActive: false,
  blackoutTimer: 0,
  // Coworker Patrol AI
  patrol: {
    phase: 'idle', // 'idle' | 'warning' | 'entering' | 'watching' | 'leaving' | 'fakeout_warn' | 'fakeout_peek'
    mode: 'door', // 'door' | 'window'
    timer: 4.5,
    duration: 4.5,
    actor: coffeeGuy,
    actorKey: 'coffee',
    didCatchThisVisit: false,
    willFakeOut: false,
    didRelay: false,
    didBlackoutThisCycle: false,
    walkPhase: 0,
    leaveStartPos: new THREE.Vector3(),
    fakeStartPos: new THREE.Vector3(),
    fakeStartYaw: 0,
  },
};

function currentLevel() {
  return LEVELS[state.levelIndex];
}

function isDangerPhase() {
  const ph = state.patrol.phase;
  return (
    ph === 'warning' ||
    ph === 'entering' ||
    ph === 'watching' ||
    ph === 'fakeout_warn' ||
    ph === 'fakeout_peek'
  );
}

// === MENU & COMIC SETUP ===
function buildLevelSelectMenu() {
  menuLevelsList.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const cleared = clearedLevels.has(lvl.id);
    const btn = document.createElement('button');
    btn.className = 'level-pick-btn';
    btn.innerHTML = `
      <div class="level-pick-header">
        <div class="level-pick-title">${lvl.name}</div>
        ${cleared ? '<span class="level-pick-cleared">⭐ 已過關</span>' : ''}
      </div>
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
  state.loveHeat = 0;
  state.releaseGraceTimer = 0;
  state.blackoutActive = false;
  state.goldenActive = false;
  sound.setBgmMode('idle');
  officeEnv.applyTheme(LEVELS[0]);
  bossChair.setColor(LEVELS[0].theme.bossChairColor);
  girlChair.setColor(LEVELS[0].theme.girlChairColor);
  buildLevelSelectMenu();

  menuLevelsList.classList.add('hidden');
  menuHowtoBox.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
  comicOverlay.classList.add('hidden');
  gameHud.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  feverVignette.classList.remove('active');
  eventPill.className = 'event-pill';
  comboPill.classList.remove('visible', 'frozen', 'cooling');
  dangerBanner.classList.remove('visible');

  Object.values(COWORKERS).forEach((cw) => {
    cw.root.visible = false;
    cw.root.rotation.set(0, 0, 0);
    cw.setEmotionIcon(null);
  });
  boss.root.rotation.set(0, 0.65, 0);
  girl.root.rotation.set(0, -0.65, 0);
  boss.setEmotionIcon(null);
  girl.setEmotionIcon(null);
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
    span.textContent = i < state.lives ? '❤️' : '🤍';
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

function updateComboUi() {
  const tier = getComboTier(state.loveHeat);
  const heatPct = Math.min(100, (state.loveHeat / COMBO_TIERS[4].minHold) * 100);
  comboHeatFill.style.width = `${heatPct}%`;

  if (state.isHolding) {
    comboPillText.textContent = `${tier.icon} Lv.${tier.level} ${tier.name} ×${tier.multiplier.toFixed(1)}`;
    comboPill.style.background = tier.color;
    comboPill.classList.add('visible');
    comboPill.classList.remove('frozen', 'cooling');
  } else if (state.loveHeat > 0.15) {
    if (state.releaseGraceTimer > 0) {
      comboPillText.textContent = `🔥 餘溫保留 ${tier.icon} Lv.${tier.level}`;
      comboPill.style.background = '#f59e0b';
      comboPill.classList.add('visible', 'frozen');
      comboPill.classList.remove('cooling');
    } else {
      comboPillText.textContent = `❄️ 熱度冷卻中 ${tier.icon} Lv.${tier.level}`;
      comboPill.style.background = '#64748b';
      comboPill.classList.add('visible', 'cooling');
      comboPill.classList.remove('frozen');
    }
  } else {
    comboPill.classList.remove('visible', 'frozen', 'cooling');
  }
}

function updateEventPillUi() {
  if (state.blackoutActive) {
    eventPill.textContent = '⚡ 停電浪漫時刻！趁黑放閃 2× 分數！';
    eventPill.className = 'event-pill visible blackout';
  } else if (state.goldenActive) {
    eventPill.textContent = '✨ 同事買下午茶去啦！黃金放閃加速！';
    eventPill.className = 'event-pill visible golden';
  } else {
    eventPill.className = 'event-pill';
  }
}

function triggerBlackout(duration = 3.2) {
  state.blackoutActive = true;
  state.blackoutTimer = duration;
  officeEnv.setBlackout(true);
  sound.playBlackout();
  updateEventPillUi();
}

function endBlackout() {
  state.blackoutActive = false;
  state.blackoutTimer = 0;
  officeEnv.setBlackout(false);
  updateEventPillUi();
}

function scheduleNextCoworker() {
  const lvl = currentLevel();
  const p = state.patrol;
  p.phase = 'idle';
  p.didCatchThisVisit = false;
  p.didRelay = false;
  p.didBlackoutThisCycle = false;
  p.walkPhase = 0;
  p.willFakeOut = Math.random() < lvl.fakeOutChance;
  p.mode = Math.random() < lvl.windowPeekChance ? 'window' : 'door';

  const isGolden = Math.random() < (lvl.goldenWindowChance || 0);
  state.goldenActive = isGolden;
  if (isGolden) {
    p.timer = 5.6 + Math.random() * 1.6;
    sound.playGoldenWindow();
  } else {
    p.timer =
      lvl.minSafeInterval + Math.random() * (lvl.maxSafeInterval - lvl.minSafeInterval);
  }
  p.duration = p.timer;

  const key = lvl.coworkers[Math.floor(Math.random() * lvl.coworkers.length)];
  p.actorKey = key;
  p.actor = COWORKERS[key] || coffeeGuy;
  bubbles.coworker.target = p.actor.root;

  Object.values(COWORKERS).forEach((cw) => {
    cw.root.visible = false;
    cw.setEmotionIcon(null);
    cw.headGroup.rotation.y = 0;
    cw.headGroup.rotation.z = 0;
  });

  dangerBanner.classList.remove('visible');
  actionHoldBtn.classList.remove('danger-pulse');
  updateEventPillUi();
}

function startLevel(idx) {
  state.levelIndex = idx;
  const lvl = currentLevel();

  state.screen = 'playing';
  state.score = 0;
  state.lives = lvl.maxLives;
  state.isHolding = false;
  state.loveHeat = 0;
  state.releaseGraceTimer = 0;
  state.currentComboLevel = 0;
  state.maxComboReached = 1;
  state.dodges = 0;
  state.caughtFreezeTimer = 0;
  state.fireworkTimer = 1.4;
  state.goldenActive = false;
  state.blackoutActive = false;
  state.blackoutTimer = 0;

  officeEnv.applyTheme(lvl);
  bossChair.setColor(lvl.theme.bossChairColor || 0xe8898b);
  girlChair.setColor(lvl.theme.girlChairColor || 0xff9eb5);
  officeEnv.doorPivot.rotation.y = 0;
  officeEnv.paperPlane.visible = false;
  boss.rose.visible = false;
  feverVignette.classList.remove('active');

  boss.root.position.copy(BOSS_SEAT);
  bossChair.position.copy(BOSS_SEAT);
  boss.root.rotation.set(0, 0.14, 0);
  bossChair.rotation.set(0, 0.14, 0);

  girl.root.position.copy(GIRL_SEAT);
  girlChair.position.copy(GIRL_SEAT);
  girl.root.rotation.set(0, -0.14, 0);
  girlChair.rotation.set(0, -0.14, 0);

  boss.setExpression('work');
  girl.setExpression('work');
  boss.setEmotionIcon(null);
  girl.setEmotionIcon(null);
  officeEnv.bossDesk.setScreenMode('work');
  officeEnv.girlDesk.setScreenMode('work');

  menuLevelsList.classList.add('hidden');
  menuHowtoBox.classList.add('hidden');
  titleOverlay.classList.add('hidden');
  comicOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  gameHud.classList.remove('hidden');
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }

  hudStageBadge.textContent = lvl.shortName;
  renderLives();
  updateScoreHud();
  updateComboUi();
  updateHoldButtonUi();
  dangerBanner.classList.remove('visible');

  hideBubble('boss');
  hideBubble('girl');
  hideBubble('coworker');

  scheduleNextCoworker();
  // Give a friendly starting runway on every level
  state.patrol.timer = Math.max(4.5, state.patrol.timer);
  state.patrol.duration = state.patrol.timer;
  showBubble('boss', `${lvl.shortName}開始！趁沒人按住放閃♥`, 'love', 2.2);

  sound.setBgmMode('play');
}

// === ONE-BUTTON HOLD INPUT (TOUCH + MOUSE + SPACEBAR) ===
function updateHoldButtonUi() {
  const isDanger = isDangerPhase() && !state.blackoutActive;

  if (state.isHolding) {
    actionHoldBtn.classList.add('holding');
    if (isDanger) {
      actionHoldBtn.classList.add('danger-pulse');
      actionBtnIcon.textContent = '✋';
      actionBtnLabel.textContent = '有人來了！快放開！';
    } else {
      actionHoldBtn.classList.remove('danger-pulse');
      const tier = getComboTier(state.loveHeat);
      actionBtnIcon.textContent = tier.icon;
      actionBtnLabel.textContent = `放閃中・${tier.name}`;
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
    sound.setBgmMode(isDangerPhase() && !state.blackoutActive ? 'danger' : 'love');
    const tier = getComboTier(state.loveHeat);
    state.currentComboLevel = tier.level;
    state.maxComboReached = Math.max(state.maxComboReached, tier.level);
    state.heartSpawnTimer = 0.05;
    state.lineTimer = 0.25;
    officeEnv.bossDesk.setScreenMode('love');
    officeEnv.girlDesk.setScreenMode('love');
    boss.setExpression(tier.level >= 5 ? 'fever' : 'love');
    girl.setExpression(tier.level >= 5 ? 'fever' : 'love');
    boss.setEmotionIcon(tier.level >= 5 ? '💋' : '💖');
    girl.setEmotionIcon(tier.level >= 5 ? '💋' : '💖');
    if (tier.level >= 5) {
      feverVignette.classList.add('active');
    }
    updateComboUi();
  } else {
    // Instant snap back to work with small release penalty + brief grace pause before cooling
    sound.playReleaseWork();
    if (isDangerPhase() && !state.blackoutActive) {
      sound.setBgmMode('danger');
    } else {
      sound.setBgmMode('play');
    }
    state.loveHeat = Math.max(0, state.loveHeat - HEAT_RELEASE_PENALTY);
    state.releaseGraceTimer = HEAT_GRACE_SECONDS;
    state.currentComboLevel = getComboTier(state.loveHeat).level;

    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;
    feverVignette.classList.remove('active');
    officeEnv.bossDesk.setScreenMode('work');
    officeEnv.girlDesk.setScreenMode('work');

    const dangerNow = isDangerPhase();
    boss.setExpression(dangerNow ? 'panic' : 'work');
    girl.setExpression(dangerNow ? 'panic' : 'work');
    boss.setEmotionIcon(dangerNow ? '💦' : null);
    girl.setEmotionIcon(dangerNow ? '💦' : null);
    updateComboUi();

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
    if (state.screen === 'playing') {
      e.preventDefault();
    }
    if (state.isHolding) setHolding(false);
  }
});

// === RESULT MODAL ===
function showResult(won) {
  state.screen = 'result';
  state.isHolding = false;
  state.releaseGraceTimer = 0;
  state.blackoutActive = false;
  officeEnv.setBlackout(false);
  feverVignette.classList.remove('active');
  comboPill.classList.remove('visible', 'frozen', 'cooling');
  eventPill.className = 'event-pill';
  dangerBanner.classList.remove('visible');
  officeEnv.paperPlane.visible = false;
  sound.setBgmMode('idle');

  const lvl = currentLevel();
  const isFinalLevel = state.levelIndex >= LEVELS.length - 1;

  statScore.textContent = String(Math.floor(state.score));
  statMaxCombo.textContent = `Lv.${state.maxComboReached}`;
  statDodges.textContent = `${state.dodges} 次`;

  if (won) {
    saveClearedLevel(lvl.id);
    sound.playLevelWin();
    officeEnv.spawnBurst(new THREE.Vector3(0.35, 1.8, 0.5), 22);
    if (isFinalLevel) {
      officeEnv.spawnFirework(new THREE.Vector3(-0.6, 2.4, 0.4));
      officeEnv.spawnFirework(new THREE.Vector3(1.2, 2.5, 0.4));
      resultEmoji.textContent = '💍';
      resultTitle.textContent = '十關全破！跨年煙火大結局！';
      resultDesc.textContent =
        '小老闆與小美成功通過十道浪漫考驗，成為全公司最甜蜜的秘密情侶！';
      resultPrimaryBtn.textContent = '重玩第 1 關 ♥';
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
      '同事看到你們偷偷放閃了！記得看到門口或窗外警告就立刻「放開」裝忙，並把握時間重新累積熱度喔！';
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
  state.loveHeat = 0;
  state.releaseGraceTimer = 0;
  state.currentComboLevel = 0;
  state.caughtFreezeTimer = 1.65;

  feverVignette.classList.remove('active');
  comboPill.classList.remove('visible', 'frozen', 'cooling');
  officeEnv.paperPlane.visible = false;
  boss.rose.visible = false;

  boss.setExpression('caught');
  girl.setExpression('caught');
  boss.setEmotionIcon('😱');
  girl.setEmotionIcon('😱');
  p.actor.setExpression('shocked');
  p.actor.setEmotionIcon('❗');

  const lines = COWORKER_LINES[p.actorKey]?.caught || COWORKER_LINES.coffee.caught;
  showBubble('coworker', lines[Math.floor(Math.random() * lines.length)], 'danger', 1.7);
  showBubble('boss', '呀！被發現了！！', 'danger', 1.5);
  showBubble('girl', '完蛋了啦！！', 'danger', 1.5);
  updateComboUi();
  updateHoldButtonUi();
}

// === SMOOTH COWORKER PATROL UPDATE (DOOR + CORRIDOR WINDOW + FAKE-OUT + RELAY + BLACKOUT) ===
function updatePatrol(dt, elapsed) {
  const lvl = currentLevel();
  const p = state.patrol;
  const actor = p.actor;

  // Blackout timer management
  if (state.blackoutActive) {
    state.blackoutTimer -= dt;
    if (state.blackoutTimer <= 0) {
      endBlackout();
    }
  }

  if (p.phase === 'idle') {
    officeEnv.doorPivot.rotation.y = THREE.MathUtils.lerp(
      officeEnv.doorPivot.rotation.y,
      0,
      dt * 7
    );
    p.timer -= dt;

    // Random blackout surprise on Levels 5, 8, 10!
    if (
      lvl.blackoutChance > 0 &&
      !p.didBlackoutThisCycle &&
      !state.blackoutActive &&
      p.timer < p.duration * 0.6 &&
      Math.random() < lvl.blackoutChance * dt * 1.4
    ) {
      p.didBlackoutThisCycle = true;
      triggerBlackout(3.4);
    }

    if (p.timer <= 0) {
      state.goldenActive = false;
      updateEventPillUi();

      p.phase = 'warning';
      p.duration = lvl.warningDuration;
      p.timer = p.duration;
      sound.playWarning(false);
      sound.setBgmMode(state.blackoutActive ? 'love' : 'danger');
      dangerText.textContent =
        p.mode === 'window'
          ? '👀 窗外走廊有腳步聲！快放手！'
          : '🚪 有人要進門了！快放手！';
      dangerBanner.classList.add('visible');

      if (p.mode === 'window') {
        actor.root.visible = true;
        actor.root.position.copy(WIN_RIGHT_HIDE);
        actor.root.rotation.y = -Math.PI / 2;
        actor.setEmotionIcon('❓');
      }
      updateHoldButtonUi();
      updateComboUi();
    }
    return;
  }

  if (p.phase === 'warning') {
    p.timer -= dt;
    const ratio = Math.max(0, p.timer / p.duration);
    dangerBarFill.style.width = `${ratio * 100}%`;

    if (p.mode === 'door') {
      officeEnv.doorPivot.rotation.y = Math.sin(elapsed * 40) * 0.05;
      officeEnv.knob.scale.setScalar(1 + Math.sin(elapsed * 30) * 0.18);
    } else {
      // Smoothly walk slightly behind right wall edge before entering window view
      const prepT = easeInOutCubic(1 - ratio) * 0.25;
      actor.root.position.lerpVectors(WIN_RIGHT_HIDE, WIN_PEEK, prepT);
      actor.root.rotation.y = -Math.PI / 2;
      p.walkPhase += dt * 11;
      applyWalkPose(actor, p.walkPhase, 0.85);
    }

    if (p.timer <= 0) {
      officeEnv.knob.scale.setScalar(1);
      p.phase = 'entering';
      p.duration = p.mode === 'door' ? 0.9 : 0.85;
      p.timer = p.duration;
      actor.root.visible = true;
      actor.setExpression('suspicious');
      actor.setEmotionIcon('👀');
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
    p.walkPhase += dt * 13.5;

    if (p.mode === 'door') {
      const doorT = easeOutCubic(Math.min(1, t / 0.45));
      officeEnv.doorPivot.rotation.y = THREE.MathUtils.lerp(0.15, 1.45, doorT);
      const walkT = easeInOutCubic(Math.max(0, (t - 0.1) / 0.9));
      actor.root.position.lerpVectors(DOOR_OUTSIDE, DOOR_INSIDE, walkT);
      // Turn smoothly toward desks near arrival
      const turnT = easeInOutCubic(Math.max(0, (t - 0.65) / 0.35));
      actor.root.rotation.y = lerpAngle(Math.PI / 2, 1.12, turnT);
      applyWalkPose(actor, p.walkPhase, walkT < 0.98 ? 1 : 0.3);
    } else {
      // Walk along exterior corridor ledge strictly OUTSIDE back wall (z = -4.05)
      const walkT = easeInOutCubic(t);
      const startX = THREE.MathUtils.lerp(WIN_RIGHT_HIDE.x, WIN_PEEK.x, 0.25);
      actor.root.position.set(
        THREE.MathUtils.lerp(startX, WIN_PEEK.x, walkT),
        WIN_PEEK.y,
        WIN_PEEK.z
      );
      const turnT = easeInOutCubic(Math.max(0, (t - 0.65) / 0.35));
      actor.root.rotation.y = lerpAngle(-Math.PI / 2, 0, turnT);
      applyWalkPose(actor, p.walkPhase, walkT < 0.96 ? 1 : 0.25);
    }

    if (p.timer <= 0) {
      p.phase = 'watching';
      const [minS, maxS] = lvl.stayDuration;
      p.duration = minS + Math.random() * (maxS - minS);
      p.timer = p.duration;
      applyWalkPose(actor, p.walkPhase, 0);
      dangerText.textContent = state.blackoutActive
        ? '⚡ 停電摸黑中！同事看不見！'
        : p.mode === 'window'
        ? '👀 同事在窗外盯著！裝忙！'
        : '👀 同事在看！千萬別放閃！';
      dangerBarFill.style.width = '100%';
    }
    return;
  }

  if (p.phase === 'watching' || p.phase === 'fakeout_peek') {
    p.timer -= dt;
    dangerBarFill.style.width = `${Math.max(0, (p.timer / p.duration) * 100)}%`;

    if (p.phase === 'fakeout_peek' && p.timer > p.duration - 0.45) {
      // Smoothly step back in during first 0.45s of fake-out peek!
      const stepT = easeInOutCubic((p.duration - p.timer) / 0.45);
      const dest = p.mode === 'door' ? DOOR_INSIDE : WIN_PEEK;
      const destYaw = p.mode === 'door' ? 1.12 : 0;
      actor.root.position.lerpVectors(p.fakeStartPos, dest, stepT);
      actor.root.rotation.y = lerpAngle(p.fakeStartYaw, destYaw, stepT);
      p.walkPhase += dt * 13;
      applyWalkPose(actor, p.walkPhase, 0.9);
    } else {
      applyWalkPose(actor, p.walkPhase, 0);
      actor.headGroup.rotation.y = Math.sin(elapsed * 4.2) * 0.36;
    }

    if (state.isHolding) {
      if (state.blackoutActive) {
        // Blackout shields players from getting caught!
        if (Math.random() < dt * 0.9) {
          showBubble('coworker', '黑漆漆的…怎麼都看不見？', '', 1.2);
        }
      } else {
        triggerCaught();
        return;
      }
    } else {
      boss.setExpression('panic');
      girl.setExpression('panic');
      boss.setEmotionIcon('💦');
      girl.setEmotionIcon('💦');
    }

    if (p.timer <= 0) {
      actor.headGroup.rotation.y = 0;
      actor.setExpression('work');
      actor.setEmotionIcon(null);
      p.phase = 'leaving';
      p.duration = p.mode === 'door' ? 1.05 : 0.95;
      p.timer = p.duration;
      p.leaveStartPos.copy(actor.root.position);
      p.leaveStartYaw = actor.root.rotation.y;

      if (!p.didCatchThisVisit) {
        state.dodges++;
        state.score += lvl.dodgeBonus;
        updateScoreHud();
        sound.playSafeDodge();
        const safeLines = COWORKER_LINES[p.actorKey]?.safe || COWORKER_LINES.coffee.safe;
        showBubble(
          'coworker',
          safeLines[Math.floor(Math.random() * safeLines.length)],
          '',
          1.45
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
    p.walkPhase += dt * 13;

    if (p.mode === 'door') {
      const turnT = easeInOutCubic(Math.min(1, t / 0.2));
      actor.root.rotation.y = lerpAngle(p.leaveStartYaw || 1.12, -Math.PI / 2, turnT);
      const walkT = easeInOutCubic(Math.max(0, Math.min(1, (t - 0.12) / 0.64)));
      actor.root.position.lerpVectors(p.leaveStartPos, DOOR_OUTSIDE, walkT);
      applyWalkPose(actor, p.walkPhase, walkT > 0 && walkT < 0.99 ? 1 : 0);
      // Close door smoothly ONLY AFTER coworker is safely outside!
      const closeT = easeInOutCubic(Math.max(0, (t - 0.74) / 0.26));
      officeEnv.doorPivot.rotation.y = THREE.MathUtils.lerp(1.45, 0, closeT);
    } else {
      const turnT = easeInOutCubic(Math.min(1, t / 0.22));
      actor.root.rotation.y = lerpAngle(p.leaveStartYaw || 0, -Math.PI / 2, turnT);
      const walkT = easeInOutCubic(Math.max(0, (t - 0.16) / 0.84));
      actor.root.position.lerpVectors(p.leaveStartPos, WIN_LEFT_HIDE, walkT);
      applyWalkPose(actor, p.walkPhase, walkT < 0.99 ? 1 : 0);
    }

    // Smooth Fake-out turnback mechanic (zero teleport!)
    if (
      p.willFakeOut &&
      !p.didCatchThisVisit &&
      !state.blackoutActive &&
      t >= 0.54 &&
      t <= 0.64
    ) {
      p.willFakeOut = false;
      p.fakeStartPos.copy(actor.root.position);
      p.fakeStartYaw = actor.root.rotation.y;
      p.phase = 'fakeout_warn';
      p.duration = 0.78;
      p.timer = p.duration;
      sound.playWarning(true);
      actor.setEmotionIcon('❗');
      dangerText.textContent = '⚠️ 假動作！同事突然回頭！！';
      dangerBanner.classList.add('visible');
      showBubble('coworker', '等等…我忘記拿東西了！', 'danger', 1.25);
      updateHoldButtonUi();
      return;
    }

    if (p.timer <= 0) {
      applyWalkPose(actor, p.walkPhase, 0);

      // Level 9 & 10 Double Relay Twist: door coworker leaves -> window coworker peeks right after!
      if (
        p.mode === 'door' &&
        !p.didRelay &&
        !p.didCatchThisVisit &&
        Math.random() < (lvl.doubleRelayChance || 0)
      ) {
        actor.root.visible = false;
        p.didRelay = true;
        p.mode = 'window';
        p.phase = 'warning';
        p.duration = 1.05;
        p.timer = p.duration;
        const key = lvl.coworkers[Math.floor(Math.random() * lvl.coworkers.length)];
        p.actorKey = key;
        p.actor = COWORKERS[key] || gossipLady;
        bubbles.coworker.target = p.actor.root;
        p.actor.root.visible = true;
        p.actor.root.position.copy(WIN_RIGHT_HIDE);
        p.actor.root.rotation.y = -Math.PI / 2;
        p.actor.setEmotionIcon('❗');
        sound.playWarning(true);
        dangerText.textContent = '⚡ 雙重突襲！窗外有人接力偷看！';
        dangerBanner.classList.add('visible');
        updateHoldButtonUi();
        return;
      }

      boss.setExpression(state.isHolding ? (state.currentComboLevel >= 5 ? 'fever' : 'love') : 'work');
      girl.setExpression(state.isHolding ? (state.currentComboLevel >= 5 ? 'fever' : 'love') : 'work');
      boss.setEmotionIcon(state.isHolding ? (state.currentComboLevel >= 5 ? '💋' : '💖') : null);
      girl.setEmotionIcon(state.isHolding ? (state.currentComboLevel >= 5 ? '💋' : '💖') : null);
      sound.setBgmMode(state.isHolding ? 'love' : 'play');
      scheduleNextCoworker();
      updateHoldButtonUi();
      updateComboUi();
    }
    return;
  }

  if (p.phase === 'fakeout_warn') {
    p.timer -= dt;
    const t = 1 - Math.max(0, p.timer / p.duration);
    dangerBarFill.style.width = `${Math.max(0, (p.timer / p.duration) * 100)}%`;
    const lookBackYaw = p.mode === 'door' ? Math.PI / 2 : 0;
    actor.root.rotation.y = lerpAngle(p.fakeStartYaw, lookBackYaw, easeOutCubic(Math.min(1, t * 2)));
    actor.headGroup.rotation.z = Math.sin(elapsed * 26) * 0.12;
    applyWalkPose(actor, p.walkPhase, 0);

    if (p.timer <= 0) {
      actor.headGroup.rotation.z = 0;
      actor.setExpression('suspicious');
      actor.setEmotionIcon('👀');
      p.fakeStartPos.copy(actor.root.position);
      p.fakeStartYaw = actor.root.rotation.y;
      p.phase = 'fakeout_peek';
      p.duration = 1.25;
      p.timer = p.duration;
    }
  }
}

// === CHARACTER & 5-TIER ROMANCE ANIMATIONS (ZERO DESK / HEAD CLIPPING) ===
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
    boss.headGroup.rotation.x = -0.14;
    boss.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.2)) * 0.08;
    boss.rightArm.rotation.x = -1.2 + Math.sin(elapsed * 5) * 0.35;
    boss.leftArm.rotation.x = -0.3;

    girl.root.position.set(1.95, 0, 1.05);
    girlChair.position.set(1.95, 0, 1.05);
    girl.root.rotation.y = -0.65;
    girlChair.rotation.y = -0.65;
    girl.setExpression('love');
    girl.headGroup.rotation.x = -0.14;
    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.2 + 1.1)) * 0.08;
    girl.leftArm.rotation.x = -1.2 + Math.sin(elapsed * 4) * 0.25;
    girl.rightArm.rotation.x = -1.2 + Math.sin(elapsed * 4) * 0.25;

    if (Math.random() < dt * 2.4) {
      officeEnv.spawnHeart(new THREE.Vector3(0.2, 1.85, 1.05), 0xff5e8e, 0.58);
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
    // === FRANTIC PRETENDING TO WORK AT DESKS (CLEAN AISLE ROUTING + UPWARD HEAD TILT) ===
    moveThroughAisle(boss, bossChair, BOSS_SEAT, 0.14, dt * 1.4, true);
    moveThroughAisle(girl, girlChair, GIRL_SEAT, -0.14, dt * 1.4, true);

    boss.bodyPivot.position.y = 0.08 + Math.sin(elapsed * 22) * 0.014;
    girl.bodyPivot.position.y = 0.08 + Math.sin(elapsed * 20 + 1) * 0.014;

    // Rapid keyboard typing arms!
    boss.leftArm.rotation.x = -1.15 + Math.sin(elapsed * 32) * 0.24;
    boss.rightArm.rotation.x = -1.15 - Math.sin(elapsed * 32) * 0.24;
    boss.leftArm.rotation.z = 0.1;
    boss.rightArm.rotation.z = -0.1;

    girl.leftArm.rotation.x = -1.1 + Math.sin(elapsed * 28) * 0.22;
    girl.rightArm.rotation.x = -1.1 - Math.sin(elapsed * 28) * 0.22;
    girl.leftArm.rotation.z = 0.1;
    girl.rightArm.rotation.z = -0.1;

    // Seated legs cleanly forward under desk
    boss.leftLeg.rotation.x = -1.25;
    boss.rightLeg.rotation.x = -1.25;
    girl.leftLeg.rotation.x = -1.25;
    girl.rightLeg.rotation.x = -1.25;

    // Tilt face slightly UP toward player so big eyes & expressions are super clear!
    boss.headGroup.rotation.x = -0.14;
    girl.headGroup.rotation.x = -0.14;
    return;
  }

  // === HOLDING: ESCALATING 5-TIER SECRET ROMANCE ANIMATIONS ===
  const tier = getComboTier(state.loveHeat);
  const lerpK = Math.min(1, dt * 8.5);
  boss.headGroup.rotation.x = -0.15;
  girl.headGroup.rotation.x = -0.15;

  if (tier.level === 1) {
    // Lv.1: Sideways peek into open center gap + 3D Love Paper Airplane!
    boss.rose.visible = false;
    moveThroughAisle(boss, bossChair, new THREE.Vector3(-0.35, 0, -0.82), 1.05, dt, true);
    moveThroughAisle(girl, girlChair, new THREE.Vector3(1.05, 0, -0.82), -1.05, dt, true);

    boss.bodyPivot.position.y = 0.08 + Math.abs(Math.sin(elapsed * 7)) * 0.05;
    girl.bodyPivot.position.y = 0.08 + Math.abs(Math.sin(elapsed * 7 + 1)) * 0.05;
    boss.rightArm.rotation.x = -1.6 + Math.sin(elapsed * 8) * 0.45;
    boss.leftArm.rotation.x = -0.5;
    girl.leftArm.rotation.x = -1.5 + Math.sin(elapsed * 8) * 0.2;
    girl.rightArm.rotation.x = -1.5 + Math.sin(elapsed * 8) * 0.2;

    const pt = (elapsed * 1.25) % 1;
    officeEnv.paperPlane.visible = true;
    officeEnv.paperPlane.position.set(
      THREE.MathUtils.lerp(-0.2, 0.9, pt),
      1.38 + Math.sin(pt * Math.PI) * 0.72,
      -0.65 + Math.sin(pt * Math.PI * 2) * 0.2
    );
    officeEnv.paperPlane.rotation.y = Math.PI / 2;
    officeEnv.paperPlane.rotation.x = -Math.cos(pt * Math.PI) * 0.42;
  } else if (tier.level === 2) {
    // Lv.2: Rolling Chair Slide into Wide Center Aisle (distance 1.14 -> zero head clipping!)
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;

    moveThroughAisle(boss, bossChair, new THREE.Vector3(-0.22, 0, 0.65), 0.82, dt, true);
    moveThroughAisle(girl, girlChair, new THREE.Vector3(0.92, 0, 0.65), -0.82, dt, true);

    boss.bodyPivot.position.y = 0.1 + Math.abs(Math.sin(elapsed * 9)) * 0.07;
    girl.bodyPivot.position.y = 0.1 + Math.abs(Math.sin(elapsed * 9 + 0.5)) * 0.07;
    boss.headGroup.rotation.z = -0.1 + Math.sin(elapsed * 6) * 0.05;
    girl.headGroup.rotation.z = 0.1 - Math.sin(elapsed * 6) * 0.05;
    boss.rightArm.rotation.x = -1.3;
    boss.leftArm.rotation.x = -1.3;
    girl.leftArm.rotation.x = -1.45;
    girl.rightArm.rotation.x = -1.45;
    boss.leftLeg.rotation.x = -1.1 + Math.sin(elapsed * 12) * 0.28;
    boss.rightLeg.rotation.x = -1.1 - Math.sin(elapsed * 12) * 0.28;
  } else if (tier.level === 3) {
    // Lv.3: Chairs parked neatly at aisle entrance, Boss kneels ABOVE floor with 3D Rose!
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = true;

    bossChair.position.lerp(new THREE.Vector3(-0.42, 0, -0.82), lerpK);
    bossChair.rotation.y = lerpAngle(bossChair.rotation.y, 0.35, lerpK);
    girlChair.position.lerp(new THREE.Vector3(1.12, 0, -0.82), lerpK);
    girlChair.rotation.y = lerpAngle(girlChair.rotation.y, -0.35, lerpK);

    moveThroughAisle(boss, bossChair, new THREE.Vector3(-0.25, 0, 1.05), 1.15, dt, false);
    moveThroughAisle(girl, girlChair, new THREE.Vector3(0.95, 0, 1.05), -1.15, dt, false);

    boss.bodyPivot.position.y = 0.02; // strictly >= 0 so knees/shoes never sink into floor
    boss.leftLeg.rotation.x = -0.45;
    boss.rightLeg.rotation.x = 0.35;
    boss.rightArm.rotation.x = -1.7 + Math.sin(elapsed * 6) * 0.12;
    boss.leftArm.rotation.x = -0.35;

    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9.5)) * 0.26;
    girl.leftLeg.rotation.x = 0;
    girl.rightLeg.rotation.x = 0;
    girl.leftArm.rotation.x = -2.2 + Math.sin(elapsed * 10) * 0.2;
    girl.rightArm.rotation.x = -2.2 - Math.sin(elapsed * 10) * 0.2;
  } else if (tier.level === 4) {
    // Lv.4: Joyous Spinning Office Waltz in Center Aisle (radius 0.58 -> distance 1.16 -> zero head clipping!)
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;

    const cx = 0.35;
    const cz = 1.15;
    const r = 0.58;
    const spin = elapsed * 2.7;

    boss.root.position.lerp(
      new THREE.Vector3(cx + Math.cos(spin) * r, 0, cz + Math.sin(spin) * r),
      Math.min(1, dt * 12)
    );
    girl.root.position.lerp(
      new THREE.Vector3(cx - Math.cos(spin) * r, 0, cz - Math.sin(spin) * r),
      Math.min(1, dt * 12)
    );
    // Clean Y-only yaw facing each other (never corrupts rotation.x / rotation.z like lookAt!)
    boss.root.rotation.set(
      0,
      Math.atan2(girl.root.position.x - boss.root.position.x, girl.root.position.z - boss.root.position.z),
      0
    );
    girl.root.rotation.set(
      0,
      Math.atan2(boss.root.position.x - girl.root.position.x, boss.root.position.z - girl.root.position.z),
      0
    );

    boss.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8)) * 0.16;
    girl.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8 + Math.PI / 2)) * 0.16;

    boss.leftArm.rotation.x = -1.45;
    boss.rightArm.rotation.x = -1.45;
    girl.leftArm.rotation.x = -1.45;
    girl.rightArm.rotation.x = -1.45;
    boss.leftLeg.rotation.x = Math.sin(elapsed * 10) * 0.42;
    boss.rightLeg.rotation.x = -Math.sin(elapsed * 10) * 0.42;
    girl.leftLeg.rotation.x = -Math.sin(elapsed * 10) * 0.42;
    girl.rightLeg.rotation.x = Math.sin(elapsed * 10) * 0.42;
  } else {
    // Lv.5 FEVER: Adorable Tiptoe Cheek Kiss (distance 0.98..1.12 -> clear heart-eyes & blush faces!)
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;
    boss.setExpression('fever');
    girl.setExpression('fever');

    const kissPulse = Math.sin(elapsed * 7.5);
    const lean = Math.max(0, kissPulse) * 0.14;

    moveThroughAisle(boss, bossChair, new THREE.Vector3(-0.2 + lean, 0, 1.06), 0.85, dt * 1.2, false);
    moveThroughAisle(girl, girlChair, new THREE.Vector3(0.92, 0, 1.14), -0.62, dt * 1.2, false);

    boss.bodyPivot.position.y = 0.08 + Math.max(0, kissPulse) * 0.14;
    boss.headGroup.rotation.x = -0.14 + Math.max(0, kissPulse) * 0.12;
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
      officeEnv.spawnBurst(new THREE.Vector3(0.38, 1.72, 1.12), 10);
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
    const lvl = currentLevel();

    // Level 10 celebratory fireworks outside the window
    if (lvl.id === 10) {
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 1.6 + Math.random() * 1.2;
        officeEnv.spawnFirework(
          new THREE.Vector3(1.85 + (Math.random() - 0.5) * 1.0, 2.25, -4.15)
        );
      }
    }

    if (state.caughtFreezeTimer > 0) {
      state.caughtFreezeTimer -= dt;
      if (state.caughtFreezeTimer <= 0) {
        if (state.lives <= 0) {
          showResult(false);
        } else {
          // Resume smoothly after coworker leaves
          const p = state.patrol;
          p.phase = 'leaving';
          p.duration = p.mode === 'door' ? 1.0 : 0.9;
          p.timer = p.duration;
          p.leaveStartPos.copy(p.actor.root.position);
          p.leaveStartYaw = p.actor.root.rotation.y;
          p.actor.setEmotionIcon(null);
          boss.setExpression('work');
          girl.setExpression('work');
          boss.setEmotionIcon(null);
          girl.setEmotionIcon(null);
          updateHoldButtonUi();
        }
      }
    } else {
      // Score & Persistent Momentum Heat Accumulation
      if (state.isHolding) {
        const heatMult =
          (state.goldenActive ? 1.45 : 1.0) * (state.blackoutActive ? 1.35 : 1.0);
        state.loveHeat = Math.min(
          MAX_LOVE_HEAT,
          state.loveHeat + dt * lvl.heatSpeed * heatMult
        );

        const tier = getComboTier(state.loveHeat);
        if (tier.level !== state.currentComboLevel) {
          const upgraded = tier.level > state.currentComboLevel;
          state.currentComboLevel = tier.level;
          state.maxComboReached = Math.max(state.maxComboReached, tier.level);
          if (upgraded) {
            sound.playComboUp(tier.level);
            officeEnv.spawnBurst(new THREE.Vector3(0.35, 1.75, 0.9), 14);
          }
          if (tier.level === 5) {
            feverVignette.classList.add('active');
            boss.setExpression('fever');
            girl.setExpression('fever');
            boss.setEmotionIcon('💋');
            girl.setEmotionIcon('💋');
            state.kissTimer = 0.1;
          }
          updateHoldButtonUi();
        }

        updateComboUi();

        const blackoutBonus = state.blackoutActive ? 2.0 : 1.0;
        state.score += lvl.baseScoreRate * tier.multiplier * blackoutBonus * dt;
        updateScoreHud();

        // Spawn 3D floating hearts
        state.heartSpawnTimer -= dt;
        if (state.heartSpawnTimer <= 0) {
          state.heartSpawnTimer = Math.max(0.14, 0.4 - tier.level * 0.055);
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
            officeEnv.spawnPetal(new THREE.Vector3(0.35, 0, 1.1));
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
      } else {
        // Released: brief grace pause, then cool down steady (slower under danger, faster when idle)
        if (state.releaseGraceTimer > 0) {
          state.releaseGraceTimer = Math.max(0, state.releaseGraceTimer - dt);
        } else if (state.loveHeat > 0) {
          const baseDecay = isDangerPhase() ? HEAT_DECAY_DANGER : HEAT_DECAY_IDLE;
          state.loveHeat = Math.max(0, state.loveHeat - baseDecay * (lvl.decayMult || 1.0) * dt);
          state.currentComboLevel = getComboTier(state.loveHeat).level;
        }
        if (state.loveHeat > 0 || comboPill.classList.contains('visible')) {
          updateComboUi();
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
  const feverZoom = state.screen === 'playing' && state.currentComboLevel >= 5 && state.isHolding ? -0.75 : 0;
  const titleOrbitX = state.screen === 'title' ? Math.sin(elapsed * 0.55) * 0.72 : 0;
  const shakeX = state.caughtFreezeTimer > 0 ? Math.sin(elapsed * 55) * 0.12 : 0;

  camera.position.set(
    baseCamPos.x + titleOrbitX + shakeX,
    baseCamPos.y + Math.sin(elapsed * 1.1) * 0.08 + feverZoom * 0.3,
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
