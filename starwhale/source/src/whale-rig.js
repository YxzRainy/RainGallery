// A volume-preserving spine shared by the GPU skin and CPU attachments.
// The head anticipates steering; heading history carries the turn through the
// shoulders and heavy tail in three dimensions.
export function createWhaleRig(THREE, time) {
  const count=19,start=-24,spacing=3,anchor=8;
  const centers=Array.from({length:count},(_,i)=>new THREE.Vector3(start+i*spacing,0,0));
  const rotations=Array.from({length:count},()=>new THREE.Quaternion());
  const shaderRotations=Array.from({length:count},()=>new THREE.Vector4(0,0,0,1));
  const turn={value:0};
  const dive={value:0};
  const uniforms={uTime:time,uTurn:turn,uDive:dive,uSpineCenter:{value:centers},uSpineRotation:{value:shaderRotations}};
  const angles=new Float64Array(count*3),velocities=new Float64Array(count*3);
  const lookAngles=new Float64Array(2),lookVelocities=new Float64Array(2);
  const historyCapacity=112,historyStep=.025;
  const stamps=new Float64Array(historyCapacity),history=new Float64Array(historyCapacity*3);
  let head=0,length=0,clock=0,nextStamp=0,initialized=false;
  let yaw=0,previousYaw=0,previousPitch=0,previousBank=0;
  const root=new THREE.Quaternion(),inverseRoot=new THREE.Quaternion(),worldFrame=new THREE.Quaternion();
  const midFrame=new THREE.Quaternion(),frame=new THREE.Quaternion();
  const euler=new THREE.Euler(0,0,0,'YZX'),tangent=new THREE.Vector3(),center=new THREE.Vector3();
  const sampled=new Float64Array(3);
  const diagnostics={headLag:0,tailLag:0,headYaw:0,headPitch:0,trunkPitch:0,tailPitch:0,turn:0,dive:0};
  const clamp=THREE.MathUtils.clamp;
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

  function append(stamp,y,p,b){
    stamps[head]=stamp;const at=head*3;
    history[at]=y;history[at+1]=p;history[at+2]=b;
    head=(head+1)%historyCapacity;length=Math.min(length+1,historyCapacity);
  }
  const historyIndex=i=>(head-length+historyCapacity+i)%historyCapacity;
  function read(stamp){
    const first=historyIndex(0),last=historyIndex(length-1);
    if(stamp<=stamps[first]){sampled.set(history.subarray(first*3,first*3+3));return;}
    if(stamp>=stamps[last]){sampled.set(history.subarray(last*3,last*3+3));return;}
    let lo=0,hi=length-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(stamps[historyIndex(m)]>stamp)hi=m;else lo=m;}
    const a=historyIndex(lo),b=historyIndex(hi),t=(stamp-stamps[a])/(stamps[b]-stamps[a]);
    for(let k=0;k<3;k++)sampled[k]=THREE.MathUtils.lerp(history[a*3+k],history[b*3+k],t);
  }
  function spring(values,speeds,index,target,omega,dt){
    // Exact critically damped integration stays stable on slow or resumed frames.
    const offset=values[index]-target,v=speeds[index],term=v+omega*offset,decay=Math.exp(-omega*dt);
    values[index]=target+(offset+term*dt)*decay;
    speeds[index]=(v-omega*term*dt)*decay;
  }
  function update(pose,dt){
    const step=Number.isFinite(dt)?clamp(dt,0,.12):0;
    const inputYaw=Number.isFinite(pose?.yaw)?pose.yaw:0;
    const pitch=Number.isFinite(pose?.pitch)?pose.pitch:0;
    const bank=Number.isFinite(pose?.bank)?pose.bank:0;
    if(!initialized){
      yaw=previousYaw=inputYaw;previousPitch=pitch;previousBank=bank;
      head=length=0;
      for(let i=historyCapacity-1;i>=0;i--)append(clock-i*historyStep,yaw,pitch,bank);
      nextStamp=clock+historyStep;velocities.fill(0);lookAngles.fill(0);lookVelocities.fill(0);turn.value=dive.value=0;
      for(let i=0;i<count;i++)angles.set([yaw,pitch,bank],i*3);
      initialized=true;
    }
    const delta=Math.atan2(Math.sin(inputYaw-yaw),Math.cos(inputYaw-yaw));
    yaw+=delta;
    const before=clock;clock+=step;
    while(nextStamp<=clock){
      const blend=step>0?clamp((nextStamp-before)/step,0,1):1;
      append(nextStamp,THREE.MathUtils.lerp(previousYaw,yaw,blend),THREE.MathUtils.lerp(previousPitch,pitch,blend),THREE.MathUtils.lerp(previousBank,bank,blend));
      nextStamp+=historyStep;
    }
    const turnRate=step>0?clamp((yaw-previousYaw)/step,-1.2,1.2):0;
    const pitchRate=step>0?clamp((pitch-previousPitch)/step,-1.2,1.2):0;
    const steerYaw=Number.isFinite(pose?.steerYaw)?clamp(pose.steerYaw,-1,1):0;
    const steerPitch=Number.isFinite(pose?.steerPitch)?clamp(pose.steerPitch,-1,1):0;
    // A soft, local neck gesture starts before the root heading has moved far.
    // Angular momentum also supplies a small lead during autonomous cruising.
    spring(lookAngles,lookVelocities,0,clamp(steerYaw*.18+turnRate*.32,-.39,.39),13,step);
    spring(lookAngles,lookVelocities,1,clamp(steerPitch*.24+pitchRate*.17,-.33,.33),11,step);
    dive.value=clamp(lookAngles[1]/.30,-1,1);
    turn.value=THREE.MathUtils.lerp(turn.value,clamp(turnRate/.66,-1,1),1-Math.exp(-step*4.2));
    euler.set(bank,yaw,-pitch,'YZX');root.setFromEuler(euler);inverseRoot.copy(root).invert();
    for(let i=0;i<count;i++){
      const x=start+i*spacing,s=clamp((x+16)/43,0,1);
      // Keep the skull coherent and spread its gesture through a broad neck,
      // rather than swivelling a detached head or stretching the body.
      const lead=1-smooth(-16,3,x);
      read(clock-(.015+Math.pow(s,1.4)*1.08));
      const at=i*3,omega=18-6*s;
      spring(angles,velocities,at,yaw+clamp(sampled[0]-yaw,-.94,.94)+lookAngles[0]*lead,omega,step);
      spring(angles,velocities,at+1,pitch+clamp(sampled[1]-pitch,-.48,.48)+lookAngles[1]*lead,omega,step);
      spring(angles,velocities,at+2,bank+clamp(sampled[2]-bank,-.24,.24)-lookAngles[0]*lead*.22,omega,step);
      euler.set(angles[at+2],angles[at],-angles[at+1],'YZX');
      worldFrame.setFromEuler(euler);rotations[i].multiplyQuaternions(inverseRoot,worldFrame).normalize();
      if(i&&rotations[i-1].dot(rotations[i])<0){const q=rotations[i];q.set(-q.x,-q.y,-q.z,-q.w);}
      const q=rotations[i];shaderRotations[i].set(q.x,q.y,q.z,q.w);
    }
    // Integrate unit tangents instead of offsetting vertices sideways. This keeps
    // the centerline length and each rotating cross-section intact during turns.
    centers[anchor].set(0,0,0);
    for(let i=anchor+1;i<count;i++){
      midFrame.copy(rotations[i-1]).slerp(rotations[i],.5);
      tangent.set(1,0,0).applyQuaternion(midFrame).multiplyScalar(spacing);
      centers[i].copy(centers[i-1]).add(tangent);
    }
    for(let i=anchor-1;i>=0;i--){
      midFrame.copy(rotations[i]).slerp(rotations[i+1],.5);
      tangent.set(1,0,0).applyQuaternion(midFrame).multiplyScalar(spacing);
      centers[i].copy(centers[i+1]).sub(tangent);
    }
    diagnostics.headLag=yaw-angles[2*3];diagnostics.tailLag=yaw-angles[(count-2)*3];diagnostics.turn=turn.value;
    diagnostics.headYaw=-diagnostics.headLag;diagnostics.headPitch=angles[2*3+1]-pitch;
    diagnostics.trunkPitch=angles[anchor*3+1]-pitch;diagnostics.tailPitch=angles[(count-2)*3+1]-pitch;diagnostics.dive=dive.value;
    previousYaw=yaw;previousPitch=pitch;previousBank=bank;
  }

  function sampleSpine(x,outCenter=center,outFrame=frame){
    const f=clamp((x-start)/spacing,0,count-1),i=Math.min(count-2,Math.floor(f)),t=f-i;
    const p0=centers[Math.max(0,i-1)],p1=centers[i],p2=centers[i+1],p3=centers[Math.min(count-1,i+2)];
    const t2=t*t,t3=t2*t;
    for(const axis of ['x','y','z'])outCenter[axis]=.5*((2*p1[axis])+(-p0[axis]+p2[axis])*t+(2*p0[axis]-5*p1[axis]+4*p2[axis]-p3[axis])*t2+(-p0[axis]+3*p1[axis]-3*p2[axis]+p3[axis])*t3);
    const a=rotations[i],b=rotations[i+1];
    outFrame.set(THREE.MathUtils.lerp(a.x,b.x,t),THREE.MathUtils.lerp(a.y,b.y,t),THREE.MathUtils.lerp(a.z,b.z,t),THREE.MathUtils.lerp(a.w,b.w,t)).normalize();
  }
  function deformPoint(p,target=new THREE.Vector3()){
    const x=p.x,w=smooth(-6,24,x),wing=smooth(5.5,13,Math.abs(p.z))*(1-smooth(4,10,x));
    const side=Math.sign(p.z),flipperTurn=turn.value*side*wing;
    const y=p.y+Math.sin(time.value*1.12-x*.088)*w*w*2.85
      +Math.sin(time.value*1.12+.8)*smooth(5,14,Math.abs(p.z))*.85-flipperTurn*1.5-dive.value*wing*.85;
    const z=p.z+Math.sin(time.value*.56-x*.07)*w*w*.48;
    const sweep=Math.abs(turn.value)*wing*(.35+.3*side*turn.value)+Math.abs(dive.value)*wing*.38;
    sampleSpine(x+sweep);
    return target.set(0,y,z).applyQuaternion(frame).add(center);
  }
  function frameAt(x,target){sampleSpine(x,center,target);return target;}
  function toRestAt(p,x,target){
    sampleSpine(x);frame.invert();return target.copy(p).sub(center).applyQuaternion(frame).add(tangent.set(x,0,0));
  }
  function reset(){initialized=false;}

  const glsl=`
    uniform vec3 uSpineCenter[${count}];
    uniform vec4 uSpineRotation[${count}];
    uniform float uTurn;
    uniform float uDive;
    vec3 rigRotate(vec3 p,vec4 q){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
    void spineAt(float x,out vec3 c,out vec4 q){
      float f=clamp((x+24.)/3.,0.,18.);int i=min(17,int(f));float t=f-float(i);
      vec3 p0=uSpineCenter[max(0,i-1)],p1=uSpineCenter[i],p2=uSpineCenter[i+1],p3=uSpineCenter[min(18,i+2)];
      c=.5*((2.*p1)+(-p0+p2)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(-p0+3.*p1-3.*p2+p3)*t*t*t);
      q=normalize(mix(uSpineRotation[i],uSpineRotation[i+1],t));
    }
    vec3 swim(vec3 p){
      float w=smoothstep(-6.,24.,p.x);
      float wing=smoothstep(5.5,13.,abs(p.z))*(1.-smoothstep(4.,10.,p.x));
      float side=sign(p.z);
      p.y+=sin(uTime*1.12-p.x*.088)*w*w*2.85;
      p.y+=sin(uTime*1.12+.8)*smoothstep(5.,14.,abs(p.z))*.85-uTurn*side*wing*1.5-uDive*wing*.85;
      p.z+=sin(uTime*.56-p.x*.07)*w*w*.48;
      float sweep=abs(uTurn)*wing*(.35+.3*side*uTurn)+abs(uDive)*wing*.38;
      vec3 c;vec4 q;spineAt(p.x+sweep,c,q);
      return c+rigRotate(vec3(0.,p.y,p.z),q);
    }
  `;
  return {uniforms,glsl,update,deformPoint,frameAt,toRestAt,reset,diagnostics};
}
