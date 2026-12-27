import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { createSoftDiscTexture } from "./textures.js";

function panel(scene, width, height, position, color, intensity = 1) {
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color[0] * intensity, color[1] * intensity, color[2] * intensity),
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.copy(position);
  mesh.lookAt(0, 0, 0);
  scene.add(mesh);
  return mesh;
}

export function createHangarEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x000000);

  const room = new THREE.Mesh(
    new THREE.SphereGeometry(120, 24, 12),
    new THREE.MeshBasicMaterial({
      color: 0x151b25,
      side: THREE.BackSide,
      toneMapped: false,
    }),
  );
  envScene.add(room);

  panel(envScene, 76, 38, new THREE.Vector3(0, 54, 6), [0.92, 0.96, 1], 1.9);
  panel(envScene, 6, 52, new THREE.Vector3(-46, 6, 14), [0.78, 0.9, 1], 1.9);
  panel(envScene, 4, 46, new THREE.Vector3(44, 2, -8), [1, 0.88, 0.75], 1.35);
  panel(envScene, 36, 12, new THREE.Vector3(8, 14, -54), [0.8, 0.9, 1], 1.45);
  panel(envScene, 30, 7, new THREE.Vector3(-6, -16, -48), [1, 0.7, 0.4], 0.7);
  panel(envScene, 26, 7, new THREE.Vector3(0, -42, 16), [0.6, 0.78, 1], 0.45);
  panel(envScene, 3.5, 30, new THREE.Vector3(22, -8, 44), [0.7, 0.86, 1], 1.8);
  panel(envScene, 3, 24, new THREE.Vector3(-24, 10, 44), [1, 0.78, 0.5], 1.0);
  panel(envScene, 34, 3, new THREE.Vector3(-18, 32, 46), [0.9, 0.95, 1], 1.8);
  panel(envScene, 32, 3, new THREE.Vector3(18, 30, -44), [1, 0.75, 0.45], 1.0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.04, 0.1, 240, { size: 128 });
  pmrem.dispose();

  envScene.traverse((object) => {
    if (object.isMesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });

  return target.texture;
}

export function createStudioLights(scene) {
  RectAreaLightUniformsLib.init();

  const key = new THREE.SpotLight(0xfff5eb, 7400, 280, 0.46, 0.7, 2);
  key.position.set(-32, 48, 56);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 20;
  key.shadow.camera.far = 240;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2;
  scene.add(key, key.target);

  const rimCyan = new THREE.SpotLight(0x9fd6ff, 1650, 240, 0.52, 0.9, 2);
  rimCyan.position.set(42, 22, -44);
  rimCyan.target.position.set(0, 2, 0);
  scene.add(rimCyan, rimCyan.target);

  const rimAmber = new THREE.SpotLight(0xffc79a, 1260, 230, 0.52, 0.95, 2);
  rimAmber.position.set(-44, -12, -30);
  rimAmber.target.position.set(0, 0, 0);
  scene.add(rimAmber, rimAmber.target);

  const strip = new THREE.RectAreaLight(0xdfeaff, 3.4, 42, 16);
  strip.position.set(20, 20, 38);
  strip.lookAt(0, 0, 0);
  scene.add(strip);

  const frontFill = new THREE.RectAreaLight(0xd6e6f5, 4.55, 46, 22);
  frontFill.position.set(16, 18, 46);
  frontFill.lookAt(-2, -2, 0);
  scene.add(frontFill);

  const under = new THREE.PointLight(0x77ccff, 640, 120, 2);
  under.position.set(0, -26, 6);
  scene.add(under);

  const kicker = new THREE.PointLight(0xffa957, 260, 90, 2);
  kicker.position.set(-22, -6, 30);
  scene.add(kicker);

  const backFill = new THREE.PointLight(0xcfe2ff, 900, 200, 2);
  backFill.position.set(28, 34, -60);
  scene.add(backFill);

  const hemi = new THREE.HemisphereLight(0x7f95ad, 0x1d1810, 0.86);
  scene.add(hemi);
  const edge = new THREE.DirectionalLight(0xb7dcff,1.12);
  edge.position.set(-5,4,-3);
  scene.add(edge);

  return { key, rimCyan, rimAmber, strip, frontFill, under, kicker, backFill, hemi };
}

export function createBackground(scene) {
  const geometry = new THREE.SphereGeometry(320, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDirection;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        vec3 d = normalize(vDirection);
        float horizon = smoothstep(-0.7, 0.75, d.y);
        vec3 color = mix(vec3(0.0018, 0.0022, 0.003), vec3(0.008, 0.0092, 0.011), horizon);

        float cyanGlow = pow(max(dot(d, normalize(vec3(0.55, -0.18, 0.55))), 0.0), 8.0);
        float amberGlow = pow(max(dot(d, normalize(vec3(-0.6, -0.24, 0.42))), 0.0), 10.0);
        float halo = pow(max(dot(d, normalize(vec3(-0.34, -0.28, -1.0))), 0.0), 6.0);
        float topGlow = pow(max(dot(d, normalize(vec3(-0.2, 0.9, 0.25))), 0.0), 7.0);

        color += vec3(0.004, 0.012, 0.02) * cyanGlow;
        color += vec3(0.018, 0.009, 0.003) * amberGlow;
        color += vec3(0.007, 0.015, 0.025) * halo;
        color += vec3(0.006, 0.007, 0.008) * topGlow;

        float grain = hash(gl_FragCoord.xy) - 0.5;
        color += grain * 0.0016;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  const sky = new THREE.Mesh(geometry, material);
  sky.frustumCulled = false;
  // Keep the viewer inside the dome even when the full model pulls back.
  sky.onBeforeRender = (_renderer, _scene, camera) => {
    const distance = camera.position.length();
    sky.position.copy(camera.position).multiplyScalar(Math.max(0, 1 - 225 / Math.max(distance, 1)));
    sky.updateMatrixWorld();
  };
  scene.add(sky);
  return sky;
}

export function createDust() {
  const count = 120;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phase = new Float32Array(count);
  let seed = 4211;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const radius = 24 + random() * 78;
    const angle = random() * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (random() - 0.42) * 100;
    positions[i * 3 + 2] = -30 + random() * 76;
    sizes[i] = 0.22 + random() * 0.7;
    phase[i] = random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMap: { value: createSoftDiscTexture(64) },
      uColor: { value: new THREE.Color(0x9fd4ff) },
      uOpacity: { value: 0.2 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * 0.1 + aPhase) * 0.85;
        pos.x += cos(uTime * 0.06 + aPhase * 1.7) * 0.6;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (230.0 / max(20.0, -mv.z)) * 2.4;
        vAlpha = 0.24 + 0.76 * (0.5 + 0.5 * sin(uTime * 0.5 + aPhase * 3.1));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * uOpacity * vAlpha;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;
  return points;
}

export function createGroundGrid() {
  const group = new THREE.Group();
  group.position.y = -30;

  const lineMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0x3f86b8) },
      uOpacity: { value: 0.15 },
      uRadius: { value: 54 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPosition;
      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uRadius;
      varying vec3 vPosition;
      void main() {
        float dist = length(vPosition.xz);
        float fade = pow(1.0 - clamp(dist / uRadius, 0.0, 1.0), 1.6);
        gl_FragColor = vec4(uColor, fade * uOpacity);
      }
    `,
  });

  const rings = [];
  for (let radius = 6; radius <= 54; radius += 6) {
    const points = [];
    const segments = 64;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    rings.push(new THREE.Line(geometry, lineMaterial));
  }

  const spokes = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    spokes.push(
      new THREE.Vector3(Math.cos(angle) * 5, 0, Math.sin(angle) * 5),
      new THREE.Vector3(Math.cos(angle) * 54, 0, Math.sin(angle) * 54),
    );
  }
  const spokeGeometry = new THREE.BufferGeometry().setFromPoints(spokes);
  rings.push(new THREE.LineSegments(spokeGeometry, lineMaterial));

  const dashMaterial = lineMaterial.clone();
  dashMaterial.uniforms.uOpacity.value = 0.22;
  dashMaterial.uniforms.uColor.value = new THREE.Color(0xff9a4a);
  const dashes = [];
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const inner = 44.5;
    const outer = 50;
    dashes.push(
      new THREE.Vector3(Math.cos(angle) * inner, 0, Math.sin(angle) * inner),
      new THREE.Vector3(Math.cos(angle) * outer, 0, Math.sin(angle) * outer),
    );
  }
  const dashGeometry = new THREE.BufferGeometry().setFromPoints(dashes);
  const dashRing = new THREE.LineSegments(dashGeometry, dashMaterial);
  group.add(...rings, dashRing);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(46, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0x2f7fb8) },
        uOpacity: { value: 0.1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float dist = length(vUv - 0.5) * 2.0;
          float fade = pow(1.0 - clamp(dist, 0.0, 1.0), 2.4);
          gl_FragColor = vec4(uColor, fade * uOpacity);
        }
      `,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  group.add(glow);

  group.userData.update = (elapsed) => {
    dashRing.rotation.y = elapsed * 0.06;
    const breathe = 0.14 + 0.05 * Math.sin(elapsed * 0.8);
    glow.material.uniforms.uOpacity.value = breathe;
    lineMaterial.uniforms.uOpacity.value = 0.14 + 0.03 * Math.sin(elapsed * 0.8 + 1.2);
  };

  return group;
}
