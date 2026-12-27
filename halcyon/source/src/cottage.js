import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COTTAGE, islandHeight } from './terrain.js';
import { random, GLSL_NOISE } from './math.js';

function chimneySmoke(group) {
  const uniforms = { uTime: { value: 0 }, uStorm: { value: 0 }, uDay: { value: 1 } };
  const geometry = new THREE.PlaneGeometry(1,1);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: /* glsl */`
      uniform float uTime, uStorm;
      varying vec2 vUv;
      varying float vAge;
      void main(){
        float t = fract(float(gl_InstanceID)/24. + uTime*.16);
        vec4 center = modelViewMatrix * vec4(
          t*t*(4.2+uStorm*5.) + t*.23*sin(11.*t-uTime*1.7),
          t*(3.4-1.6*uStorm) + .16*sin(8.*t-uTime)*t,
          t*.44*sin(6.*t-uTime), 1.);
        center.xy += position.xy*(.18 + 2.*t);
        vUv = uv;
        vAge = t;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: /* glsl */`
      uniform float uDay, uStorm;
      varying vec2 vUv;
      varying float vAge;
      void main(){
        vec2 p = vUv-.5;
        float alpha = exp(-dot(p,p)*17.) * pow(1.-vAge,1.9);
        gl_FragColor = vec4(mix(vec3(.1,.14,.18),vec3(.85,.84,.73),uDay), alpha*(.28-.13*uStorm));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const smoke = new THREE.InstancedMesh(geometry, material, 24);
  smoke.position.set(-1.42,3.18,-.08);
  smoke.frustumCulled = false;
  smoke.name = 'Chimney smoke';
  group.add(smoke);
  return uniforms;
}

function weatherboard() {
  const material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87,envMapIntensity:.3});
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLocal;
        ${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vec2(vLocal.x+vLocal.z,vLocal.y);
        float wear = fbm(p*vec2(12.,3.));
        float grain = noise2(p*vec2(46.,103.));
        float underEave = 2.78-abs(vLocal.z)*.854-vLocal.y;
        float shade = .42+.58*smoothstep(.03,.42,underEave);
        if (vColor.r>.78 && abs(vLocal.x)<2.22 && abs(vLocal.z)<1.34) {
          float board = fract((p.y-.16)*7.5);
          float seam = smoothstep(.0,.14,board);
          float fade = 1.-smoothstep(.08,.45,fwidth(p.y)*7.5);
          diffuseColor.rgb *= mix(.96,.69+.36*seam-.08*board,fade);
        }
        if (abs(vLocal.x)<2.28 && abs(vLocal.z)<1.49 && underEave>-.02) {
          diffuseColor.rgb *= shade;
        }
        diffuseColor.rgb *= (.42+.58*smoothstep(-.04,.48,p.y)) * (.68 + .40*wear + .18*grain);
      `);
  };
  return material;
}

export function createCottage(scene) {
  const group = new THREE.Group(), { x, z, level, yaw } = COTTAGE;
  group.position.set(x,level,z);
  group.rotation.y = yaw;
  group.name = 'Keeper’s cottage';
  scene.add(group);
  const solid = [], glass = [];
  const lime = '#f6edd6', sill = '#ccc1a6', granite = '#69635b', iron = '#29332e';
  const roof = '#9b3926', ridge = '#722b20', door = '#405a52', wood = '#75614b';
  const color = new THREE.Color();
  function part(geo, paint) {
    if (!paint) { glass.push(geo); return; }
    const n = geo.attributes.position.count, rgb = new Float32Array(n*3);
    color.set(paint);
    for (let i=0;i<n;i++) color.toArray(rgb,i*3);
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    solid.push(geo);
  }
  function box(w,h,d,px,py,pz,paint,rx=0,ry=0) {
    const geo = new THREE.BoxGeometry(w,h,d);
    geo.rotateX(rx).rotateY(ry).translate(px,py,pz);
    part(geo,paint);
  }
  box(4.52,.4,2.76,0,-.04,0,granite);
  box(4.42,1.52,2.66,0,.92,0,lime);
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    box(.106,1.43,.106,2.18*sx,.862,1.303*sz,sill);
  }
  const pitch = Math.atan2(1.14,1.33);
  // Gable ends and a standing-seam iron roof with an overhang.
  const gable = new THREE.Shape();
  gable.moveTo(-1.33,1.67);
  gable.lineTo(0,2.81);
  gable.lineTo(1.33,1.67);
  gable.closePath();
  const ends = new THREE.ExtrudeGeometry(gable,{ depth:4.42,bevelEnabled:false });
  ends.rotateY(Math.PI/2).translate(-2.21,0,0);
  part(ends, lime);
  for (const sign of [-1,1]) {
    box(4.78,.105,1.99,0,2.18,sign*.74,roof,pitch*sign);
    box(4.83,.115,.09,0,1.53,sign*1.49,ridge);
    for (let i=-9;i<=9;i++) box(.022,.035,1.99,i*.247,2.227,sign*.778,ridge,pitch*sign);
    for (const end of [-1,1]) box(.072,.15,2.03,end*2.394,2.17,sign*.751,sill,pitch*sign);
  }
  box(4.89,.135,.14,0,2.852,0,ridge);
  box(.407,1.2,.395,-1.42,2.54,-.08,'#a99179');
  for (const y of [2.92,3.015]) box(.426,.016,.415,-1.42,y,-.08,granite);
  box(.48,.105,.47,-1.42,3.1,-.08,granite);
  box(.34,.1,.31,-1.42,3.17,-.08,iron);
  box(.84,1.44,.12,0,.85,1.35,sill);
  box(.67,1.35,.08,0,.84,1.43,door);
  box(.43,.37,.03,0,1.225,1.473,iron);
  box(.37,.31,.038,0,1.23,1.48,null);
  box(.024,.315,.026,0,1.23,1.5,door);
  for (const side of [-1,1]) {
    box(.194,.58,.035,side*.122,.62,1.477,'#314c47');
    box(.152,.527,.037,side*.122,.62,1.481,door);
  }
  box(.13,.23,.16,.545,1.28,1.398,iron);
  box(.109,.134,.143,.545,1.27,1.436,null);
  box(.18,.038,.228,.545,1.386,1.434,iron);
  box(.068,.068,.055,.228,.77,1.5,'#d3a349');
  box(1.08,.18,.5,0,.07,1.62,granite);
  box(1.24,.09,.38,0,.035,2.,sill);
  function windowFrame(px,py,pz,a,size) {
    const pane = (w,h,d,dy,offset,paint) => box(w,h,d,
      px+Math.sin(a)*offset,py+dy,pz+Math.cos(a)*offset,paint,0,a);
    pane(size+.2,size+.21,.07,0,.005,sill);
    pane(size+.13,size+.14,.096,0,0,iron);
    pane(size,size,.04,0,.055,null);
    pane(.031,size,.043,0,.084,sill);
    pane(size,.034,.043,.072,.085,sill);
    if (size>.4) pane(size,.024,.043,-.121,.085,sill);
    pane(size+.249,.08,.186,-size*.5-.086,.052,sill);
    pane(size+.237,.056,.166,size*.5+.113,.06,sill);
  }
  for (const sign of [-1,1]) {
    windowFrame(1.31*sign,.96,1.33,0,.61);
    windowFrame(1.31*sign,.96,-1.33,Math.PI,.61);
    windowFrame(2.21*sign,.97,0,sign*Math.PI/2,.6);
    windowFrame(2.21*sign,2.04,0,sign*Math.PI/2,.35);
  }

  // One short, weathered fence turns the corner on the windward side.
  const rand = random(269);
  const toGround = ([a,b]) => new THREE.Vector3(a, islandHeight(
    x+a*Math.cos(yaw)+b*Math.sin(yaw),z+b*Math.cos(yaw)-a*Math.sin(yaw))-level,b);
  const posts = [[-5.1,-.9],[-5, .48],[-4.93,1.85],[-4.77,3.25],[-3.4,3.3],[-2,3.35]].map(toGround);
  posts.forEach((p,i) => {
    box(.095,.72+rand()*.08,.1,p.x,p.y+.30,p.z,wood,rand()*.12);
    if (!i) return;
    const q = posts[i-1];
    for (const y of [.23,.49]) {
      const rail = new THREE.BoxGeometry(.054,.071,p.distanceTo(q)+.06);
      rail.lookAt(p.clone().sub(q));
      rail.translate((p.x+q.x)*.5,(p.y+q.y)*.5+y,(p.z+q.z)*.5);
      part(rail,wood);
    }
  });
  function assemble(parts, material) {
    const shapes = parts.map(g=>g.index ? g.toNonIndexed() : g);
    const mesh = new THREE.Mesh(mergeGeometries(shapes),material);
    parts.forEach(g=>g.dispose());
    shapes.forEach((g,i)=>{if (g!==parts[i]) g.dispose();});
    group.add(mesh);
    return mesh;
  }
  const walls = assemble(solid,weatherboard());
  walls.castShadow = walls.receiveShadow = true;
  const windows = new THREE.MeshStandardMaterial({color:0x484138,emissive:0xff962e,roughness:.26});
  windows.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPane;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane=uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPane;')
      .replace('#include <emissivemap_fragment>', `
        vec2 local = vPane-.5;
        totalEmissiveRadiance *= vec3(1.,.9,.75) * (.33+1.05*exp(-dot(local,local)*5.7));
      `);
  };
  assemble(glass, windows);
  const porch = new THREE.PointLight(0xffad58,0,4,2);
  porch.position.set(.545,1.28,1.86);
  group.add(porch);
  const smoke = chimneySmoke(group);
  return {
    update(time, {night, storm, sunset}) {
      const lit = Math.max(night, storm*.85, sunset);
      windows.emissiveIntensity = .32 + 5.35*lit;
      porch.intensity = 2.1 * lit;
      smoke.uTime.value = time;
      smoke.uStorm.value = storm;
      smoke.uDay.value = 1-night;
    }
  };
}
