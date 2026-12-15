import * as THREE from 'three';
import { createCartoonMesh } from './toonFactory.js';
import { createHeart3D, createPaperAirplane3D, createMiniGpu3D } from './characters.js';
import { createVenueManager } from './venues.js';

export function buildOfficeScene(scene) {
  // === LIGHTING ===
  const hemiLight = new THREE.HemisphereLight(0xfff8f0, 0xd8b498, 0.96);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff3d6, 1.25);
  sunLight.position.set(6, 11, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 28;
  sunLight.shadow.camera.left = -7.5;
  sunLight.shadow.camera.right = 7.5;
  sunLight.shadow.camera.top = 7.5;
  sunLight.shadow.camera.bottom = -7.5;
  sunLight.shadow.bias = -0.0015;
  scene.add(sunLight);

  const warmLamp = new THREE.PointLight(0xffb86c, 0, 12);
  warmLamp.position.set(0.2, 2.8, 0.4);
  scene.add(warmLamp);

  // Romantic Pink Spotlight during Blackout Events!
  const blackoutSpot = new THREE.SpotLight(0xff79b0, 0, 18, Math.PI / 4.2, 0.45, 1.1);
  blackoutSpot.position.set(0.2, 5.4, 1.0);
  blackoutSpot.target.position.set(0.2, 0.4, 0.9);
  scene.add(blackoutSpot);
  scene.add(blackoutSpot.target);

  // === 10-VENUE MANAGER ===
  const venueManager = createVenueManager(scene);

  // === SWEEPING 3D CCTV CAMERA & LASER CONE (Lv.7 GPU Lab & Lv.10 NYE Stage) ===
  const cctvGroup = new THREE.Group();
  cctvGroup.visible = false;
  scene.add(cctvGroup);

  const camHousing = createCartoonMesh(new THREE.BoxGeometry(0.42, 0.28, 0.56), 0xe2e8f0, {
    outlineThickness: 0.02,
    castShadow: false,
  });
  cctvGroup.add(camHousing);

  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.1, 0.12, 12),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 0, 0.31);
  cctvGroup.add(camLens);

  // Glowing Floor Sweep Beam Cone (pointing toward +Z from cctvGroup pivot!)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff2a55,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamGeo = new THREE.ConeGeometry(1.45, 6.2, 16, 1, true);
  beamGeo.translate(0, -3.1, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamCone = new THREE.Mesh(beamGeo, beamMat);
  beamCone.position.set(0, 0, 0.28);
  cctvGroup.add(beamCone);

  // Bright Red Scanning Ring projected onto floor!
  const floorSpotMat = new THREE.MeshBasicMaterial({
    color: 0xff2a55,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorSpotRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 1.38, 24), floorSpotMat);
  floorSpotRing.rotation.x = -Math.PI / 2;
  floorSpotRing.position.set(0.2, 0.04, 0.85);
  floorSpotRing.visible = false;
  scene.add(floorSpotRing);

  const cctvState = {
    enabled: false,
    jammed: false,
    phase: 0,
    speed: 0.9,
    spotPos: new THREE.Vector3(0.2, 0.04, 0.85),
    origin: new THREE.Vector3(3.6, 2.85, -2.95),
  };

  const configureCctv = (enabled, mountPos, speed = 0.9) => {
    cctvState.enabled = enabled;
    cctvState.jammed = false;
    cctvState.phase = 0.4; // Start sweeping away from center!
    cctvState.speed = speed;
    cctvGroup.visible = enabled;
    floorSpotRing.visible = enabled;
    if (mountPos) {
      cctvState.origin.copy(mountPos);
      cctvGroup.position.copy(mountPos);
    }
  };

  const setCctvJammed = (jammed) => {
    cctvState.jammed = jammed;
    beamMat.color.setHex(jammed ? 0x22c55e : 0xff2a55);
    beamMat.opacity = jammed ? 0.1 : 0.28;
    floorSpotMat.color.setHex(jammed ? 0x22c55e : 0xff2a55);
    floorSpotMat.opacity = jammed ? 0.14 : 0.42;
    camLens.material.color.setHex(jammed ? 0x22c55e : 0xef4444);
  };

  const updateCctv = (dt, elapsed, targetCenter) => {
    if (!cctvState.enabled) return { danger: false, warning: false };
    if (!cctvState.jammed) {
      cctvState.phase += dt * cctvState.speed;
    }
    // Sweep smoothly across X from -3.1 to +3.4 along the couple's romance zone
    const sweepX = 0.2 + Math.sin(cctvState.phase) * 3.15;
    const sweepZ = 0.85 + Math.cos(cctvState.phase * 2) * 0.4;
    cctvState.spotPos.set(sweepX, 0.04, sweepZ);
    floorSpotRing.position.copy(cctvState.spotPos);
    floorSpotRing.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.05);
    cctvGroup.lookAt(cctvState.spotPos);

    if (cctvState.jammed) return { danger: false, warning: false };
    const dist = Math.hypot(sweepX - targetCenter.x, sweepZ - targetCenter.z);
    return {
      danger: dist < 1.32,
      warning: dist >= 1.32 && dist < 2.25,
    };
  };

  // === CLICKABLE / MAGNET 3D BONUS DROPS ===
  const bonusRoot = new THREE.Group();
  bonusRoot.visible = false;
  scene.add(bonusRoot);

  const bonusMeshes = {
    golden_heart: createHeart3D(0xffd166, 0.92, true),
    mini_gpu: createMiniGpu3D(),
    life_heart: createHeart3D(0xff2e63, 0.95, true),
  };
  Object.values(bonusMeshes).forEach((m) => {
    m.visible = false;
    m.traverse((obj) => {
      obj.userData.isBonusDrop = true;
    });
    bonusRoot.add(m);
  });

  // Invisible generous hit-sphere so tapping on mobile is 100% effortless!
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitSphere.userData.isBonusDrop = true;
  bonusRoot.add(hitSphere);

  // Glowing halo ring under bonus drop
  const bonusHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.56, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  bonusHalo.rotation.x = -Math.PI / 2;
  bonusHalo.position.y = -0.85;
  bonusRoot.add(bonusHalo);

  const bonusState = {
    active: false,
    kind: 'golden_heart',
    timer: 0,
    basePos: new THREE.Vector3(),
  };

  const spawnBonusDrop = (pos, kind) => {
    bonusState.active = true;
    bonusState.kind = kind;
    bonusState.timer = 5.0;
    bonusState.basePos.copy(pos);
    bonusRoot.position.copy(pos);
    bonusRoot.visible = true;
    Object.entries(bonusMeshes).forEach(([k, m]) => {
      m.visible = k === kind;
    });
    bonusHalo.material.color.setHex(
      kind === 'mini_gpu' ? 0x76b900 : kind === 'life_heart' ? 0xff4d88 : 0xffe066
    );
  };

  const clearBonusDrop = () => {
    bonusState.active = false;
    bonusState.timer = 0;
    bonusRoot.visible = false;
  };

  // === 3D PARTICLES & VFX MANAGER ===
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

  const spawnPetal = (center, color = null) => {
    const petalGeo = new THREE.SphereGeometry(0.1, 6, 6);
    petalGeo.scale(1.3, 0.25, 0.8);
    const col = color || (Math.random() > 0.35 ? 0xff6fa5 : 0xffbfd6);
    const mesh = new THREE.Mesh(petalGeo, new THREE.MeshBasicMaterial({ color: col }));
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.7 + Math.random() * 1.4;
    mesh.position.set(
      center.x + Math.cos(angle) * radius,
      2.65 + Math.random() * 0.85,
      center.z + Math.sin(angle) * radius
    );
    particleGroup.add(mesh);
    particles.push({
      mesh,
      vx: Math.cos(angle + 1.5) * 0.85,
      vy: -0.85 - Math.random() * 0.45,
      vz: Math.sin(angle + 1.5) * 0.85,
      spin: 5.2,
      life: 0,
      maxLife: 2.0,
      baseScale: 1,
    });
  };

  const spawnBurst = (center, count = 12, colors = [0xff4d88, 0xff85a2, 0xffd166, 0xff2e63]) => {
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
        maxLife: 1.2,
        baseScale: 0.65,
      });
    }
  };

  const spawnGoldenRing = (center) => {
    // Expanding golden shockwave ring for PERFECT DODGE!
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(center.x, 0.25, center.z);
    particleGroup.add(ring);
    particles.push({
      mesh: ring,
      vx: 0,
      vy: 0.9,
      vz: 0,
      spin: 3.5,
      life: 0,
      maxLife: 0.55,
      baseScale: 1.0,
      expandTo: 3.4,
    });
    spawnBurst(
      new THREE.Vector3(center.x, 1.4, center.z),
      14,
      [0xfde047, 0xffd166, 0x38bdf8, 0xffffff]
    );
  };

  const spawnSteamBurst = (center, color = 0xffffff) => {
    const puffGeo = new THREE.SphereGeometry(0.18, 8, 8);
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(
        puffGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
      );
      mesh.position.copy(center);
      particleGroup.add(mesh);
      const a = (i / 12) * Math.PI * 2;
      const spd = 1.2 + Math.random() * 1.2;
      particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * 1.5,
        vz: Math.sin(a) * spd,
        spin: 3,
        life: 0,
        maxLife: 0.95,
        baseScale: 0.95,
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
        baseScale: 0.95,
      });
    }
  };

  const updateParticles = (dt, elapsed) => {
    const v = venueManager.getActive();
    if (v && v.update) v.update(dt, elapsed);

    if (bonusState.active) {
      bonusState.timer -= dt;
      if (bonusState.timer <= 0) {
        clearBonusDrop();
      } else {
        bonusRoot.position.y = bonusState.basePos.y + Math.sin(elapsed * 5.2) * 0.16;
        const activeMesh = bonusMeshes[bonusState.kind];
        if (activeMesh) {
          activeMesh.rotation.y = elapsed * 2.8;
          const pulse = 1 + Math.sin(elapsed * 7) * 0.08;
          activeMesh.scale.setScalar(
            (bonusState.kind === 'mini_gpu' ? 1.15 : 0.95) *
              (bonusState.timer < 0.8 ? (bonusState.timer / 0.8) : pulse)
          );
        }
        bonusHalo.position.y = -bonusRoot.position.y + 0.05;
        bonusHalo.rotation.z = elapsed * 2.2;
      }
    }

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
      if (p.expandTo) {
        const s = THREE.MathUtils.lerp(p.baseScale, p.expandTo, progress);
        p.mesh.scale.setScalar(s);
      } else {
        const s = p.baseScale * (progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8);
        p.mesh.scale.setScalar(Math.max(0.01, s));
      }
    }
  };

  let currentTheme = null;
  let isBlackout = false;

  const applyTheme = (lvl) => {
    const theme = lvl.theme;
    currentTheme = theme;
    isBlackout = false;

    const venue = venueManager.activate(lvl.venueId || 'hq_office');

    scene.background = new THREE.Color(theme.sky);
    hemiLight.color.setHex(theme.ambient);
    hemiLight.intensity = 0.96;
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity;
    warmLamp.intensity = (theme.nightLamp || 0) * 2.2;
    blackoutSpot.intensity = 0;

    configureCctv(Boolean(lvl.hasCctv), venue.cctvMount, lvl.cctvSpeed || 0.9);
    clearBonusDrop();
    return venue;
  };

  const setBlackout = (active) => {
    if (isBlackout === active || !currentTheme) return;
    isBlackout = active;
    if (active) {
      scene.background = new THREE.Color(0x121024);
      hemiLight.intensity = 0.26;
      sunLight.intensity = 0.14;
      warmLamp.intensity = 0.65;
      blackoutSpot.intensity = 4.8;
    } else {
      scene.background = new THREE.Color(currentTheme.sky);
      hemiLight.intensity = 0.96;
      sunLight.intensity = currentTheme.sunIntensity;
      warmLamp.intensity = (currentTheme.nightLamp || 0) * 2.2;
      blackoutSpot.intensity = 0;
    }
  };

  return {
    venueManager,
    paperPlane,
    bonusRoot,
    bonusState,
    spawnBonusDrop,
    clearBonusDrop,
    setCctvJammed,
    updateCctv,
    spawnHeart,
    spawnPetal,
    spawnBurst,
    spawnGoldenRing,
    spawnSteamBurst,
    spawnFirework,
    updateParticles,
    applyTheme,
    setBlackout,
  };
}
