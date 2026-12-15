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

// 2-band bright toon gradient map so character faces/eyes stay bright and never get muddy shadows
let sharedBrightFaceGradientMap = null;
export function getBrightFaceGradientMap() {
  if (sharedBrightFaceGradientMap) return sharedBrightFaceGradientMap;
  const data = new Uint8Array([
    205, 205, 205, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedBrightFaceGradientMap = tex;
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

export function createFaceToonMaterial(texture) {
  return new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: texture,
    gradientMap: getBrightFaceGradientMap(),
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
 * Draw crisp 512x512 HD expressive cartoon chibi face textures onto a canvas so characters
 * have large, crystal-clear eyes and readable emotions even on mobile screens.
 */
export function createFaceTexture(role, expression = 'work') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Skin tone
  const skinColors = {
    boss: '#ffe2cc',
    girl: '#ffe7d6',
    coffee: '#f8d8be',
    gossip: '#ffdfc8',
    janitor: '#f4ceae',
    director: '#fbdac0',
  };
  ctx.fillStyle = skinColors[role] || '#ffe2cc';
  ctx.fillRect(0, 0, 512, 512);

  // Center coordinates for front of sphere UV (u=0.5, v=0.5 -> 256, 256)
  const cx = 256;
  const cy = 268;
  const eyeOffsetX = 54;
  const eyeY = cy - 12;

  // Rosy cheeks
  const blushAlpha =
    expression === 'fever'
      ? 0.78
      : expression === 'love' || expression === 'caught'
      ? 0.58
      : role === 'girl'
      ? 0.38
      : 0.24;
  ctx.fillStyle = `rgba(255, 108, 142, ${blushAlpha})`;
  ctx.beginPath();
  ctx.ellipse(cx - 86, cy + 32, 34, 20, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 86, cy + 32, 34, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute anime blush diagonal lines in love/fever
  if (expression === 'love' || expression === 'fever') {
    ctx.strokeStyle = 'rgba(255, 65, 110, 0.65)';
    ctx.lineWidth = 4.5;
    [-96, -80, 76, 92].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + 22);
      ctx.lineTo(cx + ox - 7, cy + 40);
      ctx.stroke();
    });
  }

  ctx.strokeStyle = '#2d2026';
  ctx.fillStyle = '#2d2026';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawBigExpressiveEye = (x, y, r = 24, opts = {}) => {
    const { heart = false, star = false, glanceX = 0 } = opts;

    // Bright white sclera outer ring so eyes pop clearly from afar
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.1, r * 1.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rich dark pupil/iris
    const px = x + glanceX;
    ctx.fillStyle = '#24181d';
    ctx.beginPath();
    ctx.arc(px, y + 2, r * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Warm iris crescent at bottom
    ctx.fillStyle = role === 'girl' ? '#7b4938' : role === 'director' ? '#4a5568' : '#573a2f';
    ctx.beginPath();
    ctx.arc(px, y + 6, r * 0.64, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.fill();

    if (heart) {
      // Glowing pink heart inside eye!
      ctx.fillStyle = '#ff4081';
      ctx.beginPath();
      ctx.moveTo(px, y + 11);
      ctx.bezierCurveTo(px - 22, y - 3, px - 14, y - 20, px, y - 7);
      ctx.bezierCurveTo(px + 14, y - 20, px + 22, y - 3, px, y + 11);
      ctx.fill();
    } else {
      // Dual crisp white eye sparkles
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px - r * 0.34, y - r * 0.34, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + r * 0.32, y + r * 0.28, r * 0.18, 0, Math.PI * 2);
      ctx.fill();

      if (star) {
        // Extra 4-point cute star sparkle
        ctx.fillStyle = '#ffe566';
        ctx.beginPath();
        ctx.moveTo(px + r * 0.22, y - r * 0.48);
        ctx.lineTo(px + r * 0.3, y - r * 0.22);
        ctx.lineTo(px + r * 0.56, y - r * 0.14);
        ctx.lineTo(px + r * 0.3, y - r * 0.06);
        ctx.lineTo(px + r * 0.22, y + r * 0.2);
        ctx.lineTo(px + r * 0.14, y - r * 0.06);
        ctx.lineTo(px - r * 0.12, y - r * 0.14);
        ctx.lineTo(px + r * 0.14, y - r * 0.22);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Girl cute eyelashes
    if (role === 'girl' || role === 'gossip') {
      ctx.strokeStyle = '#2d2026';
      ctx.lineWidth = 6;
      const dir = x < cx ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(x + dir * (r * 0.92), y - 10);
      ctx.lineTo(x + dir * (r + 14), y - 18);
      ctx.moveTo(x + dir * (r * 0.8), y - 20);
      ctx.lineTo(x + dir * (r + 10), y - 28);
      ctx.stroke();
    }
  };

  const drawHappyArcEye = (x, y) => {
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(x, y + 10, 24, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  };

  // === EYES BY EXPRESSION ===
  if (expression === 'love') {
    if (role === 'boss') {
      drawHappyArcEye(cx - eyeOffsetX, eyeY);
      drawHappyArcEye(cx + eyeOffsetX, eyeY);
    } else {
      drawBigExpressiveEye(cx - eyeOffsetX, eyeY, 26, { star: true });
      drawBigExpressiveEye(cx + eyeOffsetX, eyeY, 26, { star: true });
    }
  } else if (expression === 'fever') {
    if (role === 'boss') {
      drawBigExpressiveEye(cx - eyeOffsetX, eyeY, 26, { heart: true });
      drawBigExpressiveEye(cx + eyeOffsetX, eyeY, 26, { heart: true });
    } else {
      // Adorable squeezed > < ecstatic eyes
      ctx.strokeStyle = '#2d2026';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx - eyeOffsetX - 18, eyeY - 16);
      ctx.lineTo(cx - eyeOffsetX + 16, eyeY);
      ctx.lineTo(cx - eyeOffsetX - 18, eyeY + 16);
      ctx.moveTo(cx + eyeOffsetX + 18, eyeY - 16);
      ctx.lineTo(cx + eyeOffsetX - 16, eyeY);
      ctx.lineTo(cx + eyeOffsetX + 18, eyeY + 16);
      ctx.stroke();
    }
  } else if (expression === 'panic') {
    // Wide white eyes glancing sideways toward the door!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, eyeY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeOffsetX, eyeY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX + 10, eyeY, 9, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX + 10, eyeY, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX + 7, eyeY - 3, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX + 7, eyeY - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp blue comic sweat drop
    ctx.fillStyle = '#55c5ff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 114, eyeY - 46);
    ctx.quadraticCurveTo(cx - 134, eyeY - 8, cx - 114, eyeY + 2);
    ctx.quadraticCurveTo(cx - 94, eyeY - 8, cx - 114, eyeY - 46);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'caught' || expression === 'shocked') {
    // Huge shocked comic O-eyes with tiny pinhole pupils!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, eyeY - 2, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeOffsetX, eyeY - 2, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, eyeY - 2, 8.5, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX, eyeY - 2, 8.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'suspicious') {
    // Half-lidded detective squinting eyes
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.rect(cx - eyeOffsetX - 24, eyeY - 12, 48, 26);
    ctx.rect(cx + eyeOffsetX - 24, eyeY - 12, 48, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2026';
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX + 4, eyeY + 1, 9, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX + 4, eyeY + 1, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Normal / work expression
    drawBigExpressiveEye(cx - eyeOffsetX, eyeY, role === 'girl' ? 25 : 23);
    drawBigExpressiveEye(cx + eyeOffsetX, eyeY, role === 'girl' ? 25 : 23);
  }

  // === EYEBROWS ===
  ctx.strokeStyle =
    role === 'director'
      ? '#cbd5e1'
      : role === 'boss'
      ? '#64748b'
      : role === 'janitor'
      ? '#6b7280'
      : '#3b2822';
  ctx.lineWidth = role === 'director' ? 11 : role === 'boss' ? 9 : 8.5;
  if (expression === 'work' && role === 'boss') {
    // Serious focused furrowed brows
    ctx.beginPath();
    ctx.moveTo(cx - 82, eyeY - 40);
    ctx.lineTo(cx - 30, eyeY - 30);
    ctx.moveTo(cx + 82, eyeY - 40);
    ctx.lineTo(cx + 30, eyeY - 30);
    ctx.stroke();
  } else if (expression === 'panic' || expression === 'caught') {
    ctx.beginPath();
    ctx.moveTo(cx - 82, eyeY - 34);
    ctx.lineTo(cx - 32, eyeY - 50);
    ctx.moveTo(cx + 82, eyeY - 34);
    ctx.lineTo(cx + 32, eyeY - 50);
    ctx.stroke();
  } else if (expression === 'suspicious') {
    ctx.beginPath();
    ctx.moveTo(cx - 86, eyeY - 26);
    ctx.lineTo(cx - 26, eyeY - 18);
    ctx.moveTo(cx + 86, eyeY - 34);
    ctx.lineTo(cx + 26, eyeY - 20);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, eyeY - 34, 22, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeOffsetX, eyeY - 34, 22, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }

  // === MUSTACHES FOR NEW CHARACTERS ===
  if (role === 'director') {
    // Prominent fluffy white cartoon mustache!
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy + 28, 26, 13, -0.18, 0, Math.PI * 2);
    ctx.ellipse(cx + 24, cy + 28, 26, 13, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'janitor') {
    // Friendly tidy short mustache
    ctx.fillStyle = '#6b7280';
    ctx.strokeStyle = '#2d2026';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - 26, cy + 20, 52, 14, 7);
    ctx.fill();
    ctx.stroke();
  }

  // === MOUTH ===
  ctx.strokeStyle = '#2d2026';
  ctx.lineWidth = 7.5;
  const mouthY = role === 'director' ? cy + 44 : cy + 34;

  if (expression === 'love') {
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath();
    ctx.arc(cx, mouthY - 4, 24, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'fever') {
    // Cute "3" kiss / ecstatic smile
    ctx.beginPath();
    ctx.arc(cx, mouthY - 4, 11, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.arc(cx, mouthY + 14, 11, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
  } else if (expression === 'panic') {
    // Whistling "o" mouth
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath();
    ctx.arc(cx + 8, mouthY + 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'caught' || expression === 'shocked') {
    ctx.fillStyle = '#e05263';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 10, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'work' && role === 'boss') {
    // Serious cute focused curve
    ctx.beginPath();
    ctx.arc(cx, mouthY + 14, 15, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Gentle cute smile
    ctx.beginPath();
    ctx.arc(cx, mouthY, 17, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const emotionBadgeCache = new Map();
/**
 * Create a cached 3D comic emotion sticker texture (e.g. 💦, 💖, 💋, 😱, ❗)
 * for crisp floating emotion indicators above character heads.
 */
export function createEmotionBadgeTexture(emoji) {
  if (emotionBadgeCache.has(emoji)) return emotionBadgeCache.get(emoji);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Round sticker badge with crisp black outline
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2d2026';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 60, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little speech tail
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(52, 96);
  ctx.lineTo(64, 118);
  ctx.lineTo(76, 96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cover inner stroke join
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 60, 39, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '52px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 62);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  emotionBadgeCache.set(emoji, tex);
  return tex;
}
