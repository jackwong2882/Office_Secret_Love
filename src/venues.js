import * as THREE from 'three';
import { createCartoonMesh, createToonMaterial, OUTLINE_INK } from './toonFactory.js';

// === SHARED PROCEDURAL TEXTURE HELPERS ===
const texCache = new Map();

function makeCanvasTex(key, w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  texCache.set(key, tex);
  return tex;
}

function createMonitorTex(mode = 'work') {
  return makeCanvasTex(`mon_${mode}`, 128, 96, (ctx) => {
    if (mode === 'work') {
      ctx.fillStyle = '#eaf6ff';
      ctx.fillRect(0, 0, 128, 96);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, 0, 128, 16);
      const colors = ['#ff8fa3', '#ffd166', '#6ec9a7', '#6da8ff'];
      colors.forEach((col, i) => {
        ctx.fillStyle = col;
        const h = 22 + ((i * 17) % 34);
        ctx.fillRect(14 + i * 16, 78 - h, 11, h);
      });
      ctx.fillStyle = '#9bb5c7';
      for (let i = 0; i < 4; i++) ctx.fillRect(84, 28 + i * 12, 32, 6);
    } else {
      ctx.fillStyle = '#ffe6f0';
      ctx.fillRect(0, 0, 128, 96);
      ctx.fillStyle = '#ff4d88';
      ctx.beginPath();
      ctx.moveTo(64, 72);
      ctx.bezierCurveTo(22, 46, 30, 14, 64, 34);
      ctx.bezierCurveTo(98, 14, 106, 46, 64, 72);
      ctx.fill();
    }
  });
}

function createFloorTex(kind) {
  return makeCanvasTex(`floor_${kind}`, 256, 256, (ctx) => {
    if (kind === 'oak') {
      ctx.fillStyle = '#e8c28e';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d3a66c';
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const y = i * 28;
        const jx = ((i * 73) % 190) + 24;
        ctx.beginPath();
        ctx.moveTo(jx, y);
        ctx.lineTo(jx, y + 28);
        ctx.stroke();
      }
    } else if (kind === 'cafe_tile') {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#fff2dc' : '#c97b53';
          ctx.fillRect(x * 32, y * 32, 32, 32);
        }
      }
    } else if (kind === 'birch') {
      ctx.fillStyle = '#f4e3c8';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#dfc39a';
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
    } else if (kind === 'deck') {
      ctx.fillStyle = '#c98e5b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#8b5a34';
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#7c4d29';
      for (let y = 12; y < 256; y += 24) {
        for (let x = 32; x < 256; x += 64) {
          ctx.beginPath();
          ctx.arc(x, y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (kind === 'pantry') {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#e2e8f0' : '#475569';
          ctx.fillRect(x * 32, y * 32, 32, 32);
        }
      }
    } else if (kind === 'marble') {
      ctx.fillStyle = '#faf3e6';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#dfc596';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(212,168,83,0.45)';
      ctx.lineWidth = 2;
      [[14, 22, 60, 56], [82, 92, 128, 120], [148, 28, 228, 64], [164, 152, 240, 218]].forEach(
        ([x1, y1, x2, y2]) => {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 18, x2, y2);
          ctx.stroke();
        }
      );
    } else if (kind === 'gpu_grid') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 256; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 256);
        ctx.moveTo(0, i);
        ctx.lineTo(256, i);
        ctx.stroke();
      }
      // Glowing NVIDIA-green circuit lines
      ctx.strokeStyle = '#76b900';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, 192, 192);
      ctx.fillStyle = 'rgba(118, 185, 0, 0.25)';
      ctx.fillRect(96, 96, 64, 64);
    } else if (kind === 'tatami') {
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 2; x++) {
          const px = x * 128;
          const py = y * 64;
          ctx.fillStyle = (x + y) % 2 === 0 ? '#cfe2a9' : '#c2d79a';
          ctx.fillRect(px, py, 128, 64);
          ctx.strokeStyle = 'rgba(130,152,85,0.32)';
          ctx.lineWidth = 1;
          for (let l = 4; l < 64; l += 6) {
            ctx.beginPath();
            ctx.moveTo(px, py + l);
            ctx.lineTo(px + 128, py + l);
            ctx.stroke();
          }
          ctx.fillStyle = '#476a3c';
          ctx.fillRect(px, py, 128, 6);
          ctx.fillRect(px, py + 58, 128, 6);
          ctx.strokeStyle = '#36522e';
          ctx.lineWidth = 2;
          ctx.strokeRect(px, py, 128, 64);
        }
      }
    } else if (kind === 'chalet') {
      ctx.fillStyle = '#b97a49';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#8b542b';
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
    } else if (kind === 'disco') {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, 256, 256);
      const tileCols = ['#312e81', '#1e1b4b', '#3b0764', '#1e293b'];
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = tileCols[(x + y) % tileCols.length];
          ctx.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
        }
      }
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, 224, 224);
    }
  });
}

function createWallTex(kind) {
  return makeCanvasTex(`wall_${kind}`, 256, 256, (ctx) => {
    if (kind === 'classic') {
      ctx.fillStyle = '#fff4df';
      ctx.fillRect(0, 0, 256, 232);
      ctx.fillStyle = 'rgba(244, 212, 168, 0.35)';
      for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 14, 232);
      ctx.fillStyle = '#e5c69d';
      ctx.fillRect(0, 232, 256, 24);
    } else if (kind === 'brick_cafe') {
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(0, 0, 256, 155);
      ctx.fillStyle = '#c46343';
      ctx.fillRect(0, 155, 256, 101);
      ctx.strokeStyle = '#f2d9bf';
      ctx.lineWidth = 2;
      for (let row = 0; row < 6; row++) {
        const by = 155 + row * 18;
        ctx.beginPath();
        ctx.moveTo(0, by);
        ctx.lineTo(256, by);
        ctx.stroke();
        const off = (row % 2) * 20;
        for (let bx = off; bx < 256; bx += 40) {
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx, by + 18);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#7c4324';
      ctx.fillRect(0, 149, 256, 8);
    } else if (kind === 'boardroom') {
      ctx.fillStyle = '#eef7f1';
      ctx.fillRect(0, 0, 256, 180);
      ctx.fillStyle = 'rgba(116, 168, 134, 0.16)';
      for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 12, 180);
      ctx.fillStyle = '#e6cda6';
      ctx.fillRect(0, 180, 256, 76);
      ctx.fillStyle = '#b99362';
      ctx.fillRect(0, 174, 256, 7);
    } else if (kind === 'pantry') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      for (let x = 0; x < 256; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 182, 256, 74);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 178, 256, 6);
    } else if (kind === 'lobby_navy') {
      ctx.fillStyle = '#253257';
      ctx.fillRect(0, 0, 256, 172);
      ctx.fillStyle = '#e6b84c';
      ctx.fillRect(0, 166, 256, 9);
      ctx.fillStyle = '#5e2c1a';
      ctx.fillRect(0, 175, 256, 81);
      ctx.strokeStyle = '#8b462a';
      ctx.lineWidth = 3;
      for (let x = 12; x < 256; x += 64) ctx.strokeRect(x, 185, 42, 60);
    } else if (kind === 'gpu_wall') {
      ctx.fillStyle = '#141c2b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#273549';
      ctx.lineWidth = 2;
      for (let x = 0; x < 256; x += 64) ctx.strokeRect(x, 0, 64, 176);
      ctx.fillStyle = '#76b900';
      ctx.fillRect(0, 174, 256, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 180, 256, 76);
    } else if (kind === 'sakura_wall') {
      ctx.fillStyle = '#fff0f5';
      ctx.fillRect(0, 0, 256, 180);
      ctx.fillStyle = '#ff9ec7';
      [[34, 48], [98, 80], [160, 44], [218, 92], [68, 134]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.ellipse(px, py, 7, 4, 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#e2c092';
      ctx.fillRect(0, 180, 256, 76);
      ctx.fillStyle = '#8c5a35';
      ctx.fillRect(0, 174, 256, 8);
    } else if (kind === 'log_cabin') {
      for (let y = 0; y < 256; y += 26) {
        ctx.fillStyle = y % 52 === 0 ? '#a86b3d' : '#965c32';
        ctx.fillRect(0, y, 256, 26);
        ctx.fillStyle = '#6f4020';
        ctx.fillRect(0, y + 23, 256, 3);
      }
    }
  });
}

function createSignTex(key, bg, border, line1, line2 = '', textCol = '#fde047', subCol = '#ffffff') {
  return makeCanvasTex(key, 256, 128, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = textCol;
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(line1, 128, line2 ? 46 : 64);
    if (line2) {
      ctx.fillStyle = subCol;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(line2, 128, 92);
    }
  });
}

function alignWallUVs(geo, cx, cy, cz, isSideWall) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wy = cy + pos.getY(i);
    const wz = cz + pos.getZ(i);
    const u = isSideWall ? (wz + 3.4) * 0.28 : (wx + 4.1) * 0.28;
    const v = Math.max(0, Math.min(1, wy / 3.6));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function addWallSeg(parent, w, h, d, cx, cy, cz, mat, isSideWall = false) {
  const geo = new THREE.BoxGeometry(w, h, d);
  alignWallUVs(geo, cx, cy, cz, isSideWall);
  const mesh = createCartoonMesh(geo, 0xffffff, { material: mat, outlineThickness: 0.032 });
  mesh.position.set(cx, cy, cz);
  parent.add(mesh);
  return mesh;
}

function createPlant(scale = 1, potColor = 0xd47b50) {
  const g = new THREE.Group();
  const pot = createCartoonMesh(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 10), potColor, {
    outlineScale: 1.1,
  });
  pot.position.y = 0.12;
  g.add(pot);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const leaf = createCartoonMesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      i % 2 === 0 ? 0x5ab863 : 0x7fd47c,
      { outlineScale: 1.12 }
    );
    leaf.scale.set(0.65, 1.38, 0.65);
    leaf.position.set(Math.cos(a) * 0.09, 0.3, Math.sin(a) * 0.09);
    leaf.rotation.z = -Math.cos(a) * 0.35;
    leaf.rotation.x = Math.sin(a) * 0.35;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

function createHingedDoor(parent, x, z, side = 'left', doorColor = 0xd3945d, glassColor = 0xd8f3ff) {
  const pivot = new THREE.Group();
  // Hinge at back edge of door opening (z - 0.8)
  pivot.position.set(x, 0, z - 0.8);
  parent.add(pivot);

  const slab = createCartoonMesh(new THREE.BoxGeometry(0.12, 2.42, 1.6), doorColor, {
    outlineThickness: 0.026,
  });
  slab.position.set(0, 1.21, 0.8);
  pivot.add(slab);

  const gMat = new THREE.MeshBasicMaterial({ color: glassColor });
  [-0.066, 0.066].forEach((gx) => {
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.72), gMat);
    dg.rotation.y = gx > 0 ? Math.PI / 2 : -Math.PI / 2;
    dg.position.set(gx, 1.68, 0.8);
    pivot.add(dg);
  });

  const knob = createCartoonMesh(new THREE.SphereGeometry(0.085, 10, 10), 0xffcf48, {
    outlineScale: 1.18,
  });
  knob.position.set(side === 'left' ? 0.11 : -0.11, 1.12, 1.38);
  pivot.add(knob);

  const dir = side === 'left' ? 1 : -1;
  return {
    pivot,
    knob,
    setOpen: (t) => {
      pivot.rotation.y = dir * t * 1.45;
    },
    setWiggle: (elapsed) => {
      pivot.rotation.y = Math.sin(elapsed * 40) * 0.05;
      knob.scale.setScalar(1 + Math.sin(elapsed * 30) * 0.18);
    },
    reset: () => {
      pivot.rotation.y = 0;
      knob.scale.setScalar(1);
    },
  };
}

function createLeftWallWithDoor(parent, wallMat, doorColor = 0xd3945d, trimColor = 0xead6b8) {
  addWallSeg(parent, 0.24, 3.6, 2.86, -4.02, 1.8, -1.97, wallMat, true);
  addWallSeg(parent, 0.24, 3.6, 2.26, -4.02, 1.8, 2.18, wallMat, true);
  addWallSeg(parent, 0.24, 1.16, 1.66, -4.02, 3.02, 0.25, wallMat, true);

  const trimMat = createToonMaterial(trimColor);
  const jambL = createCartoonMesh(new THREE.BoxGeometry(0.32, 2.48, 0.12), trimColor, {
    material: trimMat,
    outlineThickness: 0.02,
  });
  jambL.position.set(-4.02, 1.24, -0.58);
  const jambR = jambL.clone();
  jambR.position.set(-4.02, 1.24, 1.08);
  const header = createCartoonMesh(new THREE.BoxGeometry(0.32, 0.14, 1.78), trimColor, {
    material: trimMat,
    outlineThickness: 0.02,
  });
  header.position.set(-4.02, 2.48, 0.25);
  parent.add(jambL, jambR, header);

  // Exterior hallway vestibule so doorway never opens into empty void
  const extFloor = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.34, 2.3),
    createToonMaterial(0xb8956f)
  );
  extFloor.position.set(-4.85, -0.17, 0.25);
  const extBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.9, 2.3),
    createToonMaterial(0x7c6f6a)
  );
  extBack.position.set(-5.55, 1.45, 0.25);
  parent.add(extFloor, extBack);

  return createHingedDoor(parent, -3.95, 0.25, 'left', doorColor);
}

function createBackWallWithWindow(parent, wallMat, skyCol = 0xaee4ff, trimColor = 0xead6b8) {
  addWallSeg(parent, 4.92, 3.6, 0.24, -1.68, 1.8, -3.3, wallMat, false);
  addWallSeg(parent, 1.28, 3.6, 0.24, 3.58, 1.8, -3.3, wallMat, false);
  addWallSeg(parent, 2.18, 1.15, 0.24, 1.85, 0.575, -3.3, wallMat, false);
  addWallSeg(parent, 2.18, 0.87, 0.24, 1.85, 3.165, -3.3, wallMat, false);

  const trimMat = createToonMaterial(trimColor);
  const sill = createCartoonMesh(new THREE.BoxGeometry(2.38, 0.12, 0.34), trimColor, {
    material: trimMat,
    outlineThickness: 0.02,
  });
  sill.position.set(1.85, 1.15, -3.3);
  const head = sill.clone();
  head.position.set(1.85, 2.74, -3.3);
  parent.add(sill, head);

  // Exterior corridor floor & backdrop strictly behind wall (z = -4.05)
  const extLedge = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.2, 1.5),
    createToonMaterial(0xc8a47b)
  );
  extLedge.position.set(1.85, 0.78, -4.12);
  const extSky = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 2.7),
    new THREE.MeshBasicMaterial({ color: skyCol })
  );
  extSky.position.set(1.85, 2.0, -4.85);
  parent.add(extLedge, extSky);
}

function createOfficeDesk(workTex, loveTex, topColor, drawerColor) {
  const desk = new THREE.Group();
  const top = createCartoonMesh(new THREE.BoxGeometry(1.48, 0.09, 0.76), topColor, {
    outlineThickness: 0.026,
  });
  top.position.y = 0.66;
  desk.add(top);

  const drawer = createCartoonMesh(new THREE.BoxGeometry(0.42, 0.62, 0.68), drawerColor, {
    outlineThickness: 0.024,
  });
  drawer.position.set(0.48, 0.31, 0);
  desk.add(drawer);

  const leg = createCartoonMesh(new THREE.BoxGeometry(0.11, 0.62, 0.68), topColor, {
    outlineThickness: 0.02,
  });
  leg.position.set(-0.64, 0.31, 0);
  desk.add(leg);

  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(0.5, 0.705, 0.02);
  monitorGroup.rotation.y = -0.6;
  const stand = createCartoonMesh(new THREE.BoxGeometry(0.1, 0.12, 0.09), 0xc4ccd6, {
    outlineThickness: 0.015,
  });
  stand.position.y = 0.06;
  const mon = createCartoonMesh(new THREE.BoxGeometry(0.56, 0.38, 0.06), 0xdce4ee, {
    outlineThickness: 0.02,
  });
  mon.position.y = 0.28;
  const scrMat = new THREE.MeshBasicMaterial({ map: workTex });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), scrMat);
  scr.position.set(0, 0.28, 0.036);
  monitorGroup.add(stand, mon, scr);
  desk.add(monitorGroup);

  const kb = createCartoonMesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), 0xeef3f8, {
    outlineThickness: 0.014,
  });
  kb.position.set(-0.06, 0.725, 0.12);
  desk.add(kb);

  const mug = createCartoonMesh(new THREE.CylinderGeometry(0.072, 0.068, 0.13, 10), 0xffffff, {
    outlineScale: 1.14,
  });
  mug.position.set(-0.48, 0.77, 0.16);
  desk.add(mug);

  return {
    group: desk,
    monitorGroup,
    setScreenMode: (mode) => {
      scrMat.map = mode === 'love' ? loveTex : workTex;
      scrMat.needsUpdate = true;
    },
  };
}

function createInteractiveBadge(parent, pos, emoji) {
  const tex = makeCanvasTex(`prop_badge_${emoji}`, 96, 96, (ctx) => {
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(48, 48, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '44px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 48, 50);
  });
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sp.position.copy(pos);
  sp.scale.set(0.58, 0.58, 1);
  sp.renderOrder = 12;
  sp.userData.isDistractionProp = true;
  parent.add(sp);
  return sp;
}

function createSkyscraperBackdrop(parent, isNight = false) {
  const skyGroup = new THREE.Group();
  const cols = isNight
    ? [0x1e293b, 0x312e81, 0x1e1b4b, 0x334155, 0x2e1065]
    : [0x93c5fd, 0xa5b4fc, 0xf9a8d4, 0xfde68a, 0x86efac];

  const bldSpecs = [
    [-6.2, -7.2, 1.9, 5.2, 1.6],
    [-3.8, -8.0, 2.2, 6.8, 1.8],
    [-1.1, -7.5, 2.0, 4.9, 1.6],
    [1.6, -8.2, 2.4, 7.4, 1.8],
    [4.4, -7.4, 2.1, 5.6, 1.7],
    [6.8, -7.8, 1.9, 4.4, 1.6],
    [-7.5, -3.5, 1.7, 5.5, 1.8],
    [-7.8, -0.5, 1.9, 4.6, 1.8],
  ];

  bldSpecs.forEach(([x, z, w, h, d], idx) => {
    const bld = createCartoonMesh(
      new THREE.BoxGeometry(w, h, d),
      cols[idx % cols.length],
      { outlineThickness: 0.04, castShadow: false, receiveShadow: false }
    );
    bld.position.set(x, h / 2 - 2.6, z);
    skyGroup.add(bld);

    // Cute glowing windows
    const winCol = isNight ? (idx % 2 === 0 ? 0xfde047 : 0x38bdf8) : 0xffffff;
    const winMat = new THREE.MeshBasicMaterial({ color: winCol });
    for (let wy = 0.5; wy < h - 0.6; wy += 0.72) {
      for (let wx = -w * 0.28; wx <= w * 0.29; wx += 0.52) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.34), winMat);
        win.position.set(x + wx, wy - 2.4, z + d / 2 + 0.02);
        skyGroup.add(win);
      }
    }
  });

  // Floating 3D cartoon clouds (day) or glowing moon & stars (night)
  const floaters = [];
  if (!isNight) {
    [
      [-3.5, 4.1, -6.2],
      [2.8, 4.5, -6.6],
      [5.5, 3.6, -5.8],
    ].forEach(([cx, cy, cz]) => {
      const cloud = new THREE.Group();
      cloud.position.set(cx, cy, cz);
      [
        [0, 0, 0.55],
        [-0.45, -0.08, 0.38],
        [0.45, -0.06, 0.42],
      ].forEach(([px, py, r]) => {
        const puff = createCartoonMesh(new THREE.SphereGeometry(r, 10, 10), 0xffffff, {
          outlineScale: 1.07,
          castShadow: false,
          receiveShadow: false,
        });
        puff.position.set(px, py, 0);
        cloud.add(puff);
      });
      skyGroup.add(cloud);
      floaters.push(cloud);
    });
  } else {
    const moon = createCartoonMesh(new THREE.SphereGeometry(0.72, 16, 14), 0xfff3a1, {
      outlineScale: 1.06,
      castShadow: false,
      receiveShadow: false,
    });
    moon.position.set(-4.2, 4.4, -7.2);
    skyGroup.add(moon);
  }

  parent.add(skyGroup);
  return floaters;
}

function createBaseFloor(parent, floorKind, w = 8.4, d = 6.7, borderColor = 0xdcc3a1) {
  const floorMat = createToonMaterial(0xffffff, { map: createFloorTex(floorKind) });
  const floor = createCartoonMesh(new THREE.BoxGeometry(w, 0.34, d), 0xffffff, {
    material: floorMat,
    outlineThickness: 0.036,
    castShadow: false,
    receiveShadow: true,
  });
  floor.position.set(0.1, -0.17, 0);
  parent.add(floor);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.1, 0.08, d + 0.1),
    createToonMaterial(borderColor)
  );
  trim.position.set(0.1, -0.34, 0);
  parent.add(trim);
  return floor;
}

// =========================================================================
// 10 GENUINELY DISTINCT 3D VENUES
// =========================================================================

// 1. HQ Open Office
function buildHqOffice() {
  const root = new THREE.Group();
  createBaseFloor(root, 'oak');

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('classic') });
  const door = createLeftWallWithDoor(root, wallMat, 0xd3945d, 0xead6b8);
  createBackWallWithWindow(root, wallMat, 0xaee4ff, 0xead6b8);

  // Teal cubicle divider
  const partBack = createCartoonMesh(new THREE.BoxGeometry(4.6, 1.18, 0.14), 0x7ec5c0, {
    outlineThickness: 0.028,
  });
  partBack.position.set(0.35, 0.59, -2.12);
  const partMid = createCartoonMesh(new THREE.BoxGeometry(0.14, 1.12, 0.95), 0x7ec5c0, {
    outlineThickness: 0.026,
  });
  partMid.position.set(0.35, 0.56, -1.64);
  root.add(partBack, partMid);

  const workTex = createMonitorTex('work');
  const loveTex = createMonitorTex('love');
  const bossDesk = createOfficeDesk(workTex, loveTex, 0xf2cd8f, 0x79b8b4);
  bossDesk.group.position.set(-1.45, 0, -0.18);
  bossDesk.group.rotation.y = Math.PI + 0.1;
  const girlDesk = createOfficeDesk(workTex, loveTex, 0xf2cd8f, 0x79b8b4);
  girlDesk.group.position.set(2.15, 0, -0.18);
  girlDesk.group.rotation.y = Math.PI - 0.1;
  girlDesk.monitorGroup.position.set(-0.5, 0.705, 0.02);
  girlDesk.monitorGroup.rotation.y = 0.6;
  root.add(bossDesk.group, girlDesk.group);

  // Water cooler + Pink filing cabinet + Wall clock + Desk phone (distraction!)
  const cooler = createCartoonMesh(new THREE.BoxGeometry(0.62, 1.1, 0.62), 0xf4f8fc, {
    outlineThickness: 0.024,
  });
  cooler.position.set(-3.4, 0.55, 2.35);
  const jug = createCartoonMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.58, 12), 0x8ad8ff, {
    outlineScale: 1.07,
  });
  jug.position.set(-3.4, 1.38, 2.35);
  const cabinet = createCartoonMesh(new THREE.BoxGeometry(0.75, 1.5, 0.72), 0xf59ea9, {
    outlineThickness: 0.028,
  });
  cabinet.position.set(-2.95, 0.75, -2.55);
  const plant = createPlant(1.0);
  plant.position.set(-2.95, 1.5, -2.55);

  const phone = createCartoonMesh(new THREE.BoxGeometry(0.3, 0.16, 0.24), 0xff4d88, {
    outlineThickness: 0.02,
  });
  phone.position.set(-2.0, 0.78, -0.12);
  phone.userData.isDistractionProp = true;
  const badge = createInteractiveBadge(root, new THREE.Vector3(-2.0, 1.4, -0.12), '📞');
  root.add(cooler, jug, cabinet, plant, phone);

  return {
    root,
    useChairs: true,
    seatOffsetY: 0.08,
    hasAisleDesks: true,
    bossHome: new THREE.Vector3(-1.35, 0, -0.95),
    girlHome: new THREE.Vector3(2.05, 0, -0.95),
    bossHomeYaw: 0.14,
    girlHomeYaw: -0.14,
    aisleBoss: new THREE.Vector3(-0.3, 0, -0.9),
    aisleGirl: new THREE.Vector3(1.0, 0, -0.9),
    lv1Boss: new THREE.Vector3(-0.35, 0, -0.82),
    lv1Girl: new THREE.Vector3(1.05, 0, -0.82),
    meetCenter: new THREE.Vector3(0.35, 0, 1.05),
    distractionPos: new THREE.Vector3(-2.0, 1.0, -0.12),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.35, 1.25, 0.4),
      new THREE.Vector3(-1.6, 1.45, 1.35),
      new THREE.Vector3(2.1, 1.45, 1.35),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.45, 0, 0.55),
      enterYaw: Math.PI / 2,
      watchYaw: 1.12,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 有人要進門了！快放手！',
      watchText: '👀 同事在看！千萬別放閃！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'window',
      start: new THREE.Vector3(3.35, 0.88, -4.05),
      peek: new THREE.Vector3(1.85, 0.88, -4.05),
      end: new THREE.Vector3(0.35, 0.88, -4.05),
      enterYaw: -Math.PI / 2,
      watchYaw: 0,
      exitYaw: -Math.PI / 2,
      alertText: '👀 窗外走廊有腳步聲！快放手！',
      watchText: '👀 同事在窗外盯著！裝忙！',
    },
    setScreenMode: (m) => {
      bossDesk.setScreenMode(m);
      girlDesk.setScreenMode(m);
    },
    update: (dt, elapsed) => {
      badge.position.y = 1.42 + Math.sin(elapsed * 4.5) * 0.08;
    },
  };
}

// 2. Corner Espresso Café (RIGHT-SIDE GLASS DOOR, ROUND BISTRO TABLE, RED-WHITE AWNING, ESPRESSO BAR!)
function buildEspressoCafe() {
  const root = new THREE.Group();
  createBaseFloor(root, 'cafe_tile', 8.4, 6.7, 0x8d5524);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('brick_cafe') });
  // Full solid back wall + RIGHT side wall with café entrance door! (Mirrored layout vs Lv.1!)
  addWallSeg(root, 8.6, 3.6, 0.24, 0.1, 1.8, -3.3, wallMat, false);
  // Right wall at x = +4.22 with doorway at z = 0.25
  addWallSeg(root, 0.24, 3.6, 2.86, 4.22, 1.8, -1.97, wallMat, true);
  addWallSeg(root, 0.24, 3.6, 2.26, 4.22, 1.8, 2.18, wallMat, true);
  addWallSeg(root, 0.24, 1.16, 1.66, 4.22, 3.02, 0.25, wallMat, true);

  // Exterior right café sidewalk
  const extSidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.34, 2.4),
    createToonMaterial(0xd6ccc2)
  );
  extSidewalk.position.set(5.05, -0.17, 0.25);
  root.add(extSidewalk);

  const rightDoor = createHingedDoor(root, 4.15, 0.25, 'right', 0x7c4324, 0xfff3d6);

  // Striped Red & Cream Café Awning along top of back wall!
  for (let i = 0; i < 9; i++) {
    const stripe = createCartoonMesh(
      new THREE.BoxGeometry(0.88, 0.14, 1.05),
      i % 2 === 0 ? 0xe63946 : 0xfff8eb,
      { outlineThickness: 0.02 }
    );
    stripe.position.set(-3.4 + i * 0.88, 3.25, -2.75);
    stripe.rotation.x = 0.32;
    root.add(stripe);
  }

  // Espresso Bar Counter in back-left
  const counter = createCartoonMesh(new THREE.BoxGeometry(3.2, 1.05, 0.85), 0x8d5524, {
    outlineThickness: 0.03,
  });
  counter.position.set(-1.95, 0.525, -2.55);
  const counterTop = createCartoonMesh(new THREE.BoxGeometry(3.32, 0.1, 0.96), 0xfff1dc, {
    outlineThickness: 0.022,
  });
  counterTop.position.set(-1.95, 1.08, -2.55);
  root.add(counter, counterTop);

  // Shiny Red Espresso Machine (Interactive Distraction Prop!)
  const espresso = createCartoonMesh(new THREE.BoxGeometry(0.75, 0.68, 0.55), 0xdc2626, {
    outlineThickness: 0.024,
  });
  espresso.position.set(-2.55, 1.46, -2.55);
  espresso.userData.isDistractionProp = true;
  const pastryCase = createCartoonMesh(new THREE.BoxGeometry(0.9, 0.52, 0.55), 0xdbeafe, {
    outlineThickness: 0.02,
  });
  pastryCase.position.set(-1.15, 1.38, -2.55);
  const chalkboard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.05),
    new THREE.MeshBasicMaterial({
      map: createSignTex('cafe_sign', '#243028', '#e6c38d', '☕ CAFE', '♥ LOVE LATTE'),
    })
  );
  chalkboard.position.set(1.55, 2.15, -3.14);
  root.add(espresso, pastryCase, chalkboard);

  const badge = createInteractiveBadge(root, new THREE.Vector3(-2.55, 2.22, -2.55), '☕');

  // Center Round Bistro Café Table with 2 Lattes & Croissant!
  const tablePedestal = createCartoonMesh(new THREE.CylinderGeometry(0.11, 0.28, 0.72, 12), 0x3b2f2f, {
    outlineScale: 1.08,
  });
  tablePedestal.position.set(0.2, 0.36, -0.45);
  const tableTop = createCartoonMesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 20), 0xfff5e4, {
    outlineScale: 1.06,
  });
  tableTop.position.set(0.2, 0.74, -0.45);
  root.add(tablePedestal, tableTop);

  [-0.28, 0.28].forEach((ox) => {
    const cup = createCartoonMesh(new THREE.CylinderGeometry(0.08, 0.065, 0.14, 10), 0xffffff, {
      outlineScale: 1.15,
    });
    cup.position.set(0.2 + ox, 0.86, -0.45);
    root.add(cup);
  });

  // Two cute round wooden café stools (fixed seats at left & right of bistro table)
  [-1.08, 1.48].forEach((sx) => {
    const stoolTop = createCartoonMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14), 0xd97706, {
      outlineScale: 1.08,
    });
    stoolTop.position.set(sx, 0.38, -0.45);
    const stoolLeg = createCartoonMesh(new THREE.CylinderGeometry(0.08, 0.18, 0.36, 10), 0x5c3a21, {
      outlineScale: 1.1,
    });
    stoolLeg.position.set(sx, 0.18, -0.45);
    root.add(stoolTop, stoolLeg);
  });

  // Hanging Edison Pendant Lamp
  const lampCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6),
    new THREE.MeshBasicMaterial({ color: OUTLINE_INK })
  );
  lampCord.position.set(0.2, 3.2, -0.45);
  const lampShade = createCartoonMesh(new THREE.ConeGeometry(0.34, 0.26, 12), 0xf59e0b, {
    outlineScale: 1.08,
  });
  lampShade.position.set(0.2, 2.75, -0.45);
  root.add(lampCord, lampShade);

  const plantL = createPlant(1.35, 0xc96a44);
  plantL.position.set(-3.45, 0, 1.85);
  root.add(plantL);

  return {
    root,
    useChairs: false,
    seatOffsetY: 0.08,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.08, 0, -0.45),
    girlHome: new THREE.Vector3(1.48, 0, -0.45),
    bossHomeYaw: 1.35,
    girlHomeYaw: -1.35,
    lv1Boss: new THREE.Vector3(-0.78, 0, -0.35),
    lv1Girl: new THREE.Vector3(1.18, 0, -0.35),
    meetCenter: new THREE.Vector3(0.2, 0, 1.15),
    distractionPos: new THREE.Vector3(-2.55, 1.8, -2.55),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.45, -0.45),
      new THREE.Vector3(-2.1, 1.3, 1.25),
      new THREE.Vector3(2.2, 1.3, 1.4),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(5.05, 0, 0.25),
      inside: new THREE.Vector3(2.65, 0, 0.55),
      enterYaw: -Math.PI / 2,
      watchYaw: -1.12,
      exitYaw: Math.PI / 2,
      alertText: '🔔 右側咖啡門風鈴響了！快放手！',
      watchText: '👀 同事來買咖啡！裝作在討論！',
      doorCtrl: rightDoor,
    },
    altPatrol: null,
    update: (dt, elapsed) => {
      badge.position.y = 2.22 + Math.sin(elapsed * 4.5) * 0.08;
    },
  };
}

// 3. Panoramic Glass Boardroom (OVAL CONFERENCE TABLE + GIANT GLASS CORRIDOR WALL ACROSS BACK!)
function buildGlassBoardroom() {
  const root = new THREE.Group();
  createBaseFloor(root, 'birch', 8.4, 6.7, 0x74a886);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('boardroom') });
  const door = createLeftWallWithDoor(root, wallMat, 0x5c8d6d, 0xd8ead8);

  // Panoramic Floor-to-Ceiling Glass Wall across back (z = -3.15) with sleek green pillars
  const pillarMat = createToonMaterial(0x3b7a57);
  [-3.9, -1.2, 1.5, 4.1].forEach((px) => {
    const pil = createCartoonMesh(new THREE.BoxGeometry(0.26, 3.6, 0.26), 0x3b7a57, {
      material: pillarMat,
      outlineThickness: 0.024,
    });
    pil.position.set(px, 1.8, -3.15);
    root.add(pil);
  });
  const topBeam = createCartoonMesh(new THREE.BoxGeometry(8.3, 0.36, 0.28), 0x3b7a57, {
    material: pillarMat,
    outlineThickness: 0.025,
  });
  topBeam.position.set(0.1, 3.42, -3.15);
  const lowCurb = createCartoonMesh(new THREE.BoxGeometry(8.3, 0.34, 0.28), 0xdbe9df, {
    outlineThickness: 0.024,
  });
  lowCurb.position.set(0.1, 0.17, -3.15);
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(7.9, 2.95),
    new THREE.MeshBasicMaterial({
      color: 0xdff8ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  glassPane.position.set(0.1, 1.82, -3.15);
  root.add(topBeam, lowCurb, glassPane);

  // Exterior bright office corridor behind glass wall (z = -4.05)
  const corrFloor = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.3, 1.8),
    createToonMaterial(0xe2e8f0)
  );
  corrFloor.position.set(0.1, -0.15, -4.1);
  const corrBack = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 3.6, 0.2),
    createToonMaterial(0xd6f0e4)
  );
  corrBack.position.set(0.1, 1.8, -5.0);
  root.add(corrFloor, corrBack);

  // Giant Oval Executive Conference Table centered at (0.2, 0, -0.45)
  const ovalTopGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.1, 24);
  ovalTopGeo.scale(1.42, 1, 0.62);
  const ovalTop = createCartoonMesh(ovalTopGeo, 0xf4deb8, { outlineScale: 1.05 });
  ovalTop.position.set(0.2, 0.68, -0.45);
  const baseA = createCartoonMesh(new THREE.CylinderGeometry(0.18, 0.24, 0.64, 12), 0x475569, {
    outlineScale: 1.08,
  });
  baseA.position.set(-0.5, 0.32, -0.45);
  const baseB = baseA.clone();
  baseB.position.set(0.9, 0.32, -0.45);
  root.add(ovalTop, baseA, baseB);

  // Two sleek open laptops on opposite ends of the oval table
  [-0.9, 1.3].forEach((lx) => {
    const lapBase = createCartoonMesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), 0xdce4ee, {
      outlineThickness: 0.014,
    });
    lapBase.position.set(lx, 0.75, -0.45);
    const lapLid = createCartoonMesh(new THREE.BoxGeometry(0.04, 0.28, 0.32), 0x94a3b8, {
      outlineThickness: 0.014,
    });
    lapLid.position.set(lx + (lx < 0 ? 0.19 : -0.19), 0.89, -0.45);
    root.add(lapBase, lapLid);
  });

  // Presentation Projector Screen on front-left wall (Interactive Distraction Prop!)
  const board = createCartoonMesh(new THREE.BoxGeometry(0.12, 1.45, 2.05), 0xffffff, {
    outlineThickness: 0.024,
  });
  board.position.set(-3.82, 1.85, -1.95);
  const kpiSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.88, 1.28),
    new THREE.MeshBasicMaterial({
      map: createSignTex('kpi_screen', '#f8fafc', '#0ea5e9', '📊 KPI +999%', 'Q4 機密簡報', '#0284c7', '#475569'),
    })
  );
  kpiSign.rotation.y = Math.PI / 2;
  kpiSign.position.set(-3.73, 1.85, -1.95);
  kpiSign.userData.isDistractionProp = true;
  root.add(board, kpiSign);
  const badge = createInteractiveBadge(root, new THREE.Vector3(-3.3, 2.6, -1.95), '📽️');

  const plantR = createPlant(1.45, 0xe29578);
  plantR.position.set(3.4, 0, -2.25);
  root.add(plantR);

  return {
    root,
    useChairs: true,
    seatOffsetY: 0.08,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.82, 0, -0.45),
    girlHome: new THREE.Vector3(2.22, 0, -0.45),
    bossHomeYaw: 1.4,
    girlHomeYaw: -1.4,
    lv1Boss: new THREE.Vector3(-1.15, 0, 0.45),
    lv1Girl: new THREE.Vector3(1.55, 0, 0.45),
    meetCenter: new THREE.Vector3(0.2, 0, 1.2),
    distractionPos: new THREE.Vector3(-3.4, 2.0, -1.95),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.35, -0.45),
      new THREE.Vector3(-1.8, 1.35, 1.35),
      new THREE.Vector3(2.0, 1.35, 1.35),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.55, 0, 0.75),
      enterYaw: Math.PI / 2,
      watchYaw: 1.12,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 會議室門要開了！快放手！',
      watchText: '👀 同事推門進來開會！快裝忙！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'window',
      start: new THREE.Vector3(4.2, 0, -4.05),
      peek: new THREE.Vector3(0.2, 0, -4.05),
      end: new THREE.Vector3(-3.8, 0, -4.05),
      enterYaw: -Math.PI / 2,
      watchYaw: 0,
      exitYaw: -Math.PI / 2,
      alertText: '🪟 玻璃走廊有人走過來了！快放手！',
      watchText: '👀 同事正貼著大玻璃往裡看！',
    },
    update: (dt, elapsed) => {
      badge.position.y = 2.6 + Math.sin(elapsed * 4.5) * 0.08;
    },
  };
}

// 4. Skyline Rooftop Garden Terrace (100% OPEN-AIR OUTDOOR WOOD DECK + 3D CITY SKYLINE + CLOUDS!)
function buildSkylineRooftop() {
  const root = new THREE.Group();
  createBaseFloor(root, 'deck', 8.6, 6.8, 0x6b4226);

  const clouds = createSkyscraperBackdrop(root, false);

  // Glass Balcony Railings along back (z = -3.2) and left (x = -4.05)
  const postMat = createToonMaterial(0x475569);
  const railGlassMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });

  // Back railing
  for (let x = -4.0; x <= 4.2; x += 2.05) {
    const post = createCartoonMesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), 0x475569, {
      material: postMat,
      outlineThickness: 0.018,
    });
    post.position.set(x, 0.575, -3.22);
    root.add(post);
  }
  const backHandrail = createCartoonMesh(new THREE.BoxGeometry(8.35, 0.09, 0.14), 0x334155, {
    outlineThickness: 0.018,
  });
  backHandrail.position.set(0.1, 1.16, -3.22);
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.05), railGlassMat);
  backGlass.position.set(0.1, 0.58, -3.22);
  root.add(backHandrail, backGlass);

  // Rooftop Stairwell Access Box on back-left with Metal Door
  const stairBox = createCartoonMesh(new THREE.BoxGeometry(1.9, 2.7, 1.9), 0xe2e8f0, {
    outlineThickness: 0.032,
  });
  stairBox.position.set(-4.95, 1.35, -1.7);
  root.add(stairBox);
  const roofDoor = createHingedDoor(root, -3.96, -1.6, 'left', 0x64748b, 0xbae6fd);

  // Cute Striped Patio Umbrella + Planter Flower Boxes
  const pole = createCartoonMesh(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 8), 0x8b5a2b, {
    outlineScale: 1.12,
  });
  pole.position.set(2.95, 1.375, -2.0);
  const canopy = createCartoonMesh(new THREE.ConeGeometry(1.45, 0.55, 8), 0xf43f5e, {
    outlineScale: 1.06,
  });
  canopy.position.set(2.95, 2.85, -2.0);
  root.add(pole, canopy);

  // Flower Planters along back railing
  [-1.5, 0.2, 1.9].forEach((fx) => {
    const box = createCartoonMesh(new THREE.BoxGeometry(1.2, 0.45, 0.48), 0x9c6644, {
      outlineThickness: 0.022,
    });
    box.position.set(fx, 0.225, -2.8);
    root.add(box);
    const flw = createPlant(0.95, 0xb07d62);
    flw.position.set(fx, 0.44, -2.8);
    root.add(flw);
  });

  // Two Cozy Wooden Park Benches where Boss & Girl sit!
  [
    [-1.7, -0.75, 0.3],
    [2.05, -0.75, -0.3],
  ].forEach(([bx, bz, ry]) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = ry;
    const seat = createCartoonMesh(new THREE.BoxGeometry(1.35, 0.1, 0.62), 0xd4a373, {
      outlineThickness: 0.022,
    });
    seat.position.y = 0.38;
    const back = createCartoonMesh(new THREE.BoxGeometry(1.35, 0.46, 0.1), 0xc68b59, {
      outlineThickness: 0.022,
    });
    back.position.set(0, 0.66, -0.34);
    const legL = createCartoonMesh(new THREE.BoxGeometry(0.1, 0.36, 0.55), 0x475569, {
      outlineThickness: 0.018,
    });
    legL.position.set(-0.55, 0.18, 0);
    const legR = legL.clone();
    legR.position.x = 0.55;
    bench.add(seat, back, legL, legR);
    root.add(bench);
  });

  // Bird Feeder Pedestal (Interactive Distraction Prop!)
  const feeder = createCartoonMesh(new THREE.CylinderGeometry(0.28, 0.12, 0.95, 10), 0xfde047, {
    outlineScale: 1.08,
  });
  feeder.position.set(-3.2, 0.48, 1.35);
  feeder.userData.isDistractionProp = true;
  root.add(feeder);
  const badge = createInteractiveBadge(root, new THREE.Vector3(-3.2, 1.45, 1.35), '🕊️');

  return {
    root,
    useChairs: false,
    seatOffsetY: 0.08,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.7, 0, -0.75),
    girlHome: new THREE.Vector3(2.05, 0, -0.75),
    bossHomeYaw: 0.3,
    girlHomeYaw: -0.3,
    lv1Boss: new THREE.Vector3(-0.9, 0, -0.2),
    lv1Girl: new THREE.Vector3(1.25, 0, -0.2),
    meetCenter: new THREE.Vector3(0.2, 0, 1.0),
    distractionPos: new THREE.Vector3(-3.2, 1.0, 1.35),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.3, -0.8),
      new THREE.Vector3(-1.6, 1.35, 1.3),
      new THREE.Vector3(2.2, 1.35, 1.2),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.75, 0, -1.6),
      inside: new THREE.Vector3(-2.55, 0, -1.35),
      enterYaw: Math.PI / 2,
      watchYaw: 0.95,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 天台樓梯門打開了！快放手！',
      watchText: '👀 有人上天台吹風！裝作看風景！',
      doorCtrl: roofDoor,
    },
    altPatrol: {
      type: 'walkin',
      start: new THREE.Vector3(4.9, 0, 0.8),
      peek: new THREE.Vector3(3.0, 0, 0.8),
      end: new THREE.Vector3(4.9, 0, 0.8),
      enterYaw: -Math.PI / 2,
      watchYaw: -1.35,
      exitYaw: Math.PI / 2,
      alertText: '👣 右側天台步道有人走過來！',
      watchText: '👀 同事在天台散步！快裝沒事！',
    },
    update: (dt, elapsed) => {
      badge.position.y = 1.45 + Math.sin(elapsed * 4.5) * 0.08;
      clouds.forEach((c, idx) => {
        c.position.x += Math.sin(elapsed * 0.25 + idx) * dt * 0.25;
      });
    },
  };
}

// 5. Midnight Pantry & Vending Lounge (GLOWING VENDING MACHINES + SNACK BAR + BLACKOUT!)
function buildPantryLounge() {
  const root = new THREE.Group();
  createBaseFloor(root, 'pantry', 8.4, 6.7, 0x334155);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('pantry') });
  const door = createLeftWallWithDoor(root, wallMat, 0x475569, 0x94a3b8);
  createBackWallWithWindow(root, wallMat, 0x263250, 0x64748b);

  // Two Colorful 3D Vending Machines on Back-Left Wall!
  const vmConfigs = [
    [-2.75, 0xef4444, '🥤 COLA', '#fef08a'],
    [-1.45, 0x0ea5e9, '☕ BREW', '#ffffff'],
  ];
  vmConfigs.forEach(([vx, col, label, txtCol]) => {
    const vm = createCartoonMesh(new THREE.BoxGeometry(1.05, 2.25, 0.82), col, {
      outlineThickness: 0.03,
    });
    vm.position.set(vx, 1.125, -2.72);
    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 1.05),
      new THREE.MeshBasicMaterial({
        map: createSignTex(`vm_${label}`, '#1e293b', '#ffffff', label, 'NT$35', txtCol, '#94a3b8'),
      })
    );
    display.position.set(vx, 1.45, -2.29);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.3, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    slot.position.set(vx, 0.45, -2.3);
    root.add(vm, display, slot);
  });

  // Stainless Steel Refrigerator near back-center
  const fridge = createCartoonMesh(new THREE.BoxGeometry(0.95, 2.15, 0.8), 0xe2e8f0, {
    outlineThickness: 0.028,
  });
  fridge.position.set(-0.22, 1.075, -2.72);
  root.add(fridge);

  // High Pantry Bar Counter + Microwave + Neon Breaker Switch (Distraction Prop!)
  const bar = createCartoonMesh(new THREE.BoxGeometry(2.35, 0.86, 0.72), 0x334155, {
    outlineThickness: 0.028,
  });
  bar.position.set(0.2, 0.43, -0.42);
  const barTop = createCartoonMesh(new THREE.BoxGeometry(2.46, 0.09, 0.82), 0xf8fafc, {
    outlineThickness: 0.022,
  });
  barTop.position.set(0.2, 0.88, -0.42);
  const microwave = createCartoonMesh(new THREE.BoxGeometry(0.68, 0.42, 0.44), 0xf1f5f9, {
    outlineThickness: 0.02,
  });
  microwave.position.set(0.2, 1.13, -0.46);
  const mwWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  mwWin.position.set(0.14, 1.13, -0.22);
  root.add(bar, barTop, microwave, mwWin);

  // Two bright cyan barstools
  [-1.38, 1.78].forEach((sx) => {
    const sTop = createCartoonMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 14), 0x38bdf8, {
      outlineScale: 1.08,
    });
    sTop.position.set(sx, 0.42, -0.42);
    const sLeg = createCartoonMesh(new THREE.CylinderGeometry(0.06, 0.16, 0.4, 10), 0x94a3b8, {
      outlineScale: 1.1,
    });
    sLeg.position.set(sx, 0.2, -0.42);
    root.add(sTop, sLeg);
  });

  // Breaker Box on left wall (Distraction triggers brief blackout!)
  const breaker = createCartoonMesh(new THREE.BoxGeometry(0.18, 0.62, 0.46), 0xfacc15, {
    outlineThickness: 0.02,
  });
  breaker.position.set(-3.82, 1.75, -1.65);
  breaker.userData.isDistractionProp = true;
  root.add(breaker);
  const badge = createInteractiveBadge(root, new THREE.Vector3(-3.45, 2.35, -1.65), '⚡');

  return {
    root,
    useChairs: false,
    seatOffsetY: 0.1,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.38, 0, -0.42),
    girlHome: new THREE.Vector3(1.78, 0, -0.42),
    bossHomeYaw: 1.35,
    girlHomeYaw: -1.35,
    lv1Boss: new THREE.Vector3(-0.95, 0, 0.35),
    lv1Girl: new THREE.Vector3(1.35, 0, 0.35),
    meetCenter: new THREE.Vector3(0.2, 0, 1.15),
    distractionPos: new THREE.Vector3(-3.6, 1.8, -1.65),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.65, -0.42),
      new THREE.Vector3(-2.1, 1.35, 1.35),
      new THREE.Vector3(2.2, 1.35, 1.35),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.45, 0, 0.55),
      enterYaw: Math.PI / 2,
      watchYaw: 1.12,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 茶水間門把手在動！快放手！',
      watchText: '👀 同事來買飲料！快裝忙！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'window',
      start: new THREE.Vector3(3.35, 0.88, -4.05),
      peek: new THREE.Vector3(1.85, 0.88, -4.05),
      end: new THREE.Vector3(0.35, 0.88, -4.05),
      enterYaw: -Math.PI / 2,
      watchYaw: 0,
      exitYaw: -Math.PI / 2,
      alertText: '👀 茶水間窗口有人經過！快放手！',
      watchText: '👀 同事在窗外探頭看！',
    },
    update: (dt, elapsed) => {
      badge.position.y = 2.35 + Math.sin(elapsed * 4.5) * 0.08;
    },
  };
}

// 6. VIP Marble Elevator Lobby (CENTER TWIN SLIDING METALLIC 3D ELEVATOR DOORS WITH DING!)
function buildElevatorLobby() {
  const root = new THREE.Group();
  createBaseFloor(root, 'marble', 8.4, 6.7, 0xd4a017);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('lobby_navy') });
  const door = createLeftWallWithDoor(root, wallMat, 0x7c2d12, 0xe6b84c);

  // Back wall split around CENTER ELEVATOR OPENING (x from -0.85 to +1.25, y from 0 to 2.55)
  addWallSeg(root, 3.25, 3.6, 0.24, -2.475, 1.8, -3.3, wallMat, false);
  addWallSeg(root, 3.0, 3.6, 0.24, 2.75, 1.8, -3.3, wallMat, false);
  addWallSeg(root, 2.1, 1.05, 0.24, 0.2, 3.075, -3.3, wallMat, false);

  // Golden Elevator Frame & Glowing Floor Indicator ("↑ 8F")
  const goldMat = createToonMaterial(0xe6b84c);
  [-0.92, 1.32].forEach((gx) => {
    const fSide = createCartoonMesh(new THREE.BoxGeometry(0.18, 2.6, 0.34), 0xe6b84c, {
      material: goldMat,
      outlineThickness: 0.02,
    });
    fSide.position.set(gx, 1.3, -3.28);
    root.add(fSide);
  });
  const fTop = createCartoonMesh(new THREE.BoxGeometry(2.44, 0.2, 0.34), 0xe6b84c, {
    material: goldMat,
    outlineThickness: 0.02,
  });
  fTop.position.set(0.2, 2.62, -3.28);
  root.add(fTop);

  const indicatorNormalTex = createSignTex('elev_norm', '#111827', '#e6b84c', '▲ 8F', '', '#fbbf24');
  const indicatorAlertTex = createSignTex('elev_ding', '#7f1d1d', '#fde047', '🔔 DING!', '', '#fde047');
  const indMat = new THREE.MeshBasicMaterial({ map: indicatorNormalTex });
  const indScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.44), indMat);
  indScreen.position.set(0.2, 2.72, -3.11);
  root.add(indScreen);

  // Interior Elevator Car behind doors
  const carFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.3, 1.7),
    createToonMaterial(0x7c2d12)
  );
  carFloor.position.set(0.2, -0.15, -4.15);
  const carBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.8, 0.2),
    createToonMaterial(0xfef3c7)
  );
  carBack.position.set(0.2, 1.4, -4.95);
  root.add(carFloor, carBack);

  // TWIN SLIDING METALLIC 3D ELEVATOR DOORS!
  const steelMat = createToonMaterial(0xcbd5e1);
  const elevLeft = createCartoonMesh(new THREE.BoxGeometry(1.02, 2.52, 0.1), 0xcbd5e1, {
    material: steelMat,
    outlineThickness: 0.02,
  });
  elevLeft.position.set(-0.31, 1.26, -3.26);
  const elevRight = createCartoonMesh(new THREE.BoxGeometry(1.02, 2.52, 0.1), 0xcbd5e1, {
    material: steelMat,
    outlineThickness: 0.02,
  });
  elevRight.position.set(0.71, 1.26, -3.26);
  root.add(elevLeft, elevRight);

  const elevCtrl = {
    setOpen: (t) => {
      const slide = Math.max(0, Math.min(1, t)) * 0.96;
      elevLeft.position.x = -0.31 - slide;
      elevRight.position.x = 0.71 + slide;
    },
    setAlert: (active) => {
      indMat.map = active ? indicatorAlertTex : indicatorNormalTex;
      indMat.needsUpdate = true;
    },
    reset: () => {
      elevLeft.position.x = -0.31;
      elevRight.position.x = 0.71;
      indMat.map = indicatorNormalTex;
      indMat.needsUpdate = true;
    },
  };

  // Plush Velvet Lobby Armchairs on left & right (Boss & Girl home seats)
  [
    [-2.05, -0.35, 0.55, 0x991b1b],
    [2.45, -0.35, -0.55, 0xb45309],
  ].forEach(([sx, sz, ry, col]) => {
    const sofa = new THREE.Group();
    sofa.position.set(sx, 0, sz);
    sofa.rotation.y = ry;
    const base = createCartoonMesh(new THREE.BoxGeometry(1.05, 0.42, 0.85), col, {
      outlineThickness: 0.024,
    });
    base.position.y = 0.21;
    const back = createCartoonMesh(new THREE.BoxGeometry(1.05, 0.58, 0.2), col, {
      outlineThickness: 0.024,
    });
    back.position.set(0, 0.65, -0.36);
    sofa.add(base, back);
    root.add(sofa);
  });

  // Golden Potted Palms + Elevator Call Button Panel (Interactive Distraction Prop!)
  [-2.6, 2.95].forEach((px) => {
    const p = createPlant(1.3, 0xd4a017);
    p.position.set(px, 0, -2.55);
    root.add(p);
  });

  const callPanel = createCartoonMesh(new THREE.BoxGeometry(0.32, 0.56, 0.1), 0xe6b84c, {
    outlineThickness: 0.018,
  });
  callPanel.position.set(1.65, 1.38, -3.14);
  callPanel.userData.isDistractionProp = true;
  root.add(callPanel);
  const badge = createInteractiveBadge(root, new THREE.Vector3(1.65, 2.02, -3.05), '🔔');

  return {
    root,
    useChairs: false,
    seatOffsetY: 0.1,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-2.05, 0, -0.35),
    girlHome: new THREE.Vector3(2.45, 0, -0.35),
    bossHomeYaw: 0.55,
    girlHomeYaw: -0.55,
    lv1Boss: new THREE.Vector3(-1.15, 0, 0.3),
    lv1Girl: new THREE.Vector3(1.55, 0, 0.3),
    meetCenter: new THREE.Vector3(0.2, 0, 1.05),
    distractionPos: new THREE.Vector3(1.65, 1.5, -3.05),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.3, -1.0),
      new THREE.Vector3(-1.7, 1.35, 1.35),
      new THREE.Vector3(2.1, 1.35, 1.35),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.55, 0, 0.75),
      enterYaw: Math.PI / 2,
      watchYaw: 1.05,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 大廳走廊有人走來！快放手！',
      watchText: '👀 總經理路過大廳！快坐好！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'elevator',
      start: new THREE.Vector3(0.2, 0, -4.25),
      peek: new THREE.Vector3(0.2, 0, -1.65),
      end: new THREE.Vector3(0.2, 0, -4.25),
      enterYaw: 0,
      watchYaw: 0,
      exitYaw: Math.PI,
      alertText: '🛗 電梯「叮！」抵達 8 樓！快放手！',
      watchText: '👀 電梯門開了！主管正在盯著大廳！',
      slideCtrl: elevCtrl,
    },
    update: (dt, elapsed) => {
      badge.position.y = 2.02 + Math.sin(elapsed * 4.5) * 0.08;
    },
  };
}

// 7. NVIDIA AI GPU Server Lab (GLOWING GREEN AI RACKS + FLOATING HOLOGRAPHIC GPU + SWEEPING CCTV!)
function buildGpuServerLab() {
  const root = new THREE.Group();
  createBaseFloor(root, 'gpu_grid', 8.4, 6.7, 0x76b900);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('gpu_wall') });
  const door = createLeftWallWithDoor(root, wallMat, 0x1e293b, 0x76b900);
  createBackWallWithWindow(root, wallMat, 0x0f172a, 0x76b900);

  // Towering Glowing Green AI GPU Server Racks along back-left!
  const ledMeshes = [];
  [-2.85, -1.65].forEach((rx, rIdx) => {
    const rack = createCartoonMesh(new THREE.BoxGeometry(0.95, 2.55, 0.82), 0x1e293b, {
      outlineThickness: 0.028,
    });
    rack.position.set(rx, 1.275, -2.68);
    root.add(rack);
    for (let row = 0; row < 6; row++) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.08, 0.04),
        new THREE.MeshBasicMaterial({ color: (row + rIdx) % 2 === 0 ? 0x76b900 : 0x22d3ee })
      );
      led.position.set(rx, 0.45 + row * 0.36, -2.25);
      root.add(led);
      ledMeshes.push(led);
    }
  });

  // Floating Rotating 3D Holographic GPU Pedestal at center-back!
  const pedestal = createCartoonMesh(new THREE.CylinderGeometry(0.48, 0.58, 0.85, 14), 0x0f172a, {
    outlineScale: 1.07,
  });
  pedestal.position.set(0.05, 0.425, -2.35);
  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x76b900 })
  );
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0.05, 0.9, -2.35);
  const holoChip = createCartoonMesh(new THREE.BoxGeometry(0.78, 0.42, 0.14), 0x76b900, {
    outlineThickness: 0.02,
  });
  holoChip.position.set(0.05, 1.55, -2.35);
  root.add(pedestal, holoRing, holoChip);

  // Two sleek dark tech consoles (left & right)
  const workTex = createMonitorTex('work');
  const loveTex = createMonitorTex('love');
  const bossDesk = createOfficeDesk(workTex, loveTex, 0x334155, 0x76b900);
  bossDesk.group.position.set(-2.0, 0, -0.35);
  bossDesk.group.rotation.y = Math.PI + 0.35;
  const girlDesk = createOfficeDesk(workTex, loveTex, 0x334155, 0x76b900);
  girlDesk.group.position.set(2.4, 0, -0.35);
  girlDesk.group.rotation.y = Math.PI - 0.35;
  girlDesk.monitorGroup.position.set(-0.5, 0.705, 0.02);
  girlDesk.monitorGroup.rotation.y = 0.6;
  root.add(bossDesk.group, girlDesk.group);

  // Signal Jammer Terminal (Interactive Distraction Prop!)
  const jammer = createCartoonMesh(new THREE.BoxGeometry(0.45, 0.95, 0.45), 0x0ea5e9, {
    outlineThickness: 0.022,
  });
  jammer.position.set(-3.45, 0.475, 2.2);
  jammer.userData.isDistractionProp = true;
  root.add(jammer);
  const badge = createInteractiveBadge(root, new THREE.Vector3(-3.45, 1.45, 2.2), '📡');

  return {
    root,
    useChairs: true,
    seatOffsetY: 0.08,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.85, 0, -1.15),
    girlHome: new THREE.Vector3(2.25, 0, -1.15),
    bossHomeYaw: 0.35,
    girlHomeYaw: -0.35,
    lv1Boss: new THREE.Vector3(-0.75, 0, 0.25),
    lv1Girl: new THREE.Vector3(1.15, 0, 0.25),
    meetCenter: new THREE.Vector3(0.2, 0, 1.05),
    distractionPos: new THREE.Vector3(-3.45, 1.0, 2.2),
    distractionBadge: badge,
    cctvMount: new THREE.Vector3(3.6, 2.85, -2.95),
    bonusSpots: [
      new THREE.Vector3(0.2, 1.35, 0.2),
      new THREE.Vector3(-1.8, 1.35, 1.45),
      new THREE.Vector3(2.2, 1.35, 1.45),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.55, 0, 0.65),
      enterYaw: Math.PI / 2,
      watchYaw: 1.08,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 機房門禁刷卡聲！快放手！',
      watchText: '👀 主管巡視 AI 機房！快裝忙！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'window',
      start: new THREE.Vector3(3.35, 0.88, -4.05),
      peek: new THREE.Vector3(1.85, 0.88, -4.05),
      end: new THREE.Vector3(0.35, 0.88, -4.05),
      enterYaw: -Math.PI / 2,
      watchYaw: 0,
      exitYaw: -Math.PI / 2,
      alertText: '👀 實驗室觀察窗有人走過！',
      watchText: '👀 有人從機房玻璃窗盯著看！',
    },
    setScreenMode: (m) => {
      bossDesk.setScreenMode(m);
      girlDesk.setScreenMode(m);
    },
    update: (dt, elapsed) => {
      badge.position.y = 1.45 + Math.sin(elapsed * 4.5) * 0.08;
      holoChip.rotation.y = elapsed * 1.4;
      holoChip.position.y = 1.55 + Math.sin(elapsed * 3.2) * 0.12;
      holoRing.rotation.z = elapsed * 1.2;
      ledMeshes.forEach((m, i) => {
        m.visible = Math.sin(elapsed * 5 + i * 1.1) > -0.35;
      });
    },
  };
}

// 8. Sakura Onsen Tatami Tea Room (WOVEN TATAMI + FLOOR CUSHIONS + SLIDING SHOJI DOORS + SAKURA TREE!)
function buildSakuraTatami() {
  const root = new THREE.Group();
  createBaseFloor(root, 'tatami', 8.4, 6.7, 0x6b4423);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('sakura_wall') });
  const door = createLeftWallWithDoor(root, wallMat, 0x9c6644, 0xf2c6d4);

  // Back wall split around CENTER SHOJI SLIDING DOORS (x from -1.0 to +1.4)
  addWallSeg(root, 3.1, 3.6, 0.24, -2.55, 1.8, -3.3, wallMat, false);
  addWallSeg(root, 2.85, 3.6, 0.24, 2.825, 1.8, -3.3, wallMat, false);
  addWallSeg(root, 2.4, 1.08, 0.24, 0.2, 3.06, -3.3, wallMat, false);

  // Exterior zen garden veranda behind shoji
  const engawa = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.3, 1.6),
    createToonMaterial(0xb07d52)
  );
  engawa.position.set(0.2, -0.15, -4.1);
  const gardenSky = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.2),
    new THREE.MeshBasicMaterial({ color: 0xffd6e7 })
  );
  gardenSky.position.set(0.2, 1.6, -4.85);
  root.add(engawa, gardenSky);

  // Shoji Lattice Texture + Twin Sliding Shoji Doors!
  const shojiTex = makeCanvasTex('shoji_door', 128, 256, (ctx) => {
    ctx.fillStyle = '#fff9f0';
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = '#9c6644';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 248);
    ctx.lineWidth = 4;
    for (let x = 32; x < 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 36; y < 256; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  });
  const shojiMat = createToonMaterial(0xffffff, { map: shojiTex });
  const shojiL = createCartoonMesh(new THREE.BoxGeometry(1.18, 2.48, 0.08), 0xffffff, {
    material: shojiMat,
    outlineThickness: 0.02,
  });
  shojiL.position.set(-0.39, 1.24, -3.26);
  const shojiR = createCartoonMesh(new THREE.BoxGeometry(1.18, 2.48, 0.08), 0xffffff, {
    material: shojiMat,
    outlineThickness: 0.02,
  });
  shojiR.position.set(0.79, 1.24, -3.26);
  root.add(shojiL, shojiR);

  const shojiCtrl = {
    setOpen: (t) => {
      const slide = Math.max(0, Math.min(1, t)) * 1.05;
      shojiL.position.x = -0.39 - slide;
      shojiR.position.x = 0.79 + slide;
    },
    setAlert: () => {},
    reset: () => {
      shojiL.position.x = -0.39;
      shojiR.position.x = 0.79;
    },
  };

  // Low Wooden Japanese Chabudai Tea Table + Matcha Teapot (Interactive Distraction Prop!)
  const lowTable = createCartoonMesh(new THREE.BoxGeometry(1.55, 0.1, 0.92), 0x8b4513, {
    outlineThickness: 0.024,
  });
  lowTable.position.set(0.2, 0.42, -0.5);
  [[-0.64, -0.36], [0.64, -0.36], [-0.64, 0.36], [0.64, 0.36]].forEach(([lx, lz]) => {
    const leg = createCartoonMesh(new THREE.BoxGeometry(0.09, 0.4, 0.09), 0x6f360d, {
      outlineThickness: 0.015,
    });
    leg.position.set(0.2 + lx, 0.2, -0.5 + lz);
    root.add(leg);
  });
  const teapot = createCartoonMesh(new THREE.SphereGeometry(0.16, 12, 10), 0x4d7c0f, {
    outlineScale: 1.12,
  });
  teapot.position.set(0.2, 0.6, -0.5);
  teapot.userData.isDistractionProp = true;
  root.add(lowTable, teapot);
  const badge = createInteractiveBadge(root, new THREE.Vector3(0.2, 1.28, -0.5), '🍵');

  // Red & Pink Zabuton Floor Cushions!
  [
    [-1.25, 0xdc2626],
    [1.65, 0xff7aa2],
  ].forEach(([cx, col]) => {
    const z = createCartoonMesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), col, {
      outlineThickness: 0.022,
    });
    z.position.set(cx, 0.07, -0.5);
    root.add(z);
  });

  // Glowing Japanese Paper Andon Lanterns & Blossoming 3D Sakura Tree!
  [-3.2, 3.35].forEach((lx) => {
    const lantern = createCartoonMesh(new THREE.BoxGeometry(0.45, 0.9, 0.45), 0xfff3c4, {
      outlineThickness: 0.02,
    });
    lantern.position.set(lx, 0.45, -2.6);
    root.add(lantern);
  });

  const trunk = createCartoonMesh(new THREE.CylinderGeometry(0.12, 0.18, 1.85, 8), 0x6f4e37, {
    outlineScale: 1.08,
  });
  trunk.position.set(3.2, 0.925, -1.65);
  root.add(trunk);
  [
    [3.2, 2.05, -1.65, 0.65, 0xff9ec7],
    [2.7, 1.85, -1.45, 0.48, 0xffb3d1],
    [3.6, 1.78, -1.5, 0.46, 0xff85b8],
  ].forEach(([bx, by, bz, r, col]) => {
    const bl = createCartoonMesh(new THREE.SphereGeometry(r, 12, 10), col, {
      outlineScale: 1.07,
    });
    bl.position.set(bx, by, bz);
    root.add(bl);
  });

  return {
    root,
    useChairs: false,
    seatOffsetY: -0.1, // Seated low on floor zabuton cushions!
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.25, 0, -0.5),
    girlHome: new THREE.Vector3(1.65, 0, -0.5),
    bossHomeYaw: 1.35,
    girlHomeYaw: -1.35,
    lv1Boss: new THREE.Vector3(-0.82, 0, 0.25),
    lv1Girl: new THREE.Vector3(1.22, 0, 0.25),
    meetCenter: new THREE.Vector3(0.2, 0, 1.1),
    distractionPos: new THREE.Vector3(0.2, 0.85, -0.5),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.35, 0.35),
      new THREE.Vector3(-1.9, 1.3, 1.3),
      new THREE.Vector3(2.2, 1.3, 1.3),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.5, 0, 0.65),
      enterYaw: Math.PI / 2,
      watchYaw: 1.05,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 和室側門有腳步聲！快坐端正！',
      watchText: '👀 有人進和室奉茶！快裝乖！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'elevator', // uses twin sliding shoji doors!
      start: new THREE.Vector3(0.2, 0, -4.15),
      peek: new THREE.Vector3(0.2, 0, -1.95),
      end: new THREE.Vector3(0.2, 0, -4.15),
      enterYaw: 0,
      watchYaw: 0,
      exitYaw: Math.PI,
      alertText: '🌸 後方和室拉門在動！快放手！',
      watchText: '👀 障子門拉開了！正在看裡面！',
      slideCtrl: shojiCtrl,
    },
    update: (dt, elapsed) => {
      badge.position.y = 1.28 + Math.sin(elapsed * 4.5) * 0.08;
    },
  };
}

// 9. Winter Ski Chalet Lounge (STONE FIREPLACE WITH 3D FLAMES + PLUSH VELVET SOFA + XMAS TREE!)
function buildWinterChalet() {
  const root = new THREE.Group();
  createBaseFloor(root, 'chalet', 8.4, 6.7, 0x166534);

  const wallMat = createToonMaterial(0xffffff, { map: createWallTex('log_cabin') });
  const door = createLeftWallWithDoor(root, wallMat, 0x7c2d12, 0x166534);
  createBackWallWithWindow(root, wallMat, 0x1e3a5f, 0x8b5a2b);

  // Cozy Stone Fireplace on back-left with Animated 3D Cartoon Flames!
  const hearth = createCartoonMesh(new THREE.BoxGeometry(1.9, 2.05, 0.88), 0x94a3b8, {
    outlineThickness: 0.03,
  });
  hearth.position.set(-2.25, 1.025, -2.72);
  const mantel = createCartoonMesh(new THREE.BoxGeometry(2.15, 0.16, 1.0), 0x78350f, {
    outlineThickness: 0.024,
  });
  mantel.position.set(-2.25, 2.08, -2.7);
  const firePit = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.95, 0.15),
    new THREE.MeshBasicMaterial({ color: 0x1c1917 })
  );
  firePit.position.set(-2.25, 0.52, -2.26);
  const flameOuter = createCartoonMesh(new THREE.ConeGeometry(0.38, 0.78, 8), 0xf97316, {
    outlineScale: 1.08,
    castShadow: false,
  });
  flameOuter.position.set(-2.25, 0.45, -2.2);
  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.52, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  flameInner.position.set(-2.25, 0.38, -2.14);
  root.add(hearth, mantel, firePit, flameOuter, flameInner);

  // Decorated 3D Christmas Tree on back-right!
  const tree = new THREE.Group();
  tree.position.set(3.25, 0, -2.25);
  const tTrunk = createCartoonMesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 8), 0x7c4a21, {
    outlineScale: 1.1,
  });
  tTrunk.position.y = 0.21;
  tree.add(tTrunk);
  [
    [0.85, 0.85, 0.72, 0x16a34a],
    [0.65, 0.78, 1.32, 0x22c55e],
    [0.44, 0.68, 1.84, 0x15803d],
  ].forEach(([r, h, y, col]) => {
    const cone = createCartoonMesh(new THREE.ConeGeometry(r, h, 10), col, { outlineScale: 1.07 });
    cone.position.y = y;
    tree.add(cone);
  });
  const star = createCartoonMesh(new THREE.OctahedronGeometry(0.18, 0), 0xfde047, {
    outlineScale: 1.15,
  });
  star.position.y = 2.28;
  tree.add(star);
  root.add(tree);

  // Festive Gift Box (Interactive Distraction Prop!)
  const gift = createCartoonMesh(new THREE.BoxGeometry(0.54, 0.48, 0.54), 0xdc2626, {
    outlineThickness: 0.022,
  });
  gift.position.set(2.45, 0.24, -2.05);
  gift.userData.isDistractionProp = true;
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.52, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  ribbon.position.copy(gift.position);
  root.add(gift, ribbon);
  const badge = createInteractiveBadge(root, new THREE.Vector3(2.45, 1.08, -2.05), '🎁');

  // Giant Cozy Plush Crimson Velvet Sofa (Boss & Girl sit on opposite ends!)
  const sofaSeat = createCartoonMesh(new THREE.BoxGeometry(3.15, 0.42, 0.92), 0xb91c1c, {
    outlineThickness: 0.028,
  });
  sofaSeat.position.set(0.2, 0.21, -0.95);
  const sofaBack = createCartoonMesh(new THREE.BoxGeometry(3.15, 0.68, 0.24), 0x991b1b, {
    outlineThickness: 0.028,
  });
  sofaBack.position.set(0.2, 0.72, -1.35);
  [-1.45, 1.85].forEach((ax) => {
    const arm = createCartoonMesh(new THREE.BoxGeometry(0.24, 0.55, 0.96), 0x991b1b, {
      outlineThickness: 0.024,
    });
    arm.position.set(ax, 0.42, -0.95);
    root.add(arm);
  });
  root.add(sofaSeat, sofaBack);

  // Cozy Green Festive Rug in front
  const rug = createCartoonMesh(new THREE.BoxGeometry(3.2, 0.04, 1.8), 0x15803d, {
    outlineThickness: 0.02,
    castShadow: false,
  });
  rug.position.set(0.2, 0.02, 0.95);
  root.add(rug);

  return {
    root,
    useChairs: false,
    seatOffsetY: 0.1,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-0.82, 0, -0.82),
    girlHome: new THREE.Vector3(1.22, 0, -0.82),
    bossHomeYaw: 0.15,
    girlHomeYaw: -0.15,
    lv1Boss: new THREE.Vector3(-0.55, 0, -0.58),
    lv1Girl: new THREE.Vector3(0.95, 0, -0.58),
    meetCenter: new THREE.Vector3(0.2, 0, 1.0),
    distractionPos: new THREE.Vector3(2.45, 0.6, -2.05),
    distractionBadge: badge,
    bonusSpots: [
      new THREE.Vector3(0.2, 1.35, 0.3),
      new THREE.Vector3(-1.8, 1.35, 1.35),
      new THREE.Vector3(2.1, 1.35, 1.35),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.85, 0, 0.25),
      inside: new THREE.Vector3(-2.45, 0, 0.6),
      enterYaw: Math.PI / 2,
      watchYaw: 1.05,
      exitYaw: -Math.PI / 2,
      alertText: '🚪 木屋大門被推開了！快放手！',
      watchText: '👀 同事帶雪花進木屋啦！快裝忙！',
      doorCtrl: door,
    },
    altPatrol: {
      type: 'window',
      start: new THREE.Vector3(3.35, 0.88, -4.05),
      peek: new THREE.Vector3(1.85, 0.88, -4.05),
      end: new THREE.Vector3(0.35, 0.88, -4.05),
      enterYaw: -Math.PI / 2,
      watchYaw: 0,
      exitYaw: -Math.PI / 2,
      alertText: '❄️ 雪景大窗有人在外面偷看！',
      watchText: '👀 有人從雪夜窗戶往裡瞄！',
    },
    update: (dt, elapsed) => {
      badge.position.y = 1.08 + Math.sin(elapsed * 4.5) * 0.08;
      flameOuter.scale.set(
        1 + Math.sin(elapsed * 14) * 0.12,
        1 + Math.cos(elapsed * 18) * 0.18,
        1
      );
      flameInner.scale.set(
        1 + Math.cos(elapsed * 20) * 0.14,
        1 + Math.sin(elapsed * 22) * 0.2,
        1
      );
      star.rotation.y = elapsed * 2.2;
    },
  };
}

// 10. New Year's Eve Rooftop Gala Stage (OPEN-AIR STARRY DANCEFLOOR + GIANT NEON 2027 ARCH + VIP ELEVATOR + CCTV!)
function buildNyeRooftopStage() {
  const root = new THREE.Group();
  createBaseFloor(root, 'disco', 8.8, 6.8, 0xfbbf24);

  createSkyscraperBackdrop(root, true);

  // Giant Glowing Neon "2027 ♥" Stage Arch at Back Center!
  [-1.95, 1.55].forEach((px) => {
    const col = createCartoonMesh(new THREE.CylinderGeometry(0.18, 0.22, 3.15, 12), 0xec4899, {
      outlineScale: 1.08,
    });
    col.position.set(px, 1.575, -2.85);
    root.add(col);
  });
  const signBoard = createCartoonMesh(new THREE.BoxGeometry(3.85, 1.05, 0.22), 0x1e1b4b, {
    outlineThickness: 0.028,
  });
  signBoard.position.set(-0.2, 2.85, -2.85);
  const neonFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 0.85),
    new THREE.MeshBasicMaterial({
      map: createSignTex('nye_2027', '#1e1b4b', '#ff4d88', '✨ 2027 ♥ ✨', 'VIP 跨年派對', '#fde047', '#f472b6'),
    })
  );
  neonFace.position.set(-0.2, 2.85, -2.72);
  root.add(signBoard, neonFace);

  // VIP Rooftop Glass Elevator Pod on Back-Right (x = +2.85, z = -2.85)
  const podFrame = createCartoonMesh(new THREE.BoxGeometry(2.1, 2.8, 0.26), 0xfbbf24, {
    outlineThickness: 0.026,
  });
  podFrame.position.set(2.85, 1.4, -3.55);
  const gDoorL = createCartoonMesh(new THREE.BoxGeometry(0.88, 2.45, 0.08), 0x93c5fd, {
    outlineThickness: 0.018,
  });
  gDoorL.position.set(2.41, 1.225, -2.85);
  const gDoorR = createCartoonMesh(new THREE.BoxGeometry(0.88, 2.45, 0.08), 0x93c5fd, {
    outlineThickness: 0.018,
  });
  gDoorR.position.set(3.29, 1.225, -2.85);
  root.add(podFrame, gDoorL, gDoorR);

  const vipElevCtrl = {
    setOpen: (t) => {
      const slide = Math.max(0, Math.min(1, t)) * 0.78;
      gDoorL.position.x = 2.41 - slide;
      gDoorR.position.x = 3.29 + slide;
    },
    setAlert: () => {},
    reset: () => {
      gDoorL.position.x = 2.41;
      gDoorR.position.x = 3.29;
    },
  };

  // Champagne Bar Podiums & Golden VIP Velvet Stanchion Ropes
  [-1.95, 2.35].forEach((sx, idx) => {
    const pod = createCartoonMesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.36, 16),
      idx === 0 ? 0x6d28d9 : 0xec4899,
      { outlineScale: 1.07 }
    );
    pod.position.set(sx, 0.18, -0.45);
    root.add(pod);
  });

  // Glowing Sparkler Stand (Interactive Distraction Prop!)
  const sparkStand = createCartoonMesh(new THREE.CylinderGeometry(0.2, 0.26, 0.92, 10), 0xfbbf24, {
    outlineScale: 1.08,
  });
  sparkStand.position.set(-3.25, 0.46, 1.6);
  sparkStand.userData.isDistractionProp = true;
  root.add(sparkStand);
  const badge = createInteractiveBadge(root, new THREE.Vector3(-3.25, 1.45, 1.6), '🎆');

  // Disco Ball overhead
  const discoBall = createCartoonMesh(new THREE.IcosahedronGeometry(0.36, 1), 0xf8fafc, {
    outlineScale: 1.08,
  });
  discoBall.position.set(0.2, 3.35, -0.4);
  root.add(discoBall);

  return {
    root,
    useChairs: false,
    seatOffsetY: 0.12,
    hasAisleDesks: false,
    bossHome: new THREE.Vector3(-1.95, 0, -0.45),
    girlHome: new THREE.Vector3(2.35, 0, -0.45),
    bossHomeYaw: 0.55,
    girlHomeYaw: -0.55,
    lv1Boss: new THREE.Vector3(-1.05, 0, 0.25),
    lv1Girl: new THREE.Vector3(1.45, 0, 0.25),
    meetCenter: new THREE.Vector3(0.2, 0, 0.95),
    distractionPos: new THREE.Vector3(-3.25, 1.0, 1.6),
    distractionBadge: badge,
    cctvMount: new THREE.Vector3(-3.45, 2.95, -2.85),
    bonusSpots: [
      new THREE.Vector3(0.2, 1.35, -0.6),
      new THREE.Vector3(-1.8, 1.35, 1.4),
      new THREE.Vector3(2.1, 1.35, 1.4),
    ],
    doorPatrol: {
      outside: new THREE.Vector3(-4.95, 0, 0.45),
      inside: new THREE.Vector3(-2.55, 0, 0.65),
      enterYaw: Math.PI / 2,
      watchYaw: 1.0,
      exitYaw: -Math.PI / 2,
      alertText: '🎉 紅毯入口有賓客上台了！快放手！',
      watchText: '👀 VIP 賓客正在看舞台！快裝鎮定！',
      doorCtrl: null,
    },
    altPatrol: {
      type: 'elevator',
      start: new THREE.Vector3(2.85, 0, -3.7),
      peek: new THREE.Vector3(2.65, 0, -1.65),
      end: new THREE.Vector3(2.85, 0, -3.7),
      enterYaw: 0,
      watchYaw: -0.55,
      exitYaw: Math.PI,
      alertText: '🛗 VIP 頂樓電梯「叮！」門開了！',
      watchText: '👀 主管搭 VIP 電梯直達派對現場！',
      slideCtrl: vipElevCtrl,
    },
    update: (dt, elapsed) => {
      badge.position.y = 1.45 + Math.sin(elapsed * 4.5) * 0.08;
      discoBall.rotation.y = elapsed * 1.8;
    },
  };
}

const VENUE_BUILDERS = {
  hq_office: buildHqOffice,
  espresso_cafe: buildEspressoCafe,
  glass_boardroom: buildGlassBoardroom,
  skyline_rooftop: buildSkylineRooftop,
  pantry_lounge: buildPantryLounge,
  elevator_lobby: buildElevatorLobby,
  gpu_server_lab: buildGpuServerLab,
  sakura_tatami: buildSakuraTatami,
  winter_chalet: buildWinterChalet,
  nye_rooftop_stage: buildNyeRooftopStage,
};

export function createVenueManager(scene) {
  const container = new THREE.Group();
  scene.add(container);
  const built = new Map();
  let activeVenue = null;
  let activeId = null;

  function activate(venueId) {
    if (activeId === venueId && activeVenue) return activeVenue;
    if (activeVenue) {
      activeVenue.root.visible = false;
      if (activeVenue.doorPatrol?.doorCtrl) activeVenue.doorPatrol.doorCtrl.reset();
      if (activeVenue.altPatrol?.slideCtrl) activeVenue.altPatrol.slideCtrl.reset();
    }
    if (!built.has(venueId)) {
      const builder = VENUE_BUILDERS[venueId] || buildHqOffice;
      const v = builder();
      container.add(v.root);
      built.set(venueId, v);
    }
    activeVenue = built.get(venueId);
    activeVenue.root.visible = true;
    activeId = venueId;
    return activeVenue;
  }

  return {
    activate,
    getActive: () => activeVenue,
    getActiveId: () => activeId,
  };
}
