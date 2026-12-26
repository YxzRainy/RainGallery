import * as T from 'three';

export const PREVIEW_SECONDS = 20;
export const home = new T.Spherical().setFromVector3(new T.Vector3(36,15.7,49));

// Zooming brings the line of sight down to the village. A double-click or
// double-tap moves closer to one resident, with no extra on-screen labels.
export function villageViews(camera, controls, canvas, island, residents, homeDistance, reduced, stopOrbit) {
  const {smoothstep, smootherstep, lerp}=T.MathUtils;
  const world=new T.Vector3(), center=new T.Vector3(), offset=new T.Vector3();
  const current=new T.Spherical();
  const wideLimit=17;
  let selected=null, flight=null;
  const targets=[
    // Pose, view azimuth, polar angle, distance, eye level, aim offsets
    ['Lantern keeper',-.08,1.03,5.28,.83,0,.18],
    ['The gardener',.94,1.24,4.32,.81,.17,.22],
    ['Kite flyer',-.069,1.36,4.71,.83,0,0],
    ['The reader',.046,1.23,4.3,.8,0,0],
    ['Tea by the hearth',2.95,1.15,4.35,.76,.65,-.36]
  ].map(([name,yaw,phi,radius,height,dx,dz])=>({
    yaw,phi,radius,height,dx,dz,root:residents.bones.getObjectByName(name)
  }));
  const puppy=residents.bones.getObjectByName('Puppy');
  const kite=residents.bones.getObjectByName('Kite');

  function aim(target,distance){
    const high=1.11+3.29*smoothstep(distance,18,56);
    center.set(0,high,0);
    if(target){
      const wide=smoothstep(distance,8,22);
      world.set(target.dx,target.height,target.dz).add(target.root.position);
      island.localToWorld(world);
      center.lerp(world,1-wide);
    }
  }
  function fly(target){
    stopOrbit();
    const previous=selected;
    selected=target;
    const start=new T.Spherical().setFromVector3(offset.subVectors(camera.position,controls.target));
    const delta=(target?.yaw??home.theta)-start.theta;
    flight={start,previous,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),origin:controls.target.clone(),time:0};
    controls.minDistance=3;
    controls.maxPolarAngle=1.94;
  }
  function reset(){fly(null);}
  function stop(){
    if(flight && !selected && controls.getDistance()<wideLimit)selected=flight.previous;
    flight=null;
  }
  function visitAt(clientX,clientY){
    if(selected || flight){reset();return;}
    const rect=canvas.getBoundingClientRect();
    let nearest=null,best=Infinity;
    function hit(root,height,tour){
      world.copy(root.position);
      world.y+=height;
      island.localToWorld(world);
      const depth=-world.applyMatrix4(camera.matrixWorldInverse).z;
      if(depth<.5)return;
      world.applyMatrix4(camera.projectionMatrix);
      const dx=(world.x+1)*rect.width/2+rect.left-clientX;
      const dy=(1-world.y)*rect.height/2+rect.top-clientY;
      const m=Math.hypot(dx,dy);
      const reach=Math.max(18,rect.height*1.15/depth);
      if(m<reach && m<best){best=m;nearest=tour;}
    }
    for(const t of targets)hit(t.root,t.height,t);
    hit(puppy,.24,targets[0]);
    hit(kite,0,targets[2]);
    if(nearest)fly(nearest);
  }
  let first=null,down=null,lastTouch=-1000;
  canvas.addEventListener('dblclick',e=>{
    if(performance.now()-lastTouch>620) visitAt(e.clientX,e.clientY);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    if(!e.isPrimary){first=down=null;return;}
    down={x:e.clientX,y:e.clientY,t:performance.now()};
  });
  canvas.addEventListener('pointercancel',()=>{first=down=null;});
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch' || !down)return;
    const now=performance.now();
    if(now-down.t<310 && Math.hypot(e.clientX-down.x,e.clientY-down.y)<12){
      if(first && now-first.t<395 && Math.hypot(first.x-down.x,first.y-down.y)<26){
        lastTouch=now;
        visitAt(e.clientX,e.clientY);
        first=null;
      }else first=down;
    }else first=null;
    down=null;
  });
  // A single dolly arc. Phase-shift the sideways glide and the crane so the
  // camera keeps drifting over the lanterns as it turns to head back out.
  function preview(t) {
    selected=flight=null;
    const phone=1-smoothstep(camera.aspect,.5,1.18);
    const dive=smootherstep(t,.12,9.4)-smootherstep(t,9.65,19.06);
    const arc=smootherstep(t,.45,12.3)-smootherstep(t,12.3,PREVIEW_SECONDS);
    const lift=smootherstep(t,1,8.3)-smootherstep(t,11.2,19);
    const motion=reduced ? .06 : 1;
    const d=dive*motion;
    const far=homeDistance()*(1+.039*(1-smoothstep(t,0,8)));
    const near=8.65+phone*4.5;
    current.radius=far*Math.pow(near/far,d);
    current.theta=home.theta+motion*(.84-.13*phone)*arc;
    current.phi=home.phi+motion*(.103*lift+.052*(1-smoothstep(t,0,5.7)));
    controls.minDistance=3;
    controls.maxPolarAngle=1.94;
    controls.target.set(.64*d,lerp(4.4,1.35,d),8.82*d*d);
    camera.position.setFromSpherical(current).add(controls.target);
    // Follow the sun down through the opening left of the roof. The moon
    // rises independently, back in its own patch of sky.
    return (current.theta-home.theta)*(.804+.17*phone)*(1-smoothstep(t,10.05,12.56));
  }

  // On interruption, extend the sight line without moving the camera. This
  // returns control to the ordinary orbit limits even halfway through a shot.
  function release() {
    if(controls.getDistance()<wideLimit) {
      offset.subVectors(controls.target,camera.position).setLength(wideLimit);
      controls.target.copy(camera.position).add(offset);
    }
    controls.minDistance=wideLimit;
  }

  function update(dt){
    if (flight) {
      const f=flight;
      f.time+=dt;
      const t=Math.min(1,f.time/(reduced?.17:1.57)), u=smootherstep(t,0,1);
      const r=selected ? selected.radius * Math.max(1, Math.min(1.28,.59/camera.aspect)) : homeDistance();
      aim(selected,r);
      controls.target.lerpVectors(f.origin,center,u);
      current.theta=f.start.theta+f.turn*u;
      current.phi=lerp(f.start.phi,selected?.phi??home.phi,u)-.175*Math.sin(Math.PI*u);
      current.radius=Math.exp(lerp(Math.log(f.start.radius),Math.log(r),u));
      camera.position.setFromSpherical(current).add(controls.target);
      if(t===1)flight=null;
      return;
    }
    const distance=controls.getDistance();
    if(distance>=22)selected=null;
    controls.minDistance=selected ? 3 : wideLimit;
    controls.maxPolarAngle=selected ? 1.57+.37*smoothstep(distance,7,21) : 1.94;
    aim(selected,distance);
    offset.subVectors(center,controls.target);
    if(offset.lengthSq()>.00000001){
      offset.multiplyScalar(1-Math.exp(-dt*(selected?14:9)));
      controls.target.add(offset);
      camera.position.add(offset);
    }
  }
  return {update,reset,stop,preview,release,get active(){return selected!==null;}};
}
