import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AgXToneMapping,
  AnimationMixer,
  BackSide,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CineonToneMapping,
  Color,
  ColorManagement,
  Controls,
  CustomToneMapping,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FogExp2,
  FullScreenQuad,
  GLTFLoader,
  Group,
  HalfFloatType,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LineSegments,
  LinearToneMapping,
  LoopRepeat,
  MOUSE,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  NoBlending,
  Object3D,
  OctahedronGeometry,
  PCFShadowMap,
  PMREMGenerator,
  Pass,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PointLight,
  Points,
  Quaternion,
  RawShaderMaterial,
  Ray,
  ReinhardToneMapping,
  RepeatWrapping,
  SRGBColorSpace,
  SRGBTransfer,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  Spherical,
  SpotLight,
  Sprite,
  SpriteMaterial,
  TOUCH,
  Timer,
  TorusGeometry,
  TubeGeometry,
  UniformsUtils,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
  mergeGeometries
} from "../cinema/three.js";

// three/examples/jsm/geometries/RoundedBoxGeometry.js
var _tempNormal = new Vector3();
function getUv(faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength) {
  const totArcLength = 2 * Math.PI * radius / 4;
  const centerLength = Math.max(sideLength - 2 * radius, 0);
  const halfArc = Math.PI / 4;
  _tempNormal.copy(normal);
  _tempNormal[projectionAxis] = 0;
  _tempNormal.normalize();
  const arcUvRatio = 0.5 * totArcLength / (totArcLength + centerLength);
  const arcAngleRatio = 1 - _tempNormal.angleTo(faceDirVector) / halfArc;
  if (Math.sign(_tempNormal[uvAxis]) === 1) {
    return arcAngleRatio * arcUvRatio;
  } else {
    const lenUv = centerLength / (totArcLength + centerLength);
    return lenUv + arcUvRatio + arcUvRatio * (1 - arcAngleRatio);
  }
}
var RoundedBoxGeometry = class _RoundedBoxGeometry extends BoxGeometry {
  /**
   * Constructs a new rounded box geometry.
   *
   * @param {number} [width=1] - The width. That is, the length of the edges parallel to the X axis.
   * @param {number} [height=1] - The height. That is, the length of the edges parallel to the Y axis.
   * @param {number} [depth=1] - The depth. That is, the length of the edges parallel to the Z axis.
   * @param {number} [segments=2] - Number of segments that form the rounded corners.
   * @param {number} [radius=0.1] - The radius of the rounded corners.
   */
  constructor(width = 1, height = 1, depth = 1, segments = 2, radius = 0.1) {
    const totalSegments = segments * 2 + 1;
    radius = Math.min(width / 2, height / 2, depth / 2, radius);
    super(1, 1, 1, totalSegments, totalSegments, totalSegments);
    this.type = "RoundedBoxGeometry";
    this.parameters = {
      width,
      height,
      depth,
      segments,
      radius
    };
    if (totalSegments === 1) return;
    const geometry2 = this.toNonIndexed();
    this.index = null;
    this.attributes.position = geometry2.attributes.position;
    this.attributes.normal = geometry2.attributes.normal;
    this.attributes.uv = geometry2.attributes.uv;
    const position2 = new Vector3();
    const normal = new Vector3();
    const box2 = new Vector3(width, height, depth).divideScalar(2).subScalar(radius);
    const positions = this.attributes.position.array;
    const normals = this.attributes.normal.array;
    const uvs = this.attributes.uv.array;
    const faceTris = positions.length / 6;
    const faceDirVector = new Vector3();
    const halfSegmentSize = 0.5 / totalSegments;
    for (let i = 0, j = 0; i < positions.length; i += 3, j += 2) {
      position2.fromArray(positions, i);
      normal.copy(position2);
      normal.x -= Math.sign(normal.x) * halfSegmentSize;
      normal.y -= Math.sign(normal.y) * halfSegmentSize;
      normal.z -= Math.sign(normal.z) * halfSegmentSize;
      normal.normalize();
      positions[i + 0] = box2.x * Math.sign(position2.x) + normal.x * radius;
      positions[i + 1] = box2.y * Math.sign(position2.y) + normal.y * radius;
      positions[i + 2] = box2.z * Math.sign(position2.z) + normal.z * radius;
      normals[i + 0] = normal.x;
      normals[i + 1] = normal.y;
      normals[i + 2] = normal.z;
      const side = Math.floor(i / faceTris);
      switch (side) {
        case 0:
          faceDirVector.set(1, 0, 0);
          uvs[j + 0] = getUv(faceDirVector, normal, "z", "y", radius, depth);
          uvs[j + 1] = 1 - getUv(faceDirVector, normal, "y", "z", radius, height);
          break;
        case 1:
          faceDirVector.set(-1, 0, 0);
          uvs[j + 0] = 1 - getUv(faceDirVector, normal, "z", "y", radius, depth);
          uvs[j + 1] = 1 - getUv(faceDirVector, normal, "y", "z", radius, height);
          break;
        case 2:
          faceDirVector.set(0, 1, 0);
          uvs[j + 0] = 1 - getUv(faceDirVector, normal, "x", "z", radius, width);
          uvs[j + 1] = getUv(faceDirVector, normal, "z", "x", radius, depth);
          break;
        case 3:
          faceDirVector.set(0, -1, 0);
          uvs[j + 0] = 1 - getUv(faceDirVector, normal, "x", "z", radius, width);
          uvs[j + 1] = 1 - getUv(faceDirVector, normal, "z", "x", radius, depth);
          break;
        case 4:
          faceDirVector.set(0, 0, 1);
          uvs[j + 0] = 1 - getUv(faceDirVector, normal, "x", "y", radius, width);
          uvs[j + 1] = 1 - getUv(faceDirVector, normal, "y", "x", radius, height);
          break;
        case 5:
          faceDirVector.set(0, 0, -1);
          uvs[j + 0] = getUv(faceDirVector, normal, "x", "y", radius, width);
          uvs[j + 1] = 1 - getUv(faceDirVector, normal, "y", "x", radius, height);
          break;
      }
    }
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param {Object} data - A JSON object representing the serialized geometry.
   * @returns {RoundedBoxGeometry} A new instance.
   */
  static fromJSON(data) {
    return new _RoundedBoxGeometry(
      data.width,
      data.height,
      data.depth,
      data.segments,
      data.radius
    );
  }
};

// kit.js
var PI = Math.PI;
var TAU = 2 * PI;
var V = (...x) => new Vector3(...x);
var clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
var mix = (a, b, x) => a + (b - a) * x;
function ramp(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function random(seed = 1001) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}
var rng = random(163);
var group = (parent, x = 0, y = 0, z = 0) => {
  const g = new Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
var standard = (color, metalness = 0.1, roughness = 0.6, options = {}) => new MeshStandardMaterial({ color, metalness, roughness, ...options });
var basic = (color, intensity = 1, options = {}) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity), ...options });
function mesh(parent, geometry, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.receiveShadow = mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial;
  m.castShadow = !!mat.userData.cast;
  parent.add(m);
  return m;
}
var box = (p, m, x, y, z, w, h, d, r = 0) => mesh(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d), m, x, y, z);
var cyl = (p, m, x, y, z, r, h, axis = "y", n = 24, rt = r) => mesh(
  p,
  new CylinderGeometry(rt, r, h, n),
  m,
  x,
  y,
  z,
  axis === "z" ? PI / 2 : 0,
  0,
  axis === "x" ? PI / 2 : 0
);
var ring = (p, m, x, y, z, r, t, flat = false, n = 64) => mesh(p, new TorusGeometry(r, t, 8, n), m, x, y, z, flat ? PI / 2 : 0);
function plane(p, m, x, y, z, w, h, rx = 0, ry = 0, rz = 0) {
  return mesh(p, new PlaneGeometry(w, h), m, x, y, z, rx, ry, rz);
}
function slab(p, m, x, y, z, w, h, d, c = 0.12, b = 0.025) {
  const s = new Shape(), a = w * 0.5, f = h * 0.5;
  s.moveTo(-a + c, -f);
  s.lineTo(a - c, -f);
  s.lineTo(a, -f + c);
  s.lineTo(a, f - c);
  s.lineTo(a - c, f);
  s.lineTo(-a + c, f);
  s.lineTo(-a, f - c);
  s.lineTo(-a, -f + c);
  s.closePath();
  const geo = new ExtrudeGeometry(s, {
    depth: d - 2 * b,
    steps: 1,
    bevelEnabled: !!b,
    bevelSegments: 2,
    bevelSize: b,
    bevelThickness: b
  });
  geo.translate(0, 0, -d * 0.5 + b);
  return mesh(p, geo, m, x, y, z);
}
function pipe(p, m, points, r, n = 32) {
  return mesh(p, new TubeGeometry(new CatmullRomCurve3(points.map((a) => V(...a))), n, r, 8), m);
}
function pack(parent) {
  const clusters = /* @__PURE__ */ new Map();
  for (const o of [...parent.children]) {
    if (!o.isMesh || o.isReflector || o.material.transparent || o.userData.dynamic) continue;
    if (!clusters.has(o.material)) clusters.set(o.material, []);
    clusters.get(o.material).push(o);
  }
  for (const [m, objects] of clusters) {
    if (objects.length === 1) continue;
    const parts = objects.map((o) => {
      o.updateMatrix();
      const a = o.geometry;
      const geo = a.index ? a.toNonIndexed() : a;
      geo.applyMatrix4(o.matrix);
      parent.remove(o);
      return geo;
    });
    mesh(parent, mergeGeometries(parts), m);
    for (const g of parts) g.dispose();
  }
  return parent;
}
function paint(w, h, draw, color = true) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d", { willReadFrequently: true }), w, h);
  const map = new CanvasTexture(canvas);
  if (color) map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function aged(ctx, w, h, strength = 1) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = rng();
    d[i + 3] *= n < 0.037 * strength ? 0.06 : 1 - n * strength * 0.2;
  }
  ctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < w * h / 420 * strength; i++) {
    const x = rng() * w, y = rng() * h;
    ctx.fillStyle = "rgba(0,0,0," + (0.25 + rng() * 0.7) + ")";
    ctx.fillRect(x, y, rng() * rng() * 13 + 1, rng() * 2.5 + 0.4);
  }
  ctx.restore();
}
function label(str, wide = 5, fg = "#e9ebde", bg = "", weight = 800, wear = 0.3, face = "Arial, sans-serif") {
  return paint(Math.ceil(wide * 150), 150, (c, w, h) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = fg;
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.font = weight + " 130px " + face;
    c.translate(w / 2, h / 2 + 6);
    c.scale((w - 24) / c.measureText(str).width, 1);
    c.fillText(str, 0, 0);
    if (wear) aged(c, w, h, wear);
  });
}
function decal(p, map, x, y, z, w, h, ry = 0, rx = 0, tint = 16777215, options = {}) {
  return plane(
    p,
    standard(tint, 0.18, 0.63, { map, transparent: true, depthWrite: false, ...options }),
    x,
    y,
    z,
    w,
    h,
    rx,
    ry
  );
}
function radial(stops, size = 128) {
  return paint(size, size, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [k, v] of stops) g.addColorStop(k, "rgba(255,255,255," + v + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
var bloomMap = radial([
  [0, 1],
  [0.06, 0.68],
  [0.2, 0.2],
  [0.45, 0.064],
  [0.8, 9e-3],
  [1, 0]
]);
function halo(p, color, x, y, z, w, h, power, map = bloomMap) {
  const mat = new SpriteMaterial({
    map,
    color,
    opacity: power,
    fog: false,
    blending: AdditiveBlending,
    depthWrite: false
  });
  const s = new Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(w, h, 1);
  p.add(s);
  return s;
}
var shadowMap = radial([
  [0, 1],
  [0.36, 0.72],
  [0.7, 0.2],
  [1, 0]
]);
function shade(p, x, y, z, w, d, opacity = 0.6, hex = 263689) {
  return plane(
    p,
    basic(hex, 1, { map: shadowMap, transparent: true, depthWrite: false, opacity }),
    x,
    y,
    z,
    w,
    d,
    -PI / 2
  );
}
var lut = Float32Array.from({ length: 256 * 256 }, rng);
function noise(x, y, n) {
  x *= n;
  y *= n;
  let i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  a *= a * (3 - 2 * a);
  b *= b * (3 - 2 * b);
  const k = n - 1, ix = i & k, iy = (j & k) << 8, nx = i + 1 & k, ny = (j + 1 & k) << 8;
  return mix(mix(lut[iy + ix], lut[iy + nx], a), mix(lut[ny + ix], lut[ny + nx], a), b);
}
function fbm(x, y) {
  return noise(x, y, 4) * 0.4 + noise(x, y, 8) * 0.25 + noise(x, y, 16) * 0.16 + noise(x, y, 32) * 0.1 + noise(x, y, 64) * 0.06 + noise(x, y, 128) * 0.03;
}
function surface(type, n = 512) {
  const values = new Float32Array(n * n), rgb = new Uint8ClampedArray(n * n * 4);
  const stone = type === "concrete", steel = type === "steel";
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const u = x / n, v = y / n;
      const cloud = fbm(u, v) - 0.5, streak = noise(12 * u, v, 16) - 0.5, grain = rng() - 0.5;
      const pores = rng() > (stone ? 0.968 : 0.997) ? rng() : 0;
      const mottle = noise(u, v, 128) - 0.5, bands = noise(4 * u, v, 8) - 0.5;
      let a = stone ? 190 + cloud * 129 + grain * 52 + streak * 29 + bands * 43 + mottle * 49 - pores * 136 : steel ? 194 + cloud * 150 + grain * 54 + streak * 35 + bands * 28 + mottle * 34 - pores * 119 : 210 + cloud * 65 + grain * 55 + mottle * 35;
      const rust = steel ? clamp((cloud + bands * 0.24 - 0.17) * 4) : 0;
      rgb[i * 4] = a + rust * 24;
      rgb[i * 4 + 1] = a - rust * 41;
      rgb[i * 4 + 2] = a - rust * 79;
      rgb[i * 4 + 3] = 255;
      values[i] = stone ? cloud * 0.7 + streak * 0.07 + grain * 0.38 - pores * 1.5 + mottle * 0.37 : steel ? cloud * 0.62 + grain * 0.1 + streak * 0.065 - pores : grain * 0.34;
    }
  const map = paint(n, n, (c) => {
    const im = c.createImageData(n, n);
    im.data.set(rgb);
    c.putImageData(im, 0, 0);
    if (steel)
      for (let i = 0; i < 480; i++) {
        c.fillStyle = rng() > 0.5 ? "#ffeddd38" : "#261b1a41";
        c.fillRect(rng() * n, rng() * n, rng() * 9 + 0.5, rng() * 2 + 0.3);
      }
  });
  const normalMap = paint(
    n,
    n,
    (c) => {
      const im = c.createImageData(n, n), d = im.data;
      for (let y = 0, i = 0; y < n; y++)
        for (let x = 0; x < n; x++, i++) {
          const dx = values[y * n + (x + n - 1) % n] - values[y * n + (x + 1) % n], dy = values[(y + 1) % n * n + x] - values[(y + n - 1) % n * n + x];
          const div = 127 / Math.hypot(1, dx, dy);
          d[i * 4] = 128 + dx * div;
          d[i * 4 + 1] = 128 + dy * div;
          d[i * 4 + 2] = 128 + div;
          d[i * 4 + 3] = 255;
        }
      c.putImageData(im, 0, 0);
    },
    false
  );
  for (const t of [map, normalMap]) t.wrapS = t.wrapT = RepeatWrapping;
  return { map, normalMap };
}
function materials() {
  const concrete = surface("concrete", 1024), steel = surface("steel"), velvet = surface("velvet", 256);
  const metal = (c, m = 0.68, r = 0.46, n = 0.6) => standard(c, m, r, { ...steel, normalScale: new Vector2(n, n) });
  const M2 = {
    concrete: standard(10790306, 0.08, 0.86, { ...concrete, normalScale: new Vector2(1.34, 1.34) }),
    cast: metal(6779514, 0.54, 0.52, 0.86),
    dark: metal(3160384, 0.56, 0.53),
    black: metal(1515043, 0.48, 0.62),
    steel: metal(10332329, 0.74, 0.36),
    edge: standard(8885916, 0.8, 0.29),
    chrome: standard(13687261, 0.89, 0.2),
    ochre: metal(15045421, 0.34, 0.53),
    red: metal(11940382, 0.39, 0.45),
    rubber: standard(1053464, 0.02, 0.72),
    white: basic(13363967, 3.2),
    redHot: basic(16712960, 3.2, { fog: false }),
    amber: basic(16739603, 2.5),
    velvet: standard(7542833, 0.01, 0.97, { ...velvet, normalScale: new Vector2(0.42, 0.42) })
  };
  M2.cast.userData.cast = M2.steel.userData.cast = M2.dark.userData.cast = true;
  return M2;
}

// story.js
var Z = -11.5;
var TOP = 0.68;
var END = 56;
var GATHER = 52;
var THUMP = 52.95;
var ASCEND = 53 + 5 / 60;
var BLACK = 55.8;
var LOCKS = [7.36, 8.66, 9.93, 11.19];
var PUNCH = 14.23;
var WIDE = 15.75;
var WALK = 16.1;
var STRIDE = 0.39;
var PACE = 0.625;
var STOP = WALK + 10 * PACE;
var RISE = 22.55;
var LAUNCH = 25.4;
var SKY = 27;
var ledge = 1.365;
var stepHeight = (k) => TOP * (1 - clamp((k - 3) / 4));
var ground = (z) => stepHeight(4 + Math.floor((z - ledge) / STRIDE));
var walkPhase = (t) => clamp((t - WALK) / PACE, 0, 10);
function spline(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  const i = keys.findIndex((k) => k[0] > t);
  if (i < 0) return keys.at(-1).slice(1);
  const a = keys[i - 1], b = keys[i], pre = keys[Math.max(i - 2, 0)], post = keys[Math.min(i + 1, keys.length - 1)];
  const d = b[0] - a[0], u = (t - a[0]) / d;
  return a.slice(1).map((p, j) => {
    j++;
    const q = b[j], m = (q - pre[j]) / (b[0] - pre[0]), n = (post[j] - p) / (post[0] - a[0]);
    return q === p ? p : mix(p, q, u * u * (3 - 2 * u)) + d * u * (1 - u) * (m * (1 - u) - n * u);
  });
}
function feetAt(t) {
  const phase = walkPhase(t), i = Math.min(9, Math.floor(phase)), u = phase - i;
  return [1, -1].map((side, j) => {
    const stepping = i % 2 === j, a = stepping ? Math.max(0, i - 1) : i, b = stepping ? Math.min(i + 1, 9) : i;
    const lift = stepping ? Math.sin(PI * u) ** 1.6 : 0;
    return {
      z: STRIDE * mix(a, b, ramp(0.06, 0.962, u)),
      y: mix(stepHeight(a), stepHeight(b), ramp(0.43, 1, u)) + 0.126 * lift,
      lift,
      side
    };
  });
}
var endZ = Z + STRIDE * 9;
var skyY = 12;
function journey(t) {
  const phase = walkPhase(t);
  if (t <= WALK) return V(0, TOP, Z);
  if (t < STOP) {
    const i = Math.min(9, Math.floor(phase)), u = phase - i;
    const progress = phase < 1 ? 0.5 * phase * phase : phase > 9 ? 9 - 0.5 * (10 - phase) ** 2 : phase - 0.5;
    const fall = stepHeight(i) + (stepHeight(i + 1) - stepHeight(i)) * ramp(0.12, 0.966, u);
    const bob = 0.034 * Math.sin(u * PI) ** 2 - 0.05 * ramp(0, 0.74, phase) * (1 - ramp(9.24, 10, phase));
    return V(-0.037 * Math.sin(PI * phase), fall + bob, Z + STRIDE * progress);
  }
  if (t < SKY) {
    const u = clamp((t - LAUNCH) / (SKY - LAUNCH));
    return V(
      0,
      1.5 * ramp(RISE, 24.74, t) + 0.075 * Math.sin((t - 23.12) * 3) * ramp(23, 24, t) - 0.138 * ramp(25, 25.39, t) + 19 * u ** 2.47,
      endZ + 0.52 * u * u
    );
  }
  const settle = ramp(31.4, 34.5, t);
  return V(
    0,
    skyY + Math.sin(t * 2.13) * 0.094 + 1.6 * ramp(27, 28.43, t) - 1.6 * ramp(29, 32.34, t) + 0.08 * settle,
    0
  );
}
var origin = journey(ASCEND).add(V(0, 0.99, 0));
function flightHeight(t) {
  const u = clamp(t - ASCEND, 0, BLACK - ASCEND);
  return 14.5 * u * (1 - Math.exp(-3.9 * u)) + u * u * (9.7 + 2 * u);
}
var distanceFlown = (t) => {
  const d = clamp(t - SKY, 0, 7.4);
  return 18 * (d - (d > 4.4 ? (d - 4.4) ** 2 / 6 : 0));
};
var TURN = 36;
var DETAIL = 39.04;
var RAISE = 39.83;
var RETURN = 41.69;
var SWEEP = 42.17;
var CAST = 42.52;
var HIT = 42.81;
var SPLIT = 43.54;
var CUT = 43.72;
var WIDE_RETURN = 45.63;
var GROUND = 47.36;
var BEARING = 1.649;
var DIST = 124;
var FINAL_AZ = 1.239;
var FINAL_RADIUS = 6.52;
var bearingVector = (a, r = 1) => V(r * Math.sin(a), 0, r * Math.cos(a));
var aimAt = (t) => 0.698 * ramp(31.61, 34.54, t) + (BEARING - 0.74) * ramp(36.39, 38.98, t);
var raise = (t) => ramp(RAISE, 41.42, t) * (1 - ramp(43.79, 46.22, t));
var slash = (t) => ramp(SWEEP, CAST + 0.097, t);
var burstAt = (t, start, k) => t >= start ? Math.exp(-(t - start) * k) : 0;

// mandate.js
var add = {
  blending: AdditiveBlending,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  fog: false
};
function filament(parent, n, color) {
  const g = new BufferGeometry(), uv = [], tri = [];
  const pos = new BufferAttribute(new Float32Array(n * 6), 3);
  const tangent = new BufferAttribute(new Float32Array(n * 6), 3);
  for (let i = 0; i < n; i++) {
    const j = i * 2;
    uv.push(i / (n - 1), -1, i / (n - 1), 1);
    if (i) tri.push(j - 2, j - 1, j, j - 1, j + 1, j);
  }
  g.setAttribute("position", pos);
  g.setAttribute("direction", tangent);
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(tri);
  const u = {
    ink: { value: new Color(color) },
    intensity: { value: 0 },
    width: { value: 1 },
    progress: { value: 1 }
  };
  const m = new ShaderMaterial({
    ...add,
    uniforms: u,
    vertexShader: `attribute vec3 direction; uniform float width; varying vec2 v;
      void main(){
        v=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 q=(modelViewMatrix*vec4(direction,0.)).xyz;
        vec2 normal=vec2(-q.y,q.x)/max(.00001,length(q.xy));
        float h=.28+.72*sin(uv.x*3.14159);
        p.xy+=normal*h*width*uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec2 v;uniform vec3 ink;uniform float intensity,progress;
      void main(){
        float x=abs(v.y);
        float core=1.-smoothstep(.0,.084+fwidth(v.y)*.65,x);
        float bloom=.49*exp(-x*6.)+.037*(1.-x);
        float f=(1.-smoothstep(progress-.054,progress,v.x))*smoothstep(0.,.073,v.x);
        gl_FragColor=vec4((ink*vec3(2.,2.2,2.)+.34)*core+ink*bloom,intensity*f);
      }`
  });
  const o = mesh(parent, g, m);
  o.frustumCulled = false;
  const a = Array.from({ length: n }, () => V());
  const direction = V();
  return (power, width, path, progress = 1) => {
    o.visible = power > 1e-3;
    if (!o.visible) return;
    u.intensity.value = power;
    u.width.value = width;
    u.progress.value = progress;
    if (!path) return;
    for (let i = 0; i < n; i++) path(a[i], i / (n - 1), i);
    for (let i = 0; i < n; i++) {
      const p = a[i];
      direction.subVectors(a[Math.min(i + 1, n - 1)], a[Math.max(0, i - 1)]);
      for (let j = i * 2; j < i * 2 + 2; j++) {
        pos.setXYZ(j, p.x, p.y, p.z);
        tangent.setXYZ(j, direction.x, direction.y, direction.z);
      }
    }
    pos.needsUpdate = tangent.needsUpdate = true;
  };
}
function gesture(scene2, hero2) {
  const root = group(scene2), forward = bearingVector(BEARING), left = bearingVector(BEARING + PI * 0.5);
  const rng2 = random(8732);
  const track = [];
  for (let i = 0; i <= 100; i++) {
    hero2.update(41.83 + i * 0.01, "");
    track.push(hero2.palm);
  }
  const hand = (t) => {
    const u = clamp((t - 41.83) * 100, 0, 99.9999), i = Math.floor(u);
    return track[i].clone().lerp(track[i + 1], u - i);
  };
  const flash = halo(root, 16759101, 0, 0, 0, 0.95, 0.95, 0.8);
  const heart = halo(root, 16768128, 0, 0, 0, 0.257, 0.257, 1);
  const streak = halo(root, 16759869, 0, 0, 0, 1.9, 0.102, 1);
  const glow = new PointLight(16756022, 0, 2.7, 1.7);
  root.add(glow);
  const wisps = Array.from({ length: 8 }, () => filament(root, 58, 16751129));
  const stream = Array.from({ length: 11 }, () => filament(root, 68, 16749584));
  const crescent = Array.from({ length: 4 }, () => filament(root, 76, 16755242));
  const golden = halo(root, 16755748, 0, 0, 0, 1, 1, 1);
  const spots = new BufferGeometry(), seeds = [];
  for (let i = 0; i < 439; i++) seeds.push(rng2(), rng2(), rng2());
  spots.setAttribute("position", new Float32BufferAttribute(seeds, 3));
  const units = { time: { value: 0 }, gain: { value: 1 }, sweep: { value: 0 } };
  const dust = new Points(
    spots,
    new ShaderMaterial({
      ...add,
      uniforms: units,
      vertexShader: `uniform float time,gain,sweep; varying float f;
    void main(){
      float f0=fract(position.x-time*(.46+.25*position.z));
      float a=position.y*45.+time*(2.3+position.x)+f0*3.;
      float r=(.064+f0*f0*(.272+.413*position.z))*(1.+1.67*sweep);
      vec3 p=r*vec3(sin(a),position.z*1.86-1.,cos(a));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      f=gain*(1.-abs(f0-.5)*1.92)*(.65+.35*sin(time*11.+position.z*62.));
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((4.+position.z*11.)/max(.26,-mv.z),1.4,12.);
    }`,
      fragmentShader: `varying float f; void main(){
      float q=max(0.,1.-length(gl_PointCoord-.5)*2.);
      gl_FragColor=vec4(vec3(6.4,2.59,.246),f*q*q*q);
    }`
    })
  );
  root.add(dust);
  dust.frustumCulled = false;
  const contact = forward.clone().multiplyScalar(DIST - 25);
  contact.y = 38.9;
  const move = (t) => {
    const u = clamp((t - CAST) / (HIT - CAST));
    const p = hand(Math.min(t, CAST));
    p.lerp(contact, (Math.exp(4.118 * u) - 1) / (Math.exp(4.118) - 1));
    return p;
  };
  return (t) => {
    root.visible = t > 39.78 && t < 43.47;
    if (!root.visible) return;
    const f = ramp(39.841, 41.382, t), power = f * (1 - ramp(CAST, 42.973, t)), s = ramp(SWEEP, CAST, t);
    const p = hero2.palm;
    flash.position.copy(p);
    heart.position.copy(p);
    streak.position.copy(p);
    glow.position.copy(p);
    const hit = burstAt(t, CAST, 13);
    flash.material.opacity = power * (0.896 + 0.748 * s + 0.064 * Math.cos(t * 18));
    heart.material.opacity = power * 2.54;
    streak.material.opacity = power * (0.29 + hit * 1.96 + 0.15 * Math.sin(t * 15.3));
    glow.intensity = power * (0.461 + 1.13 * s);
    dust.position.copy(p);
    units.time.value = t;
    units.gain.value = power;
    units.sweep.value = s;
    wisps.forEach((stroke, j) => {
      stroke(power * (0.39 + 0.104 * (j % 4)), 0.019 + 6e-3 * (j % 3), (x, u2) => {
        const phi = j * 2.78 + u2 * 4.313 + t * 3.49;
        const radius = 0.069 + u2 * 0.21 + 0.053 * Math.cos(t * 6.21 + j * 3.91);
        x.copy(p).addScaledVector(left, Math.cos(phi) * radius);
        x.addScaledVector(forward, Math.sin(phi) * radius);
        x.y += u2 * (0.284 * Math.sin(1.87 * j) - 0.119) - 0.032 + Math.sin(phi) * 0.082;
      });
    });
    const flying = ramp(SWEEP - 0.047, CAST - 0.019, t) * (1 - ramp(HIT - 0.021, HIT + 0.112, t));
    const u = clamp((t - CAST) / (HIT - CAST)), front = move(t);
    const size = 0.273 + 9.9 * u * u * u;
    golden.position.copy(front);
    golden.material.opacity = 1.723 * flying;
    golden.scale.set(size * 1.728, size * 1.123, 1);
    crescent.forEach((stroke, j) => {
      stroke(flying * (1.44 - j * 0.369), size * (0.126 + j * 0.029), (x, v) => {
        const d = (v - 0.5) * 2;
        x.copy(front).addScaledVector(left, size * (d * 0.811 + 0.029 * j - 0.199 * d * d));
        x.y += size * (d * 0.654 + 0.253 * d * d - 0.032 * j);
        x.addScaledVector(forward, -size * (0.421 * d * d + j * 0.019));
      });
    });
    stream.forEach((stroke, j) => {
      const k = 1 - j * 0.079, phase = j * 2.473;
      stroke(flying * k * (j < 3 ? 1.362 : 0.668), (0.042 + j * 4e-3) * (1 + u * u * 1.293), (x, v) => {
        const d = 1 - v;
        const v0 = t - d * (0.229 + 0.013 * j) * (1 - u * 0.743);
        const r = 2e-3 + j * 0.016 * (0.143 + d + u * u * 5.1);
        x.copy(move(v0)).addScaledVector(left, r * Math.cos(phase + d * 4.497));
        x.addScaledVector(forward, Math.sin(d * 4.89 + phase) * r * 0.787);
        x.y += Math.sin(phase + d * 3.29) * r;
      });
    });
  };
}
function rifts(root) {
  const rng2 = random(2318), arcs = [];
  function arc(a, b, width, start, duration, level = 0) {
    let points = [a, b];
    const dist = a.distanceTo(b);
    for (let j = 0; j < (level ? 4 : 6); j++) {
      const out = [points[0]];
      for (let k = 1; k < points.length; k++) {
        const mid = points[k - 1].clone().lerp(points[k], 0.5);
        const q = dist * 0.247 / 2.008 ** j;
        mid.add(V((rng2() - 0.5) * q, (rng2() - 0.5) * q, (rng2() - 0.5) * q));
        out.push(mid, points[k]);
      }
      points = out;
    }
    const stroke = filament(root, points.length, 16755532);
    stroke(1, width, (p, u, i) => p.copy(points[i]));
    arcs.push({ stroke, width, start, duration, phase: rng2() * 9 });
    if (!level)
      for (let j = 0; j < 7; j++) {
        const t = 0.21 + j * 0.085;
        const p = points[Math.floor(t * (points.length - 1))];
        const end = p.clone().lerp(b, 0.384);
        end.x += dist * (rng2() - 0.5) * 0.52;
        end.y += (rng2() - 0.62) * dist * 0.464;
        if (a.y < 18) end.y = 4.48 + rng2() * 2.56;
        arc(p, end, width * (0.206 + rng2() * 0.387), start + 0.121 * t, duration * 0.758, level + 1);
      }
  }
  for (const s of [-1, 1]) {
    arc(V(1, 49, 2), V(s * 113, 102, -4), 1.212, SPLIT + 0.013 + s * 0.016, 1.46);
    arc(V(4, 63, 2), V(s * 39, 138, 8), 0.967, HIT + 0.27, 0.868);
    arc(V(2, 29, 9), V(s * 95, 59, 3), 0.75, 44.48 + 0.09 * s, 1.092);
    arc(V(0, 8.8, 0), V(s * 63, 5.7, -76), 1.14, GROUND + 0.064 * s, 1.273);
    arc(V(s * 9, 8, 0), V(s * 104, 14, -17), 1.365, GROUND + 0.153, 1.207);
  }
  return (t) => {
    for (const { stroke, width, start, duration, phase } of arcs) {
      const age = (t - start) / duration;
      const f = age < 0 ? 0 : (1 - ramp(0.082, 1, age)) * (0.734 + 0.108 * Math.sin(44 * t + phase));
      stroke(1.534 * f, width, null, clamp(age * 5.98));
    }
  };
}
function mandate(scene2, hero2) {
  const hand = gesture(scene2, hero2);
  const scar = group(scene2, DIST * Math.sin(BEARING), 0, DIST * Math.cos(BEARING));
  scar.rotation.y = BEARING;
  const bolts = rifts(scar);
  return (t) => {
    hand(t);
    scar.visible = t >= HIT && t < 49.31;
    if (scar.visible) bolts(t);
  };
}

// vault.js
var releaseTimes = [0, 0.052, 0.11];
var opening = [
  [0.095, 1.31],
  [0.661, 1.883],
  [1.258, 2.517]
];
var ink = "#ece8d9";
function caution(aspect = 4, across = false) {
  const scale = 112;
  return paint(across ? scale * aspect : scale, across ? scale : scale * aspect, (c, w, h) => {
    c.fillStyle = "#14191d";
    c.fillRect(0, 0, w, h);
    if (across) {
      c.translate(w, 0);
      c.rotate(PI / 2);
    }
    c.fillStyle = "#ffb834";
    for (let i = -1; i <= aspect + 1; i++) {
      const y = i * scale * 1.16;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(112, y - 90);
      c.lineTo(112, y - 28);
      c.lineTo(0, y + 62);
      c.fill();
    }
    aged(c, w, h, 1.15);
  });
}
function stencilledID() {
  return paint(1536, 700, (c, w, h) => {
    function oct(x, y, w2, h2, k) {
      c.moveTo(x + k, y);
      c.lineTo(x + w2 - k, y);
      c.lineTo(x + w2, y + k);
      c.lineTo(x + w2, y + h2 - k);
      c.lineTo(x + w2 - k, y + h2);
      c.lineTo(x + k, y + h2);
      c.lineTo(x, y + h2 - k);
      c.lineTo(x, y + k);
      c.closePath();
    }
    c.fillStyle = ink;
    for (const x of [8, 574]) {
      c.beginPath();
      oct(x, 8, 481, 684, 88);
      oct(x + 158, 134, 165, 432, 22);
      c.fill("evenodd");
      c.clearRect(x + 230, 0, 19, 700);
    }
    c.beginPath();
    c.moveTo(1138, 125);
    c.lineTo(1347, 8);
    c.lineTo(1518, 8);
    c.lineTo(1518, 692);
    c.lineTo(1347, 692);
    c.lineTo(1347, 170);
    c.lineTo(1138, 271);
    c.fill();
    c.clearRect(0, 355, w, 12);
    aged(c, w, h, 1.13);
  });
}
function hazard() {
  return paint(320, 298, (c, w, h) => {
    c.beginPath();
    c.moveTo(160, 20);
    c.lineTo(303, 273);
    c.lineTo(17, 273);
    c.closePath();
    c.strokeStyle = "#ffae35";
    c.lineWidth = 16;
    c.lineJoin = "round";
    c.stroke();
    c.translate(160, 181);
    c.fillStyle = "#ffae35";
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(0, 0, 69, 0.025, PI / 3 - 0.025);
      c.arc(0, 0, 29, PI / 3 - 0.025, 0.025, true);
      c.fill();
      c.rotate(TAU / 3);
    }
    c.beginPath();
    c.arc(0, 0, 16, 0, TAU);
    c.fill();
    aged(c, w, h, 0.77);
  });
}
function half(map, side) {
  const m = map.clone();
  m.repeat.x = 0.5;
  m.offset.x = side > 0 ? 0.5 : 0;
  return m;
}
function vault(root, M2) {
  const frame = group(root), leaves = [], bolts = [];
  const number = stencilledID(), cautionMap = caution(10), railMap = caution(19, true), danger = hazard();
  const mark = label("K E T E R    C L A S S", 8, "#ffe5ce", "#992411", 900, 0.84);
  const id = label("CONTAINMENT CHAMBER 001 - KETER CLASS", 18, "#e7ebdf", "#151c21", 800, 0.43);
  const warning = label("CAUTION     //     AUTOMATIC   DOOR", 10, ink, "#10171a", 700, 0.8);
  const spec = label("HYD.  03   /   680 BAR", 6, ink, "#16191b", 700, 0.65);
  const locked = basic(16717318, 2.7);
  for (const s of [-1, 1]) {
    box(frame, M2.concrete, s * 4.7, 3, -0.99, 3.34, 6.2, 1.82);
    box(frame, M2.dark, s * 3.35, 2.45, 0.01, 0.73, 5.05, 0.86, 0.06);
    box(frame, M2.black, s * 3.83, 2.69, 0.05, 0.24, 5.44, 0.49);
    box(frame, M2.steel, s * 3.08, 2.46, 0.49, 0.13, 4.95, 0.15, 0.03);
    for (let i = 0; i < 12; i++) {
      const y = 0.28 + i * 0.39;
      cyl(frame, M2.black, s * 3.64, y, 0.45, 0.056, 0.054, "z", 6);
      cyl(frame, M2.edge, s * 3.64, y, 0.48, 0.026, 0.03, "z", 6);
    }
    for (const y of [1.225, 3.66]) {
      box(frame, M2.cast, s * 3.41, y, 0.46, 0.38, 2.34, 0.12, 0.036);
      decal(frame, cautionMap, s * 3.41, y, 0.523, 0.25, 2.25);
    }
    for (const x of [3.997, 4.185, 4.71]) {
      cyl(frame, x === 4.185 ? M2.red : M2.steel, s * x, 2.45, 0.245, 0.068, 4.95);
      for (const y of [0.22, 1.98, 3.1, 4.56]) cyl(frame, M2.dark, s * x, y, 0.245, 0.088, 0.078);
    }
    slab(frame, M2.cast, s * 4.44, 2.29, 0.366, 0.68, 1.17, 0.22, 0.07);
    decal(frame, danger, s * 4.44, 2.45, 0.479, 0.48, 0.45);
    decal(frame, label("HIGH VOLTAGE", 5, ink, "#161d21"), s * 4.44, 2.07, 0.479, 0.53, 0.12);
    for (const y of [1.84, 1.89, 1.94]) box(frame, M2.black, s * 4.44, y, 0.48, 0.48, 0.027, 0.023);
    for (let i = 0; i < 3; i++) {
      const y = 4.18 - 1.72 * i;
      const slider = group(root, s * 3.03, y, 0.54);
      const light = locked.clone();
      slab(frame, M2.black, s * 3.47, y, 0.51, 1.04, 0.58, 0.32, 0.095);
      slab(frame, M2.cast, s * 3.52, y, 0.685, 0.78, 0.39, 0.21, 0.07);
      box(frame, M2.black, s * 3.62, y, 0.796, 0.3, 0.157, 0.03, 0.012);
      for (let j = 0; j < 3; j++) box(frame, light, s * (3.544 + j * 0.078), y, 0.816, 0.045, 0.084, 0.02);
      cyl(slider, M2.chrome, s * -0.19, 0, 0, 0.105, 1.35, "x");
      for (let j = 0; j < 4; j++) cyl(slider, M2.black, s * (-0.4 - j * 0.064), 0, 0, 0.127, 0.024, "x");
      cyl(slider, M2.steel, s * -0.82, 0, 0, 0.169, 0.28, "x");
      cyl(slider, M2.ochre, s * -0.82, 0, 0, 0.172, 0.105, "x");
      slab(slider, M2.dark, s * -0.99, 0, 0, 0.24, 0.41, 0.38, 0.055);
      cyl(slider, M2.edge, s * -0.99, 0, 0.196, 0.095, 0.04, "z", 8);
      pack(slider);
      bolts.push({ s, i, slider, light });
    }
    box(frame, M2.black, s * 2.99, 2.4, -1, 0.12, 4.86, 2.25);
    for (let j = 0; j < 3; j++) {
      box(frame, M2.cast, s * 2.91, 2.37, -0.35 - j * 0.72, 0.12, 4.84, 0.19);
      box(frame, M2.white, s * 2.83, 2.37, -0.35 - j * 0.72, 0.024, 3.94, 0.05);
    }
    const gate = group(root, 0, 0, 0);
    box(gate, M2.black, s * 1.525, 2.42, -0.055, 3.052, 5.02, 0.4);
    slab(gate, M2.cast, s * 1.5, 2.43, 0.188, 2.88, 4.69, 0.175, 0.165);
    slab(gate, M2.black, s * 1.095, 2.43, 0.275, 2.07, 3.82, 0.072, 0.2, 0.012);
    slab(gate, M2.steel, s * 1.081, 2.43, 0.312, 2.016, 3.74, 0.077, 0.18, 0.011);
    slab(gate, M2.cast, s * 1.079, 2.43, 0.356, 1.935, 3.65, 0.042, 0.15, 7e-3);
    box(gate, M2.black, s * 0.039, 2.435, 0.316, 0.067, 4.82, 0.184, 0.015);
    for (const y of [0.35, 4.51]) {
      box(gate, M2.dark, s * 1.06, y, 0.33, 1.93, 0.18, 0.135, 0.024);
      for (let i = 0; i < 9; i++) cyl(gate, M2.edge, s * (0.19 + 0.216 * i), y, 0.404, 0.032, 0.02, "z", 6);
    }
    for (const y of [0.78, 4.09]) {
      for (let i = 0; i < 8; i++) box(gate, M2.dark, s * (0.21 + i * 0.179), y, 0.383, 0.118, 0.033, 0.019);
    }
    for (const y of [1.59, 3.31]) {
      slab(gate, M2.dark, s * 2.553, y, 0.295, 0.62, 1.13, 0.146, 0.08);
      for (let i = 0; i < 7; i++) {
        box(gate, M2.black, s * 2.55, y - 0.38 + i * 0.123, 0.376, 0.45, 0.068, 0.046);
        box(gate, M2.steel, s * 2.55, y - 0.357 + i * 0.123, 0.405, 0.42, 0.022, 0.04);
      }
    }
    for (const y of [0.74, 2.46, 4.18]) {
      slab(gate, M2.dark, s * 2.265, y, 0.352, 0.79, 0.59, 0.119, 0.071);
      for (const b of [-1, 1]) cyl(gate, M2.chrome, s * 2.54, y + b * 0.18, 0.418, 0.04, 0.021, "z", 6);
    }
    for (const y of [1.06, 3.84])
      for (const x of [0.2, 1.86]) cyl(gate, M2.black, s * x, y, 0.38, 0.042, 0.024, "z", 8);
    decal(gate, half(number, s), s * 0.861, 2.805, 0.385, 1.722, 1.52);
    decal(gate, half(mark, s), s * 0.683, 1.683, 0.385, 1.366, 0.331);
    decal(gate, half(warning, s), s * 0.456, 1.244, 0.385, 0.912, 0.155);
    decal(gate, spec, s * 2.58, 4.57, 0.294, 0.53, 0.098);
    pack(gate);
    leaves.push({ s, gate, i: 0 });
    const cross = group(root, 0, 2.45 + s * 1.24, -0.647);
    box(cross, M2.dark, 0, 0, 0, 6.12, 2.5, 0.33);
    slab(cross, M2.steel, 0, 0, 0.165, 5.83, 2.26, 0.127, 0.24);
    slab(cross, M2.cast, 0, 0, 0.235, 5.68, 2.12, 0.059, 0.22, 0.011);
    decal(cross, railMap, 0, -s * 0.919, 0.267, 5.08, 0.24);
    for (const j of [-1, 1]) {
      box(cross, M2.dark, j * 1.66, 0, 0.263, 0.34, 1.53, 0.113, 0.015).rotation.z = s * j * 1;
      for (let k = 0; k < 4; k++) box(cross, M2.black, j * (2.18 + k * 0.157), s * 0.28, 0.275, 0.08, 0.62, 0.055);
    }
    for (let j = 0; j < 8; j++) cyl(cross, M2.edge, (j - 3.5) * 0.57, s * 0.89, 0.27, 0.049, 0.055, "z", 6);
    box(cross, M2.redHot, 0, -s * 1.171, 0.193, 5.61, 0.025, 0.069);
    pack(cross);
    leaves.push({ s, gate: cross, i: 1 });
    const inner = group(root, 0, 0, -1.45);
    box(inner, M2.black, s * 1.53, 2.46, 0, 3.07, 5.03, 0.4);
    slab(inner, M2.steel, s * 1.53, 2.46, 0.195, 2.91, 4.79, 0.13, 0.19);
    for (let i = 0; i < 4; i++) {
      slab(inner, M2.dark, s * 1.6, 0.769 + 1.131 * i, 0.286, 2.32, 1.04, 0.088, 0.133);
      box(inner, M2.cast, s * 1.59, 0.769 + 1.131 * i, 0.338, 2.06, 0.153, 0.056, 0.02);
    }
    box(inner, M2.white, s * 0.132, 2.44, 0.292, 0.062, 4.59, 0.086);
    for (let i = 0; i < 5; i++) {
      cyl(inner, M2.dark, s * 0.54, 0.69 + i * 0.876, 0.369, 0.165, 0.07, "z");
      cyl(inner, M2.edge, s * 0.54, 0.69 + i * 0.876, 0.41, 0.093, 0.035, "z", 8);
    }
    pack(inner);
    leaves.push({ s, gate: inner, i: 2 });
  }
  box(frame, M2.concrete, 0, 5.57, -1, 6.36, 1.44, 1.88);
  box(frame, M2.black, 0, 5.204, 0.058, 7.5, 0.826, 0.949, 0.07);
  slab(frame, M2.steel, 0, 5.205, 0.562, 6.15, 0.565, 0.153, 0.099);
  decal(frame, id, 0, 5.205, 0.642, 5.97, 0.424);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      box(frame, M2.redHot, s * (3.225 + 0.134 * i), 5.21, 0.565, 0.059, 0.321, 0.047).rotation.z = -0.33;
    box(frame, M2.dark, s * 3.84, 1.39, 0.39, 0.23, 1.92, 0.206, 0.038);
    box(frame, M2.white, s * 3.84, 1.4, 0.51, 0.072, 1.71, 0.033);
    halo(frame, 11726335, s * 3.84, 1.4, 0.568, 0.84, 2.29, 0.29);
  }
  pack(frame);
  return (t) => {
    for (const { s, slider, i, light } of bolts) {
      const f = ramp(releaseTimes[i], releaseTimes[i] + 0.252, t);
      slider.position.x = s * (3.03 + 1.069 * f);
      light.color.set(f > 0.94 ? 10151935 : 16717318).multiplyScalar(f > 0.94 ? 1.45 : 3);
    }
    for (const { s, i, gate } of leaves) {
      const f = ramp(...opening[i], t);
      if (i === 1) gate.position.y = 2.45 + s * (1.24 + 2.72 * f);
      else gate.position.x = s * (3.38 * f);
    }
  };
}

// air.js
function cloudTexture(seed) {
  return paint(384, 384, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let y = 0, p = 0; y < h; y++)
      for (let x = 0; x < w; x++, p += 4) {
        const u = x / w, v = y / h;
        const dx = u - 0.5, dy = v - 0.5;
        const a = fbm(u + seed + 0.37, v), b = fbm(u, v + 0.43 + seed);
        const n = fbm(u * 0.85 + 0.45 * a + seed, v * 0.84 + 0.47 * b);
        const f = 0.56 * n + 0.2 * a + 0.16 * b + 0.08 * noise(u, v, 32);
        const k = ramp(0.505, 0.087, Math.hypot(dx, dy));
        const shade2 = 143 + 102 * ramp(0.22, 0.701, n * 0.66 + 0.34 * (1 - v));
        im.data[p] = shade2 - 7;
        im.data[p + 1] = shade2 + 1;
        im.data[p + 2] = shade2 + 12;
        im.data[p + 3] = 255 * k * (0.09 + 0.91 * ramp(0.27, 0.68, f));
      }
    c.putImageData(im, 0, 0);
  });
}
function motes(root, rng2) {
  const g = new BufferGeometry(), pos = [], attr = [];
  for (let i = 0; i < 1800; i++) {
    pos.push((rng2() - 0.5) * 9.5, 0.13 + rng2() * 5.43, -11 + rng2() * 29);
    attr.push(rng2(), rng2(), rng2());
  }
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("seed", new Float32BufferAttribute(attr, 3));
  const m = new ShaderMaterial({
    uniforms: { clock: { value: 0 }, fade: { value: 1 }, insight: { value: 0 } },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 seed;
      uniform float clock,insight;
      varying float vAlpha;
      void main(){
        vec3 a=position+.19*vec3(sin(clock*.54+seed.x*20.),sin(clock*.72+seed.y*23.),cos(clock*.36+seed.z*20.));
        vec4 mv=modelViewMatrix*vec4(a,1.);
        float d=-mv.z;
        vAlpha=(.16+.45*seed.z)*smoothstep(.64,2.1,d)*(1.-smoothstep(4.6,14.,d));
        vAlpha*=.65+.35*sin(seed.y*22.+clock*.86);
        vAlpha*=a.z<0.?insight*.47:1.;
        gl_PointSize=clamp((1.9+11.*seed.x*seed.x)/max(.33,d),1.,7.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vAlpha;
      uniform float fade;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.57,.7,.82,fade*vAlpha*(1.-smoothstep(.015,.5,d)));
      }`
  });
  const p = new Points(g, m);
  p.frustumCulled = false;
  root.add(p);
  return (t, clock2) => {
    m.uniforms.clock.value = clock2;
    m.uniforms.insight.value = ramp(1.65, 2.89, t);
    m.uniforms.fade.value = 1 - 0.71 * ramp(10.4, 14.3, t);
  };
}
function atmosphere(scene2) {
  const rng2 = random(119), root = group(scene2), clouds2 = group(root);
  const textures = [0.375, 1.18, 2.571].map(cloudTexture);
  const updateDust = motes(root, rng2), jets = [], drift = [];
  function puff() {
    const map = textures[Math.floor(rng2() * 3)];
    const m = new SpriteMaterial({ map, depthWrite: false, fog: false, transparent: true });
    const s = new Sprite(m);
    clouds2.add(s);
    s.renderOrder = 4;
    return s;
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const s = puff();
      const y = i % 4 === 0 ? 3.6 + rng2() * 1.36 : rng2() * 0.36;
      drift.push({
        s,
        x: (2.58 + rng2() * 1.27) * side,
        y,
        z: 0.74 + rng2() * 14.4,
        r: rng2() * 4.2 + 2.8,
        f: rng2() * 8
      });
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++) {
        const time = releaseTimes[i] + 0.287 + 0.04 * j;
        jets.push({
          s: puff(),
          side,
          time,
          duration: 0.8 + rng2() * 0.364,
          x: 3.06,
          y: 4.22 - 1.72 * i,
          z: 0.9,
          rise: rng2() * 0.67 - 0.32,
          range: -0.55 - rng2() * 0.81,
          swirl: rng2() * 4,
          growth: 0.452 + rng2() * 0.63,
          depth: rng2() * 0.93,
          level: 0.38
        });
      }
    for (let j = 0; j < 78; j++) {
      const core = j < 44, top = j > 67;
      const time = (core ? 0.123 : 1.15) + rng2() * (core ? 1.09 : 0.86);
      jets.push({
        s: puff(),
        side,
        time,
        duration: 1.14 + rng2() * 1.1,
        x: rng2() * 0.38,
        y: top ? 4.55 : core ? rng2() * 3.35 : 0.22 + rng2() * 1.21,
        z: core ? 0.75 : -0.82,
        rise: top ? -rng2() * 1.59 : (rng2() - 0.59) * 1.9,
        range: 1.88 + rng2() * 3.6,
        swirl: rng2() * TAU,
        growth: (top ? 2.26 : 2.86) + rng2() * 2.24,
        depth: 0.58 + rng2() * 1.92,
        level: 0.61 + rng2() * 0.301
      });
    }
  }
  return (t, clock2) => {
    updateDust(t, clock2);
    clouds2.visible = t < 5.16;
    if (!clouds2.visible) return;
    for (const { s, x, y, z, r, f } of drift) {
      s.position.set(
        x + 0.54 * Math.sin(f + clock2 * 0.22),
        y + 0.13 * Math.sin(f + clock2 * 0.33),
        z + 0.39 * Math.cos(f + clock2 * 0.18)
      );
      s.material.rotation = 0.27 * Math.sin(clock2 * 0.22 + f);
      s.material.opacity = (y < 1 ? 0.073 : 0.031) * (1 - ramp(1.1, 3.06, t));
      s.material.color.set(9021373);
      s.scale.set(r, r * (y < 1 ? 0.42 : 0.72), 1);
    }
    for (const { s, side, time, duration, x, y, z, rise, range, swirl, growth, depth, level } of jets) {
      const f = (t - time) / duration;
      s.visible = f > 0 && f < 1;
      if (!s.visible) continue;
      const u = 1 - Math.pow(1 - f, 2.87);
      s.position.set(
        side * (x + range * u + 0.12 * Math.sin(f * 7.1 + swirl)),
        y + rise * u + f * f * 0.43,
        z + depth * f
      );
      const size = 0.06 + growth * Math.pow(f, 0.57);
      s.scale.set(size * 1.32, size, 1);
      s.material.rotation = swirl + side * (f + 0.17 * Math.sin(f * 5.7 + swirl));
      s.material.opacity = level * ramp(0, 0.12, f) * (1 - ramp(0.31, 1, f)) * (1 - ramp(2.75, 4.19, t));
      s.material.color.setScalar(0.62 + f * 0.37);
    }
  };
}

// skybreak.js
function condensation(root, rng2) {
  const map = cloudTexture(77.516);
  const clouds2 = [];
  const levels = [
    [-0.69, 0.018, 6.26, 0.031, 83],
    [0.66, 0.094, 5.25, -0.096, 60],
    [2.48, 0.157, 3.98, 0.153, 43],
    [4.71, 0.207, 3.41, 0.104, 36]
  ];
  for (const [base, start, speed, tilt, n] of levels) {
    for (let i = 0; i < n; i++) {
      const a = TAU * (i + rng2()) / n, delay = start + rng2() * 0.024, size = 0.593 + rng2() * 0.731, scatter = speed * (0.79 + rng2() * 0.324), lift = rng2() - 0.5;
      const cloud = halo(root, i % 3 ? 16768944 : 12900351, 0, 0, 0, 1, 1, 0, map);
      cloud.material.rotation = tilt * (rng2() - 0.45) * 2 + 0.18 * lift;
      clouds2.push({ cloud, base, a, delay, size, scatter, lift, tilt });
    }
  }
  return (dt) => {
    for (const { cloud, base, a, delay, size, scatter, lift, tilt } of clouds2) {
      const age = dt - delay;
      cloud.visible = age > 0 && age < 0.784;
      if (!cloud.visible) continue;
      const r = 0.128 + scatter * (1 - Math.exp(-age * 2.597));
      const theta = a + 0.439 * age;
      const y = base + r * (lift * 0.114 + Math.cos(a) * tilt) + age * (lift - 0.26) + 0.054 * Math.sin(a * 6 + age * 21);
      cloud.position.set(r * Math.sin(theta), y, r * Math.cos(theta));
      const w = size * (0.287 + 2.016 * age + 0.199 * r);
      cloud.scale.set(w, w * (0.197 + age * 0.382 + 0.116 * lift), 1);
      cloud.material.opacity = (0.551 + 0.26 * lift) * ramp(0, 0.048, age) * (1 - ramp(0.063, 0.79, age));
    }
  };
}
function cinders(root, rng2) {
  const count = 1560, data = [], seeds = [];
  for (let i = 0; i < count; i++) {
    const a = TAU * rng2(), r = 0.191 + 3.886 * rng2() ** 1.3;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = rng2() * 2 - 1;
    for (let j = 0; j < 2; j++) {
      data.push(x, h, z);
      seeds.push(i / count, j);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(data, 3));
  g.setAttribute("sampleData", new Float32BufferAttribute(seeds, 2));
  const mat = new ShaderMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    uniforms: { elapsed: { value: 0 } },
    vertexShader: `
    attribute vec2 sampleData;
    uniform float elapsed;
    varying float heat;
    void main(){
      float seed=sampleData.x, trail=sampleData.y;
      float hot=fract(seed*183.619);
      float wait=fract(seed*393.71);
      float spiral=step(.59,seed);
      float age=elapsed-wait*(.048+.129*spiral)+.007;
      float t=max(0.,age-trail*(.006+.009*hot)*exp(-2.551*age));
      vec3 p=position;
      float r=(1.-exp(-t*4.58));
      if(spiral>.5){
        float a=seed*143.+t*(3.+8.*hot);
        float d=length(p.xz)*(.148+.315*t*t);
        p.xz=vec2(sin(a),cos(a))*d;
        p.y=p.y*.638-.37+t*(2.3+18.*hot)+9.*t*t;
      }else{
        p.xz*=.084+2.57*r;
        p.y=p.y*(.53+r*1.985)-1.83*t*t-.14;
      }
      heat=(.36+hot*hot*1.84)*smoothstep(.0,.018,age)*(1.-smoothstep(.14,.34+.62*hot,age))*(1.-trail*.896);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying float heat;
    void main(){gl_FragColor=vec4(vec3(3.87,1.69,.394),heat);}`
  });
  const lines = new LineSegments(g, mat);
  lines.frustumCulled = false;
  root.add(lines);
  return (dt) => {
    mat.uniforms.elapsed.value = dt;
  };
}
function highWake(root, rng2) {
  const geometry = new BufferGeometry(), attr = [];
  for (let i = 0; i < 732; i++) attr.push(rng2(), rng2(), rng2());
  geometry.setAttribute("position", new Float32BufferAttribute(attr, 3));
  const material = new ShaderMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    uniforms: { age: { value: 0 }, fade: { value: 0 } },
    vertexShader: `uniform float age,fade;
    varying float glow;
    void main(){
      float dt=fract(position.z+age*.946);
      float t=max(.0,age-.858*dt);
      float h=14.5*t*(1.-exp(-3.9*t))+t*t*(9.7+2.*t);
      float a=position.y*64.+dt*5.1;
      float r=(.071+position.x*.374)*(1.+dt*dt*12.);
      vec4 p=modelViewMatrix*vec4(r*cos(a),h-1.07-dt*.427,r*sin(a),1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp((18.+position.y*41.)/max(1.,-p.z),1.4,6.);
      glow=fade*pow(1.-dt,1.62)*smoothstep(.1,.43,t)*(.5+.5*sin(a*4.+t*13.));
    }`,
    fragmentShader: `varying float glow;void main(){
      float f=max(.0,1.-2.*length(gl_PointCoord-.5));
      gl_FragColor=vec4(vec3(5.76,2.215,.637),glow*f*f);
    }`
  });
  const dust = new Points(geometry, material);
  dust.frustumCulled = false;
  root.add(dust);
  const tail = Array.from({ length: 7 }, (_, i) => filament(root, 76, i === 0 ? 16772541 : 16758329));
  const glint = halo(root, 16762464, 0, 0, 0, 1, 1, 0);
  const flare = halo(root, 16767625, 0, 0, 0, 1, 1, 0);
  return (t, pos, dt) => {
    const strength = ramp(0.26, 0.621, dt) * (1 - 0.71 * ramp(2.22, 2.8, dt));
    const flareUp = ramp(0.591, 1.617, dt);
    material.uniforms.age.value = dt;
    material.uniforms.fade.value = strength * (1 - 0.26 * ramp(1.82, 2.71, dt));
    const streak = ramp(0.433, 0.921, dt);
    for (const [i, draw] of tail.entries()) {
      const width = i === 0 ? 0.148 + 21e-4 * pos : 0.032 + 72e-5 * pos;
      const energy2 = (i === 0 ? 1.139 : 0.337) * strength;
      const begin = Math.max(1.3, flightHeight(t - 0.621 - 0.038 * i + 0.316 * ramp(2.144, 2.798, dt)));
      const end = pos - 0.833;
      draw(energy2 * Number(end > begin), width, (p, u) => {
        const a = 1 - u, h = begin + u * (end - begin);
        const rad = i === 0 ? 0 : (0.103 + i * 0.029 + a * a * (0.563 + i * 0.074)) * (1 + 0.419 * streak);
        const theta = i * 2.397 + (h - pos) * (0.397 - 0.164 * ramp(0.87, 2.034, dt)) - dt * 3.2;
        p.set(rad * Math.sin(theta), h, rad * Math.cos(theta));
      });
    }
    glint.position.y = pos - 0.927;
    glint.scale.setScalar(1.43 + pos * 0.046);
    glint.material.opacity = 0.347 * strength + 1.192 * flareUp;
    flare.position.y = pos - 0.618;
    flare.scale.set(1 + pos * 0.097, 0.096 + 3e-3 * pos, 1);
    flare.material.opacity = flareUp * (0.46 + 0.33 * Math.sin(5.274 * dt)) * ramp(1.06, 2.016, dt);
  };
}
function skybreak(scene2) {
  const root = group(scene2, ...origin.toArray());
  root.name = "\u7834\u7A7A \xB7 \u51DD\u7ED3\u4E91\u4E0E\u4F59\u8FF9";
  const rng2 = random(41986);
  const plume = condensation(root, rng2);
  const particles = cinders(root, rng2);
  const blade = halo(root, 16763494, 0, -0.43, 0, 10, 0.17, 0);
  const breath = halo(root, 16759628, 0, -0.28, 0, 4.37, 3.4, 0);
  const beam = halo(root, 16766074, 0, 0, 0, 0.94, 5, 0);
  const shaft = filament(root, 36, 16760146);
  const filaments = Array.from({ length: 24 }, (_, i) => ({
    draw: filament(root, 54, i % 6 === 0 ? 16772283 : 16756017),
    angle: TAU * rng2(),
    h: rng2(),
    radius: 0.146 + rng2() * 0.516,
    delay: rng2() * 0.098,
    twist: i < 5 ? 1.687 + rng2() : 0.074 + rng2() * 0.282
  }));
  const ripples = Array.from({ length: 11 }, (_, i) => ({
    draw: filament(root, 98, i % 2 ? 16760427 : 16773064),
    angle: TAU * rng2(),
    part: 0.374 + 0.626 * rng2(),
    v: rng2(),
    band: Math.floor(i / 4)
  }));
  const distant = highWake(root, rng2);
  return (t) => {
    root.visible = t > THUMP - 0.164 && t < BLACK;
    if (!root.visible) return;
    const dt = t - ASCEND;
    const swell = ramp(THUMP - 0.164, THUMP, t) * (1 - ramp(THUMP, THUMP + 0.142, t));
    const rush = ramp(0, 0.079, dt) * (1 - ramp(0.091, 0.549, dt));
    const pos = flightHeight(t);
    distant(t, pos, dt);
    const pop = burstAt(t, ASCEND, 10.3);
    blade.material.opacity = swell * 0.621 + pop * 1.982;
    blade.scale.x = 3.73 + 10.034 * ramp(-0.04, 0.157, dt);
    breath.material.opacity = swell * 0.693 + pop * 0.937 + rush * 0.484;
    const top = Math.min(10.5, pos - 0.39), foot = -0.823 + 3.8 * Math.max(0, dt - 0.175);
    beam.position.y = (foot + top) * 0.5;
    beam.scale.set(0.956 + 0.298 * pop, Math.max(0.01, top - foot) * 1.13, 1);
    beam.material.opacity = rush * 1.071;
    shaft(rush * 2.082, 0.173 + 0.204 * rush, (p, u) => p.set(0, foot + u * (top - foot), 0));
    for (const { draw, angle, h, radius, delay, twist } of filaments) {
      const a = dt - delay;
      const strength = ramp(9e-3, 0.055, a) * (1 - ramp(0.124, 0.372 + 0.389 * h, a));
      const low = -0.831 + h * 0.71 + Math.max(0, a - 0.098) * (2.62 + 3.95 * h) + Math.max(0, a - 0.213) ** 2 * 14.28 * h;
      const hi = Math.min(pos - 0.375, 10.53 - 4 * delay);
      draw((0.278 + 0.543 * h) * strength * Number(hi > low), 0.011 + 0.047 * h, (p, u) => {
        const y = low + (hi - low) * u;
        const theta = angle + twist * (y - 6.37 * a);
        const r = radius * (0.399 + 0.386 * Math.exp(-y * 0.61) + a * 1.303) * (0.924 + 0.073 * Math.sin(4.51 * y + angle));
        p.set(r * Math.cos(theta), y, r * Math.sin(theta));
      });
    }
    for (const { draw, angle, part, v, band } of ripples) {
      const age = dt - [0.033, 0.113, 0.174][band] - 0.031 * v;
      const r = 0.327 + (1 - Math.exp(-Math.max(0, age) * 2.91)) * (6.837 - 1.353 * band + 0.31 * v);
      const strength = ramp(0, 0.05, age) * (1 - ramp(0.093, 0.441 + 0.21 * v, age));
      draw((0.149 + 0.467 * v) * strength, 0.042 + 0.035 * part, (p, u) => {
        const a = angle + u * part * TAU;
        const h = [-0.681, 0.641, 2.447][band] + 0.048 * Math.cos(a * 3) + r * Math.sin(a) * [0.032, -0.096, 0.153][band];
        p.set(r * Math.cos(a), h + 0.114 * (v - 0.5), r * Math.sin(a));
      });
    }
    plume(dt);
    particles(dt);
  };
}

// power.js
function sealMap() {
  return paint(1536, 1536, (c, w, h) => {
    const rng2 = random(404);
    c.translate(w / 2, h / 2);
    c.fillStyle = c.strokeStyle = "#ffc470";
    c.shadowColor = "#ff4905";
    c.shadowBlur = 11;
    function circle(r, width, angle = TAU) {
      c.lineWidth = width;
      c.beginPath();
      c.arc(0, 0, r, 0, angle);
      c.stroke();
    }
    for (const [r, k] of [
      [700, 6],
      [712, 1],
      [637, 3],
      [624, 2],
      [495, 5],
      [486, 1],
      [393, 3],
      [246, 2]
    ])
      circle(r, k);
    for (let i = 0; i < 8; i++) {
      const code = [7, 3, 5, 1, 6, 2, 4, 0][i];
      for (let j = 0; j < 3; j++) {
        const y = -603 + j * 36;
        if (code >> j & 1) c.fillRect(-97, y, 194, 22);
        else {
          c.fillRect(-97, y, 84, 22);
          c.fillRect(13, y, 84, 22);
        }
      }
      c.save();
      c.rotate(PI / 8);
      c.beginPath();
      c.moveTo(0, -639);
      c.lineTo(6, -556);
      c.lineTo(0, -491);
      c.lineTo(-6, -556);
      c.fill();
      c.restore();
      c.lineWidth = 2;
      c.strokeRect(-306, -306, 612, 612);
      c.rotate(PI / 4);
    }
    const incantation = "\u5929\u5730\u7384\u9EC3\u5B87\u5B99\u6D2A\u8352\u65E5\u6708\u76C8\u6603\u8FB0\u5BBF\u5217\u5F35\u5BD2\u4F86\u6691\u5F80\u79CB\u6536\u51AC\u85CF\u958F\u9918\u6210\u6B72\u5F8B\u5442\u8ABF\u967D";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 43px STKaiti,KaiTi,serif";
    for (let j = 0; j < 64; j++) {
      c.fillText(incantation[j % 32], 0, -664);
      c.rotate(TAU / 64);
    }
    for (let i = 0; i < 128; i++) {
      c.fillRect(-1, -486, 2, i % 4 ? 13 : 29);
      c.rotate(TAU / 128);
    }
    c.globalCompositeOperation = "destination-out";
    c.shadowBlur = 0;
    for (let i = 0; i < 25e3; i++)
      c.fillRect(rng2() * w - w / 2, rng2() * h - h / 2, 1 + rng2() * 4, 1 + rng2() * 5);
  });
}
var additive = {
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  side: DoubleSide,
  fog: false
};
function seals(root) {
  const map = sealMap(), scroll = () => basic(16752695, 2.81, { map, ...additive });
  const back = plane(root, scroll(), 0, 2.149, Z - 2.19, 4.71, 4.71);
  const spread = plane(root, scroll(), 0, 0.035, endZ, 6.33, 6.33, -PI / 2);
  const upward = plane(root, scroll(), 0, 0, endZ, 4.38, 4.38, -PI / 2);
  const flare = halo(root, 16746780, 0, 2.1, Z - 0.87, 5, 5, 0);
  const base = halo(root, 16740873, 0, 0.11, endZ, 6, 1.2, 0);
  const aura = halo(root, 16755772, 0, 1.19, endZ, 4, 4, 0);
  const pulses = LOCKS.map(
    (_, i) => halo(root, 16741148, 0, [1.84, 1.8, 1.99, 2.643][i], Z + 1.433, 4.39, 0.853, 0)
  );
  const flares = [-1, 1].map((s) => halo(root, 16761449, s * 0.127, 2.654, Z + 0.379, 0.72, 0.041, 0));
  const light = new PointLight(16740631, 0, 6.39, 1.84);
  root.add(light);
  const shaft = group(root, 0, 0, endZ), bands = standard(3612968, 0.63, 0.49), ember = basic(16729090, 2.14);
  for (let i = 0; i < 10; i++) {
    ring(shaft, bands, 0, 10 + i * 2.9, 0, 6.6, 0.348, true);
    ring(shaft, ember, 0, 10 + i * 2.9 - 0.34, 0, 6.6, 0.035, true);
  }
  for (let i = 0; i < 21; i++) {
    const a = i / 21 * TAU;
    mesh(shaft, new CylinderGeometry(0.952, 0.98, 32, 8), bands, 7.58 * Math.sin(a), 23, 7.58 * Math.cos(a));
  }
  pack(shaft);
  return (t, clock2, pos) => {
    const age = t - PUNCH, open = ramp(PUNCH, PUNCH + 0.231, t), pulse = age < 0 ? 0 : Math.exp(-age * 3.49);
    const force = ramp(21.91, 23.01, t), rocket = ramp(LAUNCH, 26.173, t), charge = ramp(24.38, 25.47, t);
    back.visible = t >= PUNCH && t < 21.47;
    back.material.opacity = (0.61 * open + 1.13 * pulse) * (1 - ramp(16.91, 21.47, t));
    back.rotation.z = age * 0.186;
    back.scale.setScalar(0.21 + 0.79 * ramp(0, 0.53, age));
    flare.material.opacity = 0.921 * pulse + 0.239 * open * (1 - ramp(16, 19, t));
    spread.visible = t > 21.91;
    spread.material.opacity = 0.886 * force * (1 - rocket);
    spread.scale.setScalar(0.39 + 0.61 * force + 0.905 * rocket);
    spread.rotation.z = -clock2 * 0.41 - 0.678 * charge;
    upward.visible = t > 22.57;
    upward.material.opacity = ramp(22.57, 23.96, t) * (0.297 + 0.261 * charge);
    upward.scale.setScalar(1 - 0.327 * charge + 0.494 * rocket);
    upward.position.set(0, pos.y - 0.31, pos.z);
    upward.rotation.z = 0.702 * clock2 + charge;
    light.position.set(0, pos.y - 0.614, pos.z + 0.033);
    light.intensity = force * (2.67 + charge * 2.868);
    base.material.opacity = force * (0.84 + charge) * (1 - rocket);
    aura.position.set(0, pos.y + 1, pos.z - 0.582);
    aura.material.opacity = force * (0.247 + 0.64 * charge);
    pulses.forEach((s, i) => s.material.opacity = t < LOCKS[i] ? 0 : 2.43 * Math.exp(-(t - LOCKS[i]) * 9.31));
    for (const s of flares) s.material.opacity = age < 0 ? 0 : 2.14 * Math.exp(-Math.abs(age - 0.112) * 11.31);
    shaft.visible = t >= 23.11;
  };
}
function debris(root, rng2) {
  const events = [];
  LOCKS.forEach((start, j) => {
    for (let i = 0; i < 147; i++) {
      const dir = i % 2 ? 1 : -1;
      const x = (j === 0 ? 0.21 : j === 1 ? 1.09 : j === 2 ? 0.37 : 0.216) * dir;
      const y = [1.824, 1.78, 2.1, 2.568][j] + (rng2() - 0.5) * (j === 0 ? 0.365 : j === 3 ? 0.519 : 1.88);
      const pos = V(x, y, Z + 0.923), vel = V(dir * (0.37 + rng2() * 5.48), rng2() * 6.34 - 1.433, rng2() * 4.09 - 1.89);
      events.push({
        time: start + 0.137 * rng2(),
        life: 0.54 + rng2() * 0.863,
        pos,
        vel,
        rad: 2e-3 + rng2() * 0.011
      });
    }
  });
  for (const [start, count, y, z] of [
    [PUNCH, 279, 2.324, Z - 0.256],
    [LAUNCH, 299, 0.41, endZ]
  ]) {
    for (let i = 0; i < count; i++) {
      const a = rng2() * TAU, d = rng2() * 7.1 + 1;
      events.push({
        time: start + rng2() * 0.271,
        life: 1.144 + rng2() * 0.953,
        pos: V(Math.cos(a) * 0.59, y, z + Math.sin(a) * 0.478),
        vel: V(Math.cos(a) * d, rng2() * (start === PUNCH ? 6 : 13) - 0.59, Math.sin(a) * d),
        rad: 2e-3 + rng2() * 8e-3
      });
    }
  }
  const spark = new InstancedMesh(new OctahedronGeometry(1, 0), basic(16742410, 6.53), events.length);
  spark.frustumCulled = false;
  root.add(spark);
  const state2 = new Object3D(), up = V(0, 1, 0);
  const stones = new InstancedMesh(new IcosahedronGeometry(1), standard(5587256, 0.111, 0.913), 112);
  stones.frustumCulled = false;
  root.add(stones);
  const gravel = Array.from({ length: stones.count }, () => ({
    a: TAU * rng2(),
    r: 0.924 + 2.58 * rng2(),
    k: rng2(),
    s: 0.015 + 0.091 * rng2() ** 3,
    b: rng2() * 8
  }));
  const cloud = cloudTexture(0.232), puffs = [];
  const dust = (t, x, y, z, k, big) => {
    for (let i = 0; i < (big ? 16 : 6); i++) {
      const s = new Sprite(
        new SpriteMaterial({
          color: big ? 10972236 : 12099975,
          transparent: true,
          map: cloud,
          depthWrite: false
        })
      );
      root.add(s);
      const side = i % 2 ? 1 : -1;
      puffs.push({
        s,
        t: t + rng2() * 0.141,
        x: x + side * rng2() * k * 0.22,
        y: y + (big ? rng2() * 1.22 : 0),
        z,
        v: side * (0.24 + rng2() * 0.91) * k,
        k: k * (0.363 + 0.488 * rng2()),
        life: big ? 1.637 : 0.774
      });
    }
  };
  LOCKS.forEach((s, i) => dust(s, 0, 0.84, Z + 0.869, 2.3, true));
  for (let i = 1; i <= 10; i++)
    dust(
      WALK + i * PACE - 0.036,
      0.269 * (i % 2 ? 1 : -1),
      stepHeight(i) + 0.018,
      Z + Math.min(i, 9) * STRIDE + 0.11,
      0.493,
      false
    );
  dust(LAUNCH, 0, 0.088, endZ, 3.2, true);
  return (t) => {
    let n = 0;
    for (const { time, life, pos, vel, rad } of events) {
      const u = t - time;
      if (u < 0 || u > life) continue;
      state2.position.copy(pos).addScaledVector(vel, u);
      state2.position.y -= 4.91 * u * u;
      if (state2.position.y < 0) continue;
      const v = vel.clone();
      v.y -= 9.82 * u;
      state2.quaternion.setFromUnitVectors(up, v.clone().normalize());
      const r = rad * (1 - u / life);
      state2.scale.set(r * 0.52, r + v.length() * 93e-4 * (1 - u / life), r * 0.52);
      state2.updateMatrix();
      spark.setMatrixAt(n++, state2.matrix);
    }
    spark.count = n;
    spark.instanceMatrix.needsUpdate = true;
    for (const { s, t: start, x, y, z, v, k, life } of puffs) {
      const u = (t - start) / life;
      s.visible = u > 0 && u < 1;
      if (!s.visible) continue;
      const size = k * (1 + u * 1.53);
      s.scale.set(size, size * 0.648, 1);
      s.material.opacity = 0.402 * Math.sin(PI * Math.pow(u, 0.598));
      s.position.set(x + u * v, y + u * k * 0.281, z + u * k * 0.16);
      s.material.rotation = v * u * 0.37;
    }
    stones.visible = t >= 20.35;
    if (stones.visible) {
      const flight = Math.max(0, t - LAUNCH);
      gravel.forEach(({ a, r, s, b, k }, i) => {
        const f = ramp(21.64 + 0.714 * k, 24.9, t);
        const angle = a + (t - 22.4) * (0.39 + 0.429 * k) * f + flight * 0.85;
        const d = r * (1 - 0.287 * f) + flight * flight * 3;
        const y = s * 0.37 + f * (0.415 + 3.34 * k + 0.243 * Math.sin(b + t * 3)) + flight * (1.045 + 5.73 * k);
        state2.position.set(Math.cos(angle) * d, y, endZ + Math.sin(angle) * d);
        state2.rotation.set(angle * 2, b + angle * 0.72, b + t * f * 0.117);
        state2.scale.set(s, s * 0.73, s * (1 + 0.26 * k));
        state2.updateMatrix();
        stones.setMatrixAt(i, state2.matrix);
      });
      stones.instanceMatrix.needsUpdate = true;
    }
  };
}
function streams(scene2, rng2) {
  const count = 22, res = 59;
  const g = new BufferGeometry(), ids = [], uv = [], uvs = [], vs = [], sides2 = [];
  const positions = new BufferAttribute(new Float32Array(count * res * 6), 3);
  const target = new BufferAttribute(new Float32Array(count * res * 6), 3);
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < res; i++) {
      const k = (j * res + i) * 2;
      uv.push(i / (res - 1), 0, i / (res - 1), 1);
      sides2.push(j, j);
      if (i) ids.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  g.setAttribute("position", positions);
  g.setAttribute("next", target);
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setAttribute("band", new Float32BufferAttribute(sides2, 1));
  g.setIndex(ids);
  const mat = new ShaderMaterial({
    ...additive,
    uniforms: { phase: { value: 0 }, strength: { value: 1 } },
    vertexShader: `attribute vec3 next; attribute float band; varying vec2 v;varying float k;
      void main(){
        k=band;v=uv;
        vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(next,1.);
        vec2 d=(b.xy-a.xy)/max(.000001,length(b.xy-a.xy));
        a.xy+=vec2(-d.y,d.x)*(uv.y-.5)*(.056+.031*cos(k*2.))*pow(max(0.,sin(uv.x*3.14159)),.621);
        gl_Position=projectionMatrix*a;
      }`,
    fragmentShader: `uniform float strength,phase;varying vec2 v;varying float k;
      void main(){
        float f=clamp(1.-abs(v.y-.5)*2.,0.,1.);
        float a=(.51+.449*cos(15.*v.x-phase*6.+k*1.31))*sin(v.x*3.14159);
        gl_FragColor=vec4(vec3(4.6,1.136,.093),clamp(strength*a*(f*.152+f*f*f*f*.861),0.,1.));
      }`
  });
  const lines = mesh(scene2, g, mat);
  lines.frustumCulled = false;
  const motes2 = 1406, points = new BufferGeometry(), seeds = [];
  for (let j = 0; j < motes2; j++) seeds.push(rng2(), rng2(), rng2());
  points.setAttribute("position", new Float32BufferAttribute(seeds, 3));
  const env = new ShaderMaterial({
    ...additive,
    uniforms: {
      dt: { value: 0 },
      end: { value: 0 },
      power: { value: 0 },
      ascend: { value: 0 }
    },
    vertexShader: `uniform float dt,end,power,ascend;varying float v;
      void main(){
        float speed=.12+.38*position.x;
        float u=fract(dt*speed+position.z);
        float a=41.*position.y+2.*u+dt*speed;
        float r=1.011+position.z*position.z*4.99;
        vec3 p=vec3(r*sin(a),8.*u-2.-ascend*4.,r*cos(a));
        if(end>.5) p=vec3(r*1.5*cos(a),1.47+r*sin(a),7.-u*19.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        v=power*pow(position.x,.613)*sin(3.14159*u)*(.65+.35*cos(position.y*56.+dt*4.))*smoothstep(.6,2.,-mv.z);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((8.+position.z*24.)/max(.25,-mv.z),1.,13.);
      }`,
    fragmentShader: `varying float v;void main(){
      float d=distance(gl_PointCoord,vec2(.5))*2.;
      gl_FragColor=vec4(vec3(4.,1.431,.195),v*pow(max(0.,1.-d),3.));
    }`
  });
  const swarm = new Points(points, env);
  swarm.frustumCulled = false;
  scene2.add(swarm);
  const chain = Array.from({ length: res }, () => V());
  return (t, clock2, pos) => {
    const flying = t >= SKY;
    const strength = flying ? 1 - ramp(31.89, 34.341, t) : ramp(22.39, 24.64, t);
    lines.visible = strength > 1e-3;
    swarm.visible = t >= PUNCH;
    if (!swarm.visible) return;
    swarm.position.copy(pos);
    env.uniforms.end.value = Number(flying);
    env.uniforms.dt.value = clock2 + (flying ? distanceFlown(t) * 0.19 : pos.y * 0.118);
    env.uniforms.ascend.value = ramp(25.28, 26.341, t);
    env.uniforms.power.value = flying ? 0.441 + 0.604 * strength : 0.478 + strength * 0.68;
    if (!lines.visible) return;
    mat.uniforms.strength.value = (flying ? 0.911 : 0.639) * strength;
    mat.uniforms.phase.value = clock2;
    for (let j = 0; j < count; j++) {
      const side = j % 2 ? 1 : -1;
      for (let i = 0; i < res; i++) {
        const u = i / (res - 1), a = j * 3.773 + (clock2 - 22) * 2.071 + u * 4.78;
        if (!flying) {
          const r = (1.08 + u * 0.71 + 0.205 * Math.cos(a * 0.77)) * (1.834 - strength * 0.889);
          chain[i].set(
            Math.sin(a) * r,
            0.023 + u * (1.996 + Math.cos(j) * 1.827 + pos.y * 0.931),
            endZ + Math.cos(a) * r
          );
        } else {
          const d = u * (6.4 + Math.sin(j * 2) * 2.159);
          const x = side * (0.553 + 0.137 * Math.cos(j * 2.9) + d * 0.161) + (0.065 + d * 0.129) * Math.sin(a);
          chain[i].set(
            x,
            journey(Math.max(SKY, t - d * 0.057)).y + 0.796 + 0.254 * Math.sin(j * 7.78) + (0.139 + d * 0.113) * Math.cos(a),
            -0.127 - d
          );
        }
      }
      for (let i = 0; i < res; i++) {
        const index = (j * res + i) * 2, p = chain[i], next = i < res - 1 ? chain[i + 1] : p;
        for (let k = index; k < index + 2; k++) {
          positions.setXYZ(k, p.x, p.y, p.z);
          target.setXYZ(k, next.x, next.y, next.z);
        }
      }
    }
    positions.needsUpdate = target.needsUpdate = true;
  };
}
function energy(scene2) {
  const root = group(scene2), rng2 = random(554), sigils = seals(root), dust = debris(root, rng2), flow = streams(scene2, rng2);
  return (t, clock2) => {
    root.visible = t >= 7 && t < SKY;
    const pos = journey(t);
    if (root.visible) {
      sigils(t, clock2, pos);
      dust(t);
    }
    flow(t, clock2, pos);
  };
}

// landslide.js
function scree(parent, rng2) {
  const dust = new Group();
  parent.add(dust);
  const rock = new IcosahedronGeometry(1, 1);
  const shader2 = new ShaderMaterial({
    uniforms: { heat: { value: 0 } },
    vertexShader: `varying vec3 normalW;varying vec3 wp;varying float grade;
    void main(){
      grade=fract(float(gl_InstanceID)*.68728);
      float nick=sin(6.31*position.y+3.2*position.z+grade*91.)*cos(5.122*position.x-grade*14.);
      vec3 surface=position*(.903+.18*nick)+vec3(position.y*.113,-position.z*.131,position.x*position.y*.181);
      vec4 p=modelMatrix*instanceMatrix*vec4(surface,1.);
      wp=p.xyz;
      normalW=normalize(mat3(modelMatrix*instanceMatrix)*normal);
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying vec3 normalW;varying vec3 wp;varying float grade;uniform float heat;
      void main(){
        vec3 N=normalize(mix(normalW,normalize(cross(dFdx(wp),dFdy(wp))),.73));
        float diffuse=max(0.,dot(N,vec3(.7,.39,.59)));
        float rim=max(0.,dot(normalW,vec3(-.4,.8,-.36)));
        vec3 basalt=mix(vec3(.014,.011,.023),vec3(.071,.049,.038),grade);
        basalt+=vec3(.452,.164,.036)*diffuse*diffuse+vec3(.039,.046,.085)*rim;
        basalt+=heat*vec3(1.36,.384,.021)*grade*(.017+diffuse*diffuse);
        float fog=.27*smoothstep(34.,173.,distance(cameraPosition,wp));
        gl_FragColor=vec4(mix(basalt,vec3(.318,.138,.132),fog),1.);
      }`
  });
  const flecks = new MeshBasicMaterial({ color: new Color(5.7, 1.14, 0.094) });
  const records = [];
  for (let i = 0; i < 3420; i++) {
    const spark = i >= 1970, kind = i % 10, side = rng2() < 0.5 ? -1 : 1;
    const high = kind <= 3, low = kind >= 8;
    const y = high ? 43 + 31 * rng2() : low ? 6 + rng2() * 8 : 15 + 41 * rng2();
    const r = (0.68 + rng2() * 0.54) * (1 - y / 91);
    const a = (rng2() - 0.5) * 2.83;
    const x = high ? 3 + (rng2() - 0.5) * 12 : Math.sin(a) * 41 * r;
    const z = high ? -6 - rng2() * 10 : -31 * r * Math.cos(a) - 4;
    const start = high ? SPLIT - 0.126 + rng2() * 1.043 : low ? GROUND - 0.695 + 1.243 * rng2() : SPLIT + 0.29 + rng2() * 2.25;
    const speed = rng2() ** 1.37;
    const v = V(
      side * (4.611 + speed * 26.14),
      (-4 + 23.97 * rng2()) * (high ? 0.69 : 1),
      rng2() * 14.861 - speed * 26 - 6
    );
    const w = V(rng2(), rng2(), rng2()).multiplyScalar(5.742);
    const size = spark ? 0.017 + rng2() * 0.092 : 0.062 + 1.34 * rng2() ** 4.16;
    const s = V(size * (0.33 + rng2() * 0.85), size * (0.29 + rng2() * 0.928), size);
    records.push({ spark, x, y, z, v, w, s, start, life: spark ? 0.638 + rng2() * 2.381 : 5.78 });
  }
  const fragments = new InstancedMesh(rock, shader2, 1970);
  const embers = new InstancedMesh(new OctahedronGeometry(1, 0), flecks, 1450);
  fragments.frustumCulled = embers.frustumCulled = false;
  dust.add(fragments, embers);
  const temp = new Object3D();
  return (t) => {
    let m = 0, n = 0;
    shader2.uniforms.heat.value = burstAt(t, SPLIT, 1.74) + 0.73 * burstAt(t, GROUND, 2.72);
    for (const { spark, x, y, z, v, w, s, start, life } of records) {
      const a = t - start;
      if (a <= 0 || a >= life) continue;
      const u = a * (1 - 0.326 * (1 - ramp(0.016, 1.25, a)));
      temp.position.set(x + v.x * u, y + v.y * u - 5.174 * u * u, z + v.z * u);
      if (temp.position.y < 0.37 || temp.position.z < -102.43) continue;
      temp.scale.copy(s).multiplyScalar(ramp(0, 0.142, u) * (1 - ramp(life * 0.641, life, a)));
      temp.rotation.set(w.x * (a + 1.28), w.y * (a + 1), w.z * (a + 0.675));
      temp.updateMatrix();
      if (spark) embers.setMatrixAt(n++, temp.matrix);
      else fragments.setMatrixAt(m++, temp.matrix);
    }
    fragments.count = m;
    embers.count = n;
    fragments.instanceMatrix.needsUpdate = embers.instanceMatrix.needsUpdate = true;
  };
}
function avalanche(root, rng2, map) {
  const puffs = [];
  const puff = (p, v, birth, life, radius, density, drag, kind) => puffs.push({ p, v, birth, life, radius, density, drag, kind, id: rng2() });
  for (let j = 0; j < 86; j++) {
    const y = 17 + rng2() * 54, z = -6 - (74 - y) * 0.395, x = (rng2() - 0.5) * 12 + (y - 34) * 0.087;
    const s = Math.sign(x - 3);
    puff(
      V(x, y, z),
      V(s * (3.9 + rng2() * 7.36), rng2() * 7 - 8, -rng2() * 11),
      HIT + 0.307 + Math.abs(y - 41) * 0.011 + rng2() * 1.56,
      1.857 + rng2() * 1.291,
      1.21 + rng2() * 5.016,
      0.52,
      0.71,
      0
    );
  }
  for (let j = 0; j < 183; j++) {
    const s = j % 2 ? 1 : -1, y = 12 + 51 * rng2(), x = s * (1 - y / 84) * (20 + 22 * rng2());
    puff(
      V(x, y, -4 - (78 - y) * 0.337),
      V(s * (4 + 13 * rng2()), rng2() * 6.344 - 5, -rng2() * 11.3),
      SPLIT + 0.229 + rng2() * 1.818,
      2.189 + rng2() * 2.213,
      3.842 + 5.89 * rng2(),
      0.668,
      0.443,
      1
    );
  }
  for (let j = 0; j < 190; j++) {
    const a = (rng2() - 0.5) * 4.325, d = 11 + rng2() * 27;
    const x = Math.sin(a), z = -Math.cos(a);
    const s = 0.36 + rng2() * 0.74;
    puff(
      V(x * d, 5.32 + rng2() * 4.89, z * d),
      V(x * 23.84 * s, 3 + rng2() * 9.281, z * 19.54 * s),
      GROUND - 1.189 + rng2() * 2.043,
      3.228 + rng2() * 2.308,
      7.6 + rng2() * 8,
      0.754,
      0.512,
      2
    );
  }
  for (let j = 0; j < 145; j++) {
    const s = j % 2 ? 1 : -1;
    const k = rng2();
    puff(
      V(s * (8 + rng2() * 39), 6 + rng2() * 5, -rng2() * 17),
      V(s * 8, 9 + 27.32 * k, -11 * rng2()),
      GROUND - 0.117 + 0.917 * rng2(),
      3.55 + 1.34 * rng2(),
      6.276 + k * 8.13,
      0.566,
      0.846,
      3
    );
  }
  puffs.sort((a, b) => b.p.z + b.v.z - (a.p.z + a.v.z));
  const plane2 = new PlaneGeometry(2, 2);
  const g = new InstancedBufferGeometry();
  g.setIndex(plane2.index);
  g.setAttribute("position", plane2.getAttribute("position"));
  const origin2 = [], vel = [], timing = [], style = [];
  for (const { p, v, birth, life, radius, density, drag, kind, id } of puffs) {
    origin2.push(...p.toArray());
    vel.push(...v.toArray());
    timing.push(birth, life, radius, density);
    style.push(drag, kind, id);
  }
  for (const [key, attr, n] of [
    ["origin", origin2, 3],
    ["velocity", vel, 3],
    ["span", timing, 4],
    ["style", style, 3]
  ]) {
    g.setAttribute(key, new InstancedBufferAttribute(new Float32Array(attr), n));
  }
  const uniforms = { clock: { value: 0 }, mapNoise: { value: map }, heat: { value: 0 } };
  const body = mesh(
    root,
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `attribute vec3 origin,velocity,style;attribute vec4 span;
      uniform float clock;
      varying vec2 v;
      varying vec4 params;
      varying float age;
      void main(){
        float t=clock-span.x;
        age=t/span.y;
        if(age<=0.||age>=1.){gl_Position=vec4(3.,3.,3.,1.);return;}
        float a=style.z*34.+age*(style.z-.5)*2.36;
        float f=(1.-exp(-style.x*t))/style.x;
        vec3 p=origin+f*velocity;
        p.y-=t*t*mix(1.134, .281, step(1.7,style.y));
        float k=mix(.26,1.,smoothstep(-.1,.88,age));
        float size=span.z*k*(.88+.183*sin(5.241*style.z+age*4.));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float fade=smoothstep(0.,.129,age)*(1.-smoothstep(.491,1.,age));
        params=vec4(span.w*fade,style.z,p.y,style.y);
        v=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
        mv.xy+=position.xy*size*vec2(1.2,style.y==2.?.78:1.);
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `uniform sampler2D mapNoise;uniform float heat;
      varying vec4 params;varying vec2 v;varying float age;
      void main(){
        vec2 st=v*.487+params.y*4.86;
        vec2 f=texture2D(mapNoise,st*.65).rg;
        vec2 d=texture2D(mapNoise,st*1.4+f*.244+age*.052).rg;
        float n=texture2D(mapNoise,st*4.6+.26*d).g;
        float detail=.312*f.x+.281*f.y+.271*d.x+.136*n;
        float radius=length(v)+(detail-.5)*1.125;
        float body=1.-smoothstep(.216,.957,radius);
        float lit=smoothstep(.37,.669,detail);
        float high=smoothstep(4.,44.,params.z);
        vec3 fog=mix(vec3(.081,.047,.062),vec3(.459,.268,.169),lit);
        vec3 dust=mix(vec3(.024,.015,.02),vec3(.162,.095,.068),lit);
        vec3 col=mix(fog,dust,.26+.632*high);
        col+=vec3(.632,.267,.107)*lit*(.13+radius*.389);
        col+=vec3(1.642,.533,.089)*heat*(.17+.81*lit);
        gl_FragColor=vec4(col,params.x*body*smoothstep(-4.,7.,params.z));
      }`
    })
  );
  body.frustumCulled = false;
  body.renderOrder = 1;
  return (t) => {
    uniforms.clock.value = t;
    uniforms.heat.value = 0.723 * burstAt(t, SPLIT, 1.81) + 0.453 * burstAt(t, GROUND, 2.184);
  };
}
function pressures(root, rng2) {
  const ripples = [];
  for (const [t, y, z, r, bank] of [
    [HIT, 38, -24, 25, 0.27],
    [SPLIT, 44, 0, 81, 0.079],
    [GROUND, 8, 0, 109, 6e-3]
  ]) {
    for (let i = 0; i < 3; i++) {
      const stroke = filament(root, 142, 16755544);
      const a = rng2() * TAU;
      ripples.push((clock2) => {
        const u = clamp((clock2 - t - i * 0.118) / (t === HIT ? 0.606 : 1.974)), v = (2 - u) * u;
        const opacity = (0.641 - 0.147 * i) * ramp(0.018, 0.113, u) * (1 - ramp(0.22, 0.841, u));
        stroke(opacity, r * (0.013 + 0.011 * i), (point, k) => {
          const angle = a + TAU * k;
          const length = v * r * (1 + 8e-3 * Math.sin(angle * 19) + 6e-3 * Math.cos(angle * 34));
          point.set(
            Math.cos(angle) * length,
            y + Math.cos(angle) * bank * length + 0.921 * Math.cos(4.3 * angle + i) * u,
            z + Math.sin(angle) * length
          );
        });
      });
    }
  }
  const centre2 = halo(root, 16749338, 0, 39, -26, 124, 54, 0);
  const core = halo(root, 16756783, 1, 36, -21, 23, 121, 0);
  const floor2 = halo(root, 16741907, 0, 11, -39, 146, 36, 0);
  return (t) => {
    for (const ring2 of ripples) ring2(t);
    centre2.material.opacity = 0.62 * burstAt(t, HIT, 6.3) + 0.59 * burstAt(t, SPLIT, 2.542);
    core.material.opacity = ramp(HIT, HIT + 0.379, t) * (1 - ramp(SPLIT, SPLIT + 1.042, t)) * 0.639;
    floor2.material.opacity = 1.724 * burstAt(t, GROUND, 3.5) + 0.369 * burstAt(t, GROUND + 0.79, 3.17);
  };
}
function landslide(parent, map) {
  const root = group(parent), rng2 = random(467388);
  const chips = scree(root, rng2), puffs = avalanche(root, rng2, map), shock = pressures(root, rng2);
  return (t) => {
    root.visible = t >= HIT && t < END + 0.178;
    if (!root.visible) return;
    chips(t);
    puffs(t);
    shock(t);
  };
}

// fracture.js
var extents = V(41, 43, 28);
var centre = (ps) => ps.reduce((s, p) => s.add(p), V()).divideScalar(ps.length);
function ordered(points, normal) {
  const c = centre(points);
  const u = points[0].clone().sub(c).normalize();
  const v = normal.clone().cross(u);
  const angle = (p) => Math.atan2(v.dot(p) - v.dot(c), u.dot(p) - u.dot(c));
  return points.sort((p, q) => angle(p) - angle(q));
}
var cube = [];
for (const axis of ["x", "y", "z"])
  for (const sign of [-1, 1]) {
    const ps = [];
    for (const x of [-41, 41])
      for (const y of [-43, 43])
        for (const z of [-28, 28]) {
          const p = V(x, y, z);
          if (p[axis] * sign > 0) ps.push(p);
        }
    const normal = V();
    normal[axis] = sign;
    cube.push({ points: ordered(ps, normal), neighbor: -1 });
  }
function cut(faces, plane2, d, neighbor) {
  const next = [], ring2 = [];
  for (const { points, neighbor: id } of faces) {
    let last = points.at(-1), left = plane2.dot(last) - d;
    const inside = [];
    for (const p of points) {
      const right = plane2.dot(p) - d;
      if (left > 0 !== right > 0) {
        const vertex = last.clone().lerp(p, left / (left - right));
        inside.push(vertex);
        if (!ring2.some((q) => q.distanceToSquared(vertex) < 1e-12)) ring2.push(vertex);
      }
      if (right <= 0) inside.push(p);
      last = p;
      left = right;
    }
    if (inside.length >= 3) next.push({ points: inside, neighbor: id });
  }
  if (ring2.length >= 3) next.push({ points: ordered(ring2, plane2), neighbor });
  return next;
}
function divide(seed, seeds) {
  let faces = cube, limit = Infinity;
  const near = seeds.map((q, i) => [i, seed.distanceToSquared(q)]).sort((a, b) => a[1] - b[1]);
  for (const [j, d] of near) {
    if (!d) continue;
    if (d > limit) break;
    const p = seeds[j], n = p.clone().sub(seed).normalize();
    faces = cut(faces, n, (n.dot(seed) + n.dot(p)) * 0.5, j);
    limit = 0;
    for (const f of faces) for (const v of f.points) limit = Math.max(limit, 4 * v.distanceToSquared(seed));
  }
  return faces.sort((a, b) => a.neighbor - b.neighbor);
}
function land(p) {
  const u = p.x / extents.x, v = p.z / extents.z, h = (p.y + 43) / 86;
  const q = u * Math.sqrt(1 - 0.496 * v * v), r = v * Math.sqrt(1 - 0.496 * u * u);
  const a = q * 0.516 + r * 0.111 + 0.077 * h;
  const b = r * 0.318 + 0.186 * q + h * 0.063;
  const f = fbm(a + 0.692, b + 0.417) - 0.48;
  const blade = 1 - Math.abs(noise(a + 0.13 * h, b, 16) - 0.494) * 2;
  const grain = fbm(a * 0.78 + 0.114 * h, b * 1.21 + 0.207 * h) - 0.5;
  const step = 1 - 0.31 * ramp(0.103, 0.324, h) - 0.267 * ramp(0.42, 0.573, h) - 0.172 * ramp(0.701, 0.794, h) - 0.187 * ramp(0.861, 1, h);
  const w = (0.342 * (1 - h) + 0.66 * step + 0.027) * (1 + 0.99 * f + 0.25 * blade + 0.281 * grain);
  const x = q * 49 * w + Math.sin(h * 7.41) * 2.86 + 4.764 * h + 1.041 * grain;
  const z = r * 36 * w + (0.52 - h) * 6.7 + 1.935 * grain;
  const tip = (1 - 0.885 * Math.hypot(q, r)) * ramp(0.812, 1, h);
  const y = -9.7 + h * 82 + tip * 7.25 + (f * 16.2 + grain * 6.01 + 1.8 * blade) * Math.sin(h * 2.536);
  return V(x, y, z);
}
var sides = (p) => Math.sign(p.x - 0.159 * p.y + 1.4 * Math.sin(p.y * 0.29) + 0.097 * p.z);
var faultEdges = /* @__PURE__ */ new Map();
var hashPoint = (p) => [p.x, p.y, p.z].map((x) => Math.round(x * 1e4)).join(".");
var keyFor = (p, q) => [hashPoint(p), hashPoint(q)].sort().join("/");
function shape(faces) {
  const vertices = [], tris = [], attributes = [];
  const slices = 9;
  let outer = 0;
  for (const { points, neighbor } of faces) {
    const c = centre(points), hidden = neighbor >= 0;
    for (let j = 0; j < points.length; j++) {
      const a = points[j], b = points[(j + 1) % points.length];
      const edge = hidden ? null : faultEdges.get(keyFor(a, b));
      const fault = edge?.tectonic ? 1 : 0;
      const count = hidden ? 2 : slices;
      let prev;
      for (let m = 0; m <= count; m++) {
        const depth = m / count;
        const span = hidden ? m === 0 ? 0 : m === 1 ? 3 : slices : m;
        const row = [];
        for (let k = 0; k <= span; k++) {
          const p = a.clone().lerp(b, span ? k / span : 0).lerp(c, 1 - depth);
          const v = land(p);
          row.push(vertices.length / 3);
          vertices.push(v.x, v.y, v.z);
          attributes.push((1 - depth) * c.distanceTo(a.clone().lerp(b, 0.5)), hidden ? 1 : 0, fault);
        }
        if (m > 0) {
          let i = 0, k = 0;
          while (i < prev.length - 1 || k < row.length - 1) {
            if (i < prev.length - 1 && (k >= row.length - 1 || (i + 1) * span < (k + 1) * (prev.length - 1))) {
              tris.push(prev[i], row[k], prev[++i]);
            } else {
              tris.push(prev[i], row[k], row[++k]);
            }
          }
        }
        prev = row;
      }
    }
    if (!hidden) outer = tris.length;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  g.setAttribute("seam", new Float32BufferAttribute(attributes, 3));
  g.setIndex(tris);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return { g, outer };
}
function basalt(map) {
  return new ShaderMaterial({
    uniforms: { veins: { value: map }, age: { value: -1 }, pressure: { value: 0 }, glare: { value: 0 } },
    side: DoubleSide,
    vertexShader: `attribute vec3 seam;
      varying vec3 rock,wp,fault,n;
      void main(){
        rock=position;fault=seam;
        vec4 w=modelMatrix*vec4(position,1.);
        wp=w.xyz;n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      uniform sampler2D veins;
      uniform float age,pressure,glare;
      varying vec3 rock,wp,fault,n;
      void main(){
        vec3 view=normalize(cameraPosition-wp);
        vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
        vec3 N=normalize(mix(n*sign(dot(n,view)),face,.59));
        vec2 uv=vec2(.87*rock.x+.423*rock.z-.146*rock.y,.74*rock.y-.386*rock.z);
        vec2 broad=texture2D(veins,uv*vec2(.013,.0041)).rg;
        vec2 plates=texture2D(veins,uv*vec2(.042,.0087)+broad*.21).rg;
        vec2 grains=texture2D(veins,uv*.143+plates*.369).rg;
        float flakes=texture2D(veins,uv*.572+grains*.211).r;
        float chalk=.331*broad.y+.41*plates.x+.198*grains.x+.061*flakes;
        float stripe=abs(sin(rock.y*2.44+rock.x*.41+plates.x*5.773));
        N=normalize(N+vec3(grains-.5,flakes-.5)*.591+vec3(plates.x-.5,0.,plates.y-.5)*.68);
        float diffuse=max(0.,dot(N,normalize(vec3(.49,.428,.53))));
        float rim=pow(1.-max(0.,dot(N,view)),3.);
        float snow=smoothstep(40.,77.,rock.y+29.*(chalk-.481)+7.*(broad.x-.52));
        snow*=smoothstep(.102,.74,N.y+grains.y-.42)*(1.-smoothstep(2.3,3.97,age));
        float light=.126+1.5*diffuse+.183*rim;
        vec3 cliff=mix(vec3(.018,.016,.039),vec3(.219,.127,.091),smoothstep(.34,.662,chalk));
        cliff*=.438+grains.y*.671+flakes*.244+stripe*.218;
        cliff=mix(cliff,vec3(.703,.663,.618),snow);
        vec3 sun=vec3(1.56,.51,.129)*light;
        vec3 shade=vec3(.171,.23,.357)*(.428+max(0.,N.y));
        vec3 stone=cliff*(sun+shade);
        stone+=vec3(.176,.082,.021)*rim*(.26+diffuse);
        float inner=step(.5,fault.y);
        float wave=length(vec2(rock.x,rock.y-38.))*.0108;
        float start=age-wave;
        float torn=smoothstep(-.04,.027,start);
        float crack=1.-smoothstep(.003,.126+.165*fault.z,fault.x);
        float heat=torn*clamp(1.391*exp(-1.871*max(0.,age-.843)),0.,1.);
        float lava=smoothstep(.31,.653,.29*plates.y+.39*broad.x+.32*flakes);
        vec3 fire=mix(vec3(.548,.034,.008),vec3(6.424,1.462,.13),lava);
        float seamFire=(.24+smoothstep(.441,.733,lava)*.58)*(.289+.711*exp(-.081*abs(rock.x-.161*rock.y)));
        stone=mix(stone,stone*.83+fire*pow(heat,1.36)*(.96+2.31*pressure)*seamFire,inner);
        stone+=heat*crack*mix(vec3(1.49,.186,.013),vec3(8.,2.147,.236),fault.z)*(.33+lava)*(1.-inner);
        stone+=glare*(.346+rim)*vec3(1.93,.713,.109)*(.44+lava);
        float mist=1.-smoothstep(2.,32.,wp.y+4.*(broad.x-.46));
        float d=length(wp-cameraPosition);
        vec3 fog=mix(vec3(.18,.103,.144),vec3(.652,.225,.103),smoothstep(-40.,31.,wp.z));
        float haze=clamp(.029+.00084*d+.446*mist,0.,.86);
        gl_FragColor=vec4(mix(stone,fog,haze),1.);
      }`
  });
}
function peak(parent, map) {
  const rng2 = random(77317), seeds = [];
  const nx = 7, ny = 9, nz = 5;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      for (let k = 0; k < nz; k++) {
        const jitter = () => rng2() * 0.837 + 0.081;
        seeds.push(
          V(((i + jitter()) / nx - 0.5) * 82, ((j + jitter()) / ny - 0.5) * 86, ((k + jitter()) / nz - 0.5) * 56)
        );
      }
  const material = basalt(map), blocks = [], cells = seeds.map((s) => divide(s, seeds));
  faultEdges.clear();
  for (const [i, faces] of cells.entries()) {
    for (const { points, neighbor } of faces) {
      if (neighbor >= 0) continue;
      for (let j = 0; j < points.length; j++) {
        const a = points[j], b = points[(j + 1) % points.length], key = keyFor(a, b);
        const shared = faultEdges.get(key);
        if (!shared) faultEdges.set(key, { side: sides(seeds[i]) });
        else shared.tectonic = shared.side !== sides(seeds[i]);
      }
    }
  }
  for (const [i, faces] of cells.entries()) {
    const seed = seeds[i], side = sides(seed), { g, outer } = shape(faces);
    const body = mesh(parent, g, material);
    const pivot = g.boundingSphere.center.clone();
    const near = Math.abs(seed.x) / 41, k = 0.71 + rng2() * 0.52;
    const mass = clamp(g.boundingSphere.radius / 13, 0.47, 1.4);
    const axis = V(rng2() - 0.5, rng2() - 0.5, (rng2() - 0.72) * side).normalize();
    const delay = 0.22 * rng2() + near * 0.46 + 0.367 * (1 - clamp(pivot.y / 70));
    const v = V(side * (4.16 + 7.172 * rng2()) * k, (rng2() - 0.417) * 11.94, (rng2() - 0.628) * 12.53);
    const spin = (0.27 + rng2() * 0.866) / mass;
    const keep = pivot.y < 7.9 && Math.abs(pivot.x) > 13;
    blocks.push({ body, side, pivot, k, mass, axis, v, spin, delay, outer, keep });
  }
  faultEdges.clear();
  const stats = { cells: blocks.length, visible: 0, flying: 0 };
  const drive = (t) => {
    material.uniforms.age.value = t - HIT;
    material.uniforms.pressure.value = burstAt(t, SPLIT, 1.276);
    material.uniforms.glare.value = 0.33 * burstAt(t, HIT, 6.51) + 0.81 * burstAt(t, SPLIT, 3.1) + 0.187 * burstAt(t, GROUND, 2.12);
    const age = t - SPLIT;
    stats.visible = stats.flying = 0;
    for (const { body, side, pivot: c, k, mass, axis, v, spin, delay, outer, keep } of blocks) {
      if (keep) {
        body.visible = true;
        body.geometry.setDrawRange(0, age < -0.16 ? outer : Infinity);
        stats.visible++;
        continue;
      }
      const open = ramp(-0.34, 1.627, age), start = age - delay;
      const u = Math.max(0, start) * (1 - 0.516 * (1 - ramp(0.041, 1.576, start)));
      const lift = open * k * (0.64 + clamp(c.y / 72) * 1.361);
      const yaw = side * open * (0.032 + clamp(c.y / 72) * 0.089);
      body.visible = (outer > 0 || age >= -0.319) && c.y + lift + v.y * u - 5.174 * u * u > -23;
      if (!body.visible) continue;
      stats.visible++;
      if (u > 0) stats.flying++;
      body.geometry.setDrawRange(0, age < -0.319 ? outer : Infinity);
      body.quaternion.setFromAxisAngle(axis, spin * u);
      body.rotateZ(-yaw);
      body.position.copy(c).applyQuaternion(body.quaternion).negate().add(c);
      body.position.x += side * open * (1.11 + clamp(c.y / 77) * 6.52) + v.x * u;
      body.position.y += lift + v.y * u - 5.174 * u * u;
      body.position.z += v.z * u;
    }
  };
  drive.stats = stats;
  return drive;
}

// heaven.js
function sunset(root, rng2) {
  const map = paint(
    512,
    512,
    (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = (i + j * w) * 4;
          img.data[k] = 255 * fbm(i / w, j / h);
          img.data[k + 1] = 255 * fbm(i / w + 0.34, j / h + 0.971);
          img.data[k + 2] = rng2() * 255;
          img.data[k + 3] = 255;
        }
      c.putImageData(img, 0, 0);
    },
    false
  );
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 1;
  const uniforms = {
    ascent: { value: -1 },
    clock: { value: 0 },
    vapour: { value: map },
    storm: { value: 0 },
    lightning: { value: 0 }
  };
  const weather = `
    uniform sampler2D vapour;
    uniform float clock,storm,lightning,ascent;
    const vec3 sun = vec3(.849,.109,.517);
    float cloud(vec2 uv) {
      vec2 n=texture2D(vapour,uv*.65).rg;
      vec2 w=uv+.217*n;
      vec2 a=texture2D(vapour,w).rg;
      vec2 b=texture2D(vapour,w*3.31+a*.061).rg;
      float c=texture2D(vapour,w*9.43+b*.05).r;
      return .18*n.g+.478*a.x+.241*b.y+.101*c;
    }
    vec3 sunsetFog(vec3 d){
      float f=max(0.,dot(d,sun));
      return vec3(.235,.121,.139)+vec3(.91,.24,.045)*pow(f,7.)+vec3(1.13,.36,.118)*pow(f,36.);
    }`;
  mesh(
    root,
    new SphereGeometry(474, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 v;
      void main(){
        v=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+v,1.);
      }`,
      fragmentShader: weather + `

      // View rays cross the upper bank at several altitudes. Each layer
      // moves past the camera independently as the lens rises through the air.
      vec3 highClouds(vec3 d,vec3 low) {
        float rise=smoothstep(.172,.767,ascent)*smoothstep(.21,.742,d.y);
        if(rise<.001) return low;
        vec2 ray=d.xz/max(.17,d.y);
        vec2 path=ray-vec2(.431,.043);
        float l=length(path*vec2(1.,.866));
        float pierce=smoothstep(.433,1.986,ascent);
        vec3 azimuth=vec3(.014,.027,.096);
        vec3 light=vec3(.193,.339,.564);
        vec3 result=mix(azimuth,light,smoothstep(.003,.61,l));
        float blaze=cloud(ray*1.77+vec2(.284,.386));
        result+=vec3(.115,.142,.236)*pow(blaze,2.);
        // Tiny fixed points in the far sky, behind all the cloud layers.
        vec2 cell=ray*97.;
        float rnd=fract(53.21*fract(dot(floor(cell),vec2(.10303,.13281))));
        float star=(1.-smoothstep(.0,.157,length(fract(cell)-.5)))*smoothstep(.977,1.,rnd);
        result+=star*vec3(.694,.802,.951);
        for(int i=0;i<5;i++){
          float depth=float(i)/4.;
          float height=173.-depth*51.;
          vec2 hit=cameraPosition.xz+(height-cameraPosition.y)*ray;
          vec2 v=hit/height;
          float radius=length(v*vec2(1.12,.789));
          float angle=.867*exp(-1.24*radius)+depth*.17-ascent*.105;
          vec2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*v;
          vec2 uv=rot*(.649+depth*.158)+vec2(.645+.209*depth,.167-depth*.165);
          float n=cloud(uv);
          float curls=cloud(uv*2.167-vec2(n*.112,0.));
          float eddies=cloud(uv*4.98+vec2(curls*.064,.184));
          float rocks=.64*n+.244*curls+.116*eddies;
          float dist=radius+.626*(n-.51)+.343*(curls-.47)+.088*(eddies-.46);
          float border=.112+.238*pierce+depth*.127;
          float rho=dist-border+.056*sin(7.*v.x+4.1*v.y+depth+ascent*.6);
          float w=smoothstep(-.117,.133,rho)*smoothstep(.193,.563,rocks);
          float silver=exp(-abs(rho)*12.16);
          float relief=smoothstep(.282,.657,rocks+.625*min(.187,rho));
          vec3 bank=mix(vec3(.455,.162,.131),vec3(.068,.034,.099),relief);
          bank+=vec3(.933,.332,.093)*smoothstep(.163,.589,v.y+.273*v.x+.571*curls-.283)*(1.-relief*.789);
          bank+=vec3(1.604,.722,.189)*silver*(1.-.809*relief);
          bank+=vec3(.252,.101,.071)*smoothstep(.42,.701,eddies)*(.461+.802*curls);
          float gap=smoothstep(.012,.184,radius)*pierce+(1.-pierce);
          result=mix(result,bank,w*gap);
          result+=vec3(.212,.088,.038)*silver*gap*(.342+.811*rocks);
        }
        // Leave an open stretch of cobalt above the orange cloud rim.
        return mix(low,result,rise);
      }
      varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        float a=distance(d,sun);
        float f=clamp(dot(d,sun),0.,1.);
        float h=max(0.,d.y);
        vec3 dusk=sunsetFog(d);
        vec3 sky=mix(dusk,vec3(.025,.026,.068),1.-exp(-6.22*h));
        sky+=vec3(1.6,.244,.054)*exp(-4.8*a);
        vec2 uv=d.xz/(max(.0,d.y)+.24)*.361;
        uv.y+=clock*.003;
        float w=cloud(uv);
        float density=smoothstep(.394,.596,w+.075*h);
        float edge=1.-smoothstep(.46,.568,w);
        float trans=smoothstep(.017,.187,h);
        vec3 smoke=mix(vec3(.008,.009,.025),vec3(.166,.072,.104),edge);
        smoke+=vec3(1.313,.263,.03)*(exp(-2.412*a)+.16)*edge*edge;
        sky=mix(sky,smoke,density*trans);
        float cirrus=cloud(vec2(d.x-d.z*.711,d.y*7.5)+vec2(clock*.004,0.));
        float rays=smoothstep(.37,.6,cirrus);
        sky+=vec3(1.95,.303,.025)*pow(f,42.)*(.22+.78*rays);
        sky+=vec3(7.8,1.78,.31)*(1.-smoothstep(.102,.104,a))*(.32+.7*rays);
        sky+=vec3(.83,.088,.003)*exp(-38.*abs(a-.102));
        sky=mix(sky,dusk,.41*(1.-smoothstep(-.094,.113,d.y)));
        float stormCloud = smoothstep(.24,.57,w)*smoothstep(-.155,.36,h);
        sky*=mix(vec3(1.),vec3(.184,.213,.39),storm*(.82+.18*stormCloud));
        sky+=vec3(.172,.214,.318)*(1.-smoothstep(.223,.97,h))*storm*(1.-density)*.592;
        sky+=vec3(1.271,.529,.171)*lightning*(1.-density*.889);
        sky=mix(sky,dusk,smoothstep(.0,.069,-d.y)*smoothstep(36.,37.,clock));
        if(ascent>0.) sky=highClouds(d,sky);
        gl_FragColor=vec4(sky,1.);
      }`
    })
  ).renderOrder = -10;
  const sea = mesh(
    root,
    new PlaneGeometry(780, 780, 168, 168),
    new ShaderMaterial({
      uniforms,
      side: DoubleSide,
      vertexShader: weather + `
      varying vec3 wp; varying vec2 flow;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        flow=vec2(wp.x,wp.z+clock*2.);
        wp.y+=cloud(flow*.022)*5.;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
      fragmentShader: weather + `
      varying vec3 wp; varying vec2 flow;
      void main(){
        vec3 ray=wp-cameraPosition;
        vec3 d=normalize(ray);
        vec3 fog=sunsetFog(d);
        float f=max(dot(d,sun),0.);
        vec2 uv=flow*.053;
        float n=cloud(uv);
        float rim=max(n-cloud(uv+vec2(.042,.022)),0.);
        vec3 c=mix(vec3(.013,.014,.044),vec3(.49,.225,.223),smoothstep(.354,.655,n));
        c+=vec3(1.8,.75,.291)*(rim*4.+n*.31)*pow(f,5.);
        vec3 colour=mix(c,fog,smoothstep(19.,193.,length(ray)));
        if(clock>46.92&&clock<50.61){
          vec2 offset=wp.xz-vec2(123.62,-9.687);
          vec2 p=vec2(dot(offset,vec2(-.07812,-.99695)),dot(offset,vec2(-.99695,.07812)));
          float dist=length(p);
          float age=clock-47.27-dist/79.;
          float rise=smoothstep(-.09,.13,age);
          float heat=rise*(1.-smoothstep(.39,2.12,age))*(1.-smoothstep(49.16,50.61,clock));
          vec2 nm=texture2D(vapour,wp.xz*.0075).rg-.5;
          float crag=cloud(wp.xz*.047);
          float serration=cloud(wp.xz*.197);
          vec2 warp=nm*28.+vec2(crag-.5,serration-.5)*4.47;
          vec2 v=p+warp;
          float g=abs(v.x-.106*v.y-4.18*sin(v.y*.214));
          float g2=abs(v.x-.894*v.y+18.-5.42*sin(v.y*.126));
          float g3=abs(v.x+.761*v.y-4.+3.11*sin(v.y*.297));
          float g4=abs(v.y-.233*v.x-10.2-3.146*cos(v.x*.18));
          float seam=min(g,min(g2*1.89,min(g3*1.46,g4*1.63)));
          float width=rise*(.61+1.94*crag)*(.8+.8*smoothstep(.06,1.,age));
          float rimLight=exp(-.81*abs(seam-width));
          float river=1.-smoothstep(width*.26,width+.14,seam);
          float glow=exp(-seam*.184);
          float ash=max(0.,1.-smoothstep(1.,16.,seam));
          colour*=1.-heat*ash*.94;
          colour+=heat*(vec3(1.647,.169,.008)*(glow*.46+river)+vec3(5.14,1.672,.189)*rimLight)*(.27+1.12*serration);
          colour+=vec3(1.497,.705,.233)*exp(-abs(age-.094)*24.)*rise*(1.-smoothstep(48.243,49.076,clock));
        }
        gl_FragColor=vec4(colour,1.);
      }`
    }),
    0,
    -2,
    0,
    -PI / 2
  );
  return Object.assign(
    (t, dist) => {
      uniforms.clock.value = t;
      uniforms.ascent.value = t < BLACK ? t - ASCEND : -1;
      uniforms.storm.value = ramp(36.63, 40.58, t) * (1 - ramp(46.57, 50.849, t));
      uniforms.lightning.value = 0.689 * burstAt(t, HIT, 4) + 1.58 * burstAt(t, SPLIT, 3.63) + 0.582 * burstAt(t, GROUND, 3.1);
      sea.position.z = -dist;
    },
    { map }
  );
}
function ranges(world, rng2, map) {
  const pts = [], colors = [], faces = [];
  const crag = (x, y, z, r, cap = false) => {
    const n = r > 8 ? 55 : 35, m = r > 9 ? 20 : 14, base = pts.length / 3, s = rng2() * 6;
    const shift = (rng2() - 0.5) * r;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < n; i++) {
        const u = i / n, v = j / m, a = u * TAU;
        const strata = noise(u + s, v * 0.231 + s, 16) * 0.4 + noise(u + s, v * 0.091, 8) * 0.6;
        const broken = 0.414 + strata * 1.113 + 0.188 * (rng2() - 0.5);
        const rad = r * broken * (cap ? 0.99 + 0.33 * v : Math.min(1, 0.414 + Math.pow(v, 0.448) * 0.994)) * (1 + v * 0.61);
        const ridge = 0.42 * noise(u + s, 0.418, 8) + 0.58 * noise(u, 0.95 + s, 4);
        const sy = cap ? (ridge - 0.5) * 1.7 : (ridge - 0.5) * Math.min(r, 10) * 0.96;
        pts.push(
          x + Math.cos(a) * rad + v * shift,
          y + sy - v * Math.max(15, y + 13) + rng2() * 0.257,
          z + Math.sin(a) * rad * 0.811
        );
        colors.push(strata, broken, rng2());
        const b = base + j * n + i, c = base + j * n + (i + 1) % n;
        if (j < m) faces.push(b, c, b + n, c, c + n, b + n);
        if (j === 0 && i > 0 && i < n - 1) faces.push(base, c, b);
      }
  };
  for (let i = 0; i < 138; i++) {
    const a = TAU * rng2(), r = 151 + rng2() * 138;
    crag(Math.sin(a) * r, r * 0.127 * rng2() + 3, Math.cos(a) * r + 54, 6 + rng2() * 19);
  }
  const trees = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 47; i++) {
      const x = side * (29 + rng2() * 79), z = -62 + rng2() * 221;
      if (z > 96 && side > 0 && x < 63) continue;
      crag(x, 3 + rng2() * 20, z, 3 + rng2() * 10);
    }
    for (let i = 0; i < 12; i++) {
      const z = -13 + i * 10 + rng2() * 7, x = side * (12 + rng2() * 9), y = i >= 10 ? 5 + rng2() * 3 : 5 + rng2() * 17, r = 2 + rng2() * 2.8;
      crag(x, y, z, r);
      crag(x + side * r * 0.84, y - 3, z + r * 0.84, 0.52 * r);
      for (let k = 0; k < 6; k++)
        trees.push([x + (rng2() - 0.5) * r * 0.4, y - 0.4, z + (rng2() - 0.5) * r * 0.4, 0.48 + rng2() * 1.62]);
    }
  }
  crag(31, 8.04, 134.5, 11.99, true);
  crag(33, 7.42, 123.79, 4.93, true);
  for (const [x, y, z, r] of [
    [21, 6, 128, 4],
    [30, 5, 125, 4],
    [37, 7, 128, 4],
    [41, 9, 134, 3],
    [5, 8.2, 144, 3.98],
    [-11, 14, 141, 4],
    [-23, 23, 146, 6.5],
    [0, 6, 159, 6],
    [48, 10.3, 148, 4.62],
    [58, 11.4, 134, 3.51],
    [6, 4, 125, 2.67]
  ]) {
    crag(x, y, z, r, x === 5 || x === -11 || x === -23 || x > 43);
    for (let k = 0; k < 10; k++)
      trees.push([x + (rng2() - 0.5) * r * 0.47, y - 0.52, z + (rng2() - 0.5) * r * 0.45, 0.51 + rng2() * 2.13]);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pts, 3));
  g.setIndex(faces);
  g.setAttribute("tone", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  mesh(
    world,
    g,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { veins: { value: map } },
      vertexShader: `varying vec3 wp,n,c,rock;attribute vec3 tone;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;
      rock=position;c=tone;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp,n,c,rock;uniform sampler2D veins;
      void main(){
        vec3 ray=wp-cameraPosition;
        float d=length(ray);
        vec3 sun=vec3(.8554,.141,.4984);
        float f=max(0.,dot(sun,normalize(ray)));
        vec2 uv=vec2(rock.x+rock.z+rock.y*.128,rock.y*.25-rock.z*.16)*.084;
        float ridge=texture2D(veins,uv*.351).r;
        vec3 v=texture2D(veins,uv+ridge*.51).rgb;
        float pits=texture2D(veins,uv*vec2(4.,8.)+v.x*.34).g;
        vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
        float light=max(dot(normalize(mix(n,face,.39)+vec3(v.r-.5,ridge-.5,v.g-.5)),sun),0.);
        vec3 stone=mix(vec3(.008,.006,.014),vec3(.042,.042,.067),c.x*c.z)+vec3(.37,.098,.023)*light*c.x*c.x;
        stone*=.18+1.68*smoothstep(.26,.74,.27*pits+.51*v.r+.22*ridge);
        vec3 fog=vec3(.175,.117,.162)+vec3(1.27,.33,.066)*pow(f,6.);
        float air=1.-exp(-.00146*d-.000035*d*d);
        float mist=1.-smoothstep(-3.,6.,wp.y+2.*ridge);
        gl_FragColor=vec4(mix(stone,fog,air*.94+mist*(1.-air)*.71),1.);
      }`
    })
  );
  const pines = group(world), trunk = basic(1445145), needles = basic(1512482);
  for (const [x, y, z, s] of trees) {
    cyl(pines, trunk, x, y + 0.5 * s, z, 0.039 * s, 1.3 * s, "y", 5, 8e-3 * s);
    for (let i = 0; i < 6; i++) {
      const k = 1 - i / 9, w = 0.294 * k * s;
      const tuft = mesh(
        pines,
        new IcosahedronGeometry(w, 0),
        needles,
        x + Math.cos(i * 3) * w * 0.63,
        y + s * (0.41 + i * 0.138),
        z + Math.sin(i * 3) * w * 0.4
      );
      tuft.scale.set(1, 0.27 + rng2() * 0.317, 1);
      tuft.rotation.z = (rng2() - 0.5) * 0.41;
    }
  }
  pack(pines);
}
function citadel(world) {
  const e = group(world, 31, 8.38, 134.5);
  e.rotation.y = 0.826;
  const ink2 = basic(1641494), beam = basic(5315095), brass = basic(11423779), tile = basic(2233380, 1, { side: DoubleSide }), fire2 = basic(16737034, 5.89), red = basic(10821387);
  function roof(x, y, z, r) {
    const pts = [], ids = [];
    for (let side = 0; side < 4; side++) {
      let eave = function(u, f) {
        const d = r * (0.075 + 0.925 * f), w = u * d, h = y + r * (0.553 * (1 - f) ** 2 + 0.199 * u ** 4 * f ** 2);
        return [x + d * cos - w * sin, h, z + d * sin + w * cos];
      };
      const a = side * PI / 2, cos = Math.cos(a), sin = Math.sin(a);
      for (let i = 0; i <= 18; i++) {
        const u = i / 9 - 1;
        for (let j = 0; j <= 5; j++) {
          const idx = pts.length / 3;
          pts.push(...eave(u, j / 5));
          if (i > 0 && j > 0) ids.push(idx - 7, idx - 6, idx, idx, idx - 1, idx - 7);
        }
      }
      pipe(
        e,
        brass,
        [-1, -0.84, -0.666, 0, 0.666, 0.84, 1].map((u) => eave(u, 1)),
        r * 0.015,
        18
      );
      pipe(
        e,
        ink2,
        [0, 0.32, 0.61, 0.78, 1].map((f) => eave(1, f)),
        r * 0.031,
        10
      );
      const [tx, ty, tz] = eave(1, 1);
      cyl(e, ink2, tx, ty + r * 0.062, tz, r * 0.034, r * 0.149, "y", 5, 0);
      cyl(e, fire2, tx, ty - r * 0.157, tz, 0.018 * r, 0.102 * r, "y", 6, 0.024 * r);
      cyl(e, ink2, tx, ty - r * 0.119, tz, 8e-3 * r, 0.245 * r, "y", 4);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    g.setIndex(ids);
    mesh(e, g, tile);
  }
  function spire(x, y, z, r, levels) {
    for (let i = 0; i < levels; i++) {
      const w = r * (1 - i * 0.108), h = w * (i ? 0.508 : 0.657);
      box(e, ink2, x, y + 0.5 * h, z, w * 1.332, h, w * 1.332);
      box(e, beam, x, y + 0.27 * h, z, w * 1.521, h * 0.052, w * 1.521);
      box(e, beam, x, y + 0.932 * h, z, w * 1.63, h * 0.194, w * 1.63);
      for (let j = -3; j <= 3; j++) {
        box(e, j % 2 ? fire2 : brass, x + j * w * 0.177, y + 0.638 * h, z - w * 0.671, w * 0.091, h * 0.35, 0.023);
        box(e, beam, x + (j + 0.5) * w * 0.177, y + h * 0.5, z - w * 0.711, w * 0.047, h, w * 0.057);
        box(e, brass, x - w * 0.671, y + 0.638 * h, z + j * w * 0.177, 0.025, h * 0.35, w * 0.091);
      }
      roof(x, y + h, z, w);
      y += h + w * 0.197;
    }
    const s = r * (1 - levels * 0.09);
    cyl(e, ink2, x, y + s * 0.63, z, 0.085 * s, s * 1.2, "y", 9, 3e-3);
    for (let j = 0; j < 4; j++)
      cyl(e, brass, x, y + s * (0.39 + j * 0.116), z, 0.153 * s * (1 - j * 0.18), 0.046 * s, "y", 8);
  }
  box(e, ink2, 0, -0.727, 0, 19.7, 1.576, 13);
  box(e, beam, 0, -0.157, 0, 20.28, 0.195, 13.43);
  box(e, ink2, 0, 0.257, -4.629, 20, 0.92, 2.6);
  spire(0, 0, 1.6, 4.364, 5);
  spire(0, 0, -5.3, 2.29, 1);
  for (const s of [-1, 1]) {
    spire(s * 7, 0, 2.39, 2.65, 3);
    spire(s * 7.58, 0, -4, 1.766, 2);
    for (let i = 0; i <= 15; i++) {
      box(e, ink2, s * (2.5 + i * 0.459), 0.879, -5.91, 0.24, 0.53, 0.347);
      if (i % 4 === 1) cyl(e, fire2, s * (2.5 + i * 0.459), 1.48, -5.91, 0.081, 0.374, "y", 7);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (3.11 + 1.021 * i), y = 3.55 + i * 0.6, z = -5.6;
      cyl(e, ink2, x, y * 0.5, z, 0.033, y, "y", 5);
      box(e, red, x + s * 0.264, y - 1.02, z, 0.509, 1.942, 0.032);
      box(e, brass, x + s * 0.277, y - 0.472, z - 0.035, 0.254, 0.283, 0.021).rotation.z = 0.786;
    }
    halo(e, 16736775, s * 2.21, 1.35, -6, 3, 2, 0.38);
  }
  for (let i = 0; i < 15; i++) box(e, ink2, 0, -0.091 - i * 0.275, -6 - i * 0.24, 3.29, 0.324, 0.445);
  pack(e);
  for (const [x, y, z, k] of [
    [-10.92, 13.7, 141, 0.312],
    [5, 7.91, 144, 0.28],
    [-21, 21.7, 146, 0.45]
  ]) {
    const copy = e.clone();
    copy.position.set(x, y, z);
    copy.scale.setScalar(k);
    world.add(copy);
  }
}
function clouds(world, rng2) {
  const maps = [cloudTexture(0.568), cloudTexture(0.198)];
  for (let i = 0; i < 240; i++) {
    const z = rng2() * 246 - 72, x = (rng2() - 0.5) * 155;
    const w = 14 + rng2() * 37;
    const mist = new Sprite(
      new SpriteMaterial({
        map: maps[i % 2],
        color: i % 4 ? 16756105 : 6836580,
        transparent: true,
        depthWrite: false,
        opacity: 0.382 + rng2() * 0.54
      })
    );
    mist.position.set(x, 1 + rng2() * 6, z);
    mist.scale.set(w, w * (0.168 + rng2() * 0.165), 1);
    world.add(mist);
  }
}
function heaven(scene2) {
  const root = group(scene2), world = group(root), rng2 = random(5718);
  const dome = sunset(root, rng2);
  ranges(world, rng2, dome.map);
  citadel(world);
  clouds(world, rng2);
  const sun = new DirectionalLight(16752474, 4.58);
  sun.position.set(8.54, 2.99, 4.94);
  root.add(sun);
  const blue = new DirectionalLight(9883647, 0.73);
  blue.position.set(-2, 4, -3.5);
  root.add(blue);
  const ridge = group(root, DIST * Math.sin(BEARING), 0, DIST * Math.cos(BEARING));
  ridge.rotation.y = BEARING;
  const mountain = peak(ridge, dome.map), debris2 = landslide(ridge, dome.map);
  const run = (t, clock2) => {
    root.visible = t >= SKY;
    if (!root.visible) return;
    const dist = distanceFlown(t);
    world.position.z = -dist;
    dome(clock2, dist);
    ridge.visible = t >= TURN;
    if (ridge.visible) {
      mountain(t);
      debris2(t);
    }
  };
  run.stats = mountain.stats;
  return run;
}

// three/examples/jsm/controls/OrbitControls.js
var _changeEvent = { type: "change" };
var _startEvent = { type: "start" };
var _endEvent = { type: "end" };
var _ray = new Ray();
var _plane = new Plane();
var _TILT_LIMIT = Math.cos(70 * MathUtils.DEG2RAD);
var _v = new Vector3();
var _twoPI = 2 * Math.PI;
var _STATE = {
  NONE: -1,
  ROTATE: 0,
  DOLLY: 1,
  PAN: 2,
  TOUCH_ROTATE: 3,
  TOUCH_PAN: 4,
  TOUCH_DOLLY_PAN: 5,
  TOUCH_DOLLY_ROTATE: 6
};
var _EPS = 1e-6;
var OrbitControls = class extends Controls {
  /**
   * Constructs a new controls instance.
   *
   * @param {Object3D} object - The object that is managed by the controls.
   * @param {?HTMLElement} domElement - The HTML element used for event listeners.
   */
  constructor(object, domElement = null) {
    super(object, domElement);
    this.state = _STATE.NONE;
    this.target = new Vector3();
    this.cursor = new Vector3();
    this.minDistance = 0;
    this.maxDistance = Infinity;
    this.minZoom = 0;
    this.maxZoom = Infinity;
    this.minTargetRadius = 0;
    this.maxTargetRadius = Infinity;
    this.minPolarAngle = 0;
    this.maxPolarAngle = Math.PI;
    this.minAzimuthAngle = -Infinity;
    this.maxAzimuthAngle = Infinity;
    this.enableDamping = false;
    this.dampingFactor = 0.05;
    this.enableZoom = true;
    this.zoomSpeed = 1;
    this.enableRotate = true;
    this.rotateSpeed = 1;
    this.keyRotateSpeed = 1;
    this.enablePan = true;
    this.panSpeed = 1;
    this.screenSpacePanning = true;
    this.keyPanSpeed = 7;
    this.zoomToCursor = false;
    this.autoRotate = false;
    this.autoRotateSpeed = 2;
    this.keys = { LEFT: "ArrowLeft", UP: "ArrowUp", RIGHT: "ArrowRight", BOTTOM: "ArrowDown" };
    this.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
    this.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
    this.target0 = this.target.clone();
    this.position0 = this.object.position.clone();
    this.zoom0 = this.object.zoom;
    this._cursorStyle = "auto";
    this._domElementKeyEvents = null;
    this._lastPosition = new Vector3();
    this._lastQuaternion = new Quaternion();
    this._lastTargetPosition = new Vector3();
    this._quat = new Quaternion().setFromUnitVectors(object.up, new Vector3(0, 1, 0));
    this._quatInverse = this._quat.clone().invert();
    this._spherical = new Spherical();
    this._sphericalDelta = new Spherical();
    this._scale = 1;
    this._panOffset = new Vector3();
    this._rotateStart = new Vector2();
    this._rotateEnd = new Vector2();
    this._rotateDelta = new Vector2();
    this._panStart = new Vector2();
    this._panEnd = new Vector2();
    this._panDelta = new Vector2();
    this._dollyStart = new Vector2();
    this._dollyEnd = new Vector2();
    this._dollyDelta = new Vector2();
    this._dollyDirection = new Vector3();
    this._mouse = new Vector2();
    this._performCursorZoom = false;
    this._pointers = [];
    this._pointerPositions = {};
    this._controlActive = false;
    this._onPointerMove = onPointerMove.bind(this);
    this._onPointerDown = onPointerDown.bind(this);
    this._onPointerUp = onPointerUp.bind(this);
    this._onContextMenu = onContextMenu.bind(this);
    this._onMouseWheel = onMouseWheel.bind(this);
    this._onKeyDown = onKeyDown.bind(this);
    this._onTouchStart = onTouchStart.bind(this);
    this._onTouchMove = onTouchMove.bind(this);
    this._onMouseDown = onMouseDown.bind(this);
    this._onMouseMove = onMouseMove.bind(this);
    this._interceptControlDown = interceptControlDown.bind(this);
    this._interceptControlUp = interceptControlUp.bind(this);
    if (this.domElement !== null) {
      this.connect(this.domElement);
    }
    this.update();
  }
  /**
   * Defines the visual representation of the cursor.
   *
   * @type {('auto'|'grab')}
   * @default 'auto'
   */
  set cursorStyle(type) {
    this._cursorStyle = type;
    if (type === "grab") {
      this.domElement.style.cursor = "grab";
    } else {
      this.domElement.style.cursor = "auto";
    }
  }
  get cursorStyle() {
    return this._cursorStyle;
  }
  connect(element) {
    super.connect(element);
    this.domElement.addEventListener("pointerdown", this._onPointerDown);
    this.domElement.addEventListener("pointercancel", this._onPointerUp);
    this.domElement.addEventListener("contextmenu", this._onContextMenu);
    this.domElement.addEventListener("wheel", this._onMouseWheel, { passive: false });
    this.domElement.ownerDocument.addEventListener("keydown", this._interceptControlDown, { passive: true, capture: true });
    this.domElement.style.touchAction = "none";
  }
  disconnect() {
    this.state = _STATE.NONE;
    this.domElement.removeEventListener("pointerdown", this._onPointerDown);
    this.domElement.ownerDocument.removeEventListener("pointermove", this._onPointerMove);
    this.domElement.ownerDocument.removeEventListener("pointerup", this._onPointerUp);
    this.domElement.removeEventListener("pointercancel", this._onPointerUp);
    this.domElement.removeEventListener("wheel", this._onMouseWheel);
    this.domElement.removeEventListener("contextmenu", this._onContextMenu);
    this.stopListenToKeyEvents();
    this.domElement.ownerDocument.removeEventListener("keydown", this._interceptControlDown, { capture: true });
    this.domElement.ownerDocument.removeEventListener("keyup", this._interceptControlUp, { capture: true });
    this._controlActive = false;
    this._pointers.length = 0;
    this._pointerPositions = {};
    this.domElement.style.touchAction = "";
    this.domElement.style.cursor = "auto";
  }
  dispose() {
    this.disconnect();
  }
  /**
   * Get the current vertical rotation, in radians.
   *
   * @return {number} The current vertical rotation, in radians.
   */
  getPolarAngle() {
    return this._spherical.phi;
  }
  /**
   * Get the current horizontal rotation, in radians.
   *
   * @return {number} The current horizontal rotation, in radians.
   */
  getAzimuthalAngle() {
    return this._spherical.theta;
  }
  /**
   * Returns the distance from the camera to the target.
   *
   * @return {number} The distance from the camera to the target.
   */
  getDistance() {
    return this.object.position.distanceTo(this.target);
  }
  /**
   * Adds key event listeners to the given DOM element.
   * `window` is a recommended argument for using this method.
   *
   * @param {HTMLElement} domElement - The DOM element
   */
  listenToKeyEvents(domElement) {
    domElement.addEventListener("keydown", this._onKeyDown);
    this._domElementKeyEvents = domElement;
  }
  /**
   * Removes the key event listener previously defined with `listenToKeyEvents()`.
   */
  stopListenToKeyEvents() {
    if (this._domElementKeyEvents !== null) {
      this._domElementKeyEvents.removeEventListener("keydown", this._onKeyDown);
      this._domElementKeyEvents = null;
    }
  }
  /**
   * Save the current state of the controls. This can later be recovered with `reset()`.
   */
  saveState() {
    this.target0.copy(this.target);
    this.position0.copy(this.object.position);
    this.zoom0 = this.object.zoom;
  }
  /**
   * Reset the controls to their state from either the last time the `saveState()`
   * was called, or the initial state.
   */
  reset() {
    this.target.copy(this.target0);
    this.object.position.copy(this.position0);
    this.object.zoom = this.zoom0;
    this.object.updateProjectionMatrix();
    this.dispatchEvent(_changeEvent);
    this.update();
    this.state = _STATE.NONE;
  }
  /**
   * Programmatically pan the camera.
   *
   * @param {number} deltaX - The horizontal pan amount in pixels.
   * @param {number} deltaY - The vertical pan amount in pixels.
   */
  pan(deltaX, deltaY) {
    this._pan(deltaX, deltaY);
    this.update();
  }
  /**
   * Programmatically dolly in (zoom in for perspective camera).
   *
   * @param {number} dollyScale - The dolly scale factor.
   */
  dollyIn(dollyScale) {
    this._dollyIn(dollyScale);
    this.update();
  }
  /**
   * Programmatically dolly out (zoom out for perspective camera).
   *
   * @param {number} dollyScale - The dolly scale factor.
   */
  dollyOut(dollyScale) {
    this._dollyOut(dollyScale);
    this.update();
  }
  /**
   * Programmatically rotate the camera left (around the vertical axis).
   *
   * @param {number} angle - The rotation angle in radians.
   */
  rotateLeft(angle) {
    this._rotateLeft(angle);
    this.update();
  }
  /**
   * Programmatically rotate the camera up (around the horizontal axis).
   *
   * @param {number} angle - The rotation angle in radians.
   */
  rotateUp(angle) {
    this._rotateUp(angle);
    this.update();
  }
  update(deltaTime = null) {
    const position2 = this.object.position;
    _v.copy(position2).sub(this.target);
    _v.applyQuaternion(this._quat);
    this._spherical.setFromVector3(_v);
    if (this.autoRotate && this.state === _STATE.NONE) {
      this._rotateLeft(this._getAutoRotationAngle(deltaTime));
    }
    if (this.enableDamping) {
      this._spherical.theta += this._sphericalDelta.theta * this.dampingFactor;
      this._spherical.phi += this._sphericalDelta.phi * this.dampingFactor;
    } else {
      this._spherical.theta += this._sphericalDelta.theta;
      this._spherical.phi += this._sphericalDelta.phi;
    }
    let min = this.minAzimuthAngle;
    let max = this.maxAzimuthAngle;
    if (isFinite(min) && isFinite(max)) {
      if (min < -Math.PI) min += _twoPI;
      else if (min > Math.PI) min -= _twoPI;
      if (max < -Math.PI) max += _twoPI;
      else if (max > Math.PI) max -= _twoPI;
      if (min <= max) {
        this._spherical.theta = Math.max(min, Math.min(max, this._spherical.theta));
      } else {
        this._spherical.theta = this._spherical.theta > (min + max) / 2 ? Math.max(min, this._spherical.theta) : Math.min(max, this._spherical.theta);
      }
    }
    this._spherical.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this._spherical.phi));
    this._spherical.makeSafe();
    if (this.enableDamping === true) {
      this.target.addScaledVector(this._panOffset, this.dampingFactor);
    } else {
      this.target.add(this._panOffset);
    }
    this.target.sub(this.cursor);
    this.target.clampLength(this.minTargetRadius, this.maxTargetRadius);
    this.target.add(this.cursor);
    let zoomChanged = false;
    if (this.zoomToCursor && this._performCursorZoom || this.object.isOrthographicCamera) {
      this._spherical.radius = this._clampDistance(this._spherical.radius);
    } else {
      const prevRadius = this._spherical.radius;
      this._spherical.radius = this._clampDistance(this._spherical.radius * this._scale);
      zoomChanged = prevRadius != this._spherical.radius;
    }
    _v.setFromSpherical(this._spherical);
    _v.applyQuaternion(this._quatInverse);
    position2.copy(this.target).add(_v);
    this.object.lookAt(this.target);
    if (this.enableDamping === true) {
      this._sphericalDelta.theta *= 1 - this.dampingFactor;
      this._sphericalDelta.phi *= 1 - this.dampingFactor;
      this._panOffset.multiplyScalar(1 - this.dampingFactor);
    } else {
      this._sphericalDelta.set(0, 0, 0);
      this._panOffset.set(0, 0, 0);
    }
    if (this.zoomToCursor && this._performCursorZoom) {
      let newRadius = null;
      if (this.object.isPerspectiveCamera) {
        const prevRadius = _v.length();
        newRadius = this._clampDistance(prevRadius * this._scale);
        const radiusDelta = prevRadius - newRadius;
        this.object.position.addScaledVector(this._dollyDirection, radiusDelta);
        this.object.updateMatrixWorld();
        zoomChanged = !!radiusDelta;
      } else if (this.object.isOrthographicCamera) {
        const mouseBefore = new Vector3(this._mouse.x, this._mouse.y, 0);
        mouseBefore.unproject(this.object);
        const prevZoom = this.object.zoom;
        this.object.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.object.zoom / this._scale));
        this.object.updateProjectionMatrix();
        zoomChanged = prevZoom !== this.object.zoom;
        const mouseAfter = new Vector3(this._mouse.x, this._mouse.y, 0);
        mouseAfter.unproject(this.object);
        this.object.position.sub(mouseAfter).add(mouseBefore);
        this.object.updateMatrixWorld();
        newRadius = _v.length();
      } else {
        console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.");
        this.zoomToCursor = false;
      }
      if (newRadius !== null) {
        if (this.screenSpacePanning) {
          this.target.set(0, 0, -1).transformDirection(this.object.matrix).multiplyScalar(newRadius).add(this.object.position);
        } else {
          _ray.origin.copy(this.object.position);
          _ray.direction.set(0, 0, -1).transformDirection(this.object.matrix);
          if (Math.abs(this.object.up.dot(_ray.direction)) < _TILT_LIMIT) {
            this.object.lookAt(this.target);
          } else {
            _plane.setFromNormalAndCoplanarPoint(this.object.up, this.target);
            _ray.intersectPlane(_plane, this.target);
          }
        }
      }
    } else if (this.object.isOrthographicCamera) {
      const prevZoom = this.object.zoom;
      this.object.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.object.zoom / this._scale));
      if (prevZoom !== this.object.zoom) {
        this.object.updateProjectionMatrix();
        zoomChanged = true;
      }
    }
    this._scale = 1;
    this._performCursorZoom = false;
    if (zoomChanged || this._lastPosition.distanceToSquared(this.object.position) > _EPS || 8 * (1 - this._lastQuaternion.dot(this.object.quaternion)) > _EPS || this._lastTargetPosition.distanceToSquared(this.target) > _EPS) {
      this.dispatchEvent(_changeEvent);
      this._lastPosition.copy(this.object.position);
      this._lastQuaternion.copy(this.object.quaternion);
      this._lastTargetPosition.copy(this.target);
      return true;
    }
    return false;
  }
  _getAutoRotationAngle(deltaTime) {
    if (deltaTime !== null) {
      return _twoPI / 60 * this.autoRotateSpeed * deltaTime;
    } else {
      return _twoPI / 60 / 60 * this.autoRotateSpeed;
    }
  }
  _getZoomScale(delta) {
    const normalizedDelta = Math.abs(delta * 0.01);
    return Math.pow(0.95, this.zoomSpeed * normalizedDelta);
  }
  _rotateLeft(angle) {
    this._sphericalDelta.theta -= angle;
  }
  _rotateUp(angle) {
    this._sphericalDelta.phi -= angle;
  }
  _panLeft(distance, objectMatrix) {
    _v.setFromMatrixColumn(objectMatrix, 0);
    _v.multiplyScalar(-distance);
    this._panOffset.add(_v);
  }
  _panUp(distance, objectMatrix) {
    if (this.screenSpacePanning === true) {
      _v.setFromMatrixColumn(objectMatrix, 1);
    } else {
      _v.setFromMatrixColumn(objectMatrix, 0);
      _v.crossVectors(this.object.up, _v);
    }
    _v.multiplyScalar(distance);
    this._panOffset.add(_v);
  }
  // deltaX and deltaY are in pixels; right and down are positive
  _pan(deltaX, deltaY) {
    const element = this.domElement;
    if (this.object.isPerspectiveCamera) {
      const position2 = this.object.position;
      _v.copy(position2).sub(this.target);
      let targetDistance = _v.length();
      targetDistance *= Math.tan(this.object.fov / 2 * Math.PI / 180);
      this._panLeft(2 * deltaX * targetDistance / element.clientHeight, this.object.matrix);
      this._panUp(2 * deltaY * targetDistance / element.clientHeight, this.object.matrix);
    } else if (this.object.isOrthographicCamera) {
      this._panLeft(deltaX * (this.object.right - this.object.left) / this.object.zoom / element.clientWidth, this.object.matrix);
      this._panUp(deltaY * (this.object.top - this.object.bottom) / this.object.zoom / element.clientHeight, this.object.matrix);
    } else {
      console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.");
      this.enablePan = false;
    }
  }
  _dollyOut(dollyScale) {
    if (this.object.isPerspectiveCamera || this.object.isOrthographicCamera) {
      this._scale /= dollyScale;
    } else {
      console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.");
      this.enableZoom = false;
    }
  }
  _dollyIn(dollyScale) {
    if (this.object.isPerspectiveCamera || this.object.isOrthographicCamera) {
      this._scale *= dollyScale;
    } else {
      console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.");
      this.enableZoom = false;
    }
  }
  _updateZoomParameters(x, y) {
    if (!this.zoomToCursor) {
      return;
    }
    this._performCursorZoom = true;
    const rect = this.domElement.getBoundingClientRect();
    const dx = x - rect.left;
    const dy = y - rect.top;
    const w = rect.width;
    const h = rect.height;
    this._mouse.x = dx / w * 2 - 1;
    this._mouse.y = -(dy / h) * 2 + 1;
    this._dollyDirection.set(this._mouse.x, this._mouse.y, 1).unproject(this.object).sub(this.object.position).normalize();
  }
  _clampDistance(dist) {
    return Math.max(this.minDistance, Math.min(this.maxDistance, dist));
  }
  //
  // event callbacks - update the object state
  //
  _handleMouseDownRotate(event) {
    this._rotateStart.set(event.clientX, event.clientY);
  }
  _handleMouseDownDolly(event) {
    this._updateZoomParameters(event.clientX, event.clientY);
    this._dollyStart.set(event.clientX, event.clientY);
  }
  _handleMouseDownPan(event) {
    this._panStart.set(event.clientX, event.clientY);
  }
  _handleMouseMoveRotate(event) {
    this._rotateEnd.set(event.clientX, event.clientY);
    this._rotateDelta.subVectors(this._rotateEnd, this._rotateStart).multiplyScalar(this.rotateSpeed);
    const element = this.domElement;
    this._rotateLeft(_twoPI * this._rotateDelta.x / element.clientHeight);
    this._rotateUp(_twoPI * this._rotateDelta.y / element.clientHeight);
    this._rotateStart.copy(this._rotateEnd);
    this.update();
  }
  _handleMouseMoveDolly(event) {
    this._dollyEnd.set(event.clientX, event.clientY);
    this._dollyDelta.subVectors(this._dollyEnd, this._dollyStart);
    if (this._dollyDelta.y > 0) {
      this._dollyOut(this._getZoomScale(this._dollyDelta.y));
    } else if (this._dollyDelta.y < 0) {
      this._dollyIn(this._getZoomScale(this._dollyDelta.y));
    }
    this._dollyStart.copy(this._dollyEnd);
    if (this.zoomToCursor) {
      this._performCursorZoom = true;
      this._dollyDirection.set(this._mouse.x, this._mouse.y, 1).unproject(this.object).sub(this.object.position).normalize();
    }
    this.update();
  }
  _handleMouseMovePan(event) {
    this._panEnd.set(event.clientX, event.clientY);
    this._panDelta.subVectors(this._panEnd, this._panStart).multiplyScalar(this.panSpeed);
    this._pan(this._panDelta.x, this._panDelta.y);
    this._panStart.copy(this._panEnd);
    this.update();
  }
  _handleMouseWheel(event) {
    this._updateZoomParameters(event.clientX, event.clientY);
    if (event.deltaY < 0) {
      this._dollyIn(this._getZoomScale(event.deltaY));
    } else if (event.deltaY > 0) {
      this._dollyOut(this._getZoomScale(event.deltaY));
    }
    this.update();
  }
  _handleKeyDown(event) {
    let needsUpdate = false;
    switch (event.code) {
      case this.keys.UP:
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
          if (this.enableRotate) {
            this._rotateUp(_twoPI * this.keyRotateSpeed / this.domElement.clientHeight);
          }
        } else {
          if (this.enablePan) {
            this._pan(0, this.keyPanSpeed);
          }
        }
        needsUpdate = true;
        break;
      case this.keys.BOTTOM:
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
          if (this.enableRotate) {
            this._rotateUp(-_twoPI * this.keyRotateSpeed / this.domElement.clientHeight);
          }
        } else {
          if (this.enablePan) {
            this._pan(0, -this.keyPanSpeed);
          }
        }
        needsUpdate = true;
        break;
      case this.keys.LEFT:
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
          if (this.enableRotate) {
            this._rotateLeft(_twoPI * this.keyRotateSpeed / this.domElement.clientHeight);
          }
        } else {
          if (this.enablePan) {
            this._pan(this.keyPanSpeed, 0);
          }
        }
        needsUpdate = true;
        break;
      case this.keys.RIGHT:
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
          if (this.enableRotate) {
            this._rotateLeft(-_twoPI * this.keyRotateSpeed / this.domElement.clientHeight);
          }
        } else {
          if (this.enablePan) {
            this._pan(-this.keyPanSpeed, 0);
          }
        }
        needsUpdate = true;
        break;
    }
    if (needsUpdate) {
      event.preventDefault();
      this.update();
    }
  }
  _handleTouchStartRotate(event) {
    if (this._pointers.length === 1) {
      this._rotateStart.set(event.pageX, event.pageY);
    } else {
      const position2 = this._getSecondPointerPosition(event);
      const x = 0.5 * (event.pageX + position2.x);
      const y = 0.5 * (event.pageY + position2.y);
      this._rotateStart.set(x, y);
    }
  }
  _handleTouchStartPan(event) {
    if (this._pointers.length === 1) {
      this._panStart.set(event.pageX, event.pageY);
    } else {
      const position2 = this._getSecondPointerPosition(event);
      const x = 0.5 * (event.pageX + position2.x);
      const y = 0.5 * (event.pageY + position2.y);
      this._panStart.set(x, y);
    }
  }
  _handleTouchStartDolly(event) {
    const position2 = this._getSecondPointerPosition(event);
    const dx = event.pageX - position2.x;
    const dy = event.pageY - position2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    this._dollyStart.set(0, distance);
  }
  _handleTouchStartDollyPan(event) {
    if (this.enableZoom) this._handleTouchStartDolly(event);
    if (this.enablePan) this._handleTouchStartPan(event);
  }
  _handleTouchStartDollyRotate(event) {
    if (this.enableZoom) this._handleTouchStartDolly(event);
    if (this.enableRotate) this._handleTouchStartRotate(event);
  }
  _handleTouchMoveRotate(event) {
    if (this._pointers.length == 1) {
      this._rotateEnd.set(event.pageX, event.pageY);
    } else {
      const position2 = this._getSecondPointerPosition(event);
      const x = 0.5 * (event.pageX + position2.x);
      const y = 0.5 * (event.pageY + position2.y);
      this._rotateEnd.set(x, y);
    }
    this._rotateDelta.subVectors(this._rotateEnd, this._rotateStart).multiplyScalar(this.rotateSpeed);
    const element = this.domElement;
    this._rotateLeft(_twoPI * this._rotateDelta.x / element.clientHeight);
    this._rotateUp(_twoPI * this._rotateDelta.y / element.clientHeight);
    this._rotateStart.copy(this._rotateEnd);
  }
  _handleTouchMovePan(event) {
    if (this._pointers.length === 1) {
      this._panEnd.set(event.pageX, event.pageY);
    } else {
      const position2 = this._getSecondPointerPosition(event);
      const x = 0.5 * (event.pageX + position2.x);
      const y = 0.5 * (event.pageY + position2.y);
      this._panEnd.set(x, y);
    }
    this._panDelta.subVectors(this._panEnd, this._panStart).multiplyScalar(this.panSpeed);
    this._pan(this._panDelta.x, this._panDelta.y);
    this._panStart.copy(this._panEnd);
  }
  _handleTouchMoveDolly(event) {
    const position2 = this._getSecondPointerPosition(event);
    const dx = event.pageX - position2.x;
    const dy = event.pageY - position2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    this._dollyEnd.set(0, distance);
    this._dollyDelta.set(0, Math.pow(this._dollyEnd.y / this._dollyStart.y, this.zoomSpeed));
    this._dollyOut(this._dollyDelta.y);
    this._dollyStart.copy(this._dollyEnd);
    const centerX = (event.pageX + position2.x) * 0.5;
    const centerY = (event.pageY + position2.y) * 0.5;
    this._updateZoomParameters(centerX, centerY);
  }
  _handleTouchMoveDollyPan(event) {
    if (this.enableZoom) this._handleTouchMoveDolly(event);
    if (this.enablePan) this._handleTouchMovePan(event);
  }
  _handleTouchMoveDollyRotate(event) {
    if (this.enableZoom) this._handleTouchMoveDolly(event);
    if (this.enableRotate) this._handleTouchMoveRotate(event);
  }
  // pointers
  _addPointer(event) {
    this._pointers.push(event.pointerId);
  }
  _removePointer(event) {
    delete this._pointerPositions[event.pointerId];
    for (let i = 0; i < this._pointers.length; i++) {
      if (this._pointers[i] == event.pointerId) {
        this._pointers.splice(i, 1);
        return;
      }
    }
  }
  _isTrackingPointer(event) {
    for (let i = 0; i < this._pointers.length; i++) {
      if (this._pointers[i] == event.pointerId) return true;
    }
    return false;
  }
  _trackPointer(event) {
    let position2 = this._pointerPositions[event.pointerId];
    if (position2 === void 0) {
      position2 = new Vector2();
      this._pointerPositions[event.pointerId] = position2;
    }
    position2.set(event.pageX, event.pageY);
  }
  _getSecondPointerPosition(event) {
    const pointerId = event.pointerId === this._pointers[0] ? this._pointers[1] : this._pointers[0];
    return this._pointerPositions[pointerId];
  }
  //
  _customWheelEvent(event) {
    const mode = event.deltaMode;
    const newEvent = {
      clientX: event.clientX,
      clientY: event.clientY,
      deltaY: event.deltaY
    };
    switch (mode) {
      case 1:
        newEvent.deltaY *= 16;
        break;
      case 2:
        newEvent.deltaY *= 100;
        break;
    }
    if (event.ctrlKey && !this._controlActive) {
      newEvent.deltaY *= 10;
    }
    return newEvent;
  }
};
function onPointerDown(event) {
  if (this.enabled === false) return;
  if (this._pointers.length === 0) {
    this.domElement.setPointerCapture(event.pointerId);
    this.domElement.ownerDocument.addEventListener("pointermove", this._onPointerMove);
    this.domElement.ownerDocument.addEventListener("pointerup", this._onPointerUp);
  }
  if (this._isTrackingPointer(event)) return;
  this._addPointer(event);
  if (event.pointerType === "touch") {
    this._onTouchStart(event);
  } else {
    this._onMouseDown(event);
  }
  if (this._cursorStyle === "grab") {
    this.domElement.style.cursor = "grabbing";
  }
}
function onPointerMove(event) {
  if (this.enabled === false) return;
  if (event.pointerType === "touch") {
    this._onTouchMove(event);
  } else {
    this._onMouseMove(event);
  }
}
function onPointerUp(event) {
  this._removePointer(event);
  switch (this._pointers.length) {
    case 0:
      this.domElement.releasePointerCapture(event.pointerId);
      this.domElement.ownerDocument.removeEventListener("pointermove", this._onPointerMove);
      this.domElement.ownerDocument.removeEventListener("pointerup", this._onPointerUp);
      this.dispatchEvent(_endEvent);
      this.state = _STATE.NONE;
      if (this._cursorStyle === "grab") {
        this.domElement.style.cursor = "grab";
      }
      break;
    case 1:
      const pointerId = this._pointers[0];
      const position2 = this._pointerPositions[pointerId];
      this._onTouchStart({ pointerId, pageX: position2.x, pageY: position2.y });
      break;
  }
}
function onMouseDown(event) {
  let mouseAction;
  switch (event.button) {
    case 0:
      mouseAction = this.mouseButtons.LEFT;
      break;
    case 1:
      mouseAction = this.mouseButtons.MIDDLE;
      break;
    case 2:
      mouseAction = this.mouseButtons.RIGHT;
      break;
    default:
      mouseAction = -1;
  }
  switch (mouseAction) {
    case MOUSE.DOLLY:
      if (this.enableZoom === false) return;
      this._handleMouseDownDolly(event);
      this.state = _STATE.DOLLY;
      break;
    case MOUSE.ROTATE:
      if (event.ctrlKey || event.metaKey || event.shiftKey) {
        if (this.enablePan === false) return;
        this._handleMouseDownPan(event);
        this.state = _STATE.PAN;
      } else {
        if (this.enableRotate === false) return;
        this._handleMouseDownRotate(event);
        this.state = _STATE.ROTATE;
      }
      break;
    case MOUSE.PAN:
      if (event.ctrlKey || event.metaKey || event.shiftKey) {
        if (this.enableRotate === false) return;
        this._handleMouseDownRotate(event);
        this.state = _STATE.ROTATE;
      } else {
        if (this.enablePan === false) return;
        this._handleMouseDownPan(event);
        this.state = _STATE.PAN;
      }
      break;
    default:
      this.state = _STATE.NONE;
  }
  if (this.state !== _STATE.NONE) {
    this.dispatchEvent(_startEvent);
  }
}
function onMouseMove(event) {
  switch (this.state) {
    case _STATE.ROTATE:
      if (this.enableRotate === false) return;
      this._handleMouseMoveRotate(event);
      break;
    case _STATE.DOLLY:
      if (this.enableZoom === false) return;
      this._handleMouseMoveDolly(event);
      break;
    case _STATE.PAN:
      if (this.enablePan === false) return;
      this._handleMouseMovePan(event);
      break;
  }
}
function onMouseWheel(event) {
  if (this.enabled === false || this.enableZoom === false || this.state !== _STATE.NONE) return;
  event.preventDefault();
  this.dispatchEvent(_startEvent);
  this._handleMouseWheel(this._customWheelEvent(event));
  this.dispatchEvent(_endEvent);
}
function onKeyDown(event) {
  if (this.enabled === false) return;
  this._handleKeyDown(event);
}
function onTouchStart(event) {
  this._trackPointer(event);
  switch (this._pointers.length) {
    case 1:
      switch (this.touches.ONE) {
        case TOUCH.ROTATE:
          if (this.enableRotate === false) {
            this.state = _STATE.NONE;
            break;
          }
          this._handleTouchStartRotate(event);
          this.state = _STATE.TOUCH_ROTATE;
          break;
        case TOUCH.PAN:
          if (this.enablePan === false) {
            this.state = _STATE.NONE;
            break;
          }
          this._handleTouchStartPan(event);
          this.state = _STATE.TOUCH_PAN;
          break;
        default:
          this.state = _STATE.NONE;
      }
      break;
    case 2:
      switch (this.touches.TWO) {
        case TOUCH.DOLLY_PAN:
          if (this.enableZoom === false && this.enablePan === false) return;
          this._handleTouchStartDollyPan(event);
          this.state = _STATE.TOUCH_DOLLY_PAN;
          break;
        case TOUCH.DOLLY_ROTATE:
          if (this.enableZoom === false && this.enableRotate === false) return;
          this._handleTouchStartDollyRotate(event);
          this.state = _STATE.TOUCH_DOLLY_ROTATE;
          break;
        default:
          this.state = _STATE.NONE;
      }
      break;
    default:
      this.state = _STATE.NONE;
  }
  if (this.state !== _STATE.NONE) {
    this.dispatchEvent(_startEvent);
  }
}
function onTouchMove(event) {
  this._trackPointer(event);
  switch (this.state) {
    case _STATE.TOUCH_ROTATE:
      if (this.enableRotate === false) return;
      this._handleTouchMoveRotate(event);
      this.update();
      break;
    case _STATE.TOUCH_PAN:
      if (this.enablePan === false) return;
      this._handleTouchMovePan(event);
      this.update();
      break;
    case _STATE.TOUCH_DOLLY_PAN:
      if (this.enableZoom === false && this.enablePan === false) return;
      this._handleTouchMoveDollyPan(event);
      this.update();
      break;
    case _STATE.TOUCH_DOLLY_ROTATE:
      if (this.enableZoom === false && this.enableRotate === false) return;
      this._handleTouchMoveDollyRotate(event);
      this.update();
      break;
    default:
      this.state = _STATE.NONE;
  }
}
function onContextMenu(event) {
  if (this.enabled === false) return;
  event.preventDefault();
}
function interceptControlDown(event) {
  if (event.key === "Control") {
    this._controlActive = true;
    this.domElement.ownerDocument.addEventListener("keyup", this._interceptControlUp, { passive: true, capture: true });
  }
}
function interceptControlUp(event) {
  if (event.key === "Control") {
    this._controlActive = false;
    this.domElement.ownerDocument.removeEventListener("keyup", this._interceptControlUp, { passive: true, capture: true });
  }
}

// forge.js
function antique(M2) {
  const rng2 = random(871);
  const patina = paint(768, 768, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let i = 0, y = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const u = x / w, v = y / h, f = fbm(u, v), q = fbm(v + 0.12, u + 0.37);
        const grit = (rng2() - 0.5) * 63 + 65 * (noise(u, v, 128) - 0.5);
        const streak = (noise(u * 8, v, 16) - 0.5) * 24;
        const pit = rng2() > 0.972 ? 91 * rng2() : 0;
        const base = 147 + (q - 0.5) * 216 + grit + streak - pit;
        const oxidation = ramp(0.5, 0.674, f + grit * 1e-3);
        const copper = ramp(0.588, 0.72, q + 3e-3 * streak);
        im.data[i] = base + 43 * oxidation - 85 * copper;
        im.data[i + 1] = base - 62 * oxidation - 31 * copper;
        im.data[i + 2] = base - 92 * oxidation - 18 * copper;
        im.data[i + 3] = 255;
      }
    c.putImageData(im, 0, 0);
    for (let n = 0; n < 1070; n++) {
      c.save();
      c.translate(w * rng2(), h * rng2());
      c.rotate(rng2() * PI);
      c.fillStyle = n % 2 ? "#e1c09b49" : "#0e070869";
      c.fillRect(0, 0, 0.3 + rng2() * 2.3, rng2() ** 3 * 51);
      c.restore();
    }
  });
  patina.wrapS = patina.wrapT = RepeatWrapping;
  const metal = (hex, m, r, normal = 0.99) => {
    const mat = standard(hex, m, r, {
      map: patina,
      normalMap: M2.concrete.normalMap,
      normalScale: new Vector2(normal, normal)
    });
    mat.userData.cast = true;
    return mat;
  };
  const iron = metal(8943977, 0.62, 0.478), gun = metal(5327940, 0.55, 0.544), brown = metal(10244658, 0.42, 0.68), brass = metal(16759910, 0.66, 0.374, 0.692), gold = metal(16768399, 0.54, 0.398, 0.47), chain = metal(11113082, 0.78, 0.384, 0.68);
  const stone = standard(6643542, 0.08, 0.93, {
    map: M2.concrete.map,
    normalMap: M2.concrete.normalMap,
    normalScale: new Vector2(1.63, 1.63)
  });
  const brick = stone.clone();
  brick.color.set(4801858);
  const trim = standard(9663818, 0.65, 0.395, { map: patina, normalMap: M2.cast.normalMap });
  const coal = basic(16728328, 1.85), flame = basic(16751409, 4.25);
  return { iron, gun, brown, brass, gold, chain, stone, brick, trim, coal, flame, black: M2.rubber, patina };
}
function plate(p, mat, verts, z, d = 0.064, r = 0.012) {
  const s = new Shape(verts.map(([x, y]) => new Vector2(x, y)));
  s.closePath();
  return mesh(
    p,
    new ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: true,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 2,
      steps: 1
    }),
    mat,
    0,
    0,
    z
  );
}
function horn(p, mat, coords, r, segments = 26) {
  const curve = new CatmullRomCurve3(coords.map((v) => V(...v)));
  const geo = new TubeGeometry(curve, segments, r, 12, false);
  const att = geo.attributes.position;
  for (let j = 0; j <= segments; j++) {
    const t = j / segments, c = curve.getPointAt(t), s = Math.pow(1 - t, 0.73) * (0.98 + 0.07 * Math.cos(j * 1.8));
    for (let k = 0; k <= 12; k++) {
      const i = j * 13 + k, v = V().fromBufferAttribute(att, i).sub(c).multiplyScalar(s).add(c);
      att.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return mesh(p, geo, mat);
}
var linkGeo = new TorusGeometry(0.5, 0.137, 7, 18);
linkGeo.scale(1.55, 1, 1);
var align = new Object3D();
var unit = V(1, 0, 0);
function links(parent, mat, start, end, width, sag = 0, drop = Infinity, kick = 1) {
  const a = V(...start), b = V(...end), num = Math.max(3, Math.ceil((a.distanceTo(b) + sag * 0.66) / (width * 1.211)));
  const chain = new InstancedMesh(linkGeo, mat, num);
  chain.frustumCulled = false;
  chain.castShadow = true;
  chain.receiveShadow = true;
  parent.add(chain);
  const along = V(), dir = V(), up = V(0, 1, 0);
  function update(t) {
    const elapsed = t - drop;
    const u = clamp(elapsed / 0.911);
    const l = ramp(0.024, 0.84, u);
    const pivot = b.clone().sub(a), kickSide = Math.sign(a.x) || 1;
    const pendulum = (u * 0.91 + 0.094 * Math.sin(PI * u) * Math.cos(u * 6)) * PI * 0.5;
    const gravity = 9.81;
    for (let i = 0; i < num; i++) {
      const f = (i + 0.5) / num;
      const point = (k, out) => {
        out.copy(pivot).multiplyScalar(k);
        out.y -= sag * 4 * k * (1 - k);
        if (elapsed > 0) {
          const fall = Math.min(12, elapsed ** 2 * gravity * 0.75);
          const x = out.x;
          out.x = x * Math.cos(pendulum) + kickSide * 1.3 * Math.sin(PI * u) * k * k * kick;
          out.y = mix(out.y, -k * pivot.length(), l) - fall * 0.73 - 0.3 * Math.sin(k * 7 + u * 10) * u;
          out.z += 0.67 * k * Math.sin(4 * u + 2 * k) * u;
        }
        return out.add(a);
      };
      point(f, align.position);
      point(f + 2e-3, dir);
      point(f - 2e-3, along);
      dir.sub(along).normalize();
      align.quaternion.setFromUnitVectors(unit, dir);
      align.rotateX(i % 2 * PI / 2 + 0.37 + 0.12 * Math.sin(i * 2.314) + 2 * u);
      align.scale.setScalar(width);
      align.updateMatrix();
      chain.setMatrixAt(i, align.matrix);
    }
    chain.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return (t) => {
    chain.visible = t < drop + 1.31;
    if (chain.visible) update(t);
  };
}
function runeTexture(phrase = "\u93AE\u9B42\u5C01\u7981", red = false) {
  const rng2 = random(1007);
  return paint(192, 768, (c, w, h) => {
    c.fillStyle = red ? "#941f0e" : "#c29251";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = red ? "#e29a55" : "#7f210f";
    c.lineWidth = 7;
    c.strokeRect(13, 13, w - 26, h - 26);
    c.lineWidth = 3;
    c.strokeRect(23, 23, w - 46, h - 46);
    c.fillStyle = c.strokeStyle;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = 'bold 129px "Songti SC",serif';
    Array.from(phrase).forEach((ch, i) => c.fillText(ch, w / 2, 106 + 149 * i, 143));
    c.beginPath();
    c.arc(96, 672, 49, 0, TAU);
    c.stroke();
    c.font = 'bold 67px "Songti SC",serif';
    c.fillText("\u5370", 96, 675);
    aged(c, w, h, 1.5);
    for (let i = 0; i < 90; i++) c.clearRect(rng2() * w, 736 + rng2() * 32, rng2() * 10, rng2() * 48);
  });
}
function seal(parent, F, radius, x, y, z, letter = "\u5C01") {
  const disk = group(parent, x, y, z);
  cyl(disk, F.gun, 0, 0, 0, radius, 0.145, "z", 12);
  for (const [r, m, s] of [
    [0.971, F.gold, 0.031],
    [0.794, F.brass, 0.062],
    [0.679, F.gold, 0.022]
  ]) {
    ring(disk, m, 0, 0, 0.066, radius * r, radius * s);
  }
  for (let i = 0; i < 18; i++) {
    const a = i * TAU / 18;
    cyl(
      disk,
      F.brass,
      radius * 0.88 * Math.cos(a),
      radius * 0.88 * Math.sin(a),
      0.081,
      radius * 0.044,
      0.039,
      "z",
      6
    );
  }
  const map = paint(512, 512, (c, w, h) => {
    c.fillStyle = "#761f0b";
    c.beginPath();
    c.arc(256, 256, 241, 0, TAU);
    c.fill();
    c.fillStyle = "#ffc683";
    c.font = 'bold 354px "Songti SC","SimSun",serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(letter, 255, 268);
    aged(c, w, h, 0.72);
  });
  const face = standard(16758903, 0.32, 0.647, {
    map,
    emissiveMap: map,
    emissive: 16744497,
    emissiveIntensity: 0.36,
    transparent: true,
    depthWrite: false
  });
  plane(disk, face, 0, 0, 0.082, radius * 1.41, radius * 1.41);
  return { disk, face };
}

// cage.js
function cage(parent, F) {
  const root = group(parent, 0, TOP, 0), moves = [], rig = [], paper = [], gems = [];
  const rng2 = random(772);
  const parchment = [false, true].map(
    (red, i) => standard(13811356, 0.011, 0.98, {
      map: runeTexture(i ? "\u6C38\u93AE\u7121\u9593" : "\u7384\u5929\u5C01\u7981", red),
      transparent: true,
      side: DoubleSide,
      alphaTest: 0.37
    })
  );
  const ember = basic(16721154, 2.1), hidden = F.gun;
  function tag(p, x, y, z, w, h, a, i, time) {
    const pivot = group(p, x, y, z);
    pivot.rotation.z = a;
    const g = new PlaneGeometry(w, h, 4, 14);
    g.translate(0, -h * 0.5, 0);
    const pos = g.attributes.position;
    for (let i2 = 0; i2 < pos.count; i2++) {
      const u = pos.getX(i2) / w, v = -pos.getY(i2) / h;
      pos.setZ(i2, v * 0.052 + 0.024 * Math.sin(v * 10 + u * 1.11) * v);
    }
    g.computeVertexNormals();
    mesh(pivot, g, parchment[i % 2]);
    cyl(pivot, F.gold, 0, -0.034, 6e-3, w * 0.082, 0.02, "z", 8);
    paper.push({ p: pivot, a, n: rng2() * 9, time });
  }
  function move(p, start, span, to, rot, fall = 0) {
    const from = p.position.clone(), r = p.rotation.clone();
    moves.push((t) => {
      const u = clamp((t - start) / span), v = 1 - (1 - u) ** 3, drift = ramp(0.02, 0.91, u);
      const k = mix(v, drift, 0.45) + Math.sin(PI * u * 3.5) * 0.057 * Math.sin(PI * u);
      p.position.copy(from).addScaledVector(to, k);
      p.position.y -= fall * u * u;
      p.rotation.set(r.x + rot.x * k, r.y + rot.y * k, r.z + rot.z * k);
    });
  }
  const ground2 = group(root);
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const x = s * (2.62 + 0.45 * k), z = -0.38 + k * 0.41;
      cyl(ground2, F.brick, x, 1.31, z, 0.202, 3.1, "y", 8, 0.138);
      for (let j = 0; j < 6; j++)
        cyl(ground2, j % 2 ? F.gun : F.brown, x, 0.245 + j * 0.42, z, 0.242, 0.14, "y", 8);
      cyl(ground2, F.brass, x, 2.68, z, 0.266, 0.153, "y", 8);
      cyl(ground2, F.iron, x, 2.912, z, 0.238, 0.433, "y", 8, 0.03);
      ring(ground2, F.iron, x, 2.57, z + 0.16, 0.259, 0.054);
      for (const v of [-1, 1]) cyl(ground2, F.brass, x + v * 0.147, 1.5, z + 0.122, 0.042, 0.046, "z", 6);
      links(root, F.chain, [x, 2.72, z], [s * (6.48 + 0.31 * k), 6.94, -2.12 + k], 0.171, 0.28);
      links(root, F.iron, [x, 0.71, z], [s * 5.66, 2.72, k * 1.866], 0.128, 0.77);
    }
    for (const [n, [ax, ay, az, bx, by, bz, w, sag]] of [
      [5.83, 5.41, -0.28, 0.059, 1.23, 1.216, 0.186, 0.228],
      [4.35, 0.074, 1.66, 0.058, 1.21, 1.241, 0.17, 0.21],
      [3.096, 2.64, 0.21, 0.492, 0.55, 1.173, 0.125, 0.255],
      [4.87, 1.42, 0.667, 0.643, 1.938, 0.876, 0.102, 0.251]
    ].entries()) {
      rig.push(
        links(root, F.chain, [s * ax, ay, az], [s * bx, by, bz], w, sag, LOCKS[0] + n * 0.052 + s * 0.024)
      );
    }
    const grille = group(root, s * 1.166, 0, -0.05);
    const d = (x) => s * (x - 1.166);
    for (let j = 0; j < 4; j++) {
      const a = (j + 0.54) * 0.334, radial2 = (r, y) => [d(r * Math.sin(a)), y, r * Math.cos(a)];
      const curve = [
        [0.71, 0.04],
        [0.926, 0.45],
        [1.029, 1.14],
        [1.01, 1.56],
        [0.891, 1.93],
        [0.651, 2.425],
        [0.383, 2.54]
      ].map(([r, y]) => radial2(r, y));
      pipe(grille, F.iron, curve, 0.048, 28);
      for (const [r, y] of [
        [0.77, 0.13],
        [1.027, 1.32],
        [0.836, 2.057]
      ]) {
        const [x, yy, z] = radial2(r, y);
        cyl(grille, F.brass, x, yy, z, 0.062, 0.114, "y", 8);
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = [0.264, 1.189, 2.05][j], r = [0.866, 1.07, 0.862][j];
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * PI / 16;
        const x = d(r * Math.sin(a)), z = r * Math.cos(a);
        const m = box(grille, F.brown, x, y, z, r * 0.201, j === 1 ? 0.21 : 0.128, 0.109, 0.012);
        m.rotation.y = a * s;
        for (const delta of [-1, 1]) {
          box(grille, F.brass, x, y + delta * (j === 1 ? 0.085 : 0.048), z, r * 0.205, 0.014, 0.119).rotation.y = a * s;
        }
        const bolt = cyl(
          grille,
          F.gold,
          d((r + 0.065) * Math.sin(a)),
          y,
          (r + 0.065) * Math.cos(a),
          0.027,
          0.041,
          "z",
          6
        );
        bolt.rotateX(-s * a);
      }
    }
    for (const y of [0.34, 1.23, 2.07]) {
      slab(grille, F.iron, d(1.09), y, 0.08, 0.384, 0.366, 0.378, 0.05);
      cyl(grille, F.brass, d(1.12), y, 0.296, 0.119, 0.064, "z", 8);
    }
    cyl(grille, F.gun, d(1.169), 1.24, -0.037, 0.087, 2.474);
    horn(
      grille,
      F.iron,
      [
        [d(1.13), 1.95, 0],
        [d(1.367), 2.281, -0.15],
        [d(1.328), 2.705, -0.16],
        [d(1.23), 2.831, 0]
      ],
      0.157
    );
    horn(
      grille,
      F.brass,
      [
        [d(0.56), 2.19, 0.342],
        [d(0.862), 2.51, 0.19],
        [d(0.998), 2.79, 0.015]
      ],
      0.079
    );
    tag(grille, d(0.72), 1.706, 0.889, 0.14, 0.71, -s * 0.19, s > 0 ? 0 : 1, LOCKS[1]);
    tag(grille, d(0.419), 2.145, 0.87, 0.108, 0.582, s * 0.14, s > 0 ? 1 : 0, LOCKS[1]);
    pack(grille);
    move(
      grille,
      LOCKS[1] + (s > 0 ? 0.052 : 0),
      0.952,
      V(1.05 * s, -0.27, -0.46),
      V(0.087, s * 1.476, -0.19 * s)
    );
    const corset = group(root, 0, 0, -0.016);
    const wing = (p, points, z, m, depth, bev) => plate(
      p,
      m,
      points.map(([x, y]) => [s * x, y]),
      z,
      depth,
      bev
    );
    wing(
      corset,
      [
        [0, 0.082],
        [0.47, 0.138],
        [0.676, 0.715],
        [0.696, 1.47],
        [0.46, 1.753],
        [0, 1.864]
      ],
      0.397,
      hidden,
      0.105,
      0.021
    );
    for (let j = 0; j < 6; j++) {
      const y = 0.141 + 0.239 * j, w = [0.5, 0.589, 0.674, 0.724, 0.721, 0.685][j], z = 0.538 + j * 0.024;
      wing(
        corset,
        [
          [0, y - 0.11],
          [w * 0.65, y - 0.025],
          [w, y + 0.13],
          [w - 0.038, y + 0.35],
          [0.285, y + 0.238],
          [0, y + 0.249]
        ],
        z,
        j % 2 ? F.iron : F.gun,
        0.07,
        0.014
      );
      pipe(
        corset,
        F.brass,
        [
          [0, y - 0.093, z + 0.085],
          [s * w * 0.65, y - 0.016, z + 0.085],
          [s * w, y + 0.147, z + 0.085]
        ],
        0.018,
        10
      );
      for (const x of [0.095, 0.24, w * 0.78])
        cyl(corset, F.gold, s * x, y + x * 0.2, z + 0.085, 0.023, 0.03, "z", 7);
      for (let i = 0; i < 4; i++) {
        const a = 0.357 * i;
        const x = w - 0.102 + 0.202 * Math.sin(a), zz = (z - 0.113) * Math.cos(a);
        slab(corset, F.iron, x * s, y + 0.217, zz, 0.248, 0.294, 0.126, 0.041, 0.015).rotation.y = s * a;
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = 1.387 + j * 0.148, w = 1.11 - j * 0.072;
      wing(
        corset,
        [
          [0.223, y + 0.044],
          [0.61, y + 0.168],
          [w, y + 0.381],
          [w - 0.135, y + 0.081],
          [0.642, y - 0.08],
          [0.29, y - 0.139]
        ],
        0.415 + j * 0.092,
        j === 2 ? F.brass : F.iron,
        0.128,
        0.022
      );
      for (let i = 0; i < 5; i++)
        cyl(
          corset,
          F.gold,
          s * (0.482 + 0.096 * i),
          y + 0.019 + i * 0.045,
          0.567 + j * 0.092,
          0.027,
          0.026,
          "z",
          8
        );
    }
    tag(corset, 0.345 * s, 1.64, 0.817, 0.146, 0.64, 0.08 * s, 0, LOCKS[2]);
    pack(corset);
    move(
      corset,
      LOCKS[2] + (s < 0 ? 0.062 : 0),
      1.13,
      V(1.89 * s, 0.36, -0.51),
      V(0.28, s * 1.07, -s * 0.481),
      0.65
    );
    const face2 = group(root);
    wing(
      face2,
      [
        [0, 1.48],
        [0.206, 1.54],
        [0.369, 1.776],
        [0.47, 2.14],
        [0.289, 2.35],
        [0, 2.422]
      ],
      0.372,
      F.gun,
      0.153,
      0.017
    );
    wing(
      face2,
      [
        [0, 1.78],
        [0.414, 1.997],
        [0.5, 2.217],
        [0.252, 2.214],
        [0, 2.487]
      ],
      0.54,
      F.brown,
      0.085,
      0.014
    );
    wing(
      face2,
      [
        [0.019, 1.956],
        [0.274, 2.097],
        [0.514, 2.324],
        [0.385, 2.081],
        [0.082, 1.897]
      ],
      0.62,
      F.brass,
      0.089,
      0.012
    );
    wing(
      face2,
      [
        [0.057, 1.845],
        [0.142, 1.902],
        [0.306, 1.963],
        [0.259, 1.876],
        [0.152, 1.842]
      ],
      0.644,
      ember,
      0.022,
      1e-3
    );
    wing(
      face2,
      [
        [0.024, 1.725],
        [0.277, 1.811],
        [0.403, 1.982],
        [0.396, 1.753],
        [0.18, 1.608],
        [0.052, 1.641]
      ],
      0.559,
      F.iron,
      0.053,
      0.017
    );
    wing(
      face2,
      [
        [0, 1.54],
        [0.081, 1.671],
        [0.041, 2.039],
        [0, 2.135]
      ],
      0.661,
      F.brass,
      0.079,
      0.01
    );
    pipe(
      face2,
      F.gold,
      [
        [0.091 * s, 1.825, 0.69],
        [0.284 * s, 1.864, 0.694],
        [0.39 * s, 2.015, 0.676]
      ],
      0.018
    );
    for (let i = 0; i < 3; i++)
      horn(
        face2,
        F.gold,
        [
          [s * (0.111 + 0.06 * i), 1.763 + i * 0.023, 0.628],
          [s * (0.119 + 0.06 * i), 1.629, 0.698],
          [s * (0.115 + 0.051 * i), 1.508 - i * 0.022, 0.738]
        ],
        0.041,
        12
      );
    horn(
      face2,
      F.brown,
      [
        [s * 0.278, 2.092, 0.415],
        [s * 0.584, 2.259, 0.223],
        [s * 0.674, 2.533, 0.082],
        [s * 0.602, 2.77, 0.17]
      ],
      0.128
    );
    horn(
      face2,
      F.gold,
      [
        [s * 0.46, 2.237, 0.367],
        [s * 0.562, 2.41, 0.262],
        [s * 0.571, 2.601, 0.18]
      ],
      0.041
    );
    for (let i = 0; i < 4; i++)
      cyl(face2, F.brass, s * (0.092 + i * 0.068), 2.185 + i * 0.024, 0.626, 0.021, 0.038, "z", 6);
    for (const y of [0.128, 0.946]) {
      const w = y < 0.2 ? 0.48 : 0.698;
      slab(face2, F.brown, s * w * 0.5, y, 0.544, w, 0.17, 0.106, 0.026, 0.011);
      for (const dy of [-0.078, 0.078]) box(face2, F.brass, s * w * 0.5, y + dy, 0.603, w, 0.024, 0.028);
      for (let i = 0; i < 4; i++) cyl(face2, F.gold, s * w * (0.14 + 0.237 * i), y, 0.605, 0.028, 0.029, "z", 8);
      box(face2, F.gun, s * w, y, 0.281, 0.133, 0.15, 0.584, 0.017);
    }
    cyl(face2, F.iron, s * 0.58, 1.172, 0.079, 0.084, 2.25);
    pack(face2);
    move(face2, LOCKS[3], 0.678, V(s * 1.51, 0.752, -0.6), V(0.416, s * 1.139, -s * 0.439), 0.88);
    rig.push(links(root, F.iron, [s * 2.8, 2.626, 0.144], [s * 0.547, 0.951, 0.498], 0.071, 0.52, LOCKS[3]));
    rig.push(links(root, F.chain, [s * 2.74, 0.251, 0.261], [s * 0.432, 0.152, 0.47], 0.065, 0.066, LOCKS[3]));
  }
  pack(ground2);
  const { disk, face } = seal(root, F, 0.379, 0, 1.193, 1.317);
  tag(disk, 0, -0.27, 0.126, 0.153, 0.675, 0.015, 1, LOCKS[0]);
  pack(disk);
  move(disk, LOCKS[0], 0.85, V(0.19, 0.51, 1.38), V(-2.99, 1.19, 0.744), 3.05);
  return (t, clock2) => {
    root.visible = t < SKY && t >= 1.24;
    if (!root.visible) return;
    face.emissiveIntensity = 0.51 + 1.42 * ramp(6.72, 7.36, t);
    for (const update of rig) update(t);
    for (const update of moves) update(t);
    for (const { p, a, n, time } of paper) {
      const j = Math.max(0, t - time);
      p.rotation.z = a + Math.sin(clock2 * 2.738 + n) * 0.035 + Math.sin(j * 24) * 0.37 * Math.exp(-j * 2);
      p.rotation.x = -0.148 - 0.12 * Math.sin(clock2 * 3 + n) - 0.24 * Math.sin(13 * j);
    }
  };
}

// crypt.js
function dais(root, F) {
  const g = group(root);
  for (let i = 0; i < 4; i++) {
    const y = TOP - 0.17 * i, z = ledge + STRIDE * i;
    box(g, F.brick, 0, y - 0.099, z - 1.976, 4.03 + i * 0.39, 0.165, 3.919, 0.023);
    for (let s = -2; s <= 2; s++) {
      box(g, F.stone, (0.812 + i * 0.078) * s, y - 0.036, z - 1.956, 0.809 + i * 0.078, 0.072, 3.912, 0.012);
      box(g, F.trim, (0.812 + i * 0.078) * s, y - 0.061, z, 0.78 + i * 0.078, 0.021, 0.022);
      if (s !== 0)
        for (let k = -2; k < 3; k++) {
          const x = (0.812 + i * 0.078) * s + 0.136 * k;
          box(g, F.iron, x, y - 0.118, z - 0.01, 0.063, 0.039, 0.033).rotation.z = 0.785;
        }
    }
  }
  for (const s of [-1, 1]) {
    box(g, F.gun, s * 2.14, 0.353, -0.63, 0.29, 0.684, 4.04, 0.047);
    for (const z of [-2.28, -1.18, -0.045, 1.133]) {
      cyl(g, F.iron, s * 2.13, 0.715, z, 0.21, 0.129, "y", 8);
      cyl(g, F.brass, s * 2.13, 0.8, z, 0.139, 0.113, "y", 6);
    }
  }
  pack(g);
}
function ancientHall(root, F, M2) {
  const g = group(root), rng2 = random(4887);
  const floor2 = standard(6643285, 0.44, 0.348, {
    map: M2.concrete.map,
    normalMap: M2.concrete.normalMap,
    normalScale: new Vector2(0.79, 0.79)
  });
  box(g, F.brick, 0, -0.24, 1, 20, 0.266, 19);
  for (let i = -5; i <= 5; i++)
    for (let j = -4; j <= 5; j++) {
      box(g, floor2, 1.822 * i, -0.084, 1.873 * j, 1.806, 0.168, 1.857, 0.013);
    }
  for (let i = -7; i <= 7; i++)
    for (let j = 0; j < 13; j++) {
      box(
        g,
        rng2() > 0.58 ? F.brick : F.stone,
        (i + j % 2 * 0.5) * 1.31,
        0.38 + j * 0.784,
        -7.028 + rng2() * 0.08,
        1.303,
        0.77,
        0.776,
        0.049
      );
    }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const z = -6 + j * 3.238;
      box(g, F.brick, s * 7.234, 5.45, z, 0.66, 11.9, 3.27);
      for (let k = 0; k < 9; k++) {
        cyl(g, F.gun, s * 6.627, 3.135, z + k * 0.353 - 1.47, 0.052, 6.19, "y", 8);
      }
      for (const h of [0.38, 2.77, 5.87]) box(g, F.iron, s * 6.538, h, z, 0.125, 0.157, 3.26);
      const x = s * (j < 2 ? 4.82 : 5.617);
      for (let i = 0; i < 11; i++) {
        cyl(g, i % 2 ? F.stone : F.brick, x, 0.64 + i * 0.927, z, 0.58, 0.918, "y", 10, 0.565);
      }
      for (const y of [0.28, 0.911, 2.97, 5.281, 6.448, 8.97]) {
        cyl(g, F.iron, x, y, z, 0.649, 0.216, "y", 10);
        for (const dy of [-0.118, 0.118]) cyl(g, F.trim, x, y + dy, z, 0.668, 0.04, "y", 10);
      }
      box(g, F.brick, x, 0.518, z, 1.471, 0.996, 1.41, 0.074);
      box(g, F.stone, x, 1.078, z, 1.49, 0.178, 1.45, 0.026);
      for (let k = 0; k < (j >= 2 && j <= 4 ? 2 : 7); k++) {
        const a = (k + 0.5) * PI / 14, r = Math.abs(x);
        box(
          g,
          k % 3 ? F.brick : F.stone,
          s * r * Math.cos(a),
          5.73 + r * Math.sin(a),
          z,
          0.842,
          r * 0.228,
          1.117,
          0.041
        ).rotation.z = s * a;
      }
      if (j < 4) {
        links(root, F.chain, [x, 6.312, z], [x, 4.45, z + 3.238], 0.173, 1.18);
        links(root, F.chain, [x * 0.911, 6.68, z], [x * 0.81, 2.21 + rng2() * 1.858, z + 0.612], 0.127, 0.13);
      }
      if (j < 3) {
        const cloth = standard(9646890, 0.025, 0.9, {
          map: runeTexture("\u93AE\u7344\u7981\u5730", true),
          side: DoubleSide,
          alphaTest: 0.49
        });
        const geo = new PlaneGeometry(0.832, 3.89, 12, 34), p = geo.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const x1 = p.getX(k), y1 = p.getY(k);
          p.setXYZ(
            k,
            x1,
            y1 + (y1 < -1.9 ? rng2() * 0.421 : 0),
            0.082 * Math.cos(18 * x1 + 1.77 * y1) + 0.17 * Math.cos(y1 * 3)
          );
        }
        geo.computeVertexNormals();
        mesh(g, geo, cloth, x - s * 1.047, 3.914, z + 0.381);
        cyl(g, F.iron, x - s * 0.984, 5.892, z + 0.354, 0.043, 1.736, "x");
      }
    }
  }
  const wheel = group(root, 0, 2.55, -5.04);
  cyl(wheel, F.brick, 0, 0, -0.24, 3.42, 0.64, "z", 96);
  cyl(wheel, F.gun, 0, 0, 0.075, 2.84, 0.184, "z", 88);
  for (const [r, w, m] of [
    [3.3, 0.14, F.stone],
    [3.08, 0.072, F.trim],
    [2.69, 0.071, F.iron],
    [2.33, 0.06, F.gold],
    [2.15, 0.12, F.iron],
    [1.85, 0.033, F.brass],
    [1.48, 0.082, F.iron],
    [0.67, 0.087, F.brass]
  ])
    ring(wheel, m, 0, 0, 0.184, r, w, false, 100);
  for (let i = 0; i < 72; i++) {
    const a = i * TAU / 72;
    const place = (m, r, h, w, d, z) => {
      box(wheel, m, r * Math.cos(a), r * Math.sin(a), z, h, w, d, 0.012).rotation.z = a;
    };
    place(i % 2 ? F.iron : F.brown, 2.889, 0.304, 0.233, 0.203, 0.19);
    if (!(i % 3)) {
      place(F.brass, 2.521, 0.244, 0.114, 0.087, 0.213);
      place(F.iron, 1.142, 1.292, 0.121, 0.107, 0.186);
      place(F.trim, 1.664, 0.22, 0.143, 0.1, 0.202);
    }
    if (i % 9 === 0) {
      for (const k of [0, 1, 2]) place(F.gold, 2.32 + k * 0.077, 0.035, 0.437, 0.042, 0.295);
    }
  }
  pack(wheel);
  for (let i = 0; i < 322; i++) {
    const k = rng2(), r = 0.014 + 0.224 * k ** 4, s = rng2() > 0.5 ? 1 : -1, x = s * (1.248 + rng2() * 5.496), z = rng2() * 11 - 3.39;
    const stone = mesh(
      g,
      i % 3 ? new DodecahedronGeometry(r) : new IcosahedronGeometry(r),
      i % 4 ? F.brick : F.stone,
      x,
      0.022,
      z,
      rng2() * 4,
      rng2() * 4,
      rng2() * 4
    );
    stone.scale.y = 0.38 + rng2() * 0.6;
  }
  for (let s of [-1, 1]) {
    links(root, F.chain, [s * 1.1, 8.59, -2.32], [s * 4.82, 2.67, -3.74], 0.183, 0.548);
    links(root, F.iron, [s * 7.05, 8.34, -4.82], [s * 1.04, 3.99, -4.89], 0.168, 0.865);
    links(root, F.iron, [s * 5.611, 5.122, 4.06], [s * 3.719, 0.33, 6.194], 0.134, 0.49);
    links(root, F.iron, [s * 2.611, 2.11, -0.18], [s * 4.766, 1.163, 4.194], 0.132, 0.936);
  }
  pack(g);
}
function fire(root, F) {
  const g = group(root), bulbs = [], flames = [], rng2 = random(231);
  const map = radial([
    [0, 1],
    [0.225, 0.897],
    [0.51, 0.44],
    [1, 0]
  ]);
  for (let s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = s * [2.856, 3.919, 4.513, 4.62][i], y = [1.29, 2.854, 1.044, 1.758][i], z = [1.5, -3.38, 4.674, 7.62][i];
      cyl(g, F.gun, x, y * 0.5, z, 0.147, y, "y", 8);
      cyl(g, F.iron, x, 0.145, z, 0.416, 0.286, "y", 8, 0.299);
      for (const yy of [0.258, y - 0.341, y - 0.25]) cyl(g, F.brass, x, yy, z, 0.209, 0.057, "y", 8);
      cyl(g, F.brown, x, y, z, 0.167, 0.354, "y", 12, 0.416);
      cyl(g, F.iron, x, y + 0.166, z, 0.427, 0.09, "y", 12);
      for (let k = 0; k < 8; k++) {
        const a = k * PI / 4;
        cyl(g, F.gun, x + 0.409 * Math.sin(a), y + 0.251, z + 0.409 * Math.cos(a), 0.027, 0.258, "y", 6, 5e-3);
      }
      cyl(g, F.coal, x, y + 0.224, z, 0.343, 0.025);
      const h = halo(root, 16735753, x, y + 0.426, z, 2.872, 2.111, 0.729);
      let l;
      if (i < 2) {
        l = new PointLight(16736271, 8.84, 5.27, 1.68);
        l.position.set(x, y + 0.514, z);
        root.add(l);
      }
      bulbs.push({ h, l, n: rng2() * 7 });
      for (let j = 0; j < 17; j++) {
        const ang = rng2() * TAU, r = rng2() * 0.291;
        const sprite = halo(
          root,
          j % 3 ? 16730115 : 16757789,
          x + r * Math.sin(ang),
          y + 0.27,
          z + r * Math.cos(ang),
          0.163,
          0.498,
          0.91,
          map
        );
        flames.push({ sprite, x: sprite.position.x, y: y + 0.184, n: rng2() * 8, height: 0.429 + rng2() * 0.686 });
      }
    }
  pack(g);
  return (t, clock2) => {
    const gain = 1 - ramp(PUNCH, PUNCH + 0.18, t) * 0.58 + 0.37 * ramp(PUNCH + 0.641, WIDE, t);
    for (const { h, l, n } of bulbs) {
      const f = gain * (0.95 + 0.083 * Math.sin(7 * clock2 + n) + 0.068 * Math.sin(19 * clock2 + n));
      h.material.opacity = f * 0.849;
      if (l) l.intensity = f * 7.54;
    }
    for (const { sprite, x, y, n, height } of flames) {
      const f = (clock2 * 1.42 + n) % 1, s = height * (1 - f * 0.65) * gain;
      sprite.position.x = x + 0.103 * Math.sin(n * 4 + clock2 * 7.61 + f) * f;
      sprite.position.y = y + height * (f * 0.58 + 0.107) * gain;
      sprite.scale.set((0.26 - f * 0.175) * gain, s, 1);
      sprite.material.opacity = (1 - f * f) * (0.933 + 0.33 * Math.cos(11.22 * clock2 + n));
      sprite.material.rotation = 0.166 * Math.sin(9.7 * clock2 + n);
    }
  };
}
function crypt(scene2, M2) {
  const root = group(scene2, 0, 0, Z), F = antique(M2);
  ancientHall(root, F, M2);
  dais(root, F);
  const prison = cage(root, F), torches = fire(root, F);
  const key = new SpotLight(16768170, 33, 24, 0.618, 0.61, 1.91);
  key.position.set(-2.23, 5.56, 3.208);
  key.target.position.set(0, 1.53, 0.12);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.normalBias = 9e-3;
  key.shadow.bias = -13e-5;
  key.shadow.radius = 3.12;
  root.add(key, key.target);
  const rim = new SpotLight(8507391, 104, 23, 0.67, 0.79, 1.86);
  rim.position.set(1.51, 7.25, -2.483);
  rim.target.position.set(0, 1.2, 0);
  root.add(rim, rim.target);
  const back = new PointLight(5872590, 15, 7.33, 1.76);
  back.position.set(-0.567, 3.1, -3.43);
  root.add(back);
  const flash = new PointLight(16741909, 0, 6.9, 1.82);
  root.add(flash);
  const fill = new PointLight(16749373, 0, 7, 1.75);
  root.add(fill);
  const rng2 = random(117), fog = [], maps = [cloudTexture(0.618), cloudTexture(0.413)];
  for (let j = 0; j < 26; j++) {
    const s = new Sprite(
      new SpriteMaterial({ map: maps[j % 2], color: 5404565, depthWrite: false, transparent: true })
    );
    s.scale.set(rng2() * 5.89 + 3.98, rng2() * 2.293 + 1.313, 1);
    root.add(s);
    fog.push({
      s,
      n: rng2() * 7,
      x: rng2() * 9 - 4.5,
      y: j % 3 === 0 ? 3 + rng2() * 3 : rng2() * 0.3,
      z: j % 3 === 0 ? -1 - rng2() * 3 : rng2() * 7 - 2
    });
  }
  return (t, clock2) => {
    root.visible = t >= 1.24 && t < SKY;
    if (!root.visible) return;
    prison(t, clock2);
    torches(t, clock2);
    const f = journey(t), z = f.z - Z, y = f.y - TOP, wake = ramp(PUNCH, PUNCH + 0.173, t), reveal2 = ramp(10.87, 11.96, t);
    key.position.set(-2.04, 5.666 + y, z + 3.03);
    key.target.position.set(0, 1.847 + y, z);
    key.intensity = 28 + 11 * reveal2 + 15 * wake;
    rim.intensity = 93 + 69 * reveal2 + 36 * wake;
    rim.position.set(1.551, 6.366 + y, z - 2.521);
    rim.target.position.set(0, 1.55 + y, z);
    fill.position.set(1.73, 1.82 + y, z + 1.49);
    fill.intensity = 1.136 + 1.922 * reveal2 + 2.885 * wake;
    const pop = (k) => t < k ? 0 : Math.exp(-8.1 * (t - k));
    flash.intensity = LOCKS.reduce((a, k) => a + pop(k) * 17, 0) + pop(PUNCH) * 19 + pop(LAUNCH) * 27;
    flash.position.set(0, 1.287 + y, z + 1.7);
    for (const { s, n, x, y: y2, z: z2 } of fog) {
      s.material.opacity = (y2 < 1 ? 0.158 : 0.091) * (0.93 + 0.19 * Math.sin(n + clock2 * 0.54));
      s.material.rotation = 0.13 * Math.cos(clock2 * 0.491 + n);
      s.position.set(
        x + Math.sin(0.413 * clock2 + n),
        y2 + 0.17 * Math.sin(0.5 * clock2 + n),
        z2 + 0.35 * Math.sin(0.482 * clock2 + n)
      );
    }
  };
}

// inspection.json
var inspection_default = {
  source: "YellowCreature-v2/models/YellowCreature.glb",
  sha256: "f4a2f1dd4dc00398c7e8c64a6769bfc4f7efc73eb91130f378e15b7c068c2075",
  bytes: 6944948,
  meshes: 6,
  triangles: 148752,
  materials: [
    "Buttercup",
    "Spring green",
    "Smile",
    "Ink"
  ],
  joints: 18,
  bindPoseMeters: {
    min: [
      -0.4823644459247589,
      0,
      -0.31507396697998047
    ],
    max: [
      0.4823644459247589,
      1.6055712699890137,
      0.38924065232276917
    ],
    dimensions: [
      0.9647288918495178,
      1.6055712699890137,
      0.7043146193027496
    ],
    center: [
      0,
      0.8027856349945068,
      0.03708334267139435
    ]
  },
  up: "+Y",
  front: "+Z",
  irisCenter: [
    0,
    1.4913311004638672,
    0.22881709039211273
  ],
  pupilCenter: [
    0,
    1.4892277717590332,
    0.24797189980745316
  ],
  scaleTo2_1m: 1.307945675942725,
  clips: [
    {
      name: "Blink",
      seconds: 0.266667,
      tracks: 54
    },
    {
      name: "Idle",
      seconds: 3.2,
      tracks: 54
    },
    {
      name: "Jump",
      seconds: 1.2,
      tracks: 54
    },
    {
      name: "Run",
      seconds: 0.666667,
      tracks: 54
    },
    {
      name: "Walk",
      seconds: 1.066667,
      tracks: 54
    },
    {
      name: "Wave",
      seconds: 2.4,
      tracks: 54
    }
  ]
};

// actor.js
var names = { Idle: "\u5F85\u673A", Walk: "\u884C\u8D70", Run: "\u5954\u8DD1", Wave: "\u6325\u624B", Blink: "\u7728\u773C", Jump: "\u8DF3\u8DC3" };
var clipOrder = ["Idle", "Walk", "Run", "Wave", "Blink", "Jump"];
function loadV2() {
  return new GLTFLoader().loadAsync("../cinema/yellow-v2.glb");
}
async function actor(scene2) {
  const { scene: model, animations } = await loadV2();
  if (inspection_default.clips.some((c) => !animations.find((a) => a.name === c.name)) || animations.length !== 6)
    throw Error("V2 animation mismatch");
  const root = group(scene2);
  root.name = "V2 \xB7 world placement";
  root.add(model);
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    if (o.material.map && o.material.map.colorSpace !== SRGBColorSpace)
      throw Error("Expected an sRGB base color");
  });
  root.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model, true), center2 = bounds.getCenter(V());
  const scale = 2.1 / bounds.getSize(V()).y;
  root.scale.setScalar(scale);
  root.position.set(-center2.x * scale, TOP - bounds.min.y * scale, Z - center2.z * scale);
  root.updateMatrixWorld(true);
  const placed = new Box3().setFromObject(model, true);
  if (Math.abs(placed.min.y - TOP) > 1e-4) throw Error("Foot contact not resolved");
  const mixer = new AnimationMixer(model);
  const actions = new Map(animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
  const joint = (n) => model.getObjectByName(n), wp = (b) => b.getWorldPosition(V());
  const legs = ["L", "R"].map((side, i) => {
    const thigh = joint("Thigh_" + side), shin = joint("Shin_" + side), foot = joint("Foot_" + side);
    const shadeFoot = shade(scene2, 0, TOP + 3e-3, Z, 0.547, 0.731, 0.8, 722435);
    shadeFoot.rotation.z = i ? 0.367 : -0.367;
    return {
      thigh,
      shin,
      foot,
      shadeFoot,
      length1: wp(thigh).distanceTo(wp(shin)),
      length2: wp(shin).distanceTo(wp(foot)),
      offset: wp(foot).sub(V(0, TOP, Z)),
      flat: foot.getWorldQuaternion(new Quaternion())
    };
  });
  let original = [], current = "", at = 0, lastPose;
  function stash(b) {
    original.push([b, b.quaternion.clone(), b.position.clone()]);
  }
  function bend(name, x, y, z) {
    const b = joint(name);
    stash(b);
    b.quaternion.premultiply(new Quaternion().setFromEuler(new Euler(x, y, z, "ZXY")));
  }
  const loc = root.position.clone().sub(V(0, TOP, Z));
  function applyWorld(b, rotation) {
    stash(b);
    b.quaternion.copy(b.parent.getWorldQuaternion(new Quaternion()).invert().multiply(rotation));
    b.updateWorldMatrix(false, true);
  }
  function pointBone(b, end, target) {
    const o = wp(b), a = wp(end).sub(o).normalize(), d = target.clone().sub(o).normalize();
    const q = new Quaternion().setFromUnitVectors(a, d);
    applyWorld(b, q.multiply(b.getWorldQuaternion(new Quaternion())));
  }
  function plant(t) {
    const steps = feetAt(t);
    const targets = legs.map(({ offset }, i) => V(0, steps[i].y, Z + steps[i].z).add(offset));
    const pelvis = joint("Hips");
    let dy = 0;
    for (let i = 0; i < 2; i++) {
      const b = legs[i], hip = wp(b.thigh), goal = targets[i], r = b.length1 + b.length2 - 1e-4;
      const maxY = goal.y + Math.sqrt(Math.max(2e-3, r * r - (goal.x - hip.x) ** 2 - (goal.z - hip.z) ** 2));
      dy = Math.min(dy, maxY - hip.y);
    }
    stash(pelvis);
    pelvis.position.y += dy / scale;
    pelvis.updateWorldMatrix(true, true);
    for (const [i, b] of legs.entries()) {
      const { thigh, shin, foot, length1: a, length2: c, flat } = b, ankle = targets[i];
      const hip = wp(thigh), dir = ankle.clone().sub(hip), d = clamp(dir.length(), a - c + 1e-3, a + c - 1e-5);
      dir.normalize();
      const aim = V(steps[i].side * 0.12, 0, 1);
      const pole = aim.addScaledVector(dir, -aim.dot(dir)).normalize();
      const k = (a * a - c * c + d * d) / (2 * d), radius = Math.sqrt(Math.max(0, a * a - k * k));
      const knee = hip.clone().addScaledVector(dir, k).addScaledVector(pole, radius);
      pointBone(thigh, shin, knee);
      pointBone(shin, foot, ankle);
      applyWorld(foot, flat.clone());
    }
  }
  function foldHands(t) {
    const world = (v) => v.applyQuaternion(root.quaternion);
    for (const side of [1, -1]) {
      const id = side > 0 ? "L" : "R";
      const upper = joint("UpperArm_" + id), lower = joint("Forearm_" + id), hand = joint("Hand_" + id);
      const s = wp(upper), e = wp(lower), w = wp(hand);
      const lenA = e.distanceTo(s), lenB = w.distanceTo(e);
      const dt = t - GATHER - (side > 0 ? 0.043 : 0);
      const lift = ramp(0.013, 0.511, dt), close = ramp(0.192, 0.692, dt);
      const target = world(
        V(side * (side > 0 ? 0.123 : 0.149), side > 0 ? 1.166 : 1.038, side > 0 ? -0.517 : -0.476)
      ).add(root.position);
      const to = target.sub(s);
      const length = clamp(to.length(), Math.abs(lenA - lenB) + 1e-4, lenA + lenB - 1e-4);
      to.normalize();
      const pole = world(V(side, -0.414, -0.489));
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      const along = (lenA * lenA - lenB * lenB + length * length) / (2 * length);
      const arm = to.clone().multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, lenA ** 2 - along ** 2)));
      const mid = world(V(side * 0.638, -0.624, -0.68)).normalize();
      const goal = e.sub(s).normalize().lerp(mid, lift).lerp(arm.clone().normalize(), close).normalize();
      pointBone(upper, lower, s.clone().add(goal));
      const fore = to.multiplyScalar(length).sub(arm).normalize();
      const sweep = wp(hand).sub(wp(lower)).normalize().lerp(world(V(side * 0.138, -0.701, -0.748)).normalize(), lift).lerp(fore, close).normalize();
      pointBone(lower, hand, wp(lower).add(sweep));
      const q = hand.getWorldQuaternion(new Quaternion());
      const from = V(0, 1, 0).applyQuaternion(q);
      const rest = world(V(-side, side > 0 ? -0.196 : 0.184, side > 0 ? -0.014 : -0.089)).normalize();
      const align2 = new Quaternion().setFromUnitVectors(from, rest);
      const grip = ramp(0.303, 0.691, dt);
      applyWorld(hand, new Quaternion().slerp(align2, grip).multiply(q));
    }
    root.updateMatrixWorld(true);
  }
  function update(t, choice2, elapsed = 0) {
    for (const [bone, q, p] of original.reverse()) {
      bone.quaternion.copy(q);
      bone.position.copy(p);
    }
    original = [];
    const departing = !choice2 && t >= GATHER && t < END;
    const gather = departing ? ramp(GATHER, GATHER + 0.695, t) : 0;
    const launch = departing ? ramp(THUMP - 0.182, ASCEND + 0.171, t) : 0;
    const climb = departing ? flightHeight(t) : 0;
    root.visible = t > 1.24 && !(departing && t >= BLACK);
    const pos = journey(departing ? Math.min(t, ASCEND) : t), air2 = ramp(RISE, 24.62, t), flight = ramp(26.38, 28.52, t) * (1 - ramp(31.7, 34.43, t));
    let pose = choice2 ? "manual" : t < PUNCH ? "sealed" : t < PUNCH + 0.093 ? "wake" : t < WALK ? "stare" : t < STOP ? "descend" : t < RISE ? "still" : t < LAUNCH ? "rise" : t < SKY ? "ascend" : t < 34.5 ? "fly" : "hover";
    if (!choice2 && t >= TURN && t < END)
      pose = t < RAISE ? "consider" : t < SWEEP ? "raise" : t < CAST + 0.13 ? "sweep" : t < 46.22 ? "release" : "witness";
    if (departing) {
      pose = t < GATHER + 0.722 ? "fold" : t < ASCEND ? "poised" : t < ASCEND + 0.62 ? "soar" : t < BLACK ? "distant" : "black";
      pos.y += climb;
    }
    let name = "Idle";
    if (choice2) {
      name = choice2;
      at = elapsed;
    } else if (t < PUNCH + 0.093) {
      name = "Blink";
      at = (0.5 + 0.499 * ramp(PUNCH, PUNCH + 0.093, t)) * actions.get("Blink").getClip().duration;
    } else if (t < WALK) {
      at = 0.2 + 0.19 * (t - PUNCH);
    } else if (t < STOP) {
      name = "Walk";
      at = (0.5 + 0.5 * walkPhase(t)) * actions.get("Walk").getClip().duration;
    } else {
      at = (t - STOP) * 0.45 + 0.433 * ramp(38.12, 39.96, t);
    }
    if (name !== current) {
      mixer.stopAllAction();
      actions.get(name).reset().setLoop(LoopRepeat, Infinity).play();
      current = name;
    }
    const action = actions.get(current);
    if (pose === "descend")
      action.setEffectiveWeight(ramp(WALK, WALK + 0.425, t) * (1 - ramp(STOP - 0.456, STOP, t)));
    else action.setEffectiveWeight(1);
    action.time = at % action.getClip().duration;
    mixer.update(0);
    const pitch = choice2 ? 0 : flight * (0.974 + 0.046 * Math.sin(4 * t)) - 0.118 * ramp(25.24, 25.92, t) * (1 - ramp(26.2, 27.2, t));
    const bank = choice2 ? 0 : flight * (-0.16 * Math.sin(2.21 * t) + 0.07);
    const lift = raise(t), sweep = slash(t);
    root.rotation.set(pitch + 0.105 * launch, aimAt(t), bank, "YXZ");
    root.position.copy(pos).add(V(0, 1, 0)).add(
      loc.clone().sub(V(0, 1, 0)).applyQuaternion(root.quaternion)
    );
    if (!choice2) {
      const sleep = 1 - ramp(12.59, 14.26, t);
      const awakened = ramp(PUNCH, PUNCH + 0.14, t) * (1 - ramp(14.62, 16.14, t));
      bend(
        "Head",
        0.16 * sleep - 0.042 * awakened - 0.089 * air2 - 0.508 * flight - 0.164 * ramp(TURN, 38.83, t) + 0.168 * ramp(39.14, 40.05, t) - 0.118 * ramp(40.07, 41.74, t) + 0.128 * ramp(44.28, 49.84, t),
        0.12 * ramp(31.42, 33.25, t) + 0.328 * ramp(TURN, 37.23, t) - 0.409 * ramp(37.54, 38.83, t) - 0.138 * lift * (1 - sweep),
        -0.093 * ramp(39.39, 40.01, t) * (1 - ramp(40.322, 41.1, t))
      );
      bend(
        "Spine",
        0.041 * sleep - 0.031 * air2 + 0.056 * flight + lift * (0.156 * sweep - 0.043) - 0.067 * gather,
        (0.18 - 0.267 * sweep) * lift,
        (0.064 - 0.136 * sweep) * lift
      );
      if (departing) bend("Head", -0.287 * ramp(52.573, 53.066, t), -0.039 * gather, 0);
      for (const side of [-1, 1]) {
        const s = side > 0 ? "L" : "R";
        const out = (0.262 + side * 0.025 + 0.047 * Math.sin(3 * t)) * air2 + 0.21 * flight;
        bend("UpperArm_" + s, 0.095 * air2 + 0.473 * flight, 0, side * out);
        bend("Forearm_" + s, -0.092 * air2 + 0.265 * flight, 0, side * air2 * 0.04);
        if (departing) {
          bend(
            "Thigh_" + s,
            gather * 0.052 * side + 0.044 * launch,
            0,
            -(0.181 * gather + 0.083 * launch) * side
          );
          bend("Shin_" + s, 0.112 * launch + 0.045 * gather, 0, 0);
          bend("Foot_" + s, 0.289 * gather + 0.554 * launch, 0, -0.056 * gather * side);
        }
        if (air2 > 0) {
          bend("Thigh_" + s, -0.073 * air2 * side + 0.063 * flight, 0, 0.038 * air2 * side);
          bend("Foot_" + s, 0.15 * air2 + 0.44 * flight, 0, 0);
        }
      }
    }
    root.updateMatrixWorld(true);
    if (pose === "descend") plant(t);
    if (gather > 0) foldHands(t);
    if (!choice2 && lift > 0) {
      const guide = (a, b, goal, amt) => {
        const bone = joint(a), end = joint(b);
        const from = wp(end).sub(wp(bone)).normalize();
        const to = goal.normalize().applyQuaternion(root.quaternion);
        const q = new Quaternion().setFromUnitVectors(from, to);
        const turn = new Quaternion().slerp(q, amt);
        applyWorld(bone, turn.multiply(bone.getWorldQuaternion(new Quaternion())));
      };
      {
        const elbow = ramp(SWEEP - 0.042, CAST + 0.036, t);
        const wrist = ramp(SWEEP + 0.021, CAST + 0.136, t);
        const flex = ramp(41.66, 42.2, t) * (1 - ramp(42.27, 42.56, t));
        guide(
          "UpperArm_L",
          "Forearm_L",
          V(0.877 - 0.586 * elbow, 0.227 - 0.56 * elbow + 0.206 * flex, 0.37 + 0.619 * elbow),
          lift
        );
        guide(
          "Forearm_L",
          "Hand_L",
          V(0.244 - 0.203 * wrist, 0.947 - 1.113 * wrist, 0.278 + 0.785 * wrist),
          lift
        );
        bend("Hand_L", lift * (0.392 - 0.528 * wrist), 0.26 * lift, 0.147 * lift);
      }
      root.updateMatrixWorld(true);
    }
    for (const [i, { foot, shadeFoot, offset }] of legs.entries()) {
      shadeFoot.visible = root.visible && t < RISE + 0.8;
      if (!shadeFoot.visible) continue;
      const point = wp(foot);
      const h = ground(point.z - Z - offset.z);
      const lift2 = Math.max(0, point.y - offset.y - h);
      shadeFoot.material.opacity = 0.77 * (1 - ramp(8e-3, 0.22, lift2));
      shadeFoot.position.copy(point);
      shadeFoot.position.x += (i ? -1 : 1) * 0.055;
      shadeFoot.position.z += 0.115;
      shadeFoot.position.y = h + 4e-3;
    }
    lastPose = pose;
  }
  return {
    root,
    get palm() {
      return joint("Hand_L").localToWorld(V(0, 0.105, 0));
    },
    actions,
    placed,
    update,
    get active() {
      return current;
    },
    get time() {
      return actions.get(current)?.time || 0;
    },
    get state() {
      return {
        pose: lastPose,
        hand: this.palm.toArray(),
        hands: ["L", "R"].map(
          (id) => root.worldToLocal(joint("Hand_" + id).localToWorld(V(0, 0.098, 0))).multiplyScalar(scale).toArray()
        ),
        facing: V(0, 0, 1).applyQuaternion(root.quaternion).toArray(),
        eyes: joint("Eye_L").scale.y,
        feet: legs.map(({ foot, offset }) => wp(foot).sub(offset).toArray())
      };
    }
  };
}

// three/examples/jsm/shaders/CopyShader.js
var CopyShader = {
  name: "CopyShader",
  uniforms: {
    "tDiffuse": { value: null },
    "opacity": { value: 1 }
  },
  vertexShader: (
    /* glsl */
    `

        varying vec2 vUv;

        void main() {

            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

        }`
  ),
  fragmentShader: (
    /* glsl */
    `

        uniform float opacity;

        uniform sampler2D tDiffuse;

        varying vec2 vUv;

        void main() {

            vec4 texel = texture2D( tDiffuse, vUv );
            gl_FragColor = opacity * texel;


        }`
  )
};

// three/examples/jsm/postprocessing/ShaderPass.js
var ShaderPass = class extends Pass {
  /**
   * Constructs a new shader pass.
   *
   * @param {Object|ShaderMaterial} [shader] - A shader object holding vertex and fragment shader as well as
   * defines and uniforms. It's also valid to pass a custom shader material.
   * @param {string} [textureID='tDiffuse'] - The name of the texture uniform that should sample
   * the read buffer.
   */
  constructor(shader2, textureID = "tDiffuse") {
    super();
    this.textureID = textureID;
    this.uniforms = null;
    this.material = null;
    if (shader2 instanceof ShaderMaterial) {
      this.uniforms = shader2.uniforms;
      this.material = shader2;
    } else if (shader2) {
      this.uniforms = UniformsUtils.clone(shader2.uniforms);
      this.material = new ShaderMaterial({
        name: shader2.name !== void 0 ? shader2.name : "unspecified",
        defines: Object.assign({}, shader2.defines),
        uniforms: this.uniforms,
        vertexShader: shader2.vertexShader,
        fragmentShader: shader2.fragmentShader
      });
    }
    this._fsQuad = new FullScreenQuad(this.material);
  }
  /**
   * Performs the shader pass.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} writeBuffer - The write buffer. This buffer is intended as the rendering
   * destination for the pass.
   * @param {WebGLRenderTarget} readBuffer - The read buffer. The pass can access the result from the
   * previous pass from this buffer.
   * @param {number} deltaTime - The delta time in seconds.
   * @param {boolean} maskActive - Whether masking is active or not.
   */
  render(renderer2, writeBuffer, readBuffer) {
    if (this.uniforms[this.textureID]) {
      this.uniforms[this.textureID].value = readBuffer.texture;
    }
    this._fsQuad.material = this.material;
    if (this.renderToScreen) {
      renderer2.setRenderTarget(null);
      this._fsQuad.render(renderer2);
    } else {
      renderer2.setRenderTarget(writeBuffer);
      if (this.clear) renderer2.clear(renderer2.autoClearColor, renderer2.autoClearDepth, renderer2.autoClearStencil);
      this._fsQuad.render(renderer2);
    }
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever the pass is no longer used in your app.
   */
  dispose() {
    this.material.dispose();
    this._fsQuad.dispose();
  }
};

// three/examples/jsm/postprocessing/MaskPass.js
var MaskPass = class extends Pass {
  /**
   * Constructs a new mask pass.
   *
   * @param {Scene} scene - The 3D objects in this scene will define the mask.
   * @param {Camera} camera - The camera.
   */
  constructor(scene2, camera2) {
    super();
    this.scene = scene2;
    this.camera = camera2;
    this.clear = true;
    this.needsSwap = false;
    this.inverse = false;
  }
  /**
   * Performs a mask pass with the configured scene and camera.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} writeBuffer - The write buffer. This buffer is intended as the rendering
   * destination for the pass.
   * @param {WebGLRenderTarget} readBuffer - The read buffer. The pass can access the result from the
   * previous pass from this buffer.
   * @param {number} deltaTime - The delta time in seconds.
   * @param {boolean} maskActive - Whether masking is active or not.
   */
  render(renderer2, writeBuffer, readBuffer) {
    const context = renderer2.getContext();
    const state2 = renderer2.state;
    state2.buffers.color.setMask(false);
    state2.buffers.depth.setMask(false);
    state2.buffers.color.setLocked(true);
    state2.buffers.depth.setLocked(true);
    let writeValue, clearValue;
    if (this.inverse) {
      writeValue = 0;
      clearValue = 1;
    } else {
      writeValue = 1;
      clearValue = 0;
    }
    state2.buffers.stencil.setTest(true);
    state2.buffers.stencil.setOp(context.REPLACE, context.REPLACE, context.REPLACE);
    state2.buffers.stencil.setFunc(context.ALWAYS, writeValue, 4294967295);
    state2.buffers.stencil.setClear(clearValue);
    state2.buffers.stencil.setLocked(true);
    renderer2.setRenderTarget(readBuffer);
    if (this.clear) renderer2.clear();
    renderer2.render(this.scene, this.camera);
    renderer2.setRenderTarget(writeBuffer);
    if (this.clear) renderer2.clear();
    renderer2.render(this.scene, this.camera);
    state2.buffers.color.setLocked(false);
    state2.buffers.depth.setLocked(false);
    state2.buffers.color.setMask(true);
    state2.buffers.depth.setMask(true);
    state2.buffers.stencil.setLocked(false);
    state2.buffers.stencil.setFunc(context.EQUAL, 1, 4294967295);
    state2.buffers.stencil.setOp(context.KEEP, context.KEEP, context.KEEP);
    state2.buffers.stencil.setLocked(true);
  }
};
var ClearMaskPass = class extends Pass {
  /**
   * Constructs a new clear mask pass.
   */
  constructor() {
    super();
    this.needsSwap = false;
  }
  /**
   * Performs the clear of the currently defined mask.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} writeBuffer - The write buffer. This buffer is intended as the rendering
   * destination for the pass.
   * @param {WebGLRenderTarget} readBuffer - The read buffer. The pass can access the result from the
   * previous pass from this buffer.
   * @param {number} deltaTime - The delta time in seconds.
   * @param {boolean} maskActive - Whether masking is active or not.
   */
  render(renderer2) {
    renderer2.state.buffers.stencil.setLocked(false);
    renderer2.state.buffers.stencil.setTest(false);
  }
};

// three/examples/jsm/postprocessing/EffectComposer.js
var EffectComposer = class {
  /**
   * Constructs a new effect composer.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} [renderTarget] - This render target and a clone will
   * be used as the internal read and write buffers. If not given, the composer creates
   * the buffers automatically.
   */
  constructor(renderer2, renderTarget) {
    this.renderer = renderer2;
    this._pixelRatio = renderer2.getPixelRatio();
    if (renderTarget === void 0) {
      const size = renderer2.getSize(new Vector2());
      this._width = size.width;
      this._height = size.height;
      renderTarget = new WebGLRenderTarget(this._width * this._pixelRatio, this._height * this._pixelRatio, { type: HalfFloatType });
      renderTarget.texture.name = "EffectComposer.rt1";
    } else {
      this._width = renderTarget.width;
      this._height = renderTarget.height;
    }
    this.renderTarget1 = renderTarget;
    this.renderTarget2 = renderTarget.clone();
    this.renderTarget2.texture.name = "EffectComposer.rt2";
    this.writeBuffer = this.renderTarget1;
    this.readBuffer = this.renderTarget2;
    this.renderToScreen = true;
    this.passes = [];
    this.copyPass = new ShaderPass(CopyShader);
    this.copyPass.material.blending = NoBlending;
    this.timer = new Timer();
  }
  /**
   * Swaps the internal read/write buffers.
   */
  swapBuffers() {
    const tmp = this.readBuffer;
    this.readBuffer = this.writeBuffer;
    this.writeBuffer = tmp;
  }
  /**
   * Adds the given pass to the pass chain.
   *
   * @param {Pass} pass - The pass to add.
   */
  addPass(pass) {
    this.passes.push(pass);
    pass.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
  }
  /**
   * Inserts the given pass at a given index.
   *
   * @param {Pass} pass - The pass to insert.
   * @param {number} index - The index into the pass chain.
   */
  insertPass(pass, index) {
    this.passes.splice(index, 0, pass);
    pass.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
  }
  /**
   * Removes the given pass from the pass chain.
   *
   * @param {Pass} pass - The pass to remove.
   */
  removePass(pass) {
    const index = this.passes.indexOf(pass);
    if (index !== -1) {
      this.passes.splice(index, 1);
    }
  }
  /**
   * Returns `true` if the pass for the given index is the last enabled pass in the pass chain.
   *
   * @param {number} passIndex - The pass index.
   * @return {boolean} Whether the pass for the given index is the last pass in the pass chain.
   */
  isLastEnabledPass(passIndex) {
    for (let i = passIndex + 1; i < this.passes.length; i++) {
      if (this.passes[i].enabled) {
        return false;
      }
    }
    return true;
  }
  /**
   * Executes all enabled post-processing passes in order to produce the final frame.
   *
   * @param {number} deltaTime - The delta time in seconds. If not given, the composer computes
   * its own time delta value.
   */
  render(deltaTime) {
    this.timer.update();
    if (deltaTime === void 0) {
      deltaTime = this.timer.getDelta();
    }
    const currentRenderTarget = this.renderer.getRenderTarget();
    let maskActive = false;
    for (let i = 0, il = this.passes.length; i < il; i++) {
      const pass = this.passes[i];
      if (pass.enabled === false) continue;
      pass.renderToScreen = this.renderToScreen && this.isLastEnabledPass(i);
      pass.render(this.renderer, this.writeBuffer, this.readBuffer, deltaTime, maskActive);
      if (pass.needsSwap) {
        if (maskActive) {
          const context = this.renderer.getContext();
          const stencil = this.renderer.state.buffers.stencil;
          stencil.setFunc(context.NOTEQUAL, 1, 4294967295);
          this.copyPass.render(this.renderer, this.writeBuffer, this.readBuffer, deltaTime);
          stencil.setFunc(context.EQUAL, 1, 4294967295);
        }
        this.swapBuffers();
      }
      if (MaskPass !== void 0) {
        if (pass instanceof MaskPass) {
          maskActive = true;
        } else if (pass instanceof ClearMaskPass) {
          maskActive = false;
        }
      }
    }
    this.renderer.setRenderTarget(currentRenderTarget);
  }
  /**
   * Resets the internal state of the EffectComposer.
   *
   * @param {WebGLRenderTarget} [renderTarget] - This render target has the same purpose like
   * the one from the constructor. If set, it is used to setup the read and write buffers.
   */
  reset(renderTarget) {
    if (renderTarget === void 0) {
      const size = this.renderer.getSize(new Vector2());
      this._pixelRatio = this.renderer.getPixelRatio();
      this._width = size.width;
      this._height = size.height;
      renderTarget = this.renderTarget1.clone();
      renderTarget.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio);
    }
    this.renderTarget1.dispose();
    this.renderTarget2.dispose();
    this.renderTarget1 = renderTarget;
    this.renderTarget2 = renderTarget.clone();
    this.writeBuffer = this.renderTarget1;
    this.readBuffer = this.renderTarget2;
  }
  /**
   * Resizes the internal read and write buffers as well as all passes. Similar to {@link WebGLRenderer#setSize},
   * this method honors the current pixel ration.
   *
   * @param {number} width - The width in logical pixels.
   * @param {number} height - The height in logical pixels.
   */
  setSize(width, height) {
    this._width = width;
    this._height = height;
    const effectiveWidth = this._width * this._pixelRatio;
    const effectiveHeight = this._height * this._pixelRatio;
    this.renderTarget1.setSize(effectiveWidth, effectiveHeight);
    this.renderTarget2.setSize(effectiveWidth, effectiveHeight);
    for (let i = 0; i < this.passes.length; i++) {
      this.passes[i].setSize(effectiveWidth, effectiveHeight);
    }
  }
  /**
   * Sets device pixel ratio. This is usually used for HiDPI device to prevent blurring output.
   * Setting the pixel ratio will automatically resize the composer.
   *
   * @param {number} pixelRatio - The pixel ratio to set.
   */
  setPixelRatio(pixelRatio) {
    this._pixelRatio = pixelRatio;
    this.setSize(this._width, this._height);
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever the composer is no longer used in your app.
   */
  dispose() {
    this.renderTarget1.dispose();
    this.renderTarget2.dispose();
    this.copyPass.dispose();
  }
};

// three/examples/jsm/postprocessing/RenderPass.js
var RenderPass = class extends Pass {
  /**
   * Constructs a new render pass.
   *
   * @param {Scene} scene - The scene to render.
   * @param {Camera} camera - The camera.
   * @param {?Material} [overrideMaterial=null] - The override material. If set, this material is used
   * for all objects in the scene.
   * @param {?(number|Color|string)} [clearColor=null] - The clear color of the render pass.
   * @param {?number} [clearAlpha=null] - The clear alpha of the render pass.
   */
  constructor(scene2, camera2, overrideMaterial = null, clearColor = null, clearAlpha = null) {
    super();
    this.scene = scene2;
    this.camera = camera2;
    this.overrideMaterial = overrideMaterial;
    this.clearColor = clearColor;
    this.clearAlpha = clearAlpha;
    this.clear = true;
    this.clearDepth = false;
    this.needsSwap = false;
    this.isRenderPass = true;
    this._oldClearColor = new Color();
  }
  /**
   * Performs a beauty pass with the configured scene and camera.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} writeBuffer - The write buffer. This buffer is intended as the rendering
   * destination for the pass.
   * @param {WebGLRenderTarget} readBuffer - The read buffer. The pass can access the result from the
   * previous pass from this buffer.
   * @param {number} deltaTime - The delta time in seconds.
   * @param {boolean} maskActive - Whether masking is active or not.
   */
  render(renderer2, writeBuffer, readBuffer) {
    const oldAutoClear = renderer2.autoClear;
    renderer2.autoClear = false;
    let oldClearAlpha, oldOverrideMaterial;
    if (this.overrideMaterial !== null) {
      oldOverrideMaterial = this.scene.overrideMaterial;
      this.scene.overrideMaterial = this.overrideMaterial;
    }
    if (this.clearColor !== null) {
      renderer2.getClearColor(this._oldClearColor);
      renderer2.setClearColor(this.clearColor, renderer2.getClearAlpha());
    }
    if (this.clearAlpha !== null) {
      oldClearAlpha = renderer2.getClearAlpha();
      renderer2.setClearAlpha(this.clearAlpha);
    }
    if (this.clearDepth == true) {
      renderer2.clearDepth();
    }
    renderer2.setRenderTarget(this.renderToScreen ? null : readBuffer);
    if (this.clear === true) {
      renderer2.clear(renderer2.autoClearColor, renderer2.autoClearDepth, renderer2.autoClearStencil);
    }
    renderer2.render(this.scene, this.camera);
    if (this.clearColor !== null) {
      renderer2.setClearColor(this._oldClearColor);
    }
    if (this.clearAlpha !== null) {
      renderer2.setClearAlpha(oldClearAlpha);
    }
    if (this.overrideMaterial !== null) {
      this.scene.overrideMaterial = oldOverrideMaterial;
    }
    renderer2.autoClear = oldAutoClear;
  }
};

// three/examples/jsm/shaders/LuminosityHighPassShader.js
var LuminosityHighPassShader = {
  name: "LuminosityHighPassShader",
  uniforms: {
    "tDiffuse": { value: null },
    "luminosityThreshold": { value: 1 },
    "smoothWidth": { value: 1 },
    "defaultColor": { value: new Color(0) },
    "defaultOpacity": { value: 0 }
  },
  vertexShader: (
    /* glsl */
    `

        varying vec2 vUv;

        void main() {

            vUv = uv;

            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

        }`
  ),
  fragmentShader: (
    /* glsl */
    `

        uniform sampler2D tDiffuse;
        uniform vec3 defaultColor;
        uniform float defaultOpacity;
        uniform float luminosityThreshold;
        uniform float smoothWidth;

        varying vec2 vUv;

        void main() {

            vec4 texel = texture2D( tDiffuse, vUv );

            float v = luminance( texel.xyz );

            vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

            float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

            gl_FragColor = mix( outputColor, texel, alpha );

        }`
  )
};

// three/examples/jsm/postprocessing/UnrealBloomPass.js
var UnrealBloomPass = class _UnrealBloomPass extends Pass {
  /**
   * Constructs a new Unreal Bloom pass.
   *
   * @param {Vector2} [resolution] - The effect's resolution.
   * @param {number} [strength=1] - The Bloom strength.
   * @param {number} radius - The Bloom radius.
   * @param {number} threshold - The luminance threshold limits which bright areas contribute to the Bloom effect.
   */
  constructor(resolution, strength = 1, radius, threshold) {
    super();
    this.strength = strength;
    this.radius = radius;
    this.threshold = threshold;
    this.resolution = resolution !== void 0 ? new Vector2(resolution.x, resolution.y) : new Vector2(256, 256);
    this.clearColor = new Color(0, 0, 0);
    this.needsSwap = false;
    this.renderTargetsHorizontal = [];
    this.renderTargetsVertical = [];
    this.nMips = 5;
    let resx = Math.round(this.resolution.x / 2);
    let resy = Math.round(this.resolution.y / 2);
    this.renderTargetBright = new WebGLRenderTarget(resx, resy, { type: HalfFloatType, depthBuffer: false });
    this.renderTargetBright.texture.name = "UnrealBloomPass.bright";
    this.renderTargetBright.texture.generateMipmaps = false;
    for (let i = 0; i < this.nMips; i++) {
      const renderTargetHorizontal = new WebGLRenderTarget(resx, resy, { type: HalfFloatType, depthBuffer: false });
      renderTargetHorizontal.texture.name = "UnrealBloomPass.h" + i;
      renderTargetHorizontal.texture.generateMipmaps = false;
      this.renderTargetsHorizontal.push(renderTargetHorizontal);
      const renderTargetVertical = new WebGLRenderTarget(resx, resy, { type: HalfFloatType, depthBuffer: false });
      renderTargetVertical.texture.name = "UnrealBloomPass.v" + i;
      renderTargetVertical.texture.generateMipmaps = false;
      this.renderTargetsVertical.push(renderTargetVertical);
      resx = Math.round(resx / 2);
      resy = Math.round(resy / 2);
    }
    const highPassShader = LuminosityHighPassShader;
    this.highPassUniforms = UniformsUtils.clone(highPassShader.uniforms);
    this.highPassUniforms["luminosityThreshold"].value = threshold;
    this.highPassUniforms["smoothWidth"].value = 0.01;
    this.materialHighPassFilter = new ShaderMaterial({
      uniforms: this.highPassUniforms,
      vertexShader: highPassShader.vertexShader,
      fragmentShader: highPassShader.fragmentShader
    });
    this.separableBlurMaterials = [];
    const kernelSizeArray = [6, 10, 14, 18, 22];
    resx = Math.round(this.resolution.x / 2);
    resy = Math.round(this.resolution.y / 2);
    for (let i = 0; i < this.nMips; i++) {
      this.separableBlurMaterials.push(this._getSeparableBlurMaterial(kernelSizeArray[i]));
      this.separableBlurMaterials[i].uniforms["invSize"].value = new Vector2(1 / resx, 1 / resy);
      resx = Math.round(resx / 2);
      resy = Math.round(resy / 2);
    }
    this.compositeMaterial = this._getCompositeMaterial(this.nMips);
    this.compositeMaterial.uniforms["blurTexture1"].value = this.renderTargetsVertical[0].texture;
    this.compositeMaterial.uniforms["blurTexture2"].value = this.renderTargetsVertical[1].texture;
    this.compositeMaterial.uniforms["blurTexture3"].value = this.renderTargetsVertical[2].texture;
    this.compositeMaterial.uniforms["blurTexture4"].value = this.renderTargetsVertical[3].texture;
    this.compositeMaterial.uniforms["blurTexture5"].value = this.renderTargetsVertical[4].texture;
    this.compositeMaterial.uniforms["bloomStrength"].value = strength;
    this.compositeMaterial.uniforms["bloomRadius"].value = 0.1;
    const bloomFactors = [1, 0.8, 0.6, 0.4, 0.2];
    this.compositeMaterial.uniforms["bloomFactors"].value = bloomFactors;
    this.bloomTintColors = [new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1), new Vector3(1, 1, 1)];
    this.compositeMaterial.uniforms["bloomTintColors"].value = this.bloomTintColors;
    this.copyUniforms = UniformsUtils.clone(CopyShader.uniforms);
    this.blendMaterial = new ShaderMaterial({
      uniforms: this.copyUniforms,
      vertexShader: CopyShader.vertexShader,
      fragmentShader: CopyShader.fragmentShader,
      premultipliedAlpha: true,
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true
    });
    this._oldClearColor = new Color();
    this._oldClearAlpha = 1;
    this._basic = new MeshBasicMaterial();
    this._fsQuad = new FullScreenQuad(null);
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever the pass is no longer used in your app.
   */
  dispose() {
    for (let i = 0; i < this.renderTargetsHorizontal.length; i++) {
      this.renderTargetsHorizontal[i].dispose();
    }
    for (let i = 0; i < this.renderTargetsVertical.length; i++) {
      this.renderTargetsVertical[i].dispose();
    }
    this.renderTargetBright.dispose();
    for (let i = 0; i < this.separableBlurMaterials.length; i++) {
      this.separableBlurMaterials[i].dispose();
    }
    this.compositeMaterial.dispose();
    this.blendMaterial.dispose();
    this._basic.dispose();
    this._fsQuad.dispose();
  }
  /**
   * Sets the size of the pass.
   *
   * @param {number} width - The width to set.
   * @param {number} height - The height to set.
   */
  setSize(width, height) {
    let resx = Math.round(width / 2);
    let resy = Math.round(height / 2);
    this.renderTargetBright.setSize(resx, resy);
    for (let i = 0; i < this.nMips; i++) {
      this.renderTargetsHorizontal[i].setSize(resx, resy);
      this.renderTargetsVertical[i].setSize(resx, resy);
      this.separableBlurMaterials[i].uniforms["invSize"].value = new Vector2(1 / resx, 1 / resy);
      resx = Math.round(resx / 2);
      resy = Math.round(resy / 2);
    }
  }
  /**
   * Performs the Bloom pass.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} writeBuffer - The write buffer. This buffer is intended as the rendering
   * destination for the pass.
   * @param {WebGLRenderTarget} readBuffer - The read buffer. The pass can access the result from the
   * previous pass from this buffer.
   * @param {number} deltaTime - The delta time in seconds.
   * @param {boolean} maskActive - Whether masking is active or not.
   */
  render(renderer2, writeBuffer, readBuffer, deltaTime, maskActive) {
    renderer2.getClearColor(this._oldClearColor);
    this._oldClearAlpha = renderer2.getClearAlpha();
    const oldAutoClear = renderer2.autoClear;
    renderer2.autoClear = false;
    renderer2.setClearColor(this.clearColor, 0);
    if (maskActive) renderer2.state.buffers.stencil.setTest(false);
    if (this.renderToScreen) {
      this._fsQuad.material = this._basic;
      this._basic.map = readBuffer.texture;
      renderer2.setRenderTarget(null);
      renderer2.clear();
      this._fsQuad.render(renderer2);
    }
    this.highPassUniforms["tDiffuse"].value = readBuffer.texture;
    this.highPassUniforms["luminosityThreshold"].value = this.threshold;
    this._fsQuad.material = this.materialHighPassFilter;
    renderer2.setRenderTarget(this.renderTargetBright);
    renderer2.clear();
    this._fsQuad.render(renderer2);
    let inputRenderTarget = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      this._fsQuad.material = this.separableBlurMaterials[i];
      this.separableBlurMaterials[i].uniforms["colorTexture"].value = inputRenderTarget.texture;
      this.separableBlurMaterials[i].uniforms["direction"].value = _UnrealBloomPass.BlurDirectionX;
      renderer2.setRenderTarget(this.renderTargetsHorizontal[i]);
      renderer2.clear();
      this._fsQuad.render(renderer2);
      this.separableBlurMaterials[i].uniforms["colorTexture"].value = this.renderTargetsHorizontal[i].texture;
      this.separableBlurMaterials[i].uniforms["direction"].value = _UnrealBloomPass.BlurDirectionY;
      renderer2.setRenderTarget(this.renderTargetsVertical[i]);
      renderer2.clear();
      this._fsQuad.render(renderer2);
      inputRenderTarget = this.renderTargetsVertical[i];
    }
    this._fsQuad.material = this.compositeMaterial;
    this.compositeMaterial.uniforms["bloomStrength"].value = this.strength;
    this.compositeMaterial.uniforms["bloomRadius"].value = this.radius;
    this.compositeMaterial.uniforms["bloomTintColors"].value = this.bloomTintColors;
    renderer2.setRenderTarget(this.renderTargetsHorizontal[0]);
    renderer2.clear();
    this._fsQuad.render(renderer2);
    this._fsQuad.material = this.blendMaterial;
    this.copyUniforms["tDiffuse"].value = this.renderTargetsHorizontal[0].texture;
    if (maskActive) renderer2.state.buffers.stencil.setTest(true);
    if (this.renderToScreen) {
      renderer2.setRenderTarget(null);
      this._fsQuad.render(renderer2);
    } else {
      renderer2.setRenderTarget(readBuffer);
      this._fsQuad.render(renderer2);
    }
    renderer2.setClearColor(this._oldClearColor, this._oldClearAlpha);
    renderer2.autoClear = oldAutoClear;
  }
  // internals
  _getSeparableBlurMaterial(kernelRadius) {
    const coefficients = [];
    const sigma = kernelRadius / 3;
    for (let i = 0; i < kernelRadius; i++) {
      coefficients.push(0.39894 * Math.exp(-0.5 * i * i / (sigma * sigma)) / sigma);
    }
    const offsets = [];
    const weights = [];
    for (let i = 1; i < kernelRadius; i += 2) {
      const wa = coefficients[i];
      const wb = i + 1 < kernelRadius ? coefficients[i + 1] : 0;
      const w = wa + wb;
      offsets.push((i * wa + (i + 1) * wb) / w);
      weights.push(w);
    }
    return new ShaderMaterial({
      defines: {
        "KERNEL_PAIRS": offsets.length
      },
      uniforms: {
        "colorTexture": { value: null },
        "invSize": { value: new Vector2(0.5, 0.5) },
        // inverse texture size
        "direction": { value: new Vector2(0.5, 0.5) },
        "centerWeight": { value: coefficients[0] },
        "gaussianOffsets": { value: offsets },
        "gaussianWeights": { value: weights }
      },
      vertexShader: (
        /* glsl */
        `

                varying vec2 vUv;

                void main() {

                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

                }`
      ),
      fragmentShader: (
        /* glsl */
        `

                #include <common>

                varying vec2 vUv;

                uniform sampler2D colorTexture;
                uniform vec2 invSize;
                uniform vec2 direction;
                uniform float centerWeight;
                uniform float gaussianOffsets[KERNEL_PAIRS];
                uniform float gaussianWeights[KERNEL_PAIRS];

                void main() {

                    vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

                    for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

                        vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
                        vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
                        vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
                        diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

                    }

                    gl_FragColor = vec4( diffuseSum, 1.0 );

                }`
      )
    });
  }
  _getCompositeMaterial(nMips) {
    return new ShaderMaterial({
      defines: {
        "NUM_MIPS": nMips
      },
      uniforms: {
        "blurTexture1": { value: null },
        "blurTexture2": { value: null },
        "blurTexture3": { value: null },
        "blurTexture4": { value: null },
        "blurTexture5": { value: null },
        "bloomStrength": { value: 1 },
        "bloomFactors": { value: null },
        "bloomTintColors": { value: null },
        "bloomRadius": { value: 0 }
      },
      vertexShader: (
        /* glsl */
        `

                varying vec2 vUv;

                void main() {

                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

                }`
      ),
      fragmentShader: (
        /* glsl */
        `

                varying vec2 vUv;

                uniform sampler2D blurTexture1;
                uniform sampler2D blurTexture2;
                uniform sampler2D blurTexture3;
                uniform sampler2D blurTexture4;
                uniform sampler2D blurTexture5;
                uniform float bloomStrength;
                uniform float bloomRadius;
                uniform float bloomFactors[NUM_MIPS];
                uniform vec3 bloomTintColors[NUM_MIPS];

                float lerpBloomFactor( const in float factor ) {

                    float mirrorFactor = 1.2 - factor;
                    return mix( factor, mirrorFactor, bloomRadius );

                }

                void main() {

                    // 3.0 for backwards compatibility with previous alpha-based intensity
                    vec3 bloom = 3.0 * bloomStrength * (
                        lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
                        lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
                        lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
                        lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
                        lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
                    );

                    float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
                    gl_FragColor = vec4( bloom, bloomAlpha );

                }`
      )
    });
  }
};
UnrealBloomPass.BlurDirectionX = new Vector2(1, 0);
UnrealBloomPass.BlurDirectionY = new Vector2(0, 1);

// three/examples/jsm/shaders/OutputShader.js
var OutputShader = {
  name: "OutputShader",
  uniforms: {
    "tDiffuse": { value: null },
    "toneMappingExposure": { value: 1 }
  },
  vertexShader: (
    /* glsl */
    `
        precision highp float;

        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;

        attribute vec3 position;
        attribute vec2 uv;

        varying vec2 vUv;

        void main() {

            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

        }`
  ),
  fragmentShader: (
    /* glsl */
    `

        precision highp float;

        uniform sampler2D tDiffuse;

        #include <tonemapping_pars_fragment>
        #include <colorspace_pars_fragment>

        varying vec2 vUv;

        void main() {

            gl_FragColor = texture2D( tDiffuse, vUv );

            // tone mapping

            #ifdef LINEAR_TONE_MAPPING

                gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

            #elif defined( REINHARD_TONE_MAPPING )

                gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

            #elif defined( CINEON_TONE_MAPPING )

                gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

            #elif defined( ACES_FILMIC_TONE_MAPPING )

                gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

            #elif defined( AGX_TONE_MAPPING )

                gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

            #elif defined( NEUTRAL_TONE_MAPPING )

                gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

            #elif defined( CUSTOM_TONE_MAPPING )

                gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

            #endif

            // color space

            #ifdef SRGB_TRANSFER

                gl_FragColor = sRGBTransferOETF( gl_FragColor );

            #endif

        }`
  )
};

// three/examples/jsm/postprocessing/OutputPass.js
var OutputPass = class extends Pass {
  /**
   * Constructs a new output pass.
   */
  constructor() {
    super();
    this.isOutputPass = true;
    this.uniforms = UniformsUtils.clone(OutputShader.uniforms);
    this.material = new RawShaderMaterial({
      name: OutputShader.name,
      uniforms: this.uniforms,
      vertexShader: OutputShader.vertexShader,
      fragmentShader: OutputShader.fragmentShader
    });
    this._fsQuad = new FullScreenQuad(this.material);
    this._outputColorSpace = null;
    this._toneMapping = null;
  }
  /**
   * Performs the output pass.
   *
   * @param {WebGLRenderer} renderer - The renderer.
   * @param {WebGLRenderTarget} writeBuffer - The write buffer. This buffer is intended as the rendering
   * destination for the pass.
   * @param {WebGLRenderTarget} readBuffer - The read buffer. The pass can access the result from the
   * previous pass from this buffer.
   * @param {number} deltaTime - The delta time in seconds.
   * @param {boolean} maskActive - Whether masking is active or not.
   */
  render(renderer2, writeBuffer, readBuffer) {
    this.uniforms["tDiffuse"].value = readBuffer.texture;
    this.uniforms["toneMappingExposure"].value = renderer2.toneMappingExposure;
    if (this._outputColorSpace !== renderer2.outputColorSpace || this._toneMapping !== renderer2.toneMapping) {
      this._outputColorSpace = renderer2.outputColorSpace;
      this._toneMapping = renderer2.toneMapping;
      this.material.defines = {};
      if (ColorManagement.getTransfer(this._outputColorSpace) === SRGBTransfer) this.material.defines.SRGB_TRANSFER = "";
      if (this._toneMapping === LinearToneMapping) this.material.defines.LINEAR_TONE_MAPPING = "";
      else if (this._toneMapping === ReinhardToneMapping) this.material.defines.REINHARD_TONE_MAPPING = "";
      else if (this._toneMapping === CineonToneMapping) this.material.defines.CINEON_TONE_MAPPING = "";
      else if (this._toneMapping === ACESFilmicToneMapping) this.material.defines.ACES_FILMIC_TONE_MAPPING = "";
      else if (this._toneMapping === AgXToneMapping) this.material.defines.AGX_TONE_MAPPING = "";
      else if (this._toneMapping === NeutralToneMapping) this.material.defines.NEUTRAL_TONE_MAPPING = "";
      else if (this._toneMapping === CustomToneMapping) this.material.defines.CUSTOM_TONE_MAPPING = "";
      this.material.needsUpdate = true;
    }
    if (this.renderToScreen === true) {
      renderer2.setRenderTarget(null);
      this._fsQuad.render(renderer2);
    } else {
      renderer2.setRenderTarget(writeBuffer);
      if (this.clear) renderer2.clear(renderer2.autoClearColor, renderer2.autoClearDepth, renderer2.autoClearStencil);
      this._fsQuad.render(renderer2);
    }
  }
  /**
   * Frees the GPU-related resources allocated by this instance. Call this
   * method whenever the pass is no longer used in your app.
   */
  dispose() {
    this.material.dispose();
    this._fsQuad.dispose();
  }
};

// three/examples/jsm/environments/RoomEnvironment.js
var RoomEnvironment = class extends Scene {
  constructor() {
    super();
    this.name = "RoomEnvironment";
    this.position.y = -3.5;
    const geometry = new BoxGeometry();
    geometry.deleteAttribute("uv");
    const roomMaterial = new MeshStandardMaterial({ side: BackSide });
    const boxMaterial = new MeshStandardMaterial();
    const mainLight = new PointLight(16777215, 900, 28, 2);
    mainLight.position.set(0.418, 16.199, 0.3);
    this.add(mainLight);
    const room = new Mesh(geometry, roomMaterial);
    room.position.set(-0.757, 13.219, 0.717);
    room.scale.set(31.713, 28.305, 28.591);
    this.add(room);
    const boxes = new InstancedMesh(geometry, boxMaterial, 6);
    const transform = new Object3D();
    transform.position.set(-10.906, 2.009, 1.846);
    transform.rotation.set(0, -0.195, 0);
    transform.scale.set(2.328, 7.905, 4.651);
    transform.updateMatrix();
    boxes.setMatrixAt(0, transform.matrix);
    transform.position.set(-5.607, -0.754, -0.758);
    transform.rotation.set(0, 0.994, 0);
    transform.scale.set(1.97, 1.534, 3.955);
    transform.updateMatrix();
    boxes.setMatrixAt(1, transform.matrix);
    transform.position.set(6.167, 0.857, 7.803);
    transform.rotation.set(0, 0.561, 0);
    transform.scale.set(3.927, 6.285, 3.687);
    transform.updateMatrix();
    boxes.setMatrixAt(2, transform.matrix);
    transform.position.set(-2.017, 0.018, 6.124);
    transform.rotation.set(0, 0.333, 0);
    transform.scale.set(2.002, 4.566, 2.064);
    transform.updateMatrix();
    boxes.setMatrixAt(3, transform.matrix);
    transform.position.set(2.291, -0.756, -2.621);
    transform.rotation.set(0, -0.286, 0);
    transform.scale.set(1.546, 1.552, 1.496);
    transform.updateMatrix();
    boxes.setMatrixAt(4, transform.matrix);
    transform.position.set(-2.193, -0.369, -5.547);
    transform.rotation.set(0, 0.516, 0);
    transform.scale.set(3.875, 3.487, 2.986);
    transform.updateMatrix();
    boxes.setMatrixAt(5, transform.matrix);
    this.add(boxes);
    const light1 = new Mesh(geometry, createAreaLightMaterial(50));
    light1.position.set(-16.116, 14.37, 8.208);
    light1.scale.set(0.1, 2.428, 2.739);
    this.add(light1);
    const light2 = new Mesh(geometry, createAreaLightMaterial(50));
    light2.position.set(-16.109, 18.021, -8.207);
    light2.scale.set(0.1, 2.425, 2.751);
    this.add(light2);
    const light3 = new Mesh(geometry, createAreaLightMaterial(17));
    light3.position.set(14.904, 12.198, -1.832);
    light3.scale.set(0.15, 4.265, 6.331);
    this.add(light3);
    const light4 = new Mesh(geometry, createAreaLightMaterial(43));
    light4.position.set(-0.462, 8.89, 14.52);
    light4.scale.set(4.38, 5.441, 0.088);
    this.add(light4);
    const light5 = new Mesh(geometry, createAreaLightMaterial(20));
    light5.position.set(3.235, 11.486, -12.541);
    light5.scale.set(2.5, 2, 0.1);
    this.add(light5);
    const light6 = new Mesh(geometry, createAreaLightMaterial(100));
    light6.position.set(0, 20, 0);
    light6.scale.set(1, 0.1, 1);
    this.add(light6);
  }
  /**
   * Frees internal resources. This method should be called
   * when the environment is no longer required.
   */
  dispose() {
    const resources = /* @__PURE__ */ new Set();
    this.traverse((object) => {
      if (object.isMesh) {
        resources.add(object.geometry);
        resources.add(object.material);
      }
    });
    for (const resource of resources) {
      resource.dispose();
    }
  }
};
function createAreaLightMaterial(intensity) {
  const material = new MeshLambertMaterial({
    color: 0,
    emissive: 16777215,
    emissiveIntensity: intensity
  });
  return material;
}

// coda.js
var reveal = [
  [36, 3.551 - PI, 1.21, 6.19, 1.138, 32.87, 0.95, 0],
  [36.78, 0.526, 1.025, 6.44, 1.305, 35, 1.07, -0.012],
  [38.34, 1.135, 0.39, 6.667, 1.802, 42.1, 1.426, -0.022],
  [39.04, 1.221, 0.218, 6.13, 1.647, 41.24, 1.172, -5e-3]
];
var shoulder = [
  [41.69, 1.188, 0.549, 4.144, 1.458, 43.53, 1.164, -0.012],
  [42.29, 1.192, 0.485, 4.071, 1.414, 42.83, 1.12, -0.034],
  [42.62, 1.227, 0.481, 4.473, 1.51, 42.11, 1.16, 0.015],
  [42.91, 1.221, 0.446, 5.16, 1.646, 43, 1.171, 0.023],
  [43.72, 1.215, 0.353, 5.545, 1.655, 42.38, 1.187, 0.011]
];
var closing = [
  [45.63, 1.212, 0.797, 7.128, 1.994, 42.572, 1.56, -0.036],
  [46.76, 1.246, 1.041, 8.037, 2.116, 44.117, 1.317, -0.013],
  [47.56, 1.251, 1.185, 8.384, 2.108, 45.9, 1.285, 0.015],
  [48.68, 1.246, 1.257, 8.027, 1.732, 42.84, 1.262, 0.016],
  [50.73, 1.242, 1.165, 6.852, 1.253, 36.941, 1.107, 2e-3],
  [52, FINAL_AZ, 1.112, FINAL_RADIUS, 1.172, 35.791, 0.943, 0]
];
var departure = [
  closing.at(-1),
  [52.514, 1.337, 1.129, 5.627, 1.178, 34.168, 0.456, -6e-3],
  [52.857, 1.403, 1.041, 5.219, 1.167, 33.241, 0.154, -3e-3],
  [ASCEND, 1.426, 0.872, 5.365, 1.194, 35.271, 0.063, 0],
  [53.394, 1.449, 0.731, 5.851, 1.157, 41.9, 0.024, 0.016],
  [53.91, 1.48, 0.741, 6.011, 1.125, 45.19, 0, 3e-3],
  [55.03, 1.479, 0.741, 6.011, 1.125, 39.134, 0, 0],
  [BLACK, 1.479, 0.741, 6.011, 1.125, 36.261, 0, 0]
];
function codaLens(camera2, t) {
  const leaving = t >= GATHER && t < END;
  const o = journey(leaving ? Math.min(ASCEND, t) : t), target = V();
  let bank = 0, farShot = false;
  if (t >= DETAIL && t < RETURN) {
    const [yaw, h, r2, aim, fov, lead] = spline(t, [
      [39.04, 2.524, 1.315, 3.349, 1.549, 27.31, 0.254],
      [39.873, 2.402, 1.386, 2.941, 1.614, 27.36, 0.279],
      [40.844, 2.163, 1.381, 2.67, 1.637, 27.64, 0.296],
      [41.69, 1.991, 1.279, 2.542, 1.756, 28.71, 0.38]
    ]);
    camera2.position.copy(o).add(bearingVector(yaw, r2));
    camera2.position.y += h;
    target.copy(o).add(bearingVector(yaw + PI / 2, lead));
    target.y += aim;
    camera2.fov = fov;
    bank = 0.017 * Math.cos(t * 1.54);
  } else if (t >= CUT && t < WIDE_RETURN) {
    const u = clamp((t - CUT) / (WIDE_RETURN - CUT));
    const forward = bearingVector(BEARING), across = bearingVector(BEARING + PI * 0.5);
    camera2.position.copy(forward).multiplyScalar(49 - 18 * u).addScaledVector(across, -19 + 12 * u);
    camera2.position.y = 26 + 6.39 * u;
    target.copy(forward).multiplyScalar(DIST - 6);
    target.y = 48 - 7 * u;
    camera2.fov = 43.5 + 7 * u;
    bank = mix(-0.055, 0.025, u);
    farShot = true;
  } else if (t >= 46.99 && t < 49.191) {
    const u = clamp((t - 46.99) / 2.201), forward = bearingVector(BEARING), across = bearingVector(BEARING + PI * 0.5);
    camera2.position.copy(forward).multiplyScalar(76 - 56 * u).addScaledVector(across, -24 + 22 * u);
    camera2.position.y = 76.84 + 9.08 * u;
    target.copy(forward).multiplyScalar(110 - 28 * u);
    target.y = 8.19;
    camera2.fov = 46.24 + 5.8 * u;
    bank = mix(0.132, -0.05, u);
    farShot = true;
  } else {
    const [a, h, r2, aim, fov, lead, b] = spline(
      t,
      t < DETAIL ? reveal : t < CUT ? shoulder : leaving ? departure : closing
    );
    const rise = leaving ? flightHeight(t) : 0;
    const height = h + 0.51 * rise / (1 + rise / 35);
    const retreat = r2 + 0.396 * rise;
    camera2.position.copy(o).add(bearingVector(a, -retreat));
    camera2.position.y += height;
    target.copy(o).add(bearingVector(a + PI / 2, lead));
    const above = rise + aim - height;
    const lag = leaving ? 0.092 * ramp(0, 0.231, t - ASCEND) - 0.057 * ramp(0.241, 0.667, t - ASCEND) + 0.109 * ramp(0.81, 2.586, t - ASCEND) : 0;
    target.y += height + retreat * Math.tan(Math.atan2(above, retreat) - lag);
    camera2.fov = fov;
    bank = b;
  }
  const wave = (s, k) => burstAt(t, s, k);
  const shake = 0.27 * wave(CAST, 11) + 0.96 * wave(HIT, 6.28) + 1.5 * wave(SPLIT, 3.4) + 0.54 * wave(44.6, 5.5) + 0.911 * wave(45.72, 3.68) + 0.627 * wave(46.37, 4.61) + 1.398 * wave(GROUND, 2.542) + 0.671 * wave(48.166, 4.22) + 0.36 * wave(48.91, 3.38) + (leaving ? 0.87 * wave(THUMP, 14) + 1.072 * wave(ASCEND, 7.4) : 0);
  const r = shake + 0.132 * ramp(SPLIT, 44.53, t) * (1 - ramp(48.27, 49.84, t));
  const jitter = V(
    0.048 * Math.sin(t * 67) + 0.016 * Math.sin(t * 139),
    0.062 * Math.sin(t * 77.13) + 0.023 * Math.cos(t * 43),
    0.041 * Math.cos(t * 108.31)
  ).multiplyScalar(r);
  target.addScaledVector(jitter, farShot ? 11.2 : 1);
  camera2.position.addScaledVector(jitter, farShot ? -4.511 : -0.323);
  camera2.lookAt(target);
  camera2.rotateZ(bank + 0.013 * r * Math.cos(t * 62));
  camera2.updateProjectionMatrix();
  return target;
}

// lens.js
function lens(container) {
  const renderer2 = new WebGLRenderer({ powerPreference: "high-performance", antialias: false, alpha: false });
  renderer2.outputColorSpace = SRGBColorSpace;
  renderer2.toneMapping = ACESFilmicToneMapping;
  renderer2.shadowMap.enabled = true;
  renderer2.shadowMap.type = PCFShadowMap;
  const scene2 = new Scene(), camera2 = new PerspectiveCamera(32, 2.39, 0.036, 660);
  container.prepend(renderer2.domElement);
  const pmrem = new PMREMGenerator(renderer2);
  const studio = new RoomEnvironment();
  scene2.environment = pmrem.fromScene(studio, 0.04).texture;
  studio.dispose();
  pmrem.dispose();
  const fogColor = new Color(2110272), bright = new Color(14543090);
  scene2.background = fogColor.clone();
  scene2.fog = new FogExp2(fogColor, 0.048);
  const sky2 = new HemisphereLight(14151423, 7701144, 0.41);
  scene2.add(sky2);
  const target = new WebGLRenderTarget(16, 16, { type: HalfFloatType, samples: 2 });
  const composer2 = new EffectComposer(renderer2, target);
  const bloom = new UnrealBloomPass(new Vector2(64, 32), 0.32, 0.55, 0.88);
  const output = new OutputPass();
  const grade = {
    time: { value: 0 },
    lab: { value: 0 },
    flash: { value: 0 },
    shock: { value: 0 },
    pressure: { value: -1 },
    epicenter: { value: new Vector2() },
    blackout: { value: 0 }
  };
  Object.assign(output.uniforms, grade);
  output.material.fragmentShader = output.material.fragmentShader.replace(
    "void main() {",
    "uniform float time,lab,flash,shock,pressure,blackout; uniform vec2 epicenter; void main() {"
  ).replace(
    "gl_FragColor = texture2D( tDiffuse, vUv );",
    `vec2 p = (vUv-.5)*vec2(2.39,1.);float l=length(p);float u=exp(-100.*abs(l-shock*1.62))*smoothstep(.014,.1,shock)*(1.-smoothstep(.5,1.,shock));vec2 sourceUv=vUv-(vUv-.5)*u*.084;
      if (pressure > -.15 && pressure < .71) {
        // Sample the live HDR image on either side of a spherical compression
        // front. The radius is in frame heights and the origin follows projection.
        vec2 axis=vec2(2.39,1.);
        vec2 q=(vUv-epicenter)*axis;
        float dist=length(q);
        vec2 outward=q/max(.001,dist)/axis;
        float age=max(0.,pressure);
        float r=.172+age*(1.745+0.936*age);
        float a=atan(q.y,q.x+.000001);
        float shape=(sin(9.*a+age*5.)*.003+sin(17.*a-age*14.)*.0014)*smoothstep(.02,.35,age);
        float d=dist-r+shape;
        float fade=smoothstep(-.008,.025,pressure)*(1.-smoothstep(.369,.71,age));
        float wave=exp(-pow(abs(d)/.032,2.));
        float inner=exp(-pow(abs(d+.055)/.061,2.));
        float intake=smoothstep(-.15,-.018,pressure)*(1.-smoothstep(.0,.06,pressure));
        float displacement=.064*wave-.047*inner+.02*exp(-44.*abs(d+.135));
        float amp=fade*displacement-intake*.011*exp(-dist*dist*5.);
        // Pull a second, smaller shock up through the first on takeoff.
        float echo=dist-max(0.,age-.137)*2.42;
        float e=smoothstep(.15,.184,age)*exp(-41.*abs(echo))*fade;
        float bodyMask=mix(smoothstep(.185,.414,length(q*vec2(1.81,.512))),1.,smoothstep(.229,.327,age));
        sourceUv+=outward*(amp+.022*e)*bodyMask;
        vec2 split=outward*(.006*wave*fade+.002*e);
        gl_FragColor=texture2D(tDiffuse,sourceUv);
        gl_FragColor.r=texture2D(tDiffuse,sourceUv+split).r;
        gl_FragColor.b=texture2D(tDiffuse,sourceUv-split).b;
        gl_FragColor.rgb*=1.-.39*inner*fade*bodyMask;
        float edge=(.175+.825*bodyMask)*fade*(.37*exp(-236.*abs(d))+.084*wave+.067*exp(-178.*abs(d+.065)))+.123*e;
        gl_FragColor.rgb+=vec3(1.,.762,.463)*edge;
      } else {
        gl_FragColor=texture2D(tDiffuse,sourceUv);
      }`
  ).replace(
    /}\s*$/,
    `
      vec2 offset=(vUv-.5)*vec2(1.23,.91);
      float corner=smoothstep(.11,.79,length(offset));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy+fract(time*7.83)*288.,vec2(.06711056,.00583715))))-.5;
      vec3 c=gl_FragColor.rgb;
      c*=1.-corner*mix(.54,.165,lab);
      c=mix(c*vec3(.94,1.01,1.04),c,lab);
      c=mix(max(vec3(0.),(c-.049)*1.077),c,lab);gl_FragColor=vec4(mix(c+grain*mix(.031,.017,lab),vec3(1.,.917,.755),min(flash,.999))*(1.-blackout),1.);
    }`
  );
  composer2.addPass(new RenderPass(scene2, camera2));
  composer2.addPass(bloom);
  composer2.addPass(output);
  function resize2() {
    const rect = container.getBoundingClientRect(), w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(1.25, devicePixelRatio, Math.sqrt(99e4 / (w * h)));
    renderer2.setPixelRatio(dpr);
    renderer2.setSize(w, h, false);
    composer2.setPixelRatio(dpr);
    composer2.setSize(w, h);
    camera2.aspect = w / h;
    camera2.updateProjectionMatrix();
  }
  resize2();
  new ResizeObserver(resize2).observe(container);
  const push = [
    // time, lateral, height, distance from the seal, aim height, FOV
    [0, -0.09, 1.12, 24.6, 2.38, 33],
    [1.47, 0.051, 1.23, 22.5, 2.32, 33],
    [3.26, 0.192, 1.45, 18.73, 2.24, 34],
    [5.54, -0.284, 1.577, 13.15, 2.112, 33],
    [7.3, -0.61, 1.39, 9.56, 1.968, 31.5],
    [8.65, -0.39, 1.27, 8.06, 1.933, 30.5],
    [10.14, 0.24, 1.35, 7.35, 1.89, 30.4],
    [11.19, 0.24, 1.53, 6.84, 1.81, 30.1],
    [11.96, 0.09, 1.9, 5.6, 1.79, 29.5],
    [12.58, 7e-3, 2.431, 3.48, 2.349, 27.9],
    [13.32, 0, 2.603, 1.805, 2.596, 25.6],
    [14.23, 0, 2.589, 1.511, 2.605, 24.5],
    [14.42, 0, 2.592, 1.39, 2.609, 24.1],
    [15.03, 0.012, 2.598, 1.467, 2.607, 24.4],
    [15.75, 0.03, 2.597, 1.61, 2.612, 25.6]
  ];
  const tracking = [
    // time, yaw around the subject, camera height, radius, aim height, FOV, bank
    [15.75, -0.029, 0.815, 6.86, 0.98, 31, 0],
    [16.77, -0.178, 0.727, 6.26, 0.989, 30, 0],
    [18.3, -0.525, 0.596, 5.48, 1.01, 29.7, 0.016],
    [20.31, -0.795, 0.452, 5.34, 1.07, 30.4, 0.018],
    [22.41, -0.302, 0.691, 5.57, 1.096, 31.4, 0],
    [23.79, 0.178, 0.237, 6.178, 1.008, 33.6, -0.034],
    [24.67, 0.532, -0.81, 5.69, 0.874, 39.2, -0.043],
    [25.18, 0.802, -0.974, 4.864, 0.834, 43.5, -0.055],
    [25.5, 0.984, -0.95, 4.51, 0.846, 44.4, -0.065],
    [26.48, 1.813, -2.43, 3.91, 1.005, 47.5, -0.124],
    [27, 2.48, -5.9, 5.01, 1.137, 47, -0.241]
  ];
  const chase = [
    [27, 0.319, 0.63, 5.59, 1.05, 38, 0.064],
    [27.87, 0.558, 1.082, 4.95, 1.12, 38, 0.09],
    [28.93, 1.164, 1.345, 4.62, 1.061, 37, 0.071],
    [30.12, 2.166, 1.781, 4.984, 1.003, 36, -0.126],
    [31.82, 3.039, 1.651, 6.253, 1.003, 35.62, -0.045],
    [33.6, 3.385, 1.182, 6.9, 1.2, 35.5, 6e-3],
    [35.12, 3.526, 1.192, 6.33, 1.146, 33, 0],
    [36, 3.551, 1.21, 6.19, 1.138, 32.87, 0]
  ];
  function position2(t, clock2) {
    if (t >= TURN) return codaLens(camera2, t);
    let shake = 0;
    for (const [start, force] of [
      [0.1, 0.58],
      ...opening.map((o, i) => [o[1], 0.429 + i * 0.12]),
      ...LOCKS.map((s, i) => [s, 0.81 + 0.115 * i]),
      [PUNCH, 1.62],
      [WIDE, 0.38],
      [LAUNCH, 1.25]
    ]) {
      if (t >= start) shake += force * Math.exp(-(t - start) * 8.31);
    }
    if (t >= WALK && t < STOP + 0.25) shake += 0.132 * Math.exp(-((t - WALK) % 0.625) * 12);
    const glance = 1 - ramp(9.9, 13.43, t), rattle = 0.12 * ramp(0, 0.33, t) * (1 - ramp(2.17, 2.8, t)) + 0.095 * ramp(25, 25.6, t) * (1 - ramp(30, 32, t));
    const wobble = shake + rattle;
    const dx = 0.013 * Math.sin(3.92 * clock2) + 5e-3 * Math.sin(clock2 * 9.3);
    const dy = 9e-3 * Math.cos(6 * clock2) + 7e-3 * Math.sin(4.278 * clock2);
    let target2 = V(), bank = 0;
    if (t < WIDE) {
      const [x, y, r, ay, fov] = spline(t, push);
      const focus = Z * ramp(1.258, 4.99, t);
      camera2.position.set(x + dx * glance, y + dy * glance, Z + r);
      target2.set(0, ay, focus);
      camera2.fov = fov;
    } else {
      const [a, h, r, aim, fov, b] = spline(t, t < SKY ? tracking : chase);
      const o = journey(t);
      if (t < STOP) {
        const walk = t <= WALK ? 0 : ramp(WALK, STOP, t);
        o.x *= 0.23;
        o.y = mix(o.y, TOP * (1 - ramp(17.85, 20.71, t)), 0.73);
      }
      camera2.position.copy(o).add(V(Math.sin(a) * r, h, Math.cos(a) * r));
      target2.copy(o);
      target2.y += aim;
      if (t >= SKY) {
        const lead = 0.47 * Math.sin(Math.PI * clamp((t - 27) / 4.59)) + 0.95 * ramp(31.27, 34.5, t);
        target2.x -= Math.cos(a) * lead;
        target2.z += Math.sin(a) * lead;
      }
      camera2.fov = fov;
      bank = b;
    }
    const power = wobble * clamp((camera2.position.z - Z) * 0.18, 0.12, 1);
    camera2.position.x += power * 0.042 * Math.cos(t * 71);
    camera2.position.y += power * 0.036 * Math.sin(t * 83 + 0.3);
    target2.y += power * 0.051 * Math.sin(t * 91);
    camera2.lookAt(target2);
    camera2.rotateZ(bank + 24e-4 * glance * Math.sin(clock2 * 2.98) + 9e-3 * wobble * Math.sin(t * 58));
    camera2.updateProjectionMatrix();
    return target2;
  }
  function expose2(t, clock2) {
    const dark = ramp(0.91, 4.69, t), awakening = ramp(PUNCH, PUNCH + 0.431, t), outside = t >= SKY;
    const burst = (start, speed) => t >= start ? Math.exp(-(t - start) * speed) : 0;
    scene2.environmentIntensity = outside ? 0.32 : 0.086 - 0.034 * dark + 0.051 * awakening;
    sky2.intensity = outside ? 1.53 : 0.245 - 0.123 * dark + 0.118 * awakening;
    sky2.color.set(outside ? 16772824 : 11850989);
    sky2.groundColor.set(outside ? 14061685 : 8679779);
    scene2.fog.color.set(outside ? 11366496 : 1517880);
    scene2.background.copy(scene2.fog.color);
    scene2.fog.density = outside ? 58e-4 : 0.026 + 0.021 * dark - 0.021 * ramp(7.3, 12.89, t);
    renderer2.toneMappingExposure = outside ? 0.81 : 0.897 + 0.067 * dark + 0.057 * awakening;
    bloom.strength = outside ? 0.173 : 0.175 + 0.063 * dark + 0.138 * burst(PUNCH, 2.9);
    bloom.threshold = outside ? 1.27 : 0.917;
    grade.time.value = clock2;
    grade.blackout.value = Number(t >= BLACK && t < END);
    grade.pressure.value = t - THUMP;
    if (t > THUMP - 0.15 && t < THUMP + 0.71) {
      camera2.updateMatrixWorld(true);
      const p = origin.clone().project(camera2);
      grade.epicenter.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    }
    grade.lab.value = outside ? 0.84 : dark * 0.22;
    grade.shock.value = clamp((t - PUNCH) * 1.84) + clamp((t - LAUNCH) * 1.94) - Number(t > LAUNCH);
    grade.flash.value = 0.19 * burst(PUNCH, 16) + 0.107 * burst(LAUNCH, 9) + 0.997 * ramp(26.59, 26.998, t) * (1 - ramp(27, 27.445, t));
    if (t > TURN) {
      const shade2 = ramp(37.09, 40.87, t) * (1 - ramp(46.86, 50.8, t));
      const heat = burst(HIT, 6) + burst(SPLIT, 2.27) + 0.537 * burst(GROUND, 2.41);
      sky2.intensity = 1.53 - shade2 * 0.835 + 0.341 * heat;
      sky2.color.set(16772824).lerp(new Color(11125230), shade2 * 0.945);
      renderer2.toneMappingExposure = 0.81 - 0.126 * shade2;
      bloom.strength = 0.173 + 0.118 * shade2 + 0.147 * heat;
      bloom.threshold = 1.27 - 0.24 * shade2;
      grade.flash.value = 0.093 * burst(CAST, 13) + 0.258 * burst(HIT, 19) + 0.361 * burst(SPLIT, 14) + 0.113 * burst(GROUND, 10.5);
      if (t > 52.664 && t < BLACK) {
        const intake = ramp(52.664, THUMP - 0.016, t) * (1 - ramp(THUMP, ASCEND + 0.028, t));
        const pop = burst(THUMP, 16);
        const jet = burst(ASCEND, 10);
        renderer2.toneMappingExposure *= 1 - 0.417 * intake + 0.103 * pop;
        bloom.strength += 0.116 * pop + 0.132 * jet;
        grade.flash.value += 0.154 * pop + 0.186 * jet;
      }
      grade.shock.value = t < HIT ? clamp((t - CAST) * 3.41) : t < SPLIT ? clamp((t - HIT) * 2.013) : t < GROUND ? clamp((t - SPLIT) * 1.63) : clamp((t - GROUND) * 1.52);
    }
  }
  return { scene: scene2, camera: camera2, renderer: renderer2, composer: composer2, position: position2, expose: expose2, resize: resize2 };
}

// three/examples/jsm/objects/Reflector.js
var Reflector = class _Reflector extends Mesh {
  /**
   * Constructs a new reflector.
   *
   * @param {BufferGeometry} geometry - The reflector's geometry.
   * @param {Reflector~Options} [options] - The configuration options.
   */
  constructor(geometry, options = {}) {
    super(geometry);
    this.isReflector = true;
    this.type = "Reflector";
    this.forceUpdate = false;
    this._reflectionCameras = /* @__PURE__ */ new WeakMap();
    const scope = this;
    const color = options.color !== void 0 ? new Color(options.color) : new Color(8355711);
    const textureWidth = options.textureWidth || 512;
    const textureHeight = options.textureHeight || 512;
    const clipBias = options.clipBias || 0;
    const shader2 = options.shader || _Reflector.ReflectorShader;
    const multisample = options.multisample !== void 0 ? options.multisample : 4;
    const reflectorPlane = new Plane();
    const normal = new Vector3();
    const reflectorWorldPosition = new Vector3();
    const cameraWorldPosition = new Vector3();
    const rotationMatrix = new Matrix4();
    const lookAtPosition = new Vector3(0, 0, -1);
    const clipPlane = new Vector4();
    const view = new Vector3();
    const target = new Vector3();
    const q = new Vector4();
    const textureMatrix = new Matrix4();
    const renderTarget = new WebGLRenderTarget(textureWidth, textureHeight, { samples: multisample, type: HalfFloatType });
    const material = new ShaderMaterial({
      name: shader2.name !== void 0 ? shader2.name : "unspecified",
      uniforms: UniformsUtils.clone(shader2.uniforms),
      fragmentShader: shader2.fragmentShader,
      vertexShader: shader2.vertexShader
    });
    material.uniforms["tDiffuse"].value = renderTarget.texture;
    material.uniforms["color"].value = color;
    material.uniforms["textureMatrix"].value = textureMatrix;
    this.material = material;
    this.onBeforeRender = function(renderer2, scene2, camera2) {
      const reflectionCamera = this.getReflectionCamera(camera2);
      reflectorWorldPosition.setFromMatrixPosition(scope.matrixWorld);
      cameraWorldPosition.setFromMatrixPosition(camera2.matrixWorld);
      rotationMatrix.extractRotation(scope.matrixWorld);
      normal.set(0, 0, 1);
      normal.applyMatrix4(rotationMatrix);
      view.subVectors(reflectorWorldPosition, cameraWorldPosition);
      const isFacingAway = view.dot(normal) > 0;
      if (isFacingAway === true && this.forceUpdate === false) return;
      view.reflect(normal).negate();
      view.add(reflectorWorldPosition);
      rotationMatrix.extractRotation(camera2.matrixWorld);
      lookAtPosition.set(0, 0, -1);
      lookAtPosition.applyMatrix4(rotationMatrix);
      lookAtPosition.add(cameraWorldPosition);
      target.subVectors(reflectorWorldPosition, lookAtPosition);
      target.reflect(normal).negate();
      target.add(reflectorWorldPosition);
      reflectionCamera.position.copy(view);
      reflectionCamera.up.set(0, 1, 0);
      reflectionCamera.up.applyMatrix4(rotationMatrix);
      reflectionCamera.up.reflect(normal);
      reflectionCamera.lookAt(target);
      reflectionCamera.far = camera2.far;
      reflectionCamera.updateMatrixWorld();
      reflectionCamera.projectionMatrix.copy(camera2.projectionMatrix);
      reflectionCamera.projectionMatrix.elements[8] *= -1;
      reflectionCamera.projectionMatrix.elements[12] *= -1;
      textureMatrix.set(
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
      textureMatrix.multiply(reflectionCamera.projectionMatrix);
      textureMatrix.multiply(reflectionCamera.matrixWorldInverse);
      textureMatrix.multiply(scope.matrixWorld);
      reflectorPlane.setFromNormalAndCoplanarPoint(normal, reflectorWorldPosition);
      reflectorPlane.applyMatrix4(reflectionCamera.matrixWorldInverse);
      clipPlane.set(reflectorPlane.normal.x, reflectorPlane.normal.y, reflectorPlane.normal.z, reflectorPlane.constant);
      const projectionMatrix = reflectionCamera.projectionMatrix;
      if (reflectionCamera.isOrthographicCamera) {
        q.x = (Math.sign(clipPlane.x) + projectionMatrix.elements[8]) / projectionMatrix.elements[0];
        q.y = (Math.sign(clipPlane.y) + projectionMatrix.elements[9]) / projectionMatrix.elements[5];
        q.z = -camera2.far;
        q.w = 1;
      } else {
        q.x = (Math.sign(clipPlane.x) + projectionMatrix.elements[8]) / projectionMatrix.elements[0];
        q.y = (Math.sign(clipPlane.y) + projectionMatrix.elements[9]) / projectionMatrix.elements[5];
        q.z = -1;
        q.w = (1 + projectionMatrix.elements[10]) / projectionMatrix.elements[14];
      }
      clipPlane.multiplyScalar(2 / clipPlane.dot(q));
      projectionMatrix.elements[2] = clipPlane.x;
      projectionMatrix.elements[6] = clipPlane.y;
      if (reflectionCamera.isOrthographicCamera) {
        projectionMatrix.elements[10] = clipPlane.z - clipBias;
        projectionMatrix.elements[14] = clipPlane.w - 1;
      } else {
        projectionMatrix.elements[10] = clipPlane.z + 1 - clipBias;
        projectionMatrix.elements[14] = clipPlane.w;
      }
      scope.visible = false;
      const currentRenderTarget = renderer2.getRenderTarget();
      const currentXrEnabled = renderer2.xr.enabled;
      const currentShadowAutoUpdate = renderer2.shadowMap.autoUpdate;
      renderer2.xr.enabled = false;
      renderer2.shadowMap.autoUpdate = false;
      renderer2.setRenderTarget(renderTarget);
      renderer2.state.buffers.depth.setMask(true);
      if (renderer2.autoClear === false) renderer2.clear();
      renderer2.render(scene2, reflectionCamera);
      renderer2.xr.enabled = currentXrEnabled;
      renderer2.shadowMap.autoUpdate = currentShadowAutoUpdate;
      renderer2.setRenderTarget(currentRenderTarget);
      const viewport = camera2.viewport;
      if (viewport !== void 0) {
        renderer2.state.viewport(viewport);
      }
      scope.visible = true;
      this.forceUpdate = false;
    };
    this.getRenderTarget = function() {
      return renderTarget;
    };
    this.dispose = function() {
      renderTarget.dispose();
      scope.material.dispose();
    };
    this.getReflectionCamera = function(camera2) {
      let reflectionCamera = this._reflectionCameras.get(camera2);
      if (reflectionCamera === void 0) {
        reflectionCamera = camera2.clone();
        this._reflectionCameras.set(camera2, reflectionCamera);
      }
      return reflectionCamera;
    };
  }
};
Reflector.ReflectorShader = {
  name: "ReflectorShader",
  uniforms: {
    "color": {
      value: null
    },
    "tDiffuse": {
      value: null
    },
    "textureMatrix": {
      value: null
    }
  },
  vertexShader: (
    /* glsl */
    `
        uniform mat4 textureMatrix;
        varying vec4 vUv;

        #include <common>
        #include <logdepthbuf_pars_vertex>

        void main() {

            vUv = textureMatrix * vec4( position, 1.0 );

            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

            #include <logdepthbuf_vertex>

        }`
  ),
  fragmentShader: (
    /* glsl */
    `
        uniform vec3 color;
        uniform sampler2D tDiffuse;
        varying vec4 vUv;

        #include <logdepthbuf_pars_fragment>

        float blendOverlay( float base, float blend ) {

            return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

        }

        vec3 blendOverlay( vec3 base, vec3 blend ) {

            return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

        }

        void main() {

            #include <logdepthbuf_fragment>

            vec4 base = texture2DProj( tDiffuse, vUv );
            gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

            #include <tonemapping_fragment>
            #include <colorspace_fragment>

        }`
  )
};

// floor.js
var shader = {
  ...Reflector.ReflectorShader,
  name: "Flooded steel grid",
  uniforms: { ...Reflector.ReflectorShader.uniforms, rough: { value: null } },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 proj;
    varying vec3 world;
    void main() {
      proj=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse,rough;
    varying vec4 proj;
    varying vec3 world;
    float line(float v,float width){
      float f=max(fwidth(v),0.0001);
      float d=abs(fract(v+.5)-.5);
      return mix(1.-smoothstep(width-f*.49,width+f*.49,d),width*2.,smoothstep(.25,.88,f));
    }
    void main(){
      vec2 p=world.xz;
      float x=abs(p.x);
      vec2 xy=proj.xy/proj.w;
      vec3 grime=texture2D(rough,p*vec2(.26,.54)).rgb;
      vec3 detail=texture2D(rough,p*vec2(.7,1.45)).rgb;
      float puddle=smoothstep(.40,.66,grime.r*.74+.36*detail.g);
      float groove=max(line((x+.025)*14.,.092),line(p.y*7.,.072));
      float edge=max(line((x+.041)*14.,.038),line((p.y+.014)*7.,.033));
      float grid=step(1.07,x)*step(x,1.94)+step(2.35,x)*step(x,3.78);
      float plate=max(line(x*.91,.009),line(p.y*.65,.011));
      float wear=detail.r*grime.g;
      vec2 delta=vec2(detail.r-.52,grime.r-.52)*vec2(.024,.144);
      delta.y+=grid*(groove-.4)*.018;
      vec2 a=xy+delta;
      vec2 blur=vec2(.0018,.007+.014*wear);
      vec3 ref=texture2D(tDiffuse,a).rgb*.36;
      ref+=(texture2D(tDiffuse,a+blur).rgb+texture2D(tDiffuse,a-blur).rgb)*.22;
      ref+=(texture2D(tDiffuse,a+blur*2.94).rgb+texture2D(tDiffuse,a-blur*2.94).rgb)*.10;
      float raised=mix(1.-.86*plate,.11+.9*groove+.15*edge,grid);
      float fres=1.-abs(normalize(cameraPosition-world).y);
      vec3 c=vec3(.026,.038,.045)*(wear+.05)*raised;
      c+=min(ref,vec3(3.4))*raised*(.20+.62*puddle)*(.14+.86*fres*fres);
      c+=vec3(.13,.15,.16)*edge*grid*wear;
      c+=vec3(.32,.159,.028)*wear*(1.-smoothstep(.035,.05,abs(x-2.114)))*(1.-plate);
      float strip=line(p.y*.44,.128)*step(1.002,x)*step(x,1.052);
      c+=vec3(.36,.36,.32)*strip*wear;
      gl_FragColor=vec4(c,1.);
    }`
};
function floor(root, M2) {
  const water = new Reflector(new PlaneGeometry(11.2, 21), {
    shader,
    textureWidth: 800,
    textureHeight: 336,
    multisample: 0,
    clipBias: 2e-3
  });
  water.material.uniforms.rough.value = M2.cast.map;
  water.rotation.x = -PI / 2;
  water.position.set(0, -2e-3, 8.38);
  root.add(water);
  const parts = group(root);
  for (const s of [-1, 1]) {
    for (const x of [1.08, 1.964, 2.308, 3.805]) {
      box(parts, M2.dark, s * x, 0.015, 8, 0.077, 0.035, 20);
      box(parts, M2.edge, s * (x - 0.028), 0.031, 8, 9e-3, 9e-3, 20);
    }
    for (let i = 0; i < 17; i++) {
      const z = i * 1.1;
      box(parts, M2.dark, s * 1.51, 0.016, z, 0.856, 0.04, 0.065);
      box(parts, M2.black, s * 3.05, 0.016, z, 1.456, 0.04, 0.065);
      for (const x of [1.01, 2.023, 2.224]) cylinderCap(parts, M2.edge, s * x, z);
    }
  }
  for (let i = 0; i < 3; i++) box(parts, M2.edge, 0, 0.016, 0.32 - i * 0.75, 6, 0.049, 0.084);
  const arrow = paint(512, 256, (c, w, h) => {
    c.fillStyle = "#db9a36";
    c.beginPath();
    c.moveTo(0, 88);
    c.lineTo(256, 256);
    c.lineTo(512, 88);
    c.lineTo(512, 8);
    c.lineTo(256, 176);
    c.lineTo(0, 8);
    c.fill();
    aged(c, w, h, 1.45);
  });
  for (let i = 0; i < 5; i++)
    for (const z of [0, 0.46]) decal(parts, arrow, 0, 3e-3, 2.36 + z + i * 4.5, 1.12, 0.414, 0, -PI / 2);
  pack(parts);
  return water;
}
function cylinderCap(p, m, x, z) {
  box(p, m, x, 0.019, z, 0.049, 0.023, 0.049).rotation.y = 0.63;
}

// hall.js
function hall(scene2, M2) {
  const root = group(scene2), staticHall = group(root), updateGate = vault(root, M2);
  const water = floor(root, M2);
  const hazardMap = hazard(), stripes = caution(6), randomize = random(718);
  const depthTag = label("\u2212500 M", 3, "#ece8d6", "", 900, 1.38);
  const tag = label("S E C T O R    /    0 1", 6, "#ecdbba", "#1a2024", 900, 0.36);
  const cautionTag = label("CAUTION   \xB7   RESTRICTED AREA", 11, "#121617", "#f3a640", 900, 0.65);
  const beacons = [], accentLights = [];
  const grate = group(root);
  box(staticHall, M2.black, 0, 6.19, 9.8, 11.2, 0.4, 20);
  for (const s of [-1, 1]) {
    const orient = -s * PI / 2;
    box(staticHall, M2.black, s * 5.58, 2.94, 9.5, 0.42, 6, 20);
    for (let j = 0; j < 6; j++) {
      const z = j * 3.3 + 1.72;
      for (let i = 0; i < 2; i++) {
        const y = 1.493 + i * 2.984;
        box(staticHall, M2.concrete, s * 5.44, y, z, 0.22, 2.96, 3.27, 0.026);
        for (const dz of [-1.31, 1.31])
          for (const dy of [-1.17, 1.17]) {
            cyl(staticHall, M2.dark, s * 5.33, y + dy, z + dz, 0.048, 0.012, "x", 10);
            cyl(staticHall, M2.black, s * 5.32, y + dy, z + dz, 0.027, 0.015, "x", 8);
          }
      }
      box(staticHall, M2.concrete, s * 3.71, 6.09, z, 3.29, 0.27, 3.27);
      box(staticHall, M2.concrete, s * 4.89, 2.985, z + 1.605, 0.807, 5.97, 0.42, 0.018);
      box(staticHall, M2.dark, s * 4.46, 2.995, z + 1.605, 0.18, 5.99, 0.523, 0.011);
      box(staticHall, M2.cast, s * 4.35, 3.24, z + 1.605, 0.09, 4.07, 0.32);
      box(staticHall, M2.ochre, s * 4.3, 2.72, z + 1.605, 0.012, 0.23, 0.34);
      for (const y of [0.14, 1.266, 2.547, 2.94, 4.32]) {
        box(staticHall, M2.steel, s * 4.402, y, z + 1.605, 0.19, 0.1, 0.58);
        for (const k of [-1, 1]) cyl(staticHall, M2.edge, s * 4.3, y, z + 1.605 + k * 0.202, 0.031, 0.047, "x", 6);
      }
      box(staticHall, M2.dark, s * 4.06, 5.28, z + 1.6, 1.96, 0.31, 0.41, 0.034).rotation.z = s * (-PI / 4);
      box(staticHall, M2.steel, s * 4.02, 5.21, z + 1.6, 1.96, 0.035, 0.45).rotation.z = s * (-PI / 4);
      box(staticHall, M2.dark, s * 2.01, 5.85, z + 1.605, 4.04, 0.28, 0.35);
      box(staticHall, M2.black, s * 4.87, 0.34, z, 1.26, 0.68, 3.315);
      box(staticHall, M2.cast, s * 4.56, 0.698, z, 0.96, 0.093, 3.304);
      for (const y of [0.12, 0.28, 0.45]) box(staticHall, M2.steel, s * 4.229, y, z, 0.072, 0.049, 3.29);
      for (const k of [-1, 1]) {
        box(staticHall, M2.dark, s * 3.94, 0.583, z + k * 1.19, 0.103, 1.18, 0.115, 0.016);
        box(staticHall, M2.ochre, s * 3.94, 0.979, z + k * 1.19, 0.11, 0.215, 0.12);
        box(staticHall, M2.dark, s * 3.94, 0.085, z + k * 1.19, 0.24, 0.17, 0.254, 0.015);
      }
      for (const y of [0.62, 1.205]) {
        cyl(staticHall, y > 1 ? M2.ochre : M2.steel, s * 3.94, y, z, 0.042, 3.304, "z", 12);
        cyl(staticHall, M2.black, s * 3.94, y, z + 1.23, 0.059, 0.142, "z", 12);
      }
      if (j % 2) {
        decal(staticHall, depthTag, s * 5.322, 3.31, z, 1.84, 0.66, orient);
        decal(staticHall, tag, s * 5.321, 2.82, z, 1.53, 0.216, orient);
        decal(staticHall, cautionTag, s * 5.321, 1.47, z, 2.14, 0.174, orient);
      } else {
        box(staticHall, M2.cast, s * 5.15, 2.206, z, 0.355, 1.37, 1.422, 0.055);
        box(staticHall, M2.black, s * 4.97, 2.207, z, 0.065, 1.12, 1.203);
        for (let k = 0; k < 9; k++)
          box(staticHall, M2.steel, s * 4.9, 1.762 + k * 0.113, z, 0.14, 0.043, 1.101).rotation.z = -s * 0.32;
        decal(staticHall, hazardMap, s * 5.317, 3.44, z, 0.74, 0.69, orient);
      }
      for (const k of [-1, 1]) {
        const zz = z + k * 1.194;
        box(staticHall, M2.dark, s * 4.71, 2.49, zz, 0.272, 2.32, 0.267, 0.034);
        box(staticHall, M2.white, s * 4.562, 2.49, zz, 0.058, 2.13, 0.097, 0.019);
        for (let i = 0; i < 6; i++) box(staticHall, M2.black, s * 4.538, 1.62 + i * 0.348, zz, 0.051, 0.032, 0.16);
      }
      box(staticHall, M2.black, s * 2.31, 5.616, z, 0.61, 0.258, 2.738, 0.058);
      for (const x of [2.208, 2.414]) {
        box(staticHall, M2.white, s * x, 5.48, z, 0.134, 0.055, 2.415, 0.022);
        for (const dz of [-0.925, 0, 0.925]) box(staticHall, M2.dark, s * x, 5.444, z + dz, 0.155, 0.044, 0.064);
      }
      if (j < 4) {
        halo(root, 6932735, s * 2.34, 5.41, z, 1.68, 1.3, 0.26);
        halo(root, 9490431, s * 4.52, 2.51, z + 1.16, 0.8, 3.3, 0.33);
      }
      for (const x of [0.35, 1.16, 3.27]) box(staticHall, M2.dark, x * s, 5.48, z, 0.084, 0.113, 3.307);
      for (let i = 0; i < 11; i++) box(grate, M2.cast, 0.812 * s, 5.49, z - 1.5 + 0.3 * i, 0.9, 0.078, 0.068);
      for (let i = 0; i < 4; i++) {
        const x = (0.16 + i * 0.24) * s;
        cyl(staticHall, i === 1 ? M2.red : M2.steel, x, 5.627, z, 0.086, 3.3, "z", 8);
      }
      for (const [i, x, y, r] of [
        [0, 4.75, 4.05, 0.177],
        [1, 4.57, 4.432, 0.111],
        [2, 4.42, 4.69, 0.106],
        [3, 3.684, 5.462, 0.156],
        [4, 4.673, 1.134, 0.17],
        [5, 4.482, 1.425, 0.071]
      ]) {
        const mat = i === 0 || i === 5 ? M2.red : i === 3 ? M2.ochre : M2.cast;
        cyl(staticHall, mat, s * x, y, z, r, 3.312, "z", 20);
        for (const dz of [-1.367, 1.357, 1.48]) {
          cyl(staticHall, M2.dark, s * x, y, z + dz, r + 0.047, 0.087, "z", 16);
          cyl(staticHall, M2.edge, s * x, y, z + dz + 0.048, r + 0.027, 0.016, "z", 16);
        }
      }
      if (j < 4)
        for (let i = 0; i < 4; i++) {
          const height = 4.11 + randomize() * 0.61, drop = randomize() * 0.52 + 0.22;
          const x = s * (4.22 - 0.057 * i);
          pipe(
            staticHall,
            M2.rubber,
            [
              [x, height + 0.42, z - 1.7],
              [x, height, z - 1.27],
              [x - s * 0.2, height - drop, z],
              [x, height - 0.19, z + 1.24],
              [x, height + 0.32, z + 1.67]
            ],
            0.019 + randomize() * 0.014,
            18
          );
        }
    }
    for (let i = 0; i < 4; i++) {
      const z = 0.966 + i * 3.3;
      box(staticHall, M2.black, 3.86 * s, 0.674, z, 0.28, 1.347, 0.261, 0.043);
      decal(staticHall, stripes, 3.86 * s, 0.688, z + 0.132, 0.215, 1.235);
      box(staticHall, M2.white, 3.86 * s, 0.143, z + 0.135, 0.196, 0.054, 0.037);
      if (i < 3) halo(root, 11790847, 3.86 * s, 0.156, z + 0.182, 0.91, 0.33, 0.34);
    }
    for (let k = 0; k < 5; k++) {
      const x = s * (4.5 + 0.085 * k);
      pipe(
        staticHall,
        k === 3 ? M2.red : M2.rubber,
        [
          [x, 2, 0.19],
          [x, 1.25, 0.42 + k * 0.09],
          [x, 0.87, 1.18],
          [x, 0.917, 4.22],
          [x, 1, 6.4]
        ],
        0.041
      );
    }
    for (let j = 0; j < 3; j++) {
      const z = 1.035 + j * 5.8, x = s * 4.02, y = 3.44;
      box(staticHall, M2.dark, x + s * 0.35, y - 0.36, z, 0.91, 0.107, 0.62, 0.02);
      box(staticHall, M2.steel, x + s * 0.13, y - 0.62, z, 0.697, 0.084, 0.235).rotation.z = -s * 0.73;
      cyl(staticHall, M2.black, x, y - 0.221, z, 0.238, 0.182);
      cyl(staticHall, M2.edge, x, y - 0.112, z, 0.208, 0.038);
      cyl(staticHall, M2.redHot, x, y + 0.021, z, 0.147, 0.251);
      cyl(staticHall, M2.black, x, y + 0.169, z, 0.179, 0.032);
      for (let k = 0; k < 6; k++)
        cyl(
          staticHall,
          M2.dark,
          x + Math.sin(k * PI / 3) * 0.162,
          y + 0.039,
          z + Math.cos(k * PI / 3) * 0.162,
          0.012,
          0.28,
          "y",
          6
        );
      const mirror = group(root, x, y + 0.01, z);
      box(mirror, M2.dark, 0, 0, -0.133, 0.162, 0.24, 0.076, 0.018);
      box(mirror, basic(16715781, 5), 0, 0, 0.143, 0.078, 0.189, 0.033);
      const glow = halo(root, 16711936, x, y, z + 0.234, 3.14, 2.39, 0.66);
      const flare = halo(root, 16713217, x, y, z + 0.25, 4.1, 0.178, 0.64);
      let point, spot;
      if (j < 2) {
        point = new PointLight(16713473, 12, 6.9, 1.65);
        point.position.set(x - s * 0.245, y + 0.28, z + 0.18);
        root.add(point);
      }
      if (j === 0) {
        spot = new SpotLight(16712960, 86, 12, 0.45, 0.72, 1.45);
        spot.position.set(x, y, z);
        root.add(spot, spot.target);
      }
      beacons.push({ s, j, x, y, z, point, spot, mirror, glow, flare });
    }
  }
  box(staticHall, M2.dark, 0, 5.647, 0.944, 3.83, 0.186, 0.532, 0.038);
  box(staticHall, M2.white, 0, 5.535, 0.987, 3.58, 0.048, 0.272);
  halo(root, 12118271, 0, 5.48, 1.162, 5.12, 0.88, 0.42);
  const key = new SpotLight(13953791, 99, 12, 0.786, 0.77, 1.84);
  key.position.set(-1.4, 5.545, 3.498);
  key.target.position.set(0.14, 2.53, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.bias = -22e-5;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 3;
  root.add(key, key.target);
  for (const z of [5.17, 10.28]) {
    const cool = new PointLight(10738943, 39, 9, 1.76);
    cool.position.set(0, 5.06, z);
    root.add(cool);
    accentLights.push(cool);
  }
  pack(grate);
  pack(staticHall);
  return (t, clock2 = t) => {
    root.visible = t < 6.75;
    if (!root.visible) return;
    water.visible = t < 4.83;
    updateGate(t);
    const power = 1 - ramp(2.18, 6.3, t);
    for (const b of beacons) {
      const { s, j, x, y, z, point, spot, glow, flare, mirror } = b;
      const phase = s * (clock2 * 3.68 + j * 2.1 + 0.33) + s * 0.13;
      mirror.rotation.y = phase;
      const f = Math.max(0, Math.cos(phase + s * 0.39)) ** 5;
      glow.material.opacity = (1.03 + 1.99 * f) * power;
      flare.material.opacity = (0.79 + 2.31 * f) * power;
      if (point) point.intensity = (j === 0 ? 19 : 29) * (0.57 + 0.61 * f) * power;
      if (spot) {
        spot.intensity = 141 * power * (1 - ramp(1.95, 2.68, t));
        spot.target.position.set(x + 7 * Math.sin(phase), y - 2.1, z + 7 * Math.cos(phase));
      }
    }
    key.intensity = 43 * power;
    accentLights.forEach((l) => l.intensity = 24 * power);
  };
}

// main.js
var $ = (id) => document.getElementById(id);
var { scene, camera, renderer, composer, position, expose, resize } = lens($("stage"));
var heroReady = actor(scene);
var M = materials();
var corridor = hall(scene, M);
var vault2 = crypt(scene, M);
var air = atmosphere(scene);
var sky = heaven(scene);
var chi = energy(scene);
var hero = await heroReady;
var spell = mandate(scene, hero);
var departure2 = skybreak(scene);
var controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.083;
controls.minDistance = 1.97;
controls.maxDistance = 9.2;
controls.minPolarAngle = 0.698;
controls.maxPolarAngle = 2.195;
controls.rotateSpeed = 0.53;
controls.zoomSpeed = 0.748;
var state = "standby";
var choice = "";
var chosen = 0;
var turnAt = null;
var changed = false;
var endTarget;
var center = V(0, 13.12, 0);
function drawScene(time, clock2, manual = false) {
  if (manual || state !== "free") endTarget = position(time, clock2);
  else {
    if (turnAt !== null) {
      const u = ramp(0, 1.67, clock2 - turnAt);
      const yaw = Math.PI + FINAL_AZ + (aimAt(END) - Math.PI - FINAL_AZ) * u;
      const radius = FINAL_RADIUS - 0.171 * u;
      camera.position.set(Math.sin(yaw) * radius, endTarget.y - 0.06 + u * 0.142, Math.cos(yaw) * radius);
      controls.target.lerpVectors(endTarget, center, u);
      if (u === 1) turnAt = null;
    } else if (changed || choice) controls.target.lerp(center, 0.093);
    controls.update();
  }
  expose(time, clock2);
  corridor(time, clock2);
  vault2(time, clock2);
  hero.update(time, manual ? "" : choice, clock2 - chosen);
  air(time, clock2);
  sky(time, clock2);
  chi(time, clock2);
  spell(time);
  departure2(time);
  composer.render(0);
}
var menu;
var clock = 0;
var select = (i) => {
  if (state !== "free") return;
  if (!changed && !choice) turnAt = clock;
  choice = clipOrder[i];
  chosen = clock;
  menu.value = choice;
};
controls.addEventListener("start", () => {
  changed = true;
  turnAt = null;
});
for (const time of [53.92, 44.55, 42.11, 43.12, 35.9, 28.13, 24.35, 15.23, 6.89, 3.8]) {
  drawScene(time, time, true);
  await new Promise(requestAnimationFrame);
}
Reel.mount({
  duration: END,
  resize,
  frame(t) {
    controls.enabled = false;
    state = "playing";
    turnAt = null;
    choice = "";
    changed = false;
    menu.hidden = true;
    menu.value = "";
    drawScene(t, t, true);
    if (t >= END) {
      clock = END;
      state = "free";
      menu.hidden = false;
      controls.target.copy(endTarget);
      controls.enabled = true;
      controls.update();
    }
  },
  tail(sec) {
    clock = END + sec;
    drawScene(clock, clock);
  },
  extra(bar) {
    menu = document.createElement("select");
    menu.setAttribute("aria-label", "\u7247\u5C3E\u52A8\u4F5C");
    menu.add(new Option("\u52A8\u4F5C", ""));
    menu.options[0].disabled = true;
    for (const k of clipOrder) menu.add(new Option(names[k], k));
    menu.onchange = () => {
      select(menu.selectedIndex - 1);
      menu.blur();
    };
    bar.insertBefore(menu, bar.lastElementChild);
  },
  keys: { j: (r) => r.seek(36, true), k: (r) => r.seek(51, true), ...Object.fromEntries(clipOrder.map((k, i) => [i + 1, () => select(i)])) }
});
