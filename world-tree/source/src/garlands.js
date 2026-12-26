import { seeded } from './builders.js';
import * as T from 'three';
// Flowering racemes start on real branches and follow the same wind as the leaves.
// Each vertex has a distance from its attachment, so it moves more near the tip.
export function trailingBlossoms(anchors, uniforms) {
  const xyz=[], colors=[], motion=[], index=[];
  const r = seeded(73137);
  const shade = new T.Color(), highlight = new T.Color('#ffd775');
  const {sin,cos} = Math;
  function point(v,t,phase,lum) {
    xyz.push(v.x,v.y,v.z);
    colors.push(shade.r,shade.g,shade.b);
    motion.push(t,phase,lum);
    return xyz.length/3-1;
  }
  for (const {branch,side} of anchors) {
    const start = side?r(.83,.994):r(.68,.98);
    const length = r(1.9,5.56)*(side?.79:1);
    const phase=r(0,6.28);
    for(let arm=0;arm<(side?2:4);arm++){
      const anchor=branch.getPointAt(Math.min(.999,start+arm*.036));
      const drop=length*(arm===0?1:r(.39,.96));
      const count=Math.floor(drop*4.9);
      const a=phase+arm*2.04;
      const direction=new T.Vector3(cos(a),0,sin(a));
      const base=r(.04,.24)+arm*.09;
      const thread=r(0,1);
      const leaves = new T.Color('#33683d').lerp(new T.Color('#97bd45'),r(.05,.87));
      let lastLeft,lastRight;
      for(let j=0;j<=count;j++){
        const t=j/count, hanging=Math.sin(t*1.34)*base;
        const c=anchor.clone().addScaledVector(direction,hanging);
        c.x+=.106*(sin(t*5+a)-sin(a));
        c.y-=t*drop;
        c.z+=.109*(cos(t*4+a)-cos(a));
        const width=.014-.009*t;
        shade.set('#597639');
        const li=point(c.clone().add(new T.Vector3(-width,0,0)),t,a,.03);
        const ri=point(c.clone().add(new T.Vector3(width,0,0)),t,a,.03);
        if (j)index.push(lastLeft,lastRight,li,lastRight,ri,li);
        lastLeft=li;lastRight=ri;
        const blossom=(t>.56+thread*.24 && thread<.79) || j===count;
        for(let k=0;k<2;k++){
          const theta=a+j*2.4+k*2.9;
          const radius=(blossom?.15:.276)*r(.51,1.18)*(1-.52*t);
          const side=new T.Vector3(-sin(theta),.16,cos(theta));
          const tip=c.clone().add(new T.Vector3(radius*cos(theta),-radius*1.53,radius*sin(theta)));
          const middle=c.clone().lerp(tip,.48);
          middle.y+=radius*.21;
          const value=blossom?r(.33,1.05):.018+.103*t;
          if (blossom) shade.copy(highlight).lerp(new T.Color('#fff5d5'),t*.84);
          else shade.copy(leaves).multiplyScalar(r(.73,1.21));
          const p=point(c,t,a,value*.74);
          point(middle.clone().addScaledVector(side,radius*.51),t,a,value);
          point(middle.clone().addScaledVector(side,-radius*.51),t,a,value);
          shade.multiplyScalar(1.18);
          point(tip,t,a,value*1.6);
          index.push(p,p+1,p+2,p+2,p+1,p+3);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('aMotion',new T.Float32BufferAttribute(motion,3));
  geo.setIndex(index);
  const material=new T.ShaderMaterial({
    uniforms,vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      uniform float uTreeTime;
      attribute vec3 aMotion;
      varying vec3 vColor;
      varying float vGlow;
      void main(){
        vec3 p=position;
        float t=aMotion.x;
        float w=uTreeTime*1.09+aMotion.y*.28-t*.92;
        p.x+=t*t*(.21*sin(w)+.09*sin(.49*w)+.17);
        p.z+=t*t*.121*cos(w*1.22);
        vColor=color;
        vGlow=aMotion.z*(.54+.46*pow(.5+.5*sin(2.*w+t*13.),2.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float uTreeNight;
      varying vec3 vColor;
      varying float vGlow;
      void main(){
        vec3 day=vColor*(.78+.29*float(gl_FrontFacing))+vec3(1.7,.81,.18)*vGlow*.49;
        vec3 night=vColor*vec3(.065,.35,.44)+mix(vec3(.039,.68,.68),vec3(.99,1.,.43),smoothstep(.62,1.35,vGlow))*vGlow*2.95;
        gl_FragColor=vec4(mix(day,night,uTreeNight),1.);
      }`
  });
  const mesh=new T.Mesh(geo,material);
  return mesh;
}
