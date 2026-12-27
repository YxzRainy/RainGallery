/**
 * Procedural deep-space backdrop and a quiet sea of mist.
 * No images, textures, models, or dependencies beyond the supplied THREE module.
 */
export function createAtmosphere(THREE, {mobile = false} = {}) {
  const group = new THREE.Group();
  group.name = 'Procedural atmosphere';
  const uniforms = {uTime: {value: 0}};
  const pixelRatio = Math.min(globalThis.devicePixelRatio || 1, 2);
  const materials = [];
  const geometries = [];
  let seed = 817322;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const noise = /* glsl */ `
    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    float noise3(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
                     mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                     mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p) {
      float n = 0.0;
      float weight = 0.5;
      for (int i = 0; i < ${mobile ? '4' : '5'}; i++) {
        n += weight * noise3(p);
        p = p * 2.07 + vec3(8.1, 13.7, 5.3);
        weight *= 0.5;
      }
      return n;
    }
  `;

  // The entire dome follows the camera: stars retain their immense distance.
  const firmament = new THREE.Group();
  firmament.name = 'Infinite celestial sphere';
  group.add(firmament);
  const skyGeometry = new THREE.SphereGeometry(650, 32, 20);
  geometries.push(skyGeometry);
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vDirection;
      ${noise}
      void main() {
        vec3 d = normalize(vDirection);
        float altitude = smoothstep(-0.5, 0.75, d.y);
        vec3 color = mix(vec3(0.012, 0.027, 0.064), vec3(0.0038, 0.009, 0.029), altitude);
        vec3 galaxyNormal = normalize(vec3(0.60, 0.58, -0.55));
        float bandDistance = abs(dot(d, galaxyNormal));
        float broadBand = exp(-bandDistance * bandDistance * 11.0);
        float fineBand = exp(-bandDistance * bandDistance * 65.0);
        vec3 q = d * 4.8 + vec3(uTime * 0.0007, 0.0, uTime * 0.00035);
        float turbulence = fbm(q + fbm(q * 1.7) * 1.7);
        float threads = fbm(q * 4.8 + vec3(turbulence * 3.0));
        float clouds = smoothstep(0.30, 0.71, turbulence);
        float detail = smoothstep(0.35, 0.66, threads);
        vec3 violet = vec3(0.055, 0.030, 0.105);
        vec3 blue = vec3(0.018, 0.095, 0.140);
        vec3 nebulaColor = mix(violet, blue, smoothstep(0.23, 0.72, fbm(q * 0.63 + 43.0)));
        color += nebulaColor * broadBand * clouds * 0.55;
        color += vec3(0.045, 0.075, 0.125) * fineBand * detail * 0.62;
        // Fine dark lanes stop the galaxy becoming one flat luminous stripe.
        color *= 1.0 - smoothstep(0.49, 0.66, threads) * fineBand * 0.48;
        float halo = exp(-pow(length(d - normalize(vec3(-0.52, 0.10, -0.85))), 2.0) * 3.0);
        color += vec3(0.003, 0.010, 0.018) * halo;
        gl_FragColor = vec4(color * 0.87, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  materials.push(skyMaterial);
  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  firmament.add(sky);

  const starCount = mobile ? 3000 : 6800;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starHeroes = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = random() * Math.PI * 2;
    const y = random() * 2 - 1;
    const radius = 440 + random() * 150;
    const planar = Math.sqrt(1 - y * y);
    starPositions.set([Math.cos(theta) * planar * radius, y * radius, Math.sin(theta) * planar * radius], i * 3);
    const temperature = random();
    const brightness = 0.62 + Math.pow(random(), 2.1) * 1.65;
    const color = temperature < 0.16 ? [1.0, 0.71, 0.48] : temperature > 0.76 ? [0.46, 0.71, 1.0] : [0.77, 0.88, 1.0];
    starColors.set(color.map((component) => component * brightness), i * 3);
    const sizeSample = random();
    starSizes[i] = (0.8 + Math.pow(sizeSample, 3.4) * 2.2 + Math.max(0, sizeSample - 0.985) * 66) * pixelRatio;
    starPhases[i] = random() * Math.PI * 2;
    starHeroes[i] = 0;
  }
  // A handful of restrained pinpricks with diffraction, rather than a field of giant stars.
  const heroDirections = [
    [-0.90, 0.08, -0.38], [-0.17, 0.10, -0.85], [0.72, 0.45, -0.79],
    [-0.77, 0.24, 0.53], [0.16, 0.81, 0.69], [0.85, 0.17, 0.42],
  ];
  heroDirections.forEach((direction, i) => {
    const v = new THREE.Vector3(...direction).normalize().multiplyScalar(530);
    starPositions.set(v.toArray(), i * 3);
    starSizes[i] = (18 + random() * 9) * pixelRatio;
    starColors.set([1.05, 1.45, 1.85], i * 3);
    starHeroes[i] = 1;
  });
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
  starGeometry.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeometry.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeometry.setAttribute('aHero', new THREE.BufferAttribute(starHeroes, 1));
  geometries.push(starGeometry);
  const starMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aColor;
      attribute float aSize, aPhase, aHero;
      varying vec3 vColor;
      varying float vHero;
      void main() {
        vColor = aColor * (0.90 + 0.10 * sin(uTime * 0.38 + aPhase));
        vHero = aHero;
        gl_PointSize = aSize;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vHero;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float radius = length(p);
        float soft = exp(-radius * radius * 2.8) * (1.0 - smoothstep(0.76, 1.0, radius));
        float heroCore = exp(-radius * 15.0);
        float halo = exp(-radius * 6.5) * 0.19;
        float rays = (exp(-abs(p.x) * 70.0) + exp(-abs(p.y) * 70.0)) * pow(max(0.0, 1.0 - radius), 2.6) * 0.27;
        float alpha = min(1.0, mix(soft, heroCore + halo + rays, vHero));
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(vColor * (1.0 + vHero * 0.6), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  materials.push(starMaterial);
  const stars = new THREE.Points(starGeometry, starMaterial);
  stars.renderOrder = -990;
  stars.frustumCulled = false;
  firmament.add(stars);

  // Thin horizontal cloud sheets give the floating city a luminous, very deep floor.
  const cloudGeometry = new THREE.PlaneGeometry(1, 1);
  cloudGeometry.rotateX(-Math.PI / 2);
  geometries.push(cloudGeometry);
  const sheets = [];
  [
    {y: -18.5, size: 230, opacity: 0.24, offset: 3.1, color: 0x285176},
    {y: -28, size: 310, opacity: 0.29, offset: 27.3, color: 0x1d355b},
    {y: -41, size: 430, opacity: 0.29, offset: 83.7, color: 0x17284a},
  ].forEach((layer, i) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...uniforms,
        uOffset: {value: layer.offset},
        uOpacity: {value: layer.opacity},
        uColor: {value: new THREE.Color(layer.color)},
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime, uOffset, uOpacity;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vWorld;
        ${noise}
        void main() {
          vec2 p = vWorld.xz;
          vec3 q = vec3(p.x * 0.019 + uTime * 0.003, uOffset, p.y * 0.025 + uTime * 0.0014);
          float large = fbm(q);
          float detail = fbm(q * 3.2 + 11.0);
          float density = smoothstep(0.26, 0.68, large * 0.72 + detail * 0.28);
          float islandHole = smoothstep(0.83, 1.68, length(p / vec2(37.0, 28.0)));
          float edge = 1.0 - smoothstep(0.30, 0.51, length(vUv - 0.5));
          float opacity = density * islandHole * edge * uOpacity;
          if (opacity < 0.002) discard;
          vec3 color = uColor * (0.70 + density * 0.95);
          float cityGlow = exp(-length(p / vec2(45.0, 35.0)) * 1.6);
          color += vec3(0.12, 0.065, 0.022) * cityGlow * density;
          gl_FragColor = vec4(color, opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    materials.push(material);
    const sheet = new THREE.Mesh(cloudGeometry, material);
    sheet.position.y = layer.y;
    sheet.scale.setScalar(layer.size);
    sheet.renderOrder = -20 - i;
    sheet.frustumCulled = false;
    sheets.push(sheet);
    group.add(sheet);
  });

  // One instanced draw for distant mist ribbons. Camera-facing ellipses never form opaque spheres.
  const banks = [
    [-104, -15, -102, 150, 24, 4.0],
    [66, -13, -120, 160, 19, 17.0],
    [-124, -24, 4, 133, 27, 32.0],
    [118, -22, 13, 155, 26, 46.0],
    [-83, -32, 95, 122, 21, 68.0],
    [87, -33, 106, 130, 24, 90.0],
  ];
  const bankGeometry = new THREE.InstancedBufferGeometry();
  bankGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  bankGeometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5,-0.5,0, 0.5,-0.5,0, 0.5,0.5,0, -0.5,0.5,0], 3));
  bankGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 1,0, 1,1, 0,1], 2));
  bankGeometry.setAttribute('aCenter', new THREE.InstancedBufferAttribute(new Float32Array(banks.flatMap((b) => b.slice(0, 3))), 3));
  bankGeometry.setAttribute('aScale', new THREE.InstancedBufferAttribute(new Float32Array(banks.flatMap((b) => b.slice(3, 5))), 2));
  bankGeometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(banks.map((b) => b[5])), 1));
  bankGeometry.instanceCount = banks.length;
  geometries.push(bankGeometry);
  const bankMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aCenter;
      attribute vec2 aScale;
      attribute float aSeed;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv; vSeed = aSeed;
        vec3 center = aCenter + vec3(sin(uTime * 0.018 + aSeed) * 3.0, sin(uTime * 0.027 + aSeed) * 0.7, 0.0);
        vec4 view = modelViewMatrix * vec4(center, 1.0);
        view.xy += position.xy * aScale;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      ${noise}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float edge = pow(max(0.0, 1.0 - dot(p, p)), 1.7);
        float density = fbm(vec3(vUv.x * 5.0 + uTime * 0.004, vUv.y * 3.8, vSeed));
        float alpha = edge * smoothstep(0.19, 0.73, density) * 0.16;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(mix(vec3(0.039, 0.070, 0.125), vec3(0.12, 0.19, 0.27), density), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  materials.push(bankMaterial);
  const cloudBanks = new THREE.Mesh(bankGeometry, bankMaterial);
  cloudBanks.frustumCulled = false;
  cloudBanks.renderOrder = -15;
  group.add(cloudBanks);

  // Small drifting veils wrap the city's rim at several depths, with only a little lantern warmth.
  // These remain below the skyline so the whale and its complete silhouette stay unobstructed.
  const nearBanks = [
    [-30, -14, 8, 24, 6, 108.3, 0.33, 0.45],
    [28, -16, -2, 25, 7, 127.8, 0.32, 0.28],
    [-18, -23, 17, 28, 8, 149.2, 0.35, 0.13],
    [18, -22, 20, 24, 7, 162.5, 0.34, 0.24],
    [-22, -11.8, -24, 23, 5, 185.6, 0.30, 0.39],
    [5, -16, -25, 22, 5, 207.9, 0.30, 0.43],
    [3, -29, 5, 30, 8, 233.1, 0.32, 0.10],
  ];
  const nearCloudGeometry = bankGeometry.clone();
  nearCloudGeometry.setAttribute('aCenter', new THREE.InstancedBufferAttribute(new Float32Array(nearBanks.flatMap((b) => b.slice(0, 3))), 3));
  nearCloudGeometry.setAttribute('aScale', new THREE.InstancedBufferAttribute(new Float32Array(nearBanks.flatMap((b) => b.slice(3, 5))), 2));
  nearCloudGeometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(nearBanks.map((b) => b[5])), 1));
  nearCloudGeometry.setAttribute('aOpacity', new THREE.InstancedBufferAttribute(new Float32Array(nearBanks.map((b) => b[6])), 1));
  nearCloudGeometry.setAttribute('aWarmth', new THREE.InstancedBufferAttribute(new Float32Array(nearBanks.map((b) => b[7])), 1));
  nearCloudGeometry.instanceCount = nearBanks.length;
  geometries.push(nearCloudGeometry);
  const nearCloudMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aCenter;
      attribute vec2 aScale;
      attribute float aSeed, aOpacity, aWarmth;
      varying vec2 vUv;
      varying float vSeed, vOpacity, vWarmth;
      void main() {
        vUv = uv; vSeed = aSeed; vOpacity = aOpacity; vWarmth = aWarmth;
        vec3 center = aCenter + vec3(sin(uTime * 0.032 + aSeed) * 0.9, sin(uTime * 0.045 + aSeed) * 0.25, cos(uTime * 0.025 + aSeed) * 0.5);
        vec4 view = modelViewMatrix * vec4(center, 1.0);
        view.xy += position.xy * aScale;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed, vOpacity, vWarmth;
      ${noise}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float edge = pow(max(0.0, 1.0 - dot(p, p)), 1.25);
        vec3 q = vec3(vUv.x * 4.2 + uTime * 0.006, vUv.y * 2.8, vSeed);
        float density = fbm(q + vec3(fbm(q * 1.3) * 1.2));
        float wisps = smoothstep(0.20, 0.59, density);
        float alpha = edge * wisps * vOpacity;
        if (alpha < 0.002) discard;
        vec3 color = mix(vec3(0.062, 0.106, 0.159), vec3(0.154, 0.204, 0.258), wisps);
        float lantern = pow(max(0.0, 1.0 - length(p * vec2(0.8, 0.65))), 1.6) * vWarmth;
        color += vec3(0.23, 0.115, 0.025) * lantern;
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  materials.push(nearCloudMaterial);
  const nearClouds = new THREE.Mesh(nearCloudGeometry, nearCloudMaterial);
  nearClouds.name = 'Lantern-lit city veils';
  nearClouds.frustumCulled = false;
  nearClouds.renderOrder = -10;
  group.add(nearClouds);

  const moteCount = mobile ? 58 : 125;
  const motePositions = new Float32Array(moteCount * 3);
  const moteParams = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions.set([(random() - 0.5) * 230, random() * 100 - 17, (random() - 0.5) * 210], i * 3);
    moteParams.set([random() * Math.PI * 2, 0.7 + random() * 1.9, random()], i * 3);
  }
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeometry.setAttribute('aParams', new THREE.BufferAttribute(moteParams, 3));
  geometries.push(moteGeometry);
  const moteMaterial = new THREE.ShaderMaterial({
    uniforms: {...uniforms, uPixelRatio: {value: pixelRatio}},
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uPixelRatio;
      attribute vec3 aParams;
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.04 + aParams.x) * 1.6;
        p.y += sin(uTime * 0.07 + aParams.x * 2.0) * 1.1;
        p.z += cos(uTime * 0.035 + aParams.x) * 1.9;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aParams.y * 145.0 / max(1.0, -mv.z), 0.5, 3.5) * uPixelRatio;
        vAlpha = (0.16 + 0.19 * sin(uTime * 0.5 + aParams.x) * sin(uTime * 0.5 + aParams.x)) * smoothstep(3.0, 20.0, -mv.z);
        vColor = mix(vec3(0.20, 0.65, 1.0), vec3(1.0, 0.72, 0.32), step(0.92, aParams.z));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float alpha = pow(max(0.0, 1.0 - d), 2.0) * vAlpha;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(vColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  materials.push(moteMaterial);
  const motes = new THREE.Points(moteGeometry, moteMaterial);
  motes.frustumCulled = false;
  group.add(motes);

  return {
    group,
    sky,
    stars,
    cloudBanks,
    nearClouds,
    update(time, camera) {
      uniforms.uTime.value = time;
      if (camera) firmament.position.copy(camera.position);
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      group.clear();
    },
  };
}
