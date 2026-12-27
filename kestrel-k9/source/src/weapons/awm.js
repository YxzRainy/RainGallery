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
/*  AWM — chassis                                                              */
/* -------------------------------------------------------------------------- */

function buildAWMChassis(M) {
  const group = new THREE.Group();
  group.name = 'AWM action';

  const profile = [
    [-1.82, 0.28], [-1.48, 0.56], [0.72, 0.56], [1.22, 0.37],
    [1.3, -0.16], [0.94, -0.36], [-1.58, -0.36], [-1.82, -0.05],
  ];
  const port = roundedRectPath(-0.16, 0.03, 0.9, 0.3, 0.05);
  const plate = extrudedProfile(profile, 0.055, 0.01, M.steel, [port]);
  plate.position.z = -0.34;
  const plateR = plate.clone();
  plateR.position.z = 0.34;
  group.add(plate, plateR);

  rbox(group, 2.9, 0.73, 0.6, 0.07, M.steelDark, [-0.28, 0.1, 0]);
  box(group, 2.55, 0.055, 0.64, M.aluminum, [-0.3, 0.5, 0]);
  box(group, 1.0, 0.28, 0.045, M.steelDark, [-0.2, 0.25, 0.348]);
  box(group, 0.86, 0.03, 0.06, M.steelBright, [-0.2, 0.4, 0.35]);
  box(group, 0.86, 0.03, 0.06, M.steelBright, [-0.2, 0.1, 0.35]);
  box(group, 0.42, 0.052, 0.012, M.steelBright, [-1.35, 0.29, 0.348]);
  box(group, 0.42, 0.052, 0.012, M.steelBright, [-1.35, 0.29, -0.348]);
  box(group, 0.7, 0.045, 0.62, M.steel, [1.05, 0.3, 0]);

  picatinny(group, M, { x: -0.35, y: 0.63, z: 0, length: 2.35, teeth: 15, width: 0.27 });
  box(group, 0.22, 0.5, 0.62, M.steel, [1.2, 0.16, 0]);
  torus(group, 0.235, 0.04, 6, 20, M.steelBright, [1.24, 0.18, 0], [0, Math.PI / 2, 0]);

  // Bedding block and action screws.
  box(group, 1.55, 0.16, 0.5, M.aluminum, [-0.42, -0.31, 0]);
  for (const x of [-1.1, 0.65]) {
    cylinder(group, 0.05, 0.05, 0.06, 12, M.steelBright, [x, -0.37, 0], [Math.PI / 2, 0, 0]);
  }
  cylinder(group, 0.075, 0.075, 0.05, 12, M.steelBright, [-1.25, -0.15, 0.36], [Math.PI / 2, 0, 0]);

  // Bolt release and safety housing.
  rbox(group, 0.38, 0.1, 0.05, 0.015, M.steelBright, [-1.42, 0.38, 0.37]);
  cylinder(group, 0.055, 0.055, 0.12, 10, M.steelDark, [-1.62, 0.38, 0.37], [Math.PI / 2, 0, 0]);

  // Fore-end / aluminium chassis with olive composite skins. Deep black slabs
  // were making the AWM read as a toy; this is now an olive shell with narrow
  // AI keyslot cuts, a barrel channel and a real underside rail.
  const fore = new THREE.Group();
  group.add(fore);
  rbox(fore, 2.05, 0.34, 0.5, 0.1, M.stockPolymer, [2.18, -0.13, 0]);
  box(fore, 1.7, 0.08, 0.36, M.steelDark, [2.22, 0.04, 0]);
  box(fore, 1.72, 0.06, 0.52, M.stockPolymer, [2.2, 0.02, 0]);
  rbox(fore, 0.4, 0.22, 0.4, 0.06, M.stockPolymer, [3.2, -0.18, 0]);
  // AI keyslot-style accessory cuts: five on each side, not a stippled slab.
  for (const z of [-0.255, 0.255]) {
    for (let i = 0; i < 5; i++) {
      const x = 1.58 + i * 0.31;
      rbox(fore, 0.21, 0.055, 0.012, 0.017, M.steelDark, [x, -0.1, z]);
      rbox(fore, 0.17, 0.034, 0.014, 0.011, M.polymer, [x, -0.1, z + (z > 0 ? 0.004 : -0.004)]);
      box(fore, 0.26, 0.012, 0.02, M.steel, [x, -0.145, z]);
    }
    box(fore, 1.72, 0.026, 0.03, M.steelDark, [2.2, 0.035, z > 0 ? 0.17 : -0.17]);
    // Side rail section for a clip-on night vision mount.
    box(fore, 0.46, 0.06, 0.035, M.steelDark, [2.81, -0.25, z]);
    for (let i = 0; i < 5; i++) box(fore, 0.035, 0.034, 0.045, M.steel, [2.62 + i * 0.09, -0.25, z]);
  }
  for (let i = 0; i < 4; i++) {
    box(fore, 0.28, 0.02, 0.52, M.polymerGrip, [1.55 + i * 0.4, -0.27, 0]);
  }
  rbox(fore, 0.95, 0.055, 0.28, 0.015, M.steelDark, [2.22, -0.31, 0]);
  for (let i = 0; i < 7; i++) {
    box(fore, 0.055, 0.018, 0.28, M.steel, [1.82 + i * 0.13, -0.338, 0]);
  }
  cylinder(fore, 0.045, 0.045, 0.16, 10, M.steelDark, [3.0, -0.34, 0]);
  torus(fore, 0.06, 0.017, 5, 12, M.steelBright, [3.0, -0.41, 0], [Math.PI / 2, 0, 0]);
  screw(fore, 1.35, -0.12, 0.267, M, 0.022, 0.016);
  screw(fore, 2.8, -0.12, 0.267, M, 0.022, 0.016);
  screw(fore, 1.32, -0.12, -0.267, M, 0.022, 0.016);
  screw(fore, 2.78, -0.12, -0.267, M, 0.022, 0.016);

  // QD sling cups and action bedding cross-bolts.
  for (const x of [1.5, -1.5]) qdCup(group, M, x, -0.23, 0.295, { radius: 0.068 });
  for (const x of [-1.16, 0.62]) {
    cylinder(group, 0.05, 0.05, 0.72, 12, M.steelDark, [x, -0.025, 0], [Math.PI / 2, 0, 0]);
    screw(group, x, -0.025, 0.32, M, 0.035, 0.02, 'z');
    screw(group, x, -0.025, -0.32, M, 0.035, 0.02, 'z');
  }
  // Three-position safety and bolt release are high-touch controls on the AW.
  const safety = new THREE.Group();
  safety.position.set(-1.45, 0.42, -0.38);
  group.add(safety);
  box(safety, 0.3, 0.075, 0.045, M.steel, [0.08, 0, 0]);
  addMesh(safety, new THREE.SphereGeometry(0.055, 12, 8), M.steelDark, [0.22, 0, 0]);
  cylinder(safety, 0.045, 0.045, 0.08, 10, M.steelBright, [0, 0, 0], [Math.PI / 2, 0, 0]);
  box(group, 0.24, 0.06, 0.04, M.steel, [-1.38, 0.42, 0.375]);
  box(group, 0.4, 0.06, 0.02, M.steelDark, [-0.7, 0.5, 0.325]);

  const decal = etchedDecal(
    makeGunMarkTexture('ACCURACY INTL AWM', 'CAL .338 LM // BOLT ACTION', 'SN AW-338-019 // UK'),
    { opacity: 0.34, color: 0xb8c2b5 },
  );
  addMesh(group, new THREE.PlaneGeometry(1.1, 0.24), decal, [-0.9, 0.17, 0.369]);
  const decalL = decal.clone();
  decalL.opacity = 0.22;
  addMesh(group, new THREE.PlaneGeometry(1.1, 0.24), decalL, [-0.9, 0.17, -0.369], [0, Math.PI, 0]);
  // The AW receiver carries its AI serial and proof marks above the ejection port.
  const proof = etchedDecal(
    makeGunMarkTexture('AW .338', 'ACCURACY INTERNATIONAL // PORTSMOUTH', 'PROOF 19-338'),
    { opacity: 0.26, color: 0xb6c0b6 },
  );
  addMesh(group, new THREE.PlaneGeometry(0.72, 0.16), proof, [-0.92, 0.36, 0.349]);

  return group;
}

/* -------------------------------------------------------------------------- */
/*  match barrel                                                               */
/* -------------------------------------------------------------------------- */

function buildAWMBblBarrel(M) {
  const group = new THREE.Group();
  const vib = new THREE.Group();
  group.add(vib);

  rbox(vib, 0.54, 0.4, 0.4, 0.035, M.steel, [1.32, 0.17, 0]);
  cylinder(vib, 0.205, 0.205, 0.12, 20, M.steelBright, [1.6, 0.17, 0], [0, 0, Math.PI / 2]);
  cylinder(vib, 0.135, 0.155, 2.92, 24, M.steel, [3.1, 0.17, 0], [0, 0, Math.PI / 2]);
  cylinder(vib, 0.11, 0.125, 0.7, 20, M.steelDark, [4.9, 0.17, 0], [0, 0, Math.PI / 2]);
  torus(vib, 0.145, 0.022, 5, 20, M.steelBright, [4.5, 0.17, 0], [0, Math.PI / 2, 0]);
  torus(vib, 0.126, 0.018, 5, 20, M.steelBright, [5.15, 0.17, 0], [0, Math.PI / 2, 0]);

  // Spiral flutes.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    for (let s = 0; s < 3; s++) {
      const flute = box(vib, 0.65, 0.022, 0.04, M.steelDark, [
        2.34 + s * 0.66, 0.17 + Math.cos(a) * 0.139, Math.sin(a) * 0.139,
      ]);
      flute.rotation.x = a + s * 0.1;
    }
  }

  const heatMat = M.heat.clone();
  heatMat.emissiveIntensity = 0;
  for (const x of [2.05, 3.1, 4.0]) {
    torus(vib, 0.14, 0.015, 5, 20, heatMat, [x, 0.17, 0], [0, Math.PI / 2, 0]);
  }

  function update(t, dt, a, age) {
    const heat = a * smoothstep(0.35, 2.1, age);
    heatMat.emissiveIntensity = heat * 0.24;
    vib.position.y = Math.sin(age * 51) * 0.0023 * heat;
    vib.rotation.z = Math.sin(age * 37) * 0.0007 * heat;
    return { step: stepAt(age, 0.55, 1.3) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  tactical brake                                                             */
/* -------------------------------------------------------------------------- */

function buildAWMBrake(M) {
  const group = new THREE.Group();
  const sleeve = new THREE.Group();
  group.add(sleeve);

  // .338 match brake: compact round body, shallow side ports and a plain
  // phosphate finish. Keep the silhouette continuous instead of exposing the
  // bore with an open cage.
  cylinder(group, 0.17, 0.17, 0.14, 24, M.steelDark, [5.14, 0.17, 0], [0, 0, Math.PI / 2]);
  cylinder(sleeve, 0.163, 0.158, 0.78, 20, M.phosphate, [5.55, 0.17, 0], [0, 0, Math.PI / 2]);

  // Machined flats and reinforcing bands.
  rbox(sleeve, 0.78, 0.03, 0.24, 0.012, M.steelDark, [5.55, 0.327, 0]);
  rbox(sleeve, 0.78, 0.03, 0.24, 0.012, M.steelDark, [5.55, 0.013, 0]);
  for (const x of [5.32, 5.55, 5.78]) {
    cylinder(sleeve, 0.169, 0.169, 0.028, 20, M.steel, [x, 0.17, 0], [0, 0, Math.PI / 2]);
  }

  // Three shallow side ports per side, framed by raised lips. The dark inset
  // plates sit just proud of the tube so they read as cuts without opening the
  // whole side of the brake.
  for (const x of [5.39, 5.61, 5.83]) {
    for (const z of [-1, 1]) {
      rbox(sleeve, 0.15, 0.205, 0.012, 0.032, M.phosphate, [x, 0.17, z * 0.149]);
      rbox(sleeve, 0.128, 0.18, 0.014, 0.026, M.polymer, [x, 0.17, z * 0.158]);
    }
  }

  // Top gas vents and the timing index.
  for (const x of [5.32, 5.5, 5.68, 5.86]) {
    cylinder(sleeve, 0.024, 0.024, 0.012, 10, M.polymer, [x, 0.343, 0]);
  }
  torus(group, 0.172, 0.012, 5, 22, M.steel, [5.075, 0.17, 0], [0, Math.PI / 2, 0]);
  box(group, 0.014, 0.036, 0.05, M.steelBright, [5.075, 0.34, 0]);

  // Muzzle crown and recessed bore.
  cylinder(sleeve, 0.169, 0.153, 0.1, 20, M.steelDark, [5.95, 0.17, 0], [0, 0, Math.PI / 2]);
  torus(sleeve, 0.143, 0.01, 6, 22, M.steelDark, [6.002, 0.17, 0], [0, Math.PI / 2, 0]);
  torus(sleeve, 0.102, 0.015, 6, 20, M.steelDark, [6.008, 0.17, 0], [0, Math.PI / 2, 0]);
  cylinder(sleeve, 0.06, 0.06, 0.06, 16, M.polymer, [6.01, 0.17, 0], [0, 0, Math.PI / 2]);
  screw(sleeve, 5.16, 0.338, 0.08, M, 0.014, 0.01, 'y');

  const jets = [];
  for (const [x, z] of [[5.39, 0.24], [5.61, 0.24], [5.83, 0.24], [5.39, -0.24], [5.61, -0.24], [5.83, -0.24]]) {
    jets.push(gasJet(group, M, {
      x, y: 0.17, z, length: 0.5, radius: 0.045,
      rotation: z > 0 ? [Math.PI / 2, 0, 0] : [-Math.PI / 2, 0, 0],
    }));
  }

  function update(t, dt, a, age) {
    const open = a * smoothstep(0.25, 0.75, age);
    const vent = a * smoothstep(0.4, 0.8, age) * (1 - smoothstep(2.2, 3, age));
    sleeve.position.x = open * 0.04;
    for (let i = 0; i < jets.length; i++) jets[i].set(vent * (0.5 + 0.5 * Math.sin(age * 15 + i)));
    return { step: stepAt(age, 0.5, 1.2) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  PM II optic                                                                */
/* -------------------------------------------------------------------------- */

function buildAWMOptic(M) {
  const group = new THREE.Group();
  box(group, 1.18, 0.08, 0.28, M.steelDark, [-0.12, 0.71, 0]);
  box(group, 0.28, 0.055, 0.33, M.steel, [-0.52, 0.67, 0]);
  for (const x of [-0.5, 0.25]) {
    box(group, 0.2, 0.34, 0.34, M.steel, [x, 0.92, 0]);
    torus(group, 0.205, 0.034, 6, 22, M.steel, [x, 1.23, 0], [0, Math.PI / 2, 0]);
    box(group, 0.2, 0.05, 0.05, M.steelDark, [x, 1.265, 0.15]);
    screw(group, x, 0.92, 0.185, M, 0.022, 0.018);
    screw(group, x, 0.92, -0.185, M, 0.022, 0.018);
    cylinder(group, 0.026, 0.026, 0.4, 8, M.steelDark, [x, 0.82, 0], [Math.PI / 2, 0, 0]);
    for (const z of [-0.22, 0.22]) screw(group, x, 0.75, z, M, 0.029, 0.022, 'z', M.steel);
  }

  cylinder(group, 0.175, 0.175, 1.75, 24, M.steelDark, [-0.18, 1.23, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.285, 0.175, 0.5, 24, M.steelDark, [0.91, 1.23, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.3, 0.3, 0.07, 24, M.steel, [1.19, 1.23, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.28, 0.28, 0.18, 24, M.steel, [1.31, 1.23, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.195, 0.175, 0.32, 24, M.steelDark, [-1.1, 1.23, 0], [0, 0, Math.PI / 2]);
  torus(group, 0.283, 0.026, 6, 24, M.steelBright, [1.395, 1.23, 0], [0, Math.PI / 2, 0]);
  lensDisc(group, M, 0.267, [1.401, 1.23, 0], [0, Math.PI / 2, 0]);
  lensDisc(group, M, 0.172, [-1.265, 1.23, 0], [0, -Math.PI / 2, 0]);
  // Screw-on sunshade, knurled magnification ring and ocular lock ring.
  cylinder(group, 0.292, 0.292, 0.26, 24, M.steelDark, [1.525, 1.23, 0], [0, 0, Math.PI / 2], true);
  torus(group, 0.298, 0.012, 5, 24, M.steel, [1.65, 1.23, 0], [0, Math.PI / 2, 0]);
  cylinder(group, 0.205, 0.2, 0.12, 24, M.steelDark, [-0.98, 1.23, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    box(group, 0.055, 0.016, 0.03, M.steel, [-0.98, 1.23 + Math.cos(a) * 0.202, Math.sin(a) * 0.202]);
  }
  torus(group, 0.175, 0.012, 5, 22, M.steel, [-1.34, 1.23, 0], [0, Math.PI / 2, 0]);

  // Elevation, windage, parallax turrets.
  const elevation = new THREE.Group();
  elevation.position.set(0.02, 1.42, 0);
  group.add(elevation);
  cylinder(elevation, 0.14, 0.14, 0.16, 20, M.steel, [0, 0, 0]);
  cylinder(elevation, 0.115, 0.115, 0.16, 20, M.steelBright, [0, 0.16, 0]);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    box(elevation, 0.02, 0.04, 0.02, M.steelDark, [Math.cos(a) * 0.12, 0.245, Math.sin(a) * 0.12]);
  }
  const windage = new THREE.Group();
  windage.position.set(0.02, 1.23, 0.2);
  group.add(windage);
  cylinder(windage, 0.13, 0.13, 0.16, 20, M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  cylinder(windage, 0.105, 0.105, 0.18, 20, M.steelBright, [0, 0, 0.17], [Math.PI / 2, 0, 0]);
  const parallax = new THREE.Group();
  parallax.position.set(-0.28, 1.23, -0.19);
  group.add(parallax);
  cylinder(parallax, 0.12, 0.12, 0.16, 20, M.steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  cylinder(parallax, 0.095, 0.095, 0.15, 20, M.steelBright, [0, 0, -0.15], [Math.PI / 2, 0, 0]);
  // Throw lever, anti-cant level and illumination dial.
  rbox(group, 0.22, 0.075, 0.05, 0.015, M.steel, [-0.48, 1.35, 0.07]);
  for (let i = 0; i < 4; i++) box(group, 0.035, 0.012, 0.06, M.steelDark, [-0.55 + i * 0.055, 1.385, 0.07]);
  cylinder(group, 0.026, 0.026, 0.17, 10, M.steelDark, [-0.5, 1.12, 0.19], [0, 0, Math.PI / 2]);
  cylinder(group, 0.016, 0.016, 0.13, 8, M.glassDark, [-0.5, 1.12, 0.19], [0, 0, Math.PI / 2]);
  cylinder(group, 0.04, 0.04, 0.07, 12, M.steelBright, [-1.08, 1.37, 0.08]);

  // Reticle.
  const reticle = new THREE.Group();
  group.add(reticle);
  const retMat = M.reticle.clone();
  box(reticle, 0.004, 0.29, 0.006, retMat, [1.405, 1.23, 0]);
  box(reticle, 0.004, 0.006, 0.42, retMat, [1.405, 1.23, 0]);
  for (let i = 0; i < 5; i++) {
    box(reticle, 0.004, 0.008, 0.03, retMat, [1.405, 1.23 - 0.065 - i * 0.04, 0]);
    box(reticle, 0.004, 0.008, 0.03, retMat, [1.405, 1.23 + 0.065 + i * 0.04, 0]);
  }
  cylinder(reticle, 0.005, 0.005, 0.006, 8, M.gas, [1.405, 1.23, 0], [0, 0, Math.PI / 2]);

  function update(t, dt, a, age) {
    const live = a * smoothstep(0.2, 0.9, age);
    elevation.rotation.y = live * (1.1 + Math.sin(age * 1.2) * 0.08);
    windage.rotation.y = live * 0.75;
    parallax.rotation.y = -live * 0.9;
    retMat.opacity = a * smoothstep(0.45, 1.15, age) * 0.72;
    M.lens.emissiveIntensity = 0.24 + live * 0.14;
    return { step: stepAt(age, 0.5, 1.2) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  60° bolt                                                                   */
/* -------------------------------------------------------------------------- */

function buildAWMBolt(M) {
  const group = new THREE.Group();
  const slide = new THREE.Group();
  const rot = new THREE.Group();
  group.add(slide);
  slide.add(rot);

  cylinder(rot, 0.155, 0.155, 1.32, 20, M.steelBright, [-0.02, 0.18, 0], [0, 0, Math.PI / 2]);
  cylinder(rot, 0.19, 0.19, 0.22, 20, M.steel, [0.53, 0.18, 0], [0, 0, Math.PI / 2]);
  cylinder(rot, 0.13, 0.13, 0.13, 20, M.steelDark, [0.68, 0.18, 0], [0, 0, Math.PI / 2]);
  torus(rot, 0.165, 0.02, 6, 20, M.steel, [0.4, 0.18, 0], [0, Math.PI / 2, 0]);

  // Six radial locking lugs and the bolt-face extractor.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lug = box(rot, 0.15, 0.05, 0.105, M.steel, [0.66, 0.18 + Math.cos(a) * 0.18, Math.sin(a) * 0.18]);
    lug.rotation.x = a;
  }
  box(rot, 0.16, 0.05, 0.04, M.steelDark, [0.61, 0.31, 0.02]);
  torus(rot, 0.115, 0.014, 5, 18, M.steelDark, [0.61, 0.18, 0], [0, Math.PI / 2, 0]);
  // Skeleton bolt handle: blued stem, oversized tactical knob with checkering.
  tubeFromPoints(rot, [
    [-0.3, 0.22, 0.14], [-0.28, 0.24, 0.34], [-0.35, 0.03, 0.5], [-0.46, -0.04, 0.52],
  ], 0.032, M.steel, 12);
  addMesh(rot, new THREE.SphereGeometry(0.085, 16, 12), M.steelDark, [-0.46, -0.055, 0.535]);
  torus(rot, 0.087, 0.012, 5, 16, M.steelBright, [-0.46, -0.055, 0.535], [Math.PI / 2, 0, Math.PI / 2]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(rot, 0.014, 0.024, 0.014, M.steel, [-0.46 + Math.cos(a) * 0.075, -0.055 + Math.sin(a) * 0.075, 0.535]);
  }
  box(rot, 0.17, 0.17, 0.09, M.steel, [-0.36, 0.18, 0.31]);
  // Bolt shroud, cocking indicator and gas shield.
  cylinder(rot, 0.155, 0.13, 0.17, 18, M.steelDark, [-0.76, 0.18, 0], [0, 0, Math.PI / 2]);
  torus(rot, 0.14, 0.014, 5, 18, M.steel, [-0.84, 0.18, 0], [0, Math.PI / 2, 0]);
  cylinder(rot, 0.04, 0.04, 0.16, 10, M.steelBright, [-0.9, 0.18, 0], [0, 0, Math.PI / 2]);
  addMesh(rot, new THREE.SphereGeometry(0.035, 10, 8), M.steelBright, [-0.99, 0.18, 0]);
  box(rot, 0.09, 0.026, 0.04, M.steelDark, [-0.74, 0.36, 0]);

  const shell = new THREE.Group();
  shell.visible = false;
  group.add(shell);
  cylinder(shell, 0.05, 0.05, 0.5, 12, M.brass, [0, 0, 0], [0, 0, Math.PI / 2]);
  cylinder(shell, 0.023, 0.05, 0.075, 12, M.brass, [0.29, 0, 0], [0, 0, Math.PI / 2]);

  function update(t, dt, a, age) {
    const lift = smoothstep(0.15, 0.48, age) * (1 - smoothstep(2.15, 2.4, age));
    const back = smoothstep(0.45, 0.9, age) * (1 - smoothstep(1.62, 2, age));
    rot.rotation.x = -1.05 * lift * a;
    slide.position.x = -0.53 * back * a;
    const eject = smoothstep(0.9, 1.04, age) * (1 - smoothstep(1.48, 1.7, age));
    shell.visible = eject > 0.01;
    shell.position.set(0.08 + eject * 0.08, 0.22 + eject * 0.42, 0.16 + eject * 0.85);
    shell.rotation.set(eject * 1.1, eject * 0.7, eject * 1.3);
    return { step: stepAt(age, 0.48, 1.3) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  5-round magazine                                                           */
/* -------------------------------------------------------------------------- */

function buildAWMMagazine(M) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  rbox(body, 0.62, 0.8, 0.54, 0.035, M.aluminum, [0.18, -0.78, 0]);
  box(body, 0.55, 0.06, 0.48, M.steelDark, [0.17, -1.17, 0]);
  box(body, 0.64, 0.04, 0.56, M.steel, [0.18, -1.2, 0]);
  box(body, 0.54, 0.035, 0.46, M.steelBright, [0.18, -0.4, 0]);
  for (const z of [-0.28, 0.28]) {
    screw(body, 0.2, -0.78, z, M, 0.018, 0.014);
    box(body, 0.47, 0.015, 0.012, M.steelDark, [0.18, -0.6, z]);
    box(body, 0.47, 0.015, 0.012, M.steelDark, [0.18, -0.9, z]);
    box(body, 0.018, 0.64, 0.012, M.steelDark, [-0.04, -0.8, z]);
    box(body, 0.018, 0.64, 0.012, M.steelDark, [0.42, -0.8, z]);
  }
  box(body, 0.07, 0.18, 0.36, M.steelBright, [0.48, -0.62, 0]);
  // Front catch and floorplate release tab.
  box(body, 0.14, 0.1, 0.4, M.steel, [0.5, -0.55, 0]);
  box(body, 0.5, 0.07, 0.3, M.steelDark, [0.14, -1.22, 0]);
  box(body, 0.12, 0.05, 0.2, M.steelBright, [0.36, -1.23, 0]);
  for (let i = 0; i < 3; i++) box(body, 0.05, 0.025, 0.52, M.steelDark, [0.02 + i * 0.15, -1.19, 0]);

  const feed = new THREE.Group();
  group.add(feed);
  box(feed, 0.5, 0.045, 0.42, M.steelBright, [0.18, -0.48, 0]);
  for (let i = 0; i < 2; i++) {
    addRound(feed, M, {
      x: 0.31, y: -0.36 - i * 0.12, z: i ? 0.08 : -0.08, length: 0.46, radius: 0.038,
    });
  }
  const spring = makeSpring(group, M, {
    x: 0.18, y: -1.04, z: 0, length: 0.38, radius: 0.14, turns: 6,
    axis: 'y', material: M.steelBright, tube: 0.008,
  });

  function update(t, dt, a, age) {
    const drop = smoothstep(0.45, 1.0, age) * a;
    const feedUp = smoothstep(0.7, 1.35, age) * a;
    body.position.y = -0.2 * drop;
    body.rotation.z = -0.02 * drop;
    feed.position.y = 0.09 * feedUp;
    spring.group.position.y = -1.04 + 0.1 * feedUp;
    spring.setCompression(1 - feedUp * 0.32);
    return { step: stepAt(age, 0.5, 1.2) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  Atlas bipod                                                                */
/* -------------------------------------------------------------------------- */

function buildAWMBipod(M) {
  const group = new THREE.Group();
  rbox(group, 0.24, 0.16, 0.3, 0.03, M.steelDark, [2.22, -0.38, 0]);
  box(group, 0.38, 0.06, 0.2, M.aluminum, [2.22, -0.47, 0]);
  // Atlas mounting clamp, cant lever and QD sling socket.
  box(group, 0.3, 0.09, 0.1, M.steel, [2.22, -0.31, 0.22]);
  const cant = new THREE.Group();
  cant.position.set(2.37, -0.42, 0.2);
  group.add(cant);
  box(cant, 0.18, 0.04, 0.04, M.steel, [0.03, 0, 0]);
  addMesh(cant, new THREE.SphereGeometry(0.04, 10, 8), M.polymer, [0.13, 0, 0]);
  qdCup(group, M, 2.08, -0.46, 0.2, { radius: 0.055 });

  const legs = [];
  for (const sign of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(2.22, -0.48, sign * 0.12);
    group.add(pivot);
    cylinder(pivot, 0.045, 0.055, 0.48, 10, M.aluminum, [0, -0.25, 0]);
    // Leg-angle detent and release button.
    cylinder(pivot, 0.052, 0.052, 0.06, 10, M.steelDark, [0, -0.05, sign * 0.03], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) box(pivot, 0.015, 0.035, 0.02, M.steelBright, [0.055, -0.36 - i * 0.18, 0]);
    const extend = new THREE.Group();
    pivot.add(extend);
    cylinder(extend, 0.028, 0.038, 0.48, 10, M.steel, [0, -0.7, 0]);
    const hinge = new THREE.Group();
    hinge.position.set(0, -0.94, 0);
    hinge.rotation.x = sign * 0.5;
    extend.add(hinge);
    cylinder(hinge, 0.05, 0.055, 0.18, 10, M.aluminum, [0, -0.08, 0]);
    addMesh(hinge, new THREE.BoxGeometry(0.16, 0.06, 0.3), M.rubber, [0, -0.18, 0], [sign * 0.16, 0, 0]);
    for (let i = 0; i < 4; i++) box(hinge, 0.1, 0.012, 0.03, M.rubber, [0, -0.22, -0.12 + i * 0.08]);
    legs.push({ pivot, extend, hinge, sign });
  }
  const brace = new THREE.Group();
  group.add(brace);
  box(brace, 0.04, 0.03, 0.34, M.steel, [2.22, -0.58, 0]);
  for (const z of [-0.15, 0.15]) cylinder(brace, 0.018, 0.018, 0.25, 8, M.steelDark, [2.22, -0.58, z], [0, 0, Math.PI / 2]);

  function update(t, dt, a, age) {
    const deploy = a * smoothstep(0.2, 1.1, age);
    for (const leg of legs) {
      leg.pivot.rotation.z = -1.2 * (1 - deploy);
      leg.pivot.rotation.x = leg.sign * 0.18 * deploy;
      leg.extend.position.y = -0.1 * deploy;
      leg.hinge.rotation.x = leg.sign * lerp(0.5, 0.22, deploy);
    }
    brace.visible = deploy > 0.05;
    brace.scale.z = 0.4 + deploy * 0.6;
    return { step: stepAt(age, 0.5, 1.15) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  adjustable stock                                                           */
/* -------------------------------------------------------------------------- */

function buildAWMStock(M) {
  const group = new THREE.Group();
  const stock = new THREE.Group();
  group.add(stock);

  const profile = [
    [-1.48, 0.48], [-1.96, 0.35], [-2.58, 0.4], [-3.2, 0.44],
    [-3.86, 0.51], [-4.46, 0.58], [-4.82, 0.53], [-5.06, 0.4],
    [-5.1, 0.24], [-5.08, -0.4], [-4.8, -0.52], [-4.22, -0.53],
    [-3.66, -0.46], [-3.1, -0.33], [-2.58, -0.44], [-2.04, -0.6],
    [-1.49, -0.12],
  ];
  // Ergonomic thumbhole rather than a rectangular slot.
  const thumb = new THREE.Path();
  thumb.moveTo(-2.73, 0.3);
  thumb.quadraticCurveTo(-2.64, 0.38, -2.45, 0.37);
  thumb.lineTo(-2.16, 0.32);
  thumb.quadraticCurveTo(-2.04, 0.25, -2.07, 0.08);
  thumb.quadraticCurveTo(-2.1, -0.09, -2.28, -0.14);
  thumb.lineTo(-2.64, -0.16);
  thumb.quadraticCurveTo(-2.82, -0.14, -2.82, 0.06);
  thumb.quadraticCurveTo(-2.82, 0.23, -2.73, 0.3);
  const slingSlot = roundedRectPath(-4.62, -0.31, 0.3, 0.11, 0.05);
  const side = extrudedProfile(profile, 0.36, 0.012, M.stockPolymer, [thumb, slingSlot]);
  stock.add(side);
  box(stock, 1.9, 0.12, 0.3, M.aluminum, [-3.45, 0.32, 0]);
  box(stock, 0.34, 0.46, 0.33, M.aluminum, [-1.87, 0.02, 0]);
  box(stock, 1.8, 0.06, 0.28, M.steelDark, [-3.76, -0.26, 0]);
  // Pistol grip with a palm swell, steel ferrule and checkered side panels.
  const grip = new THREE.Group();
  grip.position.set(-2.05, -0.59, 0);
  grip.rotation.z = -0.1;
  stock.add(grip);
  rbox(grip, 0.34, 0.56, 0.34, 0.08, M.polymerGrip, [0, 0, 0]);
  rbox(grip, 0.4, 0.1, 0.37, 0.03, M.aluminum, [0, 0.23, 0]);
  rbox(grip, 0.37, 0.07, 0.36, 0.025, M.steelDark, [0, -0.3, 0]);
  for (const z of [-0.177, 0.177]) {
    rbox(grip, 0.25, 0.31, 0.018, 0.045, M.checkered, [0, -0.01, z]);
  }
  for (let i = 0; i < 4; i++) box(stock, 0.25, 0.018, 0.36, M.polymer, [-2.05, -0.43 - i * 0.075, 0]);
  box(stock, 0.18, 0.2, 0.38, M.rubber, [-1.64, 0.47, 0]);
  // Narrow AI chevron panels and an etched maker's mark; no oversized black
  // plastic slabs on the side of the stock.
  for (const z of [-0.19, 0.19]) {
    box(stock, 1.4, 0.028, 0.021, M.steelDark, [-3.8, 0.17, z]);
    box(stock, 0.028, 0.28, 0.021, M.steelDark, [-3.15, 0.03, z]);
    qdCup(stock, M, -4.75, -0.07, z * 1.04, { radius: 0.055 });
  }
  const logo = etchedDecal(
    makeGunMarkTexture('A.I.', 'ACCURACY INTERNATIONAL', 'AW .338 LM'),
    { opacity: 0.22, color: 0xaebba8 },
  );
  addMesh(stock, new THREE.PlaneGeometry(0.56, 0.135), logo, [-3.94, 0.12, 0.196]);
  // Sling loop and quick-detach cup.
  torus(stock, 0.1, 0.022, 5, 14, M.steelDark, [-2.78, -0.44, 0.2], [Math.PI / 2, 0, 0]);

  // Cheek riser with visible guide posts, checkered top and thumbwheel.
  const cheek = new THREE.Group();
  stock.add(cheek);
  rbox(cheek, 1.12, 0.15, 0.38, 0.045, M.polymer, [-3.84, 0.7, 0]);
  rbox(cheek, 0.94, 0.022, 0.32, 0.012, M.checkered, [-3.84, 0.785, 0]);
  for (const x of [-4.22, -3.48]) cylinder(cheek, 0.025, 0.025, 0.2, 8, M.steelBright, [x, 0.6, 0]);
  for (let i = 0; i < 5; i++) box(cheek, 0.026, 0.014, 0.22, M.steelDark, [-4.2 + i * 0.19, 0.785, 0]);
  cylinder(cheek, 0.055, 0.055, 0.085, 12, M.steelBright, [-3.11, 0.6, 0.2], [0, 0, Math.PI / 2]);

  // Butt assembly: alloy spacer stack under a broad rubber recoil pad.
  const butt = new THREE.Group();
  stock.add(butt);
  rbox(butt, 0.15, 0.9, 0.52, 0.055, M.rubber, [-5.16, -0.03, 0]);
  box(butt, 0.08, 0.68, 0.4, M.aluminum, [-5.03, 0.0, 0]);
  for (let i = 0; i < 5; i++) box(butt, 0.022, 0.6, 0.41, i % 2 ? M.polymer : M.steelDark, [-5.09 + i * 0.022, 0.0, 0]);
  for (let i = 0; i < 3; i++) box(butt, 0.02, 0.04, 0.4, M.steelBright, [-5.23, -0.26 + i * 0.22, 0]);
  for (let i = 0; i < 6; i++) box(butt, 0.025, 0.025, 0.4, M.steelDark, [-5.245, -0.32 + i * 0.13, 0]);
  for (const [y, z] of [[0.27, 0.15], [0.27, -0.15], [-0.27, 0.15], [-0.27, -0.15]]) {
    screw(butt, -5.04, y, z, M, 0.024, 0.014, 'x');
  }
  cylinder(butt, 0.055, 0.055, 0.09, 12, M.steel, [-5.0, -0.32, 0.18], [0, 0, Math.PI / 2]);
  box(butt, 0.055, 0.12, 0.28, M.steelDark, [-4.99, -0.38, 0]);

  // Monopod, sling loop and flush cup.
  const monopod = new THREE.Group();
  monopod.position.set(-4.3, -0.55, 0);
  stock.add(monopod);
  cylinder(monopod, 0.05, 0.055, 0.22, 10, M.aluminum, [0, -0.11, 0]);
  cylinder(monopod, 0.065, 0.065, 0.05, 12, M.steel, [0, -0.2, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(monopod, 0.012, 0.035, 0.018, M.steelDark, [Math.cos(a) * 0.057, -0.2, Math.sin(a) * 0.057]);
  }
  const monoExt = new THREE.Group();
  monopod.add(monoExt);
  cylinder(monoExt, 0.028, 0.038, 0.34, 8, M.steelBright, [0, -0.31, 0]);
  for (let i = 0; i < 4; i++) cylinder(monoExt, 0.012, 0.012, 0.01, 8, M.steelDark, [0, -0.34 - i * 0.055, 0.032], [Math.PI / 2, 0, 0]);
  addMesh(monoExt, new THREE.CylinderGeometry(0.08, 0.095, 0.08, 12), M.rubber, [0, -0.5, 0]);
  addMesh(monoExt, new THREE.ConeGeometry(0.024, 0.11, 10), M.steel, [0, -0.58, 0], [0, 0, Math.PI]);
  torus(stock, 0.085, 0.02, 5, 12, M.steelDark, [-4.7, -0.38, 0.18], [Math.PI / 2, 0, 0]);

  function update(t, dt, a, age) {
    const adjust = a * smoothstep(0.18, 0.9, age);
    cheek.position.y = 0.075 * adjust;
    cheek.position.x = 0.04 * adjust;
    butt.scale.x = 1 - 0.045 * adjust * (0.8 + 0.2 * Math.sin(age * 4.1));
    monoExt.position.y = -0.14 * adjust;
    monopod.rotation.z = -0.035 * adjust;
    return { step: stepAt(age, 0.5, 1.25) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  match trigger                                                              */
/* -------------------------------------------------------------------------- */

function buildAWMTrigger(M) {
  const group = new THREE.Group();
  const housing = new THREE.Group();
  group.add(housing);

  rbox(housing, 0.72, 0.22, 0.48, 0.04, M.steelDark, [-0.92, -0.5, 0]);
  tubeFromPoints(housing, [
    [-1.28, -0.56, 0], [-1.28, -0.91, 0], [-0.55, -0.95, 0], [-0.47, -0.62, 0],
  ], 0.033, M.steel, 20);
  // Trigger blade.
  const trigger = new THREE.Group();
  trigger.position.set(-0.88, -0.62, 0);
  housing.add(trigger);
  box(trigger, 0.055, 0.26, 0.09, M.steelBright, [0.02, -0.12, 0]);
  box(trigger, 0.045, 0.06, 0.1, M.steel, [0.02, -0.25, 0]);
  // Sear / firing mechanism.
  const sear = new THREE.Group();
  sear.position.set(-1.1, -0.48, 0);
  housing.add(sear);
  box(sear, 0.36, 0.065, 0.16, M.steelBright, [0.12, 0, 0]);
  cylinder(sear, 0.045, 0.045, 0.18, 10, M.steel, [0, 0, 0], [0, 0, Math.PI / 2]);
  const pin = cylinder(housing, 0.022, 0.022, 0.22, 8, M.steelBright, [-0.7, -0.48, 0], [0, 0, Math.PI / 2]);
  // Two-stage adjustment screws and safety.
  for (const x of [-0.72, -1.18]) {
    cylinder(housing, 0.032, 0.032, 0.08, 10, M.steelBright, [x, -0.6, 0.21], [Math.PI / 2, 0, 0]);
  }
  const safety = new THREE.Group();
  safety.position.set(-1.32, -0.44, 0.24);
  housing.add(safety);
  box(safety, 0.28, 0.07, 0.05, M.steelBright, [0.1, 0, 0]);
  cylinder(safety, 0.055, 0.055, 0.07, 12, M.steelDark, [0, 0, 0], [Math.PI / 2, 0, 0]);

  function update(t, dt, a, age) {
    const pull = smoothstep(0.15, 0.75, age) * (1 - smoothstep(1.9, 2.15, age));
    const breakShot = smoothstep(0.7, 0.92, age) * (1 - smoothstep(1.55, 1.8, age));
    trigger.rotation.z = -0.34 * pull * a;
    sear.rotation.z = 0.42 * breakShot * a;
    pin.position.x = -0.7 + 0.09 * breakShot * a;
    safety.rotation.z = 0.45 * a * smoothstep(0.05, 0.5, age);
    housing.position.y = -0.015 * breakShot * a;
    return { step: stepAt(age, 0.55, 1.25) };
  }

  return { group, update };
}

/* -------------------------------------------------------------------------- */
/*  definition + kit                                                           */
/* -------------------------------------------------------------------------- */

export const AWM_SPEC = {
  id: 'awm',
  index: 4,
  selectCode: 'AWM',
  selectName: '精密',
  brandLead: 'ACCURACY INTL',
  brandModel: 'AWM',
  subtitle: '.338 LM 精密狙击系统 · 全长 1,270 mm',
  oal: 1270,
  oalText: '1,270 mm',
  title: 'ACCURACY INTERNATIONAL AWM — .338 LM 精密狙击系统 · 交互拆解档案',
  ariaLabel: '可交互的 AWM 精密狙击步枪三维模型',
  accent: '#9bd5b2',
  accentRGB: '155, 213, 178',
  fit: 1,
  rootY: 0.02,
  focusY: 0.08,
  rootTilt: -0.012,
  initialYaw: 0.09,
  autoSpeed: 0.035,
  partOrder: ['barrel', 'brake', 'optic', 'bolt', 'magazine', 'bipod', 'stock', 'trigger'],
  parts: {
    barrel: {
      id: 'barrel', num: '01', ref: 'AWM–01', name: '精密枪管', en: 'MATCH-GRADE BARREL',
      accent: '#a6e5c8', accentRGB: '166, 229, 200',
      desc: '.338 LM 冷锻自由浮动枪管',
      stats: [
        { label: '口径', value: '.338 LM', width: '78%' },
        { label: '枪管长度', value: '686 mm', width: '68%' },
      ],
      steps: ['自由浮动校准', '枪管谐波匹配', '热稳定检查'],
      explode: [0.34, 1.82, 0.58], anchor: [3.3, 0.17, 0],
    },
    brake: {
      id: 'brake', num: '02', ref: 'AWM–02', name: '战术制退器', en: 'TACTICAL BRAKE',
      accent: '#e2b77c', accentRGB: '226, 183, 124',
      desc: '低签名多腔制退组件',
      stats: [
        { label: '制退效率', value: '62 %', width: '62%' },
        { label: '螺纹', value: '5/8 × 24', width: '44%' },
      ],
      steps: ['螺纹锁紧', '侧向泄压', '枪口稳定'],
      explode: [1.9, 2.55, 0.66], anchor: [5.55, 0.17, 0],
    },
    optic: {
      id: 'optic', num: '03', ref: 'AWM–03', name: '高倍瞄准镜', en: '5–25×56 PM II',
      accent: '#7dd8ff', accentRGB: '125, 216, 255',
      desc: '首焦面照明分划瞄准镜',
      stats: [
        { label: '倍率', value: '5–25 ×', width: '86%' },
        { label: '物镜', value: '56 mm', width: '68%' },
      ],
      steps: ['视差归零', '弹道补偿', '照明分划'],
      explode: [-0.18, 2.4, 0.18], anchor: [-0.18, 1.23, 0],
    },
    bolt: {
      id: 'bolt', num: '04', ref: 'AWM–04', name: '60° 枪机', en: '60° ROTARY BOLT',
      accent: '#a9c9ff', accentRGB: '169, 201, 255',
      desc: '六凸笋短行程回转枪机',
      stats: [
        { label: '开锁角', value: '60°', width: '52%' },
        { label: '闭锁凸笋', value: '6', width: '36%' },
      ],
      steps: ['提把开锁', '抽壳与抛壳', '六凸笋闭锁'],
      explode: [0.08, 1.14, 1.78], anchor: [-0.24, 0.18, 0.36],
    },
    magazine: {
      id: 'magazine', num: '05', ref: 'AWM–05', name: '五发弹匣', en: '5-RND MAGAZINE',
      accent: '#e4c77b', accentRGB: '228, 199, 123',
      desc: '.338 LM 精密供弹弹匣',
      stats: [
        { label: '容弹量', value: '5 发', width: '40%' },
        { label: '弹种', value: '.338 LM', width: '74%' },
      ],
      steps: ['弹匣卡榫', '托弹板升弹', '供弹就位'],
      explode: [0.2, -2.1, 0.65], anchor: [0.18, -0.82, 0],
    },
    bipod: {
      id: 'bipod', num: '06', ref: 'AWM–06', name: '战术两脚架', en: 'ATLAS BIPOD',
      accent: '#b0c4c8', accentRGB: '176, 196, 200',
      desc: '碳纤维可调战术两脚架',
      stats: [
        { label: '展开高度', value: '190–270 mm', width: '78%' },
        { label: '腿部偏转', value: '± 45°', width: '54%' },
      ],
      steps: ['支腿解锁', '多角度展开', '高度锁定'],
      explode: [1.24, -2.04, 1.08], anchor: [2.22, -0.9, 0],
    },
    stock: {
      id: 'stock', num: '07', ref: 'AWM–07', name: '可调枪托', en: 'ADJUSTABLE STOCK',
      accent: '#b5d69a', accentRGB: '181, 214, 154',
      desc: '橄榄绿复合材料精密枪托',
      stats: [
        { label: '贴腮调节', value: '0–28 mm', width: '62%' },
        { label: '托底调节', value: '0–20 mm', width: '46%' },
      ],
      steps: ['贴腮板释放', '托底间距调整', '两脚架展开'],
      explode: [-1.44, 1.34, 0.42], anchor: [-3.72, 0.22, 0],
    },
    trigger: {
      id: 'trigger', num: '08', ref: 'AWM–08', name: '竞赛扳机', en: 'MATCH TRIGGER',
      accent: '#ff9b78', accentRGB: '255, 155, 120',
      desc: '两道火可调竞赛扳机组',
      stats: [
        { label: '扳机力', value: '1.5 kg', width: '42%' },
        { label: '行程', value: '两道火', width: '58%' },
      ],
      steps: ['解除保险', '一道火预压', '阻铁释放'],
      explode: [-0.42, -1.86, 0.96], anchor: [-0.88, -0.64, 0],
    },
  },
  sockets: {
    barrel: [1.28, 0.17, 0],
    brake: [5.15, 0.17, 0],
    optic: [-0.18, 0.68, 0],
    bolt: [-0.22, 0.18, 0.3],
    magazine: [0.18, -0.35, 0],
    bipod: [2.22, -0.4, 0],
    stock: [-1.5, 0.2, 0],
    trigger: [-0.9, -0.4, 0],
  },
  brackets: {
    barrel: { center: [3.0, 0.17, 0], half: [2.0, 0.3, 0.32] },
    brake: { center: [5.55, 0.18, 0], half: [0.52, 0.24, 0.25] },
    optic: { center: [-0.25, 1.22, 0], half: [1.32, 0.42, 0.36] },
    bolt: { center: [-0.08, 0.24, 0.3], half: [0.76, 0.38, 0.62] },
    magazine: { center: [0.18, -0.82, 0], half: [0.45, 0.58, 0.34] },
    bipod: { center: [2.22, -0.8, 0], half: [0.44, 0.66, 0.56] },
    stock: { center: [-3.35, 0.12, 0], half: [1.72, 0.64, 0.34] },
    trigger: { center: [-0.9, -0.64, 0], half: [0.54, 0.3, 0.3] },
  },
  callouts: {
    barrel: { dx: 40, dy: -90 },
    brake: { dx: 52, dy: 72 },
    optic: { dx: 40, dy: -84 },
    bolt: { dx: 58, dy: 60 },
    magazine: { dx: -122, dy: 90 },
    bipod: { dx: -60, dy: 112 },
    stock: { dx: -166, dy: -38 },
    trigger: { dx: -70, dy: 104 },
  },
};

export function createAWMKit() {
  const M = createGunMaterials('awm');
  return {
    chassis: buildAWMChassis(M),
    parts: {
      barrel: buildAWMBblBarrel(M),
      brake: buildAWMBrake(M),
      optic: buildAWMOptic(M),
      bolt: buildAWMBolt(M),
      magazine: buildAWMMagazine(M),
      bipod: buildAWMBipod(M),
      stock: buildAWMStock(M),
      trigger: buildAWMTrigger(M),
    },
  };
}
