(() => {
  // noise.js
  function mulberry32(a) {
    return function() {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var perm = new Uint8Array(512);
  (function buildPerm() {
    const rnd = mulberry32(20261021);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  var fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function grad2(h, x, y) {
    switch (h & 7) {
      case 0:
        return x + y;
      case 1:
        return -x + y;
      case 2:
        return x - y;
      case 3:
        return -x - y;
      case 4:
        return x;
      case 5:
        return -x;
      case 6:
        return y;
      default:
        return -y;
    }
  }
  function perlin2(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];
    const x1 = lerp(grad2(aa, xf, yf), grad2(ba, xf - 1, yf), u);
    const x2 = lerp(grad2(ab, xf, yf - 1), grad2(bb, xf - 1, yf - 1), u);
    return lerp(x1, x2, v);
  }
  function fbm2(x, y, octaves = 4, gain = 0.5, lacunarity = 2) {
    let amp = 0.5, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * perlin2(x * freq, y * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  }
  function hash2(x, y) {
    let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  }
  var lerp = (a, b, t) => a + (b - a) * t;
  var clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // core.js
  var THREE = GalleryEngine;
  var WATER_Y = -0.46;
  var CABIN_POS = new THREE.Vector3(0, 0, 0);
  var CABIN_GROUND = 0.4;
  var MOON_DIR = new THREE.Vector3(-0.24, 0.345, -1).normalize();
  var STREAM_XZ = [
    [-70, -230],
    [-52, -186],
    [-36, -150],
    [-23, -118],
    [-11, -88],
    [1, -60],
    [8, -36],
    [11.5, -12],
    [13.5, 12],
    [17, 38],
    [24, 68],
    [34, 104],
    [48, 148],
    [64, 200]
  ];
  var streamCurve = new THREE.CatmullRomCurve3(
    STREAM_XZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "catmullrom",
    0.5
  );
  var STREAM_PTS = streamCurve.getSpacedPoints(110);
  function nearest(points, x, z) {
    let lo = 0, hi = points.length - 1;
    while (lo + 1 < hi) {
      const m = lo + hi >>> 1;
      if (points[m].z <= z) lo = m;
      else hi = m;
    }
    let best = Infinity, index = 0;
    for (let step = 1; step >= -1; step -= 2) {
      for (let i = step === 1 ? lo : lo - 1; i >= 0 && i + 1 < points.length; i += step) {
        const a = points[i], b = points[i + 1];
        const dz0 = step > 0 ? a.z - z : z - b.z;
        if (dz0 > 0 && dz0 * dz0 >= best) break;
        const dx = b.x - a.x, dz = b.z - a.z;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
        const ex = x - (a.x + dx * t), ez = z - (a.z + dz * t);
        const d2 = ex * ex + ez * ez;
        if (d2 < best) {
          best = d2;
          index = i + t;
        }
      }
    }
    return { d: Math.sqrt(best), t: index / (points.length - 1) };
  }
  function streamDist(x, z) {
    return nearest(STREAM_PTS, x, z);
  }
  var PATH_XZ = [
    [0, 3],
    [-0.4, 6],
    [-1.6, 10],
    [-3.6, 15],
    [-5.4, 21],
    [-5, 27],
    [-2, 33],
    [3, 38.5],
    [9, 44]
  ];
  var pathCurve = new THREE.CatmullRomCurve3(
    PATH_XZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "catmullrom",
    0.5
  );
  var PATH_PTS = pathCurve.getSpacedPoints(70);
  function pathDist(x, z) {
    return nearest(PATH_PTS, x, z).d;
  }
  var MEADOW = { x: -52, z: -74, r: 26 };
  function baseHeight(x, z) {
    let h = fbm2(x * 65e-4 + 11.3, z * 65e-4 - 4.7, 4) * 9;
    h += fbm2(x * 0.022 - 3.1, z * 0.022 + 8.2, 3) * 2.1;
    h += fbm2(x * 0.075 + 1.7, z * 0.075 - 2.4, 2) * 0.42;
    const r = Math.hypot(x * 0.82, (z + 55) * 0.55);
    h += smoothstep(60, 300, r) * 26;
    const dc = Math.hypot(x - CABIN_POS.x, z - 2);
    const flat = 1 - smoothstep(9, 30, dc);
    h = lerp(h, CABIN_GROUND, flat * 0.94);
    const dm = Math.hypot(x - MEADOW.x, z - MEADOW.z);
    const mf = 1 - smoothstep(MEADOW.r * 0.55, MEADOW.r * 1.5, dm);
    h = lerp(h, 1.1, mf * 0.8);
    return h;
  }
  function heightAt(x, z, d = streamDist(x, z).d) {
    let h = baseHeight(x, z);
    if (d < 18) {
      const bed = -1.25 + 1.25 * smoothstep(1.4, 4.6, d);
      const w = 1 - smoothstep(4.6, 18, d);
      h = lerp(h, bed, w);
    }
    return h;
  }
  function slopeAt(x, z, eps = 1.2) {
    const hL = heightAt(x - eps, z), hR = heightAt(x + eps, z);
    const hD = heightAt(x, z - eps), hU = heightAt(x, z + eps);
    const n = new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
    return n;
  }
  function isOpen(x, z, pad = 0) {
    if (Math.hypot(x, z) < 15 + pad) return true;
    const s = streamDist(x, z);
    if (s.d < 7.5 + pad) return true;
    if (pathDist(x, z) < 2.6 + pad) return true;
    if (Math.hypot(x - MEADOW.x, z - MEADOW.z) < MEADOW.r + pad) return true;
    const camX = 6.5, camZ = 21.5;
    const dx = x - camX, dz = z - camZ;
    const len = Math.hypot(dx, dz);
    if (len < 11 + pad) return true;
    if (len < 26 + pad) {
      const dot = (dx * -7.7 + dz * -24) / (len * 25.2);
      if (dot > 0.92) return true;
    }
    return false;
  }

  // sky.js
  var THREE2 = GalleryEngine;
  var vert = (
    /* glsl */
    `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}
`
  );
  var frag = (
    /* glsl */
    `
precision highp float;
varying vec3 vDir;

uniform vec3  uTop;
uniform vec3  uMid;
uniform vec3  uHorizon;
uniform vec3  uHazeColor;
uniform vec3  uMoonDir;
uniform vec3  uMoonColor;
uniform vec3  uSunDir;
uniform vec3  uSunColor;
uniform float uTime;
uniform float uStar;
uniform float uMilky;
uniform float uCloud;
uniform float uMoonGlow;
uniform float uSunGlow;

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash13(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbm3(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}

// one layer of stars in a spherical cell grid
float starLayer(vec3 d, float scale, float thresh, float size, float gain) {
  vec3 p = d * scale;
  vec3 ip = floor(p);
  vec3 fp = fract(p) - 0.5;
  float r = hash13(ip);
  if (r < thresh) return 0.0;
  vec3 off = vec3(hash13(ip + 1.37), hash13(ip + 2.71), hash13(ip + 4.13)) - 0.5;
  float dist = length(fp - off * 0.72);
  float core = smoothstep(size, 0.0, dist);
  float phase = hash13(ip + 7.77) * 6.2831;
  float tw = 0.72 + 0.28 * sin(uTime * 1.9 + phase);
  float mag = pow((r - thresh) / (1.0 - thresh), 2.2);
  return core * tw * gain * (0.35 + 1.65 * mag);
}

vec3 skyGradient(vec3 d) {
  float h = clamp(d.y, -1.0, 1.0);
  vec3 c = mix(uHorizon, uMid, smoothstep(-0.10, 0.30, h));
  c = mix(c, uTop, smoothstep(0.12, 0.92, h));
  return c;
}

void main() {
  vec3 d = normalize(vDir);

  // guard against the camera looking below the horizon
  float below = smoothstep(0.0, -0.12, d.y);
  vec3 dir = normalize(vec3(d.x, max(d.y, 0.004), d.z));

  vec3 col = skyGradient(dir);

  // --- horizon haze / moon-side glow -------------------------------
  vec3 flatDir = normalize(vec3(dir.x, 0.0, dir.z));
  vec3 flatMoon = normalize(vec3(uMoonDir.x, 0.0, uMoonDir.z));
  float az = max(dot(flatDir, flatMoon), 0.0);
  float horizonBand = exp(-max(dir.y, 0.0) * 7.5);
  col += uHazeColor * pow(az, 3.0) * horizonBand * 0.38;
  col += uMoonColor * pow(az, 12.0) * exp(-max(dir.y, 0.0) * 5.0) * uMoonGlow * 0.20;

  // --- milky way ---------------------------------------------------
  // bandN is the *pole* of the band, not a point on it — the Milky Way lies on
  // the great circle perpendicular to it. This pole is chosen so that circle
  // runs through the patch of sky the camera actually looks at, tilted ~30°
  // off vertical, instead of arching somewhere off the top of the frame.
  vec3 bandN = normalize(vec3(0.85, -0.447, -0.278));
  float band = exp(-pow(dot(dir, bandN) / 0.38, 2.0));
  float cloud = fbm3(dir * 6.0 + vec3(3.0, 1.0, 7.0));
  float dust = fbm3(dir * 14.0 - vec3(2.0, 5.0, 1.0));
  float mw = band * smoothstep(0.24, 0.74, cloud) * (0.6 + 0.7 * dust);
  col += vec3(0.42, 0.52, 0.72) * mw * uMilky * 0.145;

  // --- stars -------------------------------------------------------
  float s = 0.0;
  s += starLayer(dir, 260.0, 0.958, 0.19, 1.0);
  s += starLayer(dir, 400.0, 0.976, 0.15, 0.55);
  s += starLayer(dir, 620.0, 0.986, 0.10, 0.35);
  float starFade = smoothstep(-0.02, 0.18, dir.y);
  vec3 starTint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.92, 0.80), hash13(floor(dir * 300.0)));
  col += starTint * s * uStar * starFade * 2.1;

  // faint haze of unresolved starlight in the band
  col += vec3(0.20, 0.26, 0.40) * band * 0.10 * uStar;

  // --- clouds (rain / dawn) ---------------------------------------
  if (uCloud > 0.001) {
    vec3 cp = vec3(dir.x * 2.4, dir.y * 5.5, dir.z * 2.4);
    float c1 = fbm3(cp * 1.1 + vec3(uTime * 0.008, 0.0, uTime * 0.004));
    float c2 = fbm3(cp * 2.6 - vec3(uTime * 0.014, 0.0, 0.0));
    float cover = smoothstep(0.42, 0.82, c1 * 0.7 + c2 * 0.42);
    cover *= smoothstep(-0.04, 0.35, dir.y);
    vec3 cloudCol = mix(uMid * 0.65, uHazeColor * 0.9, 0.45 + 0.3 * c2);
    col = mix(col, cloudCol, cover * uCloud * 0.92);
  }

  // --- moon --------------------------------------------------------
  float ang = acos(clamp(dot(dir, uMoonDir), -1.0, 1.0));
  float moonR = 0.039;
  float disc = 1.0 - smoothstep(moonR * 0.94, moonR, ang);
  float surface = fbm3(dir * 190.0);
  float maria = 0.74 + 0.34 * surface;
  float limb = 1.0 - 0.32 * smoothstep(moonR * 0.35, moonR, ang);
  // the disc itself has to fade with the glow, or a full moon hangs in
  // a dawn sky at full brightness
  col += uMoonColor * disc * maria * limb * 2.4 * (0.98 * pow(uMoonGlow, 1.6));

  float halo = exp(-ang * 15.0) * 0.55 + exp(-ang * 5.2) * 0.20 + exp(-ang * 1.9) * 0.075;
  col += uMoonColor * halo * uMoonGlow;
  // thin atmospheric ring
  float ring = exp(-pow((ang - 0.075) / 0.020, 2.0));
  col += uMoonColor * ring * 0.05 * uMoonGlow;

  // --- sun (dawn) ---------------------------------------------------
  float sa = acos(clamp(dot(dir, uSunDir), -1.0, 1.0));
  float sunDisc = 1.0 - smoothstep(0.036, 0.041, sa);
  col += uSunColor * sunDisc * 3.2 * uSunGlow;
  col += uSunColor * (exp(-sa * 9.0) * 0.42 + exp(-sa * 2.2) * 0.16) * uSunGlow;

  // horizon floor so nothing reads as void
  col = mix(col, uHorizon * 0.72, below);

  gl_FragColor = vec4(col, 1.0);
}
`
  );
  function createSky(shared2) {
    const uniforms = {
      uTop: { value: new THREE2.Color(395797) },
      uMid: { value: new THREE2.Color(793134) },
      uHorizon: { value: new THREE2.Color(1913680) },
      uHazeColor: { value: new THREE2.Color(2902894) },
      uMoonDir: { value: MOON_DIR.clone() },
      uMoonColor: { value: new THREE2.Color(14412031) },
      uSunDir: { value: new THREE2.Vector3(0.55, 0.2, 0.8).normalize() },
      uSunColor: { value: new THREE2.Color(16765088) },
      uTime: shared2.uTime,
      uStar: { value: 1 },
      uMilky: { value: 0.85 },
      uCloud: { value: 0 },
      uMoonGlow: { value: 1 },
      uSunGlow: { value: 0 }
    };
    const geo = new THREE2.SphereGeometry(900, 64, 40);
    const mat2 = new THREE2.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms,
      side: THREE2.BackSide,
      depthWrite: false,
      fog: false
    });
    mat2.name = "sky";
    const mesh = new THREE2.Mesh(geo, mat2);
    mesh.frustumCulled = false;
    mesh.renderOrder = -100;
    return { mesh, uniforms };
  }

  // terrain.js
  var THREE3 = GalleryEngine;
  var C_MOSS_A = new THREE3.Color(5858874);
  var C_MOSS_B = new THREE3.Color(3095074);
  var C_GRASS = new THREE3.Color(7108162);
  var C_SOIL = new THREE3.Color(2826520);
  var C_ROCK = new THREE3.Color(3948354);
  function createTerrain() {
    const SIZE = 640;
    const SEG = 300;
    const CX = 0, CZ = -80;
    const geo = new THREE3.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const heights = new Float32Array((SEG + 1) * (SEG + 1));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + CX;
      const z = pos.getZ(i) + CZ;
      const y = heightAt(x, z);
      pos.setX(i, x);
      pos.setZ(i, z);
      pos.setY(i, y);
      heights[i] = y;
    }
    const tmp = new THREE3.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const row = Math.floor(i / (SEG + 1));
      const col = i % (SEG + 1);
      const iL = row * (SEG + 1) + Math.max(col - 1, 0);
      const iR = row * (SEG + 1) + Math.min(col + 1, SEG);
      const iD = Math.max(row - 1, 0) * (SEG + 1) + col;
      const iU = Math.min(row + 1, SEG) * (SEG + 1) + col;
      const dx = heights[iR] - heights[iL];
      const dz = heights[iU] - heights[iD];
      const step = SIZE / SEG * 2;
      const slope = clamp(Math.hypot(dx, dz) / step, 0, 1.6);
      const up = 1 - slope * 0.9;
      const n1 = fbm2(x * 0.09 + 4, z * 0.09 - 7, 3) * 0.5 + 0.5;
      const n2 = fbm2(x * 0.31 - 2, z * 0.31 + 9, 2) * 0.5 + 0.5;
      const patch = fbm2(x * 0.025 + 21, z * 0.025 - 3, 2) * 0.5 + 0.5;
      tmp.copy(C_MOSS_A).lerp(C_MOSS_B, n1 * 0.85);
      tmp.lerp(C_GRASS, patch * 0.55);
      tmp.lerp(C_SOIL, clamp((1 - up) * 0.9, 0, 0.6));
      const sd = streamDist(x, z).d;
      if (sd < 9) tmp.lerp(C_SOIL, (1 - sd / 9) * 0.72);
      if (slope > 0.62) tmp.lerp(C_ROCK, clamp((slope - 0.62) * 1.6, 0, 0.75));
      const dd = Math.hypot(x, z + 40);
      tmp.lerp(new THREE3.Color(2832969), smoothstep(180, 420, dd) * 0.35);
      const shade = 0.86 + 0.28 * n2;
      colors[i * 3 + 0] = tmp.r * shade;
      colors[i * 3 + 1] = tmp.g * shade;
      colors[i * 3 + 2] = tmp.b * shade;
    }
    geo.setAttribute("color", new THREE3.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat2 = new THREE3.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.97,
      metalness: 0,
      envMapIntensity: 0.3
    });
    mat2.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPos;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vWPos;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f*f*(3.0-2.0*f);
          return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y);
        }`).replace("#include <color_fragment>", `#include <color_fragment>
        float d1 = vn(vWPos.xz * 1.6) * 0.55 + vn(vWPos.xz * 4.3) * 0.3 + vn(vWPos.xz * 9.7) * 0.15;
        diffuseColor.rgb *= 0.74 + 0.52 * d1;
        diffuseColor.rgb += vec3(0.012, 0.018, 0.008) * vn(vWPos.xz * 0.6);`);
    };
    const mesh = new THREE3.Mesh(geo, mat2);
    mesh.receiveShadow = true;
    mesh.name = "terrain";
    return mesh;
  }
  function createPath() {
    const N = 240;
    const ACROSS = 6;
    const positions = [];
    const colors = [];
    const uvs = [];
    const indices = [];
    const pts = pathCurve.getSpacedPoints(N);
    const up = new THREE3.Vector3(0, 1, 0);
    const cA = new THREE3.Color(3881007);
    const cB = new THREE3.Color(2170650);
    const cC = new THREE3.Color(4867385);
    const tmp = new THREE3.Color();
    for (let i = 0; i <= N; i++) {
      const p = pts[i];
      const pNext = pts[Math.min(i + 1, N)];
      const pPrev = pts[Math.max(i - 1, 0)];
      const dir = new THREE3.Vector3(pNext.x - pPrev.x, 0, pNext.z - pPrev.z).normalize();
      const side = new THREE3.Vector3().crossVectors(up, dir).normalize();
      const t = i / N;
      const w = lerp(1.05, 1.85, smoothstep(0, 0.25, t)) * lerp(1, 0.6, smoothstep(0.6, 1, t)) * 0.56;
      for (let j = 0; j <= ACROSS; j++) {
        const u = j / ACROSS - 0.5;
        const x = p.x + side.x * u * w * 2;
        const z = p.z + side.z * u * w * 2;
        const y = heightAt(x, z) + 0.055 + Math.sin(u * 6 + i * 0.4) * 0.012;
        positions.push(x, y, z);
        uvs.push(u + 0.5, t);
        const n = hash2(i * 3.7, j * 1.9);
        tmp.copy(cA).lerp(cB, n * 0.9);
        tmp.lerp(cC, Math.pow(hash2(i * 0.9, j * 2.3), 3) * 0.8);
        const edge = 1 - Math.pow(Math.abs(u) * 2, 3) * 0.55;
        colors.push(tmp.r * edge, tmp.g * edge, tmp.b * edge);
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < ACROSS; j++) {
        const a = i * (ACROSS + 1) + j;
        const b = a + 1;
        const c = a + (ACROSS + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE3.BufferGeometry();
    geo.setAttribute("position", new THREE3.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE3.Float32BufferAttribute(colors, 3));
    geo.setAttribute("uv", new THREE3.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat2 = new THREE3.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const mesh = new THREE3.Mesh(geo, mat2);
    mesh.receiveShadow = true;
    return mesh;
  }
  function slabGeometry(seed) {
    const g = new THREE3.CylinderGeometry(1, 0.9, 1, 7, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      const a = Math.atan2(z, x);
      if (r >= 1e-4) {
        const k = 0.8 + 0.26 * (0.5 + 0.5 * Math.sin(a * 2.7 + seed * 1.9)) + 0.1 * Math.sin(a * 5.3 + seed * 3.1);
        p.setX(i, x * k);
        p.setZ(i, z * k);
      }
      if (y > 0.4) p.setY(i, y + 0.085 * (1 - Math.min(1, r * r)));
    }
    g.computeVertexNormals();
    return g;
  }
  function createFlagstones() {
    const VARIANTS = 6;
    const geos = [];
    for (let v = 0; v < VARIANTS; v++) geos.push(slabGeometry(1.7 + v * 3.3));
    const mat2 = new THREE3.MeshStandardMaterial({
      roughness: 0.93,
      metalness: 0.02,
      flatShading: true
      // chiselled rather than moulded
    });
    const buckets = geos.map((g) => ({ geo: g, items: [] }));
    const up = new THREE3.Vector3(0, 1, 0);
    const rnd = mulberry32(8823);
    const dummy = new THREE3.Object3D();
    const nrm = new THREE3.Vector3();
    const q = new THREE3.Quaternion();
    const SAMPLES = 260;
    const pts = pathCurve.getSpacedPoints(SAMPLES);
    const total = pathCurve.getLength();
    const STEP = 0.6;
    const col = new THREE3.Color();
    for (let d = 0.55; d < total - 0.4; d += STEP) {
      const f = d / total;
      const i = Math.min(SAMPLES, Math.max(0, Math.round(f * SAMPLES)));
      const p = pts[i];
      const pNext = pts[Math.min(i + 1, SAMPLES)];
      const pPrev = pts[Math.max(i - 1, 0)];
      const dir = new THREE3.Vector3(pNext.x - pPrev.x, 0, pNext.z - pPrev.z).normalize();
      const side = new THREE3.Vector3().crossVectors(up, dir);
      const half = lerp(1.05, 1.85, smoothstep(0, 0.25, f)) * lerp(1, 0.6, smoothstep(0.6, 1, f));
      const across = half > 1.25 ? 2 : 1;
      for (let a = 0; a < across; a++) {
        if (rnd() < 0.07) continue;
        const u = across === 1 ? (rnd() - 0.5) * 0.3 : (a === 0 ? -0.34 : 0.34) + (rnd() - 0.5) * 0.16;
        const x = p.x + side.x * u + (rnd() - 0.5) * 0.1;
        const z = p.z + side.z * u + (rnd() - 0.5) * 0.1;
        const y = heightAt(x, z);
        const rad = (0.27 + rnd() * 0.13) * (across === 2 ? 0.94 : 1);
        const thick = 0.105 + rnd() * 0.055;
        nrm.copy(slopeAt(x, z, 0.9));
        q.setFromUnitVectors(up, nrm);
        dummy.position.set(x, y + 0.055 + rnd() * 0.014, z);
        dummy.quaternion.copy(q);
        dummy.rotateY(rnd() * Math.PI * 2);
        dummy.rotateX((rnd() - 0.5) * 0.05);
        dummy.scale.set(rad * (0.86 + rnd() * 0.3), thick, rad * (0.86 + rnd() * 0.3));
        dummy.updateMatrix();
        const v = rnd() * VARIANTS | 0;
        const mossy = rnd() < 0.26;
        col.setHex(mossy ? 5989696 : 7170658);
        col.offsetHSL((rnd() - 0.5) * 0.04, (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.13);
        buckets[v].items.push({ m: dummy.matrix.clone(), c: col.clone() });
      }
    }
    const group = new THREE3.Group();
    group.name = "flagstones";
    for (const b of buckets) {
      if (!b.items.length) continue;
      const mesh = new THREE3.InstancedMesh(b.geo, mat2, b.items.length);
      mesh.instanceMatrix.setUsage(THREE3.StaticDrawUsage);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      b.items.forEach((it, i) => {
        mesh.setMatrixAt(i, it.m);
        mesh.setColorAt(i, it.c);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    return group;
  }
  function mountainRange({ width, depth, segX, segZ, zCenter, peak, freq, seed, color, rough }) {
    const geo = new THREE3.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const rnd = mulberry32(seed);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const zn = (z - -depth / 2) / depth;
      const nearFade = smoothstep(0, 0.55, zn);
      const farFade = 1 - smoothstep(0.75, 1, zn);
      const sideFade = 1 - smoothstep(0.55, 1, Math.abs(x) / (width * 0.5));
      const r = Math.pow(
        Math.max(
          fbm2(x * freq + seed * 0.13, z * freq * 0.6, 4) * 0.5 + 0.5,
          0
        ),
        1.9
      );
      let h = r * peak * nearFade * farFade * sideFade;
      h += (fbm2(x * freq * 3.1, z * freq * 2, 3) * 0.5 + 0.5) * 8 * nearFade * sideFade;
      pos.setY(i, h);
    }
    geo.computeVertexNormals();
    const mat2 = new THREE3.MeshStandardMaterial({
      color,
      roughness: rough ?? 1,
      metalness: 0,
      flatShading: false
    });
    mat2.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float vMY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMY = position.y;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vMY;").replace("#include <color_fragment>", `#include <color_fragment>
        float k = smoothstep(0.0, 90.0, vMY);
        diffuseColor.rgb *= mix(0.55, 1.25, k);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.66, 0.85), k * 0.18);`);
    };
    const mesh = new THREE3.Mesh(geo, mat2);
    mesh.position.set(0, -6, zCenter);
    return mesh;
  }
  function createMountains() {
    const g = new THREE3.Group();
    const far = mountainRange({
      width: 2300,
      depth: 460,
      segX: 160,
      segZ: 34,
      zCenter: -720,
      peak: 275,
      freq: 28e-4,
      seed: 7,
      color: new THREE3.Color(5464958),
      rough: 1
    });
    far.position.y = -20;
    const near = mountainRange({
      width: 1700,
      depth: 360,
      segX: 150,
      segZ: 30,
      zCenter: -525,
      peak: 165,
      freq: 38e-4,
      seed: 19,
      color: new THREE3.Color(3491420),
      rough: 1
    });
    near.position.y = -14;
    g.add(far, near);
    return g;
  }
  function createBankside() {
    const group = new THREE3.Group();
    group.name = "bankside";
    const rnd = mulberry32(6117);
    const geo = new THREE3.IcosahedronGeometry(1, 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = 1 + (rnd() - 0.5) * 0.62;
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.66, p.getZ(i) * s);
    }
    geo.computeVertexNormals();
    const stoneMat = new THREE3.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02 });
    const COUNT = 26;
    const stones = new THREE3.InstancedMesh(geo, stoneMat, COUNT);
    stones.instanceMatrix.setUsage(THREE3.StaticDrawUsage);
    stones.castShadow = true;
    stones.receiveShadow = true;
    const dummy = new THREE3.Object3D();
    const col = new THREE3.Color();
    let n = 0, guard = 0;
    while (n < COUNT && guard++ < COUNT * 60) {
      const t = 0.42 + rnd() * 0.26;
      const pt = streamCurve.getPointAt(t);
      const tan = streamCurve.getTangentAt(t);
      const side = new THREE3.Vector3(-tan.z, 0, tan.x).normalize();
      const off = (rnd() < 0.5 ? -1 : 1) * (1.15 + rnd() * 1.05);
      const x = pt.x + side.x * off;
      const z = pt.z + side.z * off;
      const y = heightAt(x, z);
      if (y < WATER_Y - 0.5) continue;
      const s = 0.14 + Math.pow(rnd(), 1.9) * 0.34;
      dummy.position.set(x, y - s * 0.22, z);
      dummy.rotation.set(rnd() * 0.5, rnd() * 6.28, rnd() * 0.5);
      dummy.scale.set(s * (0.9 + rnd() * 0.5), s * (0.7 + rnd() * 0.4), s * (0.9 + rnd() * 0.5));
      dummy.updateMatrix();
      stones.setMatrixAt(n, dummy.matrix);
      const mossy = rnd() < 0.55;
      col.setHex(mossy ? 5135415 : 5593685);
      col.offsetHSL(0, (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.12);
      stones.setColorAt(n, col);
      n++;
    }
    stones.count = n;
    if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
    stones.computeBoundingSphere();
    group.add(stones);
    const bark = new THREE3.MeshStandardMaterial({ color: 3879465, roughness: 0.96 });
    const woodEnd = new THREE3.MeshStandardMaterial({ color: 8020546, roughness: 0.9 });
    const mossTop = new THREE3.MeshStandardMaterial({ color: 4872754, roughness: 1 });
    const A = new THREE3.Vector3(8.4, 0, 16.2);
    const B = new THREE3.Vector3(12.9, 0, 19.4);
    A.y = heightAt(A.x, A.z) + 0.2;
    B.y = heightAt(B.x, B.z) + 0.16;
    const axis = new THREE3.Vector3().subVectors(B, A);
    const len = axis.length();
    const mid = new THREE3.Vector3().addVectors(A, B).multiplyScalar(0.5);
    const trunk = new THREE3.Mesh(new THREE3.CylinderGeometry(0.2, 0.24, len, 9, 1), bark);
    trunk.position.copy(mid);
    trunk.quaternion.setFromUnitVectors(new THREE3.Vector3(0, 1, 0), axis.clone().normalize());
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);
    for (const [pt, r] of [[A, 0.205], [B, 0.245]]) {
      const cap = new THREE3.Mesh(new THREE3.CircleGeometry(r * 0.94, 9), woodEnd);
      cap.position.copy(pt);
      cap.quaternion.setFromUnitVectors(new THREE3.Vector3(0, 0, 1), axis.clone().normalize());
      group.add(cap);
    }
    const moss = new THREE3.Mesh(new THREE3.SphereGeometry(0.19, 7, 4), mossTop);
    moss.scale.set(1, 0.34, len * 0.28);
    moss.position.copy(mid).add(new THREE3.Vector3(0, 0.13, 0));
    moss.rotation.y = Math.atan2(axis.x, axis.z);
    group.add(moss);
    return group;
  }
  function createRocks(shared2) {
    const variants = [];
    for (let v = 0; v < 3; v++) {
      const geo = new THREE3.IcosahedronGeometry(1, 1);
      const p = geo.attributes.position;
      const rnd2 = mulberry32(900 + v * 37);
      for (let i = 0; i < p.count; i++) {
        const s = 1 + (rnd2() - 0.5) * 0.42;
        p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.78, p.getZ(i) * s);
      }
      geo.computeVertexNormals();
      variants.push(geo);
    }
    const mat2 = new THREE3.MeshStandardMaterial({
      color: 4869198,
      roughness: 0.9,
      metalness: 0.05
    });
    const group = new THREE3.Group();
    const rnd = mulberry32(4711);
    const dummy = new THREE3.Object3D();
    const counts = [120, 70, 34];
    const ranges = [
      { rMin: 6, rMax: 90, sMin: 0.18, sMax: 0.75 },
      { rMin: 12, rMax: 130, sMin: 0.5, sMax: 1.5 },
      { rMin: 20, rMax: 170, sMin: 1.2, sMax: 3.4 }
    ];
    variants.forEach((geo, vi) => {
      const mesh = new THREE3.InstancedMesh(geo, mat2.clone(), counts[vi]);
      mesh.instanceMatrix.setUsage(THREE3.StaticDrawUsage);
      mesh.castShadow = vi > 0;
      mesh.receiveShadow = true;
      const { rMin, rMax, sMin, sMax } = ranges[vi];
      let n = 0, guard = 0;
      while (n < counts[vi] && guard++ < counts[vi] * 40) {
        const a = rnd() * Math.PI * 2;
        const r = rMin + Math.pow(rnd(), 0.7) * (rMax - rMin);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r * 1.15;
        const sd = streamDist(x, z).d;
        if (Math.hypot(x, z) < 6.5) continue;
        if (pathDist(x, z) < 1.6) continue;
        if (sd > 12 && rnd() > 0.35) continue;
        const s = sMin + Math.pow(rnd(), 1.4) * (sMax - sMin);
        dummy.position.set(x, heightAt(x, z) - s * 0.28, z);
        dummy.rotation.set(rnd() * 0.6, rnd() * 6.28, rnd() * 0.6);
        dummy.scale.set(s * (0.8 + rnd() * 0.5), s * (0.6 + rnd() * 0.5), s * (0.8 + rnd() * 0.5));
        dummy.updateMatrix();
        mesh.setMatrixAt(n++, dummy.matrix);
      }
      mesh.count = n;
      group.add(mesh);
    });
    return group;
  }

  // textures.js
  var THREE4 = GalleryEngine;
  var cache = /* @__PURE__ */ new Map();
  function canvas(size2) {
    const c = document.createElement("canvas");
    c.width = c.height = size2;
    return c;
  }
  function glowTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
    const key = "glow" + inner + outer;
    if (cache.has(key)) return cache.get(key);
    const size2 = 128;
    const c = canvas(size2);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(size2 / 2, size2 / 2, 0, size2 / 2, size2 / 2, size2 / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.25, inner.replace(/[\d.]+\)$/, "0.55)"));
    g.addColorStop(0.55, outer);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size2, size2);
    const t = new THREE4.CanvasTexture(c);
    t.colorSpace = THREE4.SRGBColorSpace;
    cache.set(key, t);
    return t;
  }
  function softDiscTexture(hardness = 0.35) {
    const key = "disc" + hardness;
    if (cache.has(key)) return cache.get(key);
    const size2 = 128;
    const c = canvas(size2);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(size2 / 2, size2 / 2, 0, size2 / 2, size2 / 2, size2 / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(hardness, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size2, size2);
    const t = new THREE4.CanvasTexture(c);
    t.colorSpace = THREE4.SRGBColorSpace;
    cache.set(key, t);
    return t;
  }
  function mistTexture(seed = 1) {
    const key = "mist" + seed;
    if (cache.has(key)) return cache.get(key);
    const size2 = 512;
    const c = canvas(size2);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, size2, size2);
    let s = seed * 9301 + 49297;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 42; i++) {
      const x = size2 * 0.5 + (rnd() - 0.5) * size2 * 0.84;
      const y = size2 * 0.5 + (rnd() - 0.5) * size2 * 0.58;
      const r = 70 + rnd() * 165;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + rnd() * 0.065;
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(255,255,255,${a * 0.45})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "destination-in";
    const mask = ctx.createRadialGradient(
      size2 / 2,
      size2 / 2,
      size2 * 0.04,
      size2 / 2,
      size2 / 2,
      size2 * 0.5
    );
    mask.addColorStop(0, "rgba(255,255,255,1)");
    mask.addColorStop(0.58, "rgba(255,255,255,0.82)");
    mask.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size2, size2);
    ctx.globalCompositeOperation = "source-over";
    const c2 = canvas(size2);
    const ctx2 = c2.getContext("2d");
    ctx2.filter = "blur(18px)";
    ctx2.drawImage(c, 0, 0);
    const t = new THREE4.CanvasTexture(c2);
    t.colorSpace = THREE4.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE4.ClampToEdgeWrapping;
    cache.set(key, t);
    return t;
  }
  function mistBandTexture(seed = 5) {
    const key = "band" + seed;
    if (cache.has(key)) return cache.get(key);
    const W = 1024, H = 256;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    let s = seed * 7919 + 104729;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 110; i++) {
      const cx = rnd() * W;
      const cy = H * (0.24 + Math.pow(rnd(), 0.8) * 0.82);
      const rx = 70 + rnd() * 240;
      const ry = 14 + rnd() * 46;
      const a = 0.045 + rnd() * 0.075;
      for (const off of [-W, 0, W]) {
        const x = cx + off;
        ctx.save();
        ctx.translate(x, cy);
        ctx.scale(1, ry / rx);
        ctx.translate(-x, -cy);
        const g = ctx.createRadialGradient(x, cy, 0, x, cy, rx);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.52, `rgba(255,255,255,${a * 0.48})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, cy, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation = "destination-in";
    const m = ctx.createLinearGradient(0, 0, 0, H);
    m.addColorStop(0, "rgba(255,255,255,0)");
    m.addColorStop(0.34, "rgba(255,255,255,0.35)");
    m.addColorStop(0.72, "rgba(255,255,255,0.92)");
    m.addColorStop(0.88, "rgba(255,255,255,1)");
    m.addColorStop(0.97, "rgba(255,255,255,0.55)");
    m.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = m;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    const c2 = document.createElement("canvas");
    c2.width = W;
    c2.height = H;
    const ctx2 = c2.getContext("2d");
    ctx2.filter = "blur(9px)";
    ctx2.drawImage(c, 0, 0);
    const t = new THREE4.CanvasTexture(c2);
    t.colorSpace = THREE4.SRGBColorSpace;
    t.wrapS = THREE4.RepeatWrapping;
    t.wrapT = THREE4.ClampToEdgeWrapping;
    cache.set(key, t);
    return t;
  }

  // forest.js
  var THREE5 = GalleryEngine;
  var { mergeGeometries } = GalleryEngine;
  var C_BARK = new THREE5.Color(2826778);
  var C_BARK_D = new THREE5.Color(1906450);
  function paint(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = color.r;
      arr[i * 3 + 1] = color.g;
      arr[i * 3 + 2] = color.b;
    }
    g.setAttribute("color", new THREE5.BufferAttribute(arr, 3));
    if (!g.attributes.uv) {
      const uv = new Float32Array(n * 2);
      g.setAttribute("uv", new THREE5.BufferAttribute(uv, 2));
    }
    return g;
  }
  function pineGeometry(rnd, detail = 1) {
    const h = 16 + rnd() * 9;
    const parts = [];
    const trunkR = 0.2 + rnd() * 0.12;
    const trunk = new THREE5.CylinderGeometry(trunkR * 0.4, trunkR, h * 0.6, 7, 2);
    trunk.translate(0, h * 0.3, 0);
    parts.push(paint(trunk, C_BARK));
    const layers = detail ? 9 + Math.floor(rnd() * 4) : 4;
    for (let i = 0; i < layers; i++) {
      const t = i / Math.max(layers - 1, 1);
      const y = h * 0.16 + t * h * 0.78;
      const r = (1 - t * 0.84) * h * 0.19 * (0.82 + rnd() * 0.34);
      const ch = h * 0.27 * (1 - t * 0.3);
      const seg = detail ? 12 : 6;
      const cone = new THREE5.ConeGeometry(r, ch, seg, 1, false);
      cone.rotateY(rnd() * Math.PI);
      cone.translate((rnd() - 0.5) * 0.7, y, (rnd() - 0.5) * 0.7);
      const c = new THREE5.Color().setHSL(0.31 + rnd() * 0.04, 0.3 + rnd() * 0.12, 0.085 + rnd() * 0.05, THREE5.SRGBColorSpace);
      parts.push(paint(cone, c));
      if (detail) {
        const tufts = 3 + (rnd() * 3 | 0);
        for (let k = 0; k < tufts; k++) {
          const ta = rnd() * Math.PI * 2;
          const tr = r * (0.72 + rnd() * 0.45);
          const tg = new THREE5.IcosahedronGeometry(r * (0.16 + rnd() * 0.2), 0);
          tg.scale(1.5, 0.5 + rnd() * 0.3, 1.5);
          tg.translate(Math.cos(ta) * tr, y - ch * 0.12 + rnd() * ch * 0.2, Math.sin(ta) * tr);
          parts.push(paint(tg, c.clone().multiplyScalar(0.92 + rnd() * 0.2)));
        }
      }
    }
    return mergeGeometries(parts, false);
  }
  function broadleafGeometry(rnd, detail = 1) {
    const h = 13 + rnd() * 8;
    const parts = [];
    const trunk = new THREE5.CylinderGeometry(0.18, 0.42, h * 0.56, 8, 2);
    trunk.translate(0, h * 0.28, 0);
    parts.push(paint(trunk, C_BARK));
    const nb = detail ? 4 : 3;
    for (let i = 0; i < nb; i++) {
      const a = rnd() * Math.PI * 2;
      const len = h * (0.2 + rnd() * 0.14);
      const b = new THREE5.CylinderGeometry(0.06, 0.15, len, 5, 1);
      b.translate(0, len / 2, 0);
      const m = new THREE5.Matrix4();
      m.makeRotationFromEuler(new THREE5.Euler(0.55 + rnd() * 0.4, a, 0, "YXZ"));
      m.setPosition(0, h * 0.46 + rnd() * h * 0.12, 0);
      b.applyMatrix4(m);
      parts.push(paint(b, C_BARK_D));
    }
    const blobs = detail ? 116 : 24;
    const R = h * 0.285;
    const cy = h * 0.72;
    for (let i = 0; i < blobs; i++) {
      const phi = Math.acos(1 - 2 * rnd());
      const rho = R * Math.pow(rnd(), 0.35);
      const rad = Math.sin(phi) * rho;
      const a = i * 2.399963 + rnd() * 0.5;
      const yy = cy + Math.cos(phi) * rho * 0.82;
      const rr = h * (0.02 + Math.pow(rnd(), 1.8) * 0.042);
      const geo = new THREE5.IcosahedronGeometry(rr, 0);
      geo.scale(1.1 + rnd() * 0.55, 0.66 + rnd() * 0.36, 1.05 + rnd() * 0.55);
      geo.rotateY(rnd() * Math.PI);
      geo.rotateX((rnd() - 0.5) * 0.6);
      geo.translate(Math.cos(a) * rad, yy, Math.sin(a) * rad);
      const c = new THREE5.Color().setHSL(
        0.245 + rnd() * 0.075,
        0.3 + rnd() * 0.18,
        0.055 + rnd() * 0.075,
        THREE5.SRGBColorSpace
      );
      parts.push(paint(geo, c));
    }
    return mergeGeometries(parts, false);
  }
  function deadTreeGeometry(rnd) {
    const h = 12 + rnd() * 7;
    const parts = [];
    const trunk = new THREE5.CylinderGeometry(0.12, 0.4, h * 0.8, 6, 2);
    trunk.translate(0, h * 0.4, 0);
    parts.push(paint(trunk, new THREE5.Color(2366744)));
    for (let i = 0; i < 7; i++) {
      const len = h * (0.15 + rnd() * 0.25);
      const b = new THREE5.CylinderGeometry(0.03, 0.1, len, 4, 1);
      b.translate(0, len / 2, 0);
      const m = new THREE5.Matrix4();
      m.makeRotationFromEuler(new THREE5.Euler(0.7 + rnd() * 0.7, rnd() * 6.28, rnd() * 0.5, "YXZ"));
      m.setPosition(0, h * (0.35 + rnd() * 0.5), 0);
      b.applyMatrix4(m);
      parts.push(paint(b, new THREE5.Color(2038037)));
    }
    return mergeGeometries(parts, false);
  }
  function simpleTreeGeometry(rnd) {
    const h = 15 + rnd() * 12;
    const parts = [];
    const trunk = new THREE5.CylinderGeometry(0.2, 0.34, h * 0.45, 4, 1);
    trunk.translate(0, h * 0.22, 0);
    parts.push(paint(trunk, C_BARK_D));
    const cone = new THREE5.ConeGeometry(h * 0.19, h * 0.85, 5, 1, false);
    cone.translate(0, h * 0.55, 0);
    parts.push(paint(cone, new THREE5.Color(1713181)));
    return mergeGeometries(parts, false);
  }
  function foliageMaterial(shared2, swayAmount = 0.06, tint = 16777215, rim = 0.11) {
    const mat2 = new THREE5.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
      color: tint,
      flatShading: false
    });
    mat2.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared2.uTime;
      shader.uniforms.uWind = shared2.uWind;
      shader.uniforms.uAlbedo = shared2.uAlbedo;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uWind;\nvarying vec3 vFPos;").replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iOrigin = instanceMatrix[3].xyz;
        #else
          vec3 iOrigin = vec3(0.0);
        #endif
        float ph = iOrigin.x * 0.33 + iOrigin.z * 0.21;
        float hf = max(position.y, 0.0) / 14.0;
        float s1 = sin(uTime * 0.75 + ph) + 0.5 * sin(uTime * 1.53 + ph * 1.7);
        float s2 = cos(uTime * 0.62 + ph * 0.8);
        transformed.x += s1 * hf * hf * ${swayAmount.toFixed(3)} * uWind * 12.0;
        transformed.z += s2 * hf * hf * ${swayAmount.toFixed(3)} * uWind * 7.0;

        vec4 fp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fp = instanceMatrix * fp;
        #endif
        vFPos = (modelMatrix * fp).xyz;
      `);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uAlbedo;
        varying vec3 vFPos;
        float fh21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float fvn(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f*f*(3.0-2.0*f);
          return mix(mix(fh21(i), fh21(i+vec2(1,0)), f.x), mix(fh21(i+vec2(0,1)), fh21(i+vec2(1,1)), f.x), f.y);
        }`).replace("#include <color_fragment>", `#include <color_fragment>
        // leaf-cluster break-up: keeps big canopies from reading as one flat blob
        float lf = fvn(vFPos.xz * 1.35 + vFPos.y * 0.55) * 0.58
                 + fvn(vFPos.xz * 4.1 - vFPos.y * 1.6) * 0.30
                 + fvn(vFPos.xz * 9.5 + vFPos.y * 3.2) * 0.12;
        diffuseColor.rgb *= 0.62 + 0.78 * lf;
        // mossy/cold shading on the underside of the canopy
        diffuseColor.rgb *= mix(0.80, 1.0, smoothstep(-2.0, 9.0, vFPos.y));
        // canopy wood and the deep in-shadow crowns sit at ~1% albedo, which is
        // right at night and reads as a hole punched in the frame at dawn. Lift
        // the base a little for the bright modes so the trees are dark green
        // rather than black.
        diffuseColor.rgb += vec3(0.62, 1.0, 0.72) * max(uAlbedo - 1.0, 0.0) * 0.0022;
        {
          // night albedo scaled up for the bright modes, with the saturation
          // pulled back by the same amount (0 at night, so nothing changes there)
          diffuseColor.rgb *= uAlbedo;
          float aLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(aLum) * vec3(0.98, 1.0, 1.01),
                                 clamp((uAlbedo - 1.0) * 0.055, 0.0, 0.34));
        }`).replace("#include <opaque_fragment>", `
      float rimF = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 2.6);
      outgoingLight += vec3(0.22, 0.33, 0.56) * rimF * ${rim.toFixed(3)} * (0.55 + 0.75 * lf);
      #include <opaque_fragment>
    `);
    };
    mat2.customProgramCacheKey = () => "foliage" + swayAmount + rim + "m2";
    return mat2;
  }
  function placeInstances({ geo, mat: mat2, count, seed, rMin, rMax, sMin, sMax, yOffset = 0, castShadow = false, maxSlopeDrop = 26, colorJitter = 0.12, clumps = 26, clumpSpread = 9, minGround = WATER_Y + 0.5 }) {
    const rnd = mulberry32(seed);
    const mesh = new THREE5.InstancedMesh(geo, mat2, count);
    mesh.instanceMatrix.setUsage(THREE5.StaticDrawUsage);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    const dummy = new THREE5.Object3D();
    const centers = [];
    for (let i = 0; i < clumps; i++) {
      const a = rnd() * Math.PI * 2;
      const r = rMin + Math.pow(rnd(), 0.75) * (rMax - rMin);
      centers.push([Math.cos(a) * r, Math.sin(a) * r * 1.1]);
    }
    let n = 0, guard = 0;
    while (n < count && guard++ < count * 60) {
      let x, z;
      if (rnd() < 0.72) {
        const c = centers[rnd() * centers.length | 0];
        const a = rnd() * Math.PI * 2;
        const r = Math.pow(rnd(), 0.65) * clumpSpread;
        x = c[0] + Math.cos(a) * r;
        z = c[1] + Math.sin(a) * r;
      } else {
        const a = rnd() * Math.PI * 2;
        const r = rMin + Math.pow(rnd(), 0.8) * (rMax - rMin);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r * 1.1;
      }
      if (isOpen(x, z)) continue;
      const y = heightAt(x, z);
      if (y < minGround) continue;
      const s = sMin + Math.pow(rnd(), 1.25) * (sMax - sMin);
      dummy.position.set(x, y + yOffset, z);
      dummy.rotation.set((rnd() - 0.5) * 0.05, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.05);
      dummy.scale.set(s * (0.9 + rnd() * 0.2), s, s * (0.9 + rnd() * 0.2));
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
      const k = 1 + (rnd() - 0.5) * colorJitter * 2;
      mesh.setColorAt(n, new THREE5.Color(k, k * (0.97 + rnd() * 0.06), k * (0.95 + rnd() * 0.08)));
      n++;
    }
    mesh.count = n;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }
  function bladeGeometry(height = 1, width = 0.085, segs = 4, bend = 0.3) {
    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const w = width * (1 - Math.pow(t, 1.5)) * 0.5;
      const y = height * t;
      const z = bend * height * t * t;
      pos.push(-w, y, z, w, y, z);
      nor.push(0, 0.93, 0.37, 0, 0.93, 0.37);
      uv.push(0, t, 1, t);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE5.BufferGeometry();
    g.setAttribute("position", new THREE5.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE5.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE5.Float32BufferAttribute(uv, 2));
    const white = new Float32Array(pos.length);
    white.fill(1);
    g.setAttribute("color", new THREE5.BufferAttribute(white, 3));
    g.setIndex(idx);
    return g;
  }
  function createGrass(shared2) {
    const mat2 = new THREE5.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.95,
      metalness: 0,
      vertexColors: true,
      side: THREE5.DoubleSide
    });
    mat2.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared2.uTime;
      shader.uniforms.uWind = shared2.uWind;
      shader.uniforms.uAlbedo = shared2.uAlbedo;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iOrg = instanceMatrix[3].xyz;
        #else
          vec3 iOrg = vec3(0.0);
        #endif
        float ph = iOrg.x * 0.6 + iOrg.z * 0.42;
        float t = clamp(position.y, 0.0, 1.0);
        float bend = t * t;
        float w1 = sin(uTime * 1.9 + ph) * 0.55 + sin(uTime * 3.4 + ph * 1.9) * 0.22;
        float w2 = cos(uTime * 1.4 + ph * 1.3) * 0.4;
        transformed.x += w1 * bend * uWind * 0.30;
        transformed.z += w2 * bend * uWind * 0.20;
      `);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uAlbedo;").replace("#include <color_fragment>", "#include <color_fragment>\n        {\n          // night albedo scaled up for the bright modes, with the saturation\n          // pulled back by the same amount (0 at night, so nothing changes there)\n          diffuseColor.rgb *= uAlbedo;\n          float aLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\n          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(aLum) * vec3(0.98, 1.0, 1.01),\n                                 clamp((uAlbedo - 1.0) * 0.055, 0.0, 0.34));\n        }");
    };
    mat2.customProgramCacheKey = () => "grasswind";
    const LAYERS = [
      { near: true, count: Gallery.touch ? 29e3 : 66e3, rMin: 3.6, rMax: 17, sMin: 0.36, sMax: 0.98, spread: 1.25 },
      { near: false, count: Gallery.touch ? 16500 : 44e3, rMin: 13, rMax: 42, sMin: 0.3, sMax: 0.82, spread: 2.4 },
      { near: false, count: Gallery.touch ? 7e3 : 17e3, rMin: 38, rMax: 76, sMin: 0.24, sMax: 0.6, spread: 3.6 }
    ];
    const rnd = mulberry32(31337);
    const dummy = new THREE5.Object3D();
    const color = new THREE5.Color();
    const group = new THREE5.Group();
    const BUCKETS = [
      { name: "grass", segs: Gallery.touch ? 2 : 3, near: true, shadow: true },
      { name: "grass-far", segs: 2, near: false, shadow: false }
    ];
    for (const B of BUCKETS) {
      const mine = LAYERS.filter((l) => l.near === B.near);
      if (!mine.length) continue;
      const COUNT = mine.reduce((s, l) => s + l.count, 0);
      const mesh = new THREE5.InstancedMesh(bladeGeometry(1, 0.062, B.segs, 0.36), mat2, COUNT);
      mesh.instanceMatrix.setUsage(THREE5.StaticDrawUsage);
      mesh.receiveShadow = B.shadow;
      mesh.name = B.name;
      let n = 0;
      for (const L2 of mine) {
        let placed = 0, guard = 0;
        while (placed < L2.count && guard++ < L2.count * 40) {
          const a = rnd() * Math.PI * 2;
          const r = L2.rMin + Math.pow(rnd(), 0.75) * (L2.rMax - L2.rMin);
          const x = Math.cos(a) * r;
          const z = Math.sin(a) * r * 1.05 + 2;
          if (Math.hypot(x, z + 1) < 4.4) continue;
          if (pathDist(x, z) < 0.95) continue;
          const sd = streamDist(x, z).d;
          if (sd < 3.1) continue;
          const clump = fbm2(x * 0.2, z * 0.2) * 0.5 + fbm2(x * 0.55 + 31, z * 0.55) * 0.5;
          if (rnd() > 0.3 + clump * 1.05) continue;
          const y = heightAt(x, z, sd);
          if (y < WATER_Y + 0.15) continue;
          const s = L2.sMin + Math.pow(rnd(), 1.5) * (L2.sMax - L2.sMin);
          const rHouse = Math.hypot(x, z - 1.5);
          const hCut = 0.28 + 0.22 * smoothstep(4.5, 6.5, rHouse) + 0.5 * smoothstep(13, 22, rHouse);
          const pCut = 0.62 + 0.38 * smoothstep(0.9, 2.4, pathDist(x, z));
          const bCut = 0.5 + 0.5 * smoothstep(3.1, 7, sd);
          dummy.position.set(x, y - 0.02, z);
          dummy.rotation.set((rnd() - 0.5) * 0.08, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.08);
          dummy.scale.set(s * (0.7 + rnd() * 0.7) * L2.spread, s * hCut * pCut * bCut, s * L2.spread);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
          const hue = 0.22 + rnd() * 0.07;
          const light = 0.105 + rnd() * 0.085 + (sd < 6 ? 0.02 : 0);
          color.setHSL(hue, 0.3 + rnd() * 0.2, light, THREE5.SRGBColorSpace);
          mesh.setColorAt(n, color);
          n++;
          placed++;
        }
      }
      mesh.count = n;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    return group;
  }
  function createReeds(shared2) {
    const geo = bladeGeometry(1, 0.045, 5, 0.18);
    const mat2 = new THREE5.MeshStandardMaterial({ color: 16777215, roughness: 0.9, vertexColors: true, side: THREE5.DoubleSide });
    mat2.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared2.uTime;
      shader.uniforms.uWind = shared2.uWind;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iOrg = instanceMatrix[3].xyz;
        #else
          vec3 iOrg = vec3(0.0);
        #endif
        float ph = iOrg.x * 0.8 + iOrg.z * 0.6;
        float t = clamp(position.y, 0.0, 1.0);
        transformed.x += sin(uTime * 1.3 + ph) * t * t * uWind * 0.22;
        transformed.z += cos(uTime * 1.1 + ph) * t * t * uWind * 0.12;
      `);
      shader.uniforms.uAlbedo = shared2.uAlbedo;
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uAlbedo;").replace("#include <color_fragment>", "#include <color_fragment>\n        {\n          // night albedo scaled up for the bright modes, with the saturation\n          // pulled back by the same amount (0 at night, so nothing changes there)\n          diffuseColor.rgb *= uAlbedo;\n          float aLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\n          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(aLum) * vec3(0.98, 1.0, 1.01),\n                                 clamp((uAlbedo - 1.0) * 0.055, 0.0, 0.34));\n        }");
    };
    mat2.customProgramCacheKey = () => "reedwind";
    const COUNT = 1100;
    const rnd = mulberry32(808);
    const mesh = new THREE5.InstancedMesh(geo, mat2, COUNT);
    const dummy = new THREE5.Object3D();
    const col = new THREE5.Color();
    let n = 0, guard = 0;
    while (n < COUNT && guard++ < COUNT * 40) {
      const t = rnd();
      const p = pathCurveSample(t);
      const side = rnd() < 0.5 ? -1 : 1;
      const off = 3.5 + Math.pow(rnd(), 0.8) * 4.2;
      const x = p.x + side * off * (0.85 + rnd() * 0.3);
      const z = p.z + (rnd() - 0.5) * 2.5;
      const sd = streamDist(x, z).d;
      if (sd < 3.2 || sd > 8.2) continue;
      const y = heightAt(x, z);
      if (y < WATER_Y + 0.05) continue;
      const s = 0.55 + rnd() * 1.1;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set((rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12);
      dummy.scale.set(s * 0.8, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
      col.setHSL(0.17 + rnd() * 0.07, 0.32, 0.16 + rnd() * 0.1, THREE5.SRGBColorSpace);
      mesh.setColorAt(n, col);
      n++;
    }
    mesh.count = n;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }
  function pathCurveSample(t) {
    const i = clamp(Math.floor(t * (STREAM_PTS.length - 1)), 0, STREAM_PTS.length - 2);
    return STREAM_PTS[i];
  }
  function fernGeometry(seed) {
    const rnd = mulberry32(seed);
    const parts = [];
    const fronds = 7 + Math.floor(rnd() * 4);
    for (let i = 0; i < fronds; i++) {
      const a = i / fronds * Math.PI * 2 + rnd() * 0.4;
      const len = 0.65 + rnd() * 0.55;
      const pts = [];
      const segs = 5;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        pts.push(new THREE5.Vector3(
          Math.cos(a) * len * t,
          Math.sin(t * Math.PI * 0.62) * len * 0.55 - t * t * len * 0.18,
          Math.sin(a) * len * t
        ));
      }
      for (let s = 0; s < segs; s++) {
        const p0 = pts[s], p1 = pts[s + 1];
        const dir = new THREE5.Vector3().subVectors(p1, p0);
        const lenSeg = dir.length();
        const w = (0.16 + Math.sin(s / segs * Math.PI) * 0.16) * (1 - s / segs * 0.5);
        const plane = new THREE5.PlaneGeometry(w, lenSeg);
        const m = new THREE5.Matrix4();
        const q = new THREE5.Quaternion().setFromUnitVectors(new THREE5.Vector3(0, 1, 0), dir.clone().normalize());
        m.compose(p0.clone().add(p1).multiplyScalar(0.5), q, new THREE5.Vector3(1, 1, 1));
        plane.applyMatrix4(m);
        parts.push(paint(plane, new THREE5.Color().setHSL(0.28 + rnd() * 0.04, 0.36, 0.1 + rnd() * 0.045, THREE5.SRGBColorSpace)));
      }
    }
    return mergeGeometries(parts, false);
  }
  function createFerns(shared2) {
    const mat2 = foliageMaterial(shared2, 0.012);
    const geos = [fernGeometry(11), fernGeometry(29)];
    const group = new THREE5.Group();
    geos.forEach((geo, i) => {
      const mesh = placeInstances({
        geo,
        mat: mat2,
        count: 190,
        seed: 500 + i * 71,
        rMin: 5,
        rMax: 60,
        sMin: 0.8,
        sMax: 1.9,
        castShadow: false,
        clumps: 40,
        clumpSpread: 7
      });
      group.add(mesh);
    });
    return group;
  }
  function createFlowers(shared2) {
    const group = new THREE5.Group();
    const rnd = mulberry32(1234);
    const VERGE = 210;
    const BANK = 170;
    const MEADOW_N = 170;
    const COUNT = VERGE + BANK + MEADOW_N;
    const stemGeo = new THREE5.CylinderGeometry(8e-3, 0.013, 0.4, 3);
    stemGeo.translate(0, 0.2, 0);
    const bloomGeo = (() => {
      const parts = [];
      for (let i = 0; i < 3; i++) {
        const g = new THREE5.IcosahedronGeometry(i === 0 ? 0.034 : 0.027, 0);
        g.scale(1, 0.6, 1);
        const a = i / 3 * Math.PI * 2 + 0.4;
        g.translate(Math.cos(a) * 0.021, 0.4 + i * 0.016, Math.sin(a) * 0.021);
        parts.push(paint(g, new THREE5.Color(16777215)));
      }
      return mergeGeometries(parts, false);
    })();
    const stemMat = new THREE5.MeshStandardMaterial({ color: 3358751, roughness: 1 });
    const wind = (shader) => {
      shader.uniforms.uTime = shared2.uTime;
      shader.uniforms.uWind = shared2.uWind;
      shader.uniforms.uAlbedo = shared2.uAlbedo;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iOrg = instanceMatrix[3].xyz;
        #else
          vec3 iOrg = vec3(0.0);
        #endif
        float ph = iOrg.x * 0.62 + iOrg.z * 0.44;
        float hb = clamp(position.y / 0.44, 0.0, 1.0);
        float bend = hb * hb;
        transformed.x += (sin(uTime * 1.9 + ph) * 0.55 + sin(uTime * 3.4 + ph * 1.9) * 0.22) * bend * uWind * 0.34;
        transformed.z += (cos(uTime * 1.4 + ph * 1.3) * 0.4) * bend * uWind * 0.24;
      `);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uAlbedo;").replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n        diffuseColor.rgb *= 1.0 + (uAlbedo - 1.0) * 0.62;"
      );
    };
    stemMat.onBeforeCompile = wind;
    stemMat.customProgramCacheKey = () => "flowerstem";
    const bloomMat = new THREE5.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.86,
      metalness: 0,
      vertexColors: true,
      // No emissive lift worth the name. A white petal is the brightest albedo in
      // the whole clearing, and with a 34-intensity point light three metres away
      // it saturates instantly — the first pass turned the verge into a row of
      // candles that outshone the window. The palette below is darkened instead,
      // which is also what a flower actually looks like at night.
      emissive: 920585,
      emissiveIntensity: 0.5
    });
    bloomMat.onBeforeCompile = wind;
    bloomMat.customProgramCacheKey = () => "flowerbloom";
    const stems = new THREE5.InstancedMesh(stemGeo, stemMat, COUNT);
    const blooms = new THREE5.InstancedMesh(bloomGeo, bloomMat, COUNT);
    stems.instanceMatrix.setUsage(THREE5.StaticDrawUsage);
    blooms.instanceMatrix.setUsage(THREE5.StaticDrawUsage);
    const dummy = new THREE5.Object3D();
    const col = new THREE5.Color();
    const CALM = new THREE5.Color(14275784).multiplyScalar(0.22);
    const palette = [15920608, 16112040, 15251400, 13621488, 15786656, 15320792].map((h) => new THREE5.Color(h).multiplyScalar(0.22).lerp(CALM, 0.42));
    const tan = new THREE5.Vector3();
    const side = new THREE5.Vector3();
    let n = 0;
    const put = (x, z, s, k2) => {
      const y = heightAt(x, z);
      if (y < WATER_Y + 0.07) return false;
      dummy.position.set(x, y - 0.02, z);
      dummy.rotation.set((rnd() - 0.5) * 0.18, rnd() * 6.28, (rnd() - 0.5) * 0.18);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stems.setMatrixAt(n, dummy.matrix);
      blooms.setMatrixAt(n, dummy.matrix);
      col.set(palette[rnd() * palette.length | 0]);
      blooms.setColorAt(n, col.multiplyScalar(k2));
      n++;
      return true;
    };
    const patchAt = (x, z) => fbm2(x * 0.3 + 7.1, z * 0.3 - 3.4) * 0.55 + fbm2(x * 0.85 - 2, z * 0.85 + 5) * 0.45;
    for (let i = 0, guard = 0; i < VERGE && guard < VERGE * 30; guard++) {
      const t = Math.pow(rnd(), 1.35);
      const p0 = pathCurve.getPointAt(t);
      pathCurve.getTangentAt(t, tan);
      side.set(-tan.z, 0, tan.x).normalize();
      const off = (rnd() < 0.5 ? -1 : 1) * (0.6 + Math.pow(rnd(), 0.7) * 1.25);
      const x = p0.x + side.x * off;
      const z = p0.z + side.z * off;
      if (pathDist(x, z) < 0.56) continue;
      if (Math.hypot(x, z - 2) < 2.1) continue;
      if (rnd() > 0.1 + 0.9 * smoothstep(-0.22, 0.3, patchAt(x, z))) continue;
      const dHouse = Math.hypot(x, z - 2);
      const near = 1 - smoothstep(3, 13, dHouse);
      if (put(x, z, (0.58 + rnd() * 0.44) * (1 + 0.16 * near), 0.92 + 0.22 * near + rnd() * 0.18)) i++;
    }
    for (let i = 0, guard = 0; i < BANK && guard < BANK * 40; guard++) {
      const t = 0.3 + rnd() * 0.5;
      const p0 = streamCurve.getPointAt(t);
      streamCurve.getTangentAt(t, tan);
      side.set(-tan.z, 0, tan.x).normalize();
      const off = (rnd() < 0.5 ? -1 : 1) * (3.45 + Math.pow(rnd(), 0.85) * 2.05);
      const x = p0.x + side.x * off;
      const z = p0.z + side.z * off;
      if (streamDist(x, z).d < 3.45) continue;
      if (pathDist(x, z) < 0.56) continue;
      if (rnd() > 0.12 + 0.88 * smoothstep(-0.24, 0.28, patchAt(x, z) + 0.1)) continue;
      if (put(x, z, 0.74 + rnd() * 0.58, 1.02 + rnd() * 0.26)) i++;
    }
    for (let i = 0, guard = 0; i < MEADOW_N && guard < MEADOW_N * 40; guard++) {
      const a = rnd() * Math.PI * 2;
      const r = 8 + Math.pow(rnd(), 0.7) * 52;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.05 + 4;
      if (pathDist(x, z) < 1.9) continue;
      if (streamDist(x, z).d < 5.6) continue;
      if (Math.hypot(x, z - 2) < 5) continue;
      if (rnd() > 0.14 + 0.86 * smoothstep(-0.25, 0.3, patchAt(x, z))) continue;
      if (put(x, z, 0.52 + rnd() * 0.52, 0.72 + rnd() * 0.34)) i++;
    }
    stems.count = blooms.count = n;
    if (blooms.instanceColor) blooms.instanceColor.needsUpdate = true;
    stems.computeBoundingSphere();
    blooms.computeBoundingSphere();
    stems.castShadow = false;
    blooms.castShadow = false;
    group.add(stems, blooms);
    const pcount = 700;
    const pgeo = new THREE5.BufferGeometry();
    const ppos = new Float32Array(pcount * 3);
    const pcol = new Float32Array(pcount * 3);
    let k = 0, guard2 = 0;
    while (k < pcount && guard2++ < pcount * 30) {
      const a = rnd() * Math.PI * 2;
      const r = 14 + Math.pow(rnd(), 0.7) * 90;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.05 + 2;
      if (pathDist(x, z) < 1) continue;
      if (streamDist(x, z).d < 3.6) continue;
      const y = heightAt(x, z);
      if (y < WATER_Y + 0.2) continue;
      ppos[k * 3] = x;
      ppos[k * 3 + 1] = y + 0.28 + rnd() * 0.3;
      ppos[k * 3 + 2] = z;
      const c = palette[rnd() * palette.length | 0];
      col.set(c);
      pcol[k * 3] = col.r;
      pcol[k * 3 + 1] = col.g;
      pcol[k * 3 + 2] = col.b;
      k++;
    }
    pgeo.setAttribute("position", new THREE5.BufferAttribute(ppos, 3));
    pgeo.setAttribute("color", new THREE5.BufferAttribute(pcol, 3));
    const pmat = new THREE5.PointsMaterial({
      size: 0.085,
      map: softDiscTexture(0.2),
      vertexColors: true,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      sizeAttenuation: true,
      blending: THREE5.NormalBlending,
      alphaTest: 0.02
    });
    group.add(new THREE5.Points(pgeo, pmat));
    return group;
  }
  var BREATH_DECL = (rim) => "#include <common>\nattribute float aSeed;\nuniform float uTime;\nuniform float uSwell;\nvarying float vBreath;\n" + (rim ? "varying float vRim;\n" : "");
  var BREATH_BODY = `#include <begin_vertex>
    float ph = aSeed * 6.2831853;
    float sp = 0.44 + fract(aSeed * 7.137) * 0.34;
    float b = 0.5 + 0.5 * sin(uTime * sp + ph);
    vBreath = 0.62 + 0.38 * pow(b, 1.35) + uSwell;
  `;
  var RIM_BODY = `#include <begin_vertex>
    float ph = aSeed * 6.2831853;
    float sp = 0.44 + fract(aSeed * 7.137) * 0.34;
    float b = 0.5 + 0.5 * sin(uTime * sp + ph);
    vBreath = 0.62 + 0.38 * pow(b, 1.35) + uSwell;
    vec4 rp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      rp = instanceMatrix * rp;
    #endif
    rp = modelViewMatrix * rp;
    vRim = 1.0 - clamp(dot(normalize(transformedNormal), normalize(-rp.xyz)), 0.0, 1.0);
  `;
  function breathPatch(mat2, uTime, uSwell, kind) {
    mat2.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.uniforms.uSwell = uSwell;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", BREATH_DECL(kind === "cap")).replace("#include <begin_vertex>", kind === "cap" ? RIM_BODY : BREATH_BODY);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        "#include <common>\nvarying float vBreath;\n" + (kind === "cap" ? "varying float vRim;\n" : "")
      );
      if (kind === "points") {
        shader.vertexShader = shader.vertexShader.replace(
          "gl_PointSize = size;",
          "gl_PointSize = size * (0.82 + 0.30 * vBreath);"
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n	diffuseColor.rgb *= vBreath;"
        );
      } else {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n	totalEmissiveRadiance *= vBreath * mix(0.74, 1.72, pow(vRim, 1.25));"
        );
      }
    };
  }
  function createMushrooms(shared2) {
    const group = new THREE5.Group();
    const rnd = mulberry32(7788);
    const clusters = [];
    const rndTries = 200;
    for (let i = 0; i < rndTries && clusters.length < 30; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 4.5 + Math.pow(rnd(), 0.8) * 52;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.05 + 3;
      if (pathDist(x, z) < 1.6) continue;
      if (streamDist(x, z).d < 3) continue;
      if (Math.hypot(x, z - 2) < 5.5) continue;
      if (clusters.some((c) => Math.hypot(c.x - x, c.z - z) < 6.5)) continue;
      clusters.push({ x, z, y: heightAt(x, z), n: 4 + Math.floor(rnd() * 5) });
    }
    const capGeo = new THREE5.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
    capGeo.scale(1, 0.72, 1);
    const stemGeo = new THREE5.CylinderGeometry(0.055, 0.085, 1, 6);
    stemGeo.translate(0, 0.5, 0);
    const capMat = new THREE5.MeshStandardMaterial({
      color: 928303,
      emissive: 6547199,
      emissiveIntensity: 1.35,
      roughness: 0.55,
      metalness: 0
    });
    const stemMat = new THREE5.MeshStandardMaterial({ color: 1911334, roughness: 0.9 });
    const capCount = clusters.reduce((s, c) => s + c.n, 0);
    const caps = new THREE5.InstancedMesh(capGeo, capMat, capCount);
    const stems = new THREE5.InstancedMesh(stemGeo, stemMat, capCount);
    const dummy = new THREE5.Object3D();
    const glowPos = [];
    const glowCol = [];
    let n = 0;
    clusters.forEach((c) => {
      for (let i = 0; i < c.n; i++) {
        const a = rnd() * Math.PI * 2;
        const r = rnd() * 1.5;
        const x = c.x + Math.cos(a) * r;
        const z = c.z + Math.sin(a) * r;
        const y = heightAt(x, z);
        const s = 0.18 + Math.pow(rnd(), 1.6) * 0.5;
        dummy.position.set(x, y, z);
        dummy.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3);
        dummy.scale.set(s, s * 1.25, s);
        dummy.updateMatrix();
        caps.setMatrixAt(n, dummy.matrix);
        stems.setMatrixAt(n, dummy.matrix);
        glowPos.push(x, y + s * 0.95, z);
        const warm = rnd() < 0.22;
        const col = warm ? new THREE5.Color(16764810) : new THREE5.Color(7661823);
        glowCol.push(col.r, col.g, col.b);
        n++;
      }
    });
    caps.count = stems.count = n;
    const seedRnd = mulberry32(4621);
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) seeds[i] = seedRnd();
    caps.castShadow = false;
    group.add(caps, stems);
    const glowGeo = new THREE5.BufferGeometry();
    glowGeo.setAttribute("position", new THREE5.Float32BufferAttribute(glowPos, 3));
    glowGeo.setAttribute("color", new THREE5.Float32BufferAttribute(glowCol, 3));
    const glowMat = new THREE5.PointsMaterial({
      size: 0.34,
      map: glowTexture("rgba(255,255,255,0.95)", "rgba(120,230,255,0)"),
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE5.AdditiveBlending,
      alphaTest: 0.01,
      sizeAttenuation: true
    });
    const glow = new THREE5.Points(glowGeo, glowMat);
    glow.name = "mushroomGlow";
    group.add(glow);
    capGeo.setAttribute("aSeed", new THREE5.InstancedBufferAttribute(seeds, 1));
    glowGeo.setAttribute("aSeed", new THREE5.Float32BufferAttribute(seeds, 1));
    breathPatch(capMat, shared2.uTime, shared2.uSwell, "cap");
    breathPatch(glowMat, shared2.uTime, shared2.uSwell, "points");
    const lights = [];
    clusters.slice(0, 3).forEach((c, i) => {
      const l = new THREE5.PointLight(7333119, 5, 9, 2);
      l.position.set(c.x, c.y + 0.7, c.z);
      l.userData.base = 5;
      l.userData.phase = 0.6 + i * 2.1;
      group.add(l);
      lights.push(l);
    });
    group.userData.clusters = clusters;
    group.userData.glow = glow;
    group.userData.lights = lights;
    return { group, lights };
  }
  function createSpores(shared2) {
    const rnd = mulberry32(7788);
    const COUNT = 1500;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const siz = new Float32Array(COUNT);
    const sed = new Float32Array(COUNT);
    const palette = [
      [0.34, 0.86, 1],
      // cyan
      [0.4, 1, 0.74],
      // spirit green
      [0.58, 0.46, 1],
      // violet
      [1, 0.8, 0.42]
      // ember
    ];
    const weights = [0.42, 0.3, 0.21, 0.07];
    let n = 0, guard = 0;
    while (n < COUNT && guard++ < COUNT * 20) {
      const a = rnd() * Math.PI * 2;
      const r = 2.5 + Math.pow(rnd(), 0.62) * 62;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.05 + 4;
      if (pathDist(x, z) < 0.8) continue;
      const sd = streamDist(x, z).d;
      if (sd < 2.6) continue;
      const y = heightAt(x, z);
      if (y < WATER_Y + 0.1) continue;
      pos[n * 3] = x;
      pos[n * 3 + 1] = y + 0.04 + Math.pow(rnd(), 2) * 0.55;
      pos[n * 3 + 2] = z;
      let pick = rnd(), w = 0, ci = 0;
      for (let k = 0; k < weights.length; k++) {
        w += weights[k];
        if (pick <= w) {
          ci = k;
          break;
        }
      }
      const c = palette[ci];
      const gain = 0.55 + rnd() * 0.6;
      col[n * 3] = c[0] * gain;
      col[n * 3 + 1] = c[1] * gain;
      col[n * 3 + 2] = c[2] * gain;
      siz[n] = 0.16 + Math.pow(rnd(), 1.7) * 0.42;
      sed[n] = rnd();
      n++;
    }
    const geo = new THREE5.BufferGeometry();
    geo.setAttribute("position", new THREE5.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE5.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE5.BufferAttribute(siz, 1));
    geo.setAttribute("aSeed", new THREE5.BufferAttribute(sed, 1));
    const mat2 = new THREE5.ShaderMaterial({
      uniforms: {
        uTime: shared2.uTime,
        uPixelRatio: shared2.uPixelRatio,
        uOpacity: { value: 1 }
      },
      vertexShader: (
        /* glsl */
        `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uOpacity;
      varying vec3 vCol;
      varying float vA;
      void main() {
        vCol = aColor;
        float s = aSeed * 6.2831;
        vec3 p = position;
        p.y += sin(uTime * (0.35 + aSeed * 0.5) + s) * 0.12;
        vA = uOpacity * (0.45 + 0.55 * sin(uTime * (0.7 + aSeed * 1.1) + s * 3.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (300.0 / max(-mv.z, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      varying vec3 vCol;
      varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float core = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vCol * 1.7, core * core * vA * 0.75);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE5.AdditiveBlending
    });
    const pts = new THREE5.Points(geo, mat2);
    pts.frustumCulled = false;
    pts.name = "spores";
    return pts;
  }
  function bushGeometry(seed) {
    const rnd = mulberry32(seed);
    const parts = [];
    const n = 5 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = rnd() * 0.8;
      const g = new THREE5.IcosahedronGeometry(0.42 + rnd() * 0.4, 0);
      g.scale(1.15, 0.72 + rnd() * 0.3, 1.1);
      g.translate(Math.cos(a) * r, 0.35 + rnd() * 0.45, Math.sin(a) * r);
      parts.push(paint(g, new THREE5.Color().setHSL(0.25 + rnd() * 0.06, 0.32, 0.105 + rnd() * 0.045, THREE5.SRGBColorSpace)));
    }
    return mergeGeometries(parts, false);
  }
  function createUnderstory(shared2) {
    const mat2 = foliageMaterial(shared2, 0.02, 16777215, 0.06);
    const group = new THREE5.Group();
    [11, 23, 37].forEach((seed, i) => {
      const mesh = placeInstances({
        geo: bushGeometry(seed),
        mat: mat2,
        count: 300,
        seed: 2400 + i * 31,
        rMin: 7,
        rMax: 88,
        sMin: 0.55,
        sMax: 1.7,
        castShadow: false,
        clumps: 46,
        clumpSpread: 9,
        colorJitter: 0.12
      });
      group.add(mesh);
    });
    return group;
  }
  function createForest(shared2) {
    const group = new THREE5.Group();
    const rnd = mulberry32(2024);
    const barkMat = foliageMaterial(shared2, 0.018, 16777215, 0.07);
    const matNear = foliageMaterial(shared2, 0.05, 12173500, 0.15);
    const matFrame = foliageMaterial(shared2, 0.055, 4870990, 0.09);
    const hero = [
      { x: -19, z: 17, type: "broad", s: 1.45 },
      { x: -18.2, z: 2, type: "broad", s: 1.38 },
      { x: 14.5, z: -4, type: "broad", s: 1.42 },
      { x: -15.5, z: -14, type: "broad", s: 1.25 },
      { x: 26.5, z: 4, type: "pine", s: 1.3 },
      { x: 15, z: -17, type: "pine", s: 1.15 },
      { x: -15, z: -13, type: "broad", s: 1.2 },
      { x: -30, z: -6, type: "dead", s: 1 },
      { x: 33, z: 26, type: "broad", s: 1.25 },
      { x: -12, z: 33, type: "pine", s: 1 }
    ];
    hero.forEach((h, i) => {
      const g = h.type === "pine" ? pineGeometry(mulberry32(50 + i), 1) : h.type === "broad" ? broadleafGeometry(mulberry32(80 + i), 1) : deadTreeGeometry(mulberry32(120 + i));
      const m = new THREE5.Mesh(g, h.type === "dead" ? barkMat : h.type === "broad" ? matFrame : matNear);
      m.position.set(h.x, heightAt(h.x, h.z) - 0.1, h.z);
      m.rotation.y = rnd() * Math.PI * 2;
      m.scale.setScalar(h.s);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    });
    const nearCounts = { pine: 108, broad: 84, dead: 11 };
    Object.entries(nearCounts).forEach(([type, count], ti) => {
      const geos = [];
      for (let v = 0; v < 3; v++) {
        geos.push(
          type === "pine" ? pineGeometry(mulberry32(300 + v * 13 + ti * 7), 1) : type === "broad" ? broadleafGeometry(mulberry32(400 + v * 17 + ti * 7), 1) : deadTreeGeometry(mulberry32(500 + v * 19))
        );
      }
      geos.forEach((geo, vi) => {
        const per = Math.ceil(count / 3);
        const mesh = placeInstances({
          geo,
          mat: type === "dead" ? barkMat : matNear,
          count: per,
          seed: 700 + ti * 31 + vi * 7,
          rMin: 15,
          rMax: 88,
          sMin: 0.6,
          sMax: 1.35,
          castShadow: true,
          clumps: 30,
          clumpSpread: 10,
          colorJitter: 0.1
        });
        group.add(mesh);
      });
    });
    const midMat = foliageMaterial(shared2, 0.035, 13620946, 0.1);
    for (let v = 0; v < 3; v++) {
      const geo = v === 1 ? broadleafGeometry(mulberry32(900 + v), 0) : pineGeometry(mulberry32(950 + v), 0);
      const mesh = placeInstances({
        geo,
        mat: midMat,
        count: 172,
        seed: 810 + v * 13,
        rMin: 80,
        rMax: 190,
        sMin: 0.7,
        sMax: 1.25,
        castShadow: false,
        clumps: 40,
        clumpSpread: 16,
        colorJitter: 0.08
      });
      group.add(mesh);
    }
    const farMat = new THREE5.MeshStandardMaterial({ color: 1450271, roughness: 1, metalness: 0 });
    for (let v = 0; v < 2; v++) {
      const geo = simpleTreeGeometry(mulberry32(1300 + v));
      const mesh = placeInstances({
        geo,
        mat: farMat,
        count: 400,
        seed: 1400 + v * 17,
        rMin: 170,
        rMax: 320,
        sMin: 0.55,
        sMax: 1,
        castShadow: false,
        clumps: 50,
        clumpSpread: 26,
        minGround: -10
      });
      group.add(mesh);
    }
    const ringMat = new THREE5.MeshStandardMaterial({ color: 1186588, roughness: 1 });
    for (let v = 0; v < 2; v++) {
      const geo = simpleTreeGeometry(mulberry32(1700 + v));
      const mesh = placeInstances({
        geo,
        mat: ringMat,
        count: 300,
        seed: 1800 + v * 23,
        rMin: 280,
        rMax: 400,
        sMin: 1,
        sMax: 2.1,
        castShadow: false,
        clumps: 44,
        clumpSpread: 30,
        minGround: -30
      });
      group.add(mesh);
    }
    const under = createUnderstory(shared2);
    under.name = "understory";
    group.add(under);
    const grass = createGrass(shared2);
    grass.name = "grass";
    group.add(grass);
    const reeds = createReeds(shared2);
    reeds.name = "reeds";
    group.add(reeds);
    const ferns = createFerns(shared2);
    ferns.name = "ferns";
    group.add(ferns);
    const flowers = createFlowers(shared2);
    flowers.name = "flowers";
    group.add(flowers);
    group.add(createSpores(shared2));
    return group;
  }

  // merge.js
  var THREE6 = GalleryEngine;
  var { mergeGeometries: mergeGeometries2 } = GalleryEngine;
  var _rel = new THREE6.Matrix4();
  var _inv = new THREE6.Matrix4();
  var KEEP_ATTRS = ["position", "normal", "uv"];
  function underAny(node, root, keepSet) {
    let n = node;
    while (n && n !== root) {
      if (keepSet.has(n)) return true;
      n = n.parent;
    }
    return false;
  }
  function mergeStatic(root, keep = []) {
    const keepSet = new Set(keep.filter(Boolean));
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    const buckets = /* @__PURE__ */ new Map();
    const doomed = [];
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      const m = o.material;
      if (!m || Array.isArray(m)) return;
      if (m.transparent) return;
      if (underAny(o, root, keepSet)) return;
      const key = m.uuid + "|" + (o.castShadow ? 1 : 0) + "|" + (o.receiveShadow ? 1 : 0);
      let b = buckets.get(key);
      if (!b) {
        b = { mat: m, cast: o.castShadow, receive: o.receiveShadow, items: [] };
        buckets.set(key, b);
      }
      b.items.push(o);
    });
    let saved = 0;
    for (const b of buckets.values()) {
      if (b.items.length < 2) continue;
      const geos = [];
      let ok = true;
      for (const o of b.items) {
        const g = o.geometry.clone();
        if (!g.index) {
          ok = false;
          break;
        }
        for (const name in g.attributes) {
          if (!KEEP_ATTRS.includes(name)) g.deleteAttribute(name);
        }
        if (!KEEP_ATTRS.every((n) => g.attributes[n])) {
          ok = false;
          break;
        }
        g.morphAttributes = {};
        g.clearGroups();
        _rel.copy(_inv).multiply(o.matrixWorld);
        g.applyMatrix4(_rel);
        geos.push(g);
      }
      if (!ok) {
        for (const g of geos) g.dispose();
        continue;
      }
      const merged = mergeGeometries2(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();
      merged.computeBoundingBox();
      const mesh = new THREE6.Mesh(merged, b.mat);
      mesh.castShadow = b.cast;
      mesh.receiveShadow = b.receive;
      mesh.matrixAutoUpdate = false;
      root.add(mesh);
      for (const o of b.items) doomed.push(o);
      saved += b.items.length - 1;
    }
    for (const o of doomed) o.parent.remove(o);
    return saved;
  }

  // cabin.js
  var THREE7 = GalleryEngine;
  var L = {
    W: 7.2,
    D: 5.6,
    wallH: 3.05,
    ridgeH: 4.85,
    base: 0.55
  };
  function mat(color, opts = {}) {
    return new THREE7.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02, ...opts });
  }
  function box(w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = null) {
    const m = new THREE7.Mesh(new THREE7.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function cyl(rTop, rBot, h, seg, material, x, y, z, rx, ry, rz, parent) {
    const m = new THREE7.Mesh(new THREE7.CylinderGeometry(rTop, rBot, h, seg), material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  function createCabin() {
    const group = new THREE7.Group();
    group.position.set(0, 0.4, -0.55);
    group.scale.setScalar(1.12);
    const rnd = mulberry32(4242);
    const woodLog = [4928804, 5520424, 4534304].map((c) => mat(c, { roughness: 0.92 }));
    const woodDark = mat(2760213, { roughness: 0.9 });
    const woodTrim = mat(3811868, { roughness: 0.85 });
    const woodLight = mat(7163699, { roughness: 0.8 });
    const roofMat = mat(4535593, { roughness: 0.82 });
    const roofEdge = mat(2234900, { roughness: 0.95 });
    const stoneMat = mat(4670526, { roughness: 0.98 });
    const stoneDark = mat(3486511, { roughness: 0.98 });
    const metalMat = new THREE7.MeshStandardMaterial({ color: 2237738, roughness: 0.45, metalness: 0.75 });
    const found = box(L.W + 0.5, 0.7, L.D + 0.5, stoneMat, 0, 0.2, 0, 0, 0, 0, group);
    found.receiveShadow = true;
    for (let i = 0; i < 26; i++) {
      const side = i % 4;
      const along = (rnd() - 0.5) * (side < 2 ? L.W + 0.4 : L.D + 0.4);
      const sx = side === 0 ? L.W / 2 + 0.26 : side === 1 ? -L.W / 2 - 0.26 : along;
      const sz = side === 2 ? L.D / 2 + 0.26 : side === 3 ? -L.D / 2 - 0.26 : along;
      const s = 0.18 + rnd() * 0.22;
      const st = box(0.12, s, s * 1.4, rnd() < 0.5 ? stoneMat : stoneDark, sx, 0.12 + rnd() * 0.5, sz, 0, rnd() * 3, 0, group);
      st.scale.set(1, 0.8 + rnd() * 0.5, 0.9 + rnd() * 0.5);
    }
    const logR = 0.135;
    const rows = 10;
    const y0 = 0.62;
    const step = (L.wallH - y0 + 0.18) / rows;
    const addLog = (len, x, y, z, horizontal) => {
      const m = cyl(
        logR,
        logR * 1.06,
        len,
        7,
        woodLog[rnd() * 3 | 0],
        x,
        y,
        z,
        horizontal ? 0 : Math.PI / 2,
        0,
        horizontal ? Math.PI / 2 : 0,
        group
      );
      m.scale.z = 1;
      return m;
    };
    const doorX = -0.72;
    const doorW = 1.02;
    const doorTop = 2.28;
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * step;
      if (y + logR < doorTop) {
        addLog(Math.abs(L.W / 2 - (doorX + doorW / 2)), (-L.W / 2 + (doorX + doorW / 2)) / 2, y, L.D / 2, true);
        addLog(Math.abs(L.W / 2 - (doorX - doorW / 2)), (doorX - doorW / 2 + L.W / 2) / 2, y, L.D / 2, true);
      } else {
        addLog(L.W + 0.36, 0, y, L.D / 2, true);
      }
      addLog(L.W + 0.36, 0, y, -L.D / 2, true);
      addLog(L.D + 0.3, -L.W / 2, y, 0, false);
      addLog(L.D + 0.3, L.W / 2, y, 0, false);
    }
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * step;
      const alt = r % 2 === 0;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const dir = alt ? "x" : "z";
          const len = 0.5;
          const cx = sx * (L.W / 2) + (alt ? sx * 0.12 : 0);
          const cz = sz * (L.D / 2) + (alt ? 0 : sz * 0.12);
          const m = cyl(
            logR * 0.98,
            logR,
            len,
            7,
            woodLog[(r + 1) % 3],
            cx,
            y,
            cz,
            alt ? 0 : Math.PI / 2,
            0,
            alt ? Math.PI / 2 : 0,
            group
          );
          m.castShadow = true;
        }
      }
    }
    const gableTop = (x) => L.ridgeH - Math.abs(x) * ((L.ridgeH - L.wallH) / (L.W / 2 + 0.05));
    for (const sz of [1, -1]) {
      for (let x = -L.W / 2 + 0.14; x < L.W / 2; x += 0.27) {
        const top = gableTop(x);
        const h = top - L.wallH;
        if (h <= 0.05) continue;
        box(
          0.245,
          h,
          0.16,
          woodLog[(x * 3 | 0) % 3 < 0 ? 0 : (x * 3 | 0) % 3],
          x,
          L.wallH + h / 2,
          sz * (L.D / 2 - 0.02),
          0,
          0,
          0,
          group
        );
      }
      const trimL = Math.hypot(L.W / 2 + 0.05, L.ridgeH - L.wallH);
      const ang = Math.atan2(L.ridgeH - L.wallH, L.W / 2 + 0.05);
      box(trimL, 0.13, 0.12, woodTrim, -L.W / 4, (L.wallH + L.ridgeH) / 2 + 0.03, sz * (L.D / 2 + 0.06), 0, 0, ang, group);
      box(trimL, 0.13, 0.12, woodTrim, L.W / 4, (L.wallH + L.ridgeH) / 2 + 0.03, sz * (L.D / 2 + 0.06), 0, 0, -ang, group);
    }
    const eaveX = L.W / 2 + 0.95;
    const rise = L.ridgeH - L.wallH + 0.05;
    const slope = Math.atan2(rise, eaveX);
    const slopeLen = Math.hypot(eaveX, rise);
    const roofLen = L.D + 1.6;
    const roofGroup = new THREE7.Group();
    group.add(roofGroup);
    for (const s of [-1, 1]) {
      const slab = box(
        slopeLen,
        0.16,
        roofLen,
        roofMat,
        s * eaveX / 2,
        L.ridgeH - rise / 2 + 0.05,
        0,
        0,
        0,
        -s * slope,
        roofGroup
      );
      slab.castShadow = true;
      slab.receiveShadow = true;
      const nB = 13;
      for (let i = 0; i < nB; i++) {
        const t = (i + 0.5) / nB;
        const bx = s * eaveX * t;
        const by = L.ridgeH - rise * t + 0.14;
        const bat = box(0.19, 0.07, roofLen - 0.1, roofEdge, bx, by, 0, 0, 0, -s * slope, roofGroup);
        bat.castShadow = false;
      }
      box(0.12, 0.34, roofLen, woodTrim, s * (eaveX - 0.02), L.wallH - 0.03, 0, 0, 0, 0, roofGroup);
      for (let i = 0; i < 7; i++) {
        const z = -roofLen / 2 + 0.6 + i * ((roofLen - 1.2) / 6);
        box(0.9, 0.1, 0.1, woodDark, s * (eaveX - 0.35), L.wallH - 0.2, z, 0, 0, -s * slope * 0.7, roofGroup);
      }
    }
    cyl(0.13, 0.13, roofLen + 0.2, 8, woodDark, 0, L.ridgeH + 0.12, 0, Math.PI / 2, 0, 0, roofGroup);
    for (let i = 0; i < 10; i++) {
      const s = rnd() < 0.5 ? -1 : 1;
      const t = 0.2 + rnd() * 0.7;
      const g = new THREE7.Mesh(new THREE7.SphereGeometry(0.24 + rnd() * 0.3, 6, 4), mat(2832932, { roughness: 1 }));
      g.scale.set(1.4, 0.32, 1.1);
      g.position.set(s * eaveX * t, L.ridgeH - rise * t + 0.17, (rnd() - 0.5) * roofLen * 0.85);
      g.rotation.y = rnd() * 6;
      g.castShadow = false;
      roofGroup.add(g);
    }
    const chX = 1.95, chZ = -1.15;
    const chim = new THREE7.Group();
    chim.position.set(chX, 0, chZ);
    group.add(chim);
    const chBase = 1.2;
    const chTop = 5.55;
    const chBody = box(0.78, chTop - chBase, 0.78, stoneMat, 0, (chTop + chBase) / 2, 0, 0, 0, 0, chim);
    for (let i = 0; i < 26; i++) {
      const y = chBase + 0.15 + rnd() * (chTop - chBase - 0.3);
      const sx = (rnd() - 0.5) * 0.8;
      const sz = rnd() < 0.5 ? 0.4 : -0.4;
      const s = 0.09 + rnd() * 0.09;
      const st = box(
        s * 1.5,
        s * 0.8,
        0.08,
        rnd() < 0.5 ? stoneDark : stoneMat,
        sx,
        y,
        sz + (rnd() - 0.5) * 0.04,
        0,
        0,
        0,
        chim
      );
      st.castShadow = false;
      const st2 = box(
        0.08,
        s * 0.8,
        s * 1.5,
        rnd() < 0.5 ? stoneDark : stoneMat,
        sx > 0 ? 0.4 : -0.4,
        y,
        (rnd() - 0.5) * 0.6,
        0,
        0,
        0,
        chim
      );
      st2.castShadow = false;
    }
    box(0.95, 0.12, 0.95, stoneDark, 0, chTop, 0, 0, 0, 0, chim);
    box(0.9, 0.16, 0.9, stoneMat, 0, chTop + 0.12, 0, 0, 0, 0, chim);
    cyl(0.15, 0.17, 0.3, 8, metalMat, 0.18, chTop + 0.32, 0.18, 0, 0, 0, chim);
    const glassMat = new THREE7.MeshStandardMaterial({
      color: 16760969,
      emissive: new THREE7.Color(16751949),
      emissiveIntensity: 0.78,
      roughness: 0.62,
      metalness: 0,
      transparent: true,
      opacity: 0.97
    });
    const windowGroups = [];
    function makeWindow(w, h, cx, cy, cz, ry, shutters = true, silhouette = false) {
      const g = new THREE7.Group();
      g.position.set(cx, cy, cz);
      g.rotation.y = ry;
      group.add(g);
      const pane = new THREE7.Mesh(new THREE7.PlaneGeometry(w - 0.1, h - 0.1), glassMat);
      pane.position.z = 0.02;
      g.add(pane);
      box(w + 0.14, 0.1, 0.12, woodTrim, 0, h / 2, 0.05, 0, 0, 0, g);
      box(w + 0.14, 0.1, 0.12, woodTrim, 0, -h / 2, 0.05, 0, 0, 0, g);
      box(0.1, h + 0.14, 0.12, woodTrim, -w / 2, 0, 0.05, 0, 0, 0, g);
      box(0.1, h + 0.14, 0.12, woodTrim, w / 2, 0, 0.05, 0, 0, 0, g);
      box(0.055, h, 0.07, woodTrim, 0, 0, 0.06, 0, 0, 0, g);
      box(w, 0.055, 0.07, woodTrim, 0, 0.02, 0.06, 0, 0, 0, g);
      box(w + 0.3, 0.09, 0.22, woodDark, 0, -h / 2 - 0.08, 0.09, 0, 0, 0, g);
      if (shutters) {
        for (const s of [-1, 1]) {
          box(w * 0.5, h + 0.1, 0.07, woodLog[1], s * (w * 0.78), 0, 0.1, 0, s * 0.55, 0, g);
        }
      }
      const glow = new THREE7.Mesh(
        new THREE7.PlaneGeometry(w * 2.6, h * 2.6),
        new THREE7.MeshBasicMaterial({
          map: glowTexture("rgba(255,196,120,0.95)", "rgba(255,140,60,0)"),
          transparent: true,
          opacity: 0.5,
          blending: THREE7.AdditiveBlending,
          depthWrite: false,
          side: THREE7.DoubleSide
        })
      );
      glow.position.z = 0.16;
      g.add(glow);
      if (silhouette) {
        const smat = new THREE7.MeshBasicMaterial({
          color: 1379591,
          transparent: true,
          opacity: 0.62,
          depthWrite: false
        });
        const add = (sw, sh, sx, sy, op) => {
          const m = new THREE7.Mesh(new THREE7.PlaneGeometry(sw, sh), op ? smat.clone() : smat);
          if (op) m.material.opacity = op;
          m.position.set(sx, sy, 0.024);
          g.add(m);
        };
        add(w * 0.2, h * 0.94, -w * 0.36, -0.01, 0.55);
        add(w * 0.92, h * 0.05, 0, h * 0.44, 0.4);
        add(w * 0.09, h * 0.3, w * 0.22, -h * 0.2, 0.5);
        add(w * 0.55, h * 0.045, w * 0.1, -h * 0.38, 0.45);
      }
      windowGroups.push({ g, pane, glow });
      return g;
    }
    makeWindow(1.02, 1.02, 1.72, 1.95, L.D / 2 + 0.06, 0, true, true);
    makeWindow(0.92, 0.92, -L.W / 2 - 0.06, 1.95, 0.62, -Math.PI / 2, true, true);
    makeWindow(0.92, 0.92, L.W / 2 + 0.06, 1.95, -0.55, Math.PI / 2, true, true);
    makeWindow(0.8, 0.8, 2.1, 2, -L.D / 2 - 0.06, Math.PI, false);
    const doorPivot = new THREE7.Group();
    doorPivot.position.set(doorX - doorW / 2, 0.58, L.D / 2 + 0.06);
    group.add(doorPivot);
    const doorMesh = new THREE7.Group();
    doorPivot.add(doorMesh);
    const dw = doorW - 0.04, dh = doorTop - 0.62;
    for (let i = 0; i < 4; i++) {
      box(dw / 4 - 0.012, dh, 0.07, woodLog[i % 2], dw / 4 * (i + 0.5), dh / 2, 0, 0, 0, 0, doorMesh);
    }
    box(dw - 0.02, 0.11, 0.09, woodDark, dw / 2, dh * 0.22, 0.02, 0, 0, 0, doorMesh);
    box(dw - 0.02, 0.11, 0.09, woodDark, dw / 2, dh * 0.78, 0.02, 0, 0, 0, doorMesh);
    box(0.1, dh - 0.1, 0.06, woodDark, dw / 2, dh / 2, -0.06, 0, 0, 0, doorMesh);
    const handle = cyl(0.035, 0.035, 0.12, 8, metalMat, dw - 0.16, dh * 0.5, 0.09, Math.PI / 2, 0, 0, doorMesh);
    handle.castShadow = false;
    box(0.12, dh + 0.16, 0.14, woodTrim, doorX - doorW / 2 - 0.03, (dh + 0.16) / 2 + 0.58, L.D / 2 + 0.02, 0, 0, 0, group);
    box(0.12, dh + 0.16, 0.14, woodTrim, doorX + doorW / 2 + 0.03, (dh + 0.16) / 2 + 0.58, L.D / 2 + 0.02, 0, 0, 0, group);
    box(doorW + 0.26, 0.14, 0.16, woodTrim, doorX, doorTop + 0.05, L.D / 2 + 0.02, 0, 0, 0, group);
    const roomMat = new THREE7.MeshStandardMaterial({
      color: 3810839,
      emissive: new THREE7.Color(16751173),
      emissiveIntensity: 0.55,
      roughness: 1,
      side: THREE7.BackSide
    });
    const room = new THREE7.Mesh(new THREE7.BoxGeometry(L.W - 0.5, 2.7, L.D - 0.5), roomMat);
    room.position.set(0, 1.55, 0);
    group.add(room);
    const lampBulb = new THREE7.Mesh(
      new THREE7.SphereGeometry(0.12, 10, 8),
      new THREE7.MeshBasicMaterial({ color: 16764818 })
    );
    lampBulb.position.set(0.4, 2.15, 0.4);
    group.add(lampBulb);
    const lampGlow = new THREE7.Sprite(new THREE7.SpriteMaterial({
      map: glowTexture("rgba(255,205,140,1)", "rgba(255,150,60,0)"),
      blending: THREE7.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.9
    }));
    lampGlow.scale.setScalar(2.4);
    lampGlow.position.copy(lampBulb.position);
    group.add(lampGlow);
    const porchZ0 = L.D / 2;
    const porchZ1 = L.D / 2 + 1.75;
    const deckW = 5.4;
    const deckY = 0.52;
    const deck = box(deckW, 0.16, porchZ1 - porchZ0, woodTrim, -0.2, deckY, (porchZ0 + porchZ1) / 2, 0, 0, 0, group);
    deck.receiveShadow = true;
    for (let i = 0; i < 9; i++) {
      const z = porchZ0 + 0.12 + i * ((porchZ1 - porchZ0 - 0.2) / 8);
      box(deckW, 0.05, 0.14, woodLog[i % 3], -0.2, deckY + 0.09, z, 0, 0, 0, group);
    }
    box(2.2, 0.16, 0.55, woodTrim, -0.7, 0.28, porchZ1 + 0.24, 0, 0, 0, group);
    box(2.4, 0.14, 0.4, woodDark, -0.7, 0.1, porchZ1 + 0.62, 0, 0, 0, group);
    for (const s of [-1, 1]) {
      const px = -0.2 + s * 2.35;
      cyl(0.09, 0.11, 2.35, 8, woodTrim, px, deckY + 1.18, porchZ1 - 0.16, 0, 0, 0, group);
      box(0.09, 0.09, 0.9, woodDark, px, deckY + 2.2, porchZ1 - 0.55, 0.5, 0, 0, group);
      box(0.07, 0.09, (porchZ1 - porchZ0) * 0.62, woodTrim, px, deckY + 0.95, porchZ0 + 0.55, 0, 0, 0, group);
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        box(0.05, 0.85, 0.05, woodTrim, px, deckY + 0.5, porchZ0 + 0.16 + t * 0.72, 0, 0, 0, group);
      }
    }
    const awning = box(5.3, 0.13, 2.05, roofMat, -0.2, 2.95, porchZ0 + 0.82, -0.16, 0, 0, group);
    awning.castShadow = true;
    box(5.3, 0.1, 0.16, woodDark, -0.2, 2.82, porchZ1 + 0.15, -0.16, 0, 0, group);
    for (let i = 0; i < 6; i++) {
      box(0.1, 0.09, 2, woodDark, -2.4 + i * 0.88, 3.06, porchZ0 + 0.82, -0.16, 0, 0, group);
    }
    const lanternG = new THREE7.Group();
    lanternG.position.set(1.9, 2.5, porchZ1 - 0.2);
    group.add(lanternG);
    cyl(0.012, 0.012, 0.35, 5, metalMat, 0, 0.28, 0, 0, 0, 0, lanternG);
    const lanternBody = box(0.26, 0.3, 0.26, new THREE7.MeshStandardMaterial({
      color: 16756838,
      emissive: new THREE7.Color(16754773),
      emissiveIntensity: 2.4,
      roughness: 0.4,
      transparent: true,
      opacity: 0.95
    }), 0, 0, 0, 0, 0, 0, lanternG);
    lanternBody.castShadow = false;
    box(0.32, 0.05, 0.32, metalMat, 0, 0.17, 0, 0, 0, 0, lanternG);
    box(0.32, 0.05, 0.32, metalMat, 0, -0.17, 0, 0, 0, 0, lanternG);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      box(0.025, 0.32, 0.025, metalMat, x * 0.13, 0, z * 0.13, 0, 0, 0, lanternG);
    }
    const lanternGlow = new THREE7.Sprite(new THREE7.SpriteMaterial({
      map: glowTexture("rgba(255,205,140,1)", "rgba(255,150,60,0)"),
      blending: THREE7.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.75
    }));
    lanternGlow.scale.setScalar(2);
    lanternG.add(lanternGlow);
    const pile = new THREE7.Group();
    pile.position.set(-3.15, 0.55, 2.05);
    pile.rotation.y = 0.25;
    group.add(pile);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - row; i++) {
        cyl(
          0.13,
          0.14,
          1 + rnd() * 0.2,
          6,
          woodLog[(row + i) % 3],
          -0.55 + i * 0.3 + row * 0.16,
          0.14 + row * 0.25,
          0,
          0,
          0,
          Math.PI / 2,
          pile
        );
      }
    }
    box(1.7, 0.08, 1.3, woodDark, 0, -0.09, 0, 0, 0, 0, pile);
    cyl(0.34, 0.4, 0.5, 12, woodLog[2], 3.2, 0.25, 3.3, 0, 0, 0, group);
    const axeHandle = cyl(0.035, 0.045, 0.75, 6, woodLight, 3.2, 0.62, 3.3, 0.3, 0, 0.2, group);
    box(0.18, 0.26, 0.05, metalMat, 3.14, 0.92, 3.42, 0.3, 0, 0.2, group);
    const barrel = cyl(0.34, 0.3, 0.85, 12, woodTrim, -2.6, 0.42, 3.6, 0, 0, 0, group);
    cyl(0.36, 0.36, 0.05, 12, metalMat, -2.6, 0.2, 3.6, 0, 0, 0, group);
    cyl(0.36, 0.36, 0.05, 12, metalMat, -2.6, 0.66, 3.6, 0, 0, 0, group);
    box(0.5, 0.4, 0.5, woodLog[1], 2.55, 0.2, 3.95, 0, 0.4, 0, group);
    box(0.4, 0.34, 0.4, woodLog[0], 2.9, 0.17, 4.3, 0, -0.2, 0, group);
    box(1.4, 0.22, 0.3, woodTrim, 1.72, 1.3, L.D / 2 + 0.2, 0, 0, 0, group);
    for (let i = 0; i < 9; i++) {
      const bx = 1.72 + (rnd() - 0.5) * 1.2;
      const bz = L.D / 2 + 0.2 + (rnd() - 0.5) * 0.16;
      const g = new THREE7.Mesh(
        new THREE7.SphereGeometry(0.06, 5, 4),
        mat([15251400, 15920608, 14207082][rnd() * 3 | 0], { roughness: 0.8 })
      );
      g.position.set(bx, 1.46 + rnd() * 0.08, bz);
      group.add(g);
    }
    for (let i = 0; i < 4; i++) {
      const st = box(
        0.9 - i * 0.08,
        0.12,
        0.55,
        stoneMat,
        -0.7 + Math.sin(i * 1.2) * 0.25,
        0.07,
        porchZ1 + 0.95 + i * 0.66,
        0,
        rnd() * 0.4,
        0,
        group
      );
      st.receiveShadow = true;
    }
    box(0.9, 0.4, 0.06, woodLight, 0.2, 2.72, L.D / 2 + 0.14, 0, 0, 0, group);
    box(0.06, 0.25, 0.06, metalMat, 0, 2.95, L.D / 2 + 0.14, 0, 0, 0, group);
    box(0.06, 0.25, 0.06, metalMat, 0.4, 2.95, L.D / 2 + 0.14, 0, 0, 0, group);
    const deckTop = deckY + 0.08;
    const chairMat = mat(5980976, { roughness: 0.86 });
    const rocker = new THREE7.Group();
    rocker.position.set(-2.42, deckTop, 3.58);
    rocker.rotation.y = 0.86;
    group.add(rocker);
    for (const sx of [-0.23, 0.23]) {
      const R = 1.5, span = 0.66, segs = 6;
      for (let i = 0; i < segs; i++) {
        const t = (i / (segs - 1) - 0.5) * 2;
        const a = t * (span / R);
        box(
          0.034,
          0.03,
          2 * span / segs + 0.014,
          chairMat,
          sx,
          R - R * Math.cos(a) + 0.015,
          R * Math.sin(a),
          a,
          0,
          0,
          rocker
        );
      }
    }
    const seatY = 0.455;
    for (const sx of [-0.2, 0.2]) {
      for (const sz of [-0.19, 0.19]) {
        box(0.038, seatY, 0.038, chairMat, sx, seatY / 2 + 0.11, sz, 0, 0, 0, rocker);
      }
    }
    box(0.5, 0.045, 0.46, chairMat, 0, seatY + 0.022, 0, 0, 0, 0, rocker);
    for (const sx of [-0.115, 0.115]) {
      box(0.155, 0.6, 0.028, chairMat, sx, seatY + 0.33, -0.215, -0.15, 0, 0, rocker);
    }
    box(0.5, 0.062, 0.036, chairMat, 0, seatY + 0.645, -0.235, -0.15, 0, 0, rocker);
    for (const sx of [-0.245, 0.245]) {
      box(0.034, 0.03, 0.42, chairMat, sx, seatY + 0.225, 0.01, 0, 0, 0, rocker);
      box(0.03, 0.235, 0.03, chairMat, sx, seatY + 0.113, 0.17, 0, 0, 0, rocker);
    }
    const cushion = box(0.42, 0.06, 0.38, mat(7162436, { roughness: 0.96 }), 0, seatY + 0.075, 0.012, 0, 0, 0, rocker);
    cushion.castShadow = false;
    mergeStatic(rocker, []);
    const tableY = deckTop + 0.3;
    const table = new THREE7.Group();
    table.position.set(1.35, 0, 3.62);
    group.add(table);
    cyl(0.3, 0.3, 0.035, 12, woodLight, 0, tableY, 0, 0, 0, 0, table);
    cyl(0.035, 0.045, tableY - deckTop, 7, woodTrim, 0, (tableY + deckTop) / 2, 0, 0, 0, 0, table);
    cyl(0.24, 0.24, 0.02, 12, woodDark, 0, deckTop + 0.02, 0, 0, 0, 0, table);
    const cupMat = mat(13221288, { roughness: 0.55 });
    const cupY = tableY + 0.018;
    cyl(0.048, 0.038, 0.062, 10, cupMat, 0.1, cupY + 0.031, 0.06, 0, 0, 0, table);
    cyl(0.075, 0.075, 0.012, 12, cupMat, 0.1, cupY + 6e-3, 0.06, 0, 0, 0, table);
    cyl(0.042, 0.048, 0.05, 10, cupMat, -0.09, cupY + 0.025, -0.05, 0, 0, 0, table);
    cyl(0.05, 0.05, 0.09, 9, mat(8022610, { roughness: 0.6 }), -0.02, cupY + 0.045, 0.13, 0, 0, 0, table);
    mergeStatic(table, []);
    const matMat = mat(6115385, { roughness: 1 });
    const doormat = box(0.62, 0.016, 0.36, matMat, doorX - 0.02, deckTop + 0.012, porchZ1 - 0.42, 0, 0.06, 0, group);
    doormat.castShadow = false;
    box(0.58, 6e-3, 0.32, mat(5063216, { roughness: 1 }), doorX - 0.02, deckTop + 0.023, porchZ1 - 0.42, 0, 0.06, 0, group);
    for (let i = 0; i < 2; i++) {
      const bx = doorX + 0.62 + i * 0.155;
      box(0.11, 0.2, 0.12, mat(3352863, { roughness: 0.98 }), bx, deckTop + 0.1, porchZ1 - 0.3, 0, 0.3 - i * 0.25, 0, group);
      box(0.11, 0.075, 0.24, mat(2760985, { roughness: 0.98 }), bx, deckTop + 0.04, porchZ1 - 0.36, 0, 0.3 - i * 0.25, 0, group);
    }
    for (let i = 0; i < 5; i++) {
      cyl(
        0.055,
        0.06,
        0.34 + rnd() * 0.12,
        6,
        woodLog[i % 3],
        2.55 + rnd() * 0.12,
        0.06 + (i > 2 ? 0.1 : 0),
        porchZ1 + 0.32 + i % 3 * 0.13,
        Math.PI / 2,
        rnd() * 0.5,
        0,
        group
      );
    }
    const LIGHT = {
      interior: 36,
      porch: 22,
      windowSpill: 10,
      doorPool: 15,
      halo: 23,
      yard: 34,
      // the two windows that are not on the facade. The moon sits 19° up, so its
      // light is stopped by the tree ring and the whole clearing lies in shadow —
      // which means a wall with no window of its own is literally unlit at night.
      // Walking the orbit used to swing from a warm hero shot to a black cut-out
      // in the space of one leg; these give every elevation something to read.
      backSpill: 13,
      sideSpill: 12,
      streamSpill: 15
    };
    const interiorLight = new THREE7.PointLight(16756848, LIGHT.interior, 30, 2);
    interiorLight.position.set(0.2, 2, 0.3);
    group.add(interiorLight);
    const porchLight = new THREE7.PointLight(16756848, LIGHT.porch, 24, 2);
    porchLight.position.set(1.9, 2.35, porchZ1 - 0.1);
    group.add(porchLight);
    const windowSpill = new THREE7.PointLight(16751957, LIGHT.windowSpill, 18, 2);
    windowSpill.position.set(1.72, 1.9, L.D / 2 + 0.9);
    group.add(windowSpill);
    const doorPool = new THREE7.PointLight(16754784, LIGHT.doorPool, 15, 2);
    doorPool.position.set(doorX, 0.75, porchZ1 + 0.7);
    group.add(doorPool);
    const backSpill = new THREE7.PointLight(16751957, LIGHT.backSpill, 13, 1.75);
    backSpill.position.set(2.1, 1.85, -L.D / 2 - 0.85);
    group.add(backSpill);
    const sideSpill = new THREE7.PointLight(16751957, LIGHT.sideSpill, 12, 1.75);
    sideSpill.position.set(-L.W / 2 - 0.85, 1.85, 0.62);
    group.add(sideSpill);
    const streamSpill = new THREE7.PointLight(16751957, LIGHT.streamSpill, 17, 1.7);
    streamSpill.position.set(L.W / 2 + 0.85, 1.9, -0.55);
    group.add(streamSpill);
    const warmHalo = new THREE7.PointLight(16748354, LIGHT.halo, 30, 2);
    warmHalo.position.set(0.4, 1.25, porchZ1 + 2.2);
    group.add(warmHalo);
    const yardGlow = new THREE7.PointLight(16753239, LIGHT.yard, 40, 1.5);
    yardGlow.position.set(0, 3.2, 7.5);
    group.add(yardGlow);
    const smokeCount = 70;
    const sg = new THREE7.BufferGeometry();
    const sp = new Float32Array(smokeCount * 3);
    const ss = new Float32Array(smokeCount);
    for (let i = 0; i < smokeCount; i++) {
      sp[i * 3] = (rnd() - 0.5) * 0.2;
      sp[i * 3 + 1] = 0;
      sp[i * 3 + 2] = (rnd() - 0.5) * 0.2;
      ss[i] = rnd();
    }
    sg.setAttribute("position", new THREE7.BufferAttribute(sp, 3));
    sg.setAttribute("aSeed", new THREE7.BufferAttribute(ss, 1));
    const smokeMat = new THREE7.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 0.5 },
        uColor: { value: new THREE7.Color(10466504) },
        uGL: { value: 0 }
      },
      vertexShader: (
        /* glsl */
        `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vFade;
      varying float vSeed;
      void main() {
        vSeed = aSeed;
        float life = fract(uTime * 0.055 + aSeed * 1.37);
        vec3 p = position;
        p.y += life * life * 6.5 + life * 2.2;
        p.x += sin(life * 5.0 + aSeed * 12.0) * 1.3 * life + life * life * 2.6;
        p.z += cos(life * 4.2 + aSeed * 9.0) * 1.0 * life + life * life * 0.9;
        p.x *= 1.0 + life * 2.4;
        p.z *= 1.0 + life * 2.4;
        vFade = smoothstep(0.0, 0.10, life) * (1.0 - life) * (1.0 - life);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (26.0 + life * 150.0) * uPixelRatio * (10.0 / max(-mv.z, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      varying float vSeed;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.06, d);
        a *= a;
        vec3 col = mix(uColor * 0.8, vec3(0.75, 0.82, 0.92), vSeed * 0.6);
        gl_FragColor = vec4(col, a * vFade * uOpacity);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE7.AdditiveBlending
    });
    const smoke = new THREE7.Points(sg, smokeMat);
    smoke.position.set(chX, chTop + 0.45, chZ);
    smoke.frustumCulled = false;
    group.add(smoke);
    const merged = /(^|[?&])nomerge\b/.test(location.search) ? 0 : mergeStatic(group, [doorPivot, rocker]);
    if (merged > 0) console.info("[cabin] merged " + merged + " static meshes");
    const state = {
      doorOpen: false,
      lightsOn: true,
      lightDim: 1,
      // modes with real daylight turn the night lamps down
      doorAngle: 0,
      doorTarget: 0,
      lightLevel: 1,
      lightTarget: 1,
      time: 0
    };
    const setLights = (on) => {
      state.lightsOn = on;
      state.lightTarget = on ? 1 : 0;
    };
    const toggleDoor = () => {
      state.doorOpen = !state.doorOpen;
      state.doorTarget = state.doorOpen ? -2 : 0;
    };
    const firefliesWarm = [];
    const setDim = (k) => {
      state.lightDim = k;
    };
    function update(dt, t) {
      const dim = state.lightDim;
      state.time = t;
      state.doorAngle = lerp(state.doorAngle, state.doorTarget, 1 - Math.exp(-4.5 * dt));
      doorPivot.rotation.y = state.doorAngle;
      state.lightLevel = lerp(state.lightLevel, state.lightTarget, 1 - Math.exp(-3.2 * dt));
      const flicker = 0.94 + 0.06 * Math.sin(t * 8.3) * Math.sin(t * 3.1 + 1.2);
      const lvl = state.lightLevel * flicker;
      interiorLight.intensity = LIGHT.interior * lvl * dim;
      porchLight.intensity = LIGHT.porch * lvl * dim;
      windowSpill.intensity = LIGHT.windowSpill * lvl * dim;
      warmHalo.intensity = LIGHT.halo * lvl * dim;
      yardGlow.intensity = LIGHT.yard * lvl * dim;
      glassMat.emissiveIntensity = 0.78 * Math.max(lvl, 0.06) * (0.34 + 0.66 * dim);
      glassMat.opacity = 0.96;
      roomMat.emissiveIntensity = 0.6 * lvl + 0.02;
      lanternBody.material.emissiveIntensity = 2.8 * Math.max(lvl, 0.05);
      lampGlow.material.opacity = 0.72 * lvl * (0.35 + 0.65 * dim);
      lanternGlow.material.opacity = 0.75 * lvl;
      for (const w of windowGroups) {
        w.glow.material.opacity = 0.24 * lvl;
      }
      rocker.rotation.x = 0.021 * Math.sin(t * 1.42) * (0.55 + 0.45 * Math.sin(t * 0.29));
      doorPool.intensity = LIGHT.doorPool * lvl * dim;
      backSpill.intensity = LIGHT.backSpill * lvl * dim;
      sideSpill.intensity = LIGHT.sideSpill * lvl * dim;
      streamSpill.intensity = LIGHT.streamSpill * lvl * dim;
      smokeMat.uniforms.uTime.value = t;
    }
    return {
      group,
      update,
      setLights,
      setDim,
      toggleDoor,
      doorPivot,
      porchLight,
      streamSpill,
      state,
      get lightsOn() {
        return state.lightsOn;
      },
      chimneyTop: new THREE7.Vector3(chX, chTop + 0.5, chZ),
      smokeMat
    };
  }

  // water.js
  var THREE8 = GalleryEngine;
  var MAX_RIPPLES = 8;
  var vert2 = (
    /* glsl */
    `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
  );
  var frag2 = (
    /* glsl */
    `
precision highp float;
varying vec2 vUv;
varying vec3 vWorld;

uniform float uTime;
uniform vec3  uDeep;
uniform vec3  uShallow;
uniform vec3  uSky;
uniform vec3  uMoonDir;
uniform vec3  uMoonColor;
uniform vec3  uFogColor;
uniform float uFogDensity;
uniform float uStar;
uniform float uChop;
uniform float uRain;
uniform vec4  uRipples[${MAX_RIPPLES}];
uniform vec3  uLampPos;
uniform vec3  uLampColor;
uniform float uLampOn;

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// smooth value noise — the moon glitter can get away with a hard hash because
// its cone is a few degrees wide, but the lamp reflection is a broad one, and
// a hard cell mask over a broad term turns the whole stream into floor tiles
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

// layered ripples: long swells + short chop that shatters the
// moon reflection into many small glints instead of one sheet
float wave(vec2 p, float t) {
  float a = sin(p.x * 0.72 + t * 0.62 + sin(p.y * 0.50 + t * 0.38) * 1.30) * 0.52;
  float b = sin(p.y * 1.42 - t * 0.92 + p.x * 0.26) * 0.30;
  float c = sin((p.x + p.y) * 2.60 + t * 1.70) * 0.11;
  float d = sin(p.x * 4.10 - p.y * 2.75 + t * 2.40) * 0.050;
  float f = sin(p.x * 7.30 + p.y * 5.10 + t * 3.10) * 0.022;
  return (a + b + c + d + f) * 0.062 * (1.0 + uChop * 1.25);
}

void main() {
  vec2 p = vWorld.xz;
  float t = uTime;

  // --- surface normal -------------------------------------------
  float e = 0.085;
  float h0 = wave(p, t);
  float hx = wave(p + vec2(e, 0.0), t);
  float hz = wave(p + vec2(0.0, e), t);
  vec3 n = normalize(vec3((h0 - hx) / e, 1.0, (h0 - hz) / e));

  // --- interactive ripples --------------------------------------
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 r = uRipples[i];
    if (r.w <= 0.001) continue;
    float age = t - r.z;
    if (age < 0.0 || age > 7.0) continue;
    float d = length(p - r.xy);
    float radius = age * 2.35;
    float ring = exp(-pow((d - radius) / 0.62, 2.0)) * exp(-age * 0.62);
    float phase = (d - radius) * 6.5;
    vec2 dir = (d > 0.0001) ? (p - r.xy) / d : vec2(0.0);
    n.xz += dir * cos(phase) * ring * r.w * 0.42;
  }

  // --- rain dimples ---------------------------------------------
  if (uRain > 0.01) {
    vec2 cell = floor(p * 2.4);
    float rnd = hash21(cell);
    if (rnd > 0.82) {
      vec2 c = vec2(hash21(cell + 3.1), hash21(cell + 7.7)) * 0.6 + 0.2;
      float d = length(fract(p * 2.4) - c);
      float ph = fract(t * 1.4 + rnd * 6.0);
      float rr = ph * 0.42;
      float ring = exp(-pow((d - rr) / 0.06, 2.0)) * (1.0 - ph) * uRain;
      n.xz += normalize(fract(p * 2.4) - c + 0.001) * ring * 0.45;
    }
  }

  n = normalize(n);

  vec3 V = normalize(cameraPosition - vWorld);
  float ndv = clamp(dot(n, V), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 4.0);

  // how close to the middle of the ribbon we are (deep vs shallow)
  float edge = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.68, vUv.y);

  // --- base body colour: almost black water ----------------------
  vec3 base = mix(uDeep, uShallow, 0.16 + 0.52 * edge);
  // a restrained sky tint only where the surface grazes the eye
  vec3 col = mix(base, uSky, clamp(fres * 0.40, 0.0, 0.26));

  // --- moon glitter path ----------------------------------------
  vec3 R = reflect(-V, n);
  float rdot = max(dot(R, uMoonDir), 0.0);

  // tight cone => a narrow path of light, not a glowing plane
  float glitter = pow(rdot, 300.0) * 1.55;
  // break the path into individual sparkles — smooth noise, never a cell hash:
  // a hard floor(p*k) value is constant across its whole 0.28 m cell, so at a
  // grazing angle every lit cell becomes a visible axis-aligned tile
  float gm = vnoise(p * 4.6 + vec2(t * 0.85, -t * 0.52));
  glitter *= 0.18 + 0.82 * smoothstep(0.46, 0.86, gm);
  // a whisper of broad sheen keeps the water readable
  float sheen = pow(rdot, 16.0) * 0.045;

  col += uMoonColor * (glitter + sheen);

  // --- the lamp in the water ------------------------------------
  // The cabin's warm window light is the only warm thing for a hundred metres,
  // and the stream runs past it: the reflection belongs in the water, not
  // painted on as a streak. This is the same mirror term as the moon's glitter,
  // just with a much wider cone (a window is a 1 m square of radiance, not a
  // star), broken up by the same cell noise so it reads as a broken path rather
  // than a spotlight.
  if (uLampOn > 0.001) {
    vec3 L = normalize(uLampPos - vWorld);
    float ld = max(dot(R, L), 0.0);
    float glint = pow(ld, 30.0) * 0.95 + pow(ld, 9.0) * 0.045;
    float broken = 0.34 + 0.66 * vnoise(p * 1.35 + vec2(t * 0.21, -t * 0.13));
    col += uLampColor * glint * broken * uLampOn;
  }

  // --- starlight shimmer on the surface -------------------------
  // this used to be pow(hash21(floor(p * 1.7) + …), 56.0): one value per
  // 0.6 m axis-aligned cell, so the surviving bright cells rendered as a grid
  // of white squares across the stream. Two smooth noises — a fine one for the
  // sparkle, a slow one to keep it patchy — read as shimmer instead of tiles.
  float sN = vnoise(p * 9.0 + vec2(t * 0.55, -t * 0.34));
  float sKeep = smoothstep(0.55, 0.96, vnoise(p * 1.15 - vec2(t * 0.06, t * 0.04)));
  float sp = pow(sN, 9.0) * sKeep;
  col += vec3(0.62, 0.76, 1.0) * sp * uStar * (0.18 + fres) * 0.55;

  // --- shoreline: darker, wet rock, no foam ---------------------
  float shore = 1.0 - smoothstep(0.0, 0.17, min(vUv.y, 1.0 - vUv.y));
  col = mix(col, uDeep * 0.55, shore * 0.62);

  float alpha = 0.74 + 0.20 * fres;
  alpha *= smoothstep(0.0, 0.09, min(vUv.y, 1.0 - vUv.y));

  // --- fog ------------------------------------------------------
  float dist = length(cameraPosition - vWorld);
  float f = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
  col = mix(col, uFogColor, f);
  alpha = mix(alpha, 0.92, f);

  gl_FragColor = vec4(max(col, vec3(0.0)), clamp(alpha, 0.0, 1.0));
}
`
  );
  function createWater(shared2) {
    const N = 260;
    const ACROSS = 8;
    const pts = streamCurve.getSpacedPoints(N);
    const positions = [], uvs = [], indices = [];
    const up = new THREE8.Vector3(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const p = pts[i];
      const pNext = pts[Math.min(i + 1, N)];
      const pPrev = pts[Math.max(i - 1, 0)];
      const dir = new THREE8.Vector3(pNext.x - pPrev.x, 0, pNext.z - pPrev.z).normalize();
      const side = new THREE8.Vector3().crossVectors(up, dir).normalize();
      const t = i / N;
      const w = 3.9 + Math.sin(t * 11) * 0.55 + Math.sin(t * 4.3 + 1.2) * 0.8;
      for (let j = 0; j <= ACROSS; j++) {
        const u = j / ACROSS;
        const bulge = Math.sin(u * Math.PI) * 0.035;
        positions.push(
          p.x + side.x * (u - 0.5) * 2 * w,
          WATER_Y + bulge,
          p.z + side.z * (u - 0.5) * 2 * w
        );
        uvs.push(t, u);
      }
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < ACROSS; j++) {
        const a = i * (ACROSS + 1) + j;
        const b = a + 1, c = a + (ACROSS + 1), d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE8.BufferGeometry();
    geo.setAttribute("position", new THREE8.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE8.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const ripples = [];
    for (let i = 0; i < MAX_RIPPLES; i++) ripples.push(new THREE8.Vector4(0, 0, -999, 0));
    const uniforms = {
      uTime: shared2.uTime,
      uDeep: { value: new THREE8.Color(662050) },
      uShallow: { value: new THREE8.Color(1323064) },
      uSky: { value: new THREE8.Color(2771558) },
      uMoonDir: { value: new THREE8.Vector3().copy(shared2.moonDir) },
      uMoonColor: { value: new THREE8.Color(13624063) },
      uLampPos: { value: new THREE8.Vector3(0, 2.6, 4.2) },
      uLampColor: { value: new THREE8.Color(16754784) },
      uLampOn: { value: 1 },
      uFogColor: { value: new THREE8.Color(1781060) },
      uFogDensity: { value: 21e-4 },
      uStar: { value: 1 },
      uChop: { value: 1 },
      uRain: { value: 0 },
      uRipples: { value: ripples }
    };
    const mat2 = new THREE8.ShaderMaterial({
      vertexShader: vert2,
      fragmentShader: frag2,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE8.DoubleSide
    });
    const mesh = new THREE8.Mesh(geo, mat2);
    mesh.renderOrder = 2;
    mesh.name = "stream";
    mesh.userData.uniforms = uniforms;
    let ri = 0;
    mesh.userData.addRipple = (x, z, strength = 1) => {
      const r = ripples[ri % MAX_RIPPLES];
      r.set(x, z, shared2.uTime.value, strength);
      ri++;
    };
    return mesh;
  }

  // life.js
  var THREE9 = GalleryEngine;
  function createFireflies(shared2) {
    const rnd = mulberry32(9091);
    const COUNT = 520;
    const base = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    const size2 = new Float32Array(COUNT);
    let n = 0, guard = 0;
    while (n < COUNT && guard++ < COUNT * 40) {
      const a = rnd() * Math.PI * 2;
      const r = 3 + Math.pow(rnd(), 0.75) * 55;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.08 + 4;
      if (pathDist(x, z) < 0.7) continue;
      const y = heightAt(x, z);
      if (y < -0.4) continue;
      base[n * 3] = x;
      base[n * 3 + 1] = y + 0.4 + rnd() * 2.4;
      base[n * 3 + 2] = z;
      seed[n] = rnd();
      size2[n] = 1.6 + rnd() * 3.2;
      n++;
    }
    const geo = new THREE9.BufferGeometry();
    geo.setAttribute("position", new THREE9.BufferAttribute(new Float32Array(COUNT * 3), 3));
    geo.setAttribute("aBase", new THREE9.BufferAttribute(base, 3));
    geo.setAttribute("aSeed", new THREE9.BufferAttribute(seed, 1));
    geo.setAttribute("aSize", new THREE9.BufferAttribute(size2, 1));
    const mat2 = new THREE9.ShaderMaterial({
      uniforms: {
        uTime: shared2.uTime,
        uPixelRatio: shared2.uPixelRatio,
        uOpacity: { value: 1 },
        uColor: { value: new THREE9.Color(16769440) }
      },
      vertexShader: (
        /* glsl */
        `
      attribute vec3 aBase;
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uOpacity;
      varying float vFlicker;
      varying float vSeed;
      void main() {
        vec3 p = aBase;
        float s = aSeed * 6.2831;
        p.x += sin(uTime * 0.31 + s * 2.0) * 2.4 + sin(uTime * 0.12 + s) * 3.4;
        p.y += sin(uTime * 0.44 + s * 3.0) * 0.75 + sin(uTime * 0.17 + s * 5.0) * 0.5;
        p.z += cos(uTime * 0.27 + s * 1.7) * 2.4 + cos(uTime * 0.1 + s * 2.3) * 3.0;
        vFlicker = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.4 + aSeed * 1.2) + s * 4.0), 2.0);
        vFlicker *= uOpacity;
        vSeed = aSeed;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (26.0 / max(-mv.z, 1.0));
        gl_Position = projectionMatrix * mv;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      uniform vec3 uColor;
      varying float vFlicker;
      varying float vSeed;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float core = smoothstep(0.5, 0.0, d);
        core = pow(core, 2.2);
        vec3 col = mix(uColor, vec3(0.75, 1.0, 0.72), vSeed * 0.55);
        gl_FragColor = vec4(col * 2.2, core * vFlicker);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE9.AdditiveBlending
    });
    const pts = new THREE9.Points(geo, mat2);
    pts.frustumCulled = false;
    pts.name = "fireflies";
    return { points: pts, material: mat2 };
  }
  function createDust(shared2) {
    const rnd = mulberry32(5150);
    const COUNT = 1500;
    const base = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    const size2 = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 2 + Math.pow(rnd(), 0.6) * 44;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.05 + 3;
      base[i * 3] = x;
      base[i * 3 + 1] = heightAt(x, z) + 0.2 + Math.pow(rnd(), 1.5) * 7.5;
      base[i * 3 + 2] = z;
      seed[i] = rnd();
      size2[i] = rnd() < 0.17 ? 3.2 + rnd() * 4.5 : 0.5 + rnd() * 1.4;
    }
    const geo = new THREE9.BufferGeometry();
    geo.setAttribute("position", new THREE9.BufferAttribute(new Float32Array(COUNT * 3), 3));
    geo.setAttribute("aBase", new THREE9.BufferAttribute(base, 3));
    geo.setAttribute("aSeed", new THREE9.BufferAttribute(seed, 1));
    geo.setAttribute("aSize", new THREE9.BufferAttribute(size2, 1));
    const mat2 = new THREE9.ShaderMaterial({
      uniforms: {
        uTime: shared2.uTime,
        uPixelRatio: shared2.uPixelRatio,
        uOpacity: { value: 0.5 },
        uColor: { value: new THREE9.Color(14214911) }
      },
      vertexShader: (
        /* glsl */
        `
      attribute vec3 aBase;
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uOpacity;
      varying float vA;
      void main() {
        vec3 p = aBase;
        float s = aSeed * 6.2831;
        p.y += sin(uTime * 0.13 + s * 2.0) * 0.9 + sin(uTime * 0.37 + s) * 0.22;
        p.x += sin(uTime * 0.09 + s * 3.0) * 1.4;
        p.z += cos(uTime * 0.11 + s * 2.2) * 1.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (20.0 / max(-mv.z, 1.0));
        vA = uOpacity * (0.3 + 0.7 * (0.5 + 0.5 * sin(uTime * 0.9 + s * 5.0)));
        gl_Position = projectionMatrix * mv;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      uniform vec3 uColor;
      varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.0, length(c));
        gl_FragColor = vec4(uColor, a * a * vA);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE9.AdditiveBlending
    });
    const pts = new THREE9.Points(geo, mat2);
    pts.frustumCulled = false;
    return { points: pts, material: mat2 };
  }
  function createDeer(scale = 1, buck = false) {
    const g = new THREE9.Group();
    const bodyMat = new THREE9.MeshStandardMaterial({ color: 5917244, roughness: 0.94 });
    const darkMat = new THREE9.MeshStandardMaterial({ color: 3813416, roughness: 0.94 });
    const body = new THREE9.Mesh(new THREE9.SphereGeometry(1, 12, 9), bodyMat);
    body.scale.set(0.62, 0.52, 1.05);
    body.position.y = 1.12;
    g.add(body);
    const rump = new THREE9.Mesh(new THREE9.SphereGeometry(1, 10, 8), bodyMat);
    rump.scale.set(0.56, 0.5, 0.5);
    rump.position.set(0, 1.1, -0.62);
    g.add(rump);
    const neck = new THREE9.Mesh(new THREE9.CylinderGeometry(0.14, 0.22, 0.95, 8), bodyMat);
    neck.position.set(0, 1.55, 0.58);
    neck.rotation.x = 0.5;
    g.add(neck);
    const head = new THREE9.Mesh(new THREE9.SphereGeometry(0.22, 9, 7), bodyMat);
    head.scale.set(0.75, 0.85, 1.5);
    head.position.set(0, 1.93, 0.98);
    g.add(head);
    for (const s of [-1, 1]) {
      const ear = new THREE9.Mesh(new THREE9.ConeGeometry(0.09, 0.26, 5), darkMat);
      ear.position.set(s * 0.16, 2.06, 0.9);
      ear.rotation.set(-0.2, 0, s * 0.5);
      g.add(ear);
    }
    if (buck) {
      for (const s of [-1, 1]) {
        const a1 = new THREE9.Mesh(new THREE9.CylinderGeometry(0.02, 0.03, 0.42, 4), darkMat);
        a1.position.set(s * 0.1, 2.15, 0.9);
        a1.rotation.set(-0.35, 0, s * 0.3);
        g.add(a1);
        const a2 = new THREE9.Mesh(new THREE9.CylinderGeometry(0.015, 0.022, 0.26, 4), darkMat);
        a2.position.set(s * 0.19, 2.3, 0.83);
        a2.rotation.set(-0.1, 0, s * 0.9);
        g.add(a2);
        const a3 = new THREE9.Mesh(new THREE9.CylinderGeometry(0.012, 0.02, 0.2, 4), darkMat);
        a3.position.set(s * 0.13, 2.33, 0.98);
        a3.rotation.set(0.7, 0, s * 0.2);
        g.add(a3);
      }
    }
    const legs = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pivot = new THREE9.Group();
        pivot.position.set(sx * 0.28, 0.85, sz * 0.62);
        const leg = new THREE9.Mesh(new THREE9.CylinderGeometry(0.055, 0.045, 0.9, 5), bodyMat);
        leg.position.y = -0.45;
        pivot.add(leg);
        const hoof = new THREE9.Mesh(new THREE9.CylinderGeometry(0.05, 0.06, 0.1, 5), darkMat);
        hoof.position.y = -0.9;
        pivot.add(hoof);
        g.add(pivot);
        legs.push(pivot);
      }
    }
    const tail = new THREE9.Mesh(new THREE9.ConeGeometry(0.08, 0.24, 5), bodyMat);
    tail.position.set(0, 1.28, -0.95);
    tail.rotation.x = -1.1;
    g.add(tail);
    g.scale.setScalar(scale);
    g.userData.legs = legs;
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return g;
  }
  function createDeerHerd() {
    const group = new THREE9.Group();
    const deer2 = [];
    const cfg = [
      { x: MEADOW.x + 8, z: MEADOW.z + 6, s: 1, buck: true, speed: 0.16, radius: 7, phase: 0 },
      { x: MEADOW.x - 4, z: MEADOW.z - 3, s: 0.72, buck: false, speed: 0.12, radius: 5, phase: 2.2 }
    ];
    cfg.forEach((c) => {
      const d = createDeer(c.s, c.buck);
      d.userData = { ...d.userData, ...c, baseX: c.x, baseZ: c.z, angle: c.phase, moving: 1 };
      group.add(d);
      deer2.push(d);
    });
    let t = 0;
    return {
      group,
      update(dt, time, activity = 1) {
        t += dt;
        deer2.forEach((d, i) => {
          const u = d.userData;
          const spd = u.speed * activity;
          u.angle += dt * spd * 0.35;
          const px = u.baseX + Math.cos(u.angle + u.phase) * u.radius;
          const pz = u.baseZ + Math.sin(u.angle * 0.8 + u.phase) * u.radius * 0.7;
          const bob = Math.sin(t * 3.2 * (0.4 + activity)) * 0.02;
          d.position.set(px, heightAt(px, pz) + bob, pz);
          const dir = Math.atan2(
            Math.cos(u.angle + u.phase + 0.1) - Math.cos(u.angle + u.phase),
            Math.sin(u.angle * 0.8 + u.phase + 0.08) - Math.sin(u.angle * 0.8 + u.phase)
          );
          d.rotation.y = -dir + Math.PI / 2;
          const swing = Math.sin(t * 3.4 + i * 1.7) * 0.42 * activity;
          d.userData.legs.forEach((leg, k) => {
            leg.rotation.x = swing * (k === 0 || k === 3 ? 1 : -1) * (k < 2 ? 1 : 0.8);
          });
          d.rotation.z = Math.sin(t * 0.4 + i) * 0.01;
        });
      }
    };
  }
  function createBirds() {
    const group = new THREE9.Group();
    const birds2 = [];
    const mat2 = new THREE9.MeshBasicMaterial({ color: 1316895, side: THREE9.DoubleSide, fog: true });
    for (let i = 0; i < 5; i++) {
      const b = new THREE9.Group();
      const wingGeo = new THREE9.BufferGeometry();
      wingGeo.setAttribute("position", new THREE9.Float32BufferAttribute([
        0,
        0,
        0,
        1.1,
        0,
        -0.35,
        0.2,
        0,
        0.55
      ], 3));
      wingGeo.computeVertexNormals();
      const wL = new THREE9.Mesh(wingGeo, mat2);
      const wR = new THREE9.Mesh(wingGeo, mat2);
      wR.scale.x = -1;
      b.add(wL, wR);
      const anchor = new THREE9.Group();
      const pivot = new THREE9.Group();
      pivot.add(b);
      anchor.add(pivot);
      group.add(anchor);
      birds2.push({
        anchor,
        pivot,
        b,
        wL,
        wR,
        radius: 70 + i * 14,
        height: 42 + i * 6,
        speed: 0.035 + i * 6e-3,
        phase: i * 1.7,
        flap: 3 + i * 0.4,
        scale: 0.9 + i * 0.18,
        visible: true
      });
    }
    let t = 0;
    return {
      group,
      update(dt, time, activity = 1) {
        t += dt;
        birds2.forEach((bd, i) => {
          const a = time * bd.speed + bd.phase;
          const x = Math.cos(a) * bd.radius;
          const z = Math.sin(a) * bd.radius * 0.8 - 40;
          const y = bd.height + Math.sin(time * 0.3 + bd.phase) * 3.5;
          bd.anchor.position.set(x, y, z);
          bd.pivot.rotation.y = -a + Math.PI / 2 + 0.4;
          bd.b.scale.setScalar(bd.scale);
          const f = Math.sin(time * bd.flap + bd.phase * 3) * 0.85;
          bd.wL.rotation.z = f;
          bd.wR.rotation.z = -f;
          const vis = activity > 0.15;
          bd.anchor.visible = vis;
        });
      }
    };
  }
  function createRain() {
    const COUNT = 4200;
    const H = 46;
    const rnd = mulberry32(6161);
    const pos = new Float32Array(COUNT * 2 * 3);
    const speed = new Float32Array(COUNT * 2);
    const off = new Float32Array(COUNT * 2);
    const len = 0.55;
    for (let i = 0; i < COUNT; i++) {
      const x = (rnd() - 0.5) * 90;
      const z = (rnd() - 0.5) * 90;
      const y = rnd() * H;
      const sp = 28 + rnd() * 22;
      for (let k = 0; k < 2; k++) {
        pos[(i * 2 + k) * 3] = x;
        pos[(i * 2 + k) * 3 + 1] = y;
        pos[(i * 2 + k) * 3 + 2] = z;
        speed[i * 2 + k] = sp;
        off[i * 2 + k] = k === 0 ? 0 : len;
      }
    }
    const geo = new THREE9.BufferGeometry();
    geo.setAttribute("position", new THREE9.BufferAttribute(pos, 3));
    geo.setAttribute("aSpeed", new THREE9.BufferAttribute(speed, 1));
    geo.setAttribute("aOff", new THREE9.BufferAttribute(off, 1));
    const mat2 = new THREE9.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uHeight: { value: H },
        uOpacity: { value: 0 },
        uColor: { value: new THREE9.Color(11060448) }
      },
      vertexShader: (
        /* glsl */
        `
      attribute float aSpeed;
      attribute float aOff;
      uniform float uTime;
      uniform float uHeight;
      varying float vA;
      void main() {
        vec3 p = position;
        float y = mod(p.y - uTime * aSpeed, uHeight);
        p.y = y + aOff;
        p.x += (uHeight - y) * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = smoothstep(0.0, 3.0, y) * smoothstep(uHeight, uHeight - 8.0, y);
        gl_Position = projectionMatrix * mv;
      }
    `
      ),
      fragmentShader: (
        /* glsl */
        `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vA;
      void main() {
        gl_FragColor = vec4(uColor, vA * uOpacity);
      }
    `
      ),
      transparent: true,
      depthWrite: false,
      blending: THREE9.AdditiveBlending
    });
    const lines = new THREE9.LineSegments(geo, mat2);
    lines.frustumCulled = false;
    lines.name = "rain";
    return { mesh: lines, material: mat2 };
  }

  // atmosphere.js
  var THREE10 = GalleryEngine;
  var MODES = {
    night: {
      label: "月夜",
      skyTop: 263949,
      skyMid: 595493,
      skyHorizon: 1584712,
      skyHaze: 2573663,
      fogColor: 1517884,
      fogDensity: 31e-4,
      moonColor: 12178175,
      moonIntensity: 2.75,
      moonGlow: 1,
      star: 1.15,
      milky: 0.85,
      cloud: 0.2,
      sunGlow: 0,
      sunColor: 16765088,
      sunIntensity: 0,
      hemiSky: 3164776,
      hemiGround: 1251856,
      hemiIntensity: 0.42,
      ambColor: 1713984,
      ambIntensity: 0.1,
      lightDir: [-0.24, 0.345, -1],
      rimColor: 8825816,
      rimIntensity: 0.62,
      fireflies: 0.85,
      dust: 0.5,
      rain: 0,
      chop: 1,
      bloom: 0.62,
      exposure: 1,
      waterDeep: 661536,
      waterShallow: 1454650,
      waterSky: 1913161,
      albedo: 1,
      lamp: 1,
      mist: 1.32,
      glowPlants: 1,
      fastCloud: 1,
      deerActivity: 0.5,
      birds: 0.4
    },
    starry: {
      label: "星空",
      // No moon at all. If the moon stayed, this mode was just the moonlit one
      // with the fog turned down — same composition, same shafts, same picture.
      // Killing the disc is what turns it into a different night: the sky floods
      // with stars, the mist sinks to nothing, and the cabin becomes the only
      // warm thing for a very long way in every direction.
      skyTop: 66055,
      skyMid: 264986,
      skyHorizon: 530990,
      skyHaze: 1192016,
      fogColor: 595493,
      fogDensity: 105e-5,
      moonColor: 12111349,
      moonIntensity: 0.85,
      moonGlow: 0,
      star: 2.6,
      milky: 2.6,
      cloud: 0,
      sunGlow: 0,
      sunColor: 16765088,
      sunIntensity: 0,
      hemiSky: 2242394,
      hemiGround: 527370,
      hemiIntensity: 0.62,
      ambColor: 1582661,
      ambIntensity: 0.3,
      lightDir: [-0.24, 0.44, -1],
      rimColor: 9681130,
      rimIntensity: 0.8,
      fireflies: 1.45,
      dust: 0.3,
      rain: 0,
      chop: 0.8,
      bloom: 0.95,
      exposure: 1.05,
      waterDeep: 398112,
      waterShallow: 993843,
      waterSky: 1452094,
      albedo: 1,
      lamp: 1,
      mist: 0.16,
      glowPlants: 1.15,
      fastCloud: 1,
      deerActivity: 0.5,
      birds: 0.3
    },
    rain: {
      label: "雨夜",
      skyTop: 395792,
      skyMid: 791838,
      skyHorizon: 1582126,
      skyHaze: 2767688,
      fogColor: 1779761,
      fogDensity: 52e-4,
      moonColor: 9348800,
      moonIntensity: 0.55,
      moonGlow: 0.22,
      star: 0.05,
      milky: 0.05,
      cloud: 1,
      sunGlow: 0,
      sunColor: 16765088,
      sunIntensity: 0,
      hemiSky: 2241086,
      hemiGround: 658700,
      hemiIntensity: 0.42,
      ambColor: 1713969,
      ambIntensity: 0.2,
      lightDir: [-0.24, 0.345, -1],
      rimColor: 7440797,
      rimIntensity: 0.34,
      fireflies: 0,
      dust: 0.12,
      rain: 1,
      chop: 2.3,
      bloom: 0.8,
      exposure: 1.05,
      waterDeep: 659992,
      waterShallow: 1319466,
      waterSky: 1714742,
      albedo: 1,
      lamp: 0.9,
      mist: 1.5,
      glowPlants: 0.7,
      fastCloud: 1,
      deerActivity: 0.05,
      birds: 0
    },
    dawn: {
      label: "清晨",
      // A clean morning rather than a brown haze. Two things made the old version
      // muddy: the key light was the moon slot at 0.12 intensity (sunIntensity was
      // never read anywhere), so nothing had a lit side and the whole frame came
      // from fog + sky glow; and the fog was a tan colour at 0.0040 with the
      // heaviest mist of any mode. Now the key light is a real sun, the haze is
      // thin and cool, and the warmth is kept for the sky near the horizon.
      skyTop: 3042491,
      skyMid: 8368606,
      skyHorizon: 16177076,
      skyHaze: 15328216,
      fogColor: 12900574,
      fogDensity: 27e-4,
      moonColor: 16774372,
      moonIntensity: 2.45,
      moonGlow: 0.06,
      star: 0,
      milky: 0,
      cloud: 0.16,
      sunGlow: 0.66,
      sunColor: 16766626,
      sunIntensity: 2.75,
      // The clearing sits inside a 15 m ring of 20 m trees, and a morning sun is
      // only 25° up — its shadow is 40 m long, so *nothing* in the clearing ever
      // receives direct sun. Raising the sun does not help, it only makes the
      // shadow angle shallower. What makes the porch readable at dawn is wrapped
      // light: a bright sky term from above and a strong bounce off the meadow
      // from below, i.e. the two halves of the hemisphere.
      hemiSky: 14479099,
      hemiGround: 11122567,
      hemiIntensity: 2.05,
      ambColor: 13623534,
      ambIntensity: 0.85,
      // The sun used to sit at -0.64 z, i.e. behind the cabin, so its facade,
      // porch and path were all in shadow while the mist behind it blazed — the
      // house read as a silhouette no matter what else was fixed. Morning light
      // has to come from the viewer's side if the porch is to be visible at all.
      // The disc is then behind the camera, which costs the sun-in-frame shot but
      // buys the actual subject: a lit porch and wet stones.
      lightDir: [0.58, 0.42, 0.6],
      rimColor: 10404072,
      rimIntensity: 0.72,
      fireflies: 0,
      dust: 0.32,
      rain: 0,
      chop: 0.6,
      bloom: 0.3,
      exposure: 1.08,
      waterDeep: 2767680,
      waterShallow: 6124666,
      waterSky: 11125193,
      // the meadow is painted at roughly 1/9 of a daytime albedo; this is what
      // makes morning read as morning instead of as moonlight with a warm sky
      albedo: 5,
      lamp: 0.4,
      mist: 0.52,
      glowPlants: 0.18,
      fastCloud: 1,
      deerActivity: 1,
      birds: 1
    }
  };
  var COLOR_KEYS = [
    "skyTop",
    "skyMid",
    "skyHorizon",
    "skyHaze",
    "fogColor",
    "moonColor",
    "sunColor",
    "rimColor",
    "hemiSky",
    "hemiGround",
    "ambColor",
    "waterDeep",
    "waterShallow",
    "waterSky"
  ];
  var C_MIST_TINT = new THREE10.Color(12376046);
  var C_MIST_LIT = new THREE10.Color(14478071);
  var C_SMOKE = new THREE10.Color(13228524);
  var C_WHITE = new THREE10.Color(16777215);
  var _tmpV = new THREE10.Vector3();
  function createEnvironment(refs) {
    const { scene: scene2, sky: sky2, water: water2, moonLight: moonLight2, hemi: hemi2, ambient: ambient2, rimLight: rimLight2, fireflies: fireflies2, dust: dust2, rain: rain2, bloomPass: bloomPass2, mist: mist2, beams: beams2, renderer: renderer2, starField, cabin: cabin2, shared: shared2 } = refs;
    const cur = {};
    const src = MODES.night;
    for (const k in src) {
      if (COLOR_KEYS.includes(k)) cur[k] = new THREE10.Color(src[k]);
      else if (Array.isArray(src[k])) cur[k] = new THREE10.Vector3(...src[k]).normalize();
      else cur[k] = src[k];
    }
    const target = {};
    for (const k in src) {
      if (COLOR_KEYS.includes(k)) target[k] = new THREE10.Color(src[k]);
      else if (Array.isArray(src[k])) target[k] = new THREE10.Vector3(...src[k]).normalize();
      else target[k] = src[k];
    }
    let modeName = "night";
    const SHADOW_STEP_DEG = 1.1;
    const SHADOW_COS = Math.cos(SHADOW_STEP_DEG * Math.PI / 180);
    const shadowDir = new THREE10.Vector3(1, 0, 0);
    let shadowSkip = 0;
    function markShadowDirty(dir) {
      if (!moonLight2.shadow) return;
      moonLight2.shadow.needsUpdate = true;
      shadowDir.copy(dir);
    }
    function setMode(name, instant = false) {
      if (!MODES[name]) return;
      modeName = name;
      const m = MODES[name];
      for (const k in m) {
        if (COLOR_KEYS.includes(k)) target[k].set(m[k]);
        else if (Array.isArray(m[k])) target[k].set(...m[k]).normalize();
        else target[k] = m[k];
      }
      if (instant) {
        for (const k in target) {
          if (COLOR_KEYS.includes(k)) cur[k].copy(target[k]);
          else if (target[k] && target[k].isVector3) cur[k].copy(target[k]);
          else cur[k] = target[k];
        }
        markShadowDirty(cur.lightDir);
      }
    }
    function update(dt, time, camera2) {
      const lambda = 1.6;
      const f = 1 - Math.exp(-lambda * dt);
      for (const k in target) {
        if (COLOR_KEYS.includes(k)) cur[k].lerp(target[k], f);
        else if (target[k] && target[k].isVector3) cur[k].lerp(target[k], f).normalize();
        else cur[k] = lerp(cur[k], target[k], f);
      }
      sky2.uniforms.uTop.value.copy(cur.skyTop);
      sky2.uniforms.uMid.value.copy(cur.skyMid);
      sky2.uniforms.uHorizon.value.copy(cur.skyHorizon);
      sky2.uniforms.uHazeColor.value.copy(cur.skyHaze);
      sky2.uniforms.uMoonColor.value.copy(cur.moonColor);
      sky2.uniforms.uMoonGlow.value = cur.moonGlow;
      sky2.uniforms.uStar.value = cur.star;
      sky2.uniforms.uMilky.value = cur.milky;
      sky2.uniforms.uCloud.value = cur.cloud;
      sky2.uniforms.uSunGlow.value = cur.sunGlow;
      sky2.uniforms.uSunColor.value.copy(cur.sunColor);
      sky2.uniforms.uSunDir.value.copy(cur.lightDir);
      scene2.fog.color.copy(cur.fogColor);
      scene2.fog.density = cur.fogDensity;
      moonLight2.color.copy(cur.moonColor);
      moonLight2.intensity = cur.moonIntensity;
      const dir = cur.lightDir;
      moonLight2.position.set(dir.x, dir.y, dir.z).normalize().multiplyScalar(160);
      moonLight2.target.position.set(0, 0, 0);
      moonLight2.target.updateMatrixWorld();
      if (shadowDir.dot(dir) < SHADOW_COS) {
        if (shadowSkip > 0) {
          shadowSkip--;
        } else {
          markShadowDirty(dir);
          shadowSkip = 1;
        }
      }
      if (shared2 && shared2.uAlbedo) shared2.uAlbedo.value = cur.albedo;
      hemi2.color.copy(cur.hemiSky);
      hemi2.groundColor.copy(cur.hemiGround);
      hemi2.intensity = cur.hemiIntensity;
      ambient2.color.copy(cur.ambColor);
      ambient2.intensity = cur.ambIntensity;
      if (rimLight2) {
        rimLight2.color.copy(cur.rimColor);
        rimLight2.intensity = cur.rimIntensity;
      }
      const wu = water2.material.uniforms;
      wu.uDeep.value.copy(cur.waterDeep);
      wu.uShallow.value.copy(cur.waterShallow);
      wu.uSky.value.copy(cur.waterSky);
      wu.uMoonColor.value.copy(cur.moonColor);
      wu.uFogColor.value.copy(cur.fogColor);
      wu.uFogDensity.value = cur.fogDensity;
      wu.uStar.value = cur.star;
      wu.uChop.value = cur.chop;
      wu.uRain.value = cur.rain;
      fireflies2.material.uniforms.uOpacity.value = cur.fireflies;
      dust2.material.uniforms.uOpacity.value = cur.dust;
      dust2.material.uniforms.uColor.value.copy(cur.moonColor).lerp(C_WHITE, 0.4);
      rain2.material.uniforms.uOpacity.value = cur.rain * 0.13;
      if (bloomPass2) bloomPass2.strength = cur.bloom;
      renderer2.toneMappingExposure = cur.exposure;
      const warmK = cabin2 ? 0.12 + 0.88 * cabin2.state.lightLevel : 1;
      mist2.children.forEach((s) => {
        const m = s.material;
        let bl = 1;
        if (camera2) {
          _tmpV.copy(s.position).sub(camera2.position).normalize();
          bl = 0.42 + 0.98 * Math.max(0, _tmpV.dot(MOON_DIR));
        }
        const op = s.userData.base * cur.mist * (s.userData.warm ? warmK : 1) * bl;
        if (m.uniforms) {
          if (m.uniforms.uOpacity) m.uniforms.uOpacity.value = op;
          if (m.uniforms.uColor) m.uniforms.uColor.value.copy(cur.moonColor).lerp(C_MIST_LIT, 0.55);
        } else {
          m.opacity = op;
          if (s.userData.soft) {
            m.color.copy(cur.moonColor).lerp(C_MIST_LIT, 0.3).lerp(cur.sunColor, cur.sunGlow * 0.85);
          } else {
            m.color.copy(cur.fogColor).lerp(s.userData.tint || C_MIST_TINT, s.userData.tintMix ?? 0.42);
          }
        }
      });
      if (cabin2 && cabin2.smokeMat) {
        const su = cabin2.smokeMat.uniforms;
        const lit = Math.min(1, Math.max(cur.moonGlow, cur.sunGlow));
        su.uOpacity.value = 0.09 + 0.2 * lit;
        su.uColor.value.copy(cur.fogColor).lerp(C_SMOKE, 0.55);
      }
      const shaftK = Math.max(cur.moonGlow, cur.sunGlow * 0.85);
      if (beams2.userData.lean && camera2) {
        _tmpV.copy(beams2.userData.lean).transformDirection(camera2.matrixWorldInverse);
        beams2.userData.rot = -Math.atan2(_tmpV.x, _tmpV.y);
      }
      beams2.children.forEach((s) => {
        const m = s.material;
        const op = s.userData.base * shaftK * (beams2.userData.k ?? 1);
        if (m.uniforms) {
          m.uniforms.uOpacity.value = op;
          m.uniforms.uColor.value.copy(cur.moonColor);
          m.uniforms.uTime.value = time;
        } else {
          m.opacity = op;
          m.color.copy(cur.moonColor);
          m.rotation = beams2.userData.rot || 0;
        }
      });
    }
    return { setMode, update, get mode() {
      return modeName;
    }, state: cur };
  }
  function createMist() {
    const group = new THREE10.Group();
    const rnd = mulberry32(3311);
    const tex = mistTexture(3);
    const bandTex = [mistBandTexture(5), mistBandTexture(11), mistBandTexture(23)];
    const CENTER = new THREE10.Vector3(-1.2, 0, -2.5);
    const puff = (x, y, z, w, h, base, drift, tintMix = 0.42, tint = 12376046, warm = false) => {
      const mat2 = new THREE10.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: base,
        depthWrite: false,
        blending: THREE10.NormalBlending,
        color: tint
      });
      const sp = new THREE10.Sprite(mat2);
      sp.scale.set(w, h, 1);
      sp.position.set(x, y, z);
      sp.material.rotation = (rnd() - 0.5) * 0.5;
      sp.userData.base = base;
      sp.userData.drift = drift;
      sp.userData.phase = rnd() * 6.28;
      sp.userData.y0 = y;
      sp.userData.amp = 0.18 + rnd() * 0.4;
      sp.userData.tintMix = tintMix;
      sp.userData.tint = new THREE10.Color(tint);
      sp.userData.warm = warm;
      sp.renderOrder = 6;
      group.add(sp);
      return sp;
    };
    const RADII = [88, 132, 186, 252];
    RADII.forEach((r, ri) => {
      const count = 12 + ri * 3;
      const step = Math.PI * 2 / count;
      const width = 2 * Math.PI * r / count * 1.6;
      const height = 7 + r * 0.115;
      for (let i = 0; i < count; i++) {
        const a = i * step + (rnd() - 0.5) * step * 0.55;
        const x = CENTER.x + Math.cos(a) * r;
        const z = CENTER.z + Math.sin(a) * r;
        const t = bandTex[(ri + i) % bandTex.length].clone();
        t.needsUpdate = true;
        t.offset.x = rnd();
        const base = 0.032 + rnd() * 0.026 - ri * 3e-3;
        const mat2 = new THREE10.SpriteMaterial({
          map: t,
          transparent: true,
          opacity: base,
          depthWrite: false,
          blending: THREE10.NormalBlending,
          color: 12376046
        });
        const sp = new THREE10.Sprite(mat2);
        sp.scale.set(width * (0.9 + rnd() * 0.3), height * (0.8 + rnd() * 0.45), 1);
        sp.position.set(x, height * 0.17 + rnd() * 1.2, z);
        sp.userData.base = base;
        sp.userData.drift = 0.12 + rnd() * 0.3;
        sp.userData.phase = rnd() * 6.28;
        sp.userData.y0 = sp.position.y;
        sp.userData.amp = 0.25 + rnd() * 0.5;
        sp.userData.tintMix = 0.3;
        sp.userData.tint = new THREE10.Color(12376046);
        sp.userData.warm = false;
        sp.userData.scroll = (4e-3 + rnd() * 0.012) * (rnd() > 0.5 ? 1 : -1);
        sp.userData.band = t;
        sp.renderOrder = 6;
        group.add(sp);
      }
    });
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 16 + Math.pow(rnd(), 0.55) * 92;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.12 + 2;
      if (Math.hypot(x - 6.5, z - 21.5) < 14) continue;
      const w = 20 + rnd() * 26;
      puff(
        x,
        0.3 + Math.pow(rnd(), 2) * 1.5,
        z,
        w,
        2.6 + rnd() * 4.2,
        0.13 + rnd() * 0.1,
        0.3 + rnd() * 0.7,
        0.55,
        13821688
      );
    }
    for (let i = 0; i < 26; i++) {
      const a = Math.atan2(MOON_DIR.z, MOON_DIR.x) + (rnd() - 0.5) * 1.9;
      const r = 22 + rnd() * 78;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 1.12 + 2;
      if (Math.hypot(x - 6.5, z - 21.5) < 14) continue;
      const w = 22 + rnd() * 30;
      const mat2 = new THREE10.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
        blending: THREE10.AdditiveBlending,
        color: 10339568
      });
      const sp = new THREE10.Sprite(mat2);
      sp.scale.set(w, 3 + rnd() * 4.5, 1);
      sp.position.set(x, 0.5 + rnd() * 1.8, z);
      sp.userData.base = 0.045 + rnd() * 0.045;
      sp.userData.drift = 0.2 + rnd() * 0.5;
      sp.userData.phase = rnd() * 6.28;
      sp.userData.y0 = sp.position.y;
      sp.userData.amp = 0.2 + rnd() * 0.4;
      sp.userData.tintMix = 0.7;
      sp.userData.tint = new THREE10.Color(10339568);
      sp.userData.warm = false;
      sp.userData.soft = true;
      sp.renderOrder = 7;
      group.add(sp);
    }
    const pts = streamCurve.getSpacedPoints(60);
    for (let i = 0; i < 14; i++) {
      const p = pts[6 + (rnd() * 46 | 0)];
      const w = 7 + rnd() * 11;
      puff(
        p.x + (rnd() - 0.5) * 5,
        0.22 + rnd() * 0.85,
        p.z + (rnd() - 0.5) * 5,
        w,
        w * (0.16 + rnd() * 0.12),
        0.22 + rnd() * 0.12,
        0.7 + rnd() * 1.1,
        0.68,
        12901102
      );
    }
    for (let i = 0; i < 15; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 5 + rnd() * 11;
      const w = 14 + rnd() * 14;
      puff(
        Math.cos(a) * r,
        0.35 + rnd() * 1.6,
        Math.sin(a) * r * 0.85 + 3.2,
        w,
        w * (0.14 + rnd() * 0.1),
        0.07 + rnd() * 0.055,
        0.1 + rnd() * 0.16,
        0.9,
        16751182,
        true
      );
    }
    group.userData.tick = (time) => {
      group.children.forEach((sp) => {
        const d = sp.userData.drift;
        sp.position.x += Math.sin(time * 0.045 * d + sp.userData.phase) * 0.012 * d;
        sp.position.y = sp.userData.y0 + Math.sin(time * 0.08 * d + sp.userData.phase * 1.7) * sp.userData.amp;
        if (sp.userData.band) sp.userData.band.offset.x += sp.userData.scroll * 0.016;
      });
    };
    return group;
  }
  function shaftTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 128, 512);
    [0.34, 0.5, 0.67].forEach((lx, i) => {
      const cx = 128 * lx;
      const w = 15 + i * 11;
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.2, "rgba(255,255,255,0.42)");
      g.addColorStop(0.46, "rgba(255,255,255,0.85)");
      g.addColorStop(0.74, "rgba(255,255,255,0.40)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - w / 2, 0, w, 512);
    });
    const c2 = document.createElement("canvas");
    c2.width = 128;
    c2.height = 512;
    const ctx2 = c2.getContext("2d");
    ctx2.filter = "blur(15px)";
    ctx2.drawImage(c, 0, 0);
    const t = new THREE10.CanvasTexture(c2);
    t.colorSpace = THREE10.SRGBColorSpace;
    return t;
  }
  function createBeams() {
    const group = new THREE10.Group();
    const rnd = mulberry32(606);
    const tex = shaftTexture();
    const lean = MOON_DIR.clone().normalize().lerp(new THREE10.Vector3(0, 1, 0), 0.42).normalize();
    for (let i = 0; i < 11; i++) {
      const mat2 = new THREE10.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        blending: THREE10.AdditiveBlending,
        color: 13032447,
        fog: false
      });
      const sp = new THREE10.Sprite(mat2);
      const h = 34 + rnd() * 26;
      sp.scale.set(h * (0.13 + rnd() * 0.1), h, 1);
      const a = -1.05 + rnd() * 2.1;
      const r = 45 + rnd() * 95;
      const bx = 6.5 + Math.sin(a) * r;
      const bz = 21.5 - Math.cos(a) * r;
      sp.position.set(bx, 0, bz).addScaledVector(lean, h * 0.46);
      sp.userData.base = 0.16 + Math.pow(rnd(), 1.4) * 0.3;
      sp.renderOrder = 7;
      group.add(sp);
    }
    group.userData.lean = lean;
    return group;
  }
  function createShootingStars() {
    const group = new THREE10.Group();
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 32;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.72, "rgba(210,230,255,0.55)");
    g.addColorStop(0.97, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 6, 256, 20);
    const tex = new THREE10.CanvasTexture(c);
    tex.colorSpace = THREE10.SRGBColorSpace;
    const mat2 = new THREE10.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: THREE10.AdditiveBlending,
      side: THREE10.DoubleSide,
      fog: false,
      opacity: 0
    });
    const mesh = new THREE10.Mesh(new THREE10.PlaneGeometry(90, 3.2), mat2);
    mesh.frustumCulled = false;
    group.add(mesh);
    let next = 4 + Math.random() * 6;
    let life = -1;
    let from = new THREE10.Vector3();
    let to = new THREE10.Vector3();
    let dir = new THREE10.Vector3();
    let enabled = true;
    return {
      group,
      set enabled(v) {
        enabled = v;
      },
      get enabled() {
        return enabled;
      },
      update(dt, time, camera2) {
        if (life < 0) {
          next -= dt;
          if (next <= 0 && enabled) {
            const az = -0.9 + Math.random() * 1.8;
            const elev = 0.35 + Math.random() * 0.45;
            const start = new THREE10.Vector3(
              Math.sin(az) * 320,
              elev * 320 + 90,
              -Math.cos(az) * 320 - 80
            );
            const travel = new THREE10.Vector3(
              (Math.random() - 0.5) * 260,
              -70 - Math.random() * 110,
              40
            );
            from.copy(start);
            to.copy(start).add(travel);
            dir.subVectors(to, from).normalize();
            life = 0;
            mesh.material.opacity = 0;
            next = 7 + Math.random() * 14;
          }
        } else {
          life += dt;
          const T = 1.35;
          const k = life / T;
          if (k >= 1) {
            life = -1;
            mesh.material.opacity = 0;
          } else {
            mesh.position.copy(from).lerp(to, k);
            mesh.position.addScaledVector(dir, 0);
            const ang = Math.atan2(dir.y, dir.x);
            mesh.rotation.set(0, 0, ang);
            mesh.lookAt(camera2.position);
            mesh.rotateZ(ang);
            mesh.material.opacity = Math.sin(Math.PI * k) * 0.95;
            const fade2 = 0.6 + 0.4 * Math.sin(Math.PI * k);
            mesh.scale.set(fade2, 1, 1);
          }
        }
      }
    };
  }

  // tour.js
  var THREE11 = GalleryEngine;
  var RING_R = 13;
  var RING_Y = 5.8;
  var RING_STEP = 45;
  var RING_A0 = 70;
  var RING_LOOK = [0.3, 3, 0.5];
  var RING = Array.from({ length: 8 }, (_, i) => {
    const deg = RING_A0 + i * RING_STEP;
    const a = (deg - RING_A0) / 360 * Math.PI * 2;
    const breathe = Math.sin(a * 2);
    const push = 1 + 0.1 * breathe + 0.035 * Math.sin(a + 0.9);
    return onRing(deg, RING_R * push, RING_Y + 0.72 * breathe);
  });
  function onRing(deg, r = RING_R, y = RING_Y, look = RING_LOOK) {
    const a = deg * Math.PI / 180;
    return { pos: [Math.cos(a) * r, y, Math.sin(a) * r], look };
  }
  var RING_I0 = 3;
  var RING_COUNT = RING.length;
  var WAYPOINTS = [
    { pos: [11.2, 40, 127.5], look: [0, 9, 0] },
    // far out, above the canopy
    { pos: [13.7, 20, 64.6], look: [0, 6, 0] },
    // dropping through the treeline
    { pos: [11.6, 7.6, 31.9], look: [0.2, 4.4, 0.3] },
    // into the clearing
    ...RING,
    // one full turn, 45° a leg
    // same ray, lifted: the circle closes here. Kept low and wide rather than
    // straight up — from 39° the ground fills the frame and the canopies read as
    // flat discs, which is the one thing the forest geometry cannot survive.
    onRing(RING_A0, 30, 21, [0, 3.2, 0.2]),
    { pos: [-5.9, 32, 83.8], look: [0, 6, 0] },
    // pulling back out
    // ...and all the way out. The lap ends on a 13 m ring, so without this the
    // reel cuts from "inside the clearing" straight back to the opening shot and
    // never shows the thing the whole scene is about: one lit window in a lot of
    // dark forest. From 170 m the treeline closes over the cabin and the moon is
    // the only other light in the frame.
    { pos: [9.5, 54, 170], look: [0, 5, 0] }
  ];
  var RAD = WAYPOINTS.map((w) => Math.hypot(w.pos[0], w.pos[2]));
  var RADY = WAYPOINTS.map((w) => w.pos[1]);
  var LEGS = [
    { dur: 5, mode: "night" },
    // 0 far out, above the canopy
    { dur: 5, mode: null },
    // 1 dropping through the treeline
    { dur: 4.5, mode: null },
    // 2 into the clearing — still night
    { dur: 7.5, mode: "starry" },
    // 3 first ring leg: the sky starts turning here
    { dur: 7.5, mode: "rain" },
    { dur: 7.5, mode: "dawn" },
    { dur: 7.5, mode: "night" },
    { dur: 7.5, mode: "starry" },
    { dur: 7.5, mode: "rain" },
    { dur: 7.5, mode: "dawn" },
    { dur: 7.5, mode: "night" },
    { dur: 6.5, mode: "starry" },
    // 11 the lift
    // The reel ends on morning. It used to pull away into the same starry sky it
    // climbed into, and the last twenty seconds were beautiful but they were also
    // the *same* picture as the first twenty — the film had no ending. Turning to
    // dawn as the camera starts backing out gives it one: the night closes, and
    // what it pulls back to reveal is the whole valley waking up.
    //
    // The switch sits on this leg rather than the one after because the sky eases
    // in over about two seconds (λ = 1.6), so by the time the camera is at its
    // widest the crossfade has long finished and the closing frame is clean dawn.
    { dur: 6.5, mode: "dawn" },
    // 12 pulling back out — dawn breaks here
    { dur: 9, mode: null }
    // 13 the very wide — a long, slow pull in dawn
  ];
  var LEG_TOTAL = LEGS.reduce((s, l) => s + l.dur, 0);
  var STARTS = LEGS.reduce((acc, l, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + LEGS[i - 1].dur);
    return acc;
  }, []);
  var MAX_STEP = 0.25;
  var _pos = new THREE11.Vector3();
  var _look = new THREE11.Vector3();
  function createTour({ camera: camera2, controls: controls2, onLeg: onLeg2 }) {
    const N = WAYPOINTS.length;
    const posCurve = new THREE11.CatmullRomCurve3(
      WAYPOINTS.map((w) => new THREE11.Vector3(...w.pos)),
      true,
      "centripetal",
      0.5
    );
    const lookCurve = new THREE11.CatmullRomCurve3(
      WAYPOINTS.map((w) => new THREE11.Vector3(...w.look)),
      true,
      "centripetal",
      0.5
    );
    let active = false;
    let time = 0;
    let leg = -1;
    function legAt(t) {
      const tt = (t % LEG_TOTAL + LEG_TOTAL) % LEG_TOTAL;
      let i = 0;
      while (i < N - 1 && tt >= STARTS[i + 1]) i++;
      const f = (tt - STARTS[i]) / (LEGS[i] ? LEGS[i].dur : 1);
      return { i, f: f < 0 ? 0 : f > 1 ? 1 : f };
    }
    function applyPose(u) {
      posCurve.getPoint(u, _pos);
      lookCurve.getPoint(u, _look);
      const u0 = RING_I0 / N;
      const u1 = (RING_I0 + RING_COUNT - 1) / N;
      if (u >= u0 && u <= u1) {
        const feather = 0.5 / N;
        const w = smoothstep(u0, u0 + feather, u) * smoothstep(u1, u1 - feather, u);
        const uu = u * N;
        const wi = Math.floor(uu) % N;
        const wf = uu - Math.floor(uu);
        const tR = lerp(RAD[wi], RAD[(wi + 1) % N], wf);
        const tY = lerp(RADY[wi], RADY[(wi + 1) % N], wf);
        const r = Math.hypot(_pos.x, _pos.z);
        if (r > 1e-3) {
          const s = lerp(1, tR / r, w);
          _pos.x *= s;
          _pos.z *= s;
        }
        _pos.y = lerp(_pos.y, tY, w);
      }
      camera2.position.copy(_pos);
      camera2.lookAt(_look);
      controls2.target.copy(_look);
    }
    function applyLeg() {
      const i = legAt(time).i;
      if (i === leg) return;
      leg = i;
      const m = LEGS[i] ? LEGS[i].mode : null;
      if (m && onLeg2) onLeg2(m, i, N);
    }
    function start() {
      if (active) return false;
      active = true;
      time = 0;
      leg = -1;
      controls2.enabled = false;
      controls2.autoRotate = false;
      applyPose(0);
      applyLeg();
      return true;
    }
    function stop() {
      if (!active) return false;
      active = false;
      leg = -1;
      return true;
    }
    function poseAt(t) {
      const { i, f } = legAt(t);
      applyPose((i + f) / N);
    }
    function update(rawDt) {
      if (!active) return;
      time += Math.min(rawDt, MAX_STEP);
      if (time >= LEG_TOTAL) time -= LEG_TOTAL;
      poseAt(time);
      applyLeg();
    }
    function seek(t) {
      time = Math.max(0, t);
      leg = -1;
      poseAt(time);
      applyLeg();
    }
    return {
      start,
      stop,
      update,
      seek,
      get active() {
        return active;
      },
      get time() {
        return time;
      },
      get leg() {
        return leg;
      },
      get legCount() {
        return N;
      },
      get total() {
        return LEG_TOTAL;
      },
      // 0 → 1 inside the current leg, for the caption's hairline bar
      get progress() {
        return legAt(time).f;
      }
    };
  }

  // main.js
  var THREE12 = GalleryEngine;
  var { OrbitControls } = GalleryEngine;
  var { EffectComposer } = GalleryEngine;
  var { RenderPass } = GalleryEngine;
  var { UnrealBloomPass } = GalleryEngine;
  var { ShaderPass } = GalleryEngine;
  var { OutputPass } = GalleryEngine;
  var canvas2 = document.getElementById("scene");
  var loader = document.getElementById("loader");
  var loaderBar = document.getElementById("loader-bar");
  var loaderTip = document.getElementById("loader-tip");
  var modeBar = document.getElementById("modes");
  var nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  var params = new URLSearchParams(location.search);
  var shared = {
    uTime: { value: 0 },
    uWind: { value: 1 },
    uSwell: { value: 0 },
    // mushroom breathing, fed by a click
    // The whole forest is painted for night — grass sits around 0.01 linear
    // albedo, so no amount of daylight can make it read as a meadow. This scales
    // that albedo back up for the bright modes instead of over-lighting the
    // scene, which would just blow out the path and the sky.
    uAlbedo: { value: 1 },
    // 1.10, not 1.5: the scene is fill-rate bound (about 10 ms per megapixel plus
    // ~11 ms of fixed cost), so every extra 0.25 of pixel ratio is a whole
    // millisecond. See the resolution policy below — this is only the value
    // before the first applyPixelRatio() sizes the buffer.
    uPixelRatio: { value: 1 },
    moonDir: MOON_DIR.clone()
  };
  function basePixelRatio() {
    return Gallery.ratio(192e4);
  }
  var renderer = new THREE12.WebGLRenderer({
    canvas: canvas2,
    antialias: false,
    powerPreference: "high-performance",
    stencil: false
  });
  renderer.setPixelRatio(shared.uPixelRatio.value);
  renderer.setSize(Gallery.width, Gallery.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE12.PCFShadowMap;
  renderer.toneMapping = THREE12.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE12.SRGBColorSpace;
  var scene = new THREE12.Scene();
  scene.fog = new THREE12.FogExp2(1452094, 17e-4);
  var camera = new THREE12.PerspectiveCamera(54, Gallery.width / Gallery.height, 0.1, 2600);
  camera.position.set(5.8, 3.4, 16.6);
  var controls = new OrbitControls(camera, canvas2);
  controls.target.set(0.3, 3.7, 0.6);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.75;
  controls.minDistance = 7;
  controls.maxDistance = 64;
  controls.minPolarAngle = 0.62;
  controls.maxPolarAngle = 1.6;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.16;
  controls.enabled = false;
  var moonLight = new THREE12.DirectionalLight(11980018, 2.4);
  moonLight.position.copy(MOON_DIR).multiplyScalar(160);
  moonLight.castShadow = true;
  var size = Gallery.touch ? 1024 : 2048;
  moonLight.shadow.mapSize.set(size, size);
  moonLight.shadow.camera.left = -62;
  moonLight.shadow.camera.right = 62;
  moonLight.shadow.camera.top = 62;
  moonLight.shadow.camera.bottom = -62;
  moonLight.shadow.camera.near = 20;
  moonLight.shadow.camera.far = 360;
  moonLight.shadow.bias = -7e-4;
  moonLight.shadow.normalBias = 0.035;
  moonLight.shadow.autoUpdate = false;
  moonLight.shadow.needsUpdate = true;
  scene.add(moonLight);
  scene.add(moonLight.target);
  var hemi = new THREE12.HemisphereLight(4021112, 1448978, 0.62);
  scene.add(hemi);
  var ambient = new THREE12.AmbientLight(2240845, 0.16);
  scene.add(ambient);
  var rimLight = new THREE12.DirectionalLight(8825816, 0.62);
  rimLight.position.set(-0.9, 0.52, -0.42).multiplyScalar(120);
  rimLight.castShadow = false;
  scene.add(rimLight);
  scene.add(rimLight.target);
  var SS = 1;
  var _initPx = basePixelRatio();
  var _initW = Math.max(2, Math.round(Gallery.width * _initPx * SS));
  var _initH = Math.max(2, Math.round(Gallery.height * _initPx * SS));
  var composerTarget = new THREE12.WebGLRenderTarget(_initW, _initH, {
    type: THREE12.HalfFloatType,
    // bloom thresholds above 1.0 need the headroom
    depthBuffer: true,
    stencilBuffer: false
  });
  composerTarget.texture.name = "SceneHDR";
  var composer = new EffectComposer(renderer, composerTarget);
  var renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  var bloomPass = new UnrealBloomPass(
    new THREE12.Vector2(Gallery.width, Gallery.height),
    0.78,
    0.8,
    1.02
  );
  composer.addPass(bloomPass);
  var GradeShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uVignette: { value: 1 },
      uGrain: { value: 0.012 },
      uRes: { value: new THREE12.Vector2(1, 1) },
      uMoonUv: { value: new THREE12.Vector2(0.5, 0.8) },
      uMoonOn: { value: 1 },
      uRays: { value: 0.55 },
      uRtRes: { value: new THREE12.Vector2(1 / 1920, 1 / 1080) },
      uSharpen: { value: 0.26 }
    },
    vertexShader: (
      /* glsl */
      `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `
    ),
    fragmentShader: (
      /* glsl */
      `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform vec2 uRes;
    uniform vec2 uMoonUv;
    uniform float uMoonOn;
    uniform float uRays;
    uniform vec2 uRtRes;
    uniform float uSharpen;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      vec3 col = texture2D(tDiffuse, uv).rgb;
      // subtle chromatic separation toward the edges
      float r2 = dot(uv - 0.5, uv - 0.5);
      vec2 dir = (uv - 0.5) * r2 * 0.004;
      col.r = texture2D(tDiffuse, uv + dir).r;
      col.b = texture2D(tDiffuse, uv - dir).b;

      // ---- sharpen -----------------------------------------------
      // The downsample is a 2×2 bilinear read of a buffer 1.5× the canvas. That
      // is the right amount of blur to kill the stair-steps, and slightly more
      // than the eye wants back on the things with an actual edge — the log
      // corners, the ridge, the porch posts. One texel of unsharp mask returns
      // the contrast there and does nothing at all in the flat areas, where
      // col - mean is already zero.
      vec3 n4 = texture2D(tDiffuse, uv + vec2(uRtRes.x, 0.0)).rgb
              + texture2D(tDiffuse, uv - vec2(uRtRes.x, 0.0)).rgb
              + texture2D(tDiffuse, uv + vec2(0.0, uRtRes.y)).rgb
              + texture2D(tDiffuse, uv - vec2(0.0, uRtRes.y)).rgb;
      col += (col - n4 * 0.25) * uSharpen;

      // ---- moonlight shafts --------------------------------------
      // March from every pixel toward the moon disc and collect the bright
      // haze along the way. Anything solid between the two (canopy, trunks,
      // the cabin roof) cuts the march, so the shafts are shaped by the real
      // silhouette instead of a painted cone.
      if (uMoonOn > 0.001) {
        vec2 delta = (uMoonUv - uv) * 0.0833;
        vec2 p = uv;
        float decay = 1.0;
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          p += delta;
          vec3 s = texture2D(tDiffuse, clamp(p, 0.002, 0.998)).rgb;
          float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
          // only genuinely bright haze is allowed to travel — otherwise every
          // pixel contributes and the frame just turns milky
          acc += s * smoothstep(0.46, 0.92, l) * decay;
          decay *= 0.78;
        }
        acc *= 0.0833;
        float room = smoothstep(0.01, 0.24, dot(col, vec3(0.2126, 0.7152, 0.0722)));
        col += acc * uRays * uMoonOn * room;
      }

      // vignette — pushes the frame edges into darkness so the cabin reads as
      // the only warm thing in a very large, very empty forest
      float v = smoothstep(0.95, 0.16, length((uv - 0.5) * vec2(1.06, 1.0)));
      col *= mix(1.0, v, 0.80 * uVignette);
      // split tone: cool teal in the shadows, amber in the highlights — the
      // single cheapest way to make a render stop looking like a render
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.60, 0.86, 1.10);
      vec3 highTint = vec3(1.08, 1.00, 0.88);
      col *= mix(shadowTint, highTint, smoothstep(0.04, 0.62, luma));
      // contrast: an S-curve sinks the mids into real night while leaving the
      // moon, the windows and the caps as the only things that shine
      col = clamp(col, 0.0, 1.0);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.42);
      // vibrance — pulls the cyan of the mist and the amber of the lamp apart
      // without pushing the already-blue sky any further
      float lum2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(lum2), col, 1.22);
      // lifted, slightly milky blacks — reads as suspended haze rather than void
      col = col * 0.975 + vec3(0.010, 0.018, 0.030);
      // grain
      float n = fract(sin(dot(uv * uRes + uTime * 60.0, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * uGrain;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
    )
  };
  composer.addPass(new OutputPass());
  var gradePass = new ShaderPass(GradeShader);
  gradePass.uniforms.uRes.value.set(Gallery.width, Gallery.height);
  composer.addPass(gradePass);
  var world = new THREE12.Group();
  scene.add(world);
  function setProgress(p, tip) {
    Gallery.progress(p * 100);
    loaderBar.style.width = (p * 100).toFixed(1) + "%";
    if (tip) loaderTip.textContent = tip;
  }
  var sky;
  var water;
  var cabin;
  var fireflies;
  var dust;
  var rain;
  var deer;
  var birds;
  var shootingStars;
  var mist;
  var beams;
  var mushrooms;
  var environment;
  var forest;
  var tour;
  async function build() {
    setProgress(0.05, "铺开夜色");
    await nextFrame();
    const skyObj = createSky(shared);
    sky = skyObj;
    scene.add(skyObj.mesh);
    setProgress(0.16, "隆起群山");
    await nextFrame();
    world.add(createMountains());
    setProgress(0.3, "生长森林");
    await nextFrame();
    const terrain = createTerrain();
    world.add(terrain);
    setProgress(0.46, "铺展苔原");
    await nextFrame();
    world.add(createPath());
    world.add(createFlagstones());
    world.add(createRocks(shared));
    world.add(createBankside());
    setProgress(0.6, "唤醒树木");
    await nextFrame();
    forest = createForest(shared);
    world.add(forest);
    setProgress(0.74, "引入溪流");
    await nextFrame();
    water = createWater(shared);
    world.add(water);
    setProgress(0.84, "点亮木屋");
    await nextFrame();
    cabin = createCabin();
    world.add(cabin.group);
    const mush = createMushrooms(shared);
    mushrooms = mush.group;
    mushrooms.userData.impulse = 0;
    mushrooms.userData.swell = 0;
    world.add(mushrooms);
    setProgress(0.9, "放飞萤火");
    await nextFrame();
    fireflies = createFireflies(shared);
    world.add(fireflies.points);
    dust = createDust(shared);
    world.add(dust.points);
    deer = createDeerHerd();
    world.add(deer.group);
    birds = createBirds();
    scene.add(birds.group);
    rain = createRain();
    scene.add(rain.mesh);
    mist = createMist();
    scene.add(mist);
    beams = createBeams();
    scene.add(beams);
    shootingStars = createShootingStars();
    scene.add(shootingStars.group);
    setProgress(0.97, "调和月光");
    await nextFrame();
    environment = createEnvironment({
      scene,
      sky: skyObj,
      water,
      moonLight,
      hemi,
      ambient,
      rimLight,
      fireflies,
      dust,
      rain,
      bloomPass,
      mist,
      beams,
      renderer,
      cabin,
      shared
    });
    environment.setMode("night", true);
    tour = createTour({ camera, controls, onLeg });
    setProgress(1, "");
  }
  var raycaster = new THREE12.Raycaster();
  var pointer = new THREE12.Vector2();
  var bursts = [];
  function burstAt(pos, color = 10481663) {
    const COUNT = 46;
    const geo = new THREE12.BufferGeometry();
    const p = new Float32Array(COUNT * 3);
    const vel = [];
    for (let i = 0; i < COUNT; i++) {
      p[i * 3] = pos.x;
      p[i * 3 + 1] = pos.y;
      p[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const e = Math.random() * Math.PI * 0.5;
      const sp = 0.5 + Math.random() * 1.7;
      vel.push(new THREE12.Vector3(
        Math.cos(a) * Math.cos(e) * sp,
        Math.sin(e) * sp * 1.4 + 0.4,
        Math.sin(a) * Math.cos(e) * sp
      ));
    }
    geo.setAttribute("position", new THREE12.BufferAttribute(p, 3));
    const mat2 = new THREE12.PointsMaterial({
      size: 0.22,
      map: glowTexture("rgba(255,255,255,1)", "rgba(120,240,255,0)"),
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE12.AdditiveBlending,
      color,
      sizeAttenuation: true
    });
    const pts = new THREE12.Points(geo, mat2);
    pts.frustumCulled = false;
    scene.add(pts);
    bursts.push({ pts, vel, life: 0, ttl: 1.9, base: p.slice() });
  }
  function updateBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      const arr = b.pts.geometry.attributes.position.array;
      for (let j = 0; j < b.vel.length; j++) {
        const v = b.vel[j];
        v.y -= dt * 1.35;
        v.multiplyScalar(1 - dt * 0.9);
        arr[j * 3] += v.x * dt;
        arr[j * 3 + 1] += v.y * dt;
        arr[j * 3 + 2] += v.z * dt;
      }
      b.pts.geometry.attributes.position.needsUpdate = true;
      const k = b.life / b.ttl;
      b.pts.material.opacity = Math.max(0, 1 - k) * 0.95;
      b.pts.material.size = 0.22 * (1 - k * 0.5);
      if (b.life > b.ttl) {
        scene.remove(b.pts);
        b.pts.geometry.dispose();
        b.pts.material.dispose();
        bursts.splice(i, 1);
      }
    }
  }
  var downX = 0;
  var downY = 0;
  var downT = 0;
  canvas2.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
    downT = performance.now();
  });
  canvas2.addEventListener("pointerup", (e) => {
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.hypot(dx, dy) > 7 || performance.now() - downT > 700) return;
    if (tour && tour.active) {
      stopTour();
      return;
    }
    if (!cabin) return;
    pointer.x = (e.clientX - Gallery.left) / Gallery.width * 2 - 1;
    pointer.y = -((e.clientY - Gallery.top) / Gallery.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const wHit = raycaster.intersectObject(water, false)[0];
    const mHit = raycaster.intersectObject(mushrooms, true).find((h) => h.object.isMesh);
    const cHits = raycaster.intersectObject(cabin.group, true);
    const distOf = (h) => h ? h.distance : Infinity;
    const nearest2 = Math.min(distOf(wHit), distOf(mHit), distOf(cHits[0]));
    if (nearest2 === Infinity) return;
    if (nearest2 === distOf(cHits[0])) {
      let p = cHits[0].object;
      let isDoor = false;
      while (p) {
        if (p === cabin.doorPivot) {
          isDoor = true;
          break;
        }
        p = p.parent;
      }
      if (isDoor) {
        cabin.toggleDoor();
        shadowRekey = 1.6;
      } else {
        cabin.setLights(!cabin.lightsOn);
        if (cabin.lightsOn) cabin.state.doorOpen = true, cabin.state.doorTarget = -2;
      }
      return;
    }
    if (nearest2 === distOf(mHit) && mHit) {
      const p = mHit.point;
      burstAt(new THREE12.Vector3(p.x, p.y + 0.2, p.z), 9431551);
      mushrooms.userData.impulse = 1;
      return;
    }
    if (wHit) {
      water.userData.addRipple(wHit.point.x, wHit.point.z, 1);
      for (let i = 0; i < 2; i++) {
        water.userData.addRipple(wHit.point.x + (Math.random() - 0.5) * 1.4, wHit.point.z + (Math.random() - 0.5) * 1.4, 0.55);
      }
    }
  });
  var rippleClock = 0;
  var splashClock = 0;
  function ambientRipples(dt, mode) {
    rippleClock += dt;
    if (rippleClock > 2.6) {
      rippleClock = 0;
      const pts = water.geometry.attributes.position;
      const i = Math.random() * (pts.count - 20) | 0;
      water.userData.addRipple(pts.getX(i), pts.getZ(i), 0.35);
    }
    if (mode === "rain") {
      splashClock += dt;
      if (splashClock > 0.12) {
        splashClock = 0;
        const pts = water.geometry.attributes.position;
        for (let k = 0; k < 3; k++) {
          const i = Math.random() * (pts.count - 20) | 0;
          water.userData.addRipple(pts.getX(i), pts.getZ(i), 0.25);
        }
      }
    }
  }
  var tourBtn = document.getElementById("tour");
  var tourModeEl = document.getElementById("tour-mode");
  var tourStepEl = document.getElementById("tour-step");
  var tourBarEl = document.getElementById("tour-bar");
  var currentMode = "night";
  function applyMode(m, instant = false) {
    currentMode = m;
    environment.setMode(m, instant);
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === m));
    document.body.dataset.weather = m;
  }
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.mode === currentMode) return;
      if (tour && tour.active) stopTour();
      applyMode(btn.dataset.mode);
    });
  });
  document.body.dataset.weather = "night";
  function onLeg(mode, i, total) {
    applyMode(mode);
    tourModeEl.textContent = MODES[mode] ? MODES[mode].label : mode;
    const pad = (n) => String(n).padStart(2, "0");
    tourStepEl.textContent = pad(i + 1) + " / " + pad(total);
  }
  function startTour() {
    if (!tour || !document.body.classList.contains("ready")) return;
    if (introT < 1) {
      introT = 1;
      camera.position.copy(introTo);
      controls.target.copy(lookTo);
    }
    glideT = 1;
    settleT = 1;
    if (!tour.start()) return;
    document.body.classList.add("tour");
    tourBarEl.style.transform = "scaleX(0)";
  }
  function stopTour() {
    if (!tour || !tour.active) return;
    tour.stop();
    document.body.classList.remove("tour");
    controls.autoRotate = false;
    beginGlide();
  }
  tourBtn.addEventListener("click", () => {
    if (tour && tour.active) stopTour();
    else startTour();
  });
  window.addEventListener("keydown", (e) => {
    const map = { "1": "night", "2": "starry", "3": "rain", "4": "dawn" };
    if (map[e.key]) {
      const btn = document.querySelector(`[data-mode="${map[e.key]}"]`);
      if (btn) btn.click();
    }
    if (e.key === "p" || e.key === "P") {
      if (tour && tour.active) stopTour();
      else startTour();
    }
    if (e.key === "Escape" && tour && tour.active) stopTour();
    if (e.key === "f" || e.key === "F") toggleStats();
  });
  var interacted = false;
  function markInteracted() {
    if (interacted) return;
    interacted = true;
    document.body.classList.add("explored");
  }
  canvas2.addEventListener("pointerdown", markInteracted, { once: true });
  canvas2.addEventListener("wheel", markInteracted, { once: true });
  function onResize() {
    const w = Gallery.width, h = Gallery.height;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    applyPixelRatio();
  }
  window.addEventListener("resize", onResize);
  var TARGET_MS = 16.9;
  var RECOVER_MS = 14.4;
  var RES_FLOOR = 0.8;
  var SS_MIN = 1;
  var ssScale = SS;
  var resScale = 1;
  var resHold = 0;
  var emaDt = 16.7;
  var FORCED_SCALE = (() => {
    const v = parseFloat(params.get("scale"));
    return Number.isFinite(v) && v > 0.2 && v < 4 ? v : 0;
  })();
  if (FORCED_SCALE) resScale = FORCED_SCALE;
  function applyPixelRatio() {
    const w = Gallery.width, h = Gallery.height;
    const s = basePixelRatio() * resScale;
    const outW = Math.max(2, Math.round(w * s));
    const outH = Math.max(2, Math.round(h * s));
    const rtW = Math.max(2, Math.round(outW * ssScale));
    const rtH = Math.max(2, Math.round(outH * ssScale));
    renderer.setSize(outW, outH, false);
    composer.setSize(rtW, rtH);
    shared.uPixelRatio.value = rtH / h;
    gradePass.uniforms.uRes.value.set(outW, outH);
    gradePass.uniforms.uRtRes.value.set(1 / rtW, 1 / rtH);
  }
  function adaptResolution(dtMs) {
    if (FORCED_SCALE) return;
    if (document.hidden || dtMs > 90) {
      resHold = 0;
      return;
    }
    emaDt += (dtMs - emaDt) * 0.12;
    if (++resHold < 42) return;
    resHold = 0;
    const over = emaDt > TARGET_MS;
    if (over) {
      if (ssScale > SS_MIN + 1e-3) {
        ssScale = Math.max(SS_MIN, ssScale - 0.1);
        applyPixelRatio();
      } else if (resScale > RES_FLOOR) {
        resScale = Math.max(RES_FLOOR, resScale - 0.06);
        applyPixelRatio();
      }
    } else if (emaDt < RECOVER_MS) {
      if (resScale < 1) {
        resScale = Math.min(1, resScale + 0.035);
        applyPixelRatio();
      } else if (ssScale < SS) {
        ssScale = Math.min(SS, ssScale + 0.1);
        applyPixelRatio();
      }
    }
  }
  var _moonPt = new THREE12.Vector3();
  var _lampV = new THREE12.Vector3();
  var rayBase = 0.26;
  var elapsed = 0;
  var introT = 0;
  var introFrom = new THREE12.Vector3(13, 7.2, 31);
  var introTo = new THREE12.Vector3(5.79, 4.9, 16.56);
  var lookFrom = new THREE12.Vector3(-0.4, 4.6, -4.2);
  var lookTo = new THREE12.Vector3(0.3, 3.7, 0.6);
  camera.position.copy(introFrom);
  if (!params.has("intro")) {
    introT = 1;
    camera.position.copy(introTo);
    controls.target.copy(lookTo);
    camera.lookAt(lookTo);
    controls.enabled = true;
    controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotateSpeed = 0.065;
  }
  var idleTimer = 0;
  var shadowRekey = 0;
  var settleA = new THREE12.Vector3();
  var settleB = new THREE12.Vector3();
  var settleTA = new THREE12.Vector3();
  var settleTB = new THREE12.Vector3();
  var _sph = new THREE12.Spherical();
  var _sv = new THREE12.Vector3();
  var settleT = 1;
  var SETTLE_TIME = 0.55;
  function legalPose(pos, target, out) {
    _sph.setFromVector3(_sv.copy(pos).sub(target));
    _sph.phi = Math.min(controls.maxPolarAngle, Math.max(controls.minPolarAngle, _sph.phi));
    _sph.radius = Math.min(controls.maxDistance, Math.max(controls.minDistance, _sph.radius));
    out.copy(target).add(_sv.setFromSpherical(_sph));
  }
  function beginHandover() {
    settleA.copy(camera.position);
    settleTA.copy(controls.target);
    legalPose(camera.position, controls.target, settleB);
    settleTB.copy(controls.target);
    if (settleA.distanceToSquared(settleB) < 1e-8) {
      settleT = 1;
      controls.enabled = true;
      controls.update();
    } else {
      settleT = 0;
    }
  }
  var glideA = new THREE12.Vector3();
  var glideB = new THREE12.Vector3();
  var glideT = 1;
  var glideDur = 0.8;
  var GLIDE_MIN = 0.45;
  var GLIDE_MAX = 2.2;
  function beginGlide() {
    glideA.copy(camera.position);
    legalPose(camera.position, controls.target, glideB);
    const d = glideA.distanceTo(glideB);
    if (d < 0.02) {
      glideT = 1;
      controls.enabled = true;
      controls.update();
      return;
    }
    glideDur = Math.min(GLIDE_MAX, Math.max(GLIDE_MIN, 0.45 + d * 0.026));
    glideT = 0;
    controls.enabled = false;
  }
  canvas2.addEventListener("pointerdown", () => {
    if (introT >= 1) return;
    introT = 1;
    camera.position.copy(introTo);
    controls.target.copy(lookTo);
    controls.autoRotate = true;
    beginHandover();
  });
  var statsEl = document.getElementById("stats");
  var STATS_WINDOW = 90;
  var statDts = new Float32Array(STATS_WINDOW);
  var statN = 0;
  var statI = 0;
  var statLast = performance.now();
  var statClock = 0;
  var statCalls = 0;
  var statsOn = /(^|[?&])stats\b/.test(location.search);
  function toggleStats() {
    statsOn = !statsOn;
    document.body.classList.toggle("stats", statsOn);
    renderer.info.autoReset = !statsOn;
    statN = 0;
    statI = 0;
    statClock = 0;
    statLast = performance.now();
  }
  if (statsOn) {
    document.body.classList.add("stats");
    renderer.info.autoReset = false;
  }
  function tickStats() {
    const now = performance.now();
    const d = now - statLast;
    statLast = now;
    if (!statsOn || !statsEl) return;
    statDts[statI] = d;
    statI = (statI + 1) % STATS_WINDOW;
    if (statN < STATS_WINDOW) statN++;
    statClock += d;
    if (statClock < 0.25 || statN < 8) return;
    statClock = 0;
    const s = Array.prototype.slice.call(statDts, 0, statN).sort((a, b) => a - b);
    const p50 = s[statN * 0.5 | 0];
    const p95 = s[Math.min(statN - 1, statN * 0.95 | 0)];
    const fps = 1e3 / (s.reduce((a, b) => a + b, 0) / statN);
    statsEl.innerHTML = "<b>" + fps.toFixed(0) + "</b> fps\n" + p50.toFixed(1) + " ms · 卡顿 <i>" + p95.toFixed(0) + "</i> ms\n" + statCalls + " draw calls · " + renderer.domElement.width + "×" + renderer.domElement.height + " · " + ssScale.toFixed(1) + "× 超采样";
  }
  function animate(now, seconds) {
    if (statsOn) renderer.info.reset();
    const rawDt = Math.min(seconds, 0.3);
    const dt = Math.min(rawDt, 0.05);
    elapsed += dt;
    shared.uTime.value = elapsed;
    if (tour && tour.active) {
      tour.update(rawDt);
      tourBarEl.style.transform = "scaleX(" + tour.progress.toFixed(4) + ")";
    } else if (introT < 1) {
      introT = Math.min(1, introT + rawDt / 4.2);
      const k = introT < 0.5 ? 2 * introT * introT : 1 - Math.pow(-2 * introT + 2, 2) / 2;
      camera.position.lerpVectors(introFrom, introTo, k);
      controls.target.lerpVectors(lookFrom, lookTo, k);
      camera.lookAt(controls.target);
      if (introT >= 1) beginHandover();
    } else if (glideT < 1) {
      glideT = Math.min(1, glideT + rawDt / glideDur);
      const k = glideT < 0.5 ? 4 * glideT * glideT * glideT : 1 - Math.pow(-2 * glideT + 2, 3) / 2;
      camera.position.lerpVectors(glideA, glideB, k);
      camera.lookAt(controls.target);
      if (glideT >= 1) {
        controls.enabled = true;
        controls.update();
      }
    } else if (settleT < 1) {
      settleT = Math.min(1, settleT + rawDt / SETTLE_TIME);
      const k = 1 - Math.pow(1 - settleT, 3);
      camera.position.lerpVectors(settleA, settleB, k);
      controls.target.lerpVectors(settleTA, settleTB, k);
      camera.lookAt(controls.target);
      if (settleT >= 1) {
        controls.enabled = true;
        controls.update();
      }
    } else {
      if (interacted) {
        idleTimer += dt;
        controls.autoRotate = idleTimer > 22;
      }
      controls.update(dt);
    }
    const targetWind = currentMode === "rain" ? 1.9 : currentMode === "dawn" ? 0.75 : 1;
    shared.uWind.value += (targetWind - shared.uWind.value) * Math.min(1, dt * 1.5);
    if (shadowRekey > 0) {
      shadowRekey -= dt;
      moonLight.shadow.needsUpdate = true;
    }
    if (beams) {
      const r = camera.position.length();
      beams.userData.k = 0.22 + 0.78 * Math.exp(-Math.max(0, r - 24) / 58);
    }
    if (cabin) {
      if (environment) cabin.setDim(environment.state.lamp ?? 1);
      cabin.update(dt, elapsed);
    }
    if (environment) environment.update(dt, elapsed, camera);
    if (deer) deer.update(dt, elapsed, environment ? environment.state.deerActivity : 0.5);
    if (birds) birds.update(dt, elapsed, environment ? environment.state.birds : 0.5);
    if (shootingStars) shootingStars.update(dt, elapsed, camera);
    if (mist) mist.userData.tick(elapsed);
    if (rain) {
      rain.mesh.position.set(camera.position.x, 0, camera.position.z);
      rain.material.uniforms.uTime.value = elapsed;
    }
    if (water) {
      ambientRipples(dt, currentMode);
      if (cabin && cabin.streamSpill) {
        cabin.streamSpill.getWorldPosition(_lampV);
        const wu2 = water.material.uniforms;
        wu2.uLampPos.value.copy(_lampV);
        const lampNow = cabin.state.lightLevel * (environment ? environment.state.lamp ?? 1 : 1);
        wu2.uLampOn.value = Math.min(1.15, lampNow * 1.25);
      }
    }
    if (mushrooms) {
      const ud = mushrooms.userData;
      ud.impulse = Math.max(0, ud.impulse - dt * 0.4);
      ud.swell += (ud.impulse - ud.swell) * (1 - Math.exp(-4.2 * dt));
      shared.uSwell.value = ud.swell * 0.55;
      ud.lights.forEach((l, i) => {
        const u = l.userData;
        const b = 0.5 + 0.5 * Math.sin(elapsed * (0.46 + i * 0.09) + u.phase);
        l.intensity = u.base * (0.52 + 0.48 * Math.pow(b, 1.35) + ud.swell * 0.7);
      });
      const glowK = 0.15 + 0.85 * (environment?.state.glowPlants ?? 1);
      mushrooms.children[0].material.emissiveIntensity = 1.35 * glowK;
      if (ud.glow && ud.glow.material) ud.glow.material.opacity = 0.62 * glowK;
    }
    updateBursts(dt);
    gradePass.uniforms.uTime.value = elapsed;
    _moonPt.copy(camera.position).addScaledVector(MOON_DIR, 900).project(camera);
    const muX = _moonPt.x * 0.5 + 0.5;
    const muY = _moonPt.y * 0.5 + 0.5;
    const moonOk = _moonPt.z < 1 && Number.isFinite(muX) && Number.isFinite(muY) && Math.abs(muX - 0.5) < 6 && Math.abs(muY - 0.5) < 6;
    if (moonOk) {
      const cx = Math.min(6.5, Math.max(-5.5, muX));
      const cy = Math.min(6.5, Math.max(-5.5, muY));
      gradePass.uniforms.uMoonUv.value.set(cx, cy);
      const glow = environment ? environment.state.moonGlow : 1;
      const sun = environment ? environment.state.sunGlow : 0;
      const targetOn = Math.min(1, Math.max(glow, sun * 0.9));
      const _mode = environment ? environment.mode : "";
      const rayWant = _mode === "rain" ? 0.06 : _mode === "dawn" ? 0.1 : 0.26;
      rayBase += (rayWant - rayBase) * Math.min(1, dt * 1.8);
      const camR = camera.position.length();
      const near = 0.22 + 0.78 * Math.exp(-Math.max(0, camR - 22) / 62);
      const g = gradePass.uniforms.uMoonOn;
      g.value += (targetOn - g.value) * Math.min(1, dt * 2.2);
      gradePass.uniforms.uRays.value = rayBase * near;
    } else {
      gradePass.uniforms.uMoonOn.value *= Math.max(0, 1 - dt * 2);
    }
    composer.render();
    adaptResolution(rawDt * 1e3);
    if (statsOn) {
      statCalls = renderer.info.render.calls;
      tickStats();
    }
  }
  (async function boot() {
    try {
      await build();
      setProgress(1, "");
      applyPixelRatio();
      loader.classList.add("done");
      document.body.classList.add("ready");
      setTimeout(() => {
        loader.style.display = "none";
      }, 1400);
      Gallery.run(animate);
      if (params.has("tour")) startTour();
    } catch (err) {
      Gallery.fail(err);
      loaderTip.textContent = "初始化失败：" + (err && err.message ? err.message : err);
      setProgress(1, "初始化失败");
    }
  })();
})();
