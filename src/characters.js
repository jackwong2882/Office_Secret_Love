import * as THREE from 'three';
import {
  createCartoonMesh,
  createFaceToonMaterial,
  createFaceTexture,
  createEmotionBadgeTexture,
  OUTLINE_INK,
} from './toonFactory.js';

/**
 * Helper to create a 3D puffy cartoon heart mesh with outline.
 */
export function createHeart3D(color = 0xff5e8e, scale = 1, withOutline = true) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.25);
  shape.bezierCurveTo(0.32, 0.02, 0.36, 0.34, 0.16, 0.36);
  shape.bezierCurveTo(0.05, 0.37, 0.0, 0.28, 0, 0.22);
  shape.bezierCurveTo(0.0, 0.28, -0.05, 0.37, -0.16, 0.36);
  shape.bezierCurveTo(-0.36, 0.34, -0.32, 0.02, 0, -0.25);

  const extrudeSettings = {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.center();
  const mesh = createCartoonMesh(geo, color, {
    outline: withOutline,
    outlineScale: 1.12,
    castShadow: false,
  });
  mesh.scale.setScalar(scale);
  return mesh;
}

/**
 * Cute 3D paper airplane for Lv.1 secret love note!
 */
export function createPaperAirplane3D() {
  const group = new THREE.Group();
  const wingGeo = new THREE.ConeGeometry(0.22, 0.56, 3);
  wingGeo.rotateX(Math.PI / 2);
  wingGeo.scale(1.2, 0.35, 1.0);
  const plane = createCartoonMesh(wingGeo, 0xfff5f8, {
    outlineScale: 1.09,
    castShadow: false,
  });
  group.add(plane);

  const miniHeart = createHeart3D(0xff4d88, 0.28, false);
  miniHeart.position.set(0, 0.1, 0);
  group.add(miniHeart);
  return group;
}

/**
 * Cute 3D rose for Lv.3 kneel proposal!
 */
export function createRose3D() {
  const group = new THREE.Group();
  const stem = createCartoonMesh(
    new THREE.CylinderGeometry(0.024, 0.028, 0.52, 8),
    0x3fa34d,
    { outlineScale: 1.25 }
  );
  stem.position.y = 0.26;
  group.add(stem);

  const leaf = createCartoonMesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    0x4cc45c,
    { outlineScale: 1.18 }
  );
  leaf.scale.set(1.4, 0.45, 0.7);
  leaf.position.set(0.09, 0.25, 0);
  leaf.rotation.z = 0.5;
  group.add(leaf);

  const bud = createCartoonMesh(
    new THREE.DodecahedronGeometry(0.14, 0),
    0xff2a5f,
    { outlineScale: 1.15 }
  );
  bud.position.y = 0.56;
  group.add(bud);

  return group;
}

/**
 * Cute outlined rolling office chair with backrest set back cleanly to prevent torso clipping.
 */
export function createOfficeChair(seatColor = 0xe8898b) {
  const chair = new THREE.Group();
  const seatMat = createFaceToonMaterial ? null : null;
  const cushionMat = new THREE.MeshToonMaterial({ color: seatColor });

  // Cushion (lowered slightly so seated torso/legs sit cleanly above without clipping)
  const seat = createCartoonMesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16),
    seatColor,
    { material: cushionMat, outlineScale: 1.07 }
  );
  seat.position.y = 0.36;
  chair.add(seat);

  // Backrest moved back to z = -0.38 so front face clears 0.31-radius torso
  const back = createCartoonMesh(
    new THREE.BoxGeometry(0.54, 0.46, 0.11),
    seatColor,
    { material: cushionMat, outlineThickness: 0.03 }
  );
  back.position.set(0, 0.65, -0.38);
  chair.add(back);

  chair.setColor = (hex) => {
    cushionMat.color.setHex(hex);
  };

  // Stem
  const stem = createCartoonMesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10),
    0x656c78,
    { outlineScale: 1.18 }
  );
  stem.position.y = 0.19;
  chair.add(stem);

  // 5-star caster legs
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const leg = createCartoonMesh(
      new THREE.BoxGeometry(0.06, 0.05, 0.34),
      0x585f6b,
      { outlineThickness: 0.02 }
    );
    leg.position.set(Math.sin(angle) * 0.16, 0.095, Math.cos(angle) * 0.16);
    leg.rotation.y = angle;
    chair.add(leg);

    const wheel = createCartoonMesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      0x343840,
      { outlineScale: 1.18 }
    );
    wheel.position.set(Math.sin(angle) * 0.3, 0.05, Math.cos(angle) * 0.3);
    chair.add(wheel);
  }

  return chair;
}

/**
 * Core chibi character builder: short stature, big adorable head, bright HD face,
 * floating 3D emotion sticker sprite, stubby arms & legs, bold black outlines.
 */
function buildBaseChibi(role, config) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Dynamic HD face textures cache
  const faceCache = {};
  const expressions = ['work', 'love', 'fever', 'panic', 'caught', 'suspicious', 'shocked'];
  expressions.forEach((expr) => {
    faceCache[expr] = createFaceTexture(role, expr);
  });

  // HEAD GROUP (big cute chibi proportion ~50% of total height!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.14, 0);
  bodyPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.5, 24, 20);
  const headMat = createFaceToonMaterial(faceCache[config.initialExpression || 'work']);
  const headMesh = createCartoonMesh(headGeo, 0xffffff, {
    material: headMat,
    outlineScale: 1.065,
    receiveShadow: false,
  });
  // Align sphere texture center (u=0.5) toward +Z
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.scale.set(1.04, 0.96, 1.0);
  headGroup.add(headMesh);

  // Cute tiny ears
  const earGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const leftEar = createCartoonMesh(earGeo, config.skinColor, { outlineScale: 1.16 });
  leftEar.position.set(-0.48, -0.02, 0.0);
  const rightEar = createCartoonMesh(earGeo, config.skinColor, { outlineScale: 1.16 });
  rightEar.position.set(0.48, -0.02, 0.0);
  headGroup.add(leftEar, rightEar);

  // Floating 3D Emotion Sticker Sprite above head
  const emotionMat = new THREE.SpriteMaterial({
    map: createEmotionBadgeTexture('💖'),
    transparent: true,
    depthTest: false,
  });
  const emotionSprite = new THREE.Sprite(emotionMat);
  emotionSprite.position.set(0, 1.94, 0);
  emotionSprite.scale.set(0.62, 0.62, 1);
  emotionSprite.visible = false;
  emotionSprite.renderOrder = 10;
  root.add(emotionSprite);

  let currentEmotion = null;
  const setEmotionIcon = (emoji) => {
    if (currentEmotion === emoji) return;
    currentEmotion = emoji;
    if (!emoji) {
      emotionSprite.visible = false;
      return;
    }
    emotionMat.map = createEmotionBadgeTexture(emoji);
    emotionMat.needsUpdate = true;
    emotionSprite.visible = true;
  };

  // TORSO (compact stubby torso)
  const torsoGeo = new THREE.CylinderGeometry(0.25, 0.31, 0.48, 16);
  const torso = createCartoonMesh(torsoGeo, config.outfitColor, {
    outlineScale: 1.08,
  });
  torso.position.set(0, 0.54, 0);
  bodyPivot.add(torso);

  // White collar
  const collar = createCartoonMesh(
    new THREE.TorusGeometry(0.19, 0.045, 8, 16),
    0xffffff,
    { outlineScale: 1.15 }
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.74, 0.02);
  bodyPivot.add(collar);

  // STUBBY ARMS (short & cute)
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 0.68, 0);

    const sleeve = createCartoonMesh(
      new THREE.CapsuleGeometry(0.085, 0.16, 6, 10),
      config.sleeveColor || config.outfitColor,
      { outlineScale: 1.14 }
    );
    sleeve.position.set(0, -0.12, 0);
    pivot.add(sleeve);

    const hand = createCartoonMesh(
      new THREE.SphereGeometry(0.082, 10, 10),
      config.skinColor,
      { outlineScale: 1.16 }
    );
    hand.position.set(0, -0.25, 0);
    pivot.add(hand);

    bodyPivot.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // STUBBY LEGS (short & adorable!)
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.32, 0);

    const leg = createCartoonMesh(
      new THREE.CapsuleGeometry(0.085, 0.14, 6, 10),
      config.pantsColor,
      { outlineScale: 1.14 }
    );
    leg.position.set(0, -0.12, 0);
    pivot.add(leg);

    const shoe = createCartoonMesh(
      new THREE.SphereGeometry(0.095, 10, 10),
      config.shoeColor,
      { outlineScale: 1.15 }
    );
    shoe.scale.set(0.95, 0.72, 1.32);
    shoe.position.set(0, -0.25, 0.04);
    pivot.add(shoe);

    bodyPivot.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  let currentExpr = config.initialExpression || 'work';
  const setExpression = (expr) => {
    if (currentExpr === expr) return;
    if (faceCache[expr]) {
      headMat.map = faceCache[expr];
      headMat.needsUpdate = true;
      currentExpr = expr;
    }
  };

  return {
    root,
    bodyPivot,
    headGroup,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    emotionSprite,
    setExpression,
    setEmotionIcon,
  };
}

/**
 * Build the Chibi Boss (黃仁勳 Jensen Huang 風格): swept-back silver-white hair,
 * sleek rectangular gunmetal glasses, iconic black leather moto jacket with lapels,
 * silver zipper & subtle NVIDIA-green GPU pin!
 */
export function createBossCharacter() {
  const char = buildBaseChibi('boss', {
    skinColor: 0xffe2cc,
    outfitColor: 0x18191d, // Iconic black leather moto jacket
    sleeveColor: 0x18191d,
    pantsColor: 0x1e293b,
    shoeColor: 0x18181b,
    initialExpression: 'work',
  });

  // Swept-back silver-white hair (less babyish, more Jensen Huang!)
  const hairColor = 0xdbe2ea;
  const hairBack = createCartoonMesh(
    new THREE.SphereGeometry(0.535, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairColor,
    { outlineScale: 1.06 }
  );
  hairBack.position.set(0, 0.08, -0.06);
  hairBack.rotation.x = -0.32;
  char.headGroup.add(hairBack);

  // Swept-back top crest (clean forehead, mature executive silhouette)
  const hairTop = createCartoonMesh(new THREE.SphereGeometry(0.38, 14, 10), hairColor, {
    outlineScale: 1.07,
  });
  hairTop.scale.set(1.18, 0.52, 1.05);
  hairTop.position.set(0, 0.44, 0.06);
  hairTop.rotation.x = -0.25;
  char.headGroup.add(hairTop);

  // Silver side temples
  [-1, 1].forEach((side) => {
    const temple = createCartoonMesh(new THREE.BoxGeometry(0.09, 0.24, 0.22), hairColor, {
      outlineThickness: 0.015,
    });
    temple.position.set(side * 0.46, 0.14, 0.06);
    char.headGroup.add(temple);
  });

  // Signature sleek rectangular gunmetal glasses (NOT round!)
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, -0.01, 0.495);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x27303f });
  const lensMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.08,
  });
  [-0.175, 0.175].forEach((x) => {
    const fw = 0.27;
    const fh = 0.21;
    const ft = 0.022;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(fw, ft, ft), rimMat);
    topBar.position.set(x, fh / 2, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(fw, ft * 0.85, ft), rimMat);
    botBar.position.set(x, -fh / 2, 0);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(ft, fh, ft), rimMat);
    leftBar.position.set(x - fw / 2, 0, 0);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(ft, fh, ft), rimMat);
    rightBar.position.set(x + fw / 2, 0, 0);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.02, fh - 0.02), lensMat);
    lens.position.set(x, 0, -0.004);
    glassesGroup.add(topBar, botBar, leftBar, rightBar, lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.022), rimMat);
  bridge.position.set(0, 0.04, 0);
  glassesGroup.add(bridge);
  char.headGroup.add(glassesGroup);

  // Iconic Leather Moto Jacket: dark inner tee, silver center zipper, collar lapels & green GPU pin!
  const innerTee = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.36, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x2a2d35 })
  );
  innerTee.position.set(0, 0.54, 0.28);
  char.bodyPivot.add(innerTee);

  const zipper = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.34, 0.045),
    new THREE.MeshBasicMaterial({ color: 0xd1d5db })
  );
  zipper.position.set(0, 0.52, 0.29);
  char.bodyPivot.add(zipper);

  // Leather jacket collar lapels
  [-1, 1].forEach((side) => {
    const lapel = createCartoonMesh(
      new THREE.BoxGeometry(0.11, 0.2, 0.05),
      0x22252c,
      { outlineThickness: 0.012 }
    );
    lapel.position.set(side * 0.13, 0.66, 0.26);
    lapel.rotation.z = side * -0.28;
    char.bodyPivot.add(lapel);
  });

  // Subtle NVIDIA-green GPU pin on jacket chest
  const gpuPin = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.06, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x76b900 })
  );
  gpuPin.position.set(0.16, 0.56, 0.3);
  char.bodyPivot.add(gpuPin);

  // Moto leather jacket padded shoulder ridges & silver chest pocket zips
  const silverZipMat = new THREE.MeshBasicMaterial({ color: 0xd1d5db });
  [-1, 1].forEach((side) => {
    const shoulderPad = createCartoonMesh(
      new THREE.BoxGeometry(0.14, 0.08, 0.16),
      0x22252c,
      { outlineThickness: 0.012 }
    );
    shoulderPad.position.set(side * 0.25, 0.74, 0);
    shoulderPad.rotation.z = side * -0.18;
    char.bodyPivot.add(shoulderPad);

    const pocketZip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.025), silverZipMat);
    pocketZip.position.set(side * 0.15, 0.44, 0.295);
    pocketZip.rotation.z = side * 0.15;
    char.bodyPivot.add(pocketZip);
  });

  // Executive dark smartwatch on left wrist
  const watch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.045, 10),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  watch.position.set(0, -0.2, 0);
  char.leftArm.add(watch);

  // Hidden Rose in right hand (appears in Lv.3!)
  const rose = createRose3D();
  rose.position.set(0.02, -0.24, 0.12);
  rose.rotation.x = 0.65;
  rose.visible = false;
  char.rightArm.add(rose);
  char.rose = rose;

  return char;
}

/**
 * Hilarious collectible 3D Mini RTX GPU (Jensen Huang bonus pickup!)
 */
export function createMiniGpu3D() {
  const g = new THREE.Group();
  const body = createCartoonMesh(new THREE.BoxGeometry(0.56, 0.28, 0.12), 0x1e242c, {
    outlineThickness: 0.022,
    castShadow: false,
  });
  g.add(body);

  // Glowing NVIDIA-green LED bar along top edge
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.045, 0.135),
    new THREE.MeshBasicMaterial({ color: 0x76b900 })
  );
  led.position.set(0, 0.1, 0);
  g.add(led);

  // Twin cooling fans
  [-0.14, 0.14].forEach((fx) => {
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.132, 12),
      new THREE.MeshBasicMaterial({ color: 0x475569 })
    );
    fan.rotation.x = Math.PI / 2;
    fan.position.set(fx, -0.02, 0);
    g.add(fan);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.138, 10),
      new THREE.MeshBasicMaterial({ color: 0x76b900 })
    );
    hub.rotation.x = Math.PI / 2;
    hub.position.set(fx, -0.02, 0);
    g.add(hub);
  });

  return g;
}

/**
 * Build the Sweetheart Girl Coworker (小美): warm brown hair, twin pigtails, raised bangs, pink hairclips, pastel pink sweater!
 */
export function createGirlCharacter() {
  const char = buildBaseChibi('girl', {
    skinColor: 0xffe7d6,
    outfitColor: 0xffadc6,
    sleeveColor: 0xffadc6,
    pantsColor: 0xffe7d6, // cute legs under skirt
    shoeColor: 0x6f4a3c,
    initialExpression: 'work',
  });

  // Cute brown skirt over lower torso
  const skirt = createCartoonMesh(
    new THREE.CylinderGeometry(0.24, 0.36, 0.24, 16),
    0x7c5a4b,
    { outlineScale: 1.07 }
  );
  skirt.position.set(0, 0.34, 0);
  char.bodyPivot.add(skirt);

  // Hair cap
  const hairColor = 0x7b533e;
  const hairCap = createCartoonMesh(
    new THREE.SphereGeometry(0.54, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairColor,
    { outlineScale: 1.06 }
  );
  hairCap.position.set(0, 0.06, -0.05);
  hairCap.rotation.x = -0.24;
  char.headGroup.add(hairCap);

  // Soft raised front bangs so sparkling eyes are 100% unobstructed!
  [-0.22, 0, 0.22].forEach((x, idx) => {
    const bang = createCartoonMesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      hairColor,
      { outlineScale: 1.09 }
    );
    bang.scale.set(1.05, 0.58, 0.66);
    bang.position.set(x, 0.39 + (idx === 1 ? 0.03 : 0), 0.32);
    char.headGroup.add(bang);
  });

  // Adorable Twin Low Pigtails (雙馬尾!)
  const pigtails = [];
  [-1, 1].forEach((side) => {
    const pigPivot = new THREE.Group();
    pigPivot.position.set(side * 0.5, -0.08, -0.12);

    const tail = createCartoonMesh(
      new THREE.ConeGeometry(0.17, 0.44, 12),
      hairColor,
      { outlineScale: 1.1 }
    );
    tail.position.set(side * 0.1, -0.12, 0);
    tail.rotation.z = side * 0.58;
    pigPivot.add(tail);

    const tie = createCartoonMesh(
      new THREE.TorusGeometry(0.08, 0.03, 8, 12),
      0xff5c8a,
      { outlineScale: 1.2 }
    );
    tie.rotation.y = Math.PI / 2;
    pigPivot.add(tie);

    char.headGroup.add(pigPivot);
    pigtails.push(pigPivot);
  });
  char.pigtails = pigtails;

  // Two cute pink hairclips neatly above forehead
  [0, 0.07].forEach((dy) => {
    const clip = createCartoonMesh(
      new THREE.BoxGeometry(0.15, 0.04, 0.042),
      0xff759e,
      { outlineThickness: 0.015 }
    );
    clip.position.set(-0.34, 0.3 - dy, 0.35);
    clip.rotation.z = -0.35;
    clip.rotation.y = -0.55;
    char.headGroup.add(clip);
  });

  return char;
}

/**
 * Coworker 1: Goofy Coffee Guy (阿明) carrying mug & papers!
 */
export function createCoffeeCoworker() {
  const char = buildBaseChibi('coffee', {
    skinColor: 0xf8d8be,
    outfitColor: 0xe6d4b8,
    sleeveColor: 0xe6d4b8,
    pantsColor: 0x6c655c,
    shoeColor: 0x4c3a32,
    initialExpression: 'work',
  });

  const hairColor = 0x5c463b;
  const hair = createCartoonMesh(
    new THREE.SphereGeometry(0.54, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairColor,
    { outlineScale: 1.06 }
  );
  hair.position.set(0, 0.07, -0.05);
  hair.rotation.x = -0.22;
  char.headGroup.add(hair);

  // Messy goofy spikes
  [
    [-0.25, 0.45, 0.18, 0.4],
    [0.02, 0.53, 0.12, -0.1],
    [0.28, 0.43, 0.18, -0.45],
    [-0.4, 0.33, 0.04, 0.7],
  ].forEach(([x, y, z, rz]) => {
    const spike = createCartoonMesh(new THREE.ConeGeometry(0.13, 0.32, 8), hairColor, {
      outlineScale: 1.12,
    });
    spike.position.set(x, y, z);
    spike.rotation.z = rz;
    char.headGroup.add(spike);
  });

  // Brown tie
  const tie = createCartoonMesh(new THREE.ConeGeometry(0.05, 0.24, 4), 0x7b5c43, {
    outlineScale: 1.2,
  });
  tie.rotation.x = Math.PI;
  tie.scale.set(1, 1, 0.45);
  tie.position.set(0, 0.58, 0.28);
  char.bodyPivot.add(tie);

  // Coffee mug in right hand
  const mug = createCartoonMesh(
    new THREE.CylinderGeometry(0.095, 0.085, 0.17, 12),
    0xffffff,
    { outlineScale: 1.14 }
  );
  mug.position.set(0, -0.25, 0.14);
  const coffeeTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.08, 12),
    new THREE.MeshBasicMaterial({ color: 0x5c3621 })
  );
  coffeeTop.rotation.x = -Math.PI / 2;
  coffeeTop.position.y = 0.086;
  mug.add(coffeeTop);
  char.rightArm.add(mug);

  // Stack of papers in left hand
  const paper = createCartoonMesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.04),
    0xfffdf9,
    { outlineThickness: 0.018 }
  );
  paper.position.set(0, -0.22, 0.15);
  paper.rotation.x = -0.35;
  char.leftArm.add(paper);

  return char;
}

/**
 * Coworker 2: Gossip Patrol Colleague (美玲) with mint cardigan & yellow headband!
 */
export function createGossipCoworker() {
  const char = buildBaseChibi('gossip', {
    skinColor: 0xffdfc8,
    outfitColor: 0x6ec9a7,
    sleeveColor: 0x6ec9a7,
    pantsColor: 0x4b5563,
    shoeColor: 0x3b353c,
    initialExpression: 'suspicious',
  });

  // Neat bob hair
  const hairColor = 0x3e3242;
  const hair = createCartoonMesh(
    new THREE.SphereGeometry(0.55, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairColor,
    { outlineScale: 1.06 }
  );
  hair.position.set(0, 0.05, -0.05);
  hair.rotation.x = -0.22;
  char.headGroup.add(hair);

  // Bright yellow headband
  const band = createCartoonMesh(
    new THREE.TorusGeometry(0.52, 0.048, 8, 22, Math.PI),
    0xffca3a,
    { outlineScale: 1.12 }
  );
  band.position.set(0, 0.1, 0.06);
  band.rotation.x = -0.3;
  char.headGroup.add(band);

  // Cat-eye glasses (wide & crisp so her squinting eyes read clearly!)
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xd9386a });
  [-0.175, 0.175].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 20), rimMat);
    rim.position.set(x, -0.01, 0.495);
    char.headGroup.add(rim);
  });

  // Clipboard in right hand
  const board = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 0.32, 0.04),
    0xc9884f,
    { outlineThickness: 0.018 }
  );
  board.position.set(0, -0.22, 0.16);
  board.rotation.x = -0.4;
  char.rightArm.add(board);

  return char;
}

/**
 * Coworker 3: Friendly Janitor Uncle (清潔阿伯) with blue overalls, cap & broom!
 */
export function createJanitorCoworker() {
  const char = buildBaseChibi('janitor', {
    skinColor: 0xf4ceae,
    outfitColor: 0x3b82f6,
    sleeveColor: 0xfef3c7,
    pantsColor: 0x2563eb,
    shoeColor: 0x4b382f,
    initialExpression: 'work',
  });

  // Silver hair ring around sides & back
  const hairColor = 0x9ca3af;
  const sideHair = createCartoonMesh(
    new THREE.SphereGeometry(0.535, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairColor,
    { outlineScale: 1.06 }
  );
  sideHair.position.set(0, 0.06, -0.05);
  sideHair.rotation.x = -0.22;
  char.headGroup.add(sideHair);

  // Cute light-blue janitor cap + front visor
  const capDome = createCartoonMesh(
    new THREE.SphereGeometry(0.55, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
    0x60a5fa,
    { outlineScale: 1.06 }
  );
  capDome.position.set(0, 0.14, 0);
  char.headGroup.add(capDome);

  const visor = createCartoonMesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.05, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
    0x2563eb,
    { outlineThickness: 0.015 }
  );
  visor.position.set(0, 0.32, 0.38);
  visor.rotation.x = 0.25;
  char.headGroup.add(visor);

  // Overalls pocket detail on chest
  const pocket = createCartoonMesh(
    new THREE.BoxGeometry(0.24, 0.18, 0.05),
    0x1d4ed8,
    { outlineThickness: 0.015 }
  );
  pocket.position.set(0, 0.52, 0.28);
  char.bodyPivot.add(pocket);

  // Broom held in right hand
  const broom = new THREE.Group();
  const handle = createCartoonMesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.15, 8),
    0xc98a4b,
    { outlineScale: 1.18 }
  );
  handle.position.y = 0.2;
  broom.add(handle);

  const bristles = createCartoonMesh(
    new THREE.ConeGeometry(0.18, 0.34, 10),
    0xfbbf24,
    { outlineScale: 1.1 }
  );
  bristles.position.y = -0.4;
  broom.add(bristles);

  broom.position.set(0.06, -0.18, 0.14);
  broom.rotation.x = 0.28;
  char.rightArm.add(broom);

  return char;
}

/**
 * Coworker 4: Director (總經理) with dark navy suit, gold tie, silver side hair tufts, thick silver glasses & clipboard!
 */
export function createDirectorCoworker() {
  const char = buildBaseChibi('director', {
    skinColor: 0xfbdac0,
    outfitColor: 0x1e293b,
    sleeveColor: 0x1e293b,
    pantsColor: 0x0f172a,
    shoeColor: 0x1e1b18,
    initialExpression: 'suspicious',
  });

  // Silver side hair tufts (cute bald crown!)
  const silver = 0xe2e8f0;
  [-1, 1].forEach((side) => {
    const tuft = createCartoonMesh(new THREE.SphereGeometry(0.16, 12, 10), silver, {
      outlineScale: 1.1,
    });
    tuft.scale.set(0.7, 1.1, 1.3);
    tuft.position.set(side * 0.45, 0.08, -0.05);
    char.headGroup.add(tuft);
  });

  const backTuft = createCartoonMesh(new THREE.SphereGeometry(0.32, 14, 10), silver, {
    outlineScale: 1.07,
  });
  backTuft.scale.set(1.2, 0.7, 0.65);
  backTuft.position.set(0, 0.02, -0.35);
  char.headGroup.add(backTuft);

  // Thick silver rim executive glasses
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  [-0.175, 0.175].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 22), rimMat);
    rim.position.set(x, -0.01, 0.495);
    char.headGroup.add(rim);
  });

  // Golden Tie!
  const tie = createCartoonMesh(new THREE.ConeGeometry(0.065, 0.28, 4), 0xf59e0b, {
    outlineScale: 1.18,
  });
  tie.rotation.x = Math.PI;
  tie.scale.set(1, 1, 0.45);
  tie.position.set(0, 0.58, 0.28);
  char.bodyPivot.add(tie);

  // Executive Clipboard in right hand
  const board = createCartoonMesh(
    new THREE.BoxGeometry(0.26, 0.34, 0.04),
    0x7c2d12,
    { outlineThickness: 0.018 }
  );
  board.position.set(0, -0.22, 0.16);
  board.rotation.x = -0.38;
  char.rightArm.add(board);

  return char;
}
