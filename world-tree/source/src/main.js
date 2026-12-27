import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createIsland } from './island.js';
import { createWorldTree } from './tree.js';
import { createWaterfalls } from './water.js';
import { createAtmosphere } from './atmosphere.js';
import { createDetails } from './details.js';
import { createLife } from './life.js';
import { villageViews, home, PREVIEW_SECONDS } from './views.js';
import { createResidents } from './villagers.js';
import { createSoundscape } from './soundscape.js';
import './styles.css';

const byId = id => document.getElementById(id);
const canvas = byId('world');
const loading = byId('loading');
const error = byId('error');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function showError(message) {
  window.studioLoad?.(1);loading.classList.add('hidden');
  error.hidden = false;
  if (message) byId('error-detail').textContent = message;
}

init().catch(err => {
  console.error(err);
  showError('请使用支持 WebGL 2 的现代浏览器，并开启硬件加速。' + (err.message ? `（${err.message}）` : ''));
});

// Let the browser paint the surrounding gallery and handle input between builds.
function yieldToBrowser() { return globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)); }

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#d3e4dc', .0024);
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .5, 1100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .055;
  controls.enablePan = false;
  controls.rotateSpeed = .5;
  controls.zoomSpeed = .8;
  controls.minDistance = 17;
  controls.maxDistance = 175;
  controls.minPolarAngle = .12;
  controls.maxPolarAngle = 1.94;
  controls.autoRotateSpeed = .24;
  controls.target.set(0, 4.4, 0);

  const mobile = () => innerWidth < 681;
  let textHidden = false;
  let immersive = false;
  try { textHidden = localStorage.getItem('aether-text-hidden') === '1'; } catch { /* Storage is optional for local files. */ }
  let cleanFraming = textHidden ? 1 : 0;
  function homeDistance() {
    const aspect=innerWidth/innerHeight;
    const fitWidth=mobile()?38:42;
    return Math.max(79,fitWidth/(2*Math.tan(THREE.MathUtils.degToRad(21))*aspect*.86));
  }
  let framingDistance = homeDistance();
  function composeCamera() {
    camera.aspect = innerWidth / innerHeight;
    camera.clearViewOffset();
    // Keep breathing room above the tree when the corner controls are visible.
    const offsetY = innerHeight * (mobile() ? .005 : .029) * (1 - cleanFraming);
    if (offsetY !== 0) camera.setViewOffset(innerWidth, innerHeight, 0, offsetY, innerWidth, innerHeight);
  }
  camera.position.setFromSpherical(home).setLength(framingDistance).add(controls.target);
  composeCamera();controls.update();

  const hemisphere = new THREE.HemisphereLight('#d6eeea', '#536144', 1.6);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#fff0cb', 3.5);
  sun.position.set(-29, 37, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 34, bottom: -23, near: 1, far: 95 });
  sun.shadow.bias = -.00035;
  sun.shadow.normalBias = .035;
  sun.shadow.radius = 2;
  sun.target.position.set(0, 8, 0);
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#ffe6bf', 1.25);
  rim.position.set(14, 18, 21);scene.add(rim);
  const underside = new THREE.DirectionalLight('#87b6b4', .8);
  underside.position.set(7, -16, 22);scene.add(underside);
  const treeHeart = new THREE.PointLight('#a5edb7', 0, 24, 2);
  treeHeart.position.set(0, 9, -1);

  const atmosphere = createAtmosphere();
  await yieldToBrowser();
  window.studioLoad?.(0.25);
  const island = createIsland();
  await yieldToBrowser();
  window.studioLoad?.(0.4);
  const tree = createWorldTree();
  await yieldToBrowser();
  window.studioLoad?.(0.55);
  const water = createWaterfalls(island.waterSources);
  const details = createDetails(island.surfaceHeight);
  const life = createLife();
  const villagers = createResidents(island.surfaceHeight);
  const sanctuary = new THREE.Group();
  sanctuary.add(island.group, tree.group, water.group, details.group, life.group, villagers.group, treeHeart);
  scene.add(atmosphere.group, sanctuary);

  // Shafts descend through canopy gaps: transparent tapered geometry, no texture.
  const rays = new THREE.Group();
  const rayMaterial = new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uNight:{value:0},uTime:{value:0}},
    vertexShader:`
      varying vec3 vEye, vNormal;
      varying float vHeight;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vHeight=uv.y;
        vNormal=normalMatrix*normal;
        vEye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 vEye, vNormal;
      varying float vHeight;
      uniform float uNight, uTime;
      void main(){
        float chord=clamp(dot(normalize(vNormal),normalize(vEye)),0.,1.);
        float edge=pow(chord,3.7);
        float falloff=sin(vHeight*3.14159265);
        float flicker=.76+.24*sin(uTime*.65+vHeight*4.5);
        gl_FragColor=vec4(vec3(1.2,.88,.39),edge*falloff*.116*flicker*(1.-uNight));
      }`
  });
  for(let i=0;i<5;i++){
    const geometry = new THREE.CylinderGeometry(.22+i*.06,1.3+i*.12,18,12,1,true);
    const shaft = new THREE.Mesh(geometry,rayMaterial);
    shaft.position.set(-4+i*2.3,9,1+i*.35);shaft.rotation.z=.47;shaft.rotation.x=.125;
    rays.add(shaft);
  }
  sanctuary.add(rays);

  const composer = new EffectComposer(renderer);
  // The composer renders into offscreen targets. Use multisampling on
  // the scene target at low pixel density to preserve thin cables and foliage.
  if (renderer.getPixelRatio() < 1.25 && innerWidth*innerHeight <= 2300000) {
    composer.readBuffer.samples = Math.min(4, renderer.capabilities.maxSamples);
  }
  composer.addPass(new RenderPass(scene,camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.22,.65,1.15);
  composer.addPass(bloom);
  // Screen output is final. Swapping after it would alternate between the
  // multisampled and ordinary render targets on successive frames.
  const output = new OutputPass();
  output.needsSwap = false;
  composer.addPass(output);

  // Compile together against the same linear target used by RenderPass.
  // Linking at each first draw would serialize the WebGL driver round trips.
  renderer.setRenderTarget(composer.readBuffer);
  let programsReady;
  try {
  window.studioLoad?.(0.74);
    programsReady = renderer.compileAsync(scene, camera);
  } finally {
    renderer.setRenderTarget(null);
  }

  let targetNight = 0, night = 0, time = 0, frame = 0, previous = null, active = !document.hidden;
  let previewTime = null, sunTravel = 0;
  const playButton = byId('preview-toggle');
  const modeButton = byId('mode-toggle');
  const orbitButton = byId('orbit-toggle');
  const homeButton = byId('brand-home');
  const immersiveEnter = byId('immersive-enter');
  const immersiveExit = byId('immersive-exit');
  const announcement = byId('announcement');
  const sound = createSoundscape(camera, island.waterSources, byId('sound-toggle'), announcement);
  const controlPanels = document.querySelectorAll('.masthead, .toolbar');
  let viewMoved = false;
  function setAction(button, label, key, name = '') {
    button.setAttribute('aria-label', name + label);
    button.setAttribute('aria-keyshortcuts', key);
    button.title = `${label} (${key})`;
  }
  function updateHomeButton() {
    const label = viewMoved ? '恢复初始视角' : textHidden ? '显示标题' : '隐藏标题';
    homeButton.classList.toggle('show-reset', viewMoved);
    setAction(homeButton, label, viewMoved ? 'R' : 'H', '天空中的世界树，');
  }
  function syncInterfaceVisibility() {
    for (const panel of controlPanels) panel.inert = immersive || previewTime !== null;
    immersiveExit.hidden = !immersive;
  }
  function setTextHidden(value, announce = true) {
    textHidden = Boolean(value);
    document.body.classList.toggle('scene-only', textHidden);
    updateHomeButton();
    try { localStorage.setItem('aether-text-hidden', textHidden ? '1' : '0'); } catch { /* Keep working without persistent storage. */ }
    if (announce) announcement.textContent = textHidden ? '已隐藏文字。' : '已显示文字。';
  }
  setTextHidden(textHidden, false);
  function setImmersive(value) {
    const next = Boolean(value);
    if (next === immersive) return;
    immersive = next;
    document.body.classList.toggle('immersive', immersive);
    syncInterfaceVisibility();
    if (immersive) {
      canvas.focus({ preventScroll: true });
    } else {
      requestAnimationFrame(() => {
        if (!immersive) immersiveEnter.focus({ preventScroll: true });
      });
    }
    announcement.textContent = immersive ? '沉浸体验已开启。按 Esc 或点击右下角图标退出。' : '已退出沉浸体验。';
  }
  immersiveEnter.addEventListener('click', () => setImmersive(true));
  immersiveExit.addEventListener('click', () => setImmersive(false));
  function setMode(value) {
    targetNight = value;
    document.body.classList.toggle('night', value === 1);
    setAction(modeButton, value ? '切换到白天' : '切换到黑夜', value ? 'D' : 'N');
    announcement.textContent = value ? '已切换黑夜。' : '已切换白天。';
    document.querySelector('meta[name="theme-color"]').content=value?'#101f31':'#d7e8e3';
  }
  modeButton.addEventListener('click', () => setMode(1 - targetNight));
  function setOrbit(value) {
    if (controls.autoRotate === value) return;
    controls.autoRotate = value;
    orbitButton.setAttribute('aria-pressed', String(value));
    orbitButton.title = value ? '暂停自动环游' : '自动环游';
    announcement.textContent = value ? '已开启自动环游。' : '已暂停自动环游。';
  }
  orbitButton.addEventListener('click',()=>setOrbit(!controls.autoRotate));
  // The miniature can be reframed without mixing gesture and tour state.
  if (new URLSearchParams(location.search).has('frames')) {
    window.treeView={camera,controls,setNight(value){setMode(value);night=value;}};
  }
  const views = villageViews(camera,controls,canvas,sanctuary,villagers,homeDistance,reducedMotion,()=>setOrbit(false));
  // Playback uses visible wall time, independent of frame rate and the
  // simulation step cap. The current sound and interface preferences survive.
  function playPreview() {
    setOrbit(false);
    controls.enableDamping=false;
    controls.update(0);
    controls.enableDamping=true;
    previewTime=0;
    previous=null;
    night=0;
    setMode(0);
    cleanFraming=1;
    composeCamera();
    document.body.classList.add('preview');
    syncInterfaceVisibility();
    canvas.focus({preventScroll:true});
    announcement.textContent='昼夜预览。点击画面或按 Esc 停止。';
  }
  function endPreview() {
    if(previewTime===null)return;
    previewTime=null;
    views.release();
    setMode(night>=.5 ? 1 : 0);
    document.body.classList.remove('preview');
    syncInterfaceVisibility();
  }
  playButton.addEventListener('click',playPreview);
  homeButton.addEventListener('click', () => {
    if (viewMoved) views.reset();
    else setTextHidden(!textHidden);
  });
  // Reveal the reset action in the title once the view leaves the island overview.
  controls.addEventListener('change', () => {
    const moved = Math.abs(controls.getDistance() - framingDistance) > .1
      || Math.abs(controls.getPolarAngle() - home.phi) > .01
      || Math.abs(controls.getAzimuthalAngle() - home.theta) > .01;
    if (viewMoved === moved) return;
    viewMoved = moved;
    updateHomeButton();
  });
  controls.addEventListener('start',()=>{endPreview();views.stop();setOrbit(false);});
  // Keyboard controls complement pointer/touch OrbitControls.
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_'].includes(e.key))return;
    endPreview();
    const offset=camera.position.clone().sub(controls.target),spherical=new THREE.Spherical().setFromVector3(offset);
    const step=.065;
    if(e.key==='ArrowLeft')spherical.theta+=step;
    else if(e.key==='ArrowRight')spherical.theta-=step;
    else if(e.key==='ArrowUp')spherical.phi=Math.max(controls.minPolarAngle,spherical.phi-step);
    else if(e.key==='ArrowDown')spherical.phi=Math.min(controls.maxPolarAngle,spherical.phi+step);
    else if(e.key==='+'||e.key==='=')spherical.radius=Math.max(controls.minDistance,spherical.radius*.92);
    else if(e.key==='-'||e.key==='_')spherical.radius=Math.min(controls.maxDistance,spherical.radius*1.08);
    e.preventDefault();setOrbit(false);views.stop();camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));controls.update();
  });
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const key=e.key.toLowerCase();
    if(key==='m')return sound.toggle();
    if(previewTime!==null && ['escape','p','r','d','n','h'].includes(key)){
      endPreview();
      if(key==='escape'||key==='p'){e.preventDefault();return;}
    }
    if(key==='p'){e.preventDefault();playPreview();}
    if(key==='escape' && immersive){e.preventDefault();setImmersive(false);}
    if(key==='h'){
      e.preventDefault();
      if (immersive) { setImmersive(false); setTextHidden(false); }
      else setTextHidden(!textHidden);
    }
    if(key==='n')setMode(1);
    if(key==='d')setMode(0);
    if(key==='r')views.reset();
  });

  const {lerp,smoothstep,damp}=THREE.MathUtils;
  const dayFog=new THREE.Color('#d3e4dc'),nightFog=new THREE.Color('#20374b');
  const daySky=new THREE.Color('#d6eeea'),nightSky=new THREE.Color('#8bafdc');
  const dayGround=new THREE.Color('#536144'),nightGround=new THREE.Color('#243f4b');
  const daySun=new THREE.Color('#ffe8bc'),nightSun=new THREE.Color('#94bfff');
  const duskSun=new THREE.Color('#ff9a53'),duskSky=new THREE.Color('#ffc19e');
  const duskFog=new THREE.Color('#da9a92'),duskRim=new THREE.Color('#ffab83');
  const rimDay=new THREE.Color('#ffe6bf');
  function updateLighting(dusk) {
    hemisphere.color.copy(daySky).lerp(nightSky,night).lerp(duskSky,dusk*.78);
    hemisphere.groundColor.copy(dayGround).lerp(nightGround,night);
    hemisphere.intensity=lerp(1.45,.57,night);
    sun.color.copy(daySun).lerp(nightSun,night).lerp(duskSun,dusk);
    sun.intensity=lerp(3.93,1.15,night)+.52*dusk;
    rim.color.copy(rimDay).lerp(duskRim,dusk);
    rim.intensity=lerp(1.39,.76,night);
    underside.intensity=lerp(.87,.54,night);
    treeHeart.intensity=night*31;
    scene.fog.color.copy(dayFog).lerp(nightFog,night).lerp(duskFog,dusk);
    renderer.toneMappingExposure=lerp(1.12,1.13,night);
    bloom.strength=lerp(.145,.32,night);
    rays.visible=night<.999;
    rayMaterial.uniforms.uNight.value=night;
    rayMaterial.uniforms.uTime.value=time;
  }
  let cloudQuality = 1;
  function resize() {
    const targetDistance = homeDistance();
    if (targetDistance !== framingDistance) {
      const zoom = camera.position.distanceTo(controls.target) / (views.active ? targetDistance : framingDistance);
      const d = THREE.MathUtils.clamp(targetDistance * zoom, controls.minDistance, controls.maxDistance);
      camera.position.sub(controls.target).setLength(d).add(controls.target);
      framingDistance = targetDistance;
    }
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    atmosphere.clouds.resize(innerWidth, innerHeight, cloudQuality);
    composeCamera();
  }
  // The window may have changed dimensions while creating the geometry.
  resize();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{active=!document.hidden;previous=null;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);showError('图形上下文暂时中断，请点击重新载入。');});

  // Shadows move far more slowly than the orbit camera. Cache the depth
  // map between small changes to the windmill and the island's motion.
  renderer.shadowMap.autoUpdate = false;
  let lastShadow = -Infinity;
  let slowFrames=0;
  await programsReady;
  window.studioLoad?.(.9);
  if (renderer.getContext().isContextLost()) return;
  renderer.setAnimationLoop(now=>{
    if(!active)return;
    // Start on the animation clock. An initial RAF timestamp can precede scene setup.
    const elapsed=previous===null ? 0 : Math.max(0,(now-previous)*.001);
    const dt=Math.min(elapsed,.05);
    previous=now;
    time+=dt*(reducedMotion?.35:1);
    if(previewTime!==null){
      previewTime=Math.min(PREVIEW_SECONDS, previewTime+elapsed);
      night=smoothstep(previewTime,3.7,16.9);
      sunTravel=views.preview(previewTime);
    }else{
      if(sunTravel) sunTravel=sunTravel<.0001 ? 0 : damp(sunTravel,0,5,dt);
      night=damp(night,targetNight,reducedMotion?7:1.7,dt);
      if(Math.abs(night-targetNight)<.001)night=targetNight;
    }
    const framingTarget=(textHidden || immersive || previewTime!==null)?1:0;
    if(Math.abs(cleanFraming-framingTarget)>.0001){
      cleanFraming=damp(cleanFraming,framingTarget,reducedMotion?20:4.5,dt);
      if(Math.abs(cleanFraming-framingTarget)<.0001)cleanFraming=framingTarget;
      composeCamera();
    }
    sanctuary.position.y=Math.sin(time*.22)*.16;
    sanctuary.rotation.z=Math.sin(time*.17)*.002;
    villagers.update(time,night);
    if(previewTime===null)views.update(dt);
    controls.update(dt);
    sound.update(time, night);
    const dusk=smoothstep(night,0,.32)*(1-smoothstep(night,.4,.9));
    atmosphere.update(time,night,camera,dusk,sunTravel);
    tree.update(time,smoothstep(night,.24,.97));
    island.update(time,night);
    water.update(time,night);
    details.update(time,night);life.update(time,night);
    rays.rotation.y=Math.sin(time*.18)*.025;
    updateLighting(dusk);
    atmosphere.clouds.render(renderer, camera);
    if (!sun.shadow.map || time-lastShadow >= (views.active ? 1/30 : 1/18)) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = time;
    }
    composer.render();
    frame++;
    if(previewTime===PREVIEW_SECONDS)endPreview();
    if(frame===1){
      window.studioLoad?.(1);loading.classList.add('hidden');
      if(new URLSearchParams(location.search).has('preview'))playPreview();
    }
    // Bound fill cost on high-density/slow devices; preserve all scene geometry.
    if(frame>30&&frame<180&&dt>.034)slowFrames++;
    if (frame === 180 && slowFrames > 95) {
      cloudQuality = .76;
      const ratio = Math.min(1.1, renderer.getPixelRatio());
      renderer.setPixelRatio(ratio);
      if (composer.readBuffer.samples) {
        composer.readBuffer.dispose();
        composer.readBuffer.samples = 0;
      }
      composer.setPixelRatio(ratio);
      resize();
    }
  });
}
