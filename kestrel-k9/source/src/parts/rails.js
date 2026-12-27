import * as THREE from 'three';
import {
  addMesh, box, rbox, cylinder, torus, createPalette, makeFlowTexture,
  makeGlowSprite, clamp01, lerp, smoothstep,
} from '../builders.js';

export function buildRails() {
  const group = new THREE.Group();
  const M = createPalette('#8cb1b9');
  const accent = new THREE.Color('#8cb1b9');
  const accentDeep = new THREE.Color('#1aa9d6');

  const left = new THREE.Group();
  const right = new THREE.Group();
  left.position.z = -0.26;
  right.position.z = 0.26;
  left.rotation.x = 0;
  right.rotation.x = 0;
  group.add(left, right);

  const flowMats = [];
  const nodes = [];
  const sidePieces = [];
  const railStrips = [];

  [left, right].forEach((railRoot, index) => {
    const sign = index === 0 ? -1 : 1;

    box(railRoot, 3.92, 0.15, 0.16, M.metal, [3.14, 0.18, 0]);
    box(railRoot, 3.72, 0.045, 0.2, M.metalLight, [3.14, 0.255, 0]);
    box(railRoot, 0.5, 0.26, 0.22, M.metalMid, [1.32, 0.14, 0]);
    box(railRoot, 0.23, 0.27, 0.22, M.dark, [5.08, 0.16, 0]);

    // Faceted inset panels travel with each animated side of the prop.
    for(let i=0;i<3;i++) {
      const x=2.013+i*1.037;
      rbox(railRoot,.96,.35,.083,.038,M.metal,[x,.015,.193*sign]);
      rbox(railRoot,.823,.205,.016,.008,M.dark,[x,.012,.241*sign]);
      for(let j=-2;j<=2;j++) {
        rbox(railRoot,.066,.132,.022,.01,M.metalMid,[x+.138*j,.012,.253*sign],[0,0,-.29]);
      }
    }
    // flow strip on the outward face
    const flowTex = makeFlowTexture();
    const flowMat = new THREE.MeshBasicMaterial({
      map: flowTex,
      color: accent.clone().multiplyScalar(0.9),
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    addMesh(railRoot, new THREE.BoxGeometry(3.6, 0.022, 0.014), flowMat, [3.2, 0.262, sign * 0.087]);
    flowMats.push(flowMat);
    railStrips.push(flowMat);

    // side structural ribs
    for (let i = 0; i < 7; i++) {
      const x = 1.65 + i * 0.5;
      box(railRoot, 0.06, 0.11, 0.21, M.dark, [x, 0.18, 0]);
    }

    // outer beam rails
    box(railRoot, 3.25, 0.035, 0.035, M.accentMetal, [3.2, 0.11, sign * 0.1]);
    cylinder(railRoot, 0.028, 0.028, 3.2, 8, M.metalLight, [3.2, 0.325, sign * 0.055], [0, 0, Math.PI / 2]);

    // five accelerator stages
    for (let i = 0; i < 5; i++) {
      const x = 1.82 + i * 0.69;
      const nodeMat = new THREE.MeshBasicMaterial({
        color: accent.clone().multiplyScalar(0.12),
        toneMapped: false,
      });
      cylinder(railRoot, 0.075, 0.075, 0.22, 12, M.dark, [x, 0.18, 0], [Math.PI / 2, 0, 0]);
      cylinder(railRoot, 0.052, 0.052, 0.245, 12, nodeMat, [x, 0.18, sign * 0.02], [Math.PI / 2, 0, 0]);
      torus(railRoot, 0.105, 0.012, 4, 20, M.metalLight, [x, 0.18, sign * 0.1], [0, 0, 0]);
      box(railRoot, 0.09, 0.25, 0.05, M.metalMid, [x, 0.18, sign * 0.092]);
      nodes.push({ mat: nodeMat, stage: i, side: index });
    }

    // rear anchors
    rbox(railRoot, 0.62, 0.4, 0.34, 0.04, M.dark, [1.42, 0.14, 0]);
    box(railRoot, 0.08, 0.3, 0.38, M.accentMetal, [1.12, 0.14, 0]);
    box(railRoot, 0.32, 0.08, 0.26, M.metalLight, [1.7, 0.3, 0]);
    box(railRoot, 0.36, 0.02, 0.02, M.accentSoft, [1.65, 0.305, sign * 0.1]);

    // front clamp
    box(railRoot, 0.3, 0.31, 0.28, M.metal, [4.88, 0.17, 0]);
    box(railRoot, 0.18, 0.08, 0.3, M.accentMetal, [5.02, 0.17, 0]);

    sidePieces.push(railRoot);
  });

  // central breech block — stays between the splitting rails
  rbox(group, 1.15, 0.42, 0.5, 0.055, M.metal, [1.3, 0.13, 0]);
  rbox(group, 0.68, 0.24, 0.58, 0.04, M.dark, [1.2, 0.04, 0]);
  box(group, 0.06, 0.32, 0.62, M.accentMetal, [1.67, 0.14, 0]);
  box(group, 0.52, 0.02, 0.015, M.accentSoft, [1.35, 0.34, 0.255]);
  box(group, 0.52, 0.02, 0.015, M.accentSoft, [1.35, 0.34, -0.255]);
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.8),
      transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false,
    });
    cylinder(group, 0.026, 0.026, 0.16, 8, mat, [1.08 + i * 0.17, 0.34, 0], [0, 0, Math.PI / 2]);
  }

  // capacitor pods under the breech
  cylinder(group, 0.09, 0.09, 1.0, 12, M.metalMid, [1.65, -0.17, 0], [0, 0, Math.PI / 2]);
  cylinder(group, 0.06, 0.06, 0.18, 12, M.accentMetal, [2.18, -0.17, 0], [0, 0, Math.PI / 2]);
  box(group, 0.07, 0.34, 0.07, M.metalLight, [1.4, -0.28, 0]);

  // projectile
  const projectile = new THREE.Group();
  projectile.position.set(1.55, 0.18, 0);
  projectile.visible = false;
  group.add(projectile);

  const dartMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(1.15), toneMapped: false,
  });
  const dart = new THREE.Group();
  addMesh(dart, new THREE.ConeGeometry(0.052, 0.28, 10), dartMat, [0.19, 0, 0], [0, 0, -Math.PI / 2]);
  addMesh(dart, new THREE.CylinderGeometry(0.036, 0.048, 0.22, 10), M.metalLight, [0.01, 0, 0], [0, 0, Math.PI / 2]);
  projectile.add(dart);
  const dartGlow = makeGlowSprite(0x9ff4ff, 0.65, 0.35);
  dartGlow.position.x = 0.08;
  projectile.add(dartGlow);

  const trailMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.8),
    transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    side: THREE.DoubleSide,
  });
  const trail = addMesh(
    group,
    new THREE.CylinderGeometry(0.018, 0.115, 2.8, 10, 1, true),
    trailMat,
    [2.6, 0.18, 0],
    [0, 0, Math.PI / 2],
  );
  trail.visible = false;
  trail.userData.noPick = true;

  const flash = makeGlowSprite(0xa8f4ff, 1.2, 0);
  flash.position.set(5.88, 0.19, 0);
  group.add(flash);

  const flashLight = new THREE.PointLight(0x8beaff, 0, 6, 2);
  flashLight.position.set(5.65, 0.2, 0);
  group.add(flashLight);

  const state = { cyclePrev: 0 };
  const FIRE_AT = 1.45;
  const CYCLE = 3.6;

  function update(t, dt, a, age, p) {
    const cycle = age % CYCLE;
    const charging = smoothstep(0.05, 0.35, cycle) * (1 - smoothstep(1.1, 1.35, cycle));
    const afterFire = cycle > FIRE_AT;
    const cooldown = smoothstep(FIRE_AT, FIRE_AT + 0.5, cycle);

    left.position.z = -0.26 - 1.16 * p;
    right.position.z = 0.26 + 1.16 * p;
    left.rotation.x = -0.13 * p;
    right.rotation.x = 0.13 * p;

    nodes.forEach(({ mat, stage, side }) => {
      const stageTime = 0.16 + stage * 0.17;
      const charged = cycle >= stageTime && cycle < FIRE_AT + 0.2;
      const lit = charged ? (a > 0.02 ? 1 : 0) : 0;
      const flicker = 0.86 + Math.sin(t * 22 + stage * 1.7 + side) * 0.14;
      const intensity = 0.1 + lit * (0.9 * flicker) * (afterFire ? 1.08 : 1);
      mat.color.copy(accent).multiplyScalar(intensity);
    });

    flowMats.forEach((mat, i) => {
      mat.map.offset.x = -t * (0.055 + a * (0.22 + charging * 0.55));
      mat.opacity = 0.12 + a * (0.14 + charging * 0.22) + Math.sin(t * 2.3 + i) * 0.025;
    });

    // projectile run
    const k = afterFire ? clamp01((cycle - FIRE_AT) / 0.4) : 0;
    const flying = a > 0.04 && afterFire && k < 1;
    projectile.visible = flying;
    trail.visible = flying && k > 0.1;
    if (flying) {
      const eased = k * k;
      projectile.position.x = lerp(1.58, 5.78, eased);
      projectile.position.y = 0.18;
      const trailLen = 1.1 + 1.7 * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.6);
      trail.position.x = projectile.position.x - 0.35 - trailLen * 0.5;
      trail.scale.set(1, trailLen / 2.8, 1);
      trailMat.opacity = (1 - k) * 0.4;
      dartGlow.material.opacity = 0.35;
    } else {
      trailMat.opacity = 0;
    }

    // muzzle flash
    const flashAge = cycle - FIRE_AT;
    const flashPulse = afterFire && flashAge < 0.16
      ? Math.max(0, 1 - flashAge / 0.16)
      : 0;
    flash.material.opacity = flashPulse * 0.55;
    flash.scale.setScalar(1.0 + (1 - flashPulse) * 2.0);
    flashLight.intensity = flashPulse * 7;

    const recoil = a > 0.02 && afterFire ? Math.exp(-flashAge * 9.5) : 0;

    let step = 0;
    if (cycle > 1.1) step = 1;
    if (cycle > 1.9) step = 2;
    return { step, recoil };
  }

  return { group, update };
}
