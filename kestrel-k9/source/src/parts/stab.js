import * as THREE from 'three';
import {
  TAU, addMesh, box, rbox, cylinder, torus, createPalette,
  makeGlowSprite,
} from '../builders.js';

export function buildStabilizer() {
  const group = new THREE.Group();
  const M = createPalette('#b4a2ff');
  const accent = new THREE.Color('#b4a2ff');

  const cx = -3.18;
  const cy = 0.02;

  // mount cage
  box(group, 0.16, 0.44, 0.22, M.metalMid, [cx, 0.33, 0]);
  box(group, 0.14, 0.28, 0.24, M.dark, [cx, -0.4, 0]);
  box(group, 0.5, 0.1, 0.32, M.metal, [cx - 0.72, 0.3, 0]);
  box(group, 0.5, 0.1, 0.32, M.metal, [cx + 0.72, 0.3, 0]);

  // fixed outer cradle rings
  for (const z of [-0.22, 0.22]) {
    torus(group, 0.45, 0.045, 6, 48, M.metalMid, [cx, cy, z], [0, 0, 0]);
    torus(group, 0.48, 0.012, 4, 40, M.accentSoft, [cx, cy, z], [0, 0, 0]);
  }
  box(group, 0.12, 0.92, 0.12, M.metal, [cx, cy, -0.28]);
  box(group, 0.12, 0.92, 0.12, M.metal, [cx, cy, 0.28]);
  box(group, 0.06, 0.035, 0.54, M.accentGlow, [cx, cy + 0.47, 0]);

  // three gyro rotors
  const rotors = [];
  const rotorData = [
    { radius: 0.355, tube: 0.024, mat: M.metalLight, z: -0.07, speed: 0.5 },
    { radius: 0.275, tube: 0.021, mat: M.metalMid, z: 0.03, speed: -0.8 },
    { radius: 0.2, tube: 0.018, mat: M.accentMetal, z: 0.1, speed: 1.2 },
  ];

  rotorData.forEach((d, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(cx, cy, d.z);
    pivot.rotation.set(0.45 + i * 0.6, 0.2 + i * 0.35, i * 0.4);
    group.add(pivot);
    torus(pivot, d.radius, d.tube, 6, 56, d.mat, [0, 0, 0], [0, 0, 0]);
    box(pivot, 0.045, 0.08, 0.045, M.accentGlow, [d.radius, 0, 0]);
    box(pivot, 0.04, 0.07, 0.04, M.metalLight, [-d.radius, 0, 0]);
    rotors.push({ pivot, speed: d.speed, baseZ: d.z });
  });

  // core sphere
  const sphereMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(1.02), toneMapped: false,
  });
  addMesh(group, new THREE.SphereGeometry(0.062, 16, 12), sphereMat, [cx, cy, 0]);
  const coreGlow = makeGlowSprite(0xb4a2ff, 0.8, 0.1);
  coreGlow.position.set(cx, cy, 0);
  group.add(coreGlow);

  // subtle point light
  const light = new THREE.PointLight(0x8d7bff, 0, 3.5, 2);
  light.position.set(cx, cy, 0);
  group.add(light);

  // lateral thruster pods
  const jets = [];
  const nozzleDefs = [
    { p: [cx - 1.38, 0.28, 0.18], dir: [1, 0, 0], scale: 1 },
    { p: [cx - 1.38, 0.28, -0.18], dir: [1, 0, 0], scale: 1 },
    { p: [cx - 0.4, -0.5, 0.25], dir: [0, 0, 1], scale: 0.8 },
    { p: [cx - 0.4, -0.5, -0.25], dir: [0, 0, -1], scale: 0.8 },
  ];

  for (const def of nozzleDefs) {
    const [x, y, z] = def.p;
    const nozzle = new THREE.Group();
    nozzle.position.set(x, y, z);
    group.add(nozzle);

    // housing points backward, toward -X
    cylinder(nozzle, 0.075, 0.095, 0.24, 12, M.metalMid, [0.12, 0, 0], [0, 0, Math.PI / 2]);
    torus(nozzle, 0.073, 0.014, 4, 20, M.accentSoft, [0.02, 0, 0], [0, Math.PI / 2, 0]);
    const discMat = new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.6), transparent: true, opacity: 0.14,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    addMesh(nozzle, new THREE.CircleGeometry(0.058, 16), discMat, [0, 0, 0], [0, -Math.PI / 2, 0]);

    const jet = new THREE.Group();
    jet.position.set(-0.01, 0, 0);
    nozzle.add(jet);
    const jetMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xcab7ff).multiplyScalar(0.85),
      transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075 * def.scale, 0.7, 10, 1, true), jetMat);
    cone.position.y = 0.35;
    jet.add(cone);
    jet.rotation.z = Math.PI / 2; // cone points -X
    jet.scale.y = 0.2;

    const glow = makeGlowSprite(0xb4a2ff, 0.7, 0);
    glow.position.set(-0.02, 0, 0);
    nozzle.add(glow);

    jets.push({ jet, jetMat, glow, discMat, phase: jets.length, light: null });
  }

  // add tiny nozzle point lights (two only, for budget)
  const jetLights = [];
  for (let i = 0; i < 2; i++) {
    const l = new THREE.PointLight(0xa896ff, 0, 2.5, 2);
    const def = nozzleDefs[i];
    l.position.set(def.p[0] - 0.4, def.p[1], def.p[2]);
    group.add(l);
    jetLights.push(l);
  }

  // side fins / vents
  for (const side of [1, -1]) {
    box(group, 0.24, 0.05, 0.06, M.dark, [cx + 0.1, cy + 0.2, side * 0.36], [0, 0, 0.35]);
    box(group, 0.2, 0.018, 0.06, M.accentSoft, [cx + 0.1, cy + 0.23, side * 0.39], [0, 0, 0.35]);
  }
  box(group, 0.32, 0.05, 0.02, M.accentSoft, [cx, cy - 0.44, 0.14]);

  const state = { wobble: 0 };

  function update(t, dt, a, age, p) {
    const phase = age % 2.8;

    rotors.forEach((rotor, i) => {
      rotor.pivot.rotation.z += dt * (0.22 + a * 5.4) * rotor.speed;
      rotor.pivot.rotation.x += dt * (0.1 + a * 1.7) * (i % 2 === 0 ? 1 : -1);
      rotor.pivot.rotation.y += dt * (0.08 + a * 0.9) * (i === 1 ? -1 : 1);
      rotor.pivot.position.z = rotor.baseZ + (i - 1) * 0.08 * p;
    });

    sphereMat.color.copy(accent).multiplyScalar(0.9 + a * (0.3 + Math.sin(t * 5) * 0.08));
    coreGlow.material.opacity = 0.05 + a * 0.1;
    coreGlow.scale.setScalar(0.8 + a * 0.25 + Math.sin(t * 3.2) * 0.025);
    light.intensity = a * 0.8;

    const burst1 = phase > 0.32 && phase < 0.72 ? 1 - (phase - 0.32) / 0.4 : 0;
    const burst2 = phase > 1.55 && phase < 1.88 ? 1 - (phase - 1.55) / 0.33 : 0;
    const env = Math.max(burst1, burst2) * a;

    jets.forEach((j, i) => {
      const stagger = Math.max(0, env - i * 0.06);
      j.jetMat.opacity = stagger * 0.42;
      j.jet.scale.y = 0.2 + stagger * 1.3;
      j.glow.material.opacity = stagger * 0.2;
      j.glow.scale.setScalar(0.55 + stagger * 0.6);
      j.discMat.opacity = 0.1 + stagger * 0.28;
    });
    jetLights.forEach((l) => { l.intensity = env * 4; });

    state.wobble = a * (Math.sin(t * 31) * 0.0012 + env * Math.sin(t * 42) * 0.0022);

    let step = 0;
    if (phase > 0.9) step = 1;
    if (phase > 2.0) step = 2;
    return { step, wobble: state.wobble };
  }

  return { group, update };
}
