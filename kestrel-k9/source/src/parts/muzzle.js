import * as THREE from 'three';
import {
  TAU, addMesh, box, cylinder, torus, createPalette,
  smoothstep, clamp01,
} from '../builders.js';

export function buildMuzzle() {
  const group = new THREE.Group();
  const M = createPalette('#ffc46e');
  const accent = new THREE.Color('#ffc46e');

  const cx = 5.02;
  const cy = 0.09;

  // rear clamp and heat break
  cylinder(group, 0.3, 0.285, 0.18, 10, M.dark, [cx - 0.36, cy, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.315, 0.3, 0.1, 10, M.metalMid, [cx - 0.24, cy, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    box(
      group, 0.16, 0.04, 0.055, M.metalLight,
      [cx - 0.3, cy + Math.cos(a) * 0.27, Math.sin(a) * 0.27], [a, 0, 0],
    );
  }
  torus(group, 0.29, 0.014, 4, 40, M.accentSoft, [cx - 0.17, cy, 0], [0, Math.PI / 2, 0]);

  // central pressure tube
  cylinder(group, 0.205, 0.22, 0.92, 12, M.metal, [cx + 0.21, cy, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.155, 0.155, 0.98, 10, M.dark, [cx + 0.22, cy, 0], [0, 0, Math.PI / 2]);

  // outer brake cage / prongs
  const prongs = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i / 6) * TAU;
    const r = 0.3;
    const p = box(
      group, 0.64, 0.085, 0.115, M.metalMid,
      [cx + 0.36, cy + Math.cos(a) * r, Math.sin(a) * r], [a, 0, 0],
    );
    prongs.push(p);
    box(
      group, 0.28, 0.026, 0.035, M.accentMetal,
      [cx + 0.3, cy + Math.cos(a) * 0.365, Math.sin(a) * 0.365], [a, 0, 0],
    );
    box(
      group, 0.16, 0.05, 0.09, M.dark,
      [cx + 0.02, cy + Math.cos(a) * 0.285, Math.sin(a) * 0.285], [a, 0, 0],
    );
  }

  // longitudinal baffle ribs between prongs
  for (let i = 0; i < 3; i++) {
    const x = cx - 0.05 + i * 0.22;
    for (let j = 0; j < 6; j++) {
      const a = Math.PI / 6 + (j / 6) * TAU;
      box(
        group, 0.035, 0.11, 0.04, M.metalLight,
        [x, cy + Math.cos(a + 0.26) * 0.36, Math.sin(a + 0.26) * 0.36], [a, 0, 0],
      );
    }
  }

  // port flaps / gas vents
  const ventFlaps = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(cx + 0.08, cy + 0.02, side * 0.29);
    group.add(pivot);
    box(pivot, 0.34, 0.16, 0.025, M.metalLight, [0.04, 0, side * 0.012], [0, Math.PI / 2, 0]);
    box(pivot, 0.25, 0.022, 0.045, M.dark, [0.05, 0.06, side * 0.03], [0, Math.PI / 2, 0]);
    box(pivot, 0.16, 0.018, 0.02, M.accentSoft, [0.02, -0.01, side * 0.032], [0, Math.PI / 2, 0]);
    ventFlaps.push({ pivot, side });
  }

  // two exposed recoil dampers
  const dampers = [];
  for (const side of [-1, 1]) {
    const z = side * 0.235;
    const y = cy + 0.29;
    cylinder(group, 0.035, 0.035, 0.45, 8, M.metalLight, [cx + 0.19, y, z], [0, 0, Math.PI / 2]);
    cylinder(group, 0.046, 0.046, 0.11, 8, M.dark, [cx + 0.01, y, z], [0, 0, Math.PI / 2]);
    const spring = [];
    for (let i = 0; i < 5; i++) {
      const ring = torus(group, 0.044, 0.008, 4, 14, M.accentSoft, [cx + 0.11 + i * 0.065, y, z], [0, Math.PI / 2, 0]);
      spring.push(ring);
    }
    dampers.push({ side, spring, baseZ: z });
  }

  // front iris shutter
  const iris = new THREE.Group();
  iris.position.set(cx + 0.67, cy, 0);
  group.add(iris);
  const blades = [];
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x3f464c, metalness: 0.93, roughness: 0.26, envMapIntensity: 1.1,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const pivot = new THREE.Group();
    pivot.rotation.x = a;
    iris.add(pivot);
    const blade = box(pivot, 0.035, 0.13, 0.12, bladeMat, [0, 0.14, 0]);
    blade.rotation.x = 0.18;
    const edge = box(pivot, 0.045, 0.055, 0.125, M.metalLight, [0, 0.215, 0]);
    edge.rotation.x = 0.18;
    blades.push({ pivot, blade, edge, angle: a });
  }
  torus(group, 0.285, 0.02, 5, 36, M.metalLight, [cx + 0.69, cy, 0], [0, Math.PI / 2, 0]);
  torus(group, 0.245, 0.012, 4, 36, M.accentSoft, [cx + 0.72, cy, 0], [0, Math.PI / 2, 0]);

  // muzzle bore / inner sleeve
  cylinder(group, 0.11, 0.135, 0.22, 16, M.dark, [cx + 0.73, cy, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.06, 0.06, 0.25, 12, M.rubber, [cx + 0.74, cy, 0], [0, 0, Math.PI / 2]);

  // heat fins on top
  for (let i = 0; i < 4; i++) {
    box(group, 0.055, 0.14, 0.28, M.metalMid, [cx + 0.06 + i * 0.12, cy + 0.31, 0]);
    box(group, 0.02, 0.02, 0.2, M.accentSoft, [cx + 0.06 + i * 0.12, cy + 0.39, 0]);
  }

  // field rings
  const fieldRings = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.position.x = cx - 0.06 + i * 0.2;
    group.add(g);
    torus(g, 0.345, 0.017, 4, 44, M.metalLight, [0, cy, 0], [0, Math.PI / 2, 0]);
    torus(g, 0.315, 0.008, 4, 36, M.accentSoft, [0, cy, 0], [0, Math.PI / 2, 0]);
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * TAU;
      box(g, 0.09, 0.03, 0.045, M.accentMetal, [0, cy + Math.cos(a) * 0.34, Math.sin(a) * 0.34], [a, 0, 0]);
    }
    fieldRings.push(g);
  }

  // low-key shock line, shown only when the brake vents pressure
  const shockMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.85),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const shock = addMesh(
    group,
    new THREE.TorusGeometry(0.31, 0.012, 4, 40),
    shockMat,
    [cx + 0.8, cy, 0],
    [0, Math.PI / 2, 0],
  );
  shock.userData.noPick = true;

  const baseBladeY = 0.14;
  const baseEdgeY = 0.215;
  const statusMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.7),
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    toneMapped: false,
  });
  box(group, 0.42, 0.012, 0.012, statusMat, [cx - 0.06, cy + 0.43, 0.12]);

  function update(t, dt, a, age, p) {
    const opened = smoothstep(0.2, 0.9, age) * a;
    const cycle = age % 2.9;
    const vent = cycle > 1.3 && cycle < 2.35 ? Math.sin(clamp01((cycle - 1.3) / 1.05) * Math.PI) : 0;
    const pressure = vent * a;

    blades.forEach(({ pivot, blade, edge }, i) => {
      const radial = opened * 0.055 + pressure * 0.018;
      blade.position.y = baseBladeY + radial;
      edge.position.y = baseEdgeY + radial;
      pivot.rotation.x = (i / blades.length) * TAU + Math.sin(t * 1.2 + i) * 0.006;
      blade.rotation.x = 0.18 + opened * 0.12;
      edge.rotation.x = 0.18 + opened * 0.12;
    });
    iris.rotation.x = t * (0.04 + a * 0.32) * (1 - opened * 0.4);

    ventFlaps.forEach(({ pivot, side }) => {
      pivot.rotation.y = side * (0.03 + opened * 0.42 + pressure * 0.1);
      pivot.rotation.z = Math.sin(t * 1.6 + (side > 0 ? 0.7 : 0)) * 0.02;
    });

    dampers.forEach(({ side, spring }) => {
      spring.forEach((ring, i) => {
        ring.position.x = cx + 0.1 + i * 0.065 + pressure * 0.008 * side;
        ring.scale.setScalar(1 + pressure * 0.018);
      });
    });

    fieldRings.forEach((g, i) => {
      g.rotation.x = t * (0.08 + a * (1.3 + i * 0.25)) * (i % 2 ? -1 : 1);
      g.position.x = cx - 0.06 + i * 0.2 + pressure * 0.012;
    });

    const flash = clamp01((vent - 0.88) / 0.12);
    shock.scale.setScalar(1 + vent * 1.05);
    shock.material.opacity = flash * 0.22;
    shock.position.x = cx + 0.8 + vent * 0.12;
    statusMat.opacity = 0.12 + opened * 0.2 + pressure * 0.14;

    let step = 0;
    if (age > 0.55) step = 1;
    if (age > 1.25) step = 2;
    return { step };
  }

  return { group, update };
}
