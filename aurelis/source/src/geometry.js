import * as THREE from 'three';

export const TAU = Math.PI * 2;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function smoothstep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function pathFromPoints(points, close = true, PathClass = THREE.Shape) {
  const path = new PathClass();
  points.forEach(([x, y], index) => {
    if (index === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });
  if (close) path.closePath();
  return path;
}

export function roundedRectShape(width, height, radius, PathClass = THREE.Shape) {
  const shape = new PathClass();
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
  shape.closePath();
  return shape;
}

export function cushionShape(width, height, corner = 12) {
  const shape = new THREE.Shape();
  const x = width / 2;
  const y = height / 2;
  const c = Math.min(corner, Math.min(x, y) * 0.55);
  const shoulderX = x - c;
  const shoulderY = y - c;

  shape.moveTo(-shoulderX, -y);
  shape.quadraticCurveTo(0, -y - y * 0.022, shoulderX, -y);
  shape.bezierCurveTo(x * 0.965, -y, x, -shoulderY - c * 0.12, x, -shoulderY);
  shape.quadraticCurveTo(x + x * 0.015, 0, x, shoulderY);
  shape.bezierCurveTo(x, shoulderY + c * 0.12, x * 0.965, y, shoulderX, y);
  shape.quadraticCurveTo(0, y + y * 0.022, -shoulderX, y);
  shape.bezierCurveTo(-x * 0.965, y, -x, shoulderY + c * 0.12, -x, shoulderY);
  shape.quadraticCurveTo(-x - x * 0.015, 0, -x, -shoulderY);
  shape.bezierCurveTo(-x, -shoulderY - c * 0.12, -x * 0.965, -y, -shoulderX, -y);
  shape.closePath();
  return shape;
}

export function ringShape(outerWidth, outerHeight, innerWidth, innerHeight, radius, innerRadius = radius) {
  const shape = roundedRectShape(outerWidth, outerHeight, radius);
  const hole = roundedRectShape(innerWidth, innerHeight, innerRadius, THREE.Path);
  shape.holes.push(hole);
  return shape;
}

export function circlePath(radius, x = 0, y = 0, clockwise = true) {
  const path = new THREE.Path();
  path.absarc(x, y, radius, 0, TAU, clockwise);
  path.closePath();
  return path;
}

export function sectorPath(inner, outer, start, end, clockwise = false) {
  const path = new THREE.Path();
  path.absarc(0, 0, outer, start, end, clockwise);
  path.lineTo(Math.cos(end) * inner, Math.sin(end) * inner);
  path.absarc(0, 0, inner, end, start, !clockwise);
  path.closePath();
  return path;
}

export function extrudeShape(shape, depth, options = {}) {
  const {
    bevel = 0.035,
    bevelSegments = 2,
    curveSegments = 36,
    steps = 1,
    center = true,
    materialGroups = true,
  } = options;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps,
    curveSegments,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: 0,
    bevelSegments,
    UVGenerator: THREE.ExtrudeGeometry.WorldUVGenerator,
  });
  if (materialGroups) {
    // ExtrudeGeometry already emits a group for caps and flanks. Keep it explicit.
  }
  if (center) geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/* ============================================================
   Horological gear profiles
   ============================================================ */

function classicGearPoints(teeth, pitchRadius, module) {
  const points = [];
  const step = TAU / teeth;
  const root = pitchRadius - module * 1.22;
  const tip = pitchRadius + module * 0.88;

  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const center = tooth * step - step / 2;
    const push = (angle, radius) => {
      points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    };

    push(center - step * 0.5, root);
    push(center - step * 0.34, root);
    push(center - step * 0.245, root + module * 0.18);
    push(center - step * 0.175, tip - module * 0.16);
    push(center - step * 0.105, tip);
    push(center - step * 0.025, tip);
    push(center + step * 0.055, tip - module * 0.02);
    push(center + step * 0.12, tip - module * 0.2);
    push(center + step * 0.19, root + module * 0.22);
    push(center + step * 0.25, root + module * 0.03);
    push(center + step * 0.33, root);
    push(center + step * 0.5, root);
  }
  return points;
}

function escapeGearPoints(teeth, pitchRadius, module) {
  const points = [];
  const step = TAU / teeth;
  const root = pitchRadius - module * 1.25;
  const tip = pitchRadius + module * 1.16;
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const center = tooth * step - step / 2;
    const push = (angle, radius) => points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    push(center - step * 0.5, root);
    push(center - step * 0.3, root + module * 0.25);
    push(center - step * 0.08, root + module * 0.7);
    push(center + step * 0.04, tip);
    push(center + step * 0.13, tip - module * 0.2);
    push(center + step * 0.15, root + module * 0.3);
    push(center + step * 0.26, root);
    push(center + step * 0.5, root);
  }
  return points;
}

function ratchetPoints(teeth, pitchRadius, module) {
  const points = [];
  const step = TAU / teeth;
  const root = pitchRadius - module * 1.12;
  const tip = pitchRadius + module * 0.9;
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const center = tooth * step - step / 2;
    for (const [a, r] of [
      [center - step * 0.5, root],
      [center - step * 0.1, root],
      [center + step * 0.11, tip],
      [center + step * 0.2, tip],
      [center + step * 0.24, root],
    ]) {
      points.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }
  return points;
}

/**
 * Creates a wheel with real thickness, beveled tooth flanks and
 * openworked curved spokes. Geometry groups allow a brushed top
 * and hand-polished flanks to coexist on one wheel.
 */
export function createGearGeometry({
  teeth,
  module = 0.16,
  thickness = 0.62,
  bore = 0.44,
  style = 'classic',
  spokeCount = 5,
  spokeWindows = true,
  openCenter = false,
  bevel = 0.028,
  curveSegments = 40,
} = {}) {
  const pitchRadius = (teeth * module) / 2;
  const points = style === 'escape'
    ? escapeGearPoints(teeth, pitchRadius, module)
    : style === 'ratchet'
      ? ratchetPoints(teeth, pitchRadius, module)
      : classicGearPoints(teeth, pitchRadius, module);

  const shape = pathFromPoints(points, true, THREE.Shape);
  const rootRadius = pitchRadius - module * 1.22;

  if (bore > 0) {
    shape.holes.push(circlePath(bore, 0, 0, true));
  }

  if (spokeWindows && teeth >= 20 && rootRadius > 1.5) {
    const count = Math.max(3, spokeCount);
    const step = TAU / count;
    const outer = rootRadius * (openCenter ? 0.9 : 0.76);
    const inner = Math.max(bore + 0.42, openCenter ? 0.84 : rootRadius * 0.3);
    const span = step * (openCenter ? 0.8 : 0.66);
    for (let i = 0; i < count; i += 1) {
      const center = i * step + 0.08;
      const a0 = center - span / 2;
      const a1 = center + span / 2;
      const hole = new THREE.Path();
      hole.absarc(0, 0, outer, a0, a1, false);
      hole.lineTo(Math.cos(a1) * inner, Math.sin(a1) * inner);
      hole.absarc(0, 0, inner, a1, a0, true);
      hole.closePath();
      shape.holes.push(hole);
    }
  } else if (spokeWindows && rootRadius > 0.95) {
    const count = rootRadius > 1.2 ? 3 : 1;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TAU + 0.6;
      shape.holes.push(circlePath(rootRadius * 0.18, Math.cos(a) * rootRadius * 0.54, Math.sin(a) * rootRadius * 0.54, true));
    }
  }

  const geometry = extrudeShape(shape, thickness, {
    bevel,
    bevelSegments: 2,
    curveSegments,
    center: true,
  });
  geometry.userData.pitchRadius = pitchRadius;
  geometry.userData.outerRadius = pitchRadius + module;
  return geometry;
}

/* ============================================================
   Bridge ribbons, springs and casework
   ============================================================ */

export function createRibbonBridge({
  controlPoints,
  widthStart = 2.8,
  widthEnd = 2.4,
  thickness = 0.58,
  taper = 0.5,
  samples = 64,
  cutouts = [],
  bevel = 0.14,
} = {}) {
  const curve = new THREE.CatmullRomCurve3(
    controlPoints.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    'centripetal',
    0.5,
  );
  const centers = [];
  const tangents = [];
  const normals = [];
  const halfWidths = [];

  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const normal = new THREE.Vector2(-tangent.y, tangent.x);
    centers.push(point);
    tangents.push(tangent);
    normals.push(normal);
    const eased = smoothstep(clamp((t - 0.06) / 0.88, 0, 1));
    const width = widthStart + (widthEnd - widthStart) * (taper * eased + (1 - taper) * t);
    halfWidths.push(width / 2);
  }

  const shape = new THREE.Shape();
  const end = centers[samples];
  const endNormal = normals[samples];
  const endWidth = halfWidths[samples];

  // Start with the left-hand rail.
  for (let i = 0; i < centers.length; i += 1) {
    const p = centers[i];
    const n = normals[i];
    const px = p.x + n.x * halfWidths[i];
    const py = p.y + n.y * halfWidths[i];
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }

  // Rounded end cap.
  const endAngle = Math.atan2(endNormal.y, endNormal.x);
  const capSegments = 12;
  for (let s = 1; s <= capSegments; s += 1) {
    const angle = endAngle - Math.PI * (s / capSegments);
    shape.lineTo(end.x + Math.cos(angle) * endWidth, end.y + Math.sin(angle) * endWidth);
  }

  // Return along the right-hand rail.
  for (let i = centers.length - 1; i >= 0; i -= 1) {
    const p = centers[i];
    const n = normals[i];
    shape.lineTo(p.x - n.x * halfWidths[i], p.y - n.y * halfWidths[i]);
  }

  // Rounded start cap.
  const start = centers[0];
  const startNormal = normals[0];
  const startWidth = halfWidths[0];
  const startAngle = Math.atan2(startNormal.y, startNormal.x) + Math.PI;
  for (let s = 1; s <= capSegments; s += 1) {
    const angle = startAngle - Math.PI * (s / capSegments);
    shape.lineTo(start.x + Math.cos(angle) * startWidth, start.y + Math.sin(angle) * startWidth);
  }
  shape.closePath();

  for (const cutout of cutouts) {
    let closest = 0;
    let minDist = Infinity;
    centers.forEach((point, index) => {
      const d = point.distanceTo(new THREE.Vector3(cutout.x, cutout.y, 0));
      if (d < minDist) {
        minDist = d;
        closest = index;
      }
    });
    const halfWidth = halfWidths[closest];
    const r = Math.min(cutout.r, halfWidth * 0.56);
    if (r > 0.12) shape.holes.push(circlePath(r, cutout.x, cutout.y, true));
  }

  const geometry = extrudeShape(shape, thickness, {
    bevel,
    bevelSegments: 3,
    curveSegments: 44,
    center: true,
  });
  geometry.userData.curve = curve;

  // Narrow polished bevels are fundamental to the hand-finished look.
  return geometry;
}

export function createSpiralSpringGeometry({
  innerRadius = 0.72,
  outerRadius = 4.4,
  turns = 5.25,
  ribbonWidth = 0.32,
  thickness = 0.16,
  bevel = 0.025,
  samples = 460,
  direction = 1,
  startAngle = 0,
} = {}) {
  const outerSide = [];
  const innerSide = [];
  const total = turns * TAU;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const angle = startAngle + total * t * direction;
    const radius = innerRadius + (outerRadius - innerRadius) * t;
    const half = ribbonWidth / 2;
    outerSide.push([
      Math.cos(angle) * (radius + half),
      Math.sin(angle) * (radius + half),
    ]);
    innerSide.push([
      Math.cos(angle) * (radius - half),
      Math.sin(angle) * (radius - half),
    ]);
  }
  const shape = pathFromPoints(outerSide.concat(innerSide.reverse()), true, THREE.Shape);
  return extrudeShape(shape, thickness, {
    bevel,
    bevelSegments: 1,
    curveSegments: 20,
    center: true,
  });
}

export function createToothedCrownGeometry({
  radius = 3.1,
  depth = 3.5,
  teeth = 26,
  bevel = 0.08,
} = {}) {
  const points = [];
  const step = TAU / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    for (const [offset, r] of [
      [-0.5, radius - 0.1],
      [-0.28, radius - 0.1],
      [-0.14, radius + 0.16],
      [0.14, radius + 0.16],
      [0.28, radius - 0.1],
      [0.5, radius - 0.1],
    ]) {
      points.push([Math.cos(a + offset * step) * r, Math.sin(a + offset * step) * r]);
    }
  }
  const shape = pathFromPoints(points, true, THREE.Shape);
  const geo = extrudeShape(shape, depth, {
    bevel,
    bevelSegments: 3,
    curveSegments: 30,
    center: true,
  });
  geo.rotateY(Math.PI / 2);
  return geo;
}

export function createCrystalGeometry({
  width,
  height,
  radius,
  inset = 0.08,
  thickness = 1.45,
  bevel = 0.52,
} = {}) {
  const shape = cushionShape(width, height, radius);
  const geo = extrudeShape(shape, thickness, {
    bevel,
    bevelSegments: 6,
    curveSegments: 30,
    center: true,
  });
  return { geo, shape, width, height };
}

export function createSapphireBandGeometry({
  outerWidth,
  outerHeight,
  outerRadius,
  innerWidth,
  innerHeight,
  innerRadius,
  depth,
  bevel = 0.36,
} = {}) {
  const outer = cushionShape(outerWidth, outerHeight, outerRadius);
  const inner = cushionShape(innerWidth, innerHeight, innerRadius);
  inner.getPoints(80).reverse();
  const innerPath = new THREE.Path();
  innerPath.setFromPoints(inner.getPoints(160).reverse());
  outer.holes.push(innerPath);
  return extrudeShape(outer, depth, {
    bevel,
    bevelSegments: 5,
    curveSegments: 30,
    center: true,
  });
}

/* ============================================================
   Fine components: screws, jewels, applied indices
   ============================================================ */

export function createScrewGeometry(scale = 1) {
  const points = [
    new THREE.Vector2(0, -1.05),
    new THREE.Vector2(0.2, -1.05),
    new THREE.Vector2(0.22, -0.1),
    new THREE.Vector2(0.3, 0),
    new THREE.Vector2(0.56, 0.03),
    new THREE.Vector2(0.65, 0.11),
    new THREE.Vector2(0.62, 0.23),
    new THREE.Vector2(0.46, 0.31),
    new THREE.Vector2(0.2, 0.35),
    new THREE.Vector2(0, 0.35),
  ].map((p) => p.multiplyScalar(scale));
  const geometry = new THREE.LatheGeometry(points, 28);
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function createRubyGeometry(scale = 1) {
  const points = [
    new THREE.Vector2(0.1, 0.12),
    new THREE.Vector2(0.19, 0.11),
    new THREE.Vector2(0.31, 0.07),
    new THREE.Vector2(0.34, 0),
    new THREE.Vector2(0.3, -0.08),
    new THREE.Vector2(0.15, -0.1),
    new THREE.Vector2(0.1, -0.04),
    new THREE.Vector2(0.1, 0.12),
  ].map((p) => p.multiplyScalar(scale));
  const geometry = new THREE.LatheGeometry(points, 32);
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function createIndexGeometry(width = 0.9, length = 2.7, thickness = 0.34) {
  const shape = roundedRectShape(width, length, width * 0.3);
  return extrudeShape(shape, thickness, {
    bevel: 0.055,
    bevelSegments: 2,
    curveSegments: 12,
    center: true,
  });
}

/* ============================================================
   Strap construction
   ============================================================ */

function strapFrame(curve, t, widthStart, widthEnd) {
  const point = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t).normalize();
  const side = new THREE.Vector3(tangent.y < 0 ? -1 : 1, 0, 0);
  const up = new THREE.Vector3().crossVectors(side, tangent).normalize();
  const eased = smoothstep(clamp((t - 0.05) / 0.9, 0, 1));
  const width = widthStart + (widthEnd - widthStart) * eased;
  return { point, tangent, side, up, width };
}

function roundedProfile(halfWidth, halfThickness, cornerRadius = 0.34, segments = 4) {
  const r = Math.min(cornerRadius, halfWidth * 0.65, halfThickness * 0.85);
  const points = [];
  const corners = [
    { cx: halfWidth - r, cy: halfThickness - r, start: 0, end: Math.PI / 2 },
    { cx: -halfWidth + r, cy: halfThickness - r, start: Math.PI / 2, end: Math.PI },
    { cx: -halfWidth + r, cy: -halfThickness + r, start: Math.PI, end: (Math.PI * 3) / 2 },
    { cx: halfWidth - r, cy: -halfThickness + r, start: (Math.PI * 3) / 2, end: Math.PI * 2 },
  ];
  corners.forEach((corner) => {
    for (let i = 0; i <= segments; i += 1) {
      const angle = corner.start + ((corner.end - corner.start) * i) / segments;
      points.push([corner.cx + Math.cos(angle) * r, corner.cy + Math.sin(angle) * r]);
    }
  });
  return points;
}

export function createStrapGeometry({
  curve,
  widthStart = 21,
  widthEnd = 17,
  thickness = 2.15,
  segments = 170,
  profilesSegments = 5,
} = {}) {
  const profile = roundedProfile(widthStart / 2, thickness / 2, 0.36, profilesSegments);
  // A slightly domed top is added by modulating the outward normal on the upper face.
  const profileLength = profile.length;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const frames = [];

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const frame = strapFrame(curve, t, widthStart, widthEnd);
    frames.push({ ...frame, t });
    const halfWidth = frame.width / 2;
    const halfThickness = thickness / 2;
    const scaleX = halfWidth / (widthStart / 2);
    const scaleY = 0.92 + 0.08 * Math.sin(t * Math.PI);

    for (let j = 0; j < profileLength; j += 1) {
      const [sx, sy] = profile[j];
      const localX = sx * scaleX;
      let localY = sy * scaleY;
      // Gentle crown on the leather's top face.
      if (localY > halfThickness * 0.5) {
        localY += (1 - Math.min(1, Math.abs(localX) / halfWidth)) * 0.09;
      }
      if (localY > halfThickness * 0.5) {
        const grain = Math.sin(t * 43 + localX * 3.4) * Math.cos(t * 17 - localX * 1.6) * 0.016
          + Math.sin(t * 11.3 + localX * 0.9) * 0.012;
        const crease = -0.035 * Math.exp(-(((t - 0.58) / 0.022) ** 2)) * (1 - Math.min(1, Math.abs(localX) / halfWidth) * 0.4);
        localY += grain + crease;
      }
      const pos = frame.point.clone()
        .addScaledVector(frame.side, localX)
        .addScaledVector(frame.up, localY);
      positions.push(pos.x, pos.y, pos.z);
      const normal = frame.up.clone().multiplyScalar(localY >= 0 ? 1 : -1).normalize();
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(localX / frame.width + .5, t * 1.85);
    }
  }

  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < profileLength; j += 1) {
      const current = i * profileLength + j;
      const next = i * profileLength + ((j + 1) % profileLength);
      const above = (i + 1) * profileLength + j;
      const aboveNext = (i + 1) * profileLength + ((j + 1) % profileLength);
      indices.push(current, above, next);
      indices.push(next, above, aboveNext);
    }
  }

  // Cap the ends so the strap remains watertight even when inspected up close.
  for (const endIndex of [0, 1]) {
    const base = endIndex === 0 ? 0 : segments * profileLength;
    const center = endIndex === 0 ? curve.getPointAt(0) : curve.getPointAt(1);
    const centerIndex = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    normals.push(0, 0, endIndex === 0 ? 1 : -1);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < profileLength; j += 1) {
      const a = base + j;
      const b = base + ((j + 1) % profileLength);
      if (endIndex === 0) indices.push(centerIndex, b, a);
      else indices.push(centerIndex, a, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return { geometry, frames, profileLength };
}

export function strapPointAt(curve, t, widthStart, widthEnd, offsetX = 0, offsetUp = 0) {
  const frame = strapFrame(curve, t, widthStart, widthEnd);
  return {
    point: frame.point.clone().addScaledVector(frame.side, offsetX).addScaledVector(frame.up, offsetUp),
    frame,
  };
}

export function createStrapEdgeCurve(curve, widthStart, widthEnd, offset) {
  const points = [];
  for (let i = 0; i <= 120; i += 1) {
    const t = i / 120;
    const frame = strapFrame(curve, t, widthStart, widthEnd);
    const halfWidth = frame.width / 2 - 0.08;
    const point = frame.point.clone()
      .addScaledVector(frame.side, offset * halfWidth)
      .addScaledVector(frame.up, 0.06);
    points.push(point);
  }
  return new THREE.CatmullRomCurve3(points, false, 'centripetal');
}

export function createStitches(curve, widthStart, widthEnd, material) {
  const group = new THREE.Group();
  const stitchCount = 30;
  const geometry = new THREE.CapsuleGeometry(.083, .86, 3, 7);
  const rows = [-1, 1];
  const instanced = new THREE.InstancedMesh(geometry, material, stitchCount * rows.length);
  const dummy = new THREE.Object3D();
  const yAxis = new THREE.Vector3(0, 1, 0);
  let index = 0;
  for (const row of rows) {
    for (let i = 0; i < stitchCount; i += 1) {
      const t = 0.025 + (i / (stitchCount - 1)) * 0.94;
      const frame = strapFrame(curve, t, widthStart, widthEnd);
      const halfWidth = frame.width / 2;
      const offset = row * (halfWidth - 1.03);
      dummy.position.copy(frame.point)
        .addScaledVector(frame.side, offset)
        .addScaledVector(frame.up, 1.13);
      const tangent = frame.tangent.clone().normalize();
      dummy.quaternion.setFromUnitVectors(yAxis, tangent);
      const twist = new THREE.Quaternion().setFromAxisAngle(tangent, row * 0.08);
      dummy.quaternion.premultiply(twist);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
      index += 1;
    }
  }
  instanced.instanceMatrix.needsUpdate = true;
  instanced.castShadow = false;
  instanced.receiveShadow = false;
  group.add(instanced);
  return group;
}

export function disposeObject(object) {
  object.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  });
}
