import * as THREE from "three";
import {
  createArmGeometry,
  createBentBarGeometry,
  createHullCapGeometry,
  createHullGeometry,
  createPropellerGeometry,
  createRoundedRectGeometry,
  createRoundedRectRingGeometry,
  createScrewHeadGeometry,
  createVentSlotGeometry,
  hullSectionLoop,
  mergePieces,
  TAU,
} from "./lib/geometry.js";
import { createMaterials } from "./lib/materials.js";
import { createTextTexture } from "./lib/textures.js";

const MOTOR_X = 15.8;
const MOTOR_Z = 15.8;
const MOTOR_Y = 0.62;
const HUB_Y = 3.18;
const PROP_SPAN = 10.2;

const CORNERS = [
  { sx: 1, sz: 1, front: false, side: "left" },
  { sx: -1, sz: 1, front: false, side: "right" },
  { sx: 1, sz: -1, front: true, side: "left" },
  { sx: -1, sz: -1, front: true, side: "right" },
];

const GROUP_COLORS = {
  propulsion: 0xff9a3c,
  power: 0xff9a3c,
  vision: 0x56c8ff,
  compute: 0x56c8ff,
  structure: 0xbfe3ff,
};

const HULL_SECTIONS = [
  { z: -11.05, a: 1.3, top: 0.95, bottom: 0.72 },
  { z: -10.55, a: 2.55, top: 1.55, bottom: 1.1 },
  { z: -9.6, a: 3.7, top: 2.1, bottom: 1.52 },
  { z: -8.3, a: 4.65, top: 2.52, bottom: 1.75 },
  { z: -6.4, a: 5.3, top: 2.88, bottom: 1.9 },
  { z: -4.0, a: 5.72, top: 3.1, bottom: 1.96 },
  { z: -1.6, a: 5.92, top: 3.18, bottom: 1.98 },
  { z: 1.42, a: 5.95, top: 3.14, bottom: 1.92 },
  { z: 1.55, a: 5.95, top: 3.06, bottom: 1.92 },
  { z: 3.2, a: 5.82, top: 2.9, bottom: 1.82 },
  { z: 5.2, a: 5.55, top: 2.55, bottom: 1.66 },
  { z: 7.1, a: 5.05, top: 2.2, bottom: 1.46 },
  { z: 8.6, a: 4.4, top: 1.88, bottom: 1.28 },
  { z: 9.6, a: 3.55, top: 1.55, bottom: 1.08 },
  { z: 9.95, a: 3.15, top: 1.38, bottom: 0.98 },
  { z: 10.3, a: 2.62, top: 1.18, bottom: 0.84 },
  { z: 10.55, a: 2.15, top: 1.0, bottom: 0.72 },
];

const HULL_EXPONENT = 2.6;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const clamp01 = (value) => THREE.MathUtils.clamp(value, 0, 1);

export async function createDrone({ renderer, onStage } = {}) {
  const materials = createMaterials(renderer);
  const root = new THREE.Group();
  root.name = "VX-9";

  const decor = (material) => {
    material.userData.noGlow = true;
    return material;
  };

  const addMesh = (parent, geometry, material, options = {}) => {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, noShadow = false } = options;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = !noShadow;
    mesh.receiveShadow = !noShadow;
    parent.add(mesh);
    return mesh;
  };

  const internal = (mesh) => {
    mesh.userData.noClip = true;
    return mesh;
  };

  const plate = (width, length, radius, thickness, bevel) => {
    const geometry = createRoundedRectGeometry(width, length, radius, thickness, bevel);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  };

  const strut = (parent, from, to, radius, material) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 12, 1),
      material,
    );
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const layers = [];
  const layerMeta = new Map();
  const pickMeshes = [];

  const layer = (id, offset, group, delay) => {
    const group3d = new THREE.Group();
    group3d.name = id;
    root.add(group3d);
    const meta = {
      id,
      group: group3d,
      groupName: group,
      explodeOffset: new THREE.Vector3(...offset),
      delay,
      glow: 0,
      glowColor: new THREE.Color(GROUP_COLORS[group]),
      glowEntries: [],
      explodeChildren: [],
    };
    layers.push(meta);
    layerMeta.set(id, meta);
    return group3d;
  };

  const collectGlow = (meta) => {
    const seen = new Set();
    meta.group.traverse((object) => {
      if (!object.isMesh) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of list) {
        if (!material || seen.has(material)) continue;
        seen.add(material);
        if (material.userData.noGlow) continue;
        if (!material.emissive) continue;
        const lit = material.emissive.r + material.emissive.g + material.emissive.b > 0.002;
        meta.glowEntries.push({
          material,
          baseEmissive: material.emissive.clone(),
          baseIntensity: lit ? material.emissiveIntensity || 0 : 0,
          dirty: false,
        });
      }
    });
  };

  const pick = (mesh, partId) => {
    mesh.userData.partId = partId;
    pickMeshes.push(mesh);
    return mesh;
  };

  const etchedLabel = (
    lines,
    { width = 448, height = 64, color = "#9aa8b2", opacity = 0.4, align = "center" } = {},
  ) =>
    new THREE.MeshBasicMaterial({
      map: createTextTexture({ lines, width, height, color, align }),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity,
    });

  const paintMarkMaterial = new THREE.MeshStandardMaterial({
    color: 0xc28a46,
    metalness: 0.2,
    roughness: 0.62,
    envMapIntensity: 0.4,
  });
  paintMarkMaterial.userData.noGlow = true;

  const addLiner = (
    parent,
    geometry,
    partId,
    { pivot = [0, 0, 0], scale = [0.99, 0.99, 0.99], position = [0, 0, 0], color = 0x151a1f } = {},
  ) => {
    const material = new THREE.MeshBasicMaterial({
      color,
      side: THREE.BackSide,
    });
    material.userData.noGlow = true;
    const linerGeometry = geometry.clone();
    linerGeometry.translate(-pivot[0], -pivot[1], -pivot[2]);
    linerGeometry.scale(...scale);
    linerGeometry.translate(pivot[0], pivot[1], pivot[2]);
    const mesh = new THREE.Mesh(linerGeometry, material);
    mesh.position.set(...position);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return pick(mesh, partId);
  };

  const sectionOf = (z) => HULL_SECTIONS.find((section) => Math.abs(section.z - z) < 1e-6);

  const hullSample = (z) => {
    let lower = HULL_SECTIONS[0];
    let upper = HULL_SECTIONS[HULL_SECTIONS.length - 1];
    for (let i = 0; i < HULL_SECTIONS.length - 1; i++) {
      if (z >= HULL_SECTIONS[i].z && z <= HULL_SECTIONS[i + 1].z) {
        lower = HULL_SECTIONS[i];
        upper = HULL_SECTIONS[i + 1];
        break;
      }
    }
    const span = upper.z - lower.z || 1;
    const t = clamp01((z - lower.z) / span);
    return {
      a: THREE.MathUtils.lerp(lower.a, upper.a, t),
      top: THREE.MathUtils.lerp(lower.top, upper.top, t),
      bottom: THREE.MathUtils.lerp(lower.bottom, upper.bottom, t),
    };
  };

  const topY = (z, x = 0) => {
    const sample = hullSample(z);
    const ratio = Math.min(0.995, Math.abs(x) / sample.a);
    return sample.top * Math.pow(1 - Math.pow(ratio, HULL_EXPONENT), 1 / HULL_EXPONENT);
  };

  const sectionsBetween = (from, to) =>
    HULL_SECTIONS.filter((section) => section.z >= from - 1e-6 && section.z <= to + 1e-6);

  // ---------------------------------------------------------------------------
  // Propellers

  const propsLayer = layer("propellers", [0, 22, 0], "propulsion", 0);
  const bladeMaterial = materials.carbonBlade.clone();
  const spinnerMaterial = materials.darkMagnesium.clone();
  const lockNutMaterial = materials.machinedTrim.clone();
  const propGeometry = createPropellerGeometry({
    span: PROP_SPAN,
    hubRadius: 0.5,
    hubHeight: 0.4,
    bladeChordRoot: 1.62,
    bladeChordTip: 0.98,
  });
  propGeometry.computeBoundingSphere();
  const hubCapGeometry = new THREE.CylinderGeometry(0.26, 0.44, 0.2, 28, 1);
  const propCapGrooveGeometry = new THREE.TorusGeometry(0.235, 0.012, 4, 20)
    .rotateX(Math.PI / 2)
    .translate(0, 0.412, 0);
  const lockNutGeometry = new THREE.CylinderGeometry(0.15, 0.21, 0.14, 6, 1);
  const clampGeometry = plate(0.86, 1.36, 0.26, 0.11, 0.04);
  const hubPlateGeometry = plate(1.18, 1.18, 0.44, 0.07, 0.02);
  const propAdapterGeometry = mergePieces([
    new THREE.CylinderGeometry(0.38, 0.48, 0.36, 26, 1),
    ...Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * TAU;
      return new THREE.BoxGeometry(0.055, 0.24, 0.1)
        .applyMatrix4(
          new THREE.Matrix4()
            .makeRotationY(-angle)
            .setPosition(Math.cos(angle) * 0.45, 0, Math.sin(angle) * 0.45),
        );
    }),
  ]);
  const propGripScrews = (() => {
    const pieces = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const head = createScrewHeadGeometry({ radius: 0.1, height: 0.05 });
        head.translate(sx * 0.82, 0.225, sz * 0.43);
        pieces.push(head);
      }
    }
    return mergePieces(pieces);
  })();
  const hubBoltGeometry = (() => {
    const pieces = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU + 0.5;
      const head = createScrewHeadGeometry({ radius: 0.07, height: 0.04 });
      head.translate(Math.cos(angle) * 0.42, 0.27, Math.sin(angle) * 0.42);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const propHingeAxleGeometry = (() => {
    const pieces = [];
    for (const sx of [-1, 1]) {
      const pin = new THREE.CylinderGeometry(0.052, 0.052, 0.5, 12, 1);
      pin.translate(sx * 1.16, 0.02, 0);
      pieces.push(pin);
    }
    return mergePieces(pieces);
  })();
  const propHingeCapGeometry = (() => {
    const pieces = [];
    for (const sx of [-1, 1]) {
      for (const y of [0.295, -0.255]) {
        const cap = new THREE.CylinderGeometry(0.098, 0.076, 0.065, 6, 1);
        cap.translate(sx * 1.16, y, 0);
        pieces.push(cap);
      }
    }
    return mergePieces(pieces);
  })();
  const propHingeClipGeometry = (() => {
    const pieces = [];
    for (const sx of [-1, 1]) {
      const clip = new THREE.TorusGeometry(0.07, 0.011, 5, 14);
      clip.rotateX(Math.PI / 2);
      clip.translate(sx * 1.16, 0.333, 0);
      pieces.push(clip);
    }
    return mergePieces(pieces);
  })();
  const propClampScrewGeometry = (() => {
    const pieces = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const head = createScrewHeadGeometry({ radius: 0.075, height: 0.05 });
        head.rotateX(-Math.PI / 2);
        head.translate(sx * 0.82, 0.218, sz * 0.52);
        pieces.push(head);
        const washer = new THREE.TorusGeometry(0.09, 0.012, 5, 16);
        washer.rotateX(Math.PI / 2);
        washer.translate(sx * 0.82, 0.219, sz * 0.52);
        pieces.push(washer);
      }
    }
    return mergePieces(pieces);
  })();
  const propBalanceGeometry = mergePieces([
    new THREE.BoxGeometry(0.16, 0.004, 0.042).translate(0.36, 0.247, 0.31),
    new THREE.BoxGeometry(0.1, 0.004, 0.036).translate(-0.5, 0.247, -0.34),
  ]);
  const propHubLabelMaterial = etchedLabel(
    [{ text: "VX-9  ·  CF", size: 52, spacing: 10 }],
    { width: 256, height: 48, opacity: 0.42 },
  );
  const propPitchLabelMaterial = etchedLabel(
    [{ text: "P 12.0°", size: 42, spacing: 6 }],
    { width: 256, height: 48, color: "#c2cfd8", opacity: 0.38 },
  );
  // Silk-screened blade stencil, placed on the actual airfoil surface at the
  // spanwise station where the section is flattest.
  const bladeMarkMaterial = etchedLabel(
    [{ text: "VX-9  ·  CF", size: 46, spacing: 9 }],
    { width: 256, height: 48, color: "#1e2429", opacity: 0.72 },
  );
  const bladeMarkPoint = (() => {
    const t = 0.32;
    const px = 0.5;
    const chordBase = THREE.MathUtils.lerp(1.62, 0.98, Math.pow(t, 0.72));
    const pitch = THREE.MathUtils.lerp(
      THREE.MathUtils.degToRad(30),
      THREE.MathUtils.degToRad(13),
      Math.pow(t, 0.8),
    );
    const x = PROP_SPAN * (0.035 + 0.965 * t);
    const zCenter = 1.15 * Math.pow(t, 1.6);
    const yCenter = 0.45 * Math.pow(t, 1.8) + 0.5 * t;
    const m = 0.035;
    const p = 0.4;
    const tr = 0.11;
    const thickness =
      5 *
      tr *
      (0.2969 * Math.sqrt(px) - 0.126 * px - 0.3516 * px * px + 0.2843 * px ** 3 - 0.1015 * px ** 4);
    const camber =
      px < p
        ? (m / (p * p)) * (2 * p * px - px * px)
        : (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * px - px * px);
    const localY = (camber + Math.max(0.0018, thickness)) * chordBase;
    const localZ = (px - 0.32) * chordBase;
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    return {
      x,
      y: yCenter + localY * cos - localZ * sin + 0.006,
      z: zCenter + localY * sin + localZ * cos,
      rx: pitch - Math.PI / 2,
    };
  })();
  const bladeMarkGeometry = new THREE.PlaneGeometry(0.62, 0.14);
  bladeMarkGeometry.rotateX(bladeMarkPoint.rx);
  const propPivots = [];

  for (const corner of CORNERS) {
    const pivot = new THREE.Group();
    pivot.position.set(MOTOR_X * corner.sx, HUB_Y, MOTOR_Z * corner.sz);
    // Start with distinct, readable blade angles even on the very first frame.
    pivot.rotation.y = corner.sx * corner.sz > 0 ? -0.34 : 0.84;
    propsLayer.add(pivot);
    const blades = pick(addMesh(pivot, propGeometry, bladeMaterial), "propellers");
    blades.castShadow = true;
    addMesh(pivot, propAdapterGeometry, spinnerMaterial, { y: -0.26 });
    addMesh(pivot, clampGeometry, spinnerMaterial, { x: 0.82, y: 0.16 });
    addMesh(pivot, clampGeometry, spinnerMaterial, { x: -0.82, y: 0.16 });
    addMesh(pivot, clampGeometry, spinnerMaterial, { x: 0.82, y: -0.13, rz: Math.PI });
    addMesh(pivot, clampGeometry, spinnerMaterial, { x: -0.82, y: -0.13, rz: Math.PI });
    addMesh(pivot, propGripScrews, lockNutMaterial, { y: 0.02, noShadow: true });
    addMesh(pivot, hubPlateGeometry, spinnerMaterial, { y: 0.21 });
    addMesh(pivot, hubBoltGeometry, lockNutMaterial, { noShadow: true });
    addMesh(pivot, hubCapGeometry, spinnerMaterial, { y: 0.31 });
    addMesh(pivot, propCapGrooveGeometry, lockNutMaterial, { noShadow: true });
    addMesh(pivot, new THREE.BoxGeometry(0.06, 0.006, 0.024), paintMarkMaterial, {
      x: 0.245,
      y: 0.414,
      noShadow: true,
    });
    addMesh(pivot, lockNutGeometry, lockNutMaterial, { y: 0.44 });
    addMesh(pivot, propHingeAxleGeometry, lockNutMaterial, { noShadow: true });
    addMesh(pivot, propHingeCapGeometry, spinnerMaterial, { noShadow: true });
    addMesh(pivot, propHingeClipGeometry, materials.gold, { noShadow: true });
    addMesh(pivot, propClampScrewGeometry, lockNutMaterial, { noShadow: true });
    addMesh(pivot, propBalanceGeometry, paintMarkMaterial, { noShadow: true });
    for (const sx of [-1, 1]) {
      addMesh(pivot, new THREE.PlaneGeometry(0.34, 0.085), propHubLabelMaterial, {
        x: sx * 0.82,
        y: 0.222,
        z: -0.34,
        rx: -Math.PI / 2,
        noShadow: true,
      });
      addMesh(pivot, new THREE.PlaneGeometry(0.3, 0.075), propPitchLabelMaterial, {
        x: sx * 0.82,
        y: 0.222,
        z: 0.3,
        rx: -Math.PI / 2,
        noShadow: true,
      });
    }
    for (const spin of [0, Math.PI]) {
      addMesh(pivot, bladeMarkGeometry, bladeMarkMaterial, {
        x: bladeMarkPoint.x * Math.cos(spin) + bladeMarkPoint.z * Math.sin(spin),
        y: bladeMarkPoint.y,
        z: -bladeMarkPoint.x * Math.sin(spin) + bladeMarkPoint.z * Math.cos(spin),
        ry: spin,
        noShadow: true,
      });
    }
    propPivots.push({
      pivot,
      dir: corner.sx * corner.sz > 0 ? 1 : -1,
    });
  }

  // ---------------------------------------------------------------------------
  // Motors

  const motorsLayer = layer("motors", [0, 14.5, 0], "propulsion", 0.05);
  const bellMaterial = materials.motorBell.clone();
  const statorMaterial = materials.motorStator.clone();
  const copperMaterial = materials.copperCoil.clone();
  const motorBaseGeometry = mergePieces([
    new THREE.CylinderGeometry(2.28, 2.42, 0.22, 24, 1).translate(0, 0.11, 0),
    new THREE.CylinderGeometry(1.52, 1.7, 0.42, 20, 1).translate(0, 0.4, 0),
    new THREE.CylinderGeometry(1.84, 1.9, 0.06, 22, 1).translate(0, 0.6, 0),
  ]);
  const bellGeometry = (() => {
    const profile = [
      [2.02, 0.0],
      [2.34, 0.04],
      [2.42, 0.12],
      [2.42, 1.14],
      [2.37, 1.28],
      [2.22, 1.4],
      [1.9, 1.46],
      [1.5, 1.48],
      [1.45, 1.54],
      [1.36, 1.62],
      [1.02, 1.67],
      [0.64, 1.68],
      [0.58, 1.76],
      [0.54, 1.84],
      [0, 1.86],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(profile, 28);
  })();
  const bellRingGeometry = (() => {
    const ring = new THREE.TorusGeometry(2.41, 0.024, 6, 28);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, 1.17, 0);
    return ring;
  })();
  const bellBaseRingGeometry = (() => {
    const ring = new THREE.TorusGeometry(2.415, 0.02, 6, 28);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, 0.5, 0);
    return ring;
  })();
  const bellTopRingGeometry = (() => {
    const ring = new THREE.TorusGeometry(1.5, 0.026, 6, 22);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, 1.49, 0);
    return ring;
  })();
  // Fine turned grooves in the spun bell shoulder.
  const bellFaceGroovesGeometry = (() => {
    const pieces = [];
    for (const [radius, y, tube] of [
      [2.08, 1.427, 0.008],
      [1.82, 1.458, 0.0065],
    ]) {
      const groove = new THREE.TorusGeometry(radius, tube, 4, 36);
      groove.rotateX(Math.PI / 2);
      groove.translate(0, y, 0);
      pieces.push(groove);
    }
    return mergePieces(pieces);
  })();
  const ventRingGeometry = (() => {
    const pieces = [];
    for (let i = 0; i < 16; i++) {
      const angle = ((i + 0.5) / 16) * TAU;
      const geometry = new THREE.BoxGeometry(0.1, 0.56, 0.06);
      const matrix = new THREE.Matrix4()
        .makeRotationY(-angle)
        .setPosition(Math.cos(angle) * 2.405, 0.86, Math.sin(angle) * 2.405);
      geometry.applyMatrix4(matrix);
      pieces.push(geometry);
    }
    return mergePieces(pieces);
  })();
  const knurlGeometry = (() => {
    const pieces = [];
    for (let i = 0; i < 72; i++) {
      const angle = (i / 72) * TAU;
      const geometry = new THREE.BoxGeometry(0.028, 0.2, 0.045);
      const matrix = new THREE.Matrix4()
        .makeRotationY(-angle)
        .setPosition(Math.cos(angle) * 2.435, 0.28, Math.sin(angle) * 2.435);
      geometry.applyMatrix4(matrix);
      pieces.push(geometry);
    }
    return mergePieces(pieces);
  })();
  const copperRingGeometry = (() => {
    const ring = new THREE.TorusGeometry(1.64, 0.16, 8, 24);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, 0.52, 0);
    return ring;
  })();
  const shaftGeometry = new THREE.CylinderGeometry(0.2, 0.26, 0.72, 10, 1);
  const motorScrewGeometry = (() => {
    const pieces = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU + 0.28;
      const head = createScrewHeadGeometry({ radius: 0.14, height: 0.055 });
      head.translate(Math.cos(angle) * 2.14, 0.2, Math.sin(angle) * 2.14);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const motorTopFlangeGeometry = (() => {
    const ringShape = new THREE.Shape().absarc(0, 0, 1.31, 0, TAU, false);
    ringShape.holes.push(new THREE.Path().absarc(0, 0, 0.62, 0, TAU, true));
    const annulus = new THREE.ExtrudeGeometry(ringShape, {
      depth: 0.07,
      bevelEnabled: false,
      curveSegments: 24,
    });
    annulus.rotateX(-Math.PI / 2);
    annulus.translate(0, 1.63, 0);
    return annulus;
  })();
  const motorTopRimGeometry = (() => {
    const rim = new THREE.TorusGeometry(1.305, 0.018, 6, 24);
    rim.rotateX(Math.PI / 2);
    rim.translate(0, 1.7, 0);
    return rim;
  })();
  const motorTopPockets = (() => {
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + 0.18;
      const pocket = new THREE.BoxGeometry(0.38, 0.014, 0.075);
      pocket.applyMatrix4(
        new THREE.Matrix4()
          .makeRotationY(-angle)
          .setPosition(Math.cos(angle) * 0.91, 1.704, Math.sin(angle) * 0.91),
      );
      pieces.push(pocket);
    }
    return mergePieces(pieces);
  })();
  const bellTopScrews = (() => {
    const pieces = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU + 0.3;
      const head = createScrewHeadGeometry({ radius: 0.062, height: 0.038 });
      head.rotateX(-Math.PI / 2);
      head.translate(Math.cos(angle) * 1.14, 1.698, Math.sin(angle) * 1.14);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const motorBossScrews = (() => {
    const pieces = [];
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * TAU + 0.6;
      const head = createScrewHeadGeometry({ radius: 0.045, height: 0.028 });
      head.rotateX(-Math.PI / 2);
      head.translate(Math.cos(angle) * 0.31, 1.852, Math.sin(angle) * 0.31);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const motorBossRingGeometry = (() => {
    const ring = new THREE.TorusGeometry(0.43, 0.012, 4, 22);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, 1.858, 0);
    return ring;
  })();
  const motorTopHoles = (() => {
    const pieces = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TAU + 0.07;
      pieces.push(
        new THREE.CylinderGeometry(0.024, 0.024, 0.006, 8, 1).translate(
          Math.cos(angle) * 0.68,
          1.703,
          Math.sin(angle) * 0.68,
        ),
      );
    }
    return mergePieces(pieces);
  })();
  const motorIndexMark = (() => {
    const angle = 0.62;
    const mark = new THREE.BoxGeometry(0.085, 0.006, 0.018);
    mark.applyMatrix4(
      new THREE.Matrix4()
        .makeRotationY(-angle)
        .setPosition(Math.cos(angle) * 1.245, 1.702, Math.sin(angle) * 1.245),
    );
    return mark;
  })();
  // Turned timing scale on the bell shoulder.
  const motorTimingTicks = (() => {
    const pieces = [];
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * TAU;
      const major = i % 6 === 0;
      const tick = new THREE.BoxGeometry(major ? 0.05 : 0.032, 0.005, major ? 0.014 : 0.009);
      tick.applyMatrix4(
        new THREE.Matrix4()
          .makeRotationY(-angle)
          .setPosition(Math.cos(angle) * 2.14, 1.427, Math.sin(angle) * 2.14),
      );
      pieces.push(tick);
    }
    return mergePieces(pieces);
  })();
  const motorTimingIndex = (() => {
    const angle = 0.62;
    const mark = new THREE.BoxGeometry(0.056, 0.006, 0.016);
    mark.applyMatrix4(
      new THREE.Matrix4()
        .makeRotationY(-angle)
        .setPosition(Math.cos(angle) * 2.14, 1.43, Math.sin(angle) * 2.14),
    );
    return mark;
  })();
  const motorVentMaterial = decor(materials.holeShadow.clone());
  const motorSilverMaterial = materials.magnesium.clone();
  const motorTrimMaterial = materials.machinedTrim.clone();
  const motorKnurlMaterial = materials.darkMagnesium.clone();
  motorKnurlMaterial.roughness = 0.5;
  const motorHarnessMaterial = decor(materials.rubberSkid.clone());

  // Three phase leads break out of the stator base through sealed grommets,
  // sweep over the mount flange and terminate in gold bullet connectors.
  const phaseHarness = (() => {
    const cables = [];
    const grommets = [];
    const clamps = [];
    const tips = [];
    const boots = [];
    const bootsCollars = [];
    for (let i = 0; i < 3; i++) {
      const angle = 0.4 + (i / 3) * TAU;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(c * 1.64, 0.38, s * 1.64),
        new THREE.Vector3(c * 2.08, 0.33, s * 2.08),
        new THREE.Vector3(c * 2.4, 0.21, s * 2.4),
        new THREE.Vector3(c * 2.56, 0.03, s * 2.56),
        new THREE.Vector3(c * 2.4, -0.16, s * 2.4),
      ]);
      cables.push(new THREE.TubeGeometry(curve, 26, 0.06, 8, false));
      const grommet = new THREE.CylinderGeometry(0.12, 0.15, 0.22, 12, 1);
      grommet.rotateZ(Math.PI / 2);
      grommet.rotateY(-angle);
      grommet.translate(c * 1.7, 0.38, s * 1.7);
      grommets.push(grommet);
      const clamp = new THREE.TorusGeometry(0.1, 0.03, 6, 16).rotateX(Math.PI / 2);
      clamp.translate(c * 2.45, 0.17, s * 2.45);
      clamps.push(clamp);
      const tip = new THREE.CylinderGeometry(0.075, 0.075, 0.18, 12, 1);
      tip.translate(c * 2.52, 0.01, s * 2.52);
      tips.push(tip);
      const boot = new THREE.CylinderGeometry(0.11, 0.135, 0.24, 12, 1);
      boot.translate(c * 2.52, -0.12, s * 2.52);
      boots.push(boot);
      const bootCollar = new THREE.TorusGeometry(0.105, 0.022, 6, 14).rotateX(Math.PI / 2);
      bootCollar.translate(c * 2.52, 0.015, s * 2.52);
      bootsCollars.push(bootCollar);
    }
    return {
      cables: mergePieces(cables),
      grommets: mergePieces(grommets),
      clamps: mergePieces(clamps),
      tips: mergePieces(tips),
      boots: mergePieces(boots),
      bootCollars: mergePieces(bootsCollars),
    };
  })();

  // Copper strands sit just proud of each vent slot so the bell reads as a
  // real outrunner: dark louvre, warm winding underneath.
  const motorCopperWindowGeometry = (() => {
    const pieces = [];
    for (let i = 0; i < 16; i++) {
      const angle = ((i + 0.5) / 16) * TAU;
      const strand = new THREE.BoxGeometry(0.056, 0.38, 0.014);
      const matrix = new THREE.Matrix4()
        .makeRotationY(-angle)
        .setPosition(Math.cos(angle) * 2.434, 0.86, Math.sin(angle) * 2.434);
      strand.applyMatrix4(matrix);
      pieces.push(strand);
    }
    return mergePieces(pieces);
  })();
  const motorFlangeScrews = (() => {
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + 0.1;
      const head = createScrewHeadGeometry({ radius: 0.085, height: 0.035 });
      head.translate(Math.cos(angle) * 2.3, 0.225, Math.sin(angle) * 2.3);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const motorTorqueMarks = (() => {
    const pieces = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU + 0.3;
      const arc = new THREE.TorusGeometry(0.108, 0.01, 4, 12, 0.8);
      arc.rotateZ(angle + 0.35);
      arc.rotateX(Math.PI / 2);
      arc.translate(Math.cos(angle) * 1.14, 1.706, Math.sin(angle) * 1.14);
      pieces.push(arc);
    }
    return mergePieces(pieces);
  })();
  const motorPhaseIdGeometries = Array.from({ length: 3 }, (_, i) => {
    const angle = 0.4 + (i / 3) * TAU;
    const ring = new THREE.TorusGeometry(0.118, 0.019, 6, 16);
    ring.rotateX(Math.PI / 2);
    ring.translate(Math.cos(angle) * 2.52, -0.205, Math.sin(angle) * 2.52);
    return ring;
  });
  const motorPhaseIdMaterials = [0xd39a54, 0x86a6b6, 0xdadfe2].map((color) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.25,
      roughness: 0.55,
      envMapIntensity: 0.5,
    });
    material.userData.noGlow = true;
    return material;
  });
  const motorSerialMaterial = etchedLabel(
    [
      { text: "VX-9  ·  830KV", size: 50, spacing: 8 },
      { text: "SN 0942  ·  6S  ·  24V", size: 28, spacing: 5 },
    ],
    { width: 384, height: 75, color: "#c6cfd5", opacity: 0.48 },
  );

  for (const corner of CORNERS) {
    const motorGroup = new THREE.Group();
    motorGroup.position.set(MOTOR_X * corner.sx, MOTOR_Y, MOTOR_Z * corner.sz);
    motorGroup.scale.set(0.87, 0.94, 0.87);
    motorsLayer.add(motorGroup);
    pick(addMesh(motorGroup, motorBaseGeometry, statorMaterial), "motors");
    addMesh(motorGroup, motorScrewGeometry, motorSilverMaterial);
    addMesh(motorGroup, motorFlangeScrews, motorSilverMaterial);
    addMesh(motorGroup, copperRingGeometry, copperMaterial);
    const bell = pick(addMesh(motorGroup, bellGeometry, bellMaterial, { y: 0.5 }), "motors");
    bell.castShadow = true;
    addLiner(motorGroup, bellGeometry, "motors", {
      position: [0, 0.5, 0],
      scale: [0.94, 0.96, 0.94],
      color: 0x14181d,
    });
    addMesh(motorGroup, bellRingGeometry, motorTrimMaterial, { y: 0.5 });
    addMesh(motorGroup, bellBaseRingGeometry, motorTrimMaterial, { y: 0.5 });
    addMesh(motorGroup, bellTopRingGeometry, motorTrimMaterial, { y: 0.5 });
    addMesh(motorGroup, bellFaceGroovesGeometry, motorTrimMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorTimingTicks, motorTrimMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorTimingIndex, paintMarkMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorTopFlangeGeometry, motorSilverMaterial, { y: 0.5 });
    addMesh(motorGroup, motorTopRimGeometry, motorTrimMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorTopPockets, motorVentMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorTopHoles, motorVentMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorIndexMark, paintMarkMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorBossRingGeometry, motorKnurlMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorBossScrews, motorSilverMaterial, { y: 0.5 });
    addMesh(motorGroup, ventRingGeometry, motorVentMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, motorCopperWindowGeometry, copperMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, knurlGeometry, motorKnurlMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, bellTopScrews, motorSilverMaterial, { y: 0.5 });
    addMesh(motorGroup, motorTorqueMarks, paintMarkMaterial, { y: 0.5, noShadow: true });
    addMesh(motorGroup, phaseHarness.cables, motorHarnessMaterial);
    addMesh(motorGroup, phaseHarness.boots, motorHarnessMaterial);
    addMesh(motorGroup, phaseHarness.bootCollars, motorTrimMaterial, { noShadow: true });
    addMesh(motorGroup, phaseHarness.grommets, motorSilverMaterial);
    addMesh(motorGroup, phaseHarness.clamps, motorTrimMaterial, { noShadow: true });
    addMesh(motorGroup, phaseHarness.tips, materials.gold, { noShadow: true });
    for (let i = 0; i < 3; i++) {
      addMesh(motorGroup, motorPhaseIdGeometries[i], motorPhaseIdMaterials[i], {
        noShadow: true,
      });
    }
    const outward = new THREE.Vector3(MOTOR_X * corner.sx, 0, MOTOR_Z * corner.sz).normalize();
    addMesh(motorGroup, new THREE.PlaneGeometry(0.94, 0.17), motorSerialMaterial, {
      x: outward.x * 2.45,
      y: 1.255,
      z: outward.z * 2.45,
      ry: Math.atan2(outward.x, outward.z),
      noShadow: true,
    });
    addMesh(motorGroup, shaftGeometry, spinnerMaterial, { y: 2.9 });
  }

  await onStage?.(.46);

  // ---------------------------------------------------------------------------
  // Frame and arms

  const frameLayer = layer("frame", [0, 0.8, 0], "structure", 0.3);
  const magnesiumMaterial = materials.magnesium.clone();
  const pedestalMaterial = materials.darkMagnesium.clone();
  const armMaterial = materials.armComposite;
  const hingeMaterial = materials.darkMagnesium.clone();
  const armDetailMaterial = decor(materials.gasket.clone());
  const armCableMaterial = decor(materials.rubberSkid.clone());
  const armClampMaterial = materials.machinedTrim.clone();
  const armBoltMaterial = materials.magnesium.clone();
  const armLedFront = decor(materials.ledCyan.clone());
  armLedFront.emissiveIntensity = 0.7;
  const armLedRear = decor(materials.ledAmber.clone());
  const armHatchLabelMaterial = etchedLabel(
    [
      { text: "SERVICE ACCESS", size: 54, spacing: 7 },
      { text: "QD  ·  ARM 02  ·  TORQUE 2.4 N·m", size: 26, spacing: 4, opacity: 0.72 },
    ],
    { width: 384, height: 83, color: "#b9c6ce", opacity: 0.52 },
  );
  const escBayLabelMaterial = etchedLabel(
    [
      { text: "ESC BAY  ·  ARM 02", size: 50, spacing: 6 },
      { text: "24 V  ·  40 A  ·  QD", size: 26, spacing: 4, opacity: 0.72 },
    ],
    { width: 384, height: 80, color: "#b9c6ce", opacity: 0.5 },
  );
  armLedRear.emissiveIntensity = 0.55;
  const armGlowFront = decor(materials.glowAdditive.clone());
  armGlowFront.color = new THREE.Color(0x86d8ff);
  const armGlowRear = decor(materials.glowAdditive.clone());
  armGlowRear.color = new THREE.Color(0xffb066);
  const armGlowMeshes = [];

  const chassis = pick(
    addMesh(frameLayer, plate(7.6, 14.0, 1.4, 0.34, 0.06), magnesiumMaterial, {
      y: -0.32,
      z: -0.5,
    }),
    "frame",
  );
  chassis.castShadow = true;

  const pedestalGeometry = mergePieces([
    new THREE.CylinderGeometry(1.42, 1.92, 1.08, 32, 1).translate(0, 0.04, 0),
    new THREE.CylinderGeometry(2.08, 2.12, 0.16, 36, 1).translate(0, 0.56, 0),
  ]);
  const pedestalScrewGeometry = (() => {
    const pieces = [];
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * TAU + 0.9;
      const head = createScrewHeadGeometry({ radius: 0.14, height: 0.06 });
      head.rotateX(-Math.PI / 2);
      head.translate(Math.cos(angle) * 1.82, 0.65, Math.sin(angle) * 1.82);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const chassisTabGeometry = createRoundedRectGeometry(2.2, 2.4, 0.6, 0.34, 0.05);

  const ledGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.06, 18, 1);
  const glowRingGeometry = (() => {
    const ring = new THREE.TorusGeometry(0.28, 0.035, 8, 30);
    ring.rotateX(Math.PI / 2);
    return ring;
  })();
  const hingeCoverGeometry = (() => {
    const geometry = new THREE.CapsuleGeometry(0.62, 1.6, 6, 18);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  })();
  const hingeAxleGeometry = (() => {
    const geometry = new THREE.CylinderGeometry(0.22, 0.22, 2.15, 20, 1);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  })();
  const hingeCapGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 20, 1).rotateX(Math.PI / 2);
  const hingeBolts = (() => {
    const pieces = [];
    for (const z of [-0.38, 0.38]) {
      const head = createScrewHeadGeometry({ radius: 0.11, height: 0.05 });
      head.rotateX(-Math.PI / 2);
      head.translate(0, 0.6, z);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  const pedestalTrimGeometry = (() => {
    const ring = new THREE.TorusGeometry(2.1, 0.032, 6, 28);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, 0.645, 0);
    return ring;
  })();
  const conduitClampGeometry = (() => {
    const geometry = new THREE.CylinderGeometry(0.115, 0.115, 0.16, 14, 1, true);
    geometry.rotateZ(Math.PI / 2);
    return geometry;
  })();

  for (const corner of CORNERS) {
    addMesh(frameLayer, pedestalGeometry, pedestalMaterial, {
      x: MOTOR_X * corner.sx,
      y: 0,
      z: MOTOR_Z * corner.sz,
    });
    addMesh(frameLayer, pedestalTrimGeometry, armClampMaterial, {
      x: MOTOR_X * corner.sx,
      y: 0,
      z: MOTOR_Z * corner.sz,
    });
    addMesh(frameLayer, pedestalScrewGeometry, materials.magnesium, {
      x: MOTOR_X * corner.sx,
      z: MOTOR_Z * corner.sz,
    });

    const rootPoint = new THREE.Vector3(4.05 * corner.sx, -0.35, 4.45 * corner.sz);
    const endPoint = new THREE.Vector3(MOTOR_X * corner.sx, -0.35, MOTOR_Z * corner.sz);
    const dx = endPoint.x - rootPoint.x;
    const dz = endPoint.z - rootPoint.z;
    const length = Math.hypot(dx, dz);

    const armGroup = new THREE.Group();
    armGroup.position.set(
      (rootPoint.x + endPoint.x) * 0.5,
      -0.35,
      (rootPoint.z + endPoint.z) * 0.5,
    );
    armGroup.rotation.y = Math.atan2(-dz, dx);
    frameLayer.add(armGroup);

    const tab = addMesh(armGroup, chassisTabGeometry, hingeMaterial, {
      x: -length * 0.5 + 0.55,
      y: 0.02,
      ry: Math.PI / 2,
    });
    tab.rotation.x = 0;
    tab.castShadow = true;

    const beam = addMesh(
      armGroup,
      createArmGeometry({
        length,
        rootWidth: 2.8,
        rootHeight: 1.02,
        tipWidth: 1.3,
        tipHeight: 0.56,
        bend: 0.5,
        stations: 22,
        sides: 20,
      }),
      armMaterial,
    );
    pick(beam, "frame");
    beam.castShadow = true;

    addMesh(armGroup, hingeCoverGeometry, hingeMaterial, {
      x: -length * 0.5 + 0.35,
      y: 0.04,
    });
    addMesh(armGroup, hingeAxleGeometry, materials.magnesium, {
      x: -length * 0.5 + 0.35,
      y: 0.04,
    });
    addMesh(
      armGroup,
      new THREE.CylinderGeometry(0.665, 0.665, 0.22, 26, 1).rotateX(Math.PI / 2),
      armClampMaterial,
      { x: -length * 0.5 + 0.35, y: 0.04 },
    );
    for (const z of [-0.12, 0.12]) {
      addMesh(
        armGroup,
        new THREE.TorusGeometry(0.64, 0.02, 4, 16),
        armBoltMaterial,
        { x: -length * 0.5 + 0.35, y: 0.04, z, noShadow: true },
      );
    }
    for (const z of [-0.055, 0.055]) {
      addMesh(
        armGroup,
        createScrewHeadGeometry({ radius: 0.052, height: 0.03 }),
        armBoltMaterial,
        { x: -length * 0.5 + 0.35, y: 0.712, z, noShadow: true },
      );
    }
    addMesh(armGroup, hingeCapGeometry, hingeMaterial, {
      x: -length * 0.5 + 0.35,
      y: 0.04,
      z: 1.06,
    });
    addMesh(armGroup, hingeCapGeometry, hingeMaterial, {
      x: -length * 0.5 + 0.35,
      y: 0.04,
      z: -1.06,
    });
    addMesh(armGroup, hingeBolts, armBoltMaterial, {
      x: -length * 0.5 + 0.35,
    });

    // Folding-joint clevis: two machined cheeks clamp the barrel, with a
    // through-pin and accessible hex ends.
    const cheekX = -length * 0.5 + 0.35;
    const cheekBolts = [];
    for (const sz of [-1, 1]) {
      addMesh(
        armGroup,
        createRoundedRectGeometry(1.62, 1.3, 0.3, 0.13, 0.035),
        armClampMaterial,
        {
          x: cheekX,
          y: 0.04,
          z: sz * 0.7,
        },
      );
      for (const bx of [-0.46, 0.46]) {
        for (const by of [-0.34, 0.34]) {
          const head = createScrewHeadGeometry({ radius: 0.1, height: 0.045 });
          if (sz < 0) head.rotateY(Math.PI);
          head.translate(cheekX + bx, 0.04 + by, sz * 0.78);
          cheekBolts.push(head);
        }
      }
    }
    addMesh(armGroup, mergePieces(cheekBolts), armBoltMaterial, { noShadow: true });
    const pinEnds = [];
    const pinSockets = [];
    for (const sz of [-1, 1]) {
      const hex = new THREE.CylinderGeometry(0.26, 0.26, 0.14, 6, 1).rotateX(Math.PI / 2);
      hex.translate(cheekX, 0.04, sz * 1.16);
      pinEnds.push(hex);
      const socket = new THREE.CylinderGeometry(0.09, 0.09, 0.04, 6, 1).rotateX(Math.PI / 2);
      socket.translate(cheekX, 0.04, sz * 1.235);
      pinSockets.push(socket);
    }
    addMesh(armGroup, mergePieces(pinEnds), armBoltMaterial);
    addMesh(armGroup, mergePieces(pinSockets), armDetailMaterial, { noShadow: true });

    const armEased = (t) => t * t * (3 - 2 * t);
    const armHalfHeight = (t) => THREE.MathUtils.lerp(1.02, 0.56, armEased(t)) * 0.5;
    const armHalfWidth = (t) => THREE.MathUtils.lerp(2.8, 1.3, armEased(t)) * 0.5;
    const armAt = (t) =>
      new THREE.Vector3(-length * 0.5 + length * t, 0, 0.5 * Math.sin(Math.PI * t));

    // Dark split line moulded down the arm crown. It runs under the motor-side
    // collar, so it is drawn as two segments that terminate at the collar
    // faces instead of passing through the clamp.
    for (const [t0, t1] of [
      [0.06, 0.817],
      [0.834, 0.94],
    ]) {
      const spinePoints = [];
      for (let i = 0; i <= 16; i++) {
        const t = THREE.MathUtils.lerp(t0, t1, i / 16);
        const p = armAt(t);
        p.y = armHalfHeight(t) + 0.006;
        spinePoints.push(p);
      }
      addMesh(
        armGroup,
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePoints), 32, 0.028, 6, false),
        armDetailMaterial,
        { noShadow: true },
      );
    }

    // Circular access covers on the arm crown.
    for (const [t, r] of [
      [0.56, 0.3],
      [0.74, 0.22],
    ]) {
      const p = armAt(t);
      const y = armHalfHeight(t) + 0.018;
      addMesh(armGroup, new THREE.CylinderGeometry(r, r * 1.04, 0.05, 24, 1), pedestalMaterial, {
        x: p.x,
        y,
        z: p.z,
      });
      addMesh(
        armGroup,
        new THREE.TorusGeometry(r, 0.022, 6, 24).rotateX(Math.PI / 2),
        armClampMaterial,
        { x: p.x, y: y + 0.026, z: p.z },
      );
      addMesh(armGroup, new THREE.CylinderGeometry(0.07, 0.07, 0.04, 6, 1), armBoltMaterial, {
        x: p.x,
        y: y + 0.045,
        z: p.z,
      });
    }

    // Wide quick-access hatch on the crown: a graphite panel sunk into a
    // machined frame, six captive fasteners and a torque placard.
    const hatchT = 0.39;
    const hatchPoint = armAt(hatchT);
    const hatchY = armHalfHeight(hatchT) + 0.03;
    addMesh(
      armGroup,
      createRoundedRectGeometry(1.08, 0.56, 0.13, 0.06, 0.016).rotateX(-Math.PI / 2),
      armClampMaterial,
      { x: hatchPoint.x, y: hatchY, z: hatchPoint.z },
    );
    addMesh(
      armGroup,
      createRoundedRectRingGeometry(1.04, 0.52, 0.12, 0.055, 0.018, 0.006),
      armBoltMaterial,
      {
        x: hatchPoint.x,
        y: hatchY + 0.036,
        z: hatchPoint.z,
        rx: -Math.PI / 2,
        noShadow: true,
      },
    );
    const hatchScrews = [];
    for (const [sx, sz] of [
      [-0.43, -0.2],
      [0, -0.2],
      [0.43, -0.2],
      [-0.43, 0.2],
      [0, 0.2],
      [0.43, 0.2],
    ]) {
      const head = createScrewHeadGeometry({ radius: 0.05, height: 0.03 });
      head.rotateX(-Math.PI / 2);
      head.translate(hatchPoint.x + sx, hatchY + 0.038, hatchPoint.z + sz);
      hatchScrews.push(head);
      const washer = new THREE.TorusGeometry(0.06, 0.009, 4, 16).rotateX(Math.PI / 2);
      washer.translate(hatchPoint.x + sx, hatchY + 0.031, hatchPoint.z + sz);
      hatchScrews.push(washer);
    }
    addMesh(armGroup, mergePieces(hatchScrews), armBoltMaterial, { noShadow: true });
    addMesh(armGroup, new THREE.PlaneGeometry(0.74, 0.16), armHatchLabelMaterial, {
      x: hatchPoint.x,
      y: hatchY + 0.034,
      z: hatchPoint.z,
      rx: -Math.PI / 2,
      noShadow: true,
    });
    addMesh(armGroup, new THREE.BoxGeometry(0.025, 0.008, 0.09), paintMarkMaterial, {
      x: hatchPoint.x + 0.48,
      y: hatchY + 0.046,
      z: hatchPoint.z - 0.03,
      noShadow: true,
    });

    // Captive fasteners marching along the split line between the access
    // features keep the long crown seam visually loaded.
    const seamFasteners = [];
    for (const t of [0.115, 0.19, 0.265, 0.49, 0.635, 0.805, 0.885]) {
      const p = armAt(t);
      const head = createScrewHeadGeometry({ radius: 0.046, height: 0.026 });
      head.rotateX(-Math.PI / 2);
      head.translate(p.x, armHalfHeight(t) + 0.014, p.z);
      seamFasteners.push(head);
      const washer = new THREE.TorusGeometry(0.056, 0.008, 4, 14).rotateX(Math.PI / 2);
      washer.translate(p.x, armHalfHeight(t) + 0.008, p.z);
      seamFasteners.push(washer);
    }
    addMesh(armGroup, mergePieces(seamFasteners), armBoltMaterial, { noShadow: true });

    // Motor-side forged collar with a ring of axial cap screws. It clamps the
    // composite beam into the motor pedestal and gives the junction a hard,
    // machined break instead of a moulded fade-out.
    const collarT = 0.825;
    const collarPoint = armAt(collarT);
    const collarEase = armEased(collarT);
    const collarHW = THREE.MathUtils.lerp(2.8, 1.3, collarEase) * 0.5;
    const collarHH = THREE.MathUtils.lerp(1.02, 0.56, collarEase) * 0.5;
    const collarLoop = (rx, ry) => {
      const points = [];
      for (let i = 0; i <= 48; i++) {
        const angle = (i / 48) * TAU;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        points.push([
          rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.7),
          ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / 2.7),
        ]);
      }
      return points;
    };
    const collarShape = new THREE.Shape(
      collarLoop(collarHW + 0.058, collarHH + 0.058).map(([x, y]) => new THREE.Vector2(x, y)),
    );
    const collarHole = new THREE.Path();
    collarLoop(collarHW + 0.002, collarHH + 0.002)
      .reverse()
      .forEach(([x, y], index) => {
        if (index === 0) collarHole.moveTo(x, y);
        else collarHole.lineTo(x, y);
      });
    collarShape.holes.push(collarHole);
    const collarGeometry = new THREE.ExtrudeGeometry(collarShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 20,
    });
    collarGeometry.rotateY(Math.PI / 2);
    collarGeometry.translate(collarPoint.x - 0.1, 0, collarPoint.z);
    addMesh(armGroup, collarGeometry, armClampMaterial);
    const collarBolts = [];
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) / 8) * TAU;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const head = createScrewHeadGeometry({ radius: 0.024, height: 0.02 });
      head.rotateY(Math.PI / 2);
      head.translate(
        collarPoint.x + 0.112,
        (collarHH + 0.03) * Math.sign(s) * Math.pow(Math.abs(s), 2 / 2.7),
        collarPoint.z + (collarHW + 0.03) * Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.7),
      );
      collarBolts.push(head);
    }
    addMesh(armGroup, mergePieces(collarBolts), armBoltMaterial, { noShadow: true });
    addMesh(armGroup, new THREE.BoxGeometry(0.055, 0.006, 0.11), paintMarkMaterial, {
      x: collarPoint.x,
      y: collarHH + 0.068,
      z: collarPoint.z,
      noShadow: true,
    });

    // Underside ESC service bay, offset inboard of the harness conduit so the
    // two systems stay readable as separate runs.
    const escT = 0.335;
    const escPoint = armAt(escT);
    const escY = -armHalfHeight(escT);
    const escZ = escPoint.z - 0.14;
    addMesh(
      armGroup,
      createRoundedRectGeometry(1.02, 0.56, 0.13, 0.05, 0.012).rotateX(-Math.PI / 2),
      armClampMaterial,
      { x: escPoint.x, y: escY - 0.006, z: escZ },
    );
    addMesh(
      armGroup,
      createRoundedRectRingGeometry(0.99, 0.53, 0.12, 0.05, 0.016, 0.005),
      armBoltMaterial,
      { x: escPoint.x, y: escY - 0.032, z: escZ, rx: Math.PI / 2, noShadow: true },
    );
    const escScrews = [];
    for (const [sx, sz] of [
      [-0.38, -0.18],
      [0.38, -0.18],
      [-0.38, 0.18],
      [0.38, 0.18],
    ]) {
      const head = createScrewHeadGeometry({ radius: 0.048, height: 0.028 });
      head.rotateX(Math.PI / 2);
      head.translate(escPoint.x + sx, escY - 0.032, escZ + sz);
      escScrews.push(head);
      const washer = new THREE.TorusGeometry(0.057, 0.008, 4, 14).rotateX(Math.PI / 2);
      washer.translate(escPoint.x + sx, escY - 0.032, escZ + sz);
      escScrews.push(washer);
    }
    addMesh(armGroup, mergePieces(escScrews), armBoltMaterial, { noShadow: true });
    addMesh(armGroup, new THREE.PlaneGeometry(0.66, 0.14), escBayLabelMaterial, {
      x: escPoint.x,
      y: escY - 0.032,
      z: escZ,
      rx: Math.PI / 2,
      noShadow: true,
    });
    addMesh(armGroup, new THREE.BoxGeometry(0.022, 0.006, 0.075), paintMarkMaterial, {
      x: escPoint.x + 0.43,
      y: escY - 0.034,
      z: escZ,
      noShadow: true,
    });

    // Under-arm harness conduit with three machined clamps. It terminates in
    // a junction box short of the motor, where the run continues internally.
    const conduitPoints = [];
    for (let i = 0; i <= 24; i++) {
      const t = 0.12 + (i / 24) * 0.675;
      const p = armAt(t);
      p.y = -armHalfHeight(t) - 0.075;
      p.z += armHalfWidth(t) * 0.34;
      conduitPoints.push(p);
    }
    const conduitCurve = new THREE.CatmullRomCurve3(conduitPoints);
    addMesh(
      armGroup,
      new THREE.TubeGeometry(conduitCurve, 48, 0.055, 8, false),
      armCableMaterial,
    );
    for (const t of [0.22, 0.48, 0.74]) {
      const p = armAt(t);
      p.y = -armHalfHeight(t) - 0.075;
      p.z += armHalfWidth(t) * 0.34;
      addMesh(armGroup, conduitClampGeometry, armClampMaterial, {
        x: p.x,
        y: p.y,
        z: p.z,
      });
    }
    const junctionT = 0.802;
    const junctionPoint = armAt(junctionT);
    const junctionY = -armHalfHeight(junctionT) - 0.06;
    const junctionZ = junctionPoint.z + armHalfWidth(junctionT) * 0.34;
    addMesh(
      armGroup,
      createRoundedRectGeometry(0.42, 0.26, 0.22, 0.05, 0.014).rotateX(-Math.PI / 2),
      pedestalMaterial,
      { x: junctionPoint.x, y: junctionY, z: junctionZ },
    );
    addMesh(
      armGroup,
      new THREE.TorusGeometry(0.072, 0.022, 6, 20).rotateY(Math.PI / 2),
      armClampMaterial,
      { x: junctionPoint.x - 0.203, y: -armHalfHeight(junctionT) - 0.075, z: junctionZ },
    );
    const junctionScrews = [];
    for (const sx of [-0.13, 0.13]) {
      const head = createScrewHeadGeometry({ radius: 0.04, height: 0.026 });
      head.rotateX(Math.PI / 2);
      head.translate(junctionPoint.x + sx, junctionY - 0.108, junctionZ);
      junctionScrews.push(head);
      const washer = new THREE.TorusGeometry(0.05, 0.007, 4, 14).rotateX(Math.PI / 2);
      washer.translate(junctionPoint.x + sx, junctionY - 0.108, junctionZ);
      junctionScrews.push(washer);
    }
    addMesh(armGroup, mergePieces(junctionScrews), armBoltMaterial, { noShadow: true });
    addMesh(
      armGroup,
      new THREE.CylinderGeometry(0.03, 0.03, 0.01, 12, 1),
      paintMarkMaterial,
      { x: junctionPoint.x, y: junctionY - 0.112, z: junctionZ + 0.09, noShadow: true },
    );

    // Ribbed strain-relief boot where the harness leaves the folding joint.
    const bootPoints = [];
    for (let i = 0; i <= 10; i++) {
      const t = THREE.MathUtils.lerp(0.015, 0.13, i / 10);
      const p = armAt(t);
      p.y = -armHalfHeight(t) - 0.075;
      p.z += armHalfWidth(t) * 0.34;
      bootPoints.push(p);
    }
    const bootCurve = new THREE.CatmullRomCurve3(bootPoints);
    addMesh(
      armGroup,
      new THREE.TubeGeometry(bootCurve, 24, 0.085, 10, false),
      armCableMaterial,
    );
    const bootRibs = [];
    for (let i = 0; i < 6; i++) {
      const t = THREE.MathUtils.lerp(0.022, 0.122, i / 5);
      const p = armAt(t);
      const rib = new THREE.TorusGeometry(0.105, 0.032, 6, 16).rotateY(Math.PI / 2);
      rib.translate(p.x, -armHalfHeight(t) - 0.075, p.z + armHalfWidth(t) * 0.34);
      bootRibs.push(rib);
    }
    addMesh(armGroup, mergePieces(bootRibs), armCableMaterial);
    const bootClampPoint = armAt(0.135);
    addMesh(armGroup, conduitClampGeometry, armClampMaterial, {
      x: bootClampPoint.x,
      y: -armHalfHeight(0.135) - 0.075,
      z: bootClampPoint.z + armHalfWidth(0.135) * 0.34,
    });

    // Spring-loaded fold detent: a low pedestal, an indexed arc and a flat
    // release lever. Nothing here is a pull ring; the arm stays a structure.
    const detentT = 0.13;
    const detentPoint = armAt(detentT);
    const detentTop = armHalfHeight(detentT);
    addMesh(armGroup, plate(0.94, 0.62, 0.18, 0.08, 0.02), pedestalMaterial, {
      x: detentPoint.x,
      y: detentTop + 0.02,
      z: detentPoint.z,
    });
    addMesh(armGroup, new THREE.CylinderGeometry(0.17, 0.2, 0.2, 20, 1), armClampMaterial, {
      x: detentPoint.x,
      y: detentTop + 0.15,
      z: detentPoint.z,
    });
    addMesh(armGroup, new THREE.CylinderGeometry(0.15, 0.16, 0.035, 20, 1), armBoltMaterial, {
      x: detentPoint.x,
      y: detentTop + 0.268,
      z: detentPoint.z,
    });
    const detentArc = new THREE.TorusGeometry(0.3, 0.018, 6, 26, Math.PI * 0.9);
    detentArc.rotateZ(-Math.PI * 0.45);
    detentArc.rotateX(Math.PI / 2);
    detentArc.translate(detentPoint.x, detentTop + 0.075, detentPoint.z);
    addMesh(armGroup, detentArc, armDetailMaterial, { noShadow: true });
    const detentStops = [];
    for (const angle of [-Math.PI * 0.45, Math.PI * 0.45]) {
      const stop = new THREE.CylinderGeometry(0.028, 0.028, 0.05, 8, 1);
      stop.translate(
        detentPoint.x + Math.cos(angle) * 0.3,
        detentTop + 0.08,
        detentPoint.z + Math.sin(angle) * 0.3,
      );
      detentStops.push(stop);
    }
    addMesh(armGroup, mergePieces(detentStops), armBoltMaterial, { noShadow: true });
    addMesh(armGroup, new THREE.BoxGeometry(0.52, 0.055, 0.12), armBoltMaterial, {
      x: detentPoint.x + 0.23,
      y: detentTop + 0.26,
      z: detentPoint.z,
      ry: -0.12,
    });
    addMesh(armGroup, new THREE.BoxGeometry(0.13, 0.13, 0.1), pedestalMaterial, {
      x: detentPoint.x + 0.48,
      y: detentTop + 0.27,
      z: detentPoint.z - 0.01,
      ry: -0.12,
    });
    const detentGripRibs = [];
    for (const offset of [-0.028, 0, 0.028]) {
      const rib = new THREE.BoxGeometry(0.105, 0.012, 0.011);
      rib.translate(detentPoint.x + 0.48, detentTop + 0.338, detentPoint.z - 0.01 + offset);
      detentGripRibs.push(rib);
    }
    addMesh(armGroup, mergePieces(detentGripRibs), armBoltMaterial, { noShadow: true });
    addMesh(armGroup, new THREE.CylinderGeometry(0.06, 0.07, 0.14, 12, 1), armBoltMaterial, {
      x: detentPoint.x - 0.19,
      y: detentTop + 0.12,
      z: detentPoint.z + 0.16,
    });
    addMesh(armGroup, new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6, 1), armClampMaterial, {
      x: detentPoint.x - 0.19,
      y: detentTop + 0.2,
      z: detentPoint.z + 0.16,
    });
    const detentScrews = [];
    for (const [sx, sz] of [
      [-0.34, -0.19],
      [0.34, -0.19],
      [-0.34, 0.19],
      [0.34, 0.19],
    ]) {
      const head = createScrewHeadGeometry({ radius: 0.06, height: 0.03 }).rotateX(-Math.PI / 2);
      head.translate(detentPoint.x + sx, detentTop + 0.065, detentPoint.z + sz);
      detentScrews.push(head);
    }
    addMesh(armGroup, mergePieces(detentScrews), armBoltMaterial, { noShadow: true });

    const ledT = 0.86;
    const ledX = armAt(ledT).x;
    const ledSurfaceY = -armHalfHeight(ledT);
    const ledZ = armAt(ledT).z;
    addMesh(armGroup, new THREE.CylinderGeometry(0.3, 0.32, 0.18, 24, 1), pedestalMaterial, {
      x: ledX,
      y: ledSurfaceY + 0.02,
      z: ledZ,
    });
    addMesh(armGroup, new THREE.TorusGeometry(0.27, 0.03, 8, 24).rotateX(Math.PI / 2), armClampMaterial, {
      x: ledX,
      y: ledSurfaceY - 0.06,
      z: ledZ,
    });
    const ledMaterial = corner.front ? armLedFront : armLedRear;
    const ledGlowMaterial = corner.front ? armGlowFront : armGlowRear;
    addMesh(armGroup, ledGeometry, ledMaterial, {
      x: ledX,
      y: ledSurfaceY - 0.062,
      z: ledZ,
      noShadow: true,
    });
    const glowMesh = addMesh(armGroup, glowRingGeometry, ledGlowMaterial, {
      x: ledX,
      y: ledSurfaceY - 0.085,
      z: ledZ,
      noShadow: true,
    });
    if (!corner.front) armGlowMeshes.push(glowMesh);

    layerMeta.get("frame").explodeChildren.push({
      object: armGroup,
      base: armGroup.position.clone(),
      offset: new THREE.Vector3(corner.sx * 7.6, 1.7, corner.sz * 7.6),
      delay: 0.32,
    });
  }

  // ---------------------------------------------------------------------------
  // Canopy (front top shell)

  const canopyLayer = layer("canopy", [0, 8.5, 0], "structure", 0.1);
  const shellMaterial = materials.shellGraphite;
  const canopyCapMaterial = materials.capDark.clone();
  const screwMetalMaterial = materials.magnesium.clone();
  const screwSlotMaterial = decor(materials.screwSlot.clone());
  const statusMaterials = [];
  const statusGeometry = new THREE.BoxGeometry(0.2, 0.05, 0.14);

  const canopyShell = pick(
    addMesh(
      canopyLayer,
      createHullGeometry({
        sections: sectionsBetween(1.55, 9.95),
        mode: "top",
        arcSegments: 28,
      }),
      shellMaterial,
    ),
    "canopy",
  );
  canopyShell.castShadow = true;

  addMesh(
    canopyLayer,
    createHullCapGeometry({ section: sectionOf(1.55), mode: "top", arcSegments: 46 }),
    canopyCapMaterial,
    { noShadow: true },
  );
  addMesh(
    canopyLayer,
    createHullCapGeometry({ section: sectionOf(9.95), mode: "top", arcSegments: 46 }),
    canopyCapMaterial,
    { noShadow: true },
  );

  for (let i = 0; i < 3; i++) {
    const material = decor(materials.statusStrip.clone());
    statusMaterials.push(material);
    addMesh(canopyLayer, statusGeometry, material, {
      x: (i - 1) * 0.42,
      y: topY(8.75, (i - 1) * 0.42) + 0.03,
      z: 8.75,
      noShadow: true,
    });
  }

  const canopyScrews = [];
  const canopySlots = [];
  const canopyScrewPlan = [
    [3.45, 6.15],
    [-3.45, 6.15],
    [3.45, 3.25],
    [-3.45, 3.25],
  ];
  for (const [x, z] of canopyScrewPlan) {
    const y = topY(z, x) + 0.02;
    const head = createScrewHeadGeometry({ radius: 0.2, height: 0.07 });
    head.rotateX(-Math.PI / 2);
    head.translate(x, y, z);
    canopyScrews.push(head);
    const slot = new THREE.BoxGeometry(0.26, 0.02, 0.035);
    slot.translate(x, y + 0.07, z);
    canopySlots.push(slot);
  }
  addMesh(canopyLayer, mergePieces(canopyScrews), screwMetalMaterial);
  addMesh(canopyLayer, mergePieces(canopySlots), screwSlotMaterial, { noShadow: true });

  const frontVent = createVentSlotGeometry({ slots: 3, length: 0.95, width: 0.075, spacing: 0.2, depth: 0.16 });
  const frontVentBacking = new THREE.PlaneGeometry(1.16, 0.84);
  const frontVentRing = createRoundedRectRingGeometry(1.34, 1.02, 0.22, 0.07, 0.07, 0.02);
  const ventGrilleMaterial = decor(materials.ventMesh.clone());
  const ventSlotMaterial = decor(materials.holeShadow.clone());
  const ventFrameMaterial = materials.darkMagnesium.clone();
  for (const sx of [-1, 1]) {
    const vent = new THREE.Group();
    vent.position.set(3.2 * sx, topY(6.9, 3.2) - 0.005, 6.9);
    vent.rotation.set(-0.32, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    canopyLayer.add(vent);
    addMesh(vent, frontVentBacking, ventGrilleMaterial, { z: -0.075, noShadow: true });
    addMesh(vent, frontVent, ventSlotMaterial, { z: 0.005, noShadow: true });
    addMesh(vent, frontVentRing, ventFrameMaterial, { z: 0.012 });
  }

  // ---------------------------------------------------------------------------
  // Battery (rear top shell and cell pack)

  const batteryLayer = layer("battery", [0, 3.5, 0], "power", 0.15);
  const batteryCaseMaterial = materials.batteryShell;
  const batteryCapMaterial = materials.capDark.clone();
  const batteryCellMaterial = materials.batteryCell;
  const batteryButtonMaterial = materials.chipPlastic.clone();
  const batterySeamMaterial = materials.seamDark.clone();
  const batteryContactMaterial = materials.gold.clone();
  const releaseButtonMaterial = decor(materials.rubberSkid.clone());
  const chargeMaterials = [];
  const batteryLabelMaterial = decor(
    new THREE.MeshBasicMaterial({
      map: createTextTexture({
        lines: [
          { text: "INTELLIGENT BATTERY", size: 70, spacing: 16, weight: 500 },
          { text: "5000 mAh · 77 Wh · 4S", size: 38, spacing: 8, opacity: 0.6 },
        ],
        width: 256,
        height: 75,
        color: "#cdd9e2",
      }),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.55,
    }),
  );

  const batteryShell = pick(
    addMesh(
      batteryLayer,
      createHullGeometry({
        sections: sectionsBetween(-11.05, 1.42),
        mode: "top",
        arcSegments: 28,
      }),
      batteryCaseMaterial,
    ),
    "battery",
  );
  batteryShell.castShadow = true;

  addMesh(
    batteryLayer,
    createHullCapGeometry({ section: sectionOf(1.42), mode: "top", arcSegments: 46 }),
    batteryCapMaterial,
    { noShadow: true },
  );
  addMesh(
    batteryLayer,
    createHullCapGeometry({ section: sectionOf(-11.05), mode: "top", arcSegments: 46 }),
    batteryCapMaterial,
    { noShadow: true },
  );

  const badgeY = topY(-3.0, 0);
  addMesh(batteryLayer, plate(4.7, 1.35, 0.2, 0.06, 0.02), batterySeamMaterial, {
    y: badgeY + 0.012,
    z: -3.0,
    noShadow: true,
  });
  const badgeMesh = addMesh(
    batteryLayer,
    new THREE.PlaneGeometry(4.15, 1.0),
    materials.badgeDecal,
    { y: badgeY + 0.05, z: -3.0, rx: -Math.PI / 2, noShadow: true },
  );
  badgeMesh.renderOrder = 2;

  for (let i = 0; i < 4; i++) {
    const material = decor(materials.chargeLed.clone());
    chargeMaterials.push(material);
    const x = -0.84 + i * 0.56;
    addMesh(batteryLayer, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14, 1), material, {
      x,
      y: topY(-8.58, x) + 0.02,
      z: -8.58,
      noShadow: true,
    });
  }

  const powerX = 1.1;
  const powerZ = -8.0;
  const powerButtonY = topY(powerZ, powerX);
  const powerSlopeX =
    (topY(powerZ, powerX + 0.08) - topY(powerZ, powerX - 0.08)) / 0.16;
  const powerSlopeZ =
    (topY(powerZ + 0.08, powerX) - topY(powerZ - 0.08, powerX)) / 0.16;
  const powerNormal = new THREE.Vector3(-powerSlopeX, 1, -powerSlopeZ).normalize();
  const powerGroup = new THREE.Group();
  powerGroup.position.set(powerX, powerButtonY + 0.012, powerZ);
  powerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), powerNormal);
  batteryLayer.add(powerGroup);
  addMesh(powerGroup, new THREE.CylinderGeometry(0.58, 0.62, 0.07, 32, 1), pedestalMaterial, {
    y: -0.02,
  });
  addMesh(powerGroup, new THREE.CylinderGeometry(0.4, 0.44, 0.09, 26, 1), batteryButtonMaterial, {
    y: 0.03,
    noShadow: true,
  });
  addMesh(powerGroup, new THREE.TorusGeometry(0.4, 0.009, 6, 32), materials.matteHardware, {
    y: 0.076,
    rx: Math.PI / 2,
    noShadow: true,
  });
  const powerGlyphMaterial = decor(materials.ledCyan.clone());
  powerGlyphMaterial.emissiveIntensity = 0.4;
  addMesh(powerGroup, new THREE.TorusGeometry(0.125, 0.011, 4, 14), powerGlyphMaterial, {
    y: 0.079,
    rx: Math.PI / 2,
    noShadow: true,
  });
  addMesh(powerGroup, new THREE.BoxGeometry(0.024, 0.012, 0.12), powerGlyphMaterial, {
    y: 0.079,
    z: 0.035,
    noShadow: true,
  });
  const powerRingMaterial = decor(materials.ledCyan.clone());
  powerRingMaterial.emissiveIntensity = 0.7;
  addMesh(powerGroup, new THREE.TorusGeometry(0.47, 0.018, 6, 16), powerRingMaterial, {
    y: 0.083,
    rx: Math.PI / 2,
    noShadow: true,
  });

  // Flush pack pull handle: a rubber grip captured between two machined pivots
  // and seated on a recessed service plate near the tail cap.
  const handleZ = -9.85;
  const handleY = topY(handleZ, 0);
  addMesh(batteryLayer, plate(1.94, 0.84, 0.24, 0.07, 0.018), batterySeamMaterial, {
    y: handleY + 0.005,
    z: handleZ,
    noShadow: true,
  });
  addMesh(batteryLayer, plate(1.62, 0.56, 0.18, 0.06, 0.015), pedestalMaterial, {
    y: handleY + 0.05,
    z: handleZ,
  });
  for (const sx of [-1, 1]) {
    addMesh(batteryLayer, new THREE.CylinderGeometry(0.17, 0.2, 0.07, 22, 1), pedestalMaterial, {
      x: 0.66 * sx,
      y: handleY + 0.085,
      z: handleZ,
    });
    addMesh(batteryLayer, new THREE.CylinderGeometry(0.115, 0.135, 0.1, 20, 1), materials.matteHardware, {
      x: 0.66 * sx,
      y: handleY + 0.13,
      z: handleZ,
    });
    addMesh(batteryLayer, new THREE.CylinderGeometry(0.05, 0.05, 0.026, 6, 1), materials.matteFastener, {
      x: 0.66 * sx,
      y: handleY + 0.185,
      z: handleZ,
      noShadow: true,
    });
  }
  const handleGripMaterial = decor(materials.rubberSkid.clone());
  addMesh(
    batteryLayer,
    new THREE.CylinderGeometry(0.092, 0.092, 1.12, 18, 1).rotateZ(Math.PI / 2),
    handleGripMaterial,
    { y: handleY + 0.17, z: handleZ },
  );
  const handleRibs = [];
  for (let i = 0; i < 7; i++) {
    const rib = new THREE.TorusGeometry(0.096, 0.012, 5, 14).rotateY(Math.PI / 2);
    rib.translate(-0.42 + i * 0.14, handleY + 0.17, handleZ);
    handleRibs.push(rib);
  }
  addMesh(batteryLayer, mergePieces(handleRibs), handleGripMaterial, { noShadow: true });
  for (const sx of [-1, 1]) {
    addMesh(
      batteryLayer,
      new THREE.TorusGeometry(0.099, 0.015, 6, 14).rotateY(Math.PI / 2),
      materials.matteHardware,
      { x: 0.56 * sx, y: handleY + 0.17, z: handleZ, noShadow: true },
    );
  }

  const releaseRecessMaterial = decor(materials.holeShadow.clone());
  for (const sx of [-1, 1]) {
    addMesh(
      batteryLayer,
      createRoundedRectGeometry(0.64, 1.32, 0.18, 0.04, 0.01).rotateY(Math.PI / 2),
      releaseRecessMaterial,
      { x: 5.214 * sx, y: 0.75, z: -6.45, noShadow: true },
    );
    addMesh(
      batteryLayer,
      createRoundedRectGeometry(0.42, 1.1, 0.18, 0.26).rotateY(Math.PI / 2),
      releaseButtonMaterial,
      { x: 5.22 * sx, y: 0.75, z: -6.45 },
    );
  }

  const batteryLabels = addMesh(
    batteryLayer,
    new THREE.PlaneGeometry(5.4, 1.6),
    batteryLabelMaterial,
    {
      y: topY(-6.8, 0) + 0.02,
      z: -6.8,
      rx: -Math.PI / 2,
      noShadow: true,
    },
  );
  batteryLabels.renderOrder = 2;

  const cellGroup = new THREE.Group();
  batteryLayer.add(cellGroup);
  const cellGeometry = plate(1.36, 9.4, 0.24, 1.22, 0.1);
  const cells = [];
  for (let i = 0; i < 4; i++) {
    cells.push(cellGeometry.clone().translate(-2.22 + i * 1.48, 0.55, -4.4));
  }
  addMesh(cellGroup, mergePieces(cells), batteryCellMaterial);
  addMesh(cellGroup, plate(6.7, 9.9, 0.5, 0.12, 0.03), batteryCellMaterial, {
    y: -0.1,
    z: -4.4,
  });
  addMesh(cellGroup, new THREE.BoxGeometry(3.3, 0.24, 0.6), batteryContactMaterial, {
    y: 0.55,
    z: 0.9,
  });
  layerMeta.get("battery").explodeChildren.push({
    object: cellGroup,
    base: cellGroup.position.clone(),
    offset: new THREE.Vector3(0, -2.7, 0),
    delay: 0.2,
  });

  // ---------------------------------------------------------------------------
  // Mainboard

  const boardLayer = layer("mainboard", [0, -4.5, 0], "compute", 0.2);
  const boardMaterial = materials.pcbBoard;
  const heatMaterial = materials.heatSink;
  const chipMaterial = materials.chipPlastic;
  const boardGoldMaterial = materials.gold;
  const boardStandMaterial = materials.magnesium;
  const boardCeramicMaterial = materials.magnesium.clone();
  boardCeramicMaterial.color.setHex(0xb9c2c9);
  boardCeramicMaterial.metalness = 0.3;
  boardCeramicMaterial.roughness = 0.55;

  const boardPlate = pick(
    addMesh(boardLayer, plate(7.9, 14.6, 0.7, 0.32, 0.04), boardMaterial, {
      y: -0.92,
      z: -1.0,
    }),
    "mainboard",
  );
  boardPlate.castShadow = true;

  const standGeometry = new THREE.CylinderGeometry(0.32, 0.32, 0.52, 14, 1);
  const standPieces = [];
  for (const [sx, sz] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    standPieces.push(standGeometry.clone().translate(3.25 * sx, -1.14, -1.0 + 5.9 * sz));
  }
  addMesh(boardLayer, mergePieces(standPieces), boardStandMaterial);

  const finPieces = [];
  for (let i = 0; i < 7; i++) {
    finPieces.push(new THREE.BoxGeometry(0.16, 0.6, 2.2).translate(0.7 + i * 0.3, -0.5, 0.4));
  }
  addMesh(boardLayer, mergePieces(finPieces), heatMaterial);
  addMesh(boardLayer, new THREE.BoxGeometry(2.2, 0.28, 2.15), chipMaterial, { x: 1.6, y: -0.7, z: 0.4 });

  addMesh(
    boardLayer,
    mergePieces([
      new THREE.BoxGeometry(2.7, 0.4, 1.95).translate(-1.85, -0.7, -2.9),
      new THREE.BoxGeometry(2.3, 0.38, 1.75).translate(1.3, -0.72, -4.6),
    ]),
    heatMaterial,
  );

  addMesh(
    boardLayer,
    mergePieces([
      new THREE.BoxGeometry(1.05, 0.24, 0.72).translate(-1.45, -0.66, 2.1),
      new THREE.BoxGeometry(0.78, 0.22, 0.78).translate(-0.25, -0.67, 4.2),
      new THREE.BoxGeometry(1.15, 0.24, 0.58).translate(2.15, -0.66, 3.3),
      new THREE.BoxGeometry(0.88, 0.2, 0.48).translate(-2.8, -0.68, -0.5),
      new THREE.BoxGeometry(0.68, 0.2, 0.86).translate(0.2, -0.67, -6.1),
    ]),
    chipMaterial,
  );

  addMesh(
    boardLayer,
    mergePieces([
      new THREE.BoxGeometry(2.1, 0.28, 0.48).translate(0.2, -0.65, 6.4),
      new THREE.BoxGeometry(2.5, 0.28, 0.48).translate(-0.4, -0.65, -8.2),
    ]),
    boardGoldMaterial,
  );

  // Shielded compute cans, passive arrays and headers give the board a
  // production avionics read instead of a handful of floating blocks.
  const shieldMaterial = heatMaterial.clone();
  shieldMaterial.color.setHex(0x646d75);
  shieldMaterial.roughness = 0.55;
  shieldMaterial.envMapIntensity = 0.7;
  const shieldLidMaterial = shieldMaterial.clone();
  shieldLidMaterial.color.setHex(0x79828a);
  shieldLidMaterial.roughness = 0.5;
  const canVentMaterial = decor(materials.holeShadow.clone());
  const shieldCanSpecs = [
    [-2.9, 5.2, 1.25, 1.35, 0.34],
    [2.85, -1.7, 1.05, 1.7, 0.3],
    [-3.0, -5.2, 1.15, 1.1, 0.26],
  ];
  const canBodies = [];
  const canLids = [];
  const canScrews = [];
  const canVents = [];
  const canLabels = [];
  shieldCanSpecs.forEach(([x, z, w, l, h], canIndex) => {
    const lidY = -0.57 + h + 0.03;
    const lidTop = lidY + 0.03;
    canBodies.push(new THREE.BoxGeometry(w, h, l).translate(x, -0.57 + h * 0.5, z));
    canLids.push(new THREE.BoxGeometry(w * 0.88, 0.06, l * 0.88).translate(x, lidY, z));
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const head = createScrewHeadGeometry({ radius: 0.045, height: 0.025 });
      head.rotateX(-Math.PI / 2);
      head.translate(x + sx * (w * 0.38), lidTop + 0.005, z + sz * (l * 0.38));
      canScrews.push(head);
    }
    const alongZ = l >= w;
    for (let i = 0; i < 4; i++) {
      const t = -0.27 + i * 0.18;
      for (const edge of [-1, 1]) {
        canVents.push(
          new THREE.BoxGeometry(alongZ ? w * 0.14 : l * 0.09, 0.012, alongZ ? l * 0.09 : w * 0.14)
            .translate(
              x + (alongZ ? edge * w * 0.29 : t * l),
              lidTop,
              z + (alongZ ? t * l : edge * w * 0.29),
            ),
        );
      }
    }
    const labelMaterial = etchedLabel(
      [{ text: ["FC-A", "PWR-B", "NAV-C"][canIndex], size: 54, spacing: 6 }],
      { width: 256, height: 48, color: "#d4dde2", opacity: 0.42 },
    );
    canLabels.push({ material: labelMaterial, x, z, w, l, y: lidTop + 0.006 });
  });
  addMesh(boardLayer, mergePieces(canBodies), shieldMaterial);
  addMesh(boardLayer, mergePieces(canLids), shieldLidMaterial);
  addMesh(boardLayer, mergePieces(canVents), canVentMaterial, { noShadow: true });
  addMesh(boardLayer, mergePieces(canScrews), boardGoldMaterial, { noShadow: true });
  for (const label of canLabels) {
    addMesh(boardLayer, new THREE.PlaneGeometry(label.w * 0.46, 0.11), label.material, {
      x: label.x,
      y: label.y,
      z: label.z,
      rx: -Math.PI / 2,
      noShadow: true,
    });
  }

  // Bonding braid ties the center can lid to a board-side ground pad.
  addMesh(
    boardLayer,
    new THREE.BoxGeometry(0.36, 0.014, 0.055).translate(3.5, -0.555, -2.05),
    boardGoldMaterial,
    { noShadow: true },
  );
  addMesh(
    boardLayer,
    new THREE.BoxGeometry(0.16, 0.012, 0.14).translate(3.72, -0.562, -2.05),
    boardGoldMaterial,
    { noShadow: true },
  );

  const passiveDark = [];
  const passiveLight = [];
  for (let i = 0; i < 26; i++) {
    const z = -7.4 + i * 0.31;
    passiveDark.push(new THREE.BoxGeometry(0.12, 0.07, 0.16).translate(-3.62, -0.535, z));
    passiveLight.push(new THREE.BoxGeometry(0.1, 0.06, 0.1).translate(3.62, -0.54, z));
  }
  for (let i = 0; i < 12; i++) {
    const x = -3.35 + i * 0.52;
    passiveDark.push(new THREE.BoxGeometry(0.16, 0.07, 0.12).translate(x, -0.535, 6.02));
    passiveLight.push(new THREE.BoxGeometry(0.1, 0.055, 0.1).translate(x, -0.542, -7.55));
  }
  addMesh(boardLayer, mergePieces(passiveDark), chipMaterial);
  addMesh(boardLayer, mergePieces(passiveLight), boardCeramicMaterial, { noShadow: true });

  const capPieces = [];
  for (const x of [-2.24, -1.98, -1.72]) {
    capPieces.push(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 12, 1).translate(x, -0.46, -4.86));
  }
  addMesh(boardLayer, mergePieces(capPieces), boardStandMaterial);

  const headerBodies = [];
  const headerPins = [];
  for (const [x, z, length, alongZ] of [
    [-3.3, 2.5, 0.95, true],
    [3.34, 4.5, 0.8, true],
    [1.75, -7.0, 0.7, false],
  ]) {
    const w = alongZ ? 0.24 : length;
    const l = alongZ ? length : 0.24;
    headerBodies.push(new THREE.BoxGeometry(w, 0.16, l).translate(x, -0.49, z));
    const pins = Math.round(length / 0.12);
    for (let i = 0; i < pins; i++) {
      const off = -length * 0.5 + (i + 0.5) * (length / pins);
      headerPins.push(
        new THREE.BoxGeometry(alongZ ? 0.1 : 0.055, 0.11, alongZ ? 0.055 : 0.1).translate(
          x + (alongZ ? 0 : off),
          -0.42,
          z + (alongZ ? off : 0),
        ),
      );
    }
  }
  addMesh(boardLayer, mergePieces(headerBodies), chipMaterial);
  addMesh(boardLayer, mergePieces(headerPins), boardGoldMaterial, { noShadow: true });

  const edgePads = [];
  for (let i = 0; i < 14; i++) {
    const z = -7.2 + i * 0.92;
    edgePads.push(new THREE.BoxGeometry(0.18, 0.012, 0.24).translate(-3.84, -0.566, z));
    edgePads.push(new THREE.BoxGeometry(0.18, 0.012, 0.24).translate(3.84, -0.566, z));
  }
  addMesh(boardLayer, mergePieces(edgePads), boardGoldMaterial, { noShadow: true });

  addMesh(
    boardLayer,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.9, -0.53, 4.6),
        new THREE.Vector3(-3.2, -0.5, 3.8),
        new THREE.Vector3(-3.28, -0.52, 3.05),
      ]),
      20,
      0.045,
      6,
      false,
    ),
    decor(materials.rubberSkid.clone()),
  );

  const boardLabelMaterial = etchedLabel(
    [{ text: "VX-9  ·  FLIGHT CORE  ·  REV C", size: 44, spacing: 5 }],
    { width: 512, height: 48, color: "#cfe0e8", opacity: 0.34 },
  );
  addMesh(boardLayer, new THREE.PlaneGeometry(2.1, 0.2), boardLabelMaterial, {
    x: -1.9,
    y: -0.552,
    z: 3.05,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  // Power-distribution bank: bulk capacitors clamped under a machined strap,
  // feeding twin copper busbars with hex terminals.
  const capBankBodies = [];
  const capBankTops = [];
  for (const x of [-1.22, -0.92, -0.62, -0.32]) {
    capBankBodies.push(new THREE.CylinderGeometry(0.1, 0.1, 0.33, 18, 1).translate(x, -0.58, 5.45));
    capBankTops.push(new THREE.CylinderGeometry(0.102, 0.102, 0.018, 18, 1).translate(x, -0.406, 5.45));
  }
  addMesh(boardLayer, mergePieces(capBankBodies), chipMaterial);
  addMesh(boardLayer, mergePieces(capBankTops), boardCeramicMaterial, { noShadow: true });
  addMesh(
    boardLayer,
    new THREE.BoxGeometry(1.22, 0.035, 0.13).translate(-0.77, -0.386, 5.45),
    boardStandMaterial,
  );
  const capStrapScrews = [];
  for (const x of [-1.32, -0.22]) {
    capStrapScrews.push(
      new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10, 1).translate(x, -0.375, 5.45),
    );
  }
  addMesh(boardLayer, mergePieces(capStrapScrews), boardGoldMaterial, { noShadow: true });

  const busbars = [];
  const busBolts = [];
  for (const z of [5.05, 5.33]) {
    busbars.push(new THREE.BoxGeometry(1.55, 0.05, 0.15).translate(0.78, -0.585, z));
    for (const x of [0.18, 1.38]) {
      busBolts.push(
        new THREE.CylinderGeometry(0.065, 0.065, 0.05, 6, 1).translate(x, -0.545, z),
      );
    }
  }
  addMesh(boardLayer, mergePieces(busbars), materials.copperCoil);
  addMesh(boardLayer, mergePieces(busBolts), boardGoldMaterial);

  const powerLabelMaterial = etchedLabel(
    [{ text: "PWR DIST  ·  48V  ·  B", size: 38, spacing: 5 }],
    { width: 320, height: 36, color: "#d0dce2", opacity: 0.4 },
  );
  addMesh(boardLayer, new THREE.PlaneGeometry(1.1, 0.12), powerLabelMaterial, {
    x: -0.85,
    y: -0.552,
    z: 5.85,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  const fiducials = [];
  for (const [fx, fz] of [
    [2.55, 6.85],
    [-2.55, 6.85],
    [2.55, -7.85],
    [-2.55, -7.85],
  ]) {
    fiducials.push(new THREE.TorusGeometry(0.06, 0.013, 6, 20).rotateX(Math.PI / 2).translate(fx, -0.556, fz));
  }
  addMesh(boardLayer, mergePieces(fiducials), boardGoldMaterial, { noShadow: true });

  // ---------------------------------------------------------------------------
  // Sensors

  const sensorLayer = layer("sensors", [0, -7.5, -5], "compute", 0.25);
  const ceramicMaterial = materials.magnesium.clone();
  ceramicMaterial.color = new THREE.Color(0x838c93);
  ceramicMaterial.metalness = 0.24;
  ceramicMaterial.roughness = 0.6;
  const sensorBoardMaterial = materials.pcbBoard.clone();
  const sensorChipMaterial = materials.chipPlastic.clone();
  const sensorGoldMaterial = materials.gold.clone();
  const sensorWindowMaterial = materials.darkMagnesium.clone();
  sensorWindowMaterial.color.setHex(0x1d242a);
  sensorWindowMaterial.roughness = 0.42;
  const sensorDotMaterial = ceramicMaterial.clone();
  sensorDotMaterial.color.setHex(0x7c868e);
  sensorDotMaterial.roughness = 0.48;
  const sensorLensMaterial = materials.lensGlass.clone();
  sensorLensMaterial.color.setHex(0x244352);
  sensorLensMaterial.emissive = new THREE.Color(0x0a1c26);
  sensorLensMaterial.emissiveIntensity = 0.35;
  sensorLensMaterial.opacity = 0.7;

  const sensorPlate = pick(
    addMesh(sensorLayer, plate(3.9, 3.9, 0.5, 0.24, 0.03), sensorBoardMaterial, {
      x: 0.1,
      y: 0.42,
      z: -4.4,
    }),
    "sensors",
  );
  sensorPlate.castShadow = true;
  addMesh(sensorLayer, plate(2.9, 2.9, 0.3, 0.42, 0.1), ceramicMaterial, { x: 0.1, y: 0.75, z: -4.4 });
  // Dark optical window with a concentric 72-channel detector array and a
  // coated primary aperture, set into the ceramic carrier like a real
  // focal-plane assembly.
  addMesh(sensorLayer, plate(2.34, 2.34, 0.3, 0.02, 0.006), sensorWindowMaterial, {
    x: 0.1,
    y: 0.958,
    z: -4.4,
  });
  const arrayRings = [];
  for (const radius of [0.4, 0.66, 0.92, 1.17]) {
    arrayRings.push(
      new THREE.TorusGeometry(radius, 0.007, 4, 32).rotateX(Math.PI / 2).translate(0.1, 0.972, -4.4),
    );
  }
  addMesh(sensorLayer, mergePieces(arrayRings), sensorDotMaterial, { noShadow: true });
  const sensorDomes = [];
  for (const [radius, count, phase] of [
    [0.53, 16, 0.1],
    [0.79, 24, 0.2],
    [1.04, 32, 0.3],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU + phase;
      const dome = new THREE.SphereGeometry(0.034, 8, 6);
      dome.scale(1, 0.42, 1);
      dome.translate(
        0.1 + Math.cos(angle) * radius,
        0.968,
        -4.4 + Math.sin(angle) * radius,
      );
      sensorDomes.push(dome);
    }
  }
  addMesh(sensorLayer, mergePieces(sensorDomes), sensorDotMaterial, { noShadow: true });
  addMesh(
    sensorLayer,
    new THREE.CylinderGeometry(0.32, 0.35, 0.05, 36, 1),
    sensorWindowMaterial,
    { x: 0.1, y: 0.975, z: -4.4 },
  );
  addMesh(
    sensorLayer,
    new THREE.TorusGeometry(0.31, 0.016, 6, 20).rotateX(Math.PI / 2),
    sensorGoldMaterial,
    { x: 0.1, y: 0.985, z: -4.4, noShadow: true },
  );
  const primaryDome = new THREE.SphereGeometry(0.245, 16, 10);
  primaryDome.scale(1, 0.46, 1);
  addMesh(sensorLayer, primaryDome, sensorLensMaterial, {
    x: 0.1,
    y: 0.985,
    z: -4.4,
    noShadow: true,
  });
  addMesh(
    sensorLayer,
    new THREE.TorusGeometry(0.148, 0.014, 6, 26).rotateX(Math.PI / 2),
    sensorWindowMaterial,
    { x: 1.12, y: 0.982, z: -5.36, noShadow: true },
  );
  addMesh(
    sensorLayer,
    new THREE.CylinderGeometry(0.12, 0.12, 0.06, 6, 1),
    sensorGoldMaterial,
    { x: 1.12, y: 0.985, z: -5.36, noShadow: true },
  );
  addMesh(
    sensorLayer,
    new THREE.CylinderGeometry(0.046, 0.05, 0.14, 10, 1).translate(0, 0.07, 0),
    sensorGoldMaterial,
    { x: 1.12, y: 0.985, z: -5.36, noShadow: true },
  );
  const ceramicScrews = [];
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const head = createScrewHeadGeometry({ radius: 0.055, height: 0.028 });
    head.rotateX(-Math.PI / 2);
    head.translate(0.1 + sx * 1.26, 0.962, -4.4 + sz * 1.26);
    ceramicScrews.push(head);
  }
  addMesh(sensorLayer, mergePieces(ceramicScrews), sensorGoldMaterial, { noShadow: true });

  const ceramicFiducials = [];
  for (const [fx, fz] of [
    [1.41, -4.4],
    [-1.21, -4.4],
  ]) {
    ceramicFiducials.push(
      new THREE.BoxGeometry(0.12, 0.004, 0.012).translate(fx, 0.963, fz),
      new THREE.BoxGeometry(0.012, 0.004, 0.12).translate(fx, 0.963, fz),
    );
  }
  addMesh(sensorLayer, mergePieces(ceramicFiducials), sensorDotMaterial, { noShadow: true });
  const fpaSerialMaterial = etchedLabel(
    [{ text: "FPA-72  ·  SN 0942  ·  LOT A6", size: 38, spacing: 6 }],
    { width: 384, height: 45, color: "#7a868f", opacity: 0.55 },
  );
  addMesh(sensorLayer, new THREE.PlaneGeometry(0.64, 0.075), fpaSerialMaterial, {
    x: 0.1,
    y: 0.964,
    z: -5.7,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  const imuPlate = pick(
    addMesh(sensorLayer, plate(2.5, 3.1, 0.4, 0.26, 0.04), sensorBoardMaterial, {
      x: -2.6,
      y: 0.5,
      z: -2.9,
    }),
    "sensors",
  );
  imuPlate.castShadow = true;
  addMesh(sensorLayer, new THREE.BoxGeometry(1.15, 0.3, 1.15), sensorChipMaterial, {
    x: -2.6,
    y: 0.8,
    z: -2.9,
  });
  addMesh(sensorLayer, new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10, 1), sensorChipMaterial, {
    x: -3.4,
    y: 0.74,
    z: -2.2,
  });
  addMesh(sensorLayer, new THREE.CylinderGeometry(0.46, 0.46, 0.32, 18, 1), sensorChipMaterial, {
    x: 2.5,
    y: 0.56,
    z: -3.9,
  });
  addMesh(sensorLayer, new THREE.CylinderGeometry(0.11, 0.11, 0.36, 10, 1), sensorChipMaterial, {
    x: 3.18,
    y: 0.54,
    z: -3.35,
  });

  const imuShield = addMesh(sensorLayer, new THREE.BoxGeometry(1.34, 0.24, 1.34), sensorChipMaterial, {
    x: -2.6,
    y: 1.06,
    z: -2.9,
  });
  imuShield.castShadow = true;
  addMesh(sensorLayer, new THREE.BoxGeometry(1.16, 0.05, 1.16), ceramicMaterial, {
    x: -2.6,
    y: 1.2,
    z: -2.9,
  });
  addMesh(
    sensorLayer,
    new THREE.TorusGeometry(0.16, 0.014, 6, 22).rotateX(Math.PI / 2),
    sensorChipMaterial,
    { x: -2.6, y: 1.228, z: -2.9, noShadow: true },
  );
  const imuScrews = [];
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const head = createScrewHeadGeometry({ radius: 0.04, height: 0.024 });
    head.rotateX(-Math.PI / 2);
    head.translate(-2.6 + sx * 0.52, 1.228, -2.9 + sz * 0.52);
    imuScrews.push(head);
  }
  addMesh(sensorLayer, mergePieces(imuScrews), sensorGoldMaterial, { noShadow: true });

  const sensorPassives = [];
  for (let i = 0; i < 9; i++) {
    sensorPassives.push(
      new THREE.BoxGeometry(0.12, 0.07, 0.16).translate(-1.7 + i * 0.42, 0.725, -2.72),
    );
  }
  for (let i = 0; i < 4; i++) {
    sensorPassives.push(
      new THREE.BoxGeometry(0.14, 0.06, 0.1).translate(2.04, 0.72, -3.15 - i * 0.3),
    );
  }
  addMesh(sensorLayer, mergePieces(sensorPassives), sensorChipMaterial);

  addMesh(sensorLayer, new THREE.BoxGeometry(0.56, 0.14, 0.24), sensorChipMaterial, {
    x: 1.52,
    y: 0.76,
    z: -2.64,
  });
  const sensorPins = [];
  for (let i = 0; i < 5; i++) {
    sensorPins.push(
      new THREE.BoxGeometry(0.05, 0.1, 0.08).translate(1.3 + i * 0.11, 0.84, -2.74),
    );
  }
  addMesh(sensorLayer, mergePieces(sensorPins), sensorGoldMaterial, { noShadow: true });

  const flexMaterial = materials.gold.clone();
  flexMaterial.color.setHex(0xa9844f);
  flexMaterial.roughness = 0.55;
  flexMaterial.metalness = 0.6;
  decor(flexMaterial);
  addMesh(
    sensorLayer,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.32, 0.72, -2.92),
        new THREE.Vector3(-1.0, 0.68, -3.2),
        new THREE.Vector3(-0.55, 0.7, -3.35),
      ]),
      20,
      0.04,
      6,
      false,
    ),
    flexMaterial,
    { noShadow: true },
  );

  const sensorBracket = [];
  sensorBracket.push(new THREE.BoxGeometry(1.05, 0.06, 0.24).translate(2.5, 0.75, -3.9));
  for (const sx of [-1, 1]) {
    const head = createScrewHeadGeometry({ radius: 0.055, height: 0.03 });
    head.rotateX(-Math.PI / 2);
    head.translate(2.5 + sx * 0.44, 0.79, -3.9);
    sensorBracket.push(head);
  }
  addMesh(sensorLayer, mergePieces(sensorBracket), sensorChipMaterial);

  const sensorCornerScrews = [];
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const head = createScrewHeadGeometry({ radius: 0.065, height: 0.032 });
    head.rotateX(-Math.PI / 2);
    head.translate(0.1 + sx * 1.65, 0.548, -4.4 + sz * 1.65);
    sensorCornerScrews.push(head);
  }
  addMesh(sensorLayer, mergePieces(sensorCornerScrews), sensorGoldMaterial, { noShadow: true });

  const imuCrosshair = mergePieces([
    new THREE.BoxGeometry(0.42, 0.008, 0.012).translate(-2.6, 1.228, -2.9),
    new THREE.BoxGeometry(0.012, 0.008, 0.42).translate(-2.6, 1.228, -2.9),
  ]);
  addMesh(sensorLayer, imuCrosshair, sensorChipMaterial, { noShadow: true });

  const sensorAxisMaterial = etchedLabel(
    [{ text: "IMU-2  ·  X  Y  Z", size: 46, spacing: 8 }],
    { width: 320, height: 48, color: "#c8d6dc", opacity: 0.4 },
  );
  addMesh(sensorLayer, new THREE.PlaneGeometry(0.98, 0.13), sensorAxisMaterial, {
    x: -2.6,
    y: 1.229,
    z: -2.5,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  const arrayLabelMaterial = etchedLabel(
    [{ text: "OPTICAL ARRAY  ·  72 CH", size: 46, spacing: 6 }],
    { width: 384, height: 48, color: "#d2dee4", opacity: 0.38 },
  );
  addMesh(sensorLayer, new THREE.PlaneGeometry(1.3, 0.16), arrayLabelMaterial, {
    x: 0.1,
    y: 0.966,
    z: -3.07,
    rx: -Math.PI / 2,
    noShadow: true,
  });
  const fpaCalMaterial = etchedLabel(
    [{ text: "CAL 08·26", size: 44, spacing: 4 }],
    { width: 192, height: 48, color: "#8b979f", opacity: 0.62 },
  );
  const fpaIdMaterial = etchedLabel(
    [{ text: "SN 0942-A", size: 44, spacing: 4 }],
    { width: 192, height: 48, color: "#8b979f", opacity: 0.62 },
  );
  addMesh(sensorLayer, new THREE.PlaneGeometry(0.34, 0.085), fpaCalMaterial, {
    x: -0.94,
    y: 0.965,
    z: -3.09,
    rx: -Math.PI / 2,
    noShadow: true,
  });
  addMesh(sensorLayer, new THREE.PlaneGeometry(0.34, 0.085), fpaIdMaterial, {
    x: 1.14,
    y: 0.965,
    z: -3.09,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  await onStage?.(.57);

  // ---------------------------------------------------------------------------
  // Gimbal (dual-lens, single-side yoke)

  const gimbalLayer = layer("gimbal", [0, -6, 11.5], "vision", 0.4);
  const gimbalMaterial = materials.gimbalMetal;
  const cameraMaterial = materials.cameraBody;
  const gimbalIrisMaterial = materials.lensIris.clone();
  const gimbalDarkMaterial = materials.darkMagnesium.clone();
  const lensRimMaterial = materials.darkMagnesium.clone();
  lensRimMaterial.color.setHex(0x2e343a);
  lensRimMaterial.roughness = 0.55;
  lensRimMaterial.envMapIntensity = 0.72;
  const gimbalSeamMaterial = materials.seamDark.clone();
  const gimbalHeatMaterial = materials.heatSink.clone();
  const gimbalGearMaterial = materials.magnesium.clone();
  gimbalGearMaterial.color.setHex(0x8b939a);
  gimbalGearMaterial.roughness = 0.48;
  gimbalGearMaterial.envMapIntensity = 0.72;
  const lensTickMaterial = gimbalGearMaterial.clone();
  lensTickMaterial.color.setHex(0x6d767d);
  lensTickMaterial.roughness = 0.55;
  const irisBladeMaterial = new THREE.MeshStandardMaterial({
    color: 0xa2adb6,
    metalness: 1,
    roughness: 0.37,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
  });
  irisBladeMaterial.userData.noGlow = true;
  const lensCoatingMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x466a7d,
    metalness: 1,
    roughness: 0.14,
    clearcoat: 0.2,
    clearcoatRoughness: 0.12,
    iridescence: 1,
    iridescenceIOR: 1.8,
    iridescenceThicknessRange: [180, 640],
    envMapIntensity: 1.6,
  });
  lensCoatingMaterial.userData.noGlow = true;
  const gimbalGlassMaterial = materials.lensGlass.clone();
  gimbalGlassMaterial.color.setHex(0x122934);
  gimbalGlassMaterial.emissive = new THREE.Color(0x0b2230);
  gimbalGlassMaterial.emissiveIntensity = 1.15;
  decor(gimbalGlassMaterial);
  const cameraDiffuser = decor(materials.ledCyan.clone());
  cameraDiffuser.emissiveIntensity = 0.5;

  const yawBoss = pick(
    addMesh(gimbalLayer, new THREE.CylinderGeometry(1.12, 1.24, 0.9, 36, 1), gimbalMaterial, {
      y: -1.98,
      z: 7.45,
    }),
    "gimbal",
  );
  yawBoss.castShadow = true;
  addMesh(gimbalLayer, new THREE.CylinderGeometry(1.62, 1.7, 0.14, 40, 1), gimbalSeamMaterial, {
    y: -1.58,
    z: 7.45,
  });
  addMesh(gimbalLayer, new THREE.TorusGeometry(1.42, 0.06, 6, 20), gimbalDarkMaterial, {
    y: -1.5,
    z: 7.45,
    rx: Math.PI / 2,
  });

  const yokeGeometry = createBentBarGeometry({
    points: [
      [0, -2.22],
      [1.5, -2.48],
      [2.42, -3.5],
      [2.55, -4.85],
    ],
    width: 0.92,
    thickness: 0.3,
    bevel: 0.07,
  });
  const yoke = addMesh(gimbalLayer, yokeGeometry, gimbalMaterial, { z: 7.52 });
  yoke.castShadow = true;

  const yokePockets = (() => {
    const pieces = [];
    for (const [x, y, rz] of [
      [1.24, -2.63, -0.28],
      [1.52, -2.9, -0.46],
      [1.84, -3.27, -0.72],
      [2.08, -3.7, -0.98],
      [2.26, -4.14, -1.22],
      [2.38, -4.58, -1.46],
    ]) {
      const pocket = createRoundedRectGeometry(0.15, 0.46, 0.07, 0.03, 0.008);
      pocket.rotateZ(rz);
      pocket.translate(x, y, 7.69);
      pieces.push(pocket);
    }
    return mergePieces(pieces);
  })();
  addMesh(gimbalLayer, yokePockets, gimbalSeamMaterial, { noShadow: true });
  for (const [x, y] of [
    [0.92, -2.45],
    [2.42, -4.7],
  ]) {
    addMesh(
      gimbalLayer,
      createScrewHeadGeometry({ radius: 0.085, height: 0.045 }),
      gimbalDarkMaterial,
      { x, y, z: 7.68, noShadow: true },
    );
  }

  addMesh(gimbalLayer, new THREE.CylinderGeometry(0.7, 0.7, 0.62, 30, 1), gimbalMaterial, {
    x: 2.58,
    y: -4.95,
    z: 7.9,
    rz: Math.PI / 2,
  });
  addMesh(gimbalLayer, new THREE.CylinderGeometry(0.5, 0.52, 0.14, 26, 1), gimbalDarkMaterial, {
    x: 2.92,
    y: -4.95,
    z: 7.9,
    rz: Math.PI / 2,
  });
  addMesh(gimbalLayer, new THREE.CylinderGeometry(0.42, 0.46, 0.34, 24, 1), gimbalMaterial, {
    x: -2.36,
    y: -4.95,
    z: 8.05,
    rz: Math.PI / 2,
  });

  const pitchPivot = new THREE.Group();
  pitchPivot.position.set(0, -4.95, 8.35);
  gimbalLayer.add(pitchPivot);

  const cameraBodyMesh = pick(
    addMesh(pitchPivot, createRoundedRectGeometry(4.3, 3.05, 0.75, 2.9, 0.4), cameraMaterial),
    "gimbal",
  );
  cameraBodyMesh.castShadow = true;

  const cameraFace = createRoundedRectGeometry(3.94, 2.68, 0.62, 0.16, 0.06);
  addMesh(pitchPivot, cameraFace, gimbalIrisMaterial, { z: 1.48 });
  addMesh(
    pitchPivot,
    createRoundedRectRingGeometry(4.0, 2.78, 0.66, 0.055, 0.08, 0.015),
    lensRimMaterial,
    { z: 1.55 },
  );

  const lensSpecs = [
    { x: -1.02, radius: 0.9 },
    { x: 1.12, radius: 0.74 },
  ];
  for (const lens of lensSpecs) {
    addMesh(pitchPivot, new THREE.TorusGeometry(lens.radius, 0.055, 8, 22), lensRimMaterial, {
      x: lens.x,
      y: 0.1,
      z: 1.6,
      noShadow: true,
    });
    addMesh(pitchPivot, new THREE.CylinderGeometry(lens.radius * 0.86, lens.radius * 0.9, 0.12, 36, 1), gimbalIrisMaterial, {
      x: lens.x,
      y: 0.1,
      z: 1.62,
      rx: Math.PI / 2,
      noShadow: true,
    });
    addMesh(
      pitchPivot,
      new THREE.CylinderGeometry(lens.radius * 0.99, lens.radius * 1.07, 0.26, 44, 1, true).rotateX(Math.PI / 2),
      lensRimMaterial,
      {
        x: lens.x,
        y: 0.1,
        z: 1.72,
        noShadow: true,
      },
    );
    addMesh(
      pitchPivot,
      new THREE.TorusGeometry(lens.radius * 1.045, 0.035, 6, 22),
      lensRimMaterial,
      {
        x: lens.x,
        y: 0.1,
        z: 1.85,
        noShadow: true,
      },
    );
    addMesh(
      pitchPivot,
      new THREE.TorusGeometry(lens.radius * 1.04, 0.012, 4, 22),
      materials.magnesium,
      {
        x: lens.x,
        y: 0.1,
        z: 1.868,
        noShadow: true,
      },
    );
    addMesh(
      pitchPivot,
      new THREE.TorusGeometry(lens.radius * 0.84, 0.02, 4, 18),
      gimbalDarkMaterial,
      {
        x: lens.x,
        y: 0.1,
        z: 1.83,
        noShadow: true,
      },
    );
    // Coated front element seated inside the barrel, with a recessed
    // aperture ring behind it so the optic never reads as an open tube.
    const frontGlass = new THREE.SphereGeometry(lens.radius * 0.8, 20, 12);
    frontGlass.scale(1, 1, 0.08);
    addMesh(pitchPivot, frontGlass, gimbalGlassMaterial, {
      x: lens.x,
      y: 0.1,
      z: 1.78,
      noShadow: true,
    });
    addMesh(
      pitchPivot,
      new THREE.TorusGeometry(lens.radius * 0.78, 0.026, 6, 20),
      gimbalDarkMaterial,
      {
        x: lens.x,
        y: 0.1,
        z: 1.7,
        noShadow: true,
      },
    );
    const apertureBlades = [];
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * TAU;
      const blade = new THREE.BoxGeometry(lens.radius * 0.09, lens.radius * 0.46, 0.03);
      blade.rotateZ(angle + 0.16);
      blade.translate(
        lens.x + Math.cos(angle) * lens.radius * 0.53,
        0.1 + Math.sin(angle) * lens.radius * 0.53,
        1.694,
      );
      apertureBlades.push(blade);
    }
    addMesh(pitchPivot, mergePieces(apertureBlades), irisBladeMaterial, { noShadow: true });
    addMesh(
      pitchPivot,
      new THREE.CylinderGeometry(lens.radius * 0.2, lens.radius * 0.22, 0.022, 28, 1).rotateX(Math.PI / 2),
      gimbalDarkMaterial,
      { x: lens.x, y: 0.1, z: 1.701, noShadow: true },
    );
    addMesh(
      pitchPivot,
      new THREE.TorusGeometry(lens.radius * 0.34, 0.012, 4, 20),
      materials.machinedTrim,
      { x: lens.x, y: 0.1, z: 1.703, noShadow: true },
    );
    addMesh(
      pitchPivot,
      new THREE.TorusGeometry(lens.radius * 0.4, 0.016, 6, 34),
      gimbalDarkMaterial,
      { x: lens.x, y: 0.1, z: 1.7, noShadow: true },
    );
    const baffleRings = [];
    for (const [ratio, z] of [
      [0.56, 1.652],
      [0.4, 1.642],
      [0.25, 1.632],
    ]) {
      baffleRings.push(
        new THREE.TorusGeometry(lens.radius * ratio, 0.013, 5, 36).translate(
          lens.x,
          0.1,
          z,
        ),
      );
    }
    addMesh(pitchPivot, mergePieces(baffleRings), irisBladeMaterial, { noShadow: true });
    const coatingGlint = new THREE.TorusGeometry(lens.radius * 0.63, 0.016, 4, 18, 1.3);
    coatingGlint.rotateZ(1.95);
    coatingGlint.translate(lens.x, 0.1, 1.821);
    addMesh(pitchPivot, coatingGlint, lensCoatingMaterial, { noShadow: true });
  }
  // Fine-knurled focus collars, filter threads and engraved focal scales make
  // each lens read as a serviceable optical assembly rather than a sealed pod.
  const lensScaleLabels = ["1:1.7  ·  24 mm", "1:2.8  ·  50 mm"];
  lensSpecs.forEach((lens, lensIndex) => {
    const ringRadius = lens.radius * 1.085;
    const collar = new THREE.CylinderGeometry(
      ringRadius + 0.012,
      ringRadius + 0.012,
      0.16,
      64,
      1,
      true,
    ).rotateX(Math.PI / 2);
    addMesh(pitchPivot, collar, gimbalDarkMaterial, {
      x: lens.x,
      y: 0.1,
      z: 1.735,
      noShadow: true,
    });
    const ribs = [];
    for (let i = 0; i < 72; i++) {
      const angle = (i / 72) * TAU;
      const rib = new THREE.BoxGeometry(0.026, 0.02, 0.115);
      rib.rotateZ(angle);
      rib.translate(
        lens.x + Math.cos(angle) * ringRadius,
        0.1 + Math.sin(angle) * ringRadius,
        1.755,
      );
      ribs.push(rib);
    }
    addMesh(pitchPivot, mergePieces(ribs), gimbalGearMaterial, { noShadow: true });

    const threads = [];
    for (const z of [1.795, 1.812, 1.829]) {
      threads.push(
        new THREE.TorusGeometry(lens.radius * 1.045, 0.009, 4, 48).translate(
          lens.x,
          0.1,
          z,
        ),
      );
    }
    addMesh(pitchPivot, mergePieces(threads), gimbalDarkMaterial, { noShadow: true });

    const ticks = [];
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * TAU;
      const tick = new THREE.BoxGeometry(i % 4 === 0 ? 0.09 : 0.055, 0.013, 0.012);
      tick.rotateZ(angle);
      tick.translate(
        lens.x + Math.cos(angle) * lens.radius * 1.18,
        0.1 + Math.sin(angle) * lens.radius * 1.18,
        1.565,
      );
      ticks.push(tick);
    }
    addMesh(pitchPivot, mergePieces(ticks), lensTickMaterial, { noShadow: true });
    addMesh(
      pitchPivot,
      new THREE.BoxGeometry(0.02, 0.085, 0.012),
      paintMarkMaterial,
      {
        x: lens.x,
        y: 0.1 + lens.radius * 1.28,
        z: 1.566,
        noShadow: true,
      },
    );

    addMesh(
      pitchPivot,
      new THREE.BoxGeometry(0.15, 0.17, 0.09),
      gimbalGearMaterial,
      { x: lens.x + lens.radius * 1.12, y: 0.1, z: 1.72, noShadow: true },
    );
    addMesh(
      pitchPivot,
      createScrewHeadGeometry({ radius: 0.078, height: 0.055 }).rotateY(Math.PI / 2),
      gimbalDarkMaterial,
      { x: lens.x + lens.radius * 1.13, y: 0.1, z: 1.72, noShadow: true },
    );

    const scaleY = 0.1 - lens.radius * 1.18 - 0.14;
    addMesh(
      pitchPivot,
      createRoundedRectGeometry(0.94, 0.15, 0.05, 0.03, 0.008),
      gimbalSeamMaterial,
      { x: lens.x, y: scaleY, z: 1.566, noShadow: true },
    );
    const scaleMaterial = etchedLabel(
      [{ text: lensScaleLabels[lensIndex], size: 50, spacing: 5 }],
      { width: 320, height: 48, color: "#b8c5ce", opacity: 0.46 },
    );
    addMesh(pitchPivot, new THREE.PlaneGeometry(0.8, 0.12), scaleMaterial, {
      x: lens.x,
      y: scaleY,
      z: 1.584,
      noShadow: true,
    });
    for (const angle of [2.35, 4.05]) {
      addMesh(
        pitchPivot,
        new THREE.CylinderGeometry(0.024, 0.024, 0.026, 6, 1).rotateX(Math.PI / 2),
        gimbalGearMaterial,
        {
          x: lens.x + Math.cos(angle) * (ringRadius + 0.014),
          y: 0.1 + Math.sin(angle) * (ringRadius + 0.014),
          z: 1.812,
          noShadow: true,
        },
      );
    }

    // Cine-style focus throw lever: a rounded tab tangent to the knurled
    // collar, pinned through a machined boss with a gold service screw.
    const focusAngle = lens.radius > 0.8 ? -0.62 : -2.42;
    const focusR = ringRadius + 0.035;
    const focusX = lens.x + Math.cos(focusAngle) * focusR;
    const focusY = 0.1 + Math.sin(focusAngle) * focusR;
    const focusLever = createRoundedRectGeometry(0.32, 0.095, 0.025, 0.045, 0.014);
    focusLever.rotateZ(focusAngle + Math.PI / 2);
    focusLever.translate(
      lens.x + Math.cos(focusAngle) * (focusR + 0.075),
      0.1 + Math.sin(focusAngle) * (focusR + 0.075),
      1.756,
    );
    addMesh(pitchPivot, focusLever, gimbalDarkMaterial, { noShadow: true });
    const focusTip = createRoundedRectGeometry(0.1, 0.055, 0.02, 0.014, 0.004);
    focusTip.rotateZ(focusAngle + Math.PI / 2);
    focusTip.translate(
      lens.x + Math.cos(focusAngle) * (focusR + 0.075) - Math.sin(focusAngle) * 0.1,
      0.1 + Math.sin(focusAngle) * (focusR + 0.075) + Math.cos(focusAngle) * 0.1,
      1.783,
    );
    addMesh(pitchPivot, focusTip, paintMarkMaterial, { noShadow: true });
    addMesh(
      pitchPivot,
      new THREE.CylinderGeometry(0.062, 0.07, 0.05, 18, 1).rotateX(Math.PI / 2),
      gimbalGearMaterial,
      { x: focusX, y: focusY, z: 1.792, noShadow: true },
    );
    addMesh(
      pitchPivot,
      new THREE.CylinderGeometry(0.022, 0.022, 0.016, 6, 1).rotateX(Math.PI / 2),
      materials.gold,
      { x: focusX, y: focusY, z: 1.82, noShadow: true },
    );
  });

  for (const [sx, sy] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    addMesh(
      pitchPivot,
      createScrewHeadGeometry({ radius: 0.075, height: 0.035 }),
      gimbalDarkMaterial,
      {
        x: sx * 1.72,
        y: 0.1 + sy * 1.12,
        z: 1.56,
        noShadow: true,
      },
    );
    addMesh(
      pitchPivot,
      new THREE.CylinderGeometry(0.033, 0.033, 0.018, 6, 1).rotateX(Math.PI / 2),
      gimbalDarkMaterial,
      {
        x: sx * 1.72,
        y: 0.1 + sy * 1.12,
        z: 1.597,
        noShadow: true,
      },
    );
  }

  // Service cluster above the optics: recording status strip, mode wheel,
  // power inlet and a diagnostic header fill the upper bezel.
  addMesh(
    pitchPivot,
    createRoundedRectGeometry(0.72, 0.09, 0.03, 0.022, 0.006),
    gimbalDarkMaterial,
    { x: -0.08, y: 1.25, z: 1.566, noShadow: true },
  );
  const statusLedCyan = decor(materials.ledCyan.clone());
  const statusLedAmber = decor(materials.ledAmber.clone());
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.017, 0.017, 0.016, 10, 1).rotateX(Math.PI / 2),
    statusLedCyan,
    { x: -0.34, y: 1.25, z: 1.579, noShadow: true },
  );
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.014, 0.014, 0.016, 10, 1).rotateX(Math.PI / 2),
    statusLedAmber,
    { x: -0.28, y: 1.25, z: 1.579, noShadow: true },
  );
  const statusLabelMaterial = etchedLabel(
    [{ text: "REC 8K  ·  60P", size: 38, spacing: 5 }],
    { width: 256, height: 36, color: "#a9c7d6", opacity: 0.52 },
  );
  addMesh(pitchPivot, new THREE.PlaneGeometry(0.36, 0.058), statusLabelMaterial, {
    x: 0.06,
    y: 1.25,
    z: 1.58,
    noShadow: true,
  });

  const modeWheelX = 1.55;
  const modeWheelY = 1.06;
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.115, 0.125, 0.06, 24, 1).rotateX(Math.PI / 2),
    gimbalGearMaterial,
    { x: modeWheelX, y: modeWheelY, z: 1.6 },
  );
  const modeKnurl = [];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * TAU;
    const rib = new THREE.BoxGeometry(0.012, 0.026, 0.026);
    rib.rotateZ(angle);
    rib.translate(
      modeWheelX + Math.cos(angle) * 0.12,
      modeWheelY + Math.sin(angle) * 0.12,
      1.6,
    );
    modeKnurl.push(rib);
  }
  addMesh(pitchPivot, mergePieces(modeKnurl), gimbalGearMaterial, { noShadow: true });
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.072, 0.08, 0.05, 18, 1).rotateX(Math.PI / 2),
    gimbalDarkMaterial,
    { x: modeWheelX, y: modeWheelY, z: 1.63 },
  );
  addMesh(
    pitchPivot,
    new THREE.BoxGeometry(0.014, 0.048, 0.01),
    paintMarkMaterial,
    { x: modeWheelX, y: modeWheelY + 0.042, z: 1.658, noShadow: true },
  );

  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.125, 0.135, 0.05, 22, 1).rotateX(Math.PI / 2),
    gimbalGearMaterial,
    { x: -1.62, y: -1.18, z: 1.578 },
  );
  addMesh(
    pitchPivot,
    new THREE.TorusGeometry(0.115, 0.018, 6, 28),
    materials.machinedTrim,
    { x: -1.62, y: -1.18, z: 1.605, noShadow: true },
  );
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.088, 0.088, 0.045, 20, 1).rotateX(Math.PI / 2),
    gimbalDarkMaterial,
    { x: -1.62, y: -1.18, z: 1.61 },
  );
  for (const dy of [-0.032, 0.032]) {
    addMesh(
      pitchPivot,
      new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8, 1).rotateX(Math.PI / 2),
      materials.gold,
      { x: -1.62, y: -1.18 + dy, z: 1.632, noShadow: true },
    );
  }

  addMesh(
    pitchPivot,
    createRoundedRectGeometry(0.5, 0.11, 0.03, 0.02, 0.006),
    gimbalDarkMaterial,
    { x: 0, y: -1.235, z: 1.566, noShadow: true },
  );
  const diagPins = [];
  for (const px of [-0.17, -0.1, -0.03]) {
    for (const py of [-1.215, -1.255]) {
      diagPins.push(
        new THREE.CylinderGeometry(0.015, 0.015, 0.022, 8, 1)
          .rotateX(Math.PI / 2)
          .translate(px, py, 1.58),
      );
    }
  }
  addMesh(pitchPivot, mergePieces(diagPins), materials.gold, { noShadow: true });
  const diagLabelMaterial = etchedLabel(
    [{ text: "DIAG", size: 40, spacing: 7 }],
    { width: 160, height: 40, color: "#a8b8c2", opacity: 0.5 },
  );
  addMesh(pitchPivot, new THREE.PlaneGeometry(0.18, 0.05), diagLabelMaterial, {
    x: 0.13,
    y: -1.235,
    z: 1.578,
    noShadow: true,
  });
  addMesh(
    pitchPivot,
    createRoundedRectRingGeometry(4.35, 3.1, 0.78, 0.032, 0.06, 0.012),
    gimbalSeamMaterial,
    { z: -0.28 },
  );
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.094, 0.1, 0.026, 24, 1).rotateX(Math.PI / 2),
    gimbalDarkMaterial,
    { x: 0.48, y: 1.25, z: 1.572, noShadow: true },
  );
  addMesh(
    pitchPivot,
    new THREE.TorusGeometry(0.078, 0.012, 6, 30),
    materials.machinedTrim,
    { x: 0.48, y: 1.25, z: 1.592, noShadow: true },
  );
  addMesh(pitchPivot, new THREE.CylinderGeometry(0.054, 0.054, 0.045, 12, 1), cameraDiffuser, {
    x: 0.48,
    y: 1.25,
    z: 1.579,
    rx: Math.PI / 2,
    noShadow: true,
  });
  const gimbalLabelMaterial = new THREE.MeshBasicMaterial({
    map: createTextTexture({
      lines: [{ text: "VX-9  ·  DUAL OPTIC", size: 46, spacing: 9 }],
      width: 224,
      height: 32,
      color: "#96a6b2",
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.36,
  });
  addMesh(pitchPivot, new THREE.PlaneGeometry(1.12, 0.16), gimbalLabelMaterial, {
    y: -1.02,
    z: 1.572,
    noShadow: true,
  });

  const cameraVents = createVentSlotGeometry({ slots: 4, length: 1.9, width: 0.13, spacing: 0.32, depth: 0.2 });
  addMesh(pitchPivot, cameraVents, gimbalIrisMaterial, {
    y: 1.54,
    z: -0.5,
    rx: -Math.PI / 2,
    noShadow: true,
  });
  const rearFins = [];
  for (let i = 0; i < 5; i++) {
    rearFins.push(new THREE.BoxGeometry(0.08, 1.9, 0.22).translate(-0.8 + i * 0.4, -0.05, -1.5));
  }
  addMesh(pitchPivot, mergePieces(rearFins), gimbalHeatMaterial);

  // Connector bay on the outboard face, opposite the pitch bearing.
  const sidePortMaterial = decor(materials.gasket.clone());
  const portPlate = addMesh(
    pitchPivot,
    new THREE.BoxGeometry(0.07, 0.9, 1.5),
    gimbalDarkMaterial,
    { x: 2.16, y: 0.42, z: 0.42 },
  );
  portPlate.castShadow = false;
  addMesh(pitchPivot, new THREE.BoxGeometry(0.05, 0.28, 0.52), sidePortMaterial, {
    x: 2.21,
    y: 0.52,
    z: 0.28,
  });
  addMesh(pitchPivot, new THREE.BoxGeometry(0.05, 0.16, 0.34), sidePortMaterial, {
    x: 2.21,
    y: 0.2,
    z: 0.62,
  });
  for (const z of [0.12, 0.76]) {
    addMesh(
      pitchPivot,
      createScrewHeadGeometry({ radius: 0.06, height: 0.03 }).rotateY(Math.PI / 2),
      materials.magnesium,
      { x: 2.21, y: 0.85, z, noShadow: true },
    );
  }

  // Slack harness loop from the yoke down to the camera cage.
  addMesh(
    gimbalLayer,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.18, -2.72, 7.8),
        new THREE.Vector3(0.45, -3.02, 7.42),
        new THREE.Vector3(-0.75, -2.86, 7.5),
        new THREE.Vector3(-1.62, -3.12, 7.76),
        new THREE.Vector3(-1.28, -3.4, 8.05),
      ]),
      56,
      0.045,
      8,
      false,
    ),
    armCableMaterial,
  );
  for (const [x, y, z] of [
    [-1.3, -3.35, 8.02],
    [0.15, -2.98, 7.52],
  ]) {
    addMesh(
      gimbalLayer,
      new THREE.TorusGeometry(0.062, 0.018, 6, 18),
      armClampMaterial,
      { x, y, z, rx: Math.PI / 2 },
    );
  }

  const pitchBoltRing = (() => {
    const pieces = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU + 0.36;
      const head = createScrewHeadGeometry({ radius: 0.07, height: 0.03 });
      head.rotateY(Math.PI / 2);
      head.translate(2.99, -4.95 + Math.cos(angle) * 0.56, 7.9 + Math.sin(angle) * 0.56);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  addMesh(gimbalLayer, pitchBoltRing, materials.magnesium, {});

  const yawBoltRing = (() => {
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + 0.2;
      const head = createScrewHeadGeometry({ radius: 0.08, height: 0.035 });
      head.rotateX(Math.PI / 2);
      head.translate(Math.cos(angle) * 1.02, -2.46, 7.45 + Math.sin(angle) * 1.02);
      pieces.push(head);
    }
    return mergePieces(pieces);
  })();
  addMesh(gimbalLayer, yawBoltRing, materials.magnesium, {});

  // Pitch bearing scale and centre cap on the outboard cover.
  const pitchTicks = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const tick = new THREE.BoxGeometry(0.018, i % 3 === 0 ? 0.13 : 0.08, 0.03);
    tick.rotateX(angle);
    tick.translate(
      3.005,
      -4.95 + Math.cos(angle) * 0.4,
      7.9 + Math.sin(angle) * 0.4,
    );
    pitchTicks.push(tick);
  }
  addMesh(gimbalLayer, mergePieces(pitchTicks), materials.machinedTrim, { noShadow: true });
  addMesh(gimbalLayer, new THREE.BoxGeometry(0.03, 0.17, 0.055), materials.machinedTrim, {
    x: 3.015,
    y: -4.51,
    z: 7.9,
    noShadow: true,
  });
  addMesh(
    gimbalLayer,
    new THREE.CylinderGeometry(0.14, 0.14, 0.05, 6, 1).rotateZ(Math.PI / 2),
    gimbalDarkMaterial,
    { x: 3.015, y: -4.95, z: 7.9 },
  );

  // Flexible damping collar on the opposite pitch bearing.
  const dampingMaterial = decor(materials.rubberSkid.clone());
  for (const x of [-2.28, -2.36, -2.44]) {
    addMesh(
      gimbalLayer,
      new THREE.TorusGeometry(0.48, 0.045, 8, 28).rotateY(Math.PI / 2),
      dampingMaterial,
      { x, y: -4.95, z: 8.05, noShadow: true },
    );
  }
  addMesh(
    gimbalLayer,
    new THREE.TorusGeometry(0.5, 0.03, 8, 28).rotateY(Math.PI / 2),
    materials.machinedTrim,
    { x: -2.22, y: -4.95, z: 8.05 },
  );

  // Secondary sealed connector low on the side of the camera cage.
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.2, 0.22, 0.16, 20, 1).rotateZ(Math.PI / 2),
    gimbalDarkMaterial,
    { x: 2.2, y: -0.68, z: 0.55 },
  );
  addMesh(
    pitchPivot,
    new THREE.TorusGeometry(0.17, 0.025, 8, 22).rotateY(Math.PI / 2),
    materials.machinedTrim,
    { x: 2.29, y: -0.68, z: 0.55, noShadow: true },
  );
  addMesh(
    pitchPivot,
    new THREE.CylinderGeometry(0.09, 0.09, 0.1, 6, 1).rotateZ(Math.PI / 2),
    materials.gold,
    { x: 2.3, y: -0.68, z: 0.55, noShadow: true },
  );

  // ---------------------------------------------------------------------------
  // Obstacle avoidance (nose visor and side fisheyes)

  const avoidanceLayer = layer("avoidance", [0, 3, 12], "vision", 0.4);
  const noseGlassMaterial = materials.cameraBody.clone();
  const noseCapMaterial = materials.capDark.clone();
  const noseMetalMaterial = materials.matteHardware.clone();
  const noseLensMaterial = materials.cameraLens.clone();
  const noseIrisMaterial = materials.lensIris.clone();
  const sideSensorMaterial = materials.matteHardware.clone();

  const noseMask = pick(
    addMesh(
      avoidanceLayer,
      createHullGeometry({
        sections: sectionsBetween(9.95, 10.55),
        mode: "full",
        arcSegments: 20,
      }),
      noseGlassMaterial,
    ),
    "avoidance",
  );
  noseMask.castShadow = true;

  const noseRearCap = addMesh(
    avoidanceLayer,
    createHullCapGeometry({ section: sectionOf(9.95), mode: "full", arcSegments: 32 }),
    noseCapMaterial,
    { noShadow: true },
  );
  noseRearCap.userData.hideWhenSectioned = true;
  addMesh(
    avoidanceLayer,
    createHullCapGeometry({ section: sectionOf(10.55), mode: "full", arcSegments: 32 }),
    noseCapMaterial,
    { noShadow: true },
  );

  for (const sx of [-1, 1]) {
    internal(
      addMesh(avoidanceLayer, new THREE.CylinderGeometry(0.3, 0.33, 0.2, 30, 1), noseMetalMaterial, {
        x: 1.08 * sx,
        y: 0.6,
        z: 10.5,
        rx: Math.PI / 2,
      }),
    );
    internal(
      addMesh(avoidanceLayer, new THREE.TorusGeometry(0.3, 0.035, 8, 36), noseMetalMaterial, {
        x: 1.08 * sx,
        y: 0.6,
        z: 10.61,
        noShadow: true,
      }),
    );
    internal(
      addMesh(avoidanceLayer, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 30, 1), noseLensMaterial, {
        x: 1.08 * sx,
        y: 0.6,
        z: 10.64,
        rx: Math.PI / 2,
        noShadow: true,
      }),
    );
  }

  internal(
    addMesh(avoidanceLayer, createRoundedRectGeometry(0.78, 0.38, 0.12, 0.1).rotateX(Math.PI / 2), noseIrisMaterial, {
      y: -0.08,
      z: 10.61,
    }),
  );
  internal(
    addMesh(avoidanceLayer, new THREE.BoxGeometry(0.3, 0.035, 0.02), noseLensMaterial, {
      x: 0.18,
      y: -0.08,
      z: 10.66,
      noShadow: true,
    }),
  );

  for (const sx of [-1, 1]) {
    const z = 3.6;
    const sample = hullSample(z);
    const y = 0.62;
    const ratio = y / sample.top;
    const x = sample.a * Math.pow(1 - Math.pow(Math.min(0.99, ratio), HULL_EXPONENT), 1 / HULL_EXPONENT);
    const housing = pick(
      addMesh(avoidanceLayer, new THREE.CylinderGeometry(0.36, 0.4, 0.3, 26, 1), sideSensorMaterial, {
        x: (x + 0.02) * sx,
        y,
        z,
        rz: Math.PI / 2,
      }),
      "avoidance",
    );
    housing.castShadow = true;
    addMesh(avoidanceLayer, new THREE.SphereGeometry(0.27, 22, 14, 0, TAU, 0, Math.PI / 2), noseLensMaterial, {
      x: (x + 0.17) * sx,
      y,
      z,
      rz: sx > 0 ? -Math.PI / 2 : Math.PI / 2,
      noShadow: true,
    });
  }

  // ---------------------------------------------------------------------------
  // Belly (bottom shell, downward vision and landing pads)

  const bellyLayer = layer("belly", [0, -10, 0], "structure", 0.35);
  const bellyMaterial = materials.bellyGraphite;
  const bellyCapMaterial = materials.capDark.clone();
  const grilleMaterial = decor(materials.holeShadow.clone());
  const skidMaterial = materials.rubberSkid;
  const downGlassMaterial = materials.lensGlass.clone();
  const downRingMaterial = materials.matteFastener.clone();
  const downIrisMaterial = materials.lensIris.clone();
  const downLedMaterial = decor(materials.ledAmber.clone());
  const portMaterial = decor(materials.screwSlot.clone());

  const bellyShell = pick(
    addMesh(
      bellyLayer,
      createHullGeometry({
        sections: sectionsBetween(-11.05, 9.95),
        mode: "bottom",
        arcSegments: 28,
      }),
      bellyMaterial,
    ),
    "belly",
  );
  bellyShell.castShadow = true;

  addMesh(
    bellyLayer,
    createHullCapGeometry({ section: sectionOf(-11.05), mode: "bottom", arcSegments: 46 }),
    bellyCapMaterial,
    { noShadow: true },
  );
  addMesh(
    bellyLayer,
    createHullCapGeometry({ section: sectionOf(9.95), mode: "bottom", arcSegments: 46 }),
    bellyCapMaterial,
    { noShadow: true },
  );

  for (const sx of [-1, 1]) {
    const housing = addMesh(
      bellyLayer,
      new THREE.CylinderGeometry(0.58, 0.5, 0.18, 28, 1),
      materials.sensorHousing,
      {
        x: 1.45 * sx,
        y: -1.76,
        z: 3.4,
      },
    );
    const ring = addMesh(bellyLayer, new THREE.TorusGeometry(0.5, 0.035, 8, 32), downRingMaterial, {
      x: 1.45 * sx,
      y: -1.85,
      z: 3.4,
      rx: Math.PI / 2,
      noShadow: true,
    });
    const glass = addMesh(
      bellyLayer,
      new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28, 1),
      downGlassMaterial,
      {
        x: 1.45 * sx,
        y: -1.86,
        z: 3.4,
        noShadow: true,
      },
    );
    const led = addMesh(
      bellyLayer,
      new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12, 1),
      downLedMaterial,
      {
        x: 2.35 * sx,
        y: -1.83,
        z: 3.9,
        noShadow: true,
      },
    );
    for (const piece of [housing, ring, glass, led]) {
      piece.userData.hideWhenSectioned = true;
    }
  }

  const downIris = addMesh(
    bellyLayer,
    createRoundedRectGeometry(0.92, 0.5, 0.14, 0.08).rotateX(Math.PI / 2),
    downIrisMaterial,
    {
      y: -1.83,
      z: 1.15,
    },
  );
  downIris.userData.hideWhenSectioned = true;

  for (const sx of [-1, 1]) {
    const slots = [];
    for (let i = 0; i < 3; i++) {
      slots.push(new THREE.BoxGeometry(0.08, 0.2, 1.05).translate(0, 0, -0.75 + i * 0.75));
    }
    const grille = addMesh(bellyLayer, mergePieces(slots), grilleMaterial, {
      x: 5.42 * sx,
      y: -0.95,
      z: -3.1,
      noShadow: true,
    });
    grille.rotation.z = sx > 0 ? 0 : Math.PI;
  }

  const bellyScrews = [];
  for (const [x, z] of [
    [3.2, -6.6],
    [-3.2, -6.6],
    [2.6, 5.4],
    [-2.6, 5.4],
  ]) {
    const head = createScrewHeadGeometry({ radius: 0.18, height: 0.06 });
    head.rotateX(Math.PI / 2);
    head.translate(x, -1.72, z);
    bellyScrews.push(head);
  }
  addMesh(bellyLayer, mergePieces(bellyScrews), downRingMaterial);

  addMesh(bellyLayer, createRoundedRectGeometry(1.8, 1.0, 0.22, 0.16), skidMaterial, {
    x: 0,
    y: -0.6,
    z: -10.95,
    rx: 0,
    ry: Math.PI,
  });
  addMesh(bellyLayer, new THREE.BoxGeometry(0.82, 0.16, 0.05), portMaterial, {
    x: 0,
    y: -0.55,
    z: -11.06,
    noShadow: true,
  });
  addMesh(bellyLayer, new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10, 1), downLedMaterial, {
    x: -0.62,
    y: -0.3,
    z: -11.03,
    rx: Math.PI / 2,
    noShadow: true,
  });

  for (const sx of [-1, 1]) {
    internal(strut(bellyLayer, [3.35 * sx, -1.55, -6.0], [3.72 * sx, -2.42, -6.5], 0.24, skidMaterial));
    const foot = internal(
      addMesh(
        bellyLayer,
        new THREE.SphereGeometry(0.38, 18, 12),
        skidMaterial,
        { x: 3.72 * sx, y: -2.46, z: -6.5 },
      ),
    );
    foot.scale.set(1.15, 0.5, 1.35);

    internal(
      addMesh(bellyLayer, new THREE.SphereGeometry(0.3, 16, 10), skidMaterial, {
        x: 2.75 * sx,
        y: -1.55,
        z: 5.35,
      }),
    );
  }

  // ---------------------------------------------------------------------------
  // Exterior panel work: shell split lines, hatch borders, bezels and antennas

  const hullWidthAt = (z, y) => {
    const sample = hullSample(z);
    const ratio = Math.min(0.9995, Math.abs(y) / sample.top);
    return sample.a * Math.pow(1 - Math.pow(ratio, HULL_EXPONENT), 1 / HULL_EXPONENT);
  };

  const seamLine = (parent, points, radius, material, segments = 96) => {
    const geometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      Math.max(24, Math.min(segments, points.length * 4)),
      radius,
      6,
      false,
    );
    return addMesh(parent, geometry, material, { noShadow: true });
  };

  const sideLine = (parent, z0, z1, y, radius, material, side, steps = 46) => {
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const z = THREE.MathUtils.lerp(z0, z1, i / steps);
      const height = typeof y === "function" ? y(z) : y;
      const x = hullWidthAt(z, height) * side;
      points.push(new THREE.Vector3(x, height, z));
    }
    return seamLine(parent, points, radius, material, 150);
  };

  const topArc = (parent, z, x0, x1, radius, material, lift = 0.012) => {
    const points = [];
    for (let i = 0; i <= 28; i++) {
      const x = THREE.MathUtils.lerp(x0, x1, i / 28);
      points.push(new THREE.Vector3(x, topY(z, x) + lift, z));
    }
    return seamLine(parent, points, radius, material, 80);
  };

  const seamPanelCanopy = decor(materials.seamDark.clone());
  const seamPanelBattery = decor(materials.seamDark.clone());
  const trimCanopy = materials.matteHardware.clone();
  const trimBattery = materials.matteHardware.clone();
  const gasketCanopy = decor(materials.gasket.clone());
  const gasketBattery = decor(materials.gasket.clone());

  // Split line where the upper and lower shells meet, kept as a recessed dark
  // gasket seam rather than a bright metal rub strip.
  for (const side of [-1, 1]) {
    sideLine(canopyLayer, 1.62, 9.82, 0.02, 0.052, gasketCanopy, side);
    sideLine(canopyLayer, 1.62, 9.6, (z) => hullSample(z).top * 0.55, 0.022, seamPanelCanopy, side);
    sideLine(batteryLayer, -10.92, 1.36, 0.02, 0.052, gasketBattery, side);
    sideLine(batteryLayer, -10.7, 1.3, (z) => hullSample(z).top * 0.55, 0.022, seamPanelBattery, side);
  }

  // Body seam ahead of the battery pack.
  topArc(canopyLayer, 1.5, -5.9, 5.9, 0.03, seamPanelCanopy, 0.02);
  topArc(batteryLayer, 1.56, -5.9, 5.9, 0.024, seamPanelBattery, 0.024);

  // Flush avionics service bays on both flanks, each closed by a quarter-turn
  // latch with a status LED beside it.
  const sidePanelScrews = [];
  for (const side of [-1, 1]) {
    sideLine(canopyLayer, 2.45, 4.55, 0.98, 0.018, seamPanelCanopy, side);
    sideLine(canopyLayer, 2.45, 4.55, 0.56, 0.018, seamPanelCanopy, side);
    for (const z of [2.45, 4.55]) {
      const points = [];
      for (let i = 0; i <= 16; i++) {
        const y = THREE.MathUtils.lerp(0.56, 0.98, i / 16);
        points.push(new THREE.Vector3(hullWidthAt(z, y) * side, y, z));
      }
      seamLine(canopyLayer, points, 0.018, seamPanelCanopy, 44);
    }
    for (const z of [2.62, 4.38]) {
      for (const y of [0.65, 0.89]) {
        const head = createScrewHeadGeometry({ radius: 0.05, height: 0.028 });
        head.rotateZ((-side * Math.PI) / 2);
        head.translate(side * (hullWidthAt(z, y) + 0.006), y, z);
        sidePanelScrews.push(head);
      }
    }
    const latchX = side * (hullWidthAt(3.5, 0.77) + 0.012);
    addMesh(
      canopyLayer,
      new THREE.CylinderGeometry(0.17, 0.178, 0.045, 26, 1).rotateZ(Math.PI / 2),
      materials.darkMagnesium,
      { x: latchX, y: 0.77, z: 3.5 },
    );
    addMesh(
      canopyLayer,
      new THREE.TorusGeometry(0.155, 0.017, 6, 30).rotateY(Math.PI / 2),
      materials.matteHardware,
      { x: latchX + side * 0.031, y: 0.77, z: 3.5, noShadow: true },
    );
    const latchSlot = new THREE.BoxGeometry(0.018, 0.19, 0.04);
    latchSlot.rotateX(side * 0.62);
    addMesh(canopyLayer, latchSlot, materials.matteHardware, {
      x: latchX + side * 0.033,
      y: 0.77,
      z: 3.5,
      noShadow: true,
    });
    addMesh(
      canopyLayer,
      new THREE.CylinderGeometry(0.026, 0.026, 0.024, 10, 1).rotateZ(Math.PI / 2),
      decor(materials.ledAmber.clone()),
      {
        x: side * (hullWidthAt(3.92, 0.9) + 0.016),
        y: 0.9,
        z: 3.92,
        noShadow: true,
      },
    );
  }
  addMesh(canopyLayer, mergePieces(sidePanelScrews), materials.matteFastener, { noShadow: true });

  // Battery hatch outline with four captive fasteners.
  const hatchX = 3.2;
  const hatchZ0 = -9.1;
  const hatchZ1 = -2.1;
  for (const side of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 44; i++) {
      const z = THREE.MathUtils.lerp(hatchZ0, hatchZ1, i / 44);
      points.push(new THREE.Vector3(hatchX * side, topY(z, hatchX * side) + 0.012, z));
    }
    seamLine(batteryLayer, points, 0.026, seamPanelBattery, 100);
  }
  topArc(batteryLayer, hatchZ0, -hatchX, hatchX, 0.026, seamPanelBattery, 0.012);
  topArc(batteryLayer, hatchZ1, -hatchX, hatchX, 0.026, seamPanelBattery, 0.012);

  const hatchScrewMaterial = materials.matteFastener.clone();
  const hatchScrewSlotMaterial = decor(materials.screwSlot.clone());
  const hatchHeads = [];
  const hatchSlots = [];
  for (const sx of [-1, 1]) {
    for (const z of [hatchZ0 + 0.45, hatchZ1 - 0.45]) {
      const x = sx * (hatchX - 0.38);
      const y = topY(z, x) + 0.02;
      const head = createScrewHeadGeometry({ radius: 0.17, height: 0.06 });
      head.translate(x, y, z);
      hatchHeads.push(head);
      hatchSlots.push(new THREE.BoxGeometry(0.22, 0.02, 0.032).translate(x, y + 0.062, z));
    }
  }
  addMesh(batteryLayer, mergePieces(hatchHeads), hatchScrewMaterial);
  addMesh(batteryLayer, mergePieces(hatchSlots), hatchScrewSlotMaterial, { noShadow: true });

  // Machined bezel around the forward sensor visor.
  const visorSection = sectionOf(9.95);
  const visorLoop = hullSectionLoop(visorSection, "full", 24).points.map(
    ([x, y]) => new THREE.Vector3(x * 1.0035, y * 1.0035, 9.945),
  );
  addMesh(
    canopyLayer,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(visorLoop, true), 160, 0.042, 6, true),
    trimCanopy,
  );
  const visorGasket = hullSectionLoop(visorSection, "full", 24).points.map(
    ([x, y]) => new THREE.Vector3(x * 1.0015, y * 1.0015, 9.9),
  );
  addMesh(
    canopyLayer,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(visorGasket, true), 160, 0.028, 6, true),
    gasketCanopy,
  );
  const visorScrews = [];
  const visorRingPoints = hullSectionLoop(visorSection, "full", 24).points;
  for (let i = 0; i < visorRingPoints.length; i += 5) {
    const [vx, vy] = visorRingPoints[i];
    const head = createScrewHeadGeometry({ radius: 0.055, height: 0.026 });
    head.translate(vx * 1.004, vy * 1.004, 9.988);
    visorScrews.push(head);
  }
  addMesh(canopyLayer, mergePieces(visorScrews), hatchScrewMaterial, { noShadow: true });

  // Exhaust vents on the battery shoulders with a mesh guard underneath.
  const sideVentSlots = createVentSlotGeometry({
    slots: 4,
    length: 1.05,
    width: 0.07,
    spacing: 0.17,
    depth: 0.18,
  });
  const sideVentRing = createRoundedRectRingGeometry(1.32, 0.92, 0.2, 0.065, 0.06, 0.015);
  const sideVentBacking = new THREE.PlaneGeometry(1.18, 0.78);
  for (const sx of [-1, 1]) {
    const z = -7.15;
    const y = 0.32;
    const vent = new THREE.Group();
    vent.position.set((hullWidthAt(z, y) - 0.008) * sx, y, z);
    vent.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    batteryLayer.add(vent);
    addMesh(vent, sideVentBacking, ventGrilleMaterial, { z: -0.055, noShadow: true });
    addMesh(vent, sideVentSlots, ventSlotMaterial, { z: 0.006, noShadow: true });
    addMesh(vent, sideVentRing, ventFrameMaterial, { z: 0.012 });
  }

  // Twin blade antennas at the tail.
  const antennaMastMaterial = materials.rubberSkid.clone();
  antennaMastMaterial.color.setHex(0x1b1e21);
  antennaMastMaterial.roughness = 0.54;
  const antennaMast = new THREE.CapsuleGeometry(0.13, 2.1, 6, 12);
  const antennaFoot = new THREE.CylinderGeometry(0.2, 0.27, 0.17, 18, 1);
  const antennaCollar = new THREE.TorusGeometry(0.205, 0.03, 8, 24).rotateX(Math.PI / 2);
  for (const sx of [-1, 1]) {
    const x = 1.62 * sx;
    const z = -9.85;
    const root = new THREE.Group();
    root.position.set(x, topY(z, x) + 0.03, z);
    root.rotation.z = -sx * 0.3;
    root.rotation.x = -0.12;
    batteryLayer.add(root);
    addMesh(root, antennaFoot, hatchScrewMaterial);
    addMesh(root, antennaCollar, trimBattery, { y: 0.12, noShadow: true });
    const mast = addMesh(root, antennaMast, antennaMastMaterial, { y: 1.19 });
    mast.scale.z = 0.4;
    const cap = addMesh(root, new THREE.SphereGeometry(0.135, 16, 12), antennaMastMaterial, {
      y: 2.34,
    });
    cap.scale.z = 0.4;
    addMesh(root, new THREE.TorusGeometry(0.128, 0.022, 8, 20).rotateX(Math.PI / 2), trimBattery, {
      y: 2.2,
      noShadow: true,
    });
  }

  // Battery release bezels: the moulded buttons sit in machined pockets with
  // their own fasteners so the pack retention hardware reads as serviceable.
  const portMetalMaterial = materials.matteHardware.clone();
  const portRecessMaterial = decor(materials.holeShadow.clone());
  const portGoldMaterial = materials.gold;
  const releaseBezelGeometry = createRoundedRectRingGeometry(
    0.74,
    1.42,
    0.2,
    0.05,
    0.07,
    0.018,
  ).rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) {
    addMesh(batteryLayer, releaseBezelGeometry, trimBattery, {
      x: 5.23 * sx,
      y: 0.75,
      z: -6.45,
    });
    for (const z of [-7.08, -5.82]) {
      addMesh(
        batteryLayer,
        createScrewHeadGeometry({ radius: 0.06, height: 0.025 }).rotateY(sx * Math.PI * 0.5),
        hatchScrewMaterial,
        { x: 5.25 * sx, y: 0.75, z, noShadow: true },
      );
    }
  }

  // Rear avionics service panel, recessed into the tail cap: two sealed
  // connectors, a keying notch and captive fasteners.
  const rearService = new THREE.Group();
  rearService.position.set(0, 0.28, -11.04);
  rearService.rotation.y = Math.PI;
  batteryLayer.add(rearService);
  addMesh(
    rearService,
    createRoundedRectGeometry(1.92, 0.98, 0.2, 0.09, 0.025),
    portMetalMaterial,
    { z: -0.02 },
  );
  addMesh(
    rearService,
    createRoundedRectRingGeometry(1.74, 0.82, 0.16, 0.045, 0.05, 0.015),
    trimBattery,
    { z: 0.045 },
  );
  const rearPanelScrews = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const head = createScrewHeadGeometry({ radius: 0.06, height: 0.03 });
      head.translate(sx * 0.78, sy * 0.34, 0.08);
      rearPanelScrews.push(head);
    }
  }
  addMesh(rearService, mergePieces(rearPanelScrews), hatchScrewMaterial, { noShadow: true });
  for (const sx of [-1, 1]) {
    addMesh(
      rearService,
      new THREE.CylinderGeometry(0.245, 0.26, 0.18, 28, 1).rotateX(Math.PI / 2),
      portMetalMaterial,
      { x: 0.46 * sx, y: 0.1, z: 0.06 },
    );
    addMesh(
      rearService,
      new THREE.TorusGeometry(0.22, 0.028, 8, 30),
      trimBattery,
      { x: 0.46 * sx, y: 0.1, z: 0.15 },
    );
    addMesh(
      rearService,
      new THREE.CylinderGeometry(0.16, 0.16, 0.05, 24, 1).rotateX(Math.PI / 2),
      portRecessMaterial,
      { x: 0.46 * sx, y: 0.1, z: 0.15, noShadow: true },
    );
    const rearPinLayout =
      sx < 0
        ? [
            [0.46 - 0.07, 0.1 + 0.06],
            [0.46 + 0.07, 0.1 + 0.06],
            [0.46, 0.1 - 0.07],
          ]
        : [
            [0.46 - 0.07, 0.1 + 0.06],
            [0.46 + 0.07, 0.1 + 0.06],
            [0.46 - 0.07, 0.1 - 0.06],
            [0.46 + 0.07, 0.1 - 0.06],
          ];
    for (const [px, py] of rearPinLayout) {
      addMesh(
        rearService,
        new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10, 1).rotateX(Math.PI / 2),
        portGoldMaterial,
        { x: px * sx, y: py, z: 0.18, noShadow: true },
      );
    }
  }
  // Small auxiliary data port and etched service legend fill the lower rail
  // of the panel, below the two sealed power connectors.
  addMesh(
    rearService,
    createRoundedRectGeometry(0.34, 0.15, 0.055, 0.05, 0.01),
    portRecessMaterial,
    { x: -0.44, y: -0.29, z: 0.04, noShadow: true },
  );
  addMesh(
    rearService,
    createRoundedRectRingGeometry(0.34, 0.15, 0.055, 0.014, 0.024, 0.004),
    trimBattery,
    { x: -0.44, y: -0.29, z: 0.058, noShadow: true },
  );
  addMesh(rearService, new THREE.BoxGeometry(0.14, 0.022, 0.024), portGoldMaterial, {
    x: -0.44,
    y: -0.29,
    z: 0.066,
    noShadow: true,
  });
  const serviceLabelMaterial = new THREE.MeshBasicMaterial({
    map: createTextTexture({
      lines: [{ text: "SERVICE LINK", size: 54, spacing: 10 }],
      width: 192,
      height: 32,
      color: "#98a9b5",
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.4,
  });
  addMesh(rearService, new THREE.PlaneGeometry(0.54, 0.09), serviceLabelMaterial, {
    x: 0.38,
    y: -0.29,
    z: 0.036,
    noShadow: true,
  });
  addMesh(rearService, new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10, 1), decor(materials.ledAmber.clone()), {
    y: 0.42,
    z: 0.1,
    noShadow: true,
  });

  // Circular service ports on the battery flanks. Each sits on a proud,
  // machined collar that follows the local hull normal, so the disc clears
  // the curved skin instead of being swallowed by it.
  const portGasketMaterial = decor(materials.gasket.clone());
  for (const sx of [-1, 1]) {
    const portZ = -4.55;
    const portY = 0.52;
    const sampleDz = 0.06;
    const sampleDy = 0.03;
    const dwdz =
      (hullWidthAt(portZ + sampleDz, portY) - hullWidthAt(portZ - sampleDz, portY)) /
      (sampleDz * 2);
    const dwdy =
      (hullWidthAt(portZ, portY + sampleDy) - hullWidthAt(portZ, portY - sampleDy)) /
      (sampleDy * 2);
    const normal = new THREE.Vector3(sx, -dwdy, -dwdz).normalize();
    const port = new THREE.Group();
    port.position
      .set(hullWidthAt(portZ, portY) * sx, portY, portZ)
      .addScaledVector(normal, 0.02);
    port.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    batteryLayer.add(port);
    addMesh(
      port,
      new THREE.CylinderGeometry(0.56, 0.68, 0.22, 36, 1).rotateX(Math.PI / 2),
      portMetalMaterial,
      { z: -0.02 },
    );
    const collarRibs = [];
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * TAU;
      const rib = new THREE.BoxGeometry(0.026, 0.02, 0.1);
      rib.rotateZ(angle);
      rib.translate(Math.cos(angle) * 0.6, Math.sin(angle) * 0.6, 0.03);
      collarRibs.push(rib);
    }
    addMesh(port, mergePieces(collarRibs), trimBattery, { noShadow: true });
    addMesh(
      port,
      new THREE.CylinderGeometry(0.5, 0.53, 0.07, 34, 1).rotateX(Math.PI / 2),
      portMetalMaterial,
      { z: 0.11 },
    );
    addMesh(port, new THREE.TorusGeometry(0.5, 0.018, 6, 40), portGasketMaterial, {
      z: 0.148,
      noShadow: true,
    });
    addMesh(
      port,
      new THREE.CylinderGeometry(0.42, 0.42, 0.03, 34, 1).rotateX(Math.PI / 2),
      portRecessMaterial,
      { z: 0.157, noShadow: true },
    );
    addMesh(port, new THREE.TorusGeometry(0.445, 0.016, 6, 40), trimBattery, {
      z: 0.166,
      noShadow: true,
    });
    const bayonetLugs = [];
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * TAU + Math.PI / 2;
      const lug = new THREE.BoxGeometry(0.085, 0.032, 0.03);
      lug.rotateZ(angle);
      lug.translate(Math.cos(angle) * 0.455, Math.sin(angle) * 0.455, 0.183);
      bayonetLugs.push(lug);
    }
    addMesh(port, mergePieces(bayonetLugs), portMetalMaterial, { noShadow: true });
    for (const [px, py] of [
      [-0.1, 0.1],
      [0.1, 0.1],
      [-0.1, -0.1],
      [0.1, -0.1],
    ]) {
      addMesh(
        port,
        new THREE.CylinderGeometry(0.032, 0.032, 0.075, 10, 1).rotateX(Math.PI / 2),
        portGoldMaterial,
        { x: px, y: py, z: 0.178, noShadow: true },
      );
    }
    for (const [px, py] of [
      [0.33, 0.33],
      [-0.33, 0.33],
      [0.33, -0.33],
      [-0.33, -0.33],
    ]) {
      addMesh(
        port,
        createScrewHeadGeometry({ radius: 0.044, height: 0.02 }),
        hatchScrewMaterial,
        { x: px, y: py, z: 0.152, noShadow: true },
      );
    }
    addMesh(port, new THREE.BoxGeometry(0.16, 0.06, 0.025), trimBattery, {
      y: 0.33,
      z: 0.16,
    });
    addMesh(port, new THREE.BoxGeometry(0.055, 0.022, 0.02), trimBattery, {
      y: 0.455,
      z: 0.152,
    });
    addMesh(
      port,
      new THREE.CylinderGeometry(0.032, 0.032, 0.03, 10, 1).rotateX(Math.PI / 2),
      decor(materials.ledAmber.clone()),
      { x: 0.33, y: -0.29, z: 0.163, noShadow: true },
    );
  }

  // Canopy service hatch: the four corner fasteners clamp a removable avionics
  // lid, hinged at the rear and locked by two quarter-turn latches up front.
  for (const side of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 40; i++) {
      const z = THREE.MathUtils.lerp(3.25, 6.15, i / 40);
      const x = 3.45 * side;
      points.push(new THREE.Vector3(x, topY(z, x) + 0.012, z));
    }
    seamLine(canopyLayer, points, 0.023, seamPanelCanopy, 90);
  }
  topArc(canopyLayer, 3.25, -3.45, 3.45, 0.023, seamPanelCanopy, 0.012);
  topArc(canopyLayer, 6.15, -3.45, 3.45, 0.023, seamPanelCanopy, 0.012);

  const canopyFasteners = [];
  for (const sx of [-1, 1]) {
    for (const z of [3.58, 5.86]) {
      const x = 3.02 * sx;
      const y = topY(z, x) + 0.028;
      const head = createScrewHeadGeometry({ radius: 0.062, height: 0.028 });
      head.translate(x, y, z);
      canopyFasteners.push(head);
      const slot = new THREE.BoxGeometry(0.08, 0.012, 0.018);
      slot.translate(x, y + 0.024, z);
      canopyFasteners.push(slot);
    }
  }
  addMesh(canopyLayer, mergePieces(canopyFasteners), hatchScrewMaterial, { noShadow: true });

  const hingeZ = 6.34;
  const hingeLeaves = [];
  const hingeEars = [];
  const hingeBarrels = [];
  const hingeCaps = [];
  for (const sx of [-1, 1]) {
    const x = 1.35 * sx;
    const baseY = topY(hingeZ, x);
    const leaf = plate(0.52, 0.32, 0.1, 0.04, 0.01);
    leaf.translate(x, baseY + 0.014, hingeZ + 0.04);
    hingeLeaves.push(leaf);
    for (const ex of [-0.14, 0.14]) {
      const ear = createRoundedRectGeometry(0.26, 0.18, 0.06, 0.055, 0.008);
      ear.rotateY(Math.PI / 2);
      ear.translate(x + ex, baseY + 0.1, hingeZ + 0.02);
      hingeEars.push(ear);
    }
    const barrel = new THREE.CylinderGeometry(0.075, 0.075, 0.28, 18, 1);
    barrel.rotateZ(Math.PI / 2);
    barrel.translate(x, baseY + 0.145, hingeZ + 0.02);
    hingeBarrels.push(barrel);
    for (const ex of [-1, 1]) {
      const cap = new THREE.CylinderGeometry(0.06, 0.06, 0.045, 6, 1);
      cap.rotateZ(Math.PI / 2);
      cap.translate(x + ex * 0.19, baseY + 0.145, hingeZ + 0.02);
      hingeCaps.push(cap);
    }
  }
  topArc(canopyLayer, hingeZ, -1.9, 1.9, 0.013, seamPanelCanopy, 0.014);
  addMesh(canopyLayer, mergePieces(hingeLeaves), pedestalMaterial, { noShadow: true });
  addMesh(canopyLayer, mergePieces(hingeEars), pedestalMaterial);
  addMesh(canopyLayer, mergePieces(hingeBarrels), pedestalMaterial);
  addMesh(canopyLayer, mergePieces(hingeCaps), trimCanopy);

  const latchZ = 3.04;
  for (const sx of [-1, 1]) {
    const x = 1.35 * sx;
    const y = topY(latchZ, x);
    addMesh(canopyLayer, new THREE.CylinderGeometry(0.25, 0.29, 0.06, 26, 1), pedestalMaterial, {
      x,
      y: y + 0.015,
      z: latchZ,
    });
    addMesh(
      canopyLayer,
      new THREE.TorusGeometry(0.22, 0.024, 8, 26).rotateX(Math.PI / 2),
      trimCanopy,
      { x, y: y + 0.055, z: latchZ },
    );
    addMesh(canopyLayer, new THREE.BoxGeometry(0.42, 0.05, 0.12), trimCanopy, {
      x,
      y: y + 0.09,
      z: latchZ,
      ry: sx * 0.62,
    });
    addMesh(canopyLayer, new THREE.CylinderGeometry(0.078, 0.082, 0.045, 6, 1), pedestalMaterial, {
      x,
      y: y + 0.115,
      z: latchZ,
    });
    addMesh(canopyLayer, new THREE.BoxGeometry(0.1, 0.014, 0.024), materials.matteFastener, {
      x,
      y: y + 0.14,
      z: latchZ,
      ry: sx * 0.62,
      noShadow: true,
    });
    addMesh(canopyLayer, new THREE.CylinderGeometry(0.016, 0.016, 0.012, 8, 1), materials.gold, {
      x: x + 0.045 * sx,
      y: y + 0.141,
      z: latchZ + 0.035,
      noShadow: true,
    });
    const latchScrews = [];
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * TAU + Math.PI / 4;
      const head = createScrewHeadGeometry({ radius: 0.032, height: 0.016 });
      head.translate(x + Math.cos(angle) * 0.205, y + 0.048, latchZ + Math.sin(angle) * 0.205);
      latchScrews.push(head);
    }
    addMesh(canopyLayer, mergePieces(latchScrews), hatchScrewMaterial, { noShadow: true });
  }

  // Avionics-bay static port and grounding stud. Both are small, flush
  // service details that break up the large hatch without adding noise.
  const staticX = 2.28;
  const staticZ = 4.72;
  const staticY = topY(staticZ, staticX) + 0.012;
  addMesh(canopyLayer, new THREE.CylinderGeometry(0.15, 0.17, 0.035, 26, 1), pedestalMaterial, {
    x: staticX,
    y: staticY + 0.01,
    z: staticZ,
  });
  addMesh(
    canopyLayer,
    new THREE.TorusGeometry(0.142, 0.014, 6, 26).rotateX(Math.PI / 2),
    trimCanopy,
    { x: staticX, y: staticY + 0.03, z: staticZ, noShadow: true },
  );
  addMesh(canopyLayer, new THREE.CylinderGeometry(0.105, 0.105, 0.022, 22, 1), pedestalMaterial, {
    x: staticX,
    y: staticY + 0.038,
    z: staticZ,
  });
  for (const [ox, oz] of [
    [-0.045, 0],
    [0.045, 0],
  ]) {
    addMesh(
      canopyLayer,
      new THREE.CylinderGeometry(0.018, 0.018, 0.016, 8, 1),
      decor(materials.holeShadow.clone()),
      { x: staticX + ox, y: staticY + 0.05, z: staticZ + oz, noShadow: true },
    );
  }
  const groundX = -2.34;
  const groundZ = 3.92;
  const groundY = topY(groundZ, groundX);
  addMesh(canopyLayer, new THREE.CylinderGeometry(0.072, 0.085, 0.035, 18, 1), pedestalMaterial, {
    x: groundX,
    y: groundY + 0.015,
    z: groundZ,
  });
  addMesh(canopyLayer, new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10, 1), materials.magnesium, {
    x: groundX,
    y: groundY + 0.075,
    z: groundZ,
  });
  addMesh(canopyLayer, new THREE.CylinderGeometry(0.058, 0.058, 0.022, 6, 1), materials.gold, {
    x: groundX,
    y: groundY + 0.125,
    z: groundZ,
    noShadow: true,
  });

  // Riveted airframe data plate between the hinges and the quarter-turn
  // latches, plus countersunk hinge-leaf fasteners.
  const dataZ = 4.62;
  const dataY = topY(dataZ, 0);
  addMesh(canopyLayer, plate(1.62, 0.66, 0.16, 0.1, 0.025), pedestalMaterial, {
    y: dataY + 0.006,
    z: dataZ,
  });
  addMesh(canopyLayer, plate(1.42, 0.5, 0.12, 0.035, 0.01), trimCanopy, {
    y: dataY + 0.062,
    z: dataZ,
    noShadow: true,
  });
  const dataScrews = [];
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const head = createScrewHeadGeometry({ radius: 0.045, height: 0.026 });
    head.rotateX(-Math.PI / 2);
    head.translate(sx * 0.63, dataY + 0.085, dataZ + sz * 0.24);
    dataScrews.push(head);
  }
  addMesh(canopyLayer, mergePieces(dataScrews), hatchScrewMaterial, { noShadow: true });
  const dataLabelMaterial = etchedLabel(
    [
      { text: "VX-9  ·  SN 0942", size: 44, spacing: 7 },
      { text: "42 V  ·  18.4 Ah", size: 26, spacing: 4, opacity: 0.8 },
    ],
    { width: 320, height: 80, color: "#b9c3ca", opacity: 0.55 },
  );
  addMesh(canopyLayer, new THREE.PlaneGeometry(1.1, 0.27), dataLabelMaterial, {
    y: dataY + 0.081,
    z: dataZ,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  const hingeScrews = [];
  for (const sx of [-1, 1]) {
    const x = 1.35 * sx;
    const baseY = topY(hingeZ, x);
    for (const ox of [-0.18, 0.18]) {
      const head = createScrewHeadGeometry({ radius: 0.04, height: 0.024 });
      head.rotateX(-Math.PI / 2);
      head.translate(x + ox, baseY + 0.075, hingeZ + 0.15);
      hingeScrews.push(head);
    }
  }
  addMesh(canopyLayer, mergePieces(hingeScrews), hatchScrewMaterial, { noShadow: true });

  const latchLabelMaterial = etchedLabel(
    [{ text: "LOCK", size: 56, spacing: 10 }],
    { width: 192, height: 48, color: "#b5c1c9", opacity: 0.5 },
  );
  for (const sx of [-1, 1]) {
    const x = 1.35 * sx;
    addMesh(
      canopyLayer,
      new THREE.PlaneGeometry(0.4, 0.1),
      latchLabelMaterial,
      { x, y: topY(latchZ - 0.44, x) + 0.012, z: latchZ - 0.44, rx: -Math.PI / 2, noShadow: true },
    );
    for (const ox of [-0.05, 0.05]) {
      addMesh(canopyLayer, new THREE.BoxGeometry(0.022, 0.006, 0.1), paintMarkMaterial, {
        x: x + ox,
        y: topY(latchZ - 0.33, x + ox) + 0.014,
        z: latchZ - 0.33,
        noShadow: true,
      });
    }
  }

  const handlePinGeometries = [];
  for (const sx of [-1, 1]) {
    const pin = new THREE.CylinderGeometry(0.028, 0.028, 0.3, 8);
    pin.rotateX(Math.PI / 2);
    pin.translate(0.66 * sx, handleY + 0.13, handleZ);
    handlePinGeometries.push(pin.clone());
    const retainer = new THREE.TorusGeometry(0.048, 0.011, 5, 12);
    retainer.rotateX(Math.PI / 2);
    retainer.translate(0.66 * sx, handleY + 0.13, handleZ + 0.15);
    handlePinGeometries.push(retainer);
  }
  addMesh(batteryLayer, mergePieces(handlePinGeometries), materials.machinedTrim, {
    noShadow: true,
  });
  const handleLabelMaterial = etchedLabel(
    [{ text: "PULL", size: 52, spacing: 9 }],
    { width: 192, height: 48, color: "#b8c2c9", opacity: 0.5 },
  );
  addMesh(batteryLayer, new THREE.PlaneGeometry(0.3, 0.075), handleLabelMaterial, {
    y: handleY + 0.264,
    z: handleZ,
    rx: -Math.PI / 2,
    noShadow: true,
  });

  const releaseLabelMaterial = etchedLabel(
    [{ text: "PUSH", size: 58, spacing: 8 }],
    { width: 192, height: 48, color: "#d9e0e4", opacity: 0.62 },
  );
  for (const sx of [-1, 1]) {
    addMesh(
      batteryLayer,
      new THREE.PlaneGeometry(0.52, 0.13),
      releaseLabelMaterial,
      { x: 5.357 * sx, y: 0.75, z: -6.45, ry: (Math.PI / 2) * sx, noShadow: true },
    );
  }

  await onStage?.(.69);

  // Keep the enclosed components out of the initial colour, shadow and
  // picking passes. They are already assembled when a cut or split starts.
  const interiors = [];
  const addInternal = (parent, geometry, material, options = {}) => {
    const mesh = internal(addMesh(parent, geometry, material, options));
    mesh.visible = false;
    interiors.push(mesh);
    if (options.partId) pick(mesh, options.partId);
    return mesh;
  };

  const innerGraphite = materials.darkMagnesium.clone();
  innerGraphite.color.setHex(0x373e46);
  innerGraphite.roughness = 0.5;
  innerGraphite.metalness = 0.86;

  const innerCopper = decor(materials.copperCoil.clone());
  innerCopper.color.setHex(0xc4804b);
  innerCopper.roughness = 0.32;
  innerCopper.emissive = new THREE.Color(0x1a0d05);
  innerCopper.emissiveIntensity = 0.12;

  const innerBoard = decor(materials.pcbBoard.clone());
  innerBoard.emissiveIntensity = 0.38;
  const innerChip = materials.chipPlastic.clone();
  const innerGold = materials.gold.clone();
  const innerRubber = materials.rubberSkid.clone();
  innerRubber.color.setHex(0x23201d);
  const innerAmber = new THREE.MeshStandardMaterial({
    color: 0x9a5f2c,
    metalness: 0.25,
    roughness: 0.5,
  });
  const innerDarkBoard = decor(materials.pcbBoard.clone());
  innerDarkBoard.map = null;
  innerDarkBoard.emissiveMap = null;
  innerDarkBoard.color.setHex(0x1d3026);
  innerDarkBoard.emissive = new THREE.Color(0x0a1810);
  innerDarkBoard.emissiveIntensity = 0.2;
  innerDarkBoard.roughness = 0.64;
  const innerLens = decor(materials.cameraLens.clone());
  const sensorDie = new THREE.MeshPhysicalMaterial({
    color: 0x37100f,
    iridescence: 0.1,
    metalness: 0.55,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });

  const cable = (parent, points, radius, material, partId) =>
    addInternal(
      parent,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, radius, 6, false),
      material,
      { partId },
    );

  const canopyRibMaterial = materials.darkMagnesium.clone();
  canopyRibMaterial.color.setHex(0x394149);
  canopyRibMaterial.roughness = 0.46;

  for (const z of [2.85, 5.35, 7.75]) {
    const section = hullSample(z);
    const points = [];
    for (let i = 0; i <= 18; i += 1) {
      const x = (-1 + (i / 18) * 2) * section.a * 0.985;
      points.push(new THREE.Vector3(x, Math.max(-0.01, topY(z, x) - 0.12), z));
    }
    addMesh(
      canopyLayer,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.055, 6, false),
      canopyRibMaterial,
    );
  }

  const stringerPoints = [];
  for (let i = 0; i <= 14; i += 1) {
    const z = 2.3 + (i / 14) * 7.3;
    stringerPoints.push(new THREE.Vector3(-2.05, topY(z, -2.05) - 0.2, z));
  }
  addMesh(
    canopyLayer,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringerPoints), 48, 0.05, 6, false),
    canopyRibMaterial,
  );

  cable(
    canopyLayer,
    [
      new THREE.Vector3(-2.9, topY(9.1, -2.9) - 0.3, 9.1),
      new THREE.Vector3(-2.55, topY(7.1, -2.55) - 0.38, 7.1),
      new THREE.Vector3(-2.95, topY(4.9, -2.95) - 0.4, 4.9),
      new THREE.Vector3(-2.5, topY(2.5, -2.5) - 0.32, 2.5),
    ],
    0.075,
    innerRubber,
    "canopy",
  );
  cable(
    canopyLayer,
    [
      new THREE.Vector3(-2.75, topY(9.3, -2.75) - 0.42, 9.3),
      new THREE.Vector3(-2.4, topY(6.6, -2.4) - 0.5, 6.6),
      new THREE.Vector3(-2.8, topY(4.2, -2.8) - 0.52, 4.2),
      new THREE.Vector3(-2.35, topY(2.2, -2.35) - 0.44, 2.2),
    ],
    0.042,
    innerAmber,
    "canopy",
  );

  // Structural bay straddling the section line: twin rails, bulkheads and
  // separate equipment decks seated on the centre chassis by four mounts.
  const bayX = -0.2;
  const bayRailX = [bayX - 0.95, bayX + 0.95];
  addInternal(
    canopyLayer,
    mergePieces(
      bayRailX.map((x) =>
        new THREE.BoxGeometry(0.1, 0.3, 5.3).translate(x, 1.22, 5.85),
      ),
    ),
    canopyRibMaterial,
    { partId: "canopy" },
  );
  const bulkheads = [];
  for (const z of [3.3, 4.55, 6.45, 8.4]) {
    const geometry = createRoundedRectGeometry(2.06, 0.46, 0.08, 0.06, 0.012);
    geometry.translate(bayX, 1.3, z);
    bulkheads.push(geometry);
  }
  addInternal(canopyLayer, mergePieces(bulkheads), canopyRibMaterial, {
    partId: "canopy",
  });

  const bayMounts = [];
  for (const x of bayRailX) {
    for (const z of [3.65, 8.05]) {
      bayMounts.push(
        new THREE.CylinderGeometry(0.07, 0.09, 0.72, 10, 1).translate(x, 0.73, z),
      );
      bayMounts.push(
        new THREE.CylinderGeometry(0.17, 0.19, 0.05, 12, 1).translate(x, 0.4, z),
      );
      bayMounts.push(new THREE.BoxGeometry(0.16, 0.08, 0.2).translate(x, 1.04, z));
    }
  }
  addInternal(canopyLayer, mergePieces(bayMounts), canopyRibMaterial, {
    partId: "canopy",
  });

  const deckMaterial = innerGraphite.clone();
  deckMaterial.color.setHex(0x1e242a);
  deckMaterial.metalness = 0.5;
  deckMaterial.roughness = 0.7;
  deckMaterial.envMapIntensity = 0.18;

  addInternal(canopyLayer, plate(2.0, 5.2, 0.08, 0.05, 0.01), deckMaterial, {
    x: bayX,
    y: 0.98,
    z: 5.85,
    partId: "canopy",
  });
  addInternal(canopyLayer, plate(1.8, 1.5, 0.1, 0.07, 0.012), deckMaterial, {
    x: bayX,
    y: 1.4,
    z: 5.5,
    partId: "canopy",
  });
  addInternal(canopyLayer, plate(1.8, 1.3, 0.1, 0.07, 0.012), deckMaterial, {
    x: bayX,
    y: 1.36,
    z: 7.55,
    partId: "canopy",
  });
  addInternal(canopyLayer, plate(1.8, 0.5, 0.08, 0.06, 0.01), deckMaterial, {
    x: bayX,
    y: 1.12,
    z: 6.6,
    partId: "canopy",
  });

  // Flight controller stack
  const avionicsGrey = new THREE.MeshStandardMaterial({
    color: 0x97a0a8,
    metalness: 0.3,
    roughness: 0.52,
    envMapIntensity: 0.4,
  });
  addInternal(canopyLayer, plate(1.18, 1.34, 0.14, 0.08, 0.012), innerBoard, {
    x: bayX,
    y: 1.48,
    z: 5.5,
    partId: "canopy",
  });
  for (const [w, h, d, dx, z] of [
    [0.36, 0.13, 0.34, -0.24, 5.82],
    [0.24, 0.1, 0.22, 0.22, 5.76],
    [0.42, 0.11, 0.24, -0.2, 5.2],
  ]) {
    addInternal(canopyLayer, new THREE.BoxGeometry(w, h, d), innerChip, {
      x: bayX + dx,
      y: 1.56,
      z,
      partId: "canopy",
    });
  }
  const sinkMaterial = materials.heatSink.clone();
  addInternal(canopyLayer, plate(0.76, 0.62, 0.08, 0.06, 0.01), sinkMaterial, {
    x: bayX + 0.14,
    y: 1.58,
    z: 5.34,
    partId: "canopy",
  });
  const sinkFins = [];
  for (let i = 0; i < 6; i += 1) {
    sinkFins.push(
      new THREE.BoxGeometry(0.028, 0.18, 0.56).translate(
        bayX - 0.12 + i * 0.104,
        1.7,
        5.34,
      ),
    );
  }
  addInternal(canopyLayer, mergePieces(sinkFins), sinkMaterial, { partId: "canopy" });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.5, 0.12, 0.16), innerGold, {
    x: bayX - 0.05,
    y: 1.56,
    z: 4.92,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.05, 0.1, 0.34), innerRubber, {
    x: bayX + 0.54,
    y: 1.56,
    z: 5.62,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.CylinderGeometry(0.13, 0.13, 0.26, 16, 1), innerGraphite, {
    x: bayX + 0.32,
    y: 1.61,
    z: 4.96,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16, 1), avionicsGrey, {
    x: bayX + 0.32,
    y: 1.75,
    z: 4.96,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.5, 0.08, 0.12), avionicsGrey, {
    x: bayX - 0.18,
    y: 1.55,
    z: 5.03,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.26, 0.16, 0.44), innerChip, {
    x: bayX + 0.66,
    y: 1.57,
    z: 5.36,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.28, 0.12, 0.52), innerGold, {
    x: bayX - 0.65,
    y: 1.55,
    z: 5.62,
    partId: "canopy",
  });
  const fcScrews = [];
  for (const dx of [-0.48, 0.48]) {
    for (const dz of [-0.56, 0.56]) {
      fcScrews.push(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10, 1).translate(bayX + dx, 1.55, 5.5 + dz));
    }
  }
  addInternal(canopyLayer, mergePieces(fcScrews), materials.magnesium, { partId: "canopy" });

  // GNSS patch antenna on its own deck, with a copper ground plane
  const gnssCeramic = new THREE.MeshStandardMaterial({
    color: 0xb2a894,
    metalness: 0.02,
    roughness: 0.86,
    envMapIntensity: 0.2,
  });
  addInternal(canopyLayer, plate(0.95, 0.95, 0.1, 0.06, 0.012), innerBoard, {
    x: bayX,
    y: 1.43,
    z: 7.55,
    partId: "canopy",
  });
  addInternal(canopyLayer, plate(0.82, 0.82, 0.08, 0.03, 0.008), innerCopper, {
    x: bayX,
    y: 1.47,
    z: 7.55,
    partId: "canopy",
  });
  addInternal(canopyLayer, plate(0.46, 0.46, 0.06, 0.14, 0.02), gnssCeramic, {
    x: bayX,
    y: 1.57,
    z: 7.55,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8, 1), innerGold, {
    x: bayX,
    y: 1.69,
    z: 7.55,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.18, 0.1, 0.12), avionicsGrey, {
    x: bayX + 0.3,
    y: 1.53,
    z: 7.2,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.BoxGeometry(0.38, 0.1, 0.3), innerChip, {
    x: bayX + 0.6,
    y: 1.47,
    z: 7.3,
    partId: "canopy",
  });
  const gnssPosts = [];
  for (const dx of [-0.38, 0.38]) {
    for (const dz of [-0.38, 0.38]) {
      gnssPosts.push(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 10, 1).translate(bayX + dx, 1.37, 7.55 + dz));
    }
  }
  addInternal(canopyLayer, mergePieces(gnssPosts), innerGold, { partId: "canopy" });

  // Video-transmission antennas, isolated from the controller by a copper wall
  addInternal(canopyLayer, plate(1.24, 1.05, 0.08, 0.06, 0.01), deckMaterial, {
    x: bayX,
    y: 1.18,
    z: 3.92,
    partId: "canopy",
  });
  const antennaZ = [
    [3.68, -0.12],
    [4.18, 0.1],
  ];
  const antennaX = bayX + 0.42;
  for (const [z, tilt] of antennaZ) {
    addInternal(canopyLayer, new THREE.BoxGeometry(0.05, 0.52, 0.24), innerBoard, {
      x: antennaX,
      y: 1.55,
      z,
      rz: tilt,
      partId: "canopy",
    });
    addInternal(canopyLayer, new THREE.BoxGeometry(0.02, 0.4, 0.05), innerCopper, {
      x: antennaX + 0.03,
      y: 1.55,
      z,
      rz: tilt,
      partId: "canopy",
    });
    addInternal(canopyLayer, new THREE.CylinderGeometry(0.06, 0.07, 0.14, 10, 1), innerGraphite, {
      x: antennaX,
      y: 1.27,
      z,
      partId: "canopy",
    });
  }
  addInternal(canopyLayer, new THREE.BoxGeometry(1.9, 0.44, 0.035), innerCopper, {
    x: bayX,
    y: 1.32,
    z: 4.62,
    partId: "canopy",
  });

  // Power junction between the two decks
  addInternal(canopyLayer, new THREE.BoxGeometry(0.34, 0.2, 0.2), innerGold, {
    x: bayX + 0.26,
    y: 1.26,
    z: 6.6,
    partId: "canopy",
  });
  addInternal(canopyLayer, new THREE.CylinderGeometry(0.16, 0.16, 0.3, 18, 1), innerGraphite, {
    x: bayX - 0.28,
    y: 1.32,
    z: 6.62,
    partId: "canopy",
  });

  cable(
    canopyLayer,
    [
      new THREE.Vector3(bayX - 0.25, 1.44, 7.95),
      new THREE.Vector3(bayX - 0.12, 1.32, 7.1),
      new THREE.Vector3(bayX - 0.18, 1.42, 6.35),
    ],
    0.028,
    innerAmber,
    "canopy",
  );

  // Ceiling hanger frames: cross beams under the shell ribs with drop posts
  // down to the bay rails, so the deck is visibly carried by the airframe.
  for (const z of [3.65, 5.35, 7.15]) {
    const beamY = topY(z, 0) - 0.26;
    addInternal(canopyLayer, new THREE.BoxGeometry(2.4, 0.1, 0.14), canopyRibMaterial, {
      x: bayX,
      y: beamY,
      z,
      partId: "canopy",
    });
    for (const x of [-0.95, 0.95]) {
      const roofY = topY(z, x) - 0.2;
      const height = roofY - 1.42;
      addInternal(
        canopyLayer,
        new THREE.BoxGeometry(0.09, height, 0.09),
        canopyRibMaterial,
        { x: bayX + x, y: 1.42 + height / 2, z, partId: "canopy" },
      );
      addInternal(canopyLayer, plate(0.26, 0.22, 0.05, 0.03, 0.008), innerGraphite, {
        x: bayX + x,
        y: 1.4,
        z,
        partId: "canopy",
      });
      addInternal(canopyLayer, plate(0.2, 0.16, 0.05, 0.03, 0.008), innerGraphite, {
        x: bayX + x,
        y: roofY + 0.03,
        z,
        partId: "canopy",
      });
    }
  }

  // Power stage and capacitor bank filling the forward bay.
  addInternal(canopyLayer, new THREE.BoxGeometry(0.82, 0.26, 0.4), innerGraphite, {
    x: bayX - 0.38,
    y: 1.3,
    z: 6.78,
    partId: "canopy",
  });
  addInternal(canopyLayer, plate(0.92, 0.56, 0.06, 0.04, 0.01), avionicsGrey, {
    x: bayX - 0.38,
    y: 1.48,
    z: 6.78,
    partId: "canopy",
  });
  const escFins = [];
  for (let i = 0; i < 6; i += 1) {
    escFins.push(
      new THREE.BoxGeometry(0.02, 0.15, 0.5).translate(
        bayX - 0.73 + i * 0.14,
        1.58,
        6.78,
      ),
    );
  }
  addInternal(canopyLayer, mergePieces(escFins), sinkMaterial, { partId: "canopy" });
  for (const dz of [-0.16, 0.16]) {
    addInternal(
      canopyLayer,
      new THREE.CylinderGeometry(0.1, 0.1, 0.36, 16, 1),
      innerGraphite,
      { x: bayX - 0.72, y: 1.28, z: 4.95 + dz, partId: "canopy" },
    );
    addInternal(
      canopyLayer,
      new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16, 1),
      avionicsGrey,
      { x: bayX - 0.72, y: 1.47, z: 4.95 + dz, partId: "canopy" },
    );
  }
  addInternal(canopyLayer, plate(0.34, 0.62, 0.06, 0.03, 0.008), deckMaterial, {
    x: bayX - 0.72,
    y: 1.07,
    z: 4.95,
    partId: "canopy",
  });
  for (const dz of [-0.18, 0.18]) {
    const port = new THREE.CylinderGeometry(0.075, 0.075, 0.1, 12, 1);
    port.rotateZ(Math.PI / 2);
    addInternal(canopyLayer, port, innerGold, {
      x: bayX + 1.13,
      y: 1.24,
      z: 4.55 + dz,
      partId: "canopy",
    });
  }
  addInternal(canopyLayer, plate(0.16, 0.58, 0.28, 0.04, 0.01), innerGraphite, {
    x: bayX + 1.05,
    y: 1.18,
    z: 4.55,
    partId: "canopy",
  });

  const cellCapMaterial = materials.batteryCell.clone();
  cellCapMaterial.color.setHex(0x33455a);
  const packFrameMaterial = materials.darkMagnesium.clone();
  packFrameMaterial.color.setHex(0x4b525a);
  packFrameMaterial.roughness = 0.46;

  // Cell stack end plates: the near one is the face exposed by the section.
  addInternal(batteryLayer, new THREE.BoxGeometry(0.05, 1.22, 9.4), cellCapMaterial, {
    x: -1.0,
    y: 0.55,
    z: -4.4,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.BoxGeometry(0.012, 0.08, 9.2), innerGold, {
    x: -1.03,
    y: 1.1,
    z: -4.4,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.BoxGeometry(0.1, 1.34, 9.6), packFrameMaterial, {
    x: -3.06,
    y: 0.55,
    z: -4.4,
    partId: "battery",
  });

  // Clamp frame over the cells, bolted down to the pack rails.
  for (const x of [-3.0, -1.0]) {
    addInternal(batteryLayer, new THREE.BoxGeometry(0.12, 0.14, 9.5), packFrameMaterial, {
      x,
      y: 1.27,
      z: -4.4,
      partId: "battery",
    });
  }
  for (const z of [-2.55, -6.25]) {
    addInternal(batteryLayer, new THREE.BoxGeometry(2.12, 0.1, 0.26), packFrameMaterial, {
      x: -2.0,
      y: 1.33,
      z,
      partId: "battery",
    });
    for (const x of [-3.0, -1.0]) {
      addInternal(batteryLayer, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10, 1), innerGold, {
        x,
        y: 1.4,
        z,
        partId: "battery",
      });
    }
  }

  // Compression bolts along the exposed cut face.
  for (const y of [0.18, 0.95]) {
    for (const z of [-8.6, -4.4, -0.2]) {
      const bolt = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 10, 1);
      bolt.rotateZ(Math.PI / 2);
      addInternal(batteryLayer, bolt, innerGold, {
        x: -0.965,
        y,
        z,
        partId: "battery",
      });
    }
  }

  // Bus bars and cell taps on the far cell row.
  for (const x of [-2.62, -1.86]) {
    addInternal(batteryLayer, new THREE.BoxGeometry(0.14, 0.035, 7.9), innerCopper, {
      x,
      y: 1.185,
      z: -4.4,
      partId: "battery",
    });
    for (const z of [-8.3, -0.55]) {
      addInternal(batteryLayer, new THREE.BoxGeometry(0.2, 0.055, 0.22), innerGold, {
        x,
        y: 1.2,
        z,
        partId: "battery",
      });
    }
  }
  addInternal(batteryLayer, new THREE.CylinderGeometry(0.15, 0.15, 0.04, 18, 1), innerGraphite, {
    x: -2.22,
    y: 1.185,
    z: -1.0,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.TorusGeometry(0.16, 0.02, 6, 18), innerGold, {
    x: -2.22,
    y: 1.2,
    z: -1.0,
    rx: Math.PI / 2,
    partId: "battery",
  });
  for (const x of [-2.93, -1.52]) {
    addInternal(batteryLayer, new THREE.BoxGeometry(0.025, 0.02, 9.1), innerAmber, {
      x,
      y: 1.18,
      z: -4.4,
      partId: "battery",
    });
  }
  for (const z of [-9.0, 0.2]) {
    addInternal(batteryLayer, new THREE.BoxGeometry(0.3, 0.5, 0.3), packFrameMaterial, {
      x: -3.0,
      y: 0.42,
      z,
      partId: "battery",
    });
    addInternal(batteryLayer, new THREE.BoxGeometry(0.55, 0.08, 0.42), packFrameMaterial, {
      x: -3.0,
      y: 0.16,
      z,
      partId: "battery",
    });
    addInternal(batteryLayer, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8, 1), innerGold, {
      x: -2.7,
      y: 0.22,
      z,
      rx: Math.PI / 2,
      partId: "battery",
    });
  }

  // BMS sits on the rear of the stack, on four standoffs.
  addInternal(batteryLayer, plate(2.3, 1.9, 0.22, 0.08, 0.02), innerDarkBoard, {
    x: -2.0,
    y: 1.44,
    z: -8.1,
    partId: "battery",
  });
  for (const x of [-2.92, -1.14]) {
    for (const z of [-8.85, -7.35]) {
      addInternal(batteryLayer, new THREE.CylinderGeometry(0.055, 0.06, 0.28, 10, 1), packFrameMaterial, {
        x,
        y: 1.26,
        z,
        partId: "battery",
      });
    }
  }
  addInternal(batteryLayer, new THREE.BoxGeometry(0.8, 0.16, 0.7), innerChip, {
    x: -2.42,
    y: 1.55,
    z: -8.25,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.BoxGeometry(0.55, 0.12, 0.5), innerChip, {
    x: -1.62,
    y: 1.53,
    z: -8.4,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.CylinderGeometry(0.17, 0.17, 0.09, 18, 1), innerCopper, {
    x: -1.5,
    y: 1.53,
    z: -7.65,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.BoxGeometry(0.42, 0.16, 0.24), innerAmber, {
    x: -1.66,
    y: 1.54,
    z: -7.25,
    partId: "battery",
  });
  addInternal(batteryLayer, new THREE.BoxGeometry(0.28, 0.06, 0.12), innerGold, {
    x: -2.72,
    y: 1.52,
    z: -8.55,
    partId: "battery",
  });

  // Terminal block at the pack nose and the two trunk cables to the BMS.
  addInternal(batteryLayer, new THREE.BoxGeometry(0.9, 0.26, 0.52), innerGraphite, {
    x: -2.1,
    y: 1.16,
    z: -0.2,
    partId: "battery",
  });
  for (const x of [-2.36, -1.84]) {
    addInternal(batteryLayer, new THREE.CylinderGeometry(0.075, 0.075, 0.3, 12, 1), innerGold, {
      x,
      y: 1.34,
      z: -0.2,
      partId: "battery",
    });
  }
  cable(
    batteryLayer,
    [
      new THREE.Vector3(-2.36, 1.42, -0.42),
      new THREE.Vector3(-2.58, 1.34, -3.2),
      new THREE.Vector3(-2.42, 1.5, -6.6),
      new THREE.Vector3(-1.85, 1.55, -7.35),
    ],
    0.055,
    innerAmber,
    "battery",
  );
  cable(
    batteryLayer,
    [
      new THREE.Vector3(-1.84, 1.42, -0.42),
      new THREE.Vector3(-1.98, 1.32, -3.4),
      new THREE.Vector3(-1.82, 1.5, -6.3),
      new THREE.Vector3(-1.45, 1.54, -7.3),
    ],
    0.045,
    innerCopper,
    "battery",
  );
  cable(
    batteryLayer,
    [
      new THREE.Vector3(-2.62, 1.24, -8.2),
      new THREE.Vector3(-2.86, 1.32, -6.2),
      new THREE.Vector3(-2.9, 1.26, -3.0),
    ],
    0.03,
    innerAmber,
    "battery",
  );

  addInternal(pitchPivot, new THREE.BoxGeometry(0.08, 1.6, 2.1), innerBoard, {
    x: -1.92,
    y: 0.05,
    z: -0.05,
    partId: "gimbal",
  });
  addInternal(pitchPivot, new THREE.BoxGeometry(0.1, 0.5, 0.6), innerChip, {
    x: -1.84,
    y: 0.45,
    z: -0.3,
    partId: "gimbal",
  });
  addInternal(pitchPivot, new THREE.BoxGeometry(0.1, 0.35, 0.4), innerChip, {
    x: -1.84,
    y: -0.35,
    z: 0.5,
    partId: "gimbal",
  });
  addInternal(pitchPivot, new THREE.BoxGeometry(0.12, 0.12, 0.5), innerGold, {
    x: -1.84,
    y: -0.55,
    z: -0.6,
    partId: "gimbal",
  });

  const lensBarrel = new THREE.CylinderGeometry(0.72, 0.78, 1.38, 36, 1, true);
  lensBarrel.rotateX(Math.PI / 2);
  addInternal(pitchPivot, lensBarrel, innerGraphite, {
    x: -1.02,
    y: 0.1,
    z: 0.72,
    partId: "gimbal",
  });
  for (const [radius, z] of [
    [0.64, 1.28],
    [0.58, 0.96],
  ]) {
    addInternal(pitchPivot, new THREE.TorusGeometry(radius, 0.032, 8, 32), innerGraphite, {
      x: -1.02,
      y: 0.1,
      z,
      partId: "gimbal",
    });
  }
  for (const [radius, z] of [
    [0.56, 1.12],
    [0.5, 0.82],
    [0.44, 0.5],
  ]) {
    const element = new THREE.CylinderGeometry(radius, radius, 0.05, 32, 1);
    element.rotateX(Math.PI / 2);
    addInternal(pitchPivot, element, innerLens, {
      x: -1.02,
      y: 0.1,
      z,
      partId: "gimbal",
    });
  }
  addInternal(pitchPivot, new THREE.BoxGeometry(1.5, 1.5, 0.08), innerBoard, {
    x: -1.02,
    y: 0.1,
    z: 0.06,
    partId: "gimbal",
  });
  addInternal(pitchPivot, new THREE.BoxGeometry(0.8, 0.8, 0.04), sensorDie, {
    x: -1.02,
    y: 0.1,
    z: 0.13,
    partId: "gimbal",
  });
  addInternal(pitchPivot, new THREE.BoxGeometry(1.35, 1.35, 0.05), innerCopper, {
    x: -1.02,
    y: 0.1,
    z: -0.12,
    partId: "gimbal",
  });
  addInternal(pitchPivot, new THREE.BoxGeometry(0.5, 0.42, 0.4), innerGraphite, {
    x: -1.55,
    y: -0.82,
    z: 0.6,
    partId: "gimbal",
  });
  cable(
    pitchPivot,
    [
      new THREE.Vector3(-1.6, -0.55, 0.15),
      new THREE.Vector3(-1.85, -0.8, -0.3),
      new THREE.Vector3(-1.9, -0.6, -0.8),
    ],
    0.04,
    innerAmber,
    "gimbal",
  );
  cable(
    pitchPivot,
    [
      new THREE.Vector3(-2.5, -0.12, -0.3),
      new THREE.Vector3(-2.2, -0.4, -0.42),
      new THREE.Vector3(-1.95, -0.62, -0.48),
    ],
    0.05,
    innerRubber,
    "gimbal",
  );

  // Machined inner cage tying the lens carriage to the housing walls.
  const cagePieces = [];
  for (const z of [-1.22, 0.05, 1.22]) {
    cagePieces.push(new THREE.BoxGeometry(1.9, 0.075, 0.09).translate(-1.03, 1.17, z));
    cagePieces.push(new THREE.BoxGeometry(1.9, 0.075, 0.09).translate(-1.03, -1.17, z));
    cagePieces.push(new THREE.BoxGeometry(0.075, 2.42, 0.09).translate(-1.93, 0, z));
    cagePieces.push(new THREE.BoxGeometry(0.075, 2.42, 0.09).translate(-0.1, 0, z));
  }
  for (const x of [-1.93, -0.1]) {
    for (const y of [1.17, -1.17]) {
      cagePieces.push(new THREE.BoxGeometry(0.075, 0.075, 2.62).translate(x, y, 0));
    }
  }
  addInternal(pitchPivot, mergePieces(cagePieces), innerGraphite, { partId: "gimbal" });
  for (const z of [-1.22, 0.05, 1.22]) {
    for (const y of [1.17, -1.17]) {
      const bolt = new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10, 1);
      bolt.rotateZ(Math.PI / 2);
      addInternal(pitchPivot, bolt, innerGold, {
        x: -0.055,
        y,
        z,
        partId: "gimbal",
      });
    }
  }
  for (const [y, z] of [
    [0.62, 0.42],
    [-0.62, 0.42],
    [0.62, 1.02],
    [-0.62, 1.02],
  ]) {
    internal(
      strut(
        pitchPivot,
        [-1.02, y, z],
        [y > 0 ? -1.24 : -1.3, y > 0 ? 1.17 : -1.17, z],
        0.038,
        innerGraphite,
      ),
    );
  }
  internal(strut(pitchPivot, [-1.24, 0.55, -0.05], [-1.08, 0.55, -1.32], 0.05, innerCopper));
  internal(strut(pitchPivot, [-1.24, -0.55, -0.05], [-1.08, -0.55, -1.32], 0.05, innerCopper));

  const gimbalDaughter = new THREE.BoxGeometry(0.06, 0.92, 1.2);
  addInternal(pitchPivot, gimbalDaughter, innerDarkBoard, {
    x: -0.32,
    y: -0.45,
    z: -0.42,
    partId: "gimbal",
  });
  for (const [y, z, w] of [
    [-0.2, -0.65, 0.34],
    [-0.62, -0.18, 0.28],
    [-0.72, -0.75, 0.22],
  ]) {
    addInternal(pitchPivot, new THREE.BoxGeometry(0.05, 0.18, w), innerChip, {
      x: -0.27,
      y,
      z,
      partId: "gimbal",
    });
  }
  addInternal(pitchPivot, new THREE.BoxGeometry(0.04, 0.16, 0.2), innerGold, {
    x: -0.27,
    y: -0.35,
    z: -0.02,
    partId: "gimbal",
  });
  internal(strut(pitchPivot, [-0.32, -0.95, -0.42], [-0.1, -1.17, -0.42], 0.035, innerGraphite));
  internal(strut(pitchPivot, [-0.32, 0.05, -0.42], [-0.1, 0.6, -0.42], 0.035, innerGraphite));
  cable(
    pitchPivot,
    [
      new THREE.Vector3(-0.32, -0.15, -0.9),
      new THREE.Vector3(-0.55, -0.1, -0.7),
      new THREE.Vector3(-0.8, 0.05, -0.3),
      new THREE.Vector3(-1.0, 0.08, 0.02),
    ],
    0.022,
    innerAmber,
    "gimbal",
  );

  const pitchHub = new THREE.CylinderGeometry(0.3, 0.3, 0.26, 24, 1);
  pitchHub.rotateZ(Math.PI / 2);
  addInternal(pitchPivot, pitchHub, innerGraphite, {
    x: -1.6,
    y: 0.18,
    z: -0.62,
    partId: "gimbal",
  });
  const pitchCoil = new THREE.TorusGeometry(0.22, 0.055, 8, 24);
  pitchCoil.rotateY(Math.PI / 2);
  addInternal(pitchPivot, pitchCoil, innerCopper, {
    x: -1.46,
    y: 0.18,
    z: -0.62,
    partId: "gimbal",
  });

  const statorCore = new THREE.CylinderGeometry(0.96, 0.96, 0.84, 36, 1);
  const coilUnit = new THREE.BoxGeometry(0.5, 0.62, 0.3);
  const coilPieces = [];
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU;
    const geometry = coilUnit.clone();
    const matrix = new THREE.Matrix4()
      .makeRotationY(-angle)
      .setPosition(Math.cos(angle) * 1.15, 1.06, Math.sin(angle) * 1.15);
    geometry.applyMatrix4(matrix);
    coilPieces.push(geometry);
  }
  const coilAssembly = mergePieces(coilPieces);
  const pcbRing = new THREE.CylinderGeometry(1.34, 1.34, 0.05, 36, 1);
  const pcbChipPieces = [];
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * TAU + 0.4;
    pcbChipPieces.push(
      new THREE.BoxGeometry(0.24, 0.07, 0.2).translate(
        Math.cos(angle) * 1.38,
        0.79,
        Math.sin(angle) * 1.38,
      ),
    );
  }
  const pcbChips = mergePieces(pcbChipPieces);
  const spindle = new THREE.CylinderGeometry(0.14, 0.16, 0.95, 18, 1);
  const motorBearing = new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24, 1);
  const bearingRing = new THREE.TorusGeometry(0.34, 0.04, 8, 24).rotateX(Math.PI / 2);
  const phaseWire = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.35, 0.46, 0.1),
      new THREE.Vector3(1.26, 0.8, 0.22),
      new THREE.Vector3(1.08, 1.08, 0.32),
    ]),
    16,
    0.055,
    6,
    false,
  );

  const rotorMagnets = [];
  for (let i = 0; i < 20; i += 1) {
    const angle = (i / 20) * TAU;
    rotorMagnets.push(
      new THREE.BoxGeometry(0.14, 0.4, 0.2)
        .rotateY(-angle)
        .translate(Math.cos(angle) * 1.43, 0.91, Math.sin(angle) * 1.43),
    );
  }
  const rotorMagnetsGeometry = mergePieces(rotorMagnets);
  const magnetRetainer = new THREE.TorusGeometry(1.46, 0.045, 8, 42).rotateX(Math.PI / 2);
  const statorSpider = [];
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * TAU + Math.PI / 2;
    statorSpider.push(
      new THREE.BoxGeometry(1.46, 0.09, 0.2)
        .rotateY(-angle)
        .translate(Math.cos(angle) * 0.75, 0.52, Math.sin(angle) * 0.75),
    );
  }
  const statorSpiderGeometry = mergePieces(statorSpider);
  const shaftCap = new THREE.CylinderGeometry(0.19, 0.22, 0.16, 20, 1);
  const shaftNut = new THREE.CylinderGeometry(0.27, 0.27, 0.09, 6, 1);
  const statorBolts = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * TAU + 0.3;
    statorBolts.push(
      new THREE.CylinderGeometry(0.055, 0.055, 0.05, 8, 1).translate(
        Math.cos(angle) * 1.2,
        0.8,
        Math.sin(angle) * 1.2,
      ),
    );
  }
  const statorBoltGeometry = mergePieces(statorBolts);

  for (const corner of CORNERS) {
    const motorGroup = motorsLayer.children[CORNERS.indexOf(corner)];
    if (!motorGroup) continue;
    addInternal(motorGroup, statorCore, innerGraphite, { y: 1.06, partId: "motors" });
    addInternal(motorGroup, coilAssembly, innerCopper, { partId: "motors" });
    addInternal(motorGroup, pcbRing, innerBoard, { y: 0.74, partId: "motors" });
    addInternal(motorGroup, pcbChips, innerChip, { partId: "motors" });
    addInternal(motorGroup, motorBearing, innerGraphite, { y: 1.28, partId: "motors" });
    addInternal(motorGroup, bearingRing, innerCopper, { y: 1.44, partId: "motors" });
    addInternal(motorGroup, spindle, innerGraphite, { y: 1.3, partId: "motors" });
    addInternal(motorGroup, phaseWire, innerAmber, { partId: "motors" });
    addInternal(motorGroup, rotorMagnetsGeometry, innerGraphite, { partId: "motors" });
    addInternal(motorGroup, magnetRetainer, innerCopper, { y: 0.7, partId: "motors" });
    addInternal(motorGroup, statorSpiderGeometry, innerGraphite, { partId: "motors" });
    addInternal(motorGroup, statorBoltGeometry, innerGold, { partId: "motors" });
    addInternal(motorGroup, shaftCap, packFrameMaterial, { y: 1.52, partId: "motors" });
    addInternal(motorGroup, shaftNut, innerGold, { y: 1.64, partId: "motors" });
    cable(
      motorGroup,
      [
        new THREE.Vector3(-1.34, 0.46, 0.5),
        new THREE.Vector3(-1.25, 0.8, 0.44),
        new THREE.Vector3(-1.05, 1.06, 0.34),
      ],
      0.05,
      innerCopper,
      "motors",
    );
    cable(
      motorGroup,
      [
        new THREE.Vector3(0.28, 0.46, -1.36),
        new THREE.Vector3(0.38, 0.8, -1.2),
        new THREE.Vector3(0.5, 1.06, -1.02),
      ],
      0.05,
      innerAmber,
      "motors",
    );
  }

  for (const sx of [-1, 1]) {
    const barrel = new THREE.CylinderGeometry(0.24, 0.26, 0.55, 24, 1, true);
    barrel.rotateX(Math.PI / 2);
    addInternal(avoidanceLayer, barrel, innerGraphite, {
      x: 1.08 * sx,
      y: 0.6,
      z: 10.18,
      partId: "avoidance",
    });
    addInternal(avoidanceLayer, new THREE.BoxGeometry(0.9, 0.9, 0.08), innerBoard, {
      x: 1.08 * sx,
      y: 0.6,
      z: 9.9,
      partId: "avoidance",
    });
    addInternal(avoidanceLayer, new THREE.BoxGeometry(0.38, 0.38, 0.05), sensorDie, {
      x: 1.08 * sx,
      y: 0.6,
      z: 9.96,
      partId: "avoidance",
    });
  }
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.55, 0.42, 0.45), innerGraphite, {
    y: -0.08,
    z: 10.16,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.48, 0.06, 0.4), innerCopper, {
    y: 0.16,
    z: 10.16,
    partId: "avoidance",
  });
  for (const sx of [-1, 1]) {
    addInternal(avoidanceLayer, new THREE.BoxGeometry(0.16, 1.5, 0.5), innerGraphite, {
      x: 1.75 * sx,
      y: 0.15,
      z: 10.1,
      partId: "avoidance",
    });
  }
  addInternal(avoidanceLayer, plate(3.8, 1.1, 0.3, 0.12, 0.02), innerGraphite, {
    y: -0.68,
    z: 10.08,
    partId: "avoidance",
  });
  cable(
    avoidanceLayer,
    [
      new THREE.Vector3(-1.08, 0.35, 9.95),
      new THREE.Vector3(-0.7, 0.1, 10.06),
      new THREE.Vector3(-0.2, -0.02, 10.14),
    ],
    0.04,
    innerAmber,
    "avoidance",
  );

  // Rear bulkhead carrying the sensing controller, tied into the visor frame.
  addInternal(avoidanceLayer, new THREE.BoxGeometry(2.9, 1.9, 0.09), innerGraphite, {
    y: 0.12,
    z: 9.6,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.BoxGeometry(2.3, 1.35, 0.06), innerDarkBoard, {
    y: 0.14,
    z: 9.68,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.62, 0.42, 0.1), innerChip, {
    x: -0.55,
    y: 0.05,
    z: 9.73,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.44, 0.5, 0.1), innerChip, {
    x: 0.35,
    y: 0.3,
    z: 9.73,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.5, 0.3, 0.1), innerChip, {
    x: 0.6,
    y: -0.25,
    z: 9.73,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.24, 0.16, 0.08), innerGold, {
    x: -0.15,
    y: -0.35,
    z: 9.73,
    partId: "avoidance",
  });
  for (const x of [-0.9, 0.9]) {
    for (const y of [-0.32, 0.55]) {
      addInternal(avoidanceLayer, new THREE.CylinderGeometry(0.055, 0.06, 0.32, 10, 1), innerGold, {
        x,
        y,
        z: 9.78,
        rx: Math.PI / 2,
        partId: "avoidance",
      });
    }
  }
  for (const sx of [-1, 1]) {
    addInternal(avoidanceLayer, new THREE.BoxGeometry(3.62, 0.1, 0.13), innerGraphite, {
      y: sx > 0 ? 0.9 : -0.6,
      z: 10.11,
      partId: "avoidance",
    });
    addInternal(avoidanceLayer, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10, 1), innerGold, {
      x: 1.75 * sx,
      y: sx > 0 ? 0.9 : -0.6,
      z: 10.11,
      rx: Math.PI / 2,
      partId: "avoidance",
    });
    cable(
      avoidanceLayer,
      [
        new THREE.Vector3(1.08 * sx, 0.35, 9.96),
        new THREE.Vector3(0.72 * sx, 0.22, 9.8),
        new THREE.Vector3(0.34 * sx, 0.18, 9.72),
      ],
      0.032,
      sx > 0 ? innerCopper : innerAmber,
      "avoidance",
    );
  }
  addInternal(avoidanceLayer, new THREE.BoxGeometry(0.34, 0.34, 0.36), innerGraphite, {
    y: -0.42,
    z: 10.04,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.TorusGeometry(0.19, 0.03, 8, 20), innerCopper, {
    y: -0.42,
    z: 10.2,
    partId: "avoidance",
  });
  addInternal(avoidanceLayer, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16, 1), innerLens, {
    y: -0.42,
    z: 10.21,
    rx: Math.PI / 2,
    partId: "avoidance",
  });

  const innerBelly = innerGraphite.clone();
  innerBelly.color.setHex(0x2a3036);
  innerBelly.metalness = 0.55;
  innerBelly.roughness = 0.68;
  innerBelly.envMapIntensity = 0.4;
  addInternal(bellyLayer, plate(1.7, 2.8, 0.4, 0.14, 0.03), innerBelly, {
    x: -2.08,
    y: -1.5,
    z: 3.1,
    partId: "belly",
  });
  for (const z of [2.4, 3.8]) {
    addInternal(bellyLayer, new THREE.CylinderGeometry(0.34, 0.38, 0.12, 24, 1), innerBelly, {
      x: -2.0,
      y: -1.6,
      z,
      partId: "belly",
    });
  }
  addInternal(bellyLayer, plate(1.6, 1.9, 0.24, 0.08, 0.02), innerBoard, {
    x: -2.1,
    y: -1.32,
    z: 1.2,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.BoxGeometry(0.6, 0.12, 0.5), innerChip, {
    x: -2.1,
    y: -1.25,
    z: 1.05,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.BoxGeometry(0.45, 0.1, 0.4), innerChip, {
    x: -1.9,
    y: -1.25,
    z: 1.75,
    partId: "belly",
  });

  // Downvision module carriage on the retained side of the cut.
  const visionBoardMaterial = innerDarkBoard;
  addInternal(bellyLayer, new THREE.BoxGeometry(1.0, 0.12, 1.9), visionBoardMaterial, {
    x: -2.35,
    y: -1.36,
    z: 3.4,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.BoxGeometry(0.44, 0.2, 0.5), innerChip, {
    x: -2.35,
    y: -1.24,
    z: 2.85,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.BoxGeometry(0.34, 0.16, 0.4), innerChip, {
    x: -2.55,
    y: -1.25,
    z: 3.75,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.BoxGeometry(0.42, 0.1, 0.34), innerGold, {
    x: -2.15,
    y: -1.24,
    z: 3.9,
    partId: "belly",
  });
  for (const z of [2.65, 4.15]) {
    addInternal(bellyLayer, new THREE.CylinderGeometry(0.055, 0.06, 0.3, 10, 1), packFrameMaterial, {
      x: -2.1,
      y: -1.5,
      z,
      partId: "belly",
    });
  }
  const visionBarrel = new THREE.CylinderGeometry(0.28, 0.32, 0.34, 24, 1, true);
  addInternal(bellyLayer, visionBarrel, innerGraphite, {
    x: -1.52,
    y: -1.66,
    z: 3.4,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.TorusGeometry(0.3, 0.035, 8, 24), innerCopper, {
    x: -1.52,
    y: -1.79,
    z: 3.4,
    rx: Math.PI / 2,
    partId: "belly",
  });
  const visionElement = new THREE.CylinderGeometry(0.21, 0.21, 0.04, 20, 1);
  addInternal(bellyLayer, visionElement, innerLens, {
    x: -1.52,
    y: -1.81,
    z: 3.4,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.TorusGeometry(0.4, 0.055, 8, 28), packFrameMaterial, {
    x: -1.52,
    y: -1.59,
    z: 3.4,
    rx: Math.PI / 2,
    partId: "belly",
  });
  for (const z of [3.05, 3.75]) {
    addInternal(bellyLayer, new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8, 1), packFrameMaterial, {
      x: -1.52,
      y: -1.5,
      z,
      partId: "belly",
    });
  }
  internal(
    strut(
      bellyLayer,
      [-1.52, -1.59, 3.05],
      [-2.2, -1.52, 2.6],
      0.04,
      packFrameMaterial,
    ),
  );
  internal(
    strut(
      bellyLayer,
      [-1.52, -1.59, 3.75],
      [-2.2, -1.52, 4.2],
      0.04,
      packFrameMaterial,
    ),
  );
  addInternal(bellyLayer, new THREE.BoxGeometry(0.5, 0.36, 0.62), innerGraphite, {
    x: -2.68,
    y: -1.35,
    z: 1.35,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.TorusGeometry(0.2, 0.03, 8, 20), innerCopper, {
    x: -2.68,
    y: -1.55,
    z: 1.35,
    rx: Math.PI / 2,
    partId: "belly",
  });
  const tofLens = new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16, 1);
  addInternal(bellyLayer, tofLens, innerLens, {
    x: -2.68,
    y: -1.56,
    z: 1.35,
    partId: "belly",
  });

  // Underside of the vision carriage: access panel, screws, connector and a
  // service cable so the bay reads as hardware from the section view below.
  addInternal(bellyLayer, plate(1.34, 1.96, 0.3, 0.035, 0.02), innerDarkBoard, {
    x: -2.1,
    y: -1.585,
    z: 3.1,
    partId: "belly",
  });
  for (const [sx, sz] of [
    [-2.63, 2.35],
    [-1.57, 2.35],
    [-2.63, 3.85],
    [-1.57, 3.85],
  ]) {
    addInternal(bellyLayer, new THREE.CylinderGeometry(0.045, 0.045, 0.035, 10, 1), innerGold, {
      x: sx,
      y: -1.605,
      z: sz,
      partId: "belly",
    });
  }
  addInternal(bellyLayer, new THREE.BoxGeometry(0.3, 0.14, 0.22), innerGold, {
    x: -2.62,
    y: -1.62,
    z: 4.16,
    partId: "belly",
  });
  for (const x of [-2.6, -2.36, -2.12]) {
    addInternal(bellyLayer, new THREE.BoxGeometry(0.12, 0.05, 0.5), innerGraphite, {
      x,
      y: -1.6,
      z: 1.95,
      partId: "belly",
    });
  }
  cable(
    bellyLayer,
    [
      new THREE.Vector3(-1.62, -1.58, 4.06),
      new THREE.Vector3(-1.72, -1.63, 3.4),
      new THREE.Vector3(-1.62, -1.62, 2.5),
    ],
    0.04,
    innerCopper,
    "belly",
  );
  cable(
    bellyLayer,
    [
      new THREE.Vector3(-2.68, -1.58, 1.6),
      new THREE.Vector3(-2.2, -1.64, 2.05),
      new THREE.Vector3(-1.62, -1.6, 2.45),
    ],
    0.03,
    innerAmber,
    "belly",
  );

  addInternal(bellyLayer, new THREE.BoxGeometry(0.13, 0.13, 2.1), packFrameMaterial, {
    x: -2.95,
    y: -1.44,
    z: 1.3,
    partId: "belly",
  });
  cable(
    bellyLayer,
    [
      new THREE.Vector3(-2.6, -1.3, 1.55),
      new THREE.Vector3(-1.9, -1.28, 2.1),
      new THREE.Vector3(-1.45, -1.42, 3.15),
    ],
    0.035,
    innerAmber,
    "belly",
  );
  cable(
    bellyLayer,
    [
      new THREE.Vector3(-2.75, -1.28, 2.9),
      new THREE.Vector3(-2.2, -1.22, 3.15),
      new THREE.Vector3(-1.7, -1.36, 3.4),
    ],
    0.045,
    innerCopper,
    "belly",
  );

  const bellyRibMaterial = materials.darkMagnesium.clone();
  bellyRibMaterial.color.setHex(0x3a4149);
  for (const z of [-1.8, -7.2, 4.75]) {
    const section = hullSample(z);
    const points = [];
    for (let i = 0; i <= 16; i += 1) {
      const x = (-1 + (i / 16) * 2) * section.a * 0.965;
      const outer = section.bottom * Math.pow(1 - Math.pow(Math.abs(x) / section.a, HULL_EXPONENT), 1 / HULL_EXPONENT);
      points.push(new THREE.Vector3(x, -outer * 0.9 + 0.04, z));
    }
    addMesh(
      bellyLayer,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 36, 0.06, 6, false),
      bellyRibMaterial,
    );
  }
  cable(
    bellyLayer,
    [
      new THREE.Vector3(-2.7, -1.25, -9.2),
      new THREE.Vector3(-2.5, -1.35, -4.5),
      new THREE.Vector3(-2.8, -1.3, 0.5),
      new THREE.Vector3(-2.4, -1.2, 6.6),
    ],
    0.07,
    innerRubber,
    "belly",
  );
  addInternal(bellyLayer, new THREE.BoxGeometry(1.1, 0.28, 1.3), innerGraphite, {
    x: -3.35,
    y: -1.35,
    z: -6.0,
    partId: "belly",
  });
  addInternal(bellyLayer, new THREE.BoxGeometry(0.5, 0.18, 8.2), innerGraphite, {
    x: -2.2,
    y: -1.28,
    z: -5.0,
    partId: "belly",
  });

  // ---------------------------------------------------------------------------
  // Section liners

  addLiner(canopyLayer, canopyShell.geometry, "canopy", {
    pivot: [0, 1.0, 5.7],
    scale: [0.988, 0.985, 0.992],
  });
  addLiner(batteryLayer, batteryShell.geometry, "battery", {
    pivot: [0, 1.0, -4.8],
    scale: [0.988, 0.985, 0.992],
  });
  addLiner(bellyLayer, bellyShell.geometry, "belly", {
    pivot: [0, -0.6, -0.55],
    scale: [0.988, 0.978, 0.992],
  });
  addLiner(avoidanceLayer, noseMask.geometry, "avoidance", {
    pivot: [0, 0.05, 10.25],
    scale: [0.94, 0.94, 0.95],
    color: 0x14181d,
  });
  addLiner(pitchPivot, cameraBodyMesh.geometry, "gimbal", {
    scale: [0.95, 0.95, 0.96],
    color: 0x14181d,
  });

  // ---------------------------------------------------------------------------
  // Explode

  const MAX_DELAY = 0.4;
  let explodeCurrent = 0;
  let explodeTarget = 0;
  let interiorsVisible = false;
  const exteriorPicks = pickMeshes.filter((mesh) => mesh.visible);
  const syncInteriors = () => {
    const visible = explodeCurrent > 0 || section.id !== null;
    if (interiorsVisible === visible) return;
    interiorsVisible = visible;
    for (const mesh of interiors) mesh.visible = visible;
  };

  const setExplodeProgress = (value) => {
    explodeCurrent = value;
    syncInteriors();
    const span = 1 - MAX_DELAY;
    for (const meta of layers) {
      const local = THREE.MathUtils.clamp((value - meta.delay) / span, 0, 1);
      const eased = easeInOutCubic(local);
      meta.group.position.copy(meta.explodeOffset).multiplyScalar(eased);
      for (const child of meta.explodeChildren) {
        const childLocal = THREE.MathUtils.clamp((value - child.delay) / span, 0, 1);
        const childEased = easeInOutCubic(childLocal);
        child.object.position.copy(child.base).addScaledVector(child.offset, childEased);
      }
    }
  };

  const setExplode = (value) => {
    explodeTarget = THREE.MathUtils.clamp(value, 0, 1);
  };

  const setExplodeImmediate = (value) => {
    explodeTarget = THREE.MathUtils.clamp(value, 0, 1);
    setExplodeProgress(explodeTarget);
  };

  // ---------------------------------------------------------------------------
  // Section

  const SECTION_SPECS = {
    canopy: { normal: [-1, 0, 0], from: 16, to: 1.35 },
    battery: { normal: [0, -1, 0], from: 6, to: 1.72 },
    gimbal: { normal: [-1, 0, 0], from: 13, to: 0 },
    motors: { normal: [0, -1, 0], from: 8, to: 1.86 },
    avoidance: { normal: [0, 0, -1], from: 20, to: 10.24 },
    belly: { normal: [-1, 0, 0], from: 16, to: -2.95 },
  };

  // Internal modules that sit inside a shell must be cut with that shell,
  // otherwise their unclipped halves hang in the removed volume.
  const SECTION_EXTRA_CLIP = {
    battery: ["sensors", "mainboard"],
    belly: ["mainboard", "sensors"],
  };

  const SECTION_LIGHTS = {
    canopy: {
      position: [3.2, 3.1, 6.4],
      target: [0, 1.5, 5.8],
      size: [10, 6],
      intensity: 2.2,
      fill: {
        position: [0.8, 2.5, 6.4],
        target: [-0.3, 1.2, 5.9],
        size: [5, 4],
        intensity: 1.3,
      },
    },
    battery: {
      position: [2.6, 2.5, -4.8],
      target: [0, 1.1, -4.8],
      size: [10, 6],
      intensity: 2.0,
      fill: {
        position: [-0.2, 2.3, -3.0],
        target: [-2.2, 0.9, -5.0],
        size: [7, 5],
        intensity: 1.1,
      },
    },
    gimbal: {
      position: [3.4, -4.6, 8.4],
      target: [0, -4.75, 8.3],
      size: [4.6, 3.6],
      intensity: 2.2,
      fill: {
        position: [2.0, -3.8, 10.0],
        target: [-0.8, -4.9, 8.2],
        size: [3.4, 2.8],
        intensity: 1.2,
      },
    },
    motors: {
      position: [15.8, 5.2, 15.8],
      target: [15.8, 1.0, 15.8],
      size: [5.2, 5.2],
      intensity: 2.0,
      fill: {
        position: [13.4, 1.6, 18.0],
        target: [15.8, 1.1, 15.8],
        size: [4.4, 4.4],
        intensity: 1.1,
      },
    },
    avoidance: {
      position: [0, 1.2, 12.6],
      target: [0, 0.4, 9.6],
      size: [5.4, 4.2],
      intensity: 1.7,
      fill: {
        position: [0, -1.5, 12.0],
        target: [0, 0.35, 9.9],
        size: [4.6, 3.2],
        intensity: 1.0,
      },
      core: {
        position: [0, 0.4, 10.7],
        color: 0xcfe8ff,
        intensity: 8,
        distance: 4.5,
      },
    },
    belly: {
      position: [7.2, -3.0, 4.2],
      target: [-1.9, -1.6, 2.9],
      size: [9, 5],
      intensity: 3.2,
      fill: {
        position: [1.0, -5.6, 4.6],
        target: [-1.9, -1.5, 2.9],
        size: [7, 4.5],
        intensity: 2.2,
      },
      core: {
        position: [-1.3, -2.2, 3.6],
        color: 0xbfe0ff,
        intensity: 2.5,
        distance: 2.8,
      },
    },
  };

  const section = {
    id: null,
    plane: null,
    spec: null,
    progress: 0,
    cuts: [],
    outline: null,
    hidden: [],
    light: null,
    lightSpec: null,
    fill: null,
    fillSpec: null,
    core: null,
    coreSpec: null,
  };

  // Keep the shader layout stable when changing cutaways. Reusing these
  // lights and the same plane count avoids recompiling unrelated materials.
  const keyLamp = new THREE.RectAreaLight(0xe3efff, 0);
  const fillLamp = new THREE.RectAreaLight(0xffe8d2, 0);
  const coreLamp = new THREE.PointLight(0xd8ecff, 0);
  root.add(keyLamp, fillLamp, coreLamp);
  // A shaft and its rotor share finishes, but only the shaft should be cut.
  // Give each cuttable layer its own plane, cloning only cross-layer finishes.
  const uncut = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1000);
  const fixedPlanes = [uncut];
  const fixedCopies = new Map();
  const cutLayers = new Set([...Object.keys(SECTION_SPECS), ...Object.values(SECTION_EXTRA_CLIP).flat()]);
  for (const meta of layers) {
    const planes = cutLayers.has(meta.id) ? [uncut] : fixedPlanes;
    meta.planes = planes;
    const copies = new Map();
    meta.group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const target = mesh.userData.noClip ? fixedPlanes : planes;
      const material = mesh.material;
      if (material.clippingPlanes && material.clippingPlanes !== target) {
        const variants = target === fixedPlanes ? fixedCopies : copies;
        if (!variants.has(material)) variants.set(material, material.clone());
        mesh.material = variants.get(material);
      }
      mesh.material.clippingPlanes = target;
    });
    collectGlow(meta);
  }

  const clearSection = () => {
    if (!section.id) return;
    for (const planes of section.cuts) planes[0] = uncut;
    if (section.outline) {
      section.outline.parent?.remove(section.outline);
      section.outline.geometry.dispose();
      section.outline.material.dispose();
      section.outline = null;
    }
    for (const object of section.hidden) {
      object.visible = true;
    }
    keyLamp.intensity = fillLamp.intensity = coreLamp.intensity = 0;
    section.id = null;
    syncInteriors();
    section.plane = null;
    section.spec = null;
    section.progress = 0;
    section.cuts = [];
    section.hidden = [];
    section.light = null;
    section.lightSpec = null;
    section.fill = null;
    section.fillSpec = null;
    section.core = null;
    section.coreSpec = null;
  };

  const buildSectionOutline = (meshes, plane) => {
    const positions = [];
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const cut = new THREE.Vector3();

    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      if (!geometry?.attributes?.position) continue;
      const attribute = geometry.attributes.position;
      const indices = geometry.index?.array;
      const count = indices ? indices.length : attribute.count;
      for (let i = 0; i + 2 < count; i += 3) {
        a.fromBufferAttribute(attribute, indices ? indices[i] : i).applyMatrix4(mesh.matrixWorld);
        b.fromBufferAttribute(attribute, indices ? indices[i+1] : i+1).applyMatrix4(mesh.matrixWorld);
        c.fromBufferAttribute(attribute, indices ? indices[i+2] : i+2).applyMatrix4(mesh.matrixWorld);
        const da = plane.distanceToPoint(a);
        const db = plane.distanceToPoint(b);
        const dc = plane.distanceToPoint(c);
        const hits = 0 + (da * db < 0 ? 1 : 0) + (db * dc < 0 ? 1 : 0) + (dc * da < 0 ? 1 : 0);
        if (hits !== 2) continue;
        if (da * db < 0) {
          cut.copy(a).lerp(b, da / (da - db));
          positions.push(cut.x, cut.y, cut.z);
        }
        if (db * dc < 0) {
          cut.copy(b).lerp(c, db / (db - dc));
          positions.push(cut.x, cut.y, cut.z);
        }
        if (dc * da < 0) {
          cut.copy(c).lerp(a, dc / (dc - da));
          positions.push(cut.x, cut.y, cut.z);
        }
      }
    }

    if (!positions.length) return null;
    const filtered = [];
    for (let i = 0; i + 5 < positions.length; i += 6) {
      const dx = positions[i + 3] - positions[i];
      const dy = positions[i + 4] - positions[i + 1];
      const dz = positions[i + 5] - positions[i + 2];
      if (dx * dx + dy * dy + dz * dz < 0.004) continue;
      filtered.push(...positions.slice(i, i + 6));
    }
    if (!filtered.length) return null;
    const outlineGeometry = new THREE.BufferGeometry();
    outlineGeometry.setAttribute("position", new THREE.Float32BufferAttribute(filtered, 3));
    const outlineMaterial = new THREE.LineBasicMaterial({
      color: 0x9ad8ea,
      transparent: true,
      opacity: 0,
      toneMapped: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const outline = new THREE.LineSegments(outlineGeometry, outlineMaterial);
    outline.renderOrder = 4;
    root.add(outline);
    return outline;
  };

  const setSection = (partId) => {
    clearSection();
    const spec = SECTION_SPECS[partId];
    if (!spec) return false;
    const meta = layerMeta.get(partId);
    if (!meta) return false;

    const normal = new THREE.Vector3(...spec.normal).normalize();
    const plane = new THREE.Plane(normal, spec.from);
    const clippedMeshes = [];
    for (const id of [partId, ...(SECTION_EXTRA_CLIP[partId] ?? [])]) {
      const { planes } = layerMeta.get(id);
      planes[0] = plane;
      section.cuts.push(planes);
    }
    meta.group.traverse((object) => {
      if (object.userData.hideWhenSectioned) {
        object.visible = false;
        section.hidden.push(object);
        return;
      }
      if (!object.isMesh || object.userData.noClip) return;
      clippedMeshes.push(object);
    });

    root.updateMatrixWorld(true);
    const outline = buildSectionOutline(
      clippedMeshes,
      new THREE.Plane(normal.clone(), spec.to),
    );

    section.id = partId;
    syncInteriors();
    section.plane = plane;
    section.spec = spec;
    section.progress = 0;
    section.outline = outline;

    const lightSpec = SECTION_LIGHTS[partId];
    if (lightSpec) {
      const light = keyLamp;
      [light.width, light.height] = lightSpec.size;
      light.position.set(...lightSpec.position);
      light.lookAt(new THREE.Vector3(...lightSpec.target));
      section.light = light;
      section.lightSpec = lightSpec;

      if (lightSpec.fill) {
        const fill = fillLamp;
        [fill.width, fill.height] = lightSpec.fill.size;
        fill.position.set(...lightSpec.fill.position);
        fill.lookAt(new THREE.Vector3(...lightSpec.fill.target));
        section.fill = fill;
        section.fillSpec = lightSpec.fill;
      }

      if (lightSpec.core) {
        const core = coreLamp;
        core.distance = lightSpec.core.distance ?? 6;
        core.color.set(lightSpec.core.color ?? 0xd8ecff);
        core.position.set(...lightSpec.core.position);
        section.core = core;
        section.coreSpec = lightSpec.core;
      }
    }

    return true;
  };

  // ---------------------------------------------------------------------------
  // Hover and inspection highlight

  let hoveredPart = null;
  let pinnedPart = null;

  const setHover = (partId) => {
    hoveredPart = partId ?? null;
  };
  const setInspection = (partId) => {
    pinnedPart = partId ?? null;
  };
  const activePart = () => pinnedPart ?? hoveredPart;
  const isSectionable = (partId) => Boolean(SECTION_SPECS[partId]);

  // ---------------------------------------------------------------------------
  // Labels

  const labels = [
    {
      text: "折叠桨叶",
      sub: "FOLDING PROPELLER",
      layer: propsLayer,
      local: new THREE.Vector3(-MOTOR_X + 3.4, HUB_Y + 1.2, MOTOR_Z - 3.2),
    },
    {
      text: "无刷电机",
      sub: "BRUSHLESS MOTOR",
      layer: motorsLayer,
      local: new THREE.Vector3(MOTOR_X - 2.2, MOTOR_Y + 0.9, MOTOR_Z + 2.2),
    },
    {
      text: "机身顶盖",
      sub: "COMPOSITE SHELL",
      layer: canopyLayer,
      local: new THREE.Vector3(-4.7, 3.1, 5.6),
    },
    {
      text: "智能电池组",
      sub: "INTELLIGENT BATTERY",
      layer: batteryLayer,
      local: new THREE.Vector3(-5.9, 3.1, -4.6),
    },
    {
      text: "飞控主板",
      sub: "FLIGHT CONTROLLER",
      layer: boardLayer,
      local: new THREE.Vector3(4.6, -0.75, 1.0),
    },
    {
      text: "传感器组",
      sub: "SENSOR ARRAY",
      layer: sensorLayer,
      local: new THREE.Vector3(3.0, 0.6, -4.0),
    },
    {
      text: "双摄云台相机",
      sub: "DUAL-CAMERA GIMBAL",
      layer: gimbalLayer,
      local: new THREE.Vector3(-2.1, -5.0, 8.4),
    },
    {
      text: "全向感知模组",
      sub: "OMNIDIRECTIONAL SENSING",
      layer: avoidanceLayer,
      local: new THREE.Vector3(2.6, 1.6, 10.4),
    },
    {
      text: "镁铝骨架",
      sub: "MAGNESIUM FRAME",
      layer: frameLayer,
      local: new THREE.Vector3(-11.5, 0.1, 11.5),
    },
    {
      text: "底壳与下视感知",
      sub: "BELLY · DOWNWARD VISION",
      layer: bellyLayer,
      local: new THREE.Vector3(-6.6, -2.4, 5.2),
    },
  ];

  // ---------------------------------------------------------------------------
  // Part data

  const partData = {
    propellers: {
      eyebrow: "PROPULSION · 01",
      title: "折叠桨叶",
      latin: "FOLDING PROPELLER",
      group: "propulsion",
      stats: [
        { value: "24 cm", label: "直径" },
        { value: "碳纤维复合", label: "材质" },
        { value: "78 dB", label: "巡航噪声" },
      ],
      desc: "双叶折叠桨，直径 24 厘米。桨叶用碳纤维复合料压制，桨尖收窄后掠，巡航噪声压到 78 分贝。停机后向机身两侧内折，收进 221 毫米的收纳长度。",
    },
    motors: {
      eyebrow: "PROPULSION · 02",
      title: "无刷电机",
      latin: "BRUSHLESS MOTOR",
      group: "propulsion",
      stats: [
        { value: "9400 rpm", label: "峰值转速" },
        { value: "1.4 kg", label: "单机拉力" },
        { value: "双列密封", label: "轴承" },
      ],
      desc: "外转子无刷电机，峰值转速每分钟 9400 转。单机拉力 1.4 公斤，四机合力留出约 40% 推力余量。轴承处做了防尘唇口，桨盘附近不进水。",
    },
    canopy: {
      eyebrow: "STRUCTURE · 01",
      title: "机身顶盖",
      latin: "COMPOSITE SHELL",
      group: "structure",
      stats: [
        { value: "96 g", label: "重量" },
        { value: "铜箔内衬", label: "屏蔽" },
        { value: "一体热压", label: "成型" },
      ],
      desc: "前段顶盖一体热压成型，重量 96 克。内衬铜箔做电磁屏蔽，把图传天线与飞控隔开。黑色视窗与顶盖齐平收边，前向感知藏在视窗后面。",
    },
    battery: {
      eyebrow: "POWER · 01",
      title: "智能电池组",
      latin: "INTELLIGENT BATTERY",
      group: "power",
      stats: [
        { value: "5000 mAh", label: "容量" },
        { value: "77 Wh", label: "能量" },
        { value: "400 次", label: "循环" },
      ],
      desc: "后段顶盖就是电池本体，容量 5000 毫安时，对应 46 分钟巡航。两侧释放键同时按下即可抽出。电芯之间垫了相变散热层，连续快充时机身不积热。",
    },
    mainboard: {
      eyebrow: "COMPUTE · 01",
      title: "飞控主板",
      latin: "FLIGHT CONTROLLER",
      group: "compute",
      stats: [
        { value: "六核 SoC", label: "处理器" },
        { value: "32 TOPS", label: "算力" },
        { value: "32 GB", label: "板载存储" },
      ],
      desc: "六核飞行 SoC，飞控与图传分板布置，各自走独立电源轨。板载 32 GB 存储记录飞行日志，保留最近 30 次起降。大颗器件底部都点了胶。",
    },
    avoidance: {
      eyebrow: "SENSING · 01",
      title: "全向感知模组",
      latin: "OMNIDIRECTIONAL SENSING",
      group: "vision",
      stats: [
        { value: "6 向", label: "感知方向" },
        { value: "0.5 至 40 m", label: "探测距离" },
        { value: "30 Hz", label: "刷新率" },
      ],
      desc: "前向双目与侧向鱼眼共用一组黑色视窗，视窗与机身齐平。0.5 至 40 米范围内持续刷新，玻璃幕墙这类弱回波目标也能识别。",
    },
    gimbal: {
      eyebrow: "VISION · 01",
      title: "双摄云台相机",
      latin: "DUAL-CAMERA GIMBAL",
      group: "vision",
      stats: [
        { value: "1 英寸 CMOS", label: "主摄" },
        { value: "4K · 60", label: "HDR 视频" },
        { value: "±0.005°", label: "增稳精度" },
      ],
      desc: "双摄云台，广角主摄与中长焦共用一块方形镜组，两枚镜头并排布置。三轴增稳把抖动压在 ±0.005 度以内，4K 60 帧 HDR 连续录制。云台臂由整块镁铝铣出，线束从轴心穿过。",
    },
    frame: {
      eyebrow: "STRUCTURE · 02",
      title: "镁铝骨架",
      latin: "MAGNESIUM FRAME",
      group: "structure",
      stats: [
        { value: "380 mm", label: "轴距" },
        { value: "折叠铰链", label: "机臂" },
        { value: "128 g", label: "骨架重量" },
      ],
      desc: "镁铝合金骨架把四个电机连成受力闭环。四臂经铰链收向机身两侧，展开后由锁止结构固定。机臂中空，线束从臂内穿过，避开桨盘。",
    },
    sensors: {
      eyebrow: "SENSING · 02",
      title: "传感器组",
      latin: "SENSOR ARRAY",
      group: "compute",
      stats: [
        { value: "双频 GNSS", label: "定位" },
        { value: "±0.1 m", label: "悬停精度" },
        { value: "±0.3 m", label: "返航精度" },
      ],
      desc: "双频 GNSS 加磁罗盘、气压计与九轴 IMU。悬停精度 ±0.1 米，返航落点控制在 ±0.3 米以内。IMU 装在减震浮座上，抑制高频振动。",
    },
    belly: {
      eyebrow: "STRUCTURE · 03",
      title: "底壳与下视感知",
      latin: "BELLY · DOWNWARD VISION",
      group: "structure",
      stats: [
        { value: "双目 + ToF", label: "下视" },
        { value: "3 ms", label: "落地检测" },
        { value: "一体成型", label: "底壳" },
      ],
      desc: "一体成型的底壳，下视双目与红外补光嵌在底面。落地检测在 3 毫秒内切断电机动力，草地、沙地都能识别。尾部集合了存储卡槽与充电接口。",
    },
  };

  // ---------------------------------------------------------------------------
  // Animation

  let cinema = false;
  let propSpeed = 0.9;
  let frameCount = 0;
  const telemetry = { pitch: 0, roll: 0, yaw: 0, alt: 1.2 };

  const update = (delta, elapsed) => {
    const dt = Math.min(delta, 1 / 20);
    const time = elapsed;
    frameCount += 1;

    if (explodeCurrent !== explodeTarget) {
      const next = THREE.MathUtils.damp(explodeCurrent, explodeTarget, 4.2, dt);
      setExplodeProgress(Math.abs(next - explodeTarget) < 0.0005 ? explodeTarget : next);
    }

    const boost = (cinema ? 4.6 : 0) + explodeCurrent * 2.2;
    propSpeed = THREE.MathUtils.damp(propSpeed, 0.9 + boost, 2.6, dt);
    for (const prop of propPivots) {
      prop.pivot.rotation.y += prop.dir * propSpeed * dt;
    }

    const bobAmp = 0.55 * (1 - explodeCurrent * 0.6);
    root.position.y = Math.sin(time * 0.55) * bobAmp;
    root.rotation.z = Math.sin(time * 0.4 + 0.6) * 0.014;
    root.rotation.x = Math.sin(time * 0.31) * 0.011;
    root.rotation.y = Math.sin(time * 0.21) * 0.02;
    telemetry.pitch = THREE.MathUtils.radToDeg(root.rotation.x) + Math.sin(time * 0.9) * 0.35;
    telemetry.roll = THREE.MathUtils.radToDeg(root.rotation.z) + Math.cos(time * 0.8) * 0.4;
    telemetry.yaw = (time * 5.2) % 360;
    telemetry.alt = 1.2 + Math.sin(time * 0.55) * 0.03;

    const gimbalCalm = 1 - THREE.MathUtils.clamp(explodeCurrent * 2.2, 0, 1);
    pitchPivot.rotation.x = Math.sin(time * 0.7) * 0.045 * gimbalCalm;
    pitchPivot.rotation.z = Math.sin(time * 0.53 + 1.1) * 0.03 * gimbalCalm;

    if (frameCount % 2 === 0) {
      for (let i = 0; i < statusMaterials.length; i++) {
        statusMaterials[i].emissiveIntensity = 0.5 + 0.25 * Math.sin(time * 1.2 - i * 0.7);
      }
      const chargeBase = 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(time * 1.1));
      for (let i = 0; i < chargeMaterials.length; i++) {
        chargeMaterials[i].emissiveIntensity = chargeBase * (i < 3 ? 1 : 1.3);
      }
      const strobe = Math.max(0, Math.sin(time * 2.1));
      const strobeSharp = strobe > 0.82 ? 1 : strobe * 0.25;
      armLedRear.emissiveIntensity = 0.3 + strobeSharp * 0.7;
      for (const mesh of armGlowMeshes) {
        mesh.material.opacity = 0.03 + strobeSharp * 0.12;
      }
    }

    const active = activePart();
    if (frameCount % 2 === 0) {
      for (const meta of layers) {
        const target = meta.id === active && meta.id !== section.id ? 1 : 0;
        meta.glow = THREE.MathUtils.damp(meta.glow, target, meta.glow < target ? 9 : 5.5, dt);
        const pulse = 0.5 + 0.16 * Math.sin(time * 3.4);
        for (const entry of meta.glowEntries) {
          if (meta.glow > 0.002) {
            const accent = entry.baseIntensity > 0;
            const tint = accent ? 0.5 : 0.05;
            entry.material.emissive
              .copy(entry.baseEmissive)
              .lerp(meta.glowColor, meta.glow * tint);
            entry.material.emissiveIntensity = entry.baseIntensity + meta.glow * pulse * tint;
            entry.dirty = true;
          } else if (entry.dirty) {
            entry.material.emissive.copy(entry.baseEmissive);
            entry.material.emissiveIntensity = entry.baseIntensity;
            entry.dirty = false;
          }
        }
      }
    }

    if (section.id && section.plane && section.spec) {
      section.progress = THREE.MathUtils.damp(section.progress, 1, 2.4, dt);
      const eased = easeInOutCubic(THREE.MathUtils.clamp(section.progress, 0, 1));
      section.plane.constant = THREE.MathUtils.lerp(section.spec.from, section.spec.to, eased);
      if (section.light && section.lightSpec) {
        section.light.intensity = section.lightSpec.intensity * eased;
      }
      if (section.fill && section.fillSpec) {
        section.fill.intensity = section.fillSpec.intensity * eased;
      }
      if (section.core && section.coreSpec) {
        section.core.intensity = section.coreSpec.intensity * eased;
      }
      if (section.outline) {
        const fade = THREE.MathUtils.clamp((eased - 0.78) / 0.22, 0, 1);
        section.outline.material.opacity =
          fade * (0.24 + 0.05 * Math.sin(time * 2.8));
      }
    }
  };

  setExplodeProgress(0);

  // Frame a single rotor for inspection. Labels still use the whole layer.
  const partBounds = (partId, near = null) => {
    const meta = layerMeta.get(partId);
    if (!meta) return null;
    let subject = meta.group;
    if (near && (partId === "propellers" || partId === "motors")) {
      const point = new THREE.Vector3();
      let best = Infinity;
      for (const hub of meta.group.children) {
        const distance = hub.getWorldPosition(point).distanceToSquared(near);
        if (distance < best) { best = distance; subject = hub; }
      }
    }
    return new THREE.Box3().setFromObject(subject, Boolean(near));
  };

  return {
    root,
    materials,
    partCount: 512,
    partData,
    labels,
    get pickMeshes() {
      return interiorsVisible ? pickMeshes : exteriorPicks;
    },
    update,
    setExplode,
    setExplodeImmediate,
    setHover,
    setInspection,
    setSection,
    clearSection,
    isSectionable,
    partBounds,
    setCinema: (value) => {
      cinema = value;
    },
    telemetry,
    get sectionId() {
      return section.id;
    },
    get activePart() {
      return activePart();
    },
    get pinnedPart() {
      return pinnedPart;
    },
    get hoveredPart() {
      return hoveredPart;
    },
    get explode() {
      return explodeCurrent;
    },
    get explodeTarget() {
      return explodeTarget;
    },
    fit: {
      rotorReach: Math.hypot(MOTOR_X, MOTOR_Z) + propGeometry.boundingSphere.radius,
      hubHeight: HUB_Y,
      minDistanceFactor: 0.1,
      maxDistanceFactor: 2.2,
    },
  };
}
