import { terrainTools } from './terrainTools.js';

const TAU = Math.PI * 2;
const { sin, cos, hypot } = Math;

// Fit every ledge to the actual cliff profile. A gap on either side of
// each spring keeps the water visible all the way down to the clouds.
export function createHangingGarden(boundary, surface, water, rows) {
  const {r,pick,vector,tuft,crag,fir,blossomTree,finish,stone,green,stem} = terrainTools(7393);
  const flowers = ['#fff5ba','#ffd054','#ef827a','#f5b7d4','#baa8f1'];
  const wet = (x,z,pad) => water.some(s => {
    const n = hypot(s.x,s.z);
    return (s.x*x+s.z*z)/n > n-3.3-pad && Math.abs(x*s.z-z*s.x)/n < s.width*.78+pad;
  });

  // Fractured, slanted columns progressively break up into thinner,
  // offset blades of rock toward the point of the floating landmass.
  for(const [level,count,width,height] of [[2,37,1.05,4.5],[4,27,1.25,5.8],[6,17,1.05,5.3],[8,8,.72,3]]) {
    for(let i=0;i<count;i++){
      const a=(i+r(-.32,.32))*TAU/count;
      const edge=rows[level][Math.round(a*rows[level].length/TAU+rows[level].length)%rows[level].length];
      const x=edge.x,z=edge.z,y=edge.y+r(-.29,.48);
      const s=width*r(.56,1.4), h=height*r(.58,1.24);
      if(wet(x,z,s+.2))continue;
      const lean=level<4?.23:level<6?.44:.53;
      const greenShelf=level<5 && r()<.78;
      crag(x,y,z,s,h,s*.89,-h*lean*cos(a),-h*lean*sin(a),pick(stone),greenShelf);
      if(greenShelf) {
        for(let b=0;b<4;b++){
          tuft(x+r(-.47,.47)*s,y+r(.34,.52)*s,z+r(-.49,.49)*s,s*.32,r(.22,.55)*s,s*.4,pick(green));
        }
        if(i%4===1) fir(x,y+.24*s,z,s*r(1.25,1.94));
      }
      if(i%3!==1 && level>2){
        const p=vector(x+cos(a)*s*.67,y-h*.21,z+sin(a)*s*.67);
        for(let j=0, count=Math.floor(r(3,7));j<count;j++){
          const c=p.clone().add(vector(r(-.37,.37),r(-.3,.21),r(-.35,.35)));
          const v=vector(cos(a)+r(-.44,.44),r(.12,.97),sin(a)+r(-.44,.44)).multiplyScalar(r(.45,1.13));
          const k=r(.08,.21);
          stem(c,c.clone().addScaledVector(v,.78),k*.69,k,'#61b9b4',6,-.34);
          stem(c.clone().addScaledVector(v,.78),c.clone().add(v),k,.002,'#afefe0',6,-1.18);
        }
      }
    }
  }

  // Lichen and blooms form uneven pockets leaving some stone exposed.
  for(let i=0;i<136;i++) {
    const a=(i+r(-.41,.41))*TAU/136, edge=boundary(a);
    const x=edge.x, z=edge.z, y=surface(x,z)-.05;
    const size=.42+.13*sin(a*7)+.12*cos(a*13)+r(-.05,.12);
    if(wet(x,z,.48) || (z>9.3 && Math.abs(x-.36)<1.23))continue;
    const tint=pick(flowers);
    for(let k=0;k<5;k++){
      const px=x+r(-.48,.48), pz=z+r(-.39,.39), py=y+r(-.35,.12), w=size*r(.55,1.28);
      tuft(px,py,pz,w,w*r(.48,.89),w*.94,pick(green),7);
      if(k<3 && cos(11*a)>.01){
        for(let j=0;j<5;j++){
          const u=px+r(-.46,.46)*w, v=pz+r(-.46,.46)*w, s=r(.042,.105);
          tuft(u,py+w*.48+r(.015,.13),v,s,s*.81,s,j===1?'#fff2ce':tint,5,.18);
        }
      }
    }
    if(r()<.2) continue;
    // The outer vine curtains cascade beyond the rock outcrop, in
    // intertwined groups of three. Leaf sizes thin out near the tips.
    const length=(1.7+1.3*cos(9*a)+r(0,1.2))*(i%5===2?1.82:1);
    for(let j=0;j<3;j++){
      const b=a+(j-1)*.017;
      const rim=boundary(b), drop=length*r(.52,1.26), count=Math.ceil(drop*4.1);
      const phase=r(0,6.28), leaf=pick(green);
      let prev=vector(rim.x*.984,y-.07,rim.z*.984);
      for(let n=0;n<=count;n++){
        const t=n/count;
        const offset=.56+.29*sin(Math.min(t*4,Math.PI))+.18*sin(phase+6*t)-.068*drop*t;
        const p=vector(rim.x+cos(b)*offset+sin(t*6+phase)*.12,y-.18-t*drop,rim.z+sin(b)*offset);
        stem(prev,p,.03*(1-.65*t),.025*(1-.73*t),'#325e3c',3);
        const scale=(1.14-t*.85)*r(.125,.252);
        const bloom=cos(11*b)>.03 && t>.57 && n%2===1;
        tuft(p.x+sin(b)*(n%2?.07:-.07),p.y,p.z,scale,scale*1.32,scale,bloom?tint:n%3?leaf:'#699542',4,bloom?-.36:0);
        prev=p;
      }
    }
  }

  // Coppices along the back of the village make a stepped silhouette.
  for(const [x,z,h] of [
    [-11,.35,2.1],[-10,-2.3,3.3],[-9.45,-3.95,2.35],[-8.65,-5.83,3.9],
    [-6.5,-6.9,2.8],[-5.65,-7.86,4.75],[-4.64,-8.36,3.43],[-1,-9.3,2.4],
    [1.4,-8.96,3.83],[3.25,-8.65,3.28],[5.42,-7.55,2.64],[6.59,-7.08,3.72],
    [7.71,-6.3,2.33],[8.86,-5.71,3.09],[10.1,-4.3,2.07],[11.39,1.4,1.74]
  ]) {
    fir(x,surface(x,z)-.065,z,h,r()>.69);
    for(let i=0;i<6;i++){
      const px=x+r(-.75,.75), pz=z+r(-.7,.7);
      tuft(px,surface(px,pz)+.18,pz,r(.39,.81),r(.29,.83),r(.35,.75),pick(green),8);
    }
  }
  for(const [x,z,h,pink] of [[-10.28,2.11,2.66,true],[-3.42,-6.95,3.9,false],[4.63,-6.84,3.66,true],[10.38,-1.8,2.61,true],[-6.85,7.18,1.53,false]]){
    blossomTree(x,surface(x,z)-.06,z,h,pink);
  }

  // Flowering banks and scattered gravel define both spring pools.
  for(const s of water){
    const L=hypot(s.x,s.z);
    for(const sign of [-1,1]) for(let j=0;j<17;j++){
      const along=r(-2.72,-.05), across=(s.width*.69+r(.03,.39))*sign;
      const x=s.x+(s.x*along+s.z*across)/L, z=s.z+(s.z*along-s.x*across)/L;
      const w=r(.12,.37);
      tuft(x,surface(x,z)+.08,z,w,w*r(.44,1.06),w*.82,pick(j%3?stone:green));
    }
  }
  return finish();
}
