import { AdditiveBlending, BufferGeometry, Color, Data3DTexture, DataTexture, DoubleSide, Float32BufferAttribute, HalfFloatType, LinearFilter, LinearMipMapLinearFilter, MathUtils, Matrix4, Mesh, PerspectiveCamera, Plane, PlaneGeometry, RGFormat, RepeatWrapping, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { frontGLSL } from './breaker.js';
import { CONTACT, DROP, FLASHES, LAKE_Z } from './cues.js';
import { makeBasin } from './basin.js';

function vapor() {
  let seed = 5818;
  const rnd = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const N = 64, size = 8, cells = size * size * size;
  const map = new Uint8Array(N * N * N * 2), points = Float32Array.from({ length: cells * 4 }, rnd);
  const cell = (x, y, z) => ((x & 7) + 8 * ((y & 7) + 8 * (z & 7))) * 4;
  const s = (a) => a * a * (3 - 2 * a), mix2 = (a, b, t) => a + (b - a) * t;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) {
    const u = x / 8, v = y / 8, w = z / 8, a = u | 0, b = v | 0, c = w | 0;
    const t = s(u - a), l = s(v - b), k = s(w - c);
    const row = (r, h) => mix2(points[cell(a, r, h) + 3], points[cell(a + 1, r, h) + 3], t);
    let value = mix2(mix2(row(b, c), row(b + 1, c), l), mix2(row(b, c + 1), row(b + 1, c + 1), l), k);
    let d = 1;
    for (let h = c - 1; h <= c + 1; h++) for (let r = b - 1; r <= b + 1; r++) for (let j = a - 1; j <= a + 1; j++) {
      let ci = cell(j, r, h);
      const dx = j + points[ci] - u, dy = r + points[ci + 1] - v, dz = h + points[ci + 2] - w;
      d = Math.min(d, dx * dx + dy * dy + dz * dz);
    }
    map[i] = Math.floor(value * 255);
    map[i + 1] = Math.floor((1 - Math.sqrt(d)) * 255);
  }
  const f = new Data3DTexture(map, N, N, N);
  f.format = RGFormat;
  f.minFilter = f.magFilter = LinearFilter;
  f.wrapS = f.wrapT = f.wrapR = RepeatWrapping;
  f.needsUpdate = true;
  return f;
}
function capillaries() {
  const N = 256, out = new Uint8Array(N * N * 2), xSlopes = new Float32Array(N * N), zSlopes = new Float32Array(N * N);
  const cos4 = new Float32Array(N);
  for (let i = 0; i < N; i++) cos4[i] = Math.cos(i * 2 * Math.PI / N);
  for (let h = 1; h <= 72; h++) {
    const angle = 2.4 * h;
    const k = 2 + Math.pow(h / 72, 2) * 84;
    const xk = Math.round(k * 0.42 * Math.cos(angle)), zk = Math.round(k * Math.sin(angle));
    const amp = 1 / Math.pow(1 + k, 0.38);
    const xA = xk * amp / k, zA = zk * amp / k;
    for (let y = 0, i = 0; y < N; y++) {
      let p = y * zk + h * h * 29;
      for (let x = 0; x < N; x++, i++, p += xk) {
        const c = cos4[p & 255];
        xSlopes[i] += c * xA;
        zSlopes[i] += c * zA;
      }
    }
  }
  for (let i = 0; i < N * N; i++) {
    out[2 * i] = MathUtils.clamp(128 + 37 * xSlopes[i], 0, 255);
    out[2 * i + 1] = MathUtils.clamp(128 + 29 * zSlopes[i], 0, 255);
  }
  const f = new DataTexture(out, N, N, RGFormat);
  f.wrapS = f.wrapT = RepeatWrapping;
  f.generateMipmaps = true;
  f.minFilter = LinearMipMapLinearFilter;
  f.magFilter = LinearFilter;
  f.needsUpdate = true;
  return f;
}
const fullscreen = `
varying vec2 suv;
void main(){suv=uv;gl_Position=vec4(position.xy,.999999,1.);}
`;
const cloudFS = `
uniform mat4 invProj,world;
uniform vec2 impact;
uniform highp sampler3D volume;
uniform float t,flash;
uniform int layers;
varying vec2 suv;
vec2 noiseAt(vec3 x){return texture(volume,x*.125).rg;}
float field(vec3 x){return dot(noiseAt(x),vec2(.73,.27));}
float distanceAt(vec3 d,float h){
// Low, slightly curved ceiling keeps the horizon rich at grazing angles.
return 2.*h/(d.y+sqrt(d.y*d.y+.108*h*dot(d.xz,d.xz)));
}
float fork(vec3 d,float shift){
float y=d.y;
float h=y*4.8;
float f=field(vec3(h*3.,shift*8.,0.))-.5;
float g=field(vec3(h*14.,shift*6.,4.))-.5;
float a=field(vec3(h*52.,shift*3.,10.))-.5;
float stroke=d.x-shift+.095*f+.034*g+.011*a;
float branch=abs(stroke-max(.164-y,0.)*.48-.045*g);
float x=min(abs(stroke),branch+.0008);
return (exp(-x*680.)+.12*exp(-x*62.))*smoothstep(.01,.09,y)*(1.-smoothstep(.15,.28,y));
}
// Forking leaders at three spatial scales. The return stroke illuminates a
// much wider region of the cloud deck than the narrow plasma channel.
float leader(vec2 uv,float offset,float seed,float slope){
float y=uv.y;
float a=field(vec3(y*5.7,seed,0.))-.5;
float b=field(vec3(y*21.,seed,3.))-.5;
float c=field(vec3(y*76.,seed,2.))-.5;
float e=field(vec3(y*203.,seed,6.))-.5;
float x=uv.x-offset+(y-.58)*slope+.149*a+.046*b+.017*c+.007*e;
float base=abs(x);
float branch=abs(x+sign(slope)*max(.71-y,0.)*.38+.046*c+.011*b);
float line=min(base,branch+.0014);
float window=smoothstep(.21,.52,y)*(1.-smoothstep(.83,1.15,y));
return (exp(-line*681.)*2.+.38*exp(-line*110.)+.072*exp(-line*19.))*window;
}
float pulse(float age){
return exp(-abs(age)*23.)+.54*exp(-abs(age-.121)*49.);
}
float returnStroke(float age){
return smoothstep(-.137,-.016,age)*exp(-max(0.,age)*5.92);
}
// Three ridgelines share the wind gap visible from the centre of the lake.
// Horizon coordinates are world-locked, so a camera orbit reveals new peaks.
vec3 shore(vec3 sky,vec3 d,vec3 eye,float daylight){
vec2 dir=normalize(d.xz+vec2(0.,.0001));
float elevation=d.y;
float height=abs(elevation);
d.y=height;
vec3 steel=vec3(.56,.714,.848);
vec3 moon=normalize(vec3(-.302,.203,-1.));
float incidence=max(0.,dot(d,moon));
float back=pow(incidence,31.);
float silver=pow(incidence,211.);
vec3 v=d*14.+vec3(t*.08,0.,.17);
float aperture=field(v)*.49+field(v*2.8)*.28+field(v*7.8)*.14+field(v*17.2)*.09;
sky+=vec3(.84,.89,.94)*(.096*back+.65*silver)*(.074+1.7*smoothstep(.29,.78,aperture)*aperture)*(1.-daylight);
float sunward=pow(max(.0,dot(d,normalize(vec3(.105,.231,-1.)))),15.);
for(int i=0;i<3;i++){
  float k=float(i);
  float distanceToShore=107.-32.*k;
  vec2 u=normalize(eye.xz+dir*distanceToShore);
  float shelter=1.-smoothstep(.26,.90,-u.y);
  float flank=smoothstep(.134+k*.067,.52+k*.042,abs(u.x));
  float wall=max(flank,shelter);
  vec3 p=vec3(u*8.4,k*1.23);
  float a=field(p),b=field(p*2.27),c=field(p*5.74);
  float peak=a*.59+b*.26+c*.15;
  float crags=field(p*15.2)*.59+field(p*41.25)*.29+field(p*106.4)*.12;
  float ridge=.012+.041*(2.-k)+wall*(.118-.024*k);
  ridge+=(.13+.096*wall)*(peak-.51)+(.018+.021*wall)*(crags-.5);
  // Wind off the single impact front buffets the distant ridge.
  float lag=t-13.932-.061*(2.-k);
  ridge+=step(0.,lag)*.017*exp(-max(lag,0.)*3.77)*sin(lag*44.+k*.61);
  // Project the ridgeline and its mirror about their shared shoreline.
  // A drop in eye height translates both at the same parallax rate.
  float parallax=max(0.,eye.y-.5)/distanceToShore;
  height=abs(elevation+parallax);
  float onSlope=1.-smoothstep(ridge-.0017,ridge+.0017,height);
  float h=max(.0,ridge-height);
  vec3 rock=vec3(u*81.+.38*peak,height*22.+k);
  float seam=field(rock+vec3(.0,height*1.4,.0))*.58+field(rock*2.7)*.28+field(rock*7.6)*.14;
  float grain=field(rock*11.7);
  float shade=.004+.048*pow(max(.0,seam),3.)+.022*grain*grain;
  float strata=smoothstep(.31,.82,crags+seam*.42-.17);
  shade*=.36+strata;
  shade+=.044*back*exp(-28.*h)*(.31+seam);
  float aerial=(.056-.026*k)*(.72+1.20*back);
  vec3 cliff=steel*(shade+aerial);
  if(daylight>0.){
    float face=smoothstep(.37,.74,.82*seam+.28*crags+.23*(peak-.45));
    float ridgeLight=exp(-max(.0,h)*14.5)*(.35+.87*face);
    float granite=clamp(.091+shade*3.75+(.049+.17*face)*strata,.0,.49);
    vec3 stone=mix(vec3(.009,.03,.045),vec3(.114,.166,.137),granite);
    float aerialDepth=.032+.22*(2.-k);
    stone=mix(stone,vec3(.202,.273,.312),aerialDepth);
    stone+=vec3(1.,.713,.362)*(.059+.126*sunward)*ridgeLight*face;
    stone+=vec3(.98,.761,.413)*exp(-h*58.)*sunward*(.044+.123*strata);
    cliff=mix(cliff,stone,daylight);
  }
  sky=mix(sky,cliff,onSlope);
  vec3 f=vec3(u*9.2+vec2(.08,-.044)*t,height*37.+1.24*k);
  float ribbon=field(f)*.58+field(f*2.42)*.27+field(f*6.85)*.15;
  float mist=exp(-abs(height-.038-.049*(ribbon-.51))*19.);
  float impulse=smoothstep(0.,.496,lag)*(1.-smoothstep(.591,1.44,lag));
  float eddy=exp(-abs(h-.024-.071*ribbon+.067*impulse)*33.);
  sky+=vec3(.109,.092,.077)*impulse*onSlope*eddy*smoothstep(.25,.64,ribbon);
  mist*=smoothstep(.26,.75,ribbon)*(.49+.125*k);
  vec3 sunlight=vec3(.291,.358,.389)+vec3(.203,.16,.105)*sunward;
  sky=mix(sky,mix(steel*(.107+.055*back),sunlight,daylight),mist*(1.-.49*daylight));
}
if(daylight>0.)height=abs(elevation+max(0.,eye.y-.5)/96.);
float surface=exp(-54.*height);
vec3 drift=vec3(dir*14.+vec2(.08*t,-.036*t),height*45.);
float haze=field(drift)*.6+field(drift*3.36)*.27+field(drift*8.23)*.13;
sky+=steel*(.052+.079*back)*surface*(.16+1.14*haze);
sky+=vec3(1.,.786,.494)*daylight*sunward*(.095+.079*haze)*surface;
return sky;
}

// After the blast the storm retreats from a low sun. All angular lighting
// and the lake reflection use the same world direction throughout the fall.
vec3 morning(vec3 ray,vec3 eye){
vec3 sun=normalize(vec3(.058,.225,-1.));
vec3 d=vec3(ray.x,abs(ray.y),ray.z);
float r=length(d-sun);
float east=exp(-r*r*4.5);
float aureole=exp(-r*r*38.);
float horizon=exp(-5.84*d.y);
vec3 gold=vec3(1.,.628,.299);
vec3 clear=mix(vec3(.034,.141,.292),vec3(.536,.684,.776),horizon);
clear+=vec3(1.09,.475,.041)*horizon*east;
clear+=vec3(.104,.04,.002)*east+vec3(.322,.124,.019)*aureole;
vec3 drift=vec3(.073*(t-61.),.51,.36-.036*(t-61.))+.004*eye;
vec3 sky=d*vec3(3.85,8.8,3.85)+drift*.8;
float flow=field(sky);
vec3 p=sky+.34*field(1.74*sky);
float threads=.42*flow+.28*field(p*2.1)+.162*field(p*4.08)+.092*field(p*10.4)+.046*field(p*22.4);
float cirrus=smoothstep(.565,.731,threads);
clear=mix(clear,vec3(.87,.903,.961)+vec3(.48,.196,.044)*east,cirrus*.39);
// Slant the remaining cloud bank away from the opening. March the denser
// shapes first and let the sun catch the irregular, translucent edges.
vec3 sum=vec3(0.);
float tau=1.,stride=3.64/float(layers);
float part=1.-smoothstep(.054,.191,r);
float cover=.593+.125*part+.121*(1.-smoothstep(.028,.211,d.y))-.025*d.x;
for(int i=0;i<14;i++){
  if(i>=layers||tau<.018)break;
  float h=(float(i)+.5)/float(layers);
  vec3 q=d*(4.4+float(i)*stride)*vec3(1.025,1.46,1.025)+drift;
  vec2 a=noiseAt(q);
  vec2 b=noiseAt(q*2.47-drift*.95);
  vec2 c=noiseAt(q*5.77+drift*.18);
  float fbm=dot(a,vec2(.511,.158))+dot(b,vec2(.102,.121))+dot(c,vec2(.037,.071));
  float v=fbm-cover-.126*abs(h-.48);
  if(v>-.082){
    vec3 eddy=q*11.52+drift*.63;
    v+=(field(eddy)-.49)*.089+(field(eddy*2.41)-.49)*.037;
  }
  if(v>-.025){
    float dens=smoothstep(-.02,.093,v);
    float shadow=field(q+sun*.31)*.69+field(q*2.47-drift*.95+sun*.51)*.31;
    float crown=clamp(.24+3.37*(fbm-shadow),.0,1.);
    float rim=1.-smoothstep(-.015,.079,v);
    float puff=field(q*12.8+drift*.44);
    vec3 slate=vec3(.082,.152,.244)*(.62+.47*h+.41*puff);
    vec3 lit=vec3(1.,.888,.737)*(.2+1.06*east);
    vec3 lower=slate+vec3(.17,.091,.027)*east;
    vec3 cloud=lower+lit*(.19+.47*crown*crown+.39*rim+.29*h)*(.43+1.12*puff);
    float optical=1.-exp(-dens*stride*5.21);
    sum+=cloud*optical*tau;
    tau*=1.-optical;
  }
}
vec3 rgb=sum+tau*clear;
// Light from the gap just grazes the lower cloud shelf.
// Measure azimuth about the sun to hold the shafts still during the fall.
vec2 v=vec2(d.x-sun.x,d.y-sun.y);
vec2 dir=v/max(.0001,length(v));
vec3 theta=vec3(dir*5.24,4.79+.013*(t-61.));
float gobo=field(theta)*.61+field(theta*2.33)*.25+field(theta*5.4)*.14;
float rayShadow=smoothstep(.424,.627,gobo);
float shaft=smoothstep(.006,.09,-v.y)*smoothstep(.0,.071,r);
float rays=(.13+.93*rayShadow)*shaft*exp(-r*r*5.2);
vec3 curtain=vec3(d.x*4.3,d.y*16.2,d.z*4.3)+drift*1.36;
curtain+=field(curtain*.65)*vec3(.62,.42,.67);
float streamer=.48*field(curtain)+.235*field(curtain*2.2)+.142*field(curtain*4.6)
  +.093*field(curtain*10.5)+.05*field(curtain*22.93);
float filigree=smoothstep(.537,.678,streamer+.067*east)*smoothstep(.017,.113,r);
float softness=smoothstep(.19,.44,d.y);
vec3 nacre=mix(vec3(.389,.429,.48),vec3(.855,.644,.396),east);
rgb=mix(rgb,nacre*(.74+.39*threads),filigree*(.336-.16*softness));
rgb+=vec3(.89,.667,.381)*filigree*exp(-29.*abs(streamer+.067*east-.581))*.49;
rgb+=vec3(1.,.629,.273)*rays*.394;
float scatter=exp(-r*17.)*.51+exp(-r*48.)*1.73;
float disk=1.-smoothstep(.0128,.0153,r);
rgb+=vec3(1.,.564,.159)*scatter+vec3(8.7,7.62,5.9)*disk;
rgb+=vec3(.091,.042,.013)*(1.-tau)*east;
return rgb;
}

void main(){
vec3 d=normalize(mat3(world)*(invProj*vec4(suv*2.-1.,1.,1.)).xyz);
vec3 eye=world[3].xyz;
// During the ascent only, the air thickens as the lens enters the storm.
float altitude=smoothstep(7.,26.,eye.y);
float bank=altitude*(1.-smoothstep(-.18,.10,d.y));
float aboveHorizon=d.y;
vec3 highRay=d;
float j=mix(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),.5,smoothstep(59.37,59.73,t));
if(t>=61.73){
  gl_FragColor=vec4(morning(d,eye),0.);return;
}
float age=max(0.,t-59.76);
float release=(1.-exp(-age*5.))*(1.-smoothstep(.97,1.94,age));
float blast=exp(-age*4.)*step(59.76,t);
vec2 axis=(suv-impact)*vec2(16./9.,1.);
float radius=length(axis);
float opening=0.;
float fissure=0.;
float revealed=0.;
if(age>0.){
  vec2 delta=axis/max(.31,radius);
  vec3 flow=d*9.+age*.42;
  float ragged=field(flow)+.45*field(flow*2.61)+.22*field(flow*6.81)-.835;
  float tear=length(vec2(.95*axis.x-.28*axis.y+.071*ragged,.79*axis.y));
  float extent=max(0.,age-.047)*(.832+.37*age);
  float gap=tear+min(radius,.52)*ragged*.94;
  float boundary=extent-gap;
  float hole=smoothstep(-.115,.141,boundary)*smoothstep(.024,.163,age);
  revealed=max(revealed,hole);
  opening=release*smoothstep(-.29,.07,boundary);
  fissure=exp(-abs(boundary)*9.5)*release;
  float kick=(.13+.12*ragged)*(opening+.33*fissure);
  highRay=normalize(d-mat3(world)*vec3(delta*kick,0.));
}
if(revealed>.9999&&eye.y>=29.){
  vec3 daylight=morning(d,eye);
  gl_FragColor=vec4(daylight+vec3(1.,.81,.58)*(.43*fissure+.75*blast),0.);
  return;
}
vec3 morningRay=d;
d.y=mix(abs(d.y),sqrt(.0064+(d.y+.035)*(d.y+.035)),altitude);
float slow=1.-smoothstep(5.4,9.,t);
float drift=.027*t+.099*clamp(t-5.4,0.,57.4);
vec3 wind=vec3(drift,.034*t,-.25*drift);
wind+=altitude*vec3(.028*eye.x,.033*(eye.y-9.),.028*eye.z);
vec3 light=normalize(vec3(.38,.265-.11*altitude,-1.));
float facing=max(0.,dot(mix(d,highRay,altitude),light));
float glow=pow(facing,8.);
float boltTime=t<59.?0.:floor(t*3.);
float breakout=returnStroke(t-16.42);
float flicker=altitude*(.81*breakout+.39*returnStroke(t-19.55)+.43*returnStroke(t-26.35)
               +.33*returnStroke(t-33.15)+.38*returnStroke(t-39.95)+.34*returnStroke(t-46.75)
               +.45*returnStroke(t-53.55)+.27*returnStroke(t-56.95));
float discharge=pulse(t-59.77)+.61*returnStroke(t-60.13);
float flare=flash+.13*returnStroke(t-5.19)+flicker*.54+.31*discharge;
float thunder=flare*pow(max(0.,dot(normalize(vec3(-.51,.15,-1.)),d)),12.);
thunder+=breakout*pow(max(0.,dot(normalize(vec3(.778,.288,-.561)),highRay)),18.);
vec3 frost=vec3(.56,.72,.91);
float distance0=mix(distanceAt(d,.56),3.1,altitude);
float span=(mix(distanceAt(d,2.96),7.5,altitude)-distance0)/float(layers);
float lens=distance0+span*(.31+.31*j);
vec3 sum=vec3(0.);
float trans=1.;
for(int i=0;i<22;i++){
  if(i>=layers || trans<.023)break;
  vec3 p=d*lens;
  float h=mix(p.y+.027*dot(p.xz,p.xz),.56+2.4*(lens-distance0)/(span*float(layers)),altitude);
  p=mix(p,highRay*lens,altitude);
  vec3 q=p*vec3(1.22,1.86,1.22)+wind;
  vec2 low=noiseAt(q);
  vec2 mid=noiseAt(q*2.18-wind*.73);
  vec2 fine=noiseAt(q*5.4+wind*.33);
  float fbm=dot(low,vec2(.53,.13))+dot(mid,vec2(.13,.09))+dot(fine,vec2(.049,.071));
  float v=fbm-.42-abs(1.68-h)*.157+.054*bank-.32*opening;
  if(v>-.015){
    float dens=smoothstep(-.015,.20,v);
    float beShadow=field(q+light*.53);
    float illumination=clamp((fbm-beShadow)*4.+.37,0.,1.);
    illumination*=illumination;
    float edge=.105*(1.-dens)+.04;
    float luma=.002+.0046*h*h+illumination*edge*(.3+1.18*glow+.69*bank)+.024*flare+.16*thunder;
    luma+=(.12*opening+.32*blast)*(.25+illumination);
    vec3 albedo=frost*luma*vec3(.83,.9,1.);
    float opacity=1.-exp(-dens*span*4.65);
    sum+=trans*opacity*albedo;trans*=1.-opacity;
  }
  lens+=span;
}
float horizon=exp(-d.y*12.);
float haze=field(mix(d,highRay,altitude)*5.+wind*.86);
// A distant wind-sheared deck adds fine, slow-moving folds between the billows.
vec3 upperRay=mix(d*distanceAt(d,2.27),highRay*6.44,altitude)*vec3(1.36,2.85,1.36)+wind*.77;
float shear=field(upperRay*.82);
vec3 P=upperRay+vec3(.05,.44,-.41)*shear;
float filaments=field(P*2.43)*.25+field(P*5.16)*.14+
  field(P*11.34+wind*.68)*.08+field(P*22.1-wind)*.045+field(P*48.)*.025;
float loft=filaments+shear*.46;
float high=smoothstep(.34,.63,loft);
vec3 upper=vec3(.049,.067,.085)*(.85+.62*glow)*(1.38-1.26*high);
vec3 skylight=frost*(.20*glow+.057*pow(facing,60.)+flare*.34+thunder*.86)*(1.24-high);
vec3 rgb=sum+trans*(upper+skylight);
rgb*=1.18-.36*high;
rgb+=frost*(.021+.045*glow+flare*.15)*smoothstep(.22,.45,filaments)*(.32+.68*trans);
vec3 fog=frost*(.067+.109*glow+.096*flare)*(.76+.46*haze)*(.68+.67*high);
rgb=mix(rgb,fog,horizon*(.48+.36*haze));
float crown=pow(clamp(1.6-loft*1.33,0.,1.35),2.8);
rgb*=mix(.39,1.84,crown*.58);
rgb+=frost*.019*exp(-d.y*36.)*crown;
rgb+=frost*.008*exp(-d.y*72.);
// Silhouette two separate cloud banks against a cold gap in the storm.
float ridge=aboveHorizon+.046+.175*(haze-.48)+.076*(filaments-.26);
float distant=aboveHorizon+.019+.074*(shear-.5)+.033*(filaments-.22);
float rim=altitude*exp(-32.*abs(ridge))*(.12+.88*glow);
rgb*=1.-.17*altitude*(1.-smoothstep(-.17,.04,ridge));
rgb+=vec3(.055,.071,.086)*rim*(.41+.66*high);
rgb+=vec3(.055,.069,.083)*altitude*exp(-13.*abs(distant))*(.3+glow);
float gap=altitude*exp(-9.*abs(ridge))*(.84+.16*smoothstep(-.01,.03,ridge));
rgb+=vec3(.078,.096,.11)*gap*(1.-.65*high)*(.62+glow);
rgb+=frost*bank*(.008+.015*crown)*smoothstep(.08,.8,haze);
// A wind-sheared foreground shelf catches light along the scalloped edges.
if(altitude>.001){
  vec3 b=highRay*vec3(5.2,6.75,5.2)+wind*.78;
  float p=field(b*.84);
  vec3 warp=b+vec3(.31,.52,-.07)*p;
  vec2 n1=noiseAt(warp*2.13);
  vec2 n2=noiseAt(warp*4.53);
  vec2 n3=noiseAt(warp*9.41);
  vec2 n4=noiseAt(warp*21.8);
  float peak=p*.52+dot(n1,vec2(.11,.11))+dot(n2,vec2(.046,.098))+dot(n3,vec2(.031,.044))+dot(n4,vec2(.011,.03));
  float berm=peak-.52-.215*clamp(aboveHorizon+.065,-.18,.16);
  float matter=altitude*(1.-opening)*smoothstep(-.043,.057,berm);
  float rim=pow(max(0.,1.-abs(berm)*11.),2.);
  float direct=max(.0,peak-field(warp*.84+light*.38));
  vec3 cap=frost*(.003+.011*n2.y+.167*direct+.192*rim*(.21+1.05*glow)+.111*flare);
  rgb=mix(rgb,cap,matter*.72);
}
if(flare>.001 && (t<15.1 || t>59.6)){
  float bolts=fork(d,-.41+.09*sin(boltTime*14.))+.49*fork(d,.68+.12*cos(boltTime*3.));
  rgb+=frost*bolts*flare*(.19+trans*1.65);
}
if(discharge>.002){
  float seed=floor(t*1.179);
  float left=leader(suv,.185+.059*sin(seed*3.),seed,.145);
  float right=leader(suv,.817+.037*cos(seed*4.),seed+2.1,-.154);
  float zaps=discharge*(left+right+.67*leader(suv,.562,seed+.13,.053));
  rgb+=vec3(.62,.79,1.)*zaps*(.41+trans*1.18);
}
rgb+=vec3(.60,.82,1.)*((.22+1.17*trans)*blast+opening*(.08+trans*.21));
rgb+=vec3(1.,.69,.36)*(opening*exp(-radius*6.)*exp(-age*1.6)*1.29+fissure*.39);
if(eye.y<12.&&d.y<.73){
  rgb=mix(shore(rgb,vec3(d.x,aboveHorizon,d.z),eye,0.),rgb,smoothstep(5.,12.,eye.y)*(1.-.921*smoothstep(13.83,14.163,t)*(1.-smoothstep(15.18,15.63,t))));
}
if(t>13.73&&t<15.9){
  // One amber burst at the lock, then a wind-driven veil of dust on the shore.
  float a=t-13.82;
  vec3 towards=vec3(0.,2.27,0.)-eye;
  float angular=length(cross(towards,highRay));
  float lightPulse=smoothstep(-.034,.008,a)*exp(-max(0.,a)*6.9);
  rgb+=vec3(1.,.637,.292)*lightPulse*(.11+.51*exp(-angular*.41));
  vec3 w=vec3(d.xz*16.+vec2(.79,-.53)*a,d.y*22.-1.23*a);
  float dust=field(w)*.55+field(w*2.69)*.28+field(w*7.68)*.17;
  float bank=smoothstep(.27,.69,dust)*exp(-abs(d.y-.061-.028*a)*13.);
  float gust=smoothstep(.13,.57,a)*(1.-smoothstep(.83,2.06,a));
  rgb=mix(rgb,vec3(.33,.276,.21),.154*gust*bank);
}
rgb*=1.-.16*slow;
if(revealed>.00001){
  vec3 daylight=morning(morningRay,eye);
  rgb=mix(rgb,daylight,revealed);
  rgb+=vec3(1.,.81,.58)*(.43*fissure+.75*blast);
}
// Two local decks sweep past the camera at different heights, giving the
// ascent true near-field parallax. Alpha carries their optical density.
float veil=0.;
float entering=smoothstep(7.,12.,eye.y)*(1.-smoothstep(22.,29.,eye.y));
if(entering>.0001){
  vec3 beam=vec3(0.);
  float visibility=1.;
  for(int i=0;i<8;i++){
    float s=.28+(float(i)+j*.4)*.93;
    vec3 samplePoint=eye+highRay*s;
    vec3 f=samplePoint*vec3(.32,.53,.32)+vec3(.14*t,.01*t,.095*t);
    float turbulence=field(f)*.51+.21*field(f*2.1)+.15*field(f*6.4)+.09*field(f*13.9)+.04*field(f*31.);
    float shelf=min(abs(samplePoint.y-13.1),abs(samplePoint.y-21.8));
    float density=smoothstep(.28,.67,turbulence-.12*shelf);
    float scatter=1.-exp(-density*.71);
    float lighting=smoothstep(-.2,.34,turbulence-field(f+light*.56));
    vec3 local=mix(vec3(.008,.014,.022),vec3(.15,.185,.221),lighting);
    local*=.52+.82*field(f*8.61);
    local*=.7+glow+.36*flash;
    beam+=visibility*scatter*local;
    visibility*=1.-scatter;
  }
  rgb=mix(rgb,rgb*visibility+beam,entering);
  veil=.57*entering*(1.-visibility);
}
gl_FragColor=vec4(rgb,veil);
}
`;
const waterVS = `
varying vec3 p;
varying vec4 screen;
void main(){
p=(modelMatrix*vec4(position,1.)).xyz;
screen=projectionMatrix*viewMatrix*vec4(p,1.);
gl_Position=screen;
}
`;
const waterFS = frontGLSL + `
uniform sampler2D glint,clouds,mirror;
uniform mat4 projectionMatrix;
uniform float t,flash;
uniform vec4 disturbances[12];
uniform int disturbanceCount;
varying vec4 screen;
varying vec3 p;
vec3 ring(vec2 v,float age,float speed,float amp,float spread){
if(age<0. || age>6.)return vec3(0.);
float r=length(v);
float x=(r-speed*age)/spread;
float fade=smoothstep(0.,.05,age)*exp(-age*.59)*amp;
float w=max(.23+age*.19,.01);
float phase=x*15./(1.+.45*age);
float front=exp(-24.*max(0.,x)*max(0.,x));
float trail=exp(-abs(x)*.96/w);
float slope=(sin(phase-.64)*trail+.23*sin(phase*1.94)*trail*trail)*front*fade;
return vec3(v/(r+.001)*slope,trail*front*fade*smoothstep(.3,.92,cos(phase)));
}
void main(){
vec2 q=p.xz;
vec3 incident=normalize(p-cameraPosition);
float range=length(p-cameraPosition);
// Only the lake's shading normal changes at contact. Both drops meet
// the same point on the plane. Outside the crest the image stays still.
vec2 fromPoint=q-vec2(0.,${LAKE_Z.toFixed(4)});
float arrival=t-${CONTACT.toFixed(4)};
vec3 rings=ring(fromPoint,t-${DROP.toFixed(4)},1.058,1.37,.52);
if(arrival>=0.){
  // The last touch makes one tapered capillary crest. Integrate its
  // footprint at grazing angles so it never breaks up into bright dots.
  float radius=length(fromPoint);
  float width=.019+.022*arrival;
  float w=sqrt(width*width+.215*pow(fwidth(radius),2.));
  float x=(radius-2.68*arrival)/w;
  float fade=smoothstep(0.,.051,arrival)*exp(-.57*arrival);
  float crest=exp(-x*x)*fade*width/w;
  rings.xy+=fromPoint/(.001+radius)*(3.1*x*crest);
  rings.z+=1.26*crest;
}
for(int i=0;i<12;i++){
  if(i>=disturbanceCount)break;
  vec4 event=disturbances[i];
  float age=t-event.z;
  vec2 delta=q-event.xy;
  float speed=.77+.61*event.w;
  float reach=age*speed+.32;
  if(dot(delta,delta)<reach*reach){
    float strength=(.41+.79*event.w)*(1.-smoothstep(.43,1.76,age));
    rings+=ring(delta,age,speed,strength,.25+.21*event.w);
  }
}
rings.xy/=1.+.126*length(rings.xy);
vec2 a=texture2D(glint,q*.128+t*vec2(.007,.012)).rg*2.-1.;
vec2 b=texture2D(glint,q*.49+t*vec2(.005,-.025)).rg*2.-1.;
float stillness=1.-.24*(1.-smoothstep(4.,7.,t));
float calm=step(60.64,t);
vec2 slopes=(stillness*((.0145-.008*calm)*a+(.008-.005*calm)*b)+(.074-.042*calm)*rings.xy)/(1.+.003*range);
// A single low travelling ridge. Its dark foot, specular lip, and
// short turbulent wake all use the same radius, even at grazing angles.
float penumbra=0.,froth=0.,lip=0.,aeration=0.;
if(t>13.89&&t<15.56){
  float elapsed=t-13.89;
  float r=length(q);
  float reach=waveRadius(elapsed);
  float delta=r-reach;
  float envelope=waveLife(elapsed);
  float w=.099+.0096*reach;
  float pixel=min(2.15,fwidth(r));
  float band=sqrt(w*w+.186*pixel*pixel);
  float x=(delta+(.081+.003*reach)*a.y+.036*b.x)/band;
  float grain=.78*a.x+.37*a.y+.64*b.y;
  float face=exp(-.64*x*x)*envelope;
  float scale=face*(w/band);
  lip=scale*(.64+.32*grain+.34*smoothstep(-.19,.82,b.x));
  penumbra=envelope*exp(-.65*(x+1.69)*(x+1.69));
  float wash=exp(-abs(delta+.4)/(.5+.037*reach))*(1.-smoothstep(-.19,.17,delta))*envelope;
  froth=wash*smoothstep(.14,.89,grain+.24*b.x);
  aeration=envelope*exp(-.23*max(0.,-delta))*(1.-smoothstep(-.43,.0,delta));
  slopes+=q/max(.001,r)*(.166*x*scale+.042*wash*grain);
  slopes+=b*(.031*wash+.009*aeration);
}
if(calm>.5){
  float breeze=textureLod(glint,q*vec2(1.17,2.34)+vec2(-.038,.127)*t,.97).x-.5;
  float windward=smoothstep(.47,3.51,abs(fromPoint.x));
  slopes+=vec2(.54*a.x+.063*breeze,a.x+.71*a.y+1.56*breeze)*(.003+.014*windward);
}
vec3 n=normalize(vec3(slopes.x,1.,slopes.y));
float grazing=1.-clamp(dot(n,-incident),0.,1.);
float fresnel=.15+.6*pow(grazing,3.);
vec3 bounce=reflect(incident,n);
vec4 dst=projectionMatrix*viewMatrix*vec4(bounce.x,-bounce.y,bounce.z,0.);
vec2 uv=screen.xy/screen.w*.5+.5;
vec2 offset=dst.xy/max(.001,dst.w)*.5+.5-uv;
vec2 skyUV=clamp(uv+offset*.71,.002,.998);
vec2 objUV=uv+offset*(.20+.3*(1.-grazing));
objUV.x+=.006*slopes.y*range;
objUV.x=1.-objUV.x;
vec4 refl=texture2D(mirror,objUV);
vec2 borders=min(objUV,1.-objUV);
if(calm<.5)refl*=smoothstep(.0,.028,min(borders.x,borders.y));
vec3 dusk=texture2D(clouds,skyUV).rgb;
vec3 rgb=dusk*(1.-refl.a)+refl.rgb;
rgb*=fresnel*vec3(.78,.905,.99);
if(calm>.5)rgb=min(rgb,vec3(1.28,.867,.52))*(.77+.17*abs(a.x));
vec3 silver=vec3(.46,.70,.91);
float radiance=pow(max(0.,dot(bounce,normalize(vec3(.38,.158,-1.)))),54.);
rgb+=silver*rings.z*(.054+.16*radiance+flash*.22);
rgb+=silver*max(0.,-rings.y)*(.046+.094*flash);
rgb+=silver*(.0021+.003*radiance);
rgb*=1.-.58*penumbra;
rgb+=vec3(.58,.737,.822)*(.328*lip+.199*froth+.0095*aeration);
rgb+=silver*lip*lip*.14;
if(t>=60.64){
  vec3 sunDir=normalize(vec3(.058,.225,-1.));
  vec2 sunPlane=normalize(sunDir.xz);
  float dx=length(normalize(incident.xz)-sunPlane);
  float spec=length(bounce-sunDir);
  // A breeze breaks up the light path more at the front of the lake.
  // The apparent width varies with view angle. The sun is never painted
  // onto the surface in camera coordinates.
  float path=exp(-dx*dx*205.);
  float ripple=textureLod(glint,q*vec2(.61,2.43)+t*vec2(-.043,.081),.42).r-.5;
  float small=textureLod(glint,q*vec2(1.89,4.68)-t*vec2(.11,.17),.69).g-.5;
  float glancing=abs(incident.y);
  float transient=abs(.41*a.y+.43*b.x+1.18*ripple+.69*small);
  float specular=smoothstep(.39,.951,transient+.162*path);
  float stripe=smoothstep(.014,.175,glancing)*(1.-smoothstep(.229,.36,glancing));
  float wide=exp(-91.*dx*dx);
  vec3 gold=vec3(1.,.594,.172);
  float halo=exp(-spec*spec*58.);
  float broken=exp(-spec*spec*1128.);
  rgb=mix(rgb,vec3(.013,.067,.091),.25*(1.-grazing));
  rgb+=vec3(.012,.039,.046)*(1.-grazing);
  rgb+=gold*(.059*halo+.59*broken)*(.26+.82*specular);
  rgb+=gold*stripe*(.082*wide+.23*path+2.2*path*specular*specular);
  rgb+=gold*wide*(.063+.48*specular)*smoothstep(.025,.119,glancing);
  float ringLight=.175+.08*a.x+.046*b.y;
  rgb+=vec3(1.,.902,.696)*rings.z*ringLight;
  float glintAtTip=exp(-length(fromPoint)*18.)*smoothstep(0.,.043,arrival);
  rgb+=vec3(.31,.193,.064)*glintAtTip;
  vec3 farMist=mix(vec3(.268,.363,.424),vec3(.773,.546,.304),exp(-dx*dx*8.));
  rgb=mix(rgb,farMist,.55*smoothstep(28.,130.,range));
  gl_FragColor=vec4(rgb,1.);return;
}
rgb=mix(rgb,dusk,smoothstep(25.,140.,range));
float aerial=smoothstep(6.3,13.,cameraPosition.y);
gl_FragColor=vec4(rgb,1.-aerial);
}
`;
function lightning(scene) {
  const arc = new ShaderMaterial({
    uniforms: { age: { value: 0 }, energy: { value: 0 } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: `
    attribute vec3 channel;attribute vec2 axial;
    varying vec3 detail;varying vec2 tip;
    void main(){
      detail=channel;tip=axial;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec3 detail;varying vec2 tip;
    uniform float age,energy;
    void main(){
      float x=length(vec2(detail.x,max(0.,max(-tip.x,tip.x-tip.y))));
      float scale=detail.y;
      float gate=smoothstep(-.126,-.031,age-.089*detail.z);
      float core=exp(-x*43.)*6.8+.82*exp(-x*13.);
      float bloom=exp(-x*4.6)*.18*max(0.,1.-x);
      vec3 color=vec3(.64,.82,1.)*core+vec3(.36,.66,1.)*bloom;
      gl_FragColor=vec4(color*gate*scale*energy,1.);
    }`
  });
  arc.forceSinglePass = true;
  function makeStroke(seed, variant, dual) {
    const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const pos = [], attrib = [], idx = [], along = [];
    function line(x0, y0, x1, y1, size, start2, delay, order) {
      const points = [[x0, y0]];
      function bisect(a, b, c, d, n) {
        if (!n) {
          points.push([c, d]);
          return;
        }
        const f = 0.33 + 0.34 * rnd(), dist = (rnd() - 0.5) * 0.49;
        const x = a + (c - a) * f + (d - b) * dist;
        const y = b + (d - b) * f - (c - a) * dist;
        bisect(a, b, x, y, n - 1);
        bisect(x, y, c, d, n - 1);
      }
      bisect(x0, y0, x1, y1, order);
      const count = points.length;
      for (let i = 0; i < count - 1; i++) {
        const [x, y] = points[i], b = points[i + 1];
        const dy = b[1] - y, dx = b[0] - x, l = Math.max(1e-4, Math.hypot(dx, dy));
        const s = i / (count - 1), weight = size * (1 - 0.26 * s) * (order === 7 ? 1 : 1 - s * s);
        const radius = 9e-3 + 0.043 * weight;
        const w = radius / l;
        let base = pos.length / 3;
        for (const end of [0, 1]) {
          const cap = (end - 0.5) * 0.41;
          for (const sign2 of [-1, 1]) {
            pos.push(x + dx * end + (cap * dx + sign2 * dy) * w, y + dy * end + (cap * dy - sign2 * dx) * w, 9e-3 * s);
            attrib.push(sign2, weight * (0.91 + 0.18 * rnd()), start2 + delay * s);
            along.push(end * l / radius + cap, l / radius);
          }
        }
        idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
      if (order < 5) return;
      const children = order === 7 ? 8 : 2;
      for (let j = 0; j < children; j++) {
        const k = Math.floor((0.1 + 0.78 * (j + rnd()) / children) * (count - 1));
        const [x, y] = points[k], fraction = k / (count - 1);
        const reach = (order === 7 ? 0.17 : 0.082) * (0.65 + 1.7 * rnd());
        const sign2 = (j + variant) % 2 ? 1 : -1;
        const ax = (x1 - x0) * reach * 0.59 + sign2 * reach * (0.46 + 0.64 * rnd());
        const ay = -reach * (0.35 + 0.84 * rnd());
        line(x, y, x + ax, y + ay, size * (0.34 + 0.29 * rnd()), start2 + fraction * delay, reach * 0.54, order - 2);
      }
    }
    line(-0.35 - 0.18 * rnd(), 0.65, -0.77 - 0.17 * rnd(), -0.64, 1, 0, 1, 7);
    if (dual) line(0.94, 0.58, 0.49, -0.61, 0.82, 0.1, 0.84, 7);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("channel", new Float32BufferAttribute(attrib, 3));
    g.setAttribute("axial", new Float32BufferAttribute(along, 2));
    g.setIndex(idx);
    const stroke = new Mesh(g, arc);
    stroke.name = "天雷";
    stroke.layers.set(1);
    stroke.renderOrder = -8500;
    stroke.visible = false;
    stroke.frustumCulled = false;
    scene.add(stroke);
    return stroke;
  }
  const channels = [makeStroke(417, 1, true), makeStroke(717, 0, false), makeStroke(3354, 1, false), makeStroke(1963, 0, false)];
  const cues = [
    [16.42, -0.95, -0.29, 10.4, 36, 0.062, 0, 1, 1.22],
    [19.55, 0.19, -0.28, 11.3, 33, -0.067, 1, -1, 0.54],
    [26.35, 2.74, -0.22, 11, 32, -0.047, 2, 1, 0.69],
    [33.15, 0.06, -0.082, 9.1, 32, 0.041, 3, -1, 0.48],
    [39.95, 3.49, -0.21, 9.3, 33, -0.016, 1, 1, 0.63],
    [46.75, 6.386, -2e-3, 9.7, 32, 0.017, 2, -1, 0.59],
    [53.55, 9.085, -0.05, 10.6, 32, -0.02, 3, 1, 0.77],
    [56.95, 12.316, -0.15, 8.6, 32, 0.065, 2, 1, 0.49]
  ];
  cues.forEach((cue, i) => cue[0] = FLASHES[i]);
  const forward = new Vector3(), up = new Vector3(0, 1, 0), origin = new Vector3(0, 34, 0);
  const basis = new Matrix4();
  return (time) => {
    for (const m of channels) m.visible = false;
    for (const [peak, az, el, r, fov2, roll, index, side, power] of cues) {
      const age = time - peak;
      if (age < -0.14 || age > 0.72) continue;
      const channel = channels[index];
      forward.set(-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el));
      channel.position.copy(origin).addScaledVector(forward, 42);
      basis.lookAt(origin, channel.position, up);
      channel.quaternion.setFromRotationMatrix(basis);
      channel.rotateZ(roll);
      const h = 2 * (r + 42) * Math.tan(Math.PI * fov2 / 360);
      channel.scale.set(h * 0.934 * side, h * 1.17, h);
      arc.uniforms.age.value = age;
      arc.uniforms.energy.value = power * Math.exp(-Math.max(0, age) * 5.89) * (1 - MathUtils.smoothstep(age, 0.37, 0.72));
      channel.visible = true;
    }
  };
}
export function createWeather(renderer, scene) {
  const strike = lightning(scene);
  const target = (depthBuffer) => new WebGLRenderTarget(2, 2, { depthBuffer, type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter });
  const clouds = target(false), mirror = target(true), quad = new PlaneGeometry(2, 2);
  const u = { t: { value: 0 }, flash: { value: 0 }, layers: { value: 15 }, world: { value: new Matrix4() }, invProj: { value: new Matrix4() }, volume: { value: vapor() }, glint: { value: capillaries() }, impact: { value: new Vector2(0.73, 0.91) } };
  const tip = new Vector3(), foot = new Vector3(), nominal = new Vector2(0.73, 0.91);
  const plane = (vs, fs, uniforms, geo = quad) => new Mesh(geo, new ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, depthWrite: geo !== quad, depthTest: geo !== quad, toneMapped: false }));
  const chamber = new Scene(), fog = plane(fullscreen, cloudFS, u);
  chamber.add(fog);
  fog.frustumCulled = false;
  const sky = plane(fullscreen, `uniform sampler2D clouds; varying vec2 suv; void main(){gl_FragColor=vec4(texture2D(clouds,suv).rgb,1.);}`, { clouds: { value: clouds.texture } });
  sky.frustumCulled = false;
  sky.renderOrder = -1e4;
  sky.name = "朔云";
  const veil = plane(fullscreen, `uniform sampler2D clouds; varying vec2 suv; void main(){gl_FragColor=texture2D(clouds,suv);}`, { clouds: { value: clouds.texture } });
  veil.name = "穿云";
  veil.frustumCulled = false;
  veil.material.transparent = true;
  veil.renderOrder = 4e3;
  veil.layers.set(1);
  const disturbances = { value: Array.from({ length: 12 }, () => new Vector4()) }, disturbanceCount = { value: 0 };
  const water = plane(waterVS, waterFS, { t: u.t, flash: u.flash, glint: u.glint, disturbances, disturbanceCount, clouds: { value: clouds.texture }, mirror: { value: mirror.texture } }, new PlaneGeometry(410, 410).rotateX(-Math.PI / 2));
  const shoreMesh = makeBasin(u);
  scene.add(shoreMesh);
  water.name = "寒潭";
  water.renderOrder = -9e3;
  water.material.transparent = true;
  scene.add(sky, water, veil);
  const events = /* @__PURE__ */ new Map(), ranked = [];
  let lastTime = -1;
  function selectDrops(t, camera, drops) {
    if (t < lastTime) events.clear();
    lastTime = t;
    for (const d of drops) {
      if (!d || !d.point || t - d.time > 1.76 || d.time > t + 0.1) continue;
      const { x, z } = d.point;
      const key = d.time + "|" + x + "|" + z;
      if (!events.has(key)) events.set(key, { x, z, time: d.time, weight: MathUtils.clamp(d.weight ?? 0.55, 0, 1), priority: 0 });
    }
    ranked.length = 0;
    for (const [key, d] of events) {
      const age = t - d.time;
      if (age > 1.76) {
        events.delete(key);
        continue;
      }
      if (age < 0) continue;
      const range2 = (d.x - camera.position.x) ** 2 + (d.z - camera.position.z) ** 2;
      d.priority = (0.37 + d.weight) / ((1 + age * age * 2.3) * (1 + 0.013 * range2));
      ranked.push(d);
    }
    ranked.sort((a, b) => b.priority - a.priority);
    disturbanceCount.value = Math.min(12, ranked.length);
    for (let i = 0; i < disturbanceCount.value; i++) {
      const d = ranked[i];
      disturbances.value[i].set(d.x, d.z, d.time, d.weight);
    }
  }
  const rc = new PerspectiveCamera(), reflectY = new Matrix4().makeScale(1, -1, 1), reflectX = new Matrix4().makeScale(-1, 1, 1);
  const clear = new Color(), clip = new Plane(), c = new Vector4(), q = new Vector4();
  const up = new Vector3(0, 1, 0);
  const size = new Vector2();
  rc.matrixAutoUpdate = false;
  let skyAt = -1, mirrorAt = -1;
  function update(time, camera, flash = 0, quality = 1, drops = [], muzzle, tail) {
    camera.updateMatrixWorld();
    strike(time);
    const impact = u.impact.value.copy(nominal);
    if (time > 59.7 && time < 61.5 && muzzle && tail) {
      tip.copy(muzzle).project(camera);
      foot.copy(tail).project(camera);
      const deltaX = (tip.x - foot.x) * 16 / 9, deltaY = tip.y - foot.y;
      const dist = Math.hypot(deltaX, deltaY);
      if (dist > 1e-4 && deltaY > 0 && deltaX > 0) {
        impact.x = MathUtils.clamp(tip.x * 0.5 + 0.5 + 0.465 * deltaX / (16 / 9 * dist), 0.63, 0.87);
        impact.y = MathUtils.clamp(tip.y * 0.5 + 0.5 + 0.465 * deltaY / dist, 0.72, 0.958);
        impact.lerp(nominal, 0.19 + 0.81 * MathUtils.smoothstep(time, 60.06, 60.61));
      }
    }
    selectDrops(time, camera, drops ?? []);
    const prev = renderer.getRenderTarget(), prevAuto = renderer.autoClear;
    const w = renderer.getDrawingBufferSize(size).x, h = size.y;
    const qualityStep = quality < 0.65 ? 0.64 : quality < 0.87 ? 0.8 : 1;
    const cw = Math.min(w, time > 61.72 ? Math.round(800 * qualityStep) : 608);
    const mw = Math.min(w, time > 61.72 ? Math.round(1008 * qualityStep) : 688);
    if (clouds.width !== cw) skyAt = -1;
    if (mirror.width !== mw || time < CONTACT) mirrorAt = -1;
    clouds.setSize(cw, Math.max(2, Math.round(cw * 9 / 16)));
    mirror.setSize(mw, Math.max(2, Math.round(mw * 9 / 16)));
    u.world.value.copy(camera.matrixWorld);
    u.invProj.value.copy(camera.projectionMatrixInverse);
    u.t.value = time;
    u.flash.value = flash;
    u.layers.value = time > 59.75 ? 10 : qualityStep < 0.8 ? 8 : qualityStep < 1 ? 10 : 13;
    renderer.autoClear = true;
    if (time < 62.5 || skyAt < 62.5 || time <= skyAt || time - skyAt > 0.028 || time >= 66.52) {
      renderer.setRenderTarget(clouds);
      renderer.render(chamber, camera);
      skyAt = time;
    }
    const m = camera.matrixWorld.elements;
    const projection = camera.projectionMatrix.elements;
    veil.visible = time < 61.73 && m[13] > 7 && m[13] < 29;
    const returning = time >= 60.64;
    shoreMesh.visible = returning;
    const seesWater = m[13] > 0.014 && (returning || m[13] < 13) && -m[9] - Math.abs(m[1] / projection[0]) - Math.abs(m[5] / projection[5]) < -1e-3;
    water.visible = seesWater;
    water.material.depthWrite = returning || m[13] < 12;
    if (seesWater && (mirrorAt < CONTACT || time < mirrorAt || time - mirrorAt > 0.17)) {
      mirrorAt = time;
      const background = scene.background;
      scene.background = null;
      sky.visible = false;
      water.visible = false;
      rc.near = camera.near;
      rc.far = camera.far;
      rc.matrix.copy(reflectY).multiply(camera.matrixWorld).multiply(reflectX);
      rc.updateMatrixWorld(true);
      rc.projectionMatrix.copy(camera.projectionMatrix);
      clip.set(up, 0).applyMatrix4(rc.matrixWorldInverse);
      c.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant);
      const mat = rc.projectionMatrix.elements;
      q.set((Math.sign(c.x) + mat[8]) / mat[0], (Math.sign(c.y) + mat[9]) / mat[5], -1, (1 + mat[10]) / mat[14]);
      c.multiplyScalar(2 / c.dot(q));
      mat[2] = c.x;
      mat[6] = c.y;
      mat[10] = c.z + 1;
      mat[14] = c.w;
      rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
      renderer.getClearColor(clear);
      const alpha = renderer.getClearAlpha();
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(mirror);
      renderer.render(scene, rc);
      renderer.setClearColor(clear, alpha);
      scene.background = background;
      sky.visible = true;
      water.visible = true;
    }
    renderer.setRenderTarget(prev);
    renderer.autoClear = prevAuto;
  }
  return { update, sky, water };
}
