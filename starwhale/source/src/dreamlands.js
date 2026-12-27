import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceMathGLSL } from './shader-math.js';

// Three living landmarks, all mesh, mathematics and light. No asset loaders.
export function createDreamlands(THREE,{mobile=false}={}){
  const group=new THREE.Group();group.name='The archipelago of impossible dreams';
  const time={value:0},shared={uTime:time};
  let seed=472936;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const between=(a,b)=>a+(b-a)*random();
  const animated=[];
  const noise=`
    float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float n=0.,w=.5;for(int i=0;i<4;i++){n+=noise3(p)*w;p=p*2.04+7.3;w*=.5;}return n;}
  `;
  const stone=new THREE.MeshStandardMaterial({color:'#4d6d80',roughness:.78,metalness:.22,emissive:'#0a2438',emissiveIntensity:.3});
  const paleStone=new THREE.MeshStandardMaterial({color:'#94b8bb',roughness:.61,metalness:.24,emissive:'#163f4b',emissiveIntensity:.4});
  const gold=new THREE.MeshStandardMaterial({color:'#ac9460',metalness:.7,roughness:.35,emissive:'#4b3217',emissiveIntensity:.18});
  const glow=new THREE.MeshBasicMaterial({color:new THREE.Color(.19,.9,1.25),toneMapped:false,transparent:true,opacity:.82});
  const pearl=new THREE.MeshBasicMaterial({color:new THREE.Color(1.15,.68,.35),toneMapped:false});
  const transform=new THREE.Object3D();
  function instances(geometry,material,poses,parent){
    const mesh=new THREE.InstancedMesh(geometry,material,poses.length);
    poses.forEach((pose,i)=>{
      transform.position.set(...pose.p);transform.rotation.set(...(pose.r||[0,0,0]));transform.scale.set(...(pose.s||[1,1,1]));
      transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
      if(pose.color)mesh.setColorAt(i,new THREE.Color(pose.color));
    });mesh.instanceMatrix.needsUpdate=true;parent.add(mesh);return mesh;
  }
  function curveLine(points,color,opacity=.7){
    const geometry=new THREE.BufferGeometry().setFromPoints(points);
    return new THREE.Line(geometry,new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  }
  function arc(radius,tube,start,length,material,parent){
    const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,Math.max(12,Math.floor(length*32)),length),material);
    mesh.rotation.z=start;parent.add(mesh);return mesh;
  }

  // STAR-RING TEMPLE — segmented masonry, open sky in place of a roof.
  const temple=new THREE.Group();temple.name='星环圣殿';temple.position.set(-92,49,-82);temple.rotation.y=.55;group.add(temple);
  const rings=[];
  for(let layer=0;layer<3;layer++){
    const ring=new THREE.Group();ring.rotation.x=[0,.27,-.32][layer];ring.rotation.y=[0,-.2,.17][layer];temple.add(ring);
    const radius=[35.5,42,30.6][layer],blocks=[],bands=[],letters=[];
    for(let i=0;i<96;i++){
      const a=i/96*Math.PI*2;
      // Gaps stay visible and break the circular silhouette into floating ruins.
      if((i+layer*11)%27<3||(layer===2&&i>32&&i<47))continue;
      const r=radius+Math.sin(i*1.7+layer)*.12;
      blocks.push({p:[Math.cos(a)*r,Math.sin(a)*r,between(-.1,.1)],r:[0,0,a],s:[layer===0?2.1:1.05,Math.PI*2*radius/96*.83,layer===0?3:1.5]});
      if(i%3===0){
        bands.push({p:[Math.cos(a)*(radius-.15),Math.sin(a)*(radius-.15),layer===0?1.56:.84],r:[0,0,a],s:[layer===0?2.25:1.35,.075,.05]});
        letters.push({p:[Math.cos(a)*(radius-.1),Math.sin(a)*(radius-.1),layer===0?1.61:.89],r:[0,0,a+Math.PI/4],s:[.11,.46,.09]});
      }
    }
    instances(new THREE.BoxGeometry(1,1,1),layer===0?paleStone:stone,blocks,ring);
    instances(new THREE.BoxGeometry(1,1,1),gold,bands,ring);
    instances(new THREE.BoxGeometry(1,1,1),glow,letters,ring);
    for(const [start,length] of [[.08,1.48],[1.72,1.12],[3.15,1.42],[4.82,1.19]]){
      const thread=arc(radius-(layer===0?1.1:.58),.065,start,length,glow,ring);thread.position.z=layer===0?1.58:.87;
      if(layer===0){const rim=arc(radius+1.1,.08,start,length,gold,ring);rim.position.z=1.58;}
    }
    rings.push(ring);
  }
  const orbitingGlyphs=[];
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.65,0),i%3===0?pearl:glow);
    shard.position.set(Math.cos(a)*46,Math.sin(a)*46,Math.sin(a*3)*2);shard.scale.set(.45,1.8,.45);temple.add(shard);orbitingGlyphs.push(shard);
  }
  const stairs=[];
  for(let i=0;i<16;i++){
    const a=-.7+i*.105,r=29+i*.28;
    stairs.push({p:[Math.sin(a)*r,-37-i*.43,7+Math.cos(a)*r*.55],r:[0,-a,between(-.03,.03)],s:[3.8,.42,2.1]});
  }
  instances(new THREE.BoxGeometry(1,1,1),stone,stairs,temple);
  // A narrow river of light travels around a ring, instead of filling its opening.
  const ringDustCount=mobile?320:700,ringDustGeo=new THREE.BufferGeometry(),ringDust=new Float32Array(ringDustCount*3);
  for(let i=0;i<ringDustCount;i++)ringDust.set([random()*Math.PI*2,35+between(-1.2,1.2),between(-.7,.7)],i*3);
  ringDustGeo.setAttribute('position',new THREE.BufferAttribute(ringDust,3));
  const ringDustMat=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float uTime;varying float vAlpha;void main(){float a=position.x+uTime*.032;vec3 p=vec3(cos(a)*position.y,sin(a)*position.y,position.z+sin(a*6.+uTime*.2)*.3);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(170./-mv.z,1.,3.);vAlpha=.4+.4*sin(a*3.+uTime*.5);}`,
    fragmentShader:`varying float vAlpha;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(.25,.9,1.25,exp(-r*r*24.)*vAlpha);}`});
  const ringStars=new THREE.Points(ringDustGeo,ringDustMat);ringStars.frustumCulled=false;temple.add(ringStars);
  const templeLight=new THREE.PointLight('#50c9df',400,100,2);temple.add(templeLight);
  animated.push(t=>{
    rings[0].rotation.z=Math.sin(t*.035)*.035;
    rings[1].rotation.z=t*.019;rings[2].rotation.z=-t*.024;
    orbitingGlyphs.forEach((shard,i)=>{shard.position.z=Math.sin(t*.32+i)*1.8;shard.rotation.y=t*.16+i;});
    temple.position.y=49+Math.sin(t*.17)*.7;
  });

  // CLOUD COROLLA — translucent petals and luminous roots form the architecture.
  const flower=new THREE.Group();flower.name='云上花冠';flower.position.set(58,9,-74);group.add(flower);
  function petalGeometry(length,width,height){
    const positions=[],uv=[],ids=[],nx=42,nv=20;
    for(let i=0;i<=nx;i++)for(let j=0;j<=nv;j++){
      const u=i/nx,v=j/nv*2-1,w=Math.pow(Math.max(.0001,Math.sin(u*Math.PI)),.72)*width;
      const x=u*length,z=v*w;
      const y=-Math.sin(u*Math.PI)*3.5+u*u*u*height+v*v*Math.sin(u*Math.PI)*2.8;
      positions.push(x,y,z);uv.push(u,j/nv);
    }
    for(let i=0;i<nx;i++)for(let j=0;j<nv;j++){
      const a=i*(nv+1)+j,b=a+nv+1;ids.push(a,a+1,b,b,a+1,b+1);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(ids);geometry.computeVertexNormals();return geometry;
  }
  const petalMaterial=new THREE.ShaderMaterial({uniforms:shared,transparent:true,side:THREE.DoubleSide,depthWrite:false,
    vertexShader:`uniform float uTime;varying vec2 vUv;varying vec3 vWorld,vNormal;${surfaceMathGLSL}void main(){vUv=uv;vec3 p=position;p.y+=sin(uTime*.34+p.x*.075)*uv.x*uv.x*.6;vWorld=(modelMatrix*vec4(p,1.)).xyz;vNormal=surfaceNormalize(mat3(modelMatrix)*normal,vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader:`uniform float uTime;varying vec2 vUv;varying vec3 vWorld,vNormal;${surfaceMathGLSL}void main(){vec3 N=surfaceNormalize(vNormal,vec3(0.,1.,0.)),V=surfaceNormalize(cameraPosition-vWorld,N);float rim=surfaceRim(abs(dot(N,V)),2.);float veins=pow(.5+.5*cos((vUv.y-.5)*28.+sin(vUv.x*7.)*.7),20.);float edge=pow(abs(vUv.y-.5)*2.,12.);vec3 c=mix(vec3(.06,.25,.36),vec3(.43,.2,.34),smoothstep(.18,.9,vUv.x));c+=rim*vec3(.29,.5,.64)+edge*vec3(.26,.3,.42)+veins*.1*vec3(.38,.39,.55);float pulse=.95+.05*sin(uTime*.4+vUv.x*5.);gl_FragColor=vec4(c*pulse,.48+rim*.27+edge*.12);}`});
  const outerGeometry=petalGeometry(31,9.8,10),innerGeometry=petalGeometry(21,7.1,18);
  const petalPivots=[];
  for(let layer=0;layer<2;layer++){
    const count=layer===0?9:7;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2+(layer?.24:0),pivot=new THREE.Group();
      pivot.position.set(Math.cos(a)*2.5,layer*1.2,-Math.sin(a)*2.5);pivot.rotation.y=a;flower.add(pivot);
      const mesh=new THREE.Mesh(layer?innerGeometry:outerGeometry,petalMaterial);mesh.renderOrder=3;mesh.frustumCulled=false;pivot.add(mesh);petalPivots.push({pivot,layer,a});
    }
  }
  const heart=new THREE.Mesh(new THREE.IcosahedronGeometry(3.1,2),new THREE.MeshStandardMaterial({color:'#e4cca4',emissive:'#ffc98a',emissiveIntensity:.8,metalness:.5,roughness:.28}));
  heart.position.y=6.4;flower.add(heart);
  const heartRings=new THREE.Group();heartRings.position.y=6.4;heartRings.rotation.x=Math.PI/2;flower.add(heartRings);
  arc(5.3,.045,0,Math.PI*2,gold,heartRings);arc(7,.035,0,Math.PI*2,glow,heartRings);
  const seeds=[];
  for(let i=0;i<18;i++){
    const a=i/18*Math.PI*2,r=between(5,8);
    seeds.push({p:[Math.cos(a)*r,between(3,7),Math.sin(a)*r],s:[.15,between(.35,.85),.15]});
  }
  const seedLights=instances(new THREE.SphereGeometry(.5,8,6),pearl,seeds,flower);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshStandardMaterial({color:'#284359',metalness:.4,roughness:.6}));bulb.scale.set(5.5,4.3,5.5);bulb.position.y=-3;flower.add(bulb);
  const rootGeometries=[];
  for(let i=0;i<18;i++){
    const a=i/18*Math.PI*2,length=between(20,42),radius=between(2,5);
    const points=[];
    for(let j=0;j<=16;j++){
      const u=j/16,angle=a+u*1.1;
      points.push(new THREE.Vector3(Math.cos(angle)*(radius+u*between(1.5,3)), -3-u*length, Math.sin(angle)*(radius+u*between(1.5,3))));
    }
    rootGeometries.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),64,between(.045,.085),5,false));
  }
  const rootGeo=mergeGeometries(rootGeometries);rootGeometries.forEach(g=>g.dispose());
  const rootMaterial=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float uTime;varying float vDepth;void main(){vec3 p=position;vDepth=clamp((-p.y-3.)/42.,0.,1.);p.x+=sin(uTime*.28+p.y*.1)*vDepth*1.2;p.z+=cos(uTime*.24+p.y*.08)*vDepth*.9;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float uTime;varying float vDepth;void main(){float pulse=pow(.5+.5*sin(vDepth*24.+uTime*.5),10.);gl_FragColor=vec4(mix(vec3(.19,.64,.9),vec3(.52,.29,.7),vDepth),(.27+pulse*.42)*(1.-vDepth*.74));}`});
  flower.add(new THREE.Mesh(rootGeo,rootMaterial));
  const dewCount=mobile?180:390,dewGeo=new THREE.BufferGeometry(),dewData=new Float32Array(dewCount*3);
  for(let i=0;i<dewCount;i++)dewData.set([random()*Math.PI*2,random(),between(3,11)],i*3);dewGeo.setAttribute('position',new THREE.BufferAttribute(dewData,3));
  const dewMaterial=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float uTime;varying float vAlpha;void main(){float u=fract(position.y+uTime*.025);vec3 p=vec3(cos(position.x+u*.7)*position.z*(1.-u*.5),-42.+u*48.,sin(position.x+u*.7)*position.z*(1.-u*.5));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(180./-mv.z,1.,3.5);vAlpha=sin(u*3.14159)*.7;}`,
    fragmentShader:`varying float vAlpha;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(.6,.63,1.,vAlpha*exp(-r*r*23.));}`});
  const dew=new THREE.Points(dewGeo,dewMaterial);dew.frustumCulled=false;flower.add(dew);
  animated.push(t=>{
    flower.position.y=9+Math.sin(t*.16+.7)*.65;
    petalPivots.forEach(({pivot,layer,a})=>{pivot.rotation.z=(layer?.06:-.025)+Math.sin(t*.21+a*.35)*.055;});
    heart.position.y=6.4+Math.sin(t*.48)*.5;heart.rotation.y=t*.11;heart.rotation.z=Math.sin(t*.3)*.1;
    heartRings.rotation.z=t*.035;seedLights.rotation.y=-t*.022;
  });

  // THE INVERTED FALLS — upward rivers collect into a suspended body of water.
  const falls=new THREE.Group();falls.name='倒流瀑布';falls.position.set(-59,-49,48);group.add(falls);
  const waterMaterial=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,side:THREE.FrontSide,
    vertexShader:`uniform float uTime;varying vec3 vP,vWorld,vNormal;${surfaceMathGLSL}void main(){vP=position;vec3 p=position+normal*(sin(position.x*.7+uTime*.37)*sin(position.y*.55-uTime*.25)*.19);vWorld=(modelMatrix*vec4(p,1.)).xyz;vNormal=surfaceNormalize(mat3(modelMatrix)*normal,vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader:`uniform float uTime;varying vec3 vP,vWorld,vNormal;${noise}${surfaceMathGLSL}void main(){vec3 N=surfaceNormalize(vNormal,vec3(0.,1.,0.)),V=surfaceNormalize(cameraPosition-vWorld,N);float rim=surfaceRim(dot(N,V),2.2);float n=fbm(vP*.42+vec3(uTime*.045,0.,-uTime*.025));float caustic=pow(max(0.,1.-abs(n-.48)*18.),4.);vec3 c=mix(vec3(.009,.08,.19),vec3(.035,.3,.46),n);c+=rim*vec3(.13,.64,.93)+caustic*vec3(.11,.36,.43);gl_FragColor=vec4(c,.42+rim*.42);}`});
  const orb=new THREE.Mesh(new THREE.SphereGeometry(10.4,64,40),waterMaterial);orb.position.y=20;orb.renderOrder=5;falls.add(orb);
  const orbCore=new THREE.Mesh(new THREE.SphereGeometry(7.6,24,20),new THREE.MeshBasicMaterial({color:'#0c3d65',transparent:true,opacity:.28,depthWrite:false}));orbCore.position.y=20;orbCore.renderOrder=4;falls.add(orbCore);
  const orbit=new THREE.Group();orbit.position.y=20;orbit.rotation.set(.5,.2,.3);falls.add(orbit);
  for(const [s,l] of [[0,1.8],[2.2,1.5],[4.1,1.7]])arc(13.3,.07,s,l,gold,orbit);
  const roots=[new THREE.Vector3(-18,0,8),new THREE.Vector3(15,0,12),new THREE.Vector3(4,0,-17)];
  const streamFunction=`
    vec3 river(float u,vec3 root,float phase){
      float edge=sin(u*3.14159265),spread=pow(1.-u,1.22);
      return vec3(root.x*spread+sin(u*7.+phase)*edge*2.1,-43.+u*63.,root.z*spread+cos(u*6.+phase)*edge*2.1);
    }
  `;
  const streamGeometry=new THREE.CylinderGeometry(1,1,1,12,96,true);
  roots.forEach((root,i)=>{
    const material=new THREE.ShaderMaterial({uniforms:{...shared,uRoot:{value:root},uPhase:{value:i*2.1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      vertexShader:`uniform vec3 uRoot;uniform float uPhase;varying vec2 vUv;${streamFunction}void main(){vUv=uv;float u=position.y+.5;vec3 c=river(u,uRoot,uPhase);float r=.82+sin(u*3.14159)*.82;vec3 p=c+vec3(position.x*r,0.,position.z*r);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float uTime,uPhase;varying vec2 vUv;void main(){float thread=pow(.5+.5*sin(vUv.x*18.+sin(vUv.y*13.+uPhase)),4.);float flow=pow(.5+.5*sin(vUv.y*95.-uTime*3.+uPhase),7.);float fade=smoothstep(0.,.06,vUv.y)*(1.-smoothstep(.92,1.,vUv.y));gl_FragColor=vec4(vec3(.08,.52,.88)+flow*vec3(.28,.36,.42),(thread*.14+flow*.12+.045)*fade);}`});
    const mesh=new THREE.Mesh(streamGeometry,material);mesh.renderOrder=3;mesh.frustumCulled=false;falls.add(mesh);
  });
  const sprayCount=mobile?1500:3200,sprayGeometry=new THREE.BufferGeometry(),spray=new Float32Array(sprayCount*3);
  for(let i=0;i<sprayCount;i++)spray.set([random(),i%3,random()],i*3);sprayGeometry.setAttribute('position',new THREE.BufferAttribute(spray,3));
  const sprayMaterial=new THREE.ShaderMaterial({uniforms:{...shared,uRoots:{value:roots},uRatio:{value:Math.min(globalThis.devicePixelRatio||1,1.75)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float uTime,uRatio;uniform vec3 uRoots[3];varying float vAlpha;${streamFunction}void main(){int i=int(position.y);float u=fract(position.x+uTime*(.065+position.z*.018));vec3 p=river(u,uRoots[i],float(i)*2.1);float a=position.z*25.+u*8.;p.x+=cos(a)*(.45+position.z*.65);p.z+=sin(a)*(.45+position.z*.65);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.045+position.z*.1)*650.*uRatio/-mv.z,1.,5.);vAlpha=sin(u*3.14159)*(.28+position.z*.4);}`,
    fragmentShader:`varying float vAlpha;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(.25,.8,1.2,exp(-r*r*20.)*vAlpha);}`});
  const risingWater=new THREE.Points(sprayGeometry,sprayMaterial);risingWater.frustumCulled=false;risingWater.renderOrder=4;falls.add(risingWater);
  const rocks=[];
  for(let i=0;i<13;i++){
    const a=between(0,Math.PI*2),r=between(13,23),y=between(-25,17);
    rocks.push({p:[Math.cos(a)*r,y,Math.sin(a)*r],r:[random()*.4,random()*2,random()*.4],s:[between(1.7,3.5),between(.55,1.1),between(1.2,3)]});
  }
  const waterRocks=instances(new THREE.IcosahedronGeometry(1,0),stone,rocks,falls);
  const basin=new THREE.Group();basin.position.y=-43;basin.rotation.x=Math.PI/2;falls.add(basin);
  arc(22,.24,.15,Math.PI*1.47,stone,basin);arc(21.7,.045,.15,Math.PI*1.47,gold,basin);
  const mistMaterial=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime;varying vec2 vUv;${noise}void main(){vec2 p=(vUv-.5)*2.;float edge=pow(max(0.,1.-dot(p,p)),2.);float n=fbm(vec3(p*3.+vec2(uTime*.015,0.),7.));float d=length(p)-.45;float ring=exp(-d*d*8.);gl_FragColor=vec4(.1,.23,.34,edge*n*ring*.74);}`});
  for(let i=0;i<3;i++){
    const mist=new THREE.Mesh(new THREE.PlaneGeometry(55+i*9,55+i*9),mistMaterial);mist.rotation.x=-Math.PI/2;mist.position.y=-42-i*4;falls.add(mist);
  }
  const waterLight=new THREE.PointLight('#399bd7',650,90,2);waterLight.position.y=13;falls.add(waterLight);
  animated.push(t=>{orb.rotation.y=t*.024;orbit.rotation.y=t*.045;waterRocks.rotation.y=Math.sin(t*.08)*.04;});

  // Small fragments between landmarks give distance a visible scale.
  const islets=[],isletLights=[];
  for(const [x,y,z] of [[-39,16,-82],[14,-12,-90],[32,42,-116],[116,-24,-11],[-113,-34,7]]){
    for(let i=0;i<5;i++)islets.push({p:[x+between(-6,6),y+between(-3,3),z+between(-5,5)],r:[random(),random()*4,random()],s:[between(1.2,3),between(.9,2),between(1,3)]});
    isletLights.push({p:[x,y+1.7,z],s:[.2,.5,.2]});
  }
  instances(new THREE.IcosahedronGeometry(1,0),stone,islets,group);
  instances(new THREE.OctahedronGeometry(1,0),glow,isletLights,group);

  const landmarks=[{id:'temple',group:temple},{id:'flower',group:flower},{id:'falls',group:falls}];
  return {group,landmarks,update(t){time.value=t;for(const update of animated)update(t);}};
}
