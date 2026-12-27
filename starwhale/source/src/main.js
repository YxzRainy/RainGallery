import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createWhale } from './whale.js';
import { createCity } from './city.js';
import { createAtmosphere } from './atmosphere.js';
import { createFlight } from './flight.js';
import { createDreamlands } from './dreamlands.js';
import { DESTINATIONS, nearestDestination } from './world-map.js';
import './styles.css';

const canvas=document.querySelector('#world');
const loading=document.querySelector('#loading');
const error=document.querySelector('#error');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('#retry').addEventListener('click',()=>location.reload());

function showError(message){
  loading.classList.add('ready');error.hidden=false;
  if(message)document.querySelector('#error-message').textContent=message;
}

start().catch(err=>{window.studioLoad?.(1);console.error(err);showError(`请使用支持 WebGL 2 的现代浏览器，并开启硬件加速。${err.message?`（${err.message}）`:''}`);});

async function start(){
  await window.studioStage?.(.14);
  const mobile=innerWidth<681;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:1.75));
  renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.info.autoReset=false;
  renderer.setClearColor('#050c20',1);
  // No network loaders: every surface, light, star and cloud is generated here.
  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2('#07132a',.00155);
  const camera=new THREE.PerspectiveCamera(39,innerWidth/innerHeight,.3,1500);
  const controls=new OrbitControls(camera,canvas);
  controls.target.set(0,4,-5);controls.enableDamping=true;controls.dampingFactor=.045;
  controls.enablePan=false;controls.rotateSpeed=.45;controls.zoomSpeed=.75;
  controls.minDistance=52;controls.maxDistance=225;
  controls.minPolarAngle=.17;controls.maxPolarAngle=2.23;
  controls.autoRotate=false;controls.autoRotateSpeed=.2;
  const target=controls.target.clone();
  function homePosition(){
    const aspect=innerWidth/innerHeight;
    // Keep the complete whale and city visible even on portrait screens.
    const fitWidth=104;
    const distance=Math.max(132,fitWidth/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*aspect*.93));
    return new THREE.Vector3(56,33,155).normalize().multiplyScalar(distance).add(target);
  }
  function pilotDistance(){return Math.max(103,84/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*(innerWidth/innerHeight)*.91));}
  function frameCamera(){
    camera.aspect=innerWidth/innerHeight;camera.clearViewOffset();
    if(innerWidth<681)camera.setViewOffset(innerWidth,innerHeight,0,-innerHeight*.02,innerWidth,innerHeight);
    camera.updateProjectionMatrix();
  }
  let lastHome=homePosition();
  camera.position.copy(lastHome);
  controls.maxDistance=Math.max(225,lastHome.distanceTo(target)*1.8);
  frameCamera();controls.update();

  scene.add(new THREE.HemisphereLight('#8cabed','#17213f',.9));
  const moonlight=new THREE.DirectionalLight('#a6cff5',1.6);moonlight.position.set(-25,65,40);scene.add(moonlight);
  const rimlight=new THREE.DirectionalLight('#4999ff',2.34);rimlight.position.set(20,25,-55);scene.add(rimlight);
  const warmFill=new THREE.PointLight('#ffc082',1650,100,2);warmFill.position.set(0,0,12);scene.add(warmFill);
  const whaleGlow=new THREE.PointLight('#168ee8',1500,80,2);whaleGlow.position.set(-6,19,5);scene.add(whaleGlow);

  const atmosphere=createAtmosphere(THREE,{mobile});
  await window.studioStage?.(.32);
  const city=createCity(THREE);
  const dreamlands=createDreamlands(THREE,{mobile});
  await window.studioStage?.(.56);
  const whale=createWhale(THREE,{mobile});
  const flight=createFlight(THREE);
  whale.group.scale.setScalar(1.34);
  scene.add(atmosphere.group,city.group,dreamlands.group,whale.trailGroup,whale.group);

  await window.studioStage?.(.74);
  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.54,.56,.9);
  composer.addPass(bloom);
  const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uTime:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime;varying vec2 vUv;
      void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
      vec2 uv=vUv*(1.-vUv.yx);float vignette=pow(16.*uv.x*uv.y,.16);c*=mix(.78,1.,vignette);
      float grain=fract(sin(dot(vUv+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5;
      c+=grain*.0018;gl_FragColor=vec4(c,1.);}`});
  composer.addPass(grade);composer.addPass(new OutputPass());

  const orbitButton=document.querySelector('#orbit');
  const pilotButton=document.querySelector('#pilot');
  const flightHud=document.querySelector('#flight-hud');
  const touchFlight=document.querySelector('#touch-flight');
  const speedLabel=document.querySelector('#speed');
  const regionLabel=document.querySelector('#flight-region');
  const landmarkButtons=[...document.querySelectorAll('[data-destination]')];
  const resetButton=document.querySelector('#reset');
  const hideButton=document.querySelector('#hide');
  const showButton=document.querySelector('#show');
  const announcement=document.querySelector('#announcement');
  const interfacePanels=[...document.querySelectorAll('.masthead,.story,.scene-note,.bottom-bar,#flight-hud,#touch-flight')];
  let hidden=false,resetAnimation=null,time=0,frames=0,previous=performance.now(),active=true;
  let followYaw=0,cameraTransition=0,manualCameraUntil=0,measuredSpeed=0,landmarkView=null;
  const cameraOffset=new THREE.Vector3(),nextTarget=new THREE.Vector3(),targetShift=new THREE.Vector3(),previousFlightPosition=new THREE.Vector3();
  const keyboardHeld=new Set();
  const flightCodes=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight']);
  function clearHeldKeys(){
    flight.clearInput();keyboardHeld.clear();
    for(const button of document.querySelectorAll('[data-flight-key]'))button.classList.remove('held');
  }
  function setPilot(value,announce=true){
    const next=!!value;
    if(next===flight.state.active)return;
    flight.setActive(next);document.body.classList.toggle('piloting',next);
    pilotButton.setAttribute('aria-pressed',String(next));
    pilotButton.querySelector('span').textContent=next?'正在驾驶':'驾驶巨鲸';
    flightHud.hidden=!next;touchFlight.hidden=!next;resetAnimation=null;cameraTransition=1.8;
    followYaw=flight.state.yaw;
    if(next){controls.autoRotate=false;orbitButton.setAttribute('aria-pressed','false');}
    else {clearHeldKeys();landmarkView=null;}
    frameCamera();
    if(announce)announcement.textContent=next?'已接管巨鲸。W A S D 驾驶，空格上升，Shift 下潜，E 加速。':'已交还自动巡航。';
  }
  function setOrbit(value){
    if(value)setPilot(false,false);
    controls.autoRotate=!!value;orbitButton.setAttribute('aria-pressed',String(controls.autoRotate));
    announcement.textContent=controls.autoRotate?'自动环绕已开启。拖动可暂停。':'自动环绕已暂停。';
  }
  function resetView(){
    setPilot(false,false);flight.reset();whale.resetTrail();clearHeldKeys();followYaw=0;cameraTransition=0;
    resetAnimation={start:performance.now(),from:camera.position.clone(),to:homePosition(),target:controls.target.clone()};
    setOrbit(false);announcement.textContent='已回到初始视角。';
  }
  function travelTo(destination){
    if(!destination)return;
    setPilot(true,false);clearHeldKeys();flight.goTo(destination.position,destination.yaw);whale.resetTrail();
    controls.autoRotate=false;orbitButton.setAttribute('aria-pressed','false');
    const landmark=dreamlands.landmarks.find(l=>l.id===destination.id);
    const object=landmark?landmark.group:city.group;object.updateWorldMatrix(true,true);
    const bounds=new THREE.Box3().setFromObject(object);
    const heading=new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP,destination.yaw);
    for(const x of [-31,40])for(const y of [-13,13])for(const z of [-19,19])bounds.expandByPoint(new THREE.Vector3(x,y,z).applyQuaternion(heading).add(flight.state.position));
    const center=bounds.getCenter(new THREE.Vector3());landmarkView={center};controls.target.copy(center);
    const views={city:[58,38,112],temple:[60,28,115],flower:[68,55,115],falls:[70,35,130]};
    const back=new THREE.Vector3().fromArray(views[destination.id]).normalize();
    const right=new THREE.Vector3().crossVectors(THREE.Object3D.DEFAULT_UP,back).normalize();
    const up=new THREE.Vector3().crossVectors(back,right),relative=new THREE.Vector3();
    const tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanX=tanY*camera.aspect;
    let distance=135;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      relative.set(x,y,z).sub(center);const depth=relative.dot(back);
      distance=Math.max(distance,depth+Math.abs(relative.dot(right))/(tanX*.88),depth+Math.abs(relative.dot(up))/(tanY*.85));
    }
    cameraOffset.copy(back).multiplyScalar(distance*1.03);
    camera.position.copy(controls.target).add(cameraOffset);followYaw=destination.yaw;
    resetAnimation=null;cameraTransition=0;manualCameraUntil=performance.now()+1500;controls.update();
    announcement.textContent=`已抵达${destination.label}。${destination.description}`;
    canvas.focus({preventScroll:true});
  }
  function setHidden(value){
    hidden=!!value;document.body.classList.toggle('scene-only',hidden);showButton.hidden=!hidden;
    for(const panel of interfacePanels){panel.inert=hidden;panel.setAttribute('aria-hidden',String(hidden));}
    if(hidden)canvas.focus({preventScroll:true});else hideButton.focus({preventScroll:true});
    announcement.textContent=hidden?'界面已隐藏。按 H 或右下角按钮恢复。':'界面已显示。';
  }
  orbitButton.addEventListener('click',()=>setOrbit(!controls.autoRotate));
  pilotButton.addEventListener('click',()=>{setPilot(!flight.state.active);canvas.focus({preventScroll:true});});
  for(const button of landmarkButtons)button.addEventListener('click',()=>travelTo(DESTINATIONS.find(d=>d.id===button.dataset.destination)));
  resetButton.addEventListener('click',resetView);
  document.querySelector('#wordmark').addEventListener('click',e=>{e.preventDefault();resetView();});
  hideButton.addEventListener('click',()=>setHidden(true));showButton.addEventListener('click',()=>setHidden(false));
  controls.addEventListener('start',()=>{resetAnimation=null;cameraTransition=0;manualCameraUntil=performance.now()+4500;if(controls.autoRotate)setOrbit(false);});
  controls.addEventListener('end',()=>{manualCameraUntil=performance.now()+4500;});
  addEventListener('keydown',e=>{
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target?.isContentEditable)return;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(flightCodes.has(e.code)){
      // Space still activates a focused button; flight keys work immediately elsewhere.
      if(e.code==='Space'&&!flight.state.active&&(e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement))return;
      keyboardHeld.add(e.code);
      if(e.code.startsWith('Shift')&&!flight.state.active)return;
      if(landmarkView){landmarkView=null;cameraTransition=1.8;}
      e.preventDefault();setPilot(true);
      for(const code of keyboardHeld)flight.keys.add(code);
      if(e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement)canvas.focus({preventScroll:true});
      resetAnimation=null;return;
    }
    if(e.ctrlKey||e.altKey||e.repeat)return;
    const key=e.key.toLowerCase();
    if(['1','2','3','4'].includes(key)){e.preventDefault();travelTo(DESTINATIONS.find(d=>d.key===key));return;}
    if(key==='f')setPilot(!flight.state.active);
    if(key==='o')setOrbit(!controls.autoRotate);
    if(key==='r')resetView();
    if(key==='h')setHidden(!hidden);
    if(key==='escape'){if(hidden)setHidden(false);if(flight.state.active)setPilot(false);}
    if(['+','=','-','_'].includes(key)){
      e.preventDefault();resetAnimation=null;setOrbit(false);
      const spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if(key==='+'||key==='=')spherical.radius*=.94;if(key==='-'||key==='_')spherical.radius*=1.06;
      spherical.phi=THREE.MathUtils.clamp(spherical.phi,controls.minPolarAngle,controls.maxPolarAngle);
      spherical.radius=THREE.MathUtils.clamp(spherical.radius,controls.minDistance,controls.maxDistance);
      camera.position.setFromSpherical(spherical).add(controls.target);controls.update();
    }
  });
  addEventListener('keyup',e=>{if(flightCodes.has(e.code)){const consumed=flight.keys.has(e.code);keyboardHeld.delete(e.code);flight.keys.delete(e.code);if(e.code==='Space'&&consumed)e.preventDefault();}});
  addEventListener('blur',clearHeldKeys);
  for(const button of document.querySelectorAll('[data-flight-key]')){
    const release=e=>{flight.keys.delete(button.dataset.flightKey);button.classList.remove('held');if(e?.cancelable)e.preventDefault();};
    button.addEventListener('pointerdown',e=>{e.preventDefault();setPilot(true);if(landmarkView){landmarkView=null;cameraTransition=1.8;}flight.keys.add(button.dataset.flightKey);button.classList.add('held');button.setPointerCapture(e.pointerId);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,release);
  }
  addEventListener('resize',()=>{
    const wasHome=camera.position.distanceTo(lastHome)<3;
    lastHome=homePosition();controls.maxDistance=Math.max(225,lastHome.distanceTo(target)*1.8);
    renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);frameCamera();
    if(wasHome&&!flight.state.active)camera.position.copy(lastHome);
    resetAnimation=null;controls.update();
  });
  document.addEventListener('visibilitychange',()=>{active=!document.hidden;previous=performance.now();if(!active)clearHeldKeys();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);showError('图形上下文已中断。点击重新载入，即可重新展开星海。');});

  // Lightweight inspection hook for checking the live scene; no controls added to UI.
  window.__starwhale={scene,camera,controls,renderer,composer,whale,city,dreamlands,atmosphere,flight,get time(){return time;},get frames(){return frames;}};
  renderer.setAnimationLoop(now=>{
    if(!active)return;
    const dt=Math.min((now-previous)/1000,.05);previous=now;
    time+=dt*(reducedMotion?.55:1);
    previousFlightPosition.copy(flight.state.position);flight.update(dt,time);
    if(dt>0)measuredSpeed=THREE.MathUtils.lerp(measuredSpeed,flight.state.position.distanceTo(previousFlightPosition)/dt,1-Math.exp(-dt*5));
    if(resetAnimation){
      const p=Math.min(1,(performance.now()-resetAnimation.start)/(reducedMotion?100:1450));
      const ease=p*p*(3-2*p);
      camera.position.lerpVectors(resetAnimation.from,resetAnimation.to,ease);
      controls.target.lerpVectors(resetAnimation.target,target,ease);
      if(p===1)resetAnimation=null;
    }
    else {
      const pose=flight.state;
      if(pose.active){nextTarget.copy(pose.position);if(landmarkView)nextTarget.copy(landmarkView.center);else nextTarget.x-=2;}
      else nextTarget.set(target.x+pose.position.x*.22,target.y+(pose.position.y-23)*.18,target.z+pose.position.z*.2);
      targetShift.copy(nextTarget).sub(controls.target).multiplyScalar(1-Math.exp(-dt*(pose.active?3.6:1.3)));
      camera.position.add(targetShift);controls.target.add(targetShift);
      if(pose.active&&!landmarkView&&performance.now()>manualCameraUntil){
        const turn=THREE.MathUtils.euclideanModulo(pose.yaw-followYaw+Math.PI,Math.PI*2)-Math.PI;
        const step=turn*(1-Math.exp(-dt*1.9));followYaw+=step;
        cameraOffset.copy(camera.position).sub(controls.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP,step);
        camera.position.copy(controls.target).add(cameraOffset);
      }else followYaw=pose.yaw;
      if(cameraTransition>0){
        cameraTransition=Math.max(0,cameraTransition-dt);
        cameraOffset.copy(camera.position).sub(controls.target);
        const desired=pose.active?pilotDistance():lastHome.distanceTo(target);
        const distance=THREE.MathUtils.lerp(cameraOffset.length(),desired,1-Math.exp(-dt*2));
        camera.position.copy(controls.target).add(cameraOffset.setLength(distance));
      }
    }
    controls.update(dt);whale.update(time,dt,camera,flight.state);city.update(time);dreamlands.update(time);atmosphere.update(time,camera);
    whaleGlow.position.copy(whale.group.position);whaleGlow.position.x-=6;whaleGlow.position.y-=4;whaleGlow.position.z+=5;
    if(frames%6===0){
      speedLabel.textContent=measuredSpeed.toFixed(1);
      canvas.dataset.position=flight.state.position.toArray().map(n=>n.toFixed(2)).join(',');
      canvas.dataset.yaw=flight.state.yaw.toFixed(3);canvas.dataset.piloting=String(flight.state.active);
      canvas.dataset.flex=whale.rig.diagnostics.tailLag.toFixed(3);
      canvas.dataset.pitch=flight.state.pitch.toFixed(3);
      canvas.dataset.headYaw=whale.rig.diagnostics.headYaw.toFixed(3);
      canvas.dataset.headPitch=whale.rig.diagnostics.headPitch.toFixed(3);
      canvas.dataset.frame=String(frames);
      const nearest=nearestDestination(flight.state.position);
      regionLabel.textContent=nearest?.label||'星海深处';canvas.dataset.landmark=nearest?.id||'open-sky';
      for(const button of landmarkButtons)button.setAttribute('aria-pressed',String(button.dataset.destination===nearest?.id));
    }
    grade.uniforms.uTime.value=time;
    renderer.info.reset();composer.render();frames++;
    if(frames===1){window.studioLoad?.(1);loading.classList.add('ready');document.body.classList.add('loaded');}
    if(frames%180===0){canvas.dataset.frames=String(frames);canvas.dataset.time=time.toFixed(2);canvas.dataset.drawCalls=String(renderer.info.render.calls);}
  });
}
