import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { GLSL_NOISE, clamp, smoothstep } from './math.js';
import { SKYLINE } from './atmosphere.js';
import { islandHeight, shoreDistance } from './terrain.js';

// Gerstner waves carry vertices horizontally as well as vertically. The same
// functions run in the fragment shader to reconstruct a fine surface normal.
const WAVES = /* glsl */`
  uniform float uTime;
  uniform float uStorm;
  float waveHeight(vec2 p) {
    float t=uTime;
    float a=mix(.82,2.08,uStorm);
    p+=vec2(sin(p.y*.33+t*.4)+.7*cos(p.x*.19+t*.5),sin(p.x*.22-t*.31));
    p+=uStorm*.86*vec2(sin(dot(p,vec2(.36,.31))-t*.74),cos(dot(p,vec2(.29,-.37))+t*.52));
    float w=sin(dot(p,vec2(.196,.12))-t*1.35)*.25;
    w+=sin(dot(p,vec2(-.32,.49))-t*1.91)*.15;
    w+=sin(dot(p,vec2(.78,.43))-t*2.45)*.075;
    w+=sin(dot(p,vec2(-1.3,.8))-t*3.1)*.033;
    w+=sin(dot(p,vec2(2.1,1.7))-t*4.3)*.018;
    return w*a;
  }
  vec2 waveDrift(vec2 p) {
    float t=uTime;
    return (vec2(.86,.51)*cos(dot(p,vec2(.196,.12))-t*1.35)*.32
      +vec2(-.55,.84)*cos(dot(p,vec2(-.32,.49))-t*1.91)*.17)*mix(.82,2.3,uStorm);
  }
`;

const shader = {
  name: 'HalcyonGerstnerOcean',
  uniforms: {
    color: { value: new THREE.Color() },
    tDiffuse: { value: null },
    textureMatrix: { value: new THREE.Matrix4() },
    uTime: { value: 0 }, uStorm: { value: 0 },
    uDay: { value: 1 }, uSunset: { value: 1 },
    uSun: { value: new THREE.Vector3(-.6, .15, -.7) },
    uLight: { value: new THREE.Vector3(-.6, .15, -.7) },
    uSunColor: { value: new THREE.Color('#ffe5af') },
    uHeight: { value: null },
    uFogColor: { value: new THREE.Color('#d2c8ac') },
    uFogDensity: { value: .0017 },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    uniform sampler2D uHeight;
    varying vec4 vMirror;
    varying vec3 vWorld;
    varying vec2 vOriginal;
    ${WAVES}
    void main(){
      vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      vOriginal=p.xz;
      // The geometric swell tapers off in the shallows, like a breaking wave.
      vec2 huv=clamp(p.xz/100.+.5,0.,1.);
      vec2 enc=texture2D(uHeight,huv).rg;
      float ground=(enc.r+enc.g/255.)*40.-30.;
      float attenuation=mix(.28,1.,smoothstep(0.,5.,-ground));
      p.y+=waveHeight(p.xz)*attenuation;
      p.xz+=waveDrift(p.xz)*attenuation;
      vWorld=p;
      vMirror=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform sampler2D uHeight;
    uniform float uDay,uSunset;
    uniform vec3 uSun,uLight,uSunColor,uFogColor;
    uniform float uFogDensity;
    varying vec4 vMirror;
    varying vec3 vWorld;
    varying vec2 vOriginal;
    ${GLSL_NOISE}
    ${WAVES}
    ${SKYLINE}
    void main(){
      vec2 p=vWorld.xz;
      vec3 hsample=texture2D(uHeight,clamp(vOriginal/100.+.5,0.,1.)).rgb;
      float shore=max(0.,(1.-hsample.b)*12.);
      float ground=(hsample.r+hsample.g/255.)*40.-30.;
      float depth=max(0.,vWorld.y-ground);
      float shallow=1.-smoothstep(.35,10.,shore);
      float attenuation=mix(.28,1.,smoothstep(0.,5.,-ground));
      float e=.10;
      vec2 slope=vec2(waveHeight(p+vec2(e,0))-waveHeight(p-vec2(e,0)),
                     waveHeight(p+vec2(0,e))-waveHeight(p-vec2(0,e)))/(2.*e)*attenuation;
      vec2 micro=vec2(noise2(p*2.9+vec2(uTime*.4,-uTime*.3)),noise2(p*3.2-vec2(uTime*.31,uTime*.28)))-.5;
      vec2 broad=vec2(noise2(p*.45-uTime*.13),noise2(p*.57+uTime*.11))-.5;
      float range=length(cameraPosition-vWorld);
      float detail=1.-smoothstep(105.,315.,range);
      vec2 wind=(broad*.124+micro*.097-slope*.86)*mix(.23,1.,detail);
      vec3 n=normalize(vec3(wind.x,1.,wind.y));
      vec3 eye=normalize(cameraPosition-vWorld);
      float fresnel=.028+.972*pow(1.-clamp(dot(n,eye),0.,1.),5.);
      float lightLevel=mix(.174,1.,uDay)*mix(1.,.52,uStorm);
      vec3 deep=vec3(.013,.062,.082);
      vec3 water=mix(deep,vec3(.036,.143,.141),shallow*.85);
      water=mix(water,vec3(.069,.134,.142),uStorm*.56);
      float swell=noise2(p*.24+vec2(-uTime*.15,uTime*.08));
      water*=lightLevel*(.87+.21*swell+.12*broad.y);
      vec2 uv=vMirror.xy/vMirror.w;
      uv+=n.xz*(.032+.08/max(5.,range));
      vec3 reflection=texture2D(tDiffuse,clamp(uv,vec2(.002),vec2(.998))).rgb;
      vec3 col=mix(water,reflection,clamp(fresnel*.68+.047,0.,.84));
      vec3 halfVector=normalize(eye+uLight);
      float sunGlint=pow(max(dot(n,halfVector),0.),235.);
      float sunHalo=pow(max(dot(n,halfVector),0.),20.);
      col+=uSunColor*(sunGlint*.85+sunHalo*.04)*mix(.12,1.,uDay)*(1.-uStorm*.87);
      // Broken swash at the waterline and an outer line of receding spindrift.
      float surge = noise2(p*.43 - vec2(uTime*.25,uTime*.14));
      float lace = fbm(p*1.8+vec2(.17*uTime,-.19*uTime)+broad*.7);
      float wash = shore - surge*2.32 + sin(shore*2.+uTime*1.6+swell*6.)*.68;
      float apron = 1.-smoothstep(1.,6.,wash);
      col = mix(col,vec3(.14,.32,.31)*lightLevel,apron*(.6+lace*.36));
      float inner = 1.-smoothstep(-.4,2.4+uStorm,wash);
      float outer = 1.-smoothstep(.12,1.23,abs(wash-2.-1.1*sin(uTime*1.1+swell*4.)));
      float foam = smoothstep(.31,.69,lace+.16*inner) * (.86*inner+.61*outer+.26*apron);
      foam += (1.-smoothstep(.12,.65,depth))*.36;
      float crest = smoothstep(.145,.35,waveHeight(p)) * smoothstep(.57,.81,lace+.13*broad.x);
      foam=clamp(foam+crest*(.21+.54*uStorm),0.,.95);
      col=mix(col,vec3(.78,.87,.85)*lightLevel,foam);
      float fog=1.-exp(-pow(range*uFogDensity,1.68));
      col=mix(col,uFogColor,fog*.53);
      col=mix(col,skyline(-eye),smoothstep(130.,605.,length(p)));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

export function createOcean(scene) {
  const size=512, data=new Uint8Array(size*size*4);
  for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
    const px=((x+.5)/size-.5)*100,pz=((z+.5)/size-.5)*100;
    // Let the edge texels reach open water. Otherwise clamped UVs stretch
    // shallow channels at the edge of the terrain into long offshore streaks.
    const fade = 1-smoothstep(44,49.4,Math.max(Math.abs(px),Math.abs(pz)));
    const h=clamp((islandHeight(px,pz)+30)/40)*fade;
    const v=h*255, i=(z*size+x)*4;
    data[i]=Math.floor(v);data[i+1]=Math.round((v-Math.floor(v))*255);data[i+2]=Math.round(clamp(1+shoreDistance(px,pz)/12)*fade*255);data[i+3]=255;
  }
  const heightMap=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  heightMap.minFilter=heightMap.magFilter=THREE.LinearFilter;
  heightMap.generateMipmaps=false; heightMap.needsUpdate=true;
  const geometry=new THREE.PlaneGeometry(1600,1600,256,256);
  const pos=geometry.attributes.position;
  // Concentrate the grid around the island, leaving a continuous horizon.
  for(let i=0;i<pos.count;i++) { const x=pos.getX(i),y=pos.getY(i); pos.setXY(i,Math.sign(x)*(Math.abs(x)/800)**2.25*800,Math.sign(y)*(Math.abs(y)/800)**2.25*800); }
  const ocean=new Reflector(geometry,{textureWidth:768,textureHeight:768,clipBias:.003,shader,multisample:0});
  ocean.rotation.x=-Math.PI/2;
  ocean.position.y=-.02;
  ocean.material.uniforms.uHeight.value=heightMap;
  ocean.name='Gerstner ocean · real planar reflection';
  ocean.frustumCulled=false;
  scene.add(ocean);
  return {mesh:ocean,uniforms:ocean.material.uniforms,heightMap,setQuality(size){ocean.getRenderTarget().setSize(size,size);},dispose(){ocean.dispose();geometry.dispose();heightMap.dispose();}};
}
