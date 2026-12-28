(() => {
  // shaders.js
  var NOISE_GLSL = (
    /* glsl */
    `
  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }

  float noise3(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash13(p + vec3(0.0, 0.0, 0.0));
    float n100 = hash13(p + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(p + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(p + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(p + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(p + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(p + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(p + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3(vec3 p) {
    mat3 turn = mat3(
      0.00, 0.80, 0.60,
      -0.80, 0.36, -0.48,
      -0.60, -0.48, 0.64
    );
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amplitude * noise3(p);
      p = turn * p * 2.03 + vec3(1.7, 9.2, 3.1);
      amplitude *= 0.5;
    }
    return value;
  }

  float fbm3Low(vec3 p) {
    mat3 turn = mat3(
      0.00, 0.80, 0.60,
      -0.80, 0.36, -0.48,
      -0.60, -0.48, 0.64
    );
    float value = 0.0;
    float amplitude = 0.55;
    for (int i = 0; i < 3; i++) {
      value += amplitude * noise3(p);
      p = turn * p * 2.07 + vec3(3.7, 1.2, 8.3);
      amplitude *= 0.48;
    }
    return value;
  }

  float noise2(vec2 x) {
    vec2 p = floor(x);
    vec2 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(p);
    float b = hash12(p + vec2(1.0, 0.0));
    float c = hash12(p + vec2(0.0, 1.0));
    float d = hash12(p + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  /**
   * Distance to the nearest Voronoi cell border: F2 - F1.
   * A low value means the pixel sits in a fissure between two cells.
   */
  float voronoiEdge(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    float d1 = 8.0;
    float d2 = 8.0;

    for (int k = -1; k <= 1; k++) {
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec3 g = vec3(float(i), float(j), float(k));
          vec3 o = hash33(p + g);
          vec3 r = g + o - f;
          float d = dot(r, r);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
    }
    return sqrt(d2) - sqrt(d1);
  }

  /**
   * Same metric, but also returns a stable random value for the pair of cells
   * bordering the pixel. This lets a fractal crack network keep only some of
   * its seams instead of reading as a complete geodesic cage.
   */
  vec3 voronoiEdgeMasked(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    float d1 = 8.0;
    float d2 = 8.0;
    float cellA = 0.0;
    float cellB = 0.0;

    for (int k = -1; k <= 1; k++) {
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec3 g = vec3(float(i), float(j), float(k));
          vec3 o = hash33(p + g);
          vec3 r = g + o - f;
          float d = dot(r, r);
          float cellHash = hash13(p + g + 0.37);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            cellB = cellA;
            cellA = cellHash;
          } else if (d < d2) {
            d2 = d;
            cellB = cellHash;
          }
        }
      }
    }

    float edgeRandom = fract(
      cellA * 137.13 + cellB * 293.71 + cellA * cellB * 31.7
    );
    return vec3(sqrt(d2) - sqrt(d1), edgeRandom, fract(edgeRandom * 17.13 + 0.31));
  }

  float saturate(float x) {
    return clamp(x, 0.0, 1.0);
  }
`
  );

  // uniforms.js
  var THREE = GalleryEngine;
  var globals = {
    uTime: { value: 0 },
    uWaveTime: { value: 0 },
    uEnergy: { value: 1 },
    uResonance: { value: 0 },
    uPixelRatio: { value: 1 },
    uViewScale: { value: 1e3 },
    uPointerOrigin: { value: new THREE.Vector3(0, 0, 12) },
    uPointerDir: { value: new THREE.Vector3(0, 0, -1) },
    uPointerNdc: { value: new THREE.Vector2(0, 0) },
    uPointerAspect: { value: 1.6 },
    uPointerRadius: { value: 1.45 },
    uPointerStrength: { value: 0 },
    uPointerHeat: { value: 0 },
    uWaveStart: { value: [-999, -999, -999, -999] },
    uWaveStrength: { value: [0, 0, 0, 0] },
    uPrimary: { value: new THREE.Color("#ffb45c") },
    uPrimaryHot: { value: new THREE.Color("#fff0c6") },
    uSecondary: { value: new THREE.Color("#6fd7e8") },
    uRingTint: { value: new THREE.Color("#d5b38b") },
    uStarWarm: { value: new THREE.Color("#ffd5a2") },
    uStarCool: { value: new THREE.Color("#a6d8ef") },
    uNebulaA: { value: new THREE.Color("#17384d") },
    uNebulaB: { value: new THREE.Color("#282038") }
  };
  function withGlobals(local = {}) {
    return Object.assign({}, globals, local);
  }
  var PARTICLE_COUNT = 8e4;

  // core.js
  var THREE2 = GalleryEngine;
  var vertexShader = (
    /* glsl */
    `
  uniform float uTime;

  varying vec3 vLocalDir;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vRelief;

  ${NOISE_GLSL}

  float surfaceRadius(vec3 dir) {
    vec3 flow = dir * 1.55 + vec3(0.0, uTime * 0.009, 0.0);
    float broad = fbm3Low(flow + vec3(4.1, 8.3, 1.7));
    float ridge = 1.0 - abs(fbm3Low(flow * 2.9 + vec3(11.2, 2.4, 7.1)) * 2.0 - 1.0);
    float grain = noise3(dir * 15.0 + vec3(2.0, 0.0, 9.0));
    float detail = fbm3Low(flow * 5.7 + vec3(9.1, 4.2, 1.3));
    float micro = noise3(dir * 26.0 + vec3(7.2, 2.4, 5.8));
    float relief = (broad - 0.48) * 0.18
      + (ridge - 0.52) * 0.08
      + (detail - 0.49) * 0.045
      + (grain - 0.5) * 0.014
      + (micro - 0.5) * 0.007;
    return 1.55 + relief;
  }

  void main() {
    vec3 dir = normalize(position);
    vec3 reference = abs(dir.y) > 0.94 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    vec3 tangentX = normalize(cross(reference, dir));
    vec3 tangentY = normalize(cross(dir, tangentX));

    float eps = 0.006;
    vec3 dirX = normalize(dir + tangentX * eps);
    vec3 dirY = normalize(dir + tangentY * eps);

    vec3 point = dir * surfaceRadius(dir);
    vec3 pointX = dirX * surfaceRadius(dirX);
    vec3 pointY = dirY * surfaceRadius(dirY);
    vec3 normal = normalize(cross(pointX - point, pointY - point));

    vec4 world = modelMatrix * vec4(point, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vLocalDir = dir;
    vRelief = length(point) - 1.55;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
  );
  var fragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uTime;
  uniform float uEnergy;
  uniform float uResonance;
  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;

  varying vec3 vLocalDir;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vRelief;

  ${NOISE_GLSL}

  vec3 obsidianEnvironment(vec3 dir, vec3 lightKey, vec3 lightFill) {
    vec3 low = vec3(0.0018, 0.0034, 0.0068);
    vec3 high = vec3(0.011, 0.019, 0.031);
    vec3 env = mix(low, high, smoothstep(-0.72, 0.88, dir.y));

    // A long, warm reflection of the key source across the polished crust.
    float keyBand = pow(max(dot(dir, lightKey), 0.0), 34.0);
    env += uPrimary * keyBand * 0.14;

    // Cool light from the opposite edge of the universe.
    float fillBand = pow(max(dot(dir, lightFill), 0.0), 10.0);
    env += uSecondary * fillBand * 0.07;

    // A tight reflected highlight keeps the black material from feeling flat.
    float window = pow(max(dot(dir, normalize(vec3(-0.18, 0.36, 0.92))), 0.0), 68.0);
    env += mix(uPrimaryHot, uPrimary, 0.7) * window * 0.11;

    float horizon = exp(-abs(dir.y - 0.06) * 17.0);
    env += mix(uSecondary, uPrimary, 0.42) * horizon * 0.022;

    return env;
  }

  void main() {
    vec3 dir = normalize(vLocalDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vWorldNormal);

    // ---- polished micro relief ----------------------------------------
    float microHeight = fbm3Low(dir * 10.5 + vec3(0.0, uTime * 0.01, 4.7));
    microHeight += noise3(dir * 23.0 + vec3(3.1, 8.2, 1.4)) * 0.16;
    float dHdx = dFdx(microHeight);
    float dHdy = dFdy(microHeight);
    vec3 dPdx = dFdx(vWorldPos);
    vec3 dPdy = dFdy(vWorldPos);
    vec3 r1 = cross(dPdy, N);
    vec3 r2 = cross(N, dPdx);
    float fDet = dot(dPdx, r1);
    vec3 normalGradient = sign(fDet) * (dHdx * r1 + dHdy * r2);
    N = normalize(abs(fDet) * N - normalGradient * 0.045);

    // ---- dark mineral body --------------------------------------------
    vec3 warp = vec3(
      noise3(dir * 2.45 + vec3(13.1, 4.7, 8.2)),
      noise3(dir * 2.45 + vec3(2.8, 17.3, 5.4)),
      noise3(dir * 2.45 + vec3(7.6, 3.2, 19.1))
    ) - 0.5;

    float sediment = fbm3Low(dir * 4.1 + vec3(2.7, 7.4, 1.2));
    float mineral = smoothstep(0.2, 0.8, fbm3Low(dir * 2.55 + vec3(8.8, 1.1, 4.4)));
    float grain = noise3(dir * 23.0 + vec3(1.3, 7.7, 2.2));
    float strata = noise3(vec3(dir.x * 4.5, dir.y * 29.0, dir.z * 4.5) + warp * 1.1);

    vec3 albedo = mix(vec3(0.0045, 0.0065, 0.0098), vec3(0.019, 0.0155, 0.012), mineral);
    albedo *= 0.72 + sediment * 0.4;
    albedo *= 0.94 + grain * 0.12;
    albedo += vec3(0.0035, 0.0028, 0.0021) * smoothstep(0.45, 0.82, strata);

    // ---- fracture field ------------------------------------------------
    vec3 macroInfo = voronoiEdgeMasked(dir * 1.9 + warp * 1.75 + vec3(2.7, 0.0, 5.2));
    vec3 fineInfo = voronoiEdgeMasked(dir * 4.6 + warp * 2.15 + vec3(0.0, uTime * 0.01, 0.0));
    float edgeMacro = macroInfo.x;
    float edgeFine = fineInfo.x;
    float widthVar = 0.5 + macroInfo.z * 1.05;
    float aaFine = max(fwidth(edgeFine) * 1.25, 0.0015);
    float aaMacro = max(fwidth(edgeMacro) * 1.25, 0.002);

    float seamMacro = 1.0 - smoothstep(aaMacro * 0.15, aaMacro * 2.4 + 0.006, edgeMacro);
    float seamFine = 1.0 - smoothstep(aaFine * 0.1, aaFine * 1.2 + 0.003, edgeFine);
    float lineMacro = 1.0 - smoothstep(
      aaMacro * 0.1,
      aaMacro * widthVar + 0.0035,
      edgeMacro
    );
    float lineFine = 1.0 - smoothstep(aaFine * 0.12, aaFine * 0.78 + 0.002, edgeFine);
    float haloMacro = exp(-edgeMacro * 10.0);
    float haloFine = exp(-edgeFine * 20.0);

    float activeMacro = smoothstep(0.2, 0.34, macroInfo.y);
    float activeFine = smoothstep(0.42, 0.57, fineInfo.y);

    float crustPatchA = smoothstep(0.34, 0.56, fbm3Low(dir * 1.45 + warp * 0.25 + vec3(6.3, 9.0, 1.6)));
    float crustPatchB = smoothstep(0.39, 0.62, fbm3Low(dir * 1.12 + vec3(10.4, 2.2, 15.6) + warp * 0.3));
    float crustPatch = max(crustPatchA, crustPatchB * 0.82);
    float belt = smoothstep(0.0, 0.62, 1.0 - abs(dir.y + 0.1));
    float fractureBreak = smoothstep(0.08, 0.42, noise3(dir * 7.4 + warp * 2.6));
    float crackMask = crustPatch * (0.34 + belt * 0.66) * fractureBreak;

    // Dormant seams remain dark but visible in the stone, like cooled scars.
    float dormantSeam = max(seamMacro, seamFine * 0.36) * (0.28 + crustPatch * 0.72);
    albedo *= 1.0 - dormantSeam * 0.32;

    float reflectiveRoughness = 0.48 + 0.52 * fbm3Low(dir * 19.0 + vec3(8.3, 4.8, 1.9));

    // A few soft noise-contour fissures stop the pattern reading as a
    // perfect polygonal cage.
    float contourField = fbm3Low(dir * 2.55 + warp * 1.6 + vec3(0.0, 0.0, 7.4));
    float contourDistance = abs(contourField - 0.52);
    float contourAA = max(fwidth(contourField) * 1.4, 0.0015);
    float contourLine = 1.0 - smoothstep(contourAA * 0.1, contourAA * 0.8 + 0.004, contourDistance);
    float contourHalo = exp(-contourDistance * 24.0);
    float contourMask = smoothstep(0.4, 0.61, fbm3Low(dir * 1.26 + vec3(1.4, 8.1, 2.2))) * 0.18;

    float branchMask = smoothstep(0.28, 0.68, fbm3Low(dir * 3.8 + vec3(4.2, 3.3, 9.1)));
    float lineIntensity = lineMacro * activeMacro * crackMask;
    lineIntensity += lineFine * activeFine * branchMask * crackMask * 0.16;
    lineIntensity *= 0.82 + macroInfo.z * 0.58;
    lineIntensity += contourLine * contourMask * (0.45 + belt * 0.35);

    float haloIntensity = (haloMacro * activeMacro * 0.13 + haloFine * activeFine * 0.024) * crackMask;
    haloIntensity += contourHalo * contourMask * 0.024;
    float heatHalo = exp(-edgeMacro * 4.2) * activeMacro * crackMask;
    albedo *= 1.0 - haloIntensity * 1.85;

    float hotCore = (1.0 - smoothstep(0.0, aaMacro * 0.62 + 0.001, edgeMacro)) * activeMacro * crackMask;

    // ---- molten interior ----------------------------------------------
    float flow = fbm3Low(dir * 3.2 + vec3(0.0, -uTime * 0.045, 0.0) + warp * 0.8);
    float pulse = 0.53 + 0.47 * sin(uTime * 0.54 + flow * 11.0 + dir.y * 3.2);
    float deepPulse = 0.7 + 0.3 * sin(uTime * 0.27 + dir.x * 5.0 - dir.z * 4.0);
    float molten = smoothstep(0.44, 0.82, flow) * lineIntensity;

    vec3 lava = mix(
      uPrimary * 0.72,
      uPrimaryHot,
      clamp(lineMacro * 0.4 + pulse * 0.23 + molten * 0.28, 0.0, 1.0)
    );
    vec3 veinColor = mix(uPrimary * 0.58, lava, pulse * 0.58 + 0.18);
    float energyField = 0.82 + uEnergy * 0.56;
    vec3 emission = veinColor * (lineIntensity * (1.06 + pulse * 0.64) + haloIntensity * 3.2);
    emission += mix(uPrimary, uPrimaryHot, 0.16) * heatHalo * (0.32 + pulse * 0.2) * energyField;
    emission += uPrimary * molten * 0.9;
    emission += uPrimaryHot * hotCore * (0.24 + flow * 0.35);
    emission *= energyField * (1.0 + uResonance * 0.4);
    emission += uSecondary * lineIntensity * 0.021 * deepPulse;

    // ---- chiaroscuro ---------------------------------------------------
    vec3 lightKey = normalize(vec3(-0.54, 0.68, 0.49));
    vec3 lightFill = normalize(vec3(0.77, -0.06, -0.44));
    vec3 lightRim = normalize(vec3(0.46, 0.17, -0.87));

    float keyDiffuse = max(dot(N, lightKey), 0.0);
    float fillDiffuse = max(dot(N, lightFill), 0.0);
    float rimDiffuse = max(dot(N, lightRim), 0.0);
    vec3 Hkey = normalize(lightKey + V);
    vec3 Hfill = normalize(lightFill + V);
    float nDotV = clamp(dot(N, V), 0.0, 1.0);
    float specBroad = pow(max(dot(N, Hkey), 0.0), 16.0);
    float specMedium = pow(max(dot(N, Hkey), 0.0), 52.0);
    float specSharp = pow(max(dot(N, Hkey), 0.0), 190.0);
    float specCyan = pow(max(dot(N, Hfill), 0.0), 74.0);
    float fresnel = pow(1.0 - nDotV, 3.4);
    vec3 R = reflect(-V, N);
    vec3 env = obsidianEnvironment(R, lightKey, lightFill);

    float occlusion = 0.5 + 0.5 * smoothstep(0.16, 0.82, fbm3Low(dir * 3.9 + vec3(9.2, 5.4, 0.8)));
    occlusion *= 0.86 + 0.14 * smoothstep(0.0, 0.7, noise3(dir * 17.0 + 3.4));

    vec3 color = albedo * (
      0.05
      + keyDiffuse * vec3(1.0, 0.84, 0.64) * 1.52
      + fillDiffuse * vec3(0.3, 0.52, 0.72) * 0.46
      + rimDiffuse * vec3(0.24, 0.46, 0.66) * 0.13
    );
    color *= occlusion;

    // Obsidian is mostly a dark mirror: the light lives in its reflections.
    color += env * (0.1 + fresnel * 1.15) * (0.7 + reflectiveRoughness * 0.3);
    color += uPrimary * specBroad * 0.014 * reflectiveRoughness;
    color += uPrimary * specMedium * 0.04 * reflectiveRoughness;
    color += uPrimaryHot * specSharp * 0.48 * reflectiveRoughness;
    color += uSecondary * specCyan * 0.12 * reflectiveRoughness;

    // A cold, razor-thin contour separates the core from the void.
    float rim = pow(1.0 - nDotV, 4.4);
    color += uSecondary * rim * (0.17 + rimDiffuse * 0.7);
    color += uPrimary * rim * smoothstep(-0.1, 0.64, dot(N, lightKey)) * 0.4;
    color += uPrimary * pow(1.0 - nDotV, 2.5) * keyDiffuse * 0.24;

    // Fissures emit from inside. Bloom is applied sparingly downstream.
    color += emission;
    color += uPrimary * crustPatch * grain * 0.0011;

    float peak = max(color.r, max(color.g, color.b));
    if (peak > 3.0) color *= 3.0 / peak;

    gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
  }
`
  );
  function createCore({ detail = 1 } = {}) {
    const group = new THREE2.Group();
    group.name = "star-core";
    const widthSegments = detail > 0.8 ? 220 : 160;
    const heightSegments = detail > 0.8 ? 148 : 108;
    const geometry = new THREE2.SphereGeometry(1, widthSegments, heightSegments);
    geometry.deleteAttribute("uv");
    geometry.deleteAttribute("normal");
    const material = new THREE2.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader,
      fragmentShader,
      side: THREE2.FrontSide,
      toneMapped: false
    });
    const mesh = new THREE2.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    group.add(mesh);
    return { group, mesh, material };
  }

  // rings.js
  var THREE3 = GalleryEngine;
  var RING_DEFINITIONS = [
    {
      radius: 2.28,
      halfWidth: 0.082,
      halfThickness: 0.024,
      tiltX: 1.18,
      tiltY: 0.1,
      tiltZ: 0.2,
      phase: 0.45,
      speed: 0.054,
      segments: [
        [0.2, 2.16],
        [2.34, 4.5],
        [4.68, 6.05]
      ],
      nodeAngles: [1.23, 3.58, 5.53],
      detail: 1
    },
    {
      radius: 3.12,
      halfWidth: 0.063,
      halfThickness: 0.019,
      tiltX: 0.37,
      tiltY: -0.28,
      tiltZ: 0.82,
      phase: 2.1,
      speed: -0.034,
      segments: [
        [0.45, 3.95],
        [4.13, 5.86]
      ],
      nodeAngles: [1.05, 2.92, 5.12],
      detail: 0.82
    },
    {
      radius: 4.06,
      halfWidth: 0.05,
      halfThickness: 0.015,
      tiltX: 1.56,
      tiltY: 0.15,
      tiltZ: -0.56,
      phase: 3.7,
      speed: 0.021,
      segments: [
        [0.34, 2.22],
        [2.39, 4.84],
        [5.01, 6.18]
      ],
      nodeAngles: [0.92, 3.6, 5.41],
      detail: 0.7
    }
  ];
  var ringVertexShader = (
    /* glsl */
    `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
  );
  var ringFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uTime;
  uniform float uEnergy;
  uniform float uResonance;
  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;
  uniform vec3 uRingTint;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  ${NOISE_GLSL}

  vec3 studioEnvironment(vec3 dir) {
    vec3 dark = vec3(0.0022, 0.0040, 0.0072);
    vec3 up = vec3(0.0125, 0.0210, 0.0310);
    vec3 env = mix(dark, up, smoothstep(-0.75, 0.82, dir.y));

    float upperStrip = exp(-abs(dir.y - 0.34) * 20.0);
    env += uPrimary * upperStrip * 0.105;

    float keySource = pow(max(dot(dir, normalize(vec3(-0.58, 0.58, 0.46))), 0.0), 8.0);
    env += uPrimary * keySource * 0.54;

    float hotSource = pow(max(dot(dir, normalize(vec3(0.11, 0.2, 1.0))), 0.0), 32.0);
    env += uPrimaryHot * hotSource * 0.36;

    float fillSource = pow(max(dot(dir, normalize(vec3(0.79, -0.08, -0.42))), 0.0), 7.0);
    env += uSecondary * fillSource * 0.64;

    float horizon = exp(-abs(dir.y) * 16.0);
    env += mix(uSecondary, uPrimary, 0.36) * horizon * 0.028;

    return env;
  }

  void main() {
    vec2 uv = vUv;
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    if (dot(N, V) < 0.0) N = -N;

    float u = uv.x;
    float v = uv.y;

    // Machined channels follow the circumference. The top face occupies
    // the middle band of the rounded profile.
    float topBand = smoothstep(0.06, 0.13, v) * (1.0 - smoothstep(0.37, 0.43, v));
    float grooveA = 1.0 - smoothstep(0.006, 0.014, abs(v - 0.158));
    float grooveB = 1.0 - smoothstep(0.005, 0.012, abs(v - 0.252));
    float grooveC = 1.0 - smoothstep(0.005, 0.012, abs(v - 0.344));
    float edgeGroove = 1.0 - smoothstep(0.008, 0.022, v)
      + smoothstep(0.0, 0.018, abs(v - 0.505));
    float grooves = clamp(grooveA + grooveB + grooveC + edgeGroove, 0.0, 1.0);

    float cell = floor(u * 152.0);
    float cellFrac = fract(u * 152.0);
    float radialMark = 1.0 - smoothstep(0.03, 0.095, abs(cellFrac - 0.5));
    float activeMark = step(0.58, hash11(cell * 1.73 + 4.1));
    float tick = radialMark * activeMark * topBand;

    float glyphCell = floor(u * 32.0);
    float glyphFrac = fract(u * 32.0);
    float glyphBlock = step(0.83, hash11(glyphCell + 8.2));
    float glyphLine = (1.0 - smoothstep(0.06, 0.18, abs(glyphFrac - 0.5)))
      * topBand * glyphBlock * step(0.13, v) * (1.0 - step(0.37, v));
    float pinHole = (1.0 - smoothstep(0.12, 0.3, length(vec2(fract(u * 152.0) - 0.5, (v - 0.25) * 5.0))))
      * step(0.82, hash11(cell * 4.37 + 2.1)) * topBand;

    float pitting = noise2(vec2(u * 1900.0, v * 58.0));
    float brushing = noise2(vec2(u * 720.0, v * 8.0));
    float etch = clamp(grooves * 0.62 + tick * 0.55 + glyphLine * 0.5, 0.0, 1.0);

    vec3 Nmod = N;
    Nmod = normalize(Nmod + vec3(0.0, (grooves - 0.36) * 0.012, 0.0));
    Nmod = normalize(Nmod + vec3(0.0, 0.0, (pitting - 0.5) * 0.005));

    vec3 R = reflect(-V, Nmod);
    float nDotV = clamp(dot(Nmod, V), 0.0, 1.0);

    vec3 keyDir = normalize(vec3(-0.58, 0.62, 0.48));
    vec3 fillDir = normalize(vec3(0.8, -0.1, -0.4));
    vec3 rimDir = normalize(vec3(0.46, 0.2, -0.86));

    float keyDiff = max(dot(N, keyDir), 0.0);
    float fillDiff = max(dot(N, fillDir), 0.0);

    vec3 Hkey = normalize(keyDir + V);
    vec3 Hfill = normalize(fillDir + V);
    float sharpSpec = pow(max(dot(Nmod, Hkey), 0.0), 560.0);
    float tightSpec = pow(max(dot(Nmod, Hkey), 0.0), 74.0);
    float fillSpec = pow(max(dot(Nmod, Hfill), 0.0), 54.0);

    vec3 F0 = mix(vec3(0.035), uRingTint * 0.58, 0.92);
    vec3 fresnelF = F0 + (1.0 - F0) * pow(1.0 - nDotV, 5.0);

    vec3 reflected = studioEnvironment(R);
    vec3 baseMetal = mix(vec3(0.008, 0.011, 0.015), uRingTint * 0.12, 0.72);
    vec3 color = baseMetal * (0.14 + keyDiff * 0.66 + fillDiff * 0.2);
    color += reflected * fresnelF * 1.46;

    color += uPrimaryHot * sharpSpec * 5.0;
    color += uPrimary * tightSpec * (0.28 + brushing * 0.18);
    color += uSecondary * fillSpec * 0.4;
    color += uSecondary * pow(max(dot(Nmod, Hfill), 0.0), 12.0) * 0.08;

    float rim = pow(1.0 - nDotV, 4.0);
    color += mix(uSecondary, uPrimary, 0.36) * rim * 1.24;
    color += uPrimaryHot * pow(1.0 - nDotV, 8.0) * 0.22;

    // Inlaid seams are dim most of the time, but catch the wavefront.
    float resonanceLift = 1.0 + uResonance * 1.5;
    float edgeInlay = (1.0 - smoothstep(0.003, 0.009, abs(v))) + (1.0 - smoothstep(0.003, 0.009, abs(v - 0.5)));
    color += mix(uSecondary, uPrimaryHot, 0.48) * edgeInlay * 0.145 * uEnergy;
    color += uPrimary * glyphLine * 0.55 * uEnergy * resonanceLift;
    color += uPrimary * grooveB * 0.12 * uEnergy;
    color += uPrimaryHot * pinHole * 0.4 * uEnergy * resonanceLift;
    color += uSecondary * pow(max(dot(N, Hfill), 0.0), 30.0) * 0.075;
    color += vec3(0.68, 0.72, 0.78) * tightSpec * 0.07;
    color *= 1.0 - etch * 0.5;
    color *= 0.92 + brushing * 0.11;
    color += uPrimary * pitting * 0.004;

    float peak = max(color.r, max(color.g, color.b));
    if (peak > 3.5) color *= 3.5 / peak;

    gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
  }
`
  );
  function makeProfile(halfWidth, halfThickness, count) {
    const points = [];
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const power = 0.42;
      points.push({
        x: Math.sign(c) * Math.pow(Math.abs(c), power) * halfWidth,
        y: Math.sign(s) * Math.pow(Math.abs(s), power) * halfThickness
      });
    }
    return points;
  }
  function addBandToBuilder(builder, radius, halfWidth, halfThickness, arcStart, arcEnd, quality2 = 1) {
    const profileCount = quality2 > 0.8 ? 24 : 18;
    const profile = makeProfile(halfWidth, halfThickness, profileCount);
    const circumferenceShare = Math.abs(arcEnd - arcStart) / (Math.PI * 2);
    const steps = Math.max(5, Math.ceil(circumferenceShare * 520 * quality2));
    const baseIndex = builder.vertices.length / 3;
    const profileNormals = [];
    for (let i = 0; i < profileCount; i++) {
      const current2 = profile[i];
      const next = profile[(i + 1) % profileCount];
      const prev = profile[(i - 1 + profileCount) % profileCount];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const tlen = Math.hypot(tx, ty) || 1;
      profileNormals.push({ x: tx / tlen, y: ty / tlen });
    }
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const angle = arcStart + (arcEnd - arcStart) * t;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const circleTanX = -sinA;
      const circleTanZ = cosA;
      for (let i = 0; i < profileCount; i++) {
        const p = profile[i];
        const n2 = profileNormals[i];
        const radial = radius + p.x;
        const px = radial * cosA;
        const py = p.y;
        const pz = radial * sinA;
        const tanX = n2.x * cosA;
        const tanY = n2.y;
        const tanZ = n2.x * sinA;
        let nx = tanY * circleTanZ - tanZ * 0;
        let ny = tanZ * circleTanX - tanX * circleTanZ;
        let nz = tanX * 0 - tanY * circleTanX;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl;
        ny /= nl;
        nz /= nl;
        builder.vertices.push(px, py, pz);
        builder.normals.push(nx, ny, nz);
        builder.uvs.push((angle / (Math.PI * 2) % 1 + 1) % 1, i / profileCount);
      }
    }
    for (let j = 0; j < steps; j++) {
      for (let i = 0; i < profileCount; i++) {
        const a = baseIndex + j * profileCount + i;
        const b = baseIndex + j * profileCount + (i + 1) % profileCount;
        const c = baseIndex + (j + 1) * profileCount + i;
        const d = baseIndex + (j + 1) * profileCount + (i + 1) % profileCount;
        builder.indices.push(a, b, c, b, d, c);
      }
    }
    const addCap = (angle, direction) => {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const capNormal = {
        x: -sinA * direction,
        y: 0,
        z: cosA * direction
      };
      const centerIndex = builder.vertices.length / 3;
      builder.vertices.push(radius * cosA, 0, radius * sinA);
      builder.normals.push(capNormal.x, 0, capNormal.z);
      builder.uvs.push((angle / (Math.PI * 2) % 1 + 1) % 1, 0.5);
      const first = builder.vertices.length / 3;
      for (let i = 0; i < profileCount; i++) {
        const p = profile[i];
        builder.vertices.push((radius + p.x) * cosA, p.y, (radius + p.x) * sinA);
        builder.normals.push(capNormal.x, capNormal.y, capNormal.z);
        builder.uvs.push((angle / (Math.PI * 2) % 1 + 1) % 1, i / profileCount);
      }
      for (let i = 0; i < profileCount; i++) {
        const next = (i + 1) % profileCount;
        builder.indices.push(centerIndex, first + i, first + next);
      }
    };
    addCap(arcStart, -1);
    addCap(arcEnd, 1);
  }
  function createRibbonGeometry({
    radius,
    halfWidth,
    halfThickness,
    arcs,
    nodes,
    quality: quality2
  }) {
    const builder = { vertices: [], normals: [], uvs: [], indices: [] };
    for (const [start, end] of arcs) {
      addBandToBuilder(builder, radius, halfWidth, halfThickness, start, end, quality2);
    }
    const collarAngles = [];
    for (const [start, end] of arcs) {
      collarAngles.push(start + 0.028, end - 0.028);
    }
    for (const angle of nodes) {
      collarAngles.push(angle);
    }
    for (const angle of collarAngles) {
      addBandToBuilder(
        builder,
        radius,
        halfWidth * 1.55,
        halfThickness * 1.55,
        angle - 0.033,
        angle + 0.033,
        quality2
      );
    }
    const geometry = new THREE3.BufferGeometry();
    geometry.setAttribute("position", new THREE3.Float32BufferAttribute(builder.vertices, 3));
    geometry.setAttribute("normal", new THREE3.Float32BufferAttribute(builder.normals, 3));
    geometry.setAttribute("uv", new THREE3.Float32BufferAttribute(builder.uvs, 2));
    geometry.setIndex(builder.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
  function createRingMaterial() {
    return new THREE3.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader: ringVertexShader,
      fragmentShader: ringFragmentShader,
      side: THREE3.DoubleSide,
      toneMapped: false
    });
  }
  function createOrbits({ quality: quality2 = 1 } = {}) {
    const root = new THREE3.Group();
    root.name = "orbital-instruments";
    const material = createRingMaterial();
    const rings = [];
    RING_DEFINITIONS.forEach((definition, index) => {
      const ringQuality = Math.min(1, quality2) * definition.detail;
      const pivot = new THREE3.Group();
      pivot.rotation.set(definition.tiltX, definition.tiltY, definition.tiltZ);
      pivot.name = `orbit-pivot-${index}`;
      const spin = new THREE3.Group();
      spin.rotation.y = definition.phase;
      spin.name = `orbit-spin-${index}`;
      pivot.add(spin);
      const mainGeometry = createRibbonGeometry({
        radius: definition.radius,
        halfWidth: definition.halfWidth,
        halfThickness: definition.halfThickness,
        arcs: definition.segments,
        nodes: definition.nodeAngles.slice(0, 2),
        quality: ringQuality
      });
      const mainMesh = new THREE3.Mesh(mainGeometry, material);
      mainMesh.renderOrder = 1;
      spin.add(mainMesh);
      const railInset = definition.halfWidth + Math.max(0.013, definition.halfWidth * 0.34);
      const railGeometry = createRibbonGeometry({
        radius: definition.radius - railInset,
        halfWidth: Math.max(9e-3, definition.halfWidth * 0.16),
        halfThickness: definition.halfThickness * 0.72,
        arcs: definition.segments.map(([a, b]) => [a + 0.055, b - 0.055]),
        nodes: [],
        quality: ringQuality * 0.6
      });
      const railMesh = new THREE3.Mesh(railGeometry, material);
      railMesh.renderOrder = 1;
      spin.add(railMesh);
      const outerRailGeometry = createRibbonGeometry({
        radius: definition.radius + railInset,
        halfWidth: Math.max(8e-3, definition.halfWidth * 0.13),
        halfThickness: definition.halfThickness * 0.6,
        arcs: definition.segments.filter((_, segmentIndex) => segmentIndex !== 1).map(([a, b]) => [a + 0.14, b - 0.1]),
        nodes: [],
        quality: ringQuality * 0.55
      });
      const outerRailMesh = new THREE3.Mesh(outerRailGeometry, material);
      outerRailMesh.renderOrder = 1;
      spin.add(outerRailMesh);
      root.add(pivot);
      rings.push({
        index,
        definition,
        pivot,
        spin,
        material,
        radius: definition.radius,
        phase: definition.phase,
        speed: definition.speed,
        tiltX: definition.tiltX,
        tiltZ: definition.tiltZ
      });
    });
    return { root, rings, material, definitions: RING_DEFINITIONS };
  }

  // particles.js
  var THREE4 = GalleryEngine;
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeRandom(seed) {
    const random = mulberry32(seed);
    let spare = null;
    function uniform(min = 0, max = 1) {
      return min + random() * (max - min);
    }
    function gaussian(mean = 0, deviation = 1) {
      if (spare !== null) {
        const value = spare;
        spare = null;
        return mean + value * deviation;
      }
      let u = 0;
      let v = 0;
      while (u === 0) u = random();
      while (v === 0) v = random();
      const magnitude = Math.sqrt(-2 * Math.log(u));
      spare = magnitude * Math.sin(Math.PI * 2 * v);
      return mean + magnitude * Math.cos(Math.PI * 2 * v) * deviation;
    }
    return { random, uniform, gaussian };
  }
  var particleVertexShader = (
    /* glsl */
    `
  precision highp float;

  attribute float aSize;
  attribute float aSeed;
  attribute float aTint;
  attribute float aAlpha;
  attribute float aSoft;

  uniform float uTime;
  uniform float uWaveTime;
  uniform float uEnergy;
  uniform float uResonance;
  uniform float uViewScale;
  uniform float uPointerRadius;
  uniform float uPointerStrength;
  uniform float uPointerHeat;
  uniform vec3 uPointerOrigin;
  uniform vec3 uPointerDir;
  uniform vec2 uPointerNdc;
  uniform float uPointerAspect;
  uniform float uWaveStart[4];
  uniform float uWaveStrength[4];
  uniform float uSizeScale;
  uniform float uOpacity;
  uniform float uDrift;

  varying float vTint;
  varying float vAlpha;
  varying float vSoft;
  varying float vHot;
  varying float vSeed;

  void main() {
    vec3 p = position;

    // Calligraphic micro-motion keeps the dust alive when nothing is touched.
    float phase = aSeed * 6.2831853;
    p += vec3(
      sin(uTime * 0.13 + phase * 1.7),
      sin(uTime * 0.09 + phase * 2.3),
      cos(uTime * 0.11 + phase * 1.3)
    ) * (0.012 + aSeed * 0.024) * uDrift;

    vec4 world = modelMatrix * vec4(p, 1.0);
    vec3 worldPos = world.xyz;

    // Expanding resonance front: lights, lifts and pushes particles.
    float waveHeat = 0.0;
    for (int i = 0; i < 4; i++) {
      float age = uWaveTime - uWaveStart[i];
      if (age > 0.0 && age < 6.0) {
        float radius = 0.8 + age * 5.1;
        float width = 0.28 + age * 0.155;
        float centerDistance = length(worldPos);
        float band = exp(-pow((centerDistance - radius) / width, 2.0));
        vec3 outward = normalize(worldPos + vec3(0.0001));
        worldPos += outward * band * uWaveStrength[i] * (0.25 + age * 0.05) * 1.4;
        waveHeat += band * uWaveStrength[i] * 2.4;
      }
    }

    // The cursor is a ray, not a flat circle: the disturbance carves a
    // cylindrical hollow through the 3D dust volume.
    vec3 toParticle = worldPos - uPointerOrigin;
    float alongRay = max(dot(toParticle, uPointerDir), 0.0);
    vec3 nearest = uPointerOrigin + uPointerDir * alongRay;
    vec3 delta = worldPos - nearest;
    float distanceToRay = length(delta);
    vec3 radialDir = delta / max(distanceToRay, 0.0001);
    float influence = (1.0 - smoothstep(0.0, uPointerRadius, distanceToRay)) * uPointerStrength;
    influence *= smoothstep(0.0, 1.2, alongRay) * (1.0 - smoothstep(18.0, 34.0, alongRay));

    vec3 swirl = cross(uPointerDir, radialDir);
    worldPos += radialDir * influence * (0.3 + uPointerHeat * 0.25);
    worldPos += swirl * influence * (0.38 + uPointerHeat * 0.45);
    float pointerHeat = influence * (0.5 + uPointerHeat * 1.3);

    vec4 mv = viewMatrix * vec4(worldPos, 1.0);
    vec4 clipPosition = projectionMatrix * mv;

    // Screen-space repulsion guarantees that the cursor can carve a visible
    // lumen through the dust even when the ray itself is hidden by the core.
    float screenHeat = 0.0;
    if (uPointerStrength > 0.001 && clipPosition.w > 0.0) {
      vec2 ndc = clipPosition.xy / clipPosition.w;
      vec2 aspectDelta = (ndc - uPointerNdc) * vec2(uPointerAspect, 1.0);
      float screenDistance = length(aspectDelta);
      float screenInfluence = (1.0 - smoothstep(0.018, 0.105, screenDistance)) * uPointerStrength;
      vec2 direction = aspectDelta / max(screenDistance, 0.0001);
      vec2 swirl = vec2(-direction.y, direction.x);
      vec2 screenOffset = (direction * (0.44 + uPointerHeat * 0.26) + swirl * (0.62 + uPointerHeat * 0.4));
      clipPosition.xy += screenOffset * screenInfluence * 0.045 * clipPosition.w;
      screenHeat = screenInfluence * (0.45 + uPointerHeat * 0.6);
    }
    gl_Position = clipPosition;

    float depth = max(-mv.z, 0.25);
    float pointSize = aSize * uSizeScale * uViewScale / depth;
    pointSize = clamp(pointSize, 0.7, 64.0);
    gl_PointSize = pointSize;

    float sizeAttenuation = 1.0 / (1.0 + max(pointSize - 4.0, 0.0) * 0.018);
    float heat = waveHeat + pointerHeat + screenHeat + uResonance * 0.08;
    vTint = aTint + heat * 0.08;
    vAlpha = aAlpha * uOpacity * sizeAttenuation * (0.68 + uEnergy * 0.4 + heat * 0.95);
    vSoft = clamp(aSoft + smoothstep(7.0, 22.0, pointSize) * 0.28, 0.0, 1.0);
    vHot = clamp(heat, 0.0, 2.2);
    vSeed = aSeed;
  }
`
  );
  var particleFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;
  uniform float uEnergy;

  varying float vTint;
  varying float vAlpha;
  varying float vSoft;
  varying float vHot;
  varying float vSeed;

  vec3 particlePalette(float t) {
    vec3 color = mix(uSecondary, uPrimary, smoothstep(0.0, 0.56, t));
    color = mix(color, uPrimaryHot, smoothstep(0.67, 1.0, t) * 0.74);
    return color;
  }

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(p, p);
    if (radius2 > 1.0) discard;

    float core = exp(-radius2 * 5.4);
    float halo = exp(-radius2 * 2.1);
    float softShape = halo * 0.8 + core * 0.3;
    float crispShape = core + halo * 0.16;
    float shape = mix(crispShape, softShape, vSoft * 0.82);

    // A whisper of a bokeh aperture for the nearest, largest grains.
    float aperture = smoothstep(0.58, 0.86, radius2) * (1.0 - smoothstep(0.86, 1.0, radius2));
    shape += aperture * vSoft * 0.16;

    shape *= 1.0 - smoothstep(0.86, 1.0, radius2) * 0.6;
    float alpha = shape * vAlpha;
    if (alpha < 0.002) discard;

    vec3 color = particlePalette(vTint);
    color = mix(color, uPrimaryHot, clamp(vHot, 0.0, 1.0) * 0.56);
    color *= 0.76 + uEnergy * 0.22 + vHot * 1.45;

    gl_FragColor = vec4(color, alpha);
  }
`
  );
  function makeParticleMaterial(settings) {
    return new THREE4.ShaderMaterial({
      uniforms: withGlobals({
        uSizeScale: { value: settings.sizeScale ?? 1 },
        uOpacity: { value: settings.opacity ?? 1 },
        uDrift: { value: settings.drift ?? 1 }
      }),
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE4.AdditiveBlending,
      toneMapped: false
    });
  }
  function makeDustGeometry(seed) {
    const count = Gallery.touch ? 34e3 : 54e3;
    const rand = makeRandom(seed);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const tints = new Float32Array(count);
    const alphas = new Float32Array(count);
    const softs = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const isDiffuse = rand.random() < 0.075;
      const isOuterHalo = rand.random() < 0.055;
      const radius = 1.95 + Math.pow(rand.random(), 1.12) * 7.7;
      const arm = i % 3;
      const armTheta = arm * 2.094395 + Math.log(radius / 1.9) * 2.7;
      const spread = isDiffuse ? 0.74 : 0.045 + 0.115 / Math.sqrt(radius);
      const theta = armTheta + rand.gaussian(0, spread) + Math.sin(radius * 1.7 + arm * 2.2) * 0.065;
      const radialJitter = rand.gaussian(0, 0.045 + radius * 0.018);
      let x = Math.cos(theta) * radius + radialJitter;
      let z = Math.sin(theta) * radius + radialJitter * 0.6;
      const thickness = 0.038 + radius * 0.021;
      let y = rand.gaussian(0, thickness) * (isDiffuse ? 1.35 : 0.62);
      y += Math.sin(theta * 1.8 + radius * 0.36) * 0.085;
      if (isOuterHalo) {
        y += rand.gaussian(0, 0.26 + radius * 0.038);
      }
      let size = 75e-4 + Math.pow(rand.random(), 2.1) * 0.036;
      let alpha = rand.uniform(0.18, 0.62);
      let soft = rand.uniform(0.04, 0.34);
      const armsClump = 0.7 + 0.3 * Math.sin(radius * 2.1 - theta * 1.3);
      alpha *= armsClump;
      if (rand.random() < 9e-3) {
        const foregroundRadius = 3.2 + rand.random() * 7.2;
        const foregroundAngle = rand.random() * Math.PI * 2;
        x = Math.cos(foregroundAngle) * foregroundRadius + rand.gaussian(0, 0.9);
        z = Math.sin(foregroundAngle) * foregroundRadius + rand.gaussian(0, 0.9);
        y = rand.gaussian(0.6, 1.2);
        size = rand.uniform(0.13, 0.34);
        alpha = rand.uniform(0.025, 0.075);
        soft = rand.uniform(0.9, 1);
      }
      if (rand.random() < 0.034 && !isDiffuse) {
        size = rand.uniform(0.09, 0.31);
        alpha = rand.uniform(0.015, 0.045);
        soft = 1;
      }
      if (rand.random() < 6e-3) {
        size *= 1.75;
        alpha *= 1.1;
        soft = Math.max(soft, 0.35);
      }
      let tint = THREE4.MathUtils.clamp(0.82 - radius * 0.1 + rand.gaussian(0, 0.17), 0, 1);
      if (arm === 0) tint = Math.max(tint, 0.56 - radius * 0.032);
      if (rand.random() < 0.055) tint = rand.uniform(0.55, 1);
      if (isDiffuse) alpha *= 0.5;
      if (isDiffuse) tint *= rand.uniform(0.45, 0.9);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      sizes[i] = size;
      seeds[i] = rand.random();
      tints[i] = tint;
      alphas[i] = alpha;
      softs[i] = soft;
    }
    return buildParticleGeometry({ count, positions, sizes, seeds, tints, alphas, softs });
  }
  function makeOrbitalGeometry(seed, radius, count, phase) {
    const rand = makeRandom(seed);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const tints = new Float32Array(count);
    const alphas = new Float32Array(count);
    const softs = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const angle = rand.random() * Math.PI * 2;
      const clump = 0.5 + 0.5 * Math.sin(angle * 9 + phase * 2);
      const clumpDensity = rand.random() < 0.22 + clump * 0.33;
      const radiusOffset = rand.gaussian(0, clumpDensity ? 0.012 : 0.075);
      const orbitRadius = radius + radiusOffset + (rand.random() < 0.03 ? rand.gaussian(0, 0.13) : 0);
      const y = rand.gaussian(0, clumpDensity ? 8e-3 : 0.045) + rand.gaussian(0, 8e-3);
      let size = 5e-3 + Math.pow(rand.random(), 2.4) * 0.025;
      let alpha = rand.uniform(0.22, 0.8);
      if (rand.random() < 0.035) {
        size = rand.uniform(0.03, 0.052);
        alpha = rand.uniform(0.38, 0.9);
      }
      positions[i * 3] = Math.cos(angle) * orbitRadius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * orbitRadius;
      sizes[i] = size;
      seeds[i] = rand.random();
      tints[i] = rand.uniform(0.42, 1);
      alphas[i] = alpha;
      softs[i] = rand.uniform(0.02, 0.28);
    }
    return buildParticleGeometry({ count, positions, sizes, seeds, tints, alphas, softs });
  }
  function makeEmberGeometry(seed) {
    const count = 4e3;
    const rand = makeRandom(seed);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const tints = new Float32Array(count);
    const alphas = new Float32Array(count);
    const softs = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const u = rand.uniform(-1, 1);
      const phi = rand.uniform(0, Math.PI * 2);
      const horizontal = Math.sqrt(1 - u * u);
      const radius = 1.74 + Math.pow(rand.random(), 0.7) * 1.8;
      let x = horizontal * Math.cos(phi) * radius;
      let y = u * radius * rand.uniform(0.55, 1);
      let z = horizontal * Math.sin(phi) * radius;
      const flatNess = rand.random();
      if (flatNess < 0.32) {
        y *= 0.28;
      }
      x += rand.gaussian(0, 0.12);
      z += rand.gaussian(0, 0.12);
      let size = 5e-3 + Math.pow(rand.random(), 2.3) * 0.018;
      let alpha = rand.uniform(0.2, 0.84);
      if (rand.random() < 0.055) {
        size = rand.uniform(0.022, 0.045);
        alpha = rand.uniform(0.3, 0.8);
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      sizes[i] = size;
      seeds[i] = rand.random();
      tints[i] = rand.uniform(0.38, 1);
      alphas[i] = alpha;
      softs[i] = rand.uniform(0, 0.24);
    }
    return buildParticleGeometry({ count, positions, sizes, seeds, tints, alphas, softs });
  }
  function buildParticleGeometry({ count, positions, sizes, seeds, tints, alphas, softs }) {
    const geometry = new THREE4.BufferGeometry();
    geometry.setAttribute("position", new THREE4.BufferAttribute(positions, 3));
    geometry.setAttribute("aSize", new THREE4.BufferAttribute(sizes, 1));
    geometry.setAttribute("aSeed", new THREE4.BufferAttribute(seeds, 1));
    geometry.setAttribute("aTint", new THREE4.BufferAttribute(tints, 1));
    geometry.setAttribute("aAlpha", new THREE4.BufferAttribute(alphas, 1));
    geometry.setAttribute("aSoft", new THREE4.BufferAttribute(softs, 1));
    geometry.computeBoundingSphere();
    geometry.userData.particleCount = count;
    return geometry;
  }
  var starVertexShader = (
    /* glsl */
    `
  precision highp float;

  attribute float aSize;
  attribute float aSeed;
  attribute float aTint;
  attribute float aBright;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vTint;
  varying float vAlpha;
  varying float vBright;
  varying float vSeed;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.78 + 0.22 * sin(uTime * (0.10 + aSeed * 0.20) + aSeed * 39.0);
    gl_PointSize = aSize * uPixelRatio;
    vTint = aTint;
    vAlpha = aBright * twinkle;
    vBright = step(0.982, aSeed);
    vSeed = aSeed;
  }
`
  );
  var starFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform vec3 uStarWarm;
  uniform vec3 uStarCool;
  uniform vec3 uPrimaryHot;

  varying float vTint;
  varying float vAlpha;
  varying float vBright;
  varying float vSeed;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(p, p);
    if (radius2 > 1.0) discard;

    float core = exp(-radius2 * 7.5);
    float halo = exp(-radius2 * 2.6) * 0.28;
    float horizontalSpike = exp(-abs(p.x) * 15.0) * exp(-abs(p.y) * 2.7);
    float verticalSpike = exp(-abs(p.y) * 20.0) * exp(-abs(p.x) * 3.1);
    float spikes = (horizontalSpike + verticalSpike) * vBright * 0.32;

    float alpha = clamp((core + halo + spikes) * vAlpha, 0.0, 1.0);
    if (alpha < 0.003) discard;

    vec3 color = mix(uStarCool, uStarWarm, vTint);
    color = mix(color, uPrimaryHot, vBright * 0.18);
    color *= 0.72 + 0.4 * vAlpha;

    gl_FragColor = vec4(color, alpha);
  }
`
  );
  function makeStarGeometry(seed) {
    const count = Gallery.touch ? 8500 : 14e3;
    const rand = makeRandom(seed);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const tints = new Float32Array(count);
    const brightness = new Float32Array(count);
    const bandNormal = new THREE4.Vector3(0.23, 0.79, 0.57).normalize();
    const helper = Math.abs(bandNormal.y) < 0.92 ? new THREE4.Vector3(0, 1, 0) : new THREE4.Vector3(1, 0, 0);
    const axisA = new THREE4.Vector3().crossVectors(helper, bandNormal).normalize();
    const axisB = new THREE4.Vector3().crossVectors(bandNormal, axisA).normalize();
    const direction = new THREE4.Vector3();
    for (let i = 0; i < count; i += 1) {
      if (rand.random() < 0.7) {
        const theta = rand.uniform(0, Math.PI * 2);
        const latitude = rand.gaussian(0, 0.24);
        direction.copy(axisA).multiplyScalar(Math.cos(theta)).addScaledVector(axisB, Math.sin(theta)).multiplyScalar(Math.cos(latitude)).addScaledVector(bandNormal, Math.sin(latitude));
      } else {
        const u = rand.uniform(-1, 1);
        const phi = rand.uniform(0, Math.PI * 2);
        const horizontal = Math.sqrt(1 - u * u);
        direction.set(horizontal * Math.cos(phi), u, horizontal * Math.sin(phi));
      }
      direction.normalize();
      const radius = rand.uniform(90, 255);
      positions[i * 3] = direction.x * radius;
      positions[i * 3 + 1] = direction.y * radius;
      positions[i * 3 + 2] = direction.z * radius;
      const rarity = rand.random();
      if (rarity < 0.01) {
        sizes[i] = rand.uniform(2.8, 4.6);
        brightness[i] = rand.uniform(1.2, 2.1);
      } else if (rarity < 0.13) {
        sizes[i] = rand.uniform(1, 1.85);
        brightness[i] = rand.uniform(0.4, 0.88);
      } else {
        sizes[i] = rand.uniform(0.55, 1.12);
        brightness[i] = rand.uniform(0.16, 0.55);
      }
      seeds[i] = rand.random();
      tints[i] = rand.random() < 0.24 ? rand.uniform(0.68, 1) : rand.uniform(0, 0.45);
    }
    const geometry = new THREE4.BufferGeometry();
    geometry.setAttribute("position", new THREE4.BufferAttribute(positions, 3));
    geometry.setAttribute("aSize", new THREE4.BufferAttribute(sizes, 1));
    geometry.setAttribute("aSeed", new THREE4.BufferAttribute(seeds, 1));
    geometry.setAttribute("aTint", new THREE4.BufferAttribute(tints, 1));
    geometry.setAttribute("aBright", new THREE4.BufferAttribute(brightness, 1));
    geometry.computeBoundingSphere();
    geometry.userData.particleCount = count;
    return geometry;
  }
  var hazeVertexShader = (
    /* glsl */
    `
  precision highp float;

  varying vec2 vUv;
  varying float vRadius;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vRadius = length(position.xz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
  );
  var hazeFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uTime;
  uniform float uEnergy;
  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;

  varying vec2 vUv;
  varying float vRadius;

  ${NOISE_GLSL}

  void main() {
    float along = vUv.x;
    float across = vUv.y;

    float edgeFade = smoothstep(0.0, 0.22, across) * (1.0 - smoothstep(0.78, 1.0, across));
    float endFade = smoothstep(0.0, 0.035, along) * (1.0 - smoothstep(0.9, 1.0, along));
    vec3 q = vec3(along * 7.5, across * 3.0, uTime * 0.024);
    float structure = fbm3Low(q + vec3(2.3, 5.7, 0.4));
    float fine = noise2(vec2(along * 42.0 + uTime * 0.025, across * 7.0));
    float wisps = smoothstep(0.3, 0.68, structure * 0.76 + fine * 0.24);
    wisps *= 0.55 + 0.45 * sin(along * 31.0 - across * 5.0 + uTime * 0.035);

    float alpha = wisps * edgeFade * endFade * (0.028 + fine * 0.018);
    alpha *= 0.65 + uEnergy * 0.4;

    float radialMix = smoothstep(2.0, 8.9, vRadius);
    vec3 color = mix(uPrimary, uSecondary, radialMix * 0.92);
    color = mix(color, uPrimaryHot, smoothstep(0.72, 0.94, wisps) * 0.22);

    gl_FragColor = vec4(color, alpha);
  }
`
  );
  function makeSpiralHazeGeometry(armOffset, phase, widthMultiplier, yOffset) {
    const segments = 190;
    const positions = [];
    const uvs = [];
    const indices = [];
    const startRadius = 2.05;
    const endRadius = 9.85;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const radius = startRadius + (endRadius - startRadius) * Math.pow(t, 0.88);
      const theta = armOffset + Math.log(radius / 1.9) * 2.7 + Math.sin(t * 7 + phase) * 0.055 + Math.sin(t * 17 + phase * 1.7) * 0.018;
      const halfAngle = (0.022 + 0.016 * Math.sin(t * 9 + phase) + 0.013 * Math.sin(t * 23 + phase * 2.1)) * widthMultiplier;
      const yWarp = yOffset + Math.sin(t * 10 + phase) * 0.11 + Math.sin(t * 27 + phase * 2.3) * 0.035;
      for (let side = 0; side < 2; side += 1) {
        const direction = side === 0 ? -1 : 1;
        const thetaSide = theta + halfAngle * direction;
        positions.push(
          Math.cos(thetaSide) * radius,
          yWarp + direction * 0.012,
          Math.sin(thetaSide) * radius
        );
        uvs.push(t, side);
      }
    }
    for (let i = 0; i < segments; i += 1) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, c, b, b, c, d);
    }
    const geometry = new THREE4.BufferGeometry();
    geometry.setAttribute("position", new THREE4.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE4.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
  function createSpiralHaze() {
    const group = new THREE4.Group();
    group.name = "spiral-haze";
    const material = new THREE4.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader: hazeVertexShader,
      fragmentShader: hazeFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE4.AdditiveBlending,
      side: THREE4.DoubleSide,
      toneMapped: false
    });
    for (let arm = 0; arm < 3; arm += 1) {
      const armOffset = arm * 2.094395 + 0.2;
      const haze = new THREE4.Mesh(
        makeSpiralHazeGeometry(armOffset, arm * 1.7 + 0.6, 1 + arm * 0.08, 0),
        material
      );
      haze.renderOrder = 3;
      haze.frustumCulled = false;
      group.add(haze);
      const fringe = new THREE4.Mesh(
        makeSpiralHazeGeometry(armOffset + 0.075, arm * 2.2 + 3.1, 2.4, 0.06),
        material
      );
      fringe.renderOrder = 3;
      fringe.frustumCulled = false;
      group.add(fringe);
    }
    return { group, material };
  }
  function createParticles({ rings }) {
    const root = new THREE4.Group();
    root.name = "particle-field";
    const dustMaterial = makeParticleMaterial({
      sizeScale: 1.03,
      opacity: 1.05,
      drift: 1
    });
    const dustGeometry = makeDustGeometry(2654435769);
    const dust = new THREE4.Points(dustGeometry, dustMaterial);
    dust.frustumCulled = false;
    dust.renderOrder = 4;
    const dustRoot = new THREE4.Group();
    dustRoot.name = "spiral-dust-disk";
    const spiralHaze = createSpiralHaze();
    dustRoot.add(spiralHaze.group);
    dustRoot.add(dust);
    root.add(dustRoot);
    const emberMaterial = makeParticleMaterial({
      sizeScale: 0.95,
      opacity: 1.15,
      drift: 0.55
    });
    const emberGeometry = makeEmberGeometry(1374771773);
    const embers = new THREE4.Points(emberGeometry, emberMaterial);
    embers.frustumCulled = false;
    embers.renderOrder = 5;
    const emberGroup = new THREE4.Group();
    emberGroup.rotation.set(0.18, 0, -0.12);
    emberGroup.add(embers);
    root.add(emberGroup);
    const orbitalMaterial = makeParticleMaterial({
      sizeScale: 0.98,
      opacity: 1.08,
      drift: 0.18
    });
    const orbitalCounts = [3e3, 2600, 2400];
    const orbitalSystems = [];
    rings.forEach((ring, index) => {
      const count = orbitalCounts[index] ?? 2400;
      const geometry = makeOrbitalGeometry(826366246 + index * 7919, ring.radius, count, ring.phase);
      const points = new THREE4.Points(geometry, orbitalMaterial);
      points.frustumCulled = false;
      points.renderOrder = 5;
      ring.spin.add(points);
      orbitalSystems.push({ ring, points, count });
    });
    const starMaterial = new THREE4.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE4.AdditiveBlending,
      toneMapped: false
    });
    const starGeometry = makeStarGeometry(2007085763);
    const stars = new THREE4.Points(starGeometry, starMaterial);
    stars.frustumCulled = false;
    stars.renderOrder = 2;
    root.add(stars);
    const totalCount = dustGeometry.userData.particleCount + emberGeometry.userData.particleCount + orbitalSystems.reduce((sum, system) => sum + system.count, 0) + starGeometry.userData.particleCount;
    console.info(`AUREOLE · ${totalCount.toLocaleString("en-US")} particles · ${PARTICLE_COUNT} budget`);
    return {
      root,
      dust,
      dustRoot,
      spiralHaze,
      dustMaterial,
      embers,
      emberGroup,
      starMaterial,
      totalCount,
      orbitalSystems
    };
  }

  // atmosphere.js
  var THREE5 = GalleryEngine;
  var backdropVertexShader = (
    /* glsl */
    `
  varying vec3 vDirection;

  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
  );
  var backdropFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uTime;
  uniform vec3 uNebulaA;
  uniform vec3 uNebulaB;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;

  varying vec3 vDirection;

  ${NOISE_GLSL}

  void main() {
    vec3 d = normalize(vDirection);

    vec3 low = vec3(0.0009, 0.0020, 0.0046);
    vec3 high = vec3(0.0036, 0.0076, 0.0152);
    vec3 color = mix(low, high, smoothstep(-0.8, 0.9, d.y));

    // Broad, very restrained galactic band.
    vec3 bandNormal = normalize(vec3(0.32, 0.76, 0.57));
    float bandCoord = dot(d, bandNormal);
    float band = exp(-bandCoord * bandCoord * 13.0);

    float cloudA = fbm3Low(d * 3.4 + vec3(3.0, 0.0, uTime * 0.0022));
    float cloudB = fbm3Low(d * 7.1 + vec3(-1.0, 4.0, uTime * 0.0015));
    float cloud = cloudA * 0.68 + cloudB * 0.32;
    float wisps = smoothstep(0.37, 0.72, cloud);
    float veil = smoothstep(0.22, 0.78, cloudB);

    color += mix(uNebulaA, uNebulaB, wisps) * (band * wisps * 0.28 + wisps * 0.05);
    color += uNebulaB * veil * band * 0.09;

    float laneNoise = fbm3Low(d * 4.2 + vec3(11.0, 2.0, uTime * 0.0008));
    float lane = smoothstep(0.48, 0.75, laneNoise);
    color *= 1.0 - lane * band * 0.23;

    // A cool counter-glow far away from the core.
    float coolLobe = pow(max(dot(d, normalize(vec3(0.7, 0.12, -0.7))), 0.0), 4.5);
    color += uSecondary * coolLobe * 0.007;
    color += uPrimary * pow(max(dot(d, normalize(vec3(-0.55, 0.1, 0.8))), 0.0), 6.0) * 0.005;

    // Subtle coordinate grain breaks up large gradients.
    float dither = hash12(gl_FragCoord.xy + fract(uTime * 0.1) * 91.0) - 0.5;
    color += dither * 0.0008;

    gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
  }
`
  );
  function createBackdrop() {
    const geometry = new THREE5.SphereGeometry(320, 64, 48);
    const material = new THREE5.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader: backdropVertexShader,
      fragmentShader: backdropFragmentShader,
      side: THREE5.BackSide,
      depthWrite: false,
      depthTest: false,
      toneMapped: false
    });
    const mesh = new THREE5.Mesh(geometry, material);
    mesh.renderOrder = -100;
    mesh.frustumCulled = false;
    mesh.name = "deep-space";
    return { mesh, material };
  }
  var haloVertexShader = (
    /* glsl */
    `
  varying vec2 vUv;
  varying vec3 vLocal;

  void main() {
    vUv = uv;
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
  );
  var haloFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uTime;
  uniform float uEnergy;
  uniform float uResonance;
  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;

  varying vec2 vUv;

  ${NOISE_GLSL}

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float radius = length(p);
    float angle = atan(p.y, p.x);

    float outer = exp(-radius * 3.2);
    float inner = exp(-radius * 6.2);
    float breathing = 0.87 + 0.13 * sin(uTime * 0.34 + radius * 4.0);

    float rayNoise = noise2(vec2(angle * 4.3 + uTime * 0.025, radius * 7.0));
    float rays = pow(max(0.0, sin(angle * 7.0 + rayNoise * 4.5 + uTime * 0.03)), 14.0);
    rays += pow(max(0.0, sin(angle * 13.0 - rayNoise * 5.0 - uTime * 0.018)), 22.0) * 0.55;

    float veil = (1.0 - smoothstep(0.28, 1.02, radius)) * (0.55 + rayNoise * 0.45);
    float alpha = (outer * 0.15 + inner * 0.155 + rays * outer * 0.18 + veil * 0.016);
    alpha *= breathing * (0.68 + uEnergy * 0.36) * (1.0 + uResonance * 0.6);
    alpha *= 1.0 - smoothstep(0.75, 1.0, radius);

    vec3 color = mix(uPrimary, uSecondary, smoothstep(0.24, 0.92, radius));
    color = mix(color, uPrimaryHot, inner * 0.72);
    gl_FragColor = vec4(color, alpha);
  }
`
  );
  var mistFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uTime;
  uniform float uEnergy;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;

  varying vec2 vUv;

  ${NOISE_GLSL}

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float radius = length(p);

    vec3 q = vec3(p * 2.2, uTime * 0.015);
    float n = fbm3Low(q + vec3(0.0, 2.0, 4.0));
    float n2 = fbm3Low(q * 2.1 + vec3(5.2, -1.3, 0.0));
    float wisps = smoothstep(0.39, 0.7, n * 0.7 + n2 * 0.3);

    float ring = (1.0 - smoothstep(0.18, 1.02, radius)) * smoothstep(0.12, 0.45, radius);
    float alpha = wisps * ring * 0.042 * (0.65 + uEnergy * 0.4);
    alpha *= 1.0 - smoothstep(0.8, 1.0, radius);

    vec3 color = mix(uSecondary, uPrimary, wisps * 0.48 + 0.24);
    gl_FragColor = vec4(color, alpha);
  }
`
  );
  function makeBillboard(width, height, material, renderOrder) {
    const geometry = new THREE5.PlaneGeometry(width, height, 1, 1);
    const mesh = new THREE5.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = renderOrder;
    return mesh;
  }
  function createAtmosphere() {
    const root = new THREE5.Group();
    root.name = "atmosphere";
    const haloMaterial = new THREE5.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader: haloVertexShader,
      fragmentShader: haloFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE5.AdditiveBlending,
      side: THREE5.DoubleSide,
      toneMapped: false
    });
    const outerHalo = makeBillboard(9.8, 9.8, haloMaterial, 3);
    const innerHalo = makeBillboard(5.1, 5.1, haloMaterial, 3);
    const haloBack = makeBillboard(7.2, 7.2, haloMaterial, 3);
    haloBack.position.z = 0.01;
    const mistMaterial = new THREE5.ShaderMaterial({
      uniforms: withGlobals(),
      vertexShader: haloVertexShader,
      fragmentShader: mistFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE5.AdditiveBlending,
      side: THREE5.DoubleSide,
      toneMapped: false
    });
    const mist = makeBillboard(19, 19, mistMaterial, 2);
    root.add(outerHalo, innerHalo, haloBack, mist);
    return {
      root,
      haloMaterial,
      mistMaterial,
      billboards: [outerHalo, innerHalo, haloBack, mist]
    };
  }
  var waveShellVertexShader = (
    /* glsl */
    `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vObject;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vObject = position;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
  );
  var waveShellFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uAge;
  uniform float uProgress;
  uniform float uStrength;
  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vObject;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float facing = abs(dot(N, V));
    float fresnel = pow(1.0 - facing, 2.1);

    float longitude = atan(vObject.z, vObject.x);
    float latitude = asin(clamp(vObject.y, -1.0, 1.0));
    float scan = 0.58 + 0.42 * sin(latitude * 12.0 + longitude * 3.0 + uAge * 5.0);
    scan *= 0.74 + 0.26 * sin(longitude * 11.0 - uAge * 2.4);

    float fadeIn = smoothstep(0.0, 0.075, uProgress);
    float fadeOut = pow(max(0.0, 1.0 - uProgress), 2.15);
    float alpha = fresnel * scan * fadeIn * fadeOut * 0.38 * uStrength;

    vec3 color = mix(uPrimary, uPrimaryHot, fresnel * 0.85);
    color += uSecondary * (1.0 - fresnel) * 0.16;
    gl_FragColor = vec4(color, alpha);
  }
`
  );
  var waveDiscVertexShader = (
    /* glsl */
    `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
  );
  var waveDiscFragmentShader = (
    /* glsl */
    `
  precision highp float;

  uniform float uAge;
  uniform float uProgress;
  uniform float uStrength;
  uniform vec3 uPrimary;
  uniform vec3 uPrimaryHot;
  uniform vec3 uSecondary;

  varying vec2 vUv;

  ${NOISE_GLSL}

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float radius = length(p);
    float angle = atan(p.y, p.x);

    float outerRing = exp(-pow((radius - 0.83) / 0.022, 2.0));
    float innerRing = exp(-pow((radius - 0.64) / 0.009, 2.0)) * 0.36;
    float ripple = 0.56 + 0.44 * sin(angle * 17.0 + uAge * 4.0 + radius * 40.0);
    ripple *= 0.76 + 0.24 * sin(angle * 5.0 - uAge * 2.0);

    float fadeIn = smoothstep(0.0, 0.07, uProgress);
    float fadeOut = pow(max(0.0, 1.0 - uProgress), 2.4);
    float alpha = (outerRing + innerRing) * ripple * fadeIn * fadeOut * 0.45 * uStrength;
    alpha *= 1.0 - smoothstep(0.9, 1.0, radius);

    vec3 color = mix(uPrimary, uPrimaryHot, outerRing * 0.6);
    color += uSecondary * 0.1;
    gl_FragColor = vec4(color, alpha);
  }
`
  );
  function createResonanceSystem() {
    const root = new THREE5.Group();
    root.name = "resonance-waves";
    const waves = [];
    const lifetime = 5.6;
    const shellGeometry = new THREE5.SphereGeometry(1, 96, 64);
    const discGeometry = new THREE5.PlaneGeometry(2, 2);
    discGeometry.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i += 1) {
      const shellMaterial = new THREE5.ShaderMaterial({
        uniforms: withGlobals({
          uAge: { value: 0 },
          uProgress: { value: 0 },
          uStrength: { value: 1 }
        }),
        vertexShader: waveShellVertexShader,
        fragmentShader: waveShellFragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE5.AdditiveBlending,
        side: THREE5.FrontSide,
        toneMapped: false
      });
      const discMaterial = new THREE5.ShaderMaterial({
        uniforms: withGlobals({
          uAge: { value: 0 },
          uProgress: { value: 0 },
          uStrength: { value: 1 }
        }),
        vertexShader: waveDiscVertexShader,
        fragmentShader: waveDiscFragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE5.AdditiveBlending,
        side: THREE5.DoubleSide,
        toneMapped: false
      });
      const group = new THREE5.Group();
      const shell = new THREE5.Mesh(shellGeometry, shellMaterial);
      shell.renderOrder = 6;
      shell.frustumCulled = false;
      const disc = new THREE5.Mesh(discGeometry, discMaterial);
      disc.renderOrder = 6;
      disc.frustumCulled = false;
      disc.position.y = 4e-3;
      group.add(shell, disc);
      group.visible = false;
      root.add(group);
      waves.push({
        group,
        shell,
        disc,
        shellMaterial,
        discMaterial,
        start: -999,
        strength: 1,
        active: false
      });
    }
    function trigger(index, startTime, strength = 1) {
      const wave = waves[index % waves.length];
      wave.start = startTime;
      wave.strength = strength;
      wave.active = true;
      wave.group.visible = true;
      wave.shellMaterial.uniforms.uStrength.value = strength;
      wave.discMaterial.uniforms.uStrength.value = strength;
      return wave;
    }
    function update(waveTime2) {
      for (const wave of waves) {
        if (!wave.active) continue;
        const age = waveTime2 - wave.start;
        if (age < 0 || age > lifetime) {
          wave.active = false;
          wave.group.visible = false;
          continue;
        }
        const progress = age / lifetime;
        const radius = 0.55 + age * 5.35;
        wave.group.scale.setScalar(radius);
        wave.shell.scale.setScalar(1 + Math.sin(age * 1.9) * 6e-3);
        wave.shellMaterial.uniforms.uAge.value = age;
        wave.shellMaterial.uniforms.uProgress.value = progress;
        wave.discMaterial.uniforms.uAge.value = age;
        wave.discMaterial.uniforms.uProgress.value = progress;
        wave.shellMaterial.uniforms.uStrength.value = wave.strength;
        wave.discMaterial.uniforms.uStrength.value = wave.strength;
      }
    }
    return { root, waves, trigger, update, lifetime };
  }

  // post.js
  var THREE6 = GalleryEngine;
  var { EffectComposer } = GalleryEngine;
  var { RenderPass } = GalleryEngine;
  var { UnrealBloomPass } = GalleryEngine;
  var { ShaderPass } = GalleryEngine;
  var { FXAAShader } = GalleryEngine;
  var CinematicShader = {
    name: "AureoleCinematicShader",
    vertexShader: (
      /* glsl */
      `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `
    ),
    fragmentShader: (
      /* glsl */
      `
    precision highp float;

    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uExposure;
    uniform float uImpact;
    uniform float uAspect;
    uniform float uEnergy;
    uniform float uVignette;
    uniform float uGrain;
    uniform vec2 uCoreUv;
    uniform vec3 uPrimary;
    uniform vec3 uPrimaryHot;
    uniform vec3 uSecondary;

    varying vec2 vUv;

    const mat3 ACES_INPUT = mat3(
      0.59719, 0.07600, 0.02840,
      0.35458, 0.90834, 0.13383,
      0.04823, 0.01566, 0.83777
    );
    const mat3 ACES_OUTPUT = mat3(
      1.60475, -0.10208, -0.00327,
      -0.53108, 1.10813, -0.07276,
      -0.07367, -0.00605, 1.07602
    );

    vec3 rrtOdtFit(vec3 v) {
      vec3 a = v * (v + 0.0245786) - 0.000090537;
      vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
      return a / b;
    }

    vec3 acesFilmic(vec3 color) {
      color = ACES_INPUT * color;
      color = rrtOdtFit(color);
      color = ACES_OUTPUT * color;
      return clamp(color, 0.0, 1.0);
    }

    vec3 linearToSrgb(vec3 value) {
      return mix(
        pow(value, vec3(0.4166666667)) * 1.055 - 0.055,
        value * 12.92,
        vec3(lessThanEqual(value, vec3(0.0031308)))
      );
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float lumaOf(vec3 color) {
      return dot(color, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec2 uv = vUv;
      vec2 center = uv - 0.5;

      // Tiny lateral chromatic separation, strongest toward the corners.
      float radius = length(center * vec2(uAspect, 1.0));
      vec2 chromaOffset = center * (0.00065 + radius * 0.0015);
      vec3 color;
      color.r = texture2D(tDiffuse, uv + chromaOffset).r;
      color.g = texture2D(tDiffuse, uv).g;
      color.b = texture2D(tDiffuse, uv - chromaOffset).b;

      // A restrained anamorphic smear on the brightest areas. It is sampled
      // from the HDR buffer before tone mapping, so stars do not become smudges.
      vec3 streak = vec3(0.0);
      float streakWeight = 0.0;
      for (int i = -3; i <= 3; i++) {
        if (i == 0) continue;
        float offset = float(i) * 0.014;
        vec3 sampleColor = texture2D(tDiffuse, vec2(uv.x + offset, uv.y)).rgb;
        float sampleLuma = lumaOf(sampleColor);
        float weight = exp(-abs(float(i)) * 0.65) * smoothstep(0.72, 2.0, sampleLuma);
        streak += sampleColor * weight;
        streakWeight += weight;
      }
      streak /= max(streakWeight, 0.001);

      float coreDistance = length((uv - uCoreUv) * vec2(uAspect, 1.0));
      float streakMask = exp(-abs(uv.y - uCoreUv.y) * 80.0);
      streakMask *= 0.45 + 0.55 * exp(-coreDistance * 1.7);
      color += streak * streakMask * 0.055;

      // Shockwave impact flash, kept low and mostly in the core's vicinity.
      float impactHalo = exp(-coreDistance * 5.5);
      color += mix(uPrimary, uPrimaryHot, 0.35) * impactHalo * uImpact * 0.22;
      color += uPrimary * uImpact * 0.005;

      color *= uExposure * (0.965 + uEnergy * 0.055);

      // Filmic shoulder and a subtle highlight desaturation.
      vec3 mapped = acesFilmic(color);
      float peak = max(mapped.r, max(mapped.g, mapped.b));
      float mappedLuma = lumaOf(mapped);
      mapped = mix(vec3(mappedLuma), mapped, 1.055);
      mapped = clamp(mapped, 0.0, 1.0);

      // Gentle S-curve: deep, cool shadows and controlled warm highlights.
      mapped = mix(mapped, mapped * mapped * (3.0 - 2.0 * mapped), 0.19);
      float shadowWeight = 1.0 - smoothstep(0.04, 0.46, mappedLuma);
      float highWeight = smoothstep(0.42, 0.96, peak);
      mapped += vec3(-0.0012, 0.0018, 0.0045) * shadowWeight;
      mapped += vec3(0.012, 0.007, 0.0015) * highWeight * 0.33;

      float finalLuma = lumaOf(mapped);
      mapped = mix(vec3(finalLuma), mapped, 1.045);

      // Vignette with a deliberately slow falloff.
      vec2 vignetteCenter = center * vec2(1.0, 1.08);
      float vignetteRadius = length(vignetteCenter) * 1.42;
      float vignette = 1.0 - smoothstep(0.26, 1.02, vignetteRadius);
      mapped *= mix(1.0 - uVignette, 1.0, vignette);

      // A sliver of cool light at the very bottom, like the edge of a lens.
      mapped += uSecondary * smoothstep(0.42, 1.0, uv.y) * 0.006;

      vec3 display = linearToSrgb(clamp(mapped, 0.0, 1.0));

      // Fine grain, strongest in the low midtones.
      float grain = hash12(gl_FragCoord.xy + vec2(uTime * 51.0, uTime * 27.0)) - 0.5;
      float grainMask = 0.45 + (1.0 - smoothstep(0.12, 0.82, finalLuma)) * 0.8;
      display += grain * uGrain * grainMask;

      // Dither the final 8-bit output against banding in the deep blues.
      display += (hash12(gl_FragCoord.xy * 1.37 + 17.0) - 0.5) / 255.0;

      gl_FragColor = vec4(max(display, vec3(0.0)), 1.0);
    }
  `
    )
  };
  function createPost(renderer2, scene2, camera2, { quality: quality2 = "high" } = {}) {
    const composer = new EffectComposer(renderer2);
    composer.setPixelRatio(renderer2.getPixelRatio());
    const renderPass = new RenderPass(scene2, camera2);
    composer.addPass(renderPass);
    const bloomPass = new UnrealBloomPass(
      new THREE6.Vector2(renderer2.domElement.width, renderer2.domElement.height),
      quality2 === "high" ? 0.7 : 0.6,
      quality2 === "high" ? 0.72 : 0.62,
      quality2 === "high" ? 0.93 : 1.02
    );
    composer.addPass(bloomPass);
    const cinematicMaterial = new THREE6.ShaderMaterial({
      uniforms: withGlobals({
        tDiffuse: { value: null },
        uExposure: { value: quality2 === "high" ? 1.02 : 0.96 },
        uImpact: { value: 0 },
        uAspect: { value: Gallery.width / Math.max(1, Gallery.height) },
        uVignette: { value: quality2 === "high" ? 0.4 : 0.32 },
        uGrain: { value: 0.018 },
        uCoreUv: { value: new THREE6.Vector2(0.5, 0.5) }
      }),
      vertexShader: CinematicShader.vertexShader,
      fragmentShader: CinematicShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    const cinematicPass = new ShaderPass(cinematicMaterial);
    composer.addPass(cinematicPass);
    const fxaaPass = new ShaderPass(FXAAShader);
    fxaaPass.material.uniforms.resolution.value.set(
      1 / Math.max(1, renderer2.domElement.width),
      1 / Math.max(1, renderer2.domElement.height)
    );
    composer.addPass(fxaaPass);
    function setSize(width, height) {
      composer.setPixelRatio(renderer2.getPixelRatio());
      composer.setSize(width, height);
      const pixelRatio = renderer2.getPixelRatio();
      fxaaPass.material.uniforms.resolution.value.set(
        1 / Math.max(1, width * pixelRatio),
        1 / Math.max(1, height * pixelRatio)
      );
      cinematicMaterial.uniforms.uAspect.value = width / Math.max(1, height);
    }
    const projected = new THREE6.Vector3();
    function updateCoreUv() {
      camera2.updateMatrixWorld();
      projected.set(0, 0, 0).project(camera2);
      cinematicMaterial.uniforms.uCoreUv.value.set(
        projected.x * 0.5 + 0.5,
        projected.y * 0.5 + 0.5
      );
    }
    function render(deltaTime) {
      updateCoreUv();
      composer.render(deltaTime);
    }
    return {
      composer,
      bloomPass,
      cinematicPass,
      cinematicMaterial,
      fxaaPass,
      setSize,
      render,
      updateCoreUv,
      baseBloomStrength: bloomPass.strength
    };
  }

  // palette.js
  var THREE7 = GalleryEngine;
  var PALETTES = {
    gold: {
      id: "gold",
      label: "熔金",
      en: "MOLTEN",
      note: "AURUM / 熔金",
      code: "AU",
      colors: {
        uPrimary: "#ffb45c",
        uPrimaryHot: "#fff0c6",
        uSecondary: "#6fd7e8",
        uRingTint: "#bcc1c1",
        uStarWarm: "#ffd5a2",
        uStarCool: "#a6d8ef",
        uNebulaA: "#17384d",
        uNebulaB: "#282038"
      }
    },
    ice: {
      id: "ice",
      label: "冰蓝",
      en: "GLACIER",
      note: "GLACIES / 冰蓝",
      code: "GL",
      colors: {
        uPrimary: "#9be9ff",
        uPrimaryHot: "#efffff",
        uSecondary: "#7d8dff",
        uRingTint: "#b4ccd9",
        uStarWarm: "#d8e9ff",
        uStarCool: "#9edfff",
        uNebulaA: "#153f5e",
        uNebulaB: "#1d2454"
      }
    },
    crimson: {
      id: "crimson",
      label: "绯红",
      en: "CRIMSON",
      note: "RUBER / 绯红",
      code: "CR",
      colors: {
        uPrimary: "#ff7863",
        uPrimaryHot: "#ffe5c6",
        uSecondary: "#62d9ef",
        uRingTint: "#d1a49d",
        uStarWarm: "#ffd0b2",
        uStarCool: "#f0aec1",
        uNebulaA: "#3b1724",
        uNebulaB: "#182440"
      }
    }
  };
  var colorKeys = Object.keys(PALETTES.gold.colors);
  var current = {};
  var target = {};
  for (const key of colorKeys) {
    current[key] = new THREE7.Color(PALETTES.gold.colors[key]);
    target[key] = new THREE7.Color(PALETTES.gold.colors[key]);
  }
  var activeId = "gold";
  function setPalette(id) {
    if (!PALETTES[id]) return PALETTES[activeId];
    activeId = id;
    const palette = PALETTES[id];
    for (const key of colorKeys) {
      target[key].set(palette.colors[key]);
    }
    return palette;
  }
  function updatePalette(dt) {
    const blend = 1 - Math.exp(-dt * 2.8);
    for (const key of colorKeys) {
      current[key].lerp(target[key], blend);
      if (Math.abs(current[key].r - target[key].r) < 2e-5) {
        current[key].r = target[key].r;
      }
      if (Math.abs(current[key].g - target[key].g) < 2e-5) {
        current[key].g = target[key].g;
      }
      if (Math.abs(current[key].b - target[key].b) < 2e-5) {
        current[key].b = target[key].b;
      }
      globals[key].value.copy(current[key]);
    }
  }
  function syncCssPalette(id) {
    const palette = PALETTES[id] || PALETTES.gold;
    document.body.dataset.spectrum = palette.id;
  }

  // main.js
  var THREE8 = GalleryEngine;
  var { OrbitControls } = GalleryEngine;
  var dom = {
    host: document.querySelector("#scene-host"),
    loader: document.querySelector("#loader"),
    loaderProgress: document.querySelector("#loader-progress"),
    loaderPercent: document.querySelector("#loader-percent"),
    loaderStatus: document.querySelector("#loader-status"),
    fatal: document.querySelector("#fatal"),
    fatalMessage: document.querySelector("#fatal-message"),
    particleCount: document.querySelector("#particle-count"),
    spectrumReadout: document.querySelector("#spectrum-readout"),
    spectrumNote: document.querySelector("#spectrum-note"),
    statusLabel: document.querySelector("#status-label"),
    systemStatus: document.querySelector("#system-status"),
    resonanceButton: document.querySelector("#resonance-button"),
    energySlider: document.querySelector("#energy-slider"),
    energyOutput: document.querySelector("#energy-output"),
    rangeFill: document.querySelector("#range-fill"),
    pauseButton: document.querySelector("#pause-button"),
    pauseLabel: document.querySelector("#pause-label"),
    resetButton: document.querySelector("#reset-button"),
    fullscreenButton: document.querySelector("#fullscreen-button"),
    paletteButtons: Array.from(document.querySelectorAll(".spectrum-option[data-spectrum]"))
  };
  var searchParams = new URLSearchParams(window.location.search);
  var forcedQuality = searchParams.get("quality");
  var noAdaptive = searchParams.get("adaptive") === "0";
  var coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isNarrow = Gallery.width < 820;
  var quality = forcedQuality === "high" || forcedQuality === "low" ? forcedQuality : !coarsePointer && Gallery.width >= 820 && Gallery.height >= 620 ? "high" : "low";
  var scale = 1;
  var renderer;
  var scene;
  var camera;
  var controls;
  var post;
  var core;
  var orbits;
  var particles;
  var backdrop;
  var atmosphere;
  var resonance;
  var raycaster;
  var ready = false;
  var paused = false;
  var ambientTime = 0;
  var waveTime = 0;
  var lastFrameTime = 0;
  var energyTarget = 1;
  var energyCurrent = 1;
  var pointerStrength = 0;
  var pointerHeat = 0;
  var pointerInside = false;
  var lastInteractionAt = 0;
  var dragging = false;
  var waveSlot = 0;
  var lastReleaseAt = -999;
  var resonatingUntil = 0;
  var statusTimer = 0;
  var impact = 0;
  var currentPixelRatio = Gallery.ratio(19e5);
  var coreYawOffset = 4;
  var performanceElapsed = 0;
  var performanceFrames = 0;
  var performanceWarmup = 2.8;
  var lastQualityDrop = 0;
  var pointerNdc = new THREE8.Vector2(0, 0);
  var raycasterInstance = new THREE8.Raycaster();
  var cameraHome = new THREE8.Vector3();
  var waveStartArray = globals.uWaveStart.value;
  var waveStrengthArray = globals.uWaveStrength.value;
  var lastTap = { time: 0, x: 0, y: 0 };
  var downPos = { x: 0, y: 0, time: 0, pointerType: "" };
  function setLoader(progress, status) {
    Gallery.progress(progress);
    const rounded = Math.min(100, Math.max(0, Math.round(progress)));
    if (dom.loaderProgress) dom.loaderProgress.style.width = `${rounded}%`;
    if (dom.loaderPercent) dom.loaderPercent.textContent = String(rounded).padStart(2, "0");
    if (dom.loaderStatus && status) dom.loaderStatus.textContent = status;
  }
  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }
  function showFatal(error) {
    Gallery.fail(error);
    console.error(error);
    if (dom.loader) dom.loader.style.display = "none";
    if (dom.fatal) {
      dom.fatal.hidden = false;
      if (dom.fatalMessage) {
        dom.fatalMessage.textContent = error && error.message ? error.message : "当前浏览器未提供可用的 WebGL 2 上下文，请尝试更新浏览器或开启硬件加速。";
      }
    }
  }
  function setupRenderer() {
    const canvas = document.createElement("canvas");
    canvas.id = "aureole-canvas";
    canvas.setAttribute("aria-label", "AUREOLE 星核圣殿实时三维场景");
    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
      failIfMajorPerformanceCaveat: false
    });
    if (!context) {
      throw new Error("此设备未提供 WebGL 2。请使用支持 WebGL 2 的现代浏览器，并确认硬件加速已开启。");
    }
    renderer = new THREE8.WebGLRenderer({
      canvas,
      context,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(currentPixelRatio);
    renderer.setSize(Gallery.width, Gallery.height, false);
    renderer.setClearColor(132362, 1);
    renderer.outputColorSpace = THREE8.LinearSRGBColorSpace;
    renderer.toneMapping = THREE8.NoToneMapping;
    renderer.autoClear = true;
    dom.host.appendChild(canvas);
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      showFatal(new Error("图形上下文已丢失。刷新页面即可重新凝聚星核。"));
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  }
  function buildHomePosition() {
    const aspect = Gallery.width / Math.max(1, Gallery.height);
    let distance = 13;
    let polar = 0.99;
    if (aspect < 0.82) {
      distance = 17;
      polar = 0.96;
    } else if (aspect < 1.12) {
      distance = 14.8;
      polar = 0.99;
    }
    const azimuth = 0.64;
    const spherical = new THREE8.Spherical(distance, polar, azimuth);
    cameraHome.setFromSpherical(spherical);
  }
  function setupCameraAndControls() {
    camera = new THREE8.PerspectiveCamera(
      Gallery.width / Math.max(1, Gallery.height) < 0.82 ? 47 : 42,
      Gallery.width / Math.max(1, Gallery.height),
      0.055,
      700
    );
    buildHomePosition();
    camera.position.copy(cameraHome);
    camera.lookAt(0, 0, 0);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.052;
    controls.rotateSpeed = 0.44;
    controls.zoomSpeed = 0.6;
    controls.panSpeed = 0.45;
    controls.enablePan = false;
    controls.screenSpacePanning = false;
    controls.minDistance = 2.35;
    controls.maxDistance = 30;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI - 0.14;
    controls.autoRotate = !prefersReducedMotion;
    controls.autoRotateSpeed = 0.13;
    controls.update();
    const markInteraction = () => {
      lastInteractionAt = performance.now();
      controls.autoRotate = false;
    };
    controls.addEventListener("start", () => {
      dragging = true;
      document.body.classList.add("is-dragging");
      markInteraction();
    });
    controls.addEventListener("end", () => {
      dragging = false;
      document.body.classList.remove("is-dragging");
      lastInteractionAt = performance.now();
    });
    renderer.domElement.addEventListener("pointerdown", () => {
      lastInteractionAt = performance.now();
      controls.autoRotate = false;
    });
    renderer.domElement.addEventListener("wheel", markInteraction, { passive: true });
    renderer.domElement.addEventListener("touchstart", markInteraction, { passive: true });
    window.addEventListener("pointerup", () => {
      if (dragging) {
        dragging = false;
        document.body.classList.remove("is-dragging");
      }
    });
  }
  function setupScene() {
    scene = new THREE8.Scene();
    scene.background = null;
    backdrop = createBackdrop();
    scene.add(backdrop.mesh);
    const orbitQuality = quality === "high" ? 1 : 0.72;
    orbits = createOrbits({ quality: orbitQuality });
    scene.add(orbits.root);
    core = createCore({ detail: quality === "high" ? 1 : 0.72 });
    scene.add(core.group);
    particles = createParticles({ rings: orbits.rings });
    scene.add(particles.root);
    atmosphere = createAtmosphere();
    scene.add(atmosphere.root);
    resonance = createResonanceSystem();
    scene.add(resonance.root);
    if (dom.particleCount) {
      dom.particleCount.textContent = particles.totalCount.toLocaleString("en-US");
    }
    resonance.root.children.forEach((child) => {
      child.visible = true;
    });
    renderer.compile(scene, camera);
    resonance.root.children.forEach((child) => {
      child.visible = false;
    });
  }
  function setupPointerInteraction() {
    raycaster = raycasterInstance;
    pointerNdc.set(0, 0);
    const updateNdc = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(1, rect.width);
      const y = (event.clientY - rect.top) / Math.max(1, rect.height);
      pointerNdc.set(x * 2 - 1, -(y * 2 - 1));
    };
    renderer.domElement.addEventListener("pointermove", (event) => {
      updateNdc(event);
      pointerInside = true;
      const speed = Math.min(1, Math.hypot(event.movementX || 0, event.movementY || 0) / 24);
      pointerStrength = Math.min(1, pointerStrength + 0.42 + speed * 0.4);
      pointerHeat = Math.min(1.6, pointerHeat + 0.1 + speed * 0.2);
    });
    renderer.domElement.addEventListener("pointerenter", () => {
      pointerInside = true;
    });
    renderer.domElement.addEventListener("pointerleave", () => {
      pointerInside = false;
    });
    renderer.domElement.addEventListener("pointerdown", (event) => {
      updateNdc(event);
      pointerInside = true;
      pointerStrength = Math.min(1, pointerStrength + 0.22);
      downPos = {
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
        pointerType: event.pointerType
      };
    });
    renderer.domElement.addEventListener("pointerup", (event) => {
      const now = performance.now();
      const distance = Math.hypot(event.clientX - downPos.x, event.clientY - downPos.y);
      if (!downPos.pointerType || downPos.pointerType === "touch") {
        if (now - downPos.time < 280 && distance < 10) {
          if (now - lastTap.time < 330 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 32) {
            releaseResonance("gesture");
            lastTap.time = 0;
          } else {
            lastTap = { time: now, x: event.clientX, y: event.clientY };
          }
        }
      }
    });
    renderer.domElement.addEventListener("dblclick", (event) => {
      event.preventDefault();
      releaseResonance("gesture");
    });
  }
  function updatePointerUniforms() {
    if (!raycaster) return;
    raycaster.setFromCamera(pointerNdc, camera);
    globals.uPointerOrigin.value.copy(raycaster.ray.origin);
    globals.uPointerDir.value.copy(raycaster.ray.direction).normalize();
    globals.uPointerNdc.value.copy(pointerNdc);
    globals.uPointerAspect.value = camera.aspect;
    globals.uPointerStrength.value = pointerStrength;
    globals.uPointerHeat.value = pointerHeat;
    globals.uPointerRadius.value = 1.55 + pointerHeat * 0.22;
  }
  function setPaused(next) {
    paused = typeof next === "boolean" ? next : !paused;
    Gallery.play(!paused);
    document.body.classList.toggle("is-paused", paused);
    controls.autoRotate = !paused && !prefersReducedMotion;
    if (paused) {
      controls.autoRotate = false;
    }
    dom.pauseButton.setAttribute("aria-pressed", String(paused));
    dom.pauseButton.setAttribute("aria-label", paused ? "继续动画" : "暂停动画");
    dom.pauseLabel.textContent = paused ? "继续" : "暂停";
    updateStatus();
  }
  function updateStatus() {
    const now = performance.now();
    const resonating = now < resonatingUntil;
    const label = resonating ? "RESONATING" : paused ? "PAUSED" : "STABLE";
    if (dom.statusLabel) dom.statusLabel.textContent = label;
    document.body.classList.toggle("is-resonating", resonating);
  }
  function refreshStatusSoon() {
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      updateStatus();
    }, Math.max(0, resonatingUntil - performance.now()) + 30);
  }
  function releaseResonance(source = "button") {
    if (!ready) return;
    if (waveTime - lastReleaseAt < 0.34) return;
    lastReleaseAt = waveTime;
    waveSlot = (waveSlot + 1) % 4;
    waveStartArray[waveSlot] = waveTime;
    waveStrengthArray[waveSlot] = 0.45 + energyTarget * 0.6;
    resonance.trigger(waveSlot, waveTime, 0.5 + energyTarget * 0.6);
    impact = Math.min(1.2, 0.5 + energyTarget * 0.4);
    resonatingUntil = performance.now() + 1650;
    updateStatus();
    refreshStatusSoon();
    globals.uResonance.value = 1;
    dom.resonanceButton.classList.remove("is-firing");
    void dom.resonanceButton.offsetWidth;
    dom.resonanceButton.classList.add("is-firing");
    window.setTimeout(() => dom.resonanceButton.classList.remove("is-firing"), 900);
  }
  function selectPalette(id, updateUi = true) {
    if (!PALETTES[id]) return;
    const palette = setPalette(id);
    syncCssPalette(id);
    if (updateUi) {
      for (const button of dom.paletteButtons) {
        const active = button.dataset.spectrum === id;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      }
      if (dom.spectrumNote) dom.spectrumNote.textContent = palette.note;
      if (dom.spectrumReadout) dom.spectrumReadout.textContent = palette.code;
    }
  }
  function setEnergyFromSlider(value) {
    const numeric = Number(value);
    energyTarget = THREE8.MathUtils.clamp(numeric / 100, 0.2, 1.6);
    if (dom.energyOutput) dom.energyOutput.textContent = (numeric / 100).toFixed(2);
    if (dom.energySlider) {
      const min = Number(dom.energySlider.min);
      const max = Number(dom.energySlider.max);
      const percent = (numeric - min) / (max - min) * 100;
      dom.energySlider.style.setProperty("--fill", `${percent}%`);
      if (dom.rangeFill) dom.rangeFill.style.width = `${percent}%`;
    }
  }
  function resetView() {
    buildHomePosition();
    camera.position.copy(cameraHome);
    controls.target.set(0, 0, 0);
    controls.update();
    lastInteractionAt = performance.now();
  }
  function updateResponsiveFov() {
    const width = Gallery.width;
    const height = Gallery.height;
    const aspect = width / Math.max(1, height);
    camera.fov = aspect < 0.82 ? 47 : 42;
    camera.aspect = aspect;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize() {
    currentPixelRatio = Gallery.ratio(19e5) * scale;
    if (!renderer || !post) return;
    const width = Gallery.width;
    const height = Gallery.height;
    updateResponsiveFov();
    renderer.setPixelRatio(currentPixelRatio);
    renderer.setSize(width, height, false);
    post.setSize(width, height);
    globals.uPixelRatio.value = currentPixelRatio;
    const buffer = renderer.getDrawingBufferSize(new THREE8.Vector2());
    globals.uViewScale.value = buffer.y / (2 * Math.tan(THREE8.MathUtils.degToRad(camera.fov * 0.5)));
  }
  function attachUi() {
    dom.paletteButtons.forEach((button) => {
      button.addEventListener("click", () => selectPalette(button.dataset.spectrum));
    });
    dom.resonanceButton.addEventListener("click", () => releaseResonance("button"));
    dom.energySlider.addEventListener("input", (event) => setEnergyFromSlider(event.target.value));
    dom.pauseButton.addEventListener("click", () => setPaused());
    dom.resetButton.addEventListener("click", resetView);
    dom.fullscreenButton.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.warn("Fullscreen is unavailable:", error);
      }
    });
    if (!document.documentElement.requestFullscreen) {
      dom.fullscreenButton.hidden = true;
    }
    document.addEventListener("fullscreenchange", () => {
      dom.fullscreenButton.setAttribute(
        "aria-label",
        document.fullscreenElement ? "退出全屏" : "进入全屏"
      );
    });
    window.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (tag === "BUTTON" && (event.code === "Space" || event.key === "Enter")) return;
      if (event.code === "Space") {
        event.preventDefault();
        setPaused();
      } else if (event.key.toLowerCase() === "r") {
        releaseResonance("keyboard");
      } else if (event.key === "1") {
        selectPalette("gold");
      } else if (event.key === "2") {
        selectPalette("ice");
      } else if (event.key === "3") {
        selectPalette("crimson");
      } else if (event.key === "0") {
        resetView();
      } else if (event.key.toLowerCase() === "f") {
        dom.fullscreenButton.click();
      }
    });
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("orientationchange", () => window.setTimeout(resize, 160), { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", resize, { passive: true });
    }
    document.addEventListener("visibilitychange", () => {
      lastFrameTime = 0;
    });
  }
  function updateWorld(dt) {
    const motionDt = paused ? 0 : dt;
    ambientTime += motionDt;
    waveTime += dt;
    globals.uTime.value = ambientTime;
    globals.uWaveTime.value = waveTime;
    energyCurrent += (energyTarget - energyCurrent) * (1 - Math.exp(-dt * 6.5));
    if (Math.abs(energyTarget - energyCurrent) < 5e-4) energyCurrent = energyTarget;
    globals.uEnergy.value = energyCurrent;
    post.bloomPass.strength = post.baseBloomStrength * (0.82 + energyCurrent * 0.24);
    post.cinematicMaterial.uniforms.uExposure.value = 1.02 + (energyCurrent - 1) * 0.03;
    pointerStrength *= Math.exp(-dt * (pointerInside ? 1.45 : 3.4));
    pointerHeat *= Math.exp(-dt * 2.6);
    if (pointerStrength < 3e-3) pointerStrength = 0;
    if (pointerHeat < 2e-3) pointerHeat = 0;
    updatePalette(dt);
    updatePointerUniforms();
    core.group.rotation.set(
      0.11 + Math.sin(ambientTime * 0.035) * 0.015,
      ambientTime * 0.015 + coreYawOffset,
      -0.08 + Math.cos(ambientTime * 0.03) * 0.012
    );
    for (const ring of orbits.rings) {
      ring.spin.rotation.y = ring.phase + ambientTime * ring.speed;
      ring.pivot.rotation.x = ring.tiltX + Math.sin(ambientTime * 0.023 + ring.index * 1.7) * 0.021;
      ring.pivot.rotation.z = ring.tiltZ + Math.cos(ambientTime * 0.019 + ring.index * 2.1) * 0.017;
    }
    particles.dustRoot.rotation.y = ambientTime * 45e-4;
    particles.emberGroup.rotation.y = ambientTime * 0.021;
    particles.emberGroup.rotation.x = 0.15 + Math.sin(ambientTime * 0.025) * 0.05;
    atmosphere.billboards.forEach((billboard) => {
      billboard.quaternion.copy(camera.quaternion);
    });
    resonance.update(waveTime);
    globals.uResonance.value *= Math.exp(-dt * 1.4);
    impact *= Math.exp(-dt * 3.4);
    post.cinematicMaterial.uniforms.uImpact.value = impact;
    resonance.waves.forEach((wave) => {
      if (!wave.active) return;
      const age = waveTime - wave.start;
      if (age > 0 && age < 0.35) {
        const glitter = 1 + Math.sin(age * 90) * 0.04;
        wave.shell.scale.multiplyScalar(glitter);
      }
    });
    if (!prefersReducedMotion && !paused && !dragging) {
      const shouldAutoRotate = performance.now() - lastInteractionAt > 4200;
      controls.autoRotate = shouldAutoRotate;
    } else {
      controls.autoRotate = false;
    }
  }
  function adaptiveResolution(dt) {
    if (noAdaptive || !ready) return;
    performanceWarmup -= dt;
    if (performanceWarmup > 0) return;
    performanceElapsed += dt;
    performanceFrames += 1;
    if (performanceElapsed < 2.2) return;
    const fps = performanceFrames / performanceElapsed;
    performanceElapsed = 0;
    performanceFrames = 0;
    const now = performance.now();
    if (fps < 40 && scale > 0.76 && now - lastQualityDrop > 2400) {
      scale = Math.max(0.76, scale - 0.12);
      lastQualityDrop = now;
      resize();
    }
  }
  function animate(now, seconds) {
    const dt = Math.min(0.05, seconds);
    controls.update(dt);
    if (ready) {
      updateWorld(dt);
      adaptiveResolution(dt);
    }
    post.render(dt);
  }
  function setInitialPalette() {
    selectPalette("gold", true);
    setEnergyFromSlider(dom.energySlider.value);
    energyCurrent = energyTarget;
  }
  async function boot() {
    try {
      setLoader(7, "建立观测坐标");
      await nextFrame();
      setupRenderer();
      setLoader(22, "校准光学系统");
      await nextFrame();
      setupCameraAndControls();
      setLoader(38, "铸造黑曜石星核");
      await nextFrame();
      setupScene();
      setLoader(68, "点亮熔金裂隙");
      await nextFrame();
      post = createPost(renderer, scene, camera, { quality });
      setInitialPalette();
      resize();
      setupPointerInteraction();
      attachUi();
      setLoader(84, "编织星尘轨道");
      await nextFrame();
      controls.addEventListener("change", () => {
        if (paused) Gallery.invalidate();
      });
      ready = true;
      setLoader(100, "圣殿已开启");
      document.body.classList.add("is-ready");
      updateStatus();
      Gallery.run(animate);
    } catch (error) {
      showFatal(error);
    }
  }
  boot();
})();
