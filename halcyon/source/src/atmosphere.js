import * as THREE from 'three';
import { GLSL_NOISE, random, smoothstep, mix, clamp } from './math.js';

// Shared with the ocean so the plane edge fades into the same marine haze
// from every camera height, including the low headland view.
export const SKYLINE = /* glsl */`
  vec3 skyline(vec3 rd) {
    vec3 tint = mix(vec3(.49,.61,.70),vec3(.98,.39,.15),uSunset*.84);
    vec3 haze = mix(vec3(.047,.082,.14),tint,uDay);
    haze = mix(haze,vec3(.26,.32,.355),uStorm*.92);
    float sd = max(0.,dot(rd,uSun));
    haze += vec3(1.,.62,.28)*(.24*pow(sd,12.)+.55*pow(sd,65.))*uSunset*(1.-uStorm);
    return haze;
  }`;

const skyVertex=/* glsl */`varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyFragment=/* glsl */`
  uniform vec3 uSun,uMoon;
  uniform float uTime,uDay,uStorm,uSunset;
  varying vec3 vWorld;
  ${GLSL_NOISE}
  ${SKYLINE}
  void main(){
    vec3 rd=normalize(vWorld-cameraPosition);
    float elevation=max(rd.y,0.);
    float haze=pow(1.-elevation,4.35);
    vec3 zenith=mix(vec3(.11,.195,.31),vec3(.085,.24,.415),1.-uSunset*.7);
    vec3 horizon=mix(vec3(.49,.61,.7),vec3(.98,.32,.115),uSunset*.88);
    vec3 daySky=mix(zenith,horizon,haze);
    vec3 nightSky=mix(vec3(.008,.016,.045),vec3(.047,.082,.14),haze);
    vec3 sky=mix(nightSky,daySky,uDay);
    sky=mix(sky,mix(vec3(.12,.17,.21),vec3(.37,.43,.44),haze),uStorm*.92);
    float sd=max(dot(rd,uSun),0.);
    float sunDisc=smoothstep(.99965,.99984,sd);
    float sunGlow=pow(sd,12.)*.24+pow(sd,65.)*.55;
    sky+=vec3(1.,.59,.23)*(sunGlow*uSunset+.10*pow(sd,24.))*uDay*(1.-uStorm*.94);
    sky+=mix(vec3(1.,.66,.29),vec3(1.,.94,.71),1.-uSunset)*sunDisc*5.*smoothstep(-.06,.01,uSun.y)*(1.-uStorm);
    // A drifting, multi-scale cloud layer. Directional density sampling gives
    // soft silver linings and lit edges without any bitmap sky or sprites.
    vec2 cp=rd.xz/(max(rd.y,.01)+.23)*2.15+vec2(uTime*.011,uTime*.004);
    float density=fbm(cp)+noise2(cp*3.2)*.07 + fbm(cp*vec2(5.,10.))*.12;
    float coverage=mix(.54,.33,uStorm);
    float cloud=smoothstep(coverage,coverage+.185,density)*smoothstep(.006,.126,rd.y);
    float lit=fbm(cp+normalize(uSun.xz)*.16);
    float shade=clamp((density-lit)*3.8+.62,0.,1.);
    vec3 cloudDay=mix(vec3(.32,.38,.40),vec3(.90,.88,.75),shade);
    cloudDay=mix(cloudDay,vec3(1.,.46,.225),uSunset*.59);
    vec3 cloudNight=mix(vec3(.025,.04,.075),vec3(.105,.14,.19),shade);
    vec3 cloudColor=mix(cloudNight,cloudDay,uDay);
    cloudColor=mix(cloudColor,mix(vec3(.10,.14,.17),vec3(.34,.38,.39),shade),uStorm*.89);
    sky=mix(sky,cloudColor,cloud*.76);
    // Stable spherical coordinates prevent stars from sticking to the camera.
    vec2 starUV=vec2(atan(rd.z,rd.x),asin(clamp(rd.y,-1.,1.)))*vec2(260.,320.);
    vec2 starCell=floor(starUV);vec2 starLocal=fract(starUV)-.5;
    float starHash=hash21(starCell);
    float star=smoothstep(.994,1.,starHash)*exp(-dot(starLocal,starLocal)*90.);
    star*=.65+.35*sin(uTime*.8+starHash*80.);
    sky+=vec3(.75,.84,1.)*star*(1.-uDay)*(1.-cloud)*(1.-uStorm)*3.*smoothstep(0.,.15,rd.y);
    float md=max(dot(rd,uMoon),0.);
    float moon=smoothstep(.99963,.99981,md);
    sky+=vec3(.76,.86,1.)*(moon*2.3+pow(md,130.)*.08)*(1.-uDay)*(1.-cloud*.9)*(1.-uStorm);
    sky=mix(skyline(rd),sky,smoothstep(.001,.06,rd.y));
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createAtmosphere(scene,renderer){
  const uniforms={uTime:{value:0},uSun:{value:new THREE.Vector3()},uMoon:{value:new THREE.Vector3(-.4,.6,-.65).normalize()},uDay:{value:1},uSunset:{value:1},uStorm:{value:0}};
  const skyMaterial=new THREE.ShaderMaterial({uniforms,vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1400,32,16),skyMaterial);sky.name='Procedural atmosphere, clouds and stars';sky.frustumCulled=false;scene.add(sky);
  const hemisphere=new THREE.HemisphereLight(0xe6f3ed,0x667c67,2.1);scene.add(hemisphere);
  const sun=new THREE.DirectionalLight(0xffe1ad,3.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-47;sun.shadow.camera.right=47;sun.shadow.camera.top=43;sun.shadow.camera.bottom=-43;sun.shadow.camera.near=.5;sun.shadow.camera.far=150;sun.shadow.normalBias=.047;sun.shadow.bias=-.00015;sun.shadow.radius=1.8;scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight(0xa6e4e2,.45);fill.position.set(25,18,35);scene.add(fill);
  scene.fog=new THREE.FogExp2(0xd8c6aa,.0017);
  const lightning=new THREE.PointLight(0xd6e6ff,0,250,1);lightning.position.set(-32,38,-35);scene.add(lightning);

  const rand=random(723), count=5000, positions=new Float32Array(count*6), seeds=new Float32Array(count*2);
  for(let i=0;i<count;i++){const x=(rand()-.5)*100,y=rand()*65,z=(rand()-.5)*100;positions.set([x,y,z,x,y,z],i*6);seeds[i*2]=seeds[i*2+1]=rand();}
  const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));rainGeometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,1));
  const rainUniforms={uTime:{value:0},uOpacity:{value:0},uCamera:{value:new THREE.Vector3()}};
  const rainMaterial=new THREE.ShaderMaterial({uniforms:rainUniforms,transparent:true,depthWrite:false,vertexShader:/* glsl */`
    uniform float uTime;uniform vec3 uCamera;attribute float aSeed;varying float vFade;
    void main(){
      // Wrap the drop as one segment so the two ends cannot separate.
      vec3 p=position;
      float fall = uTime*(21.+aSeed*7.);
      p.y=mod(p.y-fall,65.)-6.;
      p.x=mod(p.x+fall*.24+50.,100.)-50.;
      p.xz+=uCamera.xz;
      p.y+=max(0.,uCamera.y-22.);
      float r=length(p-uCamera);
      vFade=smoothstep(1.,8.,r)*(1.-smoothstep(15.,58.,r));
      if(gl_VertexID%2==1)p+=vec3(.24,-1.,0.)*(.51+aSeed*.56);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
    `,fragmentShader:/* glsl */`uniform float uOpacity;varying float vFade;void main(){gl_FragColor=vec4(.68,.79,.85,uOpacity*vFade*.29);}`});
  const rain=new THREE.LineSegments(rainGeometry,rainMaterial);rain.frustumCulled=false;rain.visible=false;rain.name='Wind-driven rain';scene.add(rain);
  // A branching flash, built once and placed on each lightning strike.
  const boltPoints=[];
  let bx=-30,by=55,bz=-48;
  for(let i=0;i<14;i++){const nx=bx+(rand()-.45)*5,ny=by-4,nz=bz+(rand()-.5)*3;boltPoints.push(bx,by,bz,nx,ny,nz);if(i===5||i===8)boltPoints.push(bx,by,bz,bx+5,by-6,bz+2,bx+5,by-6,bz+2,bx+8,by-11,bz);bx=nx;by=ny;bz=nz;}
  const boltGeometry=new THREE.BufferGeometry();boltGeometry.setAttribute('position',new THREE.Float32BufferAttribute(boltPoints,3));
  const boltMaterial=new THREE.LineBasicMaterial({color:0xd2eaff,transparent:true,opacity:0,toneMapped:false});const bolt=new THREE.LineSegments(boltGeometry,boltMaterial);bolt.visible=false;scene.add(bolt);
  const pmrem=new THREE.PMREMGenerator(renderer);const envScene=new THREE.Scene();const envSky=new THREE.Mesh(sky.geometry,skyMaterial);envScene.add(envSky);
  let envTarget=null,lastEnvironment=-100,storm=0,flash=0,nextFlash=6,wasStorm=false;
  const fogDay=new THREE.Color(),fogNight=new THREE.Color('#233d5b'),fogStorm=new THREE.Color('#63777d');
  const state={day:1,sunset:1,storm:0,night:0,sun:uniforms.uSun.value,light:new THREE.Vector3(),sunColor:new THREE.Color('#ffe5af'),fog:scene.fog.color,flash:0};
  function update(time,dt,hour,weather,camera){
    const angle=(hour-6)/12*Math.PI;
    const elevation=Math.sin(angle);
    const day=smoothstep(-.14,.15,elevation),night=1-day;
    const sunset=(1-smoothstep(.045,.5,elevation))*day;
    const targetStorm=weather==='storm'?1:0;
    storm=mix(storm,targetStorm,1-Math.exp(-dt*1.25));
    uniforms.uSun.value.set(Math.cos(angle)*.87,elevation,Math.cos(angle)*.58-.22).normalize();
    uniforms.uMoon.value.set(-.68+Math.cos(angle)*.1,.14+Math.sin(hour*.1)*.025,-.7).normalize();
    sky.position.copy(camera.position);
    uniforms.uTime.value=time;uniforms.uDay.value=day;uniforms.uSunset.value=sunset;uniforms.uStorm.value=storm;
    sun.target.position.set(0,5,0);
    sun.position.copy(night>.5?uniforms.uMoon.value:uniforms.uSun.value).multiplyScalar(78).add(sun.target.position);
    sun.color.set(night>.5?'#c0d9ff':'#fff0cb').lerp(new THREE.Color('#ffc58d'),sunset*.58);
    sun.intensity=(mix(1.16,3.15,smoothstep(-.03,.32,elevation)))*(1-storm*.82);
    hemisphere.intensity=mix(.82,1.15,day)*(1-storm*.42);hemisphere.color.set(night>.5?'#6c8bb4':'#d3e4e1');
    hemisphere.groundColor.set(night>.5?'#243b54':'#6a8365');fill.color.set(night>.5?'#98c5f3':'#a6e4e2');fill.intensity=mix(.385,.5,day)*(1-storm*.5);
    fogDay.set('#b9cbd2').lerp(new THREE.Color('#dfbca2'),sunset*.7);scene.fog.color.copy(fogNight).lerp(fogDay,day).lerp(fogStorm,storm*.9);scene.fog.density=mix(.00155,.0043,storm)*Math.min(1,104/camera.position.length());
    rain.visible=storm>.015;rainUniforms.uTime.value=time;rainUniforms.uOpacity.value=storm;rainUniforms.uCamera.value.copy(camera.position);
    if(targetStorm&&!wasStorm)nextFlash=time+3.5;wasStorm=targetStorm;
    if(storm>.7&&time>nextFlash){flash=1;nextFlash=time+6+rand()*13;bolt.position.x=(rand()-.5)*40;}
    flash=Math.max(0,flash-dt*2.9);const flicker=flash>0?flash*(.4+.6*Math.abs(Math.sin(time*47))):0;
    lightning.intensity=flicker*190;bolt.visible=flicker>.04;boltMaterial.opacity=flicker;state.flash=flicker;
    state.day=day;state.night=night;state.sunset=sunset;state.storm=storm;state.light.copy(night>.5?uniforms.uMoon.value:uniforms.uSun.value);state.sunColor.copy(sun.color);
    return state;
  }
  function updateEnvironment(time,force=false){
    if(!force&&time-lastEnvironment<8)return;
    lastEnvironment=time;const previous=envTarget;
    envTarget=pmrem.fromScene(envScene,.06,.1,1600,{size:128});scene.environment=envTarget.texture;
    previous?.dispose();
  }
  return {update,updateEnvironment,state,sky,sun,hemisphere,rain,dispose(){envTarget?.dispose();pmrem.dispose();sky.geometry.dispose();skyMaterial.dispose();rainGeometry.dispose();rainMaterial.dispose();boltGeometry.dispose();boltMaterial.dispose();}};
}
