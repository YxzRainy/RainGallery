(() => {
  // utils.js
  var THREE = GalleryEngine;
  var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  var smootherstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var GradientNoise = class {
    constructor(seed = 1337) {
      const random = mulberry32(seed);
      const p = new Uint8Array(512);
      const source = new Uint8Array(256);
      for (let i = 0; i < 256; i++) source[i] = i;
      for (let i = 255; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        const t = source[i];
        source[i] = source[j];
        source[j] = t;
      }
      for (let i = 0; i < 512; i++) p[i] = source[i & 255];
      this.p = p;
    }
    noise2(x, y) {
      const p = this.p;
      const xi = Math.floor(x) & 255;
      const yi = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
      const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      const grad = (hash, gx, gy) => {
        switch (hash & 7) {
          case 0:
            return gx + gy;
          case 1:
            return -gx + gy;
          case 2:
            return gx - gy;
          case 3:
            return -gx - gy;
          case 4:
            return gx;
          case 5:
            return -gx;
          case 6:
            return gy;
          default:
            return -gy;
        }
      };
      const aa = p[p[xi] + yi];
      const ab = p[p[xi] + yi + 1];
      const ba = p[p[xi + 1] + yi];
      const bb = p[p[xi + 1] + yi + 1];
      const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
      const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
      return lerp(x1, x2, v) * 0.72;
    }
    fbm(x, y, octaves = 4, lacunarity = 2.02, gain = 0.5) {
      let amp = 0.5;
      let freq = 1;
      let sum = 0;
      for (let i = 0; i < octaves; i++) {
        sum += amp * this.noise2(x * freq, y * freq);
        freq *= lacunarity;
        amp *= gain;
      }
      return sum;
    }
    ridged(x, y, octaves = 4) {
      let amp = 0.5;
      let freq = 1;
      let sum = 0;
      for (let i = 0; i < octaves; i++) {
        const n = 1 - Math.abs(this.noise2(x * freq, y * freq));
        sum += amp * n * n;
        freq *= 2.03;
        amp *= 0.5;
      }
      return sum;
    }
  };
  var noise = new GradientNoise(83117);
  function distanceToPolyline(x, z, points) {
    let min = Infinity;
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i];
      const [bx, bz] = points[i + 1];
      const vx = bx - ax;
      const vz = bz - az;
      const wx = x - ax;
      const wz = z - az;
      const t = clamp((wx * vx + wz * vz) / (vx * vx + vz * vz));
      const dx = x - (ax + vx * t);
      const dz = z - (az + vz * t);
      min = Math.min(min, Math.hypot(dx, dz));
    }
    return min;
  }
  function makeNoiseTexture(size = 512, seed = 9) {
    const random = mulberry32(seed);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const image = ctx.createImageData(size, size);
    const n = new GradientNoise(seed);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = x / size;
        const ny = y / size;
        const broad = n.fbm(nx * 7.5, ny * 7.5, 4) * 0.42;
        const fine = n.fbm(nx * 48 + 10, ny * 48 - 4, 3) * 0.22;
        const grit = (random() - 0.5) * 0.16;
        const value = clamp(0.81 + broad + fine + grit, 0.54, 1);
        const v = Math.round(value * 255);
        const i = (y * size + x) * 4;
        image.data[i] = v;
        image.data[i + 1] = v;
        image.data[i + 2] = v;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
  function makeSoftTexture(size = 128, inner = 0, falloff = 2.2) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size * 2 - 1;
        const v = (y + 0.5) / size * 2 - 1;
        const d = clamp(1 - Math.hypot(u, v));
        const a = Math.pow(d, falloff);
        const i = (y * size + x) * 4;
        image.data[i] = 255;
        image.data[i + 1] = 255;
        image.data[i + 2] = 255;
        image.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }

  // terrain.js
  var THREE2 = GalleryEngine;
  var WORLD = {
    seaLevel: 0,
    terrainMinX: -172,
    terrainMaxX: 172,
    terrainMinZ: -166,
    terrainMaxZ: 166,
    heightMapMin: -26,
    heightMapMax: 58,
    heightMapBounds: 170,
    lighthouse: { x: 60, z: -43 }
  };
  var PATH_POINTS = [
    [-12, 83],
    [-4, 63],
    [10, 43],
    [25, 25],
    [40, 9],
    [53, -10],
    [58, -30],
    [60, -43]
  ];
  var LX = WORLD.lighthouse.x;
  var LZ = WORLD.lighthouse.z;
  function coastline(theta) {
    return 1 + 0.055 * Math.sin(theta * 3 + 0.7) + 0.038 * Math.sin(theta * 5 - 1.35) + 0.027 * Math.sin(theta * 8 + 2.4) + 0.033 * noise.fbm(Math.cos(theta) * 2.2 + 9.2, Math.sin(theta) * 2.2 + 3.4, 3);
  }
  function baseHeight(x, z) {
    const theta = Math.atan2(z / 96, x / 119);
    const radius = Math.hypot(x / 119, z / 96);
    const shoreRadius = coastline(theta);
    const d = shoreRadius - radius;
    let h;
    if (d >= 0) {
      h = -0.82 + 5 * smootherstep(0, 0.3, d);
    } else {
      h = -0.82 - 15.5 * smootherstep(0, 0.62, -d);
    }
    const land = smootherstep(-0.028, 0.085, d);
    const relief = smoothstep(0.035, 0.26, d);
    const mainDx = (x + 32) / 59;
    const mainDz = (z - 10) / 53;
    const mainPeak = 34.5 * Math.exp(-(mainDx * mainDx + mainDz * mainDz) * 2.3);
    const shoulderDx = (x + 72) / 31;
    const shoulderDz = (z + 7) / 27;
    const shoulder = 19 * Math.exp(-(shoulderDx * shoulderDx + shoulderDz * shoulderDz) * 2.5);
    const northDx = (x + 30) / 42;
    const northDz = (z + 63) / 27;
    const northRidge = 10.5 * Math.exp(-(northDx * northDx + northDz * northDz) * 2.6);
    const knollDx = (x + 3) / 29;
    const knollDz = (z + 20) / 23;
    const centralKnoll = 11 * Math.exp(-(knollDx * knollDx + knollDz * knollDz) * 2.8);
    const lighthouseDx = (x - LX) / 33;
    const lighthouseDz = (z - LZ) / 28;
    const lighthouseHill = 18.5 * Math.exp(-(lighthouseDx * lighthouseDx + lighthouseDz * lighthouseDz) * 2.3);
    const duneDx = (x - 13) / 63;
    const duneDz = (z - 76) / 24;
    const dune = 1.35 * Math.exp(-(duneDx * duneDx + duneDz * duneDz) * 2.8);
    const rolling = noise.fbm(x * 0.028 + 7.3, z * 0.028 - 2.1, 4) * 2.35 + noise.fbm(x * 0.071 - 3.2, z * 0.071 + 11.7, 3) * 0.9;
    const ridges = noise.ridged(x * 0.031 + 19, z * 0.031 - 8, 4) * 2.7;
    const crags = noise.ridged(x * 0.088 - 8.4, z * 0.088 + 2.6, 3) * 1.1;
    h += land * (mainPeak + shoulder + northRidge + centralKnoll + lighthouseHill + dune);
    h += land * relief * (rolling + ridges);
    h += land * relief * smoothstep(8, 26, h) * crags;
    h -= land * relief * 1.25 * smoothstep(0.42, 0.82, noise.fbm(x * 0.05 - 4.7, z * 0.05 + 21.3, 3));
    const gully = Math.exp(-Math.pow((x * 0.31 + z * 0.95 + 8) / 10, 2));
    h -= land * relief * smoothstep(4, 16, h) * gully * 1.5;
    return h;
  }
  var LIGHTHOUSE_PLATEAU = baseHeight(LX, LZ) + 0.6;
  function terrainHeight(x, z) {
    let h = baseHeight(x, z);
    const plateauDist = Math.hypot(x - LX, z - LZ);
    if (plateauDist < 18) {
      const flat = 1 - smootherstep(7, 18, plateauDist);
      h = lerp(h, LIGHTHOUSE_PLATEAU, flat);
    }
    return h;
  }
  function terrainSlope(x, z, eps = 1) {
    const dx = (terrainHeight(x + eps, z) - terrainHeight(x - eps, z)) / (2 * eps);
    const dz = (terrainHeight(x, z + eps) - terrainHeight(x, z - eps)) / (2 * eps);
    return Math.hypot(dx, dz);
  }
  var colorSandDry = new THREE2.Color("#dcb478");
  var colorSandLight = new THREE2.Color("#f3d39a");
  var colorSandWet = new THREE2.Color("#8a7357");
  var colorSandUnder = new THREE2.Color("#596253");
  var colorGrass = new THREE2.Color("#4a6b32");
  var colorGrassDark = new THREE2.Color("#2d4828");
  var colorGrassDry = new THREE2.Color("#8b864d");
  var colorRock = new THREE2.Color("#70675a");
  var colorRockLight = new THREE2.Color("#9a8c7b");
  var colorRockDark = new THREE2.Color("#45443c");
  var colorPath = new THREE2.Color("#b19770");
  function mixColor(target, a, b, t) {
    target.copy(a).lerp(b, clamp(t));
    return target;
  }
  function vertexColor(x, z, h, slope) {
    const tint = noise.fbm(x * 0.1 + 4.3, z * 0.1 - 1.2, 3);
    const broad = noise.fbm(x * 0.027 - 8.1, z * 0.027 + 3.6, 4);
    const detail = noise.noise2(x * 0.55, z * 0.55);
    const pathDistance = distanceToPolyline(x, z, PATH_POINTS);
    const sandNoise = clamp(0.48 + tint * 0.6 + detail * 0.08);
    const wet = 1 - smoothstep(0.1, 0.75, h);
    const underwater = 1 - smoothstep(-1.8, -0.25, h);
    const rockBySlope = smoothstep(0.62, 1.08, slope + broad * 0.16 + tint * 0.08);
    const rockyRidge = smoothstep(27, 40, h + broad * 4) * smoothstep(0.34, 0.8, slope);
    const summitRock = smoothstep(24, 38, h + broad * 4.5) * smoothstep(0.18, 0.52, noise.fbm(x * 0.12 + 5.7, z * 0.12 - 3.1, 3) + broad * 0.2) * 0.72;
    const rock = clamp(Math.max(rockBySlope, rockyRidge, summitRock));
    const sand = (1 - smoothstep(2.8, 4.5, h + broad * 1)) * (1 - rock * 0.82);
    const path = (1 - smoothstep(0.7, 1.8, pathDistance + detail * 0.35)) * smoothstep(1, 2.4, h) * (1 - rock * 0.7);
    const result = new THREE2.Color();
    mixColor(result, colorSandDry, colorSandLight, sandNoise);
    result.lerp(colorGrassDark, smoothstep(0.12, 0.7, broad + 0.18) * (1 - sand) * 0.82);
    mixColor(result, result, colorGrass, clamp((1 - sand) * 0.68));
    const grassTint = clamp(0.5 + broad + tint * 0.22);
    const grass = new THREE2.Color().copy(colorGrassDark).lerp(colorGrassDry, smoothstep(0.56, 0.92, grassTint));
    result.lerp(grass, (1 - sand) * (1 - rock) * 0.58);
    const rockColor = new THREE2.Color().copy(colorRockDark).lerp(colorRock, smoothstep(0.25, 0.8, broad + 0.38)).lerp(colorRockLight, smoothstep(0.55, 0.95, tint + 0.5) * 0.46);
    result.lerp(rockColor, rock);
    result.lerp(colorSandWet, wet * (1 - rock) * 0.46);
    result.lerp(colorGrassDark, smoothstep(6.5, 13, h) * 0.1);
    result.lerp(colorSandUnder, underwater * 0.78);
    result.lerp(colorPath, path * 0.76);
    const dry = smoothstep(0.62, 0.92, broad + 0.25) * (1 - rock) * (1 - path) * 0.16;
    result.lerp(colorGrassDry, dry);
    if (h < 2.2) result.offsetHSL(5e-3, 0.02, -wet * 0.02);
    return result;
  }
  function roughnessFor(h, slope, path, sand) {
    const wet = 1 - smoothstep(0.05, 0.85, h);
    let roughness = lerp(0.93, 0.32, wet);
    roughness = lerp(roughness, 0.82, sand * 0.18);
    roughness = lerp(roughness, 0.7, smoothstep(0.45, 0.9, slope) * 0.5);
    roughness = lerp(roughness, 0.86, path * 0.4);
    if (h < -0.2) roughness = 0.84;
    return clamp(roughness, 0.24, 1);
  }
  function makeTerrainNormalTexture(size = 256, seed = 571) {
    const hash = (x, y, salt = 0) => {
      let h = x * 374761393 + y * 668265263 + salt * 144665 | 0;
      h = Math.imul(h ^ h >>> 13, 1274126177);
      return ((h ^ h >>> 16) >>> 0) / 4294967295;
    };
    const wrap = (v, m) => (v % m + m) % m;
    const pnoise = (x, y, period, salt) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const a = hash(wrap(xi, period), wrap(yi, period), salt);
      const b = hash(wrap(xi + 1, period), wrap(yi, period), salt);
      const c = hash(wrap(xi, period), wrap(yi + 1, period), salt);
      const d = hash(wrap(xi + 1, period), wrap(yi + 1, period), salt);
      return lerp(lerp(a, b, u), lerp(c, d, u), v) * 2 - 1;
    };
    const height = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        let h = pnoise(u * 5, v * 5, 5, 3) * 0.5;
        h += pnoise(u * 12, v * 12, 12, 9) * 0.26;
        h += pnoise(u * 31, v * 31, 31, 17) * 0.12;
        h += pnoise(u * 77, v * 77, 77, 29) * 0.055;
        h += Math.sin((u * 7 + v * 2) * Math.PI * 2 + 1.2) * 0.06;
        height[y * size + x] = h;
      }
    }
    const data = new Uint8Array(size * size * 4);
    const strength = 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xl = (x - 1 + size) % size;
        const xr = (x + 1) % size;
        const yl = (y - 1 + size) % size;
        const yr = (y + 1) % size;
        const dx = (height[y * size + xr] - height[y * size + xl]) * strength;
        const dy = (height[yr * size + x] - height[yl * size + x]) * strength;
        const length = Math.hypot(dx, dy, 1);
        const i = (y * size + x) * 4;
        data[i] = Math.round((-dx / length * 0.5 + 0.5) * 255);
        data[i + 1] = Math.round((-dy / length * 0.5 + 0.5) * 255);
        data[i + 2] = Math.round((1 / length * 0.5 + 0.5) * 255);
        data[i + 3] = 255;
      }
    }
    const texture = new THREE2.DataTexture(data, size, size, THREE2.RGBAFormat, THREE2.UnsignedByteType);
    texture.wrapS = texture.wrapT = THREE2.RepeatWrapping;
    texture.minFilter = THREE2.LinearMipmapLinearFilter;
    texture.magFilter = THREE2.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 8;
    texture.colorSpace = THREE2.NoColorSpace;
    texture.repeat.set(52, 50);
    texture.needsUpdate = true;
    return texture;
  }
  function createTerrain(quality2 = "high") {
    const high = quality2 === "high";
    const segX = high ? 360 : 230;
    const segZ = high ? 344 : 220;
    const minX = WORLD.terrainMinX;
    const maxX = WORLD.terrainMaxX;
    const minZ = WORLD.terrainMinZ;
    const maxZ = WORLD.terrainMaxZ;
    const nx = segX + 1;
    const nz = segZ + 1;
    const positions = new Float32Array(nx * nz * 3);
    const colors = new Float32Array(nx * nz * 3);
    const roughness = new Float32Array(nx * nz);
    const uvs = new Float32Array(nx * nz * 2);
    const indices = [];
    for (let iz = 0; iz < nz; iz++) {
      const v = iz / segZ;
      const z = lerp(minZ, maxZ, v);
      for (let ix = 0; ix < nx; ix++) {
        const u = ix / segX;
        const x = lerp(minX, maxX, u);
        const index = iz * nx + ix;
        const h = terrainHeight(x, z);
        const slope = terrainSlope(x, z, 1.2);
        positions[index * 3] = x;
        positions[index * 3 + 1] = h;
        positions[index * 3 + 2] = z;
        uvs[index * 2] = u;
        uvs[index * 2 + 1] = v;
        const c = vertexColor(x, z, h, slope);
        colors[index * 3] = c.r;
        colors[index * 3 + 1] = c.g;
        colors[index * 3 + 2] = c.b;
        const pathDistance = distanceToPolyline(x, z, PATH_POINTS);
        const path = 1 - smoothstep(0.7, 1.8, pathDistance);
        const sand = 1 - smoothstep(2.3, 5.4, h);
        roughness[index] = roughnessFor(h, slope, path, sand);
      }
    }
    for (let iz = 0; iz < segZ; iz++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iz * nx + ix;
        const b = a + 1;
        const c = a + nx;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE2.BufferGeometry();
    geometry.setAttribute("position", new THREE2.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE2.BufferAttribute(colors, 3));
    geometry.setAttribute("uv", new THREE2.BufferAttribute(uvs, 2));
    geometry.setAttribute("aRoughness", new THREE2.BufferAttribute(roughness, 1));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const detail = makeNoiseTexture(512, 91);
    detail.wrapS = detail.wrapT = THREE2.RepeatWrapping;
    detail.repeat.set(34, 32);
    const normalMap = makeTerrainNormalTexture(256, 571);
    const material = new THREE2.MeshStandardMaterial({
      vertexColors: true,
      map: detail,
      normalMap,
      normalScale: new THREE2.Vector2(0.42, 0.42),
      roughness: 1,
      metalness: 0.015,
      dithering: true
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        "#include <common>\nattribute float aRoughness;\nvarying float vTerrainRoughness;"
      ).replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvTerrainRoughness = aRoughness;"
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        "#include <common>\nvarying float vTerrainRoughness;"
      ).replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = vTerrainRoughness;"
      );
    };
    material.customProgramCacheKey = () => "island-terrain-v2";
    const mesh = new THREE2.Mesh(geometry, material);
    mesh.name = "Island terrain";
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  function createTerrainHeightTexture(size = 512) {
    const data = new Uint8Array(size * size * 4);
    const bounds = WORLD.heightMapBounds;
    const minH = WORLD.heightMapMin;
    const range = WORLD.heightMapMax - minH;
    for (let iz = 0; iz < size; iz++) {
      const z = lerp(-bounds, bounds, (iz + 0.5) / size);
      for (let ix = 0; ix < size; ix++) {
        const x = lerp(-bounds, bounds, (ix + 0.5) / size);
        let h = terrainHeight(x, z);
        const v = Math.round(clamp((h - minH) / range) * 255);
        const i = (iz * size + ix) * 4;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
    }
    const texture = new THREE2.DataTexture(data, size, size, THREE2.RGBAFormat, THREE2.UnsignedByteType);
    texture.minFilter = THREE2.LinearFilter;
    texture.magFilter = THREE2.LinearFilter;
    texture.wrapS = texture.wrapT = THREE2.ClampToEdgeWrapping;
    texture.colorSpace = THREE2.NoColorSpace;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return texture;
  }

  // sky.js
  var THREE3 = GalleryEngine;
  var vertexShader = (
    /* glsl */
    `
  varying vec3 vDirection;

  void main() {
    vDirection = normalize(position);
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip;
  }
`
  );
  var fragmentShader = (
    /* glsl */
    `
  precision highp float;

  varying vec3 vDirection;

  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunColor;
  uniform vec3 uMoonColor;
  uniform vec3 uCloudDark;
  uniform vec3 uCloudLit;
  uniform vec3 uFlashColor;
  uniform float uSunIntensity;
  uniform float uMoonIntensity;
  uniform float uCloudCoverage;
  uniform float uCloudSpeed;
  uniform float uCloudOpacity;
  uniform float uStars;
  uniform float uNight;
  uniform float uFlash;

  #define PI 3.14159265359

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm4(vec2 p) {
    float value = 0.0;
    float amplitude = 0.55;
    mat2 rotation = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      value += amplitude * noise2(p);
      p = rotation * p * 2.02 + vec2(11.3, 7.7);
      amplitude *= 0.5;
    }
    return value;
  }

  float fbm3(vec2 p) {
    float value = 0.0;
    float amplitude = 0.6;
    mat2 rotation = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      value += amplitude * noise2(p);
      p = rotation * p * 2.07 + vec2(5.1, 13.4);
      amplitude *= 0.5;
    }
    return value;
  }

  vec3 stars(vec3 direction) {
    vec3 total = vec3(0.0);
    for (int layer = 0; layer < 3; layer++) {
      float scale = 245.0 + float(layer) * 155.0;
      vec3 p = direction * scale;
      vec3 cell = floor(p);
      vec3 local = fract(p) - 0.5;
      float h = hash13(cell + float(layer) * 17.0);
      float threshold = 0.986;
      float isStar = smoothstep(threshold, 0.9996, h);
      float radius = 0.36 - float(layer) * 0.065;
      float shape = smoothstep(radius, 0.012, length(local));
      float twinkle = 0.6 + 0.4 * sin(uTime * (0.8 + h * 4.0) + h * 83.0);
      vec3 tint = mix(vec3(0.58, 0.75, 1.0), vec3(1.0, 0.82, 0.61), hash13(cell + 4.1));
      total += tint * shape * isStar * twinkle * (0.65 + h * 1.65);
    }
    return total * 2.1;
  }

  void main() {
    vec3 dir = normalize(vDirection);
    float elevation = dir.y;
    float up = clamp(elevation, 0.0, 1.0);
    float sunDot = clamp(dot(dir, uSunDir), 0.0, 1.0);
    float moonDot = clamp(dot(dir, uMoonDir), 0.0, 1.0);

    vec3 sky = mix(uHorizon, uZenith, pow(up, 0.58));
    float roseBand = smoothstep(0.015, 0.09, elevation) * (1.0 - smoothstep(0.12, 0.42, elevation));
    sky += vec3(0.055, 0.004, 0.032) * roseBand * (1.0 - uNight) * (0.7 + uSunIntensity * 0.3);

    // The warm, layered afterglow of a low sun.
    float horizonBand = exp(-max(elevation, 0.0) * 6.0);
    sky += uSunColor * pow(sunDot, 6.0) * 0.028 * uSunIntensity * horizonBand;
    sky += uSunColor * pow(sunDot, 80.0) * 0.06 * uSunIntensity;
    sky += uSunColor * pow(max(1.0 - elevation, 0.0), 5.0) * 0.015 * uSunIntensity;

    // Below-horizon haze.
    float below = smoothstep(0.02, -0.22, elevation);
    sky = mix(sky, uGround, below);

    // Sun disk and corona.
    float sunDisk = smoothstep(0.99955, 0.99993, sunDot) * smoothstep(-0.004, 0.018, elevation);
    float sunHaze = pow(sunDot, 1100.0) * 0.55 + pow(sunDot, 70.0) * 0.016;
    sky += uSunColor * (sunHaze + sunDisk * 3.0) * uSunIntensity;

    // Night sky. The star field is faded by the approaching horizon and by sunlight.
    float starVisibility = uStars * smoothstep(-0.015, 0.11, elevation);
    vec3 starField = stars(dir);
    float galaxy = fbm3(vec2(atan(dir.z, dir.x) * 1.9, dir.y * 4.2 + 2.1));
    float band = smoothstep(0.38, 0.82, galaxy) * smoothstep(-0.02, 0.2, elevation);
    starField += vec3(0.08, 0.13, 0.28) * band * uStars * 0.55;
    sky += starField * starVisibility * (1.0 - smoothstep(0.55, 0.95, sunDot));

    // Moon with a softly mottled disc.
    vec3 moonLocal = normalize(dir - uMoonDir * dot(dir, uMoonDir) + vec3(0.0001));
    float moonTexture = noise2(vec2(atan(moonLocal.z, moonLocal.x) * 3.2, moonLocal.y * 5.0));
    float moonDisk = smoothstep(0.99979, 0.99992, moonDot);
    float moonGlow = pow(moonDot, 320.0) * 0.055 + pow(moonDot, 2000.0) * 0.35;
    vec3 moonSurface = mix(uMoonColor, uMoonColor * 0.6, smoothstep(0.34, 0.82, moonTexture));
    sky += (moonSurface * moonDisk * 3.2 + uMoonColor * moonGlow) * uMoonIntensity;

    // Layered cloud deck, projected onto a virtual ceiling.
    float horizonFade = smoothstep(0.015, 0.16, elevation);
    float ceiling = max(elevation + 0.12, 0.045);
    vec2 cloudUv = dir.xz / ceiling;
    cloudUv = cloudUv * 0.72 + vec2(0.035, -0.015);
    vec2 drift = vec2(uTime * 0.0021, uTime * 0.0008) * uCloudSpeed;
    vec2 warp = vec2(
      fbm3(cloudUv * 0.65 + vec2(4.8, -2.3)),
      fbm3(cloudUv * 0.65 + vec2(-7.2, 5.9))
    );

    float large = fbm4(cloudUv * 0.48 + drift + warp * 0.36);
    float medium = fbm3(cloudUv * 1.35 - drift * 1.8 + warp * 0.18);
    float fine = fbm3(cloudUv * 3.1 + drift * 2.3);
    float cloudNoise = large * 1.0 + medium * 0.28 + fine * 0.075;

    float low = mix(0.665, 0.34, uCloudCoverage);
    float high = low + mix(0.065, 0.15, uCloudCoverage);
    float density = smoothstep(low, high, cloudNoise);
    float edge = smoothstep(low, low + 0.055, cloudNoise) *
      (1.0 - smoothstep(high - 0.018, high + 0.13, cloudNoise));

    // High, wind-stretched cirrus.
    vec2 cirrusUv = dir.xz / ceiling * 2.2;
    cirrusUv = mat2(0.82, -0.57, 0.57, 0.82) * cirrusUv;
    cirrusUv.x *= 0.44;
    float cirrus = smoothstep(0.52, 0.81, fbm4(cirrusUv * 0.8 + drift * 1.8));
    cirrus *= smoothstep(0.04, 0.26, elevation) * 0.32 * uCloudOpacity;

    float silver = pow(clamp(1.0 - density, 0.0, 1.0), 2.6) * smoothstep(low, high, cloudNoise);
    vec3 cloudColor = mix(uCloudDark, uCloudLit, clamp(0.1 + (1.0 - density) * 0.58 + edge * 0.28, 0.0, 1.0));
    cloudColor = mix(cloudColor, uCloudDark * 1.06, smoothstep(0.45, 1.0, density) * 0.28);
    float sunEdge = pow(sunDot, 4.0) * (0.22 + edge * 0.78);
    cloudColor += uSunColor * sunEdge * 0.26 * uSunIntensity;
    cloudColor += uSunColor * silver * edge * 0.11 * uSunIntensity;
    cloudColor += uMoonColor * pow(moonDot, 7.0) * 0.14 * uMoonIntensity;
    cloudColor += vec3(0.24, 0.34, 0.52) * cirrus * uCloudLit * 0.32;

    float cloudAlpha = clamp(density * uCloudOpacity * horizonFade + cirrus, 0.0, 0.98);
    cloudAlpha *= 1.0 - smoothstep(0.985, 0.99975, sunDot) * (1.0 - uNight) * 0.86;
    cloudAlpha *= 1.0 - smoothstep(0.990, 0.9997, moonDot) * uNight * 0.72;
    sky = mix(sky, cloudColor, cloudAlpha);
    sky += uSunColor * edge * horizonFade * pow(max(sunDot, 0.0), 3.0) * uCloudOpacity * 0.13;
    // The low sun burns through thin cloud edges. Keeping a portion of the
    // disc after the cloud composite preserves that essential sunset focal point.
    float sunThroughCloud = sunDisk * (1.0 - cloudAlpha * 0.7);
    float glowThroughCloud = pow(sunDot, 900.0) * (1.0 - cloudAlpha * 0.55);
    sky += uSunColor * (sunThroughCloud * 4.2 + glowThroughCloud * 0.46) * uSunIntensity;

    // Lightning wakes the whole cloud base.
    float flashClouds = uFlash * (0.35 + cloudAlpha * 0.9);
    sky += uFlashColor * uFlash * 0.28;
    sky += uFlashColor * flashClouds * 0.8 * smoothstep(0.05, 0.7, elevation);

    // Very subtle high-frequency dither breaks up gradient banding.
    sky += (hash12(gl_FragCoord.xy) - 0.5) * 0.0025;

    gl_FragColor = vec4(sky, 1.0);
  }
`
  );
  var Sky = class {
    constructor() {
      this.uniforms = {
        uTime: { value: 0 },
        uSunDir: { value: new THREE3.Vector3(-0.63, 0.085, -0.55).normalize() },
        uMoonDir: { value: new THREE3.Vector3(0.36, 0.55, -0.75).normalize() },
        uZenith: { value: new THREE3.Color("#294f7b") },
        uHorizon: { value: new THREE3.Color("#ed976a") },
        uGround: { value: new THREE3.Color("#171d27") },
        uSunColor: { value: new THREE3.Color("#ffd2a1") },
        uMoonColor: { value: new THREE3.Color("#aecbff") },
        uCloudDark: { value: new THREE3.Color("#6b5962") },
        uCloudLit: { value: new THREE3.Color("#ffd1a1") },
        uFlashColor: { value: new THREE3.Color("#dbe8ff") },
        uSunIntensity: { value: 1 },
        uMoonIntensity: { value: 0 },
        uCloudCoverage: { value: 0.42 },
        uCloudSpeed: { value: 0.65 },
        uCloudOpacity: { value: 0.7 },
        uStars: { value: 0 },
        uNight: { value: 0 },
        uFlash: { value: 0 }
      };
      const material = new THREE3.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader,
        fragmentShader,
        side: THREE3.BackSide,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false
      });
      this.mesh = new THREE3.Mesh(new THREE3.SphereGeometry(1, 64, 40), material);
      this.mesh.name = "Procedural sky";
      this.mesh.scale.setScalar(12e3);
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = -1e3;
      this.mesh.matrixAutoUpdate = false;
      this.mesh.updateMatrix();
      this.mesh.position.set(0, 0, 0);
    }
    update(camera2, environment, time, flash) {
      this.mesh.position.copy(camera2.position);
      this.mesh.updateMatrix();
      const u = this.uniforms;
      u.uTime.value = time;
      u.uSunDir.value.copy(environment.sunDir);
      u.uMoonDir.value.copy(environment.moonDir);
      u.uZenith.value.copy(environment.skyZenith);
      u.uHorizon.value.copy(environment.skyHorizon);
      u.uGround.value.copy(environment.skyGround);
      u.uSunColor.value.copy(environment.sunColor);
      u.uMoonColor.value.copy(environment.moonColor);
      u.uCloudDark.value.copy(environment.cloudDark);
      u.uCloudLit.value.copy(environment.cloudLit);
      u.uSunIntensity.value = environment.sunIntensity;
      u.uMoonIntensity.value = environment.moonIntensity;
      u.uCloudCoverage.value = environment.cloudCoverage;
      u.uCloudSpeed.value = environment.cloudSpeed;
      u.uCloudOpacity.value = environment.cloudOpacity;
      u.uStars.value = environment.stars;
      u.uNight.value = environment.night;
      u.uFlash.value = flash;
    }
  };

  // clouds.js
  var THREE4 = GalleryEngine;
  function createCloudTexture(size, seed) {
    const noise2 = new GradientNoise(seed);
    const random = mulberry32(seed + 7);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    const blobs = [];
    const blobCount = 5 + Math.floor(random() * 3);
    for (let i = 0; i < blobCount; i++) {
      blobs.push({
        x: 0.2 + random() * 0.6,
        y: 0.28 + random() * 0.4,
        r: 0.16 + random() * 0.18,
        w: 1 + random() * 0.6
      });
    }
    blobs.push({ x: 0.34, y: 0.48, r: 0.24, w: 1.35 });
    blobs.push({ x: 0.61, y: 0.45, r: 0.22, w: 1.2 });
    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size;
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size;
        const broad = noise2.fbm(u * 3.7 + 3.2, v * 4.1 - 1.7, 5);
        const detail = noise2.fbm(u * 9.2 - 5.4, v * 8.8 + 2.3, 4);
        const fine = noise2.fbm(u * 21 + 9, v * 20 - 4, 3);
        let field = 0;
        for (const blob of blobs) {
          const dx = (u - blob.x) / (blob.r * blob.w);
          const dy = (v - blob.y) / blob.r;
          const d = Math.sqrt(dx * dx + dy * dy);
          const mass = Math.pow(Math.max(0, 1 - d), 1.15);
          field = Math.max(field, mass);
        }
        const boundary = field + broad * 0.13 + detail * 0.055;
        let alpha = smoothstep(0.34, 0.62, boundary);
        alpha *= 0.75 + 0.25 * smoothstep(0.1, 0.8, field);
        alpha *= 0.82 + 0.28 * smoothstep(0.1, 0.9, detail + 0.5);
        alpha *= smoothstep(0.95, 0.63, v);
        alpha = clamp(alpha * (0.88 + fine * 0.16), 0, 0.98);
        const verticalLight = 0.62 + 0.42 * (1 - v) + detail * 0.11;
        const brightness = clamp(verticalLight, 0.4, 1);
        const i = (y * size + x) * 4;
        image.data[i] = Math.round(255 * brightness);
        image.data[i + 1] = Math.round(250 * brightness);
        image.data[i + 2] = Math.round(246 * brightness);
        image.data[i + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE4.CanvasTexture(canvas);
    texture.colorSpace = THREE4.SRGBColorSpace;
    texture.minFilter = THREE4.LinearMipmapLinearFilter;
    texture.magFilter = THREE4.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    return texture;
  }
  function createPuffMaterial(texture) {
    return new THREE4.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      opacity: 0,
      color: new THREE4.Color("#ffffff"),
      blending: THREE4.NormalBlending,
      toneMapped: false,
      alphaTest: 8e-3,
      fog: false
    });
  }
  var CLUSTER_DATA = [
    { cx: -650, cy: 285, cz: -780, scale: 1.02, speed: 0.6, seed: 3 },
    { cx: -300, cy: 300, cz: -830, scale: 0.86, speed: 0.42, seed: 9 },
    { cx: -140, cy: 220, cz: -1120, scale: 0.7, speed: 0.36, seed: 21 }
  ];
  var FloatingClouds = class {
    constructor(quality2 = "high") {
      const textures = [
        createCloudTexture(256, 321),
        createCloudTexture(256, 987)
      ];
      this.group = new THREE4.Group();
      this.group.name = "Floating cumulus clouds";
      this.materials = [];
      this.clusters = [];
      const random = mulberry32(4811);
      const clusterCount = quality2 === "high" ? CLUSTER_DATA.length : 3;
      for (let c = 0; c < clusterCount; c++) {
        const data = CLUSTER_DATA[c];
        const cluster = new THREE4.Group();
        cluster.userData = {
          baseX: data.cx,
          baseZ: data.cz,
          baseY: data.cy,
          speed: data.speed,
          phase: random() * 10,
          seed: data.seed
        };
        const puffCount = quality2 === "high" ? 7 + Math.floor(random() * 4) : 5;
        for (let p = 0; p < puffCount; p++) {
          const texture = textures[(c + p) % textures.length];
          const material = createPuffMaterial(texture);
          material.rotation = (random() - 0.5) * 0.28;
          const tier = p % 4 === 0 ? 2 : p % 2 === 0 ? 1 : 0;
          this.materials.push({
            material,
            tier,
            seed: random()
          });
          const sprite = new THREE4.Sprite(material);
          const spread = 130 * data.scale;
          const offsetX = (random() - 0.5) * spread * 2.1;
          const offsetZ = (random() - 0.5) * spread * 1.25;
          const offsetY = (random() - 0.5) * 54 * data.scale;
          sprite.position.set(offsetX, offsetY, offsetZ);
          const puffScale = (50 + random() * 78) * data.scale;
          sprite.scale.set(puffScale * (1.25 + random() * 0.45), puffScale * (0.66 + random() * 0.24), 1);
          sprite.renderOrder = -800 + p;
          cluster.add(sprite);
        }
        cluster.position.set(data.cx, data.cy, data.cz);
        cluster.scale.setScalar(1);
        this.group.add(cluster);
        this.clusters.push(cluster);
      }
      this.group.layers.set(0);
    }
    update(time, env) {
      const opacity = 0.27 + env.cloudOpacity * 0.42;
      const storm = env.storm;
      const night = env.night;
      const litColor = new THREE4.Color().copy(env.cloudLit).lerp(env.sunColor, 0.36).multiplyScalar(1.52);
      const midColor = new THREE4.Color().copy(env.cloudDark).lerp(env.cloudLit, 0.66).multiplyScalar(0.92);
      const darkColor = new THREE4.Color().copy(env.cloudDark).multiplyScalar(0.82);
      if (night > 0.01) {
        litColor.lerp(env.moonColor, 0.34);
        midColor.lerp(env.moonColor, 0.14);
      }
      for (const item of this.materials) {
        const { material, tier } = item;
        if (tier === 2) material.color.copy(litColor);
        else if (tier === 1) material.color.copy(midColor);
        else material.color.copy(darkColor);
        const tierOpacity = tier === 2 ? 0.82 : tier === 1 ? 0.86 : 0.68;
        material.opacity = opacity * tierOpacity * (1 - night * 0.54) * (1 - storm * 0.03);
      }
      for (const cluster of this.clusters) {
        const d = cluster.userData;
        const drift = time * d.speed * (1 + storm * 2.8);
        cluster.position.x = d.baseX + Math.sin(drift * 0.011 + d.phase) * 85;
        cluster.position.z = d.baseZ + Math.cos(drift * 8e-3 + d.phase * 0.7) * 55;
        cluster.position.y = d.baseY + Math.sin(time * 0.06 + d.phase) * 5.5;
      }
    }
  };

  // ocean.js
  var THREE5 = GalleryEngine;
  function createWaterDetailTexture(size = 256) {
    const data = new Uint8Array(size * size * 4);
    const hash = (x, y, seed = 0) => {
      let h = x * 374761393 + y * 668265263 + seed * 144665 | 0;
      h = Math.imul(h ^ h >>> 13, 1274126177);
      return ((h ^ h >>> 16) >>> 0) / 4294967295;
    };
    const pnoise = (x, y, period, seed) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const sx = xf * xf * (3 - 2 * xf);
      const sy = yf * yf * (3 - 2 * yf);
      const wrap = (v) => (v % period + period) % period;
      const a = hash(wrap(xi), wrap(yi), seed);
      const b = hash(wrap(xi + 1), wrap(yi), seed);
      const c = hash(wrap(xi), wrap(yi + 1), seed);
      const d = hash(wrap(xi + 1), wrap(yi + 1), seed);
      return lerp(lerp(a, b, sx), lerp(c, d, sx), sy) * 2 - 1;
    };
    const fbm = (u, v, basePeriod) => {
      let value = 0;
      let amp = 0.5;
      let period = basePeriod;
      for (let o = 0; o < 5; o++) {
        value += amp * pnoise(u * period, v * period, period, o * 17 + 3);
        period *= 2;
        amp *= 0.5;
      }
      return value;
    };
    const height = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        let h = fbm(u + 0.25, v + 0.65, 3) * 1.2;
        h += Math.sin((u * 9 + v * 3) * Math.PI * 2 + 0.7) * 0.18;
        h += Math.sin((u * 2 - v * 11) * Math.PI * 2 - 1.3) * 0.13;
        h += Math.sin((u * 17 + v * 15) * Math.PI * 2 + 2.1) * 0.075;
        height[y * size + x] = h;
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xl = (x - 1 + size) % size;
        const xr = (x + 1) % size;
        const yl = (y - 1 + size) % size;
        const yr = (y + 1) % size;
        const dx = (height[y * size + xr] - height[y * size + xl]) * 1.25;
        const dy = (height[yr * size + x] - height[yl * size + x]) * 1.25;
        const len = Math.hypot(dx, dy, 1);
        const nx = -dx / len;
        const ny = -dy / len;
        const i = (y * size + x) * 4;
        data[i] = Math.round((nx * 0.5 + 0.5) * 255);
        data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[i + 2] = Math.round(clamp(height[y * size + x] * 0.55 + 0.5) * 255);
        data[i + 3] = Math.round(clamp(0.5 + height[y * size + x] * 0.32) * 255);
      }
    }
    const texture = new THREE5.DataTexture(data, size, size, THREE5.RGBAFormat, THREE5.UnsignedByteType);
    texture.wrapS = texture.wrapT = THREE5.RepeatWrapping;
    texture.minFilter = THREE5.LinearMipmapLinearFilter;
    texture.magFilter = THREE5.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 8;
    texture.colorSpace = THREE5.NoColorSpace;
    texture.needsUpdate = true;
    return texture;
  }
  var waterVertex = (
    /* glsl */
    `
  precision highp float;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying vec4 vReflectCoord;
  varying float vDepth;
  varying float vCrest;
  varying float vShore;
  varying vec2 vBaseXZ;

  uniform float uTime;
  uniform float uWaveStrength;
  uniform float uChoppiness;
  uniform sampler2D uHeightMap;
  uniform vec4 uHeightMapDomain;
  uniform mat4 uTextureMatrix;
  uniform float uHeightMin;
  uniform float uHeightRange;

  void addWave(
    vec2 p,
    vec2 direction,
    float amplitude,
    float wavelength,
    float phaseOffset,
    inout float height,
    inout float offsetX,
    inout float offsetZ,
    inout vec3 tangentX,
    inout vec3 tangentZ
  ) {
    float k = 6.28318530718 / wavelength;
    float omega = sqrt(9.81 * k) * 0.72;
    float phase = dot(direction, p) * k - uTime * omega + phaseOffset;
    float s = sin(phase);
    float c = cos(phase);
    float steepness = uChoppiness;
    height += amplitude * s;
    offsetX += steepness * amplitude * direction.x * c;
    offsetZ += steepness * amplitude * direction.y * c;
    tangentX.x -= steepness * amplitude * k * direction.x * direction.x * s;
    tangentX.y += amplitude * k * direction.x * c;
    tangentX.z -= steepness * amplitude * k * direction.x * direction.y * s;
    tangentZ.x -= steepness * amplitude * k * direction.x * direction.y * s;
    tangentZ.y += amplitude * k * direction.y * c;
    tangentZ.z -= steepness * amplitude * k * direction.y * direction.y * s;
  }

  void main() {
    vec4 base = modelMatrix * vec4(position, 1.0);
    vec2 p = base.xz;
    vBaseXZ = p;

    vec2 hmUv = (p - uHeightMapDomain.xy) * uHeightMapDomain.zw;
    float encodedHeight = texture2D(uHeightMap, clamp(hmUv, 0.0, 1.0)).r;
    float bed = encodedHeight * uHeightRange + uHeightMin;
    float depth = max(0.0, -bed + 0.1);
    float shoal = smoothstep(0.2, 5.5, depth);
    float amplitudeMask = mix(0.34, 1.0, shoal);
    vDepth = depth;
    vShore = 1.0 - smoothstep(0.0, 4.5, depth);

    vec3 tangentX = vec3(1.0, 0.0, 0.0);
    vec3 tangentZ = vec3(0.0, 0.0, 1.0);
    float height = 0.0;
    float offsetX = 0.0;
    float offsetZ = 0.0;

    float strength = uWaveStrength * amplitudeMask;
    addWave(p, vec2(0.86, 0.51), 0.47 * strength, 87.0, 0.20, height, offsetX, offsetZ, tangentX, tangentZ);
    addWave(p, vec2(0.51, 0.86), 0.28 * strength, 49.0, 2.10, height, offsetX, offsetZ, tangentX, tangentZ);
    addWave(p, vec2(0.97, 0.24), 0.135 * strength, 26.0, 4.30, height, offsetX, offsetZ, tangentX, tangentZ);
    addWave(p, vec2(0.24, 0.97), 0.074 * strength, 13.5, 1.40, height, offsetX, offsetZ, tangentX, tangentZ);
    addWave(p, vec2(-0.65, 0.76), 0.042 * strength, 7.4, 5.20, height, offsetX, offsetZ, tangentX, tangentZ);
    addWave(p, vec2(0.71, -0.70), 0.022 * strength, 4.2, 2.70, height, offsetX, offsetZ, tangentX, tangentZ);

    // A little extra lapping swell right at the shoreline.
    float lapping = sin(uTime * 0.92 + p.x * 0.027 + p.y * 0.019 + depth * 0.75);
    height += lapping * 0.1 * (1.0 - shoal) * uWaveStrength;

    vec3 normal = normalize(cross(tangentZ, tangentX));
    vec3 world = vec3(
      base.x + offsetX,
      base.y + height,
      base.z + offsetZ
    );

    vWorldPos = world;
    vWaveNormal = normal;
    vCrest = clamp(height / max(0.2, 1.1 * strength), -1.0, 1.0);
    vReflectCoord = uTextureMatrix * vec4(world, 1.0);

    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`
  );
  var waterFragment = (
    /* glsl */
    `
  precision highp float;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying vec4 vReflectCoord;
  varying float vDepth;
  varying float vCrest;
  varying float vShore;
  varying vec2 vBaseXZ;

  uniform float uTime;
  uniform sampler2D uReflection;
  uniform sampler2D uWaterDetail;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform float uLightPower;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uDetailStrength;
  uniform float uStorm;
  uniform float uNight;
  uniform float uRain;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 view = vWorldPos - cameraPosition;
    float viewDistance = length(view);
    vec3 viewDir = -view / max(viewDistance, 0.0001);
    vec3 n = normalize(vWaveNormal);

    vec2 detailUv1 = vWorldPos.xz * 0.049 + vec2(uTime * 0.006, uTime * 0.0035);
    vec2 detailUv2 = vWorldPos.xz * 0.014 - vec2(uTime * 0.0022, uTime * 0.0041);
    vec4 detailA = texture2D(uWaterDetail, detailUv1);
    vec4 detailB = texture2D(uWaterDetail, detailUv2);
    vec2 microNormal = (detailA.rg * 2.0 - 1.0) * 0.7 + (detailB.rg * 2.0 - 1.0) * 0.45;
    float detailFade = 1.0 - smoothstep(90.0, 900.0, viewDistance);
    n.x += microNormal.x * uDetailStrength * detailFade * mix(0.7, 1.25, uStorm);
    n.z += microNormal.y * uDetailStrength * detailFade * mix(0.7, 1.25, uStorm);
    n = normalize(n);

    float freeboard = clamp(vDepth, 0.0, 30.0);
    float fresnel = 0.018 + 0.72 * pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 4.6);
    fresnel = clamp(fresnel + 0.03, 0.0, 0.8);
    float clearWater = smoothstep(0.25, 8.0, freeboard);
    fresnel *= mix(0.48, 0.94, clearWater);

    // Projective planar reflection, refracted by the surface normal.
    float distortion = (0.0036 + 0.012 / (1.0 + viewDistance * 0.025)) * (0.55 + uStorm * 0.65);
    vec2 projected = vReflectCoord.xy / max(vReflectCoord.w, 0.001);
    vec2 reflectionUv = clamp(projected, vec2(0.001), vec2(0.999));
    vec2 offset = n.xz * distortion;
    vec3 reflection = texture2D(uReflection, clamp(reflectionUv + offset, vec2(0.001), vec2(0.999))).rgb * 0.40;
    reflection += texture2D(uReflection, clamp(reflectionUv + offset * 1.9 + vec2(0.0018, 0.0012), vec2(0.001), vec2(0.999))).rgb * 0.22;
    reflection += texture2D(uReflection, clamp(reflectionUv + offset * 2.7 - vec2(0.0017, 0.0010), vec2(0.001), vec2(0.999))).rgb * 0.16;
    reflection += texture2D(uReflection, clamp(reflectionUv + offset * 0.40, vec2(0.001), vec2(0.999))).rgb * 0.22;

    vec3 waterBody = mix(uShallowColor, uDeepColor, smoothstep(0.1, 21.0, freeboard));
    waterBody *= mix(0.68, 1.0, smoothstep(0.0, 7.0, freeboard));
    waterBody += uShallowColor * 0.22 * (1.0 - smoothstep(0.0, 3.6, freeboard));
    waterBody += uShallowColor * 0.06 * (1.0 - smoothstep(4.0, 18.0, freeboard));

    // Sun/moon glitter. The tight lobe makes a living path across the water.
    vec3 halfVector = normalize(uLightDir + viewDir);
    float ndh = max(dot(n, halfVector), 0.0);
    float ndl = max(dot(n, uLightDir), 0.0);
    float rough = mix(0.09, 0.34, uStorm);
    float exponent = mix(520.0, 80.0, rough);
    float specular = pow(ndh, exponent) * 5.8 + pow(ndh, 42.0) * 0.56 + pow(ndh, 9.0) * 0.09;
    specular *= smoothstep(-0.02, 0.16, dot(uLightDir, vec3(0.0, 1.0, 0.0)));
    vec3 specColor = uLightColor * specular * uLightPower * (0.8 + ndl * 0.5);

    float backGlow = pow(max(dot(-viewDir, uLightDir), 0.0), 5.0);
    vec3 crestScatter = uShallowColor * backGlow * smoothstep(0.12, 0.8, vCrest) * 0.34;

    vec3 color = mix(waterBody + crestScatter, reflection, fresnel);
    color += specColor;

    // Shorelace / surf. The depth texture makes every beach and rock feel surrounded.
    float foamTexture = detailA.b * 0.52 + detailB.b * 0.32;
    foamTexture += (valueNoise(vWorldPos.xz * 0.42 + vec2(uTime * 0.18, -uTime * 0.12)) - 0.5) * 0.3;
    float waveSurge = 0.5 + 0.5 * sin(uTime * 1.35 + freeboard * 2.5 + vBaseXZ.x * 0.055 + vBaseXZ.y * 0.04);
    float surfWidth = mix(1.25, 3.4, uStorm);
    float surf = (1.0 - smoothstep(0.04, surfWidth, freeboard)) *
      smoothstep(0.55, 0.73, foamTexture + waveSurge * 0.11 + uStorm * 0.05);
    float waterline = (1.0 - smoothstep(0.02, 0.55, freeboard)) *
      smoothstep(0.34, 0.58, foamTexture + 0.1);
    float breakingCrest = smoothstep(0.74, 0.97, vCrest + microNormal.y * 0.1) *
      smoothstep(0.35, 0.64, foamTexture) * mix(0.18, 1.0, uStorm);
    float rainLace = uRain * smoothstep(0.48, 0.76, foamTexture) * 0.1;
    float foam = clamp(surf * 0.55 + waterline * 0.54 + breakingCrest * 0.6 + rainLace, 0.0, 0.9);
    foam *= smoothstep(0.0, 0.22, vDepth + 0.1);
    if (vDepth < 0.015) foam = 0.0;

    float foamLight = 0.5 + max(dot(n, uLightDir), 0.0) * 0.34 + pow(max(dot(n, halfVector), 0.0), 16.0) * 0.58;
    vec3 foamCol = uFoamColor * (0.7 + 0.4 * foamLight) * mix(0.74, 0.98, uLightPower);
    foamCol += uLightColor * foamLight * 0.12 * uLightPower;
    color = mix(color, foamCol, foam);

    // A cool rim where the sea catches the sky.
    color += uShallowColor * pow(1.0 - abs(dot(n, viewDir)), 3.0) * 0.025;

    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * viewDistance * viewDistance);
    fogFactor = clamp(fogFactor, 0.0, 0.985);
    color = mix(color, uFogColor, fogFactor);

    // Very fine dithering prevents visible HDR banding.
    color += (hash12(gl_FragCoord.xy + uTime) - 0.5) * 0.0025;

    gl_FragColor = vec4(color, 1.0);
  }
`
  );
  function createOceanGeometry(segments, halfSize) {
    const count = (segments + 1) * (segments + 1);
    const positions = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const indices = new Uint32Array(segments * segments * 6);
    let ptr = 0;
    for (let iz = 0; iz <= segments; iz++) {
      const v = iz / segments;
      const mappedV = Math.sign(v - 0.5) * Math.pow(Math.abs(v - 0.5) * 2, 1.72);
      const z = mappedV * halfSize;
      for (let ix = 0; ix <= segments; ix++) {
        const u = ix / segments;
        const mappedU = Math.sign(u - 0.5) * Math.pow(Math.abs(u - 0.5) * 2, 1.72);
        const x = mappedU * halfSize;
        const i = iz * (segments + 1) + ix;
        positions[i * 3] = x;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = z;
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;
      }
    }
    for (let iz = 0; iz < segments; iz++) {
      for (let ix = 0; ix < segments; ix++) {
        const i = iz * (segments + 1) + ix;
        indices[ptr++] = i;
        indices[ptr++] = i + segments + 1;
        indices[ptr++] = i + 1;
        indices[ptr++] = i + 1;
        indices[ptr++] = i + segments + 1;
        indices[ptr++] = i + segments + 2;
      }
    }
    const geometry = new THREE5.BufferGeometry();
    geometry.setAttribute("position", new THREE5.BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE5.BufferAttribute(uvs, 2));
    geometry.setIndex(new THREE5.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
  var Ocean = class {
    constructor(renderer2, scene2, camera2, heightMap, quality2 = "high") {
      this.renderer = renderer2;
      this.scene = scene2;
      this.camera = camera2;
      this.heightMap = heightMap;
      this.mirrorCamera = new THREE5.PerspectiveCamera();
      this.mirrorCamera.layers.set(0);
      this.reflectionTarget = new THREE5.WebGLRenderTarget(1024, 768, {
        minFilter: THREE5.LinearFilter,
        magFilter: THREE5.LinearFilter,
        type: THREE5.HalfFloatType,
        depthBuffer: true,
        stencilBuffer: false
      });
      this.reflectionTarget.texture.colorSpace = THREE5.LinearSRGBColorSpace;
      this.reflectionTarget.texture.generateMipmaps = false;
      this.textureMatrix = new THREE5.Matrix4();
      this.reflectionPlane = new THREE5.Plane();
      this.clipPlane = new THREE5.Vector4();
      this.view = new THREE5.Vector3();
      this.target = new THREE5.Vector3();
      this.rotationMatrix = new THREE5.Matrix4();
      this.normal = new THREE5.Vector3(0, 1, 0);
      this.indices = { q: new THREE5.Vector4() };
      const detailTexture = createWaterDetailTexture(256);
      this.uniforms = {
        uTime: { value: 0 },
        uWaveStrength: { value: 1 },
        uChoppiness: { value: 0.52 },
        uHeightMap: { value: heightMap },
        uHeightMapDomain: {
          value: new THREE5.Vector4(-WORLD.heightMapBounds, -WORLD.heightMapBounds, 1 / (WORLD.heightMapBounds * 2), 1 / (WORLD.heightMapBounds * 2))
        },
        uHeightMin: { value: WORLD.heightMapMin },
        uHeightRange: { value: WORLD.heightMapMax - WORLD.heightMapMin },
        uTextureMatrix: { value: this.textureMatrix },
        uReflection: { value: this.reflectionTarget.texture },
        uWaterDetail: { value: detailTexture },
        uDeepColor: { value: new THREE5.Color("#052433") },
        uShallowColor: { value: new THREE5.Color("#258d8b") },
        uFoamColor: { value: new THREE5.Color("#f4e5d2") },
        uLightDir: { value: new THREE5.Vector3(-0.63, 0.12, -0.55).normalize() },
        uLightColor: { value: new THREE5.Color("#ffd2a0") },
        uLightPower: { value: 1 },
        uFogColor: { value: new THREE5.Color("#d29a77") },
        uFogDensity: { value: 8e-4 },
        uDetailStrength: { value: 0.44 },
        uStorm: { value: 0 },
        uNight: { value: 0 },
        uRain: { value: 0 }
      };
      const material = new THREE5.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: waterVertex,
        fragmentShader: waterFragment,
        depthWrite: true,
        depthTest: true,
        transparent: false,
        side: THREE5.FrontSide,
        toneMapped: false
      });
      const segments = quality2 === "high" ? 330 : 190;
      this.mesh = new THREE5.Mesh(createOceanGeometry(segments, 7e3), material);
      this.mesh.name = "Ocean";
      this.mesh.frustumCulled = false;
      this.mesh.receiveShadow = false;
      this.mesh.castShadow = false;
      this.mesh.layers.set(0);
      this.mesh.matrixAutoUpdate = false;
      this.mesh.updateMatrix();
      this.mesh.renderOrder = 10;
      scene2.add(this.mesh);
    }
    resize(width, height, pixelRatio = 1) {
      const scale = Gallery.touch ? 0.34 : 0.46;
      this.nextReflection = 0;
      this.reflectionTarget.setSize(
        Math.max(180, Math.floor(width * pixelRatio * scale)),
        Math.max(102, Math.floor(height * pixelRatio * scale))
      );
    }
    renderReflection() {
      const camera2 = this.camera;
      camera2.updateMatrixWorld();
      if (camera2.position.y <= 0.2) return;
      const normal = this.normal;
      const reflectorPosition = new THREE5.Vector3(0, 0, 0);
      const cameraPosition = new THREE5.Vector3().setFromMatrixPosition(camera2.matrixWorld);
      this.view.subVectors(reflectorPosition, cameraPosition);
      this.view.reflect(normal).negate().add(reflectorPosition);
      this.rotationMatrix.extractRotation(camera2.matrixWorld);
      const lookAtPosition = new THREE5.Vector3(0, 0, -1).applyMatrix4(this.rotationMatrix).add(cameraPosition);
      this.target.subVectors(reflectorPosition, lookAtPosition).reflect(normal).negate().add(reflectorPosition);
      const mirror = this.mirrorCamera;
      mirror.position.copy(this.view);
      mirror.up.set(0, 1, 0).applyMatrix4(this.rotationMatrix).reflect(normal);
      mirror.lookAt(this.target);
      mirror.near = camera2.near;
      mirror.far = camera2.far;
      mirror.aspect = camera2.aspect;
      mirror.fov = camera2.fov;
      mirror.updateProjectionMatrix();
      mirror.projectionMatrix.copy(camera2.projectionMatrix);
      mirror.updateMatrixWorld();
      this.textureMatrix.set(
        0.5,
        0,
        0,
        0.5,
        0,
        0.5,
        0,
        0.5,
        0,
        0,
        0.5,
        0.5,
        0,
        0,
        0,
        1
      );
      this.textureMatrix.multiply(mirror.projectionMatrix);
      this.textureMatrix.multiply(mirror.matrixWorldInverse);
      this.reflectionPlane.setFromNormalAndCoplanarPoint(normal, reflectorPosition);
      this.reflectionPlane.applyMatrix4(mirror.matrixWorldInverse);
      const clipPlane = this.clipPlane.set(
        this.reflectionPlane.normal.x,
        this.reflectionPlane.normal.y,
        this.reflectionPlane.normal.z,
        this.reflectionPlane.constant
      );
      const projectionMatrix = mirror.projectionMatrix;
      const q = this.indices.q;
      q.x = (Math.sign(clipPlane.x) + projectionMatrix.elements[8]) / projectionMatrix.elements[0];
      q.y = (Math.sign(clipPlane.y) + projectionMatrix.elements[9]) / projectionMatrix.elements[5];
      q.z = -1;
      q.w = (1 + projectionMatrix.elements[10]) / projectionMatrix.elements[14];
      clipPlane.multiplyScalar(2 / clipPlane.dot(q));
      projectionMatrix.elements[2] = clipPlane.x;
      projectionMatrix.elements[6] = clipPlane.y;
      projectionMatrix.elements[10] = clipPlane.z + 1 - 1e-3;
      projectionMatrix.elements[14] = clipPlane.w;
      const renderer2 = this.renderer;
      const currentRenderTarget = renderer2.getRenderTarget();
      const currentShadowAutoUpdate = renderer2.shadowMap.autoUpdate;
      const currentShadowEnabled = renderer2.shadowMap.enabled;
      const currentXrEnabled = renderer2.xr.enabled;
      const currentClearColor = renderer2.getClearColor(new THREE5.Color());
      const currentClearAlpha = renderer2.getClearAlpha();
      this.mesh.visible = false;
      renderer2.xr.enabled = false;
      renderer2.shadowMap.autoUpdate = false;
      renderer2.shadowMap.enabled = false;
      renderer2.setRenderTarget(this.reflectionTarget);
      renderer2.setClearColor(0, 1);
      renderer2.clear(true, true, true);
      renderer2.render(this.scene, mirror);
      renderer2.setRenderTarget(currentRenderTarget);
      renderer2.setClearColor(currentClearColor, currentClearAlpha);
      renderer2.shadowMap.autoUpdate = currentShadowAutoUpdate;
      renderer2.shadowMap.enabled = currentShadowEnabled;
      renderer2.xr.enabled = currentXrEnabled;
      this.mesh.visible = true;
    }
    update(time, env) {
      const u = this.uniforms;
      u.uTime.value = time;
      u.uWaveStrength.value = env.waveStrength;
      u.uChoppiness.value = env.choppiness;
      u.uDeepColor.value.copy(env.waterDeep);
      u.uShallowColor.value.copy(env.waterShallow);
      u.uFoamColor.value.copy(env.foamColor);
      u.uLightDir.value.copy(env.keyDir);
      u.uLightColor.value.copy(env.activeLightColor);
      u.uLightPower.value = env.activeLightPower;
      u.uFogColor.value.copy(env.fogColor);
      u.uFogDensity.value = env.fogDensity;
      u.uDetailStrength.value = env.waterDetail;
      u.uStorm.value = env.storm;
      u.uNight.value = env.night;
      u.uRain.value = env.rain;
      if (!this.nextReflection || time >= this.nextReflection || this.camera.position.distanceToSquared(this.lastEye) > 25e-4 || this.camera.quaternion.angleTo(this.lastOrientation) > 1e-3) {
        this.renderReflection();
        this.nextReflection = time + 1 / 30;
        (this.lastEye ??= new THREE5.Vector3()).copy(this.camera.position);
        (this.lastOrientation ??= new THREE5.Quaternion()).copy(this.camera.quaternion);
      }
    }
  };

  // groundcover.js
  var THREE6 = GalleryEngine;
  var UP = new THREE6.Vector3(0, 1, 0);
  var grassDark = new THREE6.Color("#2c3d22");
  var grassMid = new THREE6.Color("#637837");
  var grassLight = new THREE6.Color("#99a45d");
  var grassDry = new THREE6.Color("#aa975c");
  var fernDark = new THREE6.Color("#223c22");
  var fernMid = new THREE6.Color("#466832");
  var fernLight = new THREE6.Color("#7b934e");
  var shrubDark = new THREE6.Color("#254126");
  var shrubMid = new THREE6.Color("#4b6f36");
  var shrubLight = new THREE6.Color("#7d994f");
  function addBlade(builder, base, random, colorMode = "grass", size = 1) {
    const angle = random() * Math.PI * 2;
    const direction = new THREE6.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new THREE6.Vector3(-direction.z, 0, direction.x);
    const height = (0.3 + random() * 0.52) * size;
    const width = (0.024 + random() * 0.022) * size;
    const lean = (0.1 + random() * 0.24) * size;
    const phase = random() * 100;
    const baseA = base.clone().addScaledVector(side, width).addScaledVector(direction, random() * 0.1);
    const baseB = base.clone().addScaledVector(side, -width).addScaledVector(direction, random() * 0.1);
    const midA = base.clone().addScaledVector(side, width * 0.42).addScaledVector(direction, lean * 0.55);
    const midB = base.clone().addScaledVector(side, -width * 0.42).addScaledVector(direction, lean * 0.55);
    midA.y += height * 0.6;
    midB.y += height * 0.6;
    const tip = base.clone().addScaledVector(direction, lean).addScaledVector(side, width * 0.12);
    tip.y += height;
    const rootColor = colorMode === "dry" ? grassDry.clone().lerp(grassDark, 0.35) : grassDark;
    const midColor = colorMode === "dry" ? grassDry.clone().lerp(grassLight, 0.32) : grassMid;
    const tipColor = colorMode === "dry" ? grassDry.clone().lerp(grassLight, 0.3) : grassLight;
    const randomTip = random();
    if (randomTip < 0.18) tipColor.lerp(grassDry, 0.35);
    builder.addQuad(
      baseA,
      baseB,
      midB,
      midA,
      rootColor,
      rootColor,
      midColor,
      midColor,
      0.05,
      0.05,
      0.46,
      0.46,
      phase
    );
    builder.addTriangle(midA, midB, tip, midColor, midColor, tipColor, 0.46, 0.46, 0.72, phase);
  }
  function addShrub(builder, base, random, scale = 1, broad = false) {
    const leaves = 5 + Math.floor(random() * 4);
    const basePhase = random() * 100;
    for (let i = 0; i < leaves; i++) {
      const angle = i / leaves * Math.PI * 2 + (random() - 0.5) * 0.85;
      const dir = new THREE6.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new THREE6.Vector3(-dir.z, 0, dir.x);
      const length = (broad ? 0.85 + random() * 0.9 : 0.55 + random() * 0.65) * scale;
      const lift = (broad ? 0.55 : 0.38) * length * (0.7 + random() * 0.45);
      const width = (broad ? 0.24 : 0.15) * scale * (0.8 + random() * 0.5);
      const phase = basePhase + i * 0.37;
      const segments = 4;
      let prevA = null;
      let prevB = null;
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const profile = Math.sin(Math.PI * Math.pow(t, 0.72));
        const center = base.clone().addScaledVector(dir, length * t * 0.94).addScaledVector(side, Math.sin(t * 4.2 + phase) * 0.09 * t);
        center.y += lift * Math.sin(t * Math.PI * 0.96) - length * 0.47 * t * t;
        const w = Math.max(8e-3, width * profile * (0.35 + t * 0.55));
        const a = center.clone().addScaledVector(side, w);
        const b = center.clone().addScaledVector(side, -w * 0.83);
        if (s > 0) {
          const cA = shrubDark.clone().lerp(shrubMid, t * 1.2);
          const cB = shrubMid.clone().lerp(shrubLight, Math.max(0, t - 0.25) * 1.1);
          builder.addQuad(
            prevA,
            prevB,
            b,
            a,
            cA,
            cA,
            cB,
            cB,
            0.1 + t * 0.32,
            0.1 + t * 0.32,
            0.12 + t * 0.38,
            0.12 + t * 0.38,
            phase
          );
        }
        prevA = a;
        prevB = b;
      }
      const tip = base.clone().addScaledVector(dir, length).addScaledVector(UP, lift * Math.sin(Math.PI * 0.96) - length * 0.47);
      const tipColor = shrubLight.clone().lerp(grassLight, random() * 0.4);
      builder.addTriangle(prevA, prevB, tip, shrubLight, shrubLight, tipColor, 0.5, 0.5, 0.58, phase);
    }
  }
  function addFern(builder, base, random, scale = 1) {
    const fronds = 5 + Math.floor(random() * 4);
    const basePhase = random() * 100;
    for (let i = 0; i < fronds; i++) {
      const angle = i / fronds * Math.PI * 2 + random() * 0.5;
      const dir = new THREE6.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new THREE6.Vector3(-dir.z, 0, dir.x);
      const length = (0.42 + random() * 0.55) * scale;
      const height = (0.26 + random() * 0.4) * scale;
      const phase = basePhase + i * 0.19;
      const segments = 4;
      const root = base.clone().addScaledVector(dir, 0.05);
      let prevA = null;
      let prevB = null;
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const profile = Math.sin(Math.PI * Math.pow(t, 0.8));
        const width = (0.02 + 0.095 * profile) * scale;
        const center = root.clone().addScaledVector(dir, length * t).addScaledVector(side, Math.sin(t * 4.5 + phase) * 0.035 * t);
        center.y += height * Math.sin(t * Math.PI * 0.78) - length * 0.22 * t * t;
        const a = center.clone().addScaledVector(side, width);
        const b = center.clone().addScaledVector(side, -width * 0.65);
        if (s > 0) {
          const c0 = fernDark.clone().lerp(fernMid, t);
          const c1 = fernMid.clone().lerp(fernLight, Math.max(0, t - 0.25) * 0.8);
          builder.addQuad(prevA, prevB, b, a, c0, c0, c1, c1, 0.2 + t * 0.7, 0.2 + t * 0.7, 0.2 + t * 0.75, 0.2 + t * 0.75, phase);
        }
        prevA = a;
        prevB = b;
      }
      const tip = root.clone().addScaledVector(dir, length).addScaledVector(UP, height * 0.32 - length * 0.22);
      const tipColor = fernLight.clone().lerp(grassLight, 0.2);
      builder.addTriangle(prevA, prevB, tip, fernMid, fernMid, tipColor, 0.9, 0.9, 0.98, phase);
    }
  }
  function addFernCluster(builder, base, random, scale = 1) {
    const count = 4 + Math.floor(random() * 4);
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const r = random() * 0.42 * scale;
      const x = base.x + Math.cos(angle) * r;
      const z = base.z + Math.sin(angle) * r;
      const y = terrainHeight(x, z);
      addFern(builder, new THREE6.Vector3(x, y + 0.02, z), random, 0.75 + random() * 0.55);
    }
  }
  function addGroundcover(builder, palmPositions, quality2 = "high") {
    const random = mulberry32(42893);
    const total = quality2 === "high" ? 3400 : 1600;
    const ferns = quality2 === "high" ? 285 : 110;
    const shrubs = quality2 === "high" ? 470 : 190;
    let added = 0;
    let attempts = 0;
    while (added < total && attempts < total * 14) {
      attempts++;
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 112;
      const x = Math.cos(angle) * radius * 1.08;
      const z = Math.sin(angle) * radius * 0.94;
      const h = terrainHeight(x, z);
      if (h < 2.15 || h > 29.5) continue;
      const slope = terrainSlope(x, z);
      if (slope > 0.95) continue;
      const pathDistance = distanceToPolyline(x, z, PATH_POINTS);
      if (pathDistance < 1.8) continue;
      if (Math.hypot(x - WORLD.lighthouse.x, z - WORLD.lighthouse.z) < 12) continue;
      if (h > 16 && random() < 0.5) continue;
      if (noise.fbm(x * 0.08 + 4.1, z * 0.08 - 9.3, 3) < -0.12 && random() < 0.55) continue;
      const dry = h < 5.3 && random() < 0.65 || random() < 0.08;
      const blades = 3 + Math.floor(random() * 4);
      const scale = (0.78 + random() * 0.9) * (h < 5 ? 0.86 : 1);
      const base = new THREE6.Vector3(x, h + 0.02, z);
      for (let b = 0; b < blades; b++) {
        addBlade(builder, base, random, dry ? "dry" : "grass", scale);
      }
      added++;
    }
    let shrubCount = 0;
    attempts = 0;
    while (shrubCount < shrubs && attempts < shrubs * 30) {
      attempts++;
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 112;
      const x = Math.cos(angle) * radius * 1.08;
      const z = Math.sin(angle) * radius * 0.94;
      const h = terrainHeight(x, z);
      if (h < 2 || h > 28) continue;
      if (terrainSlope(x, z) > 0.92) continue;
      if (distanceToPolyline(x, z, PATH_POINTS) < 1.5) continue;
      if (Math.hypot(x - WORLD.lighthouse.x, z - WORLD.lighthouse.z) < 11) continue;
      if (noise.fbm(x * 0.07 + 9.1, z * 0.07 - 4.2, 3) < -0.22 && random() < 0.5) continue;
      const broad = random() < 0.22;
      addShrub(builder, new THREE6.Vector3(x, h + 0.01, z), random, 0.75 + random() * 0.7, broad);
      shrubCount++;
    }
    const fernSites = [];
    for (const palm of palmPositions) {
      const count = 2 + Math.floor(random() * 3);
      for (let i = 0; i < count; i++) {
        const angle = random() * Math.PI * 2;
        const distance = 1 + random() * 3.5;
        fernSites.push([palm.x + Math.cos(angle) * distance, palm.z + Math.sin(angle) * distance]);
      }
    }
    for (let i = 0; i < ferns; i++) {
      fernSites.push([
        -55 + random() * 150,
        -48 + random() * 145
      ]);
    }
    let fernCount = 0;
    for (const [x, z] of fernSites) {
      if (fernCount >= ferns + palmPositions.length * 4) break;
      const h = terrainHeight(x, z);
      if (h < 2.1 || h > 24) continue;
      if (terrainSlope(x, z) > 1) continue;
      if (distanceToPolyline(x, z, PATH_POINTS) < 1.2) continue;
      if (Math.hypot(x - WORLD.lighthouse.x, z - WORLD.lighthouse.z) < 17) continue;
      addFernCluster(builder, new THREE6.Vector3(x, h + 0.02, z), random, 0.65 + random() * 0.6);
      fernCount++;
    }
    const foreground = [
      [16, 90],
      [30, 86],
      [48, 75],
      [62, 65]
    ];
    for (const [x, z] of foreground) {
      const h = terrainHeight(x, z);
      if (h > 0.9) {
        addFernCluster(builder, new THREE6.Vector3(x, h + 0.01, z), random, 1 + random() * 0.55);
        addShrub(builder, new THREE6.Vector3(x + 0.8, h + 0.01, z + 0.4), random, 1, true);
      }
    }
    const accentSites = [
      [15, 81],
      [27, 76],
      [50, 61],
      [72, 44],
      [92, 18],
      [-9, 73],
      [64, 55],
      [36, 71]
    ];
    for (const [x, z] of accentSites) {
      const h = terrainHeight(x, z);
      if (h < 1.2) continue;
      if (distanceToPolyline(x, z, PATH_POINTS) < 1) continue;
      addShrub(builder, new THREE6.Vector3(x, h + 0.01, z), random, 0.95 + random() * 0.65, random() < 0.5);
    }
  }

  // trees.js
  var THREE7 = GalleryEngine;
  var UP2 = new THREE7.Vector3(0, 1, 0);
  var barkDark = new THREE7.Color("#4a3a29");
  var barkLight = new THREE7.Color("#7c6344");
  var leafDeep = new THREE7.Color("#2c4727");
  var leafMid = new THREE7.Color("#557238");
  var leafLight = new THREE7.Color("#859a50");
  var leafWarm = new THREE7.Color("#9a8e4a");
  function addTriangle(builder, a, b, c, color, flex, phase) {
    builder.addTriangle(a, b, c, color, color, color, flex, flex, flex, phase);
  }
  function addTreeTrunk(builder, base, height, radius, seed) {
    const random = mulberry32(seed);
    const sides = 5;
    const rings = 6;
    const phase = seed * 0.13;
    const points = [];
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1);
      const offsetX = Math.sin(t * 3.1 + seed) * 0.22 * height;
      const offsetZ = Math.cos(t * 2.4 + seed * 1.7) * 0.14 * height;
      points.push(new THREE7.Vector3(
        base.x + offsetX * t,
        base.y + height * t,
        base.z + offsetZ * t
      ));
    }
    const ringPoints = [];
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1);
      const rad = radius * (1 - t * 0.72) * (1 + 0.16 * Math.sin(seed + t * 8));
      const center = points[r];
      const current = [];
      for (let s = 0; s < sides; s++) {
        const angle = s / sides * Math.PI * 2;
        current.push(new THREE7.Vector3(
          center.x + Math.cos(angle) * rad,
          center.y,
          center.z + Math.sin(angle) * rad
        ));
      }
      ringPoints.push(current);
    }
    for (let r = 0; r < rings - 1; r++) {
      for (let s = 0; s < sides; s++) {
        const ns = (s + 1) % sides;
        const a = ringPoints[r][s];
        const b = ringPoints[r][ns];
        const c = ringPoints[r + 1][s];
        const d = ringPoints[r + 1][ns];
        const color = barkDark.clone().lerp(barkLight, 0.22 + random() * 0.4);
        addTriangle(builder, a, c, b, color, 0.02 + r * 0.015, phase);
        addTriangle(builder, b, c, d, color, 0.02 + r * 0.015, phase);
      }
    }
    return points[rings - 1];
  }
  function addBroadleaf(builder, origin, direction, length, width, random, phase, heightFactor) {
    const side = new THREE7.Vector3().crossVectors(direction, UP2).normalize();
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    const lift = length * (0.2 + random() * 0.3);
    const segments = 3;
    const colorShift = random();
    let prevA = null;
    let prevB = null;
    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const profile = Math.sin(Math.PI * Math.pow(t, 0.7));
      const center = origin.clone().addScaledVector(direction, length * t).addScaledVector(side, Math.sin(t * 4 + phase) * width * 0.25 * t);
      center.y += lift * Math.sin(t * Math.PI * 0.8) - length * 0.22 * t * t;
      const w = Math.max(8e-3, width * profile * (0.8 - t * 0.25));
      const a = center.clone().addScaledVector(side, w);
      const b = center.clone().addScaledVector(side, -w * 0.7);
      if (s > 0) {
        const cA = leafDeep.clone().lerp(leafMid, 0.3 + t * 0.8);
        const cB = leafMid.clone().lerp(leafLight, Math.max(0, t - 0.35) * 1.2);
        if (colorShift > 0.82) cB.lerp(leafWarm, 0.24);
        builder.addQuad(
          prevA,
          prevB,
          b,
          a,
          cA,
          cA,
          cB,
          cB,
          0.2 + heightFactor * 0.7,
          0.2 + heightFactor * 0.7,
          0.22 + heightFactor * 0.76,
          0.22 + heightFactor * 0.76,
          phase
        );
      }
      prevA = a;
      prevB = b;
    }
    const tipColor = leafLight.clone().lerp(leafWarm, random() * 0.22);
    builder.addTriangle(
      prevA,
      prevB,
      origin.clone().addScaledVector(direction, length).addScaledVector(UP2, lift * 0.32 - length * 0.22),
      leafLight,
      leafLight,
      tipColor,
      0.96,
      0.96,
      0.99,
      phase
    );
  }
  function addCanopyLeafClusters(builder, crown, random, seed, treeScale) {
    const clusters = 4 + Math.floor(random() * 3);
    for (let c = 0; c < clusters; c++) {
      const angle = random() * Math.PI * 2;
      const clusterRadius = 0.35 + random() * 1.55;
      const clusterCenter = crown.clone().add(new THREE7.Vector3(
        Math.cos(angle) * clusterRadius * treeScale,
        (random() - 0.15) * 1.35 * treeScale,
        Math.sin(angle) * clusterRadius * treeScale
      ));
      const leaves = 17 + Math.floor(random() * 9);
      for (let i = 0; i < leaves; i++) {
        const az = i / leaves * Math.PI * 2 + random() * 0.85;
        const dir = new THREE7.Vector3(
          Math.cos(az) * (0.55 + random() * 0.75),
          0.2 + random() * 0.75,
          Math.sin(az) * (0.55 + random() * 0.75)
        ).normalize();
        const origin = clusterCenter.clone().add(new THREE7.Vector3(
          (random() - 0.5) * 0.9 * treeScale,
          (random() - 0.5) * 0.8 * treeScale,
          (random() - 0.5) * 0.9 * treeScale
        ));
        const length = (1.15 + random() * 1.1) * treeScale;
        const width = (0.42 + random() * 0.4) * treeScale;
        addBroadleaf(
          builder,
          origin,
          dir,
          length,
          width,
          random,
          seed + i * 0.13 + c * 0.31,
          0.35 + random() * 0.55
        );
      }
    }
    const innerLeaves = 26 + Math.floor(random() * 14);
    for (let i = 0; i < innerLeaves; i++) {
      const az = random() * Math.PI * 2;
      const dir = new THREE7.Vector3(
        Math.cos(az) * (0.4 + random() * 0.55),
        0.06 + random() * 0.55,
        Math.sin(az) * (0.4 + random() * 0.55)
      ).normalize();
      const origin = crown.clone().add(new THREE7.Vector3(
        (random() - 0.5) * 2 * treeScale,
        (random() - 0.4) * 1.2 * treeScale,
        (random() - 0.5) * 2 * treeScale
      ));
      addBroadleaf(
        builder,
        origin,
        dir,
        (0.8 + random() * 0.9) * treeScale,
        (0.3 + random() * 0.3) * treeScale,
        random,
        seed + i * 0.21,
        0.2 + random() * 0.4
      );
    }
  }
  function addTropicalTree(builder, x, z, seed, scale = 1) {
    const random = mulberry32(seed);
    const ground = terrainHeight(x, z);
    const height = (2.6 + random() * 2.7) * scale;
    const radius = (0.2 + random() * 0.17) * scale;
    const base = new THREE7.Vector3(x, ground - 0.1, z);
    const crown = addTreeTrunk(builder, base, height, radius, seed);
    addCanopyLeafClusters(builder, crown, random, seed, scale);
    return height;
  }
  function addTropicalForest(builder, palmPositions = []) {
    const random = mulberry32(91031);
    const target = Gallery.touch ? 68 : 128;
    let added = 0;
    let attempts = 0;
    while (added < target && attempts < target * 40) {
      attempts++;
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 106;
      const x = Math.cos(angle) * radius * 1.08;
      const z = Math.sin(angle) * radius * 0.94;
      const h = terrainHeight(x, z);
      if (h < 5.4 || h > 35) continue;
      if (terrainSlope(x, z) > 1) continue;
      if (distanceToPolyline(x, z, PATH_POINTS) < 3.2) continue;
      if (Math.hypot(x - WORLD.lighthouse.x, z - WORLD.lighthouse.z) < 23) continue;
      let tooClose = false;
      for (const palm of palmPositions) {
        if (Math.hypot(x - palm.x, z - palm.z) < 2.8) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      if (noise.fbm(x * 0.045 + 3.3, z * 0.045 - 8.1, 3) < -0.34 && random() < 0.55) continue;
      addTropicalTree(builder, x, z, 7e3 + added * 17, 1.24 + random() * 0.8);
      added++;
    }
    const heroes = [
      [-6, 35, 1.55],
      [18, 30, 1.5],
      [-44, 34, 1.45],
      [28, 18, 1.6],
      [-19, 48, 1.35],
      [4, 10, 1.55],
      [33, 53, 1.4],
      [56, 38, 1.4],
      [-2, 56, 1.3]
    ];
    for (let i = 0; i < heroes.length; i++) {
      const [x, z, s] = heroes[i];
      if (terrainHeight(x, z) < 4) continue;
      addTropicalTree(builder, x, z, 8500 + i * 31, s);
    }
  }

  // foliage.js
  var THREE8 = GalleryEngine;
  var windUniforms = {
    time: { value: 0 },
    strength: { value: 0.55 },
    direction: { value: new THREE8.Vector2(0.94, 0.34).normalize() },
    sunDirView: { value: new THREE8.Vector3(0, 0, -1) },
    sunColor: { value: new THREE8.Color("#ffcf9c") },
    scatter: { value: 0.3 }
  };
  function windChunk() {
    return (
      /* glsl */
      `
    uniform float uTime;
    uniform float uWindStrength;
    uniform vec2 uWindDir;
    attribute float aFlex;
    attribute float aPhase;

    vec3 applyWind(vec3 p) {
      float phase = aPhase;
      float gust = 0.5 + 0.5 * sin(uTime * 0.36 + phase * 2.7);
      float sway = sin(uTime * (0.82 + 0.22 * fract(phase)) + phase * 2.1 + p.x * 0.025 + p.z * 0.018);
      float ripple = sin(uTime * 3.35 + p.x * 0.82 + p.z * 0.64 + phase * 10.0);
      float fine = sin(uTime * 5.3 + p.y * 2.1 + phase * 17.0);
      float flex = aFlex;
      float amplitude = uWindStrength;
      vec3 offset = vec3(0.0);
      offset.x = (uWindDir.x * (sway * 0.48 + gust * 0.36) + ripple * 0.09) * flex * amplitude;
      offset.z = (uWindDir.y * (sway * 0.48 + gust * 0.36) + ripple * 0.07) * flex * amplitude;
      offset.y = (-abs(sway) * 0.16 + gust * 0.06 + fine * flex * 0.045) * flex * amplitude;
      offset.xz += vec2(fine, ripple) * flex * flex * 0.035 * amplitude;
      return offset;
    }
  `
    );
  }
  function injectWind(shader) {
    shader.uniforms.uTime = windUniforms.time;
    shader.uniforms.uWindStrength = windUniforms.strength;
    shader.uniforms.uWindDir = windUniforms.direction;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
${windChunk()}`).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
transformed += applyWind(transformed);`
    );
  }
  function createFoliageMaterial() {
    const material = new THREE8.MeshStandardMaterial({
      vertexColors: true,
      side: THREE8.DoubleSide,
      roughness: 0.57,
      metalness: 0.015,
      alphaTest: 0,
      dithering: true,
      emissive: new THREE8.Color("#071007"),
      emissiveIntensity: 0.18
    });
    material.onBeforeCompile = (shader) => {
      injectWind(shader);
      shader.uniforms.uSunDirView = windUniforms.sunDirView;
      shader.uniforms.uSunColor = windUniforms.sunColor;
      shader.uniforms.uScatter = windUniforms.scatter;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uSunDirView;
        uniform vec3 uSunColor;
        uniform float uScatter;`
      ).replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        vec3 foliageView = normalize(vViewPosition);
        float backlight = pow(clamp(dot(-normal, normalize(uSunDirView)), 0.0, 1.0), 1.25);
        float rimLight = pow(1.0 - clamp(abs(dot(normal, foliageView)), 0.0, 1.0), 2.4);
        reflectedLight.indirectDiffuse += uSunColor * diffuseColor.rgb * uScatter *
          (backlight * (0.55 + rimLight * 0.8) + rimLight * 0.035);`
      );
    };
    material.customProgramCacheKey = () => "island-wind-foliage-v3";
    material.shadowSide = THREE8.DoubleSide;
    return material;
  }
  function createFoliageDepthMaterial() {
    const material = new THREE8.MeshDepthMaterial({
      depthPacking: THREE8.RGBADepthPacking,
      side: THREE8.DoubleSide
    });
    material.onBeforeCompile = injectWind;
    material.customProgramCacheKey = () => "island-wind-foliage-depth-v2";
    return material;
  }
  var _ab = new THREE8.Vector3();
  var _ac = new THREE8.Vector3();
  var _normal = new THREE8.Vector3();
  var FoliageBuilder = class {
    constructor(capacity = 2e4) {
      this.positions = [];
      this.normals = [];
      this.colors = [];
      this.flex = [];
      this.phases = [];
      this.capacity = capacity;
    }
    addTriangle(a, b, c, colorA, colorB = colorA, colorC = colorA, flexA = 0, flexB = flexA, flexC = flexA, phase = 0) {
      _ab.subVectors(b, a);
      _ac.subVectors(c, a);
      _normal.crossVectors(_ab, _ac).normalize();
      this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      this.normals.push(
        _normal.x,
        _normal.y,
        _normal.z,
        _normal.x,
        _normal.y,
        _normal.z,
        _normal.x,
        _normal.y,
        _normal.z
      );
      this.colors.push(
        colorA.r,
        colorA.g,
        colorA.b,
        colorB.r,
        colorB.g,
        colorB.b,
        colorC.r,
        colorC.g,
        colorC.b
      );
      this.flex.push(flexA, flexB, flexC);
      this.phases.push(phase, phase, phase);
    }
    addQuad(a, b, c, d, colorA, colorB, colorC, colorD, flexA, flexB, flexC, flexD, phase) {
      this.addTriangle(a, b, c, colorA, colorB, colorC, flexA, flexB, flexC, phase);
      this.addTriangle(a, c, d, colorA, colorC, colorD, flexA, flexC, flexD, phase);
    }
    addGeometry(geometry, matrix, color, flex, phase) {
      const positions = geometry.attributes.position;
      const normals = geometry.attributes.normal;
      const index = geometry.index;
      const indices = index ? index.array : null;
      const count = indices ? indices.length : positions.count;
      const v = new THREE8.Vector3();
      const n = new THREE8.Vector3();
      for (let i = 0; i < count; i += 3) {
        const ia = indices ? indices[i] : i;
        const ib = indices ? indices[i + 1] : i + 1;
        const ic = indices ? indices[i + 2] : i + 2;
        const p = [ia, ib, ic].map((idx) => {
          v.fromBufferAttribute(positions, idx).applyMatrix4(matrix);
          return v.clone();
        });
        const normal = new THREE8.Vector3();
        if (normals) {
          n.fromBufferAttribute(normals, ia).transformDirection(matrix);
          normal.copy(n);
        } else {
          _ab.subVectors(p[1], p[0]);
          _ac.subVectors(p[2], p[0]);
          normal.crossVectors(_ab, _ac).normalize();
        }
        this.positions.push(p[0].x, p[0].y, p[0].z, p[1].x, p[1].y, p[1].z, p[2].x, p[2].y, p[2].z);
        this.normals.push(normal.x, normal.y, normal.z, normal.x, normal.y, normal.z, normal.x, normal.y, normal.z);
        this.colors.push(color.r, color.g, color.b, color.r, color.g, color.b, color.r, color.g, color.b);
        this.flex.push(flex, flex, flex);
        this.phases.push(phase, phase, phase);
      }
    }
    build() {
      const geometry = new THREE8.BufferGeometry();
      geometry.setAttribute("position", new THREE8.Float32BufferAttribute(this.positions, 3));
      geometry.setAttribute("normal", new THREE8.Float32BufferAttribute(this.normals, 3));
      geometry.setAttribute("color", new THREE8.Float32BufferAttribute(this.colors, 3));
      geometry.setAttribute("aFlex", new THREE8.Float32BufferAttribute(this.flex, 1));
      geometry.setAttribute("aPhase", new THREE8.Float32BufferAttribute(this.phases, 1));
      geometry.computeBoundingSphere();
      return geometry;
    }
  };

  // palms.js
  var THREE9 = GalleryEngine;
  var { mergeGeometries } = GalleryEngine;
  var UP3 = new THREE9.Vector3(0, 1, 0);
  var PALMS = [
    { x: 22, z: 79, height: 12.4, lean: [0.23, 0.97], bend: 3.5, seed: 11, scale: 1.08 },
    { x: 32, z: 73, height: 10.2, lean: [0.48, 0.88], bend: 2.7, seed: 12, scale: 0.94 },
    { x: 47, z: 64, height: 11.8, lean: [0.67, 0.74], bend: 2.1, seed: 13, scale: 1.02 },
    { x: 55, z: 57, height: 9.2, lean: [0.86, 0.51], bend: 2.6, seed: 14, scale: 0.88 },
    { x: 66, z: 49, height: 13.1, lean: [0.9, 0.43], bend: 1.8, seed: 15, scale: 1.06 },
    { x: 76, z: 38, height: 10.6, lean: [0.98, 0.18], bend: 2.4, seed: 16, scale: 0.97 },
    { x: 88, z: 22, height: 11.4, lean: [0.91, -0.4], bend: 2.7, seed: 17, scale: 1 },
    { x: 96, z: 9, height: 9.7, lean: [0.82, -0.56], bend: 3.1, seed: 18, scale: 0.91 },
    { x: 7, z: 76, height: 13.2, lean: [-0.25, 0.97], bend: 2.9, seed: 19, scale: 1.04 },
    { x: 5, z: 86, height: 9.4, lean: [0.15, 1], bend: 4.2, seed: 20, scale: 0.86 },
    { x: 18, z: 68, height: 11.7, lean: [0.3, -0.95], bend: 1.9, seed: 21, scale: 0.96 },
    { x: 42, z: 48, height: 10.2, lean: [0.5, 0.86], bend: 2.2, seed: 22, scale: 0.93 },
    { x: 58, z: 32, height: 11, lean: [0.96, 0.3], bend: 1.7, seed: 23, scale: 1 },
    { x: 12, z: 84, height: 13.6, lean: [0.12, 1], bend: 4.6, seed: 24, scale: 1.12 },
    { x: 38, z: 67, height: 11.2, lean: [0.48, 0.82], bend: 2.4, seed: 25, scale: 0.98 },
    { x: 63, z: 61, height: 12.5, lean: [0.82, 0.55], bend: 3.2, seed: 26, scale: 1.03 },
    { x: 104, z: 9, height: 11.8, lean: [0.78, -0.62], bend: 3.4, seed: 27, scale: 0.93 },
    { x: 75, z: -2, height: 14.4, lean: [0.91, -0.3], bend: 2, seed: 28, scale: 1.1 },
    { x: 48, z: -6, height: 13.2, lean: [0.5, 0.86], bend: 2.3, seed: 29, scale: 1.02 },
    { x: -16, z: 66, height: 12.9, lean: [-0.42, 0.9], bend: 2.6, seed: 30, scale: 1 },
    { x: -44, z: 63, height: 10.8, lean: [-0.7, 0.7], bend: 2.8, seed: 31, scale: 0.9 }
  ];
  var trunkBaseColor = new THREE9.Color("#765b3d");
  var trunkLightColor = new THREE9.Color("#9c7c55");
  var trunkDarkColor = new THREE9.Color("#493729");
  var trunkMossColor = new THREE9.Color("#5d6038");
  var leafBaseColor = new THREE9.Color("#3c5b2b");
  var leafMidColor = new THREE9.Color("#6d8a42");
  var leafLightColor = new THREE9.Color("#9eaa60");
  var leafDryColor = new THREE9.Color("#9b8246");
  var deadLeafColor = new THREE9.Color("#685337");
  var deadLeafDark = new THREE9.Color("#4d3c29");
  var coconutColor = new THREE9.Color("#4c4424");
  var ribColor = new THREE9.Color("#7b7c48");
  function makeTrunkGeometry(palm, random) {
    const baseY = terrainHeight(palm.x, palm.z) - 0.22;
    const lean = new THREE9.Vector2(palm.lean[0], palm.lean[1]).normalize();
    const leanX = lean.x * palm.bend;
    const leanZ = lean.y * palm.bend;
    const height = palm.height * palm.scale;
    const radialSegments = 12;
    const rings = 36;
    const baseRadius = 0.55 * palm.scale;
    const tipRadius = 0.19 * palm.scale;
    const positions = [];
    const colors = [];
    const indices = [];
    const sideOffset = 0.32 * palm.scale;
    const lateral = new THREE9.Vector2(-lean.y, lean.x);
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const centerX = palm.x + leanX * Math.pow(t, 1.65) + lateral.x * Math.sin(t * Math.PI) * sideOffset + Math.sin(t * 8.2 + palm.seed) * 0.08 * Math.sin(t * Math.PI);
      const centerY = baseY + height * t;
      const centerZ = palm.z + leanZ * Math.pow(t, 1.65) + lateral.y * Math.sin(t * Math.PI) * sideOffset + Math.cos(t * 7.4 + palm.seed) * 0.07 * Math.sin(t * Math.PI);
      const flare = 1 + 0.7 * Math.exp(-t * 20);
      const stemWave = 1 + 0.026 * Math.sin(t * 62 + palm.seed * 3);
      const radius = lerp(baseRadius, tipRadius, Math.pow(t, 0.72)) * flare * stemWave;
      for (let j = 0; j < radialSegments; j++) {
        const angle = j / radialSegments * Math.PI * 2;
        const radial = (0.84 + 0.16 * Math.sin(angle * 3 + t * 7 + palm.seed)) * radius;
        const x = centerX + Math.cos(angle) * radial;
        const y = centerY + (Math.sin(angle) < -0.4 ? 0.016 : 0);
        const z = centerZ + Math.sin(angle) * radial;
        positions.push(x, y, z);
        const ridge = 0.5 + 0.5 * Math.sin(t * 125 + angle * 2 + palm.seed);
        const band = 0.5 + 0.5 * Math.sin(t * 44 + 1.7);
        const c = new THREE9.Color().copy(trunkDarkColor);
        c.lerp(trunkBaseColor, 0.4 + band * 0.35);
        c.lerp(trunkLightColor, ridge * 0.22 + (1 - t) * 0.12);
        if (t < 0.05) c.lerp(trunkMossColor, 0.2 * (1 - t / 0.05));
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const nextJ = (j + 1) % radialSegments;
        const a = i * radialSegments + j;
        const b = i * radialSegments + nextJ;
        const c = (i + 1) * radialSegments + j;
        const d = (i + 1) * radialSegments + nextJ;
        indices.push(a, c, b, b, c, d);
      }
    }
    const topCenterIndex = positions.length / 3;
    positions.push(palm.x + leanX, baseY + height + 0.06, palm.z + leanZ);
    colors.push(trunkDarkColor.r, trunkDarkColor.g, trunkDarkColor.b);
    for (let j = 0; j < radialSegments; j++) {
      const a = (rings - 1) * radialSegments + j;
      const b = (rings - 1) * radialSegments + (j + 1) % radialSegments;
      indices.push(topCenterIndex, b, a);
    }
    const bottomIndex = positions.length / 3;
    positions.push(palm.x, baseY - 0.15, palm.z);
    colors.push(trunkDarkColor.r, trunkDarkColor.g, trunkDarkColor.b);
    for (let j = 0; j < radialSegments; j++) {
      const a = j;
      const b = (j + 1) % radialSegments;
      indices.push(bottomIndex, a, b);
    }
    const geometry = new THREE9.BufferGeometry();
    geometry.setAttribute("position", new THREE9.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE9.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return {
      geometry,
      crown: new THREE9.Vector3(palm.x + leanX, baseY + height + 0.16, palm.z + leanZ)
    };
  }
  function rachisPoint(crown, direction, lateral, length, t, dead, randomPhase) {
    const lateralAmount = dead ? 0.12 : 0.32;
    const arch = dead ? 0.22 : 0.62;
    const droop = dead ? 0.77 : 0.53;
    const x = crown.x + direction.x * length * t + lateral.x * Math.sin(t * Math.PI) * lateralAmount + Math.sin(t * 5 + randomPhase) * 0.1 * t;
    const z = crown.z + direction.z * length * t + lateral.y * Math.sin(t * Math.PI) * lateralAmount;
    const y = crown.y + length * (arch * Math.sin(t * 1.52) - droop * t * t) - (dead ? t * 0.28 : 0);
    return new THREE9.Vector3(x, y, z);
  }
  function addFrond(builder, crown, angle, opts) {
    const {
      length,
      phase,
      dead,
      seed,
      colorBias = 0,
      upper = false
    } = opts;
    const random = mulberry32(seed);
    const direction = new THREE9.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const lateral = new THREE9.Vector3(-direction.z, 0, direction.x);
    const randomPhase = seed % 1e3 * 0.07;
    const steps = 30;
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      points.push(rachisPoint(crown, direction, lateral, length, t, dead, randomPhase));
    }
    const normalUp = UP3;
    const baseColor = new THREE9.Color();
    const midColor = new THREE9.Color();
    const tipColor = new THREE9.Color();
    const flexAt = (t) => Math.pow(t, 1.42) * (dead ? 1.1 : 0.98);
    const phaseAt = (t, side) => phase + t * 0.8 + side * 0.11;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const p0 = points[i];
      const p1 = points[i + 1];
      const tangent = p1.clone().sub(p0).normalize();
      const side = new THREE9.Vector3().crossVectors(tangent, normalUp).normalize();
      const width0 = lerp(dead ? 0.045 : 0.062, 9e-3, t0);
      const width1 = lerp(dead ? 0.04 : 0.056, 7e-3, t1);
      const a = p0.clone().addScaledVector(side, width0);
      const b = p0.clone().addScaledVector(side, -width0);
      const c = p1.clone().addScaledVector(side, width1);
      const d = p1.clone().addScaledVector(side, -width1);
      const rib = new THREE9.Color().copy(ribColor).lerp(deadLeafColor, dead ? 0.8 : 0.18);
      builder.addTriangle(a, b, c, rib, rib, rib, flexAt(t0), flexAt(t0), flexAt(t1), phaseAt(t0, 1));
      builder.addTriangle(b, d, c, rib, rib, rib, flexAt(t0), flexAt(t1), flexAt(t1), phaseAt(t0, 1));
    }
    const rows = dead ? 13 : 28;
    const leafletScale = dead ? 0.72 : 1.08;
    for (let i = 1; i < rows; i++) {
      const t = 0.095 + i / rows * 0.86;
      if (!dead && random() < 0.045) continue;
      const center = points[Math.min(steps, Math.round(t * steps))];
      const tangent = points[Math.min(steps, Math.round(t * steps) + 1)].clone().sub(points[Math.max(0, Math.round(t * steps) - 1)]).normalize();
      const side = new THREE9.Vector3().crossVectors(tangent, normalUp).normalize();
      const profile = Math.pow(Math.sin(Math.PI * clamp((t - 0.03) / 0.94, 0, 1)), 0.72);
      const lateralLean = direction.clone().multiplyScalar(length * 0.05);
      for (let s = -1; s <= 1; s += 2) {
        const variation = 0.85 + random() * 0.34;
        const leafletLength = (0.68 + length * 0.16) * profile * leafletScale * variation;
        if (leafletLength < 0.08) continue;
        const out = side.clone().multiplyScalar(s);
        const base = center.clone().addScaledVector(out, 0.045);
        const midDistance = leafletLength * (0.54 + random() * 0.06);
        const upTilt = (upper ? 0.11 : 0.04) + (s > 0 ? 0.035 : -0.012);
        const mid = base.clone().addScaledVector(out, midDistance).addScaledVector(tangent, leafletLength * 0.16).addScaledVector(normalUp, upTilt * leafletLength);
        const tip = base.clone().addScaledVector(out, leafletLength).addScaledVector(tangent, leafletLength * 0.37).addScaledVector(normalUp, -leafletLength * (dead ? 0.24 : 0.1 + random() * 0.08));
        const tipMid = base.clone().addScaledVector(out, leafletLength * 0.83).addScaledVector(tangent, leafletLength * 0.31).addScaledVector(normalUp, -leafletLength * (dead ? 0.22 : 0.08));
        const widthBase = 0.042 + (dead ? 8e-3 : 0.025);
        const widthMid = 0.072 + (dead ? 0.012 : 0.045);
        const widthNearTip = 0.048 + (dead ? 0 : 0.03);
        const a = base.clone().addScaledVector(tangent, -widthBase);
        const b = base.clone().addScaledVector(tangent, widthBase);
        const c = mid.clone().addScaledVector(tangent, -widthMid);
        const d = mid.clone().addScaledVector(tangent, widthMid);
        const e = tipMid.clone().addScaledVector(tangent, -widthNearTip);
        const f = tipMid.clone().addScaledVector(tangent, widthNearTip);
        baseColor.copy(dead ? deadLeafDark : leafBaseColor);
        midColor.copy(dead ? deadLeafColor : leafMidColor);
        tipColor.copy(dead ? deadLeafColor : leafLightColor);
        if (!dead) {
          baseColor.lerp(leafBaseColor, 0.3);
          midColor.lerp(leafDryColor, colorBias * 0.2);
          tipColor.lerp(leafDryColor, 0.15 + colorBias * 0.2);
          if (random() < 0.055) tipColor.lerp(leafDryColor, 0.55);
          if (upper) midColor.lerp(leafLightColor, 0.18);
        }
        const flex0 = flexAt(t);
        const flex1 = flexAt(t) + 0.055 * profile;
        const ph = phaseAt(t, s);
        builder.addQuad(a, b, d, c, baseColor, baseColor, midColor, midColor, flex0, flex0, flex1, flex1, ph);
        builder.addQuad(c, d, e, f, midColor, midColor, tipColor, tipColor, flex1, flex1, flex1 + 0.08, flex1 + 0.08, ph);
        builder.addTriangle(f, e, tip, tipColor, tipColor, tipColor, flex1 + 0.08, flex1 + 0.08, flex1 + 0.13, ph);
      }
    }
  }
  function addCoconuts(builder, crown, seed, scale) {
    const random = mulberry32(seed * 7 + 3);
    const count = 4 + Math.floor(random() * 4);
    const baseGeometry = new THREE9.IcosahedronGeometry(0.155 * scale, 1);
    baseGeometry.deleteAttribute("uv");
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const matrix = new THREE9.Matrix4();
      const scaleVector = new THREE9.Vector3(
        0.9 + random() * 0.4,
        0.8 + random() * 0.35,
        0.9 + random() * 0.4
      );
      matrix.compose(
        new THREE9.Vector3(
          crown.x + Math.cos(angle) * (0.18 + random() * 0.26),
          crown.y - 0.12 - random() * 0.38,
          crown.z + Math.sin(angle) * (0.18 + random() * 0.26)
        ),
        new THREE9.Quaternion().setFromEuler(new THREE9.Euler(random() * 0.7, random() * 3, random() * 0.7)),
        scaleVector
      );
      const color = new THREE9.Color().copy(coconutColor).lerp(trunkMossColor, random() * 0.35);
      builder.addGeometry(baseGeometry, matrix, color, 0.05, seed + i * 0.1);
    }
    baseGeometry.dispose();
  }
  function createPalms(quality2 = "high") {
    const foliageBuilder = new FoliageBuilder(9e4);
    const trunkGeometries = [];
    const leafMaterial = createFoliageMaterial();
    const depthMaterial = createFoliageDepthMaterial();
    const trunkMaterial = new THREE9.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.01,
      dithering: true
    });
    const palmCount = quality2 === "high" ? PALMS.length : Math.min(PALMS.length, 9);
    for (let p = 0; p < palmCount; p++) {
      const palm = PALMS[p];
      const random = mulberry32(palm.seed * 41 + 7);
      const { geometry, crown } = makeTrunkGeometry(palm, random);
      trunkGeometries.push(geometry);
      addCoconuts(foliageBuilder, crown, palm.seed, palm.scale);
      const frondCount = Math.round(13 + random() * 4);
      const phase = random() * 100;
      for (let i = 0; i < frondCount; i++) {
        const angle = i / frondCount * Math.PI * 2 + random() * 0.33 + palm.seed;
        const upper = i < 3 && random() < 0.9;
        const length = (upper ? 4.05 : 4.8 + random() * 1.5) * palm.scale;
        addFrond(foliageBuilder, crown, angle, {
          length,
          phase: phase + i * 0.37 + random() * 0.4,
          dead: false,
          seed: palm.seed * 100 + i,
          colorBias: random() * 0.5 + (upper ? 0.1 : 0),
          upper
        });
      }
      for (let d = 0; d < 2; d++) {
        const angle = random() * Math.PI * 2;
        addFrond(foliageBuilder, crown, angle, {
          length: (3 + random() * 1.3) * palm.scale,
          phase: phase + 4 + d,
          dead: true,
          seed: palm.seed * 300 + d,
          colorBias: 0.4
        });
      }
    }
    const palmPositions = PALMS.slice(0, palmCount).map((p) => ({ x: p.x, z: p.z }));
    addGroundcover(foliageBuilder, palmPositions, quality2);
    addTropicalForest(foliageBuilder, palmPositions);
    const trunkGeometry = mergeGeometries(trunkGeometries, false);
    for (const geometry of trunkGeometries) geometry.dispose();
    trunkGeometry.computeBoundingSphere();
    const trunkMesh = new THREE9.Mesh(trunkGeometry, trunkMaterial);
    trunkMesh.name = "Palm trunks";
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    const leafGeometry = foliageBuilder.build();
    const leafMesh = new THREE9.Mesh(leafGeometry, leafMaterial);
    leafMesh.name = "Palm canopy and undergrowth";
    leafMesh.castShadow = true;
    leafMesh.receiveShadow = true;
    leafMesh.customDepthMaterial = depthMaterial;
    leafMesh.frustumCulled = true;
    const group = new THREE9.Group();
    group.name = "Palm grove";
    group.add(trunkMesh, leafMesh);
    return {
      group,
      leafMesh,
      trunkMesh,
      leafMaterial,
      windUniforms,
      palmPositions
    };
  }

  // scenery.js
  var THREE10 = GalleryEngine;
  var { mergeGeometries: mergeGeometries2, mergeVertices } = GalleryEngine;
  var rockMaterialBaseColor = new THREE10.Color("#605a4d");
  var rockMaterialLight = new THREE10.Color("#998b77");
  var rockMaterialDark = new THREE10.Color("#3d3b34");
  var rockMoss = new THREE10.Color("#58623e");
  var rockMossLight = new THREE10.Color("#707b4a");
  var rockLichen = new THREE10.Color("#9a7650");
  function createRockGeometry({
    seed = 1,
    scale = [1, 1, 1],
    detail = 2,
    roughness = 0.26,
    tall = false
  } = {}) {
    let geometry = new THREE10.IcosahedronGeometry(1, detail);
    geometry.deleteAttribute("uv");
    geometry.deleteAttribute("normal");
    const position = geometry.attributes.position;
    const v = new THREE10.Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      const n1 = noise.noise2(v.x * 2.3 + seed * 1.9, v.y * 2.7 + v.z * 1.78 - seed);
      const n2 = noise.noise2(v.z * 5.2 - seed * 0.7, v.x * 4.8 + v.y * 3.7);
      const n3 = noise.noise2(v.y * 10 + seed, v.x * 8.5 - v.z * 6.2);
      const radial = 1 + n1 * roughness + n2 * roughness * 0.35 + n3 * roughness * 0.12;
      let y = v.y * radial * scale[1];
      if (tall) {
        y += (1 - Math.abs(v.x * v.z)) * 0.14 * scale[1];
        if (y > 0.5 * scale[1]) y *= 0.95;
      }
      if (y < -0.52 * scale[1]) {
        y = -0.52 * scale[1] + (y + 0.52 * scale[1]) * 0.25;
      }
      position.setXYZ(i, v.x * radial * scale[0], y, v.z * radial * scale[2]);
    }
    geometry = mergeVertices(geometry, 1e-4);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
  function colorRockGeometry(geometry, seed, mossAmount = 1) {
    const position = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const colors = new Float32Array(position.count * 3);
    const wetness = new Float32Array(position.count);
    const normalVec = new THREE10.Vector3();
    const color = new THREE10.Color();
    const color2 = new THREE10.Color();
    for (let i = 0; i < position.count; i++) {
      normalVec.fromBufferAttribute(normal, i);
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const n = noise.fbm(x * 0.72 + seed * 3.7, z * 0.68 + y * 0.52, 4);
      const grain = noise.noise2(x * 4.2, z * 4.1 + y * 2);
      color.copy(rockMaterialDark).lerp(rockMaterialBaseColor, 0.48 + n * 0.6);
      color.lerp(rockMaterialLight, clamp(grain * 0.5 + 0.15, 0, 0.55));
      const moss = smoothstep(0.35, 0.88, normalVec.y + n * 0.2) * smoothstep(0.5, 4, y) * mossAmount * smoothstep(0.15, 0.55, n + 0.2);
      color2.copy(rockMoss).lerp(rockMossLight, clamp(grain + 0.35, 0, 1));
      color.lerp(color2, moss * 0.8);
      const lichen = smoothstep(0.76, 0.9, noise.noise2(x * 2.2 + seed, z * 2.3 - y));
      color.lerp(rockLichen, lichen * 0.28);
      const wet = (1 - smoothstep(0, 1.7, y)) * (0.35 + 0.65 * smoothstep(-1.8, 0.3, y));
      color.lerp(rockMaterialDark, wet * 0.44);
      wetness[i] = clamp(wet + moss * 0.05);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    geometry.setAttribute("color", new THREE10.BufferAttribute(colors, 3));
    geometry.setAttribute("aWet", new THREE10.BufferAttribute(wetness, 1));
  }
  function makeRockMaterial() {
    const material = new THREE10.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.015,
      dithering: true
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float aWet;\nvarying float vWet;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWet = aWet;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vWet;").replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.94, 0.34, vWet);"
      );
    };
    material.customProgramCacheKey = () => "island-rock-material-v2";
    return material;
  }
  function shorelinePoint(angle, offset = 0) {
    let previousRadius = 0.72;
    let previousHeight = 999;
    for (let r = 0.72; r <= 1.24; r += 0.012) {
      const x = Math.cos(angle) * 119 * r;
      const z = Math.sin(angle) * 96 * r;
      const h = terrainHeight(x, z);
      if (previousHeight > 0 && h <= 0) {
        const t = previousHeight / Math.max(1e-4, previousHeight - h);
        const radius = lerp(previousRadius, r, t) + offset;
        return new THREE10.Vector3(Math.cos(angle) * 119 * radius, 0, Math.sin(angle) * 96 * radius);
      }
      previousHeight = h;
      previousRadius = r;
    }
    return new THREE10.Vector3(Math.cos(angle) * 119 * 1.02, 0, Math.sin(angle) * 96 * 1.02);
  }
  function addRock(geometries, x, z, s, seed, options = {}) {
    const height = terrainHeight(x, z);
    const scaleY = s * (options.heightScale || 0.72);
    const geometry = createRockGeometry({
      seed,
      scale: [s * (0.72 + seed % 7 * 0.06), scaleY, s * (0.76 + seed % 5 * 0.08)],
      detail: options.detail ?? (s > 3.5 ? 3 : 2),
      roughness: options.roughness ?? 0.26,
      tall: !!options.tall
    });
    const meshMatrix = new THREE10.Matrix4().compose(
      new THREE10.Vector3(x, (options.baseY ?? height) + scaleY * (options.sink ?? 0.12), z),
      new THREE10.Quaternion().setFromEuler(new THREE10.Euler(
        seed % 13 * 0.013,
        seed * 0.77 % (Math.PI * 2),
        seed % 11 * 0.011
      )),
      new THREE10.Vector3(1, 1, 1)
    );
    geometry.applyMatrix4(meshMatrix);
    colorRockGeometry(geometry, seed, options.moss ?? 1);
    geometries.push(geometry);
  }
  function createRocks(quality2 = "high") {
    const random = mulberry32(70311);
    const geometries = [];
    const high = quality2 === "high";
    const coveRocks = [
      [9, 88, 0.85, 0.9],
      [18, 85.5, 0.55, 0.7],
      [29, 84, 0.7, 0.8],
      [40, 82, 1.1, 1.1],
      [48, 80, 0.82, 0.9],
      [6, 82, 1.2, 0.9],
      [66, 71, 1.5, 1]
    ];
    for (let i = 0; i < coveRocks.length; i++) {
      const [x, z, s, hScale] = coveRocks[i];
      addRock(geometries, x, z, s, 100 + i, { heightScale: hScale, sink: 0.1 });
    }
    for (let i = 0; i < (high ? 24 : 14); i++) {
      const angle = i / (high ? 24 : 14) * Math.PI * 2 + random() * 0.15;
      const point = shorelinePoint(angle, (random() - 0.5) * 0.035);
      const s = 0.55 + random() * 1.7;
      addRock(geometries, point.x, point.z, s, 200 + i, {
        heightScale: 0.58 + random() * 0.45,
        sink: 0.18,
        moss: 0.7
      });
    }
    const lh = WORLD.lighthouse;
    const lighthouseRocks = [
      [-6.5, 3.5, 2.4],
      [6.5, 4.6, 2.8],
      [5.5, -5.3, 2.1],
      [-4.2, -6.2, 1.7],
      [9.5, 0.3, 1.9],
      [-9, -1.1, 2]
    ];
    for (let i = 0; i < lighthouseRocks.length; i++) {
      const [dx, dz, s] = lighthouseRocks[i];
      addRock(geometries, lh.x + dx, lh.z + dz, s, 300 + i, {
        heightScale: 0.78,
        sink: 0.35,
        moss: 1.2
      });
    }
    const stacks = [
      [121, 44, 4.4, 1.85],
      [-108, 58, 3.1, 2.1],
      [88, -83, 2.8, 1.55]
    ];
    for (let i = 0; i < stacks.length; i++) {
      const [x, z, s, hs] = stacks[i];
      addRock(geometries, x, z, s, 400 + i, {
        baseY: -1.6,
        heightScale: hs,
        sink: 0,
        moss: 0.4,
        detail: 3,
        tall: true,
        roughness: 0.3
      });
      addRock(geometries, x + s * 0.82, z - s * 0.46, s * 0.5, 450 + i, {
        baseY: -1.8,
        heightScale: hs * 0.66,
        sink: 0,
        moss: 0.35,
        detail: 2
      });
      if (i === 0) {
        addRock(geometries, x + s * 0.78, z + s * 0.5, s * 0.66, 470 + i, {
          baseY: -1.3,
          heightScale: hs * 1.15,
          sink: 0,
          moss: 0.5,
          detail: 2,
          tall: true,
          roughness: 0.32
        });
      }
    }
    for (let i = 0; i < (high ? 56 : 26); i++) {
      const angle = 0.35 + random() * 1.55;
      const radius = 0.62 + random() * 0.23;
      const x = Math.cos(angle) * 119 * radius;
      const z = Math.sin(angle) * 96 * radius;
      const h = terrainHeight(x, z);
      if (h < 1.6 || h > 12) continue;
      const s = 0.12 + random() * 0.36;
      addRock(geometries, x, z, s, 600 + i, {
        heightScale: 0.5,
        sink: 0.38,
        moss: 0.5,
        detail: 1
      });
    }
    const merged = mergeGeometries2(geometries, false);
    for (const geometry of geometries) geometry.dispose();
    merged.computeBoundingSphere();
    const material = makeRockMaterial();
    const mesh = new THREE10.Mesh(merged, material);
    mesh.name = "Shoreline rocks and sea stacks";
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  function makeBeamGeometry(length = 105, radius = 9.5, segments = 36, rings = 14) {
    const positions = [];
    const ts = [];
    const indices = [];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const ringRadius = Math.max(0.1, radius * Math.pow(t, 0.82));
      const ringX = length * t;
      for (let s = 0; s <= segments; s++) {
        const angle = s / segments * Math.PI * 2;
        positions.push(ringX, Math.cos(angle) * ringRadius, Math.sin(angle) * ringRadius);
        ts.push(t);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segments; s++) {
        const a = r * (segments + 1) + s;
        const b = a + 1;
        const c = (r + 1) * (segments + 1) + s;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geometry = new THREE10.BufferGeometry();
    geometry.setAttribute("position", new THREE10.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("aT", new THREE10.Float32BufferAttribute(ts, 1));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  function createBeamMaterial() {
    return new THREE10.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE10.Color("#ffd38b") },
        uOpacity: { value: 0 },
        uIntensity: { value: 2.4 },
        uTime: { value: 0 }
      },
      vertexShader: (
        /* glsl */
        `
      varying float vT;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      attribute float aT;
      void main() {
        vT = aT;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorldPos = world.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      varying float vT;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uIntensity;
      uniform float uTime;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float edge = pow(1.0 - abs(dot(normalize(vWorldNormal), viewDir)), 1.65);
        float axial = smoothstep(0.0, 0.08, vT) * pow(1.0 - vT, 1.45);
        float shimmer = 0.78 + 0.22 * sin(vT * 42.0 - uTime * 4.0 + vWorldPos.y * 0.1);
        float alpha = uOpacity * axial * (0.18 + 0.82 * edge) * shimmer;
        gl_FragColor = vec4(uColor * uIntensity, alpha);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE10.AdditiveBlending,
      side: THREE10.DoubleSide,
      toneMapped: false
    });
  }
  function makeGableRoof(width, depth, eave, ridge) {
    const w = width / 2;
    const d = depth / 2;
    const positions = [
      // left slope
      -w,
      eave,
      -d,
      -w,
      eave,
      d,
      0,
      ridge,
      d,
      -w,
      eave,
      -d,
      0,
      ridge,
      d,
      0,
      ridge,
      -d,
      // right slope
      0,
      ridge,
      -d,
      0,
      ridge,
      d,
      w,
      eave,
      d,
      0,
      ridge,
      -d,
      w,
      eave,
      d,
      w,
      eave,
      -d,
      // gable end triangles
      -w,
      eave,
      d,
      w,
      eave,
      d,
      0,
      ridge,
      d,
      w,
      eave,
      -d,
      -w,
      eave,
      -d,
      0,
      ridge,
      -d
    ];
    const geometry = new THREE10.BufferGeometry();
    geometry.setAttribute("position", new THREE10.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  function createCottage() {
    const group = new THREE10.Group();
    group.name = "Keeper cottage";
    const x = WORLD.lighthouse.x - 11.2;
    const z = WORLD.lighthouse.z + 6.6;
    const y = terrainHeight(x, z) + 0.02;
    group.position.set(x, y, z);
    group.rotation.y = 0.38;
    const foundationMat = new THREE10.MeshStandardMaterial({ color: "#5e5b51", roughness: 0.95 });
    const wallMat = new THREE10.MeshStandardMaterial({ color: "#d6cdbb", roughness: 0.85, metalness: 0.01 });
    const roofMat = new THREE10.MeshStandardMaterial({ color: "#7e3f32", roughness: 0.72, metalness: 0.02 });
    const woodMat = new THREE10.MeshStandardMaterial({ color: "#3d2a1e", roughness: 0.78 });
    const darkTrim = new THREE10.MeshStandardMaterial({ color: "#292c29", roughness: 0.6, metalness: 0.15 });
    const windowMat = new THREE10.MeshStandardMaterial({
      color: "#3f2d20",
      emissive: new THREE10.Color("#ffb45f"),
      emissiveIntensity: 0,
      roughness: 0.28,
      metalness: 0.05
    });
    const foundation = new THREE10.Mesh(new THREE10.BoxGeometry(6.2, 0.7, 4.8), foundationMat);
    foundation.position.y = 0.25;
    foundation.castShadow = foundation.receiveShadow = true;
    group.add(foundation);
    const walls = new THREE10.Mesh(new THREE10.BoxGeometry(5.5, 3, 4.1), wallMat);
    walls.position.y = 2;
    walls.castShadow = walls.receiveShadow = true;
    group.add(walls);
    const roof = new THREE10.Mesh(makeGableRoof(6.4, 5, 3.55, 5.08), roofMat);
    roof.position.y = 0;
    roof.castShadow = roof.receiveShadow = true;
    group.add(roof);
    const ridge = new THREE10.Mesh(new THREE10.BoxGeometry(6.15, 0.13, 0.18), darkTrim);
    ridge.position.set(0, 5.06, 0);
    group.add(ridge);
    const chimney = new THREE10.Mesh(new THREE10.BoxGeometry(0.52, 1.7, 0.62), foundationMat);
    chimney.position.set(1.3, 4.7, -0.85);
    chimney.castShadow = true;
    group.add(chimney);
    const chimneyCap = new THREE10.Mesh(new THREE10.BoxGeometry(0.68, 0.12, 0.78), darkTrim);
    chimneyCap.position.set(1.3, 5.56, -0.85);
    group.add(chimneyCap);
    const door = new THREE10.Mesh(new THREE10.BoxGeometry(0.92, 1.75, 0.11), woodMat);
    door.position.set(0.9, 1.45, 2.07);
    group.add(door);
    const doorKnob = new THREE10.Mesh(new THREE10.SphereGeometry(0.035, 8, 8), darkTrim);
    doorKnob.position.set(1.23, 1.43, 2.15);
    group.add(doorKnob);
    const windowMeshes = [];
    for (const wx of [-1.45, -0.05]) {
      const frame = new THREE10.Mesh(new THREE10.BoxGeometry(0.88, 0.94, 0.11), darkTrim);
      frame.position.set(wx, 2.15, 2.06);
      group.add(frame);
      const glass = new THREE10.Mesh(new THREE10.PlaneGeometry(0.71, 0.76), windowMat);
      glass.position.set(wx, 2.15, 2.13);
      group.add(glass);
      windowMeshes.push(glass);
    }
    const sideWindowFrame = new THREE10.Mesh(new THREE10.BoxGeometry(0.12, 0.9, 0.82), darkTrim);
    sideWindowFrame.position.set(-2.77, 2.1, 0.2);
    group.add(sideWindowFrame);
    const sideWindow = new THREE10.Mesh(new THREE10.PlaneGeometry(0.63, 0.72), windowMat);
    sideWindow.position.set(-2.84, 2.1, 0.2);
    sideWindow.rotation.y = -Math.PI / 2;
    group.add(sideWindow);
    windowMeshes.push(sideWindow);
    const windowLight = new THREE10.PointLight("#ffac57", 0, 18, 2);
    windowLight.position.set(-0.7, 2.2, 2.3);
    group.add(windowLight);
    const step = new THREE10.Mesh(new THREE10.BoxGeometry(1.5, 0.2, 0.5), foundationMat);
    step.position.set(0.9, 0.12, 2.45);
    step.castShadow = true;
    group.add(step);
    group.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return { group, windowMat, windowLight, windowMeshes };
  }
  function createLighthouse() {
    const group = new THREE10.Group();
    group.name = "Lighthouse";
    const lh = WORLD.lighthouse;
    const ground = terrainHeight(lh.x, lh.z);
    group.position.set(lh.x, ground, lh.z);
    const stoneMat = new THREE10.MeshStandardMaterial({ color: "#6a655b", roughness: 0.92, metalness: 0.01 });
    const whiteMat = new THREE10.MeshStandardMaterial({ color: "#e3dac7", roughness: 0.64, metalness: 0.01 });
    const redMat = new THREE10.MeshStandardMaterial({ color: "#963d35", roughness: 0.68, metalness: 0.02 });
    const darkMetal = new THREE10.MeshStandardMaterial({ color: "#242c2b", roughness: 0.4, metalness: 0.7 });
    const woodMat = new THREE10.MeshStandardMaterial({ color: "#3a291f", roughness: 0.8 });
    const lensMat = new THREE10.MeshStandardMaterial({
      color: "#5f4a2c",
      emissive: new THREE10.Color("#ffc168"),
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.1
    });
    const base = new THREE10.Mesh(new THREE10.CylinderGeometry(4.3, 5.2, 1.8, 16), stoneMat);
    base.position.y = 0.45;
    base.castShadow = base.receiveShadow = true;
    group.add(base);
    const baseCap = new THREE10.Mesh(new THREE10.CylinderGeometry(4.4, 4.4, 0.18, 16), darkMetal);
    baseCap.position.y = 1.35;
    baseCap.castShadow = baseCap.receiveShadow = true;
    group.add(baseCap);
    const towerHeight = 14.3;
    const radiusBottom = 2.35;
    const radiusTop = 1.53;
    const radiusAt = (y2) => lerp(radiusBottom, radiusTop, y2 / towerHeight);
    const bands = [
      { height: 2.5, mat: whiteMat },
      { height: 1.65, mat: redMat },
      { height: 2.5, mat: whiteMat },
      { height: 1.55, mat: redMat },
      { height: 2.55, mat: whiteMat },
      { height: 1.5, mat: redMat },
      { height: 2.05, mat: whiteMat }
    ];
    let y = 1.36;
    for (const band of bands) {
      const rb = radiusAt(y - 1.36);
      const rt = radiusAt(y - 1.36 + band.height);
      const mesh = new THREE10.Mesh(new THREE10.CylinderGeometry(rt, rb, band.height, 32, 1, true), band.mat);
      mesh.position.y = y + band.height / 2;
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      const joint = new THREE10.Mesh(new THREE10.CylinderGeometry(rt + 0.035, rb + 0.03, 0.055, 32), darkMetal);
      joint.position.y = y + band.height;
      joint.castShadow = true;
      group.add(joint);
      y += band.height;
    }
    const doorAngle = 1.06;
    const doorRadius = radiusAt(0.1) + 0.02;
    const door = new THREE10.Mesh(new THREE10.BoxGeometry(1.14, 2, 0.16), woodMat);
    door.position.set(Math.cos(doorAngle) * doorRadius, 2.3, Math.sin(doorAngle) * doorRadius);
    door.rotation.y = Math.PI / 2 - doorAngle;
    door.castShadow = true;
    group.add(door);
    const doorFrame = new THREE10.Mesh(new THREE10.BoxGeometry(1.35, 2.2, 0.1), darkMetal);
    doorFrame.position.copy(door.position);
    doorFrame.rotation.copy(door.rotation);
    doorFrame.translateZ(-0.075);
    group.add(doorFrame);
    const windowMeshes = [];
    const windowDefs = [
      [0.95, 7.1],
      [1.17, 10.9],
      [3.95, 8.7]
    ];
    for (const [angle, wy] of windowDefs) {
      const wr = radiusAt(wy - 1.36) + 0.03;
      const frame = new THREE10.Mesh(new THREE10.BoxGeometry(0.5, 1.05, 0.12), darkMetal);
      frame.position.set(Math.cos(angle) * wr, wy, Math.sin(angle) * wr);
      frame.rotation.y = Math.PI / 2 - angle;
      group.add(frame);
      const inner = new THREE10.Mesh(new THREE10.PlaneGeometry(0.28, 0.78), lensMat.clone());
      inner.position.copy(frame.position);
      inner.rotation.copy(frame.rotation);
      inner.translateZ(0.07);
      group.add(inner);
      windowMeshes.push(inner);
    }
    const gallery = new THREE10.Mesh(new THREE10.CylinderGeometry(2.7, 2.7, 0.26, 32), whiteMat);
    gallery.position.y = towerHeight + 1.36 + 0.13;
    gallery.castShadow = gallery.receiveShadow = true;
    group.add(gallery);
    const galleryTrim = new THREE10.Mesh(new THREE10.CylinderGeometry(2.83, 2.83, 0.08, 32), darkMetal);
    galleryTrim.position.y = towerHeight + 1.36 + 0.28;
    group.add(galleryTrim);
    const railingTop = new THREE10.Mesh(new THREE10.TorusGeometry(2.49, 0.032, 6, 48), darkMetal);
    railingTop.rotation.x = Math.PI / 2;
    railingTop.position.y = towerHeight + 2.04;
    group.add(railingTop);
    const railingBottom = new THREE10.Mesh(new THREE10.TorusGeometry(2.49, 0.024, 6, 48), darkMetal);
    railingBottom.rotation.x = Math.PI / 2;
    railingBottom.position.y = towerHeight + 1.78;
    group.add(railingBottom);
    for (let i = 0; i < 18; i++) {
      const angle = i / 18 * Math.PI * 2;
      const post = new THREE10.Mesh(new THREE10.CylinderGeometry(0.024, 0.024, 0.76, 5), darkMetal);
      post.position.set(Math.cos(angle) * 2.49, towerHeight + 1.78, Math.sin(angle) * 2.49);
      post.castShadow = true;
      group.add(post);
    }
    const lanternBase = new THREE10.Mesh(new THREE10.CylinderGeometry(1.65, 1.8, 0.42, 24), darkMetal);
    lanternBase.position.y = towerHeight + 1.77;
    lanternBase.castShadow = true;
    group.add(lanternBase);
    const lanternY = towerHeight + 3;
    const glassMat = new THREE10.MeshStandardMaterial({
      color: "#a4b9b2",
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.24,
      side: THREE10.DoubleSide,
      depthWrite: false
    });
    const lanternGlass = new THREE10.Mesh(new THREE10.CylinderGeometry(1.42, 1.48, 2.36, 24, 1, true), glassMat);
    lanternGlass.position.y = lanternY;
    lanternGlass.renderOrder = 2;
    group.add(lanternGlass);
    for (let i = 0; i < 10; i++) {
      const angle = i / 10 * Math.PI * 2;
      const mullion = new THREE10.Mesh(new THREE10.BoxGeometry(0.045, 2.42, 0.075), darkMetal);
      mullion.position.set(Math.cos(angle) * 1.45, lanternY, Math.sin(angle) * 1.45);
      mullion.rotation.y = Math.PI / 2 - angle;
      mullion.castShadow = true;
      group.add(mullion);
    }
    const lensCore = new THREE10.Mesh(new THREE10.CylinderGeometry(0.54, 0.66, 1.5, 16), lensMat);
    lensCore.position.y = lanternY;
    lensCore.rotation.z = 0;
    group.add(lensCore);
    const lensBand = new THREE10.Mesh(new THREE10.TorusGeometry(0.65, 0.045, 6, 24), darkMetal);
    lensBand.rotation.x = Math.PI / 2;
    lensBand.position.y = lanternY - 0.45;
    group.add(lensBand);
    const lensBand2 = lensBand.clone();
    lensBand2.position.y = lanternY + 0.45;
    group.add(lensBand2);
    const roof = new THREE10.Mesh(new THREE10.ConeGeometry(2.02, 1.55, 28), redMat);
    roof.position.y = lanternY + 2.05;
    roof.castShadow = true;
    group.add(roof);
    const roofCap = new THREE10.Mesh(new THREE10.CylinderGeometry(0.1, 0.2, 0.2, 12), darkMetal);
    roofCap.position.y = lanternY + 2.85;
    group.add(roofCap);
    const finialBall = new THREE10.Mesh(new THREE10.SphereGeometry(0.2, 12, 8), darkMetal);
    finialBall.position.y = lanternY + 2.97;
    finialBall.castShadow = true;
    group.add(finialBall);
    const lightningRod = new THREE10.Mesh(new THREE10.CylinderGeometry(0.018, 0.028, 1.15, 6), darkMetal);
    lightningRod.position.y = lanternY + 3.58;
    group.add(lightningRod);
    const beamPivot = new THREE10.Group();
    beamPivot.position.y = lanternY;
    group.add(beamPivot);
    const beamMaterial = createBeamMaterial();
    const beamGeometry = makeBeamGeometry(104, 5.6, 32, 12);
    const beamA = new THREE10.Mesh(beamGeometry, beamMaterial);
    beamA.frustumCulled = false;
    beamA.renderOrder = 4;
    beamPivot.add(beamA);
    const spotTarget = new THREE10.Object3D();
    spotTarget.position.set(110, 0, 0);
    beamPivot.add(spotTarget);
    const spot = new THREE10.SpotLight("#ffc37a", 0, 140, 0.085, 0.6, 1.8);
    spot.position.set(0, 0, 0);
    spot.target = spotTarget;
    beamPivot.add(spot);
    const glowTexture = makeSoftTexture(128, 0, 2.4);
    const glowMat = new THREE10.SpriteMaterial({
      map: glowTexture,
      color: new THREE10.Color().setRGB(2.8, 1.55, 0.55),
      transparent: true,
      opacity: 0,
      blending: THREE10.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    const glowSprite = new THREE10.Sprite(glowMat);
    glowSprite.position.y = lanternY;
    glowSprite.scale.set(5.4, 5.4, 1);
    group.add(glowSprite);
    const lanternLight = new THREE10.PointLight("#ffb45f", 0, 60, 2);
    lanternLight.position.y = lanternY;
    group.add(lanternLight);
    group.traverse((child) => {
      if (child.isMesh) {
        if (child.material !== glassMat && child.material !== beamMaterial) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      }
    });
    const cottage = createCottage();
    return {
      group,
      cottage: cottage.group,
      windowMat: cottage.windowMat,
      windowLight: cottage.windowLight,
      beamPivot,
      beamMaterial,
      spot,
      glowMat,
      lanternLight,
      lensMat,
      windowMeshes,
      update(environment, time) {
        const beacon = environment.beacon;
        beamMaterial.uniforms.uOpacity.value = 0.23 * beacon;
        beamMaterial.uniforms.uTime.value = time;
        beamA.visible = beacon > 0.01;
        beamPivot.rotation.y = time * 0.13 + 0.8;
        glowMat.opacity = 0.08 + 0.62 * beacon;
        const flicker = 0.96 + 0.04 * Math.sin(time * 17.3) + 0.02 * Math.sin(time * 41.7);
        lanternLight.intensity = 280 * beacon * flicker;
        spot.intensity = 3200 * beacon;
        lensMat.emissiveIntensity = 0.05 + beacon * 8;
        for (const win of windowMeshes) {
          if (win.material.emissive) {
            if (win.material.emissiveIntensity !== void 0) win.material.emissiveIntensity = beacon * 5.4;
          }
        }
        cottage.windowMat.emissiveIntensity = 0.03 + environment.windowLight * 3.8;
        cottage.windowLight.intensity = 22 * environment.windowLight;
      }
    };
  }
  function createDriftwood() {
    const group = new THREE10.Group();
    group.name = "Beach driftwood";
    const random = mulberry32(66113);
    const woodMat = new THREE10.MeshStandardMaterial({
      color: "#746453",
      roughness: 0.93,
      metalness: 0
    });
    const woodDark = new THREE10.MeshStandardMaterial({
      color: "#4f4236",
      roughness: 0.96
    });
    const sites = [
      { x: 32, z: 80.5, angle: 0.7, length: 3.4, radius: 0.16 },
      { x: 4, z: 83.4, angle: 2.4, length: 2.3, radius: 0.12 },
      { x: 65, z: 66.5, angle: -0.8, length: 2.8, radius: 0.14 }
    ];
    for (let i = 0; i < sites.length; i++) {
      const site = sites[i];
      const h = terrainHeight(site.x, site.z);
      if (h < 0.45) continue;
      const dir = new THREE10.Vector3(Math.cos(site.angle), 0, Math.sin(site.angle));
      const points = [];
      for (let p = 0; p < 5; p++) {
        const t = p / 4 - 0.5;
        const px = site.x + dir.x * site.length * t + (random() - 0.5) * 0.25;
        const pz = site.z + dir.z * site.length * t + (random() - 0.5) * 0.25;
        const py = terrainHeight(px, pz) + site.radius + 0.03 + Math.sin(t * Math.PI) * 0.06;
        points.push(new THREE10.Vector3(px, py, pz));
      }
      const curve = new THREE10.CatmullRomCurve3(points);
      const log = new THREE10.Mesh(
        new THREE10.TubeGeometry(curve, 14, site.radius, 7, false),
        i === 1 ? woodDark : woodMat
      );
      log.castShadow = true;
      log.receiveShadow = true;
      group.add(log);
      const branchStart = points[2];
      const branchDir = new THREE10.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.9);
      const branchCurve = new THREE10.CatmullRomCurve3([
        branchStart.clone(),
        branchStart.clone().addScaledVector(branchDir, 0.55).add(new THREE10.Vector3(0, 0.16, 0)),
        branchStart.clone().addScaledVector(branchDir, 1).add(new THREE10.Vector3(0.1, 0.4, 0.1))
      ]);
      const branch = new THREE10.Mesh(
        new THREE10.TubeGeometry(branchCurve, 6, site.radius * 0.45, 5, false),
        woodMat
      );
      branch.castShadow = true;
      group.add(branch);
    }
    return group;
  }
  function createScenery(quality2 = "high") {
    const group = new THREE10.Group();
    group.name = "Scenery";
    const rocks = createRocks(quality2);
    const lighthouse = createLighthouse();
    const driftwood = createDriftwood();
    group.add(rocks, lighthouse.group, lighthouse.cottage, driftwood);
    return {
      group,
      rocks,
      driftwood,
      lighthouse,
      update(environment, time) {
        lighthouse.update(environment, time);
      }
    };
  }

  // effects.js
  var THREE11 = GalleryEngine;
  function createRain(quality2) {
    const count = quality2 === "high" ? 12e3 : 6500;
    const positions = new Float32Array(count * 2 * 3);
    const seeds = new Float32Array(count * 2 * 3);
    const ends = new Float32Array(count * 2);
    const random = mulberry32(1705);
    for (let i = 0; i < count; i++) {
      const sx = random();
      const sy = random();
      const sz = random();
      for (let e = 0; e < 2; e++) {
        const index = i * 2 + e;
        positions[index * 3] = 0;
        positions[index * 3 + 1] = 0;
        positions[index * 3 + 2] = 0;
        seeds[index * 3] = sx;
        seeds[index * 3 + 1] = sy;
        seeds[index * 3 + 2] = sz;
        ends[index] = e;
      }
    }
    const geometry = new THREE11.BufferGeometry();
    geometry.setAttribute("position", new THREE11.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE11.BufferAttribute(seeds, 3));
    geometry.setAttribute("aEnd", new THREE11.BufferAttribute(ends, 1));
    const material = new THREE11.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uWind: { value: new THREE11.Vector2(0.4, 0.2) },
        uColor: { value: new THREE11.Color("#b9cbd7") }
      },
      vertexShader: (
        /* glsl */
        `
      attribute vec3 aSeed;
      attribute float aEnd;
      uniform float uTime;
      uniform vec2 uWind;
      varying float vFade;
      void main() {
        float speed = 34.0 + aSeed.x * 27.0 + aSeed.z * 11.0;
        float height = 78.0;
        float fall = mod(aSeed.y * height - uTime * speed, height);
        vec3 pos;
        pos.x = cameraPosition.x + (aSeed.x * 2.0 - 1.0) * 72.0;
        pos.z = cameraPosition.z + (aSeed.z * 2.0 - 1.0) * 72.0;
        pos.y = cameraPosition.y + fall - 22.0;
        float streak = 1.1 + aSeed.x * 2.2;
        vec3 slant = vec3(uWind.x * 0.32, -1.0, uWind.y * 0.32) * streak;
        pos += slant * aEnd;
        vFade = 0.55 + 0.45 * sin(aSeed.z * 71.0 + uTime * 9.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity * vFade);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE11.AdditiveBlending,
      toneMapped: false
    });
    const mesh = new THREE11.LineSegments(geometry, material);
    mesh.name = "Torrential rain";
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    mesh.renderOrder = 5;
    return {
      mesh,
      material,
      update(time, env) {
        material.uniforms.uTime.value = time;
        material.uniforms.uOpacity.value = env.rain * 0.34;
        material.uniforms.uWind.value.set(env.windDirection.x * (1.8 + env.storm * 3.3), env.windDirection.y * (1.8 + env.storm * 3.3));
        const visible = env.rain > 0.015;
        mesh.visible = visible;
      }
    };
  }
  function createLightning(camera2, scene2) {
    const flashLight = new THREE11.DirectionalLight("#d5e6ff", 0);
    flashLight.position.set(-80, 220, 120);
    flashLight.castShadow = false;
    scene2.add(flashLight);
    const boltMaterial = new THREE11.MeshBasicMaterial({
      color: new THREE11.Color().setRGB(3.2, 4.2, 6),
      transparent: true,
      opacity: 0,
      blending: THREE11.AdditiveBlending,
      depthWrite: false,
      side: THREE11.DoubleSide,
      toneMapped: false
    });
    const group = new THREE11.Group();
    group.name = "Lightning";
    group.layers.set(1);
    scene2.add(group);
    let boltMesh = null;
    let timer = 8;
    let flashAge = 100;
    let flash = 0;
    let boltOpacity = 0;
    const random = mulberry32(9238);
    const disposeBolt = () => {
      if (!boltMesh) return;
      group.remove(boltMesh);
      boltMesh.geometry.dispose();
      boltMesh = null;
    };
    const makeBoltPath = (start, end, jitter, steps, seedRandom) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const envelope = Math.sin(t * Math.PI);
        pts.push(new THREE11.Vector3(
          THREE11.MathUtils.lerp(start.x, end.x, t) + (seedRandom() - 0.5) * jitter * envelope,
          THREE11.MathUtils.lerp(start.y, end.y, t),
          THREE11.MathUtils.lerp(start.z, end.z, t) + (seedRandom() - 0.5) * jitter * envelope
        ));
      }
      return pts;
    };
    const buildBolt = () => {
      disposeBolt();
      const forward = new THREE11.Vector3(0, 0, -1).applyQuaternion(camera2.quaternion);
      forward.y = 0;
      if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
      forward.normalize();
      const side = new THREE11.Vector3(-forward.z, 0, forward.x);
      const distance = 260 + random() * 320;
      const center = camera2.position.clone().addScaledVector(forward, distance).addScaledVector(side, (random() - 0.5) * 280);
      const start = new THREE11.Vector3(center.x, 150 + random() * 95, center.z);
      const end = new THREE11.Vector3(center.x + (random() - 0.5) * 80, -5, center.z + (random() - 0.5) * 55);
      const main = makeBoltPath(start, end, 55 + random() * 42, 17, random);
      const triangles = [];
      const view = camera2.position.clone();
      const width = 0.55 + random() * 0.6;
      const addRibbon = (points, widthScale) => {
        for (let i = 0; i < points.length - 1; i++) {
          const a = points[i];
          const b = points[i + 1];
          const dir = b.clone().sub(a);
          const mid = a.clone().add(b).multiplyScalar(0.5);
          const toView = view.clone().sub(mid).normalize();
          const sideDir = new THREE11.Vector3().crossVectors(dir, toView).normalize().multiplyScalar(width * widthScale);
          const taperA = 0.4 + 0.9 * (i / points.length);
          const taperB = 0.4 + 0.9 * ((i + 1) / points.length);
          const a1 = a.clone().add(sideDir.clone().multiplyScalar(taperA));
          const a2 = a.clone().add(sideDir.clone().multiplyScalar(-taperA));
          const b1 = b.clone().add(sideDir.clone().multiplyScalar(taperB));
          const b2 = b.clone().add(sideDir.clone().multiplyScalar(-taperB));
          triangles.push(a1, a2, b1, a2, b2, b1);
        }
      };
      addRibbon(main, 1);
      const branchCount = 3 + Math.floor(random() * 4);
      for (let i = 0; i < branchCount; i++) {
        const startIndex = 2 + Math.floor(random() * (main.length - 5));
        const branchStart = main[startIndex];
        const branchEnd = branchStart.clone().add(new THREE11.Vector3(
          (random() - 0.5) * 100,
          -28 - random() * 82,
          (random() - 0.5) * 100
        ));
        const branch = makeBoltPath(branchStart, branchEnd, 16 + random() * 24, 7, random);
        addRibbon(branch, 0.48);
      }
      const positions = [];
      for (const point of triangles) positions.push(point.x, point.y, point.z);
      const geometry = new THREE11.BufferGeometry();
      geometry.setAttribute("position", new THREE11.Float32BufferAttribute(positions, 3));
      geometry.computeBoundingSphere();
      boltMesh = new THREE11.Mesh(geometry, boltMaterial);
      boltMesh.frustumCulled = false;
      boltMesh.layers.set(1);
      boltMesh.renderOrder = 6;
      group.add(boltMesh);
    };
    const strike = (withBolt) => {
      flashAge = 0;
      if (withBolt) {
        buildBolt();
        boltOpacity = 1;
      } else {
        boltOpacity = 0;
      }
    };
    return {
      flashLight,
      group,
      get flash() {
        return flash;
      },
      prime(seconds = 2.5) {
        timer = seconds;
      },
      update(time, dt, env) {
        flashAge += dt;
        if (env.storm > 0.35) {
          timer -= dt;
          if (timer <= 0) {
            const withBolt = random() < 0.72;
            strike(withBolt);
            timer = 7 + random() * 14 - env.storm * 3.5;
          }
        } else {
          timer = Math.min(timer, 2.2 + random() * 3);
        }
        const age = flashAge;
        if (age < 0.7) {
          const envelope = Math.exp(-age * 8.5);
          const strobe = 0.55 + 0.45 * Math.cos(age * 83);
          flash = clamp(envelope * (0.58 + strobe * 0.7), 0, 1.4);
        } else {
          flash = 0;
        }
        if (boltMesh) {
          const fade = Math.exp(-age * 6) * (age < 0.5 ? 1 : 0);
          boltOpacity = fade * (0.62 + 0.38 * Math.abs(Math.sin(age * 37)));
          boltMaterial.opacity = boltOpacity;
          boltMesh.visible = boltOpacity > 0.01;
          if (age > 0.65) disposeBolt();
        }
        flashLight.intensity = flash * 8.5;
        flashLight.position.set(
          camera2.position.x - 110,
          camera2.position.y + 170,
          camera2.position.z + 70
        );
      }
    };
  }
  function createFireflies(quality2) {
    const count = quality2 === "high" ? 90 : 45;
    const random = mulberry32(5567);
    const positions = [];
    const seeds = [];
    let attempts = 0;
    while (positions.length / 3 < count && attempts < count * 40) {
      attempts++;
      const angle = random() * Math.PI * 2;
      const radius = 28 + random() * 88;
      const x = Math.cos(angle) * radius * 1.04;
      const z = Math.sin(angle) * radius * 0.92;
      const h = terrainHeight(x, z);
      if (h < 2 || h > 24) continue;
      if (terrainSlope(x, z) > 0.8) continue;
      positions.push(x, h + 0.45 + random() * 2.6, z);
      seeds.push(random(), random(), random(), random());
    }
    const geometry = new THREE11.BufferGeometry();
    geometry.setAttribute("position", new THREE11.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE11.Float32BufferAttribute(seeds, 4));
    const material = new THREE11.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNight: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
      },
      vertexShader: (
        /* glsl */
        `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uNight;
      uniform float uPixelRatio;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        float phase = aSeed.x * 6.28318;
        p.x += sin(uTime * (0.20 + aSeed.y * 0.22) + phase) * (0.6 + aSeed.z * 1.8);
        p.y += sin(uTime * (0.35 + aSeed.w * 0.20) + phase * 1.7) * 0.32;
        p.z += cos(uTime * (0.16 + aSeed.w * 0.26) + phase * 0.8) * (0.5 + aSeed.y * 1.4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(520.0 / -mv.z, 1.0, 8.0) * uPixelRatio;
        float pulse = 0.5 + 0.5 * sin(uTime * (0.8 + aSeed.w * 1.8) + aSeed.z * 36.0);
        vTwinkle = smoothstep(0.12, 0.95, pulse) * uNight;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float alpha = smoothstep(0.5, 0.08, d);
        alpha *= alpha;
        vec3 color = vec3(2.5, 1.5, 0.3);
        gl_FragColor = vec4(color, alpha * vTwinkle * 0.55);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE11.AdditiveBlending,
      toneMapped: false
    });
    const points = new THREE11.Points(geometry, material);
    points.name = "Night fireflies";
    points.layers.set(1);
    points.frustumCulled = false;
    points.renderOrder = 3;
    return {
      points,
      material,
      update(time, env) {
        material.uniforms.uTime.value = time;
        material.uniforms.uNight.value = env.fireflies;
        points.visible = env.fireflies > 0.01;
      }
    };
  }
  function createBirds() {
    const group = new THREE11.Group();
    group.name = "Gulls";
    group.layers.set(1);
    const material = new THREE11.MeshBasicMaterial({
      color: "#1f211e",
      side: THREE11.DoubleSide,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      fog: false
    });
    const birds = [];
    const random = mulberry32(9821);
    const wingGeometry = new THREE11.BufferGeometry();
    wingGeometry.setAttribute("position", new THREE11.Float32BufferAttribute([
      0,
      0,
      0.15,
      -1.15,
      0.12,
      0.12,
      0,
      0,
      -0.38
    ], 3));
    wingGeometry.computeVertexNormals();
    const bodyGeometry = new THREE11.ConeGeometry(0.1, 0.82, 5);
    bodyGeometry.rotateX(Math.PI / 2);
    for (let i = 0; i < 7; i++) {
      const bird = new THREE11.Group();
      const leftWing = new THREE11.Mesh(wingGeometry, material);
      const rightWing = new THREE11.Mesh(wingGeometry, material);
      rightWing.scale.x = -1;
      const body = new THREE11.Mesh(bodyGeometry, material);
      bird.add(leftWing, rightWing, body);
      bird.userData = {
        leftWing,
        rightWing,
        radius: 42 + random() * 52,
        height: 49 + random() * 37,
        speed: 0.045 + random() * 0.025,
        phase: random() * Math.PI * 2,
        offsetX: 20 + random() * 30,
        offsetZ: 18 + random() * 25,
        flap: random() * 10,
        scale: 0.74 + random() * 0.8
      };
      bird.scale.setScalar(bird.userData.scale);
      group.add(bird);
      birds.push(bird);
    }
    return {
      group,
      material,
      update(time, env, camera2) {
        material.opacity = env.birds * 0.76;
        group.visible = env.birds > 0.01;
        for (const bird of birds) {
          const d = bird.userData;
          const angle = time * d.speed + d.phase;
          const wobble = Math.sin(time * 0.22 + d.phase) * 8;
          const x = d.offsetX + Math.cos(angle) * d.radius;
          const z = d.offsetZ + Math.sin(angle) * d.radius;
          const y = d.height + Math.sin(time * 0.42 + d.phase) * 2.5 + wobble;
          bird.position.set(x, y, z);
          const next = new THREE11.Vector3(
            d.offsetX + Math.cos(angle + 0.04) * d.radius,
            y,
            d.offsetZ + Math.sin(angle + 0.04) * d.radius
          );
          bird.lookAt(next);
          const flap = Math.sin(time * (4.4 + d.phase * 0.04) + d.flap) * 0.6;
          d.leftWing.rotation.z = -flap;
          d.rightWing.rotation.z = flap;
        }
      }
    };
  }
  function createEffects(scene2, camera2, quality2 = "high") {
    const rain = createRain(quality2);
    const lightning = createLightning(camera2, scene2);
    const fireflies = createFireflies(quality2);
    const birds = createBirds();
    const group = new THREE11.Group();
    group.name = "Atmosphere effects";
    group.add(rain.mesh, fireflies.points, birds.group);
    group.traverse((object) => object.layers.set(1));
    group.layers.set(1);
    scene2.add(group);
    return {
      group,
      rain,
      lightning,
      fireflies,
      birds,
      get flash() {
        return lightning.flash;
      },
      update(time, dt, env) {
        rain.update(time, env);
        lightning.update(time, dt, env);
        fireflies.update(time, env);
        birds.update(time, env, camera2);
      }
    };
  }

  // post.js
  var THREE12 = GalleryEngine;
  var { EffectComposer } = GalleryEngine;
  var { RenderPass } = GalleryEngine;
  var { UnrealBloomPass } = GalleryEngine;
  var { ShaderPass } = GalleryEngine;
  var { FXAAShader } = GalleryEngine;
  var CinematicShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uExposure: { value: 0.95 },
      uVignette: { value: 0.36 },
      uGrain: { value: 0.02 },
      uChroma: { value: 13e-4 },
      uSaturation: { value: 1 },
      uWarmth: { value: 0 },
      uFlash: { value: 0 },
      uSunUv: { value: new THREE12.Vector2(0.5, 0.5) },
      uSunGlow: { value: 0 },
      uAspect: { value: 1 },
      uNight: { value: 0 }
    },
    vertexShader: (
      /* glsl */
      `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
    ),
    fragmentShader: (
      /* glsl */
      `
    precision highp float;
    varying vec2 vUv;

    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uExposure;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uChroma;
    uniform float uSaturation;
    uniform float uWarmth;
    uniform float uFlash;
    uniform vec2 uSunUv;
    uniform float uSunGlow;
    uniform float uAspect;
    uniform float uNight;

    const mat3 ACESInputMat = mat3(
      vec3(0.59719, 0.07600, 0.02840),
      vec3(0.35458, 0.90834, 0.13383),
      vec3(0.04823, 0.01566, 0.83777)
    );
    const mat3 ACESOutputMat = mat3(
      vec3(1.60475, -0.10208, -0.00327),
      vec3(-0.53108, 1.10813, -0.07276),
      vec3(-0.07367, -0.00605, 1.07602)
    );

    vec3 RRTAndODTFit(vec3 v) {
      vec3 a = v * (v + 0.0245786) - 0.000090537;
      vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
      return a / b;
    }

    vec3 ACESFilmic(vec3 color) {
      color = ACESInputMat * color;
      color = RRTAndODTFit(color);
      color = ACESOutputMat * color;
      return clamp(color, 0.0, 1.0);
    }

    vec3 neutralToneMap(vec3 color) {
      const float startCompression = 0.8 - 0.04;
      const float desaturation = 0.15;
      float x = min(color.r, min(color.g, color.b));
      float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
      color -= offset;
      float peak = max(color.r, max(color.g, color.b));
      if (peak < startCompression) return color;
      float d = 1.0 - startCompression;
      float newPeak = 1.0 - d * d / (peak + d - startCompression);
      color *= newPeak / peak;
      float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
      return mix(color, vec3(newPeak), g);
    }

    vec3 linearToSRGB(vec3 value) {
      return mix(
        pow(value, vec3(0.41666)) * 1.055 - vec3(0.055),
        value * 12.92,
        vec3(lessThanEqual(value, vec3(0.0031308)))
      );
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 uv = vUv;
      vec2 center = uv - 0.5;
      float radius = dot(center, center);
      vec2 chromaticOffset = center * (uChroma * (0.55 + radius * 2.3));

      vec3 color;
      color.r = texture2D(tDiffuse, uv + chromaticOffset).r;
      color.g = texture2D(tDiffuse, uv).g;
      color.b = texture2D(tDiffuse, uv - chromaticOffset).b;

      color += vec3(0.20, 0.30, 0.50) * uFlash * 0.1;
      color *= uExposure;
      vec3 aces = ACESFilmic(color);
      vec3 neutral = neutralToneMap(color);
      color = mix(aces, neutral, 0.5);

      // A restrained film curve: deepen the lower mids without crushing the shadows.
      vec3 curved = color * color * (3.0 - 2.0 * color);
      color = mix(color, curved, 0.21);

      float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(vec3(luma), color, uSaturation);

      // Split toning — cool shade, warm light. Negative values cool the whole frame.
      float shadowWeight = 1.0 - smoothstep(0.08, 0.58, luma);
      color += vec3(-0.012, 0.006, 0.028) * shadowWeight * (0.7 - uWarmth * 2.2);
      color.r *= 1.0 + uWarmth * 0.07;
      color.b *= 1.0 - uWarmth * 0.09;
      color.g *= 1.0 + uWarmth * 0.008;

      vec3 display = linearToSRGB(clamp(color, 0.0, 1.0));

      // A restrained lens glow around the visible sun. The sun disc itself
      // lives in the procedural sky so it can be reflected by the ocean.
      vec2 sunDelta = (uv - uSunUv) * vec2(uAspect, 1.0);
      float sunDistance = length(sunDelta);
      float halo = exp(-sunDistance * 5.6) * 0.035 + exp(-sunDistance * 18.0) * 0.075;
      float horizontalStreak = exp(-abs(sunDelta.x) * 4.8 - abs(sunDelta.y) * 145.0) * 0.018;
      display += vec3(1.0, 0.5, 0.2) * (halo + horizontalStreak) * uSunGlow;

      // Vignette, tighter and moodier at night.
      float vignetteRadius = length(center * vec2(1.0, 1.18)) * 1.42;
      float vignette = smoothstep(1.0, 0.18, vignetteRadius);
      display *= mix(1.0 - uVignette, 1.0, vignette);

      // Fine animated film grain, strongest in the shadows.
      float grainNoise = hash12(gl_FragCoord.xy + vec2(uTime * 37.0, uTime * 11.0)) - 0.5;
      float grainLuma = 1.0 - smoothstep(0.12, 0.9, dot(display, vec3(0.299, 0.587, 0.114)));
      display += grainNoise * uGrain * (0.45 + grainLuma * 0.7);

      // Gentle blue-black toe lift for a filmic night.
      display = mix(display, display * vec3(0.92, 0.96, 1.06) + vec3(0.006, 0.010, 0.018), uNight * 0.18);

      display += (hash12(gl_FragCoord.xy * 1.37) - 0.5) / 255.0;
      gl_FragColor = vec4(max(display, vec3(0.0)), 1.0);
    }
  `
    )
  };
  function createPost(renderer2, scene2, camera2) {
    const size = renderer2.getDrawingBufferSize(new THREE12.Vector2());
    const target = new THREE12.WebGLRenderTarget(size.x, size.y, {
      type: THREE12.HalfFloatType,
      minFilter: THREE12.LinearFilter,
      magFilter: THREE12.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 0
    });
    target.texture.colorSpace = THREE12.LinearSRGBColorSpace;
    const composer = new EffectComposer(renderer2, target);
    composer.setPixelRatio(renderer2.getPixelRatio());
    const renderPass = new RenderPass(scene2, camera2);
    const bloomPass = new UnrealBloomPass(new THREE12.Vector2(size.x, size.y), 0.36, 0.42, 1.08);
    const finalPass = new ShaderPass(CinematicShader);
    finalPass.material.toneMapped = false;
    const fxaaPass = new ShaderPass(FXAAShader);
    fxaaPass.material.toneMapped = false;
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(finalPass);
    composer.addPass(fxaaPass);
    composer.setSize(Gallery.width, Gallery.height);
    const uniforms = finalPass.uniforms;
    const sunWorld = new THREE12.Vector3();
    const projected = new THREE12.Vector3();
    const forward = new THREE12.Vector3();
    return {
      composer,
      bloomPass,
      finalPass,
      uniforms,
      resize(width, height, pixelRatio) {
        renderer2.setPixelRatio(pixelRatio);
        renderer2.setSize(width, height, false);
        composer.setPixelRatio(pixelRatio);
        composer.setSize(width, height);
        const bufferSize = renderer2.getDrawingBufferSize(new THREE12.Vector2());
        uniforms.uAspect.value = width / Math.max(1, height);
        fxaaPass.uniforms.resolution.value.set(
          1 / Math.max(1, bufferSize.x),
          1 / Math.max(1, bufferSize.y)
        );
        bloomPass.setSize(bufferSize.x, bufferSize.y);
      },
      render(env, cameraObject, time, flash) {
        uniforms.uTime.value = time;
        uniforms.uExposure.value = env.exposure;
        uniforms.uVignette.value = env.vignette;
        uniforms.uGrain.value = env.grain;
        uniforms.uChroma.value = env.chroma;
        uniforms.uSaturation.value = env.saturation;
        uniforms.uWarmth.value = env.warmth;
        uniforms.uFlash.value = flash;
        uniforms.uNight.value = env.night;
        bloomPass.strength = env.bloomStrength;
        bloomPass.threshold = env.bloomThreshold;
        bloomPass.radius = env.bloomRadius;
        sunWorld.copy(env.sunDir).multiplyScalar(5e3).add(cameraObject.position);
        projected.copy(sunWorld).project(cameraObject);
        cameraObject.getWorldDirection(forward);
        const inFrame = forward.dot(env.sunDir) > 0 && projected.z < 1 && projected.z > -1 && Math.abs(projected.x) < 1.2 && Math.abs(projected.y) < 1.2;
        let blocked = false;
        if (inFrame) {
          for (let d = 18; d < 620; d += 10) {
            const px = cameraObject.position.x + env.sunDir.x * d;
            const py = cameraObject.position.y + env.sunDir.y * d;
            const pz = cameraObject.position.z + env.sunDir.z * d;
            if (py < terrainHeight(px, pz)) {
              blocked = true;
              break;
            }
            if (py > 130) break;
          }
        }
        uniforms.uSunUv.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
        const sunlightAmount = THREE12.MathUtils.clamp((env.sunIntensity - 0.05) / 0.62, 0, 1);
        uniforms.uSunGlow.value = inFrame && !blocked ? sunlightAmount * (1 - env.storm * 0.9) * (1 - env.night) : 0;
        composer.render();
      }
    };
  }

  // weather.js
  var THREE13 = GalleryEngine;
  var UP4 = new THREE13.Vector3(0, 1, 0);
  var BASE_SUN_DIR = new THREE13.Vector3(-0.72, 0.085, -0.42).normalize();
  var BASE_MOON_DIR = new THREE13.Vector3(-0.5, 0.16, -0.85).normalize();
  var WIND_DIRECTION = new THREE13.Vector2(0.94, 0.34).normalize();
  var BASE = {
    skyZenith: new THREE13.Color("#163a5e"),
    skyHorizon: new THREE13.Color("#ef7a3e"),
    skyGround: new THREE13.Color("#131820"),
    sunColor: new THREE13.Color("#ffad62"),
    moonColor: new THREE13.Color("#c2d7ff"),
    cloudDark: new THREE13.Color("#56475a"),
    cloudLit: new THREE13.Color("#f7a46a"),
    fogColor: new THREE13.Color("#aa6f55"),
    waterDeep: new THREE13.Color("#032b3c"),
    waterShallow: new THREE13.Color("#118d88"),
    foamColor: new THREE13.Color("#ead8c2"),
    keyLightColor: new THREE13.Color("#ffb371"),
    activeLightColor: new THREE13.Color("#ffa75a"),
    hemiSky: new THREE13.Color("#f4bd98"),
    hemiGround: new THREE13.Color("#2b3121"),
    fillColor: new THREE13.Color("#f5cfb0"),
    sunDir: BASE_SUN_DIR.clone(),
    moonDir: BASE_MOON_DIR.clone(),
    keyDir: BASE_SUN_DIR.clone(),
    sunIntensity: 0.95,
    moonIntensity: 0,
    keyLightIntensity: 4.5,
    activeLightPower: 0.78,
    hemiIntensity: 1.42,
    fillIntensity: 2.25,
    cloudCoverage: 0.2,
    cloudSpeed: 0.55,
    cloudOpacity: 0.42,
    stars: 0,
    fogDensity: 8e-4,
    waveStrength: 1.06,
    choppiness: 0.51,
    waterDetail: 0.5,
    windStrength: 0.68,
    rain: 0,
    storm: 0,
    night: 0,
    beacon: 0.03,
    windowLight: 0.2,
    fireflies: 0,
    birds: 0.85,
    exposure: 0.84,
    bloomStrength: 0.36,
    bloomThreshold: 1.08,
    bloomRadius: 0.42,
    vignette: 0.41,
    grain: 0.022,
    chroma: 18e-4,
    saturation: 1.24,
    warmth: 0.035,
    windDirection: WIND_DIRECTION.clone()
  };
  var PRESET_DATA = {
    sunny: {
      label: "晴天",
      sublabel: "金色黄昏",
      mood: "GOLDEN HOUR",
      windKnots: 12,
      waterDepth: 9.4
    },
    storm: {
      label: "暴雨",
      sublabel: "风暴靠近",
      mood: "STORM FRONT",
      windKnots: 38,
      waterDepth: 10.8
    },
    night: {
      label: "夜晚",
      sublabel: "月光静谧",
      mood: "MOONLIT NIGHT",
      windKnots: 7,
      waterDepth: 9.8
    }
  };
  var PRESET_OVERRIDES = {
    sunny: {},
    storm: {
      skyZenith: new THREE13.Color("#1d2d36"),
      skyHorizon: new THREE13.Color("#778587"),
      skyGround: new THREE13.Color("#0f171a"),
      sunColor: new THREE13.Color("#b1c5ca"),
      cloudDark: new THREE13.Color("#182126"),
      cloudLit: new THREE13.Color("#657378"),
      fogColor: new THREE13.Color("#6c797b"),
      waterDeep: new THREE13.Color("#09212a"),
      waterShallow: new THREE13.Color("#2c5c60"),
      foamColor: new THREE13.Color("#dbe7e6"),
      keyLightColor: new THREE13.Color("#b5c9cf"),
      activeLightColor: new THREE13.Color("#9bb4ba"),
      hemiSky: new THREE13.Color("#9aabb0"),
      hemiGround: new THREE13.Color("#273033"),
      fillColor: new THREE13.Color("#7a929b"),
      keyDir: new THREE13.Vector3(-0.24, 0.58, -0.4).normalize(),
      sunIntensity: 0.045,
      keyLightIntensity: 1.75,
      activeLightPower: 0.28,
      hemiIntensity: 1.3,
      fillIntensity: 1,
      cloudCoverage: 0.93,
      cloudSpeed: 2.35,
      cloudOpacity: 0.95,
      stars: 0,
      fogDensity: 225e-5,
      waveStrength: 2.55,
      choppiness: 0.68,
      waterDetail: 0.74,
      windStrength: 2.05,
      rain: 1,
      storm: 1,
      night: 0,
      beacon: 0.44,
      windowLight: 0.8,
      fireflies: 0,
      birds: 0,
      exposure: 1,
      bloomStrength: 0.34,
      bloomThreshold: 0.95,
      bloomRadius: 0.5,
      vignette: 0.42,
      grain: 0.027,
      chroma: 11e-4,
      saturation: 0.9,
      warmth: -0.025
    },
    night: {
      skyZenith: new THREE13.Color("#020611"),
      skyHorizon: new THREE13.Color("#0b2031"),
      skyGround: new THREE13.Color("#010204"),
      sunColor: new THREE13.Color("#ffad62"),
      moonColor: new THREE13.Color("#d2e2ff"),
      cloudDark: new THREE13.Color("#060b12"),
      cloudLit: new THREE13.Color("#385771"),
      fogColor: new THREE13.Color("#07131e"),
      waterDeep: new THREE13.Color("#01070d"),
      waterShallow: new THREE13.Color("#0a313b"),
      foamColor: new THREE13.Color("#9bb6c1"),
      keyLightColor: new THREE13.Color("#a6c4ff"),
      activeLightColor: new THREE13.Color("#b7cfff"),
      hemiSky: new THREE13.Color("#829edc"),
      hemiGround: new THREE13.Color("#050a10"),
      fillColor: new THREE13.Color("#7697d0"),
      keyDir: BASE_MOON_DIR.clone(),
      sunIntensity: 0,
      moonIntensity: 0.86,
      keyLightIntensity: 2.15,
      activeLightPower: 0.85,
      hemiIntensity: 1,
      fillIntensity: 1.25,
      cloudCoverage: 0.16,
      cloudSpeed: 0.4,
      cloudOpacity: 0.26,
      stars: 1,
      fogDensity: 95e-5,
      waveStrength: 1.18,
      choppiness: 0.47,
      waterDetail: 0.4,
      windStrength: 0.4,
      rain: 0,
      storm: 0,
      night: 1,
      beacon: 0.95,
      windowLight: 1,
      fireflies: 1,
      birds: 0,
      exposure: 1.06,
      bloomStrength: 0.26,
      bloomThreshold: 1.2,
      bloomRadius: 0.3,
      vignette: 0.4,
      grain: 0.022,
      chroma: 6e-4,
      saturation: 1,
      warmth: -0.04
    }
  };
  function cloneValue(value) {
    if (value instanceof THREE13.Color) return value.clone();
    if (value instanceof THREE13.Vector2) return value.clone();
    if (value instanceof THREE13.Vector3) return value.clone();
    return value;
  }
  function cloneEnvironment(source) {
    const target = {};
    for (const [key, value] of Object.entries(source)) target[key] = cloneValue(value);
    return target;
  }
  function makePreset(name) {
    const env = cloneEnvironment(BASE);
    const overrides = PRESET_OVERRIDES[name] || {};
    for (const [key, value] of Object.entries(overrides)) env[key] = cloneValue(value);
    return env;
  }
  var PRESETS = {
    sunny: makePreset("sunny"),
    storm: makePreset("storm"),
    night: makePreset("night")
  };
  var NUMERIC_KEYS = Object.keys(BASE).filter((key) => typeof BASE[key] === "number");
  var COLOR_KEYS = Object.keys(BASE).filter((key) => BASE[key] instanceof THREE13.Color);
  var VECTOR_KEYS = Object.keys(BASE).filter((key) => BASE[key] instanceof THREE13.Vector3 || BASE[key] instanceof THREE13.Vector2);
  var Weather = class {
    constructor(initial = "sunny") {
      this.mode = initial;
      this.target = cloneEnvironment(PRESETS[initial]);
      this.current = cloneEnvironment(PRESETS[initial]);
      this.meta = { ...PRESET_DATA[initial] };
      this.transition = 1;
      this._lastSunPulse = 1;
    }
    setMode(name) {
      if (!PRESETS[name]) return false;
      if (name === this.mode) return false;
      this.mode = name;
      this.target = cloneEnvironment(PRESETS[name]);
      this.meta = { ...PRESET_DATA[name] };
      this.transition = 0;
      return true;
    }
    update(dt, time) {
      const rate = 1.5;
      const alpha = 1 - Math.exp(-dt * rate);
      const c = this.current;
      const t = this.target;
      for (const key of NUMERIC_KEYS) {
        c[key] += (t[key] - c[key]) * alpha;
      }
      for (const key of COLOR_KEYS) {
        if (!c[key].equals(t[key])) c[key].lerp(t[key], alpha);
      }
      for (const key of VECTOR_KEYS) {
        if (!c[key].equals(t[key])) {
          c[key].lerp(t[key], alpha);
          if (key === "keyDir" || key === "sunDir" || key === "moonDir") {
            c[key].normalize();
          } else if (key === "windDirection") {
            c[key].normalize();
          }
        }
      }
      this.transition = clamp(this.transition + dt * 0.45);
      const drift = Math.sin(time * 28e-4) * 0.035 + Math.sin(time * 11e-4 + 1.7) * 0.02;
      c.sunDir.copy(BASE_SUN_DIR).applyAxisAngle(UP4, drift);
      c.sunDir.y = BASE_SUN_DIR.y + Math.sin(time * 42e-4 + 0.4) * 9e-3;
      c.sunDir.normalize();
      c.moonDir.copy(BASE_MOON_DIR).applyAxisAngle(UP4, Math.sin(time * 14e-4) * 0.028);
      c.moonDir.normalize();
      const cloudBreath = 1 - (0.055 + 0.035 * Math.sin(time * 0.13 + 0.5)) * (1 - c.storm);
      c.keyLightIntensityDisplay = c.keyLightIntensity * cloudBreath;
      return c;
    }
  };
  var WEATHER_INFO = PRESET_DATA;

  // audio.js
  var SUN_CHORDS = [
    [146.83, 220, 277.18, 329.63, 369.99],
    // Dmaj9
    [123.47, 185, 220, 277.18, 293.66],
    // Bm9
    [98, 146.83, 185, 246.94, 293.66],
    // Gmaj7
    [110, 164.81, 196, 246.94, 277.18],
    // A9sus
    [98, 146.83, 220, 293.66, 369.99],
    // G6/9
    [123.47, 185, 246.94, 293.66, 329.63]
    // Bm7add11
  ];
  var STORM_CHORDS = [
    [73.42, 110, 146.83, 174.61, 220],
    // Dm
    [58.27, 87.31, 110, 146.83, 174.61],
    // Bbmaj7
    [49, 73.42, 87.31, 116.54, 146.83],
    // Gm7
    [55, 82.41, 98, 123.47, 146.83]
    // A7sus
  ];
  var NIGHT_CHORDS = [
    [123.47, 185, 220, 277.18, 293.66],
    // Bm9
    [98, 146.83, 185, 246.94, 293.66],
    // Gmaj7
    [73.42, 110, 146.83, 185, 277.18],
    // Dmaj9
    [110, 164.81, 220, 246.94, 329.63],
    // Aadd9
    [98, 146.83, 220, 293.66, 369.99]
    // G6/9
  ];
  var MODES = {
    sunny: {
      chords: SUN_CHORDS,
      chordDuration: 14,
      chordOverlap: 1.6,
      padLevel: 0.26,
      padFilter: 1500,
      droneLevel: 0.018,
      oceanLevel: 0.062,
      oceanFilter: 480,
      surfLevel: 0.019,
      windLevel: 9e-3,
      rainLevel: 1e-4,
      bellScale: [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51],
      bellGap: [4.5, 9],
      bellLevel: 0.075,
      bellDecay: 3.2,
      cricket: false
    },
    storm: {
      chords: STORM_CHORDS,
      chordDuration: 10.5,
      chordOverlap: 1.4,
      padLevel: 0.19,
      padFilter: 820,
      droneLevel: 0.025,
      oceanLevel: 0.105,
      oceanFilter: 760,
      surfLevel: 0.042,
      windLevel: 0.034,
      rainLevel: 0.052,
      bellScale: [146.83, 174.61, 220, 261.63],
      bellGap: [17, 27],
      bellLevel: 0.035,
      bellDecay: 4.8,
      cricket: false
    },
    night: {
      chords: NIGHT_CHORDS,
      chordDuration: 16,
      chordOverlap: 2,
      padLevel: 0.22,
      padFilter: 1180,
      droneLevel: 0.015,
      oceanLevel: 0.048,
      oceanFilter: 420,
      surfLevel: 0.014,
      windLevel: 45e-4,
      rainLevel: 1e-4,
      bellScale: [493.88, 587.33, 739.99, 880, 987.77, 1108.73, 1174.66],
      bellGap: [4, 8],
      bellLevel: 0.065,
      bellDecay: 4.2,
      cricket: true
    }
  };
  var STORAGE_KEY = "isla-del-sol-sound";
  function readSoundPreference() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "off" ? "off" : "on";
    } catch {
      return "on";
    }
  }
  function saveSoundPreference(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
    }
  }
  function ramp(param, value, time, now) {
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, time);
  }
  var IslandSoundscape = class {
    constructor() {
      this.AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.supported = Boolean(this.AudioContextClass);
      this.ctx = null;
      this.started = false;
      this.muted = false;
      this.starting = null;
      this.mode = "sunny";
      this.masterTarget = 0.88;
      this.preference = readSoundPreference();
      this.chordTimers = /* @__PURE__ */ new Set();
      this.chordTimer = null;
      this.bellTimer = null;
      this.cricketTimer = null;
      this.padVoices = /* @__PURE__ */ new Set();
      this.thunderCooldown = 0;
      this.chordStep = 0;
      this._pannerSupported = true;
    }
    isOn() {
      return Boolean(
        this.ctx && this.ctx.state === "running" && this.started && !this.muted
      );
    }
    async start() {
      if (!this.supported) return false;
      if (this.starting) return this.starting;
      this.starting = this._start();
      try {
        return await this.starting;
      } finally {
        this.starting = null;
      }
    }
    async _start() {
      try {
        if (!this.ctx) this._createGraph();
        await this.ctx.resume();
        if (this.ctx.state !== "running") return false;
        if (!this.started) {
          this.started = true;
          this.muted = false;
          this._startAmbientLayers();
          this._startDrone();
          this._applyModeParameters(2.2);
          this._rampMaster(this.masterTarget, 3.2);
          this._beginChordCycle();
          this._scheduleBell(6 + Math.random() * 4);
          if (this.mode === "night") this._scheduleCricket(2.2);
        } else {
          this.muted = false;
          this._rampMaster(this.masterTarget, 1.1);
        }
        this.preference = "on";
        saveSoundPreference("on");
        return true;
      } catch (error) {
        console.warn("Island soundscape could not start:", error);
        return false;
      }
    }
    mute() {
      this.muted = true;
      this.preference = "off";
      saveSoundPreference("off");
      if (this.ctx && this.master) this._rampMaster(1e-4, 0.65);
      return false;
    }
    async toggle() {
      if (this.isOn()) {
        this.mute();
        return false;
      }
      return this.start();
    }
    setMode(mode) {
      if (!MODES[mode] || mode === this.mode) return;
      this.mode = mode;
      if (!this.started || !this.ctx) return;
      this._applyModeParameters(1.6);
      this._stopChordCycle();
      this._fadeCurrentPads(1.5);
      const transitionMode = mode;
      this._scheduleChord(0.55, 2.2, transitionMode);
      this._scheduleBell(1.8);
      this._rescheduleCrickets();
    }
    playThunder(delay = 0.35 + Math.random() * 0.9) {
      if (!this.isOn() || this.mode !== "storm") return;
      const now = this.ctx.currentTime;
      if (now < this.thunderCooldown) return;
      this.thunderCooldown = now + 6.5;
      const play = () => {
        if (!this.ctx || !this.started || this.mode !== "storm") return;
        this._rumble();
      };
      if (delay > 0.05) {
        const timer = setTimeout(() => {
          this.chordTimers.delete(timer);
          play();
        }, delay * 1e3);
        this.chordTimers.add(timer);
      } else {
        play();
      }
    }
    level() {
      if (!this.analyser) return 0;
      const data = new Float32Array(this.analyser.fftSize);
      this.analyser.getFloatTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      return Math.sqrt(sum / data.length);
    }
    _createGraph() {
      const ctx = new this.AudioContextClass({ latencyHint: "interactive" });
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 1e-4;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 6e-3;
      compressor.release.value = 0.3;
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.7;
      const outputGain = ctx.createGain();
      outputGain.gain.value = 1.35;
      this.outputGain = outputGain;
      this.master.connect(compressor);
      compressor.connect(outputGain);
      outputGain.connect(this.analyser);
      this.analyser.connect(ctx.destination);
      const reverb = ctx.createConvolver();
      reverb.normalize = true;
      reverb.buffer = this._makeImpulse(3.1, 2.3);
      const reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.52;
      reverb.connect(reverbGain);
      reverbGain.connect(this.master);
      this.reverb = reverb;
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.9;
      this.musicBus.connect(this.master);
      const musicReverb = ctx.createGain();
      musicReverb.gain.value = 0.45;
      this.musicBus.connect(musicReverb);
      musicReverb.connect(reverb);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.sfxBus.connect(this.master);
      const sfxReverb = ctx.createGain();
      sfxReverb.gain.value = 0.12;
      this.sfxBus.connect(sfxReverb);
      sfxReverb.connect(reverb);
      this.brownBuffer = this._makeNoiseBuffer(10, "brown", 9001);
      this.whiteBuffer = this._makeNoiseBuffer(9, "white", 4217);
    }
    _makeNoiseBuffer(seconds, color, seed) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const buffer = this.ctx.createBuffer(1, length, rate);
      const data = buffer.getChannelData(0);
      let random = seed;
      const nextRandom = () => {
        random = Math.imul(random, 1664525) + 1013904223 >>> 0;
        return random / 4294967296;
      };
      let brown = 0;
      for (let i = 0; i < length; i++) {
        const white = nextRandom() * 2 - 1;
        if (color === "brown") {
          brown = (brown + white * 0.035) / 1.025;
          data[i] = Math.max(-1, Math.min(1, brown * 3.2));
        } else {
          data[i] = white * 0.55;
        }
      }
      const fade = Math.min(2048, Math.floor(rate * 0.035));
      for (let i = 0; i < fade; i++) {
        const a = i / fade;
        const b = 1 - a;
        data[i] *= a;
        data[length - 1 - i] *= b;
      }
      return buffer;
    }
    _makeImpulse(seconds, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const buffer = this.ctx.createBuffer(2, length, rate);
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let smooth = 0;
        let seed = channel === 0 ? 521288629 : 1688318919;
        for (let i = 0; i < length; i++) {
          seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
          const noise2 = seed / 4294967296 * 2 - 1;
          smooth = smooth * 0.74 + noise2 * 0.26;
          const t = i / length;
          data[i] = smooth * Math.pow(1 - t, decay);
        }
        for (let i = length - 1; i > 256; i--) data[i] = data[i - 256] * 0.996;
        for (let i = 0; i < 256; i++) data[i] *= i / 256;
      }
      return buffer;
    }
    _makePanner(pan) {
      if (this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = pan;
        return panner;
      }
      return this.ctx.createGain();
    }
    _rampMaster(value, seconds) {
      if (!this.master) return;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(value, now, Math.max(0.02, seconds / 4));
    }
    _startAmbientLayers() {
      const ctx = this.ctx;
      this.ocean = this._makeNoiseLayer({
        buffer: this.brownBuffer,
        filters: [{ type: "lowpass", frequency: 480, Q: 0.55 }],
        level: 1e-4,
        pan: -0.12,
        lfoFrequency: 0.063,
        lfoDepth: 0.022,
        bus: this.sfxBus
      });
      this.surf = this._makeNoiseLayer({
        buffer: this.whiteBuffer,
        filters: [{ type: "bandpass", frequency: 1050, Q: 0.55 }],
        level: 1e-4,
        pan: 0.18,
        lfoFrequency: 0.118,
        lfoDepth: 7e-3,
        bus: this.sfxBus
      });
      this.wind = this._makeNoiseLayer({
        buffer: this.whiteBuffer,
        filters: [{ type: "bandpass", frequency: 460, Q: 0.72 }],
        level: 1e-4,
        pan: -0.3,
        lfoFrequency: 0.043,
        lfoDepth: 35e-4,
        bus: this.sfxBus
      });
      this.rain = this._makeNoiseLayer({
        buffer: this.whiteBuffer,
        filters: [
          { type: "highpass", frequency: 1150, Q: 0.4 },
          { type: "lowpass", frequency: 7200, Q: 0.35 }
        ],
        level: 1e-4,
        pan: 0.08,
        lfoFrequency: 0,
        lfoDepth: 0,
        bus: this.sfxBus
      });
    }
    _makeNoiseLayer({ buffer, filters, level, pan, lfoFrequency, lfoDepth, bus }) {
      const ctx = this.ctx;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      let node = source;
      let firstFilter = null;
      const filterNodes = [];
      for (const spec of filters) {
        const filter = ctx.createBiquadFilter();
        filter.type = spec.type;
        filter.frequency.value = spec.frequency;
        filter.Q.value = spec.Q ?? 0.5;
        node.connect(filter);
        node = filter;
        filterNodes.push(filter);
        if (!firstFilter) firstFilter = filter;
      }
      const gain = ctx.createGain();
      gain.gain.value = level;
      const panner = this._makePanner(pan);
      node.connect(gain);
      gain.connect(panner);
      panner.connect(bus);
      source.start();
      let lfo = null;
      if (lfoDepth > 0 && lfoFrequency > 0) {
        lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = lfoFrequency;
        const depth = ctx.createGain();
        depth.gain.value = lfoDepth;
        lfo.connect(depth);
        depth.connect(gain.gain);
        lfo.start();
      }
      return { source, gain, filter: firstFilter, filterNodes, lfo, panner };
    }
    _startDrone() {
      const ctx = this.ctx;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 1e-4;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 320;
      filter.Q.value = 0.4;
      const panner = this._makePanner(-0.05);
      droneGain.connect(filter);
      filter.connect(panner);
      panner.connect(this.musicBus);
      const now = ctx.currentTime;
      const frequencies = [73.42, 110, 146.83];
      for (let i = 0; i < frequencies.length; i++) {
        const oscillator = ctx.createOscillator();
        oscillator.type = i === 0 ? "sine" : "triangle";
        oscillator.frequency.value = frequencies[i];
        oscillator.detune.value = i === 1 ? -4 : 3;
        const gain = ctx.createGain();
        gain.gain.value = i === 0 ? 0.6 : 0.24;
        oscillator.connect(gain);
        gain.connect(droneGain);
        oscillator.start(now);
      }
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.047;
      const depth = ctx.createGain();
      depth.gain.value = 6e-3;
      lfo.connect(depth);
      depth.connect(droneGain.gain);
      lfo.start(now);
      this.droneGain = droneGain;
      this.droneFilter = filter;
      this.droneLfo = lfo;
    }
    _applyModeParameters(timeConstant = 1.6) {
      if (!this.ctx) return;
      const cfg = MODES[this.mode];
      const ctx = this.ctx;
      const now = ctx.currentTime;
      ramp(this.ocean.gain.gain, cfg.oceanLevel, timeConstant, now);
      ramp(this.ocean.filter.frequency, cfg.oceanFilter, timeConstant, now);
      ramp(this.surf.gain.gain, cfg.surfLevel, timeConstant, now);
      ramp(this.wind.gain.gain, cfg.windLevel, timeConstant, now);
      ramp(this.rain.gain.gain, cfg.rainLevel, timeConstant, now);
      if (this.droneGain) ramp(this.droneGain.gain, cfg.droneLevel, timeConstant, now);
      if (this.ocean.lfo) {
        this.ocean.lfo.frequency.setTargetAtTime(this.mode === "storm" ? 0.092 : 0.063, now, 2);
      }
      if (this.surf.lfo) {
        this.surf.lfo.frequency.setTargetAtTime(this.mode === "storm" ? 0.16 : 0.118, now, 2);
      }
      if (this.wind.lfo) {
        this.wind.lfo.frequency.setTargetAtTime(this.mode === "storm" ? 0.075 : 0.043, now, 2);
      }
    }
    _clearChordTimers() {
      for (const timer of this.chordTimers) clearTimeout(timer);
      this.chordTimers.clear();
      if (this.chordTimer) {
        clearTimeout(this.chordTimer);
        this.chordTimer = null;
      }
    }
    _stopChordCycle() {
      if (this.chordTimer) {
        clearTimeout(this.chordTimer);
        this.chordTimer = null;
      }
    }
    _beginChordCycle() {
      this._playChord(4.2);
      const cfg = MODES[this.mode];
      this._scheduleChord(
        Math.max(4.5, cfg.chordDuration - cfg.chordOverlap),
        3.8,
        this.mode
      );
    }
    _scheduleChord(delay, attack = 3.8, modeAtSchedule = this.mode) {
      this._stopChordCycle();
      const timer = setTimeout(() => {
        this.chordTimers.delete(timer);
        this.chordTimer = null;
        if (!this.started || !this.ctx || this.ctx.state !== "running") return;
        if (this.mode !== modeAtSchedule) return;
        this._playChord(attack);
        const cfg = MODES[this.mode];
        this._scheduleChord(
          Math.max(4.5, cfg.chordDuration - cfg.chordOverlap),
          3.8,
          this.mode
        );
      }, Math.max(0.01, delay) * 1e3);
      this.chordTimers.add(timer);
      this.chordTimer = timer;
    }
    _playChord(attack = 3.8) {
      if (!this.started || !this.ctx) return;
      const ctx = this.ctx;
      const cfg = MODES[this.mode];
      const notes = cfg.chords[this.chordStep % cfg.chords.length];
      this.chordStep++;
      const now = ctx.currentTime + 0.03;
      const duration = cfg.chordDuration;
      const actualAttack = Math.min(attack, duration * 0.4);
      const release = Math.min(5.2, duration * 0.42);
      const releaseStart = now + Math.max(actualAttack + 0.5, duration - release);
      const end = now + duration + 0.15;
      const chordGain = ctx.createGain();
      chordGain.gain.setValueAtTime(1e-4, now);
      chordGain.gain.linearRampToValueAtTime(cfg.padLevel, now + actualAttack);
      chordGain.gain.setValueAtTime(cfg.padLevel, releaseStart);
      chordGain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cfg.padFilter * 0.75, now);
      filter.frequency.linearRampToValueAtTime(cfg.padFilter, now + actualAttack);
      filter.frequency.linearRampToValueAtTime(cfg.padFilter * 0.72, now + duration);
      filter.Q.value = 0.28;
      chordGain.connect(filter);
      filter.connect(this.musicBus);
      const oscillators = [];
      const noteLevel = 0.18;
      for (let i = 0; i < notes.length; i++) {
        const frequency = notes[i];
        const gain = ctx.createGain();
        gain.gain.value = noteLevel * (i === 0 ? 1.12 : 0.92);
        const panner = this._makePanner(notes.length > 1 ? -0.52 + i / (notes.length - 1) * 1.04 : 0);
        const fundamental = ctx.createOscillator();
        fundamental.type = "triangle";
        fundamental.frequency.value = frequency;
        fundamental.detune.value = i % 2 === 0 ? -4 : 4;
        fundamental.connect(gain);
        fundamental.start(now);
        fundamental.stop(end);
        const harmonic = ctx.createOscillator();
        harmonic.type = "sine";
        harmonic.frequency.value = frequency * 2.003;
        harmonic.detune.value = 3;
        const harmonicGain = ctx.createGain();
        harmonicGain.gain.value = 0.11;
        harmonic.connect(harmonicGain);
        harmonicGain.connect(gain);
        harmonic.start(now);
        harmonic.stop(end);
        gain.connect(panner);
        panner.connect(chordGain);
        oscillators.push(fundamental, harmonic);
        fundamental.onended = () => {
          try {
            gain.disconnect();
            panner.disconnect();
          } catch {
          }
        };
      }
      const voice = {
        gain: chordGain,
        filter,
        oscillators,
        end
      };
      this.padVoices.add(voice);
      const cleanup = setTimeout(() => {
        this.padVoices.delete(voice);
        this.chordTimers.delete(cleanup);
      }, (duration + 1.4) * 1e3);
      this.chordTimers.add(cleanup);
    }
    _fadeCurrentPads(fadeSeconds) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      for (const voice of this.padVoices) {
        try {
          voice.gain.gain.cancelScheduledValues(now);
          voice.gain.gain.setTargetAtTime(1e-4, now, fadeSeconds / 3);
          voice.filter.frequency.setTargetAtTime(420, now, fadeSeconds / 3);
        } catch {
        }
      }
    }
    _clearTimer(name) {
      if (!this[name]) return;
      clearTimeout(this[name]);
      this[name] = null;
    }
    _scheduleBell(delay) {
      this._clearTimer("bellTimer");
      const timer = setTimeout(() => {
        this.bellTimer = null;
        if (!this.started || !this.ctx || this.ctx.state !== "running") return;
        if (!this.muted) this._playBell();
        const gap = MODES[this.mode].bellGap;
        this._scheduleBell(gap[0] + Math.random() * (gap[1] - gap[0]));
      }, Math.max(0.01, delay) * 1e3);
      this.bellTimer = timer;
    }
    _playBell() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const cfg = MODES[this.mode];
      const scale = cfg.bellScale;
      const frequency = scale[Math.floor(Math.random() * scale.length)];
      const now = ctx.currentTime + 0.05;
      const level = cfg.bellLevel * (0.65 + Math.random() * 0.65);
      const pan = (Math.random() - 0.5) * 1.15;
      const panner = this._makePanner(pan);
      const out = ctx.createGain();
      out.gain.value = 1;
      const lower = ctx.createBiquadFilter();
      lower.type = "lowpass";
      lower.frequency.value = this.mode === "night" ? 5e3 : 5800;
      lower.Q.value = 0.15;
      panner.connect(lower);
      lower.connect(out);
      out.connect(this.musicBus);
      const partials = [
        [1, 1, cfg.bellDecay],
        [2.005, 0.25, cfg.bellDecay * 0.52],
        [3.98, 0.075, cfg.bellDecay * 0.23]
      ];
      const nodes = [];
      for (const [ratio, amplitude, decay] of partials) {
        const oscillator = ctx.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency * ratio;
        oscillator.detune.value = (Math.random() - 0.5) * 4;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.linearRampToValueAtTime(level * amplitude, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + decay);
        oscillator.connect(gain);
        gain.connect(panner);
        oscillator.start(now);
        oscillator.stop(now + decay + 0.1);
        oscillator.onended = () => {
          try {
            gain.disconnect();
            panner.disconnect();
          } catch {
          }
        };
        nodes.push(oscillator);
      }
      if (Math.random() < 0.38) {
        const nextFrequency = scale[Math.floor(Math.random() * scale.length)];
        const next = ctx.createOscillator();
        next.type = "sine";
        next.frequency.value = nextFrequency;
        const nextGain = ctx.createGain();
        const start = now + 0.42 + Math.random() * 0.22;
        nextGain.gain.setValueAtTime(1e-4, start);
        nextGain.gain.linearRampToValueAtTime(level * 0.38, start + 0.02);
        nextGain.gain.exponentialRampToValueAtTime(1e-4, start + cfg.bellDecay * 0.7);
        next.connect(nextGain);
        nextGain.connect(panner);
        next.start(start);
        next.stop(start + cfg.bellDecay * 0.72 + 0.1);
        next.onended = () => {
          try {
            nextGain.disconnect();
          } catch {
          }
        };
        nodes.push(next);
      }
    }
    _rescheduleCrickets() {
      this._clearTimer("cricketTimer");
      if (this.started && this.mode === "night") this._scheduleCricket(1.2);
    }
    _scheduleCricket(delay) {
      this._clearTimer("cricketTimer");
      const timer = setTimeout(() => {
        this.cricketTimer = null;
        if (!this.started || !this.ctx || this.ctx.state !== "running" || this.mode !== "night") return;
        if (!this.muted) this._playCricket();
        this._scheduleCricket(1.5 + Math.random() * 4.5);
      }, Math.max(0.01, delay) * 1e3);
      this.cricketTimer = timer;
    }
    _playCricket() {
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.02;
      const panner = this._makePanner((Math.random() - 0.5) * 1.4);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 3600 + Math.random() * 900;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.value = 1e-4;
      const oscillator = ctx.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = 3900 + Math.random() * 650;
      oscillator.connect(gain);
      gain.connect(filter);
      filter.connect(panner);
      panner.connect(this.musicBus);
      const pulses = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < pulses; i++) {
        const start = now + i * 0.072;
        gain.gain.setValueAtTime(1e-4, start);
        gain.gain.linearRampToValueAtTime(45e-4, start + 8e-3);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.043);
      }
      oscillator.start(now);
      oscillator.stop(now + pulses * 0.072 + 0.08);
      oscillator.onended = () => {
        try {
          gain.disconnect();
          filter.disconnect();
          panner.disconnect();
        } catch {
        }
      };
    }
    _rumble() {
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.02;
      const panner = this._makePanner((Math.random() - 0.5) * 0.7);
      const output = ctx.createGain();
      output.gain.value = 0.7;
      panner.connect(output);
      output.connect(this.sfxBus);
      const source = ctx.createBufferSource();
      source.buffer = this.brownBuffer;
      source.playbackRate.value = 0.62 + Math.random() * 0.12;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 150 + Math.random() * 90;
      filter.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.19, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 3.8);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      source.start(now);
      source.stop(now + 4.3);
      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.value = 37 + Math.random() * 9;
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(1e-4, now);
      subGain.gain.linearRampToValueAtTime(0.055, now + 0.08);
      subGain.gain.exponentialRampToValueAtTime(1e-4, now + 2.8);
      sub.connect(subGain);
      subGain.connect(panner);
      sub.start(now);
      sub.stop(now + 3);
      source.onended = () => {
        try {
          gain.disconnect();
          filter.disconnect();
          subGain.disconnect();
          panner.disconnect();
          output.disconnect();
        } catch {
        }
      };
    }
  };

  // main.js
  var THREE14 = GalleryEngine;
  var { OrbitControls } = GalleryEngine;
  var dom = {
    app: document.querySelector("#app"),
    canvasHost: document.querySelector("#scene-host"),
    loader: document.querySelector("#loader"),
    loaderStatus: document.querySelector("#loader-status"),
    loaderProgress: document.querySelector("#loader-progress"),
    loaderError: document.querySelector("#loader-error"),
    weatherName: document.querySelector("#weather-name"),
    weatherSub: document.querySelector("#weather-sub"),
    weatherMood: document.querySelector("#weather-mood"),
    windValue: document.querySelector("#wind-value"),
    depthValue: document.querySelector("#depth-value"),
    fullscreen: document.querySelector("#fullscreen-button"),
    uiToggle: document.querySelector("#ui-toggle"),
    audioToggle: document.querySelector("#audio-toggle"),
    audioLabel: document.querySelector("#audio-label"),
    audioCallout: document.querySelector("#audio-callout"),
    buttons: Array.from(document.querySelectorAll("button[data-weather]")),
    hint: document.querySelector("#hint")
  };
  var quality = Gallery.width < 900 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "low" : "high";
  var renderer;
  var scene;
  var camera;
  var controls;
  var composerApi;
  var ocean;
  var sky;
  var weather;
  var effects;
  var scenery;
  var palms;
  var clouds;
  var audio;
  var lastTime = 0;
  var lastFlash = 0;
  var sceneTime = 0;
  var resolutionScale = 1;
  var currentPixelRatio = Gallery.ratio(175e4);
  var controlTargetLimits = {
    minX: -135,
    maxX: 160,
    minZ: -130,
    maxZ: 160,
    minY: 2,
    maxY: 55
  };
  function setLoading(status, progress) {
    Gallery.progress(progress);
    if (dom.loaderStatus) dom.loaderStatus.textContent = status;
    if (dom.loaderProgress) dom.loaderProgress.style.width = `${progress}%`;
  }
  function nextFrame() {
    return new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
  function getDefaultView() {
    const portrait = Gallery.height > Gallery.width * 1.12;
    if (portrait) {
      return {
        position: new THREE14.Vector3(188, 46, 232),
        target: new THREE14.Vector3(2, 16, -8),
        fov: 50
      };
    }
    return {
      position: new THREE14.Vector3(151, 34, 172),
      target: new THREE14.Vector3(0, 15, -7),
      fov: 44
    };
  }
  function createRenderer() {
    const canvas = document.createElement("canvas");
    canvas.id = "scene-canvas";
    dom.canvasHost.appendChild(canvas);
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      stencil: false,
      depth: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false
    });
    if (!gl) throw new Error("当前浏览器不支持 WebGL 2。");
    renderer = new THREE14.WebGLRenderer({
      canvas,
      context: gl,
      antialias: false,
      alpha: false,
      stencil: false,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(currentPixelRatio);
    renderer.setSize(Gallery.width, Gallery.height, false);
    renderer.setClearColor(329998, 1);
    renderer.outputColorSpace = THREE14.SRGBColorSpace;
    renderer.toneMapping = THREE14.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE14.PCFShadowMap;
    scene = new THREE14.Scene();
    scene.fog = new THREE14.FogExp2(14131325, 95e-5);
    const defaultView = getDefaultView();
    camera = new THREE14.PerspectiveCamera(
      defaultView.fov,
      Gallery.width / Gallery.height,
      0.6,
      26e3
    );
    camera.position.copy(defaultView.position);
    camera.layers.enable(0);
    camera.layers.enable(1);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultView.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.048;
    controls.rotateSpeed = 0.44;
    controls.zoomSpeed = 0.66;
    controls.panSpeed = 0.5;
    controls.screenSpacePanning = true;
    controls.minDistance = 26;
    controls.maxDistance = 390;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = 1.47;
    controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotateSpeed = 0.13;
    controls.update();
    const stopAutoRotate = () => {
      if (!controls.autoRotate) return;
      controls.autoRotate = false;
    };
    controls.addEventListener("start", stopAutoRotate);
    renderer.domElement.addEventListener("wheel", stopAutoRotate, { passive: true });
    renderer.domElement.addEventListener("pointerdown", () => {
      document.body.classList.add("is-dragging");
      stopAutoRotate();
    });
    window.addEventListener("pointerup", () => document.body.classList.remove("is-dragging"));
    controls.addEventListener("end", () => document.body.classList.remove("is-dragging"));
    renderer.domElement.addEventListener("contextmenu", (event) => event.preventDefault());
  }
  function createLights() {
    const hemisphere = new THREE14.HemisphereLight("#ffc39a", "#312820", 0.72);
    scene.add(hemisphere);
    const key = new THREE14.DirectionalLight("#ffbd83", 3.25);
    key.position.set(-190, 160, -120);
    key.castShadow = true;
    key.shadow.mapSize.set(quality === "high" ? 2048 : 1024, quality === "high" ? 2048 : 1024);
    key.shadow.camera.left = -190;
    key.shadow.camera.right = 190;
    key.shadow.camera.top = 175;
    key.shadow.camera.bottom = -175;
    key.shadow.camera.near = 10;
    key.shadow.camera.far = 700;
    key.shadow.bias = -35e-5;
    key.shadow.normalBias = 0.28;
    key.shadow.radius = 2.2;
    key.target.position.set(0, 6, 0);
    scene.add(key, key.target);
    const fill = new THREE14.DirectionalLight("#567c9e", 0.32);
    fill.position.set(180, 110, 210);
    fill.target.position.set(0, 8, 0);
    fill.castShadow = false;
    scene.add(fill, fill.target);
    return { hemisphere, key, fill };
  }
  function applyEnvironment(lights, env, time) {
    const breathing = 1 + Math.sin(time * 0.08 + 1.3) * 0.012;
    lights.key.color.copy(env.keyLightColor);
    lights.key.intensity = env.keyLightIntensityDisplay * breathing;
    lights.key.position.copy(env.keyDir).multiplyScalar(320);
    lights.key.position.y += 35;
    lights.key.target.position.set(0, 6, 0);
    lights.key.target.updateMatrixWorld();
    lights.hemisphere.color.copy(env.hemiSky);
    lights.hemisphere.groundColor.copy(env.hemiGround);
    lights.hemisphere.intensity = env.hemiIntensity;
    lights.fill.color.copy(env.fillColor);
    lights.fill.intensity = env.fillIntensity;
    lights.fill.position.set(150, 110, 190);
    scene.fog.color.copy(env.fogColor);
    scene.fog.density = env.fogDensity;
  }
  function updateWeatherUI(name) {
    const meta = WEATHER_INFO[name];
    if (!meta) return;
    dom.weatherName.textContent = meta.label;
    dom.weatherSub.textContent = meta.sublabel;
    dom.weatherMood.textContent = meta.mood;
    dom.windValue.textContent = meta.windKnots;
    dom.depthValue.textContent = meta.waterDepth.toFixed(1);
    document.body.dataset.weather = name;
    for (const button of dom.buttons) {
      const active = button.dataset.weather === name;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    }
  }
  function setWeather(name) {
    if (!weather) return;
    if (weather.setMode(name)) {
      updateWeatherUI(name);
      audio?.setMode(name);
      if (name === "storm" && effects?.lightning) {
        effects.lightning.prime(1.6 + Math.random() * 2.8);
      }
    }
  }
  function updateAudioUI() {
    if (!dom.audioToggle) return;
    if (!audio || !audio.supported) {
      dom.audioToggle.hidden = true;
      dom.audioToggle.classList.add("is-unavailable");
      if (dom.audioCallout) dom.audioCallout.hidden = true;
      document.body.classList.remove("audio-is-on", "audio-has-started");
      return;
    }
    const active = audio.isOn();
    const label = active ? "音乐" : audio.started ? "已静音" : "开启音乐";
    dom.audioToggle.classList.toggle("is-on", active);
    dom.audioToggle.classList.remove("is-unavailable");
    dom.audioToggle.setAttribute("aria-pressed", String(active));
    dom.audioToggle.setAttribute("aria-label", active ? "关闭环境音乐" : "开启环境音乐");
    dom.audioToggle.title = active ? "静音 (M)" : "开启环境音乐 (M)";
    if (dom.audioLabel) dom.audioLabel.textContent = label;
    document.body.classList.toggle("audio-is-on", active);
    document.body.classList.toggle("audio-has-started", Boolean(audio.started));
  }
  async function toggleAudio() {
    if (!audio || !audio.supported) return;
    if (audio.isOn()) {
      audio.mute();
      updateAudioUI();
      return;
    }
    await audio.start();
    updateAudioUI();
  }
  function resetCamera() {
    if (!camera || !controls) return;
    const view = getDefaultView();
    camera.position.copy(view.position);
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    controls.target.copy(view.target);
    controls.autoRotate = false;
    controls.update();
  }
  function clampCamera() {
    const target = controls.target;
    target.x = clamp(target.x, controlTargetLimits.minX, controlTargetLimits.maxX);
    target.z = clamp(target.z, controlTargetLimits.minZ, controlTargetLimits.maxZ);
    target.y = clamp(target.y, controlTargetLimits.minY, controlTargetLimits.maxY);
    const ground = terrainHeight(camera.position.x, camera.position.z);
    const minY = Math.max(1.8, ground + 2.4);
    if (camera.position.y < minY) camera.position.y = minY;
    if (camera.position.y > 190) camera.position.y = 190;
  }
  function setupEvents() {
    for (const button of dom.buttons) {
      button.addEventListener("click", () => setWeather(button.dataset.weather));
    }
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", () => {
      lastTime = performance.now();
    });
    window.addEventListener("keydown", (event) => {
      if (event.repeat) return;
      if (event.key === "1") setWeather("sunny");
      if (event.key === "2") setWeather("storm");
      if (event.key === "3") setWeather("night");
      if (event.key.toLowerCase() === "r") resetCamera();
      if (event.key.toLowerCase() === "m") {
        void toggleAudio();
      }
      if (event.key === "f") toggleFullscreen();
    });
    if (dom.fullscreen) {
      dom.fullscreen.addEventListener("click", toggleFullscreen);
    }
    document.addEventListener("fullscreenchange", () => {
      const full = !!document.fullscreenElement;
      if (dom.fullscreen) {
        dom.fullscreen.classList.toggle("is-fullscreen", full);
        dom.fullscreen.setAttribute("aria-label", full ? "退出全屏" : "进入全屏");
      }
      onResize();
    });
    if (dom.audioToggle) {
      dom.audioToggle.addEventListener("click", () => {
        void toggleAudio();
      });
    }
  }
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
      });
    } else {
      document.exitFullscreen?.().catch(() => {
      });
    }
  }
  function onResize() {
    if (!renderer || !camera || !composerApi) return;
    currentPixelRatio = Gallery.ratio(175e4) * resolutionScale;
    const width = Gallery.width;
    const height = Gallery.height;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    composerApi.resize(width, height, currentPixelRatio);
    ocean.resize(width, height, currentPixelRatio);
    if (effects && effects.fireflies) {
      effects.fireflies.material.uniforms.uPixelRatio.value = currentPixelRatio;
    }
  }
  function startLoop() {
    let samples = 0, total = 0, shadowAge = 1;
    renderer.shadowMap.autoUpdate = false;
    Gallery.run((now, rawDelta) => {
      const dt = Math.min(0.05, rawDelta);
      shadowAge += dt;
      if (shadowAge > 0.08) {
        renderer.shadowMap.needsUpdate = true;
        shadowAge = 0;
      }
      sceneTime += dt;
      controls.update(dt);
      clampCamera();
      const env = weather.update(dt, sceneTime);
      applyEnvironment(globalLights, env, sceneTime);
      effects.update(sceneTime, dt, env);
      windUniforms.time.value = sceneTime;
      windUniforms.strength.value = env.windStrength;
      windUniforms.direction.value.copy(env.windDirection);
      windUniforms.sunDirView.value.copy(env.keyDir).transformDirection(camera.matrixWorldInverse);
      windUniforms.sunColor.value.copy(env.keyLightColor);
      windUniforms.scatter.value = clamp(env.keyLightIntensity * 0.11, 0.03, 0.55);
      const flash = effects.flash;
      if (flash > 0.58 && lastFlash <= 0.58) audio?.playThunder();
      lastFlash = flash;
      sky.update(camera, env, sceneTime, flash);
      clouds.update(sceneTime, env);
      scenery.update(env, sceneTime);
      ocean.update(sceneTime, env);
      composerApi.render(env, camera, sceneTime, flash);
      if (rawDelta > 0) {
        total += rawDelta;
        if (++samples >= 75) {
          const next = total > 2.15 ? Math.max(0.76, resolutionScale - 0.12) : total < 1.32 ? Math.min(1, resolutionScale + 0.06) : resolutionScale;
          if (next !== resolutionScale) {
            resolutionScale = next;
            onResize();
          }
          total = samples = 0;
        }
      }
    }, () => audio?.ctx);
  }
  var globalLights;
  async function init() {
    try {
      setLoading("正在铺开海平线", 4);
      await nextFrame();
      createRenderer();
      globalLights = createLights();
      audio = new IslandSoundscape();
      setupEvents();
      updateWeatherUI("sunny");
      updateAudioUI();
      setLoading("塑造岛屿与沙滩", 16);
      await nextFrame();
      const heightTexture = createTerrainHeightTexture(quality === "high" ? 512 : 384);
      const terrain = createTerrain(quality);
      setLoading("种下棕榈林", 34);
      await nextFrame();
      palms = createPalms(quality);
      setLoading("点亮灯塔", 50);
      await nextFrame();
      scenery = createScenery(quality);
      setLoading("汇聚潮汐与倒影", 66);
      await nextFrame();
      sky = new Sky();
      clouds = new FloatingClouds(quality);
      ocean = new Ocean(renderer, scene, camera, heightTexture, quality);
      setLoading("等待第一阵海风", 80);
      await nextFrame();
      effects = createEffects(scene, camera, quality);
      weather = new Weather("sunny");
      scene.add(terrain, palms.group, scenery.group, sky.mesh, clouds.group);
      composerApi = createPost(renderer, scene, camera);
      composerApi.resize(Gallery.width, Gallery.height, currentPixelRatio);
      ocean.resize(Gallery.width, Gallery.height, currentPixelRatio);
      if (effects.fireflies) {
        effects.fireflies.material.uniforms.uPixelRatio.value = currentPixelRatio;
      }
      setLoading("校准最后一道夕阳", 92);
      await nextFrame();
      startLoop();
      document.body.classList.add("is-ready");
      dom.loader?.classList.add("is-hidden");
      window.setTimeout(() => {
        dom.loader?.setAttribute("hidden", "");
      }, 1600);
    } catch (error) {
      Gallery.fail(error);
    }
  }
  init();
})();
