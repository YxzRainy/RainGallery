import * as T from 'three';
const {sin,cos,PI}=Math;

// All activity coordinates live in the local space of the floating island.
// The kite's bridle starts at the animated hand and ends at its moving spar.
export function makeKite(shop,villager,ground) {
  const {bones,group,part,rod,joint}=shop;
  const flier=villager(shop,'Kite flyer',{
    coat:'#f39b26',trim:'#d63828',skin:'#e4a071',hair:'#3d2522',hat:'cap',cap:'#217d91'
  },.928);
  const {root,body,arms,neck}=flier;
  root.position.set(.613,ground(.3,10.17)+.351,12.47);
  root.rotation.y=-.94;
  const spool=joint(arms[0].hand);
  part(spool,'tube','#794426',0,.015,0,.032,.25,.032,0,0,1.57);
  part(spool,'tube','#f6dd9a',-.09,.015,0,.072,.093,.072,0,0,1.57);

  const sail=joint(bones);
  sail.name='Kite';
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const outer=[v(0,.89,0),v(-.806,.107,-.107),v(0,-1.21,0),v(.806,.107,-.107)];
  const center=v(0,.1,.116);
  const pos=[],rgb=[];
  function triangle(a,b,c,tint){
    const color=new T.Color(tint);
    for(const p of [a,b,c]){
      pos.push(p.x,p.y,p.z);
      rgb.push(color.r,color.g,color.b);
    }
  }
  for(let i=0;i<4;i++){
    const a=outer[i], b=outer[(i+1)%4];
    const midA=center.clone().lerp(a,.54), midB=center.clone().lerp(b,.54);
    const innA=center.clone().lerp(a,.42), innB=center.clone().lerp(b,.42);
    triangle(center,innA,innB,i%2?'#ef582f':'#ffd563');
    triangle(innA,midA,midB,'#fff0c4');
    triangle(innB,innA,midB,'#fff0c4');
    triangle(midA,a,b,i%2?'#ed4d2d':'#ffac25');
    triangle(midB,midA,b,i%2?'#ed4d2d':'#ffac25');
    rod(sail,'tube','#93411d',a.toArray(),b.toArray(),.014);
    rod(sail,'tube','#97482a',a.toArray(),center.toArray(),.013);
  }
  part(sail,'glass','#fff3ad',0,.103,.132,.084,.084,.036);
  const cloth=new T.BufferGeometry();
  cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  cloth.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const fabric=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const kite=new T.Mesh(cloth,fabric);
  group.add(kite);

  const cord=new T.BufferGeometry();
  const linePositions=new T.BufferAttribute(new Float32Array(41*3),3);
  cord.setAttribute('position',linePositions);
  const cordMat=new T.LineBasicMaterial({color:'#7a5e45',transparent:true,opacity:.74,depthWrite:false});
  const line=new T.Line(cord,cordMat);
  line.frustumCulled=false;
  group.add(line);
  const tail=[];
  for(let i=0;i<19;i++){
    const knot=joint(sail);
    part(knot,'box',i%2?'#c43923':'#f77432',0,-.071,0,.044,.154,.028);
    if(i%4===1){
      for (const side of [-1,1]){
        part(knot,'taper',i%8===1?'#fa6b32':'#ffbc3d',.11*side,0,0,.102,.201,.045,.12,0,side*1.54);
      }
      part(knot,'glass','#ffe890',0,0,0,.04,.051,.057);
    }
    tail.push(knot);
  }
  const start=v(),end=v(),p=v(),day=new T.Color('#593e26'),moon=new T.Color('#eab981');
  return (t,n)=>{
    flier.idle(t,.75);
    const pull=sin(t*1.46+sin(t*.47));
    body.rotation.x=-.08-.052*pull;
    neck.rotation.set(-.54+.084*pull,-.22+.11*sin(t*.97),-.07);
    arms[0].arm.rotation.x=-1.74-.25*pull;
    arms[0].elbow.rotation.x=-.75+.076*sin(t);
    arms[1].arm.rotation.x=-.74-.11*pull;
    arms[1].elbow.rotation.x=-1.12;
    arms[1].elbow.rotation.y=-.89;
    sail.position.set(-3.65+sin(t*.58)*1.14+.37*sin(t*1.6),11.84+.67*sin(t*.75)+.31*cos(t*1.21),12.78+.85*cos(t*.39));
    sail.rotation.set(.19+.081*sin(t*.71),.49+.31*sin(t*.44),.25+.25*sin(t*.85));
    kite.position.copy(sail.position);
    kite.quaternion.copy(sail.quaternion);
    fabric.color.setRGB(1+n*.77,1+n*.09,1-.53*n);
    start.set(-.09,.015,0);
    spool.localToWorld(start);
    end.copy(center);
    sail.localToWorld(end);
    for(let i=0;i<=40;i++){
      const u=i/40;
      p.lerpVectors(start,end,u);
      const slack=sin(PI*u);
      p.x+=slack*(.51+.16*sin(t*1.54-u*4.3));
      p.y-=slack*(.42+.14*pull);
      p.z+=slack*.36;
      linePositions.setXYZ(i,p.x,p.y,p.z);
    }
    cordMat.color.copy(day).lerp(moon,n);
    linePositions.needsUpdate=true;
    p.copy(outer[2]);
    for(let i=0;i<tail.length;i++){
      const knot=tail[i];
      knot.position.copy(p);
      const swing=.42+.5*sin(t*2.47-i*.462)+.22*sin(t-i*.216);
      const pitch=.38*sin(t*1.76-i*.31);
      knot.rotation.set(pitch,0,swing);
      p.x+=.14*sin(swing);
      p.y-=.14*cos(swing)*cos(pitch);
      p.z-=.14*cos(swing)*sin(pitch);
    }
  };
}

// Tip the brass watering can about its handle. The water particles originate
// at the spout's world transform and follow short gravity-driven arcs.
export function createWateringCan(shop,villager,ground) {
  const {bones,joint,part,rod}=shop;
  const gardener=villager(shop,'The gardener',{
    coat:'#187c82',trim:'#e44b28',skin:'#ffca91',hair:'#7d3927',hat:'straw',skirt:true
  },.962);
  const {root,body,arms,neck}=gardener;
  root.position.set(1.88,ground(1.88,7.42)+.02,7.42);
  root.rotation.y=.37;
  part(body,'box','#fff3c7',0,.221,.143,.245,.27,.034);
  part(body,'box','#dd7b45',0,.173,.167,.153,.103,.032);
  const can=joint(arms[1].hand);
  const brass='#c07d3c', rim='#f1be56';
  part(can,'ring',brass,0,-.107,0,.109,.116,.11,0,1.57);
  part(can,'taper',brass,0,-.255,0,.138,.21,.138);
  part(can,'tube',rim,0,-.343,0,.14,.034,.14);
  part(can,'tube',rim,0,-.15,0,.118,.027,.118);
  rod(can,'taper',brass,[0,-.28,.052],[0,-.062,.384],.04);
  const tip=part(can,'taper',rim,0,-.05,.388,.064,.063,.064,-1.99);
  const drops=Array.from({length:23},()=>part(bones,'bead','#97e5fc',0,0,0,.014,.028,.014));
  const spout=new T.Vector3();
  for(let i=0;i<20;i++){
    const x=2.58+.83*cos(2.4*i)*Math.sqrt(i/20);
    const z=8.38+.5*sin(2.4*i)*Math.sqrt(i/20);
    const y=ground(x,z), h=.25+.09*cos(i*1.75);
    part(bones,'tube','#376237',x,y+h*.5,z,.013,h,.013);
    for(const side of [-1,1])part(bones,'bead','#6fb041',x+side*.048,y+h*.55,z,.098,.038,.072,-.2,i,side*.71);
    const tint=['#fc8583','#ffdc5b','#fef8cf','#b493dd'][i%4];
    for(let j=0;j<5;j++){
      const a=j*1.25664;
      part(bones,'bead',tint,x+cos(a)*.051,y+h,z+sin(a)*.051,.054,.031,.05);
    }
    part(bones,'bead','#ed9130',x,y+h+.024,z,.037,.038,.037);
  }
  return t=>{
    gardener.idle(t,1.5);
    const pour=T.MathUtils.smoothstep(sin(.83*t+.5),-.65,.39);
    body.rotation.x=.097+.26*pour;
    neck.rotation.set(.27+.08*pour,.27+.184*cos(t),.044*sin(t));
    arms[0].arm.rotation.set(-.38,0,-.26);
    arms[0].elbow.rotation.set(-.95,1.14,0);
    arms[1].arm.rotation.set(-1.12-.21*pour,0,.054);
    arms[1].elbow.rotation.x=-1.08;
    can.rotation.x=.04+.864*pour-arms[1].arm.rotation.x-arms[1].elbow.rotation.x-body.rotation.x;
    tip.getWorldPosition(spout);
    const distance=spout.y-ground(spout.x,spout.z);
    for(let i=0;i<drops.length;i++){
      const d=drops[i], u=(t*2.72+i*.618)%1;
      const spread=.215+.079*sin(i*8.9);
      d.position.set(spout.x+u*(.091+.093*cos(i*1.291)),spout.y-distance*(.21*u+.79*u*u),spout.z+u*spread);
      const size=.016*pour*sin(u*PI)**.38+.0001;
      d.scale.set(size,size*2.24,size);
      d.rotation.x=-.41+.26*u;
    }
  };
}

function teaSteam(group,x,y,z){
  const geometry=new T.BufferGeometry();
  const phase=Float32Array.from({length:22},(_,i)=>i/22);
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(66),3));
  geometry.setAttribute('aPhase',new T.BufferAttribute(phase,1));
  const time={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{uTime:time},transparent:true,depthWrite:false,
    vertexShader:`
      attribute float aPhase;
      uniform float uTime;
      varying float vDensity;
      void main(){
        float t=fract(aPhase+.43*uTime);
        float drift=.132*t*sin(10.*t-uTime*1.58);
        vec3 p=vec3(.32*t*t+drift,.87*t,.064*sin(8.*t-uTime)*t);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((45.+245.*t)/max(.15,-eye.z),1.,86.);
        vDensity=sin(3.14159*t)*.143*(1.-t);
      }`,
    fragmentShader:`
      varying float vDensity;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.96,.84,.68,vDensity*(1.-smoothstep(.035,.5,r)));
      }`
  });
  const steam=new T.Points(geometry,material);
  steam.frustumCulled=false;
  steam.position.set(x+.35,y+.805,z);
  group.add(steam);
  return time;
}

// The back of the garden has a separate scene: a villager keeping tea
// warm on a little stone hearth. Real firelight catches the nearby foliage.
export function createHearth(shop,villager,sit,ground) {
  const {group,bones,joint,part,rod}=shop;
  const keeper=villager(shop,'Tea by the hearth',{
    coat:'#284f87',trim:'#da6527',hair:'#47322b',skin:'#daa071',hat:'cap',cap:'#d76426'
  },1.04);
  const {root,body,neck,arms}=keeper;
  sit(keeper);
  const x=.8,z=-6.74,y=ground(x,z);
  const camp=joint(bones,x,y,z);
  const steam=teaSteam(group,x,y,z);
  const emberLight=new T.PointLight('#ff912c',1,4.8,2);
  emberLight.position.set(x,y+.71,z+.24);
  group.add(emberLight);
  const seatX=-.53,seatZ=-5.89,base=ground(seatX,seatZ);
  root.position.set(seatX,base-.006,seatZ);
  root.rotation.y=2.14;
  const log=joint(bones,seatX,base+.234,seatZ,0,2.14);
  part(log,'tube','#64432d',0,0,0,.251,1.58,.251,0,0,1.571);
  for(const side of [-1,1]){
    part(log,'tube','#ca8651',side*.801,0,0,.215,.029,.215,0,0,1.571);
    part(log,'ring','#996137',side*.82,0,0,.132,.132,.132,0,1.571);
  }
  const cup=joint(arms[0].hand);
  part(cup,'taper','#8bd3be',0,.04,.064,.074,.134,.074,PI);
  part(cup,'ring','#83c5a5',-.051,.045,.05,.057,.053,.07);
  part(cup,'tube','#652e18',0,.11,.064,.067,.009,.067);
  const flames=[], sparks=[];
  part(camp,'tube','#493935',0,.017,0,.65,.049,.65);
  for(let i=0;i<13;i++){
    const a=i*PI*2/13;
    part(camp,'bead',i%2?'#8b8170':'#625d51',.59*cos(a),.078,.59*sin(a),.193,.174,.205,0,a);
    const f=part(camp,'flame',i%2?'#ffdb6a':'#ff6a14',cos(a)*.169,.256,.154*sin(a),.116,.286,.106);
    flames.push(f);
    sparks.push(part(camp,'ember','#ffbc41',0,0,0,.022,.033,.021));
  }
  for(let j=0;j<4;j++){
    const a=j*PI/2+.45;
    rod(camp,'tube','#512f1d',[.409*cos(a),.084,.409*sin(a)],[-.21*cos(a),.231,-.21*sin(a)],.092);
  }
  const iron='#394148';
  for(const sign of [-1,1]){
    rod(camp,'tube','#564231',[.607*sign,.015,0],[.509*sign,1.17,0],.039);
  }
  rod(camp,'tube',iron,[-.69,1.087,0],[.69,1.087,0],.028);
  part(camp,'ring',iron,0,.866,0,.213,.235,.185);
  part(camp,'ball',iron,0,.635,0,.264,.193,.26);
  part(camp,'tube','#b47741',0,.736,0,.246,.058,.246);
  part(camp,'ball','#684639',0,.797,0,.078,.056,.077);
  rod(camp,'taper',iron,[.139,.612,0],[.343,.787,0],.064);
  return (t,n)=>{
    steam.value=t;
    keeper.idle(t,.2);
    const sip=T.MathUtils.smootherstep(sin(.81*t+.29),.22,.89);
    body.rotation.x=.09+.035*sin(t);
    neck.rotation.set(.19-.27*sip,.32*sin(.52*t),.018*cos(t));
    arms[1].arm.rotation.x=-.42;
    arms[1].elbow.rotation.x=-.54;
    arms[0].arm.rotation.x=-.42-.79*sip;
    arms[0].elbow.rotation.set(-1.48-.46*sip,.53,0);
    cup.rotation.x=-arms[0].arm.rotation.x+1.4-.18*sip;
    const flicker=sin(t*7.8)*.096+cos(t*11.8)*.046+sin(t*3.4)*.093;
    emberLight.intensity=(.97+n*3.74)*(1+flicker);
    for(let i=0;i<flames.length;i++){
      const f=flames[i], high=.338+.071*sin(6.41*t+i*2.03)+.102*cos(t*9.24+i);
      f.position.y=.133+high*.5;
      f.scale.y=high;
      f.rotation.z=.19*sin(t*3.14+i*.56);
      const a=(t*(.26+.034*(i%5))+.619*i)%1;
      const spark=sparks[i];
      spark.position.set(.18*sin(i+t*2.15)+.62*a*a,.26+1.69*a,.27*sin(i*3.9+a*4.31));
      spark.scale.setScalar(.019*sin(a*PI)+.0001);
    }
  };
}
