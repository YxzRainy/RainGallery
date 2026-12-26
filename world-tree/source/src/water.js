import { seeded } from './builders.js';
import * as THREE from 'three';
// Procedural water: every pool, ribbon, droplet and mist puff is geometry or GLSL.
export function createWaterfalls(sources = []) {
  const group = new THREE.Group();
  const uniforms = { uTime: { value: 0 }, uNight: { value: 0 } };
  const data = {
    falls: { p: [], uv: [], seed: [], strength: [], tangent: [], outward: [], indices: [] },
    pools: { p: [], uv: [], seed: [], indices: [] },
  };
  const drops = { p: [], dir: [], fall: [], phase: [], spread: [], size: [] };
  const mist = { p: [], phase: [], size: [], dir: [] };
  const foam = { p: [], size: [], phase: [], dir: [], spread: [], spray: [] };
  const rand = seeded(23751);
  const push3 = (array, p) => array.push(p.x, p.y, p.z);

  sources.forEach((source, index) => {
    const x = source.x || 0;
    const y = source.y || 0;
    const z = source.z || 0;
    const width = source.width || 1.1;
    const drop = source.drop || 23;
    const outward = new THREE.Vector3(x, 0, z).normalize();
    if (outward.lengthSq() < .1) outward.set(0, 0, 1);
    const tangent = new THREE.Vector3(outward.z, 0, -outward.x);
    const origin = new THREE.Vector3(x, y, z);
    const seed = index * 3.73 + 1.18;
    const point = (along, across, height = 0) => origin.clone()
      .addScaledVector(outward, along).addScaledVector(tangent, across)
      .add(new THREE.Vector3(0, height, 0));

    // Broad silky folds are edged by two independent, hair-fine rivulets.
    const ribbons = [
      { offset: -.03, width: .62, phase: 0, strength: 1 },
      { offset: -.43, width: .25, phase: 1.8, strength: .88 },
      { offset: .39, width: .22, phase: 4.1, strength: .84 },
      { offset: -.62, width: .085, phase: 2.7, strength: .64 },
      { offset: .58, width: .075, phase: 5.3, strength: .60 },
    ];
    for (const ribbon of ribbons) {
      const base = data.falls.p.length / 3;
      const rows = 64, columns = 6;
      for (let row = 0; row <= rows; row++) {
        const t = row / rows;
        const curve = .065 + .97 * Math.sqrt(t) + .24 * (1 - Math.exp(-t * 11)) + t * t * .75;
        const taper = 1 - .30 * t + .09 * Math.sin(t * 23 + ribbon.phase);
        const meander = Math.sin(t * 14 + seed + ribbon.phase) * .10 * t;
        for (let column = 0; column <= columns; column++) {
          const u = column / columns;
          const across = width * (ribbon.offset + (u - .5) * ribbon.width * taper) + meander;
          const p = point(curve, across, -drop * t);
          push3(data.falls.p, p);
          data.falls.uv.push(u, t);
          data.falls.seed.push(seed + ribbon.phase);
          data.falls.strength.push(ribbon.strength);
          push3(data.falls.tangent, tangent);
          push3(data.falls.outward, outward);
        }
      }
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const a = base + row * (columns + 1) + column;
          const b = a + columns + 1;
          data.falls.indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }

    // Irregular little spring basin immediately before the lip.
    const basinBase = data.pools.p.length / 3;
    push3(data.pools.p, point(-1.55, 0, .065));
    data.pools.uv.push(0, 0);
    data.pools.seed.push(seed);
    const segments = 44;
    for (let n = 0; n <= segments; n++) {
      const angle = n / segments * Math.PI * 2;
      const radius = 1 + .10 * Math.sin(angle * 5 + seed) + .045 * Math.sin(angle * 9);
      const a = Math.cos(angle) * 1.05 * radius;
      const b = Math.sin(angle) * width * .66 * radius;
      push3(data.pools.p, point(-1.55 + a, b, .065));
      data.pools.uv.push(a, b);
      data.pools.seed.push(seed);
      if (n < segments) data.pools.indices.push(basinBase, basinBase + n + 1, basinBase + n + 2);
    }
    const streamBase = data.pools.p.length / 3;
    for (let n = 0; n <= 20; n++) {
      const t = n / 20;
      const along = -1.65 + 1.82 * t;
      const bend = Math.sin(t * Math.PI) * .13;
      for (let side = 0; side < 2; side++) {
        const across = bend + (side - .5) * width * (.74 + t * .48);
        push3(data.pools.p, point(along, across, .075 - .14 * Math.pow(t, 8)));
        data.pools.uv.push(along + 1.55, across);
        data.pools.seed.push(seed);
      }
      if (n < 20) {
        const a = streamBase + n * 2;
        data.pools.indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    for (let i = 0; i < 145; i++) {
      const p = point(.12 + rand() * .25, (rand() - .5) * width, .03);
      push3(drops.p, p);
      push3(drops.dir, outward);
      drops.fall.push(drop);
      drops.phase.push(rand());
      drops.spread.push((rand() - .5) * 1.6);
      drops.size.push(.9 + rand() * 1.7);
    }
    for (let i = 0; i < 44; i++) {
      const spray = i >= 28;
      const along = spray ? .08 + rand() * .24 : -.70 + rand() * .45;
      const p = point(along, (rand() - .5) * width * 1.02, .11 + rand() * .07);
      push3(foam.p, p);
      push3(foam.dir, outward);
      foam.size.push(.9 + rand() * 1.6);
      foam.phase.push(rand());
      foam.spread.push((rand() - .5) * 1.3);
      foam.spray.push(spray ? 1 : 0);
    }
    for (let i = 0; i < 19; i++) {
      const p = point(1.7 + rand() * 1.8, (rand() - .5) * 3.4, -drop * (.82 + rand() * .16));
      push3(mist.p, p);
      push3(mist.dir, outward);
      mist.phase.push(rand() * Math.PI * 2);
      mist.size.push(22 + rand() * 27);
    }
  });

  const geometry = (vertices, extra = {}) => {
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    for (const [name, [values, size]] of Object.entries(extra)) {
      result.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
    }
    return result;
  };
  const waterfallGeometry = geometry(data.falls.p, {
    uv: [data.falls.uv, 2], aSeed: [data.falls.seed, 1], aStrength: [data.falls.strength, 1],
    aTangent: [data.falls.tangent, 3], aOutward: [data.falls.outward, 3],
  });
  waterfallGeometry.setIndex(data.falls.indices);
  const waterfallMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      uniform float uTime;
      attribute float aSeed, aStrength;
      attribute vec3 aTangent;
      attribute vec3 aOutward;
      varying vec2 vUv;
      varying float vSeed, vStrength, vCloudFade;
      void main() {
        vUv = uv; vSeed = aSeed; vStrength = aStrength;
        vec3 p = position;
        float flutter = sin(uv.y * 39.0 - uTime * 3.4 + aSeed);
        p += aTangent * flutter * (.015 + uv.y * .055);
        p += aOutward * sin(uv.y * 56.0 - uTime * 4.2 + uv.x * 3.0) * .024;
        vCloudFade = smoothstep(-24.5, -16.5, (modelMatrix * vec4(p, 1.0)).y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      varying float vSeed, vStrength, vCloudFade;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float x = vUv.x;
        float y = vUv.y;
        float flow = y * 16.0 - uTime * .95;
        float flute = sin(x * 40.0 + sin(flow * 2.1 + vSeed) * .8 + vSeed);
        float threads = pow(max(0.0, flute), 12.0);
        float fineThreads = pow(max(0.0, sin(x * 81.0 + vSeed * 2.7 + sin(flow * 1.5) * .45)), 19.0);
        float sheen = .5 + .5 * sin(flow * 3.7 + x * 11.0 + vSeed);
        float pearl = pow(sheen, 10.0) * (.35 + threads);
        // Long pulses descend with the water, breaking the continuous highlights.
        float pulse = pow(.5 + .5 * sin(y * 29.0 - uTime * 3.5 + vSeed), 7.0);
        float edge = smoothstep(0.0, .09, x) * (1.0 - smoothstep(.91, 1.0, x));
        float fade = (1.0 - smoothstep(.70, 1.0, y)) * vCloudFade;
        float churn = noise(vec2(x * 13.0 + vSeed, y * 180.0 - uTime * 2.7));
        float topFoam = (1.0 - smoothstep(.0, .065, y)) * (.16 + smoothstep(.35, .78, churn) * .70);
        float detail = threads * .36 + fineThreads * .10 + pearl * .18 + pulse * .09;
        float alpha = edge * fade * (.34 + detail + topFoam * .44) * vStrength;
        vec3 water = mix(vec3(.095, .64, .69), vec3(.066, .45, .63), uNight);
        vec3 lit = mix(vec3(.86, .98, .92), vec3(.57, .89, 1.0), uNight);
        vec3 color = mix(water, lit, clamp(.26 + threads * .38 + fineThreads * .15 + pearl * .22 + pulse * .12 + topFoam, 0.0, 1.0));
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const waterfallMesh = new THREE.Mesh(waterfallGeometry, waterfallMaterial);
  waterfallMesh.renderOrder = 2;
  group.add(waterfallMesh);

  const poolGeometry = geometry(data.pools.p, { uv: [data.pools.uv, 2], aSeed: [data.pools.seed, 1] });
  poolGeometry.setIndex(data.pools.indices);
  const poolMaterial = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
    vertexShader: `
      attribute float aSeed;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv; vSeed = aSeed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      varying float vSeed;
      float ring(float radius, float phase) {
        float t = fract(uTime * .13 + phase);
        float front = .10 + t * 1.18;
        float crest = 1.0 - smoothstep(.016, .048, abs(radius - front));
        return crest * sin(t * 3.14159265) * (1.0 - smoothstep(.85, 1.30, radius));
      }
      void main() {
        float radius = length(vUv * vec2(1.0, 1.65));
        float ripple = sin(radius * 22.0 - uTime * 2.3 + vSeed);
        float circles = ring(radius, vSeed) + ring(radius, vSeed + .50);
        float glint = pow(max(0.0, sin(vUv.y * 38.0 + sin(vUv.x * 7.0 - uTime) * 1.2)), 16.0);
        float running = pow(.5 + .5 * sin(vUv.x * 20.0 - uTime * 2.5 + vUv.y * 4.0), 8.0);
        vec3 color = mix(vec3(.12, .56, .53), vec3(.09, .35, .43), uNight);
        color += vec3(.19, .30, .26) * (.30 + ripple * .10 + glint * .40 + circles * .78 + running * .13);
        gl_FragColor = vec4(color, .84);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const pools = new THREE.Mesh(poolGeometry, poolMaterial);
  pools.renderOrder = 1;
  group.add(pools);

  function addSpray(geometry, order, shaders) {
    const material = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, ...shaders });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = order;
    group.add(points);
  }
  const dropletGeometry = geometry(drops.p, {
    aDir: [drops.dir, 3], aDrop: [drops.fall, 1], aPhase: [drops.phase, 1],
    aSpread: [drops.spread, 1], aSize: [drops.size, 1],
  });
  addSpray(dropletGeometry, 3, {
    vertexShader: `
      uniform float uTime;
      attribute vec3 aDir;
      attribute float aDrop, aPhase, aSpread, aSize;
      varying float vAlpha;
      void main() {
        float t = fract(uTime * (.21 + aSize * .014) + aPhase);
        float gravity = t * t;
        vec3 p = position;
        p.y -= aDrop * gravity;
        p += aDir * (.15 + 2.2 * t);
        p += vec3(aDir.z, 0.0, -aDir.x) * (aSpread * t * (1.0 + t * .55) + sin(t * 15.0 + aPhase * 9.0) * .035);
        vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp(aSize * 75.0 / max(1.0, -viewPosition.z), .75, 4.0);
        float sparkle = .72 + .28 * sin(uTime * 3.1 + aPhase * 23.0);
        float cloudFade = smoothstep(-24.5, -16.5, (modelMatrix * vec4(p, 1.0)).y);
        vAlpha = sin(t * 3.14159) * (1.0 - smoothstep(.65, 1.0, gravity)) * sparkle * .75 * cloudFade;
      }
    `,
    fragmentShader: `
      uniform float uNight;
      varying float vAlpha;
      void main() {
        vec2 p = (gl_PointCoord - .5) * vec2(2.1, 1.2);
        float alpha = (1.0 - smoothstep(.20, .52, length(p))) * vAlpha;
        gl_FragColor = vec4(mix(vec3(.92,1.02,.98), vec3(.63,.93,1.12),uNight), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mistGeometry = geometry(mist.p, {
    aPhase: [mist.phase, 1], aSize: [mist.size, 1], aDir: [mist.dir, 3],
  });
  addSpray(mistGeometry, 4, {
    vertexShader: `
      uniform float uTime;
      attribute float aPhase, aSize;
      attribute vec3 aDir;
      varying float vAlpha, vPhase;
      void main() {
        vec3 p = position + aDir * sin(uTime * .13 + aPhase) * .65;
        p += vec3(aDir.z, 0.0, -aDir.x) * sin(uTime * .11 + aPhase * 1.7) * .48;
        p.y += sin(uTime * .19 + aPhase) * .35 + sin(uTime * .09 + aPhase) * .18;
        vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = aSize * (1.0 + .13 * sin(uTime * .17 + aPhase)) * 68.0 / max(1.0, -viewPosition.z);
        vAlpha = .055 + .022 * sin(uTime * .21 + aPhase);
        vPhase = aPhase;
      }
    `,
    fragmentShader: `
      uniform float uNight, uTime;
      varying float vAlpha, vPhase;
      void main() {
        vec2 p = (gl_PointCoord - .5) * 2.0;
        p.y *= 1.18;
        p.x += sin(p.y * 3.0 + vPhase + uTime * .14) * .07;
        float distanceToCenter = length(p);
        float alpha = exp(-distanceToCenter * distanceToCenter * 4.5) *
          (1.0 - smoothstep(.65, 1.0, distanceToCenter)) * vAlpha;
        gl_FragColor = vec4(mix(vec3(.88,.98,.96),vec3(.30,.50,.65),uNight),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const foamGeometry = geometry(foam.p, {
    aSize: [foam.size, 1], aPhase: [foam.phase, 1], aDir: [foam.dir, 3],
    aSpread: [foam.spread, 1], aSpray: [foam.spray, 1],
  });
  addSpray(foamGeometry, 3, {
    vertexShader: `
      uniform float uTime;
      attribute float aSize, aPhase, aSpread, aSpray;
      attribute vec3 aDir;
      varying float vAlpha, vSpray;
      void main() {
        float t = fract(uTime * mix(.27, .52, aSpray) + aPhase);
        vec3 p = position;
        p += aDir * t * mix(.72, .67, aSpray);
        p += vec3(aDir.z, 0.0, -aDir.x) * aSpread * t * mix(.09, .38, aSpray);
        p.y += mix(.025 * sin(t * 6.28318), 1.3 * t - 1.35 * t * t, aSpray);
        vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp(aSize * mix(80.0, 69.0, aSpray) / max(1.0, -viewPosition.z), .85, 4.5);
        vAlpha = sin(t * 3.14159265) * mix(.63, .46, aSpray);
        vSpray = aSpray;
      }
    `,
    fragmentShader: `
      uniform float uNight;
      varying float vAlpha, vSpray;
      void main() {
        vec2 p = (gl_PointCoord - .5) * mix(vec2(1.0), vec2(1.38, .92), vSpray);
        float radius = length(p);
        float core = 1.0 - smoothstep(.13, .50, radius);
        float bubble = 1.0 - smoothstep(.055, .16, abs(radius - .27));
        float alpha = mix(core * .65 + bubble * .35, core, vSpray) * vAlpha;
        gl_FragColor = vec4(mix(vec3(.98,1.07,1.),vec3(.70,.98,1.1),uNight),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  return {
    group,
    update(time, night = 0) {
      uniforms.uTime.value = time;
      uniforms.uNight.value = Math.max(0, Math.min(1, night));
    },
  };
}
