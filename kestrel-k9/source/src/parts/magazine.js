import * as THREE from 'three';
import {
  box, rbox, cylinder, torus, createPalette, tubeFromPoints,
  smoothstep,
} from '../builders.js';

export function buildMagazine() {
  const group = new THREE.Group();
  const M = createPalette('#baa572');
  const accent = new THREE.Color('#baa572');

  const root = new THREE.Group();
  root.position.set(0.34, -0.82, 0);
  root.rotation.z = -0.1;
  group.add(root);

  // feed throat / locking collar
  rbox(root, 0.62, 0.2, 0.46, 0.035, M.dark, [0, 0.26, 0]);
  rbox(root, 0.7, 0.06, 0.5, 0.02, M.metalMid, [0, 0.35, 0]);
  box(root, 0.5, 0.035, 0.36, M.metalLight, [0, 0.385, 0]);
  for (const z of [-0.16, 0.16]) {
    box(root, 0.52, 0.05, 0.035, M.accentMetal, [0, 0.22, z]);
  }

  // feed rollers
  for (const x of [-0.16, 0.16]) {
    cylinder(root, 0.052, 0.052, 0.35, 12, M.metalLight, [x, 0.34, 0], [Math.PI / 2, 0, 0]);
    torus(root, 0.06, 0.008, 4, 16, M.accentSoft, [x, 0.34, 0.18], [Math.PI / 2, 0, 0]);
  }

  // cell spine and side frames
  rbox(root, 0.5, 0.85, 0.32, 0.025, M.metal, [0, -0.34, 0]);
  for (const z of [-0.24, 0.24]) {
    box(root, 0.62, 0.055, 0.035, M.metalMid, [0, 0.04, z]);
    box(root, 0.62, 0.055, 0.035, M.metalMid, [0, -0.73, z]);
    box(root, 0.055, 0.7, 0.035, M.metalMid, [-0.29, -0.35, z]);
    box(root, 0.055, 0.7, 0.035, M.metalMid, [0.29, -0.35, z]);
    box(root, 0.045, 0.64, 0.025, M.dark, [0, -0.35, z + Math.sign(z) * 0.014]);
    for (let i = 0; i < 3; i++) {
      box(root, 0.5, 0.018, 0.02, M.accentSoft, [0, -0.12 - i * 0.25, z + Math.sign(z) * 0.026]);
    }
  }

  // four visible pulse cells, mirrored on both faces
  const cellMats = [];
  const cellStrips = [];
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x202821,
      metalness: 0.55,
      roughness: 0.32,
      emissive: accent.clone(),
      emissiveIntensity: 0.03,
      envMapIntensity: 0.8,
    });
    cellMats.push(mat);
    for (const z of [-0.205, 0.205]) {
      rbox(root, 0.42, 0.135, 0.075, 0.013, mat, [0, -0.06 - i * 0.19, z]);
      box(root, 0.37, 0.018, 0.012, M.accentMetal, [0, -0.06 - i * 0.19, z + Math.sign(z) * 0.044]);
      box(root, 0.52, 0.012, 0.02, M.dark, [0, 0.035 - i * 0.19, z + Math.sign(z) * 0.042]);
    }
    const stripMat = new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.72),
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    cellStrips.push(stripMat);
    box(root, 0.25, 0.009, 0.006, stripMat, [0.02, -0.06 - i * 0.19, 0.258]);
  }

  // structural ribs across the exposed cell window
  for (const x of [-0.14, 0.14]) {
    box(root, 0.045, 0.63, 0.045, M.metal, [x, -0.34, 0.235]);
    box(root, 0.045, 0.63, 0.045, M.metal, [x, -0.34, -0.235]);
  }

  // base plate, bumpers and pull tab
  rbox(root, 0.72, 0.11, 0.5, 0.025, M.metalMid, [0, -0.79, 0]);
  rbox(root, 0.64, 0.08, 0.44, 0.018, M.dark, [0, -0.85, 0]);
  for (const x of [-0.22, 0.22]) {
    box(root, 0.18, 0.06, 0.32, M.rubber, [x, -0.9, 0]);
  }
  box(root, 0.26, 0.055, 0.16, M.metalLight, [0, -0.8, 0.3]);
  box(root, 0.14, 0.028, 0.02, M.accentSoft, [0, -0.8, 0.39]);

  // locking latches
  const latches = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.27, 0.16, 0.24);
    root.add(pivot);
    box(pivot, 0.07, 0.23, 0.06, M.metalLight, [side * 0.02, -0.1, 0], [0, 0, -side * 0.18]);
    cylinder(pivot, 0.045, 0.045, 0.075, 10, M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
    box(pivot, 0.025, 0.11, 0.02, M.accentMetal, [side * 0.06, -0.08, 0.04]);
    latches.push({ pivot, side });
  }

  // side release lever + linkage
  const lever = new THREE.Group();
  lever.position.set(-0.34, -0.2, 0);
  root.add(lever);
  box(lever, 0.06, 0.28, 0.08, M.metalLight, [-0.02, -0.12, 0], [0, 0, 0.15]);
  cylinder(lever, 0.045, 0.045, 0.1, 10, M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  box(lever, 0.03, 0.16, 0.025, M.accentSoft, [-0.05, -0.14, 0.05], [0, 0, 0.15]);

  // pulse conduit into the receiver
  tubeFromPoints(root, [
    [0.1, 0.34, 0.16], [0.14, 0.46, 0.22], [0.04, 0.55, 0.26], [-0.12, 0.56, 0.25],
  ], 0.024, M.rubber, 18);
  box(root, 0.12, 0.08, 0.1, M.accentMetal, [-0.16, 0.55, 0.25]);

  // subtle status strip, no light spill
  const statusMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.8),
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  box(root, 0.3, 0.012, 0.006, statusMat, [0, 0.13, 0.253]);

  const baseY = root.position.y;
  const state = { shock: 0 };

  function update(t, dt, a, age, p) {
    const settle = Math.exp(-age * 3.2);
    root.position.y = baseY + a * Math.sin(age * 15) * 0.012 * settle;

    latches.forEach(({ pivot, side }, i) => {
      const open = smoothstep(0.05, 0.55, age) * a;
      pivot.rotation.z = side * (0.12 + open * 0.72) + Math.sin(t * 1.8 + i) * 0.012 * a;
      pivot.rotation.x = side * 0.08 * p;
    });

    lever.rotation.z = -0.34 * smoothstep(0.12, 0.7, age) * a;

    cellMats.forEach((mat, i) => {
      const wake = smoothstep(0.28 + i * 0.12, 0.72 + i * 0.12, age) * a;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 - i * 0.85);
      mat.emissiveIntensity = 0.03 + wake * (0.3 + pulse * 0.72);
      cellStrips[i].opacity = 0.08 + wake * (0.1 + pulse * 0.24);
    });

    const charge = smoothstep(1.25, 1.85, age) * a;
    statusMat.opacity = 0.14 + charge * (0.16 + 0.08 * Math.sin(t * 5.2));
    state.shock = a * charge * Math.sin(t * 12) * 0.006;

    let step = 0;
    if (age > 0.5) step = 1;
    if (age > 1.3) step = 2;
    return { step, wobble: state.shock };
  }

  return { group, update };
}
