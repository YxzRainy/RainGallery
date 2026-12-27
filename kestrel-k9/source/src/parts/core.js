import * as THREE from 'three';
import {
  TAU, box, cylinder, torus, createPalette, makePlasmaTexture,
  makeGlowSprite, addMesh,
} from '../builders.js';

export function buildCore() {
  const group = new THREE.Group();
  const M = createPalette('#ffb066');
  const accent = new THREE.Color('#ffb066');

  const plasmaTex = makePlasmaTexture();
  const plasmaMat = new THREE.MeshBasicMaterial({
    map: plasmaTex,
    color: accent.clone().multiplyScalar(1.02),
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  addMesh(
    group,
    new THREE.CylinderGeometry(0.3, 0.3, 1.42, 32, 1, true),
    plasmaMat,
    [0.12, 0, 0],
    [0, 0, Math.PI / 2],
  );

  const innerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffc27a), transparent: true, opacity: 0.28,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  addMesh(
    group,
    new THREE.CylinderGeometry(0.16, 0.16, 1.34, 24, 1, false),
    innerMat,
    [0.12, 0, 0],
    [0, 0, Math.PI / 2],
  );

  const hotLineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffcf96).multiplyScalar(1.02),
    transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  });
  box(group, 1.25, 0.018, 0.018, hotLineMat, [0.12, 0.28, 0.16]);
  box(group, 1.25, 0.018, 0.018, hotLineMat, [0.12, -0.18, -0.2]);

  // end caps
  const capL = new THREE.Group();
  const capR = new THREE.Group();
  capL.position.x = -0.68;
  capR.position.x = 0.94;
  group.add(capL, capR);
  for (const [cap, sign] of [[capL, -1], [capR, 1]]) {
    cylinder(cap, 0.355, 0.335, 0.11, 20, M.metal, [0, 0, 0], [0, 0, Math.PI / 2]);
    cylinder(cap, 0.24, 0.24, 0.13, 16, M.dark, [sign * 0.02, 0, 0], [0, 0, Math.PI / 2]);
    torus(cap, 0.285, 0.014, 5, 32, M.accentGlow, [sign * 0.06, 0, 0], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      box(cap, 0.045, 0.06, 0.06, M.metalLight, [sign * 0.065, Math.cos(a) * 0.36, Math.sin(a) * 0.36], [a, 0, 0]);
    }
  }

  // outer cage rods
  const rods = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i / 6) * TAU;
    const y = Math.cos(a) * 0.43;
    const z = Math.sin(a) * 0.43;
    const rod = box(group, 1.7, 0.04, 0.04, M.metalMid, [0.12, y, z], [a, 0, 0]);
    rods.push({ mesh: rod, baseY: y, baseZ: z, baseX: 0.12 });
  }

  // dark separator bands break up the plasma column
  for (const x of [-0.28, 0.12, 0.52]) {
    torus(group, 0.316, 0.032, 6, 32, M.dark, [x, 0, 0], [0, Math.PI / 2, 0]);
    torus(group, 0.342, 0.006, 4, 32, M.accentSoft, [x + 0.024, 0, 0], [0, Math.PI / 2, 0]);
  }

  // spinning stabiliser rings
  const rings = [];
  [-0.48, 0.12, 0.72].forEach((x, i) => {
    const g = new THREE.Group();
    g.position.x = x;
    group.add(g);
    torus(g, 0.39 - i * 0.012, 0.026, 8, 48, M.metalLight, [0, 0, 0], [0, Math.PI / 2, 0]);
    torus(g, 0.345, 0.007, 4, 40, M.accentSoft, [0, 0, 0], [0, Math.PI / 2, 0]);
    box(g, 0.055, 0.1, 0.09, M.accentGlow, [0, 0.385, 0]);
    box(g, 0.09, 0.05, 0.055, M.metalLight, [0, -0.38, 0]);
    rings.push({ group: g, baseX: x, index: i });
  });

  // plasma coils around the cell
  const coils = [];
  const coilTex = makePlasmaTexture();
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.9),
      transparent: true, opacity: 0.24,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    torus(group, 0.322, 0.011, 4, 28, mat, [-0.38 + i * 0.25, 0, 0], [0, Math.PI / 2, 0]);
    coils.push({ mat, phase: i });
  }

  // arcs
  const arcs = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(0xffd8a2).multiplyScalar(1.1),
      transparent: true, opacity: 0.22,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const line = new THREE.Line(geo, mat);
    line.userData.noPick = true;
    line.frustumCulled = false;
    group.add(line);
    arcs.push({ line, mat, geo });
  }

  const sprite = makeGlowSprite(0xff9a4a, 1.45, 0.1);
  sprite.position.set(0.1, 0, 0);
  group.add(sprite);

  const light = new THREE.PointLight(0xff9142, 1.2, 4.5, 2);
  light.position.set(0.1, 0, 0.08);
  group.add(light);

  const state = { arcTimer: 0, rand: 0 };

  function update(t, dt, a, age, p) {
    plasmaTex.offset.x = t * 0.035;
    plasmaTex.offset.y = t * (0.06 + a * 0.28);
    plasmaMat.opacity = 0.3 + 0.05 * Math.sin(t * 1.7) + a * 0.08;
    const bright = 0.9 + a * 0.1 + Math.sin(t * 4.2) * 0.03;
    innerMat.color.setRGB(0.92 * bright, 0.68 * bright, 0.42 * bright);
    sprite.material.opacity = 0.06 + a * 0.1 + Math.sin(t * 2.4) * 0.018;
    sprite.scale.setScalar(1.4 + a * 0.2 + Math.sin(t * 2.2) * 0.035);
    light.intensity = 0.4 + a * 1.4 + Math.sin(t * 3.5) * 0.12;

    rings.forEach((ring, i) => {
      const spread = (i - 1) * 0.3 * p;
      ring.group.position.x = ring.baseX + spread;
      ring.group.rotation.x = t * (0.6 + a * 4.6) * (i % 2 === 0 ? 1 : -1) * (1 + i * 0.18) + i * 1.4;
      ring.group.rotation.y = Math.sin(t * 0.4 + i) * 0.08;
    });

    capL.position.x = -0.68 - 0.2 * p;
    capR.position.x = 0.94 + 0.2 * p;

    rods.forEach((rod) => {
      rod.mesh.position.y = rod.baseY * (1 + p * 0.28);
      rod.mesh.position.z = rod.baseZ * (1 + p * 0.28);
    });

    coils.forEach((coil, i) => {
      const pulse = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 - i * 0.72), 2);
      coil.mat.opacity = 0.12 + pulse * (0.14 + a * 0.2);
      coil.mat.color.copy(accent).multiplyScalar(0.56 + pulse * (0.24 + a * 0.3));
    });

    if (a > 0.03) {
      if (t - state.arcTimer > 0.055) {
        state.arcTimer = t;
        for (const arc of arcs) {
          const pos = arc.geo.attributes.position.array;
          let angle = Math.random() * TAU;
          for (let j = 0; j < 8; j++) {
            angle += (Math.random() - 0.5) * 1.4;
            const radius = 0.34 + Math.random() * 0.17;
            pos[j * 3] = -0.58 + Math.random() * 1.48;
            pos[j * 3 + 1] = Math.cos(angle) * radius;
            pos[j * 3 + 2] = Math.sin(angle) * radius;
          }
          arc.geo.attributes.position.needsUpdate = true;
          arc.mat.opacity = 0.12 + Math.random() * 0.2;
        }
      }
      arcs.forEach((arc) => { arc.line.visible = true; });
    } else {
      arcs.forEach((arc) => { arc.line.visible = false; });
    }

    let step = 0;
    if (age > 1.15) step = 1;
    if (age > 2.35) step = 2;
    return { step };
  }

  return { group, update };
}
