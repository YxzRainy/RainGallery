import * as THREE from 'three';
import {
  addMesh, box, rbox, cylinder, torus, tubeFromPoints,
  extrudedProfile, roundedRectPath, clamp01, smoothstep, lerp,
} from '../builders.js';
import {
  createGunMaterials, screw, screwLine, picatinny, lensDisc,
  makeSpring, addRound, gasJet, makeGunMarkTexture, stepAt,
  weldSeam, railCover, qdCup, etchedDecal,
} from './gunkit.js';

/* -------------------------------------------------------------------------- */
/*  Barrett M82A1 — chassis                                                    */
/* -------------------------------------------------------------------------- */

function buildBarrettChassis(M) {
  const group = new THREE.Group();
  group.name = 'M82A1 receiver';

  // Receiver side plates — angular, welded-box profile.
  const profile = [
    [-2.12, 0.24], [-1.7, 0.69], [0.62, 0.69], [1.24, 0.46],
    [1.32, -0.18], [0.82, -0.48], [-1.52, -0.48], [-2.12, -0.08],
  ];
  const portHole = roundedRectPath(-0.32, 0.06, 1.02, 0.38, 0.055);
  const lightening = roundedRectPath(-1.55, -0.23, 0.46, 0.34, 0.08);
  const plateL = extrudedProfile(profile, 0.06, 0.012, M.steel, [portHole, lightening]);
  plateL.position.z = -0.43;
  const plateR = plateL.clone();
  plateR.position.z = 0.43;
  plateR.rotation.y = 0;
  group.add(plateL, plateR);

  // Receiver core.
  rbox(group, 3.15, 0.92, 0.78, 0.08, M.steelDark, [-0.42, 0.09, 0]);
  box(group, 2.72, 0.1, 0.82, M.phosphate, [-0.46, 0.6, 0]);
  box(group, 2.52, 0.08, 0.84, M.steelDark, [-0.46, 0.73, 0]);
  rbox(group, 1.52, 0.32, 0.6, 0.06, M.phosphate, [-1.05, -0.48, 0]);
  box(group, 1.15, 0.018, 0.67, M.steelBright, [-0.4, 0.555, 0]);

  // Ejection port and bolt channel. The port is a real opening with a raised,
  // radiused lip, not a dark rectangle printed on the receiver.
  box(group, 1.0, 0.32, 0.045, M.steelDark, [-0.28, 0.28, 0.448]);
  box(group, 0.86, 0.25, 0.014, M.steelDark, [-0.28, 0.28, 0.474]);
  for (const [x, y, w, h] of [
    [-0.28, 0.454, 1.08, 0.026], [-0.28, 0.106, 1.08, 0.026],
    [-0.82, 0.28, 0.026, 0.36], [0.26, 0.28, 0.026, 0.36],
  ]) box(group, w, h, 0.032, M.steel, [x, y, 0.456]);
  box(group, 0.16, 0.026, 0.08, M.steel, [0.32, 0.47, 0.455]);
  // Bolt-handle race and the bolt-stop track on the left plate.
  box(group, 0.26, 0.035, 0.024, M.steelBright, [-1.6, 0.31, 0.463]);
  box(group, 0.26, 0.035, 0.024, M.steelBright, [-1.6, 0.31, -0.463]);

  // Welded plate seams, folded lower edges and rivet rows.
  for (const z of [-0.468, 0.468]) {
    box(group, 1.65, 0.045, 0.012, M.aluminum, [-1.16, -0.13, z]);
    box(group, 0.95, 0.018, 0.012, M.steelDark, [0.35, -0.27, z]);
    weldSeam(group, [[-1.92, -0.4, z], [-1.98, 0.5, z], [-1.68, 0.66, z]], M, 0.008);
    weldSeam(group, [[-1.94, -0.43, z], [0.7, -0.43, z], [0.94, -0.33, z]], M, 0.007);
    box(group, 0.08, 0.55, 0.02, M.steel, [-2.02, 0.12, z]);
    box(group, 1.68, 0.025, 0.018, M.steelDark, [-1.12, -0.41, z]);
  }
  screwLine(group, [-1.82, -1.45, -1.08, 0.48, 0.8], -0.27, 0.48, M, 0.021);
  screwLine(group, [-1.82, -1.45, -1.08, 0.48, 0.8], -0.27, -0.48, M, 0.021);
  screwLine(group, [-1.72, 0.62], 0.46, 0.466, M, 0.023);
  screwLine(group, [-1.72, 0.62], 0.46, -0.466, M, 0.023);

  // Magazine funnel: chamfered feed lips, side guides and a front catch.
  rbox(group, 0.98, 0.16, 0.72, 0.025, M.steelDark, [0.24, -0.47, 0]);
  box(group, 0.9, 0.04, 0.78, M.steel, [0.24, -0.39, 0]);
  for (const z of [-0.36, 0.36]) {
    box(group, 0.62, 0.09, 0.022, M.steel, [0.22, -0.53, z]);
    box(group, 0.15, 0.12, 0.028, M.steelDark, [0.61, -0.43, z]);
  }

  // Top optics rail and a folded backup sight at the rear.
  picatinny(group, M, { x: -0.48, y: 0.79, z: 0, length: 2.75, teeth: 17, width: 0.3 });
  const buis = new THREE.Group();
  buis.position.set(0.7, 0.85, -0.04);
  group.add(buis);
  box(buis, 0.26, 0.035, 0.22, M.steelDark, [0, 0, 0]);
  box(buis, 0.06, 0.1, 0.16, M.steel, [0.06, 0.06, 0]);
  box(buis, 0.035, 0.12, 0.02, M.steel, [0.09, 0.1, 0]);
  box(buis, 0.11, 0.035, 0.18, M.steel, [0.02, 0.12, 0]);

  // Receiver top / barrel collar.
  box(group, 0.22, 0.62, 0.68, M.steel, [1.26, 0.17, 0]);
  torus(group, 0.28, 0.055, 6, 20, M.steelBright, [1.33, 0.18, 0], [0, Math.PI / 2, 0]);
  torus(group, 0.235, 0.035, 6, 20, M.steelDark, [1.42, 0.18, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    box(group, 0.055, 0.025, 0.075, M.steel, [1.18, 0.18 + Math.cos(a) * 0.29, Math.sin(a) * 0.29]);
  }

  // Trigger group and guard (Barrett trigger is part of the receiver).
  tubeFromPoints(group, [
    [-1.52, -0.55, 0], [-1.52, -0.86, 0], [-0.62, -0.9, 0], [-0.5, -0.66, 0],
  ], 0.038, M.steelDark, 18);
  const trigger = box(group, 0.055, 0.3, 0.1, M.steelBright, [-0.93, -0.7, 0]);
  trigger.rotation.z = -0.18;
  box(group, 0.22, 0.08, 0.32, M.steelDark, [-1.32, -0.56, 0]);
  cylinder(group, 0.035, 0.035, 0.7, 8, M.steelBright, [-1.1, -0.43, 0], [0, 0, Math.PI / 2]);

  // Safety lever.
  rbox(group, 0.42, 0.1, 0.045, 0.02, M.steelBright, [-1.42, -0.33, 0.46]);
  cylinder(group, 0.065, 0.065, 0.06, 12, M.steelDark, [-1.65, -0.33, 0.47], [Math.PI / 2, 0, 0]);

  // Magazine release / bolt catch.
  rbox(group, 0.16, 0.13, 0.06, 0.015, M.steelBright, [0.4, -0.43, 0.46]);
  rbox(group, 0.12, 0.18, 0.05, 0.012, M.steelDark, [0.34, -0.24, -0.46]);

  // Pistol grip.
  const grip = new THREE.Group();
  grip.position.set(-1.3, -0.73, 0);
  grip.rotation.z = -0.2;
  group.add(grip);
  rbox(grip, 0.36, 0.72, 0.38, 0.09, M.polymerGrip, [0, -0.28, 0]);
  for (let i = 0; i < 5; i++) {
    box(grip, 0.3, 0.024, 0.4, M.polymer, [0, -0.06 - i * 0.095, 0.005]);
  }
  for (const z of [-0.193, 0.193]) {
    rbox(grip, 0.25, 0.32, 0.016, 0.045, M.checkered, [0, -0.3, z]);
    screw(grip, 0.03, -0.14, z, M, 0.018, 0.012);
  }
  rbox(grip, 0.4, 0.12, 0.42, 0.04, M.polymer, [0, 0.05, 0]);

  // Sling loop and QD socket under the receiver.
  torus(group, 0.11, 0.025, 5, 12, M.steelDark, [-0.55, -0.7, 0.27], [Math.PI / 2, 0, 0]);
  qdCup(group, M, -0.05, -0.35, 0.43, { radius: 0.075 });
  qdCup(group, M, -1.48, -0.32, -0.43, { radius: 0.075, material: M.steelDark });

  // Side markings.
  const decal = etchedDecal(
    makeGunMarkTexture('BARRETT M82A1', 'CAL .50 BMG // SEMI-AUTO', 'SN 79-1142 // MODEL 82A1'),
    { opacity: 0.67, color: 0xbfc7c6 },
  );
  addMesh(group, new THREE.PlaneGeometry(1.46, 0.3), decal, [-0.50, 0.18, 0.49]);
  const decalL = decal.clone();
  decalL.opacity = 0.24;
  addMesh(group, new THREE.PlaneGeometry(1.46, 0.3), decalL, [-1.25, -0.04, -0.464], [0, Math.PI, 0]);

  return group;
}

/* -------------------------------------------------------------------------- */
/*  barrel                                                                     */
/* -------------------------------------------------------------------------- */

function buildBarrettBarrel(M) {
  const group = new THREE.Group();
  const vib = new THREE.Group();
  group.add(vib);

  // -------------------------------------------------------------------------
  // The M82A1 is dominated by its barrel assembly: a short, deep receiver and
  // a very long, slim barrel with a perforated upper shroud. The previous
  // proportions made the receiver look like the whole rifle. These coordinates
  // follow the real 1,448 mm / 737 mm relationship at roughly 100 mm per unit.
  // -------------------------------------------------------------------------

  // Barrel extension and locking collar against the front trunnion.
  rbox(vib, 0.72, 0.5, 0.5, 0.035, M.steel, [1.58, 0.18, 0]);
  cylinder(vib, 0.245, 0.245, 0.24, 22, M.steelBright, [1.9, 0.18, 0], [0, 0, Math.PI / 2]);
  cylinder(vib, 0.205, 0.205, 0.52, 20, M.steelDark, [2.24, 0.18, 0], [0, 0, Math.PI / 2]);
  torus(vib, 0.225, 0.032, 6, 24, M.steelBright, [2.52, 0.18, 0], [0, Math.PI / 2, 0]);

  // Long free-floating barrel. The slight taper is intentionally understated;
  // M82 barrels are heavy but visually slender next to the receiver.
  cylinder(vib, 0.155, 0.182, 5.95, 26, M.steel, [5.5, 0.18, 0], [0, 0, Math.PI / 2]);
  cylinder(vib, 0.143, 0.158, 0.42, 22, M.steelDark, [8.18, 0.18, 0], [0, 0, Math.PI / 2]);
  torus(vib, 0.163, 0.022, 5, 22, M.steelBright, [7.98, 0.18, 0], [0, Math.PI / 2, 0]);

  // Six shallow longitudinal flutes along the exposed barrel.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const flute = box(vib, 5.6, 0.022, 0.052, M.steelDark, [
      5.32, 0.18 + Math.cos(a) * 0.161, Math.sin(a) * 0.161,
    ]);
    flute.rotation.x = a;
  }

  // Perforated upper shroud: the signature rectangular housing and rail of the
  // M82A1. Two thin side plates with oval lightening cuts leave the barrel
  // visible through the openings instead of turning the shroud into a solid box.
  const shroudProfile = [
    [1.28, 0.34], [1.28, 0.82], [4.62, 0.82], [5.3, 0.72],
    [5.62, 0.55], [5.62, 0.4], [5.16, 0.34],
  ];
  const shroudHoles = [];
  for (const x of [1.72, 2.42, 3.12, 3.82, 4.52]) {
    shroudHoles.push(roundedRectPath(x - 0.2, 0.55, 0.4, 0.15, 0.07));
  }
  const shroudL = extrudedProfile(shroudProfile, 0.055, 0.008, M.phosphate, shroudHoles);
  shroudL.position.z = -0.252;
  const shroudR = shroudL.clone();
  shroudR.position.z = 0.252;
  vib.add(shroudL, shroudR);
  box(vib, 4.42, 0.052, 0.55, M.steelDark, [2.94, 0.818, 0]);
  box(vib, 4.24, 0.036, 0.48, M.steel, [2.94, 0.85, 0]);
  // Riveted lower rail under the perforated shroud.
  box(vib, 4.3, 0.055, 0.18, M.steelDark, [3.02, 0.345, 0]);
  for (let i = 0; i < 16; i++) {
    box(vib, 0.065, 0.042, 0.23, M.steel, [1.15 + i * 0.255, 0.315, 0]);
    screw(vib, 1.18 + i * 0.255, 0.39, 0.26, M, 0.013, 0.012, 'z');
  }
  picatinny(vib, M, {
    x: 2.94, y: 0.875, z: 0, length: 4.15, teeth: 26, width: 0.3,
    toothWidth: 0.065, toothHeight: 0.032,
  });
  // The long top rail is rarely left bare in service. Two low-profile polymer
  // covers protect the unused sections and add useful segmented detail.
  railCover(vib, M, { x: 1.66, y: 0.958, z: 0, length: 0.62, width: 0.29, ribs: 6 });
  railCover(vib, M, { x: 3.18, y: 0.958, z: 0, length: 0.55, width: 0.29, ribs: 5 });
  railCover(vib, M, { x: 4.26, y: 0.958, z: 0, length: 0.36, width: 0.29, ribs: 4 });

  // Rivet rows along the shroud and its lower rail.
  for (const z of [-0.286, 0.286]) {
    for (let i = 0; i < 12; i++) {
      screw(vib, 1.5 + i * 0.33, 0.735, z, M, 0.0105, 0.009, 'z');
    }
  }
  for (let i = 0; i < 10; i++) {
    box(vib, 0.045, 0.026, 0.035, M.steelDark, [1.42 + i * 0.42, 0.36, 0.275]);
  }

  // Reinforcing bands and the barrel-support collar at the front of the shroud.
  for (const x of [2.56, 5.02, 6.42]) {
    torus(vib, 0.176, 0.02, 5, 22, M.steelBright, [x, 0.18, 0], [0, Math.PI / 2, 0]);
  }
  rbox(vib, 0.16, 0.3, 0.4, 0.025, M.steelDark, [5.5, 0.26, 0]);
  box(vib, 0.06, 0.54, 0.06, M.steelBright, [5.5, 0.55, 0]);
  for (const z of [-0.17, 0.17]) {
    cylinder(vib, 0.026, 0.026, 0.46, 10, M.steel, [5.5, 0.27, z], [Math.PI / 2, 0, 0]);
    screw(vib, 5.5, 0.27, z + (z > 0 ? 0.235 : -0.235), M, 0.033, 0.016, 'z', M.steel);
  }
  qdCup(vib, M, 3.18, 0.31, 0.27, { radius: 0.065, axis: 'y' });

  // Folding backup front sight on the shroud.
  const frontSight = new THREE.Group();
  frontSight.position.set(4.94, 0.86, 0);
  vib.add(frontSight);
  box(frontSight, 0.26, 0.05, 0.22, M.steelDark, [0, 0, 0]);
  box(frontSight, 0.055, 0.25, 0.08, M.steel, [-0.08, 0.12, 0]);
  box(frontSight, 0.04, 0.2, 0.05, M.steel, [0.09, 0.1, 0]);
  box(frontSight, 0.08, 0.035, 0.18, M.steelBright, [0.02, 0.25, 0]);
  for (const z of [-0.085, 0.085]) {
    box(frontSight, 0.075, 0.19, 0.018, M.steel, [-0.03, 0.18, z]);
  }
  box(frontSight, 0.12, 0.028, 0.16, M.steelDark, [-0.03, 0.285, 0]);
  cylinder(frontSight, 0.013, 0.013, 0.21, 8, M.steelBright, [0.06, 0.19, 0]);

  // Heat witness rings remain subtle until the barrel module is played.
  const heatMat = M.heat.clone();
  heatMat.emissiveIntensity = 0;
  for (const x of [2.9, 4.15, 6.9]) {
    torus(vib, 0.17, 0.016, 5, 20, heatMat, [x, 0.18, 0], [0, Math.PI / 2, 0]);
  }

  // Bipod lug and accessory rail near the receiver.
  box(vib, 1.0, 0.05, 0.2, M.steelDark, [3.0, -0.045, 0]);
  for (let i = 0; i < 7; i++) box(vib, 0.048, 0.035, 0.23, M.steel, [2.55 + i * 0.14, 0.0, 0]);

  function update(t, dt, a, age) {
    const heat = a * smoothstep(0.3, 2.2, age);
    heatMat.emissiveIntensity = heat * 0.3;
    vib.position.y = Math.sin(age * 47) * 0.0025 * heat;
    vib.rotation.z = Math.sin(age * 31) * 0.0008 * heat;
    return { step: stepAt(age, 0.6, 1.35) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  muzzle brake                                                               */
/* -------------------------------------------------------------------------- */

function buildBarrettBrake(M) {
  const group = new THREE.Group();
  const shroud = new THREE.Group();
  group.add(shroud);

  // Threaded collar and a slim, long two-baffle .50 BMG brake. Keep the outer
  // envelope close to the barrel diameter; the earlier cube-shaped brake read
  // as a separate prop rather than part of the rifle.
  cylinder(group, 0.205, 0.205, 0.24, 22, M.steelBright, [8.34, 0.18, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.154, 0.154, 1.02, 22, M.phosphate, [8.85, 0.18, 0], [0, 0, Math.PI / 2]);

  const topPlate = rbox(shroud, 0.98, 0.075, 0.48, 0.022, M.steel, [8.85, 0.38, 0]);
  const bottomPlate = rbox(shroud, 0.98, 0.075, 0.48, 0.022, M.steel, [8.85, -0.04, 0]);
  box(shroud, 0.08, 0.42, 0.44, M.steelDark, [8.4, 0.18, 0]);
  box(shroud, 0.075, 0.44, 0.42, M.steelDark, [9.29, 0.18, 0]);
  // Central web ties the plates together while leaving the side ports open.
  box(shroud, 0.72, 0.24, 0.12, M.steelDark, [8.85, 0.18, 0]);

  // Side relief ports. Dark liners sit just proud of the core so they read as
  // real gas channels rather than flat decals on a box.
  for (const x of [8.58, 8.84, 9.1]) {
    for (const z of [-0.16, 0.16]) {
      box(group, 0.18, 0.25, 0.012, M.steelDark, [x, 0.18, z]);
      box(group, 0.16, 0.21, 0.014, M.polymer, [x, 0.18, z + (z > 0 ? 0.004 : -0.004)]);
      box(group, 0.165, 0.012, 0.026, M.steel, [x, 0.05, z + (z > 0 ? 0.012 : -0.012)]);
      box(group, 0.165, 0.012, 0.026, M.steel, [x, 0.31, z + (z > 0 ? 0.012 : -0.012)]);
    }
    torus(group, 0.158, 0.015, 5, 18, M.steelBright, [x - 0.095, 0.18, 0], [0, Math.PI / 2, 0]);
  }
  // Top and bottom gas ports keep the rectangular brake from reading as a box.
  for (const x of [8.62, 8.9, 9.16]) {
    box(group, 0.12, 0.014, 0.25, M.steelDark, [x, 0.42, 0]);
    box(group, 0.12, 0.014, 0.25, M.steelDark, [x, -0.005, 0]);
    box(group, 0.1, 0.018, 0.16, M.polymer, [x, 0.428, 0]);
    box(group, 0.1, 0.018, 0.16, M.polymer, [x, -0.012, 0]);
  }
  // Thread relief and index mark at the receiver end.
  torus(group, 0.158, 0.012, 5, 22, M.steelDark, [8.4, 0.18, 0], [0, Math.PI / 2, 0]);
  box(group, 0.012, 0.035, 0.05, M.steelBright, [8.42, 0.38, 0]);

  // Crown, recessed bore and top/bottom fasteners.
  torus(group, 0.162, 0.028, 6, 26, M.steelBright, [9.32, 0.18, 0], [0, Math.PI / 2, 0]);
  torus(group, 0.11, 0.02, 6, 22, M.steel, [9.327, 0.18, 0], [0, Math.PI / 2, 0]);
  cylinder(group, 0.07, 0.07, 0.06, 16, M.steelDark, [9.33, 0.18, 0], [0, 0, Math.PI / 2]);
  for (const x of [8.58, 8.85, 9.12]) {
    screw(group, x, 0.38, 0.245, M, 0.018, 0.012, 'z');
    screw(group, x, 0.38, -0.245, M, 0.018, 0.012, 'z');
    screw(group, x, -0.04, 0.245, M, 0.018, 0.012, 'z');
    screw(group, x, -0.04, -0.245, M, 0.018, 0.012, 'z');
  }

  const jets = [];
  for (const [x, z] of [[8.53, 0.38], [8.8, 0.38], [9.07, 0.38], [8.53, -0.38], [8.8, -0.38], [9.07, -0.38]]) {
    jets.push(gasJet(group, M, {
      x, y: 0.18, z, length: 0.6, radius: 0.055,
      rotation: z > 0 ? [Math.PI / 2, 0, 0] : [-Math.PI / 2, 0, 0],
    }));
  }

  function update(t, dt, a, age) {
    const open = a * smoothstep(0.25, 0.75, age);
    const vent = a * smoothstep(0.35, 0.7, age) * (1 - smoothstep(2.4, 3.3, age));
    shroud.position.x = open * 0.065;
    topPlate.position.y = 0.38 + open * 0.04;
    bottomPlate.position.y = -0.04 - open * 0.04;
    for (let i = 0; i < jets.length; i++) {
      jets[i].set(vent * (0.55 + 0.45 * Math.sin(age * 12 + i)));
    }
    return { step: stepAt(age, 0.5, 1.15) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  optic                                                                      */
/* -------------------------------------------------------------------------- */

function buildBarrettOptic(M) {
  const group = new THREE.Group();

  // Rail mount, recoil lug and rings.
  box(group, 1.36, 0.09, 0.3, M.steelDark, [-0.26, 0.87, 0]);
  box(group, 0.22, 0.055, 0.34, M.steel, [-0.87, 0.83, 0]);
  for (const x of [-0.72, 0.24]) {
    box(group, 0.22, 0.28, 0.36, M.steel, [x, 1.02, 0]);
    torus(group, 0.185, 0.035, 6, 22, M.steel, [x, 1.28, 0], [0, Math.PI / 2, 0]);
    box(group, 0.22, 0.055, 0.055, M.steelDark, [x, 1.315, 0.15]);
    screw(group, x, 1.02, 0.19, M, 0.024, 0.02, 'z');
    screw(group, x, 1.02, -0.19, M, 0.024, 0.02, 'z');
    cylinder(group, 0.028, 0.028, 0.44, 10, M.steelDark, [x, 0.96, 0], [Math.PI / 2, 0, 0]);
    for (const z of [-0.24, 0.24]) screw(group, x, 0.9, z, M, 0.03, 0.022, 'z', M.steel);
  }

  // 34 mm main tube and objective bell.
  cylinder(group, 0.165, 0.165, 1.7, 24, M.steelDark, [-0.28, 1.28, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.24, 0.165, 0.38, 24, M.steelDark, [0.76, 1.28, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.255, 0.255, 0.08, 24, M.steel, [0.99, 1.28, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.187, 0.165, 0.28, 24, M.steelDark, [-1.2, 1.28, 0], [0, 0, Math.PI / 2]);
  lensDisc(group, M, 0.232, [1.035, 1.28, 0], [0, Math.PI / 2, 0]);
  lensDisc(group, M, 0.155, [-1.35, 1.28, 0], [0, -Math.PI / 2, 0]);
  torus(group, 0.247, 0.028, 6, 24, M.steelBright, [1.035, 1.28, 0], [0, Math.PI / 2, 0]);
  for (const [x,r] of [[1.041,.22],[-1.36,.159]]) {
    torus(group, r, .008, 8, 48, M.blued, [x,1.28,0], [0,Math.PI/2,0]);
  }
  // Objective lock ring and magnification collar.
  torus(group, 0.198, 0.012, 5, 24, M.steel, [0.62, 1.28, 0], [0, Math.PI / 2, 0]);
  cylinder(group, 0.205, 0.198, 0.13, 24, M.steelDark, [-0.94, 1.28, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    box(group, 0.06, 0.018, 0.035, M.steel, [-0.94, 1.28 + Math.cos(a) * 0.204, Math.sin(a) * 0.204]);
  }
  rbox(group, 0.1, 0.16, 0.055, 0.015, M.steel, [-0.94, 1.46, 0.1]);
  // Side parallax / illumination turret.
  const parallax = new THREE.Group();
  parallax.position.set(-0.48, 1.28, -0.17);
  group.add(parallax);
  cylinder(parallax, 0.105, 0.105, 0.16, 18, M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  cylinder(parallax, 0.082, 0.082, 0.12, 18, M.steelBright, [0, 0, -0.14], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(parallax, 0.015, 0.03, 0.015, M.steelDark, [Math.cos(a) * 0.086, Math.sin(a) * 0.086, -0.205]);
  }

  // Turrets.
  const elevation = new THREE.Group();
  elevation.position.set(-0.02, 1.45, 0);
  group.add(elevation);
  cylinder(elevation, 0.115, 0.115, 0.16, 18, M.steel, [0, 0, 0]);
  cylinder(elevation, 0.09, 0.09, 0.16, 18, M.steelBright, [0, 0.14, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(elevation, 0.018, 0.035, 0.018, M.steelDark, [Math.cos(a) * 0.095, 0.225, Math.sin(a) * 0.095]);
  }
  const windage = new THREE.Group();
  windage.position.set(-0.02, 1.28, 0.18);
  group.add(windage);
  cylinder(windage, 0.11, 0.11, 0.16, 18, M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  cylinder(windage, 0.085, 0.085, 0.13, 18, M.steelBright, [0, 0, 0.15], [Math.PI / 2, 0, 0]);
  box(group, 0.25, 0.07, 0.12, M.steel, [-0.45, 1.39, 0]);
  // Anti-cant level on the rear ring.
  cylinder(group, 0.025, 0.025, 0.18, 10, M.steelDark, [-0.72, 1.18, 0.2], [0, 0, Math.PI / 2]);
  cylinder(group, 0.016, 0.016, 0.14, 8, M.glassDark, [-0.72, 1.18, 0.2], [0, 0, Math.PI / 2]);

  // Flip-up caps.
  const objectiveCap = new THREE.Group();
  objectiveCap.position.set(1.03, 1.44, 0);
  group.add(objectiveCap);
  torus(objectiveCap, 0.24, 0.024, 6, 24, M.polymer, [0, -0.16, 0], [0, Math.PI / 2, 0]);
  addMesh(objectiveCap, new THREE.CircleGeometry(0.228, 24), M.polymer, [0.006, -0.16, 0], [0, Math.PI / 2, 0]);
  const ocularCap = new THREE.Group();
  ocularCap.position.set(-1.35, 1.43, 0);
  group.add(ocularCap);
  torus(ocularCap, 0.15, 0.022, 6, 22, M.polymer, [0, -0.15, 0], [0, Math.PI / 2, 0]);
  addMesh(ocularCap, new THREE.CircleGeometry(0.142, 22), M.polymer, [-0.006, -0.15, 0], [0, -Math.PI / 2, 0]);

  // Reticle bars.
  const reticle = new THREE.Group();
  group.add(reticle);
  const retMat = M.reticle.clone();
  box(reticle, 0.004, 0.23, 0.006, retMat, [1.05, 1.28, 0]);
  box(reticle, 0.004, 0.006, 0.32, retMat, [1.05, 1.28, 0]);
  for (let i = 0; i < 4; i++) {
    box(reticle, 0.004, 0.008, 0.035, retMat, [1.05, 1.28 - 0.045 - i * 0.036, 0]);
  }
  cylinder(reticle, 0.005, 0.005, 0.004, 8, M.gas, [1.05, 1.28, 0], [0, 0, Math.PI / 2]);

  function update(t, dt, a, age) {
    const open = a * smoothstep(0.15, 0.65, age);
    // Show the coated glass in the studio view. The cap animation belongs
    // to the selected close-up.
    objectiveCap.visible = ocularCap.visible = a > .01;
    objectiveCap.rotation.z = -1.8 * open;
    ocularCap.rotation.z = 1.8 * open;
    elevation.rotation.y = open * (1.2 + Math.sin(age * 1.3) * 0.1);
    windage.rotation.y = open * 0.7;
    retMat.opacity = a * smoothstep(0.5, 1.2, age) * (0.5 + 0.5 * Math.sin(age * 4.4) * 0.15);
    M.lens.emissiveIntensity = 0.2 + open * 0.12;
    return { step: stepAt(age, 0.55, 1.25) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  rotary bolt                                                                */
/* -------------------------------------------------------------------------- */

function buildBarrettBolt(M) {
  const group = new THREE.Group();
  const slide = new THREE.Group();
  const rot = new THREE.Group();
  group.add(slide);
  slide.add(rot);

  cylinder(rot, 0.17, 0.17, 1.5, 20, M.steelBright, [-0.05, 0.21, 0], [0, 0, Math.PI / 2]);
  cylinder(rot, 0.205, 0.205, 0.25, 20, M.steel, [0.55, 0.21, 0], [0, 0, Math.PI / 2]);
  cylinder(rot, 0.145, 0.145, 0.17, 20, M.steelDark, [0.76, 0.21, 0], [0, 0, Math.PI / 2]);
  torus(rot, 0.175, 0.025, 6, 20, M.steel, [0.42, 0.21, 0], [0, Math.PI / 2, 0]);

  // Locking lugs.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const lug = box(rot, 0.18, 0.065, 0.12, M.steel, [0.7, 0.21 + Math.cos(a) * 0.2, Math.sin(a) * 0.2]);
    lug.rotation.x = a;
  }
  // Extractor, plunger and gas-relief ports.
  box(rot, 0.2, 0.06, 0.05, M.steelDark, [0.66, 0.38, 0.03]);
  cylinder(rot, 0.035, 0.035, 0.14, 10, M.steelBright, [0.32, 0.36, 0], [0, 0, Math.PI / 2]);
  for (const y of [0.32, 0.1]) {
    for (const z of [-0.14, 0.14]) {
      cylinder(rot, 0.018, 0.018, 0.012, 8, M.steelDark, [-0.26, y, z], [Math.PI / 2, 0, 0]);
    }
  }
  // Bolt shroud and cocking indicator.
  cylinder(rot, 0.18, 0.15, 0.16, 20, M.steelDark, [-0.8, 0.21, 0], [0, 0, Math.PI / 2]);
  torus(rot, 0.15, 0.014, 5, 18, M.steel, [-0.87, 0.21, 0], [0, Math.PI / 2, 0]);

  // Bolt handle.
  tubeFromPoints(rot, [
    [-0.36, 0.27, 0.18], [-0.33, 0.26, 0.38], [-0.38, 0.01, 0.55], [-0.47, -0.08, 0.56],
  ], 0.036, M.steelBright, 14);
  addMesh(rot, new THREE.SphereGeometry(0.075, 16, 12), M.polymer, [-0.48, -0.09, 0.57]);
  box(rot, 0.16, 0.18, 0.1, M.steel, [-0.4, 0.22, 0.36]);

  // Cocking indicator at the rear.
  cylinder(rot, 0.04, 0.04, 0.1, 10, M.steelBright, [-0.82, 0.21, 0], [0, 0, Math.PI / 2]);

  // Brass case for the extraction phase.
  const shell = new THREE.Group();
  shell.visible = false;
  group.add(shell);
  cylinder(shell, 0.058, 0.058, 0.42, 12, M.brass, [0, 0, 0], [0, 0, Math.PI / 2]);
  cylinder(shell, 0.025, 0.058, 0.08, 12, M.brass, [0.24, 0, 0], [0, 0, Math.PI / 2]);
  box(shell, 0.018, 0.06, 0.06, M.copper, [-0.21, 0, 0]);

  function update(t, dt, a, age) {
    const lift = smoothstep(0.18, 0.52, age) * (1 - smoothstep(2.18, 2.45, age));
    const back = smoothstep(0.5, 0.95, age) * (1 - smoothstep(1.66, 2.08, age));
    rot.rotation.x = -1.32 * lift * a;
    slide.position.x = -0.58 * back * a;
    const eject = smoothstep(0.94, 1.08, age) * (1 - smoothstep(1.5, 1.75, age));
    shell.visible = eject > 0.01;
    shell.position.set(0.1 + age * 0.05, 0.25 + eject * 0.45, 0.18 + eject * 0.95);
    shell.rotation.set(eject * 1.1, eject * 0.6, eject * 1.4);
    return { step: stepAt(age, 0.5, 1.35) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  magazine                                                                   */
/* -------------------------------------------------------------------------- */

function buildBarrettMagazine(M) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  rbox(body, 0.82, 1.02, 0.68, 0.045, M.phosphate, [0.25, -0.93, 0]);
  box(body, 0.7, 0.09, 0.58, M.steelDark, [0.2, -1.47, 0]);
  box(body, 0.88, 0.07, 0.74, M.steel, [0.24, -1.51, 0]);
  box(body, 0.78, 0.055, 0.62, M.steelBright, [0.24, -0.4, 0]);
  for (const z of [-0.35, 0.35]) {
    for (let i = 0; i < 4; i++) {
      box(body, 0.58, 0.032, 0.012, M.steelDark, [0.23, -0.66 - i * 0.2, z]);
    }
    for (let i = 0; i < 4; i++) {
      screw(body, 0.24, -0.58 - i * 0.24, z, M, 0.017, 0.014, 'z');
    }
    // Vertical pressed seams and witness holes.
    box(body, 0.022, 0.95, 0.014, M.steelDark, [-0.04, -0.94, z]);
    box(body, 0.022, 0.95, 0.014, M.steelDark, [0.53, -0.94, z]);
    for (let i = 0; i < 5; i++) {
      cylinder(body, 0.018, 0.018, 0.012, 8, M.steelDark, [0.54, -0.55 - i * 0.18, z], [Math.PI / 2, 0, 0]);
    }
  }
  // Magazine catch notch and reinforced front spine.
  box(body, 0.16, 0.09, 0.72, M.steel, [0.68, -0.62, 0]);
  box(body, 0.075, 0.95, 0.62, M.steelDark, [0.68, -0.95, 0]);
  box(body, 0.1, 0.25, 0.05, M.steelBright, [0.64, -0.72, 0.36]);
  box(body, 0.1, 0.25, 0.05, M.steelBright, [0.64, -0.72, -0.36]);

  // Follower and top rounds.
  const feed = new THREE.Group();
  group.add(feed);
  box(feed, 0.68, 0.045, 0.54, M.steelBright, [0.24, -0.6, 0]);
  for (let i = 0; i < 3; i++) {
    const y = -0.38 - i * 0.16;
    const round = addRound(feed, M, {
      x: 0.42, y, z: i % 2 ? 0.11 : -0.08, length: 0.48, radius: 0.044,
    });
    round.rotation.z = 0.02 * (i - 1);
  }
  const spring = makeSpring(group, M, {
    x: 0.24, y: -1.28, z: 0, length: 0.5, radius: 0.2, turns: 7,
    axis: 'y', material: M.steelBright, tube: 0.009,
  });

  function update(t, dt, a, age) {
    const drop = smoothstep(0.45, 1.05, age) * a;
    const feedUp = smoothstep(0.8, 1.55, age) * a;
    body.position.y = -0.24 * drop;
    body.rotation.z = -0.025 * drop;
    feed.position.y = 0.11 * feedUp;
    spring.group.position.y = -1.28 + 0.13 * feedUp;
    spring.setCompression(1 - feedUp * 0.35);
    return { step: stepAt(age, 0.55, 1.25) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  bipod                                                                      */
/* -------------------------------------------------------------------------- */

function buildBarrettBipod(M) {
  const group = new THREE.Group();
  rbox(group, 0.32, 0.2, 0.4, 0.035, M.steelDark, [3.0, -0.12, 0]);
  box(group, 0.58, 0.08, 0.24, M.steel, [3.0, -0.23, 0]);
  for (const x of [2.82, 3.18]) screw(group, x, -0.12, 0.2, M, 0.027, 0.018, 'z');
  // Sling swivel, cant-adjust lever and adjustment knob on the bipod yoke.
  torus(group, 0.09, 0.018, 5, 12, M.steelDark, [2.72, -0.28, 0.22], [Math.PI / 2, 0, 0]);
  cylinder(group, 0.055, 0.055, 0.2, 12, M.steelBright, [3.1, -0.28, 0.27], [0, 0, Math.PI / 2]);
  const cantLever = new THREE.Group();
  cantLever.position.set(2.74, -0.13, 0.29);
  group.add(cantLever);
  box(cantLever, 0.22, 0.045, 0.055, M.steel, [0.06, -0.03, 0]);
  addMesh(cantLever, new THREE.SphereGeometry(0.045, 12, 8), M.polymer, [0.18, -0.035, 0]);
  cylinder(cantLever, 0.035, 0.035, 0.08, 10, M.steelDark, [0, 0, 0], [Math.PI / 2, 0, 0]);

  const legs = [];
  for (const sign of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(3.0, -0.25, sign * 0.16);
    group.add(pivot);

    // Upper leg / locking collar.
    cylinder(pivot, 0.055, 0.068, 0.72, 10, M.steelBright, [0, -0.37, 0]);
    cylinder(pivot, 0.08, 0.08, 0.12, 12, M.steel, [0, -0.04, 0]);
    cylinder(pivot, 0.04, 0.04, 0.29, 10, M.steelDark, [0, -0.78, 0]);
    // Telescoping lower section with visible detent holes.
    const extend = new THREE.Group();
    pivot.add(extend);
    cylinder(extend, 0.034, 0.046, 0.78, 10, M.steel, [0, -1.17, 0]);
    for (let i = 0; i < 5; i++) {
      cylinder(extend, 0.018, 0.018, 0.014, 8, M.steelDark, [0, -0.86 - i * 0.13, 0.044], [Math.PI / 2, 0, 0]);
    }
    cylinder(extend, 0.048, 0.048, 0.07, 10, M.steelBright, [0, -0.82, 0]);
    // Spring-loaded leg detent button.
    cylinder(extend, 0.03, 0.03, 0.045, 10, M.steelDark, [0.055, -0.56, 0], [0, 0, Math.PI / 2]);
    // Rubber foot with a steel spike for hard ground.
    const foot = new THREE.Group();
    foot.position.set(0, -1.58, 0);
    foot.rotation.x = sign * 0.32;
    extend.add(foot);
    addMesh(foot, new THREE.CylinderGeometry(0.11, 0.14, 0.13, 12), M.rubber, [0, 0, 0]);
    box(foot, 0.3, 0.04, 0.44, M.rubber, [0, -0.08, 0]);
    box(foot, 0.08, 0.16, 0.09, M.steelDark, [0, 0.1, 0]);
    addMesh(foot, new THREE.ConeGeometry(0.026, 0.13, 10), M.steel, [0, -0.17, 0], [0, 0, Math.PI]);
    for (let i = 0; i < 3; i++) box(foot, 0.02, 0.025, 0.34, M.steelDark, [0, -0.09, -0.12 + i * 0.12]);
    legs.push({ pivot, extend, sign });
  }
  // Keep the trim attached to the pivot when folded.
  const brace = new THREE.Group();
  group.add(brace);
  box(brace, 0.035, 0.035, 0.28, M.steelDark, [0, -0.37, 0]);
  for (const z of [-0.14, 0.14]) {
    cylinder(brace, 0.022, 0.022, 0.48, 8, M.steel, [0, -0.37, z], [0, 0, Math.PI / 2]);
  }

  function update(t, dt, a, age) {
    const deploy = a * smoothstep(0.2, 1.15, age);
    brace.position.set(3, -.25, 0);
    brace.rotation.z = -1.23 * (1 - deploy);
    for (const leg of legs) {
      leg.pivot.rotation.z = -1.23 * (1 - deploy);
      leg.pivot.rotation.x = leg.sign * 0.22 * deploy;
      leg.extend.position.y = -0.18 * deploy;
    }
    group.rotation.z = 0.015 * Math.sin(age * 2.5) * deploy;
    return { step: stepAt(age, 0.55, 1.25) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  stock                                                                      */
/* -------------------------------------------------------------------------- */

function buildBarrettStock(M) {
  const group = new THREE.Group();
  const stock = new THREE.Group();
  group.add(stock);

  // Skeletonised recoil stock: two slim side cheeks around a large open
  // trapezoid, braced by the recoil tube and the lower butt frame. Keeping the
  // centre open is what separates the real M82 profile from a solid plastic box.
  const profile = [
    [-2.08, 0.5], [-2.7, 0.61], [-4.16, 0.61], [-4.82, 0.54],
    [-5.06, 0.36], [-5.08, -0.34], [-4.84, -0.49], [-3.48, -0.42],
    [-2.68, -0.28], [-2.06, -0.08],
  ];
  // The M82's stock is a tubular skeleton inside two thin side cheeks. A
  // trapezoidal opening with a radiused rear corner is much closer to the real
  // profile than the previous small rounded rectangle.
  const cutout = new THREE.Path();
  cutout.moveTo(-4.73, -0.22);
  cutout.lineTo(-4.73, 0.18);
  cutout.quadraticCurveTo(-4.72, 0.39, -4.43, 0.4);
  cutout.lineTo(-2.94, 0.4);
  cutout.quadraticCurveTo(-2.56, 0.39, -2.38, 0.12);
  cutout.quadraticCurveTo(-2.3, -0.13, -2.56, -0.19);
  cutout.lineTo(-3.48, -0.25);
  cutout.lineTo(-4.54, -0.27);
  cutout.quadraticCurveTo(-4.73, -0.27, -4.73, -0.22);
  const sideL = extrudedProfile(profile, 0.06, 0.011, M.stockPolymer, [cutout]);
  sideL.position.z = -0.18;
  const sideR = sideL.clone();
  sideR.position.z = 0.18;
  stock.add(sideL, sideR);

  // Structural rails around the skeleton.
  box(stock, 2.78, 0.1, 0.26, M.steelDark, [-3.56, 0.555, 0]);
  box(stock, 2.52, 0.09, 0.24, M.steel, [-3.5, -0.35, 0]);
  box(stock, 0.34, 0.52, 0.36, M.steelDark, [-2.27, 0.1, 0]);
  box(stock, 0.16, 0.72, 0.36, M.steelDark, [-4.97, 0.02, 0]);
  // Diagonal brace and lightening holes under the cheek piece.
  tubeFromPoints(stock, [
    [-4.55, -0.2, 0], [-3.82, -0.04, 0], [-2.78, 0.18, 0],
  ], 0.045, M.steel, 18);
  for (const x of [-4.25, -3.15]) {
    for (const z of [-0.2, 0.2]) cylinder(stock, 0.062, 0.062, 0.025, 12, M.steelDark, [x, -0.38, z], [0, Math.PI / 2, 0]);
  }
  // Recoil buffer tube and spring visible through the cut-out.
  cylinder(stock, 0.095, 0.095, 1.9, 16, M.steelDark, [-3.45, 0.18, 0], [0, 0, Math.PI / 2]);
  const bufferSpring = makeSpring(stock, M, {
    x: -4.38, y: 0.18, z: 0, length: 1.54, radius: 0.14, turns: 13,
    axis: 'x', material: M.steelBright, tube: 0.01,
  });
  weldSeam(stock, [[-4.9, 0.5, 0.2], [-2.82, 0.61, 0.2]], M, 0.007);
  weldSeam(stock, [[-4.9, 0.5, -0.2], [-2.82, 0.61, -0.2]], M, 0.007);
  for (let i = 0; i < 4; i++) screw(stock, -2.6 - i * 0.17, 0.1, 0.2, M, 0.021, 0.016);
  // Butt-frame hinge pin and folding lock.
  cylinder(stock, 0.07, 0.07, 0.44, 14, M.steelBright, [-4.78, 0.24, 0], [Math.PI / 2, 0, 0]);
  box(stock, 0.2, 0.1, 0.24, M.steel, [-4.72, 0.04, 0.24]);
  screw(stock, -4.72, 0.04, 0.37, M, 0.025, 0.016);

  // Adjustable cheek riser with guide posts, thumbwheel and a checkered pad.
  const cheek = new THREE.Group();
  stock.add(cheek);
  rbox(cheek, 1.34, 0.17, 0.36, 0.05, M.polymer, [-3.82, 0.71, 0]);
  rbox(cheek, 1.12, 0.022, 0.3, 0.01, M.checkered, [-3.82, 0.802, 0]);
  for (const x of [-4.34, -3.32]) cylinder(cheek, 0.026, 0.026, 0.19, 8, M.steelBright, [x, 0.6, 0]);
  box(cheek, 0.09, 0.09, 0.12, M.steelBright, [-3.22, 0.59, 0.2]);
  cylinder(cheek, 0.055, 0.055, 0.09, 14, M.steel, [-3.13, 0.63, 0.25], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) box(cheek, 0.026, 0.014, 0.22, M.steelDark, [-4.28 + i * 0.2, 0.805, 0]);

  // Rubber butt pad with ribbed face, steel mounting plate and stock spacers.
  const butt = new THREE.Group();
  stock.add(butt);
  rbox(butt, 0.17, 0.86, 0.54, 0.06, M.rubber, [-5.16, 0.0, 0]);
  box(butt, 0.075, 0.66, 0.42, M.steelDark, [-5.02, 0.0, 0]);
  for (let i = 0; i < 4; i++) box(butt, 0.026, 0.04, 0.45, M.steelBright, [-5.25, -0.27 + i * 0.18, 0]);
  for (const [y, z] of [[0.28, 0.15], [0.28, -0.15], [-0.28, 0.15], [-0.28, -0.15]]) {
    screw(butt, -5.03, y, z, M, 0.025, 0.014, 'x');
  }
  box(butt, 0.06, 0.06, 0.46, M.steelDark, [-5.09, 0.34, 0]);
  // Sling loop and quick-detach cup.
  torus(stock, 0.095, 0.022, 5, 12, M.steelDark, [-4.78, -0.43, 0.2], [Math.PI / 2, 0, 0]);
  qdCup(stock, M, -2.95, -0.28, 0.215, { radius: 0.065 });
  qdCup(stock, M, -4.9, 0.1, -0.21, { radius: 0.065 });

  // Folding monopod under the butt.
  const monopod = new THREE.Group();
  monopod.position.set(-4.45, -0.48, 0);
  stock.add(monopod);
  cylinder(monopod, 0.055, 0.06, 0.22, 10, M.steelDark, [0, -0.11, 0]);
  cylinder(monopod, 0.07, 0.07, 0.05, 12, M.steel, [0, -0.2, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(monopod, 0.012, 0.04, 0.02, M.steelDark, [Math.cos(a) * 0.058, -0.2, Math.sin(a) * 0.058]);
  }
  const monopodExt = new THREE.Group();
  monopod.add(monopodExt);
  cylinder(monopodExt, 0.032, 0.042, 0.42, 10, M.steelBright, [0, -0.34, 0]);
  for (let i = 0; i < 4; i++) {
    cylinder(monopodExt, 0.013, 0.013, 0.01, 8, M.steelDark, [0, -0.37 - i * 0.06, 0.04], [Math.PI / 2, 0, 0]);
  }
  addMesh(monopodExt, new THREE.CylinderGeometry(0.095, 0.11, 0.09, 12), M.rubber, [0, -0.58, 0]);
  addMesh(monopodExt, new THREE.ConeGeometry(0.026, 0.12, 10), M.steel, [0, -0.66, 0], [0, 0, Math.PI]);
  monopodExt.rotation.z = 0.08;

  function update(t, dt, a, age) {
    const adjust = a * smoothstep(0.15, 0.9, age);
    cheek.position.y = 0.08 * adjust;
    cheek.position.x = 0.045 * adjust;
    butt.scale.x = 1 - 0.055 * adjust * (0.85 + 0.15 * Math.sin(age * 4.3));
    monopodExt.position.y = -0.18 * adjust;
    monopod.rotation.z = -0.04 * adjust;
    bufferSpring.setCompression(adjust * (0.55 + 0.25 * Math.sin(age * 4.4)));
    return { step: stepAt(age, 0.55, 1.3) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  carry handle                                                               */
/* -------------------------------------------------------------------------- */

function buildBarrettHandle(M) {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(-1.02, 0.6, -0.35);
  group.add(pivot);

  // Rear and front feet.
  box(pivot, 0.22, 0.14, 0.24, M.steelDark, [0.02, 0.02, 0]);
  box(pivot, 0.2, 0.12, 0.22, M.steelDark, [1.22, 0.02, 0]);

  // Uprights and top loop.
  box(pivot, 0.07, 0.42, 0.1, M.steel, [0.12, 0.25, 0]);
  box(pivot, 0.07, 0.38, 0.1, M.steel, [1.18, 0.23, 0]);
  box(pivot, 1.2, 0.075, 0.11, M.steel, [0.65, 0.45, 0]);
  rbox(pivot, 0.87, 0.09, 0.17, 0.035, M.polymer, [0.65, 0.45, 0]);
  for (let i = 0; i < 8; i++) box(pivot, 0.035, 0.015, 0.18, M.steelBright, [0.31 + i * 0.1, 0.493, 0]);
  // Pivot hardware, latch and a rubber grip sleeve.
  cylinder(pivot, 0.06, 0.06, 0.2, 12, M.steel, [0.02, 0.02, 0], [0, 0, Math.PI / 2]);
  screw(pivot, 1.22, 0.02, 0.13, M, 0.028, 0.018, 'z');
  box(pivot, 0.14, 0.12, 0.06, M.steelDark, [0.22, 0.03, -0.14]);
  cylinder(pivot, 0.035, 0.035, 0.09, 10, M.steel, [0.2, 0.03, -0.18], [Math.PI / 2, 0, 0]);
  rbox(pivot, 0.5, 0.075, 0.19, 0.025, M.polymerGrip, [0.65, 0.5, 0]);
  for (let i = 0; i < 7; i++) box(pivot, 0.024, 0.012, 0.2, M.polymer, [0.47 + i * 0.06, 0.536, 0]);

  function update(t, dt, a, age) {
    const lift = a * smoothstep(0.2, 0.8, age);
    pivot.rotation.z = -0.92 * lift;
    pivot.rotation.x = 0.04 * lift;
    return { step: stepAt(age, 0.45, 1.1) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  definition + kit                                                           */
/* -------------------------------------------------------------------------- */

export const BARRETT_SPEC = {
  id: 'barrett',
  index: 2,
  selectCode: 'M82A1',
  selectName: '反器材',
  brandLead: 'BARRETT',
  brandModel: 'M82A1',
  subtitle: '12.7mm 反器材步枪 · 全长 1,448 mm',
  oal: 1448,
  oalText: '1,448 mm',
  title: 'BARRETT M82A1 — .50 BMG 反器材步枪 · 交互拆解档案',
  ariaLabel: '可交互的巴雷特 M82A1 反器材步枪三维模型',
  accent: '#ffb066',
  accentRGB: '255, 176, 102',
  fit: 1,
  rootY: 0.02,
  focusY: 0.1,
  rootTilt: -0.012,
  initialYaw: 0.09,
  autoSpeed: 0.035,
  partOrder: ['barrel', 'brake', 'optic', 'bolt', 'magazine', 'bipod', 'stock', 'handle'],
  parts: {
    barrel: {
      id: 'barrel', num: '01', ref: 'M82–01', name: '枪管组件', en: '29" FLUTED BARREL',
      accent: '#ffc46e', accentRGB: '255, 196, 110',
      desc: '12.7×99mm 重型自由浮动枪管',
      stats: [
        { label: '口径', value: '12.7×99 mm', width: '96%' },
        { label: '枪管长度', value: '737 mm', width: '74%' },
      ],
      steps: ['锁定枪管延长节', '自由浮动校准', '热变形补偿'],
      explode: [0.24, 1.84, 0.58], anchor: [5.15, 0.18, 0],
    },
    brake: {
      id: 'brake', num: '02', ref: 'M82–02', name: '枪口制退器', en: 'TWO-CHAMBER MUZZLE BRAKE',
      accent: '#ff9a58', accentRGB: '255, 154, 88',
      desc: '矩形双腔侧向泄压制退组件',
      stats: [
        { label: '制退效率', value: '69 %', width: '69%' },
        { label: '接口', value: 'M22 × 1.0', width: '48%' },
      ],
      steps: ['燃气导入前腔', '双侧泄压', '冲击波后推'],
      explode: [1.18, 2.32, 0.58], anchor: [8.8, 0.18, 0],
    },
    optic: {
      id: 'optic', num: '03', ref: 'M82–03', name: '光学瞄准镜', en: '10× MIL-DOT OPTIC',
      accent: '#7fe9ff', accentRGB: '127, 233, 255',
      desc: '远距离弹道补偿光学系统',
      stats: [
        { label: '倍率', value: '10 ×', width: '58%' },
        { label: '调焦范围', value: '100–2000 m', width: '84%' },
      ],
      steps: ['镜筒锁紧', '弹道解算', '分划照明'],
      explode: [-0.24, 2.45, 0.2], anchor: [-0.22, 1.28, 0],
    },
    bolt: {
      id: 'bolt', num: '04', ref: 'M82–04', name: '回转枪机', en: 'ROTARY BOLT',
      accent: '#b9d5ff', accentRGB: '185, 213, 255',
      desc: '三凸笋回转闭锁枪机',
      stats: [
        { label: '开锁角', value: '75°', width: '62%' },
        { label: '枪机行程', value: '203 mm', width: '91%' },
      ],
      steps: ['提把开锁', '抽壳与抛壳', '复进闭锁'],
      explode: [0.12, 1.22, 1.92], anchor: [-0.28, 0.21, 0.4],
    },
    magazine: {
      id: 'magazine', num: '05', ref: 'M82–05', name: '十发弹匣', en: '10-RND BOX MAG',
      accent: '#e6d27b', accentRGB: '230, 210, 123',
      desc: '.50 BMG 双排钢制弹匣',
      stats: [
        { label: '容弹量', value: '10 发', width: '56%' },
        { label: '供弹方式', value: '双排交错', width: '78%' },
      ],
      steps: ['压下弹匣卡榫', '托弹板升弹', '闭锁供弹'],
      explode: [0.18, -2.2, 0.74], anchor: [0.25, -0.95, 0],
    },
    bipod: {
      id: 'bipod', num: '06', ref: 'M82–06', name: '可折两脚架', en: 'FOLDING BIPOD',
      accent: '#b9c4ca', accentRGB: '185, 196, 202',
      desc: '可调高度重型支撑两脚架',
      stats: [
        { label: '展开高度', value: '280 mm', width: '70%' },
        { label: '俯仰角', value: '± 25°', width: '62%' },
      ],
      steps: ['支腿解锁', '展开并锁定', '载荷转移'],
      explode: [1.32, -2.08, 1.18], anchor: [3.0, -0.7, 0],
    },
    stock: {
      id: 'stock', num: '07', ref: 'M82–07', name: '缓冲枪托', en: 'RECOIL STOCK',
      accent: '#ffb37a', accentRGB: '255, 179, 122',
      desc: '后坐缓冲与贴腮可调枪托',
      stats: [
        { label: '缓冲行程', value: '38 mm', width: '54%' },
        { label: '贴腮调节', value: '0–32 mm', width: '66%' },
      ],
      steps: ['贴腮板调节', '缓冲簧压缩', '复位锁定'],
      explode: [-1.38, 1.42, 0.48], anchor: [-3.7, 0.28, 0],
    },
    handle: {
      id: 'handle', num: '08', ref: 'M82–08', name: '提把', en: 'CARRY HANDLE',
      accent: '#9fe3c1', accentRGB: '159, 227, 193',
      desc: '侧置折叠携行提把',
      stats: [
        { label: '静态承重', value: '18 kg', width: '48%' },
        { label: '收纳厚度', value: '26 mm', width: '38%' },
      ],
      steps: ['解除锁扣', '提把翻起', '携行锁定'],
      explode: [-0.82, 1.88, -0.68], anchor: [-0.32, 0.98, -0.35],
    },
  },
  sockets: {
    barrel: [1.35, 0.18, 0],
    brake: [8.34, 0.18, 0],
    optic: [-0.22, 0.85, 0],
    bolt: [-0.3, 0.2, 0.32],
    magazine: [0.25, -0.36, 0],
    bipod: [3.0, -0.16, 0],
    stock: [-2.08, 0.3, 0],
    handle: [-0.98, 0.69, -0.33],
  },
  brackets: {
    barrel: { center: [4.6, 0.26, 0], half: [3.45, 0.44, 0.4] },
    brake: { center: [8.85, 0.18, 0], half: [0.58, 0.32, 0.32] },
    optic: { center: [-0.25, 1.27, 0], half: [1.25, 0.42, 0.38] },
    bolt: { center: [-0.1, 0.28, 0.32], half: [0.82, 0.42, 0.66] },
    magazine: { center: [0.25, -0.95, 0], half: [0.54, 0.7, 0.4] },
    bipod: { center: [3.0, -0.9, 0], half: [0.55, 0.98, 0.68] },
    stock: { center: [-3.6, 0.14, 0], half: [1.58, 0.62, 0.34] },
    handle: { center: [-0.35, 0.85, -0.34], half: [0.82, 0.35, 0.28] },
  },
  callouts: {
    barrel: { dx: 38, dy: -92 },
    brake: { dx: 54, dy: 72 },
    optic: { dx: -156, dy: -56 },
    bolt: { dx: 54, dy: 64 },
    magazine: { dx: -128, dy: 88 },
    bipod: { dx: -36, dy: 116 },
    stock: { dx: -166, dy: -44 },
    handle: { dx: -100, dy: -82 },
  },
};

export function createBarrettKit() {
  const M = createGunMaterials('barrett');
  return {
    chassis: buildBarrettChassis(M),
    parts: {
      barrel: buildBarrettBarrel(M),
      brake: buildBarrettBrake(M),
      optic: buildBarrettOptic(M),
      bolt: buildBarrettBolt(M),
      magazine: buildBarrettMagazine(M),
      bipod: buildBarrettBipod(M),
      stock: buildBarrettStock(M),
      handle: buildBarrettHandle(M),
    },
  };
}
