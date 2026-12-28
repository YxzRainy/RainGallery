(() => {
  // utils.js
  var TAU = Math.PI * 2;
  var clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  var lerp = (a, b, t) => a + (b - a) * t;
  var invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  var smoothstep = (a, b, v) => {
    const t = invLerp(a, b, v);
    return t * t * (3 - 2 * t);
  };
  var smoothstep01 = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  var damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * Math.max(0, dt)));
  var dampVec3 = (current, target, lambda, dt) => {
    const t = 1 - Math.exp(-lambda * Math.max(0, dt));
    current.x = lerp(current.x, target.x, t);
    current.y = lerp(current.y, target.y, t);
    current.z = lerp(current.z, target.z, t);
    return current;
  };
  var formatTime = (seconds, decimals = 3) => {
    const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const totalMillis = Math.round(safe * 1e3);
    const minutes = Math.floor(totalMillis / 6e4);
    const secs = Math.floor(totalMillis % 6e4 / 1e3);
    const millis = totalMillis % 1e3;
    const frac = decimals >= 3 ? String(millis).padStart(3, "0") : String(Math.floor(millis / 10)).padStart(2, "0");
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${frac}`;
  };
  var mulberry32 = (seed) => {
    let a = seed >>> 0;
    return () => {
      a += 1831565813;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  var rand = (rng, min = 0, max = 1) => min + rng() * (max - min);
  var randInt = (rng, min, max) => Math.floor(rand(rng, min, max + 1));
  var hash11 = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };
  var noise11 = (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return lerp(hash11(i), hash11(i + 1), u) * 2 - 1;
  };
  var fbm11 = (x, octaves = 3) => {
    let value = 0;
    let amplitude = 0.5;
    let frequency = 1;
    for (let i = 0; i < octaves; i++) {
      value += noise11(x * frequency) * amplitude;
      amplitude *= 0.5;
      frequency *= 2.03;
    }
    return value;
  };
  var isTouchDevice = () => window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window && navigator.maxTouchPoints > 0;
  var nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  // track.js
  var THREE = GalleryEngine;
  var { mergeGeometries } = GalleryEngine;
  var ROAD_WIDTH = 13.6;
  var ROAD_HALF = ROAD_WIDTH * 0.5;
  var DECK_THICKNESS = 0.82;
  var RAIL_OFFSET = ROAD_HALF + 0.28;
  var CAR_LATERAL_LIMIT = ROAD_HALF - 1.05;
  var SAMPLE_STEP = 0.8;
  var UP = new THREE.Vector3(0, 1, 0);
  var _m4 = new THREE.Matrix4();
  var _q = new THREE.Quaternion();
  var _v = new THREE.Vector3();
  var _v2 = new THREE.Vector3();
  var COLORS = {
    ink: 1119517,
    asphalt: 3158586,
    rail: 2830393,
    ivory: 16050903,
    amber: 16753758,
    orange: 16737592,
    cyan: 7927263,
    blue: 6277631,
    rose: 16748431
  };
  function glowMaterial(hex, multiplier = 1.8, opacity = 1) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(multiplier),
      transparent: opacity < 1,
      opacity,
      toneMapped: false,
      depthWrite: opacity === 1,
      side: THREE.DoubleSide
    });
    return material;
  }
  function makeCanvasTexture(canvas, colorSpace = THREE.SRGBColorSpace) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = colorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.anisotropy = 4;
    return texture;
  }
  function makeTextTexture(lineA, lineB, accent = "#78f5df", align = "left") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(8, 12, 18, .74)";
    ctx.fillRect(10, 50, 492, 156);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, 50);
    ctx.lineTo(128, 50);
    ctx.lineTo(152, 28);
    ctx.lineTo(502, 28);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(10, 196, 492, 10);
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    const x = align === "center" ? 256 : 36;
    ctx.fillStyle = "#f7f0e2";
    ctx.font = '900 80px "Arial Narrow", "DIN Condensed", sans-serif';
    ctx.fillText(lineA, x, 107);
    ctx.fillStyle = "rgba(247,240,226,.68)";
    ctx.font = '600 34px "Avenir Next Condensed", "Arial Narrow", sans-serif';
    ctx.fillText(lineB, x, 166);
    const texture = makeCanvasTexture(canvas);
    texture.anisotropy = 8;
    return texture;
  }
  function makeFinishTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0b0f16";
    ctx.fillRect(0, 0, 512, 160);
    const size = 20;
    for (let y = 0; y < 160; y += size) {
      for (let x = 0; x < 512; x += size) {
        if ((x / size + y / size) % 2 === 0) {
          ctx.fillStyle = "#e9dfcd";
          ctx.fillRect(x, y, size, size);
        }
      }
    }
    ctx.fillStyle = "rgba(9,12,17,.94)";
    ctx.fillRect(56, 34, 400, 92);
    ctx.strokeStyle = "#ff7b45";
    ctx.lineWidth = 4;
    ctx.strokeRect(66, 43, 380, 74);
    ctx.fillStyle = "#fff2df";
    ctx.font = '900 62px "Arial Narrow", "DIN Condensed", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FINISH", 256, 81);
    return makeCanvasTexture(canvas);
  }
  function makeCheckerTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    const size = 16;
    for (let y = 0; y < 64; y += size) {
      for (let x = 0; x < 256; x += size) {
        ctx.fillStyle = (x + y) / size % 2 === 0 ? "#efe5d3" : "#171b24";
        ctx.fillRect(x, y, size, size);
      }
    }
    const texture = makeCanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(5, 1);
    return texture;
  }
  function makeAsphaltTexture(renderer) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#2f3139";
    ctx.fillRect(0, 0, 512, 512);
    const rng = mulberry32(7712);
    for (let i = 0; i < 48; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 18 + rng() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const light = rng() > 0.55;
      g.addColorStop(0, light ? "rgba(120,124,135,.06)" : "rgba(8,10,14,.12)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 11e3; i++) {
      const v = Math.floor(90 + rng() * 95);
      const a = 0.05 + rng() * 0.13;
      ctx.fillStyle = `rgba(${v},${v},${v + 4},${a})`;
      const size = rng() > 0.9 ? 2.8 : 1.15;
      ctx.fillRect(rng() * 512, rng() * 512, size, size);
    }
    for (const u of [0.29, 0.71]) {
      const grad = ctx.createLinearGradient((u - 0.085) * 512, 0, (u + 0.085) * 512, 0);
      grad.addColorStop(0, "rgba(8,10,14,0)");
      grad.addColorStop(0.5, "rgba(6,8,12,.16)");
      grad.addColorStop(1, "rgba(8,10,14,0)");
      ctx.fillStyle = grad;
      ctx.fillRect((u - 0.085) * 512, 0, 0.17 * 512, 512);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 15; i++) {
      let x = rng() * 512;
      let y = rng() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 2 + Math.floor(rng() * 4);
      for (let s = 0; s < steps; s++) {
        x += (rng() - 0.5) * 45;
        y += 10 + rng() * 34;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(10,12,16,.22)";
      ctx.lineWidth = 1 + rng();
      ctx.stroke();
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
    return map;
  }
  function makeBoxGeometry(width, height, depth, position, basis) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const matrix = new THREE.Matrix4();
    matrix.makeBasis(basis.right, basis.up, basis.forward);
    matrix.setPosition(position);
    geometry.applyMatrix4(matrix);
    return geometry;
  }
  function flattenGeometryForMerge(mesh, targetPositionCounts) {
    mesh.updateMatrix();
    let geometry = mesh.geometry.clone();
    if (geometry.index) {
      const nonIndexed = geometry.toNonIndexed();
      geometry.dispose();
      geometry = nonIndexed;
    }
    for (const name of Object.keys(geometry.attributes)) {
      if (!["position", "normal", "uv"].includes(name)) geometry.deleteAttribute(name);
    }
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    if (!geometry.attributes.uv) {
      const count = geometry.attributes.position.count;
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    geometry.clearGroups();
    geometry.applyMatrix4(mesh.matrix);
    return geometry;
  }
  function mergeGroupMeshes(group) {
    const groups = /* @__PURE__ */ new Map();
    for (const child of [...group.children]) {
      if (!child.isMesh) continue;
      if (!groups.has(child.material)) groups.set(child.material, []);
      groups.get(child.material).push(child);
    }
    for (const [material, meshes] of groups) {
      if (meshes.length < 2) continue;
      const parts = meshes.map((mesh) => flattenGeometryForMerge(mesh));
      const mergedGeometry = mergeGeometries(parts, false);
      parts.forEach((geometry) => geometry.dispose());
      if (!mergedGeometry) continue;
      mergedGeometry.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(mergedGeometry, material);
      mergedMesh.castShadow = meshes.some((mesh) => mesh.castShadow);
      mergedMesh.receiveShadow = meshes.some((mesh) => mesh.receiveShadow);
      for (const mesh of meshes) {
        group.remove(mesh);
        mesh.geometry.dispose();
      }
      group.add(mergedMesh);
    }
  }
  var SkyTrack = class {
    constructor() {
      this.width = ROAD_WIDTH;
      this.halfWidth = ROAD_HALF;
      this.sampleStep = SAMPLE_STEP;
      this.samples = [];
      this.features = [];
      this.gaps = [];
      this.boostPads = [];
      this.marks = {};
      this.checkpoints = [];
      this.startGateS = 46;
      this.startLineS = 42;
      this.spawnS = 13;
      this.loop = null;
      this.startLights = null;
      this.group = new THREE.Group();
      this.group.name = "sky-circuit";
      this.forward = new THREE.Vector3();
      this.routeCenter = new THREE.Vector3();
      this._pos = new THREE.Vector3(0, 112, 0);
      this._yaw = 0;
      this._grade = 0;
      this._curvature = 0;
      this._s = 0;
      this._solid = true;
      this._kind = "road";
      this._zone = "START";
      this._pushSample();
      this._buildRoute();
      this._finalizeTrack();
    }
    // ---------------------------------------------------------------------------
    // Route authoring
    // ---------------------------------------------------------------------------
    _buildRoute() {
      this._section({ length: 72, curvature: 0, grade: 0, blend: 0, mark: "grid", zone: "START" });
      this._section({ length: 32, curvature: 1 / 60, grade: -0.012, blend: 25, zone: "SUNRISE" });
      this._section({ length: 30, curvature: 0, grade: -0.015, blend: 22, zone: "SUNRISE" });
      this._section({ length: 29, curvature: -1 / 42, grade: -0.02, blend: 22, zone: "S-BENDS", label: "S-BENDS" });
      this._section({ length: 25, curvature: 0, grade: -0.025, blend: 18, zone: "S-BENDS" });
      this._section({ length: 44, curvature: 1 / 50, grade: -0.03, blend: 22, zone: "S-BENDS" });
      this._section({ length: 40, curvature: 0, grade: -0.035, blend: 22, mark: "preHairpin", zone: "S-BENDS" });
      this._section({ length: 55, curvature: -1 / 30, grade: -0.05, blend: 20, zone: "HAIRPIN", label: "HAIRPIN" });
      this._section({ length: 35, curvature: 0, grade: 0, blend: 18, mark: "preBridge", zone: "BROKEN BRIDGE" });
      this._section({ length: 46, curvature: 0, grade: 0.155, blend: 25, mark: "bridgeRamp", zone: "BROKEN BRIDGE" });
      this._addBoostPad({ mark: "bridgeRamp", offsetBack: 24, strength: 48, title: "TRACK BOOST" });
      this._addGap({
        length: 28,
        grade: -0.25,
        kind: "bridge",
        label: "BROKEN SKYBRIDGE",
        title: "断桥",
        english: "BROKEN SKYBRIDGE"
      });
      this._section({ length: 150, curvature: 0, grade: -0.04, blend: 26, mark: "bridgeLanding", zone: "BRIDGE RUN" });
      this._section({ length: 58, curvature: 1 / 55, grade: 0.03, blend: 22, zone: "CLOUDLINE" });
      this._section({ length: 30, curvature: 0, grade: 0.05, blend: 18, zone: "CLOUDLINE" });
      this._section({ length: 38, curvature: -1 / 40, grade: 0.06, blend: 22, zone: "CLOUDLINE" });
      this._section({ length: 82, curvature: 0, grade: 0.075, blend: 24, zone: "CLOUDLINE" });
      this._section({ length: 58, curvature: 0, grade: 0, blend: 24, mark: "loopApproach", zone: "VERTIGO LOOP" });
      this._addLoop({ radius: 20.5, shift: 27.5 });
      this._section({ length: 46, curvature: 0, grade: -0.022, blend: 18, mark: "postLoop", zone: "LOOP EXIT" });
      this._section({ length: 31, curvature: 1 / 60, grade: -0.018, blend: 20, zone: "LOOP EXIT" });
      this._section({ length: 32, curvature: 0, grade: -4e-3, blend: 18, mark: "preKicker", zone: "AERO KICKER" });
      this._section({ length: 55, curvature: 0, grade: 0.205, blend: 25, mark: "kickerRamp", zone: "AERO KICKER" });
      this._addBoostPad({ mark: "kickerRamp", offsetBack: 24, strength: 48, title: "JUMP BOOST" });
      this._addGap({
        length: 34,
        grade: -0.285,
        kind: "jump",
        label: "AERO KICKER",
        title: "空中跳台",
        english: "AERO KICKER"
      });
      this._section({ length: 182, curvature: 0, grade: -0.075, blend: 30, mark: "jumpLanding", zone: "SKYFALL" });
      this._section({ length: 39, curvature: -1 / 45, grade: -0.055, blend: 22, zone: "SKYFALL" });
      this._section({ length: 43, curvature: 1 / 38, grade: -0.05, blend: 22, zone: "SKYFALL" });
      this._section({ length: 54, curvature: 0, grade: -0.03, blend: 20, mark: "chicaneEntry", zone: "FINAL DASH" });
      this._section({ length: 17, curvature: -1 / 28, grade: -6e-3, blend: 14, zone: "FINAL DASH" });
      this._section({ length: 17, curvature: 1 / 28, grade: 0, blend: 13, zone: "FINAL DASH" });
      this._section({ length: 145, curvature: 0, grade: -0.055, blend: 24, mark: "finishRun", zone: "FINAL DASH" });
    }
    _pushSample(overrides = {}) {
      const pitch = Math.atan(this._grade);
      const cp = Math.cos(pitch);
      const tangent = new THREE.Vector3(
        Math.sin(this._yaw) * cp,
        Math.sin(pitch),
        Math.cos(this._yaw) * cp
      ).normalize();
      const baseUp = UP.clone().addScaledVector(tangent, -tangent.dot(UP)).normalize();
      const right0 = new THREE.Vector3().crossVectors(baseUp, tangent).normalize();
      const bank = clamp(Math.atan(this._curvature * 6.3), -0.245, 0.245);
      const up = baseUp.clone().multiplyScalar(Math.cos(bank)).addScaledVector(right0, Math.sin(bank)).normalize();
      const right = new THREE.Vector3().crossVectors(up, tangent).normalize();
      const frame = {
        s: this._s,
        pos: this._pos.clone(),
        tangent,
        up,
        right,
        curvature: this._curvature,
        bank,
        grade: this._grade,
        solid: this._solid,
        kind: this._kind,
        zone: this._zone,
        ...overrides
      };
      this.samples.push(frame);
      return frame;
    }
    _section({ length, curvature, grade, blend = 20, mark = null, zone = null, label = null }) {
      const startS = this._s;
      const startCurve = this._curvature;
      const startGrade = this._grade;
      const startSolid = this._solid;
      this._solid = true;
      this._kind = "road";
      if (zone) this._zone = zone;
      const steps = Math.max(1, Math.ceil(length / this.sampleStep));
      const ds = length / steps;
      for (let i = 0; i < steps; i++) {
        const local = (i + 1) * ds;
        const t = blend > 0 ? smoothstep01(local / blend) : 1;
        this._curvature = lerp(startCurve, curvature, t);
        this._grade = lerp(startGrade, grade, t);
        this._integrate(ds);
        this._pushSample();
      }
      if (mark) {
        this.marks[mark] = { startS, endS: this._s, label };
      }
      if (!startSolid) {
      }
    }
    _integrate(ds) {
      const pitch = Math.atan(this._grade);
      const cosPitch = Math.cos(pitch);
      const midYaw = this._yaw + this._curvature * cosPitch * ds * 0.5;
      this._pos.x += Math.sin(midYaw) * cosPitch * ds;
      this._pos.z += Math.cos(midYaw) * cosPitch * ds;
      this._pos.y += Math.sin(pitch) * ds;
      this._yaw += this._curvature * cosPitch * ds;
      this._s += ds;
    }
    _addGap({ length, grade, kind, label, title, english }) {
      const startS = this._s;
      this._solid = false;
      this._kind = kind;
      const startGrade = this._grade;
      const startCurve = this._curvature;
      const steps = Math.max(1, Math.ceil(length / this.sampleStep));
      const ds = length / steps;
      for (let i = 0; i < steps; i++) {
        const t = smoothstep01((i + 1) / Math.min(18, steps));
        this._curvature = lerp(startCurve, 0, t);
        this._grade = lerp(startGrade, grade, t * 0.7);
        this._integrate(ds);
        this._pushSample({ gapKind: kind });
      }
      const feature = {
        type: "gap",
        kind,
        startS,
        endS: this._s,
        label,
        title,
        english
      };
      this.features.push(feature);
      this.gaps.push(feature);
      this._solid = true;
      this._kind = "road";
      return feature;
    }
    _addBoostPad({ mark, offsetBack, strength, title }) {
      const anchor = this.marks[mark];
      if (!anchor) return;
      const s = Math.max(2, anchor.endS - offsetBack);
      const pad = {
        type: "boost",
        s,
        strength,
        title,
        mark,
        active: 0
      };
      this.boostPads.push(pad);
      this.features.push(pad);
      this.marks[`${mark}Pads`] = { startS: s, endS: s };
    }
    _addLoop({ radius, shift }) {
      const entryS = this._s;
      this._grade = 0;
      this._curvature = 0;
      const entry = this._pos.clone();
      const forward = new THREE.Vector3(Math.sin(this._yaw), 0, Math.cos(this._yaw));
      const right = new THREE.Vector3(Math.cos(this._yaw), 0, -Math.sin(this._yaw));
      const steps = 224;
      let prev = entry.clone();
      const feature = {
        type: "loop",
        startS: entryS,
        endS: 0,
        radius,
        shift,
        label: "VERTIGO LOOP"
      };
      for (let i = 1; i <= steps; i++) {
        const t = i / steps * Math.PI * 2;
        const travel = i / steps;
        const turn = smoothstep01(travel);
        const point = entry.clone().addScaledVector(forward, radius * Math.sin(t)).addScaledVector(UP, radius * (1 - Math.cos(t))).addScaledVector(right, shift * turn);
        const dSide = shift * 6 * travel * (1 - travel) / (Math.PI * 2);
        const tangent = forward.clone().multiplyScalar(radius * Math.cos(t)).addScaledVector(UP, radius * Math.sin(t)).addScaledVector(right, dSide).normalize();
        const loopUp = UP.clone().multiplyScalar(Math.cos(t)).addScaledVector(forward, -Math.sin(t)).normalize();
        loopUp.addScaledVector(tangent, -loopUp.dot(tangent)).normalize();
        const loopRight = new THREE.Vector3().crossVectors(loopUp, tangent).normalize();
        this._s += point.distanceTo(prev);
        this.samples.push({
          s: this._s,
          pos: point,
          tangent,
          up: loopUp,
          right: loopRight,
          curvature: 0,
          bank: 0,
          grade: 0,
          solid: true,
          kind: "loop",
          zone: "VERTIGO LOOP",
          inLoop: true,
          loopT: t
        });
        prev = point;
      }
      this._pos.copy(prev);
      this._yaw = Math.atan2(forward.x, forward.z);
      this._grade = 0;
      this._curvature = 0;
      this._kind = "road";
      this._solid = true;
      feature.endS = this._s;
      this.loop = feature;
      this.features.push(feature);
    }
    setStartLights(mode = "off") {
      if (!this.startLights) return;
      const color = mode === "go" ? new THREE.Color(8257476).multiplyScalar(2.1) : mode === "countdown" ? new THREE.Color(16726827).multiplyScalar(1.9) : new THREE.Color(2426887);
      for (const material of this.startLights) {
        material.color.copy(color);
      }
    }
    _finalizeTrack() {
      this.totalLength = this._s;
      this.finishS = this.totalLength - 26;
      this.finishGateS = this.finishS;
      this._setCheckpoints();
      this._setZones();
      this._setBounds();
      this._makeFrames();
    }
    _setZones() {
      this.zones = [
        {
          title: "连续弯道",
          english: "THE S-BENDS",
          startS: this.marks.preHairpin?.startS - 135 || 120,
          endS: this.marks.preHairpin?.endS || 250
        },
        {
          title: "断桥",
          english: "BROKEN SKYBRIDGE",
          startS: this.marks.preBridge?.startS || 300,
          endS: this.gaps[0]?.endS + 12 || 470
        },
        {
          title: "垂直回环",
          english: "VERTIGO LOOP",
          startS: (this.loop?.startS || 800) - 50,
          endS: (this.loop?.endS || 900) + 12
        },
        {
          title: "空中跳台",
          english: "AERO KICKER",
          startS: this.marks.preKicker?.startS || 1100,
          endS: this.gaps[1]?.endS + 16 || 1220
        },
        {
          title: "终局冲刺",
          english: "FINAL DASH",
          startS: this.marks.chicaneEntry?.startS || 1450,
          endS: this.finishS
        }
      ];
    }
    _setCheckpoints() {
      const bridge = this.gaps[0];
      const jump = this.gaps[1];
      const candidates = [
        { s: (this.marks.preHairpin?.startS || 250) + 14, label: "THE S-BENDS", title: "S 弯出口" },
        { s: (this.marks.bridgeLanding?.endS || bridge?.endS + 150) - 22, label: "SKYBRIDGE", title: "断桥之后" },
        { s: (this.marks.loopApproach?.endS || this.loop?.startS || 850) - 15, label: "LOOP APPROACH", title: "回环之前" },
        { s: (this.marks.postLoop?.endS || this.loop?.endS + 46) - 5, label: "LOOP EXIT", title: "回环出口" },
        { s: (this.marks.jumpLanding?.endS || jump?.endS + 180) - 20, label: "SKYFALL", title: "跳台落地" },
        { s: (this.marks.chicaneEntry?.startS || this.finishS - 180) + 32, label: "FINAL DASH", title: "终局冲刺" }
      ];
      this.checkpoints = candidates.map((candidate, index) => {
        const s = clamp(candidate.s, 20, this.finishS - 20);
        const frame = this.getFrame(s);
        return {
          index,
          number: String(index + 1).padStart(2, "0"),
          s,
          label: candidate.label,
          title: candidate.title,
          frame,
          passed: false,
          time: null,
          group: null,
          materials: null
        };
      });
    }
    _setBounds() {
      const box = new THREE.Box3();
      for (const sample of this.samples) box.expandByPoint(sample.pos);
      this.bounds = box;
      this.routeCenter.copy(box.getCenter(new THREE.Vector3()));
      let sumX = 0;
      let sumZ = 0;
      for (const sample of this.samples) {
        sumX += sample.pos.x;
        sumZ += sample.pos.z;
      }
      this.routeCenter.x = sumX / this.samples.length;
      this.routeCenter.z = sumZ / this.samples.length;
      this.minY = box.min.y;
      this.maxY = box.max.y;
    }
    _makeFrames() {
      this._frameCursor = 0;
    }
    // ---------------------------------------------------------------------------
    // Queries
    // ---------------------------------------------------------------------------
    getFrame(s, target = null) {
      const clamped = clamp(s, 0, this.totalLength);
      let lo = 0;
      let hi = this.samples.length - 1;
      while (lo < hi - 1) {
        const mid = lo + hi >> 1;
        if (this.samples[mid].s <= clamped) lo = mid;
        else hi = mid;
      }
      const a = this.samples[lo];
      const b = this.samples[hi];
      const span = b.s - a.s || 1;
      const t = clamp((clamped - a.s) / span, 0, 1);
      const pos = (target?.pos || new THREE.Vector3()).copy(a.pos).lerp(b.pos, t);
      const tangent = (target?.tangent || new THREE.Vector3()).copy(a.tangent).lerp(b.tangent, t).normalize();
      const up = (target?.up || new THREE.Vector3()).copy(a.up).lerp(b.up, t).normalize();
      up.addScaledVector(tangent, -up.dot(tangent)).normalize();
      const right = (target?.right || new THREE.Vector3()).crossVectors(up, tangent).normalize();
      return {
        s: clamped,
        pos,
        tangent,
        up,
        right,
        curvature: lerp(a.curvature, b.curvature, t),
        grade: lerp(a.grade, b.grade, t),
        bank: lerp(a.bank, b.bank, t),
        solid: t > 0.5 ? b.solid : a.solid,
        kind: t > 0.5 ? b.kind : a.kind,
        zone: t > 0.5 ? b.zone : a.zone,
        inLoop: a.inLoop || b.inLoop,
        loopT: a.loopT != null && b.loopT != null ? lerp(a.loopT, b.loopT, t) : null
      };
    }
    isSolid(s) {
      const frame = this.getFrame(s);
      return frame.solid;
    }
    isInGap(s) {
      return !this.isSolid(s) && s > 0.5;
    }
    sampleCount() {
      return this.samples.length;
    }
    getZoneTitle(s) {
      const zone = this.zones.find((z) => s >= z.startS && s <= z.endS);
      return zone?.english || "SKY CIRCUIT";
    }
    // ---------------------------------------------------------------------------
    // Scene construction
    // ---------------------------------------------------------------------------
    build(scene, renderer) {
      this.renderer = renderer;
      this.materials = this._createMaterials(renderer);
      this.group.clear();
      this._buildDecks();
      this._buildRoadDetails();
      this._buildRails();
      this._buildGates();
      this._buildStartAndFinish();
      this._buildGapDressing();
      this._buildBoostPads();
      this._buildSupports();
      this._buildLoopDressing();
      this._buildRoadSigns();
      scene.add(this.group);
      return this.group;
    }
    _createMaterials(renderer) {
      const asphalt = makeAsphaltTexture(renderer);
      const top = new THREE.MeshStandardMaterial({
        color: 16777215,
        map: asphalt,
        roughness: 0.78,
        metalness: 0.2,
        side: THREE.FrontSide,
        envMapIntensity: 0.42
      });
      const side = new THREE.MeshStandardMaterial({
        color: 1514275,
        roughness: 0.58,
        metalness: 0.5,
        side: THREE.DoubleSide,
        envMapIntensity: 0.55
      });
      const underside = new THREE.MeshStandardMaterial({
        color: 1119259,
        roughness: 0.7,
        metalness: 0.35,
        side: THREE.DoubleSide
      });
      const rail = new THREE.MeshStandardMaterial({
        color: COLORS.rail,
        roughness: 0.32,
        metalness: 0.8,
        side: THREE.DoubleSide,
        envMapIntensity: 1.05
      });
      const ivory = new THREE.MeshStandardMaterial({
        color: 15590352,
        roughness: 0.62,
        metalness: 0.08,
        emissive: 3877405,
        emissiveIntensity: 0.1,
        side: THREE.DoubleSide
      });
      const checkpointGlow = glowMaterial(COLORS.cyan, 1.8);
      const amberGlow = glowMaterial(COLORS.amber, 1.7);
      const dark = new THREE.MeshStandardMaterial({
        color: 1776674,
        roughness: 0.6,
        metalness: 0.25,
        side: THREE.DoubleSide
      });
      const signFrame = new THREE.MeshStandardMaterial({ color: 1053723, roughness: 0.5, metalness: 0.6 });
      return {
        asphalt,
        top,
        side,
        underside,
        rail,
        ivory,
        checkpointGlow,
        amberGlow,
        dark,
        signFrame
      };
    }
    _solidIntervals() {
      const intervals = [];
      let start = null;
      for (let i = 0; i < this.samples.length; i++) {
        const solid = this.samples[i].solid;
        if (solid && start == null) start = i;
        if (!solid && start != null) {
          intervals.push([start, i - 1]);
          start = null;
        }
      }
      if (start != null) intervals.push([start, this.samples.length - 1]);
      return intervals;
    }
    _buildDecks() {
      for (const [i0, i1] of this._solidIntervals()) {
        if (i1 - i0 < 2) continue;
        const top = this._buildTopGeometry(i0, i1);
        const side = this._buildSideGeometry(i0, i1);
        const topMesh = new THREE.Mesh(top, this.materials.top);
        topMesh.receiveShadow = true;
        topMesh.castShadow = false;
        topMesh.name = "asphalt";
        const sideMesh = new THREE.Mesh(side, this.materials.side);
        sideMesh.receiveShadow = true;
        sideMesh.castShadow = false;
        sideMesh.name = "deck-structure";
        this.group.add(topMesh, sideMesh);
        const under = new THREE.Mesh(this._buildUndersideGeometry(i0, i1), this.materials.underside);
        under.receiveShadow = true;
        this.group.add(under);
      }
    }
    _buildTopGeometry(i0, i1) {
      const positions = [];
      const uvs = [];
      const indices = [];
      for (let i = i0; i <= i1; i++) {
        const s = this.samples[i];
        const left = s.pos.clone().addScaledVector(s.right, -this.halfWidth).addScaledVector(s.up, 0.04);
        const right = s.pos.clone().addScaledVector(s.right, this.halfWidth).addScaledVector(s.up, 0.04);
        positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
        uvs.push(0, s.s * 0.055, 1, s.s * 0.055);
      }
      for (let i = 0; i < i1 - i0; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      return geometry;
    }
    _buildSideGeometry(i0, i1) {
      const positions = [];
      const indices = [];
      const addSide = (side) => {
        const base = positions.length / 3;
        for (let i = i0; i <= i1; i++) {
          const s = this.samples[i];
          const edge = s.pos.clone().addScaledVector(s.right, side * this.halfWidth);
          const top = edge.clone().addScaledVector(s.up, 0.04);
          const bottom = edge.clone().addScaledVector(s.up, -DECK_THICKNESS);
          positions.push(top.x, top.y, top.z, bottom.x, bottom.y, bottom.z);
        }
        for (let i = 0; i < i1 - i0; i++) {
          const a = base + i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          if (side > 0) indices.push(a, b, c, c, b, d);
          else indices.push(a, c, b, b, c, d);
        }
      };
      addSide(-1);
      addSide(1);
      for (const i of [i0, i1]) {
        const s = this.samples[i];
        const base = positions.length / 3;
        for (const side of [-1, 1]) {
          const edge = s.pos.clone().addScaledVector(s.right, side * this.halfWidth);
          positions.push(
            edge.x + s.up.x * 0.04,
            edge.y + s.up.y * 0.04,
            edge.z + s.up.z * 0.04,
            edge.x - s.up.x * DECK_THICKNESS,
            edge.y - s.up.y * DECK_THICKNESS,
            edge.z - s.up.z * DECK_THICKNESS
          );
        }
        positions.push(
          s.pos.x + s.up.x * 0.04,
          s.pos.y + s.up.y * 0.04,
          s.pos.z + s.up.z * 0.04,
          s.pos.x - s.up.x * DECK_THICKNESS,
          s.pos.y - s.up.y * DECK_THICKNESS,
          s.pos.z - s.up.z * DECK_THICKNESS
        );
        const lTop = base;
        const lBottom = base + 1;
        const rTop = base + 2;
        const rBottom = base + 3;
        const cTop = base + 4;
        const cBottom = base + 5;
        indices.push(lTop, cTop, lBottom, lBottom, cTop, cBottom);
        indices.push(cTop, rTop, rBottom, cTop, rBottom, cBottom);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }
    _buildUndersideGeometry(i0, i1) {
      const positions = [];
      const indices = [];
      for (let i = i0; i <= i1; i++) {
        const s = this.samples[i];
        const left = s.pos.clone().addScaledVector(s.right, -this.halfWidth).addScaledVector(s.up, -DECK_THICKNESS);
        const right = s.pos.clone().addScaledVector(s.right, this.halfWidth).addScaledVector(s.up, -DECK_THICKNESS);
        positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
      }
      for (let i = 0; i < i1 - i0; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, c, b, d);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }
    _buildRoadDetails() {
      const edgePositions = [];
      const edgeIndices = [];
      const glowPositions = [];
      const glowIndices = [];
      const addStrip = (positions, indices, i0, i1, offset, width, height, step = 1) => {
        for (let i = i0; i <= i1; i += step) {
          const s = this.samples[i];
          const a = s.pos.clone().addScaledVector(s.right, offset - width * 0.5).addScaledVector(s.up, height);
          const b = s.pos.clone().addScaledVector(s.right, offset + width * 0.5).addScaledVector(s.up, height);
          positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
        const count = positions.length / 3 - ((i1 - i0) / step + 1) * 2;
        for (let row = 0; row < (i1 - i0) / step; row++) {
          const base = count + row * 2;
          indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      };
      for (const [i0, i1] of this._solidIntervals()) {
        addStrip(edgePositions, edgeIndices, i0, i1, -this.halfWidth + 0.46, 0.15, 0.065);
        addStrip(edgePositions, edgeIndices, i0, i1, this.halfWidth - 0.46, 0.15, 0.065);
        addStrip(glowPositions, glowIndices, i0, i1, -this.halfWidth + 0.15, 0.055, 0.075);
        addStrip(glowPositions, glowIndices, i0, i1, this.halfWidth - 0.15, 0.055, 0.075);
      }
      const edge = new THREE.Mesh(
        this._indexedGeometry(edgePositions, edgeIndices),
        new THREE.MeshBasicMaterial({ color: 14011321, transparent: true, opacity: 0.72, toneMapped: false })
      );
      edge.renderOrder = 2;
      const glow = new THREE.Mesh(
        this._indexedGeometry(glowPositions, glowIndices),
        glowMaterial(COLORS.amber, 1.7, 0.85)
      );
      glow.renderOrder = 2;
      this.group.add(edge, glow);
      this._addRoadChevrons();
    }
    _indexedGeometry(positions, indices) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      if (indices.length) geometry.setIndex(indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      return geometry;
    }
    _addRoadChevrons() {
      const positions = [];
      const indices = [];
      const sites = [];
      const approachMarks = [
        this.marks.preBridge?.startS,
        this.marks.loopApproach?.startS,
        this.marks.preKicker?.startS,
        this.marks.chicaneEntry?.startS
      ].filter((v) => v != null);
      for (const s of approachMarks) {
        for (let k = 0; k < 2; k++) sites.push({ s: s + 13 + k * 15, single: false });
      }
      if (this.loop) {
        for (let at = this.loop.startS + 12; at < this.loop.endS - 8; at += 30) {
          sites.push({ s: at, single: true });
        }
      }
      const material = glowMaterial(16752219, 1.05, 0.46);
      material.depthWrite = false;
      const drawChevron = (frame, edgeOffset, forwardShift = 0) => {
        const p = frame.pos.clone().addScaledVector(frame.up, 0.085);
        const fwd = frame.tangent;
        const right = frame.right;
        const a = p.clone().addScaledVector(fwd, 2.5 + forwardShift).addScaledVector(right, edgeOffset - 1);
        const b = p.clone().addScaledVector(fwd, 0.3 + forwardShift).addScaledVector(right, edgeOffset);
        const c = p.clone().addScaledVector(fwd, 2.5 + forwardShift).addScaledVector(right, edgeOffset + 1);
        const d = p.clone().addScaledVector(fwd, 1.95 + forwardShift).addScaledVector(right, edgeOffset + 0.95);
        const e = p.clone().addScaledVector(fwd, 1.05 + forwardShift).addScaledVector(right, edgeOffset);
        const f = p.clone().addScaledVector(fwd, 1.95 + forwardShift).addScaledVector(right, edgeOffset - 0.95);
        const base = positions.length / 3;
        positions.push(...[a, b, c, d, e, f].flatMap((v) => [v.x, v.y, v.z]));
        indices.push(base, base + 1, base + 2, base + 3, base + 4, base + 5);
      };
      for (const site of sites) {
        const frame = this.getFrame(site.s);
        if (!frame.solid) continue;
        if (site.single) {
          drawChevron(frame, 0);
        } else {
          drawChevron(frame, -1.9);
          drawChevron(frame, 1.9);
        }
      }
      if (!positions.length) return;
      const mesh = new THREE.Mesh(this._indexedGeometryUnchecked(positions, indices), material);
      mesh.renderOrder = 3;
      this.group.add(mesh);
    }
    _indexedGeometryUnchecked(positions, indices) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }
    _buildRails() {
      const railPositions = [];
      const railIndices = [];
      const glowPositions = [];
      const glowIndices = [];
      const postGeometries = [];
      for (const [i0, i1] of this._solidIntervals()) {
        for (const side of [-1, 1]) {
          const base = railPositions.length / 3;
          for (let i = i0; i <= i1; i++) {
            const sample = this.samples[i];
            const offset = side * RAIL_OFFSET;
            const bottom = sample.pos.clone().addScaledVector(sample.right, offset).addScaledVector(sample.up, 0.34);
            const mid = sample.pos.clone().addScaledVector(sample.right, offset).addScaledVector(sample.up, 0.52);
            const top = sample.pos.clone().addScaledVector(sample.right, offset).addScaledVector(sample.up, 0.96);
            const top2 = sample.pos.clone().addScaledVector(sample.right, offset).addScaledVector(sample.up, 1.04);
            railPositions.push(
              bottom.x,
              bottom.y,
              bottom.z,
              mid.x,
              mid.y,
              mid.z,
              top.x,
              top.y,
              top.z,
              top2.x,
              top2.y,
              top2.z
            );
          }
          const rows = i1 - i0 + 1;
          for (let row = 0; row < rows - 1; row++) {
            const a = base + row * 4;
            const next = a + 4;
            railIndices.push(a, next, a + 1, a + 1, next, next + 1);
            railIndices.push(a + 2, next + 2, a + 3, a + 3, next + 2, next + 3);
          }
          const glowBase = glowPositions.length / 3;
          for (let i = i0; i <= i1; i++) {
            const sample = this.samples[i];
            const offset = side * RAIL_OFFSET;
            const a = sample.pos.clone().addScaledVector(sample.right, offset - 0.055).addScaledVector(sample.up, 1.055);
            const b = sample.pos.clone().addScaledVector(sample.right, offset + 0.055).addScaledVector(sample.up, 1.055);
            glowPositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
          }
          for (let row = 0; row < rows - 1; row++) {
            const a = glowBase + row * 2;
            glowIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
          }
          const stride = Math.max(2, Math.round(5 / this.sampleStep));
          for (let i = i0; i <= i1; i += stride) {
            const sample = this.samples[i];
            const offset = side * (RAIL_OFFSET + 0.12);
            const pos = sample.pos.clone().addScaledVector(sample.right, offset).addScaledVector(sample.up, 0.54);
            const forward = sample.tangent;
            const right = sample.right;
            const up = sample.up;
            postGeometries.push(makeBoxGeometry(0.13, 1.06, 0.16, pos, { forward, right, up }));
          }
        }
      }
      if (railPositions.length) {
        const railMesh = new THREE.Mesh(this._indexedGeometryUnchecked(railPositions, railIndices), this.materials.rail);
        railMesh.castShadow = false;
        railMesh.receiveShadow = true;
        this.group.add(railMesh);
        const glowMesh = new THREE.Mesh(this._indexedGeometryUnchecked(glowPositions, glowIndices), glowMaterial(COLORS.amber, 1.8, 0.9));
        glowMesh.renderOrder = 2;
        this.group.add(glowMesh);
      }
      if (postGeometries.length) {
        const posts = mergeGeometries(postGeometries, false);
        postGeometries.forEach((geometry) => geometry.dispose());
        const mesh = new THREE.Mesh(posts, this.materials.dark);
        mesh.castShadow = false;
        this.group.add(mesh);
      }
    }
    _buildGates() {
      for (const checkpoint of this.checkpoints) {
        const gate = this._makeCheckpointGate(checkpoint);
        checkpoint.group = gate;
        checkpoint.materials = gate.userData.materials;
        this.group.add(gate);
      }
      this._updateGateStates(0);
      this._addCheckpointRoadBands();
    }
    _gateBasis(frame) {
      const group = new THREE.Group();
      group.position.copy(frame.pos);
      group.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(frame.right, frame.up, frame.tangent)
      );
      return group;
    }
    _makeCheckpointGate(checkpoint) {
      const frame = checkpoint.frame;
      const group = this._gateBasis(frame);
      group.userData.checkpoint = checkpoint;
      const materials = {
        pylon: new THREE.MeshStandardMaterial({
          color: 1514534,
          roughness: 0.36,
          metalness: 0.76,
          emissive: new THREE.Color(COLORS.cyan),
          emissiveIntensity: 0.08
        }),
        glow: glowMaterial(COLORS.cyan, 1.55, 0.92),
        sign: new THREE.MeshBasicMaterial({
          map: makeTextTexture(`CP ${checkpoint.number}`, checkpoint.label, "#78f5df"),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false
        }),
        band: glowMaterial(COLORS.cyan, 1.4, 0.45)
      };
      group.userData.materials = materials;
      const half = this.halfWidth + 1.15;
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.58, 6.7, 1.15), materials.pylon);
        pylon.position.set(side * half, 3.38, 0);
        pylon.castShadow = true;
        pylon.receiveShadow = true;
        group.add(pylon);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.28, 1.75), materials.pylon);
        foot.position.set(side * half, 0.18, 0);
        group.add(foot);
        const inner = new THREE.Mesh(new THREE.BoxGeometry(0.055, 4.2, 0.09), materials.glow);
        inner.position.set(side * (half - 0.31), 3.6, -0.59);
        group.add(inner);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.15, 1.35), materials.glow);
        cap.position.set(side * half, 5.9, 0);
        group.add(cap);
        for (let i = 0; i < 3; i++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.12), materials.pylon);
          fin.position.set(side * (half + 0.44), 4.5, -0.65);
          fin.rotation.z = side * (0.22 + i * 0.08);
          group.add(fin);
        }
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.58, 0.58, 0.92), materials.pylon);
      beam.position.set(0, 6.43, 0);
      beam.castShadow = true;
      group.add(beam);
      const beamGlow = new THREE.Mesh(new THREE.BoxGeometry(half * 2 - 0.6, 0.075, 1), materials.glow);
      beamGlow.position.set(0, 6.08, 0);
      group.add(beamGlow);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 1.6), materials.sign);
      sign.position.set(0, 5, 0.51);
      sign.rotation.y = Math.PI;
      group.add(sign);
      const groundBand = new THREE.Mesh(new THREE.PlaneGeometry(this.width + 2.1, 0.82), materials.band);
      groundBand.rotation.x = -Math.PI / 2;
      groundBand.position.y = 0.098;
      group.add(groundBand);
      mergeGroupMeshes(group);
      return group;
    }
    _addCheckpointRoadBands() {
      const positions = [];
      const indices = [];
      const colors = [];
      for (const checkpoint of this.checkpoints) {
        const frame = checkpoint.frame;
        const baseIndex = positions.length / 3;
        const p = frame.pos.clone().addScaledVector(frame.up, 0.09);
        const rows = [-0.65, 0.65];
        for (const row of rows) {
          for (const side of [-1, 1]) {
            const v = p.clone().addScaledVector(frame.tangent, row).addScaledVector(frame.right, side * ROAD_HALF);
            positions.push(v.x, v.y, v.z);
          }
        }
        indices.push(baseIndex, baseIndex + 2, baseIndex + 1, baseIndex + 1, baseIndex + 2, baseIndex + 3);
        const c = new THREE.Color(COLORS.cyan).multiplyScalar(1.4);
        for (let i = 0; i < 4; i++) colors.push(c.r, c.g, c.b);
      }
      const material = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 3;
      this.group.add(mesh);
    }
    _buildStartAndFinish() {
      const startFrame = this.getFrame(this.startGateS);
      const startGate = this._makeStartFinishGate(startFrame, "START", false);
      this.group.add(startGate);
      this.startGate = startGate;
      const finishFrame = this.getFrame(this.finishS);
      const finishGate = this._makeStartFinishGate(finishFrame, "FINISH", true);
      this.group.add(finishGate);
      this.finishGate = finishGate;
      this._addStartGrid();
      this._addFinishPlaza();
    }
    _makeStartFinishGate(frame, label, finish) {
      const group = this._gateBasis(frame);
      const accent = finish ? COLORS.orange : COLORS.amber;
      const material = new THREE.MeshStandardMaterial({
        color: 1185568,
        roughness: 0.4,
        metalness: 0.7,
        emissive: new THREE.Color(accent),
        emissiveIntensity: 0.08
      });
      const glow = glowMaterial(accent, finish ? 2 : 1.6, 0.92);
      const half = this.halfWidth + 1.55;
      for (const side of [-1, 1]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.64, 8, 1.18), material);
        tower.position.set(side * half, 4, 0);
        tower.castShadow = true;
        group.add(tower);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.075, 6.8, 1.24), glow);
        fin.position.set(side * (half - 0.33), 4.4, 0);
        group.add(fin);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.32, 2.05), material);
        foot.position.set(side * half, 0.16, 0);
        group.add(foot);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.64, 0.55, 0.82), material);
      beam.position.set(0, 7.75, 0);
      beam.castShadow = true;
      group.add(beam);
      const beamGlow = new THREE.Mesh(new THREE.BoxGeometry(half * 2 - 0.5, 0.06, 0.88), glow);
      beamGlow.position.set(0, 7.42, 0);
      group.add(beamGlow);
      const texture = finish ? makeFinishTexture() : makeTextTexture("APEX", "SKY CIRCUIT  /  01", "#78f5df");
      const signMaterial = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        toneMapped: false,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.75), signMaterial);
      sign.position.set(0, 6.4, 0.46);
      sign.rotation.y = Math.PI;
      group.add(sign);
      if (!finish) {
        this.startLights = [];
        for (let i = -2; i <= 2; i++) {
          const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.16), this.materials.dark);
          housing.position.set(i * 0.46, 7.24, -0.42);
          group.add(housing);
          const lampMaterial = new THREE.MeshBasicMaterial({
            color: new THREE.Color(4000520),
            toneMapped: false
          });
          const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), lampMaterial);
          lamp.position.set(i * 0.46, 7.24, -0.505);
          lamp.rotation.y = Math.PI;
          group.add(lamp);
          this.startLights.push(lampMaterial);
        }
      }
      if (finish) {
        const checker = makeCheckerTexture();
        const flagMat = new THREE.MeshBasicMaterial({ map: checker, toneMapped: false, side: THREE.DoubleSide });
        for (const side of [-1, 1]) {
          const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6), flagMat);
          flag.position.set(side * (half - 1.15), 8.4, 0);
          group.add(flag);
        }
      }
      group.userData.accent = accent;
      mergeGroupMeshes(group);
      return group;
    }
    _addStartGrid() {
      const frame = this.getFrame(this.startLineS);
      const group = new THREE.Group();
      group.position.copy(frame.pos);
      group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.right, frame.up, frame.tangent));
      const checkerTexture = makeCheckerTexture();
      checkerTexture.repeat.set(8, 2);
      const startLine = new THREE.Mesh(
        new THREE.PlaneGeometry(this.width, 1.4),
        new THREE.MeshBasicMaterial({ map: checkerTexture, transparent: true, toneMapped: false, opacity: 0.9 })
      );
      startLine.rotation.x = -Math.PI / 2;
      startLine.position.y = 0.095;
      group.add(startLine);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(this.width * 0.92, 0.12),
        glowMaterial(COLORS.cyan, 1.2, 0.8)
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(0, 0.1, 1);
      group.add(glow);
      this.group.add(group);
      for (const side of [-1, 1]) {
        const base = this.getFrame(this.startLineS + 4);
        const g = this._gateBasis(base);
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.7, 0.11), this.materials.dark);
        pole.position.set(side * (this.halfWidth + 2.25), 2.35, 0);
        g.add(pole);
        const flagTexture = makeTextTexture("APEX", "ULTRA CIRCUIT", "#ff9d68");
        const flag = new THREE.Mesh(
          new THREE.PlaneGeometry(1.8, 0.9),
          new THREE.MeshBasicMaterial({ map: flagTexture, transparent: true, side: THREE.DoubleSide, toneMapped: false })
        );
        flag.position.set(side * (this.halfWidth + 1.45), 4.15, 0);
        flag.rotation.y = side * 0.3;
        g.add(flag);
        this.group.add(g);
      }
    }
    _addFinishPlaza() {
      const frame = this.getFrame(this.finishS + 4);
      const group = this._gateBasis(frame);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(this.width + 12, 0.8, 20),
        new THREE.MeshStandardMaterial({ color: 1777705, roughness: 0.52, metalness: 0.45 })
      );
      pad.position.y = -0.48;
      group.add(pad);
      const lineMat = glowMaterial(COLORS.orange, 1.8, 0.95);
      for (const x of [-1, 1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 20), lineMat);
        strip.position.set(x * (this.width / 2 + 5.6), 0.06, 0);
        group.add(strip);
      }
      this.group.add(group);
    }
    _buildGapDressing() {
      for (const gap of this.gaps) {
        this._decorateGapStart(gap);
        this._decorateGapEnd(gap);
        this._addFlightRings(gap);
      }
    }
    _decorateGapStart(gap) {
      const frame = this.getFrame(gap.startS);
      const group = this._gateBasis(frame);
      const rng = mulberry32(Math.floor(gap.startS * 911 + 12));
      const lipMaterial = new THREE.MeshStandardMaterial({
        color: 2961464,
        roughness: 0.8,
        metalness: 0.2,
        side: THREE.DoubleSide
      });
      const hazard = new THREE.MeshBasicMaterial({
        color: COLORS.orange,
        toneMapped: false,
        side: THREE.DoubleSide
      });
      for (let i = 0; i < 7; i++) {
        const w = rand(rng, 0.35, 1.45);
        const d = rand(rng, 0.35, 2.2);
        const x = rand(rng, -this.halfWidth + 0.8, this.halfWidth - 0.8);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.13, d), lipMaterial);
        plate.position.set(x, -0.06, d * 0.4);
        plate.rotation.y = rand(rng, -0.25, 0.25);
        plate.castShadow = true;
        group.add(plate);
        if (i % 2 === 0) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.025, 0.2), hazard);
          stripe.position.set(x, 0.012, d * 0.45);
          stripe.rotation.y = plate.rotation.y;
          group.add(stripe);
        }
      }
      for (let i = 0; i < 8; i++) {
        const length = rand(rng, 0.6, 2.6);
        const bar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, length, 4),
          new THREE.MeshStandardMaterial({ color: 3481368, roughness: 0.7, metalness: 0.6 })
        );
        bar.position.set(rand(rng, -this.halfWidth, this.halfWidth), rand(rng, 0.06, 0.4), rand(rng, 0.2, 0.9));
        bar.rotation.z = rand(rng, -0.9, 0.9);
        bar.rotation.x = rand(rng, -0.9, 1.5);
        group.add(bar);
      }
      for (const side of [-1, 1]) {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.22), this.materials.dark);
        marker.position.set(side * (this.halfWidth + 0.55), 1.25, 0.3);
        marker.rotation.z = side * rand(rng, 0.04, 0.24);
        group.add(marker);
        const light = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), glowMaterial(COLORS.orange, 2.1));
        light.position.set(side * (this.halfWidth + 0.55), 2.55, 0.3);
        group.add(light);
      }
      if (gap.kind === "bridge") {
        const cableMaterial = new THREE.LineBasicMaterial({
          color: 16753770,
          transparent: true,
          opacity: 0.55,
          toneMapped: false
        });
        for (const side of [-1, 1]) {
          const tower = new THREE.Group();
          const mastMat = this.materials.rail;
          const mast = new THREE.Mesh(new THREE.BoxGeometry(0.32, 10.2, 0.42), mastMat);
          mast.position.set(side * (this.halfWidth + 2.8), 5.1, 1);
          mast.rotation.z = side * -0.08;
          tower.add(mast);
          const cross = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.26), mastMat);
          cross.position.set(side * (this.halfWidth + 2.8), 7.8, 1);
          tower.add(cross);
          const beacon = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.16),
            glowMaterial(COLORS.orange, 2)
          );
          beacon.position.set(side * (this.halfWidth + 2.8), 10.3, 1);
          tower.add(beacon);
          const cablePoints = [
            new THREE.Vector3(side * (this.halfWidth + 2.7), 7.8, 1),
            new THREE.Vector3(side * (this.halfWidth + 1), 5.8, 6),
            new THREE.Vector3(side * (this.halfWidth - 0.9), 2.6, 13.5),
            new THREE.Vector3(side * (this.halfWidth - 1.8), 0.9, 20)
          ];
          const cable = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(cablePoints),
            cableMaterial
          );
          tower.add(cable);
          group.add(tower);
        }
        for (const side of [-1, 1]) {
          for (let i = 0; i < 2; i++) {
            const beam = new THREE.Mesh(
              new THREE.BoxGeometry(0.12, 0.12, 7.5),
              this.materials.rail
            );
            beam.position.set(side * (this.halfWidth - 1.2 - i * 2.4), -1.2 - i * 0.7, 3.5);
            beam.rotation.x = -0.08;
            group.add(beam);
          }
          const brokenBeam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 2.1), this.materials.rail);
          brokenBeam.position.set(side * (this.halfWidth - 1.4), 0.12, 2);
          brokenBeam.rotation.z = side * 0.35;
          group.add(brokenBeam);
        }
        const chunkMat = new THREE.MeshStandardMaterial({
          color: 2698550,
          roughness: 0.85,
          metalness: 0.18,
          flatShading: true
        });
        for (let i = 0; i < 4; i++) {
          const chunk = new THREE.Mesh(
            new THREE.BoxGeometry(rand(rng, 1.4, 3.4), 0.35, rand(rng, 1.2, 3)),
            chunkMat
          );
          chunk.position.set(rand(rng, -4, 4), rand(rng, -5.5, -1.8), rand(rng, 5, 20));
          chunk.rotation.set(rand(rng, -1.2, 1.2), rand(rng, -0.6, 0.6), rand(rng, -1.4, 1.4));
          group.add(chunk);
        }
        const hazardSign = new THREE.Mesh(
          new THREE.PlaneGeometry(3.1, 1.35),
          new THREE.MeshBasicMaterial({
            map: makeTextTexture("断桥", "BROKEN SKYBRIDGE", "#ff9d63", "center"),
            transparent: true,
            side: THREE.DoubleSide,
            toneMapped: false
          })
        );
        hazardSign.position.set(this.halfWidth + 2.7, 3.45, -1.6);
        hazardSign.rotation.y = -0.18;
        group.add(hazardSign);
        const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.08), this.materials.rail);
        signPost.position.set(this.halfWidth + 2.7, 1.7, -1.6);
        group.add(signPost);
      }
      if (gap.kind === "jump") {
        const kicker = new THREE.Mesh(
          new THREE.BoxGeometry(this.width + 1.1, 0.22, 2.6),
          new THREE.MeshStandardMaterial({ color: 16738365, roughness: 0.45, metalness: 0.35 })
        );
        kicker.position.set(0, 0.13, 0.9);
        kicker.rotation.x = -0.12;
        group.add(kicker);
        const shine = new THREE.Mesh(new THREE.PlaneGeometry(this.width - 1.4, 1.5), glowMaterial(16756853, 1.8, 0.55));
        shine.rotation.x = -Math.PI / 2;
        shine.rotation.z = 0;
        shine.position.set(0, 0.26, 0.8);
        group.add(shine);
      }
      this.group.add(group);
    }
    _decorateGapEnd(gap) {
      const frame = this.getFrame(gap.endS);
      const group = this._gateBasis(frame);
      const rng = mulberry32(Math.floor(gap.endS * 813 + 4));
      const lipMaterial = new THREE.MeshStandardMaterial({
        color: 2829878,
        roughness: 0.82,
        metalness: 0.18,
        side: THREE.DoubleSide
      });
      for (let i = 0; i < 8; i++) {
        const w = rand(rng, 0.3, 1.7);
        const d = rand(rng, 0.4, 2.6);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), lipMaterial);
        plate.position.set(rand(rng, -this.halfWidth + 0.9, this.halfWidth - 0.9), -0.05, -d * 0.45);
        plate.rotation.y = rand(rng, -0.3, 0.3);
        plate.rotation.x = rand(rng, -0.06, 0.06);
        group.add(plate);
      }
      const landingMat = glowMaterial(COLORS.cyan, 1.5, 0.78);
      for (const side of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 5.5), landingMat);
        p.position.set(side * (this.halfWidth - 0.9), 0.13, -2.3);
        group.add(p);
      }
      this.group.add(group);
    }
    _addFlightRings(gap) {
      const frames = [];
      const count = gap.kind === "bridge" ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const s = lerp(gap.startS, gap.endS, (i + 0.55) / (count + 0.4));
        const frame = this.getFrame(s);
        const group = this._gateBasis(frame);
        group.position.addScaledVector(frame.up, 4.3 + i * 0.65);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(3.05, 0.055, 5, 32),
          glowMaterial(i % 2 === 0 ? COLORS.cyan : COLORS.orange, 1.1, 0.34)
        );
        group.add(ring);
        const innerRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.35, 0.022, 4, 24),
          glowMaterial(16509132, 1.2, 0.13)
        );
        group.add(innerRing);
        group.userData.spin = ring;
        group.userData.bob = i * 0.8;
        this.group.add(group);
        frames.push(group);
      }
      gap.rings = frames;
    }
    _buildBoostPads() {
      this.boostPads.forEach((pad, index) => {
        const frame = this.getFrame(pad.s);
        const length = 10;
        const width = this.width * 0.8;
        const group = this._gateBasis(frame);
        const uniformTime = { value: 0 };
        const material = new THREE.ShaderMaterial({
          uniforms: {
            time: uniformTime,
            tint: { value: new THREE.Color(index % 2 === 0 ? COLORS.cyan : COLORS.orange) }
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
          fragmentShader: `
          uniform float time;
          uniform vec3 tint;
          varying vec2 vUv;
          void main() {
            float lanes = fract(vUv.x * 3.0 - vUv.y * 1.0 - time * 0.55);
            float chevron = smoothstep(0.18, 0.0, abs(lanes - 0.5) - 0.14);
            float edge = smoothstep(0.11, 0.0, abs(vUv.x - 0.06)) + smoothstep(0.11, 0.0, abs(vUv.x - 0.94));
            float fade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
            float band = sin(vUv.y * 3.14159) * 0.8 + 0.2;
            float alpha = (chevron * 0.75 + edge * 0.35) * fade * band;
            if (alpha < 0.008) discard;
            gl_FragColor = vec4(tint * (1.2 + chevron * 1.8), alpha * 0.65);
          }
        `
        });
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, length, 1, 1), material);
        plane.rotation.x = -Math.PI / 2;
        plane.rotation.z = 0;
        plane.position.y = 0.085;
        plane.position.z = -length * 0.35;
        plane.renderOrder = 5;
        group.add(plane);
        pad.uniforms = uniformTime;
        pad.mesh = plane;
        pad.group = group;
        const edgeMat = glowMaterial(index % 2 === 0 ? COLORS.cyan : COLORS.orange, 1.5, 0.8);
        for (const side of [-1, 1]) {
          const edge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, length), edgeMat);
          edge.position.set(side * width * 0.5, 0.11, -length * 0.35);
          group.add(edge);
        }
        for (const side of [-1, 1]) {
          const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), edgeMat);
          beacon.position.set(side * (this.halfWidth + 0.7), 0.8, 0);
          group.add(beacon);
        }
        this.group.add(group);
      });
    }
    _buildSupports() {
      const geometries = [];
      const supportStride = Math.round(74 / this.sampleStep);
      for (let i = 2 * supportStride; i < this.samples.length - supportStride; i += supportStride) {
        const sample = this.samples[i];
        if (!sample.solid || sample.kind === "loop") continue;
        if (sample.kind === "gap") continue;
        const baseY = -58;
        const height = sample.pos.y - baseY;
        if (height < 24) continue;
        const radiusTop = 0.7 + i % 3 * 0.22;
        const radiusBottom = 2.2 + i % 4 * 0.5;
        const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 5, 1);
        geom.translate(sample.pos.x, baseY + height / 2, sample.pos.z);
        geometries.push(geom);
        if (i % (supportStride * 2) === 0) {
          const collar = new THREE.CylinderGeometry(radiusTop * 2.4, radiusTop * 2.9, 1.2, 5);
          collar.translate(sample.pos.x, sample.pos.y - 1.2, sample.pos.z);
          geometries.push(collar);
        }
      }
      if (!geometries.length) return;
      const merged = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      const mat = new THREE.MeshStandardMaterial({
        color: 2435637,
        roughness: 0.8,
        metalness: 0.35,
        flatShading: true,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(merged, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      this.group.add(mesh);
    }
    _buildLoopDressing() {
      if (!this.loop) return;
      const start = this.loop.startS;
      const end = this.loop.endS;
      const group = new THREE.Group();
      const count = 15;
      for (let i = 0; i < count; i++) {
        const s = lerp(start, end, (i + 0.5) / count);
        const frame = this.getFrame(s);
        if (!frame.solid) continue;
        const basis = { right: frame.right, up: frame.up, forward: frame.tangent };
        const ribPos = frame.pos.clone().addScaledVector(frame.up, -DECK_THICKNESS - 0.1);
        const rib = makeBoxGeometry(this.width + 1.3, 0.2, 0.35, ribPos, basis);
        const ribMesh = new THREE.Mesh(rib, new THREE.MeshStandardMaterial({
          color: 3423046,
          roughness: 0.4,
          metalness: 0.7
        }));
        ribMesh.castShadow = false;
        group.add(ribMesh);
        if (i % 5 === 0) {
          const accent = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.08, 0.52),
            glowMaterial(i % 10 === 0 ? COLORS.orange : COLORS.cyan, 1.8, 0.9)
          );
          accent.position.copy(frame.pos).addScaledVector(frame.up, -DECK_THICKNESS - 0.28);
          accent.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.right, frame.up, frame.tangent));
          group.add(accent);
        }
      }
      this.group.add(group);
      this.loopDressing = group;
      const hoopCount = 5;
      for (let i = 0; i < hoopCount; i++) {
        const t = (i + 0.5) / hoopCount;
        const frame = this.getFrame(lerp(start, end, t));
        const gate = this._gateBasis(frame);
        const mat = glowMaterial(i % 2 === 0 ? COLORS.cyan : COLORS.orange, 1.1, 0.58);
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(7.55, 0.045, 4, 40, Math.PI),
          mat
        );
        arch.rotation.z = 0;
        gate.add(arch);
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.075, 6.4, 0.075),
            i % 2 === 0 ? glowMaterial(COLORS.cyan, 1.05, 0.7) : glowMaterial(COLORS.orange, 1.05, 0.7)
          );
          post.position.set(side * 7.55, 3.2, 0);
          gate.add(post);
        }
        this.group.add(gate);
      }
    }
    _buildRoadSigns() {
      const signs = [
        { s: this.marks.preBridge?.startS + 35, a: "断桥", b: "BROKEN BRIDGE  →", accent: "#ff9b63" },
        { s: this.gaps[0]?.endS + 8, a: "前方回环", b: "LOOP  /  FULL SEND", accent: "#78f5df" },
        { s: this.marks.loopApproach?.startS + 8, a: "垂直回环", b: "VERTIGO LOOP", accent: "#ff9b63" },
        { s: this.marks.preKicker?.startS + 18, a: "空中跳台", b: "AERO KICKER  →", accent: "#78f5df" },
        { s: this.marks.finishRun?.startS + 110, a: "终点", b: "FINISH  /  250 M", accent: "#ff9b63" }
      ];
      for (const data of signs) {
        if (data.s == null) continue;
        const frame = this.getFrame(data.s);
        if (!frame.solid) continue;
        const group = this._gateBasis(frame);
        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.06, 2.4, 5),
            this.materials.rail
          );
          pole.position.set(side * (this.halfWidth + 1.15), 1.2, 0);
          group.add(pole);
          const texture = makeTextTexture(data.a, data.b, data.accent, side < 0 ? "left" : "right");
          const board = new THREE.Mesh(
            new THREE.PlaneGeometry(2.6, 1.3),
            new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, toneMapped: false })
          );
          board.position.set(side * (this.halfWidth + 1.15), 2.25, 0);
          board.rotation.y = side < 0 ? Math.PI - 0.24 : Math.PI + 0.24;
          group.add(board);
        }
        this.group.add(group);
      }
    }
    // ---------------------------------------------------------------------------
    // Runtime visuals and state
    // ---------------------------------------------------------------------------
    update(dt, elapsed, carS = 0, boostState = 0) {
      for (const pad of this.boostPads) {
        if (pad.uniforms) pad.uniforms.value = elapsed + pad.s * 0.01;
        if (pad.mesh) {
          const glow = clamp(1 - Math.abs(carS - pad.s) / 40, 0, 1);
          pad.mesh.material.opacity = 0.7 + glow * 0.3;
        }
      }
      for (const gap of this.gaps) {
        for (const [index, ringGroup] of (gap.rings || []).entries()) {
          ringGroup.rotation.z = Math.sin(elapsed * 0.45 + index) * 0.06;
          ringGroup.position.y += Math.sin(elapsed * 1.4 + index * 1.7) * 8e-4;
          const ring = ringGroup.userData.spin;
          if (ring) ring.rotation.z += dt * 0.35;
        }
      }
      this._updateGateStates(carS);
    }
    _updateGateStates(carS) {
      const next = this.checkpoints.find((cp) => !cp.passed);
      for (const cp of this.checkpoints) {
        const active = cp === next;
        const passed = cp.passed;
        if (!cp.materials) continue;
        const accent = passed ? COLORS.orange : active ? COLORS.cyan : 4942448;
        cp.materials.pylon.emissive.setHex(accent);
        cp.materials.pylon.emissiveIntensity = active ? 0.38 : passed ? 0.14 : 0.05;
        cp.materials.glow.color.setHex(accent).multiplyScalar(active ? 1.55 : 0.9);
        cp.materials.band.color.setHex(accent).multiplyScalar(active ? 1.35 : 0.6);
        cp.materials.band.opacity = active ? 0.5 : 0.14;
        if (cp.group) {
          const pulse = active ? 1 + Math.sin(performance.now() * 4e-3) * 0.025 : 1;
          cp.group.scale.setScalar(pulse);
        }
      }
    }
    setCheckpointPassed(index, time) {
      const cp = this.checkpoints[index];
      if (!cp) return;
      cp.passed = true;
      cp.time = time;
      if (cp.materials) {
        cp.materials.pylon.emissive.setHex(COLORS.orange);
        cp.materials.glow.color.setHex(COLORS.orange).multiplyScalar(1.7);
      }
    }
    resetCheckpoints() {
      for (const cp of this.checkpoints) {
        cp.passed = false;
        cp.time = null;
      }
      this._updateGateStates(0);
    }
    resetCheckpointVisuals() {
      this._updateGateStates(0);
    }
    getResetFrame(checkpointIndex) {
      if (checkpointIndex < 0) {
        return this.getFrame(this.spawnS);
      }
      const cp = this.checkpoints[checkpointIndex];
      return this.getFrame(cp.s + 2.2);
    }
    getMinimapData() {
      return this.samples.filter((_, index) => index % 2 === 0).map((sample) => ({ x: sample.pos.x, z: sample.pos.z, s: sample.s }));
    }
    getProgressPoint(s) {
      const frame = this.getFrame(s);
      return { x: frame.pos.x, z: frame.pos.z, tangent: frame.tangent };
    }
  };

  // world.js
  var THREE2 = GalleryEngine;
  var { mergeGeometries: mergeGeometries2 } = GalleryEngine;
  var HOME_DIR = new THREE2.Vector3(0.43, 0.105, 0.897).normalize();
  var WORLD_UP = new THREE2.Vector3(0, 1, 0);
  function canvasTexture(width, height, draw, { srgb = true, wrap = false } = {}) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    draw(ctx, width, height);
    const texture = new THREE2.CanvasTexture(canvas);
    if (srgb) texture.colorSpace = THREE2.SRGBColorSpace;
    if (wrap) {
      texture.wrapS = THREE2.RepeatWrapping;
      texture.wrapT = THREE2.RepeatWrapping;
    }
    return texture;
  }
  function faceColor(color, variation = 0) {
    return new THREE2.Color(color).offsetHSL(0, 0, variation);
  }
  function pushTri(positions, colors, a, b, c, color) {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    colors.push(color.r, color.g, color.b, color.r, color.g, color.b, color.r, color.g, color.b);
  }
  function finalizeVertexColorGeometry(positions, colors) {
    const geometry = new THREE2.BufferGeometry();
    geometry.setAttribute("position", new THREE2.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE2.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
  function makeIslandGeometry(island, rng) {
    const { center, radius, depth } = island;
    const positions = [];
    const colors = [];
    const segments = randInt(rng, 7, 10);
    const shear = rand(rng, -0.22, 0.22);
    const layerDefs = [
      { y: 0, scale: 1 },
      { y: -depth * 0.23, scale: rand(rng, 0.78, 0.98) },
      { y: -depth * 0.54, scale: rand(rng, 0.44, 0.68) },
      { y: -depth * 0.8, scale: rand(rng, 0.2, 0.35) }
    ];
    const rings = layerDefs.map((layer, layerIndex) => {
      const ring = [];
      for (let i = 0; i < segments; i++) {
        const angle = i / segments * Math.PI * 2 + rand(rng, -0.12, 0.12);
        const rim = radius * layer.scale * rand(rng, 0.82, 1.15);
        ring.push(new THREE2.Vector3(
          center.x + Math.cos(angle) * rim + shear * -layer.y,
          center.y + layer.y + rand(rng, -0.7, 0.7),
          center.z + Math.sin(angle) * rim
        ));
      }
      return ring;
    });
    const topCenter = new THREE2.Vector3(
      center.x + rand(rng, -0.2, 0.2) * radius,
      center.y + rand(rng, 0.1, 0.6),
      center.z + rand(rng, -0.2, 0.2) * radius
    );
    const topColorA = faceColor(island.topColor, rand(rng, -0.035, 0.035));
    const topColorB = faceColor(island.topColor, rand(rng, -0.035, 0.035));
    for (let i = 0; i < segments; i++) {
      const a = rings[0][i];
      const b = rings[0][(i + 1) % segments];
      pushTri(positions, colors, topCenter, b, a, i % 2 ? topColorA : topColorB);
    }
    for (let layer = 0; layer < rings.length - 1; layer++) {
      const upper = rings[layer];
      const lower = rings[layer + 1];
      for (let i = 0; i < segments; i++) {
        const a = upper[i];
        const b = upper[(i + 1) % segments];
        const c = lower[i];
        const d = lower[(i + 1) % segments];
        const warmth = 1 - layer / (rings.length - 1);
        const base = new THREE2.Color(island.rockColor);
        base.offsetHSL(0.015 * warmth, -0.04, rand(rng, -0.03, 0.05) + warmth * 0.035);
        if (rng() > 0.82) base.offsetHSL(-0.02, 0.02, 0.08);
        pushTri(positions, colors, a, b, c, base);
        const base2 = base.clone().offsetHSL(0, 0, rand(rng, -0.03, 0.02));
        pushTri(positions, colors, b, d, c, base2);
      }
    }
    const bottom = new THREE2.Vector3(
      center.x + shear * - -depth + rand(rng, -0.8, 0.8) * radius,
      center.y - depth,
      center.z + rand(rng, -0.8, 0.8) * radius
    );
    const bottomRing = rings[rings.length - 1];
    for (let i = 0; i < segments; i++) {
      const a = bottomRing[i];
      const b = bottomRing[(i + 1) % segments];
      const col = new THREE2.Color(island.rockColor).offsetHSL(0, -0.03, rand(rng, -0.06, -0.01));
      pushTri(positions, colors, b, a, bottom, col);
    }
    if (island.snow) {
      for (let i = 0; i < segments; i += 2) {
        const a = rings[0][i];
        const b = rings[0][(i + 1) % segments];
        const c = rings[0][(i + 2) % segments];
        const p = new THREE2.Vector3(
          (a.x + b.x + c.x) / 3,
          center.y + rand(rng, 0.5, 1.4),
          (a.z + b.z + c.z) / 3
        );
        pushTri(positions, colors, b, p, a, faceColor(15655373, rand(rng, -0.03, 0.03)));
      }
    }
    const trees = [];
    const treeCount = island.trees ?? 0;
    for (let i = 0; i < treeCount; i++) {
      const angle = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * radius * 0.58;
      trees.push({
        position: new THREE2.Vector3(
          center.x + Math.cos(angle) * r,
          center.y + 0.25,
          center.z + Math.sin(angle) * r
        ),
        scale: rand(rng, 1.2, 2.6) * clamp(radius / 22, 0.6, 1.4),
        rotation: rng() * Math.PI * 2
      });
    }
    return {
      geometry: finalizeVertexColorGeometry(positions, colors),
      trees
    };
  }
  function makeMountainGeometry(mountain, rng) {
    const { center, radius, height, baseY, tint } = mountain;
    const positions = [];
    const colors = [];
    const segments = randInt(rng, 6, 9);
    const rings = [
      { y: 0, scale: 1 },
      { y: height * 0.32, scale: rand(rng, 0.62, 0.8) },
      { y: height * 0.64, scale: rand(rng, 0.3, 0.48) }
    ];
    const points = rings.map((ring) => {
      const arr = [];
      for (let i = 0; i < segments; i++) {
        const angle = i / segments * Math.PI * 2 + rand(rng, -0.1, 0.1);
        const r = radius * ring.scale * rand(rng, 0.8, 1.15);
        arr.push(new THREE2.Vector3(
          center.x + Math.cos(angle) * r,
          baseY + ring.y + rand(rng, -4, 4),
          center.z + Math.sin(angle) * r
        ));
      }
      return arr;
    });
    const peak = new THREE2.Vector3(
      center.x + rand(rng, -radius * 0.22, radius * 0.22),
      baseY + height,
      center.z + rand(rng, -radius * 0.22, radius * 0.22)
    );
    for (let layer = 0; layer < points.length - 1; layer++) {
      for (let i = 0; i < segments; i++) {
        const a = points[layer][i];
        const b = points[layer][(i + 1) % segments];
        const c = points[layer + 1][i];
        const d = points[layer + 1][(i + 1) % segments];
        const lean = layer / points.length;
        const base = new THREE2.Color(tint);
        base.offsetHSL(rand(rng, -0.018, 0.018), rand(rng, -0.04, 0.04), rand(rng, -0.045, 0.04) + lean * 0.04);
        pushTri(positions, colors, a, b, c, base);
        pushTri(positions, colors, b, d, c, base.clone().offsetHSL(0, 0, rand(rng, -0.03, 0.02)));
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = points[points.length - 1][i];
      const b = points[points.length - 1][(i + 1) % segments];
      const base = new THREE2.Color(tint).offsetHSL(0.02, 0.02, rand(rng, 0.02, 0.08));
      pushTri(positions, colors, a, peak, b, base);
    }
    return finalizeVertexColorGeometry(positions, colors);
  }
  function makeSunSprite() {
    const texture = canvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255, 249, 225, 1)");
      g.addColorStop(0.12, "rgba(255, 224, 170, .96)");
      g.addColorStop(0.34, "rgba(255, 157, 102, .4)");
      g.addColorStop(0.7, "rgba(255, 110, 80, .08)");
      g.addColorStop(1, "rgba(255, 100, 70, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    const material = new THREE2.SpriteMaterial({
      map: texture,
      color: 16771266,
      transparent: true,
      blending: THREE2.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false
    });
    const sprite = new THREE2.Sprite(material);
    sprite.scale.set(66, 66, 1);
    return sprite;
  }
  function makeSkyDome(sunDirection) {
    const uniforms = {
      uTop: { value: new THREE2.Color(921637) },
      uUpper: { value: new THREE2.Color(4796756) },
      uHorizon: { value: new THREE2.Color(15699314) },
      uLow: { value: new THREE2.Color(15381647) },
      uSun: { value: new THREE2.Color(16769978).multiplyScalar(1.9) },
      uSunDir: { value: sunDirection.clone() }
    };
    const material = new THREE2.ShaderMaterial({
      uniforms,
      side: THREE2.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
      fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uUpper;
      uniform vec3 uHorizon;
      uniform vec3 uLow;
      uniform vec3 uSun;
      uniform vec3 uSunDir;
      varying vec3 vDirection;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 dir = normalize(vDirection);
        float elevation = dir.y;
        float up = smoothstep(-0.02, 0.88, elevation);
        vec3 col = mix(uHorizon, uUpper, smoothstep(0.01, 0.36, elevation));
        col = mix(col, uTop, smoothstep(0.26, 0.92, elevation));
        col = mix(uLow, col, smoothstep(-0.15, 0.02, elevation));

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float broad = pow(sunDot, 5.0);
        float halo = pow(sunDot, 70.0);
        float core = smoothstep(0.99955, 0.99995, sunDot);
        float horizonMask = 1.0 - smoothstep(0.06, 0.55, elevation);
        col += uSun * (broad * 0.038 + halo * 0.19) * (0.3 + horizonMask * 0.7);
        col += uSun * core * 2.15;

        // A handful of paper-cut stars, only above the sunset belt.
        vec2 starCell = floor(dir.xz / max(0.002, 0.003 + (1.0 - up) * 0.01));
        float starNoise = hash21(starCell + floor(dir.y * 400.0));
        float stars = step(0.9975, starNoise) * smoothstep(0.4, 0.85, elevation);
        col += vec3(0.75, 0.82, 1.0) * stars * 0.48;

        // Subtle banding and dithering keep the gradient from looking digital.
        float dither = (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
        col += dither;
        gl_FragColor = vec4(col, 1.0);
      }
    `
    });
    const dome = new THREE2.Mesh(new THREE2.SphereGeometry(3e3, 48, 24), material);
    dome.frustumCulled = false;
    dome.renderOrder = -100;
    dome.name = "sunset-sky";
    return dome;
  }
  function makeEnvironmentTexture(renderer) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, "#111328");
    gradient.addColorStop(0.42, "#644364");
    gradient.addColorStop(0.58, "#ffb287");
    gradient.addColorStop(0.7, "#dfa58f");
    gradient.addColorStop(1, "#3a3142");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    const sun = ctx.createRadialGradient(700, 290, 2, 700, 290, 210);
    sun.addColorStop(0, "rgba(255, 241, 209, 1)");
    sun.addColorStop(0.13, "rgba(255, 200, 153, 0.85)");
    sun.addColorStop(0.5, "rgba(255, 139, 101, 0.2)");
    sun.addColorStop(1, "rgba(255, 120, 90, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 1024, 512);
    const envTexture = new THREE2.CanvasTexture(canvas);
    envTexture.mapping = THREE2.EquirectangularReflectionMapping;
    envTexture.colorSpace = THREE2.SRGBColorSpace;
    const pmrem = new THREE2.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const environment = pmrem.fromEquirectangular(envTexture);
    envTexture.dispose();
    pmrem.dispose();
    return environment;
  }
  function makeCloudGeometry() {
    const specs = [
      { p: [0, 0, 0], s: [1, 0.62, 0.9] },
      { p: [0.95, -0.08, 0.16], s: [0.62, 0.45, 0.58] },
      { p: [-0.88, -0.04, -0.2], s: [0.72, 0.5, 0.65] },
      { p: [0.12, 0.28, -0.35], s: [0.62, 0.54, 0.58] },
      { p: [-0.25, 0.1, 0.55], s: [0.52, 0.4, 0.48] }
    ];
    const parts = specs.map((spec) => {
      const geometry = new THREE2.IcosahedronGeometry(1, 1);
      geometry.scale(...spec.s);
      geometry.translate(...spec.p);
      return geometry;
    });
    const merged = mergeGeometries2(parts, false);
    parts.forEach((part) => part.dispose());
    merged.computeBoundingSphere();
    return merged;
  }
  function makeTreeGeometries() {
    const trunk = new THREE2.CylinderGeometry(0.08, 0.15, 1, 5);
    trunk.translate(0, 0.5, 0);
    const foliageA = new THREE2.ConeGeometry(1, 2.4, 6);
    foliageA.translate(0, 2, 0);
    const foliageB = new THREE2.ConeGeometry(0.7, 1.8, 6);
    foliageB.translate(0, 3.4, 0);
    const foliage = mergeGeometries2([foliageA, foliageB], false);
    foliageA.dispose();
    foliageB.dispose();
    return { trunk, foliage };
  }
  var SkyWorld = class {
    constructor({ scene, track, renderer }) {
      this.scene = scene;
      this.track = track;
      this.renderer = renderer;
      this.rng = mulberry32(203011);
      this.elapsed = 0;
      this.sunDirection = HOME_DIR.clone();
      this.skyGroup = new THREE2.Group();
      this.skyGroup.name = "sky";
      this.scene.add(this.skyGroup);
      this.cloudGroups = [];
      this.birds = [];
      this.animatedLights = [];
      this._setupFogAndBackground();
      this._setupSky();
      this._setupLights();
      this._setupEnvironment();
      this._computeClearZones();
      this._buildCloudSea();
      this._buildDistantRange();
      this._buildSkyIslands();
      this._buildTrees();
      this._buildFloatingDebris();
      this._buildBirds();
      this._buildMotes();
    }
    _computeClearZones() {
      this.loopVoidCenter = null;
      if (!this.track.loop) return;
      const center = new THREE2.Vector3();
      let count = 0;
      for (let i = 0; i < 12; i++) {
        const t = (i + 0.5) / 12;
        const frame = this.track.getFrame(
          this.track.loop.startS + (this.track.loop.endS - this.track.loop.startS) * t
        );
        center.add(frame.pos);
        count++;
      }
      center.divideScalar(count);
      this.loopVoidCenter = center;
    }
    _isInLoopVoid(position, padding = 0) {
      if (!this.loopVoidCenter) return false;
      const radius = 62 + padding;
      return position.distanceToSquared(this.loopVoidCenter) < radius * radius;
    }
    _setupFogAndBackground() {
      this.scene.fog = new THREE2.FogExp2(11038576, 8e-4);
      this.scene.background = new THREE2.Color(1776170);
    }
    _setupSky() {
      this.sky = makeSkyDome(this.sunDirection);
      this.skyGroup.add(this.sky);
      this.sunSprite = makeSunSprite();
      this.sunSprite.position.copy(this.sunDirection).multiplyScalar(2200);
      this.skyGroup.add(this.sunSprite);
      const glow = makeSunSprite();
      glow.scale.set(210, 210, 1);
      glow.material.opacity = 0.045;
      glow.position.copy(this.sunDirection).multiplyScalar(2190);
      this.skyGroup.add(glow);
      this.sunHalo = glow;
    }
    _setupLights() {
      this.hemisphere = new THREE2.HemisphereLight(8886234, 4730927, 0.9);
      this.scene.add(this.hemisphere);
      this.sun = new THREE2.DirectionalLight(16758661, 2.65);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.sun.shadow.camera.near = 1;
      this.sun.shadow.camera.far = 240;
      this.sun.shadow.camera.left = -48;
      this.sun.shadow.camera.right = 48;
      this.sun.shadow.camera.top = 48;
      this.sun.shadow.camera.bottom = -48;
      this.sun.shadow.bias = -25e-5;
      this.sun.shadow.normalBias = 0.035;
      this.sun.shadow.radius = 2.5;
      this.sunTarget = new THREE2.Object3D();
      this.scene.add(this.sunTarget);
      this.sun.target = this.sunTarget;
      this.scene.add(this.sun);
      this.rim = new THREE2.DirectionalLight(8230911, 0.2);
      this.rim.position.set(-70, 50, -130);
      this.scene.add(this.rim);
      this.fill = new THREE2.DirectionalLight(16751989, 0.28);
      this.fill.position.set(40, 15, 80);
      this.scene.add(this.fill);
      this.ambient = new THREE2.AmbientLight(4871548, 0.2);
      this.scene.add(this.ambient);
      this.cameraFill = new THREE2.DirectionalLight(16765624, 1.22);
      this.cameraFill.castShadow = false;
      this.cameraFillTarget = new THREE2.Object3D();
      this.scene.add(this.cameraFillTarget);
      this.cameraFill.target = this.cameraFillTarget;
      this.scene.add(this.cameraFill);
    }
    _setupEnvironment() {
      const environment = makeEnvironmentTexture(this.renderer);
      this.scene.environment = environment.texture;
      if ("environmentIntensity" in this.scene) this.scene.environmentIntensity = 0.55;
      this.environmentTarget = environment;
    }
    _buildCloudSea() {
      const rng = this.rng;
      const base = this.track.routeCenter;
      const geometry = makeCloudGeometry();
      const material = new THREE2.MeshStandardMaterial({
        color: 16777215,
        roughness: 0.94,
        metalness: 0,
        flatShading: true,
        vertexColors: false,
        emissive: 3942711,
        emissiveIntensity: 0.17
      });
      const count = 190;
      const mesh = new THREE2.InstancedMesh(geometry, material, count);
      mesh.frustumCulled = false;
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      const matrix = new THREE2.Matrix4();
      const quat = new THREE2.Quaternion();
      const position = new THREE2.Vector3();
      const scale = new THREE2.Vector3();
      const color = new THREE2.Color();
      for (let i = 0; i < count; i++) {
        const angle = rand(rng, 0, Math.PI * 2);
        const radius = 150 + Math.pow(rng(), 0.62) * 1500;
        position.set(
          base.x + Math.cos(angle) * radius,
          -36 + rand(rng, -25, 18) - smoothstep(250, 1500, radius) * 25,
          base.z + Math.sin(angle) * radius
        );
        scale.set(rand(rng, 18, 52), rand(rng, 8, 20), rand(rng, 15, 42));
        quat.setFromEuler(new THREE2.Euler(rand(rng, -0.08, 0.08), rng() * Math.PI, rand(rng, -0.08, 0.08)));
        matrix.compose(position, quat, scale);
        mesh.setMatrixAt(i, matrix);
        const palettes = [16509402, 15784143, 14930642, 16771540, 14404561];
        color.setHex(palettes[i % palettes.length]).offsetHSL(rand(rng, -0.015, 0.015), rand(rng, -0.04, 0.02), rand(rng, -0.06, 0.05));
        mesh.setColorAt(i, color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      this.cloudSea = mesh;
      this.scene.add(mesh);
      const wispGeometry = new THREE2.IcosahedronGeometry(1, 0);
      const wispMesh = new THREE2.InstancedMesh(wispGeometry, new THREE2.MeshBasicMaterial({
        color: 16767173,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE2.DoubleSide
      }), 18);
      wispMesh.frustumCulled = false;
      for (let i = 0; i < 18; i++) {
        const frame = this.track.getFrame(rand(rng, 200, this.track.totalLength - 100));
        const side = rng() > 0.5 ? 1 : -1;
        position.copy(frame.pos).addScaledVector(frame.right, side * rand(rng, 20, 90)).addScaledVector(WORLD_UP, rand(rng, -28, -10));
        scale.set(rand(rng, 18, 46), rand(rng, 1.1, 3.2), rand(rng, 6, 18));
        quat.setFromEuler(new THREE2.Euler(rand(rng, -0.15, 0.15), rng() * Math.PI, 0));
        matrix.compose(position, quat, scale);
        wispMesh.setMatrixAt(i, matrix);
      }
      wispMesh.instanceMatrix.needsUpdate = true;
      this.cloudWisps = wispMesh;
      this.scene.add(wispMesh);
      const upperCount = 30;
      const upperMesh = new THREE2.InstancedMesh(geometry, material, upperCount);
      upperMesh.frustumCulled = false;
      for (let i = 0; i < upperCount; i++) {
        const angle = rand(rng, 0, Math.PI * 2);
        const radius = rand(rng, 260, 1150);
        position.set(
          base.x + Math.cos(angle) * radius,
          rand(rng, 28, 76),
          base.z + Math.sin(angle) * radius
        );
        scale.set(rand(rng, 24, 58), rand(rng, 10, 22), rand(rng, 18, 42));
        quat.setFromEuler(new THREE2.Euler(rand(rng, -0.06, 0.06), rng() * Math.PI, rand(rng, -0.06, 0.06)));
        matrix.compose(position, quat, scale);
        upperMesh.setMatrixAt(i, matrix);
        color.setHex([16048082, 14338251, 13155531, 15718602][i % 4]).offsetHSL(rand(rng, -0.015, 0.015), rand(rng, -0.02, 0.02), rand(rng, -0.05, 0.03));
        upperMesh.setColorAt(i, color);
      }
      upperMesh.instanceMatrix.needsUpdate = true;
      upperMesh.instanceColor.needsUpdate = true;
      this.upperClouds = upperMesh;
      this.scene.add(upperMesh);
      for (let i = 0; i < 9; i++) {
        const group = new THREE2.Group();
        const angle = rand(rng, 0, Math.PI * 2);
        const dist = rand(rng, 640, 1650);
        group.position.set(
          base.x + Math.cos(angle) * dist,
          rand(rng, -30, 26),
          base.z + Math.sin(angle) * dist
        );
        group.userData.drift = rand(rng, 3e-3, 0.01);
        group.userData.phase = rng() * Math.PI * 2;
        const puffGeo = makeCloudGeometry();
        const mat = new THREE2.MeshStandardMaterial({
          color: i % 2 ? 13351368 : 16309453,
          roughness: 0.96,
          metalness: 0,
          flatShading: true,
          transparent: true,
          opacity: 0.68,
          emissive: 3876916,
          emissiveIntensity: 0.14
        });
        const puffCount = randInt(rng, 2, 4);
        for (let j = 0; j < puffCount; j++) {
          const puff = new THREE2.Mesh(puffGeo, mat);
          puff.position.set(rand(rng, -55, 55), rand(rng, -8, 8), rand(rng, -24, 24));
          puff.scale.set(rand(rng, 20, 44), rand(rng, 9, 18), rand(rng, 16, 30));
          puff.rotation.set(rand(rng, -0.1, 0.1), rng() * Math.PI, 0);
          group.add(puff);
        }
        this.cloudGroups.push(group);
        this.scene.add(group);
      }
    }
    _buildDistantRange() {
      const rng = this.rng;
      const base = this.track.routeCenter;
      const peakGeometries = [];
      const clusters = [
        { count: 26, minD: 1050, maxD: 2200, height: [120, 330], color: 4078424, radius: [100, 240] },
        { count: 18, minD: 1650, maxD: 2900, height: [190, 450], color: 4932447, radius: [160, 330] }
      ];
      for (const cluster of clusters) {
        for (let i = 0; i < cluster.count; i++) {
          const angle = i / cluster.count * Math.PI * 2 + rand(rng, -0.16, 0.16);
          const distance = rand(rng, cluster.minD, cluster.maxD);
          const radius = rand(rng, ...cluster.radius);
          const height = rand(rng, ...cluster.height);
          const mountain = {
            center: new THREE2.Vector3(
              base.x + Math.cos(angle) * distance,
              base.y,
              base.z + Math.sin(angle) * distance
            ),
            baseY: -60 - rand(rng, 0, 60),
            radius,
            height,
            tint: cluster.color
          };
          peakGeometries.push(makeMountainGeometry(mountain, rng));
          if (rng() > 0.55) {
            const sub = {
              ...mountain,
              center: mountain.center.clone().add(new THREE2.Vector3(rand(rng, -radius, radius), 0, rand(rng, -radius, radius))),
              radius: radius * rand(rng, 0.45, 0.7),
              height: height * rand(rng, 0.55, 0.85),
              tint: new THREE2.Color(cluster.color).offsetHSL(rand(rng, -0.02, 0.02), 0, rand(rng, -0.03, 0.03)).getHex()
            };
            peakGeometries.push(makeMountainGeometry(sub, rng));
          }
        }
      }
      const merged = mergeGeometries2(peakGeometries, false);
      peakGeometries.forEach((g) => g.dispose());
      const material = new THREE2.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.04,
        flatShading: true,
        side: THREE2.FrontSide
      });
      this.mountains = new THREE2.Mesh(merged, material);
      this.mountains.frustumCulled = false;
      this.scene.add(this.mountains);
    }
    _buildSkyIslands() {
      const rng = this.rng;
      const base = this.track.routeCenter;
      const geometryParts = [];
      this.treeAnchors = [];
      const count = 18;
      for (let i = 0; i < count; i++) {
        const s = rand(rng, 150, this.track.totalLength - 100);
        const frame = this.track.getFrame(s);
        const side = rng() > 0.5 ? 1 : -1;
        const offset = rand(rng, 48, 156);
        const center = frame.pos.clone().addScaledVector(frame.right, side * offset).addScaledVector(WORLD_UP, rand(rng, -58, -18));
        const radius = Math.min(rand(rng, 8, 30), offset * 0.22);
        const depth = radius * rand(rng, 1.9, 4.2);
        if (this._isInLoopVoid(center, radius * 1.5)) continue;
        const island = {
          center,
          radius,
          depth,
          topColor: new THREE2.Color(7695703).offsetHSL(rand(rng, -0.02, 0.02), rand(rng, -0.05, 0.03), rand(rng, -0.05, 0.03)).getHex(),
          rockColor: new THREE2.Color(3422020).offsetHSL(rand(rng, -0.015, 0.015), rand(rng, -0.02, 0.02), rand(rng, -0.04, 0.03)).getHex(),
          trees: radius > 20 ? randInt(rng, 2, 5) : randInt(rng, 0, 2),
          snow: rng() > 0.7
        };
        const part = makeIslandGeometry(island, rng);
        geometryParts.push(part.geometry);
        this.treeAnchors.push(...part.trees);
      }
      const heroFrames = [
        { s: this.track.spawnS + 155, side: -1, offset: 175, radius: 40, depth: 145 },
        { s: Math.max(20, (this.track.loop?.startS || 880) - 85), side: 1, offset: 148, radius: 36, depth: 118 },
        { s: this.track.finishS - 170, side: -1, offset: 80, radius: 44, depth: 145 }
      ];
      for (const feature of heroFrames) {
        const frame = this.track.getFrame(feature.s);
        const center = frame.pos.clone().addScaledVector(frame.right, feature.side * feature.offset).addScaledVector(WORLD_UP, -42);
        if (this._isInLoopVoid(center, feature.radius * 1.4)) continue;
        const island = {
          center,
          radius: feature.radius,
          depth: feature.depth,
          topColor: 7628623,
          rockColor: 2962499,
          trees: 7,
          snow: false
        };
        const part = makeIslandGeometry(island, rng);
        geometryParts.push(part.geometry);
        this.treeAnchors.push(...part.trees);
      }
      for (let i = 0; i < 7; i++) {
        const angle = rand(rng, 0, Math.PI * 2);
        const dist = rand(rng, 700, 1550);
        const center = new THREE2.Vector3(
          base.x + Math.cos(angle) * dist,
          rand(rng, -20, 78),
          base.z + Math.sin(angle) * dist
        );
        const radius = rand(rng, 28, 76);
        const island = {
          center,
          radius,
          depth: radius * rand(rng, 2.5, 5.5),
          topColor: new THREE2.Color(6117964).getHex(),
          rockColor: new THREE2.Color(3422023).getHex(),
          trees: 0,
          snow: rng() > 0.8
        };
        const part = makeIslandGeometry(island, rng);
        geometryParts.push(part.geometry);
      }
      const merged = mergeGeometries2(geometryParts, false);
      geometryParts.forEach((g) => g.dispose());
      const material = new THREE2.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.06,
        flatShading: true,
        side: THREE2.FrontSide
      });
      this.skyIslands = new THREE2.Mesh(merged, material);
      this.skyIslands.castShadow = false;
      this.skyIslands.receiveShadow = false;
      this.skyIslands.frustumCulled = false;
      this.scene.add(this.skyIslands);
    }
    _buildTrees() {
      if (!this.treeAnchors.length) return;
      const { trunk, foliage } = makeTreeGeometries();
      const trunkMaterial = new THREE2.MeshStandardMaterial({
        color: 3877927,
        roughness: 0.88,
        metalness: 0,
        flatShading: true
      });
      const foliageMaterial = new THREE2.MeshStandardMaterial({
        color: 16777215,
        roughness: 0.8,
        metalness: 0,
        flatShading: true
      });
      const trunkMesh = new THREE2.InstancedMesh(trunk, trunkMaterial, this.treeAnchors.length);
      const foliageMesh = new THREE2.InstancedMesh(foliage, foliageMaterial, this.treeAnchors.length);
      trunkMesh.frustumCulled = false;
      foliageMesh.frustumCulled = false;
      const rng = this.rng;
      const matrix = new THREE2.Matrix4();
      const quat = new THREE2.Quaternion();
      const color = new THREE2.Color();
      for (let i = 0; i < this.treeAnchors.length; i++) {
        const anchor = this.treeAnchors[i];
        const scale = anchor.scale;
        quat.setFromAxisAngle(WORLD_UP, anchor.rotation);
        const pos = anchor.position.clone();
        matrix.compose(pos, quat, new THREE2.Vector3(scale, scale, scale));
        trunkMesh.setMatrixAt(i, matrix);
        foliageMesh.setMatrixAt(i, matrix);
        color.setHSL(0.38 + rand(rng, -0.03, 0.03), 0.18, 0.16 + rand(rng, -0.035, 0.035));
        foliageMesh.setColorAt(i, color);
      }
      trunkMesh.instanceMatrix.needsUpdate = true;
      foliageMesh.instanceMatrix.needsUpdate = true;
      foliageMesh.instanceColor.needsUpdate = true;
      this.trunkMesh = trunkMesh;
      this.foliageMesh = foliageMesh;
      this.scene.add(trunkMesh, foliageMesh);
    }
    _buildFloatingDebris() {
      const rng = this.rng;
      const count = 64;
      const geometry = new THREE2.IcosahedronGeometry(1, 0);
      const material = new THREE2.MeshStandardMaterial({
        color: 16777215,
        roughness: 0.84,
        metalness: 0.08,
        flatShading: true
      });
      const mesh = new THREE2.InstancedMesh(geometry, material, count);
      mesh.frustumCulled = false;
      const matrix = new THREE2.Matrix4();
      const quat = new THREE2.Quaternion();
      const color = new THREE2.Color();
      for (let i = 0; i < count; i++) {
        const frame = this.track.getFrame(rand(rng, 90, this.track.totalLength - 20));
        const side = rng() > 0.5 ? 1 : -1;
        const offset = rand(rng, 34, 128);
        const pos = frame.pos.clone().addScaledVector(frame.right, side * offset).addScaledVector(WORLD_UP, rand(rng, -58, -6) - offset * 0.08);
        const scale = rand(rng, 0.4, Math.min(2.1, offset * 0.02));
        if (this._isInLoopVoid(pos, scale * 2.5)) continue;
        quat.setFromEuler(new THREE2.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI));
        matrix.compose(pos, quat, new THREE2.Vector3(scale * rand(rng, 0.7, 1.8), scale, scale * rand(rng, 0.7, 1.8)));
        mesh.setMatrixAt(i, matrix);
        color.setHex(2895932).offsetHSL(rand(rng, -0.03, 0.03), rand(rng, -0.04, 0.05), rand(rng, -0.06, 0.09));
        mesh.setColorAt(i, color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      this.debris = mesh;
      this.scene.add(mesh);
      const crystalGeo = new THREE2.OctahedronGeometry(1, 0);
      const crystalMat = new THREE2.MeshBasicMaterial({
        color: new THREE2.Color(COLORS.cyan).multiplyScalar(1.4),
        transparent: true,
        opacity: 0.7,
        blending: THREE2.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });
      const crystals = new THREE2.InstancedMesh(crystalGeo, crystalMat, 26);
      crystals.frustumCulled = false;
      for (let i = 0; i < 26; i++) {
        const frame = this.track.getFrame(rand(rng, 180, this.track.totalLength - 80));
        const side = rng() > 0.5 ? 1 : -1;
        const pos = frame.pos.clone().addScaledVector(frame.right, rand(rng, 22, 70) * side).addScaledVector(WORLD_UP, rand(rng, -22, 10));
        const scale = rand(rng, 0.35, 1.75);
        if (this._isInLoopVoid(pos, scale * 2)) {
          matrix.makeScale(0, 0, 0);
          crystals.setMatrixAt(i, matrix);
          continue;
        }
        quat.setFromEuler(new THREE2.Euler(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI));
        matrix.compose(pos, quat, new THREE2.Vector3(scale * 0.55, scale, scale * 0.55));
        crystals.setMatrixAt(i, matrix);
      }
      crystals.instanceMatrix.needsUpdate = true;
      this.crystals = crystals;
      this.scene.add(crystals);
    }
    _buildBirds() {
      const rng = this.rng;
      const birdMaterial = new THREE2.MeshBasicMaterial({
        color: 1776680,
        side: THREE2.DoubleSide,
        toneMapped: false,
        transparent: true,
        opacity: 0.78
      });
      const wingGeometry = new THREE2.BufferGeometry();
      wingGeometry.setAttribute("position", new THREE2.Float32BufferAttribute([
        0,
        0,
        0,
        0.08,
        0,
        -0.75,
        0,
        0,
        1.5,
        0,
        0,
        0,
        -0.08,
        0,
        -0.75,
        0,
        0,
        1.5
      ], 3));
      wingGeometry.computeVertexNormals();
      for (let i = 0; i < 12; i++) {
        const group = new THREE2.Group();
        const s = rand(rng, 200, this.track.totalLength - 300);
        const frame = this.track.getFrame(s);
        const offset = rand(rng, 60, 260) * (rng() > 0.5 ? 1 : -1);
        group.position.copy(frame.pos).addScaledVector(frame.right, offset).addScaledVector(WORLD_UP, rand(rng, 5, 60));
        group.scale.setScalar(rand(rng, 1.1, 2.8));
        const leftWing = new THREE2.Mesh(wingGeometry, birdMaterial);
        const rightWing = new THREE2.Mesh(wingGeometry, birdMaterial);
        group.add(leftWing, rightWing);
        leftWing.rotation.y = Math.PI;
        group.userData = {
          leftWing,
          rightWing,
          center: group.position.clone(),
          angle: rng() * Math.PI * 2,
          radius: rand(rng, 18, 64),
          speed: rand(rng, 0.025, 0.07),
          phase: rng() * 10
        };
        this.birds.push(group);
        this.scene.add(group);
      }
    }
    _buildMotes() {
      const rng = this.rng;
      const count = 180;
      const positions = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const s = rand(rng, 0, this.track.totalLength);
        const frame = this.track.getFrame(s);
        const side = rng() > 0.5 ? 1 : -1;
        const p = frame.pos.clone().addScaledVector(frame.right, rand(rng, 6, 52) * side).addScaledVector(WORLD_UP, rand(rng, -12, 34));
        positions[i * 3] = p.x;
        positions[i * 3 + 1] = p.y;
        positions[i * 3 + 2] = p.z;
        sizes[i] = rand(rng, 0.035, 0.13);
      }
      const geometry = new THREE2.BufferGeometry();
      geometry.setAttribute("position", new THREE2.BufferAttribute(positions, 3));
      geometry.setAttribute("aSize", new THREE2.BufferAttribute(sizes, 1));
      const material = new THREE2.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE2.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
        attribute float aSize;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.35 + position.x * 0.12 + position.z * 0.08) * 1.6;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * (320.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
          vAlpha = smoothstep(120.0, 10.0, -mv.z) * 0.18;
        }
      `,
        fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.05, d) * vAlpha;
          gl_FragColor = vec4(1.0, 0.86, 0.65, a * 0.22);
        }
      `
      });
      this.motes = new THREE2.Points(geometry, material);
      this.motes.frustumCulled = false;
      this.scene.add(this.motes);
    }
    update(dt, elapsed, carPosition, camera) {
      this.elapsed += dt;
      this.skyGroup.position.copy(camera.position);
      this.sun.position.copy(carPosition).addScaledVector(this.sunDirection, 105);
      this.sunTarget.position.copy(carPosition);
      this.sunTarget.updateMatrixWorld();
      this.sun.position.y += 18;
      if (this.cameraFill) {
        this.cameraFill.position.copy(camera.position).addScaledVector(WORLD_UP, 0.9);
        this.cameraFillTarget.position.copy(carPosition);
        this.cameraFillTarget.updateMatrixWorld();
      }
      if (this.motes) {
        this.motes.material.uniforms.uTime.value = this.elapsed;
      }
      this.cloudSea.rotation.y = this.elapsed * 18e-4;
      this.cloudWisps.position.x = Math.sin(this.elapsed * 8e-3) * 8;
      this.cloudWisps.position.z = Math.cos(this.elapsed * 7e-3) * 6;
      for (const group of this.cloudGroups) {
        group.position.x += Math.sin(this.elapsed * group.userData.drift + group.userData.phase) * dt * 1.6;
        group.position.y += Math.cos(this.elapsed * 0.06 + group.userData.phase) * dt * 0.3;
      }
      for (const bird of this.birds) {
        const data = bird.userData;
        data.angle += data.speed * dt;
        const x = Math.cos(data.angle) * data.radius;
        const z = Math.sin(data.angle * 0.8 + data.phase) * data.radius * 0.6;
        bird.position.x = data.center.x + x;
        bird.position.z = data.center.z + z;
        bird.position.y = data.center.y + Math.sin(this.elapsed * 0.7 + data.phase) * 2.5;
        const flap = Math.sin(this.elapsed * 5.4 + data.phase) * 0.5 - 0.1;
        data.leftWing.rotation.z = flap;
        data.rightWing.rotation.z = -flap;
        bird.rotation.y = -data.angle * 0.8 + Math.PI / 2;
      }
      if (this.crystals) {
        this.crystals.rotation.y = Math.sin(this.elapsed * 0.05) * 0.03;
      }
      if (this.sunHalo) {
        this.sunHalo.material.opacity = 0.038 + Math.sin(this.elapsed * 0.35) * 8e-3;
      }
    }
  };

  // car.js
  var THREE3 = GalleryEngine;
  var { mergeGeometries: mergeGeometries3 } = GalleryEngine;
  var V3 = THREE3.Vector3;
  var TWO_PI = Math.PI * 2;
  var ENGINE_MAX = 73;
  var BOOST_MAX = 91;
  var AIR_GRAVITY = 20;
  var DRIVE_GRAVITY = 9.81;
  var WHEEL_RADIUS = 0.435;
  var RIDE_HEIGHT = 0.043;
  var _qBasis = new THREE3.Quaternion();
  var _qAir = new THREE3.Quaternion();
  var _mBasis = new THREE3.Matrix4();
  var _qTilt = new THREE3.Quaternion().setFromAxisAngle(new THREE3.Vector3(1, 0, 0), -Math.PI / 2);
  var _up = new THREE3.Vector3();
  var _fwd = new THREE3.Vector3();
  var _right = new THREE3.Vector3();
  function makeNumberTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 256, 160);
    ctx.fillStyle = "#f4ead6";
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(30, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 120);
    ctx.lineTo(226, 160);
    ctx.lineTo(0, 160);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#161922";
    ctx.font = '900 100px "Arial Narrow", "DIN Condensed", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("07", 128, 84);
    ctx.fillStyle = "#ff6137";
    ctx.fillRect(214, 20, 20, 100);
    const texture = new THREE3.CanvasTexture(canvas);
    texture.colorSpace = THREE3.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
  function makeContactShadowTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(128, 256, 8, 128, 256, 245);
    g.addColorStop(0, "rgba(0,0,0,.58)");
    g.addColorStop(0.36, "rgba(0,0,0,.44)");
    g.addColorStop(0.72, "rgba(0,0,0,.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(128, 256);
    ctx.scale(0.62, 1);
    ctx.translate(-128, -256);
    ctx.fillRect(0, 0, 256, 512);
    ctx.restore();
    const texture = new THREE3.CanvasTexture(canvas);
    texture.colorSpace = THREE3.SRGBColorSpace;
    return texture;
  }
  function makeGlowTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0, "rgba(255,255,255,.9)");
    g.addColorStop(0.32, "rgba(255,255,255,.32)");
    g.addColorStop(0.7, "rgba(255,255,255,.06)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new THREE3.CanvasTexture(canvas);
    texture.colorSpace = THREE3.SRGBColorSpace;
    return texture;
  }
  function makeCarShellGeometry(sections) {
    const positions = [];
    const colors = [];
    const push = (a, b, c) => {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    };
    const ring = (s) => [
      new V3(-s.w, s.y0, s.z),
      new V3(s.w, s.y0, s.z),
      new V3(s.w * 0.82, s.y1, s.z),
      new V3(-s.w * 0.82, s.y1, s.z)
    ];
    const rings = sections.map(ring);
    for (let i = 0; i < sections.length - 1; i++) {
      const a = rings[i];
      const b = rings[i + 1];
      push(a[3], b[3], b[2]);
      push(a[3], b[2], a[2]);
      push(a[2], b[2], b[1]);
      push(a[2], b[1], a[1]);
      push(a[0], b[0], b[3]);
      push(a[0], b[3], a[3]);
      push(a[0], a[1], b[1]);
      push(a[0], b[1], b[0]);
    }
    const first = rings[0];
    const last = rings[rings.length - 1];
    push(first[0], first[1], first[2]);
    push(first[0], first[2], first[3]);
    push(last[0], last[2], last[1]);
    push(last[0], last[3], last[2]);
    const geometry = new THREE3.BufferGeometry();
    geometry.setAttribute("position", new THREE3.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
  function makeCabinGeometry() {
    const positions = [];
    const p = {
      bl: new V3(-0.63, 0.83, 1),
      br: new V3(0.63, 0.83, 1),
      bll: new V3(-0.7, 0.87, -0.52),
      brr: new V3(0.7, 0.87, -0.52),
      tl: new V3(-0.43, 1.34, 0.15),
      tr: new V3(0.43, 1.34, 0.15),
      tll: new V3(-0.5, 1.2, -0.54),
      trr: new V3(0.5, 1.2, -0.54)
    };
    const tri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    tri(p.bl, p.tl, p.tr);
    tri(p.bl, p.tr, p.br);
    tri(p.br, p.tr, p.trr);
    tri(p.br, p.trr, p.brr);
    tri(p.bl, p.bll, p.tll);
    tri(p.bl, p.tll, p.tl);
    tri(p.tl, p.tll, p.trr);
    tri(p.tl, p.trr, p.tr);
    tri(p.bll, p.brr, p.trr);
    tri(p.bll, p.trr, p.tll);
    const geometry = new THREE3.BufferGeometry();
    geometry.setAttribute("position", new THREE3.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  var HeroCar = class {
    constructor(scene, track) {
      this.scene = scene;
      this.track = track;
      this.container = new THREE3.Group();
      this.container.name = "hero-car";
      scene.add(this.container);
      this.events = [];
      this.boostMeter = 72;
      this.boostLock = false;
      this.speed = 0;
      this.lateral = 0;
      this.lateralVel = 0;
      this.s = track.spawnS;
      this.courseHeading = 0;
      this.steer = 0;
      this.visualYaw = 0;
      this.grounded = true;
      this.inAir = false;
      this.airTime = 0;
      this.airWorldY = 0;
      this.airVelY = 0;
      this.jumpGap = null;
      this.crashed = false;
      this.crashReason = null;
      this.finished = false;
      this.controlsEnabled = true;
      this.throttle = 0;
      this.brake = 0;
      this.boosting = false;
      this.drifting = false;
      this.driftTime = 0;
      this.totalDriftTime = 0;
      this.topSpeed = 0;
      this.collisionCount = 0;
      this.landingImpact = 0;
      this.cameraShake = 0;
      this.impactKick = 0;
      this.wheelSpin = 0;
      this.airPitch = 0;
      this.visualRoll = 0;
      this.visualPitch = 0;
      this.visualRollVel = 0;
      this.visualPitchVel = 0;
      this.heave = 0;
      this.heaveVel = 0;
      this.suspensions = [0, 0, 0, 0];
      this.suspensionVel = [0, 0, 0, 0];
      this.bumpSeed = mulberry32(9912);
      this.oldLatVel = 0;
      this.oldSpeed = 0;
      this.wallCooldown = 0;
      this.frame = track.getFrame(this.s);
      this.boostingVisual = 0;
      this.currentGap = null;
      this.gapCrossedEnd = false;
      this.lastPadIndex = -1;
      this.wrongWay = false;
      this._buildModel();
      this._buildShadow();
      this.placeAt(this.s);
    }
    _buildModel() {
      const paint = new THREE3.MeshStandardMaterial({
        color: 16738867,
        metalness: 0.18,
        roughness: 0.4,
        flatShading: true,
        envMapIntensity: 1,
        emissive: 2820867,
        emissiveIntensity: 0.22
      });
      const paintLight = new THREE3.MeshStandardMaterial({
        color: 16761724,
        metalness: 0.32,
        roughness: 0.34,
        emissive: 2364422,
        emissiveIntensity: 0.18,
        flatShading: true
      });
      const cream = new THREE3.MeshStandardMaterial({
        color: 15787731,
        metalness: 0.28,
        roughness: 0.42,
        flatShading: true
      });
      const dark = new THREE3.MeshStandardMaterial({
        color: 1382432,
        metalness: 0.6,
        roughness: 0.32,
        flatShading: true
      });
      const matte = new THREE3.MeshStandardMaterial({
        color: 2369068,
        metalness: 0.16,
        roughness: 0.86,
        flatShading: true
      });
      const glass = new THREE3.MeshPhysicalMaterial({
        color: 1655115,
        metalness: 0.72,
        roughness: 0.08,
        transparent: true,
        opacity: 0.94,
        envMapIntensity: 1.8,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        emissive: 399904,
        emissiveIntensity: 0.45,
        flatShading: true
      });
      const tireMat = new THREE3.MeshStandardMaterial({
        color: 1052949,
        metalness: 0.05,
        roughness: 0.94,
        flatShading: true
      });
      const rimMat = new THREE3.MeshStandardMaterial({
        color: 14730140,
        metalness: 0.85,
        roughness: 0.24,
        flatShading: true
      });
      const brakeMat = new THREE3.MeshStandardMaterial({
        color: 5057826,
        metalness: 0.6,
        roughness: 0.45
      });
      this.materials = { paint, paintLight, cream, dark, matte, glass, tireMat, rimMat, brakeMat };
      this.bodyPivot = new THREE3.Group();
      this.bodyPivot.position.y = 0.68;
      this.bodyVisual = new THREE3.Group();
      this.bodyVisual.position.y = -0.68;
      this.bodyPivot.add(this.bodyVisual);
      this.container.add(this.bodyPivot);
      const add = (geometry, material, parent = this.bodyVisual, cast = true) => {
        const mesh = new THREE3.Mesh(geometry, material);
        mesh.castShadow = cast;
        mesh.receiveShadow = false;
        parent.add(mesh);
        return mesh;
      };
      const shell = makeCarShellGeometry([
        { z: -2.06, w: 0.9, y0: 0.36, y1: 0.82 },
        { z: -1.35, w: 1.01, y0: 0.33, y1: 0.96 },
        { z: -0.3, w: 1.03, y0: 0.31, y1: 0.9 },
        { z: 0.75, w: 0.9, y0: 0.33, y1: 0.76 },
        { z: 1.62, w: 0.72, y0: 0.38, y1: 0.62 },
        { z: 2.12, w: 0.4, y0: 0.44, y1: 0.53 }
      ]);
      add(shell, paint);
      this._addBox(new V3(0, 0.28, 2.03), new V3(2.05, 0.08, 0.52), matte);
      this._addBox(new V3(0, 0.34, -2.05), new V3(1.9, 0.12, 0.28), matte);
      this._addBox(new V3(-0.98, 0.35, -0.18), new V3(0.22, 0.16, 2.68), matte);
      this._addBox(new V3(0.98, 0.35, -0.18), new V3(0.22, 0.16, 2.68), matte);
      this._addBox(new V3(-0.94, 0.42, 1.35), new V3(0.18, 0.18, 0.8), cream);
      this._addBox(new V3(0.94, 0.42, 1.35), new V3(0.18, 0.18, 0.8), cream);
      this._addBox(new V3(0, 0.47, 1.55), new V3(0.9, 0.04, 0.9), dark);
      add(makeCabinGeometry(), glass);
      for (const side of [-1, 1]) {
        const aPillar = this._addBox(new V3(side * 0.64, 1.08, 0.45), new V3(0.075, 0.4, 0.08), paint);
        aPillar.rotation.x = 0.68;
        this._addBox(new V3(side * 0.52, 1.2, -0.51), new V3(0.08, 0.3, 0.1), dark);
      }
      this._addBox(new V3(0, 1.28, -0.06), new V3(0.86, 0.05, 0.78), paintLight);
      this._addBox(new V3(0, 0.93, -0.58), new V3(1.1, 0.08, 0.18), paintLight);
      this._addBox(new V3(0, 1.42, -0.72), new V3(0.48, 0.16, 0.38), matte);
      const scoop = this._addBox(new V3(0, 1.27, -0.82), new V3(0.64, 0.13, 0.5), dark);
      scoop.rotation.x = -0.2;
      for (const side of [-1, 1]) {
        for (const z of [1.35, -1.36]) {
          const fender = this._addBox(new V3(side * 0.94, 0.88, z), new V3(0.48, 0.16, 1.04), paint);
          fender.rotation.z = side * -0.07;
          const lip = this._addBox(new V3(side * 1.17, 0.84, z), new V3(0.06, 0.22, 1.14), matte);
          lip.rotation.z = side * -0.13;
        }
      }
      this._addBox(new V3(-0.82, 1.2, -1.72), new V3(0.09, 0.55, 0.12), dark);
      this._addBox(new V3(0.82, 1.2, -1.72), new V3(0.09, 0.55, 0.12), dark);
      const wing = this._addBox(new V3(0, 1.47, -1.82), new V3(1.95, 0.065, 0.5), dark);
      wing.rotation.x = 0.1;
      const wingLip = this._addBox(new V3(0, 1.49, -2.03), new V3(1.95, 0.026, 0.055), paintLight);
      wingLip.rotation.x = 0.1;
      this._addBox(new V3(-1, 1.44, -1.82), new V3(0.065, 0.3, 0.56), dark);
      this._addBox(new V3(1, 1.44, -1.82), new V3(0.065, 0.3, 0.56), dark);
      this._addBox(new V3(-1, 1.57, -1.82), new V3(0.08, 0.04, 0.3), paintLight);
      this._addBox(new V3(1, 1.57, -1.82), new V3(0.08, 0.04, 0.3), paintLight);
      this._addBox(new V3(0, 1.34, -1.38), new V3(0.62, 0.06, 0.38), matte);
      for (const side of [-1, 1]) {
        this._addBox(new V3(side * 1.005, 0.72, -0.22), new V3(0.025, 0.28, 0.58), cream);
        this._addBox(new V3(side * 1.012, 0.52, 0.9), new V3(0.025, 0.1, 0.52), dark);
        const numberTex = makeNumberTexture();
        const number = new THREE3.Mesh(
          new THREE3.PlaneGeometry(0.72, 0.45),
          new THREE3.MeshBasicMaterial({ map: numberTex, transparent: true, toneMapped: false, depthWrite: false })
        );
        number.position.set(side * 1.055, 0.7, 0.25);
        number.rotation.y = side * Math.PI / 2;
        this.bodyVisual.add(number);
      }
      this.headlightMaterial = new THREE3.MeshBasicMaterial({
        color: new THREE3.Color(16771780).multiplyScalar(1.28),
        toneMapped: false
      });
      for (const side of [-1, 1]) {
        const light = new THREE3.Mesh(new THREE3.BoxGeometry(0.34, 0.075, 0.035), this.headlightMaterial);
        light.position.set(side * 0.53, 0.56, 2.11);
        light.rotation.y = side * -0.03;
        this.bodyVisual.add(light);
        this._addBox(new V3(side * 0.42, 0.45, 2.08), new V3(0.26, 0.12, 0.04), dark);
      }
      this.tailMaterial = new THREE3.MeshBasicMaterial({
        color: new THREE3.Color(16726559).multiplyScalar(1.25),
        toneMapped: false
      });
      const tail = new THREE3.Mesh(new THREE3.BoxGeometry(1.55, 0.08, 0.04), this.tailMaterial);
      tail.position.set(0, 0.76, -2.09);
      this.bodyVisual.add(tail);
      const upperTail = new THREE3.Mesh(new THREE3.BoxGeometry(1.1, 0.035, 0.035), this.tailMaterial);
      upperTail.position.set(0, 0.9, -1.94);
      this.bodyVisual.add(upperTail);
      for (const side of [-1, 1]) {
        const roundTail = new THREE3.Mesh(new THREE3.CircleGeometry(0.085, 8), this.tailMaterial);
        roundTail.position.set(side * 0.55, 0.55, -2.115);
        roundTail.rotation.y = Math.PI;
        this.bodyVisual.add(roundTail);
      }
      this._addBox(new V3(-0.36, 0.43, -2.11), new V3(0.15, 0.15, 0.18), dark);
      this._addBox(new V3(0.36, 0.43, -2.11), new V3(0.15, 0.15, 0.18), dark);
      this.flameMaterial = new THREE3.MeshBasicMaterial({
        color: new THREE3.Color(16742972).multiplyScalar(2.3),
        transparent: true,
        opacity: 0,
        blending: THREE3.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });
      this.flames = [];
      for (const side of [-1, 1]) {
        const flame = new THREE3.Mesh(new THREE3.ConeGeometry(0.12, 0.9, 6), this.flameMaterial);
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(side * 0.36, 0.42, -2.6);
        flame.scale.set(0.6, 0.1, 0.6);
        this.bodyVisual.add(flame);
        this.flames.push(flame);
      }
      this._addBox(new V3(0, 0.47, -0.45), new V3(0.82, 0.04, 1.45), dark);
      this.underglow = new THREE3.Mesh(
        new THREE3.PlaneGeometry(1.43, 3.4),
        new THREE3.MeshBasicMaterial({
          color: new THREE3.Color(COLORS.cyan).multiplyScalar(0.85),
          transparent: true,
          opacity: 0.16,
          blending: THREE3.AdditiveBlending,
          depthWrite: false,
          toneMapped: false
        })
      );
      this.underglow.rotation.x = -Math.PI / 2;
      this.underglow.position.y = 0.105;
      this.bodyVisual.add(this.underglow);
      const helmet = new THREE3.Mesh(
        new THREE3.SphereGeometry(0.19, 8, 6),
        new THREE3.MeshStandardMaterial({ color: 15196106, roughness: 0.45, metalness: 0.1, flatShading: true })
      );
      helmet.position.set(0.02, 1.13, 0.06);
      this.bodyVisual.add(helmet);
      const visor = new THREE3.Mesh(
        new THREE3.BoxGeometry(0.3, 0.12, 0.12),
        new THREE3.MeshStandardMaterial({ color: 1517365, roughness: 0.12, metalness: 0.7 })
      );
      visor.position.set(0.02, 1.13, 0.22);
      this.bodyVisual.add(visor);
      for (const side of [-1, 1]) {
        for (const z of [1.35, -1.36]) {
          const arm = this._addBox(new V3(side * 0.8, 0.43, z), new V3(0.55, 0.045, 0.08), dark, this.bodyVisual);
          arm.rotation.z = side * 0.08;
        }
      }
      this.wheels = [];
      const wheelDefs = [
        { x: -1.06, z: 1.35, front: true },
        { x: 1.06, z: 1.35, front: true },
        { x: -1.06, z: -1.36, front: false },
        { x: 1.06, z: -1.36, front: false }
      ];
      for (const def of wheelDefs) {
        const mount = new THREE3.Group();
        mount.position.set(def.x, WHEEL_RADIUS, def.z);
        this.container.add(mount);
        const steerGroup = new THREE3.Group();
        mount.add(steerGroup);
        const spinGroup = new THREE3.Group();
        steerGroup.add(spinGroup);
        const tireGeo = new THREE3.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.39, 14, 1);
        tireGeo.rotateZ(Math.PI / 2);
        const tire = new THREE3.Mesh(tireGeo, tireMat);
        tire.castShadow = true;
        spinGroup.add(tire);
        const rimGeo = new THREE3.CylinderGeometry(0.265, 0.265, 0.4, 8, 1);
        rimGeo.rotateZ(Math.PI / 2);
        const rim = new THREE3.Mesh(rimGeo, rimMat);
        spinGroup.add(rim);
        const brakeGeo = new THREE3.CylinderGeometry(0.145, 0.145, 0.405, 8, 1);
        brakeGeo.rotateZ(Math.PI / 2);
        const brake = new THREE3.Mesh(brakeGeo, brakeMat);
        spinGroup.add(brake);
        const outboard = def.x > 0 ? 0.223 : -0.223;
        const rimFace = new THREE3.Mesh(
          new THREE3.CylinderGeometry(0.205, 0.205, 0.03, 10),
          dark
        );
        rimFace.rotation.z = Math.PI / 2;
        rimFace.position.x = outboard;
        spinGroup.add(rimFace);
        for (let i = 0; i < 6; i++) {
          const spoke = new THREE3.Mesh(
            new THREE3.BoxGeometry(0.028, 0.4, 0.065),
            rimMat
          );
          spoke.position.set(outboard + (def.x > 0 ? 0.012 : -0.012), 0, 0);
          spoke.rotation.x = i / 6 * TWO_PI;
          spinGroup.add(spoke);
        }
        const wheelRing = new THREE3.Mesh(
          new THREE3.TorusGeometry(0.282, 0.026, 4, 16),
          new THREE3.MeshBasicMaterial({
            color: new THREE3.Color(16755565).multiplyScalar(1.45),
            toneMapped: false
          })
        );
        wheelRing.rotation.y = Math.PI / 2;
        wheelRing.position.x = outboard + (def.x > 0 ? 0.025 : -0.025);
        spinGroup.add(wheelRing);
        const hub = new THREE3.Mesh(
          new THREE3.CylinderGeometry(0.075, 0.075, 0.43, 6),
          dark
        );
        hub.rotation.z = Math.PI / 2;
        spinGroup.add(hub);
        this.wheels.push({
          mount,
          steerGroup,
          spinGroup,
          front: def.front,
          x: def.x,
          z: def.z,
          phase: def.x > 0 ? 1 : -1,
          baseY: WHEEL_RADIUS
        });
      }
      const antenna = new THREE3.Mesh(
        new THREE3.CylinderGeometry(0.012, 0.018, 0.65, 4),
        dark
      );
      antenna.position.set(-0.55, 1.45, -0.9);
      antenna.rotation.z = 0.15;
      this.bodyVisual.add(antenna);
      const antennaTip = new THREE3.Mesh(
        new THREE3.SphereGeometry(0.035, 5, 4),
        new THREE3.MeshBasicMaterial({ color: COLORS.cyan, toneMapped: false })
      );
      antennaTip.position.set(-0.59, 1.76, -0.9);
      this.bodyVisual.add(antennaTip);
      for (let i = -1; i <= 1; i++) {
        const fin = this._addBox(
          new V3(i * 0.34, 0.33, -1.98),
          new V3(0.03, 0.13, 0.34),
          matte
        );
        fin.rotation.x = 0.05;
      }
      for (const side of [-1, 1]) {
        const exhaust = new THREE3.Mesh(
          new THREE3.CylinderGeometry(0.075, 0.09, 0.24, 6),
          dark
        );
        exhaust.rotation.x = Math.PI / 2;
        exhaust.position.set(side * 0.36, 0.46, -2.16);
        this.bodyVisual.add(exhaust);
        const exhaustGlow = new THREE3.Mesh(
          new THREE3.CircleGeometry(0.053, 6),
          new THREE3.MeshBasicMaterial({ color: new THREE3.Color(16746311).multiplyScalar(1.5), toneMapped: false })
        );
        exhaustGlow.position.set(side * 0.36, 0.46, -2.285);
        exhaustGlow.rotation.y = Math.PI;
        this.bodyVisual.add(exhaustGlow);
      }
      this._addBox(new V3(0, 0.35, -2.1), new V3(1.35, 0.05, 0.055), paintLight);
      for (const side of [-1, 1]) {
        this._addBox(new V3(side * 0.86, 0.61, -0.84), new V3(0.16, 0.26, 0.52), dark);
        this._addBox(new V3(side * 0.94, 0.628, -0.84), new V3(0.025, 0.13, 0.4), paintLight);
        this._addBox(new V3(side * 0.5, 1.01, 0.72), new V3(0.13, 0.08, 0.13), dark);
        this._addBox(new V3(side * 0.62, 1.03, 0.76), new V3(0.18, 0.045, 0.08), paintLight);
        this._addBox(new V3(side * 1.04, 0.31, 0.15), new V3(0.025, 0.05, 1.55), new THREE3.MeshBasicMaterial({
          color: new THREE3.Color(7795421).multiplyScalar(1.2),
          toneMapped: false
        }));
      }
      const roofFin = this._addBox(new V3(0, 1.34, -0.92), new V3(0.055, 0.24, 0.72), paintLight);
      roofFin.rotation.x = -0.24;
      for (const side of [-1, 1]) {
        const hoop = this._addBox(new V3(side * 0.53, 1.18, -0.5), new V3(0.07, 0.32, 0.11), paintLight);
        hoop.rotation.z = side * -0.14;
        this._addBox(new V3(side * 0.4, 1.34, -0.52), new V3(0.08, 0.08, 0.22), dark);
        const tailLamp = this._addBox(new V3(side * 0.61, 0.63, -2.095), new V3(0.22, 0.12, 0.025), this.tailMaterial);
        tailLamp.castShadow = false;
      }
      this._addBox(new V3(0, 1.365, -0.49), new V3(0.85, 0.07, 0.1), cream);
      this._addBox(new V3(0, 1.12, -0.62), new V3(0.38, 0.18, 0.22), dark);
      for (let i = 0; i < 3; i++) {
        this._addBox(new V3(0, 0.97 - i * 0.055, -1.2 - i * 0.14), new V3(0.72, 0.02, 0.2), matte);
      }
      const hoodStripe = this._addBox(new V3(0, 0.795, 1.25), new V3(0.19, 0.018, 1.38), cream);
      hoodStripe.rotation.x = -0.055;
      this._addBox(new V3(-0.39, 0.735, 1.12), new V3(0.36, 0.025, 0.18), dark);
      this._addBox(new V3(0.39, 0.735, 1.12), new V3(0.36, 0.025, 0.18), dark);
      const frontCanardL = this._addBox(new V3(-0.91, 0.46, 1.96), new V3(0.38, 0.035, 0.25), paintLight);
      frontCanardL.rotation.z = -0.08;
      const frontCanardR = this._addBox(new V3(0.91, 0.46, 1.96), new V3(0.38, 0.035, 0.25), paintLight);
      frontCanardR.rotation.z = 0.08;
      for (const side of [-1, 1]) {
        for (const z of [1.35, -1.36]) {
          const rod = new THREE3.Mesh(new THREE3.CylinderGeometry(0.025, 0.03, 0.62, 5), dark);
          rod.position.set(side * 0.88, 0.48, z);
          rod.rotation.z = side * 0.52;
          rod.rotation.x = z > 0 ? -0.2 : 0.2;
          this.bodyVisual.add(rod);
        }
      }
      this._mergeBodyMeshes();
      this.bodyVisual.traverse((obj) => {
        if (obj.isMesh) obj.castShadow = true;
      });
    }
    _mergeBodyMeshes() {
      if (!this.bodyVisual) return;
      const skip = new Set([...this.flames || [], this.underglow].filter(Boolean));
      const groups = /* @__PURE__ */ new Map();
      for (const child of this.bodyVisual.children) {
        if (!child.isMesh || skip.has(child)) continue;
        if (!groups.has(child.material)) groups.set(child.material, []);
        groups.get(child.material).push(child);
      }
      let mergedCount = 0;
      for (const [material, meshes] of groups) {
        if (meshes.length < 2) continue;
        const parts = meshes.map((mesh) => {
          mesh.updateMatrix();
          let geometry = mesh.geometry.clone();
          if (geometry.index) {
            const nonIndexed = geometry.toNonIndexed();
            geometry.dispose();
            geometry = nonIndexed;
          }
          for (const name of Object.keys(geometry.attributes)) {
            if (!["position", "normal", "uv"].includes(name)) geometry.deleteAttribute(name);
          }
          if (!geometry.attributes.normal) geometry.computeVertexNormals();
          if (!geometry.attributes.uv) {
            const count = geometry.attributes.position.count;
            geometry.setAttribute("uv", new THREE3.Float32BufferAttribute(new Float32Array(count * 2), 2));
          }
          geometry.clearGroups();
          geometry.applyMatrix4(mesh.matrix);
          return geometry;
        });
        const mergedGeometry = mergeGeometries3(parts, false);
        parts.forEach((geometry) => geometry.dispose());
        if (!mergedGeometry) continue;
        mergedGeometry.computeBoundingSphere();
        const mergedMesh = new THREE3.Mesh(mergedGeometry, material);
        mergedMesh.castShadow = meshes.some((mesh) => mesh.castShadow);
        mergedMesh.receiveShadow = false;
        for (const mesh of meshes) {
          this.bodyVisual.remove(mesh);
          mesh.geometry.dispose();
        }
        this.bodyVisual.add(mergedMesh);
        mergedCount += 1;
      }
      if (mergedCount > 0) {
        this.bodyVisual.updateMatrixWorld();
      }
    }
    _addBox(position, size, material, parent = this.bodyVisual) {
      const geometry = new THREE3.BoxGeometry(size.x, size.y, size.z);
      const mesh = new THREE3.Mesh(geometry, material);
      mesh.position.copy(position);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    }
    _buildShadow() {
      const texture = makeContactShadowTexture();
      this.shadow = new THREE3.Mesh(
        new THREE3.PlaneGeometry(4.2, 6.5),
        new THREE3.MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          toneMapped: false,
          blending: THREE3.NormalBlending
        })
      );
      this.shadow.renderOrder = 1;
      this.scene.add(this.shadow);
      this.roadGlow = new THREE3.Mesh(
        new THREE3.PlaneGeometry(5.6, 8.4),
        new THREE3.MeshBasicMaterial({
          map: makeGlowTexture(),
          color: new THREE3.Color(6488041).multiplyScalar(0.85),
          transparent: true,
          opacity: 0.16,
          blending: THREE3.AdditiveBlending,
          depthWrite: false,
          toneMapped: false
        })
      );
      this.roadGlow.renderOrder = 2;
      this.scene.add(this.roadGlow);
    }
    placeAt(s, options = {}) {
      const { speed = 0, lateral = 0, boost = null, takeoff = false } = options;
      this.s = clamp(s, 0, this.track.totalLength - 0.5);
      this.speed = speed;
      this.lateral = lateral;
      this.lateralVel = 0;
      this.boostMeter = boost ?? this.boostMeter;
      this.courseHeading = 0;
      this.steer = 0;
      this.visualYaw = 0;
      this.inAir = false;
      this.grounded = true;
      this.crashed = false;
      this.crashReason = null;
      this.finished = false;
      this.airTime = 0;
      this.airWorldY = 0;
      this.airVelY = 0;
      this.currentGap = null;
      this.gapCrossedEnd = false;
      this.airPitch = 0;
      this.visualRoll = 0;
      this.visualPitch = 0;
      this.visualRollVel = 0;
      this.visualPitchVel = 0;
      this.heave = 0;
      this.heaveVel = 0;
      this.suspensionVel.fill(0);
      this.wheelSpin = 0;
      this.frame = this.track.getFrame(this.s);
      this._applyPose(0);
      this._updateShadow(0);
      this.updateVisual(0.016, { throttle: 0, brake: 0, steer: 0, drift: false, boost: false });
    }
    step(dt, input, options = {}) {
      if (dt <= 0) return;
      this.events.length = 0;
      const controlsEnabled = options.controlsEnabled !== false;
      this.controlsEnabled = controlsEnabled;
      this.throttle = controlsEnabled ? clamp(input.throttle || 0, 0, 1) : 0;
      this.brake = controlsEnabled ? clamp(input.brake || 0, 0, 1) : 0;
      const steerInput = controlsEnabled ? clamp(input.steer || 0, -1, 1) : 0;
      const boostHeld = controlsEnabled && !!input.boost;
      const driftHeld = controlsEnabled && !!input.drift;
      this.wallCooldown = Math.max(0, this.wallCooldown - dt);
      this.cameraShake = damp(this.cameraShake, 0, 3.8, dt);
      this.impactKick = damp(this.impactKick, 0, 3.2, dt);
      this.oldSpeed = this.speed;
      this.oldLatVel = this.lateralVel;
      if (this.crashed) {
        this.speed = damp(this.speed, 0, 1.3, dt);
        this.lateralVel = damp(this.lateralVel, 0, 2, dt);
        this.s = clamp(this.s + this.speed * dt, 0, this.track.totalLength - 1);
        this.frame = this.track.getFrame(this.s);
        this._applyPose(dt);
        this.updateVisual(dt, input);
        this._updateShadow(dt);
        return;
      }
      const canUseBoost = this.boostMeter > 1 && !this.boostLock && !this.inAir;
      this.boosting = boostHeld && canUseBoost && this.grounded;
      if (this.boosting) {
        this.boostMeter = Math.max(0, this.boostMeter - 25 * dt);
        if (this.boostMeter <= 0) this.boostLock = true;
      } else {
        const regen = this.drifting ? 9.5 : 3.2;
        this.boostMeter = Math.min(100, this.boostMeter + regen * dt);
        if (this.boostLock && this.boostMeter > 14) this.boostLock = false;
      }
      this.boostingVisual = damp(this.boostingVisual, this.boosting ? 1 : 0, this.boosting ? 8 : 3, dt);
      if (this.inAir) {
        this._updateAir(dt, steerInput, driftHeld);
        this.updateVisual(dt, input);
        this._updateShadow(dt);
        this.topSpeed = Math.max(this.topSpeed, this.speed);
        return;
      }
      const frame = this.frame;
      const previousS = this.s;
      const throttleForce = this.throttle * (18.5 + (this.boosting ? 24 : 0)) * (1 - Math.pow(this.speed / (this.boosting ? BOOST_MAX : ENGINE_MAX), 2.15));
      const slopeForce = -DRIVE_GRAVITY * frame.tangent.y;
      const brakeForce = this.brake * (this.speed > 0 ? 36 : 0);
      const rolling = this.throttle > 0.02 ? 0.26 : 1.6;
      const aeroDrag = this.speed * (0.02 + this.speed * 21e-4);
      let longitudinal = throttleForce + slopeForce - brakeForce - rolling - aeroDrag;
      if (!this.controlsEnabled) {
        longitudinal = slopeForce - rolling * 1.4 - aeroDrag;
      }
      if (this.boosting) longitudinal += 7.5;
      if (this.speed < 0.05 && this.throttle < 0.02 && this.brake < 0.02) {
        longitudinal = 0;
        this.speed = 0;
      }
      this.speed = Math.max(0, this.speed + longitudinal * dt);
      const maxAllowed = this.boosting ? BOOST_MAX + 3 : ENGINE_MAX;
      if (this.speed > maxAllowed) {
        this.speed = damp(this.speed, maxAllowed, 4.5, dt);
      }
      this.steer = damp(this.steer, steerInput, 9.5, dt);
      const speedFactor = clamp(this.speed / 16, 0, 1);
      const driftIntent = driftHeld && this.speed > 9;
      this.drifting = driftIntent && (Math.abs(this.steer) > 0.06 || Math.abs(this.courseHeading) > 0.06);
      const yawCapacity = (2.1 + clamp(this.speed / 70, 0, 1) * 0.18) * (this.drifting ? 1.28 : 1);
      this.courseHeading += this.steer * yawCapacity * speedFactor * dt;
      this.courseHeading = clamp(this.courseHeading, -1.18, 1.18);
      this.lateralVel = this.speed * Math.sin(this.courseHeading);
      this.lateral += this.lateralVel * dt;
      const limit = CAR_LATERAL_LIMIT - 0.02;
      if (Math.abs(this.lateral) > limit) {
        const side = Math.sign(this.lateral);
        const impact = Math.abs(this.lateralVel);
        this.lateral = side * limit;
        this.lateralVel = this.speed * Math.sin(this.courseHeading);
        if (impact > 1.25 && this.wallCooldown <= 0) {
          this.collisionCount += 1;
          this.wallCooldown = 0.12;
          this.speed *= clamp(1 - impact * 0.012, 0.72, 0.98);
          this.cameraShake = Math.max(this.cameraShake, clamp(impact * 0.018, 0.08, 0.4));
          this.impactKick = Math.max(this.impactKick, clamp(impact * 0.015, 0.03, 0.28));
          this.visualRollVel += side * impact * 0.022;
          this.events.push({
            type: "wall",
            intensity: impact,
            side,
            s: this.s
          });
        }
      }
      const lateralMetric = Math.max(0.55, 1 - frame.curvature * this.lateral);
      const progressDistance = this.speed * Math.cos(this.courseHeading) * dt / lateralMetric;
      this.courseHeading -= frame.curvature * progressDistance;
      this.courseHeading = clamp(this.courseHeading, -1.18, 1.18);
      this.lateralVel = this.speed * Math.sin(this.courseHeading);
      let newS = previousS + Math.max(0, progressDistance);
      const crossedPadIndex = this.track.boostPads.findIndex(
        (pad) => previousS < pad.s && newS >= pad.s
      );
      if (crossedPadIndex >= 0) {
        const pad = this.track.boostPads[crossedPadIndex];
        this._applyTrackBoost(pad);
        this.events.push({ type: "boostPad", pad, s: pad.s });
      }
      const gap = this._findGapCrossing(previousS, newS);
      if (gap) {
        this._launch(gap);
        newS = gap.startS;
      }
      this.s = clamp(newS, 0, this.track.totalLength - 0.2);
      this.frame = this.track.getFrame(this.s);
      this._updateWheelSurface(dt);
      this._applyPose(dt);
      if (this.s >= this.track.totalLength - 1) {
        this.speed = 0;
      }
      this.updateVisual(dt, input);
      this._updateShadow(dt);
      this.topSpeed = Math.max(this.topSpeed, this.speed);
      if (this.drifting && this.grounded) {
        this.driftTime += dt;
        this.totalDriftTime += dt;
      } else {
        this.driftTime = 0;
      }
    }
    _findGapCrossing(previousS, newS) {
      for (const gap of this.track.gaps) {
        if (previousS < gap.startS - 0.02 && newS >= gap.startS) return gap;
      }
      return null;
    }
    _launch(gap) {
      const launchFrame = this.track.getFrame(gap.startS);
      this.inAir = true;
      this.grounded = false;
      this.currentGap = gap;
      this.airTime = 0;
      this.s = gap.startS;
      this.frame = launchFrame;
      this.airWorldY = launchFrame.pos.y + RIDE_HEIGHT + (this.lateral > 0 ? 0 : 0);
      this.airVelY = this.speed * launchFrame.tangent.y + 0.45;
      this.gapCrossedEnd = false;
      this.drifting = false;
      this.airPitch = clamp(-Math.atan2(this.airVelY, Math.max(10, this.speed)) * 0.45, -0.28, 0.24);
      this.events.push({
        type: "jump",
        intensity: clamp(this.speed / 65, 0.3, 1.25),
        gap,
        s: this.s
      });
      this.cameraShake = Math.max(this.cameraShake, 0.1);
    }
    _updateAir(dt, steerInput, driftHeld) {
      this.airTime += dt;
      this.throttle = 0;
      this.brake = 0;
      this.boosting = false;
      this.drifting = false;
      this.steer = damp(this.steer, steerInput, 4.5, dt);
      this.courseHeading += this.steer * 0.9 * clamp(this.speed / 28, 0.2, 1) * dt;
      this.courseHeading = clamp(this.courseHeading, -1, 1);
      this.lateralVel = this.speed * Math.sin(this.courseHeading);
      this.lateral += this.lateralVel * dt;
      const lateralLimit = CAR_LATERAL_LIMIT + 1.2;
      if (Math.abs(this.lateral) > lateralLimit) {
        this.lateral = Math.sign(this.lateral) * lateralLimit;
        this.lateralVel = 0;
      }
      this.speed = Math.max(0, this.speed - (0.1 + this.speed * 0.018) * dt);
      const previousS = this.s;
      let newS = previousS + this.speed * Math.cos(this.courseHeading) * dt;
      this.airVelY -= AIR_GRAVITY * dt;
      this.airWorldY += this.airVelY * dt;
      const gap = this.currentGap;
      if (!gap) {
        this._land(this.s);
        return;
      }
      if (!this.gapCrossedEnd && newS >= gap.endS) {
        const endFrame = this.track.getFrame(gap.endS);
        const deckY = endFrame.pos.y + RIDE_HEIGHT;
        this.gapCrossedEnd = true;
        if (this.airWorldY < deckY - 0.9) {
          this.crash("broken-edge");
          return;
        }
        if (this.airWorldY <= deckY + 0.08 && this.airVelY < 0.5) {
          this.s = gap.endS;
          this._land(gap.endS);
          return;
        }
      }
      this.s = clamp(newS, 0, this.track.totalLength - 0.2);
      this.frame = this.track.getFrame(this.s);
      if (this.gapCrossedEnd && this.track.isSolid(this.s)) {
        const surfaceY = this.frame.pos.y + RIDE_HEIGHT;
        if (this.airWorldY <= surfaceY && this.airVelY <= 0) {
          this.airWorldY = surfaceY;
          this._land(this.s);
          return;
        }
        if (this.airWorldY < surfaceY - 2.2) {
          this.crash("missed-landing");
          return;
        }
      }
      if (!this.track.isSolid(this.s)) {
        const floor = Math.min(this.frame.pos.y - 18, -40);
        if (this.airWorldY < floor) {
          this.crash("fell");
          return;
        }
      }
      if (this.airTime > 6.5 || this.s > this.track.totalLength - 3) {
        this.crash("out-of-bounds");
        return;
      }
      this.airPitch = damp(
        this.airPitch,
        clamp(-Math.atan2(this.airVelY, Math.max(10, this.speed)) * 0.6, -0.4, 0.32),
        4.4,
        dt
      );
      this.suspensions[0] = damp(this.suspensions[0], -0.04, 6, dt);
      this.suspensions[1] = damp(this.suspensions[1], -0.04, 6, dt);
      this.suspensions[2] = damp(this.suspensions[2], -0.06, 6, dt);
      this.suspensions[3] = damp(this.suspensions[3], -0.06, 6, dt);
      this.lateralVel = clamp(this.lateralVel, -18, 18);
      this._applyPose(dt);
    }
    _land(targetS) {
      const impact = Math.max(0, -this.airVelY);
      this.s = clamp(targetS, 0, this.track.totalLength - 0.2);
      this.frame = this.track.getFrame(this.s);
      this.inAir = false;
      this.grounded = true;
      this.currentGap = null;
      this.gapCrossedEnd = false;
      this.airTime = 0;
      this.airVelY = 0;
      this.airPitch = 0;
      this.landingImpact = impact;
      this.suspensionVel[0] += impact * 0.12;
      this.suspensionVel[1] += impact * 0.12;
      this.suspensionVel[2] += impact * 0.16;
      this.suspensionVel[3] += impact * 0.16;
      this.heaveVel -= impact * 0.055;
      this.speed *= clamp(1 - impact * 45e-4, 0.86, 1);
      this.cameraShake = Math.max(this.cameraShake, clamp(impact * 0.012, 0.06, 0.55));
      if (impact > 1.5) {
        this.events.push({
          type: "land",
          intensity: impact,
          s: this.s
        });
      }
      this.s = clamp(this.s + 0.01, 0, this.track.totalLength - 0.2);
    }
    _applyTrackBoost(pad) {
      this.boostMeter = Math.min(100, this.boostMeter + 34);
      this.speed = Math.max(this.speed, pad.strength);
      this.boostingVisual = Math.max(this.boostingVisual, 1.15);
      this.cameraShake = Math.max(this.cameraShake, 0.13);
    }
    crash(reason) {
      if (this.crashed) return;
      this.crashed = true;
      this.crashReason = reason;
      this.inAir = false;
      this.speed *= 0.3;
      this.cameraShake = Math.max(this.cameraShake, 0.75);
      this.events.push({ type: "crash", reason, s: this.s });
    }
    recoverAt(frame, options = {}) {
      const s = frame.s;
      const speed = options.speed ?? 0;
      this.placeAt(s, {
        speed,
        lateral: 0,
        boost: options.boost ?? this.boostMeter
      });
      this.events.push({ type: "respawn", s });
    }
    _updateWheelSurface(dt) {
      const speed = this.speed;
      const amplitude = clamp(speed / 65, 0, 1) * 0.038;
      const leftSurface = fbm11(this.s * 0.64 + 11.3, 2) * amplitude;
      const rightSurface = fbm11(this.s * 0.64 + 38.9, 2) * amplitude;
      const load = this.steer * clamp(this.lateralVel / 9, -1, 1);
      const targets = [
        leftSurface + load * 0.022,
        rightSurface - load * 0.022,
        leftSurface * 0.8 - load * 0.018,
        rightSurface * 0.8 + load * 0.018
      ];
      const k = this.landingImpact > 1 ? 105 : 130;
      const damping = 14;
      for (let i = 0; i < 4; i++) {
        const target = this.drifting ? targets[i] * 1.5 : targets[i];
        this.suspensionVel[i] += ((target - this.suspensions[i]) * k - this.suspensionVel[i] * damping) * dt;
        this.suspensions[i] += this.suspensionVel[i] * dt;
        this.suspensions[i] = clamp(this.suspensions[i], -0.16, 0.14);
      }
      this.landingImpact = damp(this.landingImpact, 0, 2.5, dt);
    }
    _applyPose(dt) {
      const frame = this.frame;
      if (!frame) return;
      const driftVisual = this.drifting ? this.steer * 0.16 * clamp(this.speed / 45, 0, 1) : 0;
      const targetYaw = clamp(this.courseHeading + driftVisual, -1.3, 1.3);
      this.visualYaw = damp(this.visualYaw, targetYaw, this.grounded ? 14 : 5.5, dt);
      _up.copy(frame.up);
      _fwd.copy(frame.tangent).applyAxisAngle(_up, this.visualYaw).normalize();
      _right.crossVectors(_up, _fwd).normalize();
      _mBasis.makeBasis(_right, _up, _fwd);
      _qBasis.setFromRotationMatrix(_mBasis);
      if (!this.grounded) {
        const pitch = clamp(this.airPitch, -0.4, 0.32);
        _qAir.setFromAxisAngle(new V3(1, 0, 0), pitch);
        _qBasis.multiply(_qAir);
      }
      this.container.quaternion.copy(_qBasis);
      if (this.inAir) {
        this.container.position.set(
          frame.pos.x,
          this.airWorldY,
          frame.pos.z
        ).addScaledVector(frame.right, this.lateral);
      } else {
        this.container.position.copy(frame.pos).addScaledVector(frame.right, this.lateral).addScaledVector(frame.up, RIDE_HEIGHT);
      }
      const displaySpeed = Math.hypot(this.speed, this.lateralVel);
      this.wheelSpin -= displaySpeed / WHEEL_RADIUS * dt;
      for (let i = 0; i < this.wheels.length; i++) {
        const wheel = this.wheels[i];
        const suspension = this.suspensions[i] || 0;
        wheel.mount.position.y = wheel.baseY - suspension * 0.6;
        wheel.steerGroup.rotation.y = wheel.front ? this.steer * 0.58 : 0;
        wheel.spinGroup.rotation.x = this.wheelSpin;
      }
      if (this.bodyPivot) {
        this.bodyPivot.position.y = 0.68 + this.heave;
        this.bodyPivot.rotation.x = this.visualPitch;
        this.bodyPivot.rotation.z = this.visualRoll;
      }
    }
    _updateShadow(dt) {
      if (!this.shadow || !this.frame) return;
      const frame = this.frame;
      const airHeight = this.inAir ? Math.max(0, this.airWorldY - (frame.pos.y + RIDE_HEIGHT)) : 0;
      const scale = 1 + clamp(airHeight / 26, 0, 0.8);
      const opacity = 0.78 * (1 - clamp(airHeight / 34, 0, 0.72));
      this.shadow.scale.setScalar(scale);
      this.shadow.material.opacity = opacity;
      this.shadow.position.copy(frame.pos).addScaledVector(frame.right, this.lateral).addScaledVector(frame.up, 0.056);
      _up.copy(frame.up);
      _fwd.copy(frame.tangent);
      _right.crossVectors(_up, _fwd).normalize();
      _mBasis.makeBasis(_right, _up, _fwd);
      this.shadow.quaternion.setFromRotationMatrix(_mBasis).multiply(_qTilt);
      if (this.inAir) {
        this.shadow.scale.set(scale, scale, scale);
      }
      if (this.roadGlow) {
        this.roadGlow.position.copy(frame.pos).addScaledVector(frame.right, this.lateral).addScaledVector(frame.up, 0.06);
        this.roadGlow.quaternion.copy(this.shadow.quaternion);
        this.roadGlow.scale.set(scale, scale, scale);
        const boost = this.boostingVisual || 0;
        this.roadGlow.material.opacity = (0.12 + clamp(this.speed / 75, 0, 1) * 0.13 + boost * 0.14) * (1 - clamp(airHeight / 26, 0, 0.75));
      }
    }
    updateVisual(dt, input = {}) {
      if (!this.bodyPivot) return;
      const speedRatio = clamp(this.speed / ENGINE_MAX, 0, 1.25);
      const longAccel = (this.speed - this.oldSpeed) / Math.max(dt, 1e-4);
      const latAccel = (this.lateralVel - this.oldLatVel) / Math.max(dt, 1e-4);
      const pitchTarget = this.inAir ? this.airPitch * 0.55 : clamp(-longAccel * 72e-4, -0.09, 0.12) + this.brake * 0.04;
      const rollTarget = this.inAir ? clamp(-this.steer * 0.045 + this.lateralVel * 6e-3, -0.12, 0.12) : clamp(latAccel * 32e-4 + this.steer * speedRatio * 0.062, -0.16, 0.16);
      const pitchSpring = 78;
      const rollSpring = 84;
      const damping = 15;
      this.visualPitchVel += ((pitchTarget - this.visualPitch) * pitchSpring - this.visualPitchVel * damping) * dt;
      this.visualPitch += this.visualPitchVel * dt;
      this.visualPitch = clamp(this.visualPitch, -0.18, 0.2);
      this.visualRollVel += ((rollTarget - this.visualRoll) * rollSpring - this.visualRollVel * damping) * dt;
      this.visualRoll += this.visualRollVel * dt;
      this.visualRoll = clamp(this.visualRoll, -0.24, 0.24);
      const targetHeave = -((this.suspensions[0] + this.suspensions[1] + this.suspensions[2] + this.suspensions[3]) * 0.02) + Math.sin(performance.now() * 0.017) * this.throttle * 15e-4 * speedRatio;
      this.heaveVel += ((targetHeave - this.heave) * 95 - this.heaveVel * 12) * dt;
      this.heave += this.heaveVel * dt;
      this.heave = clamp(this.heave, -0.14, 0.08);
      if (this.headlightMaterial) {
        this.headlightMaterial.color.setRGB(2.1, 1.82, 1.3);
      }
      if (this.tailMaterial) {
        const braking = this.brake > 0.05 || !this.controlsEnabled;
        this.tailMaterial.color.setHex(16726559).multiplyScalar(braking ? 2.1 : 1.2);
      }
      if (this.flames) {
        const active = this.boostingVisual;
        this.flameMaterial.opacity = active > 0.04 ? clamp(active, 0, 1) * 0.9 : 0;
        for (let i = 0; i < this.flames.length; i++) {
          const f = this.flames[i];
          const flicker = 0.86 + Math.sin(performance.now() * 0.045 + i * 2.1) * 0.16;
          f.scale.set(0.6 + active * 0.22, 0.15 + active * 1.15 * flicker, 0.6 + active * 0.22);
        }
      }
      if (this.underglow) {
        this.underglow.material.opacity = 0.045 + speedRatio * 0.08 + (this.boosting ? 0.08 : 0);
      }
      if (this.bodyPivot) {
        this.bodyPivot.rotation.x = this.visualPitch;
        this.bodyPivot.rotation.z = this.visualRoll;
        this.bodyPivot.position.y = 0.68 + this.heave;
      }
    }
    gear() {
      const speed = this.speed;
      if (speed < 0.4) return "N";
      const ratio = clamp(speed / ENGINE_MAX, 0, 1);
      return String(clamp(1 + Math.floor(ratio * 5.4), 1, 6));
    }
    getDisplayedSpeed() {
      return Math.hypot(this.speed, this.lateralVel * 0.45) * 3.6;
    }
    getSpeedRatio() {
      return clamp(this.speed / BOOST_MAX, 0, 1);
    }
    getSlip() {
      return this.visualYaw;
    }
    getDriftIntensity() {
      if (!this.drifting) return 0;
      return clamp(Math.abs(this.lateralVel) / 7 + Math.abs(this.steer) * 0.45, 0, 1);
    }
    getBoostIntensity() {
      return this.boostingVisual;
    }
    consumeEvents() {
      const out = this.events.slice();
      this.events.length = 0;
      return out;
    }
  };

  // effects.js
  var THREE4 = GalleryEngine;
  var _world = new THREE4.Vector3();
  var _wheel = new THREE4.Vector3();
  var _forward = new THREE4.Vector3();
  var _up2 = new THREE4.Vector3();
  var _right2 = new THREE4.Vector3();
  var _qPlane = new THREE4.Quaternion().setFromAxisAngle(new THREE4.Vector3(1, 0, 0), -Math.PI / 2);
  var PointParticles = class {
    constructor(scene, {
      capacity = 400,
      blending = THREE4.NormalBlending,
      depthWrite = false,
      depthTest = true,
      softness = 1.9,
      fog = true
    } = {}) {
      this.capacity = capacity;
      this.index = 0;
      this.scene = scene;
      this.softness = softness;
      this.fog = fog;
      this.data = new Array(capacity).fill(null).map(() => ({
        active: false,
        px: 0,
        py: 0,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size0: 0.2,
        size1: 0.5,
        r: 1,
        g: 1,
        b: 1,
        alpha0: 0.5,
        drag: 1,
        gravity: 0,
        fade: 1.3
      }));
      const positions = new Float32Array(capacity * 3);
      const sizes = new Float32Array(capacity);
      const alphas = new Float32Array(capacity);
      const colors = new Float32Array(capacity * 3);
      const geometry = new THREE4.BufferGeometry();
      geometry.setAttribute("position", new THREE4.BufferAttribute(positions, 3));
      geometry.setAttribute("aSize", new THREE4.BufferAttribute(sizes, 1));
      geometry.setAttribute("aAlpha", new THREE4.BufferAttribute(alphas, 1));
      geometry.setAttribute("aColor", new THREE4.BufferAttribute(colors, 3));
      geometry.attributes.position.setUsage(THREE4.DynamicDrawUsage);
      geometry.attributes.aSize.setUsage(THREE4.DynamicDrawUsage);
      geometry.attributes.aAlpha.setUsage(THREE4.DynamicDrawUsage);
      geometry.attributes.aColor.setUsage(THREE4.DynamicDrawUsage);
      geometry.setDrawRange(0, capacity);
      this.geometry = geometry;
      this.material = new THREE4.ShaderMaterial({
        transparent: true,
        depthWrite,
        depthTest,
        blending,
        uniforms: {
          uScale: { value: 240 },
          uFogDensity: { value: 108e-5 },
          uFogColor: { value: new THREE4.Color(13144202) },
          uSoftness: { value: softness },
          uFogEnabled: { value: fog ? 1 : 0 }
        },
        vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        attribute vec3 aColor;
        uniform float uScale;
        varying float vAlpha;
        varying vec3 vColor;
        varying float vDepth;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = max(1.0, aSize * (uScale / max(1.0, -mv.z)));
          gl_Position = projectionMatrix * mv;
          vAlpha = aAlpha;
          vColor = aColor;
          vDepth = -mv.z;
        }
      `,
        fragmentShader: `
        varying float vAlpha;
        varying vec3 vColor;
        varying float vDepth;
        uniform float uSoftness;
        uniform float uFogDensity;
        uniform vec3 uFogColor;
        uniform float uFogEnabled;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p) * 2.0;
          if (d > 1.0) discard;
          float alpha = pow(1.0 - d, uSoftness) * vAlpha;
          if (alpha < 0.002) discard;
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
          vec3 col = mix(vColor, uFogColor, fogFactor * uFogEnabled);
          gl_FragColor = vec4(col, alpha * (1.0 - fogFactor * uFogEnabled * 0.55));
        }
      `
      });
      this.points = new THREE4.Points(geometry, this.material);
      this.points.frustumCulled = false;
      this.points.renderOrder = 6;
      scene.add(this.points);
      this.clear();
    }
    clear() {
      for (const p of this.data) p.active = false;
      const alpha = this.geometry.attributes.aAlpha;
      alpha.array.fill(0);
      alpha.needsUpdate = true;
    }
    spawn({
      x,
      y,
      z,
      vx = 0,
      vy = 0,
      vz = 0,
      life = 1,
      size0 = 0.2,
      size1 = 0.7,
      color = 16777215,
      alpha = 0.6,
      drag = 1.4,
      gravity = 0,
      fade = 1.2
    }) {
      const p = this.data[this.index];
      this.index = (this.index + 1) % this.capacity;
      p.active = true;
      p.px = x;
      p.py = y;
      p.pz = z;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.life = life;
      p.maxLife = life;
      p.size0 = size0;
      p.size1 = size1;
      p.alpha0 = alpha;
      p.drag = drag;
      p.gravity = gravity;
      p.fade = fade;
      const c = new THREE4.Color(color);
      p.r = c.r;
      p.g = c.g;
      p.b = c.b;
      return p;
    }
    update(dt, viewportScale = 240) {
      this.material.uniforms.uScale.value = viewportScale;
      const positions = this.geometry.attributes.position.array;
      const sizes = this.geometry.attributes.aSize.array;
      const alphas = this.geometry.attributes.aAlpha.array;
      const colors = this.geometry.attributes.aColor.array;
      for (let i = 0; i < this.capacity; i++) {
        const p = this.data[i];
        const i3 = i * 3;
        if (!p.active) {
          alphas[i] = 0;
          continue;
        }
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          alphas[i] = 0;
          continue;
        }
        const t = 1 - p.life / p.maxLife;
        p.vy += p.gravity * dt;
        const drag = Math.exp(-p.drag * dt);
        p.vx *= drag;
        p.vy *= drag;
        p.vz *= drag;
        p.px += p.vx * dt;
        p.py += p.vy * dt;
        p.pz += p.vz * dt;
        positions[i3] = p.px;
        positions[i3 + 1] = p.py;
        positions[i3 + 2] = p.pz;
        sizes[i] = lerp(p.size0, p.size1, t);
        alphas[i] = p.alpha0 * Math.pow(1 - t, p.fade);
        colors[i3] = p.r;
        colors[i3 + 1] = p.g;
        colors[i3 + 2] = p.b;
      }
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.aSize.needsUpdate = true;
      this.geometry.attributes.aAlpha.needsUpdate = true;
      this.geometry.attributes.aColor.needsUpdate = true;
    }
  };
  var Effects = class {
    constructor({ scene, track, renderer }) {
      this.scene = scene;
      this.track = track;
      this.renderer = renderer;
      this.rng = mulberry32(88441);
      this.smoke = new PointParticles(scene, {
        capacity: 520,
        blending: THREE4.NormalBlending,
        depthWrite: false,
        softness: 1.35,
        fog: true
      });
      this.sparks = new PointParticles(scene, {
        capacity: 360,
        blending: THREE4.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        softness: 0.9,
        fog: true
      });
      this._buildSkids();
      this.smokeAccum = 0;
      this.sparkAccum = 0;
      this.ambientAccum = 0;
      this.lastBoost = 0;
      this.lastDrift = 0;
      this.clock = 0;
    }
    _buildSkids() {
      const capacity = 340;
      this.skidCapacity = capacity;
      this.skidIndex = 0;
      this.skidUsed = 0;
      this.skidDistance = 0;
      const geometry = new THREE4.PlaneGeometry(1, 1);
      const material = new THREE4.MeshBasicMaterial({
        color: 592656,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        side: THREE4.DoubleSide,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      this.skids = new THREE4.InstancedMesh(geometry, material, capacity);
      this.skids.frustumCulled = false;
      this.skids.renderOrder = 2;
      const dummy = new THREE4.Object3D();
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      for (let i = 0; i < capacity; i++) this.skids.setMatrixAt(i, dummy.matrix);
      this.skids.instanceMatrix.needsUpdate = true;
      this.scene.add(this.skids);
      this.skidDummy = new THREE4.Object3D();
    }
    wheelWorld(car, localX, localZ, heightOffset = 0, target = _wheel) {
      target.set(localX, -0.055 + heightOffset, localZ);
      car.container.localToWorld(target);
      return target;
    }
    _emitSmoke(car, dt) {
      if (!car.drifting || !car.grounded) return;
      const intensity = car.getDriftIntensity();
      this.smokeAccum += dt * (18 + intensity * 84);
      while (this.smokeAccum > 1) {
        this.smokeAccum -= 1;
        const side = this.rng() > 0.5 ? -1 : 1;
        const wheel = this.wheelWorld(car, side * 0.95, -1.35, 0.1);
        const frame = car.frame;
        const up = frame.up;
        const forward = frame.tangent;
        const s = car.s;
        this.smoke.spawn({
          x: wheel.x + rand(this.rng, -0.18, 0.18),
          y: wheel.y + rand(this.rng, 0.02, 0.16),
          z: wheel.z + rand(this.rng, -0.18, 0.18),
          vx: car.lateralVel * 0.13 + rand(this.rng, -0.7, 0.7),
          vy: rand(this.rng, 0.55, 1.7),
          vz: rand(this.rng, -0.7, 0.7),
          life: rand(this.rng, 0.55, 1.3),
          size0: rand(this.rng, 0.24, 0.45),
          size1: rand(this.rng, 1.3, 2.9),
          color: this.rng() > 0.65 ? 15258820 : 13350312,
          alpha: rand(this.rng, 0.13, 0.28),
          drag: 1.25,
          gravity: 0.32,
          fade: 1.25
        });
        if (this.rng() > 0.7) {
          this.sparks.spawn({
            x: wheel.x,
            y: wheel.y + 0.04,
            z: wheel.z,
            vx: (this.rng() - 0.5) * 3.6,
            vy: rand(this.rng, 0.25, 1.4),
            vz: (this.rng() - 0.5) * 3.6,
            life: rand(this.rng, 0.15, 0.38),
            size0: 0.06,
            size1: 0.015,
            color: this.rng() > 0.5 ? 16760945 : 16740655,
            alpha: 0.65,
            drag: 1.8,
            gravity: -3.8,
            fade: 1.1
          });
        }
      }
      this.skidDistance += car.speed * dt;
      if (this.skidDistance > 0.42) {
        this.skidDistance = 0;
        this._dropSkid(car, -0.95);
        this._dropSkid(car, 0.95);
      }
    }
    _dropSkid(car, localX) {
      const frame = car.frame;
      this.skidDummy.position.copy(car.container.position).addScaledVector(frame.up, -0.04);
      const wheel = this.wheelWorld(car, localX, -1.34, -0.01);
      this.skidDummy.position.copy(wheel);
      this.skidDummy.quaternion.copy(car.container.quaternion).multiply(_qPlane);
      const length = 0.72;
      this.skidDummy.scale.set(0.21, length, 1);
      this.skidDummy.updateMatrix();
      this.skids.setMatrixAt(this.skidIndex, this.skidDummy.matrix);
      this.skids.instanceMatrix.needsUpdate = true;
      this.skidIndex = (this.skidIndex + 1) % this.skidCapacity;
      this.skidUsed = Math.min(this.skidCapacity, this.skidUsed + 1);
      this.skids.count = Math.max(this.skidUsed, 1);
    }
    _emitBoostTrail(car, dt) {
      const intensity = car.getBoostIntensity();
      if (intensity < 0.15 || car.inAir) return;
      this.sparkAccum += dt * (20 + intensity * 70);
      while (this.sparkAccum > 1) {
        this.sparkAccum -= 1;
        const side = this.rng() > 0.5 ? -1 : 1;
        const p = this.wheelWorld(car, side * 0.36, -2.35, 0.42);
        this.sparks.spawn({
          x: p.x + rand(this.rng, -0.03, 0.03),
          y: p.y,
          z: p.z + rand(this.rng, -0.03, 0.03),
          vx: car.lateralVel * 0.16 + rand(this.rng, -0.4, 0.4),
          vy: rand(this.rng, -0.2, 0.9),
          vz: -car.speed * 0.06 + rand(this.rng, -1, 1),
          life: rand(this.rng, 0.1, 0.28),
          size0: rand(this.rng, 0.12, 0.28),
          size1: 0.02,
          color: this.rng() > 0.3 ? 16747075 : 16770737,
          alpha: 0.8,
          drag: 1.8,
          gravity: 0.5,
          fade: 1.2
        });
      }
    }
    _ambientTireDust(car, dt) {
      if (!car.grounded || car.speed < 38 || car.drifting) return;
      this.ambientAccum += dt * (car.speed - 30) * 0.08;
      while (this.ambientAccum > 1) {
        this.ambientAccum -= 1;
        const frame = car.frame;
        const wheel = this.wheelWorld(car, this.rng() > 0.5 ? -0.92 : 0.92, -1.4, 0.02);
        this.smoke.spawn({
          x: wheel.x,
          y: wheel.y + 0.02,
          z: wheel.z,
          vx: (this.rng() - 0.5) * 1.4,
          vy: rand(this.rng, 0.1, 0.5),
          vz: (this.rng() - 0.5) * 1.2,
          life: rand(this.rng, 0.25, 0.5),
          size0: 0.14,
          size1: 0.6,
          color: 14138281,
          alpha: 0.09,
          drag: 1.4,
          gravity: 0.18,
          fade: 1.4
        });
      }
    }
    onEvent(event, car) {
      if (event.type === "wall") {
        const strength = clamp(event.intensity / 12, 0.1, 1);
        const frame = car.frame;
        const sign = event.side || 1;
        _world.copy(car.container.position).addScaledVector(frame.right, sign * 1.02).addScaledVector(frame.up, 0.34);
        _right2.copy(frame.right).multiplyScalar(sign);
        for (let i = 0; i < Math.floor(8 + strength * 24); i++) {
          this.sparks.spawn({
            x: _world.x,
            y: _world.y,
            z: _world.z,
            vx: -_right2.x * rand(this.rng, 2, 10) + rand(this.rng, -2.4, 2.4),
            vy: rand(this.rng, 1, 6.5),
            vz: -_right2.z * rand(this.rng, 2, 10) + rand(this.rng, -2.4, 2.4),
            life: rand(this.rng, 0.22, 0.65),
            size0: rand(this.rng, 0.035, 0.12),
            size1: 0.01,
            color: this.rng() > 0.35 ? 16752975 : 16770488,
            alpha: 0.92,
            drag: 1.4,
            gravity: -10,
            fade: 0.85
          });
        }
        for (let i = 0; i < 3; i++) {
          this.smoke.spawn({
            x: _world.x + rand(this.rng, -0.2, 0.2),
            y: _world.y,
            z: _world.z + rand(this.rng, -0.2, 0.2),
            vx: -_right2.x * 0.4 + rand(this.rng, -0.5, 0.5),
            vy: rand(this.rng, 0.3, 1.1),
            vz: -_right2.z * 0.4 + rand(this.rng, -0.5, 0.5),
            life: rand(this.rng, 0.3, 0.65),
            size0: 0.2,
            size1: 1.2,
            color: 13218724,
            alpha: 0.2,
            drag: 1.8,
            gravity: 0.4,
            fade: 1.3
          });
        }
      } else if (event.type === "land") {
        const strength = clamp(event.intensity / 22, 0.15, 1.2);
        for (const side of [-1, 1]) {
          const wheel = this.wheelWorld(car, side * 0.97, -1.3, 0.04);
          for (let i = 0; i < Math.floor(4 + strength * 10); i++) {
            this.smoke.spawn({
              x: wheel.x + rand(this.rng, -0.3, 0.3),
              y: wheel.y + 0.02,
              z: wheel.z + rand(this.rng, -0.3, 0.3),
              vx: rand(this.rng, -2.1, 2.1),
              vy: rand(this.rng, 0.2, 1.6),
              vz: rand(this.rng, -2.1, 2.1),
              life: rand(this.rng, 0.5, 1.3),
              size0: rand(this.rng, 0.25, 0.5),
              size1: rand(this.rng, 1.2, 2.8),
              color: this.rng() > 0.5 ? 15190194 : 13085073,
              alpha: rand(this.rng, 0.16, 0.34),
              drag: 1.3,
              gravity: 0.55,
              fade: 1.2
            });
          }
          const sparksCount = Math.floor(3 + strength * 8);
          for (let i = 0; i < sparksCount; i++) {
            this.sparks.spawn({
              x: wheel.x,
              y: wheel.y + 0.04,
              z: wheel.z,
              vx: rand(this.rng, -3, 3),
              vy: rand(this.rng, 0.4, 3.2),
              vz: rand(this.rng, -3, 3),
              life: rand(this.rng, 0.18, 0.45),
              size0: rand(this.rng, 0.03, 0.09),
              size1: 0.01,
              color: this.rng() > 0.5 ? 16758643 : 16740153,
              alpha: 0.72,
              drag: 1.2,
              gravity: -5,
              fade: 0.8
            });
          }
        }
        this.skidDistance += 0.3;
      } else if (event.type === "jump") {
        for (let i = 0; i < 16; i++) {
          const wheel = this.wheelWorld(car, this.rng() > 0.5 ? -0.98 : 0.98, -1.35, 0.02);
          this.smoke.spawn({
            x: wheel.x,
            y: wheel.y + 0.03,
            z: wheel.z,
            vx: rand(this.rng, -2.2, 2.2),
            vy: rand(this.rng, 0.2, 1.2),
            vz: rand(this.rng, -2.2, 2.2),
            life: rand(this.rng, 0.35, 0.9),
            size0: 0.2,
            size1: 1.6,
            color: 13874848,
            alpha: 0.12,
            drag: 1.2,
            gravity: 0.4,
            fade: 1.3
          });
        }
      } else if (event.type === "crash") {
        const p = car.container.position;
        for (let i = 0; i < 38; i++) {
          this.sparks.spawn({
            x: p.x,
            y: p.y + 0.4,
            z: p.z,
            vx: rand(this.rng, -8, 8),
            vy: rand(this.rng, 2, 9),
            vz: rand(this.rng, -8, 8),
            life: rand(this.rng, 0.3, 0.9),
            size0: rand(this.rng, 0.04, 0.14),
            size1: 0.01,
            color: this.rng() > 0.4 ? 16757357 : 16735797,
            alpha: 0.9,
            drag: 1.1,
            gravity: -12,
            fade: 0.9
          });
        }
      } else if (event.type === "boostPad") {
        const p = car.container.position;
        for (let i = 0; i < 24; i++) {
          const angle = rand(this.rng, 0, Math.PI * 2);
          const radius = rand(this.rng, 0.2, 1.3);
          this.sparks.spawn({
            x: p.x + Math.cos(angle) * radius,
            y: p.y + 0.12,
            z: p.z + Math.sin(angle) * radius,
            vx: Math.cos(angle) * rand(this.rng, 1, 5),
            vy: rand(this.rng, 0.4, 3.2),
            vz: Math.sin(angle) * rand(this.rng, 1, 5),
            life: rand(this.rng, 0.2, 0.55),
            size0: rand(this.rng, 0.05, 0.15),
            size1: 0.01,
            color: COLORS.cyan,
            alpha: 0.9,
            drag: 1,
            gravity: -2,
            fade: 1
          });
        }
      }
    }
    celebrate(car) {
      const p = car.container.position;
      for (let i = 0; i < 130; i++) {
        const angle = rand(this.rng, 0, Math.PI * 2);
        const speed = rand(this.rng, 2, 11);
        this.sparks.spawn({
          x: p.x + rand(this.rng, -1.5, 1.5),
          y: p.y + rand(this.rng, 0.8, 5.5),
          z: p.z + rand(this.rng, -1.5, 1.5),
          vx: Math.cos(angle) * speed,
          vy: rand(this.rng, 2, 9),
          vz: Math.sin(angle) * speed,
          life: rand(this.rng, 0.8, 2.4),
          size0: rand(this.rng, 0.05, 0.2),
          size1: 0.01,
          color: [16756828, 7927263, 16739133, 16247507][i % 4],
          alpha: 0.95,
          drag: 0.55,
          gravity: -9,
          fade: 0.8
        });
      }
    }
    respawnPuff(car) {
      const p = car.container.position;
      for (let i = 0; i < 26; i++) {
        this.sparks.spawn({
          x: p.x + rand(this.rng, -0.9, 0.9),
          y: p.y + 0.1,
          z: p.z + rand(this.rng, -1.5, 1.5),
          vx: rand(this.rng, -2.5, 2.5),
          vy: rand(this.rng, 0.2, 3),
          vz: rand(this.rng, -2.5, 2.5),
          life: rand(this.rng, 0.3, 0.9),
          size0: rand(this.rng, 0.05, 0.14),
          size1: 0.01,
          color: COLORS.cyan,
          alpha: 0.8,
          drag: 1.6,
          gravity: -1,
          fade: 1
        });
      }
    }
    update(dt, car, elapsed) {
      this.clock = elapsed;
      const viewport = this.renderer.getSize(new THREE4.Vector2());
      const dpr = this.renderer.getPixelRatio();
      const scale = viewport.y * 0.44 * Math.min(dpr, 1.75);
      this.smoke.update(dt, scale);
      this.sparks.update(dt, scale);
      this._emitSmoke(car, dt);
      this._emitBoostTrail(car, dt);
      this._ambientTireDust(car, dt);
      if (car.grounded && car.drifting) {
        this.skids.material.opacity = 0.38;
      } else {
        this.skids.material.opacity = 0.31;
      }
    }
  };

  // camera.js
  var THREE5 = GalleryEngine;
  var _desiredPos = new THREE5.Vector3();
  var _desiredTarget = new THREE5.Vector3();
  var _desiredUp = new THREE5.Vector3();
  var _lookMatrix = new THREE5.Matrix4();
  var _targetQuat = new THREE5.Quaternion();
  var _shake = new THREE5.Vector3();
  var _tmp = new THREE5.Vector3();
  var _carFwd = new THREE5.Vector3();
  var _carRight = new THREE5.Vector3();
  var _carUp = new THREE5.Vector3();
  var ChaseCamera = class {
    constructor(camera, track) {
      this.camera = camera;
      this.track = track;
      this.mode = "menu";
      this.baseFov = 62;
      this.currentFov = 64;
      this.shake = 0;
      this.transition = 0;
      this.staticPose = null;
      this.initialized = false;
      this.camera.near = 0.12;
      this.camera.far = 4200;
      this._setInitialPose();
    }
    _setInitialPose() {
      const frame = this.track.getFrame(this.track.spawnS);
      const carPos = frame.pos.clone();
      const desired = carPos.clone().addScaledVector(frame.tangent, -9).addScaledVector(frame.right, 5.2).addScaledVector(frame.up, 4);
      const target = carPos.clone().addScaledVector(frame.tangent, 14).addScaledVector(frame.right, 2).addScaledVector(frame.up, 0.7);
      this.camera.position.copy(desired);
      _lookMatrix.lookAt(desired, target, frame.up);
      this.camera.quaternion.setFromRotationMatrix(_lookMatrix);
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
      this.initialized = true;
    }
    setMode(mode, { snap = false, car = null } = {}) {
      if (this.mode === mode) return;
      this.mode = mode;
      this.transition = 0;
      if (snap && car) this.snap(car);
    }
    snap(car) {
      if (this.mode === "menu") this._computeMenu(0, car);
      else if (this.mode === "finish") this._computeFinish(0, car);
      else if (this.mode === "static") return;
      else this._computeChase(0, car);
      this.camera.position.copy(_desiredPos);
      _lookMatrix.lookAt(_desiredPos, _desiredTarget, _desiredUp);
      this.camera.quaternion.setFromRotationMatrix(_lookMatrix);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
    addShake(amount) {
      this.shake = Math.min(1.4, this.shake + amount);
    }
    _computeMenu(elapsed, car) {
      const frame = car.frame || this.track.getFrame(car.s);
      const carPos = car.container.position;
      const orbit = elapsed * 0.075;
      const side = 5.2 + Math.sin(orbit) * 0.38;
      const behind = -9 + Math.cos(orbit * 0.73) * 0.55;
      const height = 4 + Math.sin(orbit * 0.54) * 0.16;
      _desiredPos.copy(carPos).addScaledVector(frame.tangent, behind).addScaledVector(frame.right, side).addScaledVector(frame.up, height);
      _desiredTarget.copy(carPos).addScaledVector(frame.tangent, 14 + Math.sin(orbit * 0.9) * 1.1).addScaledVector(frame.right, 2).addScaledVector(frame.up, 0.7);
      _desiredUp.copy(frame.up);
    }
    _computeChase(dt, car) {
      const frame = car.frame;
      _carUp.copy(frame.up);
      _carFwd.copy(frame.tangent).applyAxisAngle(_carUp, car.courseHeading || 0).normalize();
      _carRight.crossVectors(_carUp, _carFwd).normalize();
      const fwd = _carFwd;
      const up = _carUp;
      const right = _carRight;
      const speedNorm = clamp(car.speed / 80, 0, 1.15);
      const airExtra = car.inAir ? 1.25 : 0;
      const distance = 6 + speedNorm * 3.5 + airExtra;
      const height = 2.38 + speedNorm * 0.75 + airExtra * 0.5;
      const lookAhead = 7 + speedNorm * 7 + (car.inAir ? 4.5 : 0);
      const lateralDrift = clamp(car.lateralVel * 0.08, -1.3, 1.3);
      _desiredPos.copy(car.container.position).addScaledVector(fwd, -distance).addScaledVector(right, -car.steer * 0.24 + lateralDrift * 0.3).addScaledVector(up, height + car.airTime * 0.02);
      _desiredTarget.copy(car.container.position).addScaledVector(fwd, lookAhead).addScaledVector(right, lateralDrift * 0.8 + car.steer * 0.6).addScaledVector(up, 1.15);
      _desiredUp.copy(up);
      const targetFov = this.baseFov + speedNorm * 11 + car.getBoostIntensity() * 5.5 + (car.inAir ? 2.4 : 0);
      const fovLambda = 3.2;
      this.currentFov = damp(this.currentFov, targetFov, fovLambda, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
      const lambda = this.transition > 0 ? 4.5 : car.grounded ? 10.5 : 6.8;
      dampVec3(this.camera.position, _desiredPos, lambda, dt);
      this.transition = Math.max(0, this.transition - dt);
      _lookMatrix.lookAt(this.camera.position, _desiredTarget, _desiredUp);
      _targetQuat.setFromRotationMatrix(_lookMatrix);
      const quatLambda = this.mode === "chase" ? 11.5 : 9;
      this.camera.quaternion.slerp(_targetQuat, 1 - Math.exp(-quatLambda * dt));
    }
    _computeFinish(dt, car) {
      const frame = car.frame;
      const angle = this.finishStartAngle + this.finishTime * 0.22;
      const radius = 7.7;
      _desiredPos.copy(car.container.position).addScaledVector(frame.right, Math.cos(angle) * radius).addScaledVector(frame.tangent, Math.sin(angle) * radius).addScaledVector(frame.up, 3.6 + Math.sin(angle * 1.3) * 0.4);
      _desiredTarget.copy(car.container.position).addScaledVector(frame.up, 0.75).addScaledVector(frame.tangent, 0.6);
      _desiredUp.copy(frame.up);
      dampVec3(this.camera.position, _desiredPos, 3, dt);
      _lookMatrix.lookAt(this.camera.position, _desiredTarget, _desiredUp);
      _targetQuat.setFromRotationMatrix(_lookMatrix);
      this.camera.quaternion.slerp(_targetQuat, 1 - Math.exp(-3.2 * dt));
      this.currentFov = damp(this.currentFov, 55, 2.6, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
    startFinishOrbit() {
      this.finishTime = 0;
      this.finishStartAngle = -0.9;
      this.mode = "finish";
      this.transition = 1;
      this.currentFov = Math.max(55, this.currentFov);
    }
    update(dt, car, elapsed, options = {}) {
      if (this.mode === "static") return;
      if (!car) return;
      if (this.mode === "menu") {
        this._computeMenu(elapsed, car);
        this.camera.position.lerp(_desiredPos, 1 - Math.exp(-1.8 * dt));
        _lookMatrix.lookAt(this.camera.position, _desiredTarget, _desiredUp);
        _targetQuat.setFromRotationMatrix(_lookMatrix);
        this.camera.quaternion.slerp(_targetQuat, 1 - Math.exp(-2.3 * dt));
        this.currentFov = damp(this.currentFov, 54, 1.8, dt);
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
      } else if (this.mode === "finish") {
        this.finishTime = (this.finishTime || 0) + dt;
        this._computeFinish(dt, car);
      } else {
        this._computeChase(dt, car);
      }
      this.shake = damp(this.shake, 0, 5.3, dt);
      const speed = car.speed || 0;
      const speedShake = options.paused ? 0 : clamp((speed - 45) / 80, 0, 1) * 0.018;
      const totalShake = clamp(this.shake + speedShake + (car.cameraShake || 0) * 0.42, 0, 1.2);
      if (totalShake > 5e-4) {
        const t = elapsed * 55;
        _shake.set(
          (noise11(t) + noise11(t * 1.7 + 8.1)) * 0.5,
          (noise11(t * 1.2 + 19.2) + noise11(t * 2.3 + 3.3)) * 0.42,
          (noise11(t * 0.8 + 4.8) + noise11(t * 1.9 + 11.2)) * 0.35
        ).multiplyScalar(totalShake);
        this.camera.position.add(_shake);
        _tmp.copy(_desiredTarget).addScaledVector(_shake, 0.7);
        _lookMatrix.lookAt(this.camera.position, _tmp, _desiredUp);
        _targetQuat.setFromRotationMatrix(_lookMatrix);
        this.camera.quaternion.slerp(_targetQuat, 1 - Math.exp(-16 * dt));
      }
    }
  };

  // ui.js
  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attributes = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, String(value));
    }
    return node;
  }
  function padThree(value) {
    return String(Math.max(0, Math.round(value))).padStart(3, "0");
  }
  var CRASH_REASONS = {
    "broken-edge": "撞上了断桥边缘",
    "missed-landing": "错过落点，冲出了跳台",
    fell: "坠入云海",
    "out-of-bounds": "飞出了赛道边界",
    "too-slow": "入弯速度不足"
  };
  var GameUI = class {
    constructor({ track }) {
      this.track = track;
      this.isTouch = isTouchDevice();
      this.now = 0;
      this.last = {};
      this.zoneTimer = 0;
      this.checkpointTimer = 0;
      this.systemTimer = 0;
      this.crashDuration = 0;
      this.crashRemaining = 0;
      this.lastZoneKey = null;
      this.pendingZone = null;
      this._buildGauge();
      this._buildMinimap();
      this._cacheCourseData();
      this._bindInternal();
      if (this.isTouch) document.body.classList.add("is-touch");
    }
    $(id) {
      return document.getElementById(id);
    }
    _cacheCourseData() {
      const total = String(this.track.checkpoints.length).padStart(2, "0");
      const menuCp = this.$("menuCheckpoints");
      if (menuCp) menuCp.textContent = total;
      const cpTotal = this.$("cpTotal");
      if (cpTotal) cpTotal.textContent = total;
      const menuLength = this.$("menuLength");
      if (menuLength) menuLength.innerHTML = `${(this.track.totalLength / 1e3).toFixed(2)}<small>KM</small>`;
      this.cpTicks = [];
      const ticks = this.$("cpTicks");
      if (ticks) {
        ticks.innerHTML = "";
        for (let i = 0; i < this.track.checkpoints.length; i++) {
          const span = document.createElement("span");
          ticks.appendChild(span);
          this.cpTicks.push(span);
        }
      }
      const boostBar = this.$("boostBar");
      if (boostBar) {
        boostBar.innerHTML = "";
        this.boostSegments = [];
        for (let i = 0; i < 12; i++) {
          const seg = document.createElement("i");
          boostBar.appendChild(seg);
          this.boostSegments.push(seg);
        }
      }
      const heightRange = Math.max(1, this.track.maxY - this.track.minY);
      const menuHeight = document.querySelector(".data-cell:nth-child(3) strong");
      if (menuHeight) menuHeight.innerHTML = `${Math.round(heightRange)}<small>M</small>`;
      const topSpeedLimit = 330;
      this.gaugeMax = topSpeedLimit;
    }
    _buildGauge() {
      const center = { x: 140, y: 118 };
      const radius = 93;
      const startDeg = 135;
      const sweepDeg = 270;
      this.gauge = { center, radius, startDeg, sweepDeg };
      const arc = this.$("gaugeArc");
      const fill = this.$("gaugeFill");
      const ticksGroup = this.$("gaugeTicks");
      if (!arc || !fill || !ticksGroup) return;
      const toRad = (deg) => deg * Math.PI / 180;
      const start = toRad(startDeg);
      const end = toRad(startDeg + sweepDeg);
      const p = (angle, r = radius) => ({
        x: center.x + Math.cos(angle) * r,
        y: center.y + Math.sin(angle) * r
      });
      const a = p(start);
      const b = p(end);
      const d = `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${radius} ${radius} 0 1 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
      arc.setAttribute("d", d);
      fill.setAttribute("d", d);
      fill.setAttribute("pathLength", "1");
      fill.setAttribute("stroke-dasharray", "1");
      fill.setAttribute("stroke-dashoffset", "1");
      const tickCount = 20;
      for (let i = 0; i <= tickCount; i++) {
        const angle = start + toRad(sweepDeg * i / tickCount);
        const major = i % 4 === 0;
        const inner = p(angle, radius - (major ? 13 : 7));
        const outer = p(angle, radius + (major ? 1 : 0));
        const line = svgEl("line", {
          x1: inner.x.toFixed(2),
          y1: inner.y.toFixed(2),
          x2: outer.x.toFixed(2),
          y2: outer.y.toFixed(2),
          class: major ? "major" : ""
        });
        ticksGroup.appendChild(line);
        if (major) {
          const marker = p(angle, radius - 20);
          ticksGroup.appendChild(svgEl("circle", {
            cx: marker.x.toFixed(2),
            cy: marker.y.toFixed(2),
            r: 1.15,
            fill: "rgba(243,234,217,.35)"
          }));
        }
      }
      const needleGroup = this.$("needleGroup");
      if (needleGroup) {
        const needleLine = needleGroup.querySelector(".needle-line");
        const hub = needleGroup.querySelector(".needle-hub");
        if (needleLine) needleLine.style.display = "none";
        if (hub) hub.style.display = "none";
        const startPoint = p(start, radius - 1);
        const dot = svgEl("circle", {
          cx: startPoint.x.toFixed(2),
          cy: startPoint.y.toFixed(2),
          r: 3.4,
          fill: "#ffd9ae",
          filter: "url(#needleGlow)"
        });
        needleGroup.appendChild(dot);
        needleGroup.setAttribute("transform", `rotate(0 ${center.x} ${center.y})`);
      }
      this.gaugeFill = fill;
      this.needleGroup = this.$("needleGroup");
      this.gaugeInitialized = true;
    }
    _buildMinimap() {
      const svg = this.$("minimap");
      if (!svg) return;
      svg.innerHTML = "";
      const defs = svgEl("defs");
      const gradient = svgEl("linearGradient", {
        id: "mapTrail",
        x1: "0%",
        y1: "0%",
        x2: "100%",
        y2: "100%"
      });
      const stopA = svgEl("stop", { offset: "0%", "stop-color": "#ffb877" });
      const stopB = svgEl("stop", { offset: "100%", "stop-color": "#ff5f35" });
      gradient.append(stopA, stopB);
      defs.appendChild(gradient);
      svg.appendChild(defs);
      const data = [];
      const stride = Math.max(1, Math.floor(this.track.samples.length / 260));
      for (let i = 0; i < this.track.samples.length; i += stride) {
        const sample = this.track.samples[i];
        data.push({ x: sample.pos.x, z: sample.pos.z, s: sample.s });
      }
      const last = this.track.samples[this.track.samples.length - 1];
      data.push({ x: last.pos.x, z: last.pos.z, s: last.s });
      const minX = Math.min(...data.map((p) => p.x));
      const maxX = Math.max(...data.map((p) => p.x));
      const minZ = Math.min(...data.map((p) => p.z));
      const maxZ = Math.max(...data.map((p) => p.z));
      const viewW = 220;
      const viewH = 160;
      const pad = 15;
      const scale = Math.min((viewW - pad * 2) / Math.max(1, maxX - minX), (viewH - pad * 2) / Math.max(1, maxZ - minZ));
      const centerX = (minX + maxX) / 2;
      const centerZ = (minZ + maxZ) / 2;
      const project = (x, z) => ({
        x: viewW / 2 + (x - centerX) * scale,
        y: viewH / 2 - (z - centerZ) * scale
      });
      this.mapProject = project;
      const d = data.map((point, i) => {
        const p = project(point.x, point.z);
        return `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }).join(" ");
      this.mapData = data;
      const glow = svgEl("path", { d, class: "map-path-glow" });
      const base = svgEl("path", { d, class: "map-path-base" });
      const done = svgEl("path", {
        d,
        class: "map-path-done",
        pathLength: "1",
        "stroke-dasharray": "1",
        "stroke-dashoffset": "1",
        stroke: "url(#mapTrail)"
      });
      svg.append(glow, base, done);
      this.mapDonePath = done;
      this.mapCps = [];
      for (const cp of this.track.checkpoints) {
        const p = project(cp.frame.pos.x, cp.frame.pos.z);
        const circle = svgEl("circle", {
          cx: p.x.toFixed(1),
          cy: p.y.toFixed(1),
          r: 2.3,
          class: "map-cp"
        });
        svg.appendChild(circle);
        this.mapCps.push(circle);
      }
      const startFrame = this.track.getFrame(this.track.spawnS);
      const startP = project(startFrame.pos.x, startFrame.pos.z);
      const start = svgEl("circle", {
        cx: startP.x.toFixed(1),
        cy: startP.y.toFixed(1),
        r: 2.9,
        class: "map-start",
        fill: "none"
      });
      svg.appendChild(start);
      const finishFrame = this.track.getFrame(this.track.finishS);
      const finishP = project(finishFrame.pos.x, finishFrame.pos.z);
      const finish = svgEl("path", {
        d: `M ${finishP.x.toFixed(1)} ${finishP.y - 4} l 3.2 4 -3.2 4 -3.2 -4 Z`,
        class: "map-finish"
      });
      svg.appendChild(finish);
      const carGroup = svgEl("g", { id: "mapCar", transform: `translate(${startP.x} ${startP.y})` });
      carGroup.append(
        svgEl("circle", { cx: 0, cy: 0, r: 6.2, class: "map-car-ring" }),
        svgEl("path", {
          d: "M 0 -5.5 L 4.2 4.2 L 0 2.2 L -4.2 4.2 Z",
          class: "map-car"
        })
      );
      svg.appendChild(carGroup);
      this.mapCar = carGroup;
    }
    _bindInternal() {
      const soundMenu = this.$("soundToggleMenu");
      const soundHud = this.$("soundToggleHud");
      for (const button of [soundMenu, soundHud]) {
        if (!button) continue;
        button.addEventListener("click", () => {
          this._soundCallback?.();
        });
      }
    }
    onSoundToggle(callback) {
      this._soundCallback = callback;
    }
    onStart(callback) {
      this._startCallback = callback;
      for (const id of ["startBtn", "helpStartBtn"]) {
        this.$(id)?.addEventListener("click", () => {
          if (id === "helpStartBtn") this.hideHelp();
          callback?.();
        });
      }
    }
    setLoadProgress(value, label) {
      Gallery.progress(value * 100);
      const bar = this.$("loadBar");
      const status = this.$("loadStatus");
      if (bar) bar.style.width = `${clamp(value, 0, 1) * 100}%`;
      if (status && label) status.textContent = label;
    }
    hideLoading() {
      const loader = this.$("loadingScreen");
      if (!loader) return;
      loader.classList.add("is-hidden");
      loader.setAttribute("aria-hidden", "true");
      window.setTimeout(() => {
        loader.style.display = "none";
      }, 900);
    }
    showError(message) {
      const error = this.$("errorScreen");
      const msg = this.$("errorMessage");
      if (error) error.hidden = false;
      if (msg && message) msg.textContent = message;
    }
    setMuted(muted) {
      for (const id of ["soundToggleMenu", "soundToggleHud"]) {
        const button = this.$(id);
        if (!button) continue;
        button.classList.toggle("muted", muted);
        button.setAttribute("aria-pressed", String(!muted));
        const label = button.querySelector(".sound-label");
        if (label) label.textContent = muted ? "声音 关" : "声音 开";
      }
    }
    setBestTime(seconds) {
      const formatted = Number.isFinite(seconds) ? formatTime(seconds) : "--:--.---";
      const menuBest = this.$("menuBest");
      if (menuBest) menuBest.textContent = formatted;
      const raceBest = this.$("raceBest");
      if (raceBest) raceBest.textContent = formatted;
    }
    showMenu(bestTime) {
      ["pauseScreen", "finishScreen", "helpScreen"].forEach((id) => this.$(id)?.classList.remove("is-on"));
      this.$("raceHud")?.classList.remove("is-live");
      this.$("touchControls")?.classList.remove("is-live");
      this.$("countdown")?.classList.remove("is-live");
      this.$("menuScreen")?.classList.remove("is-hidden");
      this.hideCrash();
      this.clearToasts();
      this.setBestTime(bestTime);
      this.$("menuScreen")?.removeAttribute("aria-hidden");
      this.$("startBtn")?.focus({ preventScroll: true });
    }
    hideMenu() {
      this.$("menuScreen")?.classList.add("is-hidden");
      this.$("menuScreen")?.setAttribute("aria-hidden", "true");
    }
    showHud() {
      this.$("raceHud")?.classList.add("is-live");
      if (this.isTouch) this.$("touchControls")?.classList.add("is-live");
      this.$("raceHud")?.removeAttribute("aria-hidden");
    }
    hideHud() {
      this.$("raceHud")?.classList.remove("is-live");
      this.$("touchControls")?.classList.remove("is-live");
    }
    prepareRun({ bestTime, totalCp }) {
      this.hideMenu();
      this.showHud();
      this.$("pauseScreen")?.classList.remove("is-on");
      this.$("finishScreen")?.classList.remove("is-on");
      this.$("helpScreen")?.classList.remove("is-on");
      this.hideCrash();
      this.clearToasts();
      this.setBestTime(bestTime);
      this.setTimer(0);
      this.setTimerState("LIVE");
      const topSpeed = this.$("statTopSpeed");
      const drift = this.$("statDrift");
      if (topSpeed) topSpeed.textContent = "000";
      if (drift) drift.textContent = "0.0";
      this.last = {};
      if (this.mapDonePath) this.mapDonePath.setAttribute("stroke-dashoffset", "1");
      if (this.cpTicks) for (const tick of this.cpTicks) tick.className = "";
      this.lastZoneKey = null;
    }
    showCountdown() {
      const countdown = this.$("countdown");
      countdown?.classList.add("is-live");
      countdown?.removeAttribute("aria-hidden");
      this.$("notificationWrap")?.classList.remove("is-on");
    }
    setCountdown(value, go = false) {
      const countdown = this.$("countdown");
      const number = this.$("countdownNumber");
      const sub = this.$("countdownSub");
      if (!countdown || !number) return;
      countdown.classList.add("is-live");
      number.textContent = value;
      number.classList.toggle("is-go", go);
      number.classList.remove("pop");
      void number.offsetWidth;
      number.classList.add("pop");
      if (sub) sub.textContent = go ? "FULL SEND" : "HOLD THROTTLE";
    }
    hideCountdown() {
      const countdown = this.$("countdown");
      countdown?.classList.remove("is-live");
      countdown?.setAttribute("aria-hidden", "true");
    }
    setTimer(seconds) {
      const timer = this.$("raceTimer");
      if (timer) timer.textContent = formatTime(seconds);
    }
    setTimerState(label) {
      const state = this.$("timerState");
      if (state) state.textContent = label;
    }
    setZone(zoneEnglish) {
      const zone = this.$("zoneEnglish");
      if (zone && zoneEnglish) zone.textContent = zoneEnglish;
    }
    setCheckpointDisplay(passedCount, totalCount, nextLabel) {
      const current = passedCount >= totalCount ? "✓" : String(Math.min(passedCount + 1, totalCount)).padStart(2, "0");
      const cpCurrent = this.$("cpCurrent");
      if (cpCurrent && this.last.cpCurrent !== current) {
        cpCurrent.textContent = current;
        this.last.cpCurrent = current;
      }
      const next = this.$("cpNextLabel");
      if (next && nextLabel != null && this.last.cpNext !== nextLabel) {
        next.textContent = passedCount >= totalCount ? "FINISH · ALL CLEAR" : `NEXT · ${nextLabel}`;
        this.last.cpNext = nextLabel;
      }
      if (this.cpTicks) {
        for (let i = 0; i < totalCount; i++) {
          const tick = this.cpTicks[i];
          if (!tick) continue;
          const isPassed = i < passedCount;
          const isActive = i === passedCount;
          if (tick.classList.contains("passed") !== isPassed) tick.classList.toggle("passed", isPassed);
          if (tick.classList.contains("active") !== isActive) tick.classList.toggle("active", isActive);
        }
      }
      if (this.mapCps) {
        this.mapCps.forEach((dot, index) => {
          dot.classList.toggle("passed", index < passedCount);
          dot.classList.toggle("active", index === passedCount);
        });
      }
    }
    showZoneToast(zone, index) {
      if (!zone) return;
      const el = this.$("zoneFlash");
      if (!el) return;
      const kicker = this.$("zoneFlashKicker");
      const title = this.$("zoneFlashTitle");
      const english = this.$("zoneFlashEn");
      if (kicker) kicker.textContent = `SECTOR ${String(index + 1).padStart(2, "0")} / 05`;
      if (title) title.textContent = zone.title;
      if (english) english.textContent = zone.english;
      const cpFlash = this.$("checkpointFlash");
      cpFlash?.classList.remove("is-on");
      el.classList.add("is-on");
      window.clearTimeout(this.zoneTimer);
      this.zoneTimer = window.setTimeout(() => el.classList.remove("is-on"), 2800);
    }
    showCheckpointToast(cp, time) {
      const el = this.$("checkpointFlash");
      if (!el) return;
      const title = this.$("checkpointFlashTitle");
      const timeEl = this.$("checkpointFlashTime");
      if (title) title.textContent = `CP ${cp.number} · ${cp.title}`;
      if (timeEl) timeEl.textContent = `${formatTime(time)}  /  CHECKPOINT CLEARED`;
      this.$("zoneFlash")?.classList.remove("is-on");
      el.classList.add("is-on");
      window.clearTimeout(this.checkpointTimer);
      this.checkpointTimer = window.setTimeout(() => el.classList.remove("is-on"), 2200);
    }
    showSystemPill(text, duration = 1500) {
      const el = this.$("systemPill");
      if (!el) return;
      el.textContent = text;
      el.classList.add("is-on");
      window.clearTimeout(this.systemTimer);
      this.systemTimer = window.setTimeout(() => el.classList.remove("is-on"), duration);
    }
    clearToasts() {
      const zone = this.$("zoneFlash");
      const cp = this.$("checkpointFlash");
      const system = this.$("systemPill");
      zone?.classList.remove("is-on");
      cp?.classList.remove("is-on");
      system?.classList.remove("is-on");
      window.clearTimeout(this.zoneTimer);
      window.clearTimeout(this.checkpointTimer);
      window.clearTimeout(this.systemTimer);
    }
    showCrash(reason, duration = 2.8) {
      const el = this.$("crashNotice");
      if (!el) return;
      const reasonEl = this.$("crashReason");
      if (reasonEl) reasonEl.textContent = CRASH_REASONS[reason] || "车辆失去控制";
      this.crashDuration = duration;
      this.crashRemaining = duration;
      el.classList.add("is-on");
      const fill = this.$("crashTimerFill");
      if (fill) fill.style.transform = "scaleX(1)";
      this.flashHit(0.85);
    }
    updateCrash(remaining) {
      this.crashRemaining = remaining;
      const fill = this.$("crashTimerFill");
      if (fill) fill.style.transform = `scaleX(${clamp(remaining / this.crashDuration, 0, 1)})`;
    }
    hideCrash() {
      this.$("crashNotice")?.classList.remove("is-on");
    }
    showPause({ time, passed, total }) {
      const pause = this.$("pauseScreen");
      if (!pause) return;
      const timeEl = this.$("pauseTime");
      const cpEl = this.$("pauseCp");
      if (timeEl) timeEl.textContent = formatTime(time);
      if (cpEl) cpEl.textContent = `${passed} / ${total}`;
      pause.classList.add("is-on");
      this.$("resumeBtn")?.focus({ preventScroll: true });
    }
    hidePause() {
      this.$("pauseScreen")?.classList.remove("is-on");
    }
    showHelp() {
      this.$("helpScreen")?.classList.add("is-on");
    }
    hideHelp() {
      this.$("helpScreen")?.classList.remove("is-on");
    }
    showFinish({ time, best, isNewBest, splits, topSpeed, driftTime, contacts }) {
      const screen = this.$("finishScreen");
      if (!screen) return;
      this.setTimer(time);
      this.setTimerState("COMPLETE");
      const timeEl = this.$("finishTime");
      if (timeEl) timeEl.textContent = formatTime(time);
      const bestLine = this.$("finishBestLine");
      if (bestLine) {
        bestLine.classList.toggle("is-record", isNewBest);
        bestLine.innerHTML = isNewBest ? `NEW PERSONAL BEST <b>${formatTime(best)}</b>` : `PERSONAL BEST <b>${Number.isFinite(best) ? formatTime(best) : "--:--.---"}</b>`;
      }
      const badge = this.$("finishBadge");
      if (badge) badge.textContent = isNewBest ? "NEW RECORD / 新纪录" : "RUN COMPLETE";
      const splitsEl = this.$("finishSplits");
      if (splitsEl) {
        splitsEl.innerHTML = splits.map((cp) => `
        <div class="split-row">
          <b>CP ${cp.number}</b>
          <span>${cp.title}</span>
          <strong>${cp.time != null ? formatTime(cp.time) : "--:--.---"}</strong>
        </div>
      `).join("");
      }
      const speedEl = this.$("finishTopSpeed");
      if (speedEl) speedEl.innerHTML = `${Math.round(topSpeed)}<small>KM/H</small>`;
      const driftEl = this.$("finishDrift");
      if (driftEl) driftEl.innerHTML = `${driftTime.toFixed(1)}<small>SEC</small>`;
      const contactsEl = this.$("finishContacts");
      if (contactsEl) contactsEl.textContent = String(contacts);
      const verified = screen.querySelector(".finish-verified");
      if (verified) verified.innerHTML = `<i></i> ${this.track.checkpoints.length} / ${this.track.checkpoints.length} 检查点通过 · 终点判定完成`;
      this.$("raceHud")?.classList.remove("is-live");
      this.$("touchControls")?.classList.remove("is-live");
      this.hideCountdown();
      this.hideCrash();
      window.clearTimeout(this.finishTimer);
      this.finishTimer = window.setTimeout(() => screen.classList.add("is-on"), 450);
      this._launchConfetti();
      this.$("retryBtn")?.focus({ preventScroll: true });
    }
    hideFinish() {
      window.clearTimeout(this.finishTimer);
      this.$("finishScreen")?.classList.remove("is-on");
      const confetti = this.$("confetti");
      if (confetti) confetti.innerHTML = "";
    }
    _launchConfetti() {
      const container = this.$("confetti");
      if (!container) return;
      container.innerHTML = "";
      const colors = ["#ff6538", "#ffd19a", "#83f5e1", "#f3ead9", "#ffad7b"];
      for (let i = 0; i < 62; i++) {
        const piece = document.createElement("i");
        piece.className = "confetti-piece";
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = colors[i % colors.length];
        piece.style.setProperty("--fall", `${2.2 + Math.random() * 2.6}s`);
        piece.style.setProperty("--delay", `${Math.random() * 1.2}s`);
        piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 240}px`);
        piece.style.setProperty("--spin", `${Math.random() * 900 - 450}deg`);
        if (i % 3 === 0) piece.style.borderRadius = "50%";
        container.appendChild(piece);
      }
      window.setTimeout(() => {
        container.innerHTML = "";
      }, 5800);
    }
    flashHit(intensity = 0.6) {
      const flash = this.$("hitFlash");
      if (!flash) return;
      flash.style.transition = "none";
      flash.style.opacity = String(clamp(intensity, 0, 0.85));
      requestAnimationFrame(() => {
        flash.style.transition = "opacity .45s ease-out";
        flash.style.opacity = "0";
      });
    }
    updateSpeedFx(speedRatio, boost = 0) {
      const fx = this.$("speedFx");
      if (!fx) return;
      const value = clamp((speedRatio - 0.36) * 0.7 + boost * 0.45, 0, 0.85);
      fx.style.opacity = value.toFixed(3);
      fx.classList.toggle("is-hot", speedRatio > 0.74 || boost > 0.5);
    }
    update(data) {
      if (!Gallery.visible()) return;
      const { time, car, progress, bestTime, timerState = "LIVE" } = data;
      if (!car) return;
      this.setTimer(time);
      const timerStateEl = this.$("timerState");
      if (timerStateEl && timerStateEl.textContent !== timerState) timerStateEl.textContent = timerState;
      const passed = this.track.checkpoints.filter((cp) => cp.passed).length;
      const nextCp = this.track.checkpoints[passed];
      this.setCheckpointDisplay(passed, this.track.checkpoints.length, nextCp?.label || "FINISH");
      this.setBestTime(bestTime);
      const zone = car.frame?.zone;
      this.setZone(zone);
      const speed = car.getDisplayedSpeed();
      const speedValue = this.$("speedValue");
      const speedInt = Math.round(speed);
      if (this.last.speed !== speedInt) {
        if (speedValue) speedValue.textContent = padThree(speed);
        this.last.speed = speedInt;
      }
      const gear = car.speed < 0.4 ? "N" : `D${car.gear()}`;
      const gearValue = this.$("gearValue");
      if (gearValue && this.last.gear !== gear) {
        gearValue.textContent = gear;
        this.last.gear = gear;
      }
      const max = this.gaugeMax;
      const fraction = clamp(speed / max, 0, 1);
      if (this.gaugeFill) {
        this.gaugeFill.style.strokeDashoffset = String(1 - fraction);
      }
      if (this.needleGroup) {
        const angle = this.gauge.startDeg + this.gauge.sweepDeg * fraction;
        this.needleGroup.setAttribute("transform", `rotate(${angle.toFixed(1)} ${this.gauge.center.x} ${this.gauge.center.y})`);
      }
      const boost = clamp(car.boostMeter, 0, 100);
      if (this.boostSegments) {
        for (let i = 0; i < this.boostSegments.length; i++) {
          const active = i / this.boostSegments.length * 100 < boost;
          const nearEmpty = i < (car.boostLock ? 2 : 3);
          const el = this.boostSegments[i];
          el.classList.toggle("active", active && !nearEmpty);
          el.classList.toggle("hot", active && nearEmpty && car.boostLock);
        }
      }
      const boostLabel = this.$("boostLabel");
      if (boostLabel) {
        const label = car.boostLock ? "EMPTY" : boost < 25 ? "LOW" : car.boosting ? "INJECTING" : "READY";
        if (this.last.boostLabel !== label) {
          boostLabel.textContent = label;
          this.last.boostLabel = label;
        }
      }
      const topSpeed = this.$("statTopSpeed");
      if (topSpeed) topSpeed.textContent = padThree(Math.max(car.topSpeed * 3.6, 0));
      const drift = this.$("statDrift");
      if (drift) drift.textContent = car.totalDriftTime.toFixed(1);
      const driftBadge = this.$("driftBadge");
      const airBadge = this.$("airBadge");
      const boostBadge = this.$("boostBadge");
      if (driftBadge) driftBadge.classList.toggle("is-on", !!car.drifting);
      if (airBadge) airBadge.classList.toggle("is-on", !!car.inAir);
      if (boostBadge) boostBadge.classList.toggle("is-on", car.boostingVisual > 0.25);
      const traction = this.$("tractionLabel");
      if (traction) {
        const text = car.inAir ? "AIRBORNE" : car.drifting ? "TYRE SLIP" : car.brake > 0.3 ? "BRAKING" : "ASPHALT";
        if (this.last.traction !== text) {
          traction.textContent = text;
          this.last.traction = text;
        }
      }
      const progressPct = clamp(progress / this.track.finishS, 0, 1);
      const fill = this.$("raceProgressFill");
      if (fill) fill.style.width = `${(progressPct * 100).toFixed(2)}%`;
      const mapPercent = this.$("mapPercent");
      if (mapPercent) mapPercent.textContent = `${Math.round(progressPct * 100)}%`;
      if (this.mapDonePath) this.mapDonePath.setAttribute("stroke-dashoffset", String(1 - progressPct));
      if (this.mapCar && car.frame) {
        const p = this.mapProject(car.frame.pos.x, car.frame.pos.z);
        const heading = Math.atan2(car.frame.tangent.x, car.frame.tangent.z) * 180 / Math.PI;
        this.mapCar.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${heading.toFixed(0)})`);
      }
      this.updateSpeedFx(car.getSpeedRatio(), car.getBoostIntensity());
    }
    startCountdown() {
      this.showHud();
      this.showCountdown();
    }
    openHelpAndPause() {
      this.showHelp();
    }
    isTouchUI() {
      return this.isTouch;
    }
  };

  // audio.js
  var AudioEngine = class {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.ready = false;
      this.muted = false;
      this.engineGain = null;
      this.engineFilter = null;
      this.engineOscA = null;
      this.engineOscB = null;
      this.engineOscSub = null;
      this.tyreGain = null;
      this.tyreFilter = null;
      this.windGain = null;
      this.windFilter = null;
      this.boostGain = null;
      this.boostFilter = null;
      this.noiseBuffer = null;
      this.lastGear = 1;
      this.volume = 0.85;
      this.startedAt = 0;
    }
    async init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") await this.ctx.resume();
        return true;
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      try {
        this.ctx = new AudioContextClass();
        await this.ctx.resume();
        this._buildGraph();
        this.ready = true;
        this.startedAt = this.ctx.currentTime;
        return true;
      } catch (error) {
        console.warn("Audio unavailable:", error);
        this.ctx = null;
        this.ready = false;
        return false;
      }
    }
    _buildGraph() {
      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 12;
      compressor.ratio.value = 6;
      compressor.attack.value = 3e-3;
      compressor.release.value = 0.24;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      this.master = master;
      this.compressor = compressor;
      this.noiseBuffer = this._makeNoiseBuffer(2.2);
      const engineBus = ctx.createGain();
      engineBus.gain.value = 1e-4;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = "lowpass";
      engineFilter.frequency.value = 480;
      engineFilter.Q.value = 1.7;
      engineBus.connect(engineFilter);
      engineFilter.connect(master);
      this.engineGain = engineBus;
      this.engineFilter = engineFilter;
      const makeOsc = (type, frequency, gainValue) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = frequency;
        gain.gain.value = gainValue;
        osc.connect(gain);
        gain.connect(engineBus);
        osc.start();
        return osc;
      };
      this.engineOscA = makeOsc("sawtooth", 62, 0.36);
      this.engineOscB = makeOsc("square", 31, 0.12);
      this.engineOscSub = makeOsc("sine", 31, 0.22);
      this.engineOscB.detune.value = 6;
      const wind = ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 900;
      windFilter.Q.value = 0.6;
      const windGain = ctx.createGain();
      windGain.gain.value = 1e-4;
      wind.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      wind.start();
      this.windGain = windGain;
      this.windFilter = windFilter;
      const tyre = ctx.createBufferSource();
      tyre.buffer = this.noiseBuffer;
      tyre.loop = true;
      const tyreFilter = ctx.createBiquadFilter();
      tyreFilter.type = "bandpass";
      tyreFilter.frequency.value = 1650;
      tyreFilter.Q.value = 1.8;
      const tyreGain = ctx.createGain();
      tyreGain.gain.value = 1e-4;
      tyre.connect(tyreFilter);
      tyreFilter.connect(tyreGain);
      tyreGain.connect(master);
      tyre.start();
      this.tyreGain = tyreGain;
      this.tyreFilter = tyreFilter;
      const boost = ctx.createBufferSource();
      boost.buffer = this.noiseBuffer;
      boost.loop = true;
      const boostFilter = ctx.createBiquadFilter();
      boostFilter.type = "bandpass";
      boostFilter.frequency.value = 2400;
      boostFilter.Q.value = 0.8;
      const boostGain = ctx.createGain();
      boostGain.gain.value = 1e-4;
      boost.connect(boostFilter);
      boostFilter.connect(boostGain);
      boostGain.connect(master);
      boost.start();
      this.boostGain = boostGain;
      this.boostFilter = boostFilter;
    }
    _makeNoiseBuffer(seconds) {
      const ctx = this.ctx;
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.58 + white * 0.42;
        data[i] = last * 0.8;
      }
      return buffer;
    }
    setMuted(muted) {
      this.muted = muted;
      if (!this.master || !this.ctx) return;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.06);
    }
    toggleMuted() {
      this.setMuted(!this.muted);
      return this.muted;
    }
    update(dt, car, mode = "race") {
      if (!this.ready || !this.ctx || this.ctx.state !== "running") return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const speedKmh = car.getDisplayedSpeed();
      const speedRatio = clamp(car.speed / 82, 0, 1.2);
      const boosting = car.getBoostIntensity();
      const drifting = car.drifting ? car.getDriftIntensity() : 0;
      const throttle = car.throttle || 0;
      const air = car.inAir;
      const active = mode === "race" || mode === "countdown";
      const gearBands = [0, 36, 69, 106, 148, 196, 330];
      let gear = 1;
      for (let i = 1; i < gearBands.length - 1; i++) {
        if (speedKmh >= gearBands[i - 1]) gear = i;
      }
      gear = Math.min(gear, 6);
      const lower = gearBands[gear - 1];
      const upper = gearBands[gear];
      let gearRpm = clamp((speedKmh - lower) / Math.max(1, upper - lower), 0, 1);
      if (car.boosting) gearRpm = Math.min(1.2, gearRpm + 0.18);
      const idle = active ? 0.16 : 0.055;
      const rpm = clamp(idle + gearRpm * 0.8 + speedRatio * 0.18, 0, 1.35);
      const base = active ? 38 + rpm * 98 + (car.drifting ? 8 : 0) + (air ? 8 : 0) : 38;
      const gainTarget = active ? (0.035 + throttle * 0.05 + speedRatio * 0.055) * (car.crashed ? 0.35 : 1) : 0.014;
      this.engineOscA.frequency.setTargetAtTime(base, now, 0.055);
      this.engineOscB.frequency.setTargetAtTime(base * 0.5, now, 0.07);
      this.engineOscSub.frequency.setTargetAtTime(base * 0.25, now, 0.09);
      this.engineOscA.detune.setTargetAtTime((car.boosting ? 14 : 3) + Math.sin(now * 1.7) * 2.5, now, 0.06);
      this.engineGain.gain.setTargetAtTime(gainTarget, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(300 + speedRatio * 1150 + throttle * 340, now, 0.08);
      this.engineFilter.Q.setTargetAtTime(1.1 + throttle * 1.4, now, 0.1);
      this.lastGear = gear;
      const windTarget = active ? Math.pow(clamp((speedKmh - 22) / 260, 0, 1), 1.6) * 0.075 * (air ? 1.35 : 1) : 1e-4;
      this.windGain.gain.setTargetAtTime(Math.max(1e-4, windTarget), now, 0.13);
      this.windFilter.frequency.setTargetAtTime(540 + speedRatio * 1500, now, 0.13);
      const slide = drifting * 0.115 + (car.brake > 0.85 && car.speed > 22 ? 0.035 : 0);
      this.tyreGain.gain.setTargetAtTime(slide + (car.inAir ? 0 : 1e-4), now, 0.06);
      this.tyreFilter.frequency.setTargetAtTime(1200 + Math.abs(car.lateralVel) * 120 + (car.brake > 0.4 ? 500 : 0), now, 0.09);
      this.tyreFilter.Q.setTargetAtTime(1.6 + drifting * 2.4, now, 0.12);
      this.boostGain.gain.setTargetAtTime(1e-4 + boosting * 0.07, now, 0.07);
      this.boostFilter.frequency.setTargetAtTime(1600 + boosting * 2200, now, 0.1);
      this.boostFilter.Q.setTargetAtTime(0.7 + boosting * 1.8, now, 0.1);
    }
    _tone({ frequency = 440, duration = 0.16, type = "sine", gain = 0.1, attack = 5e-3, release = 0.12, slide = 0 }) {
      if (!this.ready || !this.ctx) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, frequency + slide), now + duration);
      g.gain.setValueAtTime(1e-4, now);
      g.gain.exponentialRampToValueAtTime(Math.max(2e-4, gain), now + attack);
      g.gain.exponentialRampToValueAtTime(1e-4, now + duration + release);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + release + 0.05);
    }
    _noiseBurst({ duration = 0.18, gain = 0.08, frequency = 900, q = 1.2, type = "lowpass", slide = 0 }) {
      if (!this.ready || !this.ctx || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(frequency, now);
      if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), now + duration);
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(1e-4, now);
      g.gain.exponentialRampToValueAtTime(Math.max(2e-4, gain), now + 6e-3);
      g.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      source.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      source.start(now);
      source.stop(now + duration + 0.03);
    }
    playCountdown(number, go = false) {
      if (!this.ready) return;
      if (go) {
        this._tone({ frequency: 660, duration: 0.12, type: "sine", gain: 0.13 });
        this._tone({ frequency: 990, duration: 0.3, type: "triangle", gain: 0.09, release: 0.28 });
        this._tone({ frequency: 1320, duration: 0.55, type: "sine", gain: 0.05, release: 0.4 });
      } else {
        this._tone({ frequency: 380 + (3 - number) * 28, duration: 0.09, type: "square", gain: 0.055, release: 0.06 });
        this._tone({ frequency: 760, duration: 0.04, type: "sine", gain: 0.035, release: 0.04 });
      }
    }
    playCheckpoint() {
      if (!this.ready) return;
      this._tone({ frequency: 620, duration: 0.11, type: "triangle", gain: 0.08 });
      this._tone({ frequency: 930, duration: 0.24, type: "triangle", gain: 0.065, release: 0.24 });
      this._tone({ frequency: 1240, duration: 0.35, type: "sine", gain: 0.035, release: 0.34 });
    }
    playBoost() {
      if (!this.ready) return;
      this._noiseBurst({ duration: 0.38, gain: 0.1, frequency: 1e3, q: 0.8, type: "bandpass", slide: 2600 });
      this._tone({ frequency: 220, duration: 0.25, type: "sawtooth", gain: 0.055, slide: 420, release: 0.3 });
    }
    playCollision(intensity = 1) {
      if (!this.ready) return;
      const strength = clamp(intensity, 0.1, 1.4);
      this._noiseBurst({ duration: 0.22, gain: 0.08 * strength, frequency: 460, q: 0.8, type: "lowpass" });
      this._tone({ frequency: 82, duration: 0.14, type: "sine", gain: 0.12 * strength, slide: 22, release: 0.12 });
      this._tone({ frequency: 1460, duration: 0.08, type: "square", gain: 0.015 * strength, release: 0.05 });
    }
    playLanding(intensity = 1) {
      if (!this.ready) return;
      const strength = clamp(intensity / 16, 0.15, 1.2);
      this._noiseBurst({ duration: 0.28, gain: 0.08 * strength, frequency: 260, q: 0.7, type: "lowpass" });
      this._tone({ frequency: 74, duration: 0.18, type: "sine", gain: 0.15 * strength, slide: -12, release: 0.16 });
      this._noiseBurst({ duration: 0.16, gain: 0.035 * strength, frequency: 2200, q: 0.9, type: "bandpass" });
    }
    playJump() {
      if (!this.ready) return;
      this._noiseBurst({ duration: 0.5, gain: 0.045, frequency: 600, q: 0.8, type: "bandpass", slide: 1100 });
      this._tone({ frequency: 300, duration: 0.32, type: "triangle", gain: 0.035, slide: 80, release: 0.24 });
    }
    playCrash() {
      if (!this.ready) return;
      this._noiseBurst({ duration: 0.55, gain: 0.13, frequency: 750, q: 0.9, type: "lowpass", slide: -500 });
      this._tone({ frequency: 120, duration: 0.4, type: "square", gain: 0.07, slide: -60, release: 0.35 });
    }
    playRespawn() {
      if (!this.ready) return;
      this._tone({ frequency: 420, duration: 0.16, type: "sine", gain: 0.055, slide: 580 });
      this._tone({ frequency: 840, duration: 0.28, type: "triangle", gain: 0.035, slide: 720 });
    }
    playUI() {
      if (!this.ready) return;
      this._tone({ frequency: 510, duration: 0.04, type: "square", gain: 0.02, release: 0.02 });
    }
    playFinish() {
      if (!this.ready) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, index) => {
        const start = index * 0.11;
        setTimeout(() => {
          if (!this.ready) return;
          this._tone({ frequency: freq, duration: 0.28, type: "triangle", gain: 0.06, release: 0.28 });
          this._tone({ frequency: freq / 2, duration: 0.38, type: "sine", gain: 0.03, release: 0.25 });
        }, start * 1e3);
      });
      setTimeout(() => {
        if (!this.ready) return;
        [523.25, 659.25, 783.99, 1318.5].forEach((freq) => {
          this._tone({ frequency: freq, duration: 0.8, type: "sine", gain: 0.028, release: 0.5 });
        });
      }, 720);
    }
    rev(duration = 0.8) {
      if (!this.ready) return;
      this._tone({ frequency: 88, duration, type: "sawtooth", gain: 0.035, slide: 95, release: 0.4 });
    }
    suspend() {
      if (this.ctx?.state === "running") this.ctx.suspend().catch(() => {
      });
    }
    resume() {
      if (this.ctx?.state === "suspended") this.ctx.resume().catch(() => {
      });
    }
  };

  // main.js
  var { ShaderPass } = GalleryEngine;
  var { FXAAShader } = GalleryEngine;
  var THREE6 = GalleryEngine;
  var { EffectComposer } = GalleryEngine;
  var { RenderPass } = GalleryEngine;
  var { UnrealBloomPass } = GalleryEngine;
  var { OutputPass } = GalleryEngine;
  var BEST_KEY = "apex.skybound.best.v1";
  var MUTE_KEY = "apex.skybound.muted.v1";
  var CRASH_DURATION = 2.8;
  var ApexGame = class {
    constructor() {
      this.state = "loading";
      this.previousState = null;
      this.elapsed = 0;
      this.raceTime = 0;
      this.bestTime = this._loadBest();
      this.muted = true;
      this.keys = /* @__PURE__ */ new Set();
      this.touch = {
        left: /* @__PURE__ */ new Set(),
        right: /* @__PURE__ */ new Set(),
        throttle: /* @__PURE__ */ new Set(),
        brake: /* @__PURE__ */ new Set(),
        drift: /* @__PURE__ */ new Set(),
        boost: /* @__PURE__ */ new Set()
      };
      this.nextCheckpoint = 0;
      this.lastCheckpoint = -1;
      this.crash = null;
      this.countdownElapsed = 0;
      this.countdownStage = 3;
      this.goOverlay = 0;
      this.zonesShown = /* @__PURE__ */ new Set();
      this.frameTime = 0;
      this.lastTimestamp = 0;
      this.renderReady = false;
      this.firstFrame = true;
      this.pausedFrom = null;
      this.isTouch = isTouchDevice();
      this.lowPerfSamples = 0;
      this.qualityAdjusted = false;
      this.pendingVisibilityPause = false;
      this.audio = new AudioEngine();
    }
    async boot() {
      this.ui = null;
      try {
        this.ui = new GameUI({ track: new SkyTrack() });
      } catch (error) {
        console.error(error);
        this._showFatal("赛道数据构建失败，请刷新页面重试。");
        return;
      }
      this.track = this.ui.track;
      this.ui.setLoadProgress(0.08, "正在解析天空坐标…");
      await nextFrame();
      try {
        this._initRenderer();
      } catch (error) {
        console.error(error);
        Gallery.fail(error);
        this.ui.showError("WebGL 2 初始化失败。请确认浏览器已开启硬件加速，或换用最新版 Chrome / Edge / Safari。");
        return;
      }
      this.ui.setLoadProgress(0.2, "正在生成连续弯道与垂直回环…");
      await nextFrame();
      this._initScene();
      this.track.build(this.scene, this.renderer);
      this.ui.setLoadProgress(0.43, "正在架设断桥与空中跳台…");
      await nextFrame();
      this.world = new SkyWorld({
        scene: this.scene,
        track: this.track,
        renderer: this.renderer
      });
      if (this.isTouch) {
        this.world.sun.shadow.mapSize.set(1024, 1024);
        this.world.sun.shadow.map?.dispose();
        this.world.sun.shadow.map = null;
      }
      this.ui.setLoadProgress(0.68, "正在铺开晚霞与云海…");
      await nextFrame();
      this.car = new HeroCar(this.scene, this.track);
      this.effects = new Effects({
        scene: this.scene,
        track: this.track,
        renderer: this.renderer
      });
      this.cameraRig = new ChaseCamera(this.camera, this.track);
      this.ui.setLoadProgress(0.84, "正在调校悬挂、轮胎与摄像机…");
      await nextFrame();
      this._initPostProcessing();
      this._bindEvents();
      this._bindUi();
      this._initTouchInputs();
      this.ui.setMuted(this.muted);
      this.ui.setBestTime(this.bestTime);
      this.ui.setLoadProgress(0.96, "正在点亮终点灯组…");
      await nextFrame();
      this.track.update(0, 0, this.car.s, 0);
      this.effects.update(0, this.car, 0);
      this.world.update(0, 0, this.car.container.position, this.camera);
      this.cameraRig.update(0.016, this.car, 0);
      this.state = "menu";
      this.renderReady = true;
      this.ui.setLoadProgress(1, "准备就绪");
      this.ui.hideLoading();
      this.startRun();
      this._go();
      this.ui.hideCountdown();
      this.cameraRig.snap(this.car);
      this.waitingForDriver = true;
      Gallery.run((now, delta) => this._frame(now, delta), () => this.audio.ctx);
    }
    _showFatal(message) {
      Gallery.fail(message);
      const screen = document.getElementById("errorScreen");
      const error = document.getElementById("errorMessage");
      if (screen) screen.hidden = false;
      if (error) error.textContent = message;
      document.getElementById("loadingScreen")?.classList.add("is-hidden");
    }
    _initRenderer() {
      const canvas = document.getElementById("gl");
      this.renderer = new THREE6.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
        stencil: false
      });
      const pixelRatio = Gallery.ratio(192e4);
      this.renderer.setPixelRatio(pixelRatio);
      this.renderer.setSize(Gallery.width, Gallery.height, false);
      this.renderer.outputColorSpace = THREE6.SRGBColorSpace;
      this.renderer.toneMapping = THREE6.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.98;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE6.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.setClearColor(658194, 1);
      this.renderer.debug.checkShaderErrors = true;
    }
    _initScene() {
      this.scene = new THREE6.Scene();
      this.scene.name = "apex-sky-circuit";
      this.camera = new THREE6.PerspectiveCamera(
        58,
        Gallery.width / Gallery.height,
        0.12,
        4200
      );
      this.camera.position.set(0, 8, 18);
      this.scene.add(this.camera);
    }
    _initPostProcessing() {
      const size = this.renderer.getDrawingBufferSize(new THREE6.Vector2());
      const samples = 0;
      const renderTarget = new THREE6.WebGLRenderTarget(size.x, size.y, {
        type: THREE6.HalfFloatType,
        format: THREE6.RGBAFormat,
        colorSpace: THREE6.LinearSRGBColorSpace,
        samples
      });
      renderTarget.texture.name = "apex.beauty";
      this.composer = new EffectComposer(this.renderer, renderTarget);
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(Gallery.width, Gallery.height);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(
        new THREE6.Vector2(Gallery.width, Gallery.height),
        this.isTouch ? 0.24 : 0.27,
        0.48,
        1
      );
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
      this.aa = new ShaderPass(FXAAShader);
      this.aa.uniforms.resolution.value.set(1 / size.x, 1 / size.y);
      this.composer.addPass(this.aa);
    }
    _loadBest() {
      try {
        const raw = localStorage.getItem(BEST_KEY);
        const value = raw == null ? NaN : Number(raw);
        return Number.isFinite(value) && value > 0 ? value : null;
      } catch {
        return null;
      }
    }
    _saveBest(value) {
      try {
        localStorage.setItem(BEST_KEY, String(value));
      } catch {
      }
    }
    _loadMuted() {
      try {
        return localStorage.getItem(MUTE_KEY) === "1";
      } catch {
        return false;
      }
    }
    _saveMuted() {
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
      } catch {
      }
    }
    _bindUi() {
      this.ui.onStart(() => this.startRun());
      this.ui.onSoundToggle(() => this.toggleSound());
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", fn);
      };
      bind("resumeBtn", () => this.resume());
      bind("restartBtnPause", () => this.startRun());
      bind("quitBtn", () => this.quitToMenu());
      bind("retryBtn", () => this.startRun());
      bind("menuBtn", () => this.quitToMenu());
      bind("resetNowBtn", () => this.resetToCheckpoint());
      bind("pauseBtn", () => this.togglePause());
      bind("helpBtn", () => this.ui.showHelp());
      bind("menuHelpBtn", () => this.ui.showHelp());
      bind("closeHelpBtn", () => this.ui.hideHelp());
      bind("helpCloseBtn2", () => this.ui.hideHelp());
      bind("reloadBtn", () => window.location.reload());
      document.getElementById("helpScreen")?.addEventListener("click", (event) => {
        if (event.target === event.currentTarget) this.ui.hideHelp();
      });
    }
    _bindEvents() {
      window.addEventListener("keydown", (event) => this._onKeyDown(event), { passive: false });
      window.addEventListener("keyup", (event) => {
        this.keys.delete(event.code);
      });
      window.addEventListener("blur", () => {
        this.keys.clear();
        this._releaseTouchControls();
      });
      document.addEventListener("visibilitychange", () => {
        this.keys.clear();
        this._releaseTouchControls();
      });
      window.addEventListener("resize", () => this._onResize());
      window.addEventListener("orientationchange", () => {
        window.setTimeout(() => this._onResize(), 180);
      });
      this.renderer.domElement.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        this._showFatal("WebGL 上下文已丢失。请刷新页面重新点火。");
      });
    }
    _initTouchInputs() {
      const road = document.querySelector("#gl");
      const release = (id) => {
        for (const action of ["throttle", "left", "right"]) this.touch[action].delete(id);
      };
      const steer = (e) => {
        const x = (e.clientX - Gallery.left) / Gallery.width;
        this.touch.left.delete(e.pointerId);
        this.touch.right.delete(e.pointerId);
        if (x < 0.35) this.touch.left.add(e.pointerId);
        else if (x > 0.65) this.touch.right.add(e.pointerId);
      };
      road.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || Gallery.visible()) return;
        road.setPointerCapture(e.pointerId);
        this.touch.throttle.add(e.pointerId);
        steer(e);
      });
      road.addEventListener("pointermove", (e) => {
        if (this.touch.throttle.has(e.pointerId)) steer(e);
      });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        road.addEventListener(type, (e) => release(e.pointerId));
      }
      const controls = document.querySelectorAll("[data-control]");
      for (const button of controls) {
        const control = button.dataset.control;
        if (!this.touch[control]) continue;
        const down = (event) => {
          event.preventDefault();
          this.touch[control].add(event.pointerId);
          button.classList.add("is-held");
          if (button.setPointerCapture) {
            try {
              button.setPointerCapture(event.pointerId);
            } catch {
            }
          }
        };
        const up = (event) => {
          this.touch[control].delete(event.pointerId);
          if (this.touch[control].size === 0) button.classList.remove("is-held");
        };
        button.addEventListener("pointerdown", down, { passive: false });
        button.addEventListener("pointerup", up);
        button.addEventListener("pointercancel", up);
        button.addEventListener("lostpointercapture", up);
        button.addEventListener("contextmenu", (event) => event.preventDefault());
      }
    }
    _releaseTouchControls() {
      for (const key of Object.keys(this.touch)) this.touch[key].clear();
      document.querySelectorAll(".touch-btn.is-held").forEach((button) => button.classList.remove("is-held"));
    }
    _onKeyDown(event) {
      const code = event.code;
      const racing = this.state === "racing";
      const active = racing || this.state === "countdown";
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        if (active) event.preventDefault();
      }
      if (["ShiftLeft", "ShiftRight"].includes(code) && active) event.preventDefault();
      if (code === "Escape") {
        event.preventDefault();
        if (this.ui && document.getElementById("helpScreen")?.classList.contains("is-on")) {
          this.ui.hideHelp();
          return;
        }
        if (this.state === "paused") this.resume();
        else if (this.state === "racing" || this.state === "countdown") this.pause();
        return;
      }
      if (code === "KeyM" && !event.repeat) {
        this.toggleSound();
        return;
      }
      if (code === "KeyR" && !event.repeat) {
        if (racing || this.state === "paused") {
          if (this.state === "paused") this.resume();
          this.resetToCheckpoint();
        }
        return;
      }
      if (code === "Enter" && !event.repeat) {
        if (this.state === "menu" && !document.getElementById("helpScreen")?.classList.contains("is-on")) {
          this.startRun();
        } else if (this.state === "paused") {
          this.resume();
        } else if (this.state === "finished") {
          this.startRun();
        }
        return;
      }
      if (active) this.keys.add(code);
    }
    _onResize() {
      if (!this.renderer) return;
      const width = Gallery.width;
      const height = Gallery.height;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      const ratio = Gallery.ratio(192e4);
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(width, height, false);
      if (this.composer) {
        this.composer.setPixelRatio(ratio);
        this.composer.setSize(width, height);
        this.aa.uniforms.resolution.value.set(1 / this.renderer.domElement.width, 1 / this.renderer.domElement.height);
      }
      this._lastTimestamp = performance.now();
    }
    _inputState() {
      const pressed = (code) => this.keys.has(code);
      const touch = this.touch;
      const throttle = pressed("KeyW") || pressed("ArrowUp") || touch.throttle.size > 0;
      const brake = pressed("KeyS") || pressed("ArrowDown") || touch.brake.size > 0;
      const left = pressed("KeyA") || pressed("ArrowLeft") || touch.left.size > 0;
      const right = pressed("KeyD") || pressed("ArrowRight") || touch.right.size > 0;
      const drift = pressed("Space") || touch.drift.size > 0;
      const boost = pressed("ShiftLeft") || pressed("ShiftRight") || touch.boost.size > 0;
      return {
        throttle: throttle ? 1 : 0,
        brake: brake ? 1 : 0,
        steer: (left ? 1 : 0) - (right ? 1 : 0),
        drift,
        boost
      };
    }
    startRun() {
      if (!this.renderReady) return;
      Gallery.play(true);
      if (this.state === "countdown" || this.state === "racing") return;
      if (this.state === "paused") this.ui.hidePause();
      document.activeElement?.blur?.();
      this.keys.clear();
      this._releaseTouchControls();
      if (!this.muted) this._ensureAudio();
      this.track.resetCheckpoints();
      this.nextCheckpoint = 0;
      this.lastCheckpoint = -1;
      this.raceTime = 0;
      this.crash = null;
      this.zonesShown.clear();
      this.countdownElapsed = 0;
      this.countdownStage = 3;
      this.goOverlay = 0;
      this.car.placeAt(this.track.spawnS, {
        speed: 0,
        lateral: 0,
        boost: 82
      });
      this.car.topSpeed = 0;
      this.car.totalDriftTime = 0;
      this.car.driftTime = 0;
      this.car.collisionCount = 0;
      this.car.finished = false;
      this.car.crashed = false;
      this.car.throttle = 0;
      this.car.brake = 0;
      this.car.drifting = false;
      this.car.boosting = false;
      this.car.controlsEnabled = false;
      this.car.landingImpact = 0;
      this.car.cameraShake = 0;
      const wasMenu = this.state === "menu";
      this.waitingForDriver = false;
      this.state = "countdown";
      this.ui.hideFinish();
      this.ui.hidePause();
      this.ui.hideHelp();
      this.ui.prepareRun({ bestTime: this.bestTime, totalCp: this.track.checkpoints.length });
      this.ui.setTimerState("ARMED");
      this.ui.setCountdown(3);
      this.ui.showCountdown();
      this.ui.showSystemPill("ENGINE ARMED", 900);
      this.track.setStartLights("countdown");
      this.cameraRig.setMode("chase");
      this.cameraRig.transition = 1;
      if (!wasMenu) {
        this.cameraRig.snap(this.car);
      }
      this.audio.playCountdown(3);
      this._lastTimestamp = performance.now();
    }
    _ensureAudio() {
      if (this.audio.ready) {
        this.audio.setMuted(this.muted);
        return;
      }
      this.audio.init().then(() => {
        this.audio.setMuted(this.muted);
      }).catch(() => {
      });
    }
    async toggleSound() {
      const next = !this.muted;
      this.muted = next;
      this.ui.setMuted(this.muted);
      this._saveMuted();
      if (!next) {
        await this.audio.init();
        this.audio.setMuted(false);
        this.audio.playUI();
      } else {
        if (!this.audio.ready) await this.audio.init();
        this.audio.setMuted(true);
      }
    }
    pause() {
      if (!["racing", "countdown"].includes(this.state)) return;
      this.previousState = this.state;
      this.state = "paused";
      Gallery.play(false);
      this.pausedFrom = this.previousState;
      this.keys.clear();
      this._releaseTouchControls();
      const passed = this.track.checkpoints.filter((cp) => cp.passed).length;
      this.hideOnResume = !Gallery.visible();
      if (this.hideOnResume) Gallery.toggleUI();
      this.ui.showPause({
        time: this.raceTime,
        passed,
        total: this.track.checkpoints.length
      });
      this.ui.setTimerState("PAUSED");
      this._lastTimestamp = performance.now();
    }
    resume() {
      if (this.state !== "paused") return;
      this.state = this.pausedFrom || "racing";
      if (this.hideOnResume && Gallery.visible()) Gallery.toggleUI();
      Gallery.play(true);
      this.ui.hidePause();
      this.ui.setTimerState(this.state === "countdown" ? "ARMED" : "LIVE");
      this.keys.clear();
      this._releaseTouchControls();
      if (this.audio.ready) this.audio.resume();
      this._lastTimestamp = performance.now();
    }
    quitToMenu() {
      Gallery.play(true);
      this.state = "menu";
      this.keys.clear();
      this._releaseTouchControls();
      this.crash = null;
      this.car.crashed = false;
      this.car.finished = false;
      this.car.placeAt(this.track.spawnS, { speed: 0, boost: 82 });
      this.car.controlsEnabled = false;
      this.track.resetCheckpoints();
      this.track.setStartLights("off");
      this.nextCheckpoint = 0;
      this.lastCheckpoint = -1;
      this.ui.hideCrash();
      this.ui.hidePause();
      this.ui.hideFinish();
      this.ui.hideCountdown();
      this.ui.hideHud();
      this.ui.showMenu(this.bestTime);
      this.cameraRig.setMode("menu");
      this.cameraRig.snap(this.car);
      if (this.audio.ready) this.audio.setMuted(this.muted);
      this._lastTimestamp = performance.now();
    }
    resetToCheckpoint() {
      if (!["racing", "paused"].includes(this.state)) return;
      if (this.state === "paused") this.resume();
      if (!this.car) return;
      const frame = this.track.getResetFrame(this.lastCheckpoint);
      const wasCrashed = this.car.crashed;
      this.car.placeAt(frame.s, {
        speed: 0,
        lateral: 0,
        boost: Math.max(38, this.car.boostMeter)
      });
      this.car.controlsEnabled = true;
      this.crash = null;
      this.ui.hideCrash();
      this.car.events.length = 0;
      this.effects.respawnPuff(this.car);
      this.audio.playRespawn();
      this.cameraRig.setMode("chase");
      this.cameraRig.snap(this.car);
      this.cameraRig.addShake(0.22);
      this.ui.showSystemPill(wasCrashed ? "CHECKPOINT RECOVERY" : "RETURNED TO CHECKPOINT", 1350);
      this.ui.setTimerState("LIVE");
      this._releaseTouchControls();
      this._lastTimestamp = performance.now();
    }
    _togglePause() {
      if (this.state === "paused") this.resume();
      else if (this.state === "racing" || this.state === "countdown") this.pause();
    }
    togglePause() {
      this._togglePause();
    }
    _update(dt) {
      if (this.state === "menu") {
        this.elapsed += dt;
        this._updateMenu(dt);
        return;
      }
      if (this.state === "paused") {
        if (this.audio.ready) this.audio.update(dt, this.car, "paused");
        return;
      }
      this.elapsed += dt;
      if (this.state === "countdown") {
        this._updateCountdown(dt, this.wallDt ?? dt);
      } else if (this.state === "racing") {
        this._updateRace(dt, this.wallDt ?? dt);
      } else if (this.state === "finished") {
        this._updateFinished(dt);
      }
      if (this.audio.ready) {
        const mode = this.state === "countdown" ? "countdown" : this.state === "finished" ? "finished" : "race";
        this.audio.update(dt, this.car, mode);
      }
    }
    _updateMenu(dt) {
      this.car.updateVisual(dt, { throttle: 0, brake: 0, steer: 0, drift: false, boost: false });
      this.cameraRig.update(dt, this.car, this.elapsed, {});
      this.world.update(dt, this.elapsed, this.car.container.position, this.camera);
      this.track.update(dt, this.elapsed, this.car.s, 0);
      this.effects.update(dt, this.car, this.elapsed);
      this.ui.updateSpeedFx(0, 0);
      if (this.audio.ready) this.audio.update(dt, this.car, "menu");
    }
    _updateCountdown(dt, wallDt = dt) {
      this.countdownElapsed += wallDt;
      this.cameraRig.update(dt, this.car, this.elapsed, {});
      this.car.updateVisual(dt, { throttle: 0, brake: 0, steer: 0, drift: false, boost: false });
      this.world.update(dt, this.elapsed, this.car.container.position, this.camera);
      this.track.update(dt, this.elapsed, this.car.s, 0);
      this.effects.update(dt, this.car, this.elapsed);
      const phase = Math.min(2, Math.floor(this.countdownElapsed));
      const value = 3 - phase;
      if (this.countdownElapsed < 3) {
        if (value !== this.countdownStage) {
          this.countdownStage = value;
          this.ui.setCountdown(value);
          this.audio.playCountdown(value);
        }
      }
      const input = this._inputState();
      this.ui.update({
        time: 0,
        car: this.car,
        progress: this.car.s,
        bestTime: this.bestTime,
        timerState: "ARMED"
      });
      this.ui.updateSpeedFx(0, 0);
      if (this.countdownElapsed >= 3) this._go();
    }
    _go() {
      this.state = "racing";
      this.raceTime = 0;
      this.countdownStage = 0;
      this.goOverlay = 0.9;
      this.car.controlsEnabled = true;
      this.ui.setTimerState("LIVE");
      this.ui.setCountdown("GO", true);
      this.audio.playCountdown(0, true);
      this.audio.rev(0.45);
      this.track.setStartLights("go");
      window.setTimeout(() => {
        this.track.setStartLights("off");
      }, 1200);
      this.ui.showSystemPill("FULL SEND", 1200);
      this._lastTimestamp = performance.now();
    }
    _updateRace(dt, wallDt = dt) {
      const input = this._inputState();
      if (input.throttle || input.brake || input.boost) this.waitingForDriver = false;
      if (!this.waitingForDriver) this.raceTime += wallDt;
      const controlsEnabled = !this.car.crashed;
      this.car.step(dt, input, { controlsEnabled });
      this._processCarEvents();
      if (this.car.crashed && !this.crash) {
        this._beginCrash(this.car.crashReason || "out-of-bounds");
      }
      this._checkCheckpoints();
      this._checkZones();
      this._checkFinish();
      if (this.state !== "racing") return;
      if (this.crash) {
        this.crash.remaining -= wallDt;
        this.ui.updateCrash(this.crash.remaining);
        if (this.crash.remaining <= 0) {
          this.resetToCheckpoint();
        }
      }
      this.cameraRig.update(dt, this.car, this.elapsed, {});
      this.world.update(dt, this.elapsed, this.car.container.position, this.camera);
      this.track.update(dt, this.elapsed, this.car.s, this.car.getBoostIntensity());
      this.effects.update(dt, this.car, this.elapsed);
      this.ui.update({
        time: this.raceTime,
        car: this.car,
        progress: this.car.s,
        bestTime: this.bestTime,
        timerState: "LIVE"
      });
      if (this.goOverlay > 0) {
        this.goOverlay -= dt;
        if (this.goOverlay <= 0) this.ui.hideCountdown();
      }
    }
    _updateFinished(dt) {
      this.cameraRig.update(dt, this.car, this.elapsed, {});
      this.world.update(dt, this.elapsed, this.car.container.position, this.camera);
      this.track.update(dt, this.elapsed, this.car.s, 0);
      this.effects.update(dt, this.car, this.elapsed);
    }
    _processCarEvents() {
      const events = this.car.consumeEvents();
      for (const event of events) {
        this.effects.onEvent(event, this.car);
        if (event.type === "wall") {
          this.cameraRig.addShake(clamp(event.intensity * 6e-3, 0.02, 0.17));
          this.audio.playCollision(clamp(event.intensity / 10, 0.15, 1.1));
          if (event.intensity > 9) this.ui.flashHit(0.15);
        } else if (event.type === "land") {
          this.cameraRig.addShake(clamp(event.intensity * 8e-3, 0.02, 0.28));
          this.audio.playLanding(event.intensity);
        } else if (event.type === "jump") {
          this.cameraRig.addShake(0.1);
          this.audio.playJump();
          this.ui.showSystemPill("AIRTIME / 腾空", 1100);
        } else if (event.type === "boostPad") {
          this.cameraRig.addShake(0.12);
          this.audio.playBoost();
          this.ui.showSystemPill(event.pad.title || "TRACK BOOST", 1300);
        } else if (event.type === "crash") {
          this._beginCrash(event.reason);
        }
      }
    }
    _beginCrash(reason) {
      if (this.crash) return;
      this.crash = {
        reason,
        remaining: CRASH_DURATION,
        duration: CRASH_DURATION
      };
      this.ui.showCrash(reason, CRASH_DURATION);
      this.audio.playCrash();
      this.cameraRig.addShake(0.8);
    }
    _checkCheckpoints() {
      const cps = this.track.checkpoints;
      while (this.nextCheckpoint < cps.length && this.car.s >= cps[this.nextCheckpoint].s) {
        const cp = cps[this.nextCheckpoint];
        if (!cp.passed) {
          cp.passed = true;
          cp.time = this.raceTime;
          this.lastCheckpoint = cp.index;
          this.track.setCheckpointPassed(cp.index, cp.time);
          this.nextCheckpoint++;
          this.ui.showCheckpointToast(cp, this.raceTime);
          this.audio.playCheckpoint();
          this.cameraRig.addShake(0.035);
          if (this.nextCheckpoint === cps.length) {
            window.setTimeout(() => {
              if (this.state === "racing") this.ui.showSystemPill("FINISH LINE ARMED", 1600);
            }, 800);
          }
        } else {
          this.nextCheckpoint++;
        }
      }
    }
    _checkZones() {
      const s = this.car.s;
      for (let i = 0; i < this.track.zones.length; i++) {
        const zone = this.track.zones[i];
        if (s >= zone.startS && s <= zone.endS && !this.zonesShown.has(i)) {
          this.zonesShown.add(i);
          if (!this.crash) this.ui.showZoneToast(zone, i);
        }
      }
    }
    _checkFinish() {
      if (this.state !== "racing") return;
      const all = this.track.checkpoints.every((cp) => cp.passed);
      if (!all) return;
      if (this.car.s < this.track.finishS) return;
      this._finishRace();
    }
    _finishRace() {
      if (!Gallery.visible()) Gallery.toggleUI();
      this.state = "finished";
      this.car.finished = true;
      this.car.controlsEnabled = false;
      this.car.speed = 0;
      this.car.lateralVel = 0;
      this.car.throttle = 0;
      this.car.brake = 0;
      this.car.drifting = false;
      this.car.boosting = false;
      this.car.events.length = 0;
      this.crash = null;
      this.ui.hideCrash();
      this.ui.hideCountdown();
      this.ui.setTimerState("COMPLETE");
      const finalTime = this.raceTime;
      const previousBest = this.bestTime;
      const isNewBest = !Number.isFinite(previousBest) || finalTime < previousBest;
      if (isNewBest) {
        this.bestTime = finalTime;
        this._saveBest(finalTime);
      }
      this.ui.setBestTime(this.bestTime);
      const splits = this.track.checkpoints.map((cp) => ({
        number: cp.number,
        title: cp.title,
        time: cp.time
      }));
      this.ui.showFinish({
        time: finalTime,
        best: this.bestTime,
        isNewBest,
        splits,
        topSpeed: this.car.topSpeed * 3.6,
        driftTime: this.car.totalDriftTime,
        contacts: this.car.collisionCount
      });
      this.cameraRig.startFinishOrbit();
      this.effects.celebrate(this.car);
      this.audio.playFinish();
      this.ui.setBestTime(this.bestTime);
      this._releaseTouchControls();
      this._lastTimestamp = performance.now();
    }
    _render(dt, force = false) {
      if (!this.renderer || !this.scene || !this.camera) return;
      if (this.composer) {
        this.composer.render(dt);
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      if (this.firstFrame) {
        this.firstFrame = false;
      }
    }
    _frame(timestamp, delta) {
      if (!this.renderReady) return;
      const dt = Math.min(delta, 0.05);
      this.wallDt = delta;
      this.frameTime = dt;
      this._update(dt);
      this.renderer.shadowMap.needsUpdate = this.firstFrame || !this.waitingForDriver;
      this._render(dt);
    }
  };
  var game = new ApexGame();
  game.boot().catch((error) => {
    console.error(error);
    game._showFatal("初始化过程中发生错误。请刷新页面或检查控制台。");
  });
})();
