import { seeded } from './builders.js';
import * as T from 'three';
// Shared garden and cliff shapes, baked into a single vertex-coloured mesh
// per island. Rings run clockwise around the vertical axis, from top to base.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
export function terrainTools(seed) {
  const r = seeded(seed);
  const pick = a => a[Math.floor(r() * a.length)];
  const points = [], colors = [], light = [], palette = new Map();
  const vector = (x,y,z) => new T.Vector3(x,y,z);
  const colour = c => {
    if (typeof c !== 'string') return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  };
  function triangle(a,b,c,tint,shade = 1, glow = 0) {
    const rgb = colour(tint);
    for (const p of [a,b,c]) {
      points.push(p.x,p.y,p.z);
      colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade);
      light.push(glow);
    }
  }
  function collar(upper, lower, c, shade = 1, glow = 0) {
    for (let i=0; i<upper.length; i++) {
      const j = (i + 1) % upper.length;
      const k = shade * r(.91,1.05);
      triangle(upper[i],upper[j],lower[i],c,k,glow);
      triangle(upper[j],lower[j],lower[i],c,k*.94,glow);
    }
  }
  function cap(top, center, c, k = 1, glow = 0) {
    for (let i=0; i<top.length; i++) triangle(center,top[(i+1)%top.length],top[i],c,k,glow);
  }
  function ring(x,y,z,rx,rz,n,phase=0,jitter=0,roughness=0) {
    return Array.from({length:n},(_,i)=>{
      const a = phase + i * TAU/n, f = 1 + r(-jitter,jitter);
      return vector(x+cos(a)*rx*f,y+r(-roughness,roughness),z+sin(a)*rz*f);
    });
  }
  function pillar(x,y,z,base,tip,h,c,n=8,glow=0) {
    const top = ring(x,y+h,z,tip,tip,n);
    const bottom = ring(x,y,z,base,base,n);
    collar(top,bottom,c,1,glow);
    if(tip>0) cap(top,vector(x,y+h,z),c,1,glow);
    cap([...bottom].reverse(),vector(x,y,z),c,.74,glow);
  }
  function stem(a,b,w,d,c,n=5,glow=0) {
    const axis = b.clone().sub(a).normalize();
    const right = vector(0,0,1);
    if(Math.abs(axis.z)>.95)right.set(1,0,0);
    right.cross(axis).normalize();
    const back=right.clone().cross(axis);
    const around = (p,width) => Array.from({length:n},(_,i)=>{
      const u = TAU*i/n;
      return p.clone().addScaledVector(right,cos(u)*width).addScaledVector(back,sin(u)*width);
    });
    collar(around(b,d),around(a,w),c,1,glow);
  }
  // One faceted, asymmetrical cushion of moss, blossom or rock.
  function tuft(x,y,z,rx,h,rz,c,n=6,glow=0) {
    const rim = ring(x,y,z,rx,rz,n,r(0,TAU),.16,h*.23);
    cap(rim,vector(x+rx*.16,y+h,z),c,1,glow);
    cap(rim.reverse(),vector(x,y-h*.86,z),c,.69,glow);
  }
  const stone=['#6c6865','#777972','#4e5962','#6d7277','#555565','#847a6b'];
  const green=['#527749','#81a445','#396e4d','#468451','#749f48','#497342'];
  function crag(x,y,z,w,h,d,dx,dz,c=pick(stone), moss=true) {
    const n = 5 + Math.floor(r(0,3)), a = r(0,TAU);
    const capRock = ring(x,y,z,w*.75,d*.75,n,a,.22,h*.035);
    let prev = capRock;
    for (const [t,scale,k] of [[.15,1,1.19],[.63,.79,.88],[.94,.32,.75]]) {
      const row = ring(x+dx*t,y-h*t,z+dz*t,w*scale,d*scale,n,a+t*.19,.21,h*.068);
      collar(prev,row,c,k);
      prev=row;
    }
    cap(prev.reverse(),vector(x+dx,y-h*1.14,z+dz),c,.55);
    cap(capRock,vector(x,y+h*.042,z),moss?pick(green):c,1.19);
    if(moss) {
      const turf = pick(green);
      for(let i=0;i<5;i++){
        const a=i*2.4;
        tuft(x+cos(a)*w*.5,y+r(-.11,.04)*w,z+sin(a)*d*.45,w*r(.45,.72),w*r(.21,.48),d*r(.43,.79),turf);
      }
    }
  }
  function fir(x,y,z,h,lit=false) {
    const angle=r(0,TAU), lean=r(.01,.12)*h;
    const dx=cos(angle)*lean,dz=sin(angle)*lean;
    const p=vector(x,y-.05,z), q=vector(x+dx,y+.95*h,z+dz);
    stem(p,q,h*.052,.003,'#583e32');
    const shade=lit?['#405939','#537039','#759147','#a9b948']:['#194043','#255545','#2f6c53','#579251'];
    const width = r(.18,.28)*h;
    for(let k=0;k<4;k++) {
      const t=.16+k*.176, radius=width*(1-k*.153);
      const skirt=ring(x+t*dx,y+t*h,z+t*dz,radius,radius,9,angle+k*.65,.3,h*.05);
      const center=vector(x+(t+.34)*dx,y+(t+.36)*h,z+(t+.34)*dz);
      cap(skirt,center,shade[k]);
      cap(skirt.reverse(),vector(x+dx*t,y+(t+.065)*h,z+dz*t),shade[k],.56);
    }
  }
  function blossomTree(x,y,z,h,pinks=true) {
    const tints = pinks?['#c06769','#ec877d','#f7b4a1','#ffdbb5']:['#be792e','#e79934','#eebc57','#ffe798'];
    const joint = vector(x-h*.06,y+h*.36,z+h*.025);
    stem(vector(x,y-.04,z),joint,h*.083,h*.055,'#664030',7);
    for(let i=0;i<6;i++){
      const a=i*2.4, spread=h*(.35-i*.059);
      const p=vector(x+cos(a)*spread,y+h*(.55+i*.067),z+sin(a)*spread*.96);
      const elbow=p.clone().lerp(joint,.28);
      elbow.y-=.075*h;
      stem(joint,elbow,.034*h,.021*h,'#663f36');
      stem(elbow,p,.021*h,.015*h,'#805039');
      tuft(p.x,p.y,p.z,.29*h,.16*h,.27*h,tints[0],9);
      for(let k=0;k<14;k++) {
        const angle=k*2.4,b=r(.05,.28), size=h*r(.075,.161);
        const ty=r(-.012,.19) - b*.23;
        tuft(p.x+cos(angle)*b*h,p.y+h*ty,p.z+sin(angle)*b*h,size,size*r(.45,.93),size,tints[Math.min(3,Math.floor((ty+.09)*14))],6,.09);
      }
    }
  }
  // Supplement material lighting with aerial perspective on the distant
  // formations and with tiny, vertex-masked pools of warm or blue sap light.
  function finish(remote=false) {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('aGlow',new T.Float32BufferAttribute(light,1));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const night={value:0};
    material.onBeforeCompile = shader => {
      shader.uniforms.uDusk=night;
      shader.vertexShader='attribute float aGlow; varying float vGlow; varying vec2 vAir;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vGlow = aGlow;
        vAir = vec2(-mvPosition.z, (modelMatrix * vec4(transformed,1.)).y);
      `);
      shader.fragmentShader='uniform float uDusk; varying float vGlow; varying vec2 vAir;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 tint=vGlow>0.0 ? vec3(1.0,.45,.11) : vec3(.06,.86,.86);
        outgoingLight+=tint*abs(vGlow)*uDusk;
        float distanceHaze=${remote?'smoothstep(68.,184.,vAir.x)*.39+.021':'0.'};
        float groundHaze=smoothstep(4.,24.,-vAir.y)*${remote?'.68':'.167'};
        vec3 mist=mix(vec3(.31,.52,.77),vec3(.029,.064,.168),uDusk);
        outgoingLight=mix(outgoingLight,mist,min(.86,groundHaze+distanceHaze));
        #include <opaque_fragment>
      `);
    };
    material.customProgramCacheKey=()=>remote?'sky-isles-v1':'cliff-flowers-v1';
    const mesh=new T.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=!remote;
    mesh.userData.dusk=night;
    return mesh;
  }
  return {r,pick,vector,ring,cap,collar,pillar,stem,tuft,crag,fir,blossomTree,finish,stone,green};
}
