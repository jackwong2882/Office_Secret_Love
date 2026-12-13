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

const windowTexCache = new Map();
function createWindowBackdropTexture(style = 'clouds') {
  if (windowTexCache.has(style)) return windowTexCache.get(style);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');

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

  ctx.fillStyle = '#8b6a4e';
  ctx.fillRect(0, 168, 256, 24);
  ctx.fillStyle = '#6c5039';
  ctx.fillRect(0, 166, 256, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  windowTexCache.set(style, tex);
  return tex;
}

// === CACHED PROCEDURAL 3D ROOM TEXTURES (9 DISTINCT OFFICE STYLES) ===
const floorTexCache = new Map();
function getFloorTexture(roomStyle) {
  if (floorTexCache.has(roomStyle)) return floorTexCache.get(roomStyle);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  if (roomStyle === 'cafe') {
    // Cozy cream & terracotta checkerboard tiles
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f6e2c8' : '#c87d55';
        ctx.fillRect(x * 32, y * 32, 32, 32);
      }
    }
  } else if (roomStyle === 'botanical') {
    // Pale Scandinavian birch wood planks
    ctx.fillStyle = '#f3dfc1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#dec096';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const y = i * 28;
      const jx = ((i * 89) % 200) + 20;
      ctx.beginPath();
      ctx.moveTo(jx, y);
      ctx.lineTo(jx, y + 28);
      ctx.stroke();
    }
  } else if (roomStyle === 'sakura') {
    // Traditional Japanese woven green tatami mats with dark green border bands
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 2; x++) {
        const px = x * 128;
        const py = y * 64;
        ctx.fillStyle = (x + y) % 2 === 0 ? '#cfe2a9' : '#c3d89b';
        ctx.fillRect(px, py, 128, 64);
        ctx.strokeStyle = 'rgba(130,152,85,0.3)';
        ctx.lineWidth = 1;
        for (let l = 4; l < 64; l += 6) {
          ctx.beginPath();
          ctx.moveTo(px, py + l);
          ctx.lineTo(px + 128, py + l);
          ctx.stroke();
        }
        ctx.fillStyle = '#4f6f44';
        ctx.fillRect(px, py, 128, 5);
        ctx.fillRect(px, py + 59, 128, 5);
        ctx.strokeStyle = '#3c5733';
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, 128, 64);
      }
    }
  } else if (roomStyle === 'tech') {
    // Sleek dark slate studio grid with subtle cyan highlights
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(64, 64, 32, 32);
    ctx.fillRect(160, 160, 32, 32);
  } else if (roomStyle === 'executive') {
    // Polished cream & warm gold-veined marble tiles
    ctx.fillStyle = '#f8f1e4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#e2c99d';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.38)';
    ctx.lineWidth = 2;
    [[12, 24, 58, 54], [74, 96, 122, 118], [140, 20, 220, 60], [160, 148, 240, 215]].forEach(
      ([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 18, x2, y2);
        ctx.stroke();
      }
    );
  } else if (roomStyle === 'halloween') {
    // Dark plum-walnut wood planks
    ctx.fillStyle = '#5c415d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#3f2a42';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(249, 115, 22, 0.14)';
    ctx.fillRect(0, 0, 256, 16);
  } else if (roomStyle === 'xmas') {
    // Cozy warm cabin timber planks with festive green/red edge trim
    ctx.fillStyle = '#c88c58';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#9c6436';
    ctx.lineWidth = 2.5;
    for (let y = 0; y < 256; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1f6f4a';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
  } else if (roomStyle === 'party') {
    // Midnight navy starry dancefloor tiles
    ctx.fillStyle = '#252659';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#2e306e' : '#212250';
        ctx.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      }
    }
    const dots = ['#ff4d88', '#ffd166', '#38bdf8', '#4ade80'];
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = dots[i % dots.length];
      ctx.beginPath();
      ctx.arc((i * 47 + 16) % 240, (i * 71 + 20) % 240, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // classic: warm honey oak wood planks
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
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  floorTexCache.set(roomStyle, tex);
  return tex;
}

const wallTexCache = new Map();
function getWallTexture(roomStyle) {
  if (wallTexCache.has(roomStyle)) return wallTexCache.get(roomStyle);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Note: y=0 is ceiling (v=1), y=256 is floor (v=0) thanks to alignWallBoxUVs!
  if (roomStyle === 'cafe') {
    // Warm cream plaster upper + terracotta brick wainscot lower
    ctx.fillStyle = '#fff3e2';
    ctx.fillRect(0, 0, 256, 170);
    ctx.fillStyle = '#c86d4a';
    ctx.fillRect(0, 170, 256, 86);
    ctx.strokeStyle = '#f2d9bf';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const by = 170 + row * 18;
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
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(0, 164, 256, 8);
  } else if (roomStyle === 'botanical') {
    // Sage-green pastel stripes + pale birch lower wainscot
    ctx.fillStyle = '#e7f5ea';
    ctx.fillRect(0, 0, 256, 178);
    ctx.fillStyle = 'rgba(116, 168, 134, 0.22)';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 14, 178);
    }
    ctx.fillStyle = '#ebd4b0';
    ctx.fillRect(0, 178, 256, 78);
    ctx.fillStyle = '#c7a474';
    ctx.fillRect(0, 172, 256, 7);
  } else if (roomStyle === 'sakura') {
    // Soft sakura pink wall + floating cherry petals + warm shoji wood trim
    ctx.fillStyle = '#ffeef4';
    ctx.fillRect(0, 0, 256, 180);
    ctx.fillStyle = '#ff9ec7';
    [
      [34, 48], [96, 82], [156, 42], [218, 96], [62, 134], [186, 142],
    ].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.ellipse(px, py, 7, 4, 0.6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#e6c69c';
    ctx.fillRect(0, 180, 256, 76);
    ctx.fillStyle = '#9c6b45';
    ctx.fillRect(0, 174, 256, 7);
    ctx.fillRect(0, 0, 256, 10);
  } else if (roomStyle === 'tech') {
    // Sleek slate-gray studio wall panels with glowing cyan accent strip
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 64) {
      ctx.strokeRect(x, 0, 64, 172);
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 172, 256, 84);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 168, 256, 6);
  } else if (roomStyle === 'executive') {
    // Navy executive wallpaper + gold molding + rich mahogany lower wainscot
    ctx.fillStyle = '#2d3b66';
    ctx.fillRect(0, 0, 256, 168);
    ctx.fillStyle = '#e6b84c';
    ctx.fillRect(0, 164, 256, 8);
    ctx.fillStyle = '#6b321d';
    ctx.fillRect(0, 172, 256, 84);
    ctx.strokeStyle = '#8b462a';
    ctx.lineWidth = 3;
    for (let x = 10; x < 256; x += 64) {
      ctx.strokeRect(x, 182, 44, 62);
    }
  } else if (roomStyle === 'halloween') {
    // Cute purple striped spooky wallpaper + charcoal base
    ctx.fillStyle = '#ebe0ff';
    ctx.fillRect(0, 0, 256, 180);
    ctx.fillStyle = 'rgba(139, 92, 246, 0.25)';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 16, 180);
    }
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(0, 180, 256, 76);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 175, 256, 6);
  } else if (roomStyle === 'xmas') {
    // Cozy cabin timber upper + holiday pine & crimson tartan lower
    ctx.fillStyle = '#fff4e3';
    ctx.fillRect(0, 0, 256, 170);
    ctx.fillStyle = '#1f6f4a';
    ctx.fillRect(0, 170, 256, 86);
    ctx.fillStyle = 'rgba(200, 62, 59, 0.55)';
    for (let x = 0; x < 256; x += 48) {
      ctx.fillRect(x, 170, 12, 86);
    }
    ctx.fillRect(0, 206, 256, 10);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 164, 256, 7);
  } else if (roomStyle === 'party') {
    // Midnight indigo starry wallpaper + golden fairy-light dots at top
    ctx.fillStyle = '#332d69';
    ctx.fillRect(0, 0, 256, 176);
    ctx.fillStyle = '#fde047';
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 18 + (x % 64 === 16 ? 8 : 0), 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    [[36, 80], [92, 56], [150, 96], [214, 66]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#581c87';
    ctx.fillRect(0, 176, 256, 80);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(0, 171, 256, 6);
  } else {
    // classic: warm cream pastel stripe + clean baseboard
    ctx.fillStyle = '#fff4df';
    ctx.fillRect(0, 0, 256, 232);
    ctx.fillStyle = 'rgba(244, 212, 168, 0.35)';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 14, 232);
    }
    ctx.fillStyle = '#e5c69d';
    ctx.fillRect(0, 232, 256, 24);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  wallTexCache.set(roomStyle, tex);
  return tex;
}

const rugTexCache = new Map();
function getRugTexture(roomStyle = 'classic') {
  if (rugTexCache.has(roomStyle)) return rugTexCache.get(roomStyle);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');

  const palettes = {
    classic: ['#f28c99', '#ffd97d', '#6ec6c2'],
    cafe: ['#a47148', '#f6e2c8', '#d97706'],
    botanical: ['#6eb387', '#fef3c7', '#3b7a57'],
    sakura: ['#ff9ec7', '#fff0f6', '#fb7185'],
    tech: ['#0284c7', '#e0f2fe', '#0f172a'],
    executive: ['#881337', '#fbbf24', '#450a0a'],
    halloween: ['#7c3aed', '#fb923c', '#2e1065'],
    xmas: ['#c83e3b', '#fef08a', '#166534'],
    party: ['#db2777', '#fde047', '#4338ca'],
  };
  const [bg, border, diamond] = palettes[roomStyle] || palettes.classic;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 96);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 108, 76);
  ctx.fillStyle = diamond;
  ctx.beginPath();
  ctx.moveTo(64, 22);
  ctx.lineTo(94, 48);
  ctx.lineTo(64, 74);
  ctx.lineTo(34, 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff9f0';
  ctx.beginPath();
  ctx.arc(64, 48, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  rugTexCache.set(roomStyle, tex);
  return tex;
}

function createWallArtTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 136;
  const ctx = c.getContext('2d');

  if (kind === 'cafe') {
    ctx.fillStyle = '#29322c';
    ctx.fillRect(0, 0, 192, 136);
    ctx.strokeStyle = '#e6c38d';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 176, 120);
    ctx.fillStyle = '#ffe599';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☕ CAFE', 96, 56);
    ctx.fillStyle = '#ffadc6';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('♥ LOVE LATTE', 96, 94);
  } else if (kind === 'botanical') {
    ctx.fillStyle = '#f8faf4';
    ctx.fillRect(0, 0, 192, 136);
    ctx.fillStyle = '#4f9d69';
    ctx.beginPath();
    ctx.ellipse(76, 72, 26, 40, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#74c69d';
    ctx.beginPath();
    ctx.ellipse(116, 68, 22, 34, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'sakura') {
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, 192, 136);
    ctx.fillStyle = '#ff9ec7';
    ctx.beginPath();
    ctx.arc(60, 42, 18, 0, Math.PI * 2);
    ctx.arc(132, 92, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d2026';
    ctx.font = 'bold 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText('春 ・ 戀', 96, 80);
  } else if (kind === 'tech') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 192, 136);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, 192, 20);
    const cols = ['#fb7185', '#facc15', '#34d399'];
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(14 + col * 58, 28, 48, 96);
      ctx.fillStyle = cols[col];
      ctx.fillRect(20 + col * 58, 36, 36, 18);
      ctx.fillRect(20 + col * 58, 62, 36, 18);
    }
  } else if (kind === 'executive') {
    const g = ctx.createLinearGradient(0, 0, 0, 136);
    g.addColorStop(0, '#ff8e72');
    g.addColorStop(1, '#ffe08a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 192, 136);
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(138, 44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2c40';
    ctx.beginPath();
    ctx.moveTo(0, 136);
    ctx.lineTo(62, 68);
    ctx.lineTo(124, 136);
    ctx.moveTo(78, 136);
    ctx.lineTo(142, 76);
    ctx.lineTo(192, 136);
    ctx.fill();
  } else if (kind === 'halloween') {
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(0, 0, 192, 136);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(46, 40, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(114, 68, 22, Math.PI, 0);
    ctx.lineTo(136, 108);
    ctx.lineTo(92, 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(106, 68, 3.5, 0, Math.PI * 2);
    ctx.arc(122, 68, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'party') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, 192, 136);
    ctx.strokeStyle = '#ff4d88';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 176, 120);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('2027 ♥', 96, 80);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Align wall segment box UVs in world space so wainscoting, trim & wallpaper patterns match seamlessly across window/door cuts!
 */
function alignWallBoxUVs(geo, cx, cy, cz, isLeftWall) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wy = cy + pos.getY(i);
    const wz = cz + pos.getZ(i);
    const u = isLeftWall ? (wz + 3.4) * 0.294 : (wx + 4.1) * 0.294;
    const v = Math.max(0, Math.min(1, wy / 3.6));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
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
 * Create compact low-profile office desk sharing dynamic theme materials.
 */
function createDeskUnit(screenWorkTex, screenLoveTex, deskTopMat, deskDrawerMat) {
  const desk = new THREE.Group();

  const top = createCartoonMesh(
    new THREE.BoxGeometry(1.48, 0.09, 0.76),
    0xf2cd8f,
    { material: deskTopMat, outlineThickness: 0.028 }
  );
  top.position.y = 0.66;
  desk.add(top);

  const drawer = createCartoonMesh(
    new THREE.BoxGeometry(0.42, 0.62, 0.68),
    0x79b8b4,
    { material: deskDrawerMat, outlineThickness: 0.026 }
  );
  drawer.position.set(0.48, 0.31, 0);
  desk.add(drawer);

  const leg = createCartoonMesh(
    new THREE.BoxGeometry(0.11, 0.62, 0.68),
    0xe5b872,
    { material: deskTopMat, outlineThickness: 0.022 }
  );
  leg.position.set(-0.64, 0.31, 0);
  desk.add(leg);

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

  const kb = createCartoonMesh(
    new THREE.BoxGeometry(0.5, 0.04, 0.2),
    0xeef3f8,
    { outlineThickness: 0.016 }
  );
  kb.position.set(-0.06, 0.725, 0.12);
  desk.add(kb);

  const mug = createCartoonMesh(
    new THREE.CylinderGeometry(0.072, 0.068, 0.13, 10),
    0xffffff,
    { outlineScale: 1.15 }
  );
  mug.position.set(-0.48, 0.77, 0.16);
  desk.add(mug);

  const plant = createPlant(0.68);
  plant.position.set(-0.52, 0.705, -0.18);
  desk.add(plant);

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

function createFramedWallArt(frameColor, artTex, w = 1.24, h = 0.88) {
  const g = new THREE.Group();
  const frame = createCartoonMesh(new THREE.BoxGeometry(w, h, 0.08), frameColor, {
    outlineThickness: 0.022,
  });
  g.add(frame);
  const canvasPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.14, h - 0.14),
    new THREE.MeshBasicMaterial({ map: artTex })
  );
  canvasPlane.position.z = 0.045;
  g.add(canvasPlane);
  g.position.set(-1.15, 2.25, -3.14);
  return g;
}

/**
 * Build 9 distinct safe-anchored room decor themes (zero clipping with doors, windows, desks, or characters!)
 */
function buildRoomDecorGroups(office) {
  const groups = {};

  // 1. CLASSIC: Corkboard + sticky notes + corner succulent
  const classic = new THREE.Group();
  const cork = createCartoonMesh(new THREE.BoxGeometry(1.25, 0.88, 0.08), 0xd79f68, {
    outlineThickness: 0.024,
  });
  cork.position.set(-1.15, 2.25, -3.14);
  classic.add(cork);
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
    classic.add(note);
  });
  const classicPlant = createPlant(1.15);
  classicPlant.position.set(-2.9, 1.52, -2.55);
  classic.add(classicPlant);
  office.add(classic);
  groups.classic = classic;

  // 2. CAFE: Chalkboard menu + Espresso Machine & cups on cabinet + hanging globe lights
  const cafe = new THREE.Group();
  cafe.add(createFramedWallArt(0x8d5524, createWallArtTexture('cafe')));
  const machine = createCartoonMesh(new THREE.BoxGeometry(0.42, 0.42, 0.36), 0xd94848, {
    outlineThickness: 0.02,
  });
  machine.position.set(-2.96, 1.73, -2.55);
  cafe.add(machine);
  const cup1 = createCartoonMesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.13, 10),
    0xffffff,
    { outlineScale: 1.15 }
  );
  cup1.position.set(-2.64, 1.59, -2.45);
  const cup2 = createCartoonMesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.13, 10),
    0xffadc6,
    { outlineScale: 1.15 }
  );
  cup2.position.set(-2.64, 1.72, -2.45);
  cafe.add(cup1, cup2);
  for (let i = 0; i < 5; i++) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe066 })
    );
    bulb.position.set(-2.3 + i * 0.85, 3.24, -3.12);
    cafe.add(bulb);
  }
  cafe.visible = false;
  office.add(cafe);
  groups.cafe = cafe;

  // 3. BOTANICAL: Leaf artwork + Tall Fiddle-Leaf indoor tree on cabinet + top ivy leaves
  const botanical = new THREE.Group();
  botanical.add(createFramedWallArt(0xb08968, createWallArtTexture('botanical')));
  const treePot = createCartoonMesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.32, 12),
    0xd47b50,
    { outlineScale: 1.09 }
  );
  treePot.position.set(-2.9, 1.68, -2.55);
  botanical.add(treePot);
  const trunk = createCartoonMesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8),
    0x7c5338,
    { outlineScale: 1.15 }
  );
  trunk.position.set(-2.9, 2.05, -2.55);
  botanical.add(trunk);
  [
    [-2.9, 2.48, -2.55, 0.25, 0x4f9d69],
    [-2.74, 2.34, -2.48, 0.2, 0x74c69d],
    [-3.06, 2.32, -2.6, 0.2, 0x52b788],
  ].forEach(([x, y, z, r, col]) => {
    const lf = createCartoonMesh(new THREE.SphereGeometry(r, 10, 10), col, {
      outlineScale: 1.1,
    });
    lf.position.set(x, y, z);
    botanical.add(lf);
  });
  for (let i = 0; i < 6; i++) {
    const ivy = createCartoonMesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      i % 2 === 0 ? 0x52b788 : 0x74c69d,
      { outlineScale: 1.12 }
    );
    ivy.position.set(-2.4 + i * 0.75, 3.26, -3.13);
    botanical.add(ivy);
  }
  botanical.visible = false;
  office.add(botanical);
  groups.botanical = botanical;

  // 4. SAKURA: Japanese hanging scroll + sakura branch vase + pink lanterns
  const sakura = new THREE.Group();
  sakura.add(createFramedWallArt(0x9c6b45, createWallArtTexture('sakura'), 0.96, 1.02));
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
  for (let i = 0; i < 4; i++) {
    const lantern = createCartoonMesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.24, 12),
      i % 2 === 0 ? 0xff85b3 : 0xfff0f6,
      { outlineScale: 1.1 }
    );
    lantern.position.set(-2.1 + i * 1.05, 3.22, -3.12);
    sakura.add(lantern);
  }
  sakura.visible = false;
  office.add(sakura);
  groups.sakura = sakura;

  // 5. TECH: Agile Kanban whiteboard + Mini Server Rack Tower with cyan LEDs + LED strip
  const tech = new THREE.Group();
  tech.add(createFramedWallArt(0x475569, createWallArtTexture('tech')));
  const rack = createCartoonMesh(new THREE.BoxGeometry(0.46, 0.72, 0.44), 0x1e293b, {
    outlineThickness: 0.02,
  });
  rack.position.set(-2.9, 1.88, -2.55);
  tech.add(rack);
  [1.7, 1.9, 2.1].forEach((ly, idx) => {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.04, 0.03),
      new THREE.MeshBasicMaterial({ color: idx === 1 ? 0x4ade80 : 0x38bdf8 })
    );
    led.position.set(-2.9, ly, -2.31);
    tech.add(led);
  });
  const topLed = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.06, 0.05),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  topLed.position.set(-0.6, 3.28, -3.14);
  tech.add(topLed);
  tech.visible = false;
  office.add(tech);
  groups.tech = tech;

  // 6. EXECUTIVE: Gold-framed mountain sunset painting + Bookshelf & golden globe on cabinet
  const executive = new THREE.Group();
  executive.add(createFramedWallArt(0xd4a017, createWallArtTexture('executive')));
  const bookColors = [0xb91c1c, 0x1d4ed8, 0x15803d, 0xd97706];
  bookColors.forEach((col, i) => {
    const bk = createCartoonMesh(new THREE.BoxGeometry(0.09, 0.34, 0.24), col, {
      outlineThickness: 0.012,
    });
    bk.position.set(-3.08 + i * 0.1, 1.69, -2.58);
    executive.add(bk);
  });
  const globeStand = createCartoonMesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.14, 10),
    0xd4a017,
    { outlineScale: 1.15 }
  );
  globeStand.position.set(-2.62, 1.59, -2.48);
  const globe = createCartoonMesh(new THREE.SphereGeometry(0.14, 12, 12), 0x38bdf8, {
    outlineScale: 1.1,
  });
  globe.position.set(-2.62, 1.78, -2.48);
  executive.add(globeStand, globe);
  executive.visible = false;
  office.add(executive);
  groups.executive = executive;

  // 7. HALLOWEEN: Ghost painting + Jack-o'-lantern + purple witch hat + orange/purple bunting
  const halloween = new THREE.Group();
  halloween.add(createFramedWallArt(0x4c1d95, createWallArtTexture('halloween')));
  const pumpkin = createCartoonMesh(new THREE.SphereGeometry(0.26, 14, 12), 0xff7b29, {
    outlineScale: 1.09,
  });
  pumpkin.scale.set(1.18, 0.88, 1.12);
  pumpkin.position.set(-2.9, 1.75, -2.55);
  halloween.add(pumpkin);
  const stem = createCartoonMesh(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 8), 0x4d7c0f, {
    outlineScale: 1.18,
  });
  stem.position.set(-2.9, 2.01, -2.55);
  halloween.add(stem);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
  [-0.08, 0.08].forEach((ox) => {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.04, 6), glowMat);
    eye.position.set(-2.9 + ox, 1.79, -2.26);
    halloween.add(eye);
  });
  for (let i = 0; i < 6; i++) {
    const flag = createCartoonMesh(
      new THREE.ConeGeometry(0.14, 0.24, 3),
      i % 2 === 0 ? 0xff7b29 : 0x8b5cf6,
      { outlineScale: 1.12 }
    );
    flag.rotation.x = Math.PI;
    flag.position.set(-2.2 + i * 0.85, 3.22, -3.14);
    halloween.add(flag);
  }
  halloween.visible = false;
  office.add(halloween);
  groups.halloween = halloween;

  // 8. XMAS: Wreath + 3-tier Christmas tree with baubles + gift box behind partition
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
  [
    [-2.74, 1.85, -2.35, 0xef4444],
    [-3.05, 2.02, -2.42, 0xfbbf24],
    [-2.86, 2.22, -2.35, 0x38bdf8],
  ].forEach(([bx, by, bz, col]) => {
    const bauble = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: col })
    );
    bauble.position.set(bx, by, bz);
    xmas.add(bauble);
  });
  const wreath = createCartoonMesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), 0x2f9e5a, {
    outlineScale: 1.12,
  });
  wreath.position.set(-1.15, 2.28, -3.13);
  xmas.add(wreath);
  const bow = createCartoonMesh(new THREE.SphereGeometry(0.09, 8, 8), 0xef4444, {
    outlineScale: 1.16,
  });
  bow.position.set(-1.15, 2.02, -3.07);
  xmas.add(bow);
  const gift = createCartoonMesh(new THREE.BoxGeometry(0.38, 0.36, 0.38), 0xef4444, {
    outlineThickness: 0.02,
  });
  gift.position.set(-2.22, 0.18, -2.62);
  xmas.add(gift);
  xmas.visible = false;
  office.add(xmas);
  groups.xmas = xmas;

  // 9. PARTY: Neon 2027 ♥ sign + Balloon bouquet + Gold star trophy + rainbow bunting
  const party = new THREE.Group();
  party.add(createFramedWallArt(0xfbbf24, createWallArtTexture('party')));
  const partyCols = [0xff4d88, 0xffd166, 0x38bdf8, 0x4ade80, 0xf472b6, 0xfacc15];
  for (let i = 0; i < 6; i++) {
    const flag = createCartoonMesh(new THREE.ConeGeometry(0.15, 0.26, 3), partyCols[i], {
      outlineScale: 1.12,
    });
    flag.rotation.x = Math.PI;
    flag.position.set(-2.2 + i * 0.85, 3.22, -3.14);
    party.add(flag);
  }
  const trophy = createCartoonMesh(new THREE.OctahedronGeometry(0.2, 0), 0xffd43b, {
    outlineScale: 1.1,
  });
  trophy.position.set(-2.9, 1.76, -2.55);
  party.add(trophy);
  [
    [-2.74, 2.28, -2.55, 0xff4d88],
    [-3.04, 2.38, -2.48, 0x38bdf8],
    [-2.88, 2.48, -2.64, 0xfacc15],
  ].forEach(([bx, by, bz, col]) => {
    const bal = createCartoonMesh(new THREE.SphereGeometry(0.16, 10, 10), col, {
      outlineScale: 1.1,
    });
    bal.scale.set(0.95, 1.15, 0.95);
    bal.position.set(bx, by, bz);
    party.add(bal);
  });
  party.visible = false;
  office.add(party);
  groups.party = party;

  return groups;
}

/**
 * Builds the entire cozy 3D isometric cartoon office scene with 9 dynamic room backgrounds,
 * real hollow window & doorway openings, exterior corridor vestibule, blackout spotlight, and zero clipping.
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

  const warmLamp = new THREE.PointLight(0xffb56b, 0, 11);
  warmLamp.position.set(0.35, 2.5, 0.4);
  scene.add(warmLamp);

  const blackoutSpot = new THREE.SpotLight(0xff9ec4, 0, 15, Math.PI / 4, 0.45);
  blackoutSpot.position.set(0.35, 5.2, 2.4);
  blackoutSpot.target.position.set(0.35, 0.8, 0.5);
  scene.add(blackoutSpot);
  scene.add(blackoutSpot.target);

  // Shared Dynamic Materials across room styles
  const floorMat = createToonMaterial(0xffffff, { map: getFloorTexture('classic') });
  const wallMat = createToonMaterial(0xffffff, { map: getWallTexture('classic') });
  const rugMat = createToonMaterial(0xffffff, { map: getRugTexture('classic') });
  const partitionMat = createToonMaterial(0x7ec5c0);
  const deskTopMat = createToonMaterial(0xf2cd8f);
  const deskDrawerMat = createToonMaterial(0x79b8b4);
  const cabinetMat = createToonMaterial(0xf59ea9);
  const trimMat = createToonMaterial(0xead6b8);

  // Floor diorama base (x: -4.1..+4.1, z: -3.4..+3.4)
  const floor = createCartoonMesh(
    new THREE.BoxGeometry(8.2, 0.34, 6.8),
    0xffffff,
    { material: floorMat, outlineThickness: 0.05, castShadow: false, receiveShadow: true }
  );
  floor.position.set(0, -0.17, 0);
  office.add(floor);

  // Cozy rug inside doorway path
  const rug = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.03, 1.0), rugMat);
  rug.position.set(-2.55, 0.016, 0.45);
  rug.receiveShadow = true;
  office.add(rug);

  // === BACK WALL WITH REAL HOLLOW 3D WINDOW OPENING (x: 1.03..2.67, y: 1.54..2.76 at z = -3.3) ===
  const backLeftGeo = new THREE.BoxGeometry(5.13, 3.6, 0.24);
  alignWallBoxUVs(backLeftGeo, -1.535, 1.8, -3.3, false);
  const backLeft = createCartoonMesh(backLeftGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  backLeft.position.set(-1.535, 1.8, -3.3);
  office.add(backLeft);

  const backRightGeo = new THREE.BoxGeometry(1.43, 3.6, 0.24);
  alignWallBoxUVs(backRightGeo, 3.385, 1.8, -3.3, false);
  const backRight = createCartoonMesh(backRightGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  backRight.position.set(3.385, 1.8, -3.3);
  office.add(backRight);

  const backBelowGeo = new THREE.BoxGeometry(1.64, 1.54, 0.24);
  alignWallBoxUVs(backBelowGeo, 1.85, 0.77, -3.3, false);
  const backBelowWin = createCartoonMesh(backBelowGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  backBelowWin.position.set(1.85, 0.77, -3.3);
  office.add(backBelowWin);

  const backAboveGeo = new THREE.BoxGeometry(1.64, 0.84, 0.24);
  alignWallBoxUVs(backAboveGeo, 1.85, 3.18, -3.3, false);
  const backAboveWin = createCartoonMesh(backAboveGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  backAboveWin.position.set(1.85, 3.18, -3.3);
  office.add(backAboveWin);

  // Clean outer silhouette trim on back wall
  const backTopTrim = createCartoonMesh(
    new THREE.BoxGeometry(8.26, 0.1, 0.28),
    0xead6b8,
    { material: trimMat, outlineThickness: 0.03, castShadow: false }
  );
  backTopTrim.position.set(0, 3.63, -3.3);
  office.add(backTopTrim);

  const rightCornerTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 3.68, 0.28),
    0xead6b8,
    { material: trimMat, outlineThickness: 0.03, castShadow: false }
  );
  rightCornerTrim.position.set(4.06, 1.82, -3.3);
  office.add(rightCornerTrim);

  const backLeftCornerTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 3.68, 0.28),
    0xead6b8,
    { material: trimMat, outlineThickness: 0.03, castShadow: false }
  );
  backLeftCornerTrim.position.set(-4.04, 1.82, -3.3);
  office.add(backLeftCornerTrim);

  // === REAL HOLLOW 4-PIECE WOODEN WINDOW FRAME + TRANSPARENT GLASS + EXTERIOR CORRIDOR ===
  const windowGroup = new THREE.Group();
  office.add(windowGroup);

  const winTop = createCartoonMesh(new THREE.BoxGeometry(1.82, 0.12, 0.28), 0xc98b55, {
    outlineThickness: 0.022,
  });
  winTop.position.set(1.85, 2.8, -3.3);
  const winBottom = createCartoonMesh(new THREE.BoxGeometry(1.86, 0.12, 0.3), 0xc98b55, {
    outlineThickness: 0.022,
  });
  winBottom.position.set(1.85, 1.5, -3.3);
  const winLeft = createCartoonMesh(new THREE.BoxGeometry(0.12, 1.24, 0.28), 0xc98b55, {
    outlineThickness: 0.022,
  });
  winLeft.position.set(0.99, 2.15, -3.3);
  const winRight = createCartoonMesh(new THREE.BoxGeometry(0.12, 1.24, 0.28), 0xc98b55, {
    outlineThickness: 0.022,
  });
  winRight.position.set(2.71, 2.15, -3.3);
  windowGroup.add(winTop, winBottom, winLeft, winRight);

  const barV = createCartoonMesh(new THREE.BoxGeometry(0.05, 1.18, 0.08), 0xc98b55, {
    outlineThickness: 0.012,
  });
  barV.position.set(1.85, 2.15, -3.3);
  const barH = createCartoonMesh(new THREE.BoxGeometry(1.58, 0.05, 0.08), 0xc98b55, {
    outlineThickness: 0.012,
  });
  barH.position.set(1.85, 2.15, -3.3);
  windowGroup.add(barV, barH);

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

  const winLedge = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.2, 1.3),
    createToonMaterial(0x9b8672)
  );
  winLedge.position.set(1.85, 0.78, -4.07);
  office.add(winLedge);

  const winSkyMat = new THREE.MeshBasicMaterial({
    map: createWindowBackdropTexture('clouds'),
  });
  const winBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), winSkyMat);
  winBackdrop.position.set(1.85, 1.95, -4.74);
  office.add(winBackdrop);

  const blinderMat = createToonMaterial(0x7d6b5d);
  const blinderL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 1.34), blinderMat);
  blinderL.position.set(-0.28, 1.95, -4.07);
  const blinderR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 1.34), blinderMat);
  blinderR.position.set(3.98, 1.95, -4.07);
  office.add(blinderL, blinderR);

  // === LEFT WALL SPLIT AROUND DOORWAY (z: -0.60 .. +1.10, y: 0 .. 2.48 at x = -4.0) ===
  const leftFrontGeo = new THREE.BoxGeometry(0.24, 3.6, 2.3);
  alignWallBoxUVs(leftFrontGeo, -4.0, 1.8, 2.25, true);
  const leftWallFront = createCartoonMesh(leftFrontGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  leftWallFront.position.set(-4.0, 1.8, 2.25);
  office.add(leftWallFront);

  const leftBackGeo = new THREE.BoxGeometry(0.24, 3.6, 2.82);
  alignWallBoxUVs(leftBackGeo, -4.0, 1.8, -2.01, true);
  const leftWallBack = createCartoonMesh(leftBackGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  leftWallBack.position.set(-4.0, 1.8, -2.01);
  office.add(leftWallBack);

  const leftHeaderGeo = new THREE.BoxGeometry(0.24, 1.12, 1.7);
  alignWallBoxUVs(leftHeaderGeo, -4.0, 3.04, 0.25, true);
  const leftWallHeader = createCartoonMesh(leftHeaderGeo, 0xffffff, {
    material: wallMat,
    outline: false,
    castShadow: false,
  });
  leftWallHeader.position.set(-4.0, 3.04, 0.25);
  office.add(leftWallHeader);

  const leftTopTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.28, 0.1, 6.86),
    0xead6b8,
    { material: trimMat, outlineThickness: 0.03, castShadow: false }
  );
  leftTopTrim.position.set(-4.0, 3.63, 0);
  office.add(leftTopTrim);

  const leftFrontCornerTrim = createCartoonMesh(
    new THREE.BoxGeometry(0.28, 3.68, 0.14),
    0xead6b8,
    { material: trimMat, outlineThickness: 0.03, castShadow: false }
  );
  leftFrontCornerTrim.position.set(-4.0, 1.82, 3.35);
  office.add(leftFrontCornerTrim);

  // Wooden Door Frame around z = -0.60 .. +1.10
  const frameTop = createCartoonMesh(new THREE.BoxGeometry(0.32, 0.14, 1.86), 0xc98b55, {
    outlineThickness: 0.022,
  });
  frameTop.position.set(-3.98, 2.52, 0.25);
  const frameSideBack = createCartoonMesh(new THREE.BoxGeometry(0.3, 2.5, 0.1), 0xc98b55, {
    outlineThickness: 0.02,
  });
  frameSideBack.position.set(-3.98, 1.25, -0.6);
  const frameSideFront = createCartoonMesh(new THREE.BoxGeometry(0.3, 2.5, 0.1), 0xc98b55, {
    outlineThickness: 0.02,
  });
  frameSideFront.position.set(-3.98, 1.25, 1.1);
  office.add(frameTop, frameSideBack, frameSideFront);

  // Exterior Hallway Vestibule outside left door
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

  // Hinged Wooden Office Door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-3.95, 0, -0.55);
  office.add(doorPivot);

  const doorSlab = createCartoonMesh(new THREE.BoxGeometry(0.12, 2.42, 1.6), 0xd3945d, {
    outlineThickness: 0.026,
  });
  doorSlab.position.set(0, 1.21, 0.8);
  doorPivot.add(doorSlab);

  const doorGlassMat = new THREE.MeshBasicMaterial({ color: 0xd8f3ff });
  [-0.065, 0.065].forEach((gx) => {
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.68), doorGlassMat);
    dg.rotation.y = gx > 0 ? Math.PI / 2 : -Math.PI / 2;
    dg.position.set(gx, 1.68, 0.8);
    doorPivot.add(dg);
  });

  const knob = createCartoonMesh(new THREE.SphereGeometry(0.085, 10, 10), 0xffcf48, {
    outlineScale: 1.18,
  });
  knob.position.set(0.11, 1.12, 1.38);
  doorPivot.add(knob);

  // Water Cooler
  const cooler = new THREE.Group();
  cooler.position.set(-3.45, 0, 2.35);
  const coolerBody = createCartoonMesh(new THREE.BoxGeometry(0.66, 1.14, 0.66), 0xf4f8fc, {
    outlineThickness: 0.026,
  });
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

  // Cute Filing Cabinet in back-left corner (color switches per roomStyle!)
  const cabinet = createCartoonMesh(new THREE.BoxGeometry(0.76, 1.52, 0.72), 0xf59ea9, {
    material: cabinetMat,
    outlineThickness: 0.03,
  });
  cabinet.position.set(-2.9, 0.76, -2.55);
  office.add(cabinet);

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

  // Cubicle Partition (color switches per roomStyle!)
  const partitionBack = createCartoonMesh(
    new THREE.BoxGeometry(4.6, 1.22, 0.14),
    0x7ec5c0,
    { material: partitionMat, outlineThickness: 0.03 }
  );
  partitionBack.position.set(0.35, 0.61, -2.12);
  office.add(partitionBack);

  const partitionMid = createCartoonMesh(
    new THREE.BoxGeometry(0.14, 1.15, 1.0),
    0x7ec5c0,
    { material: partitionMat, outlineThickness: 0.03 }
  );
  partitionMid.position.set(0.35, 0.58, -1.62);
  office.add(partitionMid);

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

  // Two Office Desks sharing dynamic themed materials
  const workTex = createMonitorScreenTexture('work');
  const loveTex = createMonitorScreenTexture('love');

  const bossDesk = createDeskUnit(workTex, loveTex, deskTopMat, deskDrawerMat);
  bossDesk.group.position.set(-1.45, 0, -0.18);
  bossDesk.group.rotation.y = Math.PI + 0.1;
  bossDesk.monitorGroup.position.set(0.52, 0.705, 0.02);
  bossDesk.monitorGroup.rotation.y = -0.62;
  office.add(bossDesk.group);

  const girlDesk = createDeskUnit(workTex, loveTex, deskTopMat, deskDrawerMat);
  girlDesk.group.position.set(2.15, 0, -0.18);
  girlDesk.group.rotation.y = Math.PI - 0.1;
  girlDesk.monitorGroup.position.set(-0.52, 0.705, 0.02);
  girlDesk.monitorGroup.rotation.y = 0.62;
  office.add(girlDesk.group);

  // 9 Distinct Procedural Room Decor Themes
  const roomDecorGroups = buildRoomDecorGroups(office);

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
    const style = lvl.roomStyle || 'classic';
    currentTheme = theme;
    isBlackout = false;

    scene.background = new THREE.Color(theme.sky);
    hemiLight.color.setHex(theme.ambient);
    hemiLight.intensity = 0.95;
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity;

    // Apply vivid 3D procedural floor, wall, and rug textures
    floorMat.color.setHex(0xffffff);
    floorMat.map = getFloorTexture(style);
    floorMat.needsUpdate = true;

    wallMat.color.setHex(0xffffff);
    wallMat.map = getWallTexture(style);
    wallMat.needsUpdate = true;

    rugMat.color.setHex(0xffffff);
    rugMat.map = getRugTexture(style);
    rugMat.needsUpdate = true;

    // Harmonize furniture & trim palette
    partitionMat.color.setHex(theme.partitionColor || 0x7ec5c0);
    deskTopMat.color.setHex(theme.deskColor || 0xf2cd8f);
    deskDrawerMat.color.setHex(theme.drawerColor || 0x79b8b4);
    cabinetMat.color.setHex(theme.cabinetColor || 0xf59ea9);
    trimMat.color.setHex(theme.trimColor || 0xead6b8);

    warmLamp.intensity = theme.nightLamp * 2.4;
    blackoutSpot.intensity = 0;

    winSkyMat.map = createWindowBackdropTexture(lvl.windowStyle || 'clouds');
    winSkyMat.needsUpdate = true;

    // Subtle per-level office layout variation (desks, rug, cooler, partition)
    const v = lvl.layoutVariant || 0;
    const deskAngle = 0.08 + (v % 3) * 0.08;
    bossDesk.group.rotation.y = Math.PI + deskAngle;
    girlDesk.group.rotation.y = Math.PI - deskAngle;
    rug.position.set(-2.55 + (v % 2 === 0 ? 0 : 0.25), 0.016, 0.45 + (v % 3 === 1 ? 0.2 : 0));
    rug.rotation.y = (v % 3 === 2) ? 0.12 : 0;
    cooler.position.set(-3.45, 0, v % 2 === 0 ? 2.35 : 1.95);
    partitionMid.visible = v % 3 !== 2;

    Object.entries(roomDecorGroups).forEach(([key, grp]) => {
      grp.visible = key === style;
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
