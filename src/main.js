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

// === 3-STAR PROGRESS PERSISTENCE ===
const STORAGE_STARS_KEY = 'office_secret_love_stars_v2';
function loadLevelStars() {
  try {
    const raw = window.localStorage.getItem(STORAGE_STARS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
function saveLevelStars(levelId, stars) {
  const prev = levelStars[levelId] || 0;
  if (stars > prev) {
    levelStars[levelId] = stars;
    try {
      window.localStorage.setItem(STORAGE_STARS_KEY, JSON.stringify(levelStars));
    } catch {
      // Ignore storage errors in sandboxed iframes
    }
  }
}
const levelStars = loadLevelStars();

// === DOM REFERENCES ===
const canvas = document.getElementById('scene-canvas');
const feverVignette = document.getElementById('fever-vignette');
const dodgeFlash = document.getElementById('dodge-flash');
const bubblesLayer = document.getElementById('bubbles-layer');
const popupsLayer = document.getElementById('popups-layer');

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
const venueToast = document.getElementById('venue-toast');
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
const skillBtn = document.getElementById('skill-btn');
const skillBtnIcon = document.getElementById('skill-btn-icon');
const skillBtnLabel = document.getElementById('skill-btn-label');
const skillCdOverlay = document.getElementById('skill-cd-overlay');

const resultOverlay = document.getElementById('result-overlay');
const resultEmoji = document.getElementById('result-emoji');
const resultStarsEl = document.getElementById('result-stars');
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
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();

// Build Dynamic 10-Venue Scene Orchestrator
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

Object.values(COWORKERS).forEach((cw) => {
  cw.root.visible = false;
});

// === SQUASH & STRETCH JUICE SPRINGS ===
const bossSquash = { val: 1, vel: 0 };
const girlSquash = { val: 1, vel: 0 };
function punchSquash(s, impulse = 0.28) {
  s.val = 1 - impulse;
  s.vel = impulse * 12;
}
function updateSquash(s, charObj, dt) {
  const k = 170;
  const damp = 14;
  const force = (1 - s.val) * k;
  s.vel += (force - s.vel * damp) * dt;
  s.val += s.vel * dt;
  const sy = Math.max(0.72, Math.min(1.3, s.val));
  const sxz = 1 / Math.sqrt(sy);
  charObj.bodyPivot.scale.set(sxz, sy, sxz);
}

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
 * Venue-aware zero-clipping movement: routes through aisle gates on classic office desks,
 * or glides cleanly across open-floor venues!
 */
function moveCharacter(charObj, chairObj, targetPos, targetYaw, dt, withChair = true) {
  const pos = charObj.root.position;
  const venue = officeEnv.venueManager.getActive();
  let steer = targetPos;

  if (venue && venue.hasAisleDesks) {
    const isBoss = charObj === boss;
    const gate = isBoss ? venue.aisleBoss : venue.aisleGirl;
    const deskZoneX = isBoss ? pos.x < -0.68 : pos.x > 1.38;
    const targetDeskZoneX = isBoss ? targetPos.x < -0.68 : targetPos.x > 1.38;
    if (pos.z < -0.5 && deskZoneX && targetPos.z > -0.45) {
      steer = gate;
    } else if (pos.z > -0.45 && targetPos.z < -0.52 && targetDeskZoneX) {
      steer = gate;
    }
  }

  const speed = steer !== targetPos ? Math.min(1, dt * 13.5) : Math.min(1, dt * 11);
  pos.lerp(steer, speed);
  charObj.root.rotation.y = lerpAngle(charObj.root.rotation.y, targetYaw, Math.min(1, dt * 12));

  if (withChair && venue && venue.useChairs) {
    chairObj.position.copy(pos);
    chairObj.rotation.y = charObj.root.rotation.y;
  }
}

// === FLOATING SPEECH BUBBLES & ARCADE SCORE POPUPS ===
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

function showBubble(who, text, style = '', duration = 1.9) {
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
function projectWorldToScreen(worldPos) {
  projVec.copy(worldPos);
  projVec.project(camera);
  return {
    x: (projVec.x * 0.5 + 0.5) * window.innerWidth,
    y: (-projVec.y * 0.5 + 0.5) * window.innerHeight,
  };
}

function spawnFloatingPopup(worldPos, text, variant = '') {
  const el = document.createElement('div');
  el.className = `float-popup ${variant}`;
  el.textContent = text;
  const pt = projectWorldToScreen(worldPos);
  el.style.left = `${Math.max(85, Math.min(window.innerWidth - 85, pt.x))}px`;
  el.style.top = `${Math.max(90, Math.min(window.innerHeight - 120, pt.y))}px`;
  popupsLayer.appendChild(el);
  setTimeout(() => el.remove(), 1080);
}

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
      const halfBw = Math.min(w * 0.44, (b.el.offsetWidth || 150) * 0.5 + 10);
      b.el.style.left = `${Math.max(halfBw, Math.min(w - halfBw, sx))}px`;
      b.el.style.top = `${Math.max(88, Math.min(h - 120, sy))}px`;
    }
  });
}

// === SMART RESPONSIVE CAMERA WITH JUICY ZOOM PUNCH & SHAKE ===
const baseCamPos = new THREE.Vector3();
const baseCamLook = new THREE.Vector3();
let camPunch = 0;
let camShake = 0;

function updateResponsiveCamera() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);

  renderer.setSize(w, h, false);
  camera.aspect = aspect;

  if (aspect < 0.82) {
    camera.fov = 48;
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const hTan = Math.tan(vFovRad / 2) * aspect;
    const desiredHalfWidth = 4.55;
    const dist = Math.max(13.8, Math.min(22.5, desiredHalfWidth / Math.max(0.18, hTan)));
    baseCamLook.set(0.05, 0.62, -0.25);
    baseCamPos.set(
      baseCamLook.x + dist * 0.06,
      baseCamLook.y + dist * 0.45,
      baseCamLook.z + dist * 0.88
    );
  } else if (aspect < 1.18) {
    camera.fov = 40;
    baseCamLook.set(0.12, 0.88, -0.25);
    baseCamPos.set(0.7, 5.9, 9.6);
  } else if (h < 540) {
    camera.fov = 38;
    baseCamLook.set(0.15, 1.02, -0.25);
    baseCamPos.set(0.75, 5.2, 8.7);
  } else {
    camera.fov = aspect >= 1.7 ? 35 : 37;
    baseCamLook.set(0.15, 0.96, -0.25);
    baseCamPos.set(0.85, 5.3, 8.85);
  }

  camera.updateProjectionMatrix();
}

window.addEventListener('resize', updateResponsiveCamera);
window.addEventListener('orientationchange', () => setTimeout(updateResponsiveCamera, 120));
updateResponsiveCamera();

// === GAME STATE ===
const state = {
  screen: 'title',
  hasSeenComic: false,
  levelIndex: 0,
  score: 0,
  lives: 3,
  isHolding: false,
  loveHeat: 0,
  releaseGraceTimer: 0,
  currentComboLevel: 0,
  maxComboReached: 1,
  dodges: 0,
  perfectDodges: 0,
  heartSpawnTimer: 0,
  petalSpawnTimer: 0,
  ambientPetalTimer: 0,
  kissTimer: 0,
  lineTimer: 0,
  caughtFreezeTimer: 0,
  hitstopTimer: 0,
  fireworkTimer: 1.4,
  venueToastTimer: 0,
  // Interactive Mechanics
  skillCooldown: 0,
  distractTimer: 0,
  cctvJamTimer: 0,
  cctvStatus: { danger: false, warning: false },
  cctvPerfectCooldown: 0,
  bonusSpawnTimer: 5.5,
  bonusMagnetTimer: 0,
  // Level Events
  goldenActive: false,
  blackoutActive: false,
  blackoutTimer: 0,
  // Coworker Patrol AI
  patrol: {
    phase: 'idle', // 'idle' | 'warning' | 'entering' | 'watching' | 'leaving' | 'fakeout_warn' | 'fakeout_peek'
    mode: 'door', // 'door' | 'alt'
    timer: 4.5,
    duration: 4.5,
    actor: coffeeGuy,
    actorKey: 'coffee',
    didCatchThisVisit: false,
    didPerfectDodgeThisVisit: false,
    willFakeOut: false,
    didRelay: false,
    didBlackoutThisCycle: false,
    walkPhase: 0,
    leaveStartPos: new THREE.Vector3(),
    leaveStartYaw: 0,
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
    const stars = levelStars[lvl.id] || 0;
    const starText = stars > 0 ? '⭐'.repeat(stars) : '';
    const btn = document.createElement('button');
    btn.className = 'level-pick-btn';
    btn.innerHTML = `
      <div class="level-pick-header">
        <div class="level-pick-title">${lvl.name}</div>
        ${starText ? `<span class="level-pick-stars">${starText}</span>` : ''}
      </div>
      <span class="level-pick-badge">${lvl.badge}</span>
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
  state.distractTimer = 0;
  state.cctvJamTimer = 0;
  sound.setBgmMode('idle');

  const v = officeEnv.applyTheme(LEVELS[0]);
  bossChair.visible = v.useChairs;
  girlChair.visible = v.useChairs;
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
  venueToast.classList.remove('visible');
  comboPill.classList.remove('visible', 'frozen', 'cooling');
  dangerBanner.classList.remove('visible', 'perfect-zone');

  Object.values(COWORKERS).forEach((cw) => {
    cw.root.visible = false;
    cw.root.rotation.set(0, 0, 0);
    cw.setEmotionIcon(null);
  });
  boss.root.rotation.set(0, 0.65, 0);
  girl.root.rotation.set(0, -0.65, 0);
  boss.setEmotionIcon(null);
  girl.setEmotionIcon(null);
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

// === HUD & SKILL UPDATES ===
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

function updateSkillUi() {
  const lvl = currentLevel();
  skillBtnIcon.textContent = lvl.skill.icon;
  skillBtnLabel.textContent = lvl.skill.name;
  if (state.skillCooldown > 0) {
    skillBtn.classList.add('cooling');
    skillCdOverlay.textContent = `${Math.ceil(state.skillCooldown)}s`;
  } else {
    skillBtn.classList.remove('cooling');
    skillCdOverlay.textContent = '';
  }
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
    eventPill.textContent = '⚡ 停電聚光！趁黑放閃 2× 無敵加分！';
    eventPill.className = 'event-pill visible blackout';
  } else if (state.distractTimer > 0 || state.cctvJamTimer > 0) {
    eventPill.textContent = '🎯 干擾成功！趁同事分心盡情放閃！';
    eventPill.className = 'event-pill visible jammed';
  } else if (state.goldenActive) {
    eventPill.textContent = '✨ 黃金安全空檔！愛心熱度加速升溫！';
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

// === TACTICAL DISTRACTION SKILL (BUTTON / E KEY / CLICK 3D PROP!) ===
function triggerDistractionSkill() {
  if (state.screen !== 'playing' || state.caughtFreezeTimer > 0) return;
  if (state.skillCooldown > 0) return;

  const lvl = currentLevel();
  const venue = officeEnv.venueManager.getActive();
  state.skillCooldown = lvl.skill.cooldown;
  sound.playDistraction();
  updateSkillUi();

  if (venue && venue.distractionPos) {
    officeEnv.spawnSteamBurst(venue.distractionPos, 0xfde047);
    spawnFloatingPopup(venue.distractionPos, `${lvl.skill.icon} ${lvl.skill.name}！`, 'cyan');
  }

  if (lvl.skill.triggersBlackout) {
    triggerBlackout(3.2);
    showBubble('boss', lvl.skill.bubble, 'love', 1.8);
    return;
  }

  // Distract patrolling coworker & jam CCTV!
  state.distractTimer = 2.8;
  if (lvl.hasCctv) {
    state.cctvJamTimer = 3.6;
    officeEnv.setCctvJammed(true);
  }

  const p = state.patrol;
  if (isDangerPhase()) {
    p.actor.setEmotionIcon('❓');
    const dLines = COWORKER_LINES[p.actorKey]?.distracted || COWORKER_LINES.coffee.distracted;
    showBubble('coworker', dLines[Math.floor(Math.random() * dLines.length)], '', 2.2);
  } else {
    // Even used proactively, buys +2.2s extra safe time!
    p.timer += 2.2;
    p.duration = Math.max(p.duration, p.timer);
    showBubble('boss', lvl.skill.bubble, 'love', 1.8);
  }
  updateEventPillUi();
  updateHoldButtonUi();
}

skillBtn.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  e.preventDefault();
  sound.init();
  triggerDistractionSkill();
});

// === BONUS PICKUP COLLECTOR ===
function collectBonusDrop() {
  if (!officeEnv.bonusState.active) return;
  const kind = officeEnv.bonusState.kind;
  const pos = officeEnv.bonusRoot.position.clone();
  const lvl = currentLevel();

  officeEnv.clearBonusDrop();
  sound.playBonusPickup();
  punchSquash(bossSquash, 0.24);
  punchSquash(girlSquash, 0.24);

  if (kind === 'mini_gpu') {
    state.score += 250;
    state.skillCooldown = 0; // Instant skill refresh!
    updateSkillUi();
    officeEnv.spawnBurst(pos, 16, [0x76b900, 0xa3e635, 0xffffff]);
    spawnFloatingPopup(pos, '💚 RTX GPU +250！技能瞬充！', 'gpu');
  } else if (kind === 'life_heart') {
    if (state.lives < lvl.maxLives) {
      state.lives++;
      renderLives();
      officeEnv.spawnBurst(pos, 16, [0xff2e63, 0xff85b3, 0xffffff]);
      spawnFloatingPopup(pos, '❤️ 生命恢復 +1！', 'pink');
    } else {
      state.score += 320;
      officeEnv.spawnBurst(pos, 16, [0xff2e63, 0xfde047, 0xffffff]);
      spawnFloatingPopup(pos, '💖 滿血獎勵 +320！', 'pink');
    }
  } else {
    state.score += 180;
    state.loveHeat = Math.min(MAX_LOVE_HEAT, state.loveHeat + 0.95);
    officeEnv.spawnBurst(pos, 16, [0xfde047, 0xffd166, 0xff6b9d]);
    spawnFloatingPopup(pos, '💛 黃金愛心 +180！熱度飆升！', 'perfect');
  }

  updateScoreHud();
  updateComboUi();
  if (state.score >= lvl.targetScore) {
    showResult(true);
  }
}

// === COWORKER PATROL SCHEDULER ===
function scheduleNextCoworker() {
  const lvl = currentLevel();
  const venue = officeEnv.venueManager.getActive();
  const p = state.patrol;
  p.phase = 'idle';
  p.didCatchThisVisit = false;
  p.didPerfectDodgeThisVisit = false;
  p.didRelay = false;
  p.didBlackoutThisCycle = false;
  p.walkPhase = 0;
  p.willFakeOut = Math.random() < lvl.fakeOutChance;
  p.mode = venue && venue.altPatrol && Math.random() < lvl.altPatrolChance ? 'alt' : 'door';

  const isGolden = Math.random() < (lvl.goldenWindowChance || 0);
  state.goldenActive = isGolden;
  if (isGolden) {
    p.timer = 5.4 + Math.random() * 1.5;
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

  if (venue?.doorPatrol?.doorCtrl) venue.doorPatrol.doorCtrl.reset();
  if (venue?.altPatrol?.slideCtrl) venue.altPatrol.slideCtrl.reset();

  dangerBanner.classList.remove('visible', 'perfect-zone');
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
  state.perfectDodges = 0;
  state.caughtFreezeTimer = 0;
  state.hitstopTimer = 0;
  state.fireworkTimer = 1.2;
  state.skillCooldown = 0;
  state.distractTimer = 0;
  state.cctvJamTimer = 0;
  state.cctvPerfectCooldown = 0;
  state.bonusSpawnTimer = 5.0;
  state.bonusMagnetTimer = 0;
  state.goldenActive = false;
  state.blackoutActive = false;
  state.blackoutTimer = 0;

  const venue = officeEnv.applyTheme(lvl);
  bossChair.visible = venue.useChairs;
  girlChair.visible = venue.useChairs;
  bossChair.setColor(lvl.theme.bossChairColor || 0xe8898b);
  girlChair.setColor(lvl.theme.girlChairColor || 0xff9eb5);

  officeEnv.paperPlane.visible = false;
  boss.rose.visible = false;
  feverVignette.classList.remove('active');

  boss.root.position.copy(venue.bossHome);
  bossChair.position.copy(venue.bossHome);
  boss.root.rotation.set(0, venue.bossHomeYaw, 0);
  bossChair.rotation.set(0, venue.bossHomeYaw, 0);

  girl.root.position.copy(venue.girlHome);
  girlChair.position.copy(venue.girlHome);
  girl.root.rotation.set(0, venue.girlHomeYaw, 0);
  girlChair.rotation.set(0, venue.girlHomeYaw, 0);

  boss.setExpression('work');
  girl.setExpression('work');
  boss.setEmotionIcon(null);
  girl.setEmotionIcon(null);
  venue.setScreenMode?.('work');

  menuLevelsList.classList.add('hidden');
  menuHowtoBox.classList.add('hidden');
  titleOverlay.classList.add('hidden');
  comicOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  gameHud.classList.remove('hidden');

  // Fix Spacebar focus bug: blur any menu/result button so releasing Space never re-clicks it!
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }

  hudStageBadge.textContent = lvl.shortName;
  venueToast.textContent = `📍 ${lvl.name} ・ ${lvl.badge}`;
  venueToast.classList.add('visible');
  state.venueToastTimer = 3.4;

  renderLives();
  updateScoreHud();
  updateComboUi();
  updateSkillUi();
  updateHoldButtonUi();
  dangerBanner.classList.remove('visible', 'perfect-zone');

  hideBubble('boss');
  hideBubble('girl');
  hideBubble('coworker');

  scheduleNextCoworker();
  state.patrol.timer = Math.max(4.4, state.patrol.timer);
  state.patrol.duration = state.patrol.timer;
  showBubble('boss', `來到${lvl.shortName}！趁沒人放閃♥`, 'love', 2.2);

  sound.setBgmMode('play');
}

// === PERFECT DODGE TRIGGER ===
function triggerPerfectDodge() {
  const lvl = currentLevel();
  const bonus = lvl.perfectDodgeBonus || 200;
  state.perfectDodges++;
  state.score += bonus;
  state.hitstopTimer = 0.055; // Crisp 55ms arcade hitstop!
  camPunch = 0.72;

  // Preserve 100% heat + add adrenaline heat boost!
  state.loveHeat = Math.min(MAX_LOVE_HEAT, state.loveHeat + 0.45);
  state.releaseGraceTimer = HEAT_GRACE_SECONDS + 0.55;

  sound.playPerfectDodge();
  const venue = officeEnv.venueManager.getActive();
  const center = venue ? venue.meetCenter : new THREE.Vector3(0.2, 0, 1.0);
  officeEnv.spawnGoldenRing(center);
  spawnFloatingPopup(
    new THREE.Vector3(center.x, 2.0, center.z),
    `⚡ 神閃避！+${bonus} 保溫！`,
    'perfect'
  );

  dodgeFlash.classList.remove('flash');
  void dodgeFlash.offsetWidth;
  dodgeFlash.classList.add('flash');

  updateScoreHud();
  if (state.score >= lvl.targetScore) {
    showResult(true);
  }
}

// === ONE-BUTTON HOLD INPUT ===
function updateHoldButtonUi() {
  const isDanger =
    ((isDangerPhase() && state.distractTimer <= 0) ||
      (state.cctvStatus.danger || state.cctvStatus.warning)) &&
    !state.blackoutActive;

  if (state.isHolding) {
    actionHoldBtn.classList.add('holding');
    if (isDanger) {
      actionHoldBtn.classList.add('danger-pulse');
      actionBtnIcon.textContent = '⚡';
      actionBtnLabel.textContent = '快放開！搶神閃避！';
    } else {
      actionHoldBtn.classList.remove('danger-pulse');
      const tier = getComboTier(state.loveHeat);
      actionBtnIcon.textContent = tier.icon;
      actionBtnLabel.textContent = `放閃中・${tier.name}`;
    }
  } else {
    actionHoldBtn.classList.remove('holding', 'danger-pulse');
    if (isDanger) {
      actionBtnIcon.textContent = '💻';
      actionBtnLabel.textContent = '裝忙中…等危機解除';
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

  const venue = officeEnv.venueManager.getActive();

  if (holding) {
    sound.init();
    sound.playHoldStart();
    punchSquash(bossSquash, 0.24);
    punchSquash(girlSquash, 0.24);
    sound.setBgmMode(isDangerPhase() && !state.blackoutActive ? 'danger' : 'love');
    const tier = getComboTier(state.loveHeat);
    state.currentComboLevel = tier.level;
    state.maxComboReached = Math.max(state.maxComboReached, tier.level);
    state.heartSpawnTimer = 0.05;
    state.lineTimer = 0.25;
    venue?.setScreenMode?.('love');
    boss.setExpression(tier.level >= 5 ? 'fever' : 'love');
    girl.setExpression(tier.level >= 5 ? 'fever' : 'love');
    boss.setEmotionIcon(tier.level >= 5 ? '💋' : '💖');
    girl.setEmotionIcon(tier.level >= 5 ? '💋' : '💖');
    if (tier.level >= 5) feverVignette.classList.add('active');
    updateComboUi();
  } else {
    punchSquash(bossSquash, 0.22);
    punchSquash(girlSquash, 0.22);

    // Check PERFECT DODGE timing window!
    const p = state.patrol;
    const isPatrolClutch =
      !state.blackoutActive &&
      state.distractTimer <= 0 &&
      !p.didPerfectDodgeThisVisit &&
      ((p.phase === 'warning' && p.timer <= 0.55) ||
        (p.phase === 'fakeout_warn' && p.timer <= 0.45));
    const isCctvClutch =
      !state.blackoutActive &&
      state.cctvJamTimer <= 0 &&
      state.cctvPerfectCooldown <= 0 &&
      state.cctvStatus.warning;

    if (isPatrolClutch) {
      p.didPerfectDodgeThisVisit = true;
      triggerPerfectDodge();
    } else if (isCctvClutch) {
      state.cctvPerfectCooldown = 3.2;
      triggerPerfectDodge();
    } else {
      sound.playReleaseWork();
      state.loveHeat = Math.max(0, state.loveHeat - HEAT_RELEASE_PENALTY);
      state.releaseGraceTimer = HEAT_GRACE_SECONDS;
    }

    if (isDangerPhase() && !state.blackoutActive && state.distractTimer <= 0) {
      sound.setBgmMode('danger');
    } else {
      sound.setBgmMode('play');
    }
    state.currentComboLevel = getComboTier(state.loveHeat).level;

    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;
    feverVignette.classList.remove('active');
    venue?.setScreenMode?.('work');

    const dangerNow = isDangerPhase() || state.cctvStatus.danger;
    boss.setExpression(dangerNow ? 'panic' : 'work');
    girl.setExpression(dangerNow ? 'panic' : 'work');
    boss.setEmotionIcon(dangerNow ? '💦' : null);
    girl.setEmotionIcon(dangerNow ? '💦' : null);
    updateComboUi();

    if (!isPatrolClutch && !isCctvClutch) {
      showBubble(
        'boss',
        WORK_LINES_BOSS[Math.floor(Math.random() * WORK_LINES_BOSS.length)],
        '',
        1.25
      );
      if (Math.random() > 0.4) {
        showBubble(
          'girl',
          WORK_LINES_GIRL[Math.floor(Math.random() * WORK_LINES_GIRL.length)],
          '',
          1.15
        );
      }
    }
  }
  updateHoldButtonUi();
}

// Pointer input with 3D Raycast checking Bonus Drops & Distraction Props FIRST!
const onCanvasPointerDown = (e) => {
  if (state.screen !== 'playing') return;
  if (e.target.closest('.hud-icon-btn') || e.target.closest('#skill-btn')) return;
  e.preventDefault();
  sound.init();

  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);

  // 1. Check Bonus Drop hit
  if (officeEnv.bonusState.active) {
    const bonusHits = raycaster.intersectObject(officeEnv.bonusRoot, true);
    if (bonusHits.length > 0) {
      collectBonusDrop();
      return;
    }
  }

  // 2. Check 3D Distraction Prop / Badge hit
  const venue = officeEnv.venueManager.getActive();
  if (venue && state.skillCooldown <= 0) {
    const vHits = raycaster.intersectObject(venue.root, true);
    if (vHits.some((h) => h.object.userData?.isDistractionProp)) {
      triggerDistractionSkill();
      return;
    }
  }

  // 3. Default: Hold to Romance!
  setHolding(true);
};

const onHoldBtnDown = (e) => {
  if (state.screen !== 'playing') return;
  e.preventDefault();
  setHolding(true);
};

const onPressEnd = () => {
  if (state.isHolding) setHolding(false);
};

actionHoldBtn.addEventListener('pointerdown', onHoldBtnDown);
canvas.addEventListener('pointerdown', onCanvasPointerDown);
window.addEventListener('pointerup', onPressEnd);
window.addEventListener('pointercancel', onPressEnd);
window.addEventListener('blur', onPressEnd);

// Desktop keyboard support (Space/Enter = Hold, E/Shift = Distraction Skill)
window.addEventListener('keydown', (e) => {
  if (state.screen !== 'playing') return;
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    if (!e.repeat) setHolding(true);
  } else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    if (!e.repeat) {
      e.preventDefault();
      triggerDistractionSkill();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state.screen === 'playing') e.preventDefault();
    if (state.isHolding) setHolding(false);
  }
});

// === RESULT MODAL WITH 3-STAR RATING ===
function showResult(won) {
  state.screen = 'result';
  state.isHolding = false;
  state.releaseGraceTimer = 0;
  state.blackoutActive = false;
  officeEnv.setBlackout(false);
  officeEnv.clearBonusDrop();
  feverVignette.classList.remove('active');
  comboPill.classList.remove('visible', 'frozen', 'cooling');
  eventPill.className = 'event-pill';
  venueToast.classList.remove('visible');
  dangerBanner.classList.remove('visible', 'perfect-zone');
  officeEnv.paperPlane.visible = false;
  sound.setBgmMode('idle');

  const lvl = currentLevel();
  const isFinalLevel = state.levelIndex >= LEVELS.length - 1;

  statScore.textContent = String(Math.floor(state.score));
  statMaxCombo.textContent = `Lv.${state.maxComboReached}`;
  statDodges.textContent = `${state.perfectDodges} 次`;

  if (won) {
    let stars = 1;
    if (state.lives >= 2 || state.maxComboReached >= 4) stars = 2;
    if (state.lives === lvl.maxLives && (state.perfectDodges >= 1 || state.maxComboReached >= 5)) {
      stars = 3;
    }
    saveLevelStars(lvl.id, stars);
    resultStarsEl.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);

    sound.playLevelWin();
    officeEnv.spawnBurst(new THREE.Vector3(0.2, 1.8, 0.5), 24);
    if (isFinalLevel) {
      officeEnv.spawnFirework(new THREE.Vector3(-0.8, 2.5, 0.4));
      officeEnv.spawnFirework(new THREE.Vector3(1.2, 2.6, 0.4));
      resultEmoji.textContent = '💍';
      resultTitle.textContent = '十大場景全破！跨年大結局！';
      resultDesc.textContent =
        '皮衣老闆與小美在 10 大浪漫場景都順利秘密放閃成功，榮登全公司最強傳說情侶！';
      resultPrimaryBtn.textContent = '重玩第 1 關 ♥';
      resultPrimaryBtn.onclick = () => {
        sound.playUiClick();
        startLevel(0);
      };
    } else {
      resultEmoji.textContent = '💖';
      resultTitle.textContent = `${lvl.shortName} 過關！`;
      resultDesc.textContent = `下一站前往「${LEVELS[state.levelIndex + 1].name}」：${LEVELS[state.levelIndex + 1].badge}`;
      resultPrimaryBtn.textContent = '前往新場景 ▶';
      resultPrimaryBtn.onclick = () => {
        sound.playUiClick();
        startLevel(state.levelIndex + 1);
      };
    }
  } else {
    resultStarsEl.textContent = '☆☆☆';
    resultEmoji.textContent = '😱';
    resultTitle.textContent = '秘密戀情曝光啦！';
    resultDesc.textContent =
      '善用右下角「場景干擾技」引開同事或干擾監視器，並在警告最後 0.5 秒放開觸發神閃避喔！';
    resultPrimaryBtn.textContent = '再挑戰一次 💪';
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
function triggerCaught(reason = 'coworker') {
  const p = state.patrol;
  if (reason === 'coworker' && p.didCatchThisVisit) return;
  if (reason === 'coworker') p.didCatchThisVisit = true;

  state.lives = Math.max(0, state.lives - 1);
  renderLives();
  sound.playCaught();
  camShake = 0.55;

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

  const venue = officeEnv.venueManager.getActive();
  const center = venue ? venue.meetCenter : new THREE.Vector3(0.2, 0, 1.0);
  spawnFloatingPopup(new THREE.Vector3(center.x, 2.2, center.z), '💔 被抓包了！！', 'pink');

  if (reason === 'cctv') {
    showBubble('boss', '📹 慘了！被監視器紅光拍到了！！', 'danger', 1.6);
    showBubble('girl', '快關掉監視器啦！！', 'danger', 1.5);
  } else {
    p.actor.setExpression('shocked');
    p.actor.setEmotionIcon('❗');
    const lines = COWORKER_LINES[p.actorKey]?.caught || COWORKER_LINES.coffee.caught;
    showBubble('coworker', lines[Math.floor(Math.random() * lines.length)], 'danger', 1.7);
    showBubble('boss', '呀！被發現了！！', 'danger', 1.5);
    showBubble('girl', '完蛋了啦！！', 'danger', 1.5);
  }
  updateComboUi();
  updateHoldButtonUi();
}

// === VENUE-AWARE PATROL ENGINE (DOOR / RIGHT DOOR / ELEVATOR / SHOJI / CORRIDOR GLASS) ===
function updatePatrol(dt, elapsed) {
  const lvl = currentLevel();
  const venue = officeEnv.venueManager.getActive();
  if (!venue) return;
  const p = state.patrol;
  const actor = p.actor;
  const doorCfg = venue.doorPatrol;
  const altCfg = venue.altPatrol;

  // Blackout timer
  if (state.blackoutActive) {
    state.blackoutTimer -= dt;
    if (state.blackoutTimer <= 0) endBlackout();
  }

  // Distraction timer pauses coworker sight!
  if (state.distractTimer > 0) {
    state.distractTimer -= dt;
    if (state.distractTimer <= 0) {
      updateEventPillUi();
    }
  }

  if (p.phase === 'idle') {
    if (doorCfg?.doorCtrl) doorCfg.doorCtrl.reset();
    if (altCfg?.slideCtrl) altCfg.slideCtrl.reset();

    p.timer -= dt;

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

      if (p.mode === 'alt' && altCfg?.type === 'elevator') {
        sound.playElevatorDing();
        altCfg.slideCtrl?.setAlert?.(true);
      } else {
        sound.playWarning(false);
      }

      sound.setBgmMode(state.blackoutActive ? 'love' : 'danger');
      dangerText.textContent = p.mode === 'alt' && altCfg ? altCfg.alertText : doorCfg.alertText;
      dangerBanner.classList.add('visible');

      if (p.mode === 'alt' && altCfg) {
        actor.root.visible = true;
        actor.root.position.copy(altCfg.start);
        actor.root.rotation.y = altCfg.enterYaw;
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

    // Highlight Golden Perfect-Dodge Window in the final 0.55s!
    if (p.timer <= 0.55 && state.isHolding && !state.blackoutActive) {
      dangerBanner.classList.add('perfect-zone');
      dangerText.textContent = '⚡ 就是現在！放手觸發神閃避！';
    } else {
      dangerBanner.classList.remove('perfect-zone');
    }

    if (p.mode === 'door') {
      doorCfg.doorCtrl?.setWiggle(elapsed);
    } else if (altCfg) {
      if (altCfg.type === 'window' || altCfg.type === 'walkin') {
        const prepT = easeInOutCubic(1 - ratio) * 0.25;
        actor.root.position.lerpVectors(altCfg.start, altCfg.peek, prepT);
        actor.root.rotation.y = altCfg.enterYaw;
        p.walkPhase += dt * 11;
        applyWalkPose(actor, p.walkPhase, 0.85);
      }
    }

    if (p.timer <= 0) {
      dangerBanner.classList.remove('perfect-zone');
      doorCfg.doorCtrl?.reset();
      p.phase = 'entering';
      p.duration = 0.88;
      p.timer = p.duration;
      actor.root.visible = true;
      actor.setExpression('suspicious');
      actor.setEmotionIcon('👀');
      if (p.mode === 'door') {
        actor.root.position.copy(doorCfg.outside);
        actor.root.rotation.y = doorCfg.enterYaw;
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
      doorCfg.doorCtrl?.setOpen(doorT);
      const walkT = easeInOutCubic(Math.max(0, (t - 0.1) / 0.9));
      actor.root.position.lerpVectors(doorCfg.outside, doorCfg.inside, walkT);
      const turnT = easeInOutCubic(Math.max(0, (t - 0.65) / 0.35));
      actor.root.rotation.y = lerpAngle(doorCfg.enterYaw, doorCfg.watchYaw, turnT);
      applyWalkPose(actor, p.walkPhase, walkT < 0.98 ? 1 : 0.3);
    } else if (altCfg) {
      if (altCfg.type === 'elevator') {
        // Physically slide twin elevator / shoji doors apart, then step out!
        const slideT = easeOutCubic(Math.min(1, t / 0.45));
        altCfg.slideCtrl?.setOpen(slideT);
        const walkT = easeInOutCubic(Math.max(0, (t - 0.2) / 0.8));
        actor.root.position.lerpVectors(altCfg.start, altCfg.peek, walkT);
        actor.root.rotation.y = lerpAngle(altCfg.enterYaw, altCfg.watchYaw, walkT);
        applyWalkPose(actor, p.walkPhase, walkT < 0.98 ? 1 : 0.25);
      } else {
        const walkT = easeInOutCubic(t);
        const startPos = new THREE.Vector3().lerpVectors(altCfg.start, altCfg.peek, 0.25);
        actor.root.position.lerpVectors(startPos, altCfg.peek, walkT);
        const turnT = easeInOutCubic(Math.max(0, (t - 0.65) / 0.35));
        actor.root.rotation.y = lerpAngle(altCfg.enterYaw, altCfg.watchYaw, turnT);
        applyWalkPose(actor, p.walkPhase, walkT < 0.96 ? 1 : 0.25);
      }
    }

    if (p.timer <= 0) {
      p.phase = 'watching';
      const [minS, maxS] = lvl.stayDuration;
      p.duration = minS + Math.random() * (maxS - minS);
      p.timer = p.duration;
      applyWalkPose(actor, p.walkPhase, 0);
      dangerText.textContent = state.blackoutActive
        ? '⚡ 停電摸黑中！同事看不見！'
        : p.mode === 'alt' && altCfg
        ? altCfg.watchText
        : doorCfg.watchText;
      dangerBarFill.style.width = '100%';
    }
    return;
  }

  if (p.phase === 'watching' || p.phase === 'fakeout_peek') {
    p.timer -= dt;
    dangerBarFill.style.width = `${Math.max(0, (p.timer / p.duration) * 100)}%`;

    if (p.phase === 'fakeout_peek' && p.timer > p.duration - 0.45) {
      const stepT = easeInOutCubic((p.duration - p.timer) / 0.45);
      const dest = p.mode === 'alt' && altCfg ? altCfg.peek : doorCfg.inside;
      const destYaw = p.mode === 'alt' && altCfg ? altCfg.watchYaw : doorCfg.watchYaw;
      actor.root.position.lerpVectors(p.fakeStartPos, dest, stepT);
      actor.root.rotation.y = lerpAngle(p.fakeStartYaw, destYaw, stepT);
      p.walkPhase += dt * 13;
      applyWalkPose(actor, p.walkPhase, 0.9);
    } else {
      applyWalkPose(actor, p.walkPhase, 0);
      if (state.distractTimer > 0) {
        // Coworker looks away distracted!
        actor.headGroup.rotation.y = Math.sin(elapsed * 8) * 0.2 + 1.1;
      } else {
        actor.headGroup.rotation.y = Math.sin(elapsed * 4.2) * 0.36;
      }
    }

    if (state.isHolding) {
      if (state.blackoutActive) {
        if (Math.random() < dt * 0.9) {
          showBubble('coworker', '黑漆漆的…怎麼都看不見？', '', 1.2);
        }
      } else if (state.distractTimer > 0) {
        // Distracted coworker cannot catch!
      } else {
        triggerCaught('coworker');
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
      p.duration = 0.98;
      p.timer = p.duration;
      p.leaveStartPos.copy(actor.root.position);
      p.leaveStartYaw = actor.root.rotation.y;

      if (!p.didCatchThisVisit) {
        state.dodges++;
        state.score += lvl.dodgeBonus;
        updateScoreHud();
        sound.playSafeDodge();
        const safeLines = COWORKER_LINES[p.actorKey]?.safe || COWORKER_LINES.coffee.safe;
        showBubble('coworker', safeLines[Math.floor(Math.random() * safeLines.length)], '', 1.4);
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
      actor.root.rotation.y = lerpAngle(p.leaveStartYaw, doorCfg.exitYaw, turnT);
      const walkT = easeInOutCubic(Math.max(0, Math.min(1, (t - 0.12) / 0.64)));
      actor.root.position.lerpVectors(p.leaveStartPos, doorCfg.outside, walkT);
      applyWalkPose(actor, p.walkPhase, walkT > 0 && walkT < 0.99 ? 1 : 0);
      const closeT = easeInOutCubic(Math.max(0, (t - 0.74) / 0.26));
      doorCfg.doorCtrl?.setOpen(1 - closeT);
    } else if (altCfg) {
      const turnT = easeInOutCubic(Math.min(1, t / 0.22));
      actor.root.rotation.y = lerpAngle(p.leaveStartYaw, altCfg.exitYaw, turnT);
      const walkT = easeInOutCubic(Math.max(0, Math.min(1, (t - 0.12) / 0.66)));
      actor.root.position.lerpVectors(p.leaveStartPos, altCfg.end, walkT);
      applyWalkPose(actor, p.walkPhase, walkT < 0.99 ? 1 : 0);
      if (altCfg.type === 'elevator') {
        const closeT = easeInOutCubic(Math.max(0, (t - 0.72) / 0.28));
        altCfg.slideCtrl?.setOpen(1 - closeT);
        if (closeT > 0.5) altCfg.slideCtrl?.setAlert?.(false);
      }
    }

    // Smooth Fake-out turnback
    if (
      p.willFakeOut &&
      !p.didCatchThisVisit &&
      !state.blackoutActive &&
      state.distractTimer <= 0 &&
      t >= 0.52 &&
      t <= 0.62
    ) {
      p.willFakeOut = false;
      p.fakeStartPos.copy(actor.root.position);
      p.fakeStartYaw = actor.root.rotation.y;
      p.phase = 'fakeout_warn';
      p.duration = 0.78;
      p.timer = p.duration;
      p.didPerfectDodgeThisVisit = false;
      sound.playWarning(true);
      actor.setEmotionIcon('❗');
      dangerText.textContent = '⚠️ 假動作！同事突然回頭！！';
      dangerBanner.classList.add('visible');
      showBubble('coworker', '等等…我好像忘記東西了！', 'danger', 1.25);
      updateHoldButtonUi();
      return;
    }

    if (p.timer <= 0) {
      applyWalkPose(actor, p.walkPhase, 0);

      // Double Relay Twist on late levels
      if (
        p.mode === 'door' &&
        altCfg &&
        !p.didRelay &&
        !p.didCatchThisVisit &&
        Math.random() < (lvl.doubleRelayChance || 0)
      ) {
        actor.root.visible = false;
        p.didRelay = true;
        p.mode = 'alt';
        p.phase = 'warning';
        p.duration = 1.05;
        p.timer = p.duration;
        p.didPerfectDodgeThisVisit = false;
        const key = lvl.coworkers[Math.floor(Math.random() * lvl.coworkers.length)];
        p.actorKey = key;
        p.actor = COWORKERS[key] || gossipLady;
        bubbles.coworker.target = p.actor.root;
        p.actor.root.visible = true;
        p.actor.root.position.copy(altCfg.start);
        p.actor.root.rotation.y = altCfg.enterYaw;
        p.actor.setEmotionIcon('❗');
        if (altCfg.type === 'elevator') sound.playElevatorDing();
        else sound.playWarning(true);
        dangerText.textContent = `⚡ 雙重接力！${altCfg.alertText}`;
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
    dangerBarFill.style.width = `${Math.max(0, (p.timer / p.duration) * 100)}%`;
    if (p.timer <= 0.45 && state.isHolding && !state.blackoutActive) {
      dangerBanner.classList.add('perfect-zone');
    } else {
      dangerBanner.classList.remove('perfect-zone');
    }
    const t = 1 - Math.max(0, p.timer / p.duration);
    const lookBackYaw = p.mode === 'alt' && altCfg ? altCfg.watchYaw : doorCfg.watchYaw;
    actor.root.rotation.y = lerpAngle(p.fakeStartYaw, lookBackYaw, easeOutCubic(Math.min(1, t * 2)));
    actor.headGroup.rotation.z = Math.sin(elapsed * 26) * 0.12;
    applyWalkPose(actor, p.walkPhase, 0);

    if (p.timer <= 0) {
      dangerBanner.classList.remove('perfect-zone');
      actor.headGroup.rotation.z = 0;
      actor.setExpression('suspicious');
      actor.setEmotionIcon('👀');
      p.fakeStartPos.copy(actor.root.position);
      p.fakeStartYaw = actor.root.rotation.y;
      p.phase = 'fakeout_peek';
      p.duration = 1.2;
      p.timer = p.duration;
    }
  }
}

// === CHARACTER & 5-TIER ROMANCE ANIMATIONS ===
function animateCharacters(dt, elapsed) {
  const venue = officeEnv.venueManager.getActive();
  if (!venue) return;

  updateSquash(bossSquash, boss, dt);
  updateSquash(girlSquash, girl, dt);

  if (girl.pigtails) {
    girl.pigtails.forEach((p, idx) => {
      p.rotation.z = Math.sin(elapsed * 5 + idx) * 0.08;
    });
  }

  // TITLE SCREEN LIVING DIORAMA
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

  if (state.caughtFreezeTimer > 0) {
    boss.headGroup.rotation.z = Math.sin(elapsed * 40) * 0.12;
    girl.headGroup.rotation.z = -Math.sin(elapsed * 40) * 0.12;
    return;
  }
  boss.headGroup.rotation.z = 0;
  girl.headGroup.rotation.z = 0;

  if (!state.isHolding) {
    // === ACTING INNOCENT AT VENUE HOME SEATS ===
    moveCharacter(boss, bossChair, venue.bossHome, venue.bossHomeYaw, dt * 1.45, true);
    moveCharacter(girl, girlChair, venue.girlHome, venue.girlHomeYaw, dt * 1.45, true);

    const baseSeatY = venue.seatOffsetY ?? 0.08;
    boss.bodyPivot.position.y = baseSeatY + Math.sin(elapsed * 22) * 0.014;
    girl.bodyPivot.position.y = baseSeatY + Math.sin(elapsed * 20 + 1) * 0.014;

    boss.leftArm.rotation.x = -1.15 + Math.sin(elapsed * 32) * 0.24;
    boss.rightArm.rotation.x = -1.15 - Math.sin(elapsed * 32) * 0.24;
    boss.leftArm.rotation.z = 0.1;
    boss.rightArm.rotation.z = -0.1;

    girl.leftArm.rotation.x = -1.1 + Math.sin(elapsed * 28) * 0.22;
    girl.rightArm.rotation.x = -1.1 - Math.sin(elapsed * 28) * 0.22;
    girl.leftArm.rotation.z = 0.1;
    girl.rightArm.rotation.z = -0.1;

    boss.leftLeg.rotation.x = -1.25;
    boss.rightLeg.rotation.x = -1.25;
    girl.leftLeg.rotation.x = -1.25;
    girl.rightLeg.rotation.x = -1.25;

    boss.headGroup.rotation.x = -0.14;
    girl.headGroup.rotation.x = -0.14;
    return;
  }

  // === HOLDING: ESCALATING 5-TIER ROMANCE IN OPEN VENUE CENTER ===
  const tier = getComboTier(state.loveHeat);
  const lerpK = Math.min(1, dt * 8.5);
  const mc = venue.meetCenter;
  boss.headGroup.rotation.x = -0.15;
  girl.headGroup.rotation.x = -0.15;

  if (tier.level === 1) {
    boss.rose.visible = false;
    moveCharacter(boss, bossChair, venue.lv1Boss, 1.05, dt, true);
    moveCharacter(girl, girlChair, venue.lv1Girl, -1.05, dt, true);

    const baseSeatY = venue.seatOffsetY ?? 0.08;
    boss.bodyPivot.position.y = baseSeatY + Math.abs(Math.sin(elapsed * 7)) * 0.05;
    girl.bodyPivot.position.y = baseSeatY + Math.abs(Math.sin(elapsed * 7 + 1)) * 0.05;
    boss.rightArm.rotation.x = -1.6 + Math.sin(elapsed * 8) * 0.45;
    boss.leftArm.rotation.x = -0.5;
    girl.leftArm.rotation.x = -1.5 + Math.sin(elapsed * 8) * 0.2;
    girl.rightArm.rotation.x = -1.5 + Math.sin(elapsed * 8) * 0.2;

    const pt = (elapsed * 1.25) % 1;
    officeEnv.paperPlane.visible = true;
    officeEnv.paperPlane.position.set(
      THREE.MathUtils.lerp(venue.lv1Boss.x + 0.15, venue.lv1Girl.x - 0.15, pt),
      1.38 + Math.sin(pt * Math.PI) * 0.72,
      THREE.MathUtils.lerp(venue.lv1Boss.z, venue.lv1Girl.z, pt) + Math.sin(pt * Math.PI * 2) * 0.18
    );
    officeEnv.paperPlane.rotation.y = Math.PI / 2;
    officeEnv.paperPlane.rotation.x = -Math.cos(pt * Math.PI) * 0.42;
  } else if (tier.level === 2) {
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;

    moveCharacter(boss, bossChair, new THREE.Vector3(mc.x - 0.57, 0, mc.z - 0.25), 0.85, dt, true);
    moveCharacter(girl, girlChair, new THREE.Vector3(mc.x + 0.57, 0, mc.z - 0.25), -0.85, dt, true);

    boss.bodyPivot.position.y = 0.08 + Math.abs(Math.sin(elapsed * 9)) * 0.07;
    girl.bodyPivot.position.y = 0.08 + Math.abs(Math.sin(elapsed * 9 + 0.5)) * 0.07;
    boss.headGroup.rotation.z = -0.1 + Math.sin(elapsed * 6) * 0.05;
    girl.headGroup.rotation.z = 0.1 - Math.sin(elapsed * 6) * 0.05;
    boss.rightArm.rotation.x = -1.3;
    boss.leftArm.rotation.x = -1.3;
    girl.leftArm.rotation.x = -1.45;
    girl.rightArm.rotation.x = -1.45;
    boss.leftLeg.rotation.x = -0.8 + Math.sin(elapsed * 12) * 0.28;
    boss.rightLeg.rotation.x = -0.8 - Math.sin(elapsed * 12) * 0.28;
  } else if (tier.level === 3) {
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = true;

    if (venue.useChairs) {
      bossChair.position.lerp(venue.bossHome, lerpK);
      girlChair.position.lerp(venue.girlHome, lerpK);
    }

    moveCharacter(boss, bossChair, new THREE.Vector3(mc.x - 0.6, 0, mc.z), 1.15, dt, false);
    moveCharacter(girl, girlChair, new THREE.Vector3(mc.x + 0.6, 0, mc.z), -1.15, dt, false);

    boss.bodyPivot.position.y = 0.02;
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
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;

    const r = 0.58;
    const spin = elapsed * 2.8;
    boss.root.position.lerp(
      new THREE.Vector3(mc.x + Math.cos(spin) * r, 0, mc.z + Math.sin(spin) * r),
      Math.min(1, dt * 12)
    );
    girl.root.position.lerp(
      new THREE.Vector3(mc.x - Math.cos(spin) * r, 0, mc.z - Math.sin(spin) * r),
      Math.min(1, dt * 12)
    );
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
    officeEnv.paperPlane.visible = false;
    boss.rose.visible = false;
    boss.setExpression('fever');
    girl.setExpression('fever');

    const kissPulse = Math.sin(elapsed * 7.5);
    const lean = Math.max(0, kissPulse) * 0.14;
    moveCharacter(boss, bossChair, new THREE.Vector3(mc.x - 0.55 + lean, 0, mc.z), 0.85, dt * 1.2, false);
    moveCharacter(girl, girlChair, new THREE.Vector3(mc.x + 0.57, 0, mc.z + 0.06), -0.62, dt * 1.2, false);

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
      state.kissTimer = 0.82;
      sound.playKiss();
      officeEnv.spawnBurst(new THREE.Vector3(mc.x, 1.72, mc.z), 12);
    }
  }
}

// === MAIN ANIMATION LOOP ===
let lastTime = performance.now();
let elapsed = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Hitstop freeze frame for juicy Perfect Dodge impact!
  if (state.hitstopTimer > 0) {
    state.hitstopTimer -= rawDt;
    renderer.render(scene, camera);
    return;
  }

  const dt = rawDt;
  elapsed += dt;

  if (state.screen === 'playing') {
    const lvl = currentLevel();
    const venue = officeEnv.venueManager.getActive();

    // Venue intro toast auto-hide
    if (state.venueToastTimer > 0) {
      state.venueToastTimer -= dt;
      if (state.venueToastTimer <= 0) venueToast.classList.remove('visible');
    }

    // Skill cooldown tick
    if (state.skillCooldown > 0) {
      state.skillCooldown = Math.max(0, state.skillCooldown - dt);
      updateSkillUi();
    }

    // CCTV Jam timer
    if (state.cctvJamTimer > 0) {
      state.cctvJamTimer -= dt;
      if (state.cctvJamTimer <= 0) {
        officeEnv.setCctvJammed(false);
        updateEventPillUi();
      }
    }
    if (state.cctvPerfectCooldown > 0) state.cctvPerfectCooldown -= dt;

    // Ambient venue particles (Lv.8 Sakura falling petals, Lv.9 Snowflakes, Lv.10 Fireworks!)
    if (lvl.venueId === 'sakura_tatami') {
      state.ambientPetalTimer -= dt;
      if (state.ambientPetalTimer <= 0) {
        state.ambientPetalTimer = 0.28;
        officeEnv.spawnPetal(new THREE.Vector3(0.4, 0, -0.5), 0xff9ec7);
      }
    } else if (lvl.venueId === 'winter_chalet') {
      state.ambientPetalTimer -= dt;
      if (state.ambientPetalTimer <= 0) {
        state.ambientPetalTimer = 0.25;
        officeEnv.spawnPetal(new THREE.Vector3(1.85, 0, -4.15), 0xffffff);
      }
    } else if (lvl.venueId === 'nye_rooftop_stage') {
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 1.45 + Math.random() * 1.1;
        officeEnv.spawnFirework(
          new THREE.Vector3(-2.6 + Math.random() * 5.2, 2.7 + Math.random() * 1.4, -4.6)
        );
      }
    }

    // Bonus Drop spawner & Lv.3+ Auto-Magnet pull!
    if (!officeEnv.bonusState.active) {
      state.bonusSpawnTimer -= dt;
      if (state.bonusSpawnTimer <= 0 && venue?.bonusSpots?.length) {
        state.bonusSpawnTimer = 6.8 + Math.random() * 2.8;
        const spot = venue.bonusSpots[Math.floor(Math.random() * venue.bonusSpots.length)];
        const r = Math.random();
        const kind = r < 0.35 ? 'mini_gpu' : r < 0.52 ? 'life_heart' : 'golden_heart';
        officeEnv.spawnBonusDrop(spot, kind);
      }
    } else if (state.isHolding && state.currentComboLevel >= 3) {
      // Auto-magnet pulls bonus pickup smoothly to the couple during Lv.3+ Fever!
      const target = venue.meetCenter.clone();
      target.y = 1.25;
      officeEnv.bonusRoot.position.lerp(target, Math.min(1, dt * 6));
      if (officeEnv.bonusRoot.position.distanceTo(target) < 0.65) {
        collectBonusDrop();
      }
    }

    if (state.caughtFreezeTimer > 0) {
      state.caughtFreezeTimer -= dt;
      if (state.caughtFreezeTimer <= 0) {
        if (state.lives <= 0) {
          showResult(false);
        } else {
          const p = state.patrol;
          if (p.phase !== 'idle') {
            p.phase = 'leaving';
            p.duration = 0.95;
            p.timer = p.duration;
            p.leaveStartPos.copy(p.actor.root.position);
            p.leaveStartYaw = p.actor.root.rotation.y;
            p.actor.setEmotionIcon(null);
          }
          boss.setExpression('work');
          girl.setExpression('work');
          boss.setEmotionIcon(null);
          girl.setEmotionIcon(null);
          updateHoldButtonUi();
        }
      }
    } else {
      // Sweeping 3D CCTV Laser Cone check (Lv.7 & Lv.10)
      if (lvl.hasCctv && venue) {
        const prevWarn = state.cctvStatus.warning;
        state.cctvStatus = officeEnv.updateCctv(dt, elapsed, venue.meetCenter);
        if (state.cctvStatus.warning && !prevWarn && !state.blackoutActive && state.cctvJamTimer <= 0) {
          sound.playCctvAlert();
          updateHoldButtonUi();
        }
        if (
          state.cctvStatus.danger &&
          state.isHolding &&
          !state.blackoutActive &&
          state.cctvJamTimer <= 0
        ) {
          triggerCaught('cctv');
        }
      } else {
        state.cctvStatus.danger = false;
        state.cctvStatus.warning = false;
      }

      if (state.isHolding) {
        const heatMult =
          (state.goldenActive ? 1.45 : 1.0) * (state.blackoutActive ? 1.35 : 1.0);
        state.loveHeat = Math.min(MAX_LOVE_HEAT, state.loveHeat + dt * lvl.heatSpeed * heatMult);

        const tier = getComboTier(state.loveHeat);
        if (tier.level !== state.currentComboLevel) {
          const upgraded = tier.level > state.currentComboLevel;
          state.currentComboLevel = tier.level;
          state.maxComboReached = Math.max(state.maxComboReached, tier.level);
          if (upgraded) {
            sound.playComboUp(tier.level);
            punchSquash(bossSquash, 0.25);
            punchSquash(girlSquash, 0.25);
            const mc = venue ? venue.meetCenter : new THREE.Vector3(0.2, 0, 1.0);
            officeEnv.spawnBurst(new THREE.Vector3(mc.x, 1.75, mc.z), 14);
            spawnFloatingPopup(
              new THREE.Vector3(mc.x, 2.25, mc.z),
              `${tier.icon} Lv.${tier.level} ${tier.name}！`,
              'pink'
            );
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

        state.heartSpawnTimer -= dt;
        if (state.heartSpawnTimer <= 0) {
          state.heartSpawnTimer = Math.max(0.14, 0.38 - tier.level * 0.05);
          const mid = new THREE.Vector3().lerpVectors(boss.root.position, girl.root.position, 0.5);
          mid.y += 1.65;
          officeEnv.spawnHeart(mid, tier.level >= 4 ? 0xff2e63 : 0xff6b9d, 0.5 + tier.level * 0.08);
          sound.playHeartTick(tier.level);
        }

        if (tier.level >= 4 && venue) {
          state.petalSpawnTimer -= dt;
          if (state.petalSpawnTimer <= 0) {
            state.petalSpawnTimer = 0.11;
            officeEnv.spawnPetal(venue.meetCenter);
          }
        }

        state.lineTimer -= dt;
        if (state.lineTimer <= 0) {
          state.lineTimer = 2.0;
          const bLine = tier.bossLines[Math.floor(Math.random() * tier.bossLines.length)];
          const gLine = tier.girlLines[Math.floor(Math.random() * tier.girlLines.length)];
          showBubble('boss', bLine, 'love', 1.6);
          setTimeout(() => {
            if (state.isHolding && state.screen === 'playing') {
              showBubble('girl', gLine, 'love', 1.5);
            }
          }, 350);
        }

        if (state.score >= lvl.targetScore) {
          showResult(true);
        }
      } else if (state.loveHeat > 0) {
        if (state.releaseGraceTimer > 0) {
          state.releaseGraceTimer = Math.max(0, state.releaseGraceTimer - dt);
        } else {
          const baseDecay = isDangerPhase() ? HEAT_DECAY_DANGER : HEAT_DECAY_IDLE;
          const decayRate = baseDecay * (lvl.decayMult || 1.0);
          state.loveHeat = Math.max(0, state.loveHeat - decayRate * dt);
          state.currentComboLevel = getComboTier(state.loveHeat).level;
        }
        updateComboUi();
      }

      if (state.screen === 'playing' && state.caughtFreezeTimer <= 0) {
        updatePatrol(dt, elapsed);
      }
    }
  }

  animateCharacters(dt, elapsed);
  officeEnv.updateParticles(dt, elapsed);

  // Dynamic Camera Motion + Fever Zoom + Perfect Dodge Punch + Caught Shake
  camPunch = THREE.MathUtils.lerp(camPunch, 0, Math.min(1, dt * 8));
  camShake = THREE.MathUtils.lerp(camShake, 0, Math.min(1, dt * 10));

  const feverZoom =
    state.screen === 'playing' && state.isHolding && state.currentComboLevel >= 4 ? 0.55 : 0;
  const totalZoom = feverZoom + camPunch;

  const swayX =
    state.screen === 'title' ? Math.sin(elapsed * 0.55) * 0.72 : Math.sin(elapsed * 0.45) * 0.14;
  const swayY = Math.sin(elapsed * 0.7) * 0.06;
  const shakeX = camShake > 0.01 ? (Math.random() - 0.5) * camShake * 0.65 : 0;
  const shakeY = camShake > 0.01 ? (Math.random() - 0.5) * camShake * 0.45 : 0;

  camera.position.set(
    baseCamPos.x + swayX + shakeX,
    baseCamPos.y + swayY - totalZoom * 0.25 + shakeY,
    baseCamPos.z - totalZoom * 0.78
  );
  camera.lookAt(baseCamLook);

  updateBubbles(dt);
  renderer.render(scene, camera);
}

// Start on Title Cover Screen!
showTitleScreen();
requestAnimationFrame(tick);
