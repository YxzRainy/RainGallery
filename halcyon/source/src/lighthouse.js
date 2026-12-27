import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLSL_NOISE, random } from './math.js';
import { BEACON } from './terrain.js';

export function createLighthouse(scene){
  const {x,z,level:base,yaw,scale} = BEACON;
  const group=new THREE.Group();
  group.position.set(x,base,z);
  group.rotation.y=yaw;
  group.scale.setScalar(scale);
  group.name='Meridian lighthouse';
  scene.add(group);
  const ivory=new THREE.MeshStandardMaterial({color:0xfff5df,roughness:.77,envMapIntensity:.5}),stone=new THREE.MeshStandardMaterial({color:0xc1bda6,roughness:.9}),copper=new THREE.MeshStandardMaterial({color:0xb33921,roughness:.49,metalness:.3}),bronze=new THREE.MeshStandardMaterial({color:0x233031,roughness:.38,metalness:.65}),dark=new THREE.MeshStandardMaterial({color:0x304846,roughness:.5}),trim=new THREE.MeshStandardMaterial({color:0xe4d7ba,roughness:.7});
  function mesh(geo,mat,pos=[0,0,0]){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
  mesh(new THREE.CylinderGeometry(1.75,1.93,.28,48),stone,[0,.09,0]);
  mesh(new THREE.CylinderGeometry(1.17,1.39,.36,48),trim,[0,.37,0]);
  mesh(new THREE.CylinderGeometry(.72,1.17,7.6,48,24),ivory,[0,4.3,0]);
  // Salt stains collect at the foot of the limewash and below the gallery.
  ivory.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMasonry;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMasonry = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMasonry;
        ${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vec2(atan(vMasonry.x,vMasonry.z),vMasonry.y+3.8);
        float stain = fbm(p*vec2(13.,2.6));
        float plaster = noise2(p*63.);
        float shade = (.65+.35*smoothstep(.0,.58,p.y)) * (1.-.49*smoothstep(7.,7.66,p.y));
        float joint = 1.-smoothstep(.0,.038,fract(p.y*2.7));
        diffuseColor.rgb *= mix(vec3(.88,.83,.77),vec3(1.),smoothstep(.14,.65,stain));
        diffuseColor.rgb *= shade*(.94+plaster*.105-.064*joint);
      `);
  };
  const grainData=new Uint8Array(128*128),rand=random(802);for(let i=0;i<grainData.length;i++)grainData[i]=170+rand()*85;
  const grain=new THREE.DataTexture(grainData,128,128,THREE.RedFormat);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(5,9);grain.needsUpdate=true;ivory.bumpMap=grain;ivory.bumpScale=.018;
  mesh(new THREE.CylinderGeometry(1.18,1.19,.085,48),stone,[0,.61,0]);
  mesh(new THREE.CylinderGeometry(.77,.79,.16,48),trim,[0,7.5,0]);
  mesh(new THREE.CylinderGeometry(.8,.82,.43,48),copper,[0,7.17,0]);
  mesh(new THREE.CylinderGeometry(1.16,.8,.24,48),trim,[0,8.18,0]);
  mesh(new THREE.CylinderGeometry(1.17,1.17,.12,48),bronze,[0,8.36,0]);
  // Arched entrance and small recessed windows face the keeper’s cottage.
  function arch(w,h,mat,py,pz){const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(w/2,h-w/2);shape.absarc(0,h-w/2,w/2,0,Math.PI,false);shape.lineTo(-w/2,0);return mesh(new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:false}),mat,[0,py,pz]);}
  arch(.68,1.48,trim,.51,1.10);arch(.49,1.28,dark,.55,1.163);
  mesh(new THREE.SphereGeometry(.035,8,6),copper,[.15,1.05,1.235]);
  for(const [y,w,r] of [[3.45,.25,.96],[5.75,.23,.84]]){arch(w+.12,.66,trim,y,r);arch(w,.54,dark,y+.04,r+.058);mesh(new THREE.BoxGeometry(.035,.46,.04),bronze,[0,y+.27,r+.12]);mesh(new THREE.BoxGeometry(w+.18,.055,.21),stone,[0,y,r+.04]);}
  // Steps lead into the lighthouse, where the path ends.
  for(let i=0;i<4;i++)mesh(new THREE.BoxGeometry(1.25-i*.12,.13,.42),stone,[0,.09+i*.13,2.5-i*.35]);
  // The lantern is a real, faceted glass enclosure, held by a metal frame.
  const glass=new THREE.MeshPhysicalMaterial({color:0xc7e2d9,metalness:.05,roughness:.08,transparent:true,opacity:.2,side:THREE.DoubleSide,envMapIntensity:1.1,depthWrite:false});
  const lantern=mesh(new THREE.CylinderGeometry(.74,.74,1.24,12,1,true),glass,[0,9.08,0]);lantern.castShadow=false;
  mesh(new THREE.CylinderGeometry(.82,.84,.11,32),bronze,[0,8.49,0]);mesh(new THREE.CylinderGeometry(.84,.79,.13,32),bronze,[0,9.73,0]);
  const metalParts=[];
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    const post=new THREE.CylinderGeometry(.025,.025,1.25,5);post.translate(Math.cos(a)*.76,9.1,Math.sin(a)*.76);metalParts.push(post);
    const brace=new THREE.BoxGeometry(.05,.61,.052);
    brace.rotateZ(-.65).rotateY(-a).translate(Math.cos(a)*.907,8.02,Math.sin(a)*.907);
    metalParts.push(brace);
    const railing=new THREE.CylinderGeometry(.023,.023,.65,5);railing.translate(Math.cos(a)*1.1,8.71,Math.sin(a)*1.1);metalParts.push(railing);
  }
  for(const y of [8.69,9.02]){const rail=new THREE.TorusGeometry(1.1,.022,5,48);rail.rotateX(Math.PI/2);rail.translate(0,y,0);metalParts.push(rail);}
  mesh(mergeGeometries(metalParts),bronze);metalParts.forEach(g=>g.dispose());
  mesh(new THREE.ConeGeometry(1.13,.95,32),copper,[0,10.24,0]);mesh(new THREE.SphereGeometry(.105,12,8),bronze,[0,10.77,0]);mesh(new THREE.CylinderGeometry(.018,.025,.7,8),bronze,[0,11.06,0]);
  const lampMaterial=new THREE.MeshStandardMaterial({color:0xffebb3,emissive:0xffbf61,emissiveIntensity:1.6,roughness:.25,metalness:.15});mesh(new THREE.SphereGeometry(.3,16,12),lampMaterial,[0,9.12,0]);
  const lens=mesh(new THREE.CylinderGeometry(.34,.34,.65,24),new THREE.MeshPhysicalMaterial({color:0xffe7a1,emissive:0xffc16a,emissiveIntensity:.3,roughness:.2,transparent:true,opacity:.7}),[0,9.12,0]);lens.castShadow=false;
  const lamp=new THREE.PointLight(0xffcc85,8,12,2);lamp.position.set(0,9.1,0);group.add(lamp);
  const sweep=new THREE.Group();sweep.position.set(0,9.1,0);group.add(sweep);
  const coneGeometry=new THREE.ConeGeometry(5.5,75,32,1,true);coneGeometry.translate(0,-37.5,0);coneGeometry.rotateZ(Math.PI/2);
  const beamUniforms={uOpacity:{value:0}};
  const beamMaterial=new THREE.ShaderMaterial({uniforms:beamUniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:/* glsl */`varying vec3 vLocal;varying vec3 vNormal;varying vec3 vView;void main(){vLocal=position;vNormal=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`,fragmentShader:/* glsl */`uniform float uOpacity;varying vec3 vLocal;varying vec3 vNormal;varying vec3 vView;void main(){float along=clamp(vLocal.x/75.,0.,1.);float edge=pow(abs(dot(normalize(vNormal),normalize(vView))),.8);float a=pow(1.-along,2.)*uOpacity*edge;gl_FragColor=vec4(.9,.82,.51,a);}`});
  for(const a of [0,Math.PI]){const beam=new THREE.Mesh(coneGeometry,beamMaterial);beam.rotation.y=a;sweep.add(beam);}
  const spot=new THREE.SpotLight(0xffdfa0,0,100,.12,.7,1.1);spot.position.set(0,0,0);spot.target.position.set(70,-3,0);sweep.add(spot,spot.target);
  return {position:new THREE.Vector3(x,base,z),update(time,night,storm){sweep.rotation.y=time*.21;const glow=Math.max(night,storm*.75);lamp.intensity=3+glow*24;lampMaterial.emissiveIntensity=1.1+glow*5.6;beamUniforms.uOpacity.value=glow*.112;spot.intensity=glow*55;}};
}
