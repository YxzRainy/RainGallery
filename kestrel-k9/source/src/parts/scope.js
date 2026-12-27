import * as THREE from 'three';
import {
  TAU, addMesh, box, rbox, cylinder, torus, createPalette, makeGlowSprite,
  makeHoloTextTexture, circleLine, dashedCircleGeometry, lineFromPoints,
} from '../builders.js';

function segmentLine(coords, material, z = 0) {
  const positions = [];
  for (const [x1, y1, x2, y2] of coords) {
    positions.push(x1, y1, z, x2, y2, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const line = new THREE.LineSegments(geo, material);
  line.userData.noPick = true;
  return line;
}

function arcLine(radius, start, length, material, segments = 28) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = start + (i / segments) * length;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius, 0]);
  }
  return lineFromPoints(pts, material, false);
}

export function buildScope() {
  const group = new THREE.Group();
  const M = createPalette('#89b5b7');
  const accent = new THREE.Color('#89b5b7');
  M.accentGlow.color.copy(accent).multiplyScalar(0.82);
  M.accentSoft.color.copy(accent).multiplyScalar(0.5);

  // mounts
  for (const x of [-0.28, 0.62]) {
    box(group, 0.2, 0.34, 0.34, M.metalMid, [x, 1.02, 0]);
    torus(group, 0.22, 0.035, 6, 24, M.metalLight, [x, 1.31, 0], [0, Math.PI / 2, 0]);
    box(group, 0.15, 0.08, 0.4, M.dark, [x, 0.845, 0]);
    box(group, 0.02, 0.1, 0.02, M.accentSoft, [x + 0.09, 1.16, 0.19]);
  }

  // main housing
  rbox(group, 1.48, 0.48, 0.5, 0.115, M.metal, [0.12, 1.31, 0]);
  rbox(group, 1.1, 0.18, 0.36, 0.04, M.metalMid, [0.06, 1.55, 0]);
  box(group, 0.9, 0.04, 0.3, M.dark, [0.06, 1.645, 0]);
  box(group, 0.56, 0.035, 0.014, M.accentSoft, [0.02, 1.5, 0.255]);
  box(group, 0.4, 0.025, 0.015, M.metalMid, [0.1, 1.31, 0.26]);

  // objective housing and lens
  cylinder(group, 0.29, 0.27, 0.36, 14, M.metalMid, [1.02, 1.31, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.31, 0.31, 0.055, 14, M.metal, [1.2, 1.31, 0], [0, 0, Math.PI / 2]);
  torus(group, 0.275, 0.018, 8, 64, M.metalLight, [1.24, 1.31, 0], [0, Math.PI / 2, 0]);

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x172e42, metalness: .46, roughness: .13, clearcoat:1,
    clearcoatRoughness:.08, iridescence:.65, iridescenceIOR:1.4
  });
  for (const x of [.88,.925,.97,1.128,1.163]) {
    torus(group,.288,.009,6,56,M.dark,[x,1.31,0],[0,Math.PI/2,0]);
  }
  torus(group,.107,.009,6,40,M.copper,[.12,1.31,.4]);
  cylinder(group,.05,.05,.014,6,M.dark,[.12,1.31,.403],[Math.PI/2,0,0]);
  addMesh(group, new THREE.CircleGeometry(0.245, 64), lensMat, [1.255, 1.31, 0], [0, Math.PI / 2, 0]);
  const lensSprite = makeGlowSprite(0x8affd4, 0.62, 0.08);
  lensSprite.position.set(1.32, 1.31, 0);
  group.add(lensSprite);

  // rear eyepiece
  cylinder(group, 0.24, 0.22, 0.3, 14, M.metalMid, [-0.68, 1.31, 0], [0, 0, Math.PI / 2]);
  torus(group, 0.205, 0.016, 5, 30, M.accentSoft, [-0.84, 1.31, 0], [0, Math.PI / 2, 0]);
  addMesh(
    group,
    new THREE.CircleGeometry(0.18, 28),
    new THREE.MeshBasicMaterial({ color: 0x07151a, transparent: true, opacity: 0.9, toneMapped: false }),
    [-0.845, 1.31, 0], [0, -Math.PI / 2, 0],
  );

  // turrets
  cylinder(group, 0.115, 0.115, 0.17, 12, M.metal, [0.12, 1.7, 0]);
  cylinder(group, 0.09, 0.09, 0.075, 12, M.accentMetal, [0.12, 1.825, 0]);
  cylinder(group, 0.1, 0.1, 0.15, 12, M.metalMid, [0.12, 1.31, 0.31], [Math.PI / 2, 0, 0]);
  cylinder(group, 0.12, 0.12, 0.02, 36, M.metal, [0.12, 1.31, 0.39], [Math.PI / 2, 0, 0]);

  // rangefinder / side module
  rbox(group, 0.46, 0.2, 0.12, 0.025, M.dark, [-0.2, 1.22, 0.3]);
  box(group, 0.22, 0.055, 0.02, M.accentSoft, [-0.2, 1.24, 0.365]);
  cylinder(group, 0.028, 0.028, 0.05, 10, M.accentGlow, [0.02, 1.2, 0.37], [Math.PI / 2, 0, 0]);

  // small status display
  const displayMat = new THREE.MeshBasicMaterial({
    map: makeHoloTextTexture(), transparent: true, opacity: 0.42,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0x6fd8b8,
  });
  addMesh(group, new THREE.PlaneGeometry(0.5, 0.125), displayMat, [-0.53, 1.555, 0.252], [0, 0.08, 0]);

  // antenna / accent blade
  box(group, 0.035, 0.24, 0.04, M.metalLight, [0.72, 1.69, -0.13], [0, 0, -0.16]);
  box(group, 0.012, 0.08, 0.012, M.accentGlow, [0.74, 1.8, -0.13], [0, 0, -0.16]);

  /* ---------------------------------------------------------------------- */
  /*  holographic reticle                                                    */
  /* ---------------------------------------------------------------------- */

  const holo = new THREE.Group();
  holo.position.set(2.45, 1.31, 0);
  holo.rotation.y = Math.PI / 2;
  holo.traverse((obj) => { obj.userData.noPick = true; });
  group.add(holo);

  const holoMats = [];
  const makeHoloMat = (opacity = 1) => {
    const mat = new THREE.LineBasicMaterial({
      color: accent.clone().multiplyScalar(0.9),
      transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    mat.userData.baseOpacity = opacity;
    holoMats.push(mat);
    return mat;
  };

  const outerRing = circleLine(0.62, 96, makeHoloMat(0.72));
  holo.add(outerRing);
  const secondRing = dashedCircleGeometry(0.44, 28, makeHoloMat(0.45), 0);
  holo.add(secondRing);

  // tick marks
  const tickCoords = [];
  for (let i = 0; i < 48; i++) {
    if (i % 4 === 0) continue;
    const a = (i / 48) * TAU;
    const r0 = 0.62;
    const r1 = i % 2 === 0 ? 0.665 : 0.645;
    tickCoords.push([Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1]);
  }
  holo.add(segmentLine(tickCoords, makeHoloMat(0.55)));

  // crosshair
  holo.add(segmentLine([
    [-0.56, 0, -0.12, 0], [0.12, 0, 0.56, 0],
    [0, -0.56, 0, -0.12], [0, 0.12, 0, 0.56],
    [-0.08, -0.03, 0.08, -0.03], [-0.08, 0.03, 0.08, 0.03],
  ], makeHoloMat(0.75)));

  // corner lock brackets
  const lock = new THREE.Group();
  holo.add(lock);
  const c = 0.52;
  const l = 0.15;
  lock.add(segmentLine([
    [-c, -c, -c + l, -c], [-c, -c, -c, -c + l],
    [c, -c, c - l, -c], [c, -c, c, -c + l],
    [-c, c, -c + l, c], [-c, c, -c, c - l],
    [c, c, c - l, c], [c, c, c, c - l],
  ], makeHoloMat(0.65)));

  // rotating arcs
  const spin = new THREE.Group();
  holo.add(spin);
  spin.add(arcLine(0.54, 0.15, 0.95, makeHoloMat(0.7)));
  spin.add(arcLine(0.54, Math.PI + 0.35, 0.65, makeHoloMat(0.45)));

  // scan line
  const scanMat = makeHoloMat(0.7);
  const scanCoords = [[-0.5, 0, 0.5, 0]];
  const scanLine = segmentLine(scanCoords, scanMat);
  holo.add(scanLine);

  // center dot
  const centerDot = makeGlowSprite(0x9bffe0, 0.34, 0.55);
  holo.add(centerDot);
  const holoGlow = makeGlowSprite(0x52e7c5, 1.6, 0.04);
  holo.add(holoGlow);

  // floating data tag
  const tagMat = new THREE.MeshBasicMaterial({
    map: makeHoloTextTexture(), transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0x76cbb8,
  });
  const tag = addMesh(holo, new THREE.PlaneGeometry(1.2, 0.3), tagMat, [0.1, -0.9, 0]);
  holo.traverse((obj) => { obj.userData.noPick = true; });

  // beam from objective lens to reticle
  const beamMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.8),
    transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const beam = addMesh(
    group,
    new THREE.CylinderGeometry(0.008, 0.022, 1.2, 8, 1, true),
    beamMat,
    [1.86, 1.31, 0],
    [0, 0, Math.PI / 2],
  );
  beam.userData.noPick = true;

  const receiverGlow = makeGlowSprite(0x8affd4, 1.0, 0.04);
  receiverGlow.position.set(2.45, 1.31, 0);
  group.add(receiverGlow);

  function update(t, dt, a, age, p) {
    const phase = age % 3.6;
    const flicker = a > 0.03 && a < 0.3 && Math.sin(t * 36) > 0.2 ? 0.45 : 1;
    const appear = Math.min(1, a * 1.25) * flicker;

    holo.visible = a > 0.02;
    if (holo.visible) {
      holo.scale.setScalar(0.65 + 0.15 * Math.min(1, a) + Math.sin(t * 2.4) * 0.008);
      holo.rotation.z = Math.sin(t * 0.35) * 0.02;
    }
    holoMats.forEach((mat) => {
      mat.opacity = mat.userData.baseOpacity * appear;
    });
    tagMat.opacity = 0.38 * appear;
    centerDot.material.opacity = 0.42 * appear;
    holoGlow.material.opacity = 0.035 * appear;

    spin.rotation.z = -t * 0.42;
    scanLine.position.y = Math.sin(t * 1.35) * 0.48;
    scanMat.opacity = 0.28 * appear;
    lock.scale.setScalar(1 + Math.sin(t * 3.1) * 0.012);
    secondRing.rotation.z = t * 0.09;

    const lockPulse = 0.55 + Math.sin(t * 2.2) * 0.1;
    lensMat.opacity = 0.05 + a * (lockPulse * 0.3);
    lensSprite.material.opacity = 0.008 + a * 0.045;
    lensSprite.scale.setScalar(0.55 + a * 0.22 + Math.sin(t * 3) * 0.02);
    beamMat.opacity = a * (0.06 + Math.sin(t * 4.1) * 0.02);
    receiverGlow.material.opacity = a * 0.05;
    displayMat.opacity = 0.24 + a * 0.2;

    let step = 0;
    if (phase > 0.8) step = 1;
    if (phase > 1.8) step = 2;
    return { step };
  }

  return { group, update };
}
