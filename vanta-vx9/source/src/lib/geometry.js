import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const TAU = Math.PI * 2;

const V2 = (x, y) => new THREE.Vector2(x, y);

export function extrudeShape(shape, { thickness = 0.4, bevel = 0.03, steps = 1 } = {}) {
  const safeBevel = Math.min(bevel, thickness * 0.24);
  const depth = Math.max(0.01, thickness - safeBevel * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps,
    curveSegments: 10,
    bevelEnabled: safeBevel > 0.001,
    bevelSegments: 2,
    bevelSize: safeBevel,
    bevelThickness: safeBevel,
  });
  geometry.translate(0, 0, -depth * 0.5);
  return geometry;
}

export function roundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

export function createRoundedRectGeometry(width, height, radius, depth, bevel = 0.03) {
  return extrudeShape(roundedRectShape(width, height, radius), { thickness: depth, bevel });
}

export function createRoundedRectRingGeometry(width, height, radius, border, depth, bevel = 0.02) {
  const shape = roundedRectShape(width, height, radius);
  const hole = roundedRectShape(
    Math.max(0.1, width - border * 2),
    Math.max(0.1, height - border * 2),
    Math.max(0.05, radius - border),
  );
  shape.holes.push(hole);
  return extrudeShape(shape, { thickness: depth, bevel });
}

export function ringShape(inner, outer) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, TAU, true);
  shape.holes.push(hole);
  return shape;
}

export function createRingGeometry(inner, outer, thickness, bevel = 0.035) {
  return extrudeShape(ringShape(inner, outer), { thickness, bevel });
}

export function createDiscGeometry(radius, thickness, bevel = 0.04, sides = 64) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, TAU, false);
  return extrudeShape(shape, { thickness, bevel });
}

export function createRibbonShape(points, width, samples = 56) {
  const curve = new THREE.SplineCurve(points);
  const left = [];
  const right = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const normal = V2(-tangent.y, tangent.x);
    const w = (typeof width === "function" ? width(t) : width) * 0.5;
    left.push(V2(p.x + normal.x * w, p.y + normal.y * w));
    right.push(V2(p.x - normal.x * w, p.y - normal.y * w));
  }

  const shape = new THREE.Shape();
  const start = curve.getPoint(0);
  const startTangent = curve.getTangent(0).normalize();
  shape.absarc(
    start.x,
    start.y,
    (typeof width === "function" ? width(0) : width) * 0.5,
    Math.atan2(-startTangent.y, -startTangent.x) + Math.PI / 2,
    Math.atan2(-startTangent.y, -startTangent.x) - Math.PI / 2,
    true,
  );
  for (let i = 1; i <= samples; i++) shape.lineTo(left[i].x, left[i].y);
  const end = curve.getPoint(1);
  const endTangent = curve.getTangent(1).normalize();
  shape.absarc(
    end.x,
    end.y,
    (typeof width === "function" ? width(1) : width) * 0.5,
    Math.atan2(endTangent.y, endTangent.x) - Math.PI / 2,
    Math.atan2(endTangent.y, endTangent.x) + Math.PI / 2,
    true,
  );
  for (let i = samples; i >= 0; i--) shape.lineTo(right[i].x, right[i].y);

  return { shape, curve };
}

export function createBentBarGeometry({
  points,
  width = 1.6,
  thickness = 0.7,
  bevel = 0.08,
  holes = [],
} = {}) {
  const { shape } = createRibbonShape(
    points.map(([x, y]) => V2(x, y)),
    width,
  );
  for (const hole of holes) {
    const path = new THREE.Path();
    path.absarc(hole.x, hole.y, hole.r, 0, TAU, true);
    shape.holes.push(path);
  }
  return extrudeShape(shape, { thickness, bevel });
}

export function createTaperedBeamGeometry({
  length = 10,
  rootWidth = 2.6,
  rootHeight = 1.6,
  tipWidth = 2.0,
  tipHeight = 1.3,
  shoulder = 0.45,
  bevel = 0.05,
} = {}) {
  const half = length * 0.5;
  const shape = new THREE.Shape();
  const rw = rootWidth * 0.5;
  const tw = tipWidth * 0.5;
  const sx = -half + length * shoulder;
  shape.moveTo(-half, -rw);
  shape.lineTo(sx, -rw);
  shape.quadraticCurveTo(0, -tw - 0.12, half - length * 0.18, -tw);
  shape.lineTo(half, -tw * 0.86);
  shape.lineTo(half, tw * 0.86);
  shape.lineTo(half - length * 0.18, tw);
  shape.quadraticCurveTo(0, tw + 0.12, sx, rw);
  shape.lineTo(-half, rw);
  shape.closePath();
  const geometry = extrudeShape(shape, { thickness: rootHeight, bevel });
  const scaleY = tipHeight / rootHeight;
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const t = THREE.MathUtils.clamp((x + half) / length, 0, 1);
    position.setZ(i, position.getZ(i) * THREE.MathUtils.lerp(1, scaleY, t));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createScrewHeadGeometry({ radius = 0.42, height = 0.22 } = {}) {
  const points = [
    [0, 0],
    [radius * 0.72, 0],
    [radius * 0.8, height * 0.14],
    [radius, height * 0.38],
    [radius * 0.96, height * 0.78],
    [radius * 0.8, height],
    [radius * 0.15, height * 1.04],
    [0, height * 1.04],
  ].map(([x, y]) => V2(x, y));
  const geometry = new THREE.LatheGeometry(points, radius < 0.12 ? 12 : 20);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

export function createLatheBand(profilePoints, segments = 192) {
  const points = profilePoints.map(([x, y]) => V2(x, y));
  const geometry = new THREE.LatheGeometry(points, segments);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

export function createVentSlotGeometry({
  slots = 6,
  length = 1.5,
  width = 0.16,
  spacing = 0.34,
  depth = 0.24,
} = {}) {
  const pieces = [];
  for (let i = 0; i < slots; i++) {
    const offset = (i - (slots - 1) / 2) * spacing;
    const geometry = new THREE.BoxGeometry(length, width, depth);
    geometry.translate(0, offset, 0);
    pieces.push(geometry);
  }
  return mergeGeometries(pieces, false);
}

function airfoilProfile(thicknessRatio, samples = 12, camber = 0.035) {
  const upper = [];
  const lower = [];
  const m = camber;
  const p = 0.4;
  for (let i = 0; i <= samples; i++) {
    const x = 0.5 - 0.5 * Math.cos((i / samples) * Math.PI);
    const yt =
      5 *
      thicknessRatio *
      (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1015 * x * x * x * x);
    const yc =
      x < p
        ? (m / (p * p)) * (2 * p * x - x * x)
        : (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * x - x * x);
    upper.push([x, yc + Math.max(0.0018, yt)]);
    lower.push([x, yc - Math.max(0.0018, yt)]);
  }
  return { upper, lower };
}

export function createBladeGeometry({
  span = 10,
  chordRoot = 2.6,
  chordTip = 1.5,
  thicknessRatio = 0.11,
  pitchRoot = THREE.MathUtils.degToRad(30),
  pitchTip = THREE.MathUtils.degToRad(13),
  sweep = 1.15,
  dihedral = 0.45,
  rake = -0.5,
  stations = 12,
  tipTaper = 0.1,
} = {}) {
  const profile = airfoilProfile(thicknessRatio, 10, 0.035);
  const loop = [...profile.upper, ...profile.lower.slice(1, -1)].map(([x, y]) => [x, y]);
  const ringCount = stations + 1;
  const ringLength = loop.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const x = span * (0.035 + 0.965 * t);
    let chordBase = THREE.MathUtils.lerp(chordRoot, chordTip, Math.pow(t, 0.72));
    if (t > 0.92) {
      chordBase *= THREE.MathUtils.lerp(1, tipTaper, (t - 0.92) / 0.08);
    }
    const pitch = THREE.MathUtils.lerp(pitchRoot, pitchTip, Math.pow(t, 0.8));
    const z = sweep * Math.pow(t, 1.6);
    const y = dihedral * Math.pow(t, 1.8) - rake * t;
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    for (let k = 0; k < ringLength; k++) {
      const [px, py] = loop[k];
      const localZ = (px - 0.32) * chordBase;
      const localY = py * chordBase * (t < 0.06 ? 1.5 : 1);
      const ry = localY * cos - localZ * sin;
      const rz = localY * sin + localZ * cos;
      positions.push(x, y + ry, z + rz);
      uvs.push(0.035 + 0.965 * t, k / (ringLength - 1));
    }
  }

  for (let i = 0; i < stations; i++) {
    for (let k = 0; k < ringLength; k++) {
      const next = (k + 1) % ringLength;
      const a = i * ringLength + k;
      const b = i * ringLength + next;
      const c = (i + 1) * ringLength + next;
      const d = (i + 1) * ringLength + k;
      indices.push(a, d, c, a, c, b);
    }
  }

  const tipCenter = (stations + 1) * ringLength;
  positions.push(span + 0.05, dihedral - rake, sweep);
  uvs.push(1, 0.5);
  for (let k = 0; k < ringLength; k++) {
    const next = (k + 1) % ringLength;
    const a = stations * ringLength + k;
    const b = stations * ringLength + next;
    indices.push(tipCenter, a, b);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createPropellerGeometry({
  span = 11,
  hubRadius = 0.62,
  hubHeight = 0.72,
  bladeChordRoot = 2.1,
  bladeChordTip = 1.35,
} = {}) {
  const hub = new THREE.CylinderGeometry(hubRadius * 0.86, hubRadius, hubHeight, 14, 2);
  const collar = new THREE.CylinderGeometry(hubRadius * 1.28, hubRadius * 1.2, hubHeight * 0.32, 14, 1);
  collar.translate(0, hubHeight * 0.42, 0);
  // Cylinder UVs span the whole prop skin, which would wrap the painted tip
  // band and graphics around the hub as bright vertical bars. Keep the hub in
  // the plain weave zone near the root of the texture.
  for (const part of [hub, collar]) {
    const uv = part.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.02 + uv.getX(i) * 0.44, 0.12 + uv.getY(i) * 0.72);
    }
    uv.needsUpdate = true;
  }

  const bladeA = createBladeGeometry({
    span,
    chordRoot: bladeChordRoot,
    chordTip: bladeChordTip,
  });
  const bladeB = bladeA.clone();
  bladeB.rotateY(Math.PI);

  const merged = mergeGeometries([hub, collar, bladeA, bladeB], false);
  hub.dispose();
  collar.dispose();
  bladeA.dispose();
  bladeB.dispose();
  return merged;
}

export function createTelescopicLegGeometry({
  from,
  to,
  radius = 0.34,
  segments = 26,
} = {}) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const curve = new THREE.LineCurve3(start, end);
  return new THREE.TubeGeometry(curve, segments, radius, 10, false);
}

export function mergePieces(pieces) {
  // Keep shared vertices on the repeated fasteners, vents and motor parts.
  const normalized = pieces.every((g) => g.index)
    ? pieces
    : pieces.map((g) => g.index ? g.toNonIndexed() : g);
  const merged = mergeGeometries(normalized, false);
  if (!merged) throw new Error("Unable to merge drone geometry");
  return merged;
}

function smoothstep01(t) {
  return t * t * (3 - 2 * t);
}

function superellipse(angle, rx, ry, exponent) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const power = 2 / exponent;
  return [
    rx * Math.sign(c) * Math.pow(Math.abs(c), power),
    ry * Math.sign(s) * Math.pow(Math.abs(s), power),
  ];
}

export function hullSectionLoop(section, mode = "top", arcSegments = 24, lip = 0.07) {
  const { a, top, bottom, z } = section;
  const exponent = section.exponent ?? 2.6;
  const points = [];
  if (mode === "full") {
    for (let i = 0; i < arcSegments * 2; i++) {
      const angle = (i / (arcSegments * 2)) * TAU;
      const [x, y] = superellipse(angle, a, Math.sin(angle) >= 0 ? top : bottom, exponent);
      points.push([x, Math.sin(angle) >= 0 ? y : -Math.abs(y)]);
    }
    return { points, z };
  }
  if (mode === "top") {
    for (let i = 0; i <= arcSegments; i++) {
      const angle = (i / arcSegments) * Math.PI;
      const [x, y] = superellipse(angle, a, top, exponent);
      points.push([x, Math.max(0, y)]);
    }
    points.push([-a, -lip], [a, -lip]);
  } else {
    points.push([a, lip], [-a, lip]);
    for (let i = 0; i <= arcSegments; i++) {
      const angle = Math.PI + (i / arcSegments) * Math.PI;
      const [x, y] = superellipse(angle, a, bottom, exponent);
      points.push([x, Math.min(0, y)]);
    }
  }
  return { points, z };
}

export function createHullGeometry({ sections, mode = "top", arcSegments = 24 }) {
  const rings = [...sections].sort((a, b) => a.z - b.z);
  const loops = rings.map((section) => hullSectionLoop(section, mode, arcSegments));
  const ringLength = loops[0].points.length;
  const positions = [];
  const uvs = [];
  const indices = [];
  const zStart = rings[0].z;
  const zSpan = rings[rings.length - 1].z - zStart || 1;

  for (let i = 0; i < rings.length; i++) {
    const { points, z } = loops[i];
    for (let k = 0; k < points.length; k++) {
      positions.push(points[k][0], points[k][1], z);
      uvs.push(k / (ringLength - 1), (z - zStart) / zSpan);
    }
  }

  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < ringLength; k++) {
      const next = (k + 1) % ringLength;
      const a = i * ringLength + k;
      const b = i * ringLength + next;
      const c = (i + 1) * ringLength + next;
      const d = (i + 1) * ringLength + k;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createHullCapGeometry({ section, mode = "top", arcSegments = 40 }) {
  const { points, z } = hullSectionLoop(section, mode, arcSegments);
  const positions = [];
  const uvs = [];
  const indices = [];
  let cy = 0;
  for (const point of points) cy += point[1];
  cy /= points.length;
  positions.push(0, cy, z);
  uvs.push(0.5, 0.5);
  for (const point of points) {
    positions.push(point[0], point[1], z);
    uvs.push(point[0] / (section.a * 2) + 0.5, point[1] / (section.top + section.bottom) + 0.5);
  }
  for (let i = 0; i < points.length; i++) {
    const next = (i + 1) % points.length;
    indices.push(0, i + 1, next + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createArmGeometry({
  length = 15,
  rootWidth = 2.9,
  rootHeight = 1.0,
  tipWidth = 1.35,
  tipHeight = 0.58,
  bend = 0.55,
  stations = 12,
  sides = 10,
  exponent = 2.7,
} = {}) {
  const half = length * 0.5;
  const positions = [];
  const uvs = [];
  const indices = [];
  const power = 2 / exponent;

  const centerAt = (t) => {
    const eased = smoothstep01(t);
    return {
      x: -half + length * t,
      z: bend * Math.sin(Math.PI * t),
      halfWidth: THREE.MathUtils.lerp(rootWidth, tipWidth, eased) * 0.5,
      halfHeight: THREE.MathUtils.lerp(rootHeight, tipHeight, eased) * 0.5,
    };
  };

  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const { x, z, halfWidth, halfHeight } = centerAt(t);
    for (let k = 0; k < sides; k++) {
      const angle = (k / sides) * TAU;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      positions.push(
        x,
        halfHeight * Math.sign(s) * Math.pow(Math.abs(s), power),
        z + halfWidth * Math.sign(c) * Math.pow(Math.abs(c), power),
      );
      uvs.push(t, k / sides);
    }
  }

  for (let i = 0; i < stations; i++) {
    for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides;
      const a = i * sides + k;
      const b = i * sides + next;
      const c = (i + 1) * sides + next;
      const d = (i + 1) * sides + k;
      indices.push(a, c, b, a, d, c);
    }
  }

  const rootCenter = positions.length / 3;
  positions.push(-half, 0, 0);
  uvs.push(0, 0.5);
  const tipCenter = positions.length / 3;
  const tip = centerAt(1);
  positions.push(tip.x, 0, tip.z);
  uvs.push(1, 0.5);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides;
    indices.push(rootCenter, next, k);
    indices.push(tipCenter, stations * sides + k, stations * sides + next);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
