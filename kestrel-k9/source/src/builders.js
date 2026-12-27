import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* -------------------------------------------------------------------------- */
/*  procedural textures                                                       */
/* -------------------------------------------------------------------------- */

let glowTexture;

export function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.1, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.3)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.06)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

export function makeGlowSprite(color, scale = 1, opacity = 1) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(scale);
  sprite.userData.noPick = true;
  return sprite;
}

export function makePlasmaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 55; i++) {
    const x = Math.random() * 256;
    const w = 0.5 + Math.random() * 2.6;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    const alpha = 0.08 + Math.random() * 0.25;
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.22, `rgba(255,246,226,${alpha})`);
    g.addColorStop(0.55, `rgba(255,184,96,${alpha * 1.25})`);
    g.addColorStop(0.82, `rgba(255,122,48,${alpha * 0.6})`);
    g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, 256);
  }
  const g2 = ctx.createLinearGradient(0, 0, 256, 0);
  g2.addColorStop(0, 'rgba(255,190,120,0)');
  g2.addColorStop(0.5, 'rgba(255,220,170,0.12)');
  g2.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeFlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 512, 32);
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * 512 + 10;
    const g = ctx.createLinearGradient(x, 0, x + 64, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 64, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeDecalTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  ctx.strokeStyle = 'rgba(214,244,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 18);
  ctx.lineTo(504, 18);
  ctx.stroke();

  if (variant === 0) {
    ctx.fillStyle = 'rgba(225,247,255,0.82)';
    ctx.font = '600 34px "SFMono-Regular", Menlo, monospace';
    ctx.fillText('KESTREL K-9', 12, 63);
    ctx.fillStyle = 'rgba(190,232,245,0.55)';
    ctx.font = '400 17px "SFMono-Regular", Menlo, monospace';
    ctx.fillText('MAG-RAIL PLATFORM // 09-41', 12, 92);
    ctx.fillStyle = 'rgba(255,150,95,0.75)';
    ctx.fillRect(12, 103, 152, 4);
    ctx.fillStyle = 'rgba(210,242,252,0.4)';
    for (let i = 0; i < 32; i++) {
      const w = 1 + Math.random() * 4;
      ctx.fillRect(342 + i * 4.5, 104 - Math.random() * 14, w, 18);
    }
  } else {
    ctx.fillStyle = 'rgba(225,247,255,0.72)';
    ctx.font = '600 25px "SFMono-Regular", Menlo, monospace';
    ctx.fillText('CAUTION — HIGH VOLTAGE', 12, 55);
    ctx.font = '400 16px "SFMono-Regular", Menlo, monospace';
    ctx.fillStyle = 'rgba(255,147,100,0.78)';
    ctx.fillText('DO NOT SEPARATE CORE UNDER LOAD', 12, 84);
    ctx.fillStyle = 'rgba(214,244,255,0.35)';
    ctx.fillRect(12, 99, 468, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeHoloTextTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  ctx.font = '600 26px "SFMono-Regular", Menlo, monospace';
  ctx.fillStyle = 'rgba(180,255,228,0.95)';
  ctx.fillText('LOCK 0.12s', 18, 42);
  ctx.fillStyle = 'rgba(150,240,218,0.65)';
  ctx.font = '400 20px "SFMono-Regular", Menlo, monospace';
  ctx.fillText('RANGE 214m   WIND 0.3', 18, 78);
  ctx.fillStyle = 'rgba(150,240,218,0.4)';
  ctx.fillRect(18, 96, 210, 2);
  ctx.fillRect(238, 96, 72, 2);
  ctx.fillRect(320, 96, 110, 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  materials                                                                 */
/* -------------------------------------------------------------------------- */

// One linear, tiled surface texture for the graphite and nickel finishes.
// Local variations in gloss stay attached to the mesh as it turns.
let grain;
function satin() {
  if (grain) return grain;
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  let seed = 5987;
  const next = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  for (let y=0; y<size; y++) {
    const line=next()*20;
    for (let x=0; x<size; x++) {
      const i=4*(y*size+x), tone=162 + next()*64 + line;
      data[i]=data[i+1]=data[i+2]=tone;
      data[i+3]=255;
    }
  }
  grain = new THREE.DataTexture(data,size,size);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.magFilter=THREE.LinearFilter;
  grain.generateMipmaps=true;
  grain.anisotropy=4;
  grain.needsUpdate=true;
  return grain;
}
export function createPalette(accentHex) {
  const accent = new THREE.Color(accentHex);
  return {
    metal: new THREE.MeshStandardMaterial({
      color: 0x404348, roughnessMap:satin(), metalness: 0.8, roughness: 0.56, envMapIntensity: 0.92,
    }),
    metalMid: new THREE.MeshStandardMaterial({
      color: 0x43443f, roughnessMap:satin(), metalness: 0.86, roughness: 0.48, envMapIntensity: 1.02,
    }),
    metalLight: new THREE.MeshStandardMaterial({
      color: 0x596267, roughnessMap:satin(), metalness: 0.86, roughness: 0.46, envMapIntensity: 1.04,
    }),
    dark: new THREE.MeshStandardMaterial({
      color: 0x151a20, metalness: 0.76, roughness: 0.5, envMapIntensity: 0.8,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x080a0c, metalness: 0.05, roughness: 0.92, envMapIntensity: 0.25,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0x8a5b3e, metalness: 0.92, roughness: 0.3, envMapIntensity: 1.1,
    }),
    accentMetal: new THREE.MeshStandardMaterial({
      color: 0x111a20, metalness: 0.55, roughness: 0.34,
      emissive: accent.clone(), emissiveIntensity: 0.06, envMapIntensity: 0.8,
    }),
    accentGlow: new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.52),
      toneMapped: false,
    }),
    accentSoft: new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.78),
      transparent: true, opacity: 0.24, toneMapped: false,
      depthWrite: false,
    }),
  };
}

export function createChassisPalette() {
  const accent = new THREE.Color(0x58dcff);
  return {
    metal: new THREE.MeshStandardMaterial({ color: 0x363c41, roughnessMap:satin(), metalness: 0.81, roughness: 0.54, envMapIntensity: 1.1 }),
    metalMid: new THREE.MeshStandardMaterial({ color: 0x494944, roughnessMap:satin(), metalness: 0.84, roughness: 0.49, envMapIntensity: 1.06 }),
    metalLight: new THREE.MeshStandardMaterial({ color: 0x62686a, roughnessMap:satin(), metalness: 0.92, roughness: 0.42, envMapIntensity: 1.02 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x11161b, metalness: 0.72, roughness: 0.5, envMapIntensity: 0.75 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x07090b, metalness: 0.03, roughness: 0.94, envMapIntensity: 0.2 }),
    accent: new THREE.MeshBasicMaterial({ color: accent.clone().multiplyScalar(0.35), toneMapped: false }),
    accentSoft: new THREE.MeshBasicMaterial({
      color: accent.clone().multiplyScalar(0.65),
      transparent: true, opacity: 0.26, toneMapped: false,
      depthWrite: false,
    }),
  };
}

/* -------------------------------------------------------------------------- */
/*  mesh helpers                                                              */
/* -------------------------------------------------------------------------- */

export function addMesh(parent, geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

// Nearly every hard surface in a real firearm has a tiny edge break. Without
// it, large flat plates read as untextured game boxes: there is no thin
// specular line where the light catches the edge. Keep the chamfer sub-millimetre
// at this scale but apply it consistently to every substantial plate.
const plateFinishes = new WeakMap();
function plate(parent, w, h, d, radius, material, position, rotation) {
  const geometry = new RoundedBoxGeometry(w, h, d, radius > .01 ? 2 : 1, radius);
  if (material.userData?.patina) {
    if (!plateFinishes.has(material)) {
      const finish = material.clone();
      finish.vertexColors = true;
      plateFinishes.set(material,finish);
    }
    material = plateFinishes.get(material);
    // Limit the worn finish to the bevel. Store it in object space so the
    // glints stay on the same patches while the viewer rotates the model.
    const { position: pos, normal: n } = geometry.attributes;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const edge = 1 - Math.max(Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i)));
      const grain = Math.sin(12*pos.getX(i) + 7*pos.getY(i)) * Math.cos(19*pos.getZ(i));
      const wear = edge * (2.4 + 1.8*grain);
      colors.set([1 + wear, 1 + .95*wear, 1 + .89*wear], i * 3);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  }
  return addMesh(parent, geometry, material, position, rotation);
}

export function box(parent, w, h, d, material, position, rotation) {
  const min = Math.min(w, h, d);
  if (min > .035) return plate(parent,w,h,d,Math.min(.025,min*.15),material,position,rotation);
  return addMesh(parent, new THREE.BoxGeometry(w,h,d), material, position, rotation);
}

export function rbox(parent, w, h, d, radius, material, position, rotation) {
  return plate(parent, w, h, d, radius, material, position, rotation);
}

export function cylinder(parent, radiusTop, radiusBottom, height, segments, material, position, rotation, openEnded = false) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radiusTop > 0.08 ? Math.max(36, segments) : segments, 1, openEnded);
  return addMesh(parent, geo, material, position, rotation);
}

export function torus(parent, radius, tube, radialSegs, tubularSegs, material, position, rotation, arc = TAU) {
  const geo = new THREE.TorusGeometry(radius, tube, radialSegs, tubularSegs, arc);
  return addMesh(parent, geo, material, position, rotation);
}

export function tubeFromPoints(parent, points, radius, material, tubularSegments = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, 6, false);
  const mesh = new THREE.Mesh(geo, material);
  parent.add(mesh);
  return mesh;
}

export function extrudedProfile(points, depth, bevel, material, holes = []) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  for (const hole of holes) shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    steps: 1,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, material);
}

export function roundedRectPath(x, y, w, h, radius) {
  const p = new THREE.Path();
  p.moveTo(x + radius, y);
  p.lineTo(x + w - radius, y);
  p.quadraticCurveTo(x + w, y, x + w, y + radius);
  p.lineTo(x + w, y + h - radius);
  p.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  p.lineTo(x + radius, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - radius);
  p.lineTo(x, y + radius);
  p.quadraticCurveTo(x, y, x + radius, y);
  p.closePath();
  return p;
}

export function lineFromPoints(points, material, closed = false) {
  const geo = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)));
  const line = closed ? new THREE.LineLoop(geo, material) : new THREE.Line(geo, material);
  line.userData.noPick = true;
  return line;
}

export function circleLine(radius, segments, material, z = 0) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * TAU;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius, z]);
  }
  return lineFromPoints(pts, material, false);
}

export function dashedCircleGeometry(radius, dashes, material, z = 0) {
  const positions = [];
  const step = TAU / dashes;
  for (let i = 0; i < dashes; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.54;
    positions.push(Math.cos(a0) * radius, Math.sin(a0) * radius, z);
    positions.push(Math.cos(a1) * radius, Math.sin(a1) * radius, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const seg = new THREE.LineSegments(geo, material);
  seg.userData.noPick = true;
  return seg;
}

export function collectMaterials(group) {
  const set = new Set();
  group.traverse((obj) => {
    if (!obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) set.add(mat);
  });
  return [...set];
}

export function makeStandardGlowMaterial(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color: 0x0a0e12,
    metalness: 0.35,
    roughness: 0.4,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
  });
}
