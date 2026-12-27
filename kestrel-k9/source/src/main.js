import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { WEAPONS, WEAPON_ORDER } from './weapons/index.js';
import { createRifle } from './rifle.js';
import { createUI } from './ui.js';
import { damp, clamp01 } from './builders.js';

/* -------------------------------------------------------------------------- */
/*  renderer / scene                                                          */
/* -------------------------------------------------------------------------- */

const canvas = document.getElementById('scene');
const app = document.getElementById('app');
const cursorEl = document.getElementById('cursor');

window.studioLoad?.(.15);
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.09;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0c1017, 0.005);

const camera = new THREE.PerspectiveCamera(
  32,
  window.innerWidth / window.innerHeight,
  0.1,
  220,
);
camera.position.set(8, 4, 14);

const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.94;

const hemi = new THREE.HemisphereLight(0xa7bdc4, 0x565e68, 0.6);
scene.add(hemi);

// A broad, neutral key and softbox give the phosphate and anodised surfaces a
// readable form without the hard white glints of a game renderer. The warmer
// rim stays low; it is there to separate the stock from the dark backdrop.
const key = new THREE.DirectionalLight(0xfff1db, 2.75);
key.position.set(-4.5, 12, 7.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -11;
key.shadow.camera.right = 11;
key.shadow.camera.top = 10;
key.shadow.camera.bottom = -10;
key.shadow.camera.near = 1;
key.shadow.camera.far = 45;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.022;
key.shadow.radius = 2.8;
scene.add(key);

const rim = new THREE.DirectionalLight(0xc8deff, 2.4);
rim.position.set(-9, 4, -8);
scene.add(rim);

const fill = new THREE.DirectionalLight(0xc7d7e6, 1.04);
fill.position.set(-5, 3, 10);
scene.add(fill);

const softbox = new THREE.DirectionalLight(0xede3d6, .62);
softbox.position.set(4, 5, 13);
scene.add(softbox);

// A faint warm bounce keeps the underside and stock from going to pure black.
const bounce = new THREE.DirectionalLight(0xe3aa72, 0.4);
bounce.position.set(-2, -5, 7);
scene.add(bounce);

// Long, narrow studio strips give parkerised steel and blued barrels a
// readable specular line instead of the flat grey wash of a point light.
RectAreaLightUniformsLib.init();
const stripKey = new THREE.RectAreaLight(0xffe7ce, 6.5, 10.5, 1.6);
stripKey.position.set(-3.8, 5.2, 5.0);
stripKey.lookAt(0, 0.3, 0);
scene.add(stripKey);
const stripRim = new THREE.RectAreaLight(0xb7d9ff, 3.8, 7.0, 0.95);
stripRim.position.set(4.8, 3.4, -4.2);
stripRim.lookAt(0, 0.2, 0);
scene.add(stripRim);

/* -------------------------------------------------------------------------- */
/*  backdrop                                                                  */
/* -------------------------------------------------------------------------- */

const backdropMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    varying vec3 vDir;
    void main() {
      // A seamless neutral studio sweep and two soft reflections.
      vec3 dir = normalize(vDir);
      float lift = smoothstep(-.72, -.07, dir.y);
      vec3 col = mix(vec3(.006,.007,.010), vec3(.029,.034,.043), lift);
      col += vec3(.043,.052,.061)*pow(max(dot(dir,normalize(vec3(-.52,-.15,-.89))),0.),12.);
      col += vec3(.044,.027,.015)*pow(max(dot(dir,normalize(vec3(-.95,.02,-.34))),0.),12.);
      gl_FragColor = vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});
const backdrop = new THREE.Mesh(new THREE.SphereGeometry(90, 40, 24), backdropMat);
backdrop.renderOrder = -100;
backdrop.frustumCulled = false;
scene.add(backdrop);

/* -------------------------------------------------------------------------- */
/*  contact shadow                                                            */
/* -------------------------------------------------------------------------- */

function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.scale(2, 1);
  const g = ctx.createRadialGradient(128, 128, 3, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.48, 'rgba(255,255,255,0.28)');
  g.addColorStop(0.78, 'rgba(255,255,255,0.07)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const contactShadow = new THREE.Group();
const shadowTex = makeContactShadowTexture();
const shadowSoftMat = new THREE.MeshBasicMaterial({
  color: 0x000000, map: shadowTex, transparent: true, opacity: 0.63,
  depthWrite: false, toneMapped: false,
});
const shadowSoft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowSoftMat);
shadowSoft.rotation.x = -Math.PI / 2;
shadowSoft.renderOrder = 2;
contactShadow.add(shadowSoft);
contactShadow.position.set(0, -2.37, 0);
contactShadow.userData.noPick = true;
scene.add(contactShadow);

function placeContactShadow() {
  const u = rifle?.root?.userData;
  const halfX = u?.assembledHalf?.[0] ?? 7.24;
  shadowSoft.scale.set(2 * halfX * 1.13, 2 * halfX * 0.39, 1);
  contactShadow.position.y = -2.37;
}


/* -------------------------------------------------------------------------- */
/*  rifles                                                                    */
/* -------------------------------------------------------------------------- */

const requestedWeapon = new URLSearchParams(window.location.search).get('weapon');
let currentWeapon = Object.hasOwn(WEAPONS, requestedWeapon) ? WEAPONS[requestedWeapon] : WEAPONS.barrett;
window.studioLoad?.(.45);
let rifle = createRifle(currentWeapon);
scene.add(rifle.root);
rifle.root.position.y = currentWeapon.rootY ?? 0.15;
rifle.root.rotation.z = currentWeapon.rootTilt ?? -0.012;
rifle.root.rotation.y = currentWeapon.initialYaw;
placeContactShadow();

/* -------------------------------------------------------------------------- */
/*  camera & state                                                            */
/* -------------------------------------------------------------------------- */

const view = {
  yaw: 0.67,
  pitch: 0.29,
  dist: 18.0,
  targetYaw: 0.67,
  targetPitch: 0.29,
  targetDist: 18.0,
  target: new THREE.Vector3(0, 0.34, 0),
};

const state = {
  selectedId: null,
  hoveredId: null,
  exploded: false,
  introDone: false,
  userExploded: false,
  dragging: false,
  pointerInside: false,
  autoPauseUntil: 0,
  switching: false,
};

let autoYaw = currentWeapon.initialYaw;
let elapsed = 0;
let lastFrame = performance.now() / 1000;
let shadowTick = 0;
let selectionFramingUntil = 0;
let lastSelectionFrame = 0;
renderer.shadowMap.needsUpdate = true;

const fullSafeRect = () => ({
  left: 0,
  top: 0,
  right: window.innerWidth,
  bottom: window.innerHeight,
});
let safeRect = fullSafeRect();

function fitFactor() {
  const aspect = window.innerWidth / window.innerHeight;
  if (aspect < 0.55) return 1.85;
  if (aspect < 0.72) return 1.55;
  if (aspect < 0.95) return 1.32;
  if (aspect < 1.25) return 1.14;
  return 1;
}

// Exact perspective fit: project the eight corners of a world-space box at a
// trial camera distance and find the closest distance that keeps every corner
// inside the visible stage. The safe rectangle itself is used as the window,
// so the dossier and module index cannot cover the selected part.
const fitCorner = new THREE.Vector3();
const fitCenter = new THREE.Vector3();
const fitDirection = new THREE.Vector3();
const fitRight = new THREE.Vector3();
const fitUp = new THREE.Vector3();
function fitBoxDistance(box, fill = 0.82) {
  if (!box || box.isEmpty()) return 18;
  const w = window.innerWidth;
  const h = window.innerHeight;
  box.getCenter(fitCenter);
  const yaw = view.targetYaw;
  const pitch = view.targetPitch;
  const cp = Math.cos(pitch);
  fitDirection.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
  fitRight.set(Math.cos(yaw), 0, -Math.sin(yaw));
  fitUp.set(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const tanH = tanV * camera.aspect;

  // Fit to a centred window with the same footprint as the safe stage. The
  // camera's focus compensation below will place that window over the actual
  // dossier/index cut-out, so the projected box itself must stay centred at
  // NDC 0 rather than inside the safe rectangle's skewed screen coordinates.
  const halfW = Math.max(60, (safeRect.right - safeRect.left) * 0.5 * fill);
  const halfH = Math.max(60, (safeRect.bottom - safeRect.top) * 0.5 * fill);
  const maxX = halfW / (w * 0.5);
  const maxY = halfH / (h * 0.5);

  const fits = (dist) => {
    for (let i = 0; i < 8; i++) {
      fitCorner.set(
        (i & 1 ? box.max.x : box.min.x) - fitCenter.x,
        (i & 2 ? box.max.y : box.min.y) - fitCenter.y,
        (i & 4 ? box.max.z : box.min.z) - fitCenter.z,
      );
      const depth = dist - fitCorner.dot(fitDirection);
      if (depth < 0.15) return false;
      const x = Math.abs(fitCorner.dot(fitRight) / (depth * tanH));
      const y = Math.abs(fitCorner.dot(fitUp) / (depth * tanV));
      if (x > maxX || y > maxY) return false;
    }
    return true;
  };

  let hi = 6;
  for (let i = 0; i < 7 && !fits(hi); i++) hi *= 1.6;
  let lo = Math.max(0.8, hi / 3);
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) * 0.5;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

function solidWorldBox(object) {
  const box = new THREE.Box3();
  if (!object) return box;
  const temp = new THREE.Box3();
  object.updateWorldMatrix(true, true);
  object.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.visible) return;
    let node = o;
    while (node && node !== object.parent) {
      if (!node.visible) return;
      node = node.parent;
    }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => !m || (m.transparent && m.opacity < 0.04) || m.blending === THREE.AdditiveBlending)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    temp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    box.union(temp);
  });
  return box;
}

function explodedWorldBox() {
  const local = rifle?.root?.userData?.explodedBox;
  if (!local || local.isEmpty()) return null;
  rifle.root.updateWorldMatrix(true, false);
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    corner.set(
      i & 1 ? local.max.x : local.min.x,
      i & 2 ? local.max.y : local.min.y,
      i & 4 ? local.max.z : local.min.z,
    );
    rifle.root.localToWorld(corner);
    box.expandByPoint(corner);
  }
  return box;
}

function fitExplodedDistance(half, fill = 0.9) {
  if (!half) return 19.2;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const stageW = Math.max(180, safeRect.right - safeRect.left);
  const stageH = Math.max(180, safeRect.bottom - safeRect.top);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const tanHStage = tanV * stageW / h;
  const tanVStage = tanV * stageH / h;
  // Cylindrical envelope: stable at every turntable angle, unlike a world AABB
  // that grows and shrinks as the explosion spins about its vertical axis.
  const roll = Math.abs(displayTilt());
  const radial = Math.hypot(half[0]*Math.cos(roll) + half[1]*Math.sin(roll), half[2]);
  const vertical = (half[1]*Math.cos(roll) + half[0]*Math.sin(roll)) * Math.cos(view.targetPitch)
    + radial * Math.abs(Math.sin(view.targetPitch)) * 0.35;
  const horizontalDistance = radial / Math.max(0.05, tanHStage * fill);
  const verticalDistance = vertical / Math.max(0.05, tanVStage * fill);
  return Math.max(horizontalDistance, verticalDistance) * 1.05 + radial * 0.06;
}

// Use a conservative fallback if a platform has no assembled bounds.
const ASSEMBLED_REF_HALF = new THREE.Vector3(7.24, 1.86, 0.61);
const ASSEMBLED_FILL = 0.90;

// Portrait layouts get a restrained diagonal presentation. A long rifle on a
// portrait screen otherwise occupies only a thin horizontal strip; the roll
// uses the available height without cropping the muzzle or stock.
function displayTilt() {
  const aspect = window.innerWidth / window.innerHeight;
  const roll = 1 - THREE.MathUtils.smoothstep(aspect, .43, .94);
  return (currentWeapon.rootTilt ?? -.012) - 1.05*roll;
}

function assembledDistance() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const stageW = Math.max(180, safeRect.right - safeRect.left);
  const stageH = Math.max(180, safeRect.bottom - safeRect.top);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const tanH = tanV * (w / h);
  const tilt = displayTilt();
  const refW = rifle?.root.userData.assembledHalf?.[0] * 2 || ASSEMBLED_REF_HALF.x * 2;
  const refH = ASSEMBLED_REF_HALF.y * 2;
  const refD = ASSEMBLED_REF_HALF.z * 2;
  // Project the reference envelope at the current hero angle. The last few
  // degrees of turntable movement only add depth, so a small margin lets the
  // viewer drag to a full side profile without the muzzle entering the rail.
  const rel = view.targetYaw - (rifle?.root?.rotation.y ?? currentWeapon.initialYaw);
  const across = refW * Math.abs(Math.cos(rel)) + refD * Math.abs(Math.sin(rel));
  const projW = across * Math.abs(Math.cos(tilt)) + refH * Math.abs(Math.sin(tilt));
  const projH = across * Math.abs(Math.sin(tilt)) + refH * Math.abs(Math.cos(tilt));
  const dW = projW / Math.max(0.01, 2 * tanH * (stageW / w) * ASSEMBLED_FILL);
  const dH = projH / Math.max(0.01, 2 * tanV * (stageH / h) * ASSEMBLED_FILL);
  // Leave room for the nearer end in perspective at three-quarter angles.
  return Math.max(dW + Math.abs(Math.sin(rel)) * refW * 0.34, dH * 1.22) + refD * .12;
}

function baseDistance(exploded = state.exploded) {
  const fit = currentWeapon.fit || 1;
  // Once separated, each explosion is framed on its own footprint so small
  // components stay legible instead of shrinking with the parent weapon.
  if (!exploded) return assembledDistance() * fit;
  const half = rifle?.root?.userData?.explodedHalf;
  if (half) return THREE.MathUtils.clamp(fitExplodedDistance(half, camera.aspect < .72 ? .86 : .9) * fit, 8, 52 * fitFactor());
  const box = explodedWorldBox();
  if (!box) return 19.2 * fitFactor() * fit;
  return THREE.MathUtils.clamp(fitBoxDistance(box, 0.9) * fit, 8, 56 * fitFactor());
}

// Frame the selected component from its live geometry. Parts that open up or
// swing out while selected are re-framed as their animation plays.
function selectionDistance(box = null) {
  const bounds = box || solidWorldBox(rifle?.parts?.[state.selectedId]?.group);
  let d = fitBoxDistance(bounds, 0.8);
  if (!bounds || bounds.isEmpty()) {
    d = baseDistance() * 0.6;
  }
  return THREE.MathUtils.clamp(d, window.innerWidth <= 560 ? 4.2 : 2.8, 26);
}

function refreshSafeRect() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!state.selectedId) {
    if (w > 900 && document.body.classList.contains('rx-index')) {
      // Keep the idle composition clear of the desktop component index too.
      const index = document.querySelector('.modules');
      const right = index ? index.getBoundingClientRect().left - 18 : w;
      safeRect = { left: 24, top: 0, right: Math.max(360, right), bottom: h };
    } else {
      safeRect = fullSafeRect();
    }
    return;
  }
  const detail = document.getElementById('detail');
  if (!detail) {
    safeRect = fullSafeRect();
    return;
  }
  const r = detail.getBoundingClientRect();
  if (w <= 900) {
    // The platform switch and module rail are hidden while a component is
    // open, so the weapon may use the space above the dossier as well.
    const top = 62;
    const bottom = Math.max(top + 150, Math.min(h - 80, r.top - 14));
    safeRect = { left: 16, top, right: w - 16, bottom };
  } else {
    safeRect = {
      left: Math.max(24, r.right + 24),
      top: 106,
      right: w - (w > 1180 ? 90 : 86),
      bottom: h - 82,
    };
  }
}

refreshSafeRect();
view.targetDist = baseDistance(false);
view.dist = view.targetDist;

/* -------------------------------------------------------------------------- */
/*  UI                                                                        */
/* -------------------------------------------------------------------------- */

const ui = createUI({
  initialWeapon: currentWeapon,
  onSelect: (id) => selectPart(id),
  onDeselect: () => closePart(),
  onToggleExplode: () => toggleExplode(),
  onReset: () => resetView(),
  onReplay: () => rifle.replay(elapsed),
  onHover: (id) => hoverPart(id),
  onSwitchWeapon: (id) => switchWeapon(id),
});

const swapScreen = document.getElementById('swapScreen');
const swapCode = document.getElementById('swapCode');
const swapName = document.getElementById('swapName');

function switchWeapon(id) {
  if (!state.introDone || state.switching) return;
  const next = WEAPONS[id];
  if (!next || next.id === currentWeapon.id) return;

  state.switching = true;
  if (state.selectedId) closePart();

  // The curtain snapshots the next platform's identity before the swap. The
  // new model and its component index are built while the screen is covered.
  document.documentElement.style.setProperty('--accent', next.accent);
  document.documentElement.style.setProperty('--accent-rgb', next.accentRGB);
  swapCode.textContent = next.selectCode;
  swapName.textContent = next.subtitle;
  swapScreen.classList.add('is-on');

  setTimeout(() => {
    scene.remove(rifle.root);
    rifle.dispose();

    currentWeapon = next;
    const keepExploded = state.exploded;
    rifle = createRifle(currentWeapon);
    scene.add(rifle.root);
    rifle.root.position.y = currentWeapon.rootY ?? 0.15;
    rifle.root.rotation.z = currentWeapon.rootTilt ?? -0.012;
    autoYaw = currentWeapon.initialYaw;
    rifle.root.rotation.y = autoYaw;

    state.selectedId = null;
    state.hoveredId = null;
    state.exploded = keepExploded;

    ui.setWeapon(currentWeapon);
    ui.setExploded(keepExploded);
    ui.showSelected(null);
    rifle.setExploded(keepExploded, elapsed + 0.04);

    view.targetYaw = 0.67;
    view.targetPitch = 0.29;
    baseTarget.set(0, currentWeapon.focusY ?? 0.34, 0);
    view.target.copy(baseTarget);
    refreshSafeRect();
    placeContactShadow();
    view.targetDist = baseDistance(keepExploded);

    window.__K9.rifle = rifle;
    window.__K9.currentWeapon = currentWeapon;

    setTimeout(() => {
      swapScreen.classList.remove('is-on');
      state.switching = false;
      window.__K9.rifle = rifle;
    }, 250);
  }, 230);
}

function selectPart(id) {
  if (!state.introDone || state.switching || !id) return;
  if (!rifle.parts[id]) return;
  if (state.selectedId === id) {
    closePart();
    return;
  }
  state.selectedId = id;
  rifle.setSelected(id);
  ui.showSelected(id);
  refreshSafeRect();
  view.targetDist = selectionDistance();
  selectionFramingUntil = performance.now() + 3200;
  lastSelectionFrame = 0;
  requestAnimationFrame(() => {
    refreshSafeRect();
    if (state.selectedId === id) view.targetDist = selectionDistance();
    setTimeout(() => {
      refreshSafeRect();
      if (state.selectedId === id) view.targetDist = selectionDistance();
    }, 320);
  });
  ui.showHovered(null);
  state.hoveredId = null;
  rifle.setHovered(null);
  cursorEl.classList.remove('is-hover');
}

function closePart() {
  if (!state.selectedId) return;
  state.selectedId = null;
  rifle.setSelected(null);
  ui.showSelected(null);
  selectionFramingUntil = 0;
  refreshSafeRect();
  view.targetDist = baseDistance();
}

function hoverPart(id) {
  if (state.selectedId === id) id = null;
  if (state.hoveredId === id) return;
  state.hoveredId = id;
  rifle.setHovered(id);
  ui.showHovered(id);
  if (!state.dragging) cursorEl.classList.toggle('is-hover', !!id);
}

function toggleExplode() {
  if (!state.introDone || state.switching) return;
  if (state.selectedId) closePart();
  state.exploded = !state.exploded;
  state.userExploded = true;
  rifle.setExploded(state.exploded, elapsed);
  ui.setExploded(state.exploded);
  ui.showSelected(null);
  view.targetDist = baseDistance(state.exploded);
}

function resetView() {
  if (state.switching) return;
  closePart();
  state.userExploded = true;
  autoYaw = currentWeapon.initialYaw;
  view.targetYaw = 0.67;
  view.targetPitch = 0.29;
  view.targetDist = baseDistance(state.exploded);
  view.target.set(0, currentWeapon.focusY ?? 0.34, 0);
  baseTarget.set(0, currentWeapon.focusY ?? 0.34, 0);
  state.autoPauseUntil = 0;
}

/* -------------------------------------------------------------------------- */
/*  intro                                                                     */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*  pointer interaction                                                       */
/* -------------------------------------------------------------------------- */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(0, 0);
const pointers = new Map();
let press = null;
let pinchStart = null;
let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

function setPointerNDC(x, y) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
}

function pickPart(x = lastPointer.x, y = lastPointer.y) {
  setPointerNDC(x, y);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(rifle.root, true);
  for (const hit of hits) {
    const o = hit.object;
    if (o.userData.noPick) continue;
    if (o.isSprite || o.isLine || o.isLineSegments || o.isPoints) continue;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat && mat.transparent && mat.opacity < 0.08) continue;
    let node = o;
    while (node && !node.userData.partId) node = node.parent;
    return node ? node.userData.partId : null;
  }
  return null;
}

function updateCursorPosition(x, y) {
  cursorEl.style.left = `${x}px`;
  cursorEl.style.top = `${y}px`;
}

function onPointerDown(e) {
  if (state.switching) return;
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (e.target !== canvas) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    press = {
      x: e.clientX,
      y: e.clientY,
      startYaw: view.targetYaw,
      startPitch: view.targetPitch,
      moved: false,
    };
    state.dragging = false;
  } else if (pointers.size === 2) {
    press = null;
    state.dragging = true;
    const [a, b] = [...pointers.values()];
    pinchStart = {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      camDistance: view.targetDist,
    };
  }
  cursorEl.classList.add('is-down');
  cursorEl.classList.remove('is-hover');
}

function onPointerMove(e) {
  lastPointer.x = e.clientX;
  lastPointer.y = e.clientY;
  updateCursorPosition(e.clientX, e.clientY);

  if (pointers.has(e.pointerId)) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (pointers.size === 2 && pinchStart) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchStart.distance > 0) {
      view.targetDist = THREE.MathUtils.clamp(
        pinchStart.camDistance * (pinchStart.distance / Math.max(1, d)),
        7,
        Math.max(42 * fitFactor(), baseDistance()*1.12),
      );
    }
    return;
  }

  if (press && pointers.size === 1) {
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.moved && Math.hypot(dx, dy) > 5) {
      press.moved = true;
      state.dragging = true;
      hoverPart(null);
      cursorEl.classList.remove('is-hover');
    }
    if (press.moved) {
      view.targetYaw = press.startYaw - dx * 0.0048;
      view.targetPitch = THREE.MathUtils.clamp(press.startPitch - dy * 0.0036, 0.02, 1.02);
      state.autoPauseUntil = performance.now() + 3200;
    }
  }

  if (e.target === canvas) {
    state.pointerInside = true;
    cursorEl.classList.add('is-visible');
  } else {
    state.pointerInside = false;
    cursorEl.classList.remove('is-visible');
  }
}

function onPointerUp(e) {
  cursorEl.classList.remove('is-down');
  const wasPointer = pointers.has(e.pointerId);
  pointers.delete(e.pointerId);

  if (pointers.size < 2) pinchStart = null;

  if (wasPointer && pointers.size === 0) {
    if (press && !press.moved && e.target === canvas) {
      if (!state.introDone) {
        press = null;
        return;
      }
      const hit = pickPart(e.clientX, e.clientY);
      if (hit) {
        if (state.selectedId === hit) closePart();
        else selectPart(hit);
      } else {
        closePart();
      }
    }
    press = null;
    state.dragging = false;
    if (e.target === canvas) {
      cursorEl.classList.add('is-visible');
      updateCursorPosition(e.clientX, e.clientY);
    }
  }
}

function onPointerCancel() {
  pointers.clear();
  press = null;
  pinchStart = null;
  state.dragging = false;
  cursorEl.classList.remove('is-down');
}

canvas.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('pointercancel', onPointerCancel);

canvas.addEventListener('pointerenter', (e) => {
  state.pointerInside = true;
  cursorEl.classList.add('is-visible');
  updateCursorPosition(e.clientX, e.clientY);
});
canvas.addEventListener('pointerleave', () => {
  state.pointerInside = false;
  cursorEl.classList.remove('is-visible', 'is-hover');
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  selectionFramingUntil = 0;
  const factor = Math.exp(e.deltaY * 0.0009);
  view.targetDist = THREE.MathUtils.clamp(view.targetDist * factor, 7, Math.max(44 * fitFactor(), baseDistance()*1.12));
  state.autoPauseUntil = performance.now() + 1800;
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (!state.introDone || state.switching) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    closePart();
  } else if (k === 'e') {
    e.preventDefault();
    toggleExplode();
  } else if (k === 'r') {
    resetView();
  } else if (/^[1-8]$/.test(k)) {
    const id = rifle.partOrder[Number(k) - 1];
    if (id) selectPart(id);
  }
});

/* -------------------------------------------------------------------------- */
/*  resize                                                                    */
/* -------------------------------------------------------------------------- */

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  placeContactShadow();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2));
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  refreshSafeRect();
  if (state.selectedId) view.targetDist = selectionDistance();
  else view.targetDist = baseDistance();
}
window.addEventListener('resize', onResize);

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => refreshSafeRect()).observe(document.getElementById('detail'));
}

/* -------------------------------------------------------------------------- */
/*  per-frame                                                                 */
/* -------------------------------------------------------------------------- */

const focus = new THREE.Vector3();
const inspectFocus = new THREE.Vector3();
const screenRight = new THREE.Vector3();
const screenUp = new THREE.Vector3();
const baseTarget = new THREE.Vector3(0, currentWeapon.focusY ?? 0.34, 0);

function updateCamera(dt) {
  focus.copy(baseTarget);

  // Shift the composition towards an open component so a stock, brake or
  // bipod at the end of the rifle stays inside the stage instead of sliding
  // underneath the side rail. A little of the rest of the weapon stays in
  // frame for context.
  if (state.selectedId) {
    const part = rifle.parts[state.selectedId];
    const bracket = currentWeapon.brackets[state.selectedId];
    if (part) {
      inspectFocus.fromArray(bracket ? bracket.center : [0, 0, 0]);
      part.group.updateWorldMatrix(true, false);
      part.group.localToWorld(inspectFocus);
      focus.copy(inspectFocus);
    }
  } else if (rifle.explodeProgress > 0.001) {
    const center = rifle.root.userData.explodedCenter;
    if (center) {
      inspectFocus.fromArray(center);
      rifle.root.localToWorld(inspectFocus);
      focus.lerp(inspectFocus, Math.min(1, rifle.explodeProgress * 1.1) * 0.9);
    }
  }

  // Compose the rifle into the visible stage rather than the whole viewport.
  // This keeps the dossier and module rail off the weapon.
  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = (safeRect.left + safeRect.right) * 0.5;
  const cy = (safeRect.top + safeRect.bottom) * 0.5;
  const dx = cx - w * 0.5;
  const dy = cy - h * 0.5;
  const worldPerPixel = (2 * view.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5))) / h;

  screenRight.set(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
  screenUp.set(
    -Math.sin(view.yaw) * Math.sin(view.pitch),
    Math.cos(view.pitch),
    -Math.cos(view.yaw) * Math.sin(view.pitch),
  );

  // In perspective the nearer end spans more pixels than the far end.
  // Bias the look-at point smoothly as the object rotates across broadside.
  const projectedBias = state.selectedId || state.exploded ? 0 :
    Math.sin(2 * (view.yaw - rifle.root.rotation.y)) * w * .061 * Math.cos(displayTilt());
  focus.addScaledVector(screenRight, (projectedBias - dx) * worldPerPixel);
  focus.addScaledVector(screenUp, dy * worldPerPixel);

  view.target.lerp(focus, 1 - Math.exp(-3.2 * dt));
  view.yaw = damp(view.yaw, view.targetYaw, 8, dt);
  view.pitch = damp(view.pitch, view.targetPitch, 8, dt);
  view.dist = damp(view.dist, view.targetDist, 2.8, dt);

  const cp = Math.cos(view.pitch);
  camera.position.set(
    view.target.x + Math.sin(view.yaw) * cp * view.dist,
    view.target.y + Math.sin(view.pitch) * view.dist,
    view.target.z + Math.cos(view.yaw) * cp * view.dist,
  );
  camera.lookAt(view.target);
}

function animate(nowMs) {
  requestAnimationFrame(animate);
  const now = nowMs / 1000;
  let dt = now - lastFrame;
  lastFrame = now;
  if (dt > 0.06) dt = 0.06;
  if (dt <= 0) dt = 0.016;
  elapsed += dt;

  // A restrained display sway replaces the old continuous turntable spin. The
  // weapon now stays close to its photographic three-quarter angle, so its
  // silhouette and finish can be read instead of constantly shrinking away.
  const paused = performance.now() < state.autoPauseUntil;
  if (!paused && !state.dragging && !state.switching) {
    const targetYaw = currentWeapon.initialYaw + (state.selectedId ? 0 : Math.sin(elapsed * 0.11) * 0.032);
    autoYaw = damp(autoYaw, targetYaw, 1.4, dt);
  }
  rifle.root.rotation.y = autoYaw;
  rifle.root.rotation.z = displayTilt() + Math.sin(elapsed * 0.23) * 0.0035;
  rifle.root.position.y = (currentWeapon.rootY ?? 0.15) + Math.sin(elapsed * 0.55) * 0.018;
  contactShadow.visible = !state.selectedId && !state.exploded && camera.aspect >= .84;
  scene.fog.density = Math.min(.005, .085 / view.dist);

  rifle.update(elapsed, dt, camera);
  rifle.root.updateMatrixWorld(true);

  // Follow an opening or swinging component while its selected animation
  // plays. Recomputing a few times per second is enough and avoids per-frame
  // layout churn; the damped camera does the smoothing.
  const perfNow = performance.now();
  if (state.selectedId && perfNow < selectionFramingUntil && perfNow - lastSelectionFrame > 120) {
    lastSelectionFrame = perfNow;
    const box = solidWorldBox(rifle.parts[state.selectedId].group);
    view.targetDist = selectionDistance(box);
  }

  updateCamera(dt);
  scene.updateMatrixWorld(true);
  shadowTick++;
  if (shadowTick < 3 || shadowTick % 4 === 0) renderer.shadowMap.needsUpdate = true;

  if (state.pointerInside && !state.dragging && state.introDone && !state.switching) {
    const hovered = pickPart();
    if (hovered !== state.hoveredId) {
      hoverPart(hovered);
      state.pointerInside = true;
    }
  }

  if (!document.documentElement.classList.contains('rx-mounted')) {
    ui.updateCallouts(rifle.parts, camera, rifle.explodeProgress, state.introDone,
      state.selectedId, state.hoveredId);
  }

  renderer.render(scene, camera);
  if(!state.introDone){
    state.introDone=true;
    ui.setReady();
    ui.hideIntro();
    window.studioLoad?.(1);
  }
}

// boot
ui.setExploded(false);
refreshSafeRect();
view.targetDist = baseDistance(state.exploded);
view.dist = view.targetDist;
async function firstFrame() {
  // Paint the cover and the progress bar before the driver compiles the scene.
  await window.studioStage?.(.68);
  try {
    await renderer.compileAsync(scene, camera);
  } catch (error) {
    console.warn('Unable to precompile the scene', error);
  }
  window.studioLoad?.(.91);
  requestAnimationFrame(animate);
}
firstFrame();

// expose a small inspection surface for debugging / fine-tuning
window.__K9 = {
  rifle,
  renderer,
  camera,
  view,
  ui,
  state,
  weapons: WEAPONS,
  weaponOrder: WEAPON_ORDER,
  get currentWeapon() { return currentWeapon; },
  selectPart,
  closePart,
  toggleExplode,
  resetView,
  switchWeapon,
};
