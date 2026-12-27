import * as THREE from "three";
import "./style.css";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import {
  createBackground,
  createDust,
  createGroundGrid,
  createHangarEnvironment,
  createStudioLights,
} from "./lib/studio.js";
import { createDrone } from "./drone.js";

const TAU = Math.PI * 2;
const HOME_THETA = 0.50;
const HOME_PHI = 1.055;
const FOV = 32;
const clamp = THREE.MathUtils.clamp;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuint(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeTrapezoid(t, edge = 0.16) {
  const peak = 1 / (1 - edge);
  if (t < edge) return (peak * t * t) / (2 * edge);
  if (t <= 1 - edge) return (peak * edge) / 2 + peak * (t - edge);
  const tail = 1 - t;
  return 1 - (peak * tail * tail) / (2 * edge);
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uGrain: { value: 0.006 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uGrain;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float distanceFromCenter = length(centered);
      vec2 aberration = centered * distanceFromCenter * 0.00065;

      vec3 color;
      color.r = texture2D(tDiffuse, vUv + aberration).r;
      color.g = texture2D(tDiffuse, vUv).g;
      color.b = texture2D(tDiffuse, vUv - aberration).b;

      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      color = gl_FragColor.rgb;

      float vignette = smoothstep(0.96, 0.28, distanceFromCenter);
      color *= mix(0.7, 1.0, vignette);

      color *= 1.0 - 0.004 * sin(vUv.y * uResolution.y * 1.45);

      float grain = hash(vUv * uResolution + fract(uTime * 0.63) * 97.0) - 0.5;
      color += grain * uGrain;
      color = max(color, vec3(0.0));

      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

// Yield between batches of geometry so the browser can paint each milestone.
// A hidden preview may have no animation frames until its ready message.
async function loadStage(value, paint = false) {
  if (paint && window === parent && window.studioStage) return window.studioStage(value);
  window.studioLoad?.(value);
  if (document.hidden) return;
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function start() {
  const root = document.documentElement;
  const captureFill = () => {
    // A long WebGL call may leave the document timeline a frame behind the compositor.
    const meter = root.getAnimations?.({ subtree: true }).find((a) => a.animationName?.startsWith("vx9-"));
    if (meter?.startTime != null) meter.currentTime = performance.now() - meter.startTime;
    root.style.setProperty("--vx9-fill", getComputedStyle(root, "::after").transform);
  };
  await loadStage(.14, true);
  const canvas = document.querySelector("#scene");
  const app = document.querySelector("#app");
  const loader = document.querySelector("#loader");
  const webglError = document.querySelector("#webgl-error");
  const labelHost = document.querySelector("#explode-labels");
  const reticle = document.querySelector("#reticle");
  const reticleChip = document.querySelector("#reticle-chip");
  const dataToggle = document.querySelector("#data-toggle");
  const guideHint = document.querySelector("#hint");

  const explodeBtn = document.querySelector("#explode-btn");
  const resetBtn = document.querySelector("#reset-btn");
  const cinemaBtn = document.querySelector("#cinema-btn");
  const cinemaUi = document.querySelector("#immersive-ui");
  const cinemaPause = document.querySelector("#immersive-pause");
  const cinemaExit = document.querySelector("#immersive-exit");
  const cinemaDotsWrap = document.querySelector("#immersive-dots");
  const cinemaDots = [...cinemaDotsWrap.querySelectorAll(".immersive-dot")];

  const panel = document.querySelector("#detail-panel");
  const closeBtn = document.querySelector("#detail-close");
  const titleEl = document.querySelector("#detail-title");
  const descEl = document.querySelector("#detail-desc");
  const sectionBox = document.querySelector("#detail-section");
  const treeLeaves = [...document.querySelectorAll(".tree__leaf")].map((button) => ({
    button,
    partId: button.dataset.part,
  }));
  const treeByPart = new Map(treeLeaves.map((leaf) => [leaf.partId, leaf]));

  const showFatal = (message) => {
    window.studioLoad?.(1);
    if (loader) {
      loader.classList.add("is-hidden");
      loader.style.display = "none";
    }
    if (!webglError) return;
    webglError.hidden = false;
    const paragraph = webglError.querySelector("p");
    if (paragraph && message) paragraph.textContent = message;
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      powerPreference: "high-performance",
    });
  } catch (error) {
    console.error(error);
    showFatal("此设备暂不支持所需的 WebGL 2 渲染，请使用较新的浏览器。");
    return;
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.87;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x030405, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 700);

  await loadStage(.25);
  scene.environment = createHangarEnvironment(renderer);
  createStudioLights(scene);
  createBackground(scene);

  const dust = createDust();
  dust.visible = !reduceMotion;
  scene.add(dust);

  const grid = createGroundGrid();
  scene.add(grid);

  await loadStage(.35);
  const drone = await createDrone({ renderer, onStage: loadStage });
  scene.add(drone.root);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.82;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI - 0.14;
  controls.target.set(0, 0, 0);

  const state = {
    exploded: false,
    cinema: false,
    detailId: null,
    pinnedId: null,
    sectionOn: false,
    width: 1,
    height: 1,
    ratio: 0,
    focusReturn: null,
  };

  // ---------------------------------------------------------------------------
  // Data HUD

  const setHudOpen = (open) => {
    app.classList.toggle("is-hud-open", open);
    dataToggle?.setAttribute("aria-pressed", String(open));
    dataToggle?.setAttribute("aria-label", open ? "隐藏数据" : "显示数据");
  };

  dataToggle?.addEventListener("click", () => {
    setHudOpen(!app.classList.contains("is-hud-open"));
  });

  let hintTimer = 0;
  const dismissHint = () => {
    window.clearTimeout(hintTimer);
    guideHint?.classList.add("is-hidden");
  };

  // ---------------------------------------------------------------------------
  // Camera fit

  let fitDistance = 150;

  // Fit the entire swept rotor disc, including perspective on the near side.
  // At home the hubs sit above the target, leaving space below for the dock.
  const computeFit = (aspect) => {
    const { rotorReach, hubHeight } = drone.fit;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV * 0.5));
    const sin = Math.sin(HOME_PHI);
    const cos = Math.cos(HOME_PHI);
    const horizontal = rotorReach * Math.hypot(sin, 1 / (0.92 * tan * aspect)) + hubHeight * cos;
    const vertical = rotorReach * (sin + cos / tan);
    return Math.max(vertical, horizontal);
  };

  const getHome = () => ({ radius: fitDistance, theta: HOME_THETA, phi: HOME_PHI });

  const cameraTween = { active: false, time: 0, duration: 1, from: null, to: null, target: null };
  const tweenTarget = new THREE.Vector3();
  const tweenOffset = new THREE.Vector3();

  const startCameraTween = (to, duration, target = null) => {
    const offset = camera.position.clone().sub(controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    cameraTween.from = {
      radius: spherical.radius,
      theta: spherical.theta,
      phi: spherical.phi,
      target: controls.target.clone(),
    };
    cameraTween.to = to;
    cameraTween.target = target;
    cameraTween.duration = Math.max(0.001, duration);
    cameraTween.time = 0;
    cameraTween.active = true;
  };

  const cancelCameraTween = () => {
    cameraTween.active = false;
  };

  const placeAtHome = (theta = HOME_THETA, phi = HOME_PHI, radius = fitDistance) => {
    camera.position
      .copy(controls.target)
      .add(new THREE.Vector3().setFromSphericalCoords(radius, phi, theta));
    camera.lookAt(controls.target);
  };

  const applyCameraTween = (dt) => {
    if (!cameraTween.active) return;
    cameraTween.time += dt;
    const raw = clamp(cameraTween.time / cameraTween.duration, 0, 1);
    const t = easeInOutQuint(raw);
    const from = cameraTween.from;
    const to = cameraTween.to;
    tweenTarget.copy(from.target);
    if (cameraTween.target) tweenTarget.lerp(cameraTween.target, t);
    const radius = THREE.MathUtils.lerp(from.radius, to.radius, t);
    const theta = THREE.MathUtils.lerp(from.theta, to.theta, t);
    const phi = THREE.MathUtils.lerp(from.phi, to.phi, t);
    controls.target.copy(tweenTarget);
    tweenOffset.setFromSphericalCoords(radius, phi, theta);
    camera.position.copy(controls.target).add(tweenOffset);
    camera.lookAt(controls.target);
    if (raw >= 1) cameraTween.active = false;
  };

  const syncControlLimits = () => {
    controls.maxDistance = fitDistance * drone.fit.maxDistanceFactor;
    controls.minDistance = fitDistance * drone.fit.minDistanceFactor;
    if (state.cinema) {
      const radius = camera.position.distanceTo(controls.target);
      controls.minDistance = Math.min(controls.minDistance, radius * 0.8);
    }
  };

  // ---------------------------------------------------------------------------
  // Postprocessing

  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 1.65);

  const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(pixelRatio());
  const renderPass = new RenderPass(scene, camera);
  const gradePass = new ShaderPass(GradeShader);
  // The last pass outputs straight to the canvas. Keep one HDR buffer.
  gradePass.needsSwap = false;
  composer.addPass(renderPass);
  composer.addPass(gradePass);

  // ---------------------------------------------------------------------------
  // Responsive layout

  const resize = () => {
    const width = Math.max(1, canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, canvas.clientHeight || window.innerHeight);
    const ratio = pixelRatio();
    if (state.width === width && state.height === height && state.ratio === ratio) return;
    state.width = width;
    state.height = height;
    state.ratio = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const previousFit = fitDistance;
    fitDistance = computeFit(camera.aspect);
    camera.far = Math.max(700, fitDistance * drone.fit.maxDistanceFactor + 400);
    camera.updateProjectionMatrix();
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    gradePass.uniforms.uResolution.value.set(width * ratio, height * ratio);
    dust.material.uniforms.uPixelRatio.value = ratio;

    const scale = fitDistance / previousFit;
    if (state.focusReturn) state.focusReturn.radius *= scale;

    if (state.cinema) {
      if (cinema.tween) {
        cinema.tween.from.radius *= scale;
        cinema.tween.to.radius *= scale;
      }
      if (cinema.sweep) {
        cinema.sweep.radius *= scale;
      }
      if (cinema.exit) {
        cinema.exit.from.radius *= scale;
        cinema.exit.to.radius *= scale;
      }
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      if (spherical.radius > 0.001) {
        camera.position
          .copy(controls.target)
          .add(
            new THREE.Vector3().setFromSphericalCoords(
              spherical.radius * scale,
              spherical.phi,
              spherical.theta,
            ),
          );
        camera.lookAt(controls.target);
      }
    } else if (cameraTween.active) {
      cameraTween.from.radius *= scale;
      cameraTween.to.radius *= scale;
    } else {
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      const radius = clamp(
        spherical.radius * scale,
        fitDistance * drone.fit.minDistanceFactor,
        fitDistance * drone.fit.maxDistanceFactor,
      );
      if (spherical.radius > 0.001) {
        camera.position
          .copy(controls.target)
          .add(new THREE.Vector3().setFromSphericalCoords(radius, spherical.phi, spherical.theta));
        camera.lookAt(controls.target);
      } else {
        placeAtHome();
      }
    }

    syncControlLimits();
  };

  state.width = Math.max(1, canvas.clientWidth || window.innerWidth);
  state.height = Math.max(1, canvas.clientHeight || window.innerHeight);
  fitDistance = computeFit(state.width / state.height);
  const introRadius = reduceMotion ? fitDistance : fitDistance * 1.075;
  const introTheta = reduceMotion ? HOME_THETA : HOME_THETA - 0.34;
  const introPhi = reduceMotion ? HOME_PHI : HOME_PHI - 0.06;
  placeAtHome(introTheta, introPhi, introRadius);

  resize();
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);
  }

  // ---------------------------------------------------------------------------
  // Explode labels

  const SVG_NS = "http://www.w3.org/2000/svg";
  const leaderLayer = document.createElementNS(SVG_NS, "svg");
  leaderLayer.setAttribute("class", "explode-leaders");
  leaderLayer.setAttribute("aria-hidden", "true");
  labelHost.append(leaderLayer);

  const labelItems = drone.labels.map((label) => {
    const el = document.createElement("div");
    el.className = "explode-label";
    const dot = document.createElement("span");
    dot.className = "explode-label__dot";
    const copy = document.createElement("span");
    copy.className = "explode-label__copy";
    const title = document.createElement("b");
    title.textContent = label.text;
    copy.append(title);
    el.append(dot, copy);
    labelHost.append(el);
    const polyline = document.createElementNS(SVG_NS, "polyline");
    leaderLayer.append(polyline);
    return { el, copy, polyline, label, world: new THREE.Vector3(), copyY: 0, height: 0 };
  });

  let labelsMeasured = false;
  const measureLabels = () => {
    for (const item of labelItems) {
      item.height = item.copy.offsetHeight;
    }
    labelsMeasured = true;
  };

  window.addEventListener("resize", () => {
    labelsMeasured = false;
  });

  const projected = new THREE.Vector3();
  const LABEL_GAP = 22;

  const updateLabels = () => {
    const canShow =
      drone.explode > 0.3 &&
      drone.explodeTarget > 0.5 &&
      !state.pinnedId &&
      !state.detailId &&
      !state.cinema &&
      state.width >= 1280 &&
      state.width / state.height >= 1.5;
    if (!canShow) {
      labelsMeasured = false;
      for (const item of labelItems) {
        item.el.classList.remove("is-visible");
        item.polyline.classList.remove("is-visible");
      }
      return;
    }
    if (!labelsMeasured) measureLabels();

    const leftColumn = Math.max(320, state.width * 0.27);
    const rightColumn = state.width - leftColumn;
    const topLimit = 96;
    const bottomLimit = state.height - 116;
    const groups = [
      { side: -1, x: leftColumn, items: [] },
      { side: 1, x: rightColumn, items: [] },
    ];

    for (const item of labelItems) {
      item.world.copy(item.label.local);
      item.label.layer.localToWorld(item.world);
      projected.copy(item.world).project(camera);
      if (projected.z < -1 || projected.z > 1) {
        item.el.classList.remove("is-visible");
        item.polyline.classList.remove("is-visible");
        continue;
      }
      const x = (projected.x * 0.5 + 0.5) * state.width;
      const y = (-projected.y * 0.5 + 0.5) * state.height;
      if (x < -60 || x > state.width + 60 || y < -40 || y > state.height + 40) {
        item.el.classList.remove("is-visible");
        item.polyline.classList.remove("is-visible");
        continue;
      }
      item.anchorX = x;
      item.anchorY = y;
      const group = groups[x < state.width * 0.5 ? 0 : 1];
      group.items.push(item);
      item.el.style.left = `${x.toFixed(1)}px`;
      item.el.style.top = `${y.toFixed(1)}px`;
      item.el.classList.add("is-visible");
      item.polyline.classList.add("is-visible");
    }

    for (const group of groups) {
      group.items.sort((a, b) => a.anchorY - b.anchorY);
      let cursor = topLimit;
      for (const item of group.items) {
        const desired = clamp(
          item.anchorY,
          topLimit + item.height * 0.5,
          bottomLimit - item.height * 0.5,
        );
        item.copyY = Math.max(desired, cursor + item.height * 0.5);
        cursor = item.copyY + item.height * 0.5 + LABEL_GAP;
      }
      let ceiling = bottomLimit;
      for (let index = group.items.length - 1; index >= 0; index -= 1) {
        const item = group.items[index];
        item.copyY = Math.min(item.copyY, ceiling - item.height * 0.5);
        ceiling = item.copyY - item.height * 0.5 - LABEL_GAP;
      }
    }

    for (const group of groups) {
      const { side, x: columnX } = group;
      for (const item of group.items) {
        const copyX = columnX - item.anchorX;
        item.copy.style.left = `${copyX.toFixed(1)}px`;
        item.copy.style.top = `${(item.copyY - item.anchorY).toFixed(1)}px`;
        item.copy.style.transform =
          side < 0 ? "translate(-100%, -50%)" : "translate(0, -50%)";
        const endX = columnX - side * 12;
        const elbowX = item.anchorX + side * 26;
        item.polyline.setAttribute(
          "points",
          `${item.anchorX.toFixed(1)},${item.anchorY.toFixed(1)} ` +
            `${elbowX.toFixed(1)},${item.anchorY.toFixed(1)} ` +
            `${endX.toFixed(1)},${item.copyY.toFixed(1)}`,
        );
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Detail panel

  const setDetailContent = (partId) => {
    const data = drone.partData[partId];
    if (!data) return;
    titleEl.textContent = data.title;
    const [a,b]=data.stats;
    descEl.textContent=partId==='propellers' ? b.value+' · '+a.label+' '+a.value :
      [a,b].map(item=>item.label+' '+item.value).join(' · ');
    panel.classList.remove(
      "is-propulsion",
      "is-power",
      "is-vision",
      "is-compute",
      "is-structure",
    );
    panel.classList.add(`is-${data.group}`);
  };

  const syncSectionUi = () => {
    sectionBox.hidden = !state.sectionOn;
  };

  const setReticleLabel = (partId) => {
    const data = partId ? drone.partData[partId] : null;
    reticleChip.textContent = data ? data.title : "";
  };

  const showDetail = (partId) => {
    if (state.detailId === partId && panel.classList.contains("is-open")) return;
    state.detailId = partId;
    setDetailContent(partId);
    syncSectionUi();
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    app.classList.add("is-detail");
    reticle.classList.add("is-active");
    setReticleLabel(partId);
  };

  const hideDetailIfPreview = () => {
    if (state.pinnedId) return;
    state.detailId = null;
    panel.classList.remove("is-open", "is-pinned");
    panel.setAttribute("aria-hidden", "true");
    app.classList.remove("is-detail");
    reticle.classList.remove("is-active");
    reticle.classList.remove("is-pinned");
  };

  const updateTreeState = (partId) => {
    for (const leaf of treeLeaves) {
      leaf.button.classList.toggle("is-active", leaf.partId === state.pinnedId);
      leaf.button.classList.toggle(
        "is-hover",
        leaf.partId === partId && leaf.partId !== state.pinnedId,
      );
    }
  };

  const SECTION_VIEWS = {
    canopy: { theta: 1.3, phi: 1.52, zoom: 0.15, target: [-0.2, 1.6, 5.9] },
    battery: { theta: 1.8, phi: 0.95, zoom: 0.24, target: [-2.0, 1.0, -4.4] },
    gimbal: { theta: 1.05, phi: 1.2, zoom: 0.18, target: [-0.4, -4.1, 8.3] },
    motors: { theta: 1.0, phi: 1.02, zoom: 0.2, target: [15.8, 0.9, 15.8] },
    avoidance: { theta: 0.18, phi: 1.08, zoom: 0.24, target: [0, 0.35, 9.9] },
    belly: { theta: 1.2, phi: 2.05, zoom: 0.16, target: [-1.9, -1.5, 2.9] },
  };

  const focusOnPart = (partId, { section = false, near } = {}) => {
    const bounds = drone.partBounds(partId, near || camera.position);
    if (!bounds) return;
    const centre = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const extent = Math.max(size.x, size.y, size.z);
    const spherical = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    if (!state.focusReturn) {
      state.focusReturn = {
        radius: spherical.radius,
        theta: spherical.theta,
        phi: spherical.phi,
        target: controls.target.clone(),
      };
    }
    const view = section ? SECTION_VIEWS[partId] : null;
    const target = view?.target ? new THREE.Vector3(...view.target) : centre;
    const halfFov = Math.tan(THREE.MathUtils.degToRad(FOV * .5));
    const isBlade = partId === "propellers";
    const diameter = Math.hypot(size.x, size.z);
    const radius = clamp(
      view ? fitDistance * view.zoom :
        isBlade ? diameter * .55 / (halfFov * Math.min(1.32, camera.aspect)) :
        Math.max(extent * 2.3, fitDistance * .25, size.x * .54 / (halfFov * camera.aspect)),
      fitDistance * drone.fit.minDistanceFactor,
      fitDistance * drone.fit.maxDistanceFactor,
    );
    startCameraTween(
      {
        radius,
        theta: view ? shortestTheta(spherical.theta, view.theta) : spherical.theta,
        phi: view ? view.phi : isBlade ? .87 : spherical.phi,
      },
      reduceMotion ? 0.001 : 1.4,
      target,
    );
  };

  const restoreFocus = () => {
    if (!state.focusReturn) return;
    const { radius, theta, phi, target } = state.focusReturn;
    state.focusReturn = null;
    const spherical = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    startCameraTween(
      { radius, theta: shortestTheta(spherical.theta, theta), phi },
      reduceMotion ? 0.001 : 1.25,
      target,
    );
  };

  const openPart = (partId, { fromTree = false, near } = {}) => {
    if (state.cinema) return;
    const data = drone.partData[partId];
    if (!data) return;
    const wasPinned = state.pinnedId;
    const wasSection = state.sectionOn;
    state.pinnedId = partId;
    drone.setInspection(partId);
    drone.setHover(null);
    setDetailContent(partId);
    panel.classList.add("is-open", "is-pinned");
    panel.setAttribute("aria-hidden", "false");
    app.classList.add("is-detail");
    reticle.classList.add("is-active", "is-pinned");
    setReticleLabel(partId);

    const canSection = !state.exploded && drone.isSectionable(partId);
    if (canSection) {
      state.sectionOn = drone.setSection(partId);
      app.classList.add("is-section");
    } else {
      state.sectionOn = false;
      drone.clearSection();
      app.classList.remove("is-section");
    }
    syncSectionUi();
    updateTreeState(partId);
    if (!wasPinned || fromTree || near || canSection || wasSection) {
      focusOnPart(partId, { section: canSection, near });
    }
    closeBtn?.focus({ preventScroll: true });
  };

  const closePart = () => {
    if (!state.pinnedId) return;
    state.pinnedId = null;
    state.sectionOn = false;
    app.classList.remove("is-section");
    drone.setInspection(null);
    drone.clearSection();
    hideDetailIfPreview();
    updateTreeState(null);
    restoreFocus();
  };

  closeBtn?.addEventListener("click", closePart);

  for (const leaf of treeLeaves) {
    leaf.button.addEventListener("pointerenter", () => {
      if (state.cinema || state.pinnedId === leaf.partId) return;
      drone.setHover(leaf.partId);
      showDetail(leaf.partId);
      updateTreeState(leaf.partId);
    });
    leaf.button.addEventListener("pointerleave", () => {
      if (state.cinema) return;
      if (drone.activePart === leaf.partId && !state.pinnedId) {
        drone.setHover(null);
        hideDetailIfPreview();
      }
      updateTreeState(drone.activePart);
    });
    leaf.button.addEventListener("click", () => {
      if (state.pinnedId === leaf.partId) closePart();
      else openPart(leaf.partId, { fromTree: true });
    });
  }

  // ---------------------------------------------------------------------------
  // Explode and reset

  const syncExplodeUi = (value) => {
    explodeBtn.setAttribute("aria-pressed", String(value));
    explodeBtn.querySelector("b").textContent = value ? "复原机体" : "分解视图";
    app.classList.toggle("is-exploded", value);
  };

  const setExploded = (value) => {
    if (state.exploded === value) return;
    state.exploded = value;
    drone.setExplode(value ? 1 : 0);
    syncExplodeUi(value);
    closePart();
    hideDetailIfPreview();
    drone.setHover(null);
    if (value) {
      const spherical = new THREE.Spherical().setFromVector3(
        camera.position.clone().sub(controls.target),
      );
      startCameraTween(
        {
          radius: fitDistance * (state.width / state.height < 1.05 ? 1.2 : 1.38),
          theta: shortestTheta(spherical.theta, HOME_THETA + 0.5),
          phi: 1.24,
        },
        reduceMotion ? 0.001 : 1.55,
        new THREE.Vector3(0, 5.2, 0),
      );
    } else {
      startCameraTween(
        getHome(),
        reduceMotion ? 0.001 : 1.35,
        new THREE.Vector3(0, 0, 0),
      );
    }
    syncSectionUi();
  };

  const shortestTheta = (from, to) => {
    const delta = (to - from) % TAU;
    return from + (((delta + Math.PI) % TAU) + TAU) % TAU - Math.PI;
  };

  const resetView = () => {
    closePart();
    hideDetailIfPreview();
    drone.setHover(null);
    updateTreeState(null);
    state.exploded = false;
    drone.setExplode(0);
    syncExplodeUi(false);
    startCameraTween(getHome(), reduceMotion ? 0.001 : 1.6, new THREE.Vector3(0, 0, 0));
    syncSectionUi();
  };

  explodeBtn.addEventListener("click", () => setExploded(!state.exploded));
  resetBtn.addEventListener("click", resetView);

  // ---------------------------------------------------------------------------
  // Picking

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const client = { x: 0, y: 0 };
  let hoverDirty = false;
  let lastHoverCheck = 0;
  let pointerDown = null;

  const updatePointerNdc = () => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((client.x - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((client.y - rect.top) / rect.height) * 2 + 1;
  };

  const pickPart = (point) => {
    updatePointerNdc();
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(drone.pickMeshes, false);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const id = hit.object.userData.partId;
      if (id) { point?.copy(hit.point); return id; }
    }
    return null;
  };

  const updateHover = (now) => {
    if (!hoverDirty) return;
    if (now - lastHoverCheck < 60) return;
    lastHoverCheck = now;
    hoverDirty = false;
    if (state.cinema || pointerDown) {
      canvas.classList.remove("is-hovering");
      return;
    }
    const partId = pickPart();
    if (partId) {
      canvas.classList.add("is-hovering");
      if (state.pinnedId && state.pinnedId !== partId) {
        reticle.classList.add("is-dimmed");
      } else {
        reticle.classList.remove("is-dimmed");
      }
      if (!state.pinnedId) {
        drone.setHover(partId);
        showDetail(partId);
        updateTreeState(partId);
      }
    } else {
      canvas.classList.remove("is-hovering");
      reticle.classList.remove("is-dimmed");
      if (!state.pinnedId) {
        drone.setHover(null);
        hideDetailIfPreview();
        updateTreeState(null);
      }
    }
  };

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    client.x = event.clientX;
    client.y = event.clientY;
    hoverDirty = true;
  });

  canvas.addEventListener("pointerleave", () => {
    if (pointerDown) return;
    hoverDirty = false;
    canvas.classList.remove("is-hovering");
    if (!state.pinnedId) {
      drone.setHover(null);
      hideDetailIfPreview();
      updateTreeState(null);
    }
  });

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (state.cinema) return;
      dismissHint();
      cancelCameraTween();
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerDown = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
      };
    },
    { passive: true },
  );

  const finishPointer = (event) => {
    if (state.cinema) return;
    if (!pointerDown || pointerDown.id !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    const held = performance.now() - pointerDown.time;
    pointerDown = null;
    if (distance > 7 || held > 800) return;
    client.x = event.clientX;
    client.y = event.clientY;
    const near = new THREE.Vector3();
    const partId = pickPart(near);
    if (partId) {
      if (state.pinnedId === partId) closePart();
      else openPart(partId, {near});
    } else if (state.pinnedId) {
      closePart();
    }
  };

  canvas.addEventListener("pointerup", finishPointer);
  canvas.addEventListener("pointercancel", () => {
    pointerDown = null;
  });
  canvas.addEventListener(
    "wheel",
    () => {
      if (!state.cinema) cancelCameraTween();
    },
    { passive: true },
  );

  // ---------------------------------------------------------------------------
  // Reticle

  const reticleCorner = new THREE.Vector3();
  const reticleBounds = new THREE.Box3();
  const reticleSize = new THREE.Vector3();

  const updateReticle = () => {
    const partId = state.pinnedId ?? state.detailId;
    if (!partId) {
      reticle.classList.remove("is-active");
      return;
    }
    const bounds = drone.partBounds(partId);
    if (!bounds) return;
    reticleBounds.copy(bounds);
    reticleBounds.getSize(reticleSize);
    reticleBounds.expandByScalar(Math.max(reticleSize.x, reticleSize.y, reticleSize.z) * 0.08);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 8; i++) {
      reticleCorner.set(
        i & 1 ? reticleBounds.max.x : reticleBounds.min.x,
        i & 2 ? reticleBounds.max.y : reticleBounds.min.y,
        i & 4 ? reticleBounds.max.z : reticleBounds.min.z,
      );
      reticleCorner.project(camera);
      if (reticleCorner.z > 1) {
        reticle.classList.remove("is-active");
        return;
      }
      const x = (reticleCorner.x * 0.5 + 0.5) * state.width;
      const y = (-reticleCorner.y * 0.5 + 0.5) * state.height;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }

    const pad = 14;
    const left = clamp(minX - pad, -40, state.width + 40);
    const top = clamp(minY - pad, -40, state.height + 40);
    const width = clamp(maxX - minX + pad * 2, 40, state.width * 1.4);
    const height = clamp(maxY - minY + pad * 2, 40, state.height * 1.4);
    reticle.style.left = `${left.toFixed(1)}px`;
    reticle.style.top = `${top.toFixed(1)}px`;
    reticle.style.width = `${width.toFixed(1)}px`;
    reticle.style.height = `${height.toFixed(1)}px`;
    reticle.classList.add("is-active");
  };

  // ---------------------------------------------------------------------------
  // Cinema nine-shot sequence

  const SHOT_DURATION = 5;
  const SHOT_TRANSITION = 1.4;
  const SWEEP_TURN = Math.PI * 0.92;
  const SWEEP_PULLBACK = 1.24;

  const subjectDistance = (width, height, fov, margin) => {
    const half = THREE.MathUtils.degToRad(fov * 0.5);
    const vertical = (height * 0.5) / Math.tan(half);
    const horizontal = (width * 0.5) / (Math.tan(half) * camera.aspect);
    return Math.max(vertical, horizontal) * margin;
  };

  const shotSpecs = [
    () => ({
      theta: HOME_THETA,
      phi: HOME_PHI,
      radius: fitDistance,
      target: new THREE.Vector3(0, 0.5, 0),
      fov: FOV,
    }),
    () => ({
      theta: -HOME_THETA - 0.35,
      phi: 1.34,
      radius: fitDistance,
      target: new THREE.Vector3(0, 0, 0),
      fov: FOV,
    }),
    () => ({
      theta: -0.5,
      phi: 1.42,
      radius: subjectDistance(15, 14, 27, 1.24),
      target: new THREE.Vector3(0, -5.2, 8.8),
      fov: 27,
      highlight: "gimbal",
    }),
    () => ({
      theta: 0.35,
      phi: 1.02,
      radius: subjectDistance(22, 20, 27, 1.22),
      target: new THREE.Vector3(0, 5.4, -2.4),
      fov: 27,
      explode: true,
      highlight: "battery",
    }),
    () => ({
      theta: 0.2,
      phi: 0.82,
      radius: fitDistance * 1.02,
      target: new THREE.Vector3(0, 2, 0),
      fov: FOV,
      sweep: SWEEP_TURN,
      pullBack: SWEEP_PULLBACK,
    }),
    () => ({
      theta: 1.35,
      phi: 1.62,
      radius: fitDistance,
      target: new THREE.Vector3(0, 3.5, 0),
      fov: FOV,
      highlight: "propellers",
    }),
    () => ({
      theta: 1.05,
      phi: 1.2,
      radius: fitDistance * (camera.aspect < 1.05 ? 1.2 : 1.36),
      target: new THREE.Vector3(0, 4.5, 0),
      fov: FOV,
      explode: true,
    }),
    () => ({
      theta: -0.6,
      phi: 1.05,
      radius: subjectDistance(26, 22, 26, 1.2),
      target: new THREE.Vector3(15.8, 26.5, -12),
      fov: 26,
      explode: true,
      highlight: "propellers",
    }),
    () => ({
      theta: 0.5,
      phi: 1.72,
      radius: fitDistance * 1.04,
      target: new THREE.Vector3(0, 2.4, 0),
      fov: FOV,
    }),
  ];

  const cinema = {
    paused: false,
    exiting: false,
    shot: 0,
    shotTime: 0,
    spec: null,
    entry: null,
    tween: null,
    sweep: null,
    exit: null,
  };

  const scratchTarget = new THREE.Vector3();
  const scratchSpherical = new THREE.Spherical();

  const applyCameraPose = (radius, theta, phi, target, fov) => {
    controls.target.copy(target);
    camera.position.setFromSphericalCoords(radius, phi, theta).add(target);
    camera.lookAt(target);
    if (Math.abs(camera.fov - fov) > 0.0005) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  };

  const setShotIndicator = (index) => {
    cinemaDots.forEach((dot, dotIndex) => {
      dot.classList.toggle("is-active", dotIndex === index);
    });
    cinemaDotsWrap.setAttribute("aria-valuenow", String(index + 1));
    cinemaDotsWrap.setAttribute(
      "aria-valuetext",
      `第 ${index + 1} 镜，共 ${shotSpecs.length} 镜`,
    );
  };

  const applyShotStage = (spec) => {
    const shouldExplode = spec.explode === true;
    if (state.exploded !== shouldExplode) {
      state.exploded = shouldExplode;
      drone.setExplode(shouldExplode ? 1 : 0);
      syncExplodeUi(shouldExplode);
    }
    drone.setInspection(spec.highlight ?? null);
    drone.setHover(null);
    reticle.classList.remove("is-active");
  };

  const startShot = (index) => {
    const spec = shotSpecs[index]();
    cinema.shot = index;
    cinema.shotTime = 0;
    cinema.spec = spec;
    setShotIndicator(index);
    applyShotStage(spec);

    scratchSpherical.setFromVector3(camera.position.clone().sub(controls.target));
    const from = {
      radius: scratchSpherical.radius,
      theta: scratchSpherical.theta,
      phi: scratchSpherical.phi,
      fov: camera.fov,
      target: controls.target.clone(),
    };
    const to = {
      radius: spec.radius,
      theta: shortestTheta(from.theta, spec.theta),
      phi: spec.phi,
      fov: spec.fov,
      target: spec.target.clone(),
    };
    cinema.sweep = spec.sweep
      ? {
          from,
          startTheta: to.theta,
          turn: spec.sweep,
          phi: spec.phi,
          fov: spec.fov,
          radius: spec.radius,
          pullBack: spec.pullBack ?? 1,
          target: spec.target.clone(),
        }
      : null;
    if (cinema.sweep) {
      cinema.tween = null;
      if (reduceMotion) {
        applyCameraPose(spec.radius, to.theta, spec.phi, spec.target, spec.fov);
      }
    } else {
      cinema.tween = {
        from,
        to,
        time: 0,
        duration: reduceMotion ? 0.45 : SHOT_TRANSITION,
      };
    }
  };

  const stepCinemaTween = (dt) => {
    const tween = cinema.tween;
    tween.time = Math.min(tween.time + dt, tween.duration);
    const raw = tween.time / tween.duration;
    const eased = easeInOutCubic(raw);
    scratchTarget.lerpVectors(tween.from.target, tween.to.target, eased);
    applyCameraPose(
      THREE.MathUtils.lerp(tween.from.radius, tween.to.radius, eased),
      THREE.MathUtils.lerp(tween.from.theta, tween.to.theta, eased),
      THREE.MathUtils.lerp(tween.from.phi, tween.to.phi, eased),
      scratchTarget,
      THREE.MathUtils.lerp(tween.from.fov, tween.to.fov, eased),
    );
    if (raw >= 1) cinema.tween = null;
  };

  const stepSweep = () => {
    const sweep = cinema.sweep;
    const progress = clamp(cinema.shotTime / SHOT_DURATION, 0, 1);
    const eased = easeTrapezoid(progress);
    const blend = easeInOutCubic(clamp(cinema.shotTime / SHOT_TRANSITION, 0, 1));
    const radius = sweep.radius * (1 + (sweep.pullBack - 1) * Math.sin(Math.PI * progress));
    const orbitTheta = sweep.startTheta + sweep.turn * eased;
    const delta = (((orbitTheta - sweep.from.theta + Math.PI) % TAU) + TAU) % TAU - Math.PI;
    scratchTarget.lerpVectors(sweep.from.target, sweep.target, blend);
    applyCameraPose(
      THREE.MathUtils.lerp(sweep.from.radius, radius, blend),
      sweep.from.theta + delta * blend,
      THREE.MathUtils.lerp(sweep.from.phi, sweep.phi, blend),
      scratchTarget,
      THREE.MathUtils.lerp(sweep.from.fov, sweep.fov, blend),
    );
  };

  const updateCinema = (dt) => {
    if (cinema.paused) return;
    cinema.shotTime += dt;
    if (cinema.tween) {
      stepCinemaTween(dt);
    } else if (cinema.sweep && !reduceMotion) {
      stepSweep();
    }
    if (cinema.shotTime >= SHOT_DURATION) {
      const overflow = cinema.shotTime - SHOT_DURATION;
      startShot((cinema.shot + 1) % shotSpecs.length);
      cinema.shotTime = Math.min(overflow, dt);
    }
  };

  const stepCinemaExit = (dt) => {
    const exit = cinema.exit;
    exit.time = Math.min(exit.time + dt, exit.duration);
    const raw = exit.time / exit.duration;
    const eased = easeInOutCubic(raw);
    scratchTarget.lerpVectors(exit.from.target, exit.to.target, eased);
    applyCameraPose(
      THREE.MathUtils.lerp(exit.from.radius, exit.to.radius, eased),
      THREE.MathUtils.lerp(exit.from.theta, exit.to.theta, eased),
      THREE.MathUtils.lerp(exit.from.phi, exit.to.phi, eased),
      scratchTarget,
      THREE.MathUtils.lerp(exit.from.fov, exit.to.fov, eased),
    );
    if (raw < 1) return;
    cinema.exit = null;
    state.cinema = false;
    cinema.exiting = false;
    app.classList.remove("is-exiting");
    controls.enabled = true;
    drone.setCinema(false);
    syncControlLimits();
    cinemaBtn.focus({ preventScroll: true });
  };

  const setCinemaPaused = (paused) => {
    if (!state.cinema || cinema.exiting) return;
    if (cinema.paused === paused) return;
    cinema.paused = paused;
    app.classList.toggle("is-paused", paused);
    cinemaPause.setAttribute("aria-pressed", String(paused));
    cinemaPause.setAttribute("aria-label", paused ? "继续自动巡览" : "暂停自动巡览");
    if (paused) {
      cinema.tween = null;
      controls.enabled = true;
      syncControlLimits();
    } else {
      controls.enabled = false;
      startShot((cinema.shot + 1) % shotSpecs.length);
    }
  };

  const enterCinema = () => {
    if (state.cinema || cinema.exiting || !ready) return;
    closePart();
    hideDetailIfPreview();
    drone.setHover(null);
    updateTreeState(null);
    cancelCameraTween();
    cameraTween.active = false;

    scratchSpherical.setFromVector3(camera.position.clone().sub(controls.target));
    cinema.entry = {
      radius: scratchSpherical.radius,
      theta: scratchSpherical.theta,
      phi: scratchSpherical.phi,
      target: controls.target.clone(),
      fov: camera.fov,
      fit: fitDistance,
    };
    cinema.paused = false;
    cinema.exiting = false;
    cinema.exit = null;
    state.cinema = true;

    controls.enabled = false;
    state.exploded = false;
    drone.setExplode(0);
    syncExplodeUi(false);
    syncSectionUi();
    drone.setCinema(true);

    app.classList.add("is-cinema");
    app.classList.remove("is-exiting", "is-paused");
    cinemaUi.setAttribute("aria-hidden", "false");
    cinemaBtn.setAttribute("aria-pressed", "true");
    cinemaPause.setAttribute("aria-pressed", "false");
    cinemaPause.setAttribute("aria-label", "暂停自动巡览");

    startShot(0);
    cinemaPause.focus({ preventScroll: true });
  };

  const exitCinema = () => {
    if (!state.cinema || cinema.exiting) return;
    const entry = cinema.entry;
    const fromSpherical = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    const toTheta = shortestTheta(fromSpherical.theta, entry.theta);
    const radiusScale = fitDistance / Math.max(entry.fit, 0.001);

    cinema.paused = false;
    cinema.exiting = true;
    cinema.tween = null;
    cinema.sweep = null;
    app.classList.remove("is-cinema", "is-paused");
    app.classList.add("is-exiting");
    cinemaUi.setAttribute("aria-hidden", "true");
    cinemaBtn.setAttribute("aria-pressed", "false");
    cinemaPause.setAttribute("aria-pressed", "false");
    cinemaPause.setAttribute("aria-label", "暂停自动巡览");
    controls.enabled = false;
    drone.setCinema(false);

    state.exploded = false;
    drone.setExplode(0);
    syncExplodeUi(false);
    syncSectionUi();
    drone.setInspection(null);

    cinema.exit = {
      time: 0,
      duration: reduceMotion ? 0.001 : 1.05,
      from: {
        radius: fromSpherical.radius,
        theta: fromSpherical.theta,
        phi: fromSpherical.phi,
        fov: camera.fov,
        target: controls.target.clone(),
      },
      to: {
        radius: entry.radius * radiusScale,
        theta: toTheta,
        phi: entry.phi,
        fov: entry.fov,
        target: entry.target.clone(),
      },
    };
  };

  cinemaBtn.addEventListener("click", enterCinema);
  cinemaPause.addEventListener("click", () => setCinemaPaused(!cinema.paused));
  cinemaExit.addEventListener("click", exitCinema);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.cinema) exitCinema();
      else if (state.pinnedId) closePart();
      return;
    }
    if ((event.key === "h" || event.key === "H") && !state.cinema) {
      const tag = event.target?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      setHudOpen(!app.classList.contains("is-hud-open"));
      return;
    }
    if (event.code !== "Space" || !state.cinema) return;
    const tag = event.target?.tagName;
    if (["BUTTON", "A", "INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
    event.preventDefault();
    setCinemaPaused(!cinema.paused);
  });

  // ---------------------------------------------------------------------------
  // Loader and initial camera

  let ready = false;
  const revealScene = () => {
    captureFill();
    delete root.dataset.compiling;
    ready = true;
    loader.classList.add("is-hidden");
    if (!reduceMotion) {
      startCameraTween(getHome(), 0.9, new THREE.Vector3(0, 0, 0));
    }
    app.classList.add("is-ready");
    hintTimer = window.setTimeout(dismissHint, 9000);
    window.studioLoad?.(1);
  };

  // ---------------------------------------------------------------------------
  // Frame loop

  const clock = { last: performance.now() };
  let elapsed = 0;
  let frameIndex = 0;

  const stepFrame = (dt, now) => {
    elapsed += dt;
    frameIndex += 1;

    drone.update(dt, elapsed);
    dust.material.uniforms.uTime.value = elapsed;
    grid.userData.update(elapsed);

    if (cinema.exiting) {
      stepCinemaExit(dt);
    } else if (state.cinema) {
      if (cinema.paused) {
        controls.update();
      } else {
        updateCinema(dt);
      }
    } else if (cameraTween.active) {
      applyCameraTween(dt);
    } else {
      controls.update();
    }

    updateHover(now);
    if (frameIndex % 2 === 0 && !document.documentElement.classList.contains("rx-mounted")) {
      updateReticle();
      updateLabels();
    }

    gradePass.uniforms.uTime.value = elapsed;
    composer.render();
    if (!ready) revealScene();
  };

  const animate = () => {
    requestAnimationFrame(animate);
    const now = performance.now();
    const dt = Math.min((now - clock.last) / 1000, 0.05);
    clock.last = now;
    stepFrame(dt, now);
  };

  // RenderPass draws into a linear target. Compiling against the screen
  // would create a second, unused set of tone-mapped shaders at startup.
  await loadStage(.78, true);
  captureFill();
  root.dataset.compiling = "";
  window.studioLoad?.(.88);
  renderer.setRenderTarget(composer.readBuffer);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await compiled;
  await loadStage(.97);
  animate();

  // ---------------------------------------------------------------------------
  // Debug surface

  window.__vanta = {
    THREE,
    scene,
    camera,
    renderer,
    composer,
    controls,
    drone,
    state,
    setExploded,
    resetView,
    enterCinema,
    exitCinema,
    setCinemaPaused,
    openPart,
    closePart,
    startShot,
    cinema,
    shotCount: shotSpecs.length,
    fitDistance: () => fitDistance,
    ready: () => ready,
    advance: (seconds, step = 1 / 60) => {
      const steps = Math.max(1, Math.round(seconds / step));
      for (let i = 0; i < steps; i++) {
        stepFrame(step, performance.now() + i * step * 1000);
      }
    },
  };

  window.addEventListener("beforeunload", () => {
    renderer.dispose();
    composer.dispose?.();
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    showFatal("图形上下文已丢失，请刷新页面重新装调机体。");
  });
}

start().catch(error=>{
  window.studioLoad?.(1);
  console.error(error);
  const loader = document.querySelector("#loader");
  if (loader) {
    loader.classList.add("is-hidden");
    loader.style.display = "none";
  }
  const webglError = document.querySelector("#webgl-error");
  if (webglError) {
    webglError.hidden = false;
    const paragraph = webglError.querySelector("p");
    if (paragraph) paragraph.textContent = "场景初始化失败，请刷新页面或更换较新的浏览器。";
  }
});
