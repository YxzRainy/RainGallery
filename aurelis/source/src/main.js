import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaterials } from './materials.js';
import { createWatch } from './watch.js';

/* ============================================================
   AURELIS · realtime presentation engine
   ============================================================ */

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smoothstep = (t) => {
  const v = clamp(t, 0, 1);
  return v * v * (3 - 2 * v);
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smootherstep = (t) => {
  const v = clamp(t, 0, 1);
  return v * v * v * (v * (v * 6 - 15) + 10);
};
const damp = (current, target, lambda, delta) => THREE.MathUtils.damp(current, target, lambda, delta);

const canvas = document.getElementById('watch-canvas');
const loadingScreen = document.getElementById('loading');
const loaderProgress = document.getElementById('loader-progress');
const loaderPct = document.getElementById('loader-pct');
const fatal = document.getElementById('fatal');
const fatalMessage = document.getElementById('fatal-message');

const ui = {
  explode: document.getElementById('btn-explode'),
  side: document.getElementById('btn-side'),
  spin: document.getElementById('btn-spin'),
  immersive: document.getElementById('btn-immersive'),
  reset: document.getElementById('btn-reset'),
  dock: document.querySelector('.control-dock'),
  topbar: document.querySelector('.topbar'),
  immersiveRoot: document.getElementById('immersive-ui'),
  immersiveExit: document.getElementById('imm-exit'),
  immersivePause: document.getElementById('imm-pause'),
  immersiveDots: document.getElementById('imm-dots'),
  sideCn: document.getElementById('side-label-cn'),
  sideEn: document.getElementById('side-label-en'),
  detailPanel: document.getElementById('detail-panel'),
  detailClose: document.getElementById('detail-close'),
  detailTitle: document.getElementById('detail-title'),
  detailCn: document.getElementById('detail-cn'),
  tooltip: document.getElementById('gear-tooltip'),
  tooltipName: document.getElementById('tooltip-name'),
  tooltipMeta: document.getElementById('tooltip-meta'),
  modeChip: document.getElementById('mode-chip'),
  modeChipText: document.getElementById('mode-chip-text'),
};

const IMMERSIVE_SHOT_DURATION = 5.0;
const IMMERSIVE_TRANSITION_DURATION = 1.4;
const IMMERSIVE_HOLD_DURATION = 3.6;

const IMMERSIVE_VIEWS = [
  {
    id: 'dial-right',
    target: [0, 2.0, 0],
    radius: 144,
    phi: THREE.MathUtils.degToRad(81.2),
    theta: 0.34,
    fov: 32,
    frameWidth: 70,
    drift: { theta: -0.05, phi: 0.003, radius: -2.2 },
  },
  {
    id: 'dial-left',
    target: [0, 2.0, 0],
    radius: 144,
    phi: THREE.MathUtils.degToRad(81.2),
    theta: -0.34,
    fov: 32,
    frameWidth: 70,
    drift: { theta: 0.05, phi: 0.003, radius: -2.2 },
  },
  {
    id: 'calibre',
    target: [-3.4, 1.9, 1.2],
    radius: 68,
    phi: THREE.MathUtils.degToRad(82.2),
    theta: -0.13,
    fov: 28,
    mobileFrameWidth: 38,
    highlight: 'time',
    drift: { theta: 0.04, phi: 0.001, radius: -1.4 },
  },
  {
    id: 'escapement',
    target: [4.95, -7.05, 2.7],
    radius: 64,
    phi: THREE.MathUtils.degToRad(82.5),
    theta: 0.25,
    fov: 28,
    mobileFrameWidth: 27,
    highlight: 'escapement',
    drift: { theta: -0.035, phi: 0.002, radius: 1.0 },
  },
  {
    id: 'crown',
    target: [19.5, 0.4, 0],
    radius: 48,
    phi: THREE.MathUtils.degToRad(80.2),
    theta: 0.60,
    fov: 28,
    mobileFrameWidth: 28,
    drift: { theta: -0.03, phi: 0.002, radius: -0.8 },
  },
  {
    id: 'orbit',
    target: [0, 2.0, 0],
    radius: 178,
    phi: THREE.MathUtils.degToRad(82.0),
    theta: 0.34,
    fov: 32,
    frameWidth: 72,
    orbit: true,
  },
  {
    id: 'caseback',
    target: [0, -0.4, 0],
    radius: 144,
    phi: THREE.MathUtils.degToRad(80.0),
    theta: Math.PI - 0.24,
    fov: 32,
    frameWidth: 70,
    highlight: 'winding',
    drift: { theta: 0.05, phi: 0.002, radius: -1.8 },
  },
  {
    id: 'exploded',
    target: [0, 0.4, 0],
    radius: 220,
    phi: THREE.MathUtils.degToRad(76.0),
    theta: 0.62,
    fov: 32,
    frameWidth: 80,
    mobileFrameWidth: 112,
    explode: true,
    drift: { theta: -0.045, phi: 0.002, radius: -2.0 },
  },
  {
    id: 'finale',
    target: [0, 1.2, 0],
    radius: 140,
    phi: THREE.MathUtils.degToRad(86.0),
    theta: 0.36,
    fov: 32,
    frameWidth: 70,
    drift: { theta: -0.04, phi: -0.003, radius: -1.8 },
  },
];

const immersive = {
  active: false,
  paused: false,
  shotIndex: 0,
  phase: 'idle',
  transition: null,
  orbit: null,
  holdElapsed: 0,
  base: null,
  currentTarget: new THREE.Vector3(0, 2, 0),
  currentView: null,
  savedAutoRotate: false,
  savedPosition: new THREE.Vector3(),
  savedTarget: new THREE.Vector3(),
  savedFov: 32,
  savedMinDistance: 72,
  savedExplosionTarget: 0,
};
let immersiveDots = [];
let restoreUiTimer = null;

let renderer;
let scene;
let camera;
let controls;
let materials;
let watch;
let raycaster;
let pointer;
let clock;
let startTimestamp = 0;
let isReady = false;
let stopped = false;

let autoRotateEnabled = true;
let exploded = false;
let explosionTarget = 0;
let explosionProgress = 0;
let selectedTrainId = null;
let cinematicTrainId = null;
let selectedGearInfo = null;
let hoveredInfo = null;
let currentSide = 'front';
let cameraTween = null;
let cameraTweenSerial = 0;
let activePointerId = null;
let pointerDownPosition = null;
let pointerDragged = false;
let lastHoverCheck = 0;
let displayFrame = 0;
let selectionHalo;
let backdropHalo;
let dustCloud;
let viewBaseDistance = 160;
let lastFitDistance = 160;
let isExplosionCameraTween = false;
let chipTimeout = null;
const selectionMaterials = [];
const highlightTargets = new Map();
const tmpVector = new THREE.Vector3();
const tmpVector2 = new THREE.Vector3();

init().catch(error=>{
  console.error(error);
  window.studioLoad?.(1);
  showFatal(error);
});

/* ============================================================
   Initialization
   ============================================================ */

async function init() {
  await window.studioStage?.(.12);
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!renderer.capabilities.isWebGL2 && !renderer.getContext()) {
    throw new Error('WebGL context could not be created.');
  }

  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio(Math.min(dpr, window.innerWidth < 680 ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.44;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.transmissionResolutionScale = 0.7;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1016);
  scene.fog = new THREE.FogExp2(0x050506, 0.00115);

  camera = new THREE.PerspectiveCamera(
    window.innerWidth < 680 ? 36 : 32,
    window.innerWidth / window.innerHeight,
    0.5,
    1250,
  );

  await window.studioStage?.(.22);
  materials = createMaterials(renderer);
  scene.environment = materials.environment;
  scene.environmentIntensity = 1.24;
  scene.environmentRotation = new THREE.Euler(0, -0.18, .13);

  await window.studioStage?.(.46);
  watch = createWatch(materials, renderer);
  watch.root.scale.setScalar(0.955);
  watch.root.position.y = -2.4;
  scene.add(watch.root);

  setupLights();
  setupStageAtmosphere();
  setupControls();
  setupSelectionHalo();
  setupInteraction();
  setupUI();
  await window.studioStage?.(.74);

  raycaster = new THREE.Raycaster();
  raycaster.params.Line.threshold = 1.3;
  pointer = new THREE.Vector2();
  clock = new THREE.Clock();

  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  await renderer.compileAsync(scene,camera);
  window.studioLoad?.(.93);
  renderer.setAnimationLoop(render);
  window.__AURELIS__ = createDebugApi();
}

function setupLights() {
  const hemi = new THREE.HemisphereLight(0xc4ccd8, 0x0b0a09, 0.22);
  scene.add(hemi);

  const ambient = new THREE.AmbientLight(0x2e3034, 0.07);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xfff0d9, 3.9);
  key.position.set(-62, 82, 105);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -46;
  key.shadow.camera.right = 46;
  key.shadow.camera.top = 56;
  key.shadow.camera.bottom = -60;
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 280;
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.13;
  key.shadow.radius = 2.5;
  key.shadow.blurSamples = 12;
  scene.add(key);
  scene.add(key.target);

  const fill = new THREE.DirectionalLight(0xa1caf7, 1.35);
  fill.position.set(92, 15, 95);
  fill.target.position.set(0, -2, 0);
  scene.add(fill);
  scene.add(fill.target);

  const backRim = new THREE.DirectionalLight(0xffd0a3, 3.1);
  backRim.position.set(-36, 30, -118);
  backRim.target.position.set(0, 0, 0);
  scene.add(backRim);
  scene.add(backRim.target);

  const topRim = new THREE.DirectionalLight(0xe5eefb, 0.75);
  topRim.position.set(45, 112, -38);
  topRim.target.position.set(0, 3, 0);
  scene.add(topRim);
  scene.add(topRim.target);

  const casebackKey = new THREE.DirectionalLight(0xf2e7d7, 2.8);
  casebackKey.position.set(35, 38, -120);
  casebackKey.target.position.set(0, 0, 0);
  scene.add(casebackKey);
  scene.add(casebackKey.target);

  const casebackFill = new THREE.DirectionalLight(0x9fb8dd, 1.1);
  casebackFill.position.set(-60, -8, -100);
  casebackFill.target.position.set(0, -4, 0);
  scene.add(casebackFill);
  scene.add(casebackFill.target);

  const frontalKey = new THREE.DirectionalLight(0xfff8ed, 0.88);
  frontalKey.position.set(16, 52, 150);
  frontalKey.target.position.set(0, 0, 0);
  scene.add(frontalKey);
  scene.add(frontalKey.target);

  const warmBounce = new THREE.PointLight(0xc59a63, 6, 190, 2);
  warmBounce.position.set(-58, -42, 50);
  scene.add(warmBounce);

  const coolBounce = new THREE.PointLight(0x7797c9, 3.5, 180, 2);
  coolBounce.position.set(65, -20, -40);
  scene.add(coolBounce);
}

function setupStageAtmosphere() {
  backdropHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(272, 272),
    new THREE.MeshBasicMaterial({
      map: materials.maps.haloMap,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  backdropHalo.position.set(0, 4, -120);
  backdropHalo.renderOrder = -10;
  scene.add(backdropHalo);

  const particleCount = 230;
  const positions = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  const random = (seed) => {
    let a = seed;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const rnd = random(843);
  for (let i = 0; i < particleCount; i += 1) {
    const radius = 18 + rnd() * 84;
    const theta = rnd() * TAU;
    const phi = Math.acos(THREE.MathUtils.lerp(-0.5, 0.8, rnd()));
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.9;
    positions[i * 3 + 2] = (rnd() - 0.36) * 100;
    sizes[i] = 0.1 + rnd() * 0.55;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustCloud = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xd9c6a2,
    map: materials.maps.dustMap,
    size: 0.62,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }));
  dustCloud.name = 'studio-dust';
  scene.add(dustCloud);
}

function setupControls() {
  controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 2.2, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.063;
  controls.enablePan = false;
  controls.rotateSpeed = 0.58;
  controls.zoomSpeed = 0.78;
  controls.minDistance = 72;
  controls.maxDistance = Math.max(280, computeFitDistance()*1.85);
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI - 0.34;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.3;
  controls.enableZoom = true;

  const distance = computeFitDistance();
  viewBaseDistance = distance;
  lastFitDistance = distance;
  const spherical = new THREE.Spherical(distance, THREE.MathUtils.degToRad(78), 0.42);
  const position = new THREE.Vector3().setFromSpherical(spherical).add(controls.target);
  camera.position.copy(position);
  camera.lookAt(controls.target);
  controls.update();

  controls.addEventListener('start', () => {
    document.body.classList.add('has-interacted');
    if (cameraTween && !isExplosionCameraTween) cancelCameraTween();
    controls.autoRotate = false;
  });
  controls.addEventListener('end', () => {
    controls.autoRotate = autoRotateEnabled && !selectedGearInfo && !cameraTween && !immersive.active;
    if (!hoveredInfo) canvas.classList.remove('is-hovering');
  });
}

function setupSelectionHalo() {
  selectionHalo = new THREE.Group();
  selectionHalo.visible = false;
  selectionHalo.name = 'selection-halo';

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xe2c182,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const haloMaterial = new THREE.MeshBasicMaterial({
    color: 0x7f5b29,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    side: THREE.DoubleSide,
  });

  const outer = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.016, 6, 120), ringMaterial);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.009, 6, 120), ringMaterial);
  const soft = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.13, 96), haloMaterial);
  soft.position.z = -0.002;
  selectionHalo.add(soft, outer, inner);

  for (let i = 0; i < 4; i += 1) {
    const tick = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.032),
      ringMaterial,
    );
    tick.position.set(Math.cos((i / 4) * TAU) * 1.035, Math.sin((i / 4) * TAU) * 1.035, 0);
    tick.rotation.z = (i / 4) * TAU;
    selectionHalo.add(tick);
  }

  selectionHalo.renderOrder = 60;
  selectionHalo.userData.ringMaterial = ringMaterial;
  selectionHalo.userData.haloMaterial = haloMaterial;
  scene.add(selectionHalo);
}

function computeFitDistance() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;
  const mobile = w < 680;
  const fov = camera.fov * (Math.PI / 180);
  const focusHeight = mobile ? 92 : 83;
  const focusWidth = mobile ? 72 : 68;
  const dV = focusHeight / (2 * Math.tan(fov / 2));
  const dH = focusWidth / (2 * Math.tan(fov / 2) * aspect);
  return Math.max(dV, dH, mobile ? 146 : 126);
}

/* ============================================================
   UI and loading
   ============================================================ */

function setupUI() {
  ui.explode.addEventListener('click', toggleExplosion);
  ui.side.addEventListener('click', toggleSideView);
  ui.spin.addEventListener('click', toggleAutoRotate);
  ui.immersive.addEventListener('click', enterImmersive);
  ui.reset.addEventListener('click', resetView);
  ui.detailClose.addEventListener('click', clearSelection);
  ui.immersiveExit.addEventListener('click', exitImmersive);
  ui.immersivePause.addEventListener('click', toggleImmersivePause);

  buildImmersiveDots();

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (immersive.active) exitImmersive();
      else clearSelection();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();

    if (immersive.active) {
      if (key === 'i') {
        event.preventDefault();
        exitImmersive();
        return;
      }
      if (event.code === 'Space') {
        if (document.activeElement === ui.immersivePause || document.activeElement === ui.immersiveExit) {
          // Let the focused control activate natively.
          return;
        }
        event.preventDefault();
        toggleImmersivePause();
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        if (!immersive.paused) {
          const direction = event.key === 'ArrowRight' ? 1 : -1;
          const next = (immersive.shotIndex + direction + IMMERSIVE_VIEWS.length) % IMMERSIVE_VIEWS.length;
          startImmersiveShot(next);
        }
        return;
      }
      return;
    }

    if (key === 'e') toggleExplosion();
    if (key === 'b') toggleSideView();
    if (key === 'r') toggleAutoRotate();
    if (key === 'i') enterImmersive();
    if (key === '0') resetView();
  });

  updateSideUI('front');
}

function showFatal(error) {
  if (loadingScreen) loadingScreen.style.display = 'none';
  if (fatal) {
    fatal.hidden = false;
    if (fatalMessage && error) fatalMessage.textContent = `无法启动三维展示：${error.message || error}`;
  }
}

/* ============================================================
   Camera movements
   ============================================================ */

function currentSpherical() {
  return new THREE.Spherical().setFromVector3(
    camera.position.clone().sub(controls.target),
  );
}

function cancelCameraTween() {
  if (!cameraTween) return;
  cameraTween = null;
  controls.enabled = true;
  document.body.classList.remove('is-tweening');
}

function animateCameraTo({ theta, phi, radius, duration = 1.45, onComplete = null, serial = null }) {
  const start = currentSpherical();
  const end = new THREE.Spherical(
    clamp(radius ?? start.radius, controls.minDistance, controls.maxDistance),
    clamp(phi ?? start.phi, controls.minPolarAngle, controls.maxPolarAngle),
    theta ?? start.theta,
  );
  if (theta !== undefined) {
    let delta = end.theta - start.theta;
    while (delta > Math.PI) delta -= TAU;
    while (delta < -Math.PI) delta += TAU;
    end.theta = start.theta + delta;
  }
  cameraTweenSerial += 1;
  const localSerial = serial ?? cameraTweenSerial;
  cameraTween = {
    start,
    end,
    elapsed: 0,
    duration,
    onComplete,
    serial: localSerial,
  };
  controls.enabled = false;
  document.body.classList.add('is-tweening');
}

function updateCameraTween(delta) {
  if (!cameraTween) return;
  cameraTween.elapsed += delta;
  const t = clamp(cameraTween.elapsed / cameraTween.duration, 0, 1);
  const eased = easeInOutCubic(t);
  const spherical = new THREE.Spherical(
    THREE.MathUtils.lerp(cameraTween.start.radius, cameraTween.end.radius, eased),
    THREE.MathUtils.lerp(cameraTween.start.phi, cameraTween.end.phi, eased),
    THREE.MathUtils.lerp(cameraTween.start.theta, cameraTween.end.theta, eased),
  );
  camera.position.setFromSpherical(spherical).add(controls.target);
  camera.lookAt(controls.target);
  if (t >= 1) {
    const { onComplete, serial } = cameraTween;
    cameraTween = null;
    controls.enabled = true;
    controls.update();
    document.body.classList.remove('is-tweening');
    if (onComplete && serial === cameraTweenSerial) onComplete();
    controls.autoRotate = autoRotateEnabled && !selectedGearInfo && !cameraTween && !immersive.active;
  }
}

function getCameraSide() {
  return camera.position.z >= controls.target.z ? 'front' : 'back';
  // Camera at +Z looks at the dial; at -Z it looks at the display back.
}

function updateSideUI(side) {
  currentSide = side;
  if (side === 'front') {
    ui.sideCn.textContent = '背面视图';
    ui.sideEn.textContent = 'CASEBACK';
    ui.side.setAttribute('aria-label', '切换至背面视图');
  } else {
    ui.sideCn.textContent = '正面视图';
    ui.sideEn.textContent = 'DIAL';
    ui.side.setAttribute('aria-label', '切换至正面视图');
  }
  ui.side.setAttribute('aria-pressed', side === 'back' ? 'true' : 'false');
  ui.side.classList.toggle('is-active', side === 'back');
}

function toggleSideView() {
  document.body.classList.add('has-interacted');
  const targetSide = getCameraSide() === 'front' ? 'back' : 'front';
  const targetTheta = targetSide === 'front' ? 0.28 : Math.PI - 0.24;
  const targetPhi = THREE.MathUtils.degToRad(81.5);
  const radius = currentSpherical().radius;
  clearSelection(false);
  updateSideUI(targetSide);
  animateCameraTo({
    theta: targetTheta,
    phi: targetPhi,
    radius,
    duration: 1.55,
    onComplete: () => updateSideUI(getCameraSide()),
  });
}

function toggleExplosion() {
  document.body.classList.add('has-interacted');
  exploded = !exploded;
  explosionTarget = exploded ? 1 : 0;
  ui.explode.classList.toggle('is-active', exploded);
  ui.explode.setAttribute('aria-pressed', String(exploded));
  ui.modeChip.classList.toggle('is-visible', exploded);
  ui.modeChipText.textContent = exploded
    ? 'EXPLODED VIEW / 机械爆炸视图'
    : 'ASSEMBLED / 完整组装';

  if (exploded) {
    clearChipTimer();
    const spherical = currentSpherical();
    const isBack = getCameraSide() === 'back';
    const targetTheta = isBack ? Math.PI - 0.78 : 0.78;
    const targetPhi = THREE.MathUtils.degToRad(75.5);
    const targetRadius = Math.max(222, computeFitDistance()*1.53, spherical.radius);
    isExplosionCameraTween = true;
    animateCameraTo({
      theta: targetTheta,
      phi: targetPhi,
      radius: targetRadius,
      duration: 1.9,
      onComplete: () => {
        isExplosionCameraTween = false;
        updateSideUI(getCameraSide());
      },
    });
  } else {
    const angle = currentSpherical();
    isExplosionCameraTween = true;
    animateCameraTo({
      theta:getCameraSide()==='back' ? Math.PI-.38 : .38, phi:angle.phi,
      radius:computeFitDistance(), duration:1.25,
      onComplete:()=>{ isExplosionCameraTween=false; updateSideUI(getCameraSide()); }
    });
    if (chipTimeout) window.clearTimeout(chipTimeout);
    chipTimeout = window.setTimeout(() => {
      if (!exploded) ui.modeChip.classList.remove('is-visible');
    }, 1500);
  }
}

function toggleAutoRotate() {
  autoRotateEnabled = !autoRotateEnabled;
  controls.autoRotate = autoRotateEnabled && !selectedGearInfo && !cameraTween;
  ui.spin.classList.toggle('is-active', autoRotateEnabled);
  ui.spin.setAttribute('aria-pressed', String(autoRotateEnabled));
  document.body.classList.add('has-interacted');
}

function resetView() {
  document.body.classList.add('has-interacted');
  clearSelection(false);
  exploded = false;
  explosionTarget = 0;
  ui.explode.classList.remove('is-active');
  ui.explode.setAttribute('aria-pressed', 'false');
  ui.modeChip.classList.remove('is-visible');
  autoRotateEnabled = true;
  ui.spin.classList.add('is-active');
  ui.spin.setAttribute('aria-pressed', 'true');
  const fit = computeFitDistance();
  viewBaseDistance = fit;
  lastFitDistance = fit;
  const targetSide = 'front';
  updateSideUI(targetSide);
  animateCameraTo({
    theta: 0.38,
    phi: THREE.MathUtils.degToRad(81.5),
    radius: fit,
    duration: 1.7,
    onComplete: () => {
      controls.autoRotate = autoRotateEnabled;
      updateSideUI(getCameraSide());
    },
  });
}


/* ============================================================
   Immersive cinema — smart, text-free camera direction
   ============================================================ */

function buildImmersiveDots() {
  if (!ui.immersiveDots) return;
  ui.immersiveDots.replaceChildren();
  immersiveDots = IMMERSIVE_VIEWS.map((view, index) => {
    const dot = document.createElement('span');
    dot.className = index === 0 ? 'is-active' : '';
    dot.setAttribute('aria-hidden', 'true');
    dot.dataset.view = view.id;
    ui.immersiveDots.appendChild(dot);
    return dot;
  });
}

function updateImmersiveDots(index) {
  immersiveDots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === index);
    dot.classList.toggle('is-past', i < index);
  });
}

function immersiveRadiusFor(view) {
  const aspect = camera.aspect;
  const narrow = aspect < 0.92;
  const frameWidth = narrow ? (view.mobileFrameWidth ?? view.frameWidth) : view.frameWidth;
  if (frameWidth) {
    const fov = THREE.MathUtils.degToRad(view.fov);
    const widthDistance = frameWidth / (2 * Math.tan(fov / 2) * aspect);
    return Math.max(view.radius, widthDistance);
  }
  const narrowFactor = 1 + clamp((0.9 - aspect) / 0.44, 0, 1) * 0.18;
  return view.radius * narrowFactor;
}

function applyImmersivePose(target, radius, phi, theta, fov) {
  camera.position.setFromSphericalCoords(radius, phi, theta).add(target);
  camera.lookAt(target);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  controls.target.copy(target);
  immersive.currentTarget.copy(target);
}

function setImmersiveHighlight(trainId) {
  const next = trainId || null;
  if (cinematicTrainId === next) return;
  cinematicTrainId = next;
  updateTrainHighlight();
}

function cinematicOrbitProgress(t) {
  const ramp = 0.12;
  const cruiseSpeed = 1 / (1 - ramp);
  if (t < ramp) return 0.5 * cruiseSpeed * t * t / ramp;
  if (t > 1 - ramp) {
    const remainder = 1 - t;
    return 1 - 0.5 * cruiseSpeed * remainder * remainder / ramp;
  }
  return 0.5 * cruiseSpeed * ramp + cruiseSpeed * (t - ramp);
}

function startImmersiveShot(index, { immediate = false } = {}) {
  if (!immersive.active) return;
  const count = IMMERSIVE_VIEWS.length;
  const normalized = ((index % count) + count) % count;
  const view = IMMERSIVE_VIEWS[normalized];
  const previousView = immersive.currentView;
  const startTarget = controls.target.clone();
  const startFov = camera.fov;

  immersive.shotIndex = normalized;
  immersive.currentView = view;
  immersive.phase = immediate ? 'hold' : 'transition';
  immersive.transition = null;
  immersive.orbit = null;
  immersive.holdElapsed = 0;
  updateImmersiveDots(normalized);
  controls.enabled = false;
  controls.autoRotate = false;

  setImmersiveHighlight(view.highlight || null);
  if (view.explode) {
    explosionTarget = 1;
  } else if (previousView && previousView.explode) {
    explosionTarget = 0;
  }

  if (view.orbit) {
    const orbitCenter = new THREE.Vector3().fromArray(view.target);
    const offset = camera.position.clone().sub(orbitCenter);
    const startSpherical = new THREE.Spherical().setFromVector3(offset);
    immersive.phase = 'orbit';
    immersive.orbit = {
      elapsed: 0,
      duration: IMMERSIVE_SHOT_DURATION,
      center: orbitCenter,
      startTarget,
      startRadius: startSpherical.radius,
      startPhi: startSpherical.phi,
      startTheta: startSpherical.theta,
      endRadius: immersiveRadiusFor(view),
      endPhi: view.phi,
      startFov,
      endFov: view.fov,
      blendDuration: IMMERSIVE_TRANSITION_DURATION,
    };
    return;
  }

  const endTarget = new THREE.Vector3().fromArray(view.target);
  const endRadius = immersiveRadiusFor(view);
  const startSpherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(startTarget));
  let angleDelta = view.theta - startSpherical.theta;
  while (angleDelta > Math.PI) angleDelta -= TAU;
  while (angleDelta < -Math.PI) angleDelta += TAU;
  const endTheta = startSpherical.theta + angleDelta;

  immersive.base = {
    target: endTarget.clone(),
    radius: endRadius,
    phi: view.phi,
    theta: endTheta,
    fov: view.fov,
  };
  immersive.transition = immediate ? null : {
    elapsed: 0,
    duration: IMMERSIVE_TRANSITION_DURATION,
    startTarget,
    endTarget: endTarget.clone(),
    startRadius: startSpherical.radius,
    endRadius,
    startPhi: startSpherical.phi,
    endPhi: view.phi,
    startTheta: startSpherical.theta,
    endTheta,
    startFov,
    endFov: view.fov,
  };

  if (immediate) {
    applyImmersivePose(endTarget, endRadius, view.phi, endTheta, view.fov);
  }
}

function updateImmersive(delta) {
  if (!immersive.active || immersive.paused) return;
  const view = immersive.currentView;
  if (!view) return;

  if (immersive.phase === 'orbit' && immersive.orbit) {
    const orbit = immersive.orbit;
    orbit.elapsed += delta;
    const t = clamp(orbit.elapsed / orbit.duration, 0, 1);
    const blend = smootherstep(clamp(orbit.elapsed / orbit.blendDuration, 0, 1));
    const spin = cinematicOrbitProgress(t);
    const target = new THREE.Vector3().lerpVectors(orbit.startTarget, orbit.center, blend);
    const radius = THREE.MathUtils.lerp(orbit.startRadius, orbit.endRadius, blend);
    const phi = THREE.MathUtils.lerp(orbit.startPhi, orbit.endPhi, blend);
    const theta = orbit.startTheta + TAU * spin;
    const fov = THREE.MathUtils.lerp(orbit.startFov, orbit.endFov, blend);
    camera.position.setFromSphericalCoords(radius, phi, theta).add(orbit.center);
    camera.lookAt(target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    controls.target.copy(target);
    immersive.currentTarget.copy(target);
    if (t >= 1) {
      startImmersiveShot((immersive.shotIndex + 1) % IMMERSIVE_VIEWS.length);
    }
    return;
  }

  if (immersive.phase === 'transition' && immersive.transition) {
    const transition = immersive.transition;
    transition.elapsed += delta;
    const t = clamp(transition.elapsed / transition.duration, 0, 1);
    const eased = smootherstep(t);
    const target = new THREE.Vector3().lerpVectors(transition.startTarget, transition.endTarget, eased);
    const radius = THREE.MathUtils.lerp(transition.startRadius, transition.endRadius, eased);
    const phi = THREE.MathUtils.lerp(transition.startPhi, transition.endPhi, eased);
    const theta = THREE.MathUtils.lerp(transition.startTheta, transition.endTheta, eased);
    const fov = THREE.MathUtils.lerp(transition.startFov, transition.endFov, eased);
    applyImmersivePose(target, radius, phi, theta, fov);
    if (t >= 1) {
      immersive.phase = 'hold';
      immersive.holdElapsed = 0;
      immersive.transition = null;
      immersive.base = {
        target: transition.endTarget.clone(),
        radius: transition.endRadius,
        phi: transition.endPhi,
        theta: transition.endTheta,
        fov: transition.endFov,
      };
    }
    return;
  }

  if (immersive.phase === 'hold') {
    immersive.holdElapsed += delta;
    const progress = smootherstep(clamp(immersive.holdElapsed / IMMERSIVE_HOLD_DURATION, 0, 1));
    const drift = view.drift || { theta: 0, phi: 0, radius: 0 };
    const target = immersive.base.target.clone();
    target.y += progress * 0.12;
    applyImmersivePose(
      target,
      immersive.base.radius + drift.radius * progress,
      immersive.base.phi + drift.phi * progress,
      immersive.base.theta + drift.theta * progress,
      immersive.base.fov,
    );
    if (immersive.holdElapsed >= IMMERSIVE_HOLD_DURATION) {
      startImmersiveShot((immersive.shotIndex + 1) % IMMERSIVE_VIEWS.length);
    }
  }
}

function enterImmersive() {
  if (!isReady || immersive.active) return;
  cancelCameraTween();
  hideTooltip();
  clearSelection(false);

  immersive.active = true;
  immersive.paused = false;
  immersive.phase = 'idle';
  immersive.transition = null;
  immersive.orbit = null;
  immersive.shotIndex = 0;
  immersive.holdElapsed = 0;
  immersive.savedPosition.copy(camera.position);
  immersive.savedTarget.copy(controls.target);
  immersive.savedFov = camera.fov;
  immersive.savedAutoRotate = autoRotateEnabled;
  immersive.savedMinDistance = controls.minDistance;
  immersive.savedExplosionTarget = explosionTarget;
  cinematicTrainId = null;
  explosionTarget = 0;
  updateTrainHighlight();
  immersive.currentTarget.copy(controls.target);

  if (restoreUiTimer) {
    window.clearTimeout(restoreUiTimer);
    restoreUiTimer = null;
  }
  document.body.classList.remove('is-restoring-ui');
  controls.minDistance = 32;
  controls.autoRotate = false;
  controls.enabled = false;
  document.body.classList.add('is-immersive', 'is-immersive-playing');
  document.body.classList.remove('is-immersive-paused');
  ui.immersive.classList.add('is-active');
  ui.immersive.setAttribute('aria-pressed', 'true');
  ui.immersiveRoot.inert = false;
  ui.immersiveRoot.setAttribute('aria-hidden', 'false');
  ui.immersivePause.setAttribute('aria-label', '暂停自动视角');
  if (ui.dock) ui.dock.inert = true;
  if (ui.topbar) ui.topbar.inert = true;
  if (ui.detailPanel) ui.detailPanel.inert = true;
  document.body.classList.add('has-interacted');

  const startIndex = getCameraSide() === 'back' ? 6 : 0;
  startImmersiveShot(startIndex);

  window.setTimeout(() => {
    if (immersive.active) ui.immersivePause.focus({ preventScroll: true });
  }, 700);
}

function exitImmersive() {
  if (!immersive.active) return;
  immersive.active = false;
  immersive.paused = false;
  immersive.phase = 'idle';
  immersive.transition = null;
  immersive.orbit = null;
  immersive.currentView = null;
  cinematicTrainId = null;
  updateTrainHighlight();
  explosionTarget = immersive.savedExplosionTarget;

  document.body.classList.remove('is-immersive', 'is-immersive-playing', 'is-immersive-paused');
  document.body.classList.add('is-restoring-ui');
  ui.immersive.classList.remove('is-active');
  ui.immersive.setAttribute('aria-pressed', 'false');
  ui.immersiveRoot.inert = true;
  ui.immersiveRoot.setAttribute('aria-hidden', 'true');
  if (ui.dock) ui.dock.inert = false;
  if (ui.topbar) ui.topbar.inert = false;
  if (ui.detailPanel) ui.detailPanel.inert = false;

  controls.minDistance = immersive.savedMinDistance || 72;
  controls.target.copy(immersive.savedTarget);
  camera.position.copy(immersive.savedPosition);
  camera.fov = immersive.savedFov || (window.innerWidth < 680 ? 36 : 32);
  camera.updateProjectionMatrix();
  camera.lookAt(controls.target);
  controls.enabled = true;
  controls.autoRotate = autoRotateEnabled && !selectedGearInfo && !cameraTween;
  controls.update();
  updateSideUI(getCameraSide());
  ui.spin.classList.toggle('is-active', autoRotateEnabled);
  ui.spin.setAttribute('aria-pressed', String(autoRotateEnabled));

  if (restoreUiTimer) window.clearTimeout(restoreUiTimer);
  restoreUiTimer = window.setTimeout(() => {
    document.body.classList.remove('is-restoring-ui');
    restoreUiTimer = null;
  }, 1100);
  window.setTimeout(() => {
    if (!immersive.active) ui.immersive.focus({ preventScroll: true });
  }, 180);
}

function pauseImmersive() {
  if (!immersive.active || immersive.paused) return;
  immersive.paused = true;
  immersive.phase = 'paused';
  immersive.transition = null;
  immersive.orbit = null;
  controls.target.copy(immersive.currentTarget);
  controls.enabled = true;
  controls.autoRotate = false;
  camera.lookAt(controls.target);
  controls.update();
  document.body.classList.remove('is-immersive-playing');
  document.body.classList.add('is-immersive-paused');
  ui.immersivePause.setAttribute('aria-label', '继续自动视角');
}

function resumeImmersive() {
  if (!immersive.active || !immersive.paused) return;
  immersive.paused = false;
  immersive.phase = 'transition';
  document.body.classList.remove('is-immersive-paused');
  document.body.classList.add('is-immersive-playing');
  controls.enabled = false;
  controls.autoRotate = false;
  ui.immersivePause.setAttribute('aria-label', '暂停自动视角');
  startImmersiveShot((immersive.shotIndex + 1) % IMMERSIVE_VIEWS.length);
}

function toggleImmersivePause() {
  if (!immersive.active) return;
  if (immersive.paused) resumeImmersive();
  else pauseImmersive();
}

function clearChipTimer() {
  if (chipTimeout) {
    window.clearTimeout(chipTimeout);
    chipTimeout = null;
  }
}

/* ============================================================
   Gear selection & hover
   ============================================================ */

function setupInteraction() {
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);
  canvas.addEventListener('pointerleave', () => {
    if (activePointerId === null) hideTooltip();
  });
  canvas.addEventListener('wheel', () => {
    document.body.classList.add('has-interacted');
  }, { passive: true });
}

function pointerData(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  return { x: event.clientX, y: event.clientY };
}

function pickGear(event) {
  pointerData(event);
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(watch.clickTargets, false);
  if (!intersections.length) return null;
  for (const hit of intersections) {
    const info = hit.object.userData.gearInfo;
    if (info) {
      return { info, object: hit.object, point: hit.point };
    }
  }
  return null;
}

function onCanvasPointerDown(event) {
  if (immersive.active) return;
  activePointerId = event.pointerId;
  pointerDownPosition = { x: event.clientX, y: event.clientY };
  pointerDragged = false;
  document.body.classList.add('has-interacted');
  if (!cameraTween) {
    hideTooltip();
  }
}

function onCanvasPointerMove(event) {
  if (immersive.active) return;
  if (activePointerId !== null) {
    if (pointerDownPosition) {
      const moved = Math.hypot(event.clientX - pointerDownPosition.x, event.clientY - pointerDownPosition.y);
      if (moved > 5) pointerDragged = true;
    }
    if (event.pointerType !== 'mouse') return;
  }

  const now = performance.now();
  if (now - lastHoverCheck < 24) return;
  lastHoverCheck = now;
  if (pointerDragged) {
    hideTooltip();
    return;
  }
  const picked = pickGear(event);
  if (picked) {
    hoveredInfo = picked.info;
    canvas.classList.add('is-hovering');
    const def = watch.trains[picked.info.train];
    ui.tooltipName.textContent = `${picked.info.cn} · ${picked.info.name}`;
    ui.tooltipMeta.textContent = def ? `${def.name} · ${picked.info.ratioLabel || ''}` : picked.info.ratioLabel;
    ui.tooltip.classList.add('is-visible');
    positionTooltip(event.clientX, event.clientY);
  } else {
    hoveredInfo = null;
    canvas.classList.remove('is-hovering');
    hideTooltip();
  }
}

function positionTooltip(x, y) {
  const pad = 18;
  const boxWidth = ui.tooltip.offsetWidth || 180;
  const boxHeight = ui.tooltip.offsetHeight || 60;
  const left = Math.min(x + pad, window.innerWidth - boxWidth - 16);
  const top = Math.min(y + pad, window.innerHeight - boxHeight - 16);
  ui.tooltip.style.left = `${Math.max(12, left)}px`;
  ui.tooltip.style.top = `${Math.max(12, top)}px`;
  ui.tooltip.style.transform = 'translate(0, 0)';
}

function hideTooltip() {
  hoveredInfo = null;
  ui.tooltip.classList.remove('is-visible');
  canvas.classList.remove('is-hovering');
}

function onCanvasPointerUp(event) {
  if (immersive.active) return;
  if (activePointerId !== null && event.pointerId !== activePointerId) return;
  const wasDragged = pointerDragged;
  activePointerId = null;
  pointerDownPosition = null;
  if (wasDragged) {
    pointerDragged = false;
    return;
  }
  const picked = pickGear(event);
  if (picked) {
    selectGear(picked.info, picked.object);
  } else {
    clearSelection();
  }
}

function selectGear(info, object) {
  if (immersive.active) return;
  selectedTrainId = info.train;
  selectedGearInfo = info;
  const def = watch.trains[info.train];
  if (!def) return;

  document.body.classList.add('has-selection');
  ui.detailPanel.classList.add('is-open');
  ui.detailPanel.setAttribute('aria-hidden', 'false');
  ui.detailTitle.textContent = info.cn || def.cn;
  ui.detailCn.textContent = [info.cn && info.cn!==def.cn ? def.cn : '', def.ratio].filter(Boolean).join(' · ');
  showSelectionHalo(info, object);
  updateTrainHighlight();
  controls.autoRotate = false;
  hideTooltip();
}

function clearSelection(restoreSpin = true) {
  if (!selectedGearInfo) {
    document.body.classList.remove('has-selection');
    ui.detailPanel.classList.remove('is-open');
    ui.detailPanel.setAttribute('aria-hidden', 'true');
    return;
  }
  selectedTrainId = null;
  selectedGearInfo = null;
  document.body.classList.remove('has-selection');
  ui.detailPanel.classList.remove('is-open');
  ui.detailPanel.setAttribute('aria-hidden', 'true');
  if (selectionHalo) selectionHalo.visible = false;
  updateTrainHighlight();
  if (restoreSpin) controls.autoRotate = autoRotateEnabled && !cameraTween && !exploded && !immersive.active;
}

function updateTrainHighlight() {
  if (!watch) return;
  highlightTargets.clear();
  const activeTrainId = selectedTrainId || cinematicTrainId;
  for (const [id, def] of Object.entries(watch.trains)) {
    def.materials.forEach((material) => {
      if (!highlightTargets.has(material)) {
        highlightTargets.set(material, {
          target: 0,
          value: material.userData.__highlightValue || 0,
        });
      }
      if (id === activeTrainId) {
        highlightTargets.get(material).target = 1;
      }
    });
  }
}

function animateTrainHighlight(delta) {
  for (const [material, state] of highlightTargets) {
    state.value = damp(state.value, state.target, 8, delta);
    material.userData.__highlightValue = state.value;
    if (!material.emissive) continue;
    material.emissive.setHex(0x8e6127);
    material.emissiveIntensity = state.value * 0.5;
    if ('envMapIntensity' in material) {
      if (material.userData.__baseEnv === undefined) material.userData.__baseEnv = material.envMapIntensity;
      material.envMapIntensity = material.userData.__baseEnv + state.value * 0.5;
    }
  }
}

function showSelectionHalo(info, object) {
  selectionHalo.visible = true;
  selectionHalo.userData.anchor = object;
  selectionHalo.userData.radius = info.radius || 2.5;
  selectionHalo.scale.setScalar(Math.max(1.2, info.radius + 0.8));
  selectionHalo.position.z = info.z || 0;
  selectionHalo.userData.anchorInfo = info;
  applyHaloPosition();
}

function applyHaloPosition() {
  if (!selectionHalo?.visible || !selectedGearInfo) return;
  const anchor = selectionHalo.userData.anchor;
  if (!anchor) return;
  anchor.getWorldPosition(tmpVector);
  selectionHalo.position.set(tmpVector.x, tmpVector.y, tmpVector.z + 0.22);
  selectionHalo.quaternion.identity();
  const pulse = 1 + Math.sin(performance.now() * 0.0032) * 0.012;
  const baseScale = Math.max(1.2, selectedGearInfo.radius + 0.8);
  selectionHalo.scale.setScalar(baseScale * pulse);
  selectionHalo.userData.ringMaterial.opacity = 0.66 + Math.sin(performance.now() * 0.0032) * 0.18;
  selectionHalo.userData.haloMaterial.opacity = 0.2 + Math.sin(performance.now() * 0.0032) * 0.07;
}

/* ============================================================
   Explosion
   ============================================================ */

function updateExplosion(delta) {
  explosionProgress = damp(explosionProgress, explosionTarget, 3.3, delta);
  if (Math.abs(explosionProgress - explosionTarget) < 0.0002) explosionProgress = explosionTarget;
  const eased = easeInOutCubic(explosionProgress);
  for (const entry of watch.explodables) {
    const { object, base, offset } = entry;
    object.position.copy(base).addScaledVector(offset, eased);
  }
}

/* ============================================================
   Frame loop
   ============================================================ */

function render() {
  if (stopped) return;
  const delta = Math.min(clock?.getDelta() || 0.016, 0.05);
  const elapsed = clock?.elapsedTime || 0;
  displayFrame += 1;

  if (immersive.active) {
    if (!immersive.paused) {
      updateImmersive(delta);
    } else if (controls?.enabled) {
      controls.update(delta);
    }
  } else {
    if (cameraTween) updateCameraTween(delta);
    if (controls) {
      if (controls.enabled) controls.update(delta);
      else if (!cameraTween) controls.update(delta);
    }
  }

  updateExplosion(delta);
  watch.update(elapsed);
  animateTrainHighlight(delta);
  applyHaloPosition();

  // Keep the studio pool of light directly behind the watch from every angle.
  if (backdropHalo) {
    camera.getWorldDirection(tmpVector);
    backdropHalo.position.copy(controls.target).addScaledVector(tmpVector, 128);
    backdropHalo.position.y += 5;
    backdropHalo.quaternion.copy(camera.quaternion);
    backdropHalo.rotateZ(0.35);
  }
  if (dustCloud) {
    dustCloud.rotation.y = elapsed * 0.004;
    dustCloud.position.y = Math.sin(elapsed * 0.09) * 1.2;
  }

  // Intro settle.
  if (!isReady) {
    watch.root.scale.setScalar(0.955);
    watch.root.position.y = -2.4;
  } else {
    const intro = smoothstep(clamp((performance.now() - startTimestamp) / 1700, 0, 1));
    watch.root.scale.setScalar(THREE.MathUtils.lerp(0.955, 1, intro));
    watch.root.position.y = THREE.MathUtils.lerp(-2.4, 0, intro);
  }

  if (displayFrame % 2 === 0) {
    const side = getCameraSide();
    if (side !== currentSide && !cameraTween) updateSideUI(side);
  }

  if (displayFrame % 3 === 0) {
    renderer.shadowMap.needsUpdate = true;
  }

  renderer.render(scene, camera);
  if(!isReady){
    isReady=true;
    startTimestamp=performance.now();
    document.body.classList.add('is-ready');
    loadingScreen.setAttribute('aria-hidden','true');
    window.studioLoad?.(1);
  }
}

/* ============================================================
   Resize & lifecycle
   ============================================================ */

function onResize() {
  if (!renderer || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const oldAspect = camera.aspect;
  camera.aspect = width / height;
  if (!immersive.active) camera.fov = width < 680 ? 36 : 32;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 680 ? 1.5 : 2));

  if (immersive.active) return;

  const fit = computeFitDistance();
  controls.maxDistance = Math.max(280, fit*1.85);
  if (!isReady) {
    viewBaseDistance = fit;
    lastFitDistance = fit;
    return;
  }
  // Preserve the viewer's current framing while adapting to the new aspect.
  if (oldAspect !== camera.aspect) {
    const ratio = fit / Math.max(1, computeFitDistanceForAspect(oldAspect));
    const current = currentSpherical();
    const newRadius = clamp(current.radius * ratio, controls.minDistance, controls.maxDistance);
    animateCameraTo({
      theta: current.theta,
      phi: current.phi,
      radius: newRadius,
      duration: 0.45,
      onComplete: () => {
        lastFitDistance = fit;
        viewBaseDistance = fit;
      },
    });
  }
}

function computeFitDistanceForAspect(aspect) {
  const mobile = window.innerWidth < 680;
  const fov = (mobile ? 36 : 32) * (Math.PI / 180);
  const focusHeight = mobile ? 92 : 83;
  const focusWidth = mobile ? 72 : 68;
  const dV = focusHeight / (2 * Math.tan(fov / 2));
  const dH = focusWidth / (2 * Math.tan(fov / 2) * aspect);
  return Math.max(dV, dH, mobile ? 146 : 126);
}

function onVisibilityChange() {
  if (!clock) return;
  if (document.hidden) {
    clock.stop();
  } else {
    clock.start();
    renderer.shadowMap.needsUpdate = true;
  }
}

window.addEventListener('beforeunload', () => {
  stopped = true;
  renderer?.setAnimationLoop(null);
  controls?.dispose();
  watch?.sceneBounds?.dispose?.();
});

/* ============================================================
   Development / QA bridge (non-intrusive)
   ============================================================ */

function createDebugApi() {
  const findTargetById = (id) => watch.clickTargets.find((target) => target.userData.gearInfo?.id === id);

  return {
    get scene() { return scene; },
    get camera() { return camera; },
    get controls() { return controls; },
    get watch() { return watch; },
    get renderer() { return renderer; },
    get exploded() { return exploded; },
    get selectedTrain() { return selectedTrainId; },
    get frame() { return displayFrame; },
    get ready() { return isReady; },
    get immersiveActive() { return immersive.active; },
    get immersivePaused() { return immersive.paused; },
    get immersiveShot() { return immersive.shotIndex; },
    get immersivePhase() { return immersive.phase; },
    get cinematicTrain() { return cinematicTrainId; },
    get explosionTarget() { return explosionTarget; },
    get explosionProgress() { return explosionProgress; },
    enterImmersive,
    exitImmersive,
    pauseImmersive,
    resumeImmersive,
    jumpImmersiveShot(index) {
      if (!immersive.active) enterImmersive();
      startImmersiveShot(index, { immediate: true });
    },
    setExploded(value) {
      if (Boolean(value) !== exploded) toggleExplosion();
    },
    setSide(side) {
      if (side !== getCameraSide()) toggleSideView();
    },
    selectTrain(id) {
      const train = watch.trains[id];
      if (!train) return false;
      const target = watch.clickTargets.find((mesh) => mesh.userData.gearInfo?.train === id);
      if (!target) return false;
      selectGear(target.userData.gearInfo, target);
      return true;
    },
    projectGear(id) {
      const target = findTargetById(id);
      if (!target) return null;
      target.getWorldPosition(tmpVector);
      const projected = tmpVector.clone().project(camera);
      return {
        x: (projected.x * 0.5 + 0.5) * window.innerWidth,
        y: (-projected.y * 0.5 + 0.5) * window.innerHeight,
        world: { x: tmpVector.x, y: tmpVector.y, z: tmpVector.z },
      };
    },
    gearAt(x, y) {
      const synthetic = { clientX: x, clientY: y };
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((synthetic.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((synthetic.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(watch.clickTargets, false);
      return hits[0]?.object.userData.gearInfo ?? null;
    },
    stats() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      };
    },
  };
}
