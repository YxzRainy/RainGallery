import * as THREE from 'three';
import {
  TAU, box, rbox, cylinder, torus, createPalette,
  smoothstep,
} from '../builders.js';

export function buildStock() {
  const group = new THREE.Group();
  const M = createPalette('#a9c8ef');
  const accent = new THREE.Color('#a9c8ef');

  const cx = -4.25;
  const cy = 0.18;

  // buffer housing and twin recoil pistons
  rbox(group, 1.05, 0.3, 0.34, 0.04, M.dark, [cx + 0.2, cy + 0.1, 0]);
  for (const side of [-1, 1]) {
    const z = side * 0.14;
    cylinder(group, 0.042, 0.042, 0.82, 10, M.metalLight, [cx + 0.05, cy + 0.1, z], [0, 0, Math.PI / 2]);
    cylinder(group, 0.056, 0.056, 0.13, 10, M.metal, [cx - 0.29, cy + 0.1, z], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 7; i++) {
      torus(
        group, 0.058, 0.009, 4, 16, M.accentSoft,
        [cx - 0.17 + i * 0.075, cy + 0.1, z], [0, Math.PI / 2, 0],
      );
    }
  }

  // main butt plate and shoulder pad
  const butt = new THREE.Group();
  butt.position.set(-4.52, 0.06, 0);
  group.add(butt);
  rbox(butt, 0.2, 1.34, 0.46, 0.035, M.metal, [0, 0, 0]);
  rbox(butt, 0.09, 1.22, 0.5, 0.028, M.rubber, [-0.1, 0.01, 0]);
  for (let i = 0; i < 4; i++) {
    box(butt, 0.035, 0.7, 0.03, M.dark, [0.06, -0.18 + i * 0.1, 0.24]);
  }
  box(butt, 0.14, 0.18, 0.18, M.metalLight, [0.04, 0.61, 0.17]);
  box(butt, 0.14, 0.18, 0.18, M.metalLight, [0.04, 0.61, -0.17]);
  box(butt, 0.12, 0.035, 0.12, M.accentMetal, [-0.03, 0.48, 0.26]);

  // sliding cheek riser
  const cheek = new THREE.Group();
  cheek.position.set(-4.13, 0.62, 0);
  group.add(cheek);
  rbox(cheek, 0.62, 0.11, 0.4, 0.03, M.metalMid, [0, 0, 0]);
  rbox(cheek, 0.52, 0.055, 0.34, 0.02, M.rubber, [0, 0.075, 0]);
  for (const side of [-1, 1]) {
    box(cheek, 0.52, 0.055, 0.025, M.metalLight, [0, -0.06, side * 0.17]);
    for (const x of [-0.2, 0.2]) {
      cylinder(cheek, 0.028, 0.028, 0.035, 8, M.dark, [x, -0.02, side * 0.215], [Math.PI / 2, 0, 0]);
    }
  }
  box(cheek, 0.34, 0.012, 0.02, M.accentSoft, [-0.03, 0.022, 0.205]);

  // cheek riser guide posts
  for (const x of [-4.31, -3.96]) {
    for (const z of [-0.17, 0.17]) {
      cylinder(group, 0.025, 0.025, 0.34, 8, M.metalLight, [x, 0.48, z]);
    }
  }

  // lower brace and hook
  box(group, 0.58, 0.14, 0.3, M.metal, [-4.31, -0.47, 0], [0, 0, -0.077]);
  rbox(group, 0.24, 0.36, 0.28, 0.035, M.dark, [-4.05, -0.57, 0], [0, 0, 0.24]);
  box(group, 0.36, 0.035, 0.34, M.accentMetal, [-4.36, -0.58, 0], [0, 0, -0.077]);

  // lateral counterweight drums
  const counterweights = [];
  for (const side of [-1, 1]) {
    const drum = new THREE.Group();
    drum.position.set(-4.21, -0.12, side * 0.3);
    drum.rotation.z = side * 0.2;
    group.add(drum);
    cylinder(drum, 0.19, 0.19, 0.1, 16, M.metalMid, [0, 0, 0], [Math.PI / 2, 0, 0]);
    cylinder(drum, 0.145, 0.145, 0.11, 16, M.dark, [0.02, 0, side * 0.012], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      box(drum, 0.08, 0.035, 0.025, M.metalLight, [Math.cos(a) * 0.09, Math.sin(a) * 0.09, side * 0.06], [0, 0, a]);
    }
    cylinder(drum, 0.036, 0.036, 0.13, 10, M.accentMetal, [0, 0, side * 0.035], [Math.PI / 2, 0, 0]);
    counterweights.push({ drum, side });
  }

  // central counterweight mass and sling loop
  rbox(group, 0.38, 0.3, 0.36, 0.03, M.metal, [-4.3, -0.22, 0]);
  torus(group, 0.1, 0.025, 5, 18, M.metalLight, [-4.37, -0.31, 0.24], [0, Math.PI / 2, 0]);
  box(group, 0.035, 0.12, 0.18, M.dark, [-4.47, -0.57, 0.21]);

  // small status bar
  const statusMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.65),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    toneMapped: false,
  });
  box(group, 0.26, 0.012, 0.01, statusMat, [-4.05, 0.45, 0.28]);

  const cheekBaseY = cheek.position.y;

  function update(t, dt, a, age, p) {
    const unlock = smoothstep(0.1, 0.7, age) * a;
    const load = smoothstep(0.7, 1.5, age) * a;
    const breath = Math.sin(t * 1.8) * 0.006 * a;
    const shockCycle = age % 2.6;
    const shock = shockCycle > 1.2 && shockCycle < 1.75
      ? Math.exp(-Math.pow((shockCycle - 1.25) * 8, 2))
      : 0;

    // buffer compression: small motion, focused at the shoulder pad
    butt.position.x = -4.52 + shock * 0.045;
    cheek.position.y = cheekBaseY + unlock * 0.035 + breath - load * 0.004;
    cheek.position.x = -4.13 + shock * 0.014;

    counterweights.forEach(({ drum, side }, i) => {
      drum.rotation.z = side * 0.2 + t * (0.02 + a * 0.55) * side + load * 0.1 * i;
      drum.position.z = side * (0.3 + p * 0.08);
      drum.scale.setScalar(1 + shock * 0.012);
    });

    statusMat.opacity = 0.11 + unlock * 0.16 + shock * 0.14;

    let step = 0;
    if (age > 0.45) step = 1;
    if (age > 1.15) step = 2;
    return { step };
  }

  return { group, update };
}
