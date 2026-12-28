import { CONTACT, DROP, LAKE_Z } from './cues.js';
import { makeBreaker } from './breaker.js';
import { AdditiveBlending, DoubleSide, FrontSide, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3, Vector4 } from 'three';

const shared = (
  /* glsl */
  `
uniform float sec,airSpeed;
uniform mat4 rig;
uniform vec3 barrel,breech,latch,shotPoint,shotAxis;
attribute vec4 seed0;
attribute vec4 seed1;
const vec3 Y=vec3(0.,1.,0.);
const float TAU=6.283185307;
float sat(float a){return clamp(a,0.,1.);}
float gate(float a,float b,float c,float d,float t){
return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));
}
vec3 wheel(float a){return vec3(cos(a),0.,sin(a));}
vec3 normalPlane(float a,vec3 axis){
vec3 x=normalize(cross(abs(axis.y)<.89?Y:vec3(1.,0.,0.),axis));
return cos(a)*x+sin(a)*cross(axis,x);
}
vec3 wind(vec3 p,float t){
vec3 a=vec3(.77,.53,.37),b=vec3(-.41,.78,.52),c=vec3(.56,-.49,.91);
vec3 k=cos(vec3(dot(p,a),dot(p,b),dot(p,c))+t*vec3(.6,-.72,.97));
return vec3(c.y*k.z-b.z*k.y,a.z*k.x-c.x*k.z,b.x*k.y-a.y*k.x);
}
`
);
const dropVertex = shared + /* glsl */
`
uniform vec4 crossings[64]; // x, crossing time, z, displacement
varying vec2 uvLocal;
varying vec3 radiance;
varying float lengthRatio,water;
vec3 fly(vec3 o,vec3 vel,float t,float drag){
return o+vel*((1.-exp(-drag*t))/drag)-4.9*t*t*Y;
}
void main(){
gl_Position=vec4(2.,2.,2.,1.);
int id=gl_InstanceID;
vec4 a=seed0,b=seed1;
float angle=a.y*TAU;
vec3 O=rig[3].xyz;
mat3 basis=mat3(rig);
float width=.005;
float power=0.;
vec3 hue=vec3(.58,.68,.74);
vec3 p,prev;
water=0.;
if(id<1440){
  // A small fixed field of suspended dust at water and cloud level.
  float h=a.w<.35?.08+7.4*a.z:(a.w<.72?28.9+10.*a.z:5.4+23.6*a.z);
  if(abs(cameraPosition.y-h)>12.)return;
  vec3 start=wheel(angle)*(.9+10.2*pow(a.x,1.25))+Y*h;
  p=start+.26*wind(start*.62,sec*.28);
  prev=p+Y*airSpeed*(.005+.007*b.y);
  width=.0042+.0071*b.x*b.x;
  float d=length(p-cameraPosition);
  float twinkle=.35+.65*pow(.5+.5*sin(.86*sec+TAU*b.z),3.);
  power=(.036+.22*b.w*b.w)*twinkle*gate(.5,2.2,9.,17.,d);
  power*=1.-.92*gate(12.92,13.06,13.80,13.93,sec);
  power*=1.-smoothstep(64.3,65.4,sec);
}else if(id<1680){
  // Short incandescent contacts rather than persistent glowing orbits.
  int i=id-1440;
  float birth=0.;
  bool atLock=i>=84&&i<121;
  bool arc=i>=121&&i<162;
  if(i<84) birth=10.318+floor(a.x*17.)*.135+.036*b.y;
  else if(atLock) birth=13.82+.039*a.x;
  else if(arc) birth=17.63+floor(a.x*10.)*.195+.041*b.y;
  else if(i<194) birth=53.46+.19*a.x;
  else birth=56.71+.41*a.x;
  float age=sec-birth;
  float life=.083+.18*a.z+(atLock?.137:0.);
  if(age<0.||age>life)return;
  vec3 local=wheel(angle)*(.21+.087*b.x)+Y*((b.z-.5)*2.78);
  if(arc)local=wheel(angle)*(.34+.81*sat((birth-17.6)*.53))+Y*1.23;
  vec3 origin=atLock?latch:O+basis*local;
  vec3 vel=basis*(wheel(angle)+Y*(a.w-.40)*1.13)*(.86+2.9*b.w)*(atLock?2.18:1.);
  p=fly(origin,vel,age,2.74);
  prev=fly(origin,vel,max(0.,age-.008-.005*b.y),2.74);
  hue=mix(vec3(1.,.77,.48),vec3(.63,.21,.057),age/life);
  width=(.0051+.0048*b.x)*(1.-.42*age/life);
  power=(.76+1.08*b.y)*(1.-smoothstep(.13,1.,age/life));
}else if(id<1780){
  // The opening drop and the umbrella's final entry.
  bool first=id<1706;
  float age=sec-(first?${DROP.toFixed(4)}:${CONTACT.toFixed(4)})-.032*a.x;
  if(age<0.||age>.57)return;
  vec3 origin=vec3(0.,.008,${LAKE_Z.toFixed(4)})+wheel(angle)*(first?.024:.034);
  vec3 velocity=(wheel(angle)*(.56+1.23*b.y)+Y*(.43+1.91*a.z))*(first?.47:.563);
  p=fly(origin,velocity,age,.43);
  prev=fly(origin,velocity,max(0.,age-.011),.43);
  width=(first?.007:.0091)*(.46+.77*b.x);
  power=(.23+.61*b.w)*smoothstep(.002,.02,p.y);
  water=1.;
}else if(id<2070){
  // Only the final discharge throws a hot shower. The flash and direct
  // beam are separate, leaving a hollow corridor about the line of fire.
  float age=sec-59.76-.066*a.x*a.x;
  float life=.17+.43*b.x;
  if(age<0.||age>life)return;
  vec3 side=normalPlane(angle,shotAxis);
  vec3 origin=shotPoint+side*(.10+.14*b.w);
  float front=.08+2.9*pow(a.z,2.);
  vec3 direction=normalize(side*(.56+1.15*b.z)+shotAxis*front);
  vec3 velocity=direction*(4.5+19.3*a.w)*(1.+.16*cos(7.*angle+.7));
  p=fly(origin,velocity,age,2.38);
  prev=fly(origin,velocity,max(0.,age-.004-.012*b.y),2.38);
  float heat=1.-age/life;
  hue=mix(vec3(.78,.26,.057),vec3(1.,.84,.59),heat*heat);
  width=(.005+.013*pow(b.z,1.7))*(.38+.62*heat);
  power=(1.15+3.1*a.w)*pow(heat,1.34);
}else{
  // Each physical crossing has a low ballistic crown and a second, delayed
  // population of droplets shed from the rising edges of the armour.
  int n=id-2070;
  vec4 e=crossings[n/24];
  if(e.w<=0.)return;
  bool shed=(n%24)>=17;
  float weight=e.w;
  if(a.w>.12+.88*weight)return;
  float delay=shed?.084+.19*b.x:.048*b.x;
  float age=sec-e.y-delay;
  if(age<0.||age>.81)return;
  float ringRadius=(.022+.14*weight)*(.45+.74*a.x);
  vec3 source=vec3(e.x,.007,e.z)+wheel(angle)*ringRadius;
  source.y+=shed?delay*(.21+.671*weight):0.;
  float lift=shed?.056+.39*a.z:(.41+1.411*a.z)*(.51+.49*weight);
  float spread=(.25+1.02*b.y)*(.47+.72*weight)*(shed?.38:1.);
  vec3 vel=wheel(angle)*spread+Y*lift;
  p=fly(source,vel,age,.53);
  prev=fly(source,vel,max(0.,age-.012),.53);
  width=(.005+.01*b.z)*(.68+.44*weight);
  power=(.21+.59*b.w)*smoothstep(.0,.021,p.y);
  water=1.;
}
if(p.y<.002||power<.002)return;
vec3 view=(viewMatrix*vec4(p,1.)).xyz;
if(view.z>-.18)return;
vec3 back=(viewMatrix*vec4(prev,1.)).xyz;
vec2 span=view.xy-back.xy*min(2.,view.z/min(-.1,back.z));
float len=length(span);
vec2 along=len<.00001?vec2(1.,0.):span/len;
float radius=max(width,-view.z*.00103);
float streak=min(len,radius*(water>.5?2.8:21.));
uvLocal=uv*2.-1.;
lengthRatio=streak/radius;
radiance=hue*power*min(1.,width/radius)*smoothstep(.18,.93,-view.z);
view.xy+=along*(uvLocal.x*radius-(1.-uv.x)*streak)+vec2(-along.y,along.x)*radius*uvLocal.y;
gl_Position=projectionMatrix*vec4(view,1.);
}
`;
const dropFragment = (
  /* glsl */
  `
varying vec2 uvLocal;
varying vec3 radiance;
varying float lengthRatio,water;
void main(){
float x=uvLocal.x*(1.+.5*lengthRatio);
float d=max(abs(x)-.5*lengthRatio,0.);
float r2=d*d+uvLocal.y*uvLocal.y;
float mask=1.-smoothstep(.58,1.,r2);
float shape=(exp(-r2*11.)+.057*exp(-r2*2.))*mix(1.,.54+.44*uvLocal.x,smoothstep(.4,5.,lengthRatio));
if(water>.5){
  vec2 glint=uvLocal-vec2(.38,.33);
  shape=.10+.18*smoothstep(.28,.84,r2)+1.4*exp(-dot(glint,glint)*15.);
}
gl_FragColor=vec4(radiance*shape*mask,1.);
}
`
);
const cloudNoise = (
  /* glsl */
  `
float randomCloud(vec2 x){
vec3 h=fract(x.xyx*vec3(.1021,.1039,.0967));
h+=dot(h,h.yzx+33.33);
return fract((h.x+h.y)*h.z);
}
float noiseCloud(vec2 p){
vec2 i=floor(p),f=fract(p);
f=f*f*(3.-2.*f);
return mix(mix(randomCloud(i),randomCloud(i+vec2(1.,0.)),f.x),
           mix(randomCloud(i+vec2(0.,1.)),randomCloud(i+vec2(1.,1.)),f.x),f.y);
}
float fbmCloud(vec2 p){
mat2 m=mat2(1.66,-1.26,1.26,1.66);
float a=.54*noiseCloud(p);
p=m*p+3.31;a+=.27*noiseCloud(p);
p=m*p+1.57;a+=.13*noiseCloud(p);
return a+.06*noiseCloud(m*p);
}
`
);
const fogVertex = shared + /* glsl */
`
varying vec2 uvFog;
varying vec4 air;
varying vec3 tint;
void main(){
gl_Position=vec4(2.,2.,2.,1.);
int i=gl_InstanceID;
vec4 a=seed0,b=seed1;
float angle=a.y*TAU;
vec3 p;
float alpha,rot;
vec2 axes;
float phase=0.;
if(i<158){
  float altitude=5.6+34.1*a.x;
  if(abs(cameraPosition.y-altitude)>17.)return;
  float activity=gate(15.04,15.427,60.24,61.78,sec)*smoothstep(3.7,7.,rig[3].y);
  if(activity<.002)return;
  float rise=gate(15.04,15.407,16.29,16.94,sec);
  vec3 center=wheel(angle)*(2.08+9.52*a.z)+Y*altitude;
  p=center+wind(center*.56,sec*.35)*.61;
  p.x+=2.23*sin(sec*.144+TAU*b.x);
  p.y-=rise*(.34+2.8*b.w)*sin(sec*1.51+TAU*a.w);
  float brush=step(.67,b.y);
  alpha=activity*(.049+.121*a.w+.13*rise)*(1.-.44*brush);
  rot=(a.w-.5)*.54+brush*(1.31+.2*sin(sec))*.86*rise;
  axes=vec2(1.6+4.3*a.z,.59+1.2*b.w);
  axes.y*=mix(1.,.25,brush);
  axes.x+=.057*abs(airSpeed);
  tint=mix(vec3(.018,.025,.031),vec3(.174,.196,.211),.15+.75*a.w);
  phase=sec*.091;
}else if(i<191){
  float age=sec-19.535-.072*a.x;
  if(age<0.||age>1.13)return;
  vec3 e=wheel(angle);
  mat3 orient=mat3(rig);
  p=rig[3].xyz+orient*(e*(2.68+age*(1.3+1.3*b.z))+Y*(.61+.22*b.w-.1*age));
  alpha=.21*gate(0.,.11,.21,1.13,age)*(.34+.66*b.w);
  axes=vec2(.45+.72*age,.15+.38*age);
  rot=angle;phase=age*.52;
  tint=vec3(.155,.20,.228);
}else{
  float age=sec-59.76-.035*a.x;
  if(age<0.||age>1.04)return;
  bool front=i<243;
  vec3 side=normalPlane(angle,shotAxis);
  float impulse=1.-exp(-age*(front?5.57:3.12));
  float r=.21+impulse*(front?1.64+2.27*a.z:.36+1.41*a.z);
  float travel=impulse*(front?1.87+2.6*a.w:.42+2.94*a.w)-age*age*.59;
  p=shotPoint+side*r+shotAxis*travel;
  p+=wind(p*2.03,age*3.)*age*.47+Y*.62*age*age;
  float size=(.20+.84*impulse+age*.55)*(.63+.74*b.w);
  axes=vec2(size,size*(.51+.46*b.y));
  alpha=gate(0.,.03,front?.12:.23,front?.65:1.04,age)*(front?.37:.31)*(.44+.56*b.x);
  rot=angle+age*(b.w-.5)*4.8;
  tint=mix(vec3(.04,.055,.068),vec3(.295,.326,.35),a.w);
  tint+=vec3(1.45,.94,.49)*exp(-age*11.6)*(.37+.71*b.z);
  phase=age*1.45;
}
vec3 view=(viewMatrix*vec4(p,1.)).xyz;
if(view.z>-.5)return;
float visibility=smoothstep(.51,2.5,-view.z)*(1.-smoothstep(15.,22.,-view.z));
air=vec4(b.x,b.z,alpha*visibility,phase);
uvFog=uv*2.-1.;
float c=cos(rot),s=sin(rot);
view.xy+=mat2(c,s,-s,c)*(uvFog*axes);
gl_Position=projectionMatrix*vec4(view,1.);
}
`;
const fogFragment = cloudNoise + /* glsl */
`
varying vec2 uvFog;
varying vec4 air;
varying vec3 tint;
void main(){
float m=1.-dot(uvFog,uvFog);
if(m<=0.)discard;
vec2 p=uvFog*vec2(2.56,1.92)+air.xy*23.;
float n=fbmCloud(p+vec2(air.w,-.13*air.w));
float v=smoothstep(.23,.74,n);
gl_FragColor=vec4(tint*(.72+.55*n),air.z*m*m*v);
}
`;
const shockVertex = shared + /* glsl */
`
varying vec3 patchCoord;
varying vec3 eye;
varying vec3 surfaceN;
varying vec3 phase;
void main(){
gl_Position=vec4(2.,2.,2.,1.);
float band=float(gl_InstanceID);
float age=sec-59.76-.056*band;
if(age<0.||age>.71)return;
float a=uv.x*TAU,b=uv.y*TAU;
vec3 radial=normalPlane(a,shotAxis);
float q=1.-exp(-age*3.43);
float r=.17+q*(6.36-2.32*band);
float grain=.57*sin(7.*a+.33)+.26*cos(14.*a+age*4.)+.17*sin(23.*a-.48);
float thickness=(.039+.283*q)*(.76+.33*grain);
float travel=q*(5.37-2.59*band);
vec3 center=shotPoint+shotAxis*(travel+grain*q*.29)+radial*(r+grain*q*.17);
vec3 pos=center+thickness*(radial*cos(b)+shotAxis*sin(b)*1.22);
eye=cameraPosition-pos;
surfaceN=radial*cos(b)+shotAxis*sin(b)/1.22;
patchCoord=vec3(cos(a),sin(a),cos(b)+.52*sin(b));
phase=vec3(age,band,grain);
gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`;
const shockFragment = cloudNoise + /* glsl */
`
varying vec3 patchCoord;
varying vec3 eye;
varying vec3 surfaceN;
varying vec3 phase;
void main(){
float age=phase.x;
float edge=1.-abs(dot(normalize(surfaceN),normalize(eye)));
vec2 c=patchCoord.xy*(7.56+1.55*patchCoord.z)+phase.y*4.+vec2(age*1.81,age*1.37);
float noise=fbmCloud(c);
float fine=fbmCloud(c*3.67+phase.z*1.18-age*2.5);
float holes=smoothstep(.372,.688,noise+phase.z*.21-age*.36+(fine-.5)*.57);
float fade=smoothstep(.0,.016,age)*(1.-smoothstep(.069,.482,age));
float opacity=(.14+.29*edge)*holes*fade*(1.-.32*phase.y)*smoothstep(.48,1.63,length(eye));
vec3 vapor=vec3(.32,.381,.423)*(.50+noise+.53*edge);
vapor+=vec3(1.18,.88,.53)*exp(-age*10.);
gl_FragColor=vec4(vapor,opacity);
}
`;
export function createParticles(scene) {
  const breaker = makeBreaker(scene);
  const crossings = Array.from({ length: 64 }, () => new Vector4(0, -100, 0, 0));
  let stamp = -1, previousHeight = 0;
  const V2 = () => ({ value: new Vector3() });
  const uniforms = {
    sec: { value: 0 },
    airSpeed: { value: 0 },
    rig: { value: new Matrix4() },
    barrel: V2(),
    breech: V2(),
    latch: V2(),
    shotPoint: V2(),
    shotAxis: V2(),
    crossings: { value: crossings }
  };
  const oldTip = new Vector3(), oldTail = new Vector3(), oldLatch = new Vector3();
  let seed = 198372;
  const random3 = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  function batch(name, n, geometry, vertexShader, fragmentShader, order) {
    for (const key of ["seed0", "seed1"]) {
      geometry.setAttribute(key, new InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, random3), 4));
    }
    const material = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: order === 5 ? DoubleSide : FrontSide,
      blending: order === 7 ? AdditiveBlending : NormalBlending
    });
    material.forceSinglePass = true;
    const mesh = new InstancedMesh(geometry, material, n);
    mesh.name = name;
    mesh.layers.set(1);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  }
  const spray = batch("千机 · 水滴与咬合火星", 2070 + 64 * 24, new PlaneGeometry(2, 2), dropVertex, dropFragment, 7);
  const fog = batch("千机 · 穿云与烟气", 286, new PlaneGeometry(2, 2), fogVertex, fogFragment, 3);
  const collar = batch("千机 · 枪口压缩波", 2, new PlaneGeometry(2, 2, 144, 16), shockVertex, shockFragment, 5);
  function updateCrossings(t, drops) {
    let end = 0;
    for (let i = 0; i < 64; i++) {
      const v = crossings[i];
      if (t < stamp || t - v.y > 1.12 || t < v.y) v.w = 0;
      if (v.w > 0) end = i + 1;
    }
    if (drops) for (const e of drops) {
      if (!e || !e.point || !Number.isFinite(e.time) || e.time > t || t - e.time > 1.12 || !(e.weight > 0)) continue;
      let available = -1, exists = false;
      for (let i = 0; i < 64; i++) {
        const v = crossings[i];
        if (v.w <= 0) {
          if (available === -1) available = i;
          continue;
        }
        if (Math.abs(v.y - e.time) < 1e-4 && Math.abs(v.x - e.point.x) + Math.abs(v.z - e.point.z) < 2e-4) {
          exists = true;
          break;
        }
      }
      if (!exists && available >= 0) {
        crossings[available].set(e.point.x, e.time, e.point.z, Math.min(1, e.weight));
        end = Math.max(end, available + 1);
      }
    }
    return end;
  }
  return {
    update(t, camera, root, muzzle, tail, lock, drops) {
      breaker(t);
      uniforms.sec.value = t;
      uniforms.rig.value.copy(root.matrixWorld);
      uniforms.barrel.value.copy(muzzle);
      uniforms.breech.value.copy(tail);
      const dt = t - stamp, reset = stamp < 0 || dt < 0 || dt > 0.2;
      if (dt !== 0) uniforms.airSpeed.value = reset || !(t > 15.04 && t < 16.57) ? 0 : MathUtils.clamp((camera.position.y - previousHeight) / dt, -34, 47);
      previousHeight = camera.position.y;
      if (reset || t < 13.82) uniforms.latch.value.copy(lock);
      else if (stamp < 13.82) uniforms.latch.value.lerpVectors(oldLatch, lock, (13.82 - stamp) / dt);
      if (reset || t < 59.76) {
        uniforms.shotPoint.value.copy(muzzle);
        uniforms.shotAxis.value.subVectors(muzzle, tail).normalize();
      } else if (stamp < 59.76) {
        const f = (59.76 - stamp) / dt;
        uniforms.shotPoint.value.lerpVectors(oldTip, muzzle, f);
        uniforms.shotAxis.value.lerpVectors(oldTail, tail, f).sub(uniforms.shotPoint.value).normalize().negate();
      }
      if (uniforms.shotAxis.value.lengthSq() < 0.01) uniforms.shotAxis.value.set(0, 1, 0);
      oldTip.copy(muzzle);
      oldTail.copy(tail);
      oldLatch.copy(lock);
      const n = updateCrossings(t, drops);
      spray.count = n ? 2070 + 24 * n : t >= 59.76 && t <= 60.46 ? 2070 : 1780;
      spray.visible = t < CONTACT + 0.63;
      collar.visible = t >= 59.76 && t <= 60.53;
      fog.visible = t > 15.04 && t < 61.79 && root.matrixWorld.elements[13] > 3.68;
      fog.count = t >= 59.76 && t < 60.85 ? 286 : t > 19.53 && t < 20.75 ? 191 : 158;
      stamp = t;
    }
  };
}
