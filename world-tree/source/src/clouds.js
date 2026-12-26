import { seeded } from './builders.js';
import * as THREE from 'three';
// Both passes use the same world-space rays, including the camera's view offset.
export const skyRayVertex = `
  uniform mat4 uInverseProjection;
  uniform mat4 uCameraWorld;
  varying vec2 vScreenUv;
  varying vec3 vRay;
  void main() {
    vScreenUv = position.xy * .5 + .5;
    vec4 direction = uInverseProjection * vec4(position.xy, 1., 1.);
    vRay = mat3(uCameraWorld) * direction.xyz;
    gl_Position = vec4(position.xy, 1., 1.);
  }
`;

// Baked locally at startup: coherent shapes, cellular billows, edge detail,
// and slow-changing coverage. The lattices wrap on all three axes.
function createCloudNoise() {
  const random = seeded(394261);
  const mix = THREE.MathUtils.lerp;
  const smooth = t => t * t * (3 - 2 * t);

  const size = 64;
  const voxels = new Uint8Array(size ** 3 * 4);

  // Interpolate each lattice one axis at a time. A row of X values is
  // shared by all the Y/Z slices instead of resampling eight corners per voxel.
  function valueNoise(cells) {
    const grid = new Float32Array(cells ** 3);
    for (let i = 0; i < grid.length; i++) grid[i] = random();
    const index = new Uint16Array(size);
    const next = new Uint16Array(size);
    const weight = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      const p = (i + .5) * cells / size;
      index[i] = Math.floor(p);
      next[i] = (index[i] + 1) % cells;
      weight[i] = smooth(p - index[i]);
    }
    const rows = new Float64Array(cells * cells * size);
    for (let row = 0; row < cells * cells; row++) {
      const start = row * cells;
      for (let x = 0; x < size; x++) {
        rows[row * size + x] = mix(grid[start + index[x]], grid[start + next[x]], weight[x]);
      }
    }
    const slices = new Float64Array(cells * size * size);
    for (let z = 0; z < cells; z++) {
      for (let y = 0; y < size; y++) {
        const a = (z * cells + index[y]) * size, b = (z * cells + next[y]) * size;
        const start = (z * size + y) * size;
        for (let x = 0; x < size; x++) slices[start + x] = mix(rows[a + x], rows[b + x], weight[y]);
      }
    }
    return (z, i) => mix(slices[index[z] * size * size + i], slices[next[z] * size * size + i], weight[z]);
  }

  // Visit only voxels within the feature's nonzero radius. Wrap on all
  // axes, keeping the original seed order and distances at the seams.
  const cells = 8, stride = size / cells, radius = stride / .89;
  const nearest = new Float64Array(size ** 3).fill(radius * radius);
  for (let k = 0; k < cells; k++) {
    for (let j = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        const x = (i + Math.fround(.15 + .7 * random())) * stride - .5;
        const y = (j + Math.fround(.15 + .7 * random())) * stride - .5;
        const z = (k + Math.fround(.15 + .7 * random())) * stride - .5;
        for (let iz = Math.ceil(z - radius); iz <= z + radius; iz++) {
          for (let iy = Math.ceil(y - radius); iy <= y + radius; iy++) {
            const yz = (iz - z) ** 2 + (iy - y) ** 2;
            if (yz >= radius * radius) continue;
            const offset = (((iz + size) % size) * size + (iy + size) % size) * size;
            for (let ix = Math.ceil(x - radius); ix <= x + radius; ix++) {
              const p = offset + (ix + size) % size;
              nearest[p] = Math.min(nearest[p], yz + (ix - x) ** 2);
            }
          }
        }
      }
    }
  }

  const weather = valueNoise(4), coarse = valueNoise(7), detail = valueNoise(16), grain = valueNoise(28);
  for (let z = 0; z < size; z++) {
    for (let i = 0; i < size * size; i++) {
      const p = z * size * size + i, small = detail(z, i), fine = grain(z, i);
      voxels[p * 4] = Math.round(255 * (.73 * coarse(z, i) + .21 * small + .06 * fine));
      voxels[p * 4 + 1] = Math.round(255 * (1 - Math.sqrt(nearest[p]) * .89 / stride));
      voxels[p * 4 + 2] = Math.round(255 * (.59 * small + .41 * fine));
      voxels[p * 4 + 3] = Math.round(255 * weather(z, i));
    }
  }
  const texture = new THREE.Data3DTexture(voxels, size, size, size);
  texture.format = THREE.RGBAFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const cloudFragment = `
  uniform highp sampler3D uNoise;
  uniform vec3 uEye, uCelestial;
  uniform float uTime, uNight, uDusk;
  uniform int uSteps;
  varying vec3 vRay;
  out vec4 outCloud;

  const float floorY = -57.;
  const float ceilingY = -11.;
  const float drawDistance = 550.;
  const vec3 sunlight = vec3(-.797, .337, -.501);

  float density(vec3 p, float lod) {
    float height = (p.y - floorY) / (ceilingY - floorY);
    vec3 flow = vec3(uTime * .19, 0., uTime * .074);
    vec3 q = (p - flow) * vec3(.0062, .008, .0062);
    q.xz += height * vec2(.046, -.024);
    vec4 cells = textureLod(uNoise, q, lod);
    float weather = textureLod(uNoise, vec3(q.x * .43 + .37, .26, q.z * .43 + .12), lod * .55).a;
    float erosion = textureLod(uNoise, q * 2.36 + vec3(.17, .53, .71), lod * 1.4).b;
    float shape = cells.r * .65 + cells.g * .51 + (erosion - .5) * .33;

    float top = .695 + (weather - .5) * .51 + (cells.g - .5) * .18 + (cells.r - .5) * .27;
    float base = smoothstep(.02, .27, height);
    float crown = 1. - smoothstep(top - .14, top + .085, height);
    float excess = max(0., shape - mix(.63, .425, weather));
    float body = excess * (.88 + 3.4 * excess) * base * crown;

    // Compact billows rise through the blanket. Fine noise opens up their edges.
    float crestShape = mix(cells.g, cells.r, .33) + (erosion - .5) * .24;
    float crest = smoothstep(.588, .85, crestShape + (weather - .5) * .23);
    crest *= smoothstep(.36, .65, height) * (1. - smoothstep(.75 + (cells.r-.5)*.2, .946, height));

    // The thin, wind-sheared veil is distinct from the denser billows below it.
    float wisps = height - (.80 + (cells.r - .5) * .15);
    float veil = exp(-wisps * wisps * 150.) * smoothstep(.46, .82, cells.b + (weather - .5) * .55);
    return (body + crest * .42 + veil * .018) * (1. - smoothstep(.92, 1., height));
  }

  void main() {
    vec3 ray = normalize(vRay);
    float enter = 0.;
    float leave = drawDistance;
    if (abs(ray.y) > .0001) {
      float a = (floorY - uEye.y) / ray.y;
      float b = (ceilingY - uEye.y) / ray.y;
      enter = max(0., min(a, b));
      leave = min(drawDistance, max(a, b));
    } else if (uEye.y <= floorY || uEye.y >= ceilingY) {
      leave = -1.;
    }
    if (leave <= enter) {
      outCloud = vec4(0.);
      return;
    }

    float facing=max(0., dot(ray,uCelestial));
    float dark=smoothstep(.13,.89,uNight);
    float glow=pow(facing,12.);
    vec3 dayLight=mix(vec3(.93,1.02,1.12),vec3(1.88,1.27,.62),pow(facing,6.));
    vec3 moonLight=mix(vec3(.061,.106,.247),vec3(.185,.317,.544),glow);
    vec3 lightColor=mix(dayLight,moonLight,dark);
    vec3 shadowColor=mix(vec3(.065,.142,.273),vec3(.004,.011,.039),dark);
    vec3 aerialColor=mix(vec3(.432,.626,.818)+glow*vec3(.63,.19,.05),vec3(.023,.043,.121)+glow*vec3(.043,.061,.093),dark);

    lightColor=mix(lightColor,vec3(1.28,.398,.189)+glow*vec3(.74,.308,.025),uDusk);
    shadowColor=mix(shadowColor,vec3(.121,.047,.143),uDusk);
    aerialColor=mix(aerialColor,vec3(.462,.145,.216)+glow*vec3(1.3,.425,.038),uDusk);

    float stepLength = (leave - enter) / float(uSteps);
    // Filter thin details along grazing rays, where a single step covers more cloud.
    float lod = clamp(log2(max(1., stepLength * .4)), 0., 2.2);
    vec3 pixel = fract(gl_FragCoord.xyx * vec3(.1031, .1173, .1387));
    pixel += dot(pixel, pixel.yzx + 19.37);
    float jitter = fract((pixel.x + pixel.y) * pixel.z) - .5;
    float distanceOnRay = enter + stepLength * .5 + jitter * min(stepLength * .68, 5.1);
    float transmission = 1.;
    vec3 scatter = vec3(0.);
    for (int i = 0; i < 34; ++i) {
      if (i >= uSteps || transmission < .022) break;
      vec3 p = uEye + ray * distanceOnRay;
      float amount = density(p, lod);
      if (amount > .0006) {
        float shadow = density(p + sunlight * 3.7, lod) * 6.1 + density(p + sunlight * 13.4, lod) * 9.4;
        float altitude = smoothstep(-48.,-17.,p.y);
        float light = (.035 + .965 * exp(-shadow * 1.58)) * (.19 + altitude*.81);
        vec3 tint = mix(shadowColor, lightColor, light);
        tint += lightColor * glow * altitude * (.17 + .18*exp(-amount*10.));
        tint = mix(tint, aerialColor, 1. - exp(-max(0., distanceOnRay - 92.) * .0048));
        float absorb = 1. - exp(-amount * stepLength);
        scatter += transmission * absorb * tint;
        transmission *= 1. - absorb;
      }
      distanceOnRay += stepLength;
    }

    // Fade the whole volume into the sky before the ray reaches the march limit.
    float horizon = 1. - smoothstep(188., 432., enter);
    outCloud = vec4(scatter, 1. - transmission) * horizon;
  }
`;

export function createCloudSea(skyUniforms) {
  const geometry = new THREE.PlaneGeometry(2, 2);
  const target = new THREE.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.HalfFloatType,
  });

  const uniforms = {
    ...skyUniforms,
    uEye: { value: new THREE.Vector3() },
    uSteps: { value: 32 },
    uNoise: { value: createCloudNoise() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    glslVersion: THREE.GLSL3,
    vertexShader: skyRayVertex,
    fragmentShader: cloudFragment,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const pass = new THREE.Scene();
  const quad = new THREE.Mesh(geometry, material);
  quad.frustumCulled = false;
  pass.add(quad);
  const screenCamera = new THREE.Camera();

  const lastProjection = new THREE.Matrix4(), lastView = new THREE.Matrix4();
  let lastCloudTime = -1, lastNight = -1;
  function resize(width, height, quality = 1) {
    lastCloudTime = -1;
    const scale = Math.min(.68, Math.sqrt(360000 / Math.max(1, width * height))) * quality;
    target.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
    uniforms.uSteps.value = quality < 1 ? 24 : 32;
  }
  function render(renderer, camera) {
    camera.updateMatrixWorld();
    skyUniforms.uCameraWorld.value = camera.matrixWorld;
    skyUniforms.uInverseProjection.value = camera.projectionMatrixInverse;
    // Wind moves less than a texel in 1/18 s. Reuse the volume only when
    // completely stationary, never while dragging, orbiting or changing light.
    if (skyUniforms.uTime.value-lastCloudTime < 1/18 &&
        skyUniforms.uNight.value===lastNight && lastView.equals(camera.matrixWorld) &&
        lastProjection.equals(camera.projectionMatrix)) return;
    lastView.copy(camera.matrixWorld);
    lastProjection.copy(camera.projectionMatrix);
    lastCloudTime=skyUniforms.uTime.value;
    lastNight=skyUniforms.uNight.value;
    uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld);
    const previousTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(pass, screenCamera);
    renderer.setRenderTarget(previousTarget);
  }
  return { geometry, texture: target.texture, resize, render };
}

// Thin, wind-sheared banks close to the cliffs. These live in front of and
// behind the islands, so rocks, trees and water occlude them as the view turns.
export function valleyMist(timeline) {
  const banks = [
    [-8,-14,6,21,3.1,.38],[8,-17,10,25,4.1,.56],[8,-11,-9,13,2.1,.29],
    [-9,-16,-4,20,3.7,.45],[.2,-20.1,1.5,36,6,.7],
    [-42,-7.6,-8,24,2.85,.52],[-48,-4,-23,27,2.9,.48],
    [-4,-10,-59,25,3.1,.56],[7,-3,-71,29,2.3,.45],
    [-39,-12,9,23,3.9,.65],[7,-1,-101,37,4.5,.48],
    [52,-6,-21,30,4.4,.54],[59,-13,20,34,5.6,.67],
    [18,-3,60,25,3.1,.59],[-33,-11,66,45,5.1,.55],
  ];
  const geo=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  const origin=[], shape=[];
  for(const [x,y,z,w,h,strength] of banks){
    origin.push(x,y,z);
    shape.push(w,h,strength);
  }
  geo.setAttribute('aOrigin',new THREE.InstancedBufferAttribute(new Float32Array(origin),3));
  geo.setAttribute('aShape',new THREE.InstancedBufferAttribute(new Float32Array(shape),3));
  geo.instanceCount=banks.length;
  const material=new THREE.ShaderMaterial({
    uniforms:timeline,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float uTime;
      attribute vec3 aOrigin,aShape;
      varying vec2 vUv;
      varying float vAlpha,vSeed;
      void main(){
        vSeed=aOrigin.x*.379+aOrigin.z;
        vec3 center=aOrigin;
        center.x+=sin(.146*uTime+vSeed)*1.93;
        center.z+=cos(.116*uTime+vSeed)*1.24;
        center.y+=sin(.18*uTime+vSeed)*.24;
        vec4 mv=modelViewMatrix*vec4(center,1.);
        mv.xy+=position.xy*aShape.xy;
        vUv=uv;
        float height=abs(normalize(center-cameraPosition).y);
        vAlpha=aShape.z*(1.-smoothstep(.68,.97,height))*smoothstep(9.,28.,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float uTime,uNight,uDusk;
      varying vec2 vUv;
      varying float vAlpha,vSeed;
      float hash(vec2 p) {
        vec3 v=fract(vec3(p.xyx)*.1031);
        v+=dot(v,v.yzx+19.19);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
      }
      void main(){
        vec2 p=vUv*vec2(6.2,2.8)+vec2(vSeed-uTime*.048,vSeed);
        float n=.51*noise(p)+.27*noise(p*2.19-.016*uTime)+.15*noise(p*4.17)+.07*noise(p*9.1);
        vec2 q=vUv*2.-1.;
        q.y+=.45*(n-.5);
        float coverage=(1.-smoothstep(.01,.96,dot(q,q))) * smoothstep(.18,.79,n);
        vec3 tint=mix(vec3(.69,.851,.956),vec3(.098,.181,.34),uNight);
        gl_FragColor=vec4(mix(tint,vec3(.794,.279,.227),uDusk),coverage*vAlpha);
      }`,
  });
  const mesh=new THREE.Mesh(geo,material);
  mesh.frustumCulled=false;
  mesh.renderOrder=5;
  return mesh;
}
