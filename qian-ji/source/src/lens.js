import { CONTACT } from './cues.js';
import { ACESFilmicToneMapping, DepthTexture, HalfFloatType, Matrix4, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { V, ease } from './metal.js';

const finalFS = `
uniform sampler2D tDiffuse, zBuffer,lightMap,bloomMap;
varying vec2 p;
uniform mat4 reproj,objectMotion,invVP;
uniform vec2 point,sun,texel;
uniform float quality,seconds,activity,shutter,wave,heat,iris,focus,flash,gate,vignette;
uniform vec3 tint;
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float viewDepth(float z){return 5.6/(160.-z*159.965);}
vec3 look(vec2 q){return texture2D(tDiffuse,clamp(q,vec2(.0002),vec2(.9998))).rgb;}
void main(){
 vec2 uv=p;
 vec2 q=(uv-point)*vec2(16./9.,1.);
 float radius=length(q);
 vec2 n=q/max(radius,.0005);
 float shock=wave>0.?exp(-abs(radius-wave)*41.)*(1.-smoothstep(.36,1.4,wave)):0.;
 float phase=(radius-wave)*87.;

 float refraction=shock*sin(phase)*.008;
 float air=heat*exp(-radius*4.6);
 vec2 st=uv-n*vec2(.5625,1.)*refraction+air*.0034*vec2(sin(q.y*71.+seconds*28.+sin(q.x*40.)),cos(q.x*60.-seconds*22.+q.y*16.));
 float depth=texture2D(zBuffer,st).x;
 float d=viewDepth(depth);
 float coc=clamp(abs(d-focus)/max(d,.28)*iris-.31,0.,8.);
 coc*=1.-.83*smoothstep(63.31,64.,seconds)*(1.-smoothstep(.22,.35,uv.y));
 vec4 clip=vec4(st*2.-1.,depth*2.-1.,1.);
 vec4 world=invVP*clip;
 float plane=smoothstep(.006,.053,abs(world.y)/max(.0001,world.w));
 if(seconds>60.64)plane=smoothstep(.087,.294,abs(world.y)/max(.0001,world.w));
 vec4 prior=reproj*clip, prevObject=objectMotion*clip;
 float onMetal=1.-smoothstep(1.5,3.6,abs(d-focus));
 prior=mix(prior,prevObject,onMetal);
 vec2 trail=(prior.xy/max(.0001,prior.w)-clip.xy)*.5*shutter;
 float stretch=length(trail);
 trail*=min(1.,.018/(stretch+.0000001));
 vec3 col=look(st);
 float seed=noise(gl_FragCoord.xy);
 if(depth>.9999&&iris<1.82){
 // Volumes have no internal depth discontinuities. Use a short shutter
 // for the moving sky, avoiding depth gathers on an empty background.
 if(stretch>.0019)col=.5*col+.25*(look(st+trail*.57)+look(st-trail*.29));
 }else if(coc>.28||stretch>(seconds>62.5?.0022:.0006)){
 vec2 axis=vec2(cos(seed*6.283),sin(seed*6.283));
 float sum=1.;
 float taps=seconds>62.5?4.:quality>.9?9.:quality>.7?6.:4.;
 for(int i=0;i<9;i++){
   if(float(i)>=taps)break;
   float k=(float(i)+.5)/taps;
   vec2 tap=st+texel*coc*sqrt(k)*axis+trail*(k-.33);
   float zv=viewDepth(texture2D(zBuffer,tap).x);
   float w=.15+.85*smoothstep(d*.74,d*.98,zv);
   col+=look(tap)*w;sum+=w;
   axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
 }
 col/=sum;
 }
 col+=texture2D(bloomMap,st).rgb;
 if(activity>.002){
vec2 shift=(st-.5)*.004*activity;
col.rb=mix(col.rb,vec2(look(st+shift).r,look(st-shift).b),.68);
 }
 // Edge contact between the engraved layers. Compare eye-space depths to reject the sky.
 if(quality>.7&&plane>.001&&d<23.0&&(seconds>4.35||abs(d-focus)<.8)){
 vec2 off=vec2(cos(seed*6.283),sin(seed*6.283));
 float occ=0.;
 for(int j=0;j<5;j++){
   float len=2.2+float(j)*1.87;
   float edge=viewDepth(texture2D(zBuffer,st+off*texel*len).r);
   float dz=(d-edge)/max(.3,d);
   occ+=smoothstep(.002,.013,dz)*(1.-smoothstep(.055,.17,dz));
   off=mat2(-.737369,.67549,-.67549,-.737369)*off;
 }
 col*=1.-occ*.101*plane*(1.-smoothstep(18.,23.,d));
 }
 // Occluded shafts traced towards the burst and the gap in the cloud cover.
 vec2 src=mix(sun,point,min(1.,flash*.85+heat*.6));
 vec3 rays=vec3(0.);float samples=(flash+heat>.02)?(quality>.9?8.:5.):3.;vec2 delta=(src-uv)*(.603/samples);
 vec2 ray=uv+delta*seed;
 float decay=1.;
 for(int j=0;j<9;j++){
if(float(j)>=samples)break;
float z=texture2D(zBuffer,ray).r;
vec3 c=texture2D(lightMap,ray).rgb;
rays+=decay*(clamp(c,0.,1.)+.054*vec3(.49,.76,.96)*smoothstep(.9991,.9999,z));
ray+=delta;decay*=1.-1.206/samples;
 }
 col+=rays*(9./samples)*(.016+.084*flash+.04*heat);
 // Cylindrical lens ghosts and horizontal streaks from isolated HDR highlights.
 vec3 streak=vec3(0.);
 for(int j=0;j<3;j++){
 float x=(float(j)+seed)*.036;
 streak+=(texture2D(lightMap,st+vec2(x,0.)).rgb+texture2D(lightMap,st-vec2(x,0.)).rgb)*(1.-7.*x);
 }
 col+=min(streak*1.56,vec3(4.))*vec3(.017,.022,.031);
 float flare=flash+.272*heat;
 col+=tint*(flare*(exp(-radius*12.)*.68+exp(-abs(q.y)*260.-abs(q.x)*3.6)*1.18)+shock*(.057+.057*sin(phase)));
 vec2 xy=uv*2.-1.;
 float frame=dot(xy,xy*vec2(.58,.81));
 col*=1.-min(.96,smoothstep(.05,1.65,frame)*vignette);
 col=mix(col,vec3(dot(col,vec3(.214,.71,.076))),.122-.089*smoothstep(60.,61.8,seconds));
 // Warm mist behind the closing calligraphy on the sunlit shore.
 float mist=smoothstep(${CONTACT.toFixed(4)},${(CONTACT + 0.776).toFixed(4)},seconds)*exp(-dot((uv-vec2(.291,.522))*vec2(4.86,4.04),(uv-vec2(.291,.522))*vec2(4.86,4.04)));
 col=mix(col,vec3(.78,.78,.72),.234*mist);
 col=clamp(col,0.,60.);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 float s=noise(gl_FragCoord.yx+floor(seconds*23.)*31.);
 gl_FragColor.rgb=(gl_FragColor.rgb+(s+seed-1.)*.016)*gate;
}
`;
export function makeLens(renderer, scene, camera) {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const rt = new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: true });
  const composer = new EffectComposer(renderer, rt);
  composer.readBuffer.depthTexture = new DepthTexture(8, 8, UnsignedIntType);
  const bloom = new UnrealBloomPass(new Vector2(8, 8), 0.32, 0.43, 1.22);
  const bloomResize = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => bloomResize(w * 0.478, h * 0.478);
  const drawQuad = bloom.fsQuad.render.bind(bloom.fsQuad);
  bloom.fsQuad.render = (r) => {
    if (bloom.fsQuad.material !== bloom.blendMaterial) drawQuad(r);
  };
  const u = {};
  for (let key of "tDiffuse zBuffer lightMap bloomMap reproj objectMotion invVP point sun texel quality seconds activity shutter wave heat iris focus flash gate vignette tint".split(" ")) u[key] = { value: 0 };
  const pass = new ShaderPass(new ShaderMaterial({ uniforms: u, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: finalFS, depthTest: false, depthWrite: false }));
  pass.needsSwap = false;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(pass);
  u.bloomMap.value = bloom.renderTargetsHorizontal[0].texture;
  u.zBuffer.value = composer.readBuffer.depthTexture;
  u.lightMap.value = bloom.renderTargetsHorizontal[1].texture;
  u.sun.value = new Vector2(0.67, 1.036);
  u.texel.value = new Vector2();
  const prev = new Matrix4(), prevModel = new Matrix4(), ivp = new Matrix4(), vp = new Matrix4(), velocity = new Matrix4(), motion = new Matrix4();
  let last = -1;
  function resize(w, quality) {
    let h = Math.round(w * 9 / 16);
    composer.readBuffer.samples = quality > 0.87 ? 4 : 2;
    composer.setSize(w, h);
    u.texel.value.set(1 / w, 1 / h);
  }
  function draw(t, rig, action, focus, burst, quality = 1, seeking = false) {
    u.quality.value = quality;
    const f = (a, b) => ease(t, a, b), dt = t - last;
    const { charge, open } = action;
    const p = rig.muzzle.clone().lerp(rig.lock, 1 - f(14.95, 16.35));
    p.project(camera);
    p.x = p.x * 0.5 + 0.5;
    p.y = p.y * 0.5 + 0.5;
    u.point.value = p;
    u.seconds.value = t;
    u.heat.value = charge;
    if (t >= 59.76) {
      const sky = V(0.058, 0.225, -1).multiplyScalar(100).add(camera.position).project(camera);
      u.sun.value.set(sky.x * 0.5 + 0.5, sky.y * 0.5 + 0.5);
    } else u.sun.value.set(0.67, 1.036);
    u.tint.value = t < 13.94 ? V(0.71, 0.55, 0.37) : t < 15.98 || t > 59.7 ? V(0.57, 0.746, 0.888) : V(0.217, 0.583, 0.791);
    u.flash.value = burst;
    u.vignette.value = 0.637 + 0.28 * (1 - f(3, 6)) - 0.261 * f(60, 62) + 0.085 * f(CONTACT, 67.4);
    u.focus.value = focus;
    u.iris.value = 1.06 - 0.515 * f(61.439, 62.38) + 1.87 * (f(12.483, 13.054) - f(13.977, 14.427)) + 1.18 * charge + 2.04 * (f(23.92, 24.81) - f(25.46, 26.29) + f(30.77, 31.66) - f(32.34, 33.14) + f(48.11, 48.65) - f(49.19, 50.08) + f(55.11, 55.72) - f(56.09, 56.87));
    u.gate.value = 0.48 + 0.52 * f(0, 1.47);
    u.wave.value = t > 53.55 && t < 54.55 ? 1.45 * (t - 53.55) : 0;
    u.activity.value = burst + action.slash * 0.55 + 0.19 * charge;
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    ivp.copy(vp).invert();
    u.invVP.value = ivp;
    u.reproj.value = velocity.multiplyMatrices(prev, ivp);
    u.objectMotion.value = motion.copy(rig.root.matrixWorld).invert().premultiply(prevModel).premultiply(prev).multiply(ivp);
    u.shutter.value = !seeking && dt > 0 && dt < 0.11 ? (1 - 0.81 * f(61.53, 62.46)) * Math.min(0.42, (41e-4 + 18e-4 * (f(13.82, 13.95) - f(14.3, 14.6))) / dt) : 0;
    prev.copy(vp);
    prevModel.copy(rig.root.matrixWorld);
    last = t;
    bloom.strength = 0.109 + 0.083 * charge + 0.099 * open + 0.167 * burst + 0.079 * (action.field || 0);
    composer.render();
  }
  return { resize, draw };
}
