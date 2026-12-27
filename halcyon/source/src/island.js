import * as THREE from 'three';
import { clamp, fbm, GLSL_NOISE, mix, noise, random, smoothstep } from './math.js';
import { BEACON, COTTAGE, DX, NX, NZ, islandHeight, shoreDistance, trailDistance, turfCover } from './terrain.js';

export const BLADE_LAYER = 1;

// Occlusion below the eaves and the tower plinth also softens their contact
// with the moving grass when the sun is on the far side of the island.
function footing(x,z) {
  const dx=x-COTTAGE.x, dz=z-COTTAGE.z;
  const u=Math.abs(dx*Math.cos(COTTAGE.yaw)-dz*Math.sin(COTTAGE.yaw));
  const v=Math.abs(dx*Math.sin(COTTAGE.yaw)+dz*Math.cos(COTTAGE.yaw));
  const edge=Math.hypot(Math.max(0,u-2.23),Math.max(0,v-1.35));
  const d=Math.min(edge,Math.hypot(x-BEACON.x,z-BEACON.z)-1.48);
  return .24 + .42*smoothstep(-.06,.52,d) + .34*smoothstep(0,2.1,d);
}

// Lush hollows, dry ridges and streaks of grass lying along the prevailing wind.
const moss = new THREE.Color('#375833'), grass = new THREE.Color('#7a9249');
const straw = new THREE.Color('#b29757'), tint = new THREE.Color();
function meadow(x, z, y) {
  const patch = fbm(x*.13 + 4, z*.22);
  const dry = noise(x*.42, z*.7) * .235 + patch*.92 + y*.018;
  const shade = .61 + .46 * noise(x*.06 + 6, z*.09) + .2 * noise(x*1.33, z*1.83);
  const lee = (islandHeight(x+2,z)+islandHeight(x-2,z)+islandHeight(x,z+2)+islandHeight(x,z-2))*.25-y;
  const ambient = footing(x,z) * (1-.37*smoothstep(.02,.5,lee));
  return tint.copy(moss).lerp(grass, smoothstep(.32,.84,dry))
    .lerp(straw, smoothstep(.73,1.15,dry)).multiplyScalar(shade*ambient);
}

// Use world coordinates for continuous seams across the cliff and broken rock.
function rockAndTurf() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, envMapIntensity: .24 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aSurface;
        varying vec3 vLand;
        varying vec2 vSurface;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLand = position;
        vSurface = aSurface;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLand;
        varying vec2 vSurface;
        ${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vLand.xz;
        float y = vLand.y;
        vec2 rockUV = p + vec2(.34,.49)*y;
        vec2 stratum = vec2(p.x+.3*p.y-.08*y, y+.07*p.x-.035*p.y);
        float grain = noise2(rockUV*36.);
        float chips = fbm(rockUV*4. + stratum*.73);
        float fault = fbm(p*.76 + y*.051);
        float vein = y*.8 + p.x*.09 - p.y*.035 + chips*.36 + fault*.75;
        float bedding = noise2(vec2(vein*4.,p.x*.7)) + noise2(vec2(vein*18.,p.y*1.5))*.4;
        float joints = noise2(p*vec2(3.,2.1)+vec2(.27,.39)*y+chips*.45);
        vec3 rock = mix(vec3(.041,.054,.064),vec3(.166,.137,.113),
          smoothstep(.38,1.22,fault*.84 + bedding*.48));
        rock *= (.13 + chips*1.15 + grain*.58) * (.34 + joints*1.12);
        rock *= .56+.44*smoothstep(.34,2.05,y+chips*.46);
        rock *= .69+.41*noise2(stratum*vec2(11.,23.)+chips*.45) + .28*noise2(rockUV*17.);
        float growth = smoothstep(.35,.77,vSurface.x+(chips-.5)*.65);
        float streak = noise2(p*vec2(4.2,17.)+chips*.62);
        vec3 turf = diffuseColor.rgb * (.45 + .52*chips + .32*grain + .31*streak);
        float worn = 1.-smoothstep(.20,.51,vSurface.y + .28*(chips-.5) + .13*(grain-.5));
        turf = mix(turf,vec3(.375,.274,.154)*(.4+chips+grain*.5),worn*.88);
        diffuseColor.rgb = mix(rock * (vSurface.y<0. ? diffuseColor.rgb : vec3(.85)), turf, growth);
      `);
  };
  return material;
}

function makeLand(scene, material) {
  const geometry = new THREE.PlaneGeometry(NX*DX, NZ*DX, NX, NZ).rotateX(-Math.PI/2);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count*3), surface = new Float32Array(pos.count*2);
  for (let i=0; i<pos.count; i++) pos.setY(i, islandHeight(pos.getX(i),pos.getZ(i)));
  // The opaque ocean covers the seabed even at a storm trough.
  const indices = geometry.index.array;
  let used = 0;
  for (let i=0; i<indices.length; i+=3) {
    const a = indices[i], b = indices[i+1], c = indices[i+2];
    if (Math.max(pos.getY(a),pos.getY(b),pos.getY(c)) < -1.6) continue;
    indices[used++] = a;
    indices[used++] = b;
    indices[used++] = c;
  }
  geometry.setIndex(new THREE.BufferAttribute(indices.slice(0,used),1));
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  for (let i=0; i<pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    const growth = turfCover(x, z, normals.getY(i));
    const edge = trailDistance(x, z);
    surface[i*2] = growth;
    surface[i*2+1] = edge + .23*(noise(x*1.2,z*1.2)-.5);
    const c = growth > .02 ? meadow(x,z,y) : tint.setScalar(.9);
    c.toArray(colors, i*3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors,3));
  geometry.setAttribute('aSurface', new THREE.BufferAttribute(surface,2));
  const land = new THREE.Mesh(geometry, material);
  land.name = 'Coastal pasture and basalt cliffs';
  land.receiveShadow = land.castShadow = true;
  scene.add(land);
  return land;
}

function makeRocks(scene, material) {
  const rand = random(791), vertices = [], colors = [];
  // Broken columns share slanted strata and narrow towards the wave-cut ledge.
  function block(x,z,base,width,h,depth) {
    const n = 5 + Math.floor(rand()*3), angle = rand()*6.28;
    const shade = .7 + rand()*.64, dip = (rand()-.5)*.33;
    const corner = [], shoulder = [], crown = [];
    const lean = (rand()-.38) * Math.min(width,h) * .58;
    for (let k=0; k<n; k++) {
      const a = angle + (k + rand()*.34) * Math.PI*2/n;
      const r = .75 + .31*rand();
      const dx = Math.cos(a)*r*width, dz = Math.sin(a)*depth*r;
      corner.push([x+dx,base,z+dz]);
      const top = base + h + Math.min(h,width)*(dip*Math.cos(a) - .13*rand());
      shoulder.push([x+dx+lean*.7,top - h*(.07+.25*rand()),z+dz*.99]);
      const inset = .51 + .34*rand();
      crown.push([x + dx*inset + lean,top,z + dz*inset]);
    }
    function face(a,b,c) {
      vertices.push(...a,...b,...c);
      for (const p of [a,b,c]) {
        const value = shade * mix(.62,1,clamp((p[1]-base)/h));
        colors.push(value,value,value);
      }
    }
    for (let k=0; k<n; k++) {
      const j = (k+1)%n;
      face(corner[k], shoulder[k], corner[j]);
      face(corner[j], shoulder[k], shoulder[j]);
      face(shoulder[k], crown[k], shoulder[j]);
      face(shoulder[j], crown[k], crown[j]);
      face(crown[k], [x+lean,base+h,z], crown[j]);
    }
  }

  for (let i=0; i<3300; i++) {
    const x = rand()*88-44, z = rand()*56-28, d = shoreDistance(x,z);
    const field = noise(x*.135,z*.135);
    if (d > 3.9 || d < -.38 - field*3.7 || field < .26) continue;
    const radius = (.28+rand()**2*1.51) * (.54+field*.74);
    const y = islandHeight(x,z);
    const top = d < 0 ? radius*(.36+rand()*.68)+d*.22
      : y*.83 + radius*(.42+rand()*.6);
    if (top > -.15) block(x,z,-1.3,radius,top+1.3,radius*(.57+rand()*.55));
    if (field > .55) for (let j=0;j<3;j++) {
      const px = x + (rand()-.5)*5, pz = z + (rand()-.5)*4, s = .11+rand()*.55;
      const py = islandHeight(px,pz);
      if (py < 1.45) block(px,pz,-.65,s,.65+s*rand()+Math.max(.0,py),s*.85);
    }
  }
  // Sparse, low outcrops where bare stone breaks through the grass.
  for (let i=0; i<1300; i++) {
    const x = rand()*76-38, z = rand()*42-21, y = islandHeight(x,z);
    if (y<1 || shoreDistance(x,z)>9 || noise(x*.38,z*.36)<.58) continue;
    const r = .14 + rand()**3*.76;
    block(x,z,y-r*1.4,r,r*(1.62+.56*rand()),r*.73);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('aSurface', new THREE.BufferAttribute(new Float32Array(vertices.length/3*2).fill(-1),2));
  geometry.computeVertexNormals();
  const rocks = new THREE.Mesh(geometry, material);
  rocks.name = 'Fractured basalt and low skerries';
  rocks.castShadow = rocks.receiveShadow = true;
  scene.add(rocks);
}

function makeMeadow(scene) {
  const rand = random(853), roots = [], slopes = [], colors = [];
  const tuft = { roots:[], slopes:[], colors:[] };
  // Each instance is a tuft. Slightly different blade angles keep the silhouette
  // irregular from ground level, overhead and in the reflected view.
  const pos = [], index = [];
  for (let i=0; i<4; i++) {
    const a = i*2.4, x = Math.cos(a)*.35, z = Math.sin(a)*.35;
    const w = .15 + rand()*.128;
    pos.push(x-z*w,0,z+x*w, x+z*w,0,z-x*w,
      1.22*x-z*w*.55,.59,1.22*z+x*w*.55, 1.22*x+z*w*.55,.59,1.22*z-x*w*.55,
      x*1.61,.81+rand()*.58,z*1.61);
    const k = i*5;
    index.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
  }
  const slope = new THREE.Vector3();
  for (let i=0; i<132000; i++) {
    const x = (rand()-.5)*84, z = (rand()-.5)*52;
    if (shoreDistance(x,z)<1.8) continue;
    const edge = trailDistance(x,z);
    if (edge<.29 || Math.hypot(x-COTTAGE.x, (z-COTTAGE.z)*1.33)<2.69
        || Math.hypot(x-BEACON.x, z-BEACON.z)<1.68) continue;
    slope.set(islandHeight(x-.15,z)-islandHeight(x+.15,z), .3,
      islandHeight(x,z-.15)-islandHeight(x,z+.15)).normalize();
    if (turfCover(x,z,slope.y)<.68) continue;
    const y = islandHeight(x,z);
    const height = (.105+rand()*.22)*(.58+noise(x*.72,z*1.32)) * smoothstep(.22,.66,edge);
    const c = meadow(x,z,y).lerp(straw, rand()**9*.34).multiplyScalar(.87+rand()*.29);
    roots.push(x, y-.035, z, height);
    slopes.push(slope.x, slope.y, slope.z);
    colors.push(c.r,c.g,c.b);
    if (noise(x*.79,z*.76)>.72 && height>.195 && rand()<.32) {
      tuft.roots.push(x,y-.03,z,height*1.46);
      tuft.slopes.push(slope.x,slope.y,slope.z);
      tuft.colors.push(c.r,c.g,c.b);
    }
  }
  const uniforms = { uTime: {value:0}, uWind: {value:1} };
  const material = new THREE.MeshStandardMaterial({ roughness: .98, envMapIntensity: .24, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uWind;
        attribute vec4 aRoot;
        attribute vec3 aTint, aSlope;
        attribute float aSeedHead;
        varying vec3 vBlade;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = aSlope;')
      .replace('#include <begin_vertex>', `
        float a = dot(aRoot.xz,vec2(34.3,72.7));
        float wave = sin(aRoot.x*.96 + aRoot.z*.65 - uTime*2.2);
        float ripple = sin(aRoot.z*3.2+aRoot.x*1.54-uTime*3.6);
        float gust = (.4 + wave*.29 + ripple*.14 + sin(a)*.12)*uWind;
        vec3 blade = position;
        blade.xz = mat2(cos(a),-sin(a),sin(a),cos(a))*blade.xz;
        blade.xz += vec2(gust,.15*wave)*blade.y*blade.y*.78;
        blade.y *= inversesqrt(1.+gust*gust);
        vec3 transformed = aRoot.xyz + blade*aRoot.w;
        vBlade = aTint * (.66 + position.y*(.59+wave*.10));
        vBlade = mix(vBlade,vec3(.82,.68,.38)*(.85+.4*sin(a)),aSeedHead);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBlade;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vBlade;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;');
  };
  function stand(name, vertices, faces, plants, stemPoints) {
    const blades = new THREE.InstancedBufferGeometry();
    blades.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    blades.setIndex(faces);
    const heads = new Float32Array(vertices.length/3).fill(1,stemPoints);
    blades.setAttribute('aSeedHead',new THREE.BufferAttribute(heads,1));
    function attribute(name,data,size) {
      blades.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(data),size));
    }
    attribute('aRoot',plants.roots,4);
    attribute('aSlope',plants.slopes,3);
    attribute('aTint',plants.colors,3);
    blades.instanceCount = plants.roots.length/4;
    blades.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,6,0),47);
    const mesh = new THREE.Mesh(blades, material);
    mesh.name = name;
    mesh.layers.set(BLADE_LAYER);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return blades;
  }
  const blades = stand('Wind rippling across the grass',pos,index,{roots,slopes,colors},pos.length/3);
  stand('Tufts of cotton grass',[
    -.026,0,0, .026,0,0, 0,1.06,0,
    0,.89,0, -.09,.996,0, .09,.996,0, 0,1.12,0, 0,.996,-.09, 0,.996,.09
  ],[0,1,2,3,4,7,3,7,5,3,5,8,3,8,4,6,7,4,6,5,7,6,8,5,6,4,8],tuft,3);
  return {
    update(time, storm) {
      uniforms.uTime.value = time;
      uniforms.uWind.value = 1 + 1.45 * storm;
    },
    setQuality(quality) {
      blades.instanceCount = Math.floor(roots.length/4 * (quality==='smooth' ? .34 : quality==='cinema' ? 1 : .76));
    }
  };
}

export function createIsland(scene) {
  const material = rockAndTurf();
  makeLand(scene, material);
  makeRocks(scene, material);
  return makeMeadow(scene);
}
