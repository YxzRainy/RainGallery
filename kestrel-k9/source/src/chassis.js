import * as THREE from 'three';
import {
  addMesh, box, rbox, cylinder, torus, tubeFromPoints, extrudedProfile,
  roundedRectPath, createChassisPalette, makeDecalTexture,
} from './builders.js';

export function buildChassis() {
  const group = new THREE.Group();
  group.name = 'chassis';
  const M = createChassisPalette();

  /* ---------------- receiver side plates ---------------- */

  const profile = [
    [-2.0, 0.14], [-1.72, 0.48], [-1.04, 0.6], [0.34, 0.6], [1.16, 0.46],
    [1.55, 0.1], [1.45, -0.32], [0.72, -0.52], [-0.36, -0.58],
    [-1.34, -0.46], [-1.9, -0.12],
  ];
  const hole = roundedRectPath(-0.7, -0.3, 1.48, 0.62, 0.1);
  const holeSmall = roundedRectPath(-1.64, -0.2, 0.34, 0.34, 0.08);
  const plate = extrudedProfile(profile, 0.07, 0.018, M.metal, [hole, holeSmall]);
  plate.position.z = 0.44;
  group.add(plate);
  const plateR = plate.clone();
  plateR.position.z = -0.44;
  group.add(plateR);

  // Secondary facets break up the broad slab and catch the softbox.
  for(const side of [-1, 1]) {
    const facet=extrudedProfile([[-1.69,.25],[-1.54,.419],[-1.01,.55],[.26,.55],[.96,.417],
      [.75,.33],[-.62,.348],[-.75,.22],[-1.54,.18]], .048,.014,M.metalMid);
    facet.position.z=.503*side;
    group.add(facet);
    for(let i=0;i<6;i++) {
      rbox(group,.046,.141,.014,.006,M.dark,[-1.39+.1*i,.336,.548*side],[0,0,-.42]);
    }
    const cheek=extrudedProfile([[.85,.28],[1.06,.36],[1.444,.08],[1.34,-.28],
      [1.03,-.36],[.87,-.28]],.052,.016,M.metalMid);
    cheek.position.z=.5*side;
    group.add(cheek);
    for(const [x,y] of [[1.17,.105],[1.09,-.19],[-.15,.451]]) {
      cylinder(group,.049,.049,.026,20,M.dark,[x,y,.546*side],[Math.PI/2,0,0]);
      cylinder(group,.023,.023,.029,6,M.metalMid,[x,y,.55*side],[Math.PI/2,0,0]);
    }
  }

  // plate edges / inner trim
  box(group, 2.65, 0.02, 0.012, M.accentSoft, [-0.36, -0.405, 0.478]);
  box(group, 2.65, 0.02, 0.012, M.accentSoft, [-0.36, -0.405, -0.478]);
  box(group, 2.3, 0.012, 0.014, M.accent, [-0.4, 0.575, 0.478]);
  box(group, 2.3, 0.012, 0.014, M.accent, [-0.4, 0.575, -0.478]);

  // ejection port / side greebles
  box(group, 0.7, 0.26, 0.025, M.dark, [-0.2, 0.26, 0.483]);
  box(group, 0.58, 0.02, 0.014, M.metalLight, [-0.2, 0.35, 0.499]);
  box(group, 0.5, 0.1, 0.02, M.dark, [0.72, -0.16, 0.485]);
  box(group, 0.24, 0.06, 0.016, M.accent, [0.74, -0.16, 0.5]);

  // bolts
  for (const side of [1, -1]) {
    for (const [x, y] of [[-1.72, 0.27], [1.2, 0.28], [-1.7, -0.28], [1.05, -0.26], [0.1, -0.5]]) {
      cylinder(group, 0.042, 0.042, 0.02, 10, M.metalLight, [x, y, side * 0.492], [Math.PI / 2, 0, 0]);
      cylinder(group, 0.018, 0.018, 0.024, 8, M.dark, [x, y, side * 0.5], [Math.PI / 2, 0, 0]);
    }
  }

  // decals
  const decalMat = new THREE.MeshBasicMaterial({
    map: makeDecalTexture(0), transparent: true, opacity: 0.72,
    depthWrite: false, toneMapped: false, color: 0xc7ecf7,
  });
  addMesh(group, new THREE.PlaneGeometry(1.0, 0.25), decalMat, [-1.18, 0.08, 0.495]);
  const decalL = addMesh(group, new THREE.PlaneGeometry(1.0, 0.25), decalMat, [-1.18, 0.08, -0.495], [0, Math.PI, 0]);
  const warnMat = new THREE.MeshBasicMaterial({
    map: makeDecalTexture(1), transparent: true, opacity: 0.6,
    depthWrite: false, toneMapped: false, color: 0xc7ecf7,
  });
  addMesh(group, new THREE.PlaneGeometry(0.66, 0.165), warnMat, [0.72, 0.02, 0.496]);

  // exposed internal frame ribs
  for (const side of [1, -1]) {
    box(group, 0.08, 0.7, 0.06, M.metalMid, [0.9, -0.05, side * 0.35]);
    box(group, 0.06, 0.5, 0.06, M.dark, [-1.44, 0.1, side * 0.35]);
  }

  /* ---------------- top spine / rail ---------------- */

  rbox(group, 3.42, 0.22, 0.62, 0.05, M.metal, [-0.22, 0.68, 0]);
  rbox(group, 3.06, 0.07, 0.52, 0.025, M.metalMid, [-0.2, 0.815, 0]);
  box(group, 3.18, 0.045, 0.3, M.dark, [-0.2, 0.86, 0]);
  const teeth = 14;
  for (let i = 0; i < teeth; i++) {
    const x = -1.68 + i * 0.228;
    box(group, 0.115, 0.065, 0.335, M.metalLight, [x, 0.895, 0]);
  }
  box(group, 0.12, 0.11, 0.35, M.accentMetal || M.accent, [-1.84, 0.86, 0]);
  box(group, 3.0, 0.015, 0.012, M.accentSoft, [-0.2, 0.655, 0.318]);

  // charging handle
  rbox(group, 0.34, 0.1, 0.2, 0.03, M.metalLight, [-1.32, 0.53, 0.38], [0, 0, 0.12]);
  box(group, 0.09, 0.2, 0.06, M.dark, [-1.48, 0.42, 0.42], [0, 0, 0.12]);

  /* ---------------- lower receiver / keel ---------------- */

  rbox(group, 2.35, 0.28, 0.56, 0.05, M.dark, [-0.42, -0.6, 0]);
  box(group, 1.5, 0.055, 0.6, M.metalMid, [-0.34, -0.755, 0]);
  for (let i = 0; i < 4; i++) {
    box(group, 0.16, 0.02, 0.3, M.metal, [-0.95 + i * 0.28, -0.79, 0]);
  }
  box(group, 0.95, 0.025, 0.012, M.accentSoft, [-0.15, -0.52, 0.285]);
  box(group, 0.95, 0.025, 0.012, M.accentSoft, [-0.15, -0.52, -0.285]);

  // side heat vents near receiver front
  for (const side of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      box(group, 0.3, 0.028, 0.02, M.dark, [0.95 + i * 0.38, 0.06, side * 0.46], [0, 0, -0.08]);
      box(group, 0.26, 0.008, 0.022, M.accentSoft, [0.95 + i * 0.38, 0.078, side * 0.468], [0, 0, -0.08]);
    }
  }

  /* ---------------- front shroud / barrel ---------------- */

  // collars
  for (const x of [1.86, 2.86, 3.84]) {
    addMesh(
      group,
      new THREE.CylinderGeometry(0.475, 0.475, 0.08, 8, 1, true),
      M.metalMid,
      [x, 0.08, 0],
      [0, 0, Math.PI / 2],
    );
    torus(group, 0.405, 0.011, 4, 40, M.accentSoft, [x, 0.08, 0], [0, Math.PI / 2, 0]);
    torus(group, 0.44, 0.017, 5, 8, M.metalLight, [x + 0.025, 0.08, 0], [0, Math.PI / 2, 0]);
  }

  // longitudinal frame struts
  const angles = [0, 60, 120, 180, 240, 300].map((d) => (d * Math.PI) / 180);
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const y = 0.08 + Math.cos(a) * 0.4;
    const z = Math.sin(a) * 0.4;
    box(group, 2.2, 0.055, 0.055, i === 0 ? M.metalLight : M.metal, [2.85, y, z], [a, 0, 0]);
    if (i === 2 || i === 4) {
      box(group, 1.9, 0.012, 0.012, M.accentSoft, [2.85, y + 0.03, z], [a, 0, 0]);
    }
  }

  // inner barrel
  cylinder(group, 0.17, 0.17, 3.75, 16, M.dark, [3.25, 0.09, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.225, 0.225, 0.92, 12, M.metal, [4.62, 0.09, 0], [0, 0, Math.PI / 2]);
  torus(group, 0.19, 0.018, 6, 28, M.accentSoft, [4.24, 0.09, 0], [0, Math.PI / 2, 0]);

  // lower handguard
  rbox(group, 2.2, 0.15, 0.52, 0.04, M.metal, [2.92, -0.35, 0]);
  box(group, 0.32, 0.085, 0.56, M.dark, [1.9, -0.35, 0]);
  box(group, 0.32, 0.085, 0.56, M.dark, [3.94, -0.35, 0]);
  for (const side of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      box(group, 0.28, 0.026, 0.018, M.dark, [2.3 + i * 0.42, -0.32, side * 0.266], [0, 0, -0.05]);
      box(group, 0.23, 0.007, 0.018, M.accentSoft, [2.3 + i * 0.42, -0.305, side * 0.272], [0, 0, -0.05]);
    }
  }
  // underbarrel sensor pod
  cylinder(group, 0.085, 0.085, 0.85, 10, M.metalMid, [3.28, -0.49, 0.22], [0, 0, Math.PI / 2]);
  cylinder(group, 0.055, 0.075, 0.12, 10, M.accent, [3.74, -0.49, 0.22], [0, 0, Math.PI / 2]);

  // top spine accents and registration marks
  box(group, 0.24, 0.09, 0.38, M.metalMid, [1.55, 0.58, 0]);
  box(group, 0.2, 0.05, 0.4, M.accentMetal || M.accent, [1.55, 0.66, 0]);
  box(group, 0.7, 0.02, 0.012, M.accentSoft, [0.55, 0.56, 0.318]);

  /* ---------------- stock ---------------- */

  rbox(group, 2.7, 0.15, 0.28, 0.045, M.metal, [-3.18, 0.45, 0]);
  rbox(group, 1.18, 0.16, 0.38, 0.05, M.rubber, [-2.7, 0.58, 0]);
  rbox(group, 2.6, 0.12, 0.22, 0.04, M.metalMid, [-3.06, -0.42, 0], [0, 0, 0.055]);
  box(group, 1.08, 0.1, 0.16, M.dark, [-3.24, -0.02, 0], [0, 0, 0.86]);
  box(group, 0.1, 0.9, 0.2, M.metalMid, [-4.27, 0.31, 0]);
  box(group, 0.32, 0.34, 0.28, M.dark, [-1.95, 0.36, 0]);
  box(group, 0.06, 0.025, 0.3, M.accentSoft, [-3.3, 0.517, 0]);
  box(group, 0.06, 0.018, 0.24, M.accentSoft, [-3.15, -0.475, 0]);

  // stock geometry braces
  box(group, 0.1, 0.66, 0.16, M.metalMid, [-2.05, 0.19, 0.12]);
  box(group, 0.1, 0.66, 0.16, M.metalMid, [-2.05, 0.19, -0.12]);
  cylinder(group, 0.05, 0.05, 0.2, 10, M.dark, [-1.98, 0.06, 0.18], [0, 0, Math.PI / 2]);

  // small serial plate
  const serialMat = new THREE.MeshBasicMaterial({
    map: makeDecalTexture(1), transparent: true, opacity: 0.55,
    depthWrite: false, toneMapped: false, color: 0xaad7e7,
  });
  addMesh(group, new THREE.PlaneGeometry(0.6, 0.15), serialMat, [-3.6, 0.46, 0.143]);
  addMesh(group, new THREE.PlaneGeometry(0.6, 0.15), serialMat, [-3.6, 0.46, -0.143], [0, Math.PI, 0]);

  /* ---------------- grip / trigger ---------------- */

  const grip = new THREE.Group();
  grip.position.set(-1.06, -0.48, 0);
  grip.rotation.z = -0.31;
  group.add(grip);

  rbox(grip, 0.42, 0.94, 0.44, 0.075, M.rubber, [0, -0.46, 0]);
  rbox(grip, 0.36, 0.56, 0.46, 0.06, M.dark, [0, -0.38, 0]);
  rbox(grip, 0.46, 0.08, 0.46, 0.03, M.metalMid, [0, -0.92, 0]);
  rbox(grip, 0.36, 0.1, 0.4, 0.03, M.metal, [0, 0.03, 0]);
  for (let i = 0; i < 4; i++) {
    box(grip, 0.035, 0.035, 0.38, M.dark, [0.2, -0.22 - i * 0.16, 0], [0, 0, -0.04]);
  }
  box(grip, 0.02, 0.5, 0.02, M.accentSoft, [-0.205, -0.44, 0.205]);

  tubeFromPoints(group, [
    [-0.56, -0.55, 0], [-0.73, -0.8, 0], [-0.52, -1.02, 0],
    [-0.18, -1.03, 0], [0.03, -0.82, 0], [0.02, -0.62, 0],
  ], 0.028, M.metalMid, 32);
  box(group, 0.05, 0.22, 0.07, M.accentMetal || M.accent, [-0.29, -0.78, 0], [0, 0, 0.22]);
  box(group, 0.2, 0.05, 0.18, M.dark, [-0.29, -0.61, 0]);

  // cable harness along right receiver
  tubeFromPoints(group, [
    [0.2, 0.43, 0.45], [0.55, 0.4, 0.58], [0.42, 0.08, 0.61],
    [-0.15, 0.03, 0.57], [-0.65, -0.13, 0.54], [-1.3, -0.24, 0.47],
  ], 0.022, M.rubber, 36);
  tubeFromPoints(group, [
    [0.1, 0.36, -0.46], [0.38, 0.18, -0.58], [0.1, -0.12, -0.58],
    [-0.55, -0.2, -0.53],
  ], 0.017, M.rubber, 26);

  // subtle interior rails for depth
  box(group, 1.6, 0.05, 0.1, M.metalMid, [0.12, -0.35, 0.2]);
  box(group, 1.6, 0.05, 0.1, M.metalMid, [0.12, -0.35, -0.2]);

  return group;
}
