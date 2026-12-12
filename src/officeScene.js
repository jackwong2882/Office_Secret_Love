import * as THREE from 'three';
import {
  createCartoonMesh,
  createToonMaterial,
  OUTLINE_INK,
} from './toonFactory.js';
import { createHeart3D, createPaperAirplane3D } from './characters.js';

function createMonitorScreenTexture(mode = 'work') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');

  if (mode === 'work') {
    ctx.fillStyle = '#eaf6ff';
    ctx.fillRect(0, 0, 128, 96);
    ctx.fillStyle = '#7bb4d8';
    ctx.fillRect(0, 0, 128, 16);
    const colors = ['#ff8fa3', '#ffd166', '#6ec9a7', '#6da8ff'];
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      const h = 22 + ((i * 17) % 34);
      ctx.fillRect(14 + i * 16, 78 - h, 11, h);
    });
    ctx.fillStyle = '#9bb5c7';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(84, 28 + i * 12, 32, 6);
    }
  } else {
    ctx.fillStyle = '#ffe6f0';
    ctx.fillRect(0, 0, 128, 96);
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.bezierCurveTo(22, 46, 30, 14, 64, 34);
    ctx.bezierCurveTo(98, 14, 106, 46, 64, 72);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowBackdropTexture(style = 'clouds') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');

  // Sky / Corridor Backdrop Colors by level theme
  const bgColors = {
    clouds: '#aee4ff',
    sakura: '#ffd8e8',
    rain: '#46587a',
    sunset: '#ffad7a',
    halloween: '#382254',
    snow: '#293a66',
    fireworks: '#1a1f45',
  };
  ctx.fillStyle = bgColors[style] || '#aee4ff';
  ctx.fillRect(0, 0, 256, 192);

  if (style === 'clouds') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    [
      [62, 62, 26],
      [92, 54, 32],
      [122, 64, 24],
      [172, 112, 22],
      [198, 108, 26],
    ].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (style === 'sakura') {
    // Pink cherry blossom petals drifting outside window
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(70, 56, 28, 0, Math.PI * 2);
    ctx.arc(105, 50, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff85b3';
    [
      [42, 48], [96, 88], [148, 42], [190, 74], [216, 128], [66, 134], [134, 144],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, 0.6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (style === 'rain') {
    // Dark storm clouds + rain streaks
    ctx.fillStyle = 'rgba(130, 152, 190, 0.5)';
    ctx.beginPath();
    ctx.arc(82, 44, 34, 0, Math.PI * 2);
    ctx.arc(124, 38, 40, 0, Math.PI * 2);
    ctx.arc(166, 46, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(195, 225, 255, 0.72)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      const rx = (i * 37) % 245;
      const ry = (i * 53) % 165;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
      ctx.stroke();
    }
  } else if (style === 'sunset') {
    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#ff8e72');
    grad.addColorStop(1, '#ffe08a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(180, 120, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'halloween') {
    ctx.fillStyle = '#ffe599';
    ctx.beginPath();
    ctx.arc(192, 54, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    [[48, 38, 3], [98, 66, 2.5], [140, 34, 3], [70, 124, 2.5]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    // Cute cartoon bats silhouette
    ctx.fillStyle = '#1b1129';
    [[78, 72], [134, 98]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx - 16, by - 12, bx - 24, by + 2);
      ctx.quadraticCurveTo(bx - 10, by + 4, bx, by + 8);
      ctx.quadraticCurveTo(bx + 10, by + 4, bx + 24, by + 2);
      ctx.quadraticCurveTo(bx + 16, by - 12, bx, by);
      ctx.fill();
    });
  } else if (style === 'snow') {
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(194, 48, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 24; i++) {
      const sx = (i * 43 + 15) % 244;
      const sy = (i * 61 + 10) % 180;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'fireworks') {
    // Twinkling stars + colorful fireworks bursts!
    ctx.fillStyle = '#ffffff';
    [[35, 32], [85, 24], [140, 42], [220, 30], [50, 130], [210, 140]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    const bursts = [
      [84, 68, '#ff5e8e', 28],
      [176, 56, '#ffd166', 32],
      [134, 118, '#6ee7b7', 24],
    ];
    bursts.forEach(([fx, fy, col, rad]) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6);
        ctx.lineTo(fx + Math.cos(a) * rad, fy + Math.sin(a) * rad);
        ctx.stroke();
      }
    });
  }

  // Subtle exterior corridor railing bar along bottom
  ctx.fillStyle = '#8b6a4e';
  ctx.fillRect(0, 168, 256, 24);
  ctx.fillStyle = '#6c5039';
  ctx.fillRect(0, 166, 256, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f28c99';
  ctx.fillRect(0, 0, 128, 96);
  ctx.strokeStyle = '#ffd97d';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 108, 76);
  ctx.fillStyle = '#6ec6c2';
  ctx.beginPath();
  ctx.moveTo(64, 22);
  ctx.lineTo(94, 48);
  ctx.lineTo(64, 74);
  ctx.lineTo(34, 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff4d6';
  ctx.beginPath();
  ctx.arc(64, 48, 10, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create a cute potted succulent plant
 */
function createPlant(scale = 1) {
  const g = new THREE.Group();
  const pot = createCartoonMesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.22, 10),
    0xd47b50,
    { outlineScale: 1.1 }
  );
  pot.position.y = 0.11;
  g.add(pot);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const leaf = createCartoonMesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      i % 2 === 0 ? 0x62bd69 : 0x7fd47c,
      { outlineScale: 1.12 }
    );
    leaf.scale.set(0.65, 1.35, 0.65);
    leaf.position.set(Math.cos(a) * 0.08, 0.28, Math.sin(a) * 0.08);
    leaf.rotation.z = -Math.cos(a) * 0.35;
    leaf.rotation.x = Math.sin(a) * 0.35;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Create compact low-profile office desk so seated torsos, ties & full faces sit cleanly above desk level.
 */
function createDeskUnit(screenWorkTex, screenLoveTex) {
  const desk = new THREE.Group();

  // Tabletop (y = 0.66, top at 0.705)
  const top = createCartoonMesh(
    new THREE.BoxGeometry(1.48, 0.09, 0.76),
    0xf2cd8f,
    { outlineThickness: 0.028 }
  );
  top.position.y = 0.66;
  desk.add(top);

  // Side drawer pedestal
  const drawer = createCartoonMesh(
    new THREE.BoxGeometry(0.42, 0.62, 0.68),
    0x79b8b4,
    { outlineThickness: 0.026 }
  );
  drawer.position.set(0.48, 0.31, 0);
  desk.add(drawer);

  // Left desk leg panel
  const leg = createCartoonMesh(
    new THREE.BoxGeometry(0.11, 0.62, 0.68),
    0xe5b872,
    { outlineThickness: 0.022 }
  );
  leg.position.set(-0.64, 0.31, 0);
  desk.add(leg);

  // Compact monitor angled cleanly on the outer side of the desk so character face is 100% visible!
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(0.52, 0.705, 0.02);
  monitorGroup.rotation.y = -0.62;

  const stand = createCartoonMesh(
    new THREE.BoxGeometry(0.1, 0.12, 0.09),
    0xc4ccd6,
    { outlineThickness: 0.016 }
  );
  stand.position.set(0, 0.06, 0);
  monitorGroup.add(stand);

  const monitor = createCartoonMesh(
    new THREE.BoxGeometry(0.56, 0.38, 0.06),
    0xdce4ee,
    { outlineThickness: 0.022 }
  );
  monitor.position.set(0, 0.28, 0);
  monitorGroup.add(monitor);

  const screenMat = new THREE.MeshBasicMaterial({ map: screenWorkTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), screenMat);
  screen.position.set(0, 0.28, 0.036);
  monitorGroup.add(screen);
  desk.add(monitorGroup);

  // Keyboard right in front of character's hands
  const kb = createCartoonMesh(
    new THREE.BoxGeometry(0.5, 0.04, 0.2),
    0xeef3f8,
    { outlineThickness: 0.016 }
  );
  kb.position.set(-0.06, 0.725, 0.12);
  desk.add(kb);

  // Coffee mug
  const mug = createCartoonMesh(
    new THREE.CylinderGeometry(0.072, 0.068, 0.13, 10),
    0xffffff,
    { outlineScale: 1.15 }
  );
  mug.position.set(-0.48, 0.77, 0.16);
  desk.add(mug);

  // Plant
  const plant = createPlant(0.68);
  plant.position.set(-0.52, 0.705, -0.18);
  desk.add(plant);

  // Neat stack of office papers
  const papers = createCartoonMesh(
    new THREE.BoxGeometry(0.28, 0.09, 0.2),
    0xfffcf5,
    { outlineThickness: 0.016 }
  );
  papers.position.set(0.26, 0.75, 0.18);
  desk.add(papers);

  const setScreenMode = (mode) => {
    screenMat.map = mode === 'love' ? screenLoveTex : screenWorkTex;
    screenMat.needsUpdate = true;
  };

  return { group: desk, monitorGroup, setScreenMode };
}

/**
 * Seasonal 3D office decorations (Sakura, Pumpkin, Xmas, Party)
 */
function buildSeasonalProps(office) {
  const propGroups = {};

  // 1. Sakura Vase + Pink Blossom Garlands
  const sakura = new THREE.Group();
  const vase = createCartoonMesh(
    new THREE.CylinderGeometry(0.13, 0.17, 0.34, 12),
    0xf9a8d4,
    { outlineScale: 1.1 }
  );
  vase.position.set(-2.9, 1.69, -2.55);
  sakura.add(vase);
  const branch = createCartoonMesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.65, 8),
    0x6b4433,
    { outlineScale: 1.18 }
  );
  branch.position.set(-2.86, 2.02, -2.55);
  branch.rotation.z = -0.25;
  sakura.add(branch);
  [
    [-2.74, 2.26, -2.55, 0.17],
    [-2.94, 2.15, -2.48, 0.14],
    [-2.78, 2.06, -2.62, 0.13],
  ].forEach(([x, y, z, r]) => {
    const bl = createCartoonMesh(new THREE.SphereGeometry(r, 10, 10), 0xff9ec7, {
      outlineScale: 1.1,
    });
    bl.position.set(x, y, z);
    sakura.add(bl);
  });
  sakura.visible = false;
  office.add(sakura);
  propGroups.sakura = sakura;

  // 2. Halloween Jack-o'-lantern Pumpkin + Orange/Purple Bunting
  const pumpkinGroup = new THREE.Group();
  const pumpkin = createCartoonMesh(
    new THREE.SphereGeometry(0.26, 14, 12),
    0xff7b29,
    { outlineScale: 1.09 }
  );
  pumpkin.scale.set(1.18, 0.88, 1.12);
  pumpkin.position.set(-2.9, 1.75, -2.55);
  pumpkinGroup.add(pumpkin);
  const stem = createCartoonMesh(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 8), 0x4d7c0f, {
    outlineScale: 1.18,
  });
  stem.position.set(-2.9, 2.01, -2.55);
  pumpkinGroup.add(stem);
  // Cute glowing eyes & grin
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
  [-0.08, 0.08].forEach((ox) => {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.04, 6), glowMat);
    eye.position.set(-2.9 + ox, 1.79, -2.26);
    pumpkinGroup.add(eye);
  });
  for (let i = 0; i < 6; i++) {
    const flag = createCartoonMesh(
      new THREE.ConeGeometry(0.14, 0.24, 3),
      i % 2 === 0 ? 0xff7b29 : 0x8b5cf6,
      { outlineScale: 1.12 }
    );
    flag.rotation.x = Math.PI;
    flag.position.set(-2.2 + i * 0.85, 3.22, -3.14);
    pumpkinGroup.add(flag);
  }
  pumpkinGroup.visible = false;
  office.add(pumpkinGroup);
  propGroups.pumpkin = pumpkinGroup;

  // 3. Christmas Mini Tree + Golden Star + Wreath
  const xmas = new THREE.Group();
  [
    [1.82, 0.34, 0.48],
    [2.12, 0.26, 0.42],
    [2.38, 0.18, 0.34],
  ].forEach(([y, r, h]) => {
    const tier = createCartoonMesh(new THREE.ConeGeometry(r, h, 10), 0x2f9e5a, {
      outlineScale: 1.08,
    });
    tier.position.set(-2.9, y, -2.55);
    xmas.add(tier);
  });
  const star = createCartoonMesh(new THREE.OctahedronGeometry(0.11, 0), 0xffd43b, {
    outlineScale: 1.14,
  });
  star.position.set(-2.9, 2.63, -2.55);
  xmas.add(star);
  const wreath = createCartoonMesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16), 0x2f9e5a, {
    outlineScale: 1.12,
  });
  wreath.position.set(-2.3, 2.35, -3.13);
  xmas.add(wreath);
  const bow = createCartoonMesh(new THREE.SphereGeometry(0.08, 8, 8), 0xef4444, {
    outlineScale: 1.16,
  });
  bow.position.set(-2.3, 2.13, -3.08);
  xmas.add(bow);
  xmas.visible = false;
  office.add(xmas);
  propGroups.xmas = xmas;

  // 4. New Year Party Bunting + Gold Star Trophy
  const party = new THREE.Group();
  const partyCols = [0xff4d88, 0xffd166, 0x38bdf8, 0x4ade80, 0xf472b6, 0xfacc15];
  for (let i = 0; i < 6; i++) {
    const flag = createCartoonMesh(new THREE.ConeGeometry(0.15, 0.26, 3), partyCols[i], {
      outlineScale: 1.12,
    });
    flag.rotation.x = Math.PI;
    flag.position.set(-2.2 + i * 0.85, 3.22, -3.14);
    party.add(flag);
  }
  const trophy = createCartoonMesh(new THREE.OctahedronGeometry(0.22, 0), 0xffd43b, {
    outlineScale: 1.1,
  });
  trophy.position.set(-2.9, 1.85, -2.55);
  party.add(trophy);
  party.visible = false;
  office.add(party);
  propGroups.party = party;

  return propGroups;
}

/**
 * Builds the entire cozy 3D isometric cartoon office scene with REAL hollow window & doorway openings,
 * exterior corridor vestibule, seasonal decorations, blackout spotlight, and zero clipping.
 */
export function buildOfficeScene(scene) {
  const office = new THREE.Group();
  scene.add(office);

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0xd4c3b3, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff3d6, 1.25);
  sunLight.position.set(6, 11, 7);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 26;
  const d = 6.5;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.001;
  scene.add(sunLight);

  // Warm romantic night lamp (Level 5, 8, 9, 10)
  const warmLamp = new THREE.PointLight(0xffb56b, 0, 11);
  warmLamp.position.set(0.35, 2.5, 0.4);
  scene.add(warmLamp);

  // Blackout Romantic Pink Spotlight (Level 5, 8, 10 blackout moments)
  const blackoutSpot = new THREE.SpotLight(0xff9ec4, 0, 15, Math.PI / 4, 0.45);
  blackoutSpot.position.set(0.35, 5.2, 2.4);
  blackoutSpot.target.position.set(0.35, 0.8, 0.5);
  scene.add(blackoutSpot);
  scene.add(blackoutSpot.target);

  // Floor diorama base (x: -4.1..+4.1, z: -3.4..+3.4)
  const floorMat = createToonMaterial(0xe9c496);
  const floor = createCartoonMesh(
    new THREE.BoxGeometry(8.2, 0.34, 6.8),
    0xe9c496,
    { material: floorMat, outlineThickness: 0.05, castShadow: false, receiveShadow: true }
  );
  floor.position.set(0, -0.17, 0);
  office.add(floor);

  // Cozy rug inside doorway path
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.03, 1.0),
    new THREE.MeshToonMaterial({ map: createRugTexture() })
  );
  rug.position.set(-2.55, 0.016, 0.45);
  rug.receiveShadow = true;
  office.add(rug);

  const wallMat = createToonMaterial(0xfff3de);

  // === BACK WALL WITH REAL HOLLOW 3D WINDOW OPENING (x: 1.03..2.67, y: 1.54..2.76 at z = -3.3) ===
  const backLeft = createCartoonMesh(
    new THREE.BoxGeometry(5.13, 3.6, 0.24),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  backLeft.position.set(-1.535, 1.8, -3.3);
  office.add(backLeft);

  const backRight = createCartoonMesh(
    new THREE.BoxGeometry(1.43, 3.6, 0.24),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  backRight.position.set(3.385, 1.8, -3.3);
  office.add(backRight);

  const backBelowWin = createCartoonMesh(
    new THREE.BoxGeometry(1.64, 1.54, 0.24),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  backBelowWin.position.set(1.85, 0.77, -3.3);
  office.add(backBelowWin);

  const backAboveWin = createCartoonMesh(
    new THREE.BoxGeometry(1.64, 0.84, 0.24),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  backAboveWin.position.set(1.85, 3.18, -3.3);
  office.add(backAboveWin);

  // Clean outer silhouette trim on back wall (zero internal segment seams!)
  const backTopTrim = createCartoonMesh(
    new THREE.BoxGeometry(8.26, 0.1, 0.28),
    0xead6b8,
    { outlineThickness: 0.03, castShadow: false }
  );
  backTopTrim.position.set(0, 3.63, -3.3);
  office.add(backTopTrim);

  const rightCornerTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 3.68, 0.28),
    0xead6b8,
    { outlineThickness: 0.03, castShadow: false }
  );
  rightCornerTrim.position.set(4.06, 1.82, -3.3);
  office.add(rightCornerTrim);

  const backLeftCornerTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 3.68, 0.28),
    0xead6b8,
    { outlineThickness: 0.03, castShadow: false }
  );
  backLeftCornerTrim.position.set(-4.04, 1.82, -3.3);
  office.add(backLeftCornerTrim);

  // === REAL HOLLOW 4-PIECE WOODEN WINDOW FRAME + TRANSPARENT GLASS + EXTERIOR CORRIDOR ===
  const windowGroup = new THREE.Group();
  office.add(windowGroup);

  const winTop = createCartoonMesh(
    new THREE.BoxGeometry(1.82, 0.12, 0.28),
    0xc98b55,
    { outlineThickness: 0.022 }
  );
  winTop.position.set(1.85, 2.8, -3.3);
  const winBottom = createCartoonMesh(
    new THREE.BoxGeometry(1.86, 0.12, 0.3),
    0xc98b55,
    { outlineThickness: 0.022 }
  );
  winBottom.position.set(1.85, 1.5, -3.3);
  const winLeft = createCartoonMesh(
    new THREE.BoxGeometry(0.12, 1.24, 0.28),
    0xc98b55,
    { outlineThickness: 0.022 }
  );
  winLeft.position.set(0.99, 2.15, -3.3);
  const winRight = createCartoonMesh(
    new THREE.BoxGeometry(0.12, 1.24, 0.28),
    0xc98b55,
    { outlineThickness: 0.022 }
  );
  winRight.position.set(2.71, 2.15, -3.3);
  windowGroup.add(winTop, winBottom, winLeft, winRight);

  // Thin window crossbars (clear center so peeker face reads clearly)
  const barV = createCartoonMesh(new THREE.BoxGeometry(0.05, 1.18, 0.08), 0xc98b55, {
    outlineThickness: 0.012,
  });
  barV.position.set(1.85, 2.15, -3.3);
  const barH = createCartoonMesh(new THREE.BoxGeometry(1.58, 0.05, 0.08), 0xc98b55, {
    outlineThickness: 0.012,
  });
  barH.position.set(1.85, 2.15, -3.3);
  windowGroup.add(barV, barH);

  // Semi-transparent real window glass pane
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 1.16),
    new THREE.MeshBasicMaterial({
      color: 0xdff5ff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  glassPane.position.set(1.85, 2.15, -3.3);
  windowGroup.add(glassPane);

  // Exterior hallway walkway ledge strictly OUTSIDE the back wall (z: -4.72 .. -3.42, top at y = 0.88)
  const winLedge = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.2, 1.3),
    createToonMaterial(0x9b8672)
  );
  winLedge.position.set(1.85, 0.78, -4.07);
  office.add(winLedge);

  // Exterior hallway backdrop behind the window (updates dynamically per level style)
  const winSkyMat = new THREE.MeshBasicMaterial({
    map: createWindowBackdropTexture('clouds'),
  });
  const winBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), winSkyMat);
  winBackdrop.position.set(1.85, 1.95, -4.74);
  office.add(winBackdrop);

  // Side corridor blinders so exterior backdrop seals cleanly from all camera angles
  const blinderMat = createToonMaterial(0x7d6b5d);
  const blinderL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 1.34), blinderMat);
  blinderL.position.set(-0.28, 1.95, -4.07);
  const blinderR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 1.34), blinderMat);
  blinderR.position.set(3.98, 1.95, -4.07);
  office.add(blinderL, blinderR);

  // === LEFT WALL SPLIT AROUND DOORWAY (z: -0.60 .. +1.10, y: 0 .. 2.48 at x = -4.0) ===
  const leftWallFront = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 3.6, 2.3),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  leftWallFront.position.set(-4.0, 1.8, 2.25);
  office.add(leftWallFront);

  const leftWallBack = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 3.6, 2.82),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  leftWallBack.position.set(-4.0, 1.8, -2.01);
  office.add(leftWallBack);

  const leftWallHeader = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 1.12, 1.7),
    0xfff3de,
    { material: wallMat, outline: false, castShadow: false }
  );
  leftWallHeader.position.set(-4.0, 3.04, 0.25);
  office.add(leftWallHeader);

  const leftTopTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.28, 0.1, 6.86),
    0xead6b8,
    { outlineThickness: 0.03, castShadow: false }
  );
  leftTopTrim.position.set(-4.0, 3.63, 0);
  office.add(leftTopTrim);

  const leftFrontCornerTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.28, 3.68, 0.14),
    0xead6b8,
    { outlineThickness: 0.03, castShadow: false }
  );
  leftFrontCornerTrim.position.set(-4.0, 1.82, 3.35);
  office.add(leftFrontCornerTrim);

  // Wooden Door Frame around z = -0.60 .. +1.10
  const frameTop = createCartoonMesh(
    new THREE.BoxGeometry(0.32, 0.14, 1.86),
    0xc98b55,
    { outlineThickness: 0.022 }
  );
  frameTop.position.set(-3.98, 2.52, 0.25);
  const frameSideBack = createCartoonMesh(
    new THREE.BoxGeometry(0.3, 2.5, 0.1),
    0xc98b55,
    { outlineThickness: 0.02 }
  );
  frameSideBack.position.set(-3.98, 1.25, -0.6);
  const frameSideFront = createCartoonMesh(
    new THREE.BoxGeometry(0.3, 2.5, 0.1),
    0xc98b55,
    { outlineThickness: 0.02 }
  );
  frameSideFront.position.set(-3.98, 1.25, 1.1);
  office.add(frameTop, frameSideBack, frameSideFront);

  // Exterior Hallway Vestibule outside left door so coworkers emerge from a real corridor
  const extFloor = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.34, 2.2),
    createToonMaterial(0xc7a379)
  );
  extFloor.position.set(-4.82, -0.17, 0.25);
  office.add(extFloor);

  const extHallBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.9, 2.2),
    createToonMaterial(0x7c6f6a)
  );
  extHallBack.position.set(-5.5, 1.45, 0.25);
  office.add(extHallBack);

  const extHallSide = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.9, 0.18),
    createToonMaterial(0x8e7f78)
  );
  extHallSide.position.set(-4.82, 1.45, -0.82);
  office.add(extHallSide);

  // Hinged Wooden Office Door (pivots cleanly at back jamb z = -0.55)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-3.95, 0, -0.55);
  office.add(doorPivot);

  const doorSlab = createCartoonMesh(
    new THREE.BoxGeometry(0.12, 2.42, 1.6),
    0xd3945d,
    { outlineThickness: 0.026 }
  );
  doorSlab.position.set(0, 1.21, 0.8);
  doorPivot.add(doorSlab);

  // Clean zero-z-fight door glass panels on both sides
  const doorGlassMat = new THREE.MeshBasicMaterial({ color: 0xd8f3ff });
  [-0.065, 0.065].forEach((gx) => {
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.68), doorGlassMat);
    dg.rotation.y = gx > 0 ? Math.PI / 2 : -Math.PI / 2;
    dg.position.set(gx, 1.68, 0.8);
    doorPivot.add(dg);
  });

  // Gold doorknob (rattles when coworker is about to enter!)
  const knob = createCartoonMesh(
    new THREE.SphereGeometry(0.085, 10, 10),
    0xffcf48,
    { outlineScale: 1.18 }
  );
  knob.position.set(0.11, 1.12, 1.38);
  doorPivot.add(knob);

  // Water Cooler tucked neatly forward at z = 2.35 (clear of doorway walk-in path!)
  const cooler = new THREE.Group();
  cooler.position.set(-3.45, 0, 2.35);
  const coolerBody = createCartoonMesh(
    new THREE.BoxGeometry(0.66, 1.14, 0.66),
    0xf4f8fc,
    { outlineThickness: 0.026 }
  );
  coolerBody.position.y = 0.57;
  cooler.add(coolerBody);
  const jug = createCartoonMesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.64, 14),
    0x8ad8ff,
    { outlineScale: 1.07 }
  );
  jug.position.y = 1.48;
  cooler.add(jug);
  office.add(cooler);

  // Corkboard on back wall
  const cork = createCartoonMesh(
    new THREE.BoxGeometry(1.25, 0.88, 0.08),
    0xd79f68,
    { outlineThickness: 0.024 }
  );
  cork.position.set(-1.15, 2.25, -3.14);
  office.add(cork);
  [
    [-1.45, 2.4, 0xfff394],
    [-1.08, 2.18, 0xffb3c6],
    [-0.82, 2.36, 0xb8f2e6],
  ].forEach(([x, y, col]) => {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.03),
      new THREE.MeshBasicMaterial({ color: col })
    );
    note.position.set(x, y, -3.08);
    office.add(note);
  });

  // Cute Pink Filing Cabinet in back-left corner
  const cabinet = createCartoonMesh(
    new THREE.BoxGeometry(0.76, 1.52, 0.72),
    0xf59ea9,
    { outlineThickness: 0.03 }
  );
  cabinet.position.set(-2.9, 0.76, -2.55);
  office.add(cabinet);
  const cornerPlant = createPlant(1.15);
  cornerPlant.position.set(-2.9, 1.52, -2.55);
  office.add(cornerPlant);

  // Wall Clock
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0.15, 2.65, -3.14);
  const clockFace = createCartoonMesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20),
    0xffffff,
    { outlineScale: 1.1 }
  );
  clockFace.rotation.x = Math.PI / 2;
  clockGroup.add(clockFace);
  const clockHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.2, 0.04),
    new THREE.MeshBasicMaterial({ color: OUTLINE_INK })
  );
  clockHand.position.set(0, 0.06, 0.06);
  clockGroup.add(clockHand);
  office.add(clockGroup);

  // Teal Cubicle Partition placed neatly behind Boss & Sweetheart chairs with generous clearance
  const partitionBack = createCartoonMesh(
    new THREE.BoxGeometry(4.6, 1.22, 0.14),
    0x7ec5c0,
    { outlineThickness: 0.03 }
  );
  partitionBack.position.set(0.35, 0.61, -2.12);
  office.add(partitionBack);

  const partitionMid = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 1.15, 1.0),
    0x7ec5c0,
    { outlineThickness: 0.03 }
  );
  partitionMid.position.set(0.35, 0.58, -1.62);
  office.add(partitionMid);

  // Cute sticky notes on teal partition
  [
    [-0.45, 0.9, -2.02, 0xfff394],
    [-0.1, 0.8, -2.02, 0xffb3c6],
    [0.85, 0.9, -2.02, 0xb8f2e6],
    [1.2, 0.82, -2.02, 0xffb3c6],
  ].forEach(([x, y, z, col]) => {
    const n = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.03),
      new THREE.MeshBasicMaterial({ color: col })
    );
    n.position.set(x, y, z);
    office.add(n);
  });

  // Two Office Desks angled cleanly with a 2.12-unit wide center aisle & outer monitors!
  const workTex = createMonitorScreenTexture('work');
  const loveTex = createMonitorScreenTexture('love');

  const bossDesk = createDeskUnit(workTex, loveTex);
  bossDesk.group.position.set(-1.45, 0, -0.18);
  bossDesk.group.rotation.y = Math.PI + 0.1;
  bossDesk.monitorGroup.position.set(0.52, 0.705, 0.02);
  bossDesk.monitorGroup.rotation.y = -0.62;
  office.add(bossDesk.group);

  const girlDesk = createDeskUnit(workTex, loveTex);
  girlDesk.group.position.set(2.15, 0, -0.18);
  girlDesk.group.rotation.y = Math.PI - 0.1;
  girlDesk.monitorGroup.position.set(-0.52, 0.705, 0.02);
  girlDesk.monitorGroup.rotation.y = 0.62;
  office.add(girlDesk.group);

  // Seasonal 3D props
  const propGroups = buildSeasonalProps(office);

  // === 3D PARTICLE & SPECIAL EFFECTS MANAGER ===
  const particles = [];
  const particleGroup = new THREE.Group();
  scene.add(particleGroup);

  const paperPlane = createPaperAirplane3D();
  paperPlane.visible = false;
  scene.add(paperPlane);

  const spawnHeart = (pos, color = 0xff5e8e, scale = 0.65) => {
    const mesh = createHeart3D(color, scale, true);
    mesh.position.copy(pos);
    mesh.position.x += (Math.random() - 0.5) * 0.7;
    mesh.position.z += (Math.random() - 0.5) * 0.5;
    particleGroup.add(mesh);
    particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 1.3 + Math.random() * 0.9,
      vz: (Math.random() - 0.5) * 0.4,
      spin: (Math.random() - 0.5) * 4.5,
      life: 0,
      maxLife: 1.35 + Math.random() * 0.5,
      baseScale: scale,
    });
  };

  const spawnPetal = (center) => {
    const petalGeo = new THREE.SphereGeometry(0.1, 6, 6);
    petalGeo.scale(1.3, 0.25, 0.8);
    const col = Math.random() > 0.35 ? 0xff4d88 : 0xffb3c6;
    const mesh = new THREE.Mesh(petalGeo, new THREE.MeshBasicMaterial({ color: col }));
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.7 + Math.random() * 1.1;
    mesh.position.set(
      center.x + Math.cos(angle) * radius,
      2.6 + Math.random() * 0.8,
      center.z + Math.sin(angle) * radius
    );
    particleGroup.add(mesh);
    particles.push({
      mesh,
      vx: Math.cos(angle + 1.5) * 0.9,
      vy: -0.9 - Math.random() * 0.5,
      vz: Math.sin(angle + 1.5) * 0.9,
      spin: 5.5,
      life: 0,
      maxLife: 1.9,
      baseScale: 1,
    });
  };

  const spawnBurst = (center, count = 12) => {
    const colors = [0xff4d88, 0xff85a2, 0xffd166, 0xff2e63];
    for (let i = 0; i < count; i++) {
      const mesh = createHeart3D(colors[i % colors.length], 0.55, false);
      mesh.position.copy(center);
      particleGroup.add(mesh);
      const a = (i / count) * Math.PI * 2;
      const spd = 1.6 + Math.random() * 1.4;
      particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 1.6 + Math.random() * 1.6,
        vz: Math.sin(a) * spd,
        spin: (Math.random() - 0.5) * 7,
        life: 0,
        maxLife: 1.25,
        baseScale: 0.65,
      });
    }
  };

  const spawnFirework = (pos) => {
    const colors = [0xff4d88, 0xffd166, 0x38bdf8, 0x4ade80, 0xf472b6];
    const starGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 16; i++) {
      const col = colors[i % colors.length];
      const mesh = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: col }));
      mesh.position.copy(pos);
      particleGroup.add(mesh);
      const theta = (i / 16) * Math.PI * 2;
      const phi = (Math.random() - 0.35) * 1.4;
      const spd = 1.8 + Math.random() * 1.8;
      particles.push({
        mesh,
        vx: Math.cos(theta) * Math.cos(phi) * spd,
        vy: Math.sin(phi) * spd + 1.1,
        vz: Math.sin(theta) * Math.cos(phi) * spd,
        spin: 6.5,
        life: 0,
        maxLife: 1.15,
        baseScale: 0.9,
      });
    }
  };

  const updateParticles = (dt, elapsed) => {
    clockHand.rotation.z = -elapsed * 0.6;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particleGroup.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.y += p.spin * dt;
      const progress = p.life / p.maxLife;
      const s = p.baseScale * (progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8);
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }
  };

  let currentTheme = null;
  let isBlackout = false;

  const applyTheme = (lvl) => {
    const theme = lvl.theme;
    currentTheme = theme;
    isBlackout = false;

    scene.background = new THREE.Color(theme.sky);
    hemiLight.color.setHex(theme.ambient);
    hemiLight.intensity = 0.95;
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity;
    wallMat.color.setHex(theme.wallColor);
    floorMat.color.setHex(theme.floorColor);
    warmLamp.intensity = theme.nightLamp * 2.4;
    blackoutSpot.intensity = 0;

    winSkyMat.map = createWindowBackdropTexture(lvl.windowStyle || 'clouds');
    winSkyMat.needsUpdate = true;

    const activeProp = lvl.propTheme || 'none';
    cornerPlant.visible = activeProp === 'none';
    Object.entries(propGroups).forEach(([key, grp]) => {
      grp.visible = key === activeProp;
    });
  };

  const setBlackout = (active) => {
    if (isBlackout === active || !currentTheme) return;
    isBlackout = active;
    if (active) {
      scene.background = new THREE.Color(0x16142b);
      hemiLight.intensity = 0.28;
      sunLight.intensity = 0.16;
      warmLamp.intensity = 0.7;
      blackoutSpot.intensity = 4.6;
    } else {
      scene.background = new THREE.Color(currentTheme.sky);
      hemiLight.intensity = 0.95;
      sunLight.intensity = currentTheme.sunIntensity;
      warmLamp.intensity = currentTheme.nightLamp * 2.4;
      blackoutSpot.intensity = 0;
    }
  };

  return {
    office,
    doorPivot,
    knob,
    windowGroup,
    bossDesk,
    girlDesk,
    paperPlane,
    spawnHeart,
    spawnPetal,
    spawnBurst,
    spawnFirework,
    updateParticles,
    applyTheme,
    setBlackout,
  };
}
