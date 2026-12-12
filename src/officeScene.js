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
    // Top bar
    ctx.fillStyle = '#7bb4d8';
    ctx.fillRect(0, 0, 128, 16);
    // Bar chart
    const colors = ['#ff8fa3', '#ffd166', '#6ec9a7', '#6da8ff'];
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      const h = 22 + ((i * 17) % 34);
      ctx.fillRect(14 + i * 16, 78 - h, 11, h);
    });
    // Text lines
    ctx.fillStyle = '#9bb5c7';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(84, 28 + i * 12, 32, 6);
    }
  } else {
    // Secret love chat screen!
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

function createWindowSkyTexture(skyColor = '#b7e8ff', isNight = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = skyColor;
  ctx.fillRect(0, 0, 128, 128);

  if (isNight) {
    // Twinkling cartoon stars + crescent moon
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(92, 34, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skyColor;
    ctx.beginPath();
    ctx.arc(99, 30, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    [
      [25, 25, 3],
      [48, 42, 2.5],
      [30, 74, 2],
      [70, 68, 3],
      [104, 88, 2.5],
      [58, 20, 2],
    ].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Soft puffy cartoon clouds
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    [
      [36, 42, 16],
      [52, 38, 20],
      [68, 44, 14],
      [88, 86, 14],
      [102, 84, 16],
    ].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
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
 * Create an office desk with outlined monitor, keyboard, mug & plant
 */
function createDeskUnit(screenWorkTex, screenLoveTex) {
  const desk = new THREE.Group();

  // Tabletop
  const top = createCartoonMesh(
    new THREE.BoxGeometry(1.75, 0.1, 0.95),
    0xf2cd8f,
    { outlineThickness: 0.03 }
  );
  top.position.y = 0.78;
  desk.add(top);

  // Side drawer pedestal
  const drawer = createCartoonMesh(
    new THREE.BoxGeometry(0.46, 0.74, 0.84),
    0x79b8b4,
    { outlineThickness: 0.03 }
  );
  drawer.position.set(0.58, 0.37, 0);
  desk.add(drawer);

  // Left desk leg panel
  const leg = createCartoonMesh(
    new THREE.BoxGeometry(0.12, 0.74, 0.84),
    0xe5b872,
    { outlineThickness: 0.025 }
  );
  leg.position.set(-0.76, 0.37, 0);
  desk.add(leg);

  // Compact monitor angled cleanly on the outer side of the desk so character face is 100% visible!
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(0.56, 0.83, -0.06);
  monitorGroup.rotation.y = -0.52;

  const stand = createCartoonMesh(
    new THREE.BoxGeometry(0.12, 0.14, 0.1),
    0xc4ccd6,
    { outlineThickness: 0.018 }
  );
  stand.position.set(0, 0.07, 0);
  monitorGroup.add(stand);

  const monitor = createCartoonMesh(
    new THREE.BoxGeometry(0.62, 0.42, 0.07),
    0xdce4ee,
    { outlineThickness: 0.024 }
  );
  monitor.position.set(0, 0.32, 0);
  monitorGroup.add(monitor);

  const screenMat = new THREE.MeshBasicMaterial({ map: screenWorkTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), screenMat);
  screen.position.set(0, 0.32, 0.042);
  monitorGroup.add(screen);
  desk.add(monitorGroup);

  // Keyboard right in front of character's hands
  const kb = createCartoonMesh(
    new THREE.BoxGeometry(0.54, 0.04, 0.22),
    0xeef3f8,
    { outlineThickness: 0.018 }
  );
  kb.position.set(-0.08, 0.85, 0.12);
  desk.add(kb);

  // Coffee mug
  const mug = createCartoonMesh(
    new THREE.CylinderGeometry(0.08, 0.075, 0.14, 10),
    0xffffff,
    { outlineScale: 1.15 }
  );
  mug.position.set(-0.56, 0.9, 0.18);
  desk.add(mug);

  // Plant
  const plant = createPlant(0.75);
  plant.position.set(-0.62, 0.83, -0.2);
  desk.add(plant);

  // Neat stack of office papers
  const papers = createCartoonMesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.22),
    0xfffcf5,
    { outlineThickness: 0.018 }
  );
  papers.position.set(0.32, 0.88, 0.22);
  desk.add(papers);

  const setScreenMode = (mode) => {
    screenMat.map = mode === 'love' ? screenLoveTex : screenWorkTex;
    screenMat.needsUpdate = true;
  };

  return { group: desk, monitorGroup, setScreenMode };
}

/**
 * Builds the entire cozy 3D isometric cartoon office scene + lights + dynamic effects manager.
 */
export function buildOfficeScene(scene) {
  const office = new THREE.Group();
  scene.add(office);

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0xd4c3b3, 0.9);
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

  // Warm desk/office romantic lamp for Level 3 evening glow
  const warmLamp = new THREE.PointLight(0xffb56b, 0, 10);
  warmLamp.position.set(0.5, 2.4, 0.4);
  scene.add(warmLamp);

  // Floor diorama base
  const floorMat = createToonMaterial(0xe9c496);
  const floor = createCartoonMesh(
    new THREE.BoxGeometry(8.2, 0.34, 6.8),
    0xe9c496,
    { material: floorMat, outlineThickness: 0.05, castShadow: false, receiveShadow: true }
  );
  floor.position.set(0, -0.17, 0);
  office.add(floor);

  // Cozy rug near doorway
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.03, 1.05),
    new THREE.MeshToonMaterial({ map: createRugTexture() })
  );
  rug.position.set(-2.5, 0.016, -0.6);
  rug.receiveShadow = true;
  office.add(rug);

  // Back & Left cutaway walls
  const wallMat = createToonMaterial(0xfff3de);
  const wallBack = createCartoonMesh(
    new THREE.BoxGeometry(8.2, 3.6, 0.24),
    0xfff3de,
    { material: wallMat, outlineThickness: 0.04, castShadow: false }
  );
  wallBack.position.set(0, 1.8, -3.3);
  office.add(wallBack);

  // Left wall split around the doorway so coworker physically walks THROUGH the door!
  const leftWallFront = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 3.6, 2.7),
    0xfff3de,
    { material: wallMat, outlineThickness: 0.04, castShadow: false }
  );
  leftWallFront.position.set(-4.0, 1.8, 2.05);
  office.add(leftWallFront);

  const leftWallBack = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 3.6, 2.3),
    0xfff3de,
    { material: wallMat, outlineThickness: 0.04, castShadow: false }
  );
  leftWallBack.position.set(-4.0, 1.8, -2.25);
  office.add(leftWallBack);

  const leftWallHeader = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 1.1, 1.8),
    0xfff3de,
    { material: wallMat, outlineThickness: 0.04, castShadow: false }
  );
  leftWallHeader.position.set(-4.0, 3.05, -0.2);
  office.add(leftWallHeader);

  // Wooden Door Frame
  const frameTop = createCartoonMesh(
    new THREE.BoxGeometry(0.32, 0.16, 1.85),
    0xc98b55,
    { outlineThickness: 0.025 }
  );
  frameTop.position.set(-3.98, 2.52, -0.2);
  office.add(frameTop);

  // Hinged Wooden Office Door (pivots cleanly at back jamb z = -1.04!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-3.95, 0, -1.04);
  office.add(doorPivot);

  const doorSlab = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 2.46, 1.66),
    0xd3945d,
    { outlineThickness: 0.03 }
  );
  doorSlab.position.set(0, 1.23, 0.83);
  doorPivot.add(doorSlab);

  // Cute glass window inside the door
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.72, 0.76),
    new THREE.MeshBasicMaterial({ color: 0xd8f3ff })
  );
  doorGlass.position.set(0, 1.72, 0.83);
  doorPivot.add(doorGlass);

  // Gold doorknob (rattles when coworker is about to enter!)
  const knob = createCartoonMesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    0xffcf48,
    { outlineScale: 1.18 }
  );
  knob.position.set(0.12, 1.14, 1.44);
  doorPivot.add(knob);

  // Water Cooler near door
  const cooler = new THREE.Group();
  cooler.position.set(-3.45, 0, 1.65);
  const coolerBody = createCartoonMesh(
    new THREE.BoxGeometry(0.68, 1.18, 0.68),
    0xf4f8fc,
    { outlineThickness: 0.028 }
  );
  coolerBody.position.y = 0.59;
  cooler.add(coolerBody);
  const jug = createCartoonMesh(
    new THREE.CylinderGeometry(0.27, 0.27, 0.68, 14),
    0x8ad8ff,
    { outlineScale: 1.07 }
  );
  jug.position.y = 1.52;
  cooler.add(jug);
  office.add(cooler);

  // Wooden Window on Back Wall (also used in Level 3 for hallway peeker!)
  const windowGroup = new THREE.Group();
  windowGroup.position.set(1.85, 2.15, -3.14);
  const winFrame = createCartoonMesh(
    new THREE.BoxGeometry(1.85, 1.45, 0.16),
    0xc98b55,
    { outlineThickness: 0.028 }
  );
  windowGroup.add(winFrame);

  const winSkyMat = new THREE.MeshBasicMaterial({
    map: createWindowSkyTexture('#b7e8ff', false),
  });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.16), winSkyMat);
  winPane.position.z = 0.09;
  windowGroup.add(winPane);

  // Window crossbars
  const barV = createCartoonMesh(new THREE.BoxGeometry(0.08, 1.24, 0.12), 0xc98b55, {
    outlineThickness: 0.015,
  });
  barV.position.z = 0.07;
  const barH = createCartoonMesh(new THREE.BoxGeometry(1.62, 0.08, 0.12), 0xc98b55, {
    outlineThickness: 0.015,
  });
  barH.position.z = 0.07;
  windowGroup.add(barV, barH);
  office.add(windowGroup);

  // Corkboard on back wall
  const cork = createCartoonMesh(
    new THREE.BoxGeometry(1.25, 0.88, 0.08),
    0xd79f68,
    { outlineThickness: 0.024 }
  );
  cork.position.set(-0.95, 2.25, -3.14);
  office.add(cork);
  [
    [-1.25, 2.4, 0xfff394],
    [-0.88, 2.18, 0xffb3c6],
    [-0.62, 2.36, 0xb8f2e6],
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
  const cornerPlant = createPlant(1.2);
  cornerPlant.position.set(-2.9, 1.52, -2.55);
  office.add(cornerPlant);

  // Wall Clock
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0.35, 2.65, -3.14);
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

  // Teal Cubicle Partition framing the cozy workspace behind Boss & Sweetheart
  const partitionBack = createCartoonMesh(
    new THREE.BoxGeometry(4.4, 1.25, 0.14),
    0x7ec5c0,
    { outlineThickness: 0.03 }
  );
  partitionBack.position.set(0.65, 0.62, -1.78);
  office.add(partitionBack);

  const partitionMid = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 1.18, 1.35),
    0x7ec5c0,
    { outlineThickness: 0.03 }
  );
  partitionMid.position.set(0.65, 0.59, -1.12);
  office.add(partitionMid);

  // Cute sticky notes on teal partition
  [
    [-0.1, 0.92, -1.68, 0xfff394],
    [0.25, 0.82, -1.68, 0xffb3c6],
    [1.15, 0.92, -1.68, 0xb8f2e6],
    [1.5, 0.84, -1.68, 0xffb3c6],
  ].forEach(([x, y, z, col]) => {
    const n = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.03),
      new THREE.MeshBasicMaterial({ color: col })
    );
    n.position.set(x, y, z);
    office.add(n);
  });

  // Two Office Desks angled cleanly so Boss & Sweetheart always face forward toward player!
  const workTex = createMonitorScreenTexture('work');
  const loveTex = createMonitorScreenTexture('love');

  const bossDesk = createDeskUnit(workTex, loveTex);
  bossDesk.group.position.set(-0.78, 0, -0.22);
  bossDesk.group.rotation.y = Math.PI + 0.15;
  // Boss's monitor sits on his far left edge (world left), angled nicely toward Boss
  bossDesk.monitorGroup.position.set(0.62, 0.83, 0.02);
  bossDesk.monitorGroup.rotation.y = -0.68;
  office.add(bossDesk.group);

  const girlDesk = createDeskUnit(workTex, loveTex);
  girlDesk.group.position.set(2.08, 0, -0.22);
  girlDesk.group.rotation.y = Math.PI - 0.15;
  // Sweetheart's monitor sits on her far right edge (world right), angled nicely toward her
  girlDesk.monitorGroup.position.set(-0.62, 0.83, 0.02);
  girlDesk.monitorGroup.rotation.y = 0.68;
  office.add(girlDesk.group);

  // === 3D PARTICLE & SPECIAL EFFECTS MANAGER ===
  const particles = [];
  const particleGroup = new THREE.Group();
  scene.add(particleGroup);

  // Flying paper airplane prop (Lv.1)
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

  const applyTheme = (theme) => {
    scene.background = new THREE.Color(theme.sky);
    hemiLight.color.setHex(theme.ambient);
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity;
    wallMat.color.setHex(theme.wallColor);
    floorMat.color.setHex(theme.floorColor);
    warmLamp.intensity = theme.nightLamp * 2.4;
    winSkyMat.map = createWindowSkyTexture(theme.windowSky, theme.nightLamp > 0.6);
    winSkyMat.needsUpdate = true;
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
    updateParticles,
    applyTheme,
  };
}
