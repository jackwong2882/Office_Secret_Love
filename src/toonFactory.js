import * as THREE from 'three';

// Shared 3-band toon gradient map for crisp cel-shaded cartoon look
let sharedGradientMap = null;
export function getToonGradientMap() {
  if (sharedGradientMap) return sharedGradientMap;
  const data = new Uint8Array([
    130, 130, 130, 255,
    210, 210, 210, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

export const OUTLINE_INK = 0x2d2026;

const outlineMaterialCache = new Map();
export function getOutlineMaterial(color = OUTLINE_INK) {
  if (!outlineMaterialCache.has(color)) {
    outlineMaterialCache.set(
      color,
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.BackSide,
      })
    );
  }
  return outlineMaterialCache.get(color);
}

export function createToonMaterial(color, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...extra,
  });
}

/**
 * Create a cel-shaded cartoon mesh with an inverted-hull crisp black outline.
 */
export function createCartoonMesh(geometry, color, options = {}) {
  const {
    outline = true,
    outlineScale = 1.075,
    outlineThickness = null,
    outlineColor = OUTLINE_INK,
    castShadow = true,
    receiveShadow = true,
    material = null,
  } = options;

  const mat = material || createToonMaterial(color);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;

  if (outline) {
    const outMesh = new THREE.Mesh(geometry, getOutlineMaterial(outlineColor));
    if (outlineThickness !== null) {
      geometry.computeBoundingBox();
      const size = new THREE.Vector3();
      geometry.boundingBox.getSize(size);
      const sx = size.x > 0.001 ? (size.x + outlineThickness * 2) / size.x : outlineScale;
      const sy = size.y > 0.001 ? (size.y + outlineThickness * 2) / size.y : outlineScale;
      const sz = size.z > 0.001 ? (size.z + outlineThickness * 2) / size.z : outlineScale;
      outMesh.scale.set(sx, sy, sz);
    } else {
      outMesh.scale.setScalar(outlineScale);
    }
    outMesh.castShadow = false;
    outMesh.receiveShadow = false;
    mesh.add(outMesh);
  }

  return mesh;
}

/**
 * Draw expressive cartoon chibi face textures onto a canvas so characters
 * can dynamically switch expressions (work, love, fever, panic, caught, suspicious).
 */
export function createFaceTexture(role, expression = 'work') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Skin tone
  const skinColors = {
    boss: '#ffe2cc',
    girl: '#ffe7d6',
    coffee: '#f8d8be',
    gossip: '#ffdfc8',
  };
  ctx.fillStyle = skinColors[role] || '#ffe2cc';
  ctx.fillRect(0, 0, 256, 256);

  // Center coordinates for front of sphere UV (u=0.5, v=0.5 -> 128, 128)
  const cx = 128;
  const cy = 134;

  // Rosy cheeks
  const blushAlpha =
    expression === 'fever'
      ? 0.72
      : expression === 'love' || expression === 'caught'
      ? 0.55
      : role === 'girl'
      ? 0.35
      : 0.22;
  ctx.fillStyle = `rgba(255, 118, 148, ${blushAlpha})`;
  ctx.beginPath();
  ctx.ellipse(cx - 42, cy + 16, 17, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 42, cy + 16, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blush lines in love/fever
  if (expression === 'love' || expression === 'fever') {
    ctx.strokeStyle = 'rgba(255, 80, 120, 0.55)';
    ctx.lineWidth = 2.5;
    [-46, -38, 38, 46].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + 12);
      ctx.lineTo(cx + ox - 3, cy + 20);
      ctx.stroke();
    });
  }

  ctx.strokeStyle = '#2d2026';
  ctx.fillStyle = '#2d2026';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawRoundEye = (x, y, r = 13, heart = false, sparkle = true) => {
    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Eye brown iris subtle ring
    ctx.fillStyle = role === 'girl' ? '#6d4435' : '#4a3128';
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    if (heart) {
      // Pink heart inside eye!
      ctx.fillStyle = '#ff4d88';
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.bezierCurveTo(x - 10, y - 2, x - 6, y - 10, x, y - 4);
      ctx.bezierCurveTo(x + 6, y - 10, x + 10, y - 2, x, y + 5);
      ctx.fill();
    } else if (sparkle) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + r * 0.25, y + r * 0.22, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Girl cute eyelashes
    if (role === 'girl') {
      ctx.strokeStyle = '#2d2026';
      ctx.lineWidth = 3.5;
      const dir = x < cx ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(x + dir * (r - 1), y - 5);
      ctx.lineTo(x + dir * (r + 7), y - 9);
      ctx.stroke();
    }
  };

  const drawHappyArcEye = (x, y) => {
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y + 4, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  };

  // Eyes by expression
  if (expression === 'love') {
    if (role === 'boss') {
      drawHappyArcEye(cx - 28, cy - 4);
      drawHappyArcEye(cx + 28, cy - 4);
    } else {
      drawRoundEye(cx - 28, cy - 4, 14, false, true);
      drawRoundEye(cx + 28, cy - 4, 14, false, true);
    }
  } else if (expression === 'fever') {
    if (role === 'boss') {
      drawRoundEye(cx - 28, cy - 4, 14, true, false);
      drawRoundEye(cx + 28, cy - 4, 14, true, false);
    } else {
      // Shy happy > < eyes
      ctx.strokeStyle = '#2d2026';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 38, cy - 11);
      ctx.lineTo(cx - 20, cy - 3);
      ctx.lineTo(cx - 38, cy + 5);
      ctx.moveTo(cx + 38, cy - 11);
      ctx.lineTo(cx + 20, cy - 3);
      ctx.lineTo(cx + 38, cy + 5);
      ctx.stroke();
    }
  } else if (expression === 'panic') {
    // Side-looking innocent eyes!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 28, cy - 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(cx - 23, cy - 4, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 33, cy - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Blue comic sweat drop
    ctx.fillStyle = '#60c5ff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 58, cy - 28);
    ctx.quadraticCurveTo(cx - 67, cy - 10, cx - 58, cy - 6);
    ctx.quadraticCurveTo(cx - 49, cy - 10, cx - 58, cy - 28);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'caught' || expression === 'shocked') {
    // Wide shocked white cartoon eyes with tiny pupils!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 5, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 28, cy - 5, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 5, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'suspicious') {
    // Half-lidded squinting eyes
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.rect(cx - 40, cy - 10, 24, 14);
    ctx.rect(cx + 16, cy - 10, 24, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(cx - 26, cy - 3, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 30, cy - 3, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Normal / work expression
    drawRoundEye(cx - 28, cy - 4, role === 'girl' ? 13.5 : 12.5);
    drawRoundEye(cx + 28, cy - 4, role === 'girl' ? 13.5 : 12.5);
  }

  // Eyebrows
  ctx.strokeStyle = '#3b2822';
  ctx.lineWidth = 4.5;
  if (expression === 'work' && role === 'boss') {
    // Serious cute furrowed brows
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy - 26);
    ctx.lineTo(cx - 16, cy - 20);
    ctx.moveTo(cx + 42, cy - 26);
    ctx.lineTo(cx + 16, cy - 20);
    ctx.stroke();
  } else if (expression === 'panic' || expression === 'caught') {
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy - 22);
    ctx.lineTo(cx - 16, cy - 29);
    ctx.moveTo(cx + 42, cy - 22);
    ctx.lineTo(cx + 16, cy - 29);
    ctx.stroke();
  } else if (expression === 'suspicious') {
    ctx.beginPath();
    ctx.moveTo(cx - 44, cy - 20);
    ctx.lineTo(cx - 14, cy - 16);
    ctx.moveTo(cx + 44, cy - 24);
    ctx.lineTo(cx + 14, cy - 17);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 20, 12, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 28, cy - 20, 12, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }

  // Mouth
  ctx.strokeStyle = '#2d2026';
  ctx.lineWidth = 4;
  if (expression === 'love') {
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 12, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'fever') {
    // Cute "3" kiss / ecstatic smile
    ctx.beginPath();
    ctx.arc(cx, cy + 15, 6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.arc(cx, cy + 25, 6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
  } else if (expression === 'panic') {
    // Whistling "3" mouth
    ctx.beginPath();
    ctx.arc(cx + 4, cy + 20, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === 'caught' || expression === 'shocked') {
    ctx.fillStyle = '#e05263';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 22, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'work' && role === 'boss') {
    // Serious focused little curve
    ctx.beginPath();
    ctx.arc(cx, cy + 25, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Gentle cute smile
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 9, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
