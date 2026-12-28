import { AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';

export const frontGLSL = `
float waveRadius(float s){
return .18 + s*(18.9+34.5*s/(1.+.55*s));
}
float waveLife(float s){
return smoothstep(.0,.099,s)*(1.-smoothstep(.71,1.66,s));
}`;
export function makeBreaker(scene) {
  const geo = new InstancedBufferGeometry();
  const plane = new PlaneGeometry(2, 2);
  geo.setAttribute("position", plane.attributes.position);
  geo.setIndex(plane.index);
  const N = 12400;
  let seed = 55834;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const attr = () => new InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, rnd), 4);
  geo.setAttribute("salt", attr());
  geo.setAttribute("wind", attr());
  geo.instanceCount = N;
  const age = { value: 0 };
  const mat = new ShaderMaterial({
    uniforms: { age },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: frontGLSL + `
    uniform float age;
    attribute vec4 salt,wind;
    varying float alpha;
    varying vec2 xy;
    void main(){
      float born=.062+.97*salt.x,dt=age-born;
      float speed=.71+1.88*salt.z*salt.z;
      float y=dt*(speed-7.65*dt);
      gl_Position=vec4(2.,2.,2.,1.);
      if(dt<0.||y<0.)return;
      float theta=salt.y*6.283185;
      vec2 dir=vec2(cos(theta),sin(theta));
      float radius=waveRadius(born)+.27*(wind.z-.5)+dt*(4.6+wind.y*9.6);
      vec3 pos=vec3(radius*dir.x,y+.009,radius*dir.y);
      vec4 view=viewMatrix*vec4(pos,1.);
      float atten=smoothstep(3.,9.,-view.z)*(1.-smoothstep(21.,65.,-view.z));
      float width=max(.006+wind.x*wind.x*.025,-view.z*.00075);
      xy=position.xy;
      view.xy+=xy*width*vec2(1.,1.38);
      alpha=waveLife(age)*atten*(.11+salt.w*.68)*smoothstep(0.,.056,y)*(1.-smoothstep(.041,.153,dt));
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    varying vec2 xy;
    varying float alpha;
    void main(){
      float m=max(0.,1.-dot(xy,xy));
      gl_FragColor=vec4(.44,.61,.72,alpha*m*m);
    }`
  });
  const spray = new Mesh(geo, mat);
  spray.name = "涟漪 · 飞沫";
  spray.frustumCulled = false;
  spray.layers.set(1);
  spray.renderOrder = 5;
  scene.add(spray);
  return (t) => {
    age.value = t - 13.89;
    spray.visible = t > 13.95 && t < 15.28;
  };
}
