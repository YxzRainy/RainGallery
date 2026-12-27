import * as THREE from "three";
import {
  createBrushedMaps,
  createCarbonMaps,
  createCompositeMaps,
  createMeshTexture,
  createPcbMaps,
  createPropSkinTexture,
  createTextTexture,
} from "./textures.js";

function setRepeat(maps, x, y) {
  for (const texture of Object.values(maps)) {
    if (texture && texture.isTexture) {
      texture.repeat.set(x, y);
      texture.needsUpdate = true;
    }
  }
}

export function createMaterials(renderer) {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const linear = createBrushedMaps({ circular: false, maxAnisotropy: anisotropy });
  setRepeat(linear, 1.1, 2.4);
  const circular = createBrushedMaps({ circular: true, maxAnisotropy: anisotropy });
  setRepeat(circular, 0.4, 0.4);
  const composite = createCompositeMaps({ maxAnisotropy: anisotropy });
  setRepeat(composite, 2.2, 2.2);
  const carbon = createCarbonMaps({ maxAnisotropy: anisotropy });
  setRepeat(carbon, 5.2, 3.0);
  const pcb = createPcbMaps({ maxAnisotropy: anisotropy });
  const propSkin = createPropSkinTexture();

  // Keep the same texture slots on related finishes. A white texel leaves
  // colour and roughness unchanged without compiling a program per map subset.
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  const coated = (options) => new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide,
    map: white,
    normalMap: composite.normalMap,
    roughnessMap: white,
    clearcoat: 0.04,
    clearcoatRoughness: 0.45,
    ...options,
  });
  const brushed = (options) => new THREE.MeshPhysicalMaterial({
    normalMap: linear.normalMap,
    roughnessMap: white,
    anisotropy: 0.1,
    ...options,
  });

  // Painted composite shells: mostly dielectric, satin rather than glossy, with
  // just enough coat to keep a soft sheen along the crown of the surface.
  const shellGraphite = coated({
    color: 0x555d67,
    metalness: 0.16,
    roughness: 0.5,
    normalScale: new THREE.Vector2(0.1, 0.1),
    roughnessMap: composite.roughnessMap,
    clearcoat: 0.23,
    clearcoatRoughness: 0.34,
    specularIntensity: 0.62,
    envMapIntensity: 1.05,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const batteryShell = coated({
    color: 0x59616c,
    metalness: 0.14,
    roughness: 0.52,
    normalScale: new THREE.Vector2(0.09, 0.09),
    roughnessMap: composite.roughnessMap,
    clearcoatRoughness: 0.46,
    specularIntensity: 0.58,
    envMapIntensity: 1.0,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const bellyGraphite = coated({
    color: 0x23272c,
    metalness: 0.2,
    roughness: 0.56,
    normalScale: new THREE.Vector2(0.12, 0.12),
    roughnessMap: composite.roughnessMap,
    clearcoatRoughness: 0.5,
    specularIntensity: 0.5,
    envMapIntensity: 0.9,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const armComposite = brushed({
    color: 0x1f2429,
    metalness: 0.24,
    roughness: 1.0,
    normalMap: carbon.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: carbon.roughnessMap,
    specularIntensity: 0.72,
    envMapIntensity: 0.95,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const magnesium = brushed({
    color: 0x646c74,
    metalness: 1,
    roughness: 0.46,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: linear.roughnessMap,
    anisotropy: 0.5,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const darkMagnesium = brushed({
    color: 0x3d444b,
    metalness: 1,
    roughness: 0.4,
    normalScale: new THREE.Vector2(0.12, 0.12),
    anisotropy: 0.45,
    envMapIntensity: 1.1,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const machinedTrim = brushed({
    color: 0x565e66,
    metalness: 1,
    roughness: 0.56,
    normalScale: new THREE.Vector2(0.1, 0.1),
    roughnessMap: linear.roughnessMap,
    anisotropy: 0.85,
    envMapIntensity: 0.95,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  // Anodised exterior hardware: fasteners, port collars and inspection bezels.
  // Kept fully dielectric-ish and rough so grazing light cannot draw a bright
  // line along small edges.
  const matteHardware = brushed({
    color: 0x363c42,
    metalness: 0.52,
    roughness: 0.76,
    normalScale: new THREE.Vector2(0.08, 0.08),
    envMapIntensity: 0.52,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const matteFastener = brushed({
    color: 0x2e343a,
    metalness: 0.48,
    roughness: 0.8,
    normalScale: new THREE.Vector2(0.06, 0.06),
    envMapIntensity: 0.45,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const motorBell = coated({
    color: 0x262a2f,
    metalness: 0.9,
    roughness: 0.4,
    normalMap: circular.normalMap,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 1.05,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const motorStator = new THREE.MeshStandardMaterial({
    color: 0x171a1d,
    metalness: 0.6,
    roughness: 0.64,
    envMapIntensity: 0.8,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const copperCoil = new THREE.MeshStandardMaterial({
    color: 0xb06a34,
    metalness: 1,
    roughness: 0.34,
    envMapIntensity: 1.2,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const carbonBlade = coated({
    color: 0xffffff,
    map: propSkin,
    metalness: 0.14,
    roughness: 1.0,
    normalMap: carbon.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: carbon.roughnessMap,
    clearcoat: 0.14,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.8,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const batteryCase = coated({
    color: 0x1d2126,
    metalness: 0.5,
    roughness: 0.58,
    normalScale: new THREE.Vector2(0.3, 0.3),
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.9,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const batteryCell = new THREE.MeshStandardMaterial({
    color: 0x3a4d60,
    metalness: 0.68,
    roughness: 0.4,
    envMapIntensity: 1.2,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const pcbBoard = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pcb.map,
    emissiveMap: pcb.emissiveMap,
    emissive: new THREE.Color(0x9fd4ff),
    emissiveIntensity: 0.5,
    metalness: 0.24,
    roughness: 0.58,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });

  const chipPlastic = new THREE.MeshStandardMaterial({
    color: 0x0c0e10,
    metalness: 0.3,
    roughness: 0.48,
    envMapIntensity: 0.9,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const heatSink = brushed({
    color: 0xa2aab2,
    metalness: 1,
    roughness: 0.4,
    normalScale: new THREE.Vector2(0.28, 0.28),
    envMapIntensity: 1.0,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const gold = new THREE.MeshStandardMaterial({
    color: 0xc19a5c,
    metalness: 1,
    roughness: 0.26,
    envMapIntensity: 1.2,
  });

  const gimbalMetal = brushed({
    color: 0x4b5258,
    metalness: 1,
    roughness: 0.38,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 1.05,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const cameraBody = coated({
    color: 0x121519,
    metalness: 0.55,
    roughness: 0.4,
    normalScale: new THREE.Vector2(0.04, 0.04),
    clearcoat: 0.35,
    clearcoatRoughness: 0.34,
    envMapIntensity: 1.0,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  // The five coated windows sit directly over their own irises. Alpha blending
  // keeps the aperture visible without a second scene-wide refraction pass.
  const lensGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0d1a22,
    metalness: 0.15,
    roughness: 0.06,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.4,
    iridescenceIOR: 1.36,
    iridescenceThicknessRange: [180, 560],
    envMapIntensity: 0.9,
    specularIntensity: 1,
  });

  const lensIris = new THREE.MeshPhysicalMaterial({
    color: 0x040608,
    iridescence: 0.1,
    metalness: 0.3,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.55,
  });

  const cameraLens = new THREE.MeshPhysicalMaterial({
    color: 0x02060a,
    metalness: 0.3,
    roughness: 0.16,
    clearcoat: 0.4,
    clearcoatRoughness: 0.12,
    iridescence: 0.24,
    iridescenceIOR: 1.4,
    iridescenceThicknessRange: [120, 420],
    envMapIntensity: 0.28,
  });

  const sensorHousing = new THREE.MeshStandardMaterial({
    color: 0x1c2025,
    metalness: 0.74,
    roughness: 0.4,
    envMapIntensity: 1.0,
    side: THREE.DoubleSide,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const rubberSkid = new THREE.MeshStandardMaterial({
    color: 0x15171a,
    metalness: 0.2,
    roughness: 0.86,
    envMapIntensity: 0.5,
  });

  const gasket = new THREE.MeshStandardMaterial({
    color: 0x070809,
    metalness: 0.1,
    roughness: 0.92,
    envMapIntensity: 0.35,
  });

  const ventMesh = new THREE.MeshStandardMaterial({
    map: createMeshTexture(),
    emissiveMap: white,
    color: 0x6e7780,
    metalness: 0.55,
    roughness: 0.58,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });

  const stencil = new THREE.MeshBasicMaterial({
    map: createTextTexture({
      lines: [{ text: "VX-9 · NO STEP", size: 58, spacing: 14, weight: 500 }],
      width: 256,
      height: 50,
      color: "#aebbc4",
      align: "left",
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.4,
  });

  const holeShadow = new THREE.MeshBasicMaterial({ color: 0x04060a });

  const screwSlot = new THREE.MeshBasicMaterial({ color: 0x05070a });

  const ledCyan = new THREE.MeshStandardMaterial({
    color: 0x1c4a66,
    emissive: new THREE.Color(0x56c8ff),
    emissiveIntensity: 1.1,
    metalness: 0.2,
    roughness: 0.3,
    toneMapped: true,
  });

  const ledAmber = new THREE.MeshStandardMaterial({
    color: 0x5c3418,
    emissive: new THREE.Color(0xff9a3c),
    emissiveIntensity: 0.9,
    metalness: 0.2,
    roughness: 0.3,
    toneMapped: true,
  });

  const statusStrip = new THREE.MeshStandardMaterial({
    color: 0x0d1216,
    emissive: new THREE.Color(0x6fd2ff),
    emissiveIntensity: 0.8,
    metalness: 0.1,
    roughness: 0.5,
    toneMapped: true,
  });

  const chargeLed = new THREE.MeshStandardMaterial({
    color: 0x2a1c10,
    emissive: new THREE.Color(0xffb066),
    emissiveIntensity: 0.9,
    metalness: 0.2,
    roughness: 0.4,
    toneMapped: true,
  });

  const lensRing = new THREE.MeshStandardMaterial({
    color: 0x0e2029,
    emissive: new THREE.Color(0x56c8ff),
    emissiveIntensity: 0.45,
    metalness: 0.4,
    roughness: 0.35,
    toneMapped: true,
  });

  const capDark = new THREE.MeshBasicMaterial({
    color: 0x040506,
    side: THREE.DoubleSide,
  });

  const seamDark = new THREE.MeshStandardMaterial({
    color: 0x050608,
    metalness: 0.3,
    roughness: 0.62,
    envMapIntensity: 0.5,
    side: THREE.DoubleSide,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const glowAdditive = new THREE.MeshBasicMaterial({
    color: 0x86d8ff,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });

  const badgeDecal = new THREE.MeshBasicMaterial({
    map: createTextTexture({
      lines: [
        { text: "VANTA", size: 92, spacing: 44, weight: 500 },
        { text: "VX-9 · FLIGHT UNIT 001", size: 26, spacing: 12, opacity: 0.6 },
      ],
      width: 256,
      height: 80,
      color: "#c6d3dc",
    }),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.58,
  });

  const sectionCap = new THREE.MeshBasicMaterial({
    color: 0x7fd4ff,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  return {
    textures: { linear, circular, composite, carbon, pcb, propSkin },
    shellGraphite,
    batteryShell,
    bellyGraphite,
    armComposite,
    magnesium,
    darkMagnesium,
    machinedTrim,
    matteHardware,
    matteFastener,
    motorBell,
    motorStator,
    copperCoil,
    carbonBlade,
    batteryCase,
    batteryCell,
    pcbBoard,
    chipPlastic,
    heatSink,
    gold,
    gimbalMetal,
    cameraBody,
    lensGlass,
    lensIris,
    cameraLens,
    sensorHousing,
    rubberSkid,
    gasket,
    ventMesh,
    stencil,
    holeShadow,
    screwSlot,
    ledCyan,
    ledAmber,
    statusStrip,
    chargeLed,
    lensRing,
    capDark,
    seamDark,
    glowAdditive,
    badgeDecal,
    sectionCap,
    highlightCyan: new THREE.Color(0x56c8ff),
    highlightAmber: new THREE.Color(0xff9a3c),
  };
}
