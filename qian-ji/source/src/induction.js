import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, RingGeometry, ShaderMaterial } from 'three';
import { V, ease } from './metal.js';
import { marks } from './arsenal.js';

export function energy(scene, rig) {
  const uniforms = { age: { value: 0 }, strength: { value: 0 }, polarity: { value: 0 }, phase: { value: 0 } };
  function layer(parent, geo2, vertexShader, fragmentShader) {
    const mat = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: AdditiveBlending
    });
    mat.forceSinglePass = true;
    const m = new Mesh(geo2, mat);
    m.layers.set(1);
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 3;
    parent.add(m);
    return m;
  }
  const disc = layer(
    rig.root,
    new RingGeometry(0.018, 19, 256, 106).rotateX(-Math.PI * 0.5),
    `varying vec2 plane;
 void main(){
 plane=position.xz;
 float r=length(plane),a=atan(plane.x,plane.y);
 float edge=smoothstep(2.95,3.67,r);
 float h=2.068-.334*min(3.244,r)-.083*max(0.,r-3.244);
 h+=.043*cos(a*12.)*smoothstep(.59,2.82,r)*(1.-edge);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(plane.x,h,plane.y,1.);
 }`,
    `varying vec2 plane;
 uniform float age;
 void main(){
 float r=length(plane),a=atan(plane.x,plane.y);
 float travel=max(0.,age+.308);
 float launch=max(0.,age-.283);
 float front=.16+travel*4.25+launch*launch*3.;
 float outside=smoothstep(2.92,3.83,r);
 float grain=.56+.26*sin(5.*a+age*2.)+.18*cos(17.*a-age);
 float crest=r-front+.009*cos(12.*a)*(.82-.81*outside);
 float w=.017+.004*max(0.,r-3.);
 float band=length(vec2(w,.5*fwidth(crest)));
 float line=exp(-crest*crest/(band*band))*w/band;
 float after=exp(-abs(crest)*mix(9.,5.,outside))*(.69+.31*grain);
 float spoke=pow(max(0.,cos(a*12.)),50.)*(1.-outside)*exp(-abs(crest+.24)*4.);
 float falloff=smoothstep(-.31,-.015,age)*(1.-smoothstep(.68,1.79,age));
 float power=falloff*(1.-.62*smoothstep(3.25,10.5,r));
 vec3 rgb=vec3(.245,.68,.91)*line*(.54+.56*grain)+vec3(.067,.366,.54)*after*.285;
 rgb+=vec3(.27,.73,.83)*spoke*.39;
 gl_FragColor=vec4(power*rgb,1.);
 }`
  );
  const paths = rig.conductors, geo = new BufferGeometry(), attr = [], tri = [];
  const add = (n, b = 0) => {
    const base = attr.length / 3;
    for (let k = 0; k < n; k++) {
      for (const side of [-1, 1]) attr.push(k / (n - 1), side, b);
      const t = base + k * 2;
      if (k) tri.push(t - 2, t - 1, t, t, t - 1, t + 1);
    }
  };
  for (let j = 0; j < paths.splines.length; j++) add(8);
  const data = new BufferAttribute(new Float32Array(attr.length), 3);
  geo.setAttribute("position", data);
  geo.setAttribute("shape", new Float32BufferAttribute(attr, 3));
  geo.setAttribute("transverse", new Float32BufferAttribute(new Float32Array(attr.length), 3));
  geo.setIndex(tri);
  const rail = layer(scene, geo, `
 attribute vec3 shape,transverse;
 varying vec2 coord;
 varying float gain;
 uniform float phase;
 void main(){
   coord=shape.xy;
   gain=shape.z;
   vec3 p=position+transverse*shape.y*(.103+.086*exp(-abs(shape.x-phase)*3.6));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`, `
 uniform float strength,polarity,phase;
 varying vec2 coord;
 varying float gain;
 void main(){
   float x=coord.x;
   float d=abs(coord.y);
   float pulse=exp(-abs(x-phase)*5.6);
   float heat=.24+.81*pulse;
   vec3 tint=mix(vec3(.062,.827,1.363),vec3(1.46,.543,.087),polarity);
   vec3 flux=tint*(.365*exp(-4.87*d)+1.8*exp(-d*31.));
   flux+=vec3(.86,1.,1.)*pulse*exp(-d*46.)*.86;
   gl_FragColor=vec4(flux*gain*strength*heat*smoothstep(0.,.106,x)*(1.-smoothstep(.91,1.,x)),1.);
 }`);
  const beam = geo.getAttribute("transverse"), weight = geo.getAttribute("shape");
  const p = V(), q = V(), dir = V(), eye = V(), v = V();
  const ring = layer(
    paths.jewel,
    new RingGeometry(0.01, 2.17, 128, 14),
    `varying vec2 plane;
 void main(){plane=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `varying vec2 plane;
 uniform float age,strength;
 void main(){
   float r=length(plane),a=atan(plane.y,plane.x);
   float wave=.14+1.71*smoothstep(-.52,1.57,age);
   float ray=.5+.5*sin(a*12.+3.*r-age*2.5);
   float d=abs(r-wave+.04*ray);
   vec3 color=vec3(.12,.88,1.33)*(.43*exp(-d*46.)+exp(-2.74*r)*.56);
   color+=vec3(1.14,.54,.156)*exp(-abs(r-1.101)*29.)*(.7*pow(ray,8.)+.24);
   gl_FragColor=vec4(color*strength,1.);
 }`
  );
  return (t, a, camera) => {
    let i = 0;
    while (i < 11 && t > marks[i] + 1.824) i++;
    const dt = t - marks[i], warm = [2, 3, 6, 7, 9, 10].includes(i);
    const fade2 = ease(dt, -0.831, 0.057) * (1 - ease(dt, 0.388, 1.738));
    uniforms.age.value = dt;
    uniforms.polarity.value = +warm;
    uniforms.strength.value = fade2;
    uniforms.phase.value = 1.19 * ease(dt, -0.422, 0.979);
    disc.visible = i === 0 && dt >= -0.318 && dt <= 1.83;
    ring.visible = i === 1 && fade2 > 1e-3;
    rail.visible = fade2 > 9e-3 && [2, 4, 5, 6, 8, 9].includes(i);
    a.field = fade2;
    a.front = uniforms.phase.value;
    a.gold = +warm;
    if (!rail.visible) return;
    let cursor = 0;
    for (const { side, branch, joints } of paths.splines) {
      if (i === 2 && !side || i !== 2 && i < 8 && side || i !== 9 && branch !== 0) continue;
      for (let k = 0; k <= 7; k++) {
        const j = joints[Math.min(6, k)], m = j.matrixWorld;
        p.set(0, k === 7 ? 0.715 : 0, 0).applyMatrix4(m);
        if (k < 6) q.setFromMatrixPosition(joints[k + 1].matrixWorld);
        else q.set(0, 1, 0).applyMatrix4(m);
        dir.subVectors(q, p).normalize();
        eye.subVectors(camera.position, p).normalize();
        v.crossVectors(dir, eye).normalize();
        p.addScaledVector(eye, i === 9 ? 0.075 : 0.113);
        for (let l = 0; l < 2; l++) {
          data.setXYZ(cursor, p.x, p.y, p.z);
          beam.setXYZ(cursor, v.x, v.y, v.z);
          weight.setZ(cursor, i === 9 ? 0.743 : 1.12);
          cursor++;
        }
      }
    }
    geo.setDrawRange(0, cursor / 16 * 42);
    data.needsUpdate = beam.needsUpdate = weight.needsUpdate = true;
  };
}
