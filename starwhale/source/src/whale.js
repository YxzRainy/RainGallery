import { createWhaleRig } from './whale-rig.js';
import { surfaceMathGLSL } from './shader-math.js';

// Continuous, closed, anatomical surfaces. No imported model or texture.
export function createWhale(THREE, { mobile = false } = {}) {
  const group = new THREE.Group();
  group.name = 'The celestial blue whale';
  group.position.set(-2, 23, 0);
  group.scale.setScalar(1.16);
  const time = { value: 0 };
  const cameraLocal = { value: new THREE.Vector3() };
  const volumeCamera={value:new THREE.Vector3()};
  const rig=createWhaleRig(THREE,time);

  const noise = `
    float hash(vec3 p){p=fract(p*.3183099+vec3(.17,.31,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float f=0.,a=.5;for(int i=0;i<4;i++){f+=a*noise3(p);p=p*2.03+vec3(4.7,9.2,3.1);a*=.5;}return f;}
  `;
  const deform=rig.glsl;
  const skin = new THREE.ShaderMaterial({
    uniforms: rig.uniforms,
    vertexShader: `uniform float uTime;varying vec3 vP,vWorld,vN;${deform}${surfaceMathGLSL}
      void main(){vP=position;vec3 p=swim(position);
      vec3 reference=abs(normal.y)<.9?vec3(0.,1.,0.):vec3(0.,0.,1.);
      vec3 tangentA=surfaceNormalize(cross(reference,normal),vec3(1.,0.,0.)),tangentB=cross(normal,tangentA);
      vec3 a=swim(position+tangentA*.025)-swim(position-tangentA*.025);
      vec3 b=swim(position+tangentB*.025)-swim(position-tangentB*.025);
      vec3 n=surfaceNormalize(cross(a,b),surfaceNormalize(normal,vec3(0.,1.,0.)));
      vN=surfaceNormalize(mat3(modelMatrix)*n,vec3(0.,1.,0.));vWorld=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader: `uniform float uTime;varying vec3 vP,vWorld,vN;${noise}${surfaceMathGLSL}
      void main(){vec3 N=surfaceNormalize(vN,vec3(0.,1.,0.)),V=surfaceNormalize(cameraPosition-vWorld,N);
      float rim=surfaceRim(dot(N,V),2.1);
      float key=max(dot(N,normalize(vec3(-.35,.85,.5))),0.);
      float under=1.-smoothstep(-3.,.7,vP.y);
      float mottles=fbm(vP*.42+vec3(0.,uTime*.016,0.));
      vec3 deep=mix(vec3(.009,.035,.13),vec3(.015,.15,.32),key);
      deep=mix(deep,vec3(.035,.19,.32),under*.42);
      float vein=pow(max(0.,1.-abs(mottles-.49)*23.),5.);
      vec3 color=deep*(.75+mottles*.6)+rim*vec3(.045,.45,.9)+vein*vec3(.012,.07,.17);
      float sheen=pow(max(dot(reflect(-normalize(vec3(-.4,.8,.6)),N),V),0.),40.);
      color+=sheen*vec3(.12,.45,.6);
      gl_FragColor=vec4(color,.29+rim*.46+key*.055);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    transparent: true, depthWrite: false, side: THREE.FrontSide,
  });

  // x, dorsal radius, half-width, spine height; smooth Catmull-Rom interpolation.
  const sections = [
    [-22.3, .04, .06, -.55], [-21.7, 1.55, 2.5, -.4], [-20, 2.6, 4.2, -.12],
    [-17, 3.7, 5.25, .06], [-12, 4.7, 5.85, .23], [-6, 5.05, 5.4, .36],
    [0, 4.6, 4.6, .36], [6, 3.55, 3.45, .2], [12, 2.25, 2.18, .05],
    [17, 1.12, 1.16, 0], [21, .5, .68, .05], [23.3, .37, .55, .08],
  ];
  function profile(x) {
    let i = 0;
    while (i < sections.length - 2 && x > sections[i + 1][0]) i++;
    const a = sections[i], b = sections[i + 1];
    const t = THREE.MathUtils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
    const p0 = sections[Math.max(i - 1, 0)], p3 = sections[Math.min(i + 2, sections.length - 1)];
    const value = k => {
      const m0 = (b[k] - p0[k]) / (b[0] - p0[0]) * (b[0] - a[0]);
      const m1 = (p3[k] - a[k]) / (p3[0] - a[0]) * (b[0] - a[0]);
      return (2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*m1;
    };
    return [Math.max(.02,value(1)), Math.max(.02,value(2)), value(3)];
  }
  function surface(x, theta, offset=0) {
    const [h,w,cy] = profile(x), s = Math.sin(theta);
    return new THREE.Vector3(x, cy+s*(h+offset)*(s<0?.8:1), Math.cos(theta)*(w+offset));
  }
  const vertices = [], indices = [], uvs = [];
  const nx = 144, nr = 72;
  for (let i=0;i<=nx;i++) {
    const x=THREE.MathUtils.lerp(-22.3,23.3,i/nx);
    for(let j=0;j<=nr;j++) {
      const p=surface(x,j/nr*Math.PI*2);vertices.push(p.x,p.y,p.z);uvs.push(i/nx,j/nr);
    }
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nr;j++){
    const a=i*(nr+1)+j,b=a+nr+1;
    indices.push(a,b,a+1,b,b+1,a+1);
  }
  const noseIndex=vertices.length/3;vertices.push(-22.3,-.55,0);uvs.push(0,.5);
  const tailIndex=vertices.length/3;vertices.push(23.3,.08,0);uvs.push(1,.5);
  for(let j=0;j<nr;j++){
    indices.push(noseIndex,j,j+1);
    const a=nx*(nr+1)+j;indices.push(tailIndex,a+1,a);
  }
  const bodyGeometry = new THREE.BufferGeometry();
  bodyGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  bodyGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  bodyGeometry.setIndex(indices);bodyGeometry.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeometry,skin);body.name='Flexible whale skin';body.renderOrder=12;group.add(body);

  // Swept airfoil sections give the flippers and flukes actual thickness.
  function fin(points, widths, thicknesses, radial=16) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const p=[],ids=[],count=48;
    const lerpArray=(a,t)=>{const f=t*(a.length-1),i=Math.min(a.length-2,Math.floor(f));return THREE.MathUtils.lerp(a[i],a[i+1],f-i);};
    for(let i=0;i<=count;i++){
      const t=i/count,c=curve.getPoint(t),tangent=curve.getTangent(t);
      const right=new THREE.Vector3(1,0,0).addScaledVector(tangent,-tangent.x).normalize();
      const up=new THREE.Vector3().crossVectors(tangent,right).normalize();
      const width=Math.max(.012,lerpArray(widths,t)),thick=Math.max(.008,lerpArray(thicknesses,t));
      for(let j=0;j<=radial;j++){
        const a=j/radial*Math.PI*2;
        const v=c.clone().addScaledVector(right,Math.cos(a)*width).addScaledVector(up,Math.sin(a)*thick);
        p.push(v.x,v.y,v.z);
      }
    }
    for(let i=0;i<count;i++)for(let j=0;j<radial;j++){
      const a=i*(radial+1)+j,b=a+radial+1;ids.push(a,a+1,b,b,a+1,b+1);
    }
    const start=p.length/3;p.push(...curve.getPoint(0).toArray());
    const end=p.length/3;p.push(...curve.getPoint(1).toArray());
    for(let j=0;j<radial;j++){
      ids.push(start,j+1,j);
      const a=count*(radial+1)+j;ids.push(end,a,a+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setIndex(ids);g.computeVertexNormals();
    // Winding follows the tangent/right/up frame. Use a closed cap at each end.
    const mesh=new THREE.Mesh(g,skin);mesh.renderOrder=12;group.add(mesh);return mesh;
  }
  for(const side of [-1,1]){
    fin([[-10,-1.8,side*4.45],[-8.1,-3,side*7.4],[-4,-5,side*10.7],[1.3,-6.2,side*13]],
      [1.5,2.05,1.35,.025],[.5,.36,.18,.012]);
    fin([[22.6,.08,side*.22],[24.6,.18,side*3.3],[26,.68,side*7],[25.2,1.05,side*10.6]],
      [.65,2.8,2.15,.025],[.32,.42,.24,.012]);
  }
  fin([[7.4,3.15,0],[9.4,4,0],[10.7,4.8,0],[11.7,5.05,0]],
    [1.8,1.3,.5,.015],[.4,.28,.12,.01]);

  function deformedLineMaterial(color,opacity=1){
    return new THREE.ShaderMaterial({uniforms:{...rig.uniforms,uColor:{value:new THREE.Color(color)},uOpacity:{value:opacity}},
      vertexShader:`uniform float uTime;${deform}void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(swim(position),1.);}`,
      fragmentShader:`uniform vec3 uColor;uniform float uOpacity;void main(){gl_FragColor=vec4(uColor,uOpacity);}`,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  }
  const pleats=[];
  for(let j=0;j<17;j++){
    const theta=Math.PI+(.22+j/16*(Math.PI-.44));
    let last=null;
    for(let k=0;k<=64;k++){
      const x=-21.3+k/64*(16.9-1.7*Math.abs(j-8)/8);
      const p=surface(x,theta,.022);
      if(last)pleats.push(...last.toArray(),...p.toArray());last=p;
    }
  }
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pleats,3));
  const pl=new THREE.LineSegments(pg,deformedLineMaterial('#3c99c6',.28));pl.renderOrder=14;group.add(pl);

  // Curved mouth seams stop just behind the eyes, instead of wrapping around the head.
  const seams=[];
  for(const side of [-1,1]){
    let previous=null;
    for(let j=0;j<=70;j++){
      const x=-22.12+j/70*10.6;
      const p=surface(x,side===1?-.16:Math.PI+.16,.028);
      p.y-=.36*Math.sin(j/70*Math.PI);
      if(previous)seams.push(...previous.toArray(),...p.toArray());previous=p;
    }
  }
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(seams,3));
  const mouth=new THREE.LineSegments(sg,deformedLineMaterial('#8bd8eb',.52));
  mouth.renderOrder=15;group.add(mouth);
  const eyeMat=new THREE.MeshBasicMaterial({color:'#b3f8ff',toneMapped:false});
  const socketMat=new THREE.MeshBasicMaterial({color:'#021728',transparent:true,opacity:.95});
  const eyeSides=[];
  for(const side of [-1,1]){
    const sideGroup=new THREE.Group();group.add(sideGroup);eyeSides.push({side,group:sideGroup});
    const socket=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),socketMat);
    socket.scale.set(1.5,.8,.4);socket.position.set(0,.25,side*5.28);socket.renderOrder=16;sideGroup.add(socket);
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.135,16,12),eyeMat);
    eye.position.set(-.07,.25,side*5.41);eye.renderOrder=17;sideGroup.add(eye);
    const glint=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
    glint.position.set(-.12,.3,side*5.51);glint.renderOrder=18;sideGroup.add(glint);
  }

  // A real volume inside the body: integrate translucent nebula along the view ray.
  const volumeGeometry=new THREE.SphereGeometry(1,64,40);
  volumeGeometry.scale(17.2,3.75,4.55);volumeGeometry.translate(-4.9,.2,0);
  const volumeMaterial=new THREE.ShaderMaterial({
    uniforms:{...rig.uniforms,uCamera:volumeCamera},side:THREE.BackSide,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float uTime;varying vec3 vLocal;${deform}void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(swim(position),1.);}`,
    fragmentShader:`uniform float uTime;uniform vec3 uCamera;varying vec3 vLocal;${noise}${surfaceMathGLSL}
      void main(){vec3 radii=vec3(17.2,3.75,4.55),center=vec3(-4.9,.2,0.);
      vec3 ro=(uCamera-center)/radii,rd=surfaceNormalize((vLocal-uCamera)/radii,vec3(0.,0.,1.));
      float b=dot(ro,rd),c=dot(ro,ro)-1.,h=b*b-c;if(h<0.)discard;
      float nearT=max(0.,-b-sqrt(h)),farT=-b+sqrt(h);if(farT<=nearT)discard;float stepT=(farT-nearT)/28.;
      vec3 sum=vec3(0.);float alpha=0.;
      for(int i=0;i<28;i++){
        vec3 q=ro+rd*(nearT+(float(i)+.5)*stepT);vec3 p=q*vec3(3.1,1.3,1.8);
        vec2 disk=vec2(q.x,q.y*1.52);float r=length(disk);
        float a=(dot(disk,disk)>1.e-12?atan(disk.y,disk.x):0.)-uTime*.025;
        vec3 swirl=vec3(cos(a+r*3.)*r*3.,sin(a+r*3.)*r*3.,p.z);
        float n=fbm(swirl*3.+vec3(uTime*.015,0.,0.));
        float arms=pow(.5+.5*cos(a*3.-r*10.),5.);
        float band=exp(-q.z*q.z*10.)*exp(-r*2.2);
        float edge=1.-smoothstep(.55,1.,length(q));
        float density=(n*.19+arms*n*.9)*band*edge*1.8;
        vec3 color=mix(vec3(.055,.21,1.1),vec3(.12,.95,1.5),smoothstep(.38,.72,n));
        color=mix(color,vec3(.55,.12,1.15),(.5+.5*sin(a+1.))*smoothstep(.15,.55,r)*.48);
        float core=exp(-r*r*65.-q.z*q.z*18.);density+=core*.6;color+=core*vec3(.8,.63,.35);
        float d=density*stepT*2.1;sum+=(1.-alpha)*color*d;alpha+=(1.-alpha)*d;
      }
      gl_FragColor=vec4(sum*2.8,clamp(alpha,0.,.85));
    }`,
  });
  const volume=new THREE.Mesh(volumeGeometry,volumeMaterial);volume.renderOrder=7;group.add(volume);

  let seed=9172;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const stars=[],colors=[],sizes=[],phases=[];
  const starCount=mobile?1900:4200;
  for(let i=0;i<starCount;i++){
    let x=-21+random()*42;
    let [h,w,cy]=profile(x);
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.88;
    let y=cy+Math.sin(a)*h*.78*r,z=Math.cos(a)*w*r,galaxyRadius=1;
    // Three gently wound spiral arms form a real, tilted galaxy inside the skin.
    if(i%4!==0){
      galaxyRadius=Math.pow(random(),.75);
      const angle=galaxyRadius*5.1+(i%3)*Math.PI*2/3+(random()-.5)*(.25+galaxyRadius*.4);
      x=-5+Math.cos(angle)*galaxyRadius*15.5;
      y=.3+Math.sin(angle)*galaxyRadius*2.8+(random()-.5)*.22;
      z=Math.sin(angle)*galaxyRadius*.85+(random()-.5)*(.3+galaxyRadius*.7);
      [h,w,cy]=profile(x);
    }
    const safeH=Math.max(.08,h*.75-.13),safeW=Math.max(.08,w-.16);
    const radius=Math.sqrt(((y-cy)/safeH)**2+(z/safeW)**2);
    if(radius>.87){y=cy+(y-cy)*.87/radius;z*=.87/radius;}
    stars.push(x,y,z);
    const c=new THREE.Color().setHSL(galaxyRadius<.16?.13:.5+random()*.22,galaxyRadius<.16?.16:.35+random()*.4,.67+random()*.28);
    colors.push(c.r*2,c.g*2,c.b*2);sizes.push(.05+Math.pow(random(),4)*.22);phases.push(random()*6.28);
  }
  const starsGeometry=new THREE.BufferGeometry();
  starsGeometry.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
  starsGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  starsGeometry.setAttribute('aSize',new THREE.Float32BufferAttribute(sizes,1));
  starsGeometry.setAttribute('aPhase',new THREE.Float32BufferAttribute(phases,1));
  const starMaterial=new THREE.ShaderMaterial({
    uniforms:{...rig.uniforms,uPixelRatio:{value:Math.min(devicePixelRatio,1.75)}},
    vertexShader:`uniform float uTime,uPixelRatio;attribute float aSize,aPhase;varying vec3 vColor;varying float vAlpha;${deform}
      void main(){vec3 p=position;p.y+=sin(uTime*.1+aPhase)*.11;p.z+=cos(uTime*.1+aPhase)*.13;
      vec4 mv=modelViewMatrix*vec4(swim(p),1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(aSize*600.*uPixelRatio/-mv.z,1.,8.);vColor=color;vAlpha=.65+.35*sin(aPhase+uTime*.7);}`,
    fragmentShader:`varying vec3 vColor;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;
      float glow=exp(-r*r*22.);gl_FragColor=vec4(vColor,glow*vAlpha);}`,
    vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  });
  const innerStars=new THREE.Points(starsGeometry,starMaterial);innerStars.renderOrder=9;group.add(innerStars);

  // Trailing dust lives in world space, so it stays behind as the whale moves.
  const trailGroup=new THREE.Group();trailGroup.name='Persistent flowing stardust wake';
  const trailCount=mobile?1700:3300;
  const trailPositions=new Float32Array(trailCount*3),trailSizes=new Float32Array(trailCount),trailAges=new Float32Array(trailCount);
  const particles=Array.from({length:trailCount},()=>({age:random()*15,life:9+random()*6,side:random()>.5?1:-1,spread:random(),phase:random()*6.28}));
  const trailGeometry=new THREE.BufferGeometry();trailGeometry.setAttribute('position',new THREE.BufferAttribute(trailPositions,3));
  trailGeometry.setAttribute('aSize',new THREE.BufferAttribute(trailSizes,1));trailGeometry.setAttribute('aAge',new THREE.BufferAttribute(trailAges,1));
  const trailMaterial=new THREE.ShaderMaterial({uniforms:{uPixelRatio:{value:Math.min(devicePixelRatio,1.75)}},
    vertexShader:`attribute float aSize,aAge;uniform float uPixelRatio;varying float vAge;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*700.*uPixelRatio/-mv.z,.6,10.);vAge=aAge;}`,
    fragmentShader:`varying float vAge;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float a=exp(-r*r*19.)*sin(vAge*3.14159)*.65;vec3 c=mix(vec3(.1,.65,1.6),vec3(.12,.18,.68),vAge);gl_FragColor=vec4(c,a);}`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const trail=new THREE.Points(trailGeometry,trailMaterial);trail.frustumCulled=false;trail.renderOrder=5;trailGroup.add(trail);
  const ribbonMaterial=new THREE.ShaderMaterial({uniforms:{uTime:time},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime;varying vec2 vUv;void main(){
      float d=abs(vUv.y-.5)*2.;float taper=pow(clamp(1.-vUv.x,0.,1.),1.7);
      float wisps=.65+.35*sin(vUv.x*85.-uTime*.8+sin(vUv.x*24.)*2.);
      float a=(exp(-d*d*7.)*.085+exp(-d*d*110.)*.08)*taper*wisps;
      gl_FragColor=vec4(mix(vec3(.04,.58,1.3),vec3(.12,.23,.7),vUv.x),a);
    }`,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
  const ribbons=[];
  for(const side of [-1,1]){
    const n=130,g=new THREE.BufferGeometry(),positions=new Float32Array((n+1)*6),uv=[],ids=[];
    for(let i=0;i<=n;i++){uv.push(i/n,0,i/n,1);if(i<n){const a=i*2;ids.push(a,a+1,a+2,a+2,a+1,a+3);}}
    g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);
    const mesh=new THREE.Mesh(g,ribbonMaterial);mesh.frustumCulled=false;mesh.renderOrder=4;trailGroup.add(mesh);
    ribbons.push({side,n,geometry:g,positions});
  }
  // A fixed-rate ring stores emitted world coordinates. An old sample must never
  // be transformed by the whale's current matrix when the pilot changes course.
  const historyCapacity=280,historyStep=.05,wakeDuration=13;
  const historyTimes=new Float64Array(historyCapacity);
  const historyPositions=new Float64Array(historyCapacity*6);
  let historyHead=0,historyCount=0,nextHistoryAt=0,trailClock=0,swimTime=0,initialized=false;
  const tip=new THREE.Vector3(),sample=new THREE.Vector3(),sampleAhead=new THREE.Vector3();
  const ribbonNormal=new THREE.Vector3(),tangent=new THREE.Vector3(),viewDirection=new THREE.Vector3();
  const backwards=new THREE.Vector3(),currentTips=[new THREE.Vector3(),new THREE.Vector3()];
  const previousTips=[new THREE.Vector3(),new THREE.Vector3()];
  const warmTips=[new THREE.Vector3(),new THREE.Vector3()];
  const eyeAnchor=new THREE.Vector3(-17.2,0,0),eyeFrame=new THREE.Quaternion(),eyeCamera=new THREE.Vector3();
  const restTip=new THREE.Vector3();
  function tipAt(side,spread=1,target=tip){
    restTip.set(25.2,1.05,side*(4+spread*6.6));rig.deformPoint(restTip,target);
    return group.localToWorld(target);
  }
  function appendHistory(stamp,left,right){
    const at=historyHead*6;
    historyTimes[historyHead]=stamp;
    historyPositions[at]=left.x;historyPositions[at+1]=left.y;historyPositions[at+2]=left.z;
    historyPositions[at+3]=right.x;historyPositions[at+4]=right.y;historyPositions[at+5]=right.z;
    historyHead=(historyHead+1)%historyCapacity;
    historyCount=Math.min(historyCount+1,historyCapacity);
  }
  const historyIndex=i=>(historyHead-historyCount+historyCapacity+i)%historyCapacity;
  function readHistory(stamp,side,target){
    const sideOffset=side<0?0:3;
    const first=historyIndex(0),last=historyIndex(historyCount-1);
    if(stamp>=historyTimes[last]){
      const at=last*6+sideOffset;
      target.fromArray(historyPositions,at);
      const span=trailClock-historyTimes[last];
      if(span>1e-6)target.lerp(currentTips[side<0?0:1],THREE.MathUtils.clamp((stamp-historyTimes[last])/span,0,1));
      return target;
    }
    if(stamp<=historyTimes[first])return target.fromArray(historyPositions,first*6+sideOffset);
    let lo=0,hi=historyCount-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(historyTimes[historyIndex(mid)]>stamp)hi=mid;else lo=mid;}
    const a=historyIndex(lo),b=historyIndex(hi),at=a*6+sideOffset,bt=b*6+sideOffset;
    const blend=(stamp-historyTimes[a])/(historyTimes[b]-historyTimes[a]);
    target.set(
      THREE.MathUtils.lerp(historyPositions[at],historyPositions[bt],blend),
      THREE.MathUtils.lerp(historyPositions[at+1],historyPositions[bt+1],blend),
      THREE.MathUtils.lerp(historyPositions[at+2],historyPositions[bt+2],blend));
    return target;
  }
  function resetParticle(p,prewarm=false){
    if(prewarm){
      p.age=random()*p.life;
      readHistory(trailClock-p.age,p.side,tip);
      tip.x+=(random()-.5)*p.age*.15;
      tip.y+=(random()-.5)*(.2+p.age*.14);
      tip.z+=(random()-.5)*(.2+p.age*.14);
    }else tipAt(p.side,p.spread);
    p.x=tip.x;p.y=tip.y;p.z=tip.z;
    // Drift is captured at birth, so turns only affect newly emitted dust.
    const drift=1.1+p.spread*.8;
    p.vx=backwards.x*drift;p.vy=backwards.y*drift-.07;p.vz=backwards.z*drift;
  }
  function resetTrail(){initialized=false;historyHead=0;historyCount=0;rig.reset();}
  function update(t,dt,camera,pose){
    const step=Number.isFinite(dt)?THREE.MathUtils.clamp(dt,0,.12):0;
    const speed=pose&&Number.isFinite(pose.speed)?Math.abs(pose.speed):0;
    swimTime+=step*(1+THREE.MathUtils.clamp(speed/32,0,1)*.42+(pose?.boost ? .15 : 0));
    time.value=swimTime;
    if(pose){
      group.position.copy(pose.position);group.position.y+=Math.sin(t*.65)*.15;
      group.rotation.set(pose.bank||0,pose.yaw||0,-(pose.pitch||0),'YZX');
    }else{
      group.position.set(-2+Math.sin(t*.085)*1.6,23+Math.sin(t*.24)*.4,Math.sin(t*.11)*1.3);
      group.rotation.set(Math.sin(t*.19)*.018,Math.sin(t*.12)*.04,-.028+Math.sin(t*.3)*.022,'YZX');
    }
    rig.update(pose||{yaw:group.rotation.y,pitch:-group.rotation.z,bank:group.rotation.x},step);
    group.updateMatrixWorld(true);cameraLocal.value.copy(camera.position);group.worldToLocal(cameraLocal.value);
    // Trace the nebula in the frame of the core. Its enclosing volume and all
    // internal stars use the same bent spine as the outer skin.
    rig.toRestAt(cameraLocal.value,-4.9,volumeCamera.value);
    rig.toRestAt(cameraLocal.value,-17.2,eyeCamera);rig.frameAt(-17.2,eyeFrame);
    for(const eyeSide of eyeSides){
      eyeSide.group.visible=eyeCamera.z*eyeSide.side>2;
      rig.deformPoint(eyeAnchor,eyeSide.group.position);eyeSide.group.quaternion.copy(eyeFrame);
    }
    backwards.set(1,0,0).applyQuaternion(group.quaternion).normalize();
    tipAt(-1,1,currentTips[0]);tipAt(1,1,currentTips[1]);
    const previousClock=trailClock;trailClock+=step;
    if(!initialized){
      // Start with a short local wake instead of a line reaching to world origin.
      for(let i=historyCapacity-1;i>=0;i--){
        const age=i*historyStep;
        warmTips[0].copy(currentTips[0]).addScaledVector(backwards,age*1.45);
        warmTips[1].copy(currentTips[1]).addScaledVector(backwards,age*1.45);
        warmTips[0].y-=age*.06;warmTips[1].y-=age*.06;
        appendHistory(trailClock-age,warmTips[0],warmTips[1]);
      }
      nextHistoryAt=trailClock+historyStep;
      for(const p of particles)resetParticle(p,true);
      initialized=true;
    }else{
      while(nextHistoryAt<=trailClock){
        const blend=step>0?THREE.MathUtils.clamp((nextHistoryAt-previousClock)/step,0,1):1;
        warmTips[0].lerpVectors(previousTips[0],currentTips[0],blend);
        warmTips[1].lerpVectors(previousTips[1],currentTips[1],blend);
        appendHistory(nextHistoryAt,warmTips[0],warmTips[1]);
        nextHistoryAt+=historyStep;
      }
    }
    previousTips[0].copy(currentTips[0]);previousTips[1].copy(currentTips[1]);
    for(const ribbon of ribbons){
      for(let i=0;i<=ribbon.n;i++){
        const age=i/ribbon.n*wakeDuration;
        readHistory(trailClock-age,ribbon.side,sample);
        readHistory(trailClock-Math.max(0,age-.08),ribbon.side,sampleAhead);
        tangent.subVectors(sampleAhead,sample);
        if(tangent.lengthSq()<1e-6)tangent.copy(backwards);
        viewDirection.subVectors(camera.position,sample);
        ribbonNormal.crossVectors(tangent,viewDirection);
        if(ribbonNormal.lengthSq()<1e-6)ribbonNormal.set(0,1,0);
        ribbonNormal.normalize().multiplyScalar(.11+age*.095);
        sample.y-=age*.045;
        const offset=i*6;
        ribbon.positions[offset]=sample.x-ribbonNormal.x;ribbon.positions[offset+1]=sample.y-ribbonNormal.y;ribbon.positions[offset+2]=sample.z-ribbonNormal.z;
        ribbon.positions[offset+3]=sample.x+ribbonNormal.x;ribbon.positions[offset+4]=sample.y+ribbonNormal.y;ribbon.positions[offset+5]=sample.z+ribbonNormal.z;
      }
      ribbon.geometry.attributes.position.needsUpdate=true;
    }
    for(let i=0;i<trailCount;i++){
      const p=particles[i];p.age+=step;
      if(p.age>p.life){p.age=0;resetParticle(p);}
      p.x+=step*(p.vx+Math.cos(p.phase+t*.29)*.12);
      p.y+=step*(p.vy+Math.sin(p.phase+t*.4)*.1);
      p.z+=step*(p.vz+Math.sin(p.phase+t*.35)*.16);
      trailPositions[i*3]=p.x;trailPositions[i*3+1]=p.y;trailPositions[i*3+2]=p.z;
      trailSizes[i]=.035+p.spread*p.spread*.16;trailAges[i]=Math.max(.002,p.age/p.life);
    }
    trailGeometry.attributes.position.needsUpdate=true;trailGeometry.attributes.aAge.needsUpdate=true;trailGeometry.attributes.aSize.needsUpdate=true;
  }
  // GPU bending can extend beyond the original static mesh bounding spheres.
  group.traverse(object=>{if(object.isMesh||object.isPoints||object.isLine)object.frustumCulled=false;});
  return {group,trailGroup,update,resetTrail,rig};
}
