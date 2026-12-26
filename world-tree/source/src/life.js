import { seeded } from './builders.js';
import * as THREE from 'three';
/** Quiet, entirely procedural wildlife and tree magic. */
export function createLife() {
  const group = new THREE.Group();
  group.position.z = -1;
  const random = seeded(920756);
  const TAU = Math.PI * 2;
  const smooth = THREE.MathUtils.smoothstep;
  const clamp = THREE.MathUtils.clamp;
  const object = new THREE.Object3D();
  const base = new THREE.Object3D();
  const local = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  const spotLocal = new THREE.Matrix4();

  // Each butterfly wing is a creased pair of scalloped fans. A narrow dark
  // perimeter and small pale eyespots are geometry, rather than a texture.
  function wingGeometry() {
    const positions = [], colors = [], indices = [];
    function fan(outline, center) {
      const start = positions.length / 3;
      positions.push(center[0], 0.035, center[1]);
      colors.push(1, 1, 1);
      for (const [x, z] of outline) {
        positions.push(center[0] + (x - center[0]) * 0.84, 0.018, center[1] + (z - center[1]) * 0.84);
        colors.push(0.95, 0.98, 1);
      }
      for (const [x, z] of outline) {
        positions.push(x, 0, z);
        colors.push(0.12, 0.14, 0.13);
      }
      const count = outline.length;
      for (let i = 0; i < count; i++) {
        const a = start + 1 + i, b = start + 1 + (i + 1) % count;
        const c = a + count, d = b + count;
        indices.push(start, b, a, a, b, c, c, b, d);
      }
    }
    fan([[0.02, 0.04], [0.08, 0.27], [0.24, 0.45], [0.43, 0.43], [0.56, 0.28], [0.53, 0.12], [0.32, -0.07], [0.05, -0.12]], [0.24, 0.17]);
    fan([[0.04, -0.06], [0.27, -0.055], [0.43, -0.18], [0.35, -0.36], [0.2, -0.42], [0.08, -0.25]], [0.21, -0.2]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  // Instance matrices retain a positive determinant. Reflection belongs in
  // geometry, with corrected winding and normals for the mirrored surface.
  function mirroredGeometry(source) {
    const geometry = source.clone();
    geometry.scale(-1, 1, 1);
    if (geometry.index) {
      const index = geometry.index;
      for (let i = 0; i < index.count; i += 3) {
        const b = index.getX(i + 1);
        index.setX(i + 1, index.getX(i + 2));
        index.setX(i + 2, b);
      }
      index.needsUpdate = true;
    }
    geometry.computeVertexNormals();
    return geometry;
  }
  const butterflyCount = 12;
  const wingMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.68, side: THREE.DoubleSide, emissive: 0x655128, emissiveIntensity: 0.08 });
  const rightWingGeometry = wingGeometry();
  const wings = new THREE.InstancedMesh(rightWingGeometry, wingMaterial, butterflyCount);
  const leftWings = new THREE.InstancedMesh(mirroredGeometry(rightWingGeometry), wingMaterial, butterflyCount);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#313522', roughness: 0.8 });
  const bodies = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), bodyMaterial, butterflyCount);
  const eyespots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff1b4' }), butterflyCount * 4);
  const antennaGeometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.045, 0.11), new THREE.Vector3(0.05, 0.06, 0.17)]), 4, 0.006, 3, false);
  const antennae = new THREE.InstancedMesh(antennaGeometry, bodyMaterial, butterflyCount);
  const leftAntennae = new THREE.InstancedMesh(mirroredGeometry(antennaGeometry), bodyMaterial, butterflyCount);
  const butterflyParts = [wings, leftWings, bodies, eyespots, antennae, leftAntennae];
  for (const mesh of butterflyParts) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
  }
  group.add(...butterflyParts);

  // Only the wings flap. Markings, antennae and body have fixed local transforms.
  const sides = [1,-1].map(sign => ({
    sign,
    antenna: new THREE.Matrix4().makeTranslation(sign*.02,.018,.19),
    marks: [
      new THREE.Matrix4().makeScale(.04,.009,.055).setPosition(sign*.39,.033,.25),
      new THREE.Matrix4().makeScale(.035,.009,.047).setPosition(sign*.24,.033,-.23),
    ]
  }));
  const bodyOffset = new THREE.Matrix4().makeScale(.035,.035,.235).setPosition(0,0,.015);
  const butterflyPalette = ['#e6ad58', '#84c9bd', '#edcb78', '#dfa0a1', '#aabde3', '#efb879'].map(x => new THREE.Color(x));
  const butterflies = Array.from({ length: butterflyCount }, (_, i) => {
    const angle = i / butterflyCount * TAU + random(-0.22, 0.22);
    const gardenRadius = random(4.0, 8.8);
    const data = {
      x: Math.cos(angle) * gardenRadius,
      z: Math.sin(angle) * gardenRadius,
      y: random(1.8, 3.9),
      radius: random(0.7, 1.7),
      speed: random(0.19, 0.37),
      phase: random(0, TAU),
      scale: random(0.56, 0.83),
      flapSpeed: random(6.4, 9.0),
      settleY: random(0.65, 0.93),
    };
    const color = butterflyPalette[i % butterflyPalette.length];
    wings.setColorAt(i, color);
    leftWings.setColorAt(i, color);
    return data;
  });
  wings.instanceColor.needsUpdate = true;
  leftWings.instanceColor.needsUpdate = true;

  // A non-flat, tapered leaf with a raised midrib and a curled, pointed tip.
  function fallingLeafGeometry() {
    const p = [0, 0, 0, -0.17, 0.22, 0.015, 0, 0.23, 0.055, 0.15, 0.23, 0.015, -0.22, 0.5, -0.01, 0, 0.51, 0.075, 0.2, 0.5, -0.015, -0.11, 0.76, 0.025, 0, 0.77, 0.06, 0.1, 0.76, 0.02, 0.015, 1.0, 0.12];
    const ix = [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 4, 7, 8, 4, 8, 5, 5, 8, 9, 5, 9, 6, 7, 10, 8, 8, 10, 9];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geometry.setIndex(ix);
    geometry.computeVertexNormals();
    return geometry;
  }
  const fallingCount = 104;
  const leafGeometry = fallingLeafGeometry();
  const fadeValues = new Float32Array(fallingCount);
  const fadeAttribute = new THREE.InstancedBufferAttribute(fadeValues, 1).setUsage(THREE.DynamicDrawUsage);
  leafGeometry.setAttribute('aLifeFade', fadeAttribute);
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.79, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, opacity: 0.94, depthWrite: false, emissive: '#aca84f', emissiveIntensity: 0.04 });
  leafMaterial.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float aLifeFade; varying float vLifeFade;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLifeFade = aLifeFade;');
    shader.fragmentShader = 'varying float vLifeFade;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vLifeFade;');
  };
  leafMaterial.customProgramCacheKey = () => 'quiet-falling-world-tree-leaf-v1';
  const fallingLeaves = new THREE.InstancedMesh(leafGeometry, leafMaterial, fallingCount);
  fallingLeaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fallingLeaves.frustumCulled = false;
  group.add(fallingLeaves);
  const leafPalette = ['#cab66d', '#b4bc6b', '#d8b270', '#8d9e59', '#c99a59', '#d3c28b'].map(x => new THREE.Color(x));
  const leafData = Array.from({ length: fallingCount }, (_, i) => {
    const a = random(0, TAU), r = random(2.5, 10.8);
    const endAngle = a + random(-0.38, 0.5), endRadius = clamp(r + random(-2.4, 2.2), 2.8, 11.1);
    fallingLeaves.setColorAt(i, leafPalette[i % leafPalette.length]);
    return {
      x: Math.cos(a) * r, z: Math.sin(a) * r,
      endX: Math.cos(endAngle) * endRadius, endZ: Math.sin(endAngle) * endRadius,
      y: random(14.0, 25.0),
      phase: random(), duration: random(32, 65),
      angle: random(0, TAU), spin: random(-0.32, 0.32),
      sway: random(0.45, 1.15), size: random(0.24, 0.49),
    };
  });
  fallingLeaves.instanceColor.needsUpdate = true;

  const timeline = { uTime: { value: 0 }, uNight: { value: 0 } };
  function addGlow(positions, alpha, scale, phase, tint, size) {
    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', position);
    geometry.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alpha, 1));
    geometry.setAttribute('aScale', new THREE.Float32BufferAttribute(scale, 1));
    geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
    const material = new THREE.ShaderMaterial({
      uniforms: { ...timeline, uTint: { value: new THREE.Color(tint) }, uSize: { value: size } },
      vertexShader: `
        uniform float uTime; uniform float uSize;
        attribute float aAlpha; attribute float aScale; attribute float aPhase;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          vAlpha = aAlpha * (.8 + .2 * sin(uTime * .7 + aPhase));
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uSize * aScale * (300. / -mv.z), 1., 38.);
        }
      `,
      fragmentShader: `
        uniform vec3 uTint; uniform float uNight;
        varying float vAlpha;
        void main() {
          float r = length(gl_PointCoord - .5) * 2.;
          float core = exp(-r * r * 17.);
          float halo = exp(-r * r * 4.3) * .3;
          float alpha = (core + halo) * vAlpha * (.015 + .985 * uNight);
          if (alpha < .008) discard;
          gl_FragColor = vec4(uTint * (1. + core * .5), alpha);
        }
      `,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    group.add(points);
    return position;
  }
  const trailLength = 48, spiritCount = 3;
  const trailPositions = new Float32Array(trailLength * spiritCount * 3);
  const trailAlpha = [], trailScale = [], trailPhase = [];
  for (let j = 0; j < spiritCount; j++) {
    for (let k = 0; k < trailLength; k++) {
      const t = k / (trailLength - 1);
      trailAlpha.push(Math.pow(1 - t, 1.7) * (k === 0 ? 0.9 : 0.44));
      trailScale.push(k === 0 ? 1.55 : 0.65 + (1 - t) * 0.45);
      trailPhase.push(j * 2.3 + t * 2.5);
    }
  }
  const trail = addGlow(trailPositions, trailAlpha, trailScale, trailPhase, '#a5f4dd', 2.5);

  const crownCount = 9;
  const crownPositions = new Float32Array(crownCount * 3);
  const crownBase = [], crownAlpha = [], crownScale = [], crownPhase = [];
  for (let i = 0; i < crownCount; i++) {
    const a = random(0, TAU), r = random(3.2, 9.6);
    crownBase.push({ x: Math.cos(a) * r, y: random(18.8, 25.5), z: Math.sin(a) * r, phase: random(0, TAU) });
    crownAlpha.push(random(0.43, 0.85));
    crownScale.push(random(0.75, 1.2));
    crownPhase.push(random(0, TAU));
  }
  const crown = addGlow(crownPositions, crownAlpha, crownScale, crownPhase, '#e6f4b5', 4.2);

  function update(time, night = 0) {
    const t = Number.isFinite(time) ? time : 0;
    const n = clamp(Number.isFinite(night) ? night : 0, 0, 1);
    const awake = 1 - smooth(n, 0.28, 0.86);
    for (let i = 0; i < butterflyCount; i++) {
      const b = butterflies[i];
      const q = t * b.speed + b.phase;
      const x = b.x + Math.sin(q) * b.radius + Math.sin(q * 1.73 + b.phase) * 0.24;
      const z = b.z + Math.cos(q * 0.83) * b.radius * 0.72 + Math.sin(q * 0.61 + b.phase) * 0.28;
      const y = b.y + Math.sin(t * 0.55 + b.phase) * 0.42 + Math.sin(t * 0.16 + b.phase) * 0.25;
      const dx = Math.cos(q) * b.radius + Math.cos(q * 1.73 + b.phase) * 0.415;
      const dz = -Math.sin(q * 0.83) * b.radius * 0.598 + Math.cos(q * 0.61 + b.phase) * 0.171;
      const heading = Math.atan2(dx, dz);
      base.position.set(THREE.MathUtils.lerp(b.x, x, awake), THREE.MathUtils.lerp(b.settleY, y, awake), THREE.MathUtils.lerp(b.z, z, awake));
      // Blend heading vectors so crossing the +/-PI seam never spins the body.
      const yaw = Math.atan2(
        Math.sin(b.phase) * (1 - awake) + Math.sin(heading) * awake,
        Math.cos(b.phase) * (1 - awake) + Math.cos(heading) * awake,
      );
      base.rotation.set(Math.sin(q * 1.6) * 0.09 * awake, yaw, Math.sin(q) * 0.12 * awake, 'YXZ');
      base.scale.setScalar(b.scale * (0.7 + 0.3 * awake));
      base.updateMatrix();
      const flap = awake * (0.22 + Math.sin(t * b.flapSpeed + b.phase) * 0.73) + (1 - awake) * 1.21;
      for (let side = 0; side < 2; side++) {
        const {sign, antenna, marks} = sides[side];
        local.position.set(sign * 0.016, 0.015, 0);
        local.rotation.set(0, 0, sign * flap);
        local.updateMatrix();
        matrix.multiplyMatrices(base.matrix, local.matrix);
        (side === 0 ? wings : leftWings).setMatrixAt(i, matrix);
        for (let mark = 0; mark < 2; mark++) {
          spotLocal.multiplyMatrices(matrix, marks[mark]);
          eyespots.setMatrixAt(i * 4 + side * 2 + mark, spotLocal);
        }
        matrix.multiplyMatrices(base.matrix, antenna);
        (side === 0 ? antennae : leftAntennae).setMatrixAt(i, matrix);
      }
      bodies.setMatrixAt(i, matrix.multiplyMatrices(base.matrix, bodyOffset));
    }
    for (const mesh of butterflyParts) mesh.instanceMatrix.needsUpdate = true;
    wingMaterial.emissiveIntensity = 0.07 + n * 0.08;
    for (let i = 0; i < fallingCount; i++) {
      const leaf = leafData[i];
      const p = ((t / leaf.duration + leaf.phase) % 1 + 1) % 1;
      const flutter = Math.sin(p * Math.PI);
      const breeze = t * 0.31 + leaf.angle;
      object.position.set(
        THREE.MathUtils.lerp(leaf.x, leaf.endX, p) + Math.sin(breeze) * leaf.sway * flutter,
        0.62 + leaf.y * (1 - p) + Math.sin(t * 0.64 + leaf.angle) * 0.16 * flutter,
        THREE.MathUtils.lerp(leaf.z, leaf.endZ, p) + Math.cos(breeze * 0.83 + leaf.angle) * 0.65 * flutter,
      );
      object.rotation.set(leaf.angle + t * leaf.spin + Math.sin(breeze) * 0.7, leaf.angle * 1.7 + t * leaf.spin * 0.73, Math.sin(breeze * 1.17) * 0.65 + leaf.angle);
      object.scale.set(leaf.size * 0.88, leaf.size, leaf.size);
      object.updateMatrix();
      fallingLeaves.setMatrixAt(i, object.matrix);
      fadeValues[i] = smooth(p, 0, 0.035) * (1 - smooth(p, 0.95, 1));
    }
    fallingLeaves.instanceMatrix.needsUpdate = true;
    fadeAttribute.needsUpdate = true;
    leafMaterial.emissiveIntensity = 0.025 + n * 0.25;
    for (let j = 0; j < spiritCount; j++) {
      const period = [79, 103, 137][j];
      for (let k = 0; k < trailLength; k++) {
        const q = t / period + j * 0.31 - k * 0.00195;
        const a = q * TAU + Math.sin(q * TAU * 2 + j) * 0.19;
        const radius = 2.2 + j * 1.45 + Math.sin(a * 2 + j * 1.7) * 0.6;
        const at = (j * trailLength + k) * 3;
        trailPositions[at] = Math.cos(a) * radius + Math.sin(a * 3) * 0.23;
        trailPositions[at + 1] = 8 + j * 3.8 + Math.sin(a + j * 0.8) * (2.8 + j * 0.8);
        trailPositions[at + 2] = Math.sin(a) * radius * 0.83;
      }
    }
    trail.needsUpdate = true;
    for (let i = 0; i < crownCount; i++) {
      const c = crownBase[i];
      crownPositions[i * 3] = c.x + Math.sin(t * 0.18 + c.phase) * 0.19;
      crownPositions[i * 3 + 1] = c.y + Math.sin(t * 0.27 + c.phase) * 0.24;
      crownPositions[i * 3 + 2] = c.z + Math.cos(t * 0.16 + c.phase) * 0.18;
    }
    crown.needsUpdate = true;
    timeline.uTime.value = t;
    timeline.uNight.value = n;
  }
  update(0, 0);
  return { group, update };
}
