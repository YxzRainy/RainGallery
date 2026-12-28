import { BackSide, BufferGeometry, Color, DynamicDrawUsage, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, PMREMGenerator, Scene, ShaderMaterial, ShapeUtils, SphereGeometry, Vector2, Vector3, Vector4 } from 'three';

export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const sat = (u) => Math.max(0, Math.min(1, u));
export const ease = (t, a, b) => {
  let u = sat((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const mix = (a, b, t) => a + (b - a) * t;
const alloy = [
  [2501425, 0.456, 0.86, 0],
  [4607573, 0.357, 0.914, 0],
  [9344663, 0.308, 0.943, 0],
  [11910590, 0.261, 0.97, 0],
  [6772547, 0.393, 0.93, 0],
  [11115395, 0.321, 0.955, 0],
  [2179920, 0.32, 0.86, 1],
  [8605997, 0.33, 0.85, 2],
  [461840, 0.58, 0.48, 0],
  [4477018, 0.45, 0.82, 0],
  [1847609, 0.33, 0.8, 3],
  [8547666, 0.367, 0.94, 0],
  [11253434, 0.305, 0.96, -1],
  [7678990, 0.134, 0.471, 4]
].map(([c, r, m, k]) => [...new Color(c).toArray(), r, m, k]);
export function metallurgy(scene, renderer) {
  const tent = new Scene();
  const dome = new Mesh(new SphereGeometry(48, 48, 24), new ShaderMaterial({
    side: BackSide,
    vertexShader: `varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray;
 float band(float x,float d,float s){return 1.-smoothstep(d,d+s,abs(x));}
 void main(){
 vec3 v=normalize(ray);
 vec3 blue=vec3(.67,.79,.89), ivory=vec3(1.,.923,.81);
 vec3 col=.013*blue+.21*blue*pow(max(0.,v.y),2.);
 col+=blue*band(v.y-.48+.23*v.x,.11,.15)*(.4+2.6*max(0.,-v.z));
 col+=ivory*7.*band(v.z+.42,.08,.06)*band(v.y-.12,.29,.05)*step(0.,v.x);
 col+=vec3(.68,.89,1.)*9.*band(v.x-.12,.095,.04)*band(v.z+.48,.48,.08)*step(0.,v.y);
 col+=vec3(.58,.82,1.)*4.5*band(v.x+.85,.064,.05)*band(v.y,.27,.09);
 col+=ivory*2.*band(v.y+.41,.045,.05)*step(0.,v.z);
 col+=vec3(.12,.18,.26)*band(v.y+.06,.06,.15);
 gl_FragColor=vec4(col,1.);}`
  }));
  tent.add(dome);
  let gen = new PMREMGenerator(renderer);
  scene.environment = gen.fromScene(tent, 0, 0.1, 80).texture;
  gen.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  const field = { value: new Vector3() }, power = { value: new Vector4(0, 0, 0, 0) }, clock = { value: 0 }, machineInv = { value: new Matrix4() };
  const metal = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.94, anisotropy: 0.58, clearcoat: 0.105, clearcoatRoughness: 0.4 });
  metal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { power, clock, machineInv, field });
    s.vertexShader = "attribute vec3 forge; varying vec3 vAlloy; varying vec3 localP; varying vec3 bodySpace;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
 vAlloy=forge; localP=position;bodySpace=(instanceMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader = `uniform mat4 machineInv; uniform vec3 field; uniform vec4 power; uniform float clock; varying vec3 vAlloy; varying vec3 localP; varying vec3 bodySpace;
 float hash12(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+19.19);return fract((p3.x+p3.y)*p3.z);}
 ` + s.fragmentShader.replace("#include <roughnessmap_fragment>", `
 float closeup=1.-smoothstep(.00075,.0035,length(fwidth(vUv)));
 float grain=hash12(floor(vUv*vec2(1180.,63.)))-.5;
 float fine=hash12(floor(vUv*vec2(176.,89.)))-.5;
 float score=hash12(floor(vUv*vec2(609.,6.)));
 float pits=smoothstep(.95,1.,score)*smoothstep(.015,.47,fine);
 float etch=hash12(floor(vUv*vec2(123.,10.)));
 float aa=.17+.83*closeup;
 grain*=aa;fine*=aa;pits*=aa;etch=mix(.5,etch,aa);
 float groove=hash12(floor(vec2(vUv.x*662.,vUv.y*3.71)));
 float nick=pow(groove,32.)*smoothstep(.12,.41,fine)*closeup;
 float dapple=mix(.5,hash12(floor(vUv*vec2(146.,211.))),aa);
 // Narrow machining lines stay in die space. Fade the detail as soon as
 // it approaches pixel size, keeping long shots clean in motion.
 float tooth=sin(vUv.x*1367.+.29*sin(vUv.y*72.)+vUv.y*7.8);
 vec2 nickUV=vec2(vUv.x*.907-vUv.y*.421,dot(vUv,vec2(.421,.907)));
 float wear=hash12(floor(nickUV*vec2(833.,16.)));
 float mark=closeup*smoothstep(.978,.999,wear)*smoothstep(-.36,.28,fine);
 float lathe=tooth*closeup*(.4+.55*etch);
 float roughnessFactor=clamp(vAlloy.x+.024*lathe-.11*mark+grain*.071+fine*.068+etch*.026- .164*pits+.083*(dapple-.5)-.15*nick,.18,.74);
 diffuseColor.rgb*=.91+.16*etch+.28*pits+.026*lathe+.178*mark;
 diffuseColor.rgb*=1.+grain*.25+fine*.17+.62*nick+.19*(dapple-.5);
 `).replace("#include <metalnessmap_fragment>", "float metalnessFactor=vAlloy.y;").replace("#include <normal_fragment_maps>", `normal=normalize(normal+tbn[0]*(.065*grain+.018*fine+.072*nick+.015*lathe)+tbn[1]*(.044*mark+.009*lathe));`).replace("#include <opaque_fragment>", `
 float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);
 outgoingLight=max(outgoingLight,vec3(0.))*.61;
 outgoingLight=outgoingLight/(1.+max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))*.45);
 outgoingLight+=rim*vec3(.031,.041,.054)*(.446+.178*power.x);
 if(vAlloy.z<-.5){
 float line=abs(dot(reflect(-normalize(vViewPosition),normal),normalize(vec3(.23,.81,.44))));
 float steel=.058+.28*pow(1.-abs(line-.54),9.);
 outgoingLight+=vec3(.707,.829,.914)*steel*(1.+grain*.26);
 }
 if(vAlloy.z>3.5){
 vec3 dir=normalize(vViewPosition), axis=reflect(-dir,normal);
 float edge=pow(1.-abs(dot(normal,dir)),1.49);
 float lit=.5+.5*sin(dot(axis,vec3(3.84,4.672,-2.11))+localP.y*12.);
 float facet=pow(max(0.,dot(axis,normalize(vec3(.48,.55,.73)))),26.);
 float seam=pow(abs(sin(localP.y*43.+axis.y*3.)),9.);
 float seat=smoothstep(12.385,13.04,clock);
 outgoingLight=outgoingLight*.69+(vec3(1.,.274,.031)*(.092+lit*lit*.435+.73*edge+.126*seam)
    +vec3(1.,.702,.314)*facet*.876+vec3(.83,.248,.055)*power.x)*(.16+.835*seat);
 }else if(vAlloy.z>.5){
 float path=localP.y*.85+length(localP.xz)*.72;
 float flow=pow(.5+.5*cos(path*5.6-clock*4.6),4.);
 float y=(machineInv*vec4(bodySpace,1.)).y;
 float surge=exp(-abs(y-power.w)*3.4);
 vec3 e=vAlloy.z<1.5?vec3(.119,1.18,1.68)*power.x:vAlloy.z<2.5?vec3(1.68,.73,.215)*power.y:vec3(.173,1.564,2.233)*power.z;
 outgoingLight+=e*(.295+.64*flow+surge*.912);
 }
 if(field.x>.001){
 vec3 q=(machineInv*vec4(bodySpace,1.)).xyz;
 float lead=abs(length(q-vec3(0.,-1.19,0.))-field.y*5.4);
 float front=exp(-lead*2.69);
 float crest=exp(-lead*8.7);
 vec3 flux=mix(vec3(.092,.562,.914),vec3(1.13,.496,.126),field.z);
 float etched=vAlloy.z>.5&&vAlloy.z<3.5?1.:0.;
 outgoingLight+=flux*field.x*(front*(.047+.276*rim)+crest*(.519*rim+.096)+etched*(.482+.966*front));
 }
 gl_FragColor=vec4(outgoingLight,1.0);`);
  };
  return { metal, power, clock, machineInv, field };
}
export const Die = class {
  constructor() {
    this.p = [];
    this.c = [];
    this.f = [];
    this.uv = [];
    this.idx = [];
    this.mat = new Matrix4();
  }
  at(x, y, z, rx = 0, ry = 0, rz = 0) {
    this.mat.makeRotationFromEuler(new Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z);
    return this;
  }
  vertex(x, y, z, m, u, v) {
    const a = alloy[m], p = V(x, y, z).applyMatrix4(this.mat);
    this.c.push(a[0], a[1], a[2]);
    this.f.push(a[3], a[4], a[5]);
    this.uv.push(u, v);
    return this.p.push(p.x, p.y, p.z) / 3 - 1;
  }
  quad(a, b, c, d) {
    this.idx.push(a, b, d, b, c, d);
  }
  // Lathe a closed section from bottom to top, with optional tooth flanks or axial flutes.
  turn(profile, n = 40, teeth = 0, height = 0, phase2 = 0) {
    const t = teeth ? teeth * 6 : n;
    for (let j = 1; j < profile.length; j++) {
      let a = profile[j - 1], b = profile[j], m = b[2] ?? a[2] ?? 1;
      let prev;
      for (let k = 0; k <= t; k++) {
        const ang = TAU * k / t + phase2, sh = teeth ? [0, 0, 0.24, 1, 1, 0.24][k % 6] * height : 0;
        const pair = [a, b].map((o) => {
          let r = o[1] + (o[3] ? sh : 0);
          return this.vertex(Math.sin(ang) * r, o[0], Math.cos(ang) * r, m, ang * r, o[0] + r * 0.17);
        });
        if (k > 0) this.quad(prev[0], pair[0], pair[1], prev[1]);
        prev = pair;
      }
    }
    return this;
  }
  shaft(y0, y1, r, m = 1, b = 8e-3, n = 32, rTop = r) {
    b = Math.min((y1 - y0) * 0.39, b, r * 0.44, rTop * 0.44);
    return this.turn([[y0, 0], [y0, r - b, m], [y0 + b, r, m === 8 ? m : m === 4 ? 5 : m], [y1 - b, rTop, m], [y1, rTop - b, m === 1 ? 2 : m], [y1, 0, m]], n);
  }
  band(y, r, h, m = 1, b = 8e-3, n = 48) {
    b = Math.min(h * 0.34, b, r * 0.1);
    const l = y - h / 2, u = y + h / 2, base = r - Math.min(r * 0.43, b * 3.5 + 0.035), shine = m === 1 ? 2 : m === 4 ? 5 : m;
    return this.turn([[l, base], [l, r - b, m], [l + b, r, shine], [u - b, r, m], [u, r - b, shine], [u, base, m], [l, base, m]], n);
  }
  gear(y, r, h, nt, m = 4, d = 0.021) {
    const l = y - h / 2, u = y + h / 2, b = Math.min(5e-3, h * 0.18);
    this.turn([[l, r * 0.73], [l, r - b, m, 1], [l + b, r, 5, 1], [u - b, r, m, 1], [u, r - b, 5, 1], [u, r * 0.73, m], [l, r * 0.73, 1]], 32, nt, d);
    this.band(y, r * 0.765, h * 1.17, 1, 4e-3, nt * 2);
    return this;
  }
  // Extruded plate with analytic mitred bevels. Outline is in the local XY work plane.
  plate(shape, z, depth, m = 1, b = 5e-3, edge = m === 1 ? 2 : m === 4 ? 5 : m) {
    let loop = shape.map((a) => new Vector2(a[0], a[1]));
    if (ShapeUtils.isClockWise(loop)) loop.reverse();
    let n = loop.length;
    b = Math.min(depth * 0.44, b);
    let inner = loop.map((p, i) => {
      const a = p.clone().sub(loop[(i + n - 1) % n]).normalize(), c = loop[(i + 1) % n].clone().sub(p).normalize();
      const w = b / Math.max(0.46, 1 + a.dot(c));
      return new Vector2(p.x - (a.y + c.y) * w, p.y + (a.x + c.x) * w);
    });
    let face = (arr, h, rev) => {
      const base = this.p.length / 3;
      for (const p of arr) this.vertex(p.x, p.y, h, m, p.x, p.y);
      for (const [a, b2, c] of ShapeUtils.triangulateShape(arr, [])) this.idx.push(base + a, base + (rev ? c : b2), base + (rev ? b2 : c));
    };
    const lo = z - depth * 0.5, hi = z + depth * 0.5;
    const strip = (A, h, B, k, col) => {
      for (let i = 0; i < n; i++) {
        let u = (i + 1) % n;
        const ids = [[A[i], h], [A[u], h], [B[u], k], [B[i], k]].map(([p, q]) => this.vertex(p.x, p.y, q, col, p.x + q * 0.3, p.y + q * 0.67));
        this.quad(...ids);
      }
    };
    face(inner, lo, true);
    if (b) strip(inner, lo, loop, lo + b, edge);
    strip(loop, lo + b, loop, hi - b, m);
    if (b) strip(loop, hi - b, inner, hi, edge);
    face(inner, hi, false);
    return this;
  }
  box(x, y, z, w, h, d, m, b = 4e-3, edge) {
    let l = x - w / 2, r = x + w / 2, u = y + h / 2, v = y - h / 2;
    return this.plate([[l, u], [l, v], [r, v], [r, u]], z, d, m, b, edge);
  }
  // Inlaid strip with a chamfer at each bend.
  trace(path, z, w, m = 5, d = 3e-3) {
    for (let i = 1; i < path.length; i++) {
      let [x, y] = path[i - 1], [a, b] = path[i], l = Math.hypot(x - a, y - b);
      if (l < 1e-6) continue;
      let nx = (y - b) / l * w * 0.5, ny = (a - x) / l * w * 0.5;
      this.plate([[x - nx, y - ny], [a - nx, b - ny], [a + nx, b + ny], [x + nx, y + ny]], z, d, m, 0);
    }
    return this;
  }
  finish() {
    const geo = new BufferGeometry();
    for (const [a, b, n] of [["position", this.p, 3], ["color", this.c, 3], ["forge", this.f, 3], ["uv", this.uv, 2]]) geo.setAttribute(a, new Float32BufferAttribute(b, n));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
};
export function factory(scene, metal) {
  const jobs2 = [], placed = new Matrix4();
  function group(parent, x = 0, y = 0, z = 0, angle = 0) {
    const g = new Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    return g;
  }
  function press(die, parents) {
    const geo = die.finish(), list = Array.isArray(parents) ? parents : [parents];
    const mesh = new InstancedMesh(geo, metal, list.length);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(mesh);
    jobs2.push({ list, mesh });
    return mesh;
  }
  function sync() {
    for (const { list, mesh } of jobs2) {
      let n = 0;
      for (const node of list) {
        if (!node.visible) continue;
        let p = node;
        while (p && !p.userData.transport) p = p.parent;
        const transport = p?.userData.transport;
        if (transport?.hidden) continue;
        if (transport?.active) mesh.setMatrixAt(n++, placed.multiplyMatrices(transport.matrix, node.matrixWorld));
        else mesh.setMatrixAt(n++, node.matrixWorld);
      }
      mesh.count = n;
      mesh.visible = n > 0;
      if (n > 0) mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, press, sync };
}
