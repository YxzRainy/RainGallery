import * as T from 'three';
import { makeKite, createHearth, createWateringCan } from './pastimes.js';

// The fire has a broad orange base, a tapered asymmetric tip and a
// transparent edge, with a separate instanced draw for all flame tongues.
function flameGeometry() {
  const g=new T.CylinderGeometry(.018,1,1,8,7,true);
  const pos=g.attributes.position, colors=[];
  for(let i=0;i<pos.count;i++){
    const p=pos.getY(i)+.5, bulge=1+.57*Math.sin(p*Math.PI);
    pos.setX(i,pos.getX(i)*bulge+p*p*.49);
    pos.setZ(i,pos.getZ(i)*bulge+.14*Math.sin(p*6.28));
    colors.push(2.24-1.26*p,.97*(1-p)**1.83+.04,.104*(1-p)**3,.69-.46*p*p);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  return g;
}

// The joints are ordinary Object3Ds. Draw all boots, faces, cloth and props in
// shared batches so that more residents don't require a draw for every limb.
function workshop(group) {
  const bones=new T.Group(), batches=new Map();
  const shapes={
    ball:new T.SphereGeometry(1,10,7),
    bead:new T.IcosahedronGeometry(1,0),
    box:new T.BoxGeometry(1,1,1),
    taper:new T.CylinderGeometry(.71,1,1,10),
    tube:new T.CylinderGeometry(1,1,1,10),
    point:new T.ConeGeometry(1,1,10),
    ring:new T.TorusGeometry(1,.117,5,16),
    glass:new T.SphereGeometry(1,8,6),
    ember:new T.IcosahedronGeometry(1,1),
    flame:flameGeometry(),
  };
  const ordinary=new T.MeshStandardMaterial({roughness:.86,flatShading:true});
  const glass=new T.MeshStandardMaterial({emissive:'#ffb342',emissiveIntensity:0,roughness:.45});
  const ember=new T.MeshBasicMaterial();
  const flame=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending});
  function joint(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const pivot=new T.Object3D();
    pivot.position.set(x,y,z);
    pivot.rotation.set(rx,ry,rz);
    parent.add(pivot);
    return pivot;
  }
  function part(parent,key,tint,x,y,z,w,h,d,rx,ry,rz){
    const pivot=joint(parent,x,y,z,rx,ry,rz);
    pivot.scale.set(w,h,d);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push({pivot,color:new T.Color(tint)});
    return pivot;
  }
  function rod(parent,key,c,from,to,width){
    const a=new T.Vector3(...from), b=new T.Vector3(...to);
    const mid=a.clone().lerp(b,.5);
    const p=part(parent,key,c,mid.x,mid.y,mid.z,width,a.distanceTo(b),width);
    p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
  }
  function assemble() {
    for(const [key,batch] of batches) {
      const material=key==='glass'?glass:key==='ember'?ember:key==='flame'?flame:ordinary;
      const mesh=new T.InstancedMesh(shapes[key],material,batch.length);
      mesh.castShadow=mesh.receiveShadow=material===ordinary;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.forEach(({color},i)=>mesh.setColorAt(i,color));
      group.add(mesh);
      batch.mesh=mesh;
    }
  }
  function render(night) {
    bones.updateMatrixWorld(true);
    glass.emissiveIntensity=.095+night*3.65;
    for(const batch of batches.values()){
      for(let i=0;i<batch.length;i++)batch.mesh.setMatrixAt(i,batch[i].pivot.matrixWorld);
      batch.mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {bones,group,joint,part,rod,assemble,render};
}

const {sin, cos, PI} = Math;
const leather='#5b372a', cream='#fff2ca', gold='#f1b847', ink='#322934';

function villager(shop,name,outfit,scale=1){
  const {bones,joint,part}=shop;
  const {coat,trim,skin,hair,hat,cap,skirt}=outfit;
  const root=joint(bones);
  root.name=name;
  root.scale.setScalar(scale);
  const hips=joint(root,0,.558,0);
  const body=joint(hips);
  const neck=joint(body,0,.466,0);
  const face=joint(neck,0,.189,.022);
  const legs=[],arms=[];
  for(const side of [-1,1]){
    const thigh=joint(hips,side*.094);
    const knee=joint(thigh,0,-.241);
    const boot=joint(knee,0,-.226);
    part(thigh,'tube',ink,0,-.12,0,.085,.257,.087);
    part(knee,'ball',ink,0,0,0,.081,.087,.084);
    part(knee,'taper','#40465b',0,-.117,0,.072,.225,.071);
    part(knee,'tube',leather,0,-.174,0,.078,.156,.075);
    part(knee,'tube','#9d5832',0,-.104,0,.084,.046,.08);
    part(boot,'ball',leather,0,-.025,.045,.088,.071,.143);
    part(boot,'box','#342530',0,-.074,.038,.16,.039,.219);
    legs.push({thigh,knee,boot,side});

    const arm=joint(body,side*.195,.366,0);
    const elbow=joint(arm,0,-.194,0);
    const hand=joint(elbow,0,-.196,0);
    arm.rotation.z=side*.14;
    part(arm,'ball',coat,0,-.082,0,.09,.152,.099);
    part(elbow,'ball',trim,0,0,0,.064,.074,.072);
    part(elbow,'taper',coat,0,-.085,0,.077,.177,.08);
    part(elbow,'tube',cream,0,-.149,0,.082,.049,.083);
    part(hand,'ball',skin,0,-.021,.007,.062,.078,.066);
    part(hand,'ball',skin,-side*.046,-.013,.045,.029,.041,.032);
    arms.push({arm,elbow,hand,side});
    part(face,'ball',skin,.205*side,0,0,.043,.065,.046);
    part(face,'ball',ink,.081*side,.002,.188,.022,.033,.016);
    part(face,'ball',cream,.076*side,.014,.201,.007,.008,.006);
    part(face,'ball','#df865a',side*.118,-.046,.158,.036,.015,.012,0,.47*side);
    part(face,'ball',hair,.182*side,.052,.027,.044,.108,.116);
  }
  // Boots, doublet, pleated hem, leather belt and a short scarf.
  part(body,'taper',coat,0,.199,0,.219,.428,.153);
  part(body,'ball',coat,0,.357,0,.212,.106,.145);
  part(hips,'taper',coat,0,skirt?-.055:.002,0,skirt?.281:.234,skirt?.328:.169,skirt?.21:.171);
  part(hips,'tube',trim,0,skirt?-.21:-.076,0,skirt?.283:.237,.038,skirt?.211:.171);
  part(body,'tube',leather,0,.093,0,.216,.062,.162);
  part(body,'box',gold,0,.092,.165,.079,.056,.022);
  for(let i=0;i<3;i++)part(body,'bead',gold,0,.184+.073*i,.146-i*.007,.022,.024,.017);
  part(body,'ball',trim,0,.433,0,.218,.074,.187);
  part(body,'ball',trim,-.107,.398,.144,.066,.073,.057);
  const scarf=joint(body,-.116,.415,-.109);
  part(scarf,'box',trim,0,-.141,-.058,.123,.33,.043,.39);
  part(scarf,'box',cream,0,-.254,-.108,.127,.026,.044,.39);

  part(face,'ball',skin,0,0,.008,.211,.218,.204);
  part(face,'ball',skin,0,-.028,.204,.03,.023,.026);
  part(face,'ball','#934838',0,-.088,.19,.036,.01,.012);
  part(face,'ball',hair,0,.061,-.037,.227,.213,.209);
  for(let i=-2;i<=2;i++)part(face,'ball',hair,i*.074,.149-.018*Math.abs(i),.135-.009*i*i,.079,.085,.07,0,0,.5);
  if (hat==='straw'){
    const brim=joint(face,0,.174,0,-.1,0,.067);
    part(brim,'tube','#ebaf50',0,0,0,.35,.043,.327);
    part(brim,'taper','#ffcf72',0,.076,0,.219,.15,.211);
    part(brim,'tube',trim,0,.046,0,.213,.054,.209);
    for(const side of [-1,1])for(let k=0;k<3;k++){
      part(face,'ball',hair,.187*side,-.069-.066*k,-.102,.063,.073,.063);
    }
    for(let i=0;i<6;i++)part(brim,'ball',cream,.19+.04*cos(i*PI/3),.073+.04*sin(i*PI/3),.13,.032,.032,.025);
    part(brim,'ball','#e78426',.191,.077,.155,.031,.032,.026);
  } else if (hat==='cap'){
    part(face,'ball',cap,-.024,.184,-.033,.248,.158,.247,0,0,.21);
    part(face,'tube',cap,0,.135,0,.24,.079,.232);
    part(face,'ball',cream,-.124,.316,-.057,.068,.067,.067);
    part(face,'ball',gold,0,.158,.233,.043,.042,.025);
  } else if (hat==='hood'){
    part(face,'ball',cap,0,.126,-.091,.253,.225,.23,.25);
    part(face,'taper',cap,0,.219,-.025,.242,.174,.23,-.23,0,.085);
    part(face,'point',cap,.072,.346,-.089,.18,.29,.179,-.59,0,-.6);
    part(face,'tube','#803c30',0,.165,0,.246,.047,.239);
    part(face,'ball',cream,-.193,.261,.13,.045,.165,.032,0,0,.59);
  } else {
    part(face,'ball',hair,0,.171,-.202,.134,.126,.121);
    part(face,'tube',trim,0,.155,0,.231,.055,.233);
    for(const side of [-1,1])part(face,'ring','#815034',side*.086,.002,.205,.066,.056,.055);
    part(face,'box','#815034',0,.002,.214,.055,.012,.011);
  }
  function idle(t,phase) {
    const pulse=sin(t*1.95+phase);
    body.rotation.x=.022*pulse;
    body.rotation.z=.013*sin(t*.96+phase);
    neck.rotation.set(.04+.032*pulse,.25*sin(t*.64+phase),-.05*pulse);
    scarf.rotation.x=.27+.2*sin(t*2.16+phase);
    scarf.rotation.z=.18*sin(t*1.78+phase);
  }
  return {root,hips,body,neck,arms,legs,idle};
}

function sit(person) {
  for (const {thigh,knee,boot,side} of person.legs) {
    thigh.rotation.set(-1.42,-side*.14,0);
    knee.rotation.x=1.26;
    boot.rotation.x=.21;
  }
  for (const {arm} of person.arms)arm.rotation.z=0;
}

// Each planted foot travels backward one step in local space, cancelling the
// body's forward travel. Solve each knee from the moving ankle and hip.
function walk(person,distance,weight){
  const step=.322, cycle=distance/step;
  person.hips.position.y=.558-weight*(.021+.012*cos(cycle*2*PI));
  person.hips.rotation.y=weight*.082*cos(cycle*PI);
  for(const {thigh,knee,boot,side} of person.legs){
    const phase=(cycle+(side>0?1:0))%2;
    const swing=phase>1?sin((phase-1)*PI):0;
    const z=weight*step*(phase<1?.5-phase:-.5*cos((phase-1)*PI));
    const y=person.hips.position.y-.094-swing*.084*weight;
    const d=Math.min(.46699,Math.hypot(z,y));
    const bend=Math.acos((d*d-.241*.241-.226*.226)/(2*.241*.226));
    thigh.rotation.x=-Math.atan2(z,y)-Math.atan2(.226*sin(bend),.241+.226*cos(bend));
    knee.rotation.x=bend;
    boot.rotation.x=-bend-thigh.rotation.x+swing*.19*weight;
  }
  for (const {arm,elbow,side} of person.arms){
    arm.rotation.x=-weight*side*.46*cos(cycle*PI);
    elbow.rotation.x=-.25-.082*weight;
  }
}

function makePup(shop){
  const {bones,joint,part}=shop;
  const pup=joint(bones);
  pup.name='Puppy';
  const tan='#dc8034', white='#fff3d6';
  const chest=joint(pup,0,.214,0);
  const tail=joint(chest,0,.071,-.26);
  const head=joint(chest,0,.148,.257);
  const paws=[];
  part(chest,'ball',tan,0,0,0,.15,.148,.349);
  part(chest,'ball',white,0,-.023,.196,.158,.162,.163);
  part(chest,'tube','#239588',0,.076,.216,.164,.064,.151,-.38);
  part(chest,'ball',gold,0,.069,.363,.033,.041,.032);
  part(tail,'ball',tan,0,.046,-.065,.067,.134,.069,-.76);
  part(tail,'ball',white,0,.146,-.112,.061,.077,.062);
  part(head,'ball',tan,0,0,0,.182,.176,.167);
  part(head,'ball',white,0,-.05,.115,.103,.087,.123);
  part(head,'ball',white,0,.038,.148,.034,.097,.022);
  part(head,'ball',ink,0,-.025,.225,.04,.032,.032);
  for(const side of [-1,1]){
    part(head,'point',tan,.11*side,.167,-.034,.078,.201,.077,-.13,0,-side*.34);
    part(head,'point','#d68b78',.115*side,.169,.003,.052,.149,.049,-.14,0,-side*.34);
    part(head,'ball',ink,.086*side,.014,.14,.024,.026,.02);
    for(const end of [-1,1]){
      const foot=joint(chest,side*.093,-.034,end*.203);
      part(foot,'tube',tan,0,-.072,0,.054,.147,.059);
      part(foot,'ball',white,0,-.14,.022,.059,.055,.076);
      paws.push({foot,sign:side*end});
    }
  }
  return (t,p,y,yaw,speed)=>{
    pup.position.set(p.x-.044,y,p.z);
    pup.rotation.y=yaw+.14*sin(t*1.8);
    chest.position.y=.212+.024*speed*Math.abs(sin(9.3*t));
    head.rotation.set(.101+sin(2*t)*.13,.24*sin(t*1.43),.058*cos(t));
    tail.rotation.z=sin(t*10.7)*.83;
    for(const {foot,sign} of paws)foot.rotation.x=sign*sin(9.3*t)*speed*.56;
  };
}

function hillsideWalk(shop,ground){
  const {part,joint}=shop;
  const person=villager(shop,'Lantern keeper',{
    coat:'#c54233',trim:'#ffd15a',skin:'#f4b986',hair:'#52291f',cap:'#bf302c',hat:'hood'
  },.966);
  const {root,body,neck,arms}=person;
  part(body,'box','#6a3922',0,.258,-.167,.318,.31,.135);
  part(body,'box','#aa6031',0,.312,-.228,.335,.144,.056);
  part(body,'box',gold,0,.235,-.258,.055,.07,.022);
  part(body,'tube','#d7b477',0,.418,-.197,.068,.4,.069,0,0,PI/2);
  for(const side of [-1,1])part(body,'tube',leather,side*.123,.418,-.197,.071,.035,.071,0,0,PI/2);
  const lantern=joint(arms[0].hand,0,-.013,.005);
  part(lantern,'ring','#60462a',0,-.072,0,.073,.08,.073);
  part(lantern,'point',leather,0,-.134,0,.119,.105,.119);
  part(lantern,'glass','#fff2b7',0,-.274,0,.094,.131,.094);
  part(lantern,'tube','#ac7635',0,-.392,0,.092,.035,.092);
  const puppy=makePup(shop);
  const path=new T.CatmullRomCurve3([[-4.7,5.55],[-3.4,5.98],[-1.94,6.36],[.36,6.0],[2.73,5.68],[4.64,5.4]]
    .map(([x,z])=>new T.Vector3(x,0,z)));
  const length=path.getLength(), duration=13.28, rest=3.25;
  const pos=new T.Vector3(),tangent=new T.Vector3(),dogPos=new T.Vector3();
  return t=>{
    const travel=t+3.18;
    const half=duration+rest, local=travel%half;
    const backwards=Math.floor(travel/half)%2;
    const turn=T.MathUtils.smootherstep(local-duration,.4,rest-.48);
    const yawOffset=PI*(backwards+(backwards?-turn:turn));
    const d=Math.min(1,local/duration);
    const endEase=.064;
    const progress=d<endEase?d*d/(2*endEase):d>1-endEase?1-endEase-(1-d)**2/(2*endEase):d-endEase*.5;
    const u=progress/(1-endEase);
    const speed=Math.min(1,d/endEase,(1-d)/endEase);
    const f=backwards?1-u:u;
    path.getPointAt(f,pos);
    path.getTangentAt(f,tangent);
    const yaw=Math.atan2(tangent.x,tangent.z)+yawOffset;
    root.position.set(pos.x,ground(pos.x,pos.z)+.045,pos.z);
    root.rotation.y=yaw;
    person.idle(t,.5);
    walk(person,u*length,speed);
    neck.rotation.y+=.29*sin(t*1.7);
    arms[0].arm.rotation.z=-.31;
    lantern.rotation.x=-arms[0].arm.rotation.x-arms[0].elbow.rotation.x+.13*sin(t*6.1);
    lantern.rotation.z=.31;
    // While the keeper turns, the pup arcs out around their boots.
    const lead=(backwards?-1:1)*cos(PI*turn)*(.085+.022*sin(t*1.76));
    path.getPointAt(T.MathUtils.clamp(f+lead,0,1),dogPos);
    dogPos.z+=.253+.318*(1-T.MathUtils.smoothstep(Math.abs(dogPos.x-pos.x),.06,.66));
    puppy(t,dogPos,ground(dogPos.x,dogPos.z)+.039,yaw,speed);
  };
}

function readerOnBench(shop,ground) {
  const {joint,part}=shop;
  const reader=villager(shop,'The reader',{
    coat:'#765591',trim:'#f2c05b',skin:'#bb7350',hair:'#34252e',hat:'bun'
  });
  const {root,body,arms,neck}=reader;
  root.position.set(3.46,ground(3.45,2.3)+.031,2.32);
  root.rotation.y=.7;
  sit(reader);
  const book=joint(body,0,.165,.327,-.52);
  for(const side of [-1,1]){
    const leaf=joint(book,0,0,0,0,0,.31*side);
    part(leaf,'box','#453647',side*.12,0,0,.248,.035,.316);
    part(leaf,'box',cream,side*.118,.028,0,.229,.035,.295);
    for (let j=0;j<4;j++)part(leaf,'box','#906947',side*.112,.048,-.106+j*.041,.154,.004,.011);
  }
  const turning=joint(book,0,.052,0);
  part(turning,'box','#ffeece',.11,0,0,.224,.008,.283);
  return t=>{
    reader.idle(t,.3);
    body.rotation.x=.14+.024*sin(t*1.62);
    for(const {arm,elbow} of arms){arm.rotation.x=-.15;elbow.rotation.x=-1.63;}
    neck.rotation.x=.21+.13*sin(t*.6);
    neck.rotation.y=.116*sin(t*2.3);
    turning.rotation.z=.31+(PI-.62)*T.MathUtils.smootherstep(t%7.8,3.3,4.75);
  };
}

export function createResidents(ground){
  const group=new T.Group();
  const shop=workshop(group);
  const updates=[hillsideWalk(shop,ground),readerOnBench(shop,ground),
    makeKite(shop,villager,ground),createWateringCan(shop,villager,ground),
    createHearth(shop,villager,sit,ground)];
  shop.assemble();
  function update(t,night=0){
    for(const pose of updates)pose(t,night);
    shop.render(night);
  }
  update(0);
  return {group,update,bones:shop.bones};
}
