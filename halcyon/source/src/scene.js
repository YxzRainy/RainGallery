import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createCottage } from './cottage.js';
import { createIsland, BLADE_LAYER } from './island.js';
import { createLighthouse } from './lighthouse.js';
import { createOcean } from './ocean.js';
import { createAtmosphere } from './atmosphere.js';
import { clamp, random } from './math.js';
import { islandHeight, BEACON, COTTAGE } from './terrain.js';

const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));
const gradeShader={
  uniforms:{tDiffuse:{value:null},uTime:{value:0}},
  vertexShader:/* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:/* glsl */`
    uniform sampler2D tDiffuse;uniform float uTime;varying vec2 vUv;
    void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
      vec2 p=(vUv-.5)*vec2(1.,.8);float vignette=1.-dot(p,p)*.21;
      float luminance=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(luminance),c,.89)*vignette;
      c*=mix(vec3(.85,.96,1.05),vec3(1.06,1.01,.94),smoothstep(0.,.86,luminance));
      // Restrained film grain, well below the shoreline detail.
      float grain=fract(sin(dot(vUv,vec2(12.9898,78.233))+mod(uTime,100.)*9.)*43758.5453)-.5;
      c+=grain*.0018;gl_FragColor=vec4(max(c,0.),1.);
    }
  `,
};

function createBirds(scene){
  const count=3,geometry=new THREE.BufferGeometry();
  // Wings curve in the vertex shader; the body is a narrow, central triangle.
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.23,-.5,.03,-.12,-.88,0,-.05,0,0,.23,-.88,0,-.05,-.35,0,.12,0,0,.23,.88,0,-.05,.5,.03,-.12,0,0,.23,.35,0,.12,.88,0,-.05,0,0,.3,-.06,0,-.15,.06,0,-.15],3));
  const uniforms={uTime:{value:0},uDay:{value:1}};
  const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:/* glsl */`
    uniform float uTime;varying float vBody;
    void main(){vec3 p=position;float phase=instanceMatrix[3].x*.3;float flap=sin(uTime*3.3+phase);p.y+=abs(p.x)*flap*.38;vBody=abs(p.x);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}
  `,fragmentShader:/* glsl */`uniform float uDay;varying float vBody;void main(){gl_FragColor=vec4(mix(vec3(.12,.16,.20),vec3(.76,.76,.66),uDay)*(1.-vBody*.4),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
  const birds=new THREE.InstancedMesh(geometry,material,count);birds.frustumCulled=false;scene.add(birds);const o=new THREE.Object3D(),rand=random(33),parameters=Array.from({length:count},()=>({radius:28+rand()*14,height:14+rand()*6,phase:rand()*6.28,speed:.04+rand()*.04}));
  return {update(time,day,storm){uniforms.uTime.value=time;uniforms.uDay.value=day;birds.visible=storm<.75;for(let i=0;i<count;i++){const p=parameters[i],a=p.phase+time*p.speed;o.position.set(Math.cos(a)*p.radius,p.height+Math.sin(time*.35+i)*.7,Math.sin(a)*p.radius-6);o.rotation.set(0,-a-Math.PI/2,Math.sin(time*.5+i)*.08);o.scale.setScalar(.71);o.updateMatrix();birds.setMatrixAt(i,o.matrix);}birds.instanceMatrix.needsUpdate=true;}};
}

export class IslandExperience {
  static async create(container,progress){
    const experience=new IslandExperience(container);
    try{await experience.initialize(progress);return experience;}catch(error){experience.dispose();throw error;}
  }
  constructor(container){
    this.container=container;this.hour=16.1;this.weather='sunny';this.autoTime=!matchMedia('(prefers-reduced-motion: reduce)').matches;this.paused=false;this.elapsed=0;this.cameraPreset='island';this.quality='auto';this.disposed=false;this.onFrame=()=>{};this.onCameraChange=()=>{};this.onContextLost=()=>{};this.fps=60;this.pixelRatio=1.5;this.flight=null;this.frames=0;this.fpsElapsed=0;this.lastQualityCheck=0;this.lastEnvironmentRefresh=0;this.captureRequest=null;this.shadowRefresh=0;
  }
  async initialize(progress){
    progress(8,'正在唤醒海面…');await nextPaint();
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
    const renderer=this.renderer;
    renderer.setSize(this.container.clientWidth,this.container.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.87;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    renderer.domElement.setAttribute('aria-hidden','true');this.container.appendChild(renderer.domElement);
    this.focusScene=()=>this.container.focus({preventScroll:true});renderer.domElement.addEventListener('pointerdown',this.focusScene);
    this.contextLost=e=>{e.preventDefault();cancelAnimationFrame(this.raf);this.onContextLost();};renderer.domElement.addEventListener('webglcontextlost',this.contextLost);
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(43,this.container.clientWidth/this.container.clientHeight,.15,2000);
    this.controls=new OrbitControls(this.camera,renderer.domElement);const controls=this.controls;
    controls.enableDamping=true;controls.dampingFactor=.055;controls.minDistance=4;controls.maxDistance=310;controls.minPolarAngle=.13;controls.maxPolarAngle=Math.PI/2-.065;controls.panSpeed=.6;controls.rotateSpeed=.55;controls.zoomSpeed=.7;controls.screenSpacePanning=false;controls.autoRotateSpeed=.23;controls.maxTargetRadius=46;controls.cursor.set(0,7,0);controls.listenToKeyEvents(this.container);
    controls.addEventListener('start',()=>{this.flight=null;this.cameraPreset=null;this.onCameraChange(null);});
    this.setCamera('island',true);
    this.atmosphere=createAtmosphere(this.scene,renderer);
    this.atmosphere.update(0,1/60,this.hour,this.weather,this.camera);
    progress(22,'正在塑造海岸…');await nextPaint();
    this.vegetation=createIsland(this.scene);
    progress(48,'正在点亮守塔人的窗…');await nextPaint();
    this.lighthouse=createLighthouse(this.scene);
    this.ocean=createOcean(this.scene);
    // The cliff hides the short grass in the reflection. Keep the continuous
    // turf surface there, and draw individual blades only for the main camera.
    this.camera.layers.enable(BLADE_LAYER);
    this.ocean.mesh.getReflectionCamera(this.camera).layers.disable(BLADE_LAYER);
    this.birds=createBirds(this.scene);
    this.cottage=createCottage(this.scene);
    progress(69,'正在收集落日的光…');await nextPaint();
    this.atmosphere.updateEnvironment(0,true);
    const w=this.container.clientWidth,h=this.container.clientHeight;
    const renderTarget=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:2});
    this.composer=new EffectComposer(renderer,renderTarget);
    this.renderPass=new RenderPass(this.scene,this.camera);this.composer.addPass(this.renderPass);
    this.bloom=new UnrealBloomPass(new THREE.Vector2(w,h),.25,.6,1.05);this.composer.addPass(this.bloom);
    this.grade=new ShaderPass(gradeShader);this.composer.addPass(this.grade);this.outputPass=new OutputPass();this.composer.addPass(this.outputPass);
    this.setQuality('auto');
    progress(83,'海风即将抵达…');await nextPaint();
    if(renderer.compileAsync)await renderer.compileAsync(this.scene,this.camera);
    this.update(0);this.composer.render();
    progress(100,'欢迎来到别处。');await nextPaint();
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.container);
    this.lastTime=performance.now();this.raf=requestAnimationFrame(t=>this.animate(t));
  }
  preset(name){
    const aspect=this.container.clientWidth/this.container.clientHeight;
    const presets={
      island:{position:[24,43,80],target:[1.25,5.6,0]},
      shore:{position:[-22,12.4,15.35],target:[COTTAGE.x+4.4,COTTAGE.level+2.9,COTTAGE.z-1.55]},
      lighthouse:{position:[11,15.5,15],target:[BEACON.x,BEACON.level+3.25,BEACON.z]}
    };
    const p=presets[name]||presets.island;
    const target=new THREE.Vector3(...p.target),position=new THREE.Vector3(...p.position);
    if(name==='island') {
      // Turn down the island's long axis on phones. Keep both shores inside
      // the frame, with a little water on each side at every aspect ratio.
      const portrait=aspect<.85;
      if (portrait) {
        target.set(-3.7,5.4,0);
        position.set(-117,106,65);
      } else {
        position.y+=clamp((1.55-aspect)*1.4)*9;
      }
      const fov=portrait?55:43;
      const minimum=(portrait?37.4:53.5)/(Math.tan(fov*Math.PI/360)*aspect);
      const offset=position.sub(target);
      const distance=Math.max(portrait?95:offset.length(),minimum);
      offset.setLength(Math.min(305,distance)).add(target);
    } else if (name==='shore' && aspect<1.08) {
      position.set(-26.5,13.3,10.25);
      target.set(COTTAGE.x+2.1,COTTAGE.level+3.3,COTTAGE.z-.48);
      if (aspect<.42) position.sub(target).multiplyScalar(.42/aspect).add(target);
    } else if(aspect<.85)position.sub(target).multiplyScalar(1.04).add(target);
    return {position,target};
  }
  setCamera(name,immediate=false){
    const p=this.preset(name);this.cameraPreset=name;
    if(immediate){this.camera.position.copy(p.position);this.controls.target.copy(p.target);this.controls.update();this.flight=null;}
    else this.flight={fromPosition:this.camera.position.clone(),fromTarget:this.controls.target.clone(),toPosition:p.position,toTarget:p.target,elapsed:0,duration:1.8};
    this.onCameraChange(name);
  }
  setWeather(weather){
    if(!['sunny','storm','night'].includes(weather))return;
    this.weather=weather==='night'?'sunny':weather;
    this.hour=weather==='night'?22:weather==='storm'?14.5:16.1;
    this.environmentDirty=true;
  }
  setTime(hour){this.hour=clamp(Number(hour),0,24);this.environmentDirty=true;}
  setQuality(quality){
    this.quality=quality;const dpr=devicePixelRatio||1;
    this.pixelRatio=quality==='cinema'?Math.min(dpr,2):quality==='smooth'?Math.min(dpr,1):Math.min(dpr,this.container.clientWidth<761?1.3:1.5);
    this.bloom.enabled=quality!=='smooth';
    this.vegetation.setQuality(quality);
    this.ocean.setQuality(quality==='cinema'?1024:quality==='smooth'?384:768);
    const mapSize=quality==='cinema'?4096:quality==='smooth'?1024:2048,shadow=this.atmosphere.sun.shadow;
    if(shadow.mapSize.x!==mapSize){shadow.mapSize.set(mapSize,mapSize);shadow.map?.dispose();shadow.map=null;}
    this.renderer.shadowMap.needsUpdate=true;this.resize();
  }
  resize(){
    if(!this.composer||this.disposed)return;
    const width=this.container.clientWidth,height=this.container.clientHeight;if(!width||!height)return;
    const aspect=width/height,mobile=aspect<.85;
    this.camera.aspect=aspect;this.camera.fov=mobile?55:43;this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setSize(width,height);this.composer.setPixelRatio(this.pixelRatio);this.composer.setSize(width,height);
    if(this.lastAspect!==aspect&&this.cameraPreset)this.setCamera(this.cameraPreset,true);
    this.lastAspect=aspect;
  }
  update(dt){
    const simulationDelta=this.paused?0:dt;
    this.elapsed+=simulationDelta;if(this.autoTime&&!this.paused)this.hour=(this.hour+simulationDelta*.0067)%24;
    if(this.flight){const f=this.flight;f.elapsed+=dt;const t=clamp(f.elapsed/f.duration),ease=t<.5?4*t*t*t:1-(-2*t+2)**3/2;this.camera.position.lerpVectors(f.fromPosition,f.toPosition,ease);this.controls.target.lerpVectors(f.fromTarget,f.toTarget,ease);if(t===1)this.flight=null;}
    this.controls.update(dt);
    // Keep panning and low-angle orbits above the sea, and on the island.
    this.camera.position.y=Math.max(1.3,islandHeight(this.camera.position.x,this.camera.position.z)+.85,this.camera.position.y);
    this.controls.target.y=clamp(this.controls.target.y,.2,22);
    const state=this.atmosphere.update(this.elapsed,dt,this.hour,this.weather,this.camera);
    this.cottage.update(this.elapsed,state);
    this.vegetation.update(this.elapsed,state.storm);this.lighthouse.update(this.elapsed,Math.max(state.night,state.sunset*.65),state.storm);this.birds.update(this.elapsed,state.day,state.storm);
    const u=this.ocean.uniforms;u.uTime.value=this.elapsed;u.uStorm.value=state.storm;u.uDay.value=state.day;u.uSunset.value=state.sunset;u.uSun.value.copy(state.sun);u.uLight.value.copy(state.light);u.uSunColor.value.copy(state.sunColor);u.uFogColor.value.copy(state.fog);u.uFogDensity.value=this.scene.fog.density;
    this.grade.uniforms.uTime.value=this.elapsed;
    this.shadowRefresh+=dt;
    if(this.shadowRefresh>(this.quality==='cinema'?1/60:.095)||this.environmentDirty){this.renderer.shadowMap.needsUpdate=true;this.shadowRefresh=0;}
    // Refresh the procedural lighting probe sparingly, without rendering the island.
    if(this.elapsed-this.lastEnvironmentRefresh>10 || (this.environmentDirty && (this.paused || this.elapsed-this.lastEnvironmentRefresh>.8))){
      this.atmosphere.updateEnvironment(this.elapsed,true);this.lastEnvironmentRefresh=this.elapsed;this.environmentDirty=false;
    }
    this.onFrame({hour:this.hour,weather:this.weather,night:state.night,storm:state.storm,fps:this.fps,paused:this.paused,autoTime:this.autoTime});
  }
  animate(now){
    if(this.disposed)return;
    const frameDelta=(now-this.lastTime)/1000,dt=Math.min(frameDelta,.06);this.lastTime=now;
    this.update(dt);this.composer.render();
    if(frameDelta<.5){this.frames++;this.fpsElapsed+=frameDelta;}else{this.frames=0;this.fpsElapsed=0;}
    if(this.fpsElapsed>=1){this.fps=Math.round(this.frames/this.fpsElapsed);this.frames=0;this.fpsElapsed=0;}
    if(this.quality==='auto'&&this.elapsed>this.lastQualityCheck+6){
      this.lastQualityCheck=this.elapsed;
      if(this.fps<35&&this.pixelRatio>.8){
        this.pixelRatio=Math.max(.8,this.pixelRatio-.2);
        this.resize();
        if(this.pixelRatio<1){this.bloom.enabled=false;this.vegetation.setQuality('smooth');}
      }
    }
    if(this.captureRequest){const resolve=this.captureRequest;this.captureRequest=null;this.renderer.domElement.toBlob(resolve,'image/png');}
    this.raf=requestAnimationFrame(t=>this.animate(t));
  }
  async capture(){return new Promise(resolve=>{this.captureRequest=resolve;});}
  dispose(){
    if(this.disposed)return;this.disposed=true;cancelAnimationFrame(this.raf);this.resizeObserver?.disconnect();this.controls?.dispose();
    this.scene?.traverse(object=>{if(object.isInstancedMesh)object.dispose();if(object.isMesh||object.isLineSegments){object.geometry?.dispose();for(const m of Array.isArray(object.material)?object.material:[object.material]){for(const value of Object.values(m||{}))if(value?.isTexture)value.dispose();m?.dispose();}object.customDepthMaterial?.dispose();}});
    this.ocean?.dispose();this.atmosphere?.dispose();this.bloom?.dispose();this.grade?.dispose();this.outputPass?.dispose();this.composer?.dispose();
    if(this.renderer){this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);this.renderer.domElement.removeEventListener('pointerdown',this.focusScene);this.renderer.dispose();this.renderer.domElement.remove();}
  }
}
