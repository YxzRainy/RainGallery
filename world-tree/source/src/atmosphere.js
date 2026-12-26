import { seeded } from './builders.js';
import * as THREE from 'three';
import { createArchipelago } from './archipelago.js';
import { createCloudSea, skyRayVertex, valleyMist } from './clouds.js';

// Sky, volumetric cloud sea, distant islands and wildlife. No image assets.
export function createAtmosphere() {
  const group = new THREE.Group();
  const random = seeded(539711603);
  const celestial = new THREE.Vector3();
  const timeline = { uTime: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uCelestial: { value: celestial } };
  const skyRays = {
    uInverseProjection: { value: new THREE.Matrix4() },
    uCameraWorld: { value: new THREE.Matrix4() },
  };
  const clouds = createCloudSea({ ...timeline, ...skyRays });
  const uniforms = {
    ...timeline,
    ...skyRays,
    uClouds: { value: clouds.texture },
    uAspect: { value: 1 },
    dayHigh: { value: new THREE.Color('#1677ac') },
    dayLow: { value: new THREE.Color('#6caece') },
    nightHigh: { value: new THREE.Color('#030924') },
    nightLow: { value: new THREE.Color('#304f87') },
  };
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    fog: false,
    vertexShader: skyRayVertex,
    fragmentShader: `
      varying vec2 vScreenUv;
      varying vec3 vRay;
      uniform float uNight, uTime, uAspect, uDusk;
      uniform sampler2D uClouds;
      uniform vec3 dayHigh, dayLow, nightHigh, nightLow, uCelestial;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      float wisps(vec2 p){
        mat2 m=mat2(1.59,1.26,-1.26,1.59);
        return noise(p)*.52+noise(m*p)*.28+noise(m*m*p)*.14+noise(m*m*m*p)*.06;
      }

      void main(){
        vec3 ray=normalize(vRay);
        vec3 celestial=uCelestial;
        float dark=smoothstep(.13,.89,uNight);
        float sunset=1.-smoothstep(.32,.55,uNight);
        float moonrise=smoothstep(.56,.93,uNight);
        float facing=clamp(dot(ray,celestial),0.,1.);
        float toward=pow(facing,5.);
        float up=smoothstep(-.13,.186,ray.y);
        float horizon=exp(-abs(ray.y+.104)*8.2);
        vec3 low=mix(dayLow,nightLow,dark);
        vec3 high=mix(dayHigh,nightHigh,dark);
        vec3 sky=mix(low,high,pow(up,.68));
        sky+=mix(vec3(.48,.197,.075),vec3(.036,.009,.047),uNight)*horizon*(.37+.63*toward);
        vec3 ember=mix(vec3(.279,.088,.216),vec3(1.16,.247,.097),.42+.58*toward);
        vec3 twilight=mix(ember,vec3(.106,.079,.234),smoothstep(-.085,.22,ray.y));
        twilight+=vec3(1.22,.308,.057)*horizon*(.33+.67*toward);
        sky=mix(sky,twilight,uDusk);
        vec3 light=mix(vec3(.895,.447,.105),vec3(.032,.081,.201),uNight);
        // A localized aureole keeps the sky around the sun distinctly blue.
        float halo=.24*pow(facing,12.)+.64*pow(facing,96.)+.98*pow(facing,530.);
        sky+=light*halo*mix(.177,1.,uNight)*(1.-.67*uDusk);
        sky+=vec3(.435,.074,.008)*halo*uDusk*sunset;
        vec2 axis=vec2(-celestial.z,celestial.x);
        vec2 skyUV=vec2(dot(ray.xz,axis),ray.y);
        float t=uTime*.008;
        if(ray.y>-.2){
          // Sheared strands of high cloud catch the last gold light.
          vec2 p=vec2(dot(ray.xz,vec2(.92,-.39))*4.6-t,ray.y*19.+ray.z*1.85);
          p.y+=1.1*noise(p*.63);
          float strands=wisps(p);
          float feather=smoothstep(.44,.87,strands+.06*cos(p.y*2.))*
            smoothstep(-.21,-.075,ray.y)*(1.-smoothstep(.07,.49,ray.y));
          sky=mix(sky,sky*.7+vec3(.81,.588,.36),feather*.34*(1.-uNight));
          if(uNight>.001){
            // A slow folded band of aurora, almost transparent at the horizon.
            float lon=ray.x-ray.z*.66;
            float fold=.073*sin(lon*5.+t*2.)+.043*sin(lon*9.2-t*3.);
            float wave=ray.y-.008-fold;
            float fringe=wisps(vec2(lon*54.+t*4.+wave*6.,ray.y*1.5));
            float veil=smoothstep(-.048,.013,wave)*exp(-max(wave,0.)*13.)*fringe;
            veil*=smoothstep(-.12,.02,ray.y)*(1.-smoothstep(.31,.69,ray.y));
            sky+=mix(vec3(.015,.209,.175),vec3(.089,.052,.182),smoothstep(.012,.145,wave))*veil*uNight;
          }
        }
        float radius=length(ray-celestial);
        // Angular disc with a soft hot core, orange limb and wispy corona.
        // Keep the solid sun separate from the much dimmer scattering layer.
        float sunSize=mix(.034,.037,smoothstep(.53,1.25,uAspect));
        float r=radius/sunSize;
        float edgeWidth=clamp(fwidth(r),.008,.08);
        float sun=1.-smoothstep(1.-edgeWidth,1.+edgeWidth,r);
        vec2 relative=vec2(skyUV.x,skyUV.y-celestial.y);
        float azimuth=atan(relative.x,-relative.y);
        float spokes=.5+.5*cos(azimuth*12.+.19*sin(azimuth*6.+t));
        float fine=.5+.5*cos(azimuth*37.+.9*sin(azimuth*13.+t));
        float rays=.224*pow(spokes,14.)+.063*pow(fine,4.);
        float fade=exp(-max(r-1.,0.)*.69);
        float corona=exp(-max(r-1.,0.)*5.4)*.36+fade*(.26+rays);
        vec3 daylight=sky+vec3(1.,.421,.027)*corona;
        vec3 disc=mix(vec3(4.18,2.12,.47),vec3(2.69,.81,.034),pow(min(r,1.),1.65));
        daylight=mix(daylight,disc*mix(vec3(1.),vec3(1.12,.66,.27),uDusk),sun);
        float lunar=1.-smoothstep(.0232,.0244,radius);
        float maria=.69+.32*wisps(skyUV*vec2(190.,220.));
        sky=mix(sky,daylight,sunset)+vec3(.82,1.09,1.36)*lunar*maria*moonrise;
        vec3 deep=mix(vec3(.073,.212,.36),vec3(.006,.013,.048),uNight);
        sky=mix(sky,deep,smoothstep(.09,.51,-ray.y));

        // Reconstruction at display resolution suppresses noise from widely
        // spaced cloud samples along shallow rays, without blurring the land.
        vec2 px = vec2(.78,1.1)/vec2(textureSize(uClouds,0));
        vec4 cloud=texture2D(uClouds,vScreenUv)*.32;
        cloud+=.17*(texture2D(uClouds,vScreenUv+px)+texture2D(uClouds,vScreenUv-px)
             +texture2D(uClouds,vScreenUv+vec2(px.x,-px.y))
             +texture2D(uClouds,vScreenUv+vec2(-px.x,px.y)));
        vec3 result=sky*(1.-cloud.a)+cloud.rgb;
        // The rays are in world space. Their apparent position tracks the
        // sun when the viewer turns, and disappears behind opaque geometry.
        float angle=azimuth;
        float shaft=pow(.5+.5*sin(angle*38.+sin(angle*17.)*2.+t),3.);
        float beams=(.022+shaft*.058)*pow(facing,5.)*smoothstep(-.05,.17,-ray.y);
        result+=light*beams*(1.-uNight);
        gl_FragColor=vec4(result,1.);
      }`,
  });
  const sky = new THREE.Mesh(clouds.geometry, skyMaterial);
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  group.add(sky, valleyMist(timeline));

  const starCount = 6000;
  const starPositions = new Float32Array(starCount*3), starSizes = new Float32Array(starCount);
  for(let i=0;i<starCount;i++){
    const a=random()*Math.PI*2, y=-.105+random()*1.10, r=Math.sqrt(1-y*y);
    starPositions.set([Math.cos(a)*r*400,y*400,Math.sin(a)*r*400],i*3);starSizes[i]=.69+Math.pow(random(),3.)*2.33;
  }
  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position',new THREE.BufferAttribute(starPositions,3));
  starsGeo.setAttribute('aSize',new THREE.BufferAttribute(starSizes,1));
  const starMat = new THREE.ShaderMaterial({
    uniforms:{...timeline,uPixelRatio:{value:Math.min(devicePixelRatio,1.7)}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
    vertexShader:`attribute float aSize;varying float vAlpha;uniform float uTime,uPixelRatio;void main(){vAlpha=(.6+.31*sin(uTime*.73+position.x))*smoothstep(-.105,.022,position.y/400.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uPixelRatio;}`,
    fragmentShader:`varying float vAlpha;uniform float uNight;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.1,1.,r))*vAlpha*uNight;gl_FragColor=vec4(vec3(.77,.88,1.)*1.5,a);}`
  });
  const stars=new THREE.Points(starsGeo,starMat);stars.renderOrder=-90;group.add(stars);

  const archipelago = createArchipelago();
  group.add(archipelago.group);

  // Each bird has two articulated wings, following a slow, broad elliptical path.
  const birds=[];
  const birdMat=new THREE.MeshLambertMaterial({color:'#303c4a',side:THREE.DoubleSide});
  const wingGeo=new THREE.BufferGeometry();
  wingGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.055,.59,.13,.055,1.21,.014,.39,.68,.105,.281,.12,0,.29],3));
  wingGeo.setIndex([0,1,4,1,3,4,1,2,3]);wingGeo.computeVertexNormals();
  const bodyGeo=new THREE.ConeGeometry(.07,.55,5);
  const formation=[[2.45,38,14.8],[2.54,36,15.5],[2.61,39,15.2],[2.35,34,13.75],[2.22,33.5,13.15]];
  for(let i=0;i<9;i++){
    const bird=new THREE.Group();
    const right=new THREE.Mesh(wingGeo,birdMat);const left=new THREE.Mesh(wingGeo,birdMat);left.scale.x=-1;
    const body=new THREE.Mesh(bodyGeo,birdMat);body.rotation.x=-Math.PI/2;body.position.z=.15;
    bird.add(right,left,body);bird.scale.setScalar((i<5?.49:.39)+random()*.13);group.add(bird);
    const [heading,radius,height]=formation[i] || [random()*6.28,23+random()*11,9+random()*12];
    birds.push({bird,right,left,phase:random()*6.28,heading,radius,height,speed:i<5?.043:.039+random()*.019});
  }

  // Pollen in sunlight becomes warm, dancing fireflies at night.
  const moteCount=180;
  const moteGeo=new THREE.BufferGeometry();
  const motePositions=new Float32Array(moteCount*3),moteParams=[];
  for(let i=0;i<moteCount;i++){
    const a=random()*6.28,r=2+random()*11;
    moteParams.push({x:Math.cos(a)*r,y:.6+random()*9,z:Math.sin(a)*r,phase:random()*6.28,speed:.2+random()*.6});
  }
  moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));
  const moteMat=new THREE.ShaderMaterial({
    uniforms:{...timeline,uRatio:{value:Math.min(devicePixelRatio,1.7)}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float uNight,uRatio,uTime;varying float vAlpha;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vAlpha=.45+.55*pow(.5+.5*sin(position.x*2.4+uTime*1.6),2.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((3.+uNight*4.)*uRatio*28./-mv.z,1.,12.);}`,
    fragmentShader:`uniform float uNight;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*4.)*(1.-smoothstep(.7,1.,r));vec3 c=mix(vec3(.94,.84,.45),vec3(.78,1.,.47)*2.,uNight);gl_FragColor=vec4(c,a*vAlpha*(.15+uNight*.85));}`,
  });
  const motes=new THREE.Points(moteGeo,moteMat);motes.frustumCulled=false;group.add(motes);

  return {group, clouds, update(time,night,camera,dusk=0,travel=0){
    const {smoothstep}=THREE.MathUtils;
    const wide=smoothstep(camera.aspect,.48,1.32);
    const azimuth=.739+.238*wide+travel;
    const dip=smoothstep(night,.112,.57)-smoothstep(night,.56,1);
    celestial.set(-Math.sin(azimuth),.012-.007*wide-.157*dip,-Math.cos(azimuth)).normalize();
    timeline.uTime.value=time;timeline.uNight.value=night;timeline.uDusk.value=dusk;
    uniforms.uAspect.value=camera.aspect;
    stars.position.copy(camera.position);stars.visible=night>.001;
    archipelago.update(time,night,camera);
    for(const b of birds){
      const a=time*b.speed+b.heading;
      b.bird.position.set(Math.cos(a)*b.radius,b.height+Math.sin(a*2)*1.4,-9+Math.sin(a)*b.radius*.65);
      b.bird.rotation.y=Math.atan2(Math.sin(a),-.65*Math.cos(a));
      b.bird.rotation.z=.12+.1*Math.sin(a*2.+b.phase);
      const glide=THREE.MathUtils.smoothstep(Math.cos(time*1.18+b.phase),-.53,.6);
      const flap=Math.sin(time*6.75+b.phase)*glide;
      b.right.rotation.z=flap*.61+.125;b.left.rotation.z=-flap*.61-.125;
    }
    const p=moteGeo.attributes.position;
    for(let i=0;i<moteCount;i++){
      const m=moteParams[i];p.setXYZ(i,m.x+Math.sin(time*m.speed*.3+m.phase)*.6,m.y+Math.sin(time*m.speed+m.phase)*.45,m.z+Math.cos(time*m.speed*.4+m.phase)*.65);
    }p.needsUpdate=true;
  }};
}
