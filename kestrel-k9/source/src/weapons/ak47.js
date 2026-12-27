import * as THREE from 'three';
import {
  addMesh, box, rbox, cylinder, torus, tubeFromPoints,
  extrudedProfile, roundedRectPath, clamp01, smoothstep, lerp,
} from '../builders.js';
import {
  createGunMaterials, screw, screwLine, addRound, makeGunMarkTexture,
  makeMuzzleFlash, stepAt, weldSeam, qdCup, etchedDecal,
} from './gunkit.js';

/* -------------------------------------------------------------------------- */
/*  AK-47 — milled receiver                                                    */
/* -------------------------------------------------------------------------- */

function buildAKChassis(M) {
  const group = new THREE.Group();
  group.name = 'AK-47 milled receiver';

  // A Type 2/3 milled receiver is a single billet shell: cleaner sides than the
  // stamped Type 4, with a long lightening pocket and no rows of rivets.
  rbox(group, 2.95, 0.7, 0.64, 0.045, M.phosphate, [-0.35, 0.12, 0]);
  box(group, 2.78, 0.055, 0.66, M.steelDark, [-0.35, 0.46, 0]);
  box(group, 2.58, 0.05, 0.68, M.steel, [-0.35, -0.22, 0]);
  box(group, 2.84, 0.018, 0.61, M.aluminum, [-0.35, -0.15, 0]);

  // Signature milled lightening cuts. The right side is shorter because the
  // ejection port occupies its forward section; the left pocket runs almost the
  // full length above the magazine well.
  for (const z of [-0.323, 0.323]) {
    const right = z > 0;
    const len = right ? 0.94 : 1.44;
    const cx = right ? -0.58 : -0.4;
    const cy = 0.115;
    const h = 0.17;
    rbox(group, len, h, 0.018, 0.018, M.steelDark, [cx, cy, z]);
    // Chamfered raised frame around the pocket.
    box(group, len + 0.035, 0.018, 0.026, M.steel, [cx, cy + h / 2 + 0.008, z + 0.004]);
    box(group, len + 0.035, 0.018, 0.026, M.steel, [cx, cy - h / 2 - 0.008, z + 0.004]);
    box(group, 0.018, h + 0.04, 0.026, M.steel, [cx - len / 2 - 0.009, cy, z + 0.004]);
    box(group, 0.018, h + 0.04, 0.026, M.steel, [cx + len / 2 + 0.009, cy, z + 0.004]);
    box(group, len - 0.025, 0.012, 0.021, M.aluminum, [cx, cy + h / 2 - 0.012, z + 0.006]);
    // Billet machining witness line below the pocket.
    box(group, len + 0.1, 0.008, 0.018, M.steelDark, [cx, cy - h / 2 - 0.035, z]);
  }

  // Front and rear trunnions, with barrel and stock tang pins.
  rbox(group, 0.34, 0.58, 0.7, 0.03, M.steel, [1.13, 0.1, 0]);
  torus(group, 0.14, 0.032, 6, 18, M.steelDark, [1.3, 0.14, 0], [0, Math.PI / 2, 0]);
  cylinder(group, 0.04, 0.04, 0.7, 10, M.steelBright, [1.14, -0.02, 0], [Math.PI / 2, 0, 0]);
  rbox(group, 0.28, 0.52, 0.66, 0.03, M.steel, [-1.76, 0.12, 0]);
  torus(group, 0.13, 0.04, 6, 16, M.steelDark, [-1.92, 0.25, 0], [0, Math.PI / 2, 0]);
  box(group, 0.42, 0.1, 0.28, M.steelDark, [-1.92, 0.09, 0]);
  screw(group, -1.92, 0.09, 0.18, M, 0.028, 0.018);
  screw(group, -1.92, 0.09, -0.18, M, 0.028, 0.018);

  // Handguard retainer band and its spring-loaded lever.
  box(group, 0.12, 0.31, 0.54, M.steelDark, [1.27, 0.08, 0]);
  box(group, 0.13, 0.075, 0.24, M.steel, [1.27, -0.11, 0.24]);
  cylinder(group, 0.025, 0.025, 0.14, 8, M.steelDark, [1.27, -0.11, 0.35], [Math.PI / 2, 0, 0]);
  addMesh(group, new THREE.SphereGeometry(0.034, 10, 8), M.steelBright, [1.27, -0.11, 0.42]);
  box(group, 0.08, 0.035, 0.22, M.steel, [1.27, 0.06, 0.3]);

  // Ejection port with a folded lip and a visible bolt-carrier edge.
  box(group, 0.68, 0.24, 0.05, M.steelDark, [0.08, 0.24, 0.326]);
  box(group, 0.56, 0.18, 0.018, M.steelDark, [0.08, 0.24, 0.347]);
  box(group, 0.7, 0.024, 0.032, M.steel, [0.08, 0.365, 0.334]);
  box(group, 0.7, 0.024, 0.032, M.steel, [0.08, 0.115, 0.334]);
  box(group, 0.024, 0.27, 0.032, M.steel, [0.425, 0.24, 0.334]);
  box(group, 0.024, 0.27, 0.032, M.steel, [-0.265, 0.24, 0.334]);
  box(group, 0.58, 0.025, 0.018, M.steelBright, [0.08, 0.33, 0.349]);

  // The long milled safety lever on the right side.
  const selector = new THREE.Group();
  selector.position.set(-1.55, 0.38, 0.36);
  group.add(selector);
  cylinder(selector, 0.075, 0.075, 0.09, 12, M.steelDark, [0.06, 0, 0], [Math.PI / 2, 0, 0]);
  box(selector, 0.96, 0.11, 0.042, M.steel, [0.54, -0.005, 0]);
  box(selector, 0.84, 0.02, 0.052, M.steelBright, [0.55, 0.045, 0]);
  box(selector, 0.72, 0.028, 0.046, M.steelDark, [0.45, -0.02, 0.024]);
  box(selector, 0.22, 0.2, 0.06, M.steel, [0.94, -0.1, 0.018]);
  box(selector, 0.17, 0.11, 0.072, M.steel, [0.99, -0.22, 0.064]);
  for (let i = 0; i < 3; i++) box(selector, 0.035, 0.085, 0.055, M.steelDark, [0.18 + i * 0.26, -0.02, 0.022]);
  for (let i = 0; i < 3; i++) box(selector, 0.035, 0.018, 0.02, M.steelDark, [0.94, -0.27 + i * 0.03, 0.1]);
  // Safety detent and its stamped range markings.
  cylinder(group, 0.028, 0.028, 0.03, 10, M.steelDark, [-1.37, 0.29, 0.328], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 2; i++) {
    box(group, 0.04, 0.035, 0.016, M.steelBright, [-1.44 + i * 0.12, 0.285, 0.333]);
  }

  // Magazine funnel, front catch and axis-pin details.
  rbox(group, 0.94, 0.25, 0.64, 0.025, M.steelDark, [-0.02, -0.36, 0]);
  box(group, 0.62, 0.045, 0.7, M.steel, [-0.16, -0.24, 0]);
  box(group, 0.1, 0.18, 0.7, M.steel, [0.47, -0.31, 0]);
  box(group, 0.16, 0.26, 0.58, M.steel, [-0.5, -0.34, 0]);
  box(group, 0.18, 0.04, 0.4, M.steelDark, [-0.15, -0.48, 0]);
  for (const x of [-1.03, -0.47]) {
    for (const z of [-0.327, 0.327]) {
      cylinder(group, 0.034, 0.034, 0.012, 10, M.steelDark, [x, -0.035, z], [Math.PI / 2, 0, 0]);
      cylinder(group, 0.018, 0.018, 0.014, 8, M.steelBright, [x, -0.035, z + (z > 0 ? 0.001 : -0.001)], [Math.PI / 2, 0, 0]);
    }
  }

  // Pistol grip: slimmer than the old block, with a steel ferrule and carved
  // finger grooves rather than raised decorative strips.
  const grip = new THREE.Group();
  grip.position.set(-1.46, -0.48, 0);
  grip.rotation.z = -0.22;
  group.add(grip);
  const gripProfile = [
    [-0.16, 0.04], [0.15, 0.04], [0.205, -0.12], [0.16, -0.38],
    [0.06, -0.58], [-0.08, -0.61], [-0.19, -0.44], [-0.235, -0.19],
    [-0.22, -0.02],
  ];
  const gripWood = extrudedProfile(gripProfile, 0.32, 0.018, M.woodDark);
  grip.add(gripWood);
  for (const z of [-0.17, 0.17]) {
    for (let i = 0; i < 2; i++) {
      const groove = box(grip, 0.23, 0.012, 0.008, M.woodDark, [-0.005 - i * 0.03, -0.22 - i * 0.17, z]);
      groove.rotation.z = -0.1;
    }
    cylinder(grip, 0.022, 0.022, 0.012, 10, M.steelDark, [-0.02, -0.22, z], [Math.PI / 2, 0, 0]);
  }
  rbox(grip, 0.37, 0.1, 0.38, 0.035, M.steel, [0, 0.04, 0]);
  box(grip, 0.03, 0.05, 0.2, M.steelDark, [-0.18, 0.005, 0.17]);
  cylinder(grip, 0.026, 0.026, 0.014, 10, M.steelDark, [-0.03, -0.6, 0], [0, 0, 0]);

  // Magazine catch and its axis pin.
  rbox(group, 0.23, 0.095, 0.075, 0.018, M.steelDark, [0.47, -0.39, 0.335]);
  box(group, 0.09, 0.24, 0.045, M.steelDark, [0.54, -0.52, 0.36]);
  for (let i = 0; i < 3; i++) box(group, 0.07, 0.012, 0.008, M.steel, [0.54, -0.62 + i * 0.035, 0.383]);
  cylinder(group, 0.032, 0.032, 0.03, 10, M.steelDark, [0.36, -0.43, 0.334], [Math.PI / 2, 0, 0]);
  torus(group, 0.085, 0.02, 5, 12, M.steelDark, [-1.71, -0.22, 0.3], [Math.PI / 2, 0, 0]);

  // Rear sight block, stock tang and sling loop.
  rbox(group, 0.45, 0.2, 0.58, 0.03, M.steel, [0.87, 0.54, 0]);
  box(group, 0.58, 0.08, 0.3, M.steelDark, [-1.94, 0.12, 0]);
  box(group, 0.08, 0.4, 0.1, M.steel, [-1.85, 0.32, 0]);
  torus(group, 0.085, 0.018, 5, 12, M.steelDark, [-1.62, 0.0, 0.31], [Math.PI / 2, 0, 0]);

  // Engraved receiver markings, deliberately subdued.
  const decal = etchedDecal(
    makeGunMarkTexture('AK-47', '7.62×39 // MILLED RECEIVER', 'SN 1949-762 // IZHEVSK'),
    { opacity: 0.3, color: 0xc1c7c2 },
  );
  addMesh(group, new THREE.PlaneGeometry(0.72, 0.17), decal, [0.68, -0.055, 0.327]);
  const decalL = etchedDecal(
    makeGunMarkTexture('AK-47', 'АВТОМАТ КАЛАШНИКОВА', 'ИЖЕВСК 1949'),
    { opacity: 0.2, color: 0xb8beb7 },
  );
  addMesh(group, new THREE.PlaneGeometry(0.82, 0.18), decalL, [-1.28, 0.28, -0.327], [0, Math.PI, 0]);

  return group;
}

/* -------------------------------------------------------------------------- */
/*  barrel & front sight                                                       */
/* -------------------------------------------------------------------------- */

function buildAKBarrel(M) {
  const group = new THREE.Group();
  const barrel = new THREE.Group();
  group.add(barrel);

  cylinder(barrel, 0.115, 0.13, 0.46, 18, M.steelDark, [1.3, 0.14, 0], [0, 0, Math.PI / 2]);
  cylinder(barrel, 0.093, 0.105, 2.55, 20, M.steel, [2.83, 0.14, 0], [0, 0, Math.PI / 2]);
  cylinder(barrel, 0.085, 0.09, 0.28, 16, M.steelDark, [4.23, 0.14, 0], [0, 0, Math.PI / 2]);
  cylinder(barrel, 0.098, 0.098, 0.09, 14, M.steelBright, [4.4, 0.14, 0], [0, 0, Math.PI / 2]);
  // Barrel shoulder where it leaves the front trunnion.
  torus(barrel, 0.118, 0.016, 5, 18, M.steel, [1.56, 0.14, 0], [0, Math.PI / 2, 0]);
  torus(barrel, 0.104, 0.011, 5, 18, M.steelDark, [1.63, 0.14, 0], [0, Math.PI / 2, 0]);
  // Muzzle nut with wrench flats and a proper crown.
  cylinder(barrel, 0.105, 0.105, 0.08, 14, M.steel, [4.47, 0.14, 0], [0, 0, Math.PI / 2]);
  for (const z of [-0.085, 0.085]) box(barrel, 0.075, 0.1, 0.025, M.steelDark, [4.47, 0.14, z]);
  for (const y of [0.08, 0.2]) box(barrel, 0.075, 0.025, 0.16, M.steelDark, [4.47, y, 0]);
  torus(barrel, 0.09, 0.018, 5, 16, M.steelBright, [4.5, 0.14, 0], [0, Math.PI / 2, 0]);
  torus(barrel, 0.058, 0.009, 5, 14, M.steelDark, [4.51, 0.14, 0], [0, Math.PI / 2, 0]);
  cylinder(barrel, 0.05, 0.05, 0.03, 12, M.steelDark, [4.52, 0.14, 0], [0, 0, Math.PI / 2]);
  cylinder(barrel, 0.04, 0.04, 0.012, 12, M.steelBright, [4.538, 0.14, 0], [0, 0, Math.PI / 2]);

  // Gas block sitting ahead of the wooden handguard, with the gas-tube
  // interface, sling swivel and bayonet-lug base.
  rbox(barrel, 0.28, 0.27, 0.23, 0.035, M.steel, [2.77, 0.25, 0]);
  box(barrel, 0.23, 0.07, 0.19, M.steelDark, [2.77, 0.4, 0]);
  box(barrel, 0.22, 0.08, 0.15, M.steelDark, [2.77, 0.05, 0]);
  torus(barrel, 0.11, 0.018, 5, 14, M.steelBright, [2.9, 0.14, 0], [0, Math.PI / 2, 0]);
  torus(barrel, 0.062, 0.011, 5, 14, M.steelDark, [2.64, 0.31, 0], [0, Math.PI / 2, 0]);
  torus(barrel, 0.085, 0.019, 5, 12, M.steelDark, [2.79, 0.25, -0.16], [Math.PI / 2, 0.25, 0]);
  box(barrel, 0.16, 0.16, 0.04, M.steel, [2.77, -0.01, 0.13]);
  cylinder(barrel, 0.025, 0.025, 0.08, 8, M.steelDark, [2.75, 0.38, 0.12], [Math.PI / 2, 0, 0]);

  // Front sight base, protective ears, elevation drum and bayonet lug.
  rbox(barrel, 0.3, 0.21, 0.25, 0.022, M.steel, [3.76, 0.3, 0]);
  for (const z of [-0.12, 0.12]) {
    box(barrel, 0.16, 0.28, 0.05, M.steel, [3.78, 0.5, z]);
    const ear = box(barrel, 0.16, 0.05, 0.05, M.steel, [3.81, 0.65, z]);
    ear.rotation.z = -0.2;
  }
  box(barrel, 0.08, 0.055, 0.3, M.steel, [3.78, 0.63, 0]);
  const post = new THREE.Group();
  post.position.set(3.78, 0.54, 0);
  barrel.add(post);
  cylinder(post, 0.013, 0.018, 0.2, 8, M.steelBright, [0, 0.02, 0]);
  torus(post, 0.035, 0.012, 4, 10, M.steelDark, [0, 0.13, 0], [0, Math.PI / 2, 0]);
  // Elevation drum and click plunger on the right side of the sight.
  const drum = new THREE.Group();
  drum.position.set(3.76, 0.39, 0.17);
  barrel.add(drum);
  cylinder(drum, 0.075, 0.075, 0.07, 14, M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(drum, 0.012, 0.018, 0.012, M.steelDark, [Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.04]);
  }
  cylinder(barrel, 0.02, 0.02, 0.12, 8, M.steelDark, [3.76, 0.44, 0.16], [Math.PI / 2, 0, 0]);
  // Bayonet lug under the sight block.
  box(barrel, 0.28, 0.1, 0.16, M.steel, [3.97, -0.02, 0]);
  box(barrel, 0.12, 0.08, 0.18, M.steelDark, [4.05, -0.11, 0]);
  box(barrel, 0.06, 0.05, 0.05, M.steelDark, [3.91, -0.07, 0]);

  // Cleaning rod with its slotted head and retaining collar.
  cylinder(barrel, 0.016, 0.016, 1.4, 8, M.steelDark, [3.53, -0.06, 0], [0, 0, Math.PI / 2]);
  torus(barrel, 0.028, 0.008, 4, 10, M.steelDark, [4.23, -0.06, 0], [0, Math.PI / 2, 0]);
  cylinder(barrel, 0.032, 0.032, 0.09, 10, M.steelDark, [4.2, -0.06, 0], [0, 0, Math.PI / 2]);
  for (const y of [-0.026, -0.094]) box(barrel, 0.06, 0.01, 0.035, M.steel, [4.2, y, 0]);
  torus(barrel, 0.022, 0.006, 4, 10, M.steel, [2.88, -0.06, 0], [0, Math.PI / 2, 0]);

  // Heat witness bands.
  const heatMat = M.heat.clone();
  heatMat.emissiveIntensity = 0;
  for (const x of [1.85, 2.75, 3.4]) {
    torus(barrel, 0.101, 0.012, 4, 18, heatMat, [x, 0.14, 0], [0, Math.PI / 2, 0]);
  }

  const flash = makeMuzzleFlash(M, 0.17);
  flash.group.position.set(4.68, 0.14, 0);
  group.add(flash.group);

  function update(t, dt, a, age) {
    const adjust = a * smoothstep(0.15, 0.8, age);
    post.position.y = 0.54 + 0.035 * adjust * (0.7 + 0.3 * Math.sin(age * 3.8));
    const heat = a * smoothstep(0.4, 2, age);
    heatMat.emissiveIntensity = heat * 0.3;
    const shot = a * smoothstep(0.9, 1.05, age) * (1 - smoothstep(1.2, 1.55, age));
    flash.set(shot);
    flash.group.rotation.z = Math.random() * 0.04;
    barrel.position.y = Math.sin(age * 43) * 0.0025 * heat;
    return { step: stepAt(age, 0.55, 1.3) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  gas system                                                                 */
/* -------------------------------------------------------------------------- */

function buildAKGas(M) {
  const group = new THREE.Group();
  const piston = new THREE.Group();
  group.add(piston);

  // Gas tube.
  cylinder(group, 0.062, 0.062, 1.48, 16, M.steelDark, [1.88, 0.52, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.076, 0.076, 0.12, 16, M.steel, [1.15, 0.52, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.072, 0.072, 0.1, 16, M.steel, [2.62, 0.52, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 4; i++) {
    torus(group, 0.078, 0.012, 4, 14, M.steelBright, [1.28 + i * 0.33, 0.52, 0], [0, Math.PI / 2, 0]);
  }
  // Vent holes.
  for (let i = 0; i < 3; i++) {
    cylinder(group, 0.025, 0.025, 0.02, 8, M.steelDark, [1.55 + i * 0.25, 0.585, 0], [Math.PI / 2, 0, 0]);
    torus(group, 0.029, 0.006, 4, 10, M.steel, [1.55 + i * 0.25, 0.59, 0], [Math.PI / 2, 0, 0]);
  }
  // Piston head, gas rings and op rod.
  cylinder(piston, 0.058, 0.058, 0.25, 14, M.steelBright, [1.4, 0.52, 0], [0, 0, Math.PI / 2]);
  cylinder(piston, 0.036, 0.036, 0.9, 10, M.steel, [1.87, 0.52, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 3; i++) {
    torus(piston, 0.061, 0.008, 4, 12, M.steelDark, [1.34 - i * 0.045, 0.52, 0], [0, Math.PI / 2, 0]);
  }
  torus(piston, 0.058, 0.01, 4, 12, M.steelDark, [1.48, 0.52, 0], [0, Math.PI / 2, 0]);
  // Gas-block interface at the front of the wooden handguard.
  rbox(group, 0.24, 0.24, 0.27, 0.025, M.steelDark, [2.71, 0.44, 0]);
  box(group, 0.09, 0.08, 0.2, M.steel, [2.61, 0.38, 0]);
  // Gas-tube lock lever at the rear sight block.
  const latch = new THREE.Group();
  latch.position.set(1.1, 0.46, 0.14);
  group.add(latch);
  box(latch, 0.3, 0.055, 0.045, M.steel, [0.08, 0, 0]);
  addMesh(latch, new THREE.SphereGeometry(0.035, 10, 8), M.steelBright, [0.24, -0.015, 0.02]);
  cylinder(latch, 0.045, 0.045, 0.06, 10, M.steelDark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  // Return spring at the rear of the gas tube.
  cylinder(group, 0.04, 0.04, 0.15, 10, M.steelBright, [1.16, 0.52, 0], [0, 0, Math.PI / 2]);

  // A subtle vent plume, visible only when the part is selected.
  const ventMat = M.gas.clone();
  ventMat.color.set(0xb7c4c5);
  const vents = [];
  for (let i = 0; i < 3; i++) {
    const mat = ventMat.clone();
    mat.opacity = 0;
    const mesh = addMesh(
      group,
      new THREE.ConeGeometry(0.03, 0.3, 7, 1, true),
      mat,
      [1.55 + i * 0.25, 0.64, 0],
      [0, 0, 0],
    );
    mesh.userData.noPick = true;
    vents.push({ mat, mesh });
  }

  function update(t, dt, a, age) {
    const cycle = a * smoothstep(0.25, 0.75, age) * (1 - smoothstep(1.45, 1.9, age));
    piston.position.x = -0.16 * cycle;
    const vent = a * smoothstep(0.45, 0.7, age) * (1 - smoothstep(1.7, 2.1, age));
    vents.forEach((v, i) => {
      v.mat.opacity = vent * (0.08 + 0.04 * Math.sin(age * 12 + i));
      v.mesh.scale.y = 0.45 + vent * 0.55;
    });
    return { step: stepAt(age, 0.45, 1.3) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  bolt carrier & dust cover                                                  */
/* -------------------------------------------------------------------------- */

function buildAKBolt(M) {
  const group = new THREE.Group();
  const cover = new THREE.Group();
  const carrier = new THREE.Group();
  group.add(cover, carrier);

  // Smooth stamped dust cover with two shallow stiffening grooves and the
  // recoil-spring button. A real AK cover is not a Picatinny rail.
  rbox(cover, 2.72, 0.16, 0.62, 0.075, M.phosphate, [-0.38, 0.58, 0]);
  for (const z of [-0.13, 0.13]) {
    box(cover, 2.28, 0.008, 0.018, M.steelDark, [-0.38, 0.664, z]);
  }
  box(cover, 0.12, 0.08, 0.48, M.steelDark, [-1.72, 0.52, 0]);
  cylinder(cover, 0.075, 0.068, 0.06, 14, M.steelDark, [-1.82, 0.58, 0], [0, 0, Math.PI / 2]);
  box(cover, 0.016, 0.095, 0.022, M.steelBright, [-1.855, 0.58, 0]);
  box(cover, 0.08, 0.025, 0.52, M.steel, [1.0, 0.54, 0]);
  for (const x of [-1.35, 0.55]) screw(cover, x, 0.54, 0.29, M, 0.018, 0.013);

  // Carrier body with charging handle, lightening cuts and cam pin.
  rbox(carrier, 1.72, 0.3, 0.42, 0.045, M.steel, [-0.15, 0.26, 0]);
  box(carrier, 0.38, 0.08, 0.48, M.steel, [-0.9, 0.31, 0]);
  for (const z of [-0.216, 0.216]) {
    box(carrier, 1.1, 0.035, 0.014, M.steelDark, [-0.2, 0.2, z]);
    box(carrier, 0.72, 0.022, 0.012, M.steelDark, [-0.28, 0.34, z]);
  }
  // Charging handle: stem, collar and the small teardrop knob.
  box(carrier, 0.13, 0.14, 0.2, M.steel, [0.72, 0.27, 0.26]);
  cylinder(carrier, 0.055, 0.055, 0.12, 12, M.steel, [0.72, 0.31, 0.35], [Math.PI / 2, 0, 0]);
  addMesh(carrier, new THREE.SphereGeometry(0.06, 14, 10), M.steel, [0.72, 0.32, 0.405]);
  torus(carrier, 0.06, 0.01, 5, 16, M.steelDark, [0.72, 0.32, 0.37], [Math.PI / 2, 0, 0]);
  // Rotating bolt head, lugs and extractor.
  cylinder(carrier, 0.105, 0.105, 0.2, 16, M.steel, [0.83, 0.25, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 2; i++) {
    const a = i ? Math.PI / 2 : -Math.PI / 2;
    const lug = box(carrier, 0.11, 0.045, 0.085, M.steelBright, [0.92, 0.25 + Math.cos(a) * 0.115, Math.sin(a) * 0.115]);
    lug.rotation.x = a;
  }
  box(carrier, 0.16, 0.04, 0.04, M.steelDark, [0.85, 0.36, 0.02]);
  box(carrier, 0.13, 0.055, 0.035, M.steelDark, [0.94, 0.25, 0.05]);
  cylinder(carrier, 0.022, 0.022, 0.3, 8, M.steelDark, [-0.9, 0.26, 0], [0, 0, Math.PI / 2]);

  // Recoil spring guide and spring behind the carrier.
  const spring = new THREE.Group();
  carrier.add(spring);
  cylinder(spring, 0.022, 0.022, 1.05, 8, M.steelBright, [-1.42, 0.28, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 16; i++) {
    torus(spring, 0.08, 0.009, 4, 10, M.steel, [-1.95 + i * 0.055, 0.28, 0], [0, Math.PI / 2, 0]);
  }

  // Brass case.
  const shell = new THREE.Group();
  shell.visible = false;
  group.add(shell);
  cylinder(shell, 0.045, 0.045, 0.29, 10, M.brass, [0, 0, 0], [0, 0, Math.PI / 2]);
  cylinder(shell, 0.024, 0.045, 0.06, 10, M.brass, [0.17, 0, 0], [0, 0, Math.PI / 2]);

  function update(t, dt, a, age) {
    const strip = smoothstep(0.12, 0.55, age) * (1 - smoothstep(2.25, 2.6, age));
    const back = smoothstep(0.55, 1.0, age) * (1 - smoothstep(1.6, 2.05, age));
    cover.position.set(0.26 * strip * a, 0.2 * strip * a, 0);
    cover.rotation.z = 0.08 * strip * a;
    carrier.position.x = -0.55 * back * a;
    spring.position.x = 0.1 * back * a;
    const eject = smoothstep(0.98, 1.1, age) * (1 - smoothstep(1.5, 1.75, age));
    shell.visible = eject > 0.01;
    shell.position.set(0.14 + eject * 0.25, 0.32 + eject * 0.42, 0.2 + eject * 0.8);
    shell.rotation.set(eject * 1.4, eject * 0.8, eject * 1.2);
    return { step: stepAt(age, 0.48, 1.32) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  curved 30-round magazine                                                   */
/* -------------------------------------------------------------------------- */

function buildAKMagazine(M) {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0.31, -0.34, 0);
  group.add(pivot);

  // Smooth, strongly curved 30-round body. A single extruded profile avoids
  // the stacked-box silhouette and gives the magazine its proper banana arc.
  const points = [
    [-0.33, 0.10], [0.30, 0.10], [0.34, -0.18], [0.40, -0.44],
    [0.48, -0.70], [0.58, -0.96], [0.73, -1.20], [0.86, -1.40],
    [0.78, -1.51], [0.47, -1.49], [0.27, -1.32], [0.10, -1.06],
    [-0.02, -0.80], [-0.13, -0.52], [-0.22, -0.24], [-0.29, 0.10],
  ];
  const body = extrudedProfile(points, 0.46, 0.018, M.blued);
  pivot.add(body);

  // Shallow stamped stiffening ribs, following the curve at roughly the same
  // spacing as a real steel AK magazine.
  const ribs = [
    [0.03, -0.14, 0.56, -0.05],
    [0.06, -0.38, 0.59, -0.08],
    [0.11, -0.62, 0.61, -0.12],
    [0.17, -0.86, 0.63, -0.16],
    [0.24, -1.10, 0.64, -0.20],
    [0.31, -1.31, 0.58, -0.24],
  ];
  for (const [x, y, w, r] of ribs) {
    const rib = rbox(pivot, w, 0.027, 0.466, 0.01, M.steel, [x, y, 0]);
    rib.rotation.z = r;
    const groove = box(pivot, w - 0.03, 0.008, 0.472, M.steelDark, [x, y - 0.022, 0]);
    groove.rotation.z = r;
  }
  // The die-stamped spine runs along each side of the body.
  for (const z of [-0.238, 0.238]) {
    for (const [x, y, h, r] of [
      [0.05, -0.34, 0.34, -0.22], [0.14, -0.67, 0.34, -0.28],
      [0.25, -0.99, 0.32, -0.34], [0.38, -1.27, 0.28, -0.42],
    ]) {
      const spine = box(pivot, 0.035, h, 0.008, M.steelDark, [x, y, z]);
      spine.rotation.z = r;
    }
  }
  // Floorplate: a shallow curved cap with front and rear lips.
  const floor = new THREE.Group();
  floor.position.set(0.62, -1.53, 0);
  floor.rotation.z = -0.5;
  pivot.add(floor);
  rbox(floor, 0.56, 0.085, 0.515, 0.018, M.steelDark, [0, 0, 0]);
  rbox(floor, 0.49, 0.035, 0.46, 0.012, M.steel, [0.015, -0.045, 0]);
  for (const x of [-0.255, 0.255]) {
    box(floor, 0.055, 0.075, 0.53, M.steel, [x, -0.015, 0]);
  }
  box(floor, 0.24, 0.02, 0.25, M.steelDark, [0.02, 0.045, 0]);
  screw(floor, 0.02, 0.052, 0.09, M, 0.018, 0.012);
  screw(floor, 0.02, 0.052, -0.09, M, 0.018, 0.012);
  // Feed lips, rear locking lug and front catch.
  rbox(pivot, 0.53, 0.08, 0.45, 0.018, M.steel, [0.0, -0.005, 0]);
  for (const z of [-0.225, 0.225]) {
    box(pivot, 0.42, 0.07, 0.03, M.steel, [0.03, 0.04, z]);
  }
  box(pivot, 0.12, 0.12, 0.16, M.steel, [-0.29, -0.12, 0.08]);
  box(pivot, 0.12, 0.07, 0.15, M.steel, [0.55, -0.08, 0]);
  box(pivot, 0.09, 0.14, 0.26, M.steel, [0.53, -0.58, 0]);

  // Follower and visible top rounds.
  const feed = new THREE.Group();
  pivot.add(feed);
  box(feed, 0.52, 0.035, 0.4, M.steelBright, [0.02, -0.22, 0]);
  for (let i = 0; i < 2; i++) {
    addRound(feed, M, {
      x: 0.35, y: -0.1 - i * 0.13, z: i ? 0.09 : -0.09,
      length: 0.42, radius: 0.038,
    });
  }
  for (let i = 0; i < 7; i++) {
    torus(pivot, 0.16 - i * 0.006, 0.007, 4, 10, M.steelBright, [0.12, -0.55 - i * 0.08, 0], [Math.PI / 2, 0, 0]);
  }

  function update(t, dt, a, age) {
    const drop = smoothstep(0.42, 1.0, age) * a;
    const feedUp = smoothstep(0.7, 1.35, age) * a;
    pivot.position.y = -0.34 - 0.2 * drop;
    pivot.rotation.z = -0.12 * drop;
    feed.visible = drop > .02;
    feed.position.y = .1 * feedUp;
    return { step: stepAt(age, 0.48, 1.22) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  laminated wood stock                                                       */
/* -------------------------------------------------------------------------- */

function buildAKStock(M) {
  const group = new THREE.Group();
  const stock = new THREE.Group();
  group.add(stock);

  const profile = [
    [-1.72, 0.38], [-1.98, 0.27], [-2.28, 0.21], [-2.65, 0.22],
    [-3.05, 0.26], [-3.5, 0.31], [-4.0, 0.35], [-4.32, 0.35],
    [-4.46, 0.29], [-4.46, -0.42], [-4.3, -0.53], [-4.0, -0.57],
    [-3.55, -0.54], [-3.05, -0.47], [-2.6, -0.41], [-2.25, -0.36],
    [-1.95, -0.26], [-1.72, -0.10],
  ];
  const wood = extrudedProfile(profile, 0.35, 0.026, M.wood);
  stock.add(wood);
  // Thin lamination seams on the cheeks; no bright edge strip across the comb.
  for (const z of [-0.179, 0.179]) {
    box(stock, 2.28, 0.012, 0.006, M.woodDark, [-3.05, 0.31, z]);
    box(stock, 1.65, 0.01, 0.006, M.woodDark, [-3.0, -0.33, z]);
  }
  // Stock cross-bolt with steel escutcheons.
  cylinder(stock, 0.045, 0.045, 0.38, 12, M.steelDark, [-2.03, -0.04, 0], [Math.PI / 2, 0, 0]);
  for (const z of [-0.19, 0.19]) {
    cylinder(stock, 0.064, 0.064, 0.018, 12, M.steel, [-2.03, -0.04, z], [Math.PI / 2, 0, 0]);
  }
  // Sling swivel with a reinforced base plate.
  box(stock, 0.17, 0.12, 0.035, M.steel, [-3.78, -0.4, 0.19]);
  torus(stock, 0.085, 0.022, 5, 12, M.steelDark, [-3.7, -0.47, 0.215], [Math.PI / 2, 0, 0]);
  cylinder(stock, 0.022, 0.022, 0.08, 8, M.steelBright, [-3.7, -0.43, 0.22], [Math.PI / 2, 0, 0]);

  // Buttplate that opens to the issue-kit cavity.
  const buttPivot = new THREE.Group();
  buttPivot.position.set(-4.46, 0.15, 0);
  stock.add(buttPivot);
  const plate = new THREE.Group();
  buttPivot.add(plate);
  rbox(plate, 0.09, 0.72, 0.43, 0.025, M.steelDark, [-0.015, -0.24, 0]);
  box(plate, 0.03, 0.74, 0.44, M.steelDark, [-0.035, -0.24, 0]);
  // Stamped steel buttplate with a single reinforcement bead and a trapdoor.
  box(plate, 0.016, 0.62, 0.03, M.steel, [-0.055, -0.24, 0.2]);
  box(plate, 0.016, 0.62, 0.03, M.steel, [-0.055, -0.24, -0.2]);
  rbox(plate, 0.022, 0.27, 0.23, 0.012, M.steelDark, [-0.1, -0.24, 0]);
  box(plate, 0.014, 0.23, 0.17, M.steel, [-0.115, -0.24, 0]);
  box(plate, 0.06, 0.03, 0.12, M.steel, [-0.1, -0.07, 0]);
  for (const z of [-0.08, 0.08]) {
    cylinder(plate, 0.018, 0.018, 0.035, 8, M.steel, [-0.11, -0.38, z], [Math.PI / 2, 0, 0]);
    cylinder(plate, 0.018, 0.018, 0.035, 8, M.steel, [-0.11, -0.1, z], [Math.PI / 2, 0, 0]);
  }
  screw(plate, 0.07, -0.05, 0.16, M, 0.021, 0.016);
  screw(plate, 0.07, -0.05, -0.16, M, 0.021, 0.016);
  // Wrist reinforcement and rear sling slot.
  screw(stock, -2.02, -0.06, 0.19, M, 0.026, 0.018);
  screw(stock, -2.02, -0.06, -0.19, M, 0.026, 0.018);
  // Cavity and cleaning kit.
  box(stock, 0.06, 0.48, 0.3, M.steelDark, [-4.27, -0.06, 0]);
  const kit = new THREE.Group();
  kit.position.set(-4.09, -0.11, 0);
  stock.add(kit);
  cylinder(kit, 0.07, 0.07, 0.32, 12, M.steelBright, [0, 0, 0], [0, 0, Math.PI / 2]);
  cylinder(kit, 0.028, 0.028, 0.56, 8, M.steel, [0, 0, 0], [0, 0, Math.PI / 2]);
  box(kit, 0.12, 0.08, 0.08, M.brass, [0.16, 0, 0]);
  kit.visible = false;

  function update(t, dt, a, age) {
    const open = a * smoothstep(0.2, 0.85, age);
    buttPivot.rotation.z = 1.15 * open;
    kit.visible = open > 0.12;
    kit.position.x = -4.09 + 0.17 * open;
    kit.rotation.z = 0.2 * open;
    stock.rotation.z = -0.012 * open;
    return { step: stepAt(age, 0.45, 1.15) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  handguard                                                                  */
/* -------------------------------------------------------------------------- */

function buildAKHandguard(M) {
  const group = new THREE.Group();
  const upper = new THREE.Group();
  const lower = new THREE.Group();
  group.add(upper, lower);

  // Upper wooden handguard, deep enough to shroud the gas tube as on a real AK.
  rbox(upper, 1.18, 0.22, 0.37, 0.07, M.wood, [1.82, 0.56, 0]);
  // A shallow palm swell on each cheek, proud of the main shell rather than
  // wrapped around it.
  for (const z of [-0.183, 0.183]) {
    rbox(upper, 0.86, 0.15, 0.024, 0.014, M.wood, [1.82, 0.56, z]);
  }
  rbox(upper, 0.09, 0.23, 0.38, 0.02, M.steelDark, [1.17, 0.56, 0]);
  rbox(upper, 0.09, 0.23, 0.38, 0.02, M.steelDark, [2.47, 0.56, 0]);
  for (const x of [1.17, 2.47]) {
    torus(upper, 0.085, 0.01, 4, 12, M.steelDark, [x, 0.56, 0], [0, Math.PI / 2, 0]);
    screw(upper, x, 0.56, 0.193, M, 0.018, 0.012);
  }
  // A single shallow finger groove under the rear ferrule.
  box(upper, 0.55, 0.014, 0.014, M.woodDark, [1.46, 0.455, 0.185]);

  // Lower handguard: a single deep wooden trough around the barrel, with a
  // palm swell, shallow finger grooves and steel front/rear ferrules.
  const lowerProfile = [
    [1.19, 0.11], [1.37, 0.13], [2.20, 0.12], [2.51, 0.10],
    [2.63, 0.05], [2.62, -0.12], [2.46, -0.22], [1.55, -0.23],
    [1.26, -0.19], [1.18, -0.08],
  ];
  lower.add(extrudedProfile(lowerProfile, 0.40, 0.026, M.wood));
  // The palm swell is a side cheek, not a second full-width shell.
  for (const z of [-0.211, 0.211]) {
    rbox(lower, 0.68, 0.25, 0.03, 0.02, M.wood, [1.52, -0.05, z]);
  }
  for (let i = 0; i < 3; i++) {
    box(lower, 0.94, 0.011, 0.012, M.woodDark, [1.92, -0.155 - i * 0.032, 0.226]);
  }
  for (let i = 0; i < 4; i++) {
    box(lower, 0.07, 0.011, 0.012, M.woodDark, [1.45 + i * 0.28, -0.212, 0.226]);
  }
  rbox(lower, 0.1, 0.32, 0.46, 0.02, M.steelDark, [1.16, -0.04, 0]);
  rbox(lower, 0.1, 0.32, 0.46, 0.02, M.steelDark, [2.64, -0.04, 0]);
  for (const x of [1.16, 2.64]) {
    box(lower, 0.065, 0.035, 0.48, M.steel, [x, -0.13, 0]);
    cylinder(lower, 0.018, 0.018, 0.035, 8, M.steelBright, [x, -0.06, 0.235], [Math.PI / 2, 0, 0]);
  }
  // Heat shield inside (visible when separated), with pressed vent slots.
  rbox(lower, 1.1, 0.1, 0.28, 0.02, M.steel, [1.9, -0.02, 0]);
  for (let i = 0; i < 5; i++) {
    box(lower, 0.1, 0.06, 0.008, M.steelDark, [1.55 + i * 0.16, -0.02, 0.145]);
    box(lower, 0.1, 0.06, 0.008, M.steelDark, [1.55 + i * 0.16, -0.02, -0.145]);
  }
  torus(lower, 0.09, 0.014, 4, 14, M.steelBright, [1.95, -0.02, 0], [0, Math.PI / 2, 0]);
  screw(lower, 2.52, -0.09, 0.23, M, 0.02, 0.015);

  function update(t, dt, a, age) {
    const open = a * smoothstep(0.16, 0.92, age);
    upper.position.y = 0.18 * open;
    upper.position.x = 0.08 * open;
    upper.rotation.z = 0.09 * open;
    lower.position.y = -0.09 * open;
    lower.position.z = 0.3 * open;
    lower.rotation.x = -0.22 * open;
    lower.rotation.z = -0.04 * open;
    return { step: stepAt(age, 0.48, 1.2) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  tangent rear sight                                                         */
/* -------------------------------------------------------------------------- */

function buildAKSight(M) {
  const group = new THREE.Group();
  rbox(group, 0.5, 0.16, 0.46, 0.025, M.steel, [0.88, 0.64, 0]);
  box(group, 0.62, 0.035, 0.32, M.steelDark, [0.88, 0.57, 0]);

  const leaf = new THREE.Group();
  leaf.position.set(0.64, 0.68, 0);
  group.add(leaf);
  box(leaf, 0.6, 0.035, 0.08, M.steel, [0.26, 0.05, 0]);
  box(leaf, 0.5, 0.025, 0.05, M.steelBright, [0.26, 0.073, 0]);
  // Notch plate.
  box(leaf, 0.16, 0.12, 0.1, M.steelDark, [0.54, 0.09, 0]);
  box(leaf, 0.025, 0.09, 0.11, M.steelBright, [0.5, 0.14, 0]);
  box(leaf, 0.025, 0.09, 0.11, M.steelBright, [0.6, 0.14, 0]);
  // Slider.
  const slider = new THREE.Group();
  slider.position.set(0.42, 0.065, 0);
  leaf.add(slider);
  rbox(slider, 0.1, 0.08, 0.14, 0.012, M.steelDark, [0, 0.02, 0]);
  box(slider, 0.045, 0.015, 0.18, M.steelBright, [0, 0.07, 0]);
  // Range graduations.
  for (let i = 0; i < 8; i++) {
    box(group, 0.008, 0.07, 0.02, M.steelBright, [0.75 + i * 0.045, 0.75, 0.18]);
    box(group, 0.008, 0.07, 0.02, M.steelBright, [0.75 + i * 0.045, 0.75, -0.18]);
  }
  // Rear sight block.
  box(group, 0.18, 0.12, 0.34, M.steelDark, [0.75, 0.56, 0]);

  function update(t, dt, a, age) {
    const lift = a * smoothstep(0.2, 0.85, age);
    leaf.rotation.z = -0.78 * lift;
    slider.position.x = 0.42 + 0.12 * lift;
    return { step: stepAt(age, 0.42, 1.08) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  trigger group                                                              */
/* -------------------------------------------------------------------------- */

function buildAKTrigger(M) {
  const group = new THREE.Group();
  const housing = new THREE.Group();
  group.add(housing);

  // Trigger guard.
  tubeFromPoints(housing, [
    [-1.34, -0.5, 0], [-1.3, -0.92, 0], [-0.45, -0.94, 0], [-0.36, -0.61, 0],
  ], 0.035, M.steel, 22);
  rbox(housing, 1.05, 0.2, 0.34, 0.03, M.steelDark, [-0.83, -0.48, 0]);

  // Trigger blade.
  const trigger = new THREE.Group();
  trigger.position.set(-0.92, -0.54, 0);
  housing.add(trigger);
  box(trigger, 0.05, 0.26, 0.07, M.steel, [0.02, -0.12, 0]);
  rbox(trigger, 0.08, 0.08, 0.12, 0.02, M.steel, [0.02, -0.28, 0]);
  // Hammer.
  const hammer = new THREE.Group();
  hammer.position.set(-1.24, -0.45, 0);
  housing.add(hammer);
  cylinder(hammer, 0.09, 0.09, 0.16, 12, M.steel, [0, 0, 0], [0, 0, Math.PI / 2]);
  box(hammer, 0.2, 0.34, 0.1, M.steelBright, [0.16, 0.13, 0]);
  box(hammer, 0.13, 0.08, 0.12, M.steelDark, [0.25, 0.32, 0]);
  // Sear / disconnector.
  const sear = new THREE.Group();
  sear.position.set(-1.03, -0.53, 0);
  housing.add(sear);
  box(sear, 0.32, 0.05, 0.12, M.steelBright, [0.12, 0, 0]);
  cylinder(sear, 0.035, 0.035, 0.14, 8, M.steel, [0, 0, 0], [0, 0, Math.PI / 2]);
  // Axis pins.
  for (const x of [-1.24, -0.72]) {
    cylinder(housing, 0.03, 0.03, 0.38, 10, M.steelBright, [x, -0.45, 0.18], [Math.PI / 2, 0, 0]);
  }

  function update(t, dt, a, age) {
    const pull = smoothstep(0.2, 0.75, age) * (1 - smoothstep(1.15, 1.45, age));
    const shot = smoothstep(0.75, 0.92, age) * (1 - smoothstep(1.15, 1.4, age));
    trigger.rotation.z = -0.38 * pull * a;
    hammer.rotation.z = -0.72 * shot * a;
    sear.rotation.z = 0.3 * shot * a;
    housing.position.y = -0.018 * shot * a;
    return { step: stepAt(age, 0.45, 1.15) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  definition + kit                                                           */
/* -------------------------------------------------------------------------- */

export const AK47_SPEC = {
  id: 'ak47',
  index: 3,
  selectCode: 'AK–47',
  selectName: '突击',
  brandLead: 'KALASHNIKOV',
  brandModel: 'AK–47',
  subtitle: '7.62mm 突击步枪 · 全长 880 mm',
  oal: 880,
  oalText: '880 mm',
  title: 'KALASHNIKOV AK-47 — 7.62×39 突击步枪 · 交互拆解档案',
  ariaLabel: '可交互的 AK-47 突击步枪三维模型',
  accent: '#ff8d58',
  accentRGB: '255, 141, 88',
  fit: 1.0,
  rootY: 0.0,
  focusY: 0.02,
  rootTilt: -0.012,
  initialYaw: 0.09,
  autoSpeed: 0.04,
  partOrder: ['barrel', 'gas', 'bolt', 'magazine', 'stock', 'handguard', 'sight', 'trigger'],
  parts: {
    barrel: {
      id: 'barrel', num: '01', ref: 'AK–01', name: '枪管与准星', en: 'BARREL & FRONT SIGHT',
      accent: '#ffb070', accentRGB: '255, 176, 112',
      desc: '7.62×39mm 枪管与准星座',
      stats: [
        { label: '口径', value: '7.62×39 mm', width: '82%' },
        { label: '枪管长度', value: '415 mm', width: '58%' },
      ],
      steps: ['导气孔对位', '准星高低校准', '枪口冲击检查'],
      explode: [0.72, 1.58, 0.58], anchor: [3.2, 0.14, 0],
    },
    gas: {
      id: 'gas', num: '02', ref: 'AK–02', name: '导气系统', en: 'GAS PISTON SYSTEM',
      accent: '#ff8c54', accentRGB: '255, 140, 84',
      desc: '长行程活塞导气组件',
      stats: [
        { label: '导气孔', value: '4.2 mm', width: '46%' },
        { label: '活塞行程', value: '96 mm', width: '72%' },
      ],
      steps: ['燃气进入气室', '活塞后推', '余气泄放'],
      explode: [0.32, 1.22, -0.92], anchor: [1.75, 0.52, 0],
    },
    bolt: {
      id: 'bolt', num: '03', ref: 'AK–03', name: '枪机框', en: 'BOLT CARRIER',
      accent: '#83dfff', accentRGB: '131, 223, 255',
      desc: '一体式枪机框与机匣盖',
      stats: [
        { label: '枪机行程', value: '96 mm', width: '72%' },
        { label: '理论射速', value: '600 rpm', width: '84%' },
      ],
      steps: ['机匣盖解锁', '枪机框后坐', '复进与闭锁'],
      explode: [-0.22, 1.26, 1.36], anchor: [-0.25, 0.3, 0.4],
    },
    magazine: {
      id: 'magazine', num: '04', ref: 'AK–04', name: '弯形弹匣', en: '30-RND CURVED MAG',
      accent: '#e6c67a', accentRGB: '230, 198, 122',
      desc: '钢制弯形弹匣，30 发容弹',
      stats: [
        { label: '容弹量', value: '30 发', width: '74%' },
        { label: '弹种', value: '7.62×39', width: '66%' },
      ],
      steps: ['按压弹匣卡榫', '弹匣前挂点脱开', '托弹板升弹'],
      explode: [0.28, -2.02, 0.66], anchor: [0.28, -0.92, 0],
    },
    stock: {
      id: 'stock', num: '05', ref: 'AK–05', name: '木制枪托', en: 'LAMINATED WOOD STOCK',
      accent: '#d9965a', accentRGB: '217, 150, 90',
      desc: '层压桦木固定枪托',
      stats: [
        { label: '材质', value: '层压桦木', width: '68%' },
        { label: '托底钢板', value: '2.1 mm', width: '32%' },
      ],
      steps: ['托底板解锁', '附件仓开启', '清洁工具检查'],
      explode: [-1.68, 1.42, 0.36], anchor: [-3.4, 0.12, 0],
    },
    handguard: {
      id: 'handguard', num: '06', ref: 'AK–06', name: '护木组件', en: 'WOOD HANDGUARD',
      accent: '#e7a46a', accentRGB: '231, 164, 106',
      desc: '上下层压木护木与隔热罩',
      stats: [
        { label: '隔热层', value: '冲压钢', width: '46%' },
        { label: '固定方式', value: '护木箍', width: '54%' },
      ],
      steps: ['护木箍解锁', '上下护木分离', '导气管检查'],
      explode: [0.48, -1.42, 1.12], anchor: [1.9, 0.04, 0],
    },
    sight: {
      id: 'sight', num: '07', ref: 'AK–07', name: '表尺照门', en: 'TANGENT REAR SIGHT',
      accent: '#9ce6bb', accentRGB: '156, 230, 187',
      desc: '弧形表尺与缺口照门',
      stats: [
        { label: '表尺范围', value: '800 m', width: '80%' },
        { label: '调节级数', value: '10', width: '38%' },
      ],
      steps: ['表尺抬起', '游标定位', '缺口对准'],
      explode: [0.16, 1.74, 0.24], anchor: [0.88, 0.72, 0],
    },
    trigger: {
      id: 'trigger', num: '08', ref: 'AK–08', name: '扳机组', en: 'TRIGGER GROUP',
      accent: '#ff8b78', accentRGB: '255, 139, 120',
      desc: '击锤、阻铁与快慢机组件',
      stats: [
        { label: '扳机力', value: '2.7 kg', width: '64%' },
        { label: '击发方式', value: '单发 / 连发', width: '76%' },
      ],
      steps: ['快慢机解除保险', '阻铁释放击锤', '击锤打击击针'],
      explode: [-0.72, -1.88, 0.84], anchor: [-0.85, -0.66, 0],
    },
  },
  sockets: {
    barrel: [1.22, 0.15, 0],
    gas: [1.84, 0.55, 0],
    bolt: [-0.35, 0.3, 0.22],
    magazine: [0.31, -0.33, 0],
    stock: [-1.78, 0.16, 0],
    handguard: [1.9, 0.1, 0],
    sight: [0.88, 0.58, 0],
    trigger: [-0.9, -0.5, 0],
  },
  brackets: {
    barrel: { center: [3.0, 0.14, 0], half: [1.78, 0.44, 0.28] },
    gas: { center: [1.9, 0.55, 0], half: [0.78, 0.26, 0.24] },
    bolt: { center: [-0.28, 0.43, 0.06], half: [1.44, 0.38, 0.38] },
    magazine: { center: [0.28, -0.95, 0], half: [0.6, 0.72, 0.36] },
    stock: { center: [-3.2, 0.08, 0], half: [1.42, 0.6, 0.3] },
    handguard: { center: [1.9, 0.3, 0], half: [1.0, 0.58, 0.34] },
    sight: { center: [0.88, 0.7, 0], half: [0.44, 0.24, 0.3] },
    trigger: { center: [-0.9, -0.62, 0], half: [0.55, 0.38, 0.28] },
  },
  callouts: {
    barrel: { dx: 48, dy: -82 },
    gas: { dx: 24, dy: -78 },
    bolt: { dx: 64, dy: 66 },
    magazine: { dx: -118, dy: 94 },
    stock: { dx: -166, dy: -40 },
    handguard: { dx: 30, dy: 110 },
    sight: { dx: 58, dy: -52 },
    trigger: { dx: -70, dy: 108 },
  },
};

export function createAK47Kit() {
  const M = createGunMaterials('ak');
  return {
    chassis: buildAKChassis(M),
    parts: {
      barrel: buildAKBarrel(M),
      gas: buildAKGas(M),
      bolt: buildAKBolt(M),
      magazine: buildAKMagazine(M),
      stock: buildAKStock(M),
      handguard: buildAKHandguard(M),
      sight: buildAKSight(M),
      trigger: buildAKTrigger(M),
    },
  };
}
