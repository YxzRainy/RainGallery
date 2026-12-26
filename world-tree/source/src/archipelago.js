import * as T from 'three';
import { terrainTools } from './terrainTools.js';
import { createWaterfalls } from './water.js';

const { sin, cos } = Math;
const tau = 2 * Math.PI;

// Arrange the outlying villages in depth. Some sit above the haze, others
// appear through the mist well below the ground level of the central garden.
export function createArchipelago() {
  const group = new T.Group();
  const islands = [];
  const blueSlate = '#355463', linen = '#ebca97', beam = '#694233';
  const layouts = [
    // x, y, z, breadth, depth, orientation, landmark
    [-43, .7,-13, 5.4, 9.7, .99, 'beacon'],
    [-2, -3.3,-65, 6.6, 10.1,.26, 'arch'],
    [-45, -8.5, 6, 3.48, 7.6, 1.4, 'grove'],
    [17, 5.2,-107, 4.6, 7.7,.71, 'chapel'],
    [-104, 6,-20, 3.9, 7.1, 1.23, 'spire'],
    [47, 4,-25, 4.91, 9, -.91, 'grove'],
    [66,-7, 21, 5.7, 8.3,-1.9, 'chapel'],
    [19, 5, 59, 5.36, 10, -2.82, 'spire'],
    [-36,-4, 72, 6.1, 9.2, 2.83, 'arch'],
  ];
  layouts.forEach(([x,y,z,R,depth,yaw,landmark],id) => {
    const {r,pick,vector,ring,cap,collar,pillar,stem,tuft,crag,fir,blossomTree,finish,green,stone}=terrainTools(14955+id*1511);
    const hero = landmark==='arch'||landmark==='beacon';
    const body = new T.Group();
    const n=27, offset=r(-.35,.35);
    const edge=ring(0,.06,0,R,R*.79,n,0,.14,.14);
    cap(edge,vector(0,.21,0),pick(green));
    let prev=edge;
    for (const [height,scale,color] of [[.082,1,'#468052'],[.2,.975,'#554846'],[.48,.83,'#706b68'],[.77,.49,'#61616a'],[.93,.23,'#4d5961']]) {
      const row=ring(offset*R*height,-depth*height,0,R*scale,R*.8*scale,n,.15*height,.18,depth*height*.145);
      collar(prev,row,color);
      prev=row;
    }
    cap(prev.reverse(),vector(offset*R,-depth,0),pick(stone));
    const lip=edge[7];
    for(let i=0;i<n;i++){
      const p=edge[i], a=tau*i/n, level=r(.04,.48);
      const s=r(.088,.246)*R;
      const front=hero && Math.abs(i-7)<=1;
      if(!front){
        crag(p.x*.94,-depth*level*.65,p.z*.91,s,depth*r(.26,.81),s,
          -p.x*.43,-p.z*.35,pick(stone),level<.22);
        for(let j=0;j<3;j++){
          const w=r(.07,.18)*R;
          tuft(p.x+r(-.1,.1)*R,p.y,p.z+r(-.08,.08)*R,w,r(.4,.92)*w,w,pick(green));
        }
        if(i%3!==1){
          const drop=r(.1,.52)*R;
          const end=vector(p.x*1.057,-drop,p.z*1.061);
          stem(p,end,.11,.025,'#236045',4);
          for(let j=0;j<6;j++){
            const leaf=p.clone().lerp(end,j/6);
            tuft(leaf.x,leaf.y,leaf.z,.12,.33,.13,pick(green),4);
          }
        }
      }
      if((i>12 || i<2 || i>8 && i%3===0) && i%4!==2){
        const h=R*r(.25,.73);
        fir(p.x*.79,.025,p.z*.79,h,r()<.27);
      }
      if(i%9===2) {
        const b=R*r(.066,.13);
        crag(cos(a)*R*1.32,-depth*r(.35,1),sin(a)*R,b,b*r(1.36,2.73),b*.73,.05,-.14,pick(stone),false);
      }
    }

    function tower(tx,tz,size) {
      const column = (base,top,low,h,c,glow=0)=>pillar(tx,low*size,tz,base*size,top*size,h*size,c,9,glow);
      column(.243,.146,.06,.884,'#b49a7c');
      for (const t of [.11,.34,.82]) column(.26-.089*t,.251-.089*t,t,.044,beam);
      column(.256,.23,.89,.05,blueSlate);
      column(.171,.171,.938,.247,'#ffc867',3.3);
      for(let k=0;k<8;k++){
        const a=tau*k/8;
        pillar(tx+.187*cos(a)*size,.91*size,tz+.187*sin(a)*size,size*.024,size*.024,size*.32,beam,5);
        const q=vector(tx+.188*cos(a)*size,.83*size,tz+.188*sin(a)*size);
        stem(q,q.clone().addScaledVector(vector(cos(a),.9,sin(a)),size*.062),.02*size,.02*size,beam,4);
      }
      column(.327,.144,1.18,.168,blueSlate);
      column(.17,.014,1.33,.41,'#316070');
      column(.026,.017,1.7,.19,'#b27235');
      tuft(tx,1.78*size,tz,size*.047,size*.074,size*.047,'#f4c568',7,1.24);
    }
    if(landmark==='arch') {
      // Old stone portal, with separate wedge-shaped voussoirs.
      const archRadius=R*.315, block=R*.077;
      const curve=a=>vector(archRadius*cos(a),R*.46+archRadius*sin(a),-R*.14);
      for(const side of [-1,1]){
        pillar(archRadius*side,0,-R*.14,block*1.32,block,R*.49,'#b4a78f');
        pillar(archRadius*side,R*.39,-R*.14,block*1.36,block*1.36,R*.086,linen);
      }
      for(let i=0;i<15;i++){
        const a=i*Math.PI/15, b=(i+1)*Math.PI/15;
        stem(curve(a-.012),curve(b+.012),block*1.12,block*1.12,i===7?'#ca9d61':i%3?'#a9977b':'#b6ab91',8);
        if (i>8){
          const p=curve(a);
          tuft(p.x,p.y+block*.85,p.z,block*1.3,r(.2,.62),block,pick(green));
        }
      }
      stem(curve(Math.PI*.5),vector(0,R*.48,-R*.14),.048,.048,beam,4);
      tuft(0,R*.46,-R*.14,.18,.41,.18,'#ffd578',8,3.7);
      blossomTree(R*.47,.14,R*.16,R*.59,true);
    } else if (landmark==='grove') {
      blossomTree(0,.15,0,R*.91,id===2);
      fir(-R*.47,.14,0,R*.64);
    } else if(landmark==='spire') {
      for (let j=0;j<4;j++) {
        const h=R*(1.21-.23*j);
        crag(R*(j-1.5)*.265,h,0,R*.254,h*1.24,R*.31,.12,0,'#626477',false);
      }
    } else {
      tower(-R*.15,0,R*(hero?.69:.54));
      if(hero)blossomTree(-R*.56,.08,R*.19,R*.5,false);
      else tower(R*.28,R*.15,R*.38);
    }
    const mesh=finish(true);
    body.add(mesh);
    const waterfall=hero?createWaterfalls([{x:lip.x,y:.18,z:lip.z,width:R*.115,drop:20+y}]):null;
    if(waterfall)body.add(waterfall.group);
    body.position.set(x,y,z);
    body.rotation.y=yaw;
    group.add(body);
    islands.push({body,x,y,z,id,mesh,waterfall,phase:r(0,tau)});
  });

  function update(t,night,camera) {
    const portrait = 1-T.MathUtils.smoothstep(camera.aspect,.49,.977);
    for(const {body,x,y,z,id,mesh,waterfall,phase} of islands) {
      // Keep the two landmarks in the openings beside the tree on a phone.
      const inset=portrait*(id===0?7.6:id===1?-13.5:0);
      body.position.x=x+inset*.806;
      body.position.z=z-inset*.592;
      body.position.y=y+sin(.13*t+phase)*.34+(id===1?portrait*1.1:0);
      // Avoid flying into a secondary island while circling the tree.
      const d = camera.position.distanceTo(body.position);
      const k = T.MathUtils.smoothstep(d,16,36);
      body.visible=k>0;
      body.scale.setScalar(k*(id<=1?1-portrait*.256:1));
      mesh.userData.dusk.value=night;
      if(body.visible)waterfall?.update(t,night);
    }
  }
  return {group,update};
}
