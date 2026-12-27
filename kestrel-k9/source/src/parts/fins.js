import * as THREE from 'three';
import {
  TAU, addMesh, box, rbox, cylinder, tubeFromPoints, extrudedProfile,
  createPalette, makeGlowSprite, smoothstep, clamp01,
} from '../builders.js';

function createHeatParticles() {
  const count = 110;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.9;
    positions[i * 3 + 1] = Math.random() * 0.16;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.62;
    seeds[i] = Math.random();
    speeds[i] = 0.35 + Math.random() * 0.8;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uColor: { value: new THREE.Color(0xff7f45) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */`
      attribute float aSeed;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vLife;
      varying float vSeed;
      void main() {
        float life = fract(uTime * aSpeed * 0.28 + aSeed);
        vLife = life;
        vSeed = aSeed;
        vec3 p = position;
        p.y += life * 1.7;
        p.x += sin(uTime * 1.3 + aSeed * 31.0) * 0.13 * life;
        p.z += cos(uTime * 0.9 + aSeed * 23.0) * 0.12 * life;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.4 + 5.0 * aSeed) * uPixelRatio * (14.0 / max(1.0, -mv.z));
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uActive;
      uniform vec3 uColor;
      varying float vLife;
      varying float vSeed;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float fadeIn = smoothstep(0.0, 0.12, vLife);
        float fadeOut = 1.0 - smoothstep(0.5, 1.0, vLife);
        float a = smoothstep(0.5, 0.0, d) * fadeIn * fadeOut * uActive;
        vec3 col = mix(uColor, vec3(1.0, 0.88, 0.66), smoothstep(0.0, 0.4, vLife) * 0.5);
        gl_FragColor = vec4(col, a * 0.3);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.userData.noPick = true;
  return { points, mat };
}

export function buildFins() {
  const group = new THREE.Group();
  const M = createPalette('#ff8b58');
  const accent = new THREE.Color('#ff8b58');

  // main heat-sink base
  rbox(group, 2.15, 0.13, 0.84, 0.045, M.metal, [2.78, 0.81, 0]);
  box(group, 2.0, 0.045, 0.68, M.dark, [2.78, 0.885, 0]);
  box(group, 0.18, 0.2, 0.9, M.metalMid, [1.72, 0.77, 0]);
  box(group, 0.18, 0.2, 0.9, M.metalMid, [3.82, 0.77, 0]);

  // Chamfered graphite skirts frame the outline of the moving copper stack.
  for(const side of [-1,1]){
    const skirt=extrudedProfile([[1.65,.68],[1.8,1.07],[2.2,1.12],[3.51,1.09],
      [3.89,.92],[3.94,.7],[3.76,.62],[1.91,.62]],.055,.014,M.metal);
    skirt.position.z=.456*side;
    group.add(skirt);
    for (let i=0;i<9;i++){
      rbox(group,.093,.235,.016,.007,M.dark,[2.01+i*.187,.86,.505*side],[0,0,-.31]);
      box(group,.026,.2,.013,M.copper,[2.006+i*.187,.86,.514*side],[0,0,-.31]);
    }
  }
  // copper heat pipes
  tubeFromPoints(group, [
    [1.55, 0.62, 0.3], [1.9, 0.68, 0.34], [2.2, 0.8, 0.28], [2.45, 0.88, 0.26],
  ], 0.024, M.copper, 22);
  tubeFromPoints(group, [
    [1.55, 0.62, -0.3], [1.9, 0.68, -0.34], [2.2, 0.8, -0.28], [2.45, 0.88, -0.26],
  ], 0.024, M.copper, 22);
  tubeFromPoints(group, [
    [3.75, 0.66, 0.28], [3.55, 0.76, 0.32], [3.3, 0.86, 0.25], [3.1, 0.9, 0.2],
  ], 0.02, M.copper, 20);

  // fin material
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x303840, metalness: 0.94, roughness: 0.28,
    emissive: new THREE.Color(0xff6b34), emissiveIntensity: 0.02,
    envMapIntensity: 1.05,
  });
  const heatEdgeMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.7),
    transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });

  const fins = [];
  const finProfile = [[-0.4, 0], [0.4, 0], [0.33, 0.38], [0.23, 0.47], [-0.24, 0.47], [-0.34, 0.36]];
  for (let i = 0; i < 9; i++) {
    const x = 1.98 + i * 0.2;
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.9, 0);
    pivot.scale.y = .62 + .18 * Math.sin(i * Math.PI/8);
    group.add(pivot);

    const plate = extrudedProfile(finProfile, 0.045, 0.008, finMat);
    plate.rotation.y = Math.PI / 2;
    plate.position.y = 0.02;
    pivot.add(plate);

    box(pivot, 0.075, 0.04, 0.64, M.dark, [0, 0.015, 0]);
    box(pivot, 0.028, 0.012, 0.56, heatEdgeMat, [0, 0.47, 0]);
    fins.push({ pivot, index: i, side: i % 2 === 0 ? -1 : 1 });
  }

  // heat glow beneath the fins
  const glowMat = new THREE.MeshBasicMaterial({
    color: accent.clone().multiplyScalar(0.9),
    transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    side: THREE.DoubleSide,
  });
  addMesh(group, new THREE.PlaneGeometry(1.8, 0.6), glowMat, [2.82, 0.9, 0], [-Math.PI / 2, 0, 0]);

  const glowSprite = makeGlowSprite(0xff7a3c, 1.8, 0.08);
  glowSprite.position.set(2.82, 1.05, 0);
  group.add(glowSprite);

  const heat = createHeatParticles();
  heat.points.position.set(2.82, 1.0, 0);
  group.add(heat.points);

  // top guard rail / mounting lugs
  box(group, 0.12, 0.3, 0.12, M.metalLight, [1.78, 0.9, 0.36]);
  box(group, 0.12, 0.3, 0.12, M.metalLight, [3.78, 0.9, 0.36]);
  box(group, 0.12, 0.3, 0.12, M.metalLight, [1.78, 0.9, -0.36]);
  box(group, 0.12, 0.3, 0.12, M.metalLight, [3.78, 0.9, -0.36]);
  box(group, 0.9, 0.018, 0.012, M.accentSoft, [2.65, 0.88, 0.425]);

  const state = { heatGlow: 0 };

  function update(t, dt, a, age, p) {
    const phase = age % 4.2;
    const ramp = smoothstep(0.05, 0.8, phase);
    const decay = 1 - smoothstep(2.75, 3.9, phase);
    const heatAmount = clamp01(ramp * decay) * a;
    const previewHeat = a * 0.08;

    fins.forEach((fin, i) => {
      const open = smoothstep(0.16 + i * 0.045, 0.72 + i * 0.045, age) * a;
      const baseFan = fin.side * (0.035 + 0.48 * open);
      const flutter = fin.side * Math.sin(t * 2.1 + i * 0.6) * 0.012 * a;
      fin.pivot.rotation.x = baseFan + flutter + fin.side * 0.04 * p;
      fin.pivot.rotation.z = Math.sin(t * 0.8 + i) * 0.006 * a;
    });

    const heatTotal = heatAmount > 0 ? heatAmount : previewHeat;
    finMat.emissiveIntensity = 0.003 + heatTotal * 0.35;
    const hot = new THREE.Color(0x181c20).lerp(new THREE.Color(0x342019), heatTotal * 0.26);
    finMat.color.copy(hot);
    heatEdgeMat.opacity = heatTotal * 0.28;
    heatEdgeMat.color.copy(accent).multiplyScalar(0.5 + heatTotal * 0.85);
    glowMat.opacity = heatTotal * 0.16;
    glowSprite.material.opacity = 0.03 + heatTotal * 0.08;
    glowSprite.scale.setScalar(1.6 + heatTotal * 0.5);
    heat.mat.uniforms.uTime.value = t;
    heat.mat.uniforms.uActive.value = heatTotal;

    let step = 0;
    if (phase > 0.8) step = 1;
    if (phase > 3.0) step = 2;
    return { step };
  }

  return { group, update };
}
