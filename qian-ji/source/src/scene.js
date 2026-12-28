import {
  AdditiveBlending, Color, CylinderGeometry, DirectionalLight, DoubleSide, HemisphereLight,
  IcosahedronGeometry, Mesh, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PointLight,
  Scene, ShaderMaterial, SphereGeometry, WebGLRenderer
} from 'three';
import { DROP, LAKE_Z } from './cues.js';
import { V, ease, mix, metallurgy } from './metal.js';
import { choreography } from './camera.js';
import { energy } from './induction.js';
import { makeLens } from './lens.js';
import { createParticles } from './particles.js';
import { makeRig } from './rig.js';
import { createWeather } from './weather.js';

const { sin, cos, exp, abs } = Math;

function effects(scene, rig) {
  const wake = new Mesh(new CylinderGeometry(1, 1, 1, 80, 22, true), new ShaderMaterial({
    uniforms: { speed: { value: 0 }, time: { value: 0 }, phase: { value: 0 } },
    side: DoubleSide,
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
    vertexShader: `uniform float time,speed,phase;
  varying float a,k;
  void main(){
    k=1.-uv.y;a=uv.x*6.2831853;
    float radius=.391+.19*speed+.06*sin(time*6.+k*12.)+.068*cos(12.*(a-phase));
    float r=radius+k*(1.18+speed*1.05)+.13*sin(4.*a+time*6.+k*13.)*k;
    vec3 q=vec3(sin(a),0.,cos(a))*r;
    q.y=1.475-k*(4.+8.5*speed);
    q.x-=k*k*.72*speed;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
  }`,
    fragmentShader: `uniform float time,speed,phase;
  varying float a,k;
  void main(){
    float seed=a-phase;
    // Pixel centres at the MSAA silhouette can lie just outside the mesh.
    float hair=clamp(.5+.5*cos(seed*12.+k*.677+.045*sin(k*11.+a*13.+time*5.)),0.,1.);
    float stream=pow(hair,48.);
    float mist=clamp(.5+.5*sin(7.*a+time*5.+k*2.),0.,1.);mist*=mist*hair*hair*hair;
    float wind=.65+.35*cos(k*16.-time*24.+a*3.);
    float outflow=pow(clamp(1.-k,0.,1.),1.71)*smoothstep(0.,.22,k)*speed*wind;
    gl_FragColor=vec4(vec3(.31,.58,.82)*outflow*(.395*stream+.149*mist+.018),1.);
  }`
  }));
  wake.layers.set(1);
  wake.frustumCulled = false;
  wake.material.forceSinglePass = true;
  rig.root.add(wake);
  const glass = new MeshPhysicalMaterial({ color: 5274513, roughness: 0.072, metalness: 0.77, clearcoat: 0.86, envMapIntensity: 2.5 });
  const tear = new Mesh(new SphereGeometry(0.061, 36, 26), glass);
  scene.add(tear);
  const fields = energy(scene, rig);
  const ball = new Mesh(new IcosahedronGeometry(1, 4), new ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;uniform float clock;void main(){float n=sin(v.x*18.+sin(v.y*12.+clock*34.)+clock*15.)*.5+.5;gl_FragColor=vec4(vec3(.46,1.3,2.1)+n*vec3(.68,1.,1.2),1.);}`
  }));
  scene.add(ball);
  const beam = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), new ShaderMaterial({
    transparent: true,
    blending: AdditiveBlending,
    side: DoubleSide,
    depthWrite: false,
    uniforms: { age: { value: 0 }, axis: { value: V() } },
    vertexShader: `uniform vec3 axis;varying vec2 local;
  void main(){
    vec3 radial=normalize(cross(cameraPosition-modelMatrix[3].xyz,axis));
    local=position.xy*vec2(3.6,47.);
    gl_Position=projectionMatrix*viewMatrix*vec4(modelMatrix[3].xyz+axis*local.y+radial*local.x,1.);
  }`,
    fragmentShader: `varying vec2 local;uniform float age;
 void main(){
   float t=age;float l=local.y;
   float front=t*119.-l;
   float gate=smoothstep(-.23,.051,front)*(1.-smoothstep(33.,55.,front));
   float width=.096+min(1.,t*24.)*.177+min(1.,l*3.)*.117;
   float phase=l*8.-t*94.;
   float v=local.x/width;
   float r=abs(v+.11*sin(phase)*sin(l*5.3)+.053*cos(phase*3.7));
   float thread=exp(-abs(r-1.25-.32*sin(phase*1.58)) *17.);
   vec3 col=vec3(.089,.62,1.1)*(.84*exp(-r*1.5)+thread*.48)+
    vec3(2.7,4.31,5.6)*exp(-r*r*3.3)+vec3(1.,.86,.48)*exp(-r*7.)*8.;
   col+=vec3(.061,.333,.786)*exp(-abs(v)*.77);
   gl_FragColor=vec4(col*gate*(1.-smoothstep(1.2,1.79,abs(local.x))),1.);
 }`
  }));
  beam.layers.set(1);
  beam.frustumCulled = false;
  scene.add(beam);
  return (t, action, camera) => {
    fields(t, action, camera);
    wake.visible = t >= 15.162 && t <= 16.663;
    if (wake.visible) {
      wake.material.uniforms.speed.value = ease(t, 15.162, 15.527) - ease(t, 16.096, 16.663);
      wake.material.uniforms.phase.value = rig.cage.rotation.y;
      wake.material.uniforms.time.value = t - 15;
    }
    beam.visible = t >= 59.76 && t < 60.622;
    if (beam.visible) {
      beam.position.copy(rig.muzzle);
      beam.material.uniforms.age.value = t - 59.76;
      beam.material.uniforms.axis.value.subVectors(rig.muzzle, rig.tail).normalize();
    }
    tear.visible = t > 1.24 && t <= DROP;
    let a = (t - 1.24) / 1.01;
    tear.position.set(0, 0.036 + 2.43 * (1 - a * a), LAKE_Z);
    tear.scale.set(0.86, 1.16 + 0.7 * a, 0.86);
    ball.visible = action.charge > 5e-3;
    ball.position.copy(rig.muzzle).addScaledVector(V(0, 1, 0).transformDirection(rig.root.matrixWorld), -0.076);
    ball.scale.setScalar(action.charge * (0.153 + 0.029 * sin(t * 8) + 0.212 * Math.sin(Math.PI * ease(t, 57.092, 59.533))));
    ball.material.uniforms.clock.value = t;
  };
}

export function createScene(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw Error("请使用支持 WebGL2 与浮点渲染的浏览器打开");
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false });
  renderer.setClearColor(0, 1);
  const scene = new Scene(), camera = new PerspectiveCamera(32, 16 / 9, 0.035, 160);
  camera.layers.enable(1);
  const weather = createWeather(renderer, scene), forge = metallurgy(scene, renderer);
  const rig = makeRig(scene, forge.metal), cameraMove = choreography(camera);
  const dust = createParticles(scene), fx = effects(scene, rig), lens = makeLens(renderer, scene, camera);
  const light = (color, intensity, x, y, z) => {
    const l = new DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  const key = light(14674417, 2.35, -3, 6, 3), rim = light(11851752, 3.66, 2, 4, -6), amber = light(16767670, 1.5, 6, 0, 2);
  const daylight = new Color(16773075), sunlit = new Color(16764546);
  const pulse = new PointLight(4766975, 5, 5, 1.65);
  scene.add(pulse, new HemisphereLight(12044498, 3424843, 0.45));

  let size, passWidth, held = false;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    held = false;
    size = Math.min(1920, Math.max(640, Math.round(canvas.clientWidth * dpr / 16) * 16));
    renderer.setSize(size, size * 9 / 16, false);
  }
  resize();

  function render(t, short, quality, seeking = false) {
    if (held && t >= 66.94 && !seeking) return;
    held = t >= 66.94;
    if (held) quality = 1;
    const target = Math.min(size, quality < 0.65 ? 1440 : quality < 0.87 ? 1632 : 1920);
    if (target !== passWidth) {
      lens.resize(target, quality);
      passWidth = target;
    }
    if (t > 66.12) {
      const end = Math.min(1, (t - 66.12) / 0.82);
      t = 66.12 + 0.82 * end * (1 - 0.5 * end);
    }
    const f = (a2, b) => ease(t, a2, b), a = rig.pose(t);
    const focus = cameraMove(t, a, rig, seeking, short);
    fx(t, a, camera);
    let burst = 0;
    for (let [onset, amount] of [[13.82, 0.896], [16.42, 0.316], [19.55, 0.455], [53.55, 0.354], [59.76, 1.65]]) if (t >= onset) burst += exp(-abs(t - onset) * (onset > 59 ? 7.9 : onset < 14 ? 8.9 : 4.64)) * amount;
    const clear = f(59.976, 61.762);
    const bright = f(4.81, 8.26) - 0.12 * f(61, 64.42);
    const dry = f(1.05, 4.896);
    const suspension = f(6.073, 8.21) - f(10.937, 12.534);
    forge.power.value.set(0.015 + 0.047 * bright + 0.067 * a.open + 0.092 * a.gun + 0.29 * burst + 0.148 * a.staff, 0.086 + 0.036 * bright + 0.163 * suspension + 0.369 * a.spear - 0.043 * f(62.4, 65.42), 3e-3 + 0.091 * a.gun + 0.822 * a.charge, (t * 1.17 + 1) % 6 - 3);
    forge.field.value.set(a.field, a.front, a.gold);
    forge.power.value.x += a.field * (0.228 + 0.381 * a.open + 0.176 * a.gun);
    forge.power.value.y += a.field * (0.192 + 0.224 * a.gold);
    forge.power.value.z += a.field * 0.12;
    forge.machineInv.value.copy(rig.root.matrixWorld).invert();
    if (t > 13.82 && t < 14.74) forge.power.value.w = mix(-1.466, 4.5, f(13.82, 14.74));
    if (t > 52.245 && t < 54.728) forge.power.value.w = mix(-3, 5.8, f(52.245, 53.75));
    forge.clock.value = t - 0.96 * Math.min(0.74, Math.max(0, t - 13.06));
    scene.environmentIntensity = 0.472 + 0.246 * bright + 0.113 * a.field + 0.328 * burst + 0.213 * suspension + 0.337 * clear;
    const backlight = f(16.309, 16.425) - f(16.425, 16.885);
    key.color.set(14674417).lerp(daylight, clear);
    key.intensity = 0.721 + 1.278 * bright + 1.677 * burst + 1.55 * clear;
    rim.intensity = 1.659 + 1.665 * bright + backlight * 5.362 + 1.512 * suspension + 1.28 * a.field + 0.831 * clear;
    amber.intensity = (0.416 + 0.617 * bright + 0.693 * a.spear + 0.67 * clear) * dry;
    key.position.set(-4.57 + 1.43 * sin(t * 0.37), 5, 3.4 + 1.17 * cos(t * 0.217));
    rim.position.set(3 + 1.26 * cos(t * 0.465), 3.2, -4.5);
    rim.color.set(11851752).lerp(sunlit, clear);
    rim.intensity += 4.2 * clear;
    amber.intensity += 0.98 * clear;
    pulse.position.copy(rig.muzzle).lerp(rig.lock, 1 - f(14.69, 16.107));
    pulse.position.z += 0.54;
    pulse.color.set(t < 13.933 || a.spear > 0.3 || t > 62.3 ? 16367487 : 9489629);
    pulse.intensity = 0.017 + 0.087 * suspension + 0.196 * a.open + 0.143 * a.spear + 1.416 * a.charge + 0.087 * a.field + 2.55 * burst + 0.56 * a.staff;
    dust.update(t, camera, rig.root, rig.muzzle, rig.tail, rig.lock, rig.drops);
    weather.update(t, camera, Math.min(1, burst * 0.93 + 0.09 * a.charge), quality, rig.drops, rig.muzzle, rig.tail);
    lens.draw(t, rig, a, focus, burst, quality, seeking);
  }

  return { render, resize, drops: rig.drops };
}
