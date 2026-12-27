import { FLIGHT_BOUNDS } from './world-map.js';

// Flight uses world units / second. The whale's nose points along local -X.
// This module deliberately owns no DOM events, camera or animation loop.
export function createFlight(THREE) {
  const keys = new Set();
  const state = {
    position: new THREE.Vector3(-2, 23, 0),
    yaw: 0,
    pitch: 0,
    bank: 0,
    steerYaw: 0,
    steerPitch: 0,
    speed: 0,
    active: false,
    boost: false,
    travel: 0,
  };

  const velocity = new THREE.Vector3();
  const desiredVelocity = new THREE.Vector3();
  const oldPosition = new THREE.Vector3();
  const orbitPosition = new THREE.Vector3();
  const orbitVelocity = new THREE.Vector3();
  const orbitOffset = new THREE.Vector3();
  const offsetVelocity = new THREE.Vector3();
  const springTerm = new THREE.Vector3();
  const orbitRate = 0.085;
  const returnSpring = 0.16;
  let orbitPhase = 0;
  let turnVelocity = 0;
  let liftVelocity = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const damp = (value, target, rate, dt) => target + (value - target) * Math.exp(-rate * dt);
  const down = (...codes) => codes.some((code) => keys.has(code));
  const nearAngle = (angle, reference) => reference + Math.atan2(Math.sin(angle - reference), Math.cos(angle - reference));

  function orbitAt(phase) {
    orbitPosition.set(-2 - 22 * Math.sin(phase), 23 + 0.75 * Math.sin(phase * 1.6), -20 + 20 * Math.cos(phase));
    orbitVelocity.set(-22 * orbitRate * Math.cos(phase), 1.2 * orbitRate * Math.cos(phase * 1.6), -20 * orbitRate * Math.sin(phase));
  }

  function clearInput() {
    keys.clear();
    state.boost = false;
    state.steerYaw = state.steerPitch = 0;
  }

  function setActive(active) {
    active = Boolean(active);
    if (state.active === active) return;
    clearInput();
    state.active = active;
    turnVelocity = 0;
    liftVelocity = velocity.y;
    if (!active) {
      // Rejoin the closest part of the orbit without changing position or
      // momentum. The critically damped offset gently returns us to the city.
      const closestPhase = Math.atan2(-(state.position.x + 2) / 22, (state.position.z + 20) / 20);
      orbitPhase = nearAngle(closestPhase, orbitPhase);
      orbitAt(orbitPhase);
      orbitOffset.copy(state.position).sub(orbitPosition);
      offsetVelocity.copy(velocity).sub(orbitVelocity);
    }
  }

  function reset() {
    clearInput();
    state.position.set(-2, 23, 0);
    state.yaw = state.pitch = state.bank = state.speed = state.travel = 0;
    state.active = false;
    velocity.set(0, 0, 0);
    orbitOffset.set(0, 0, 0);
    offsetVelocity.set(0, 0, 0);
    orbitPhase = turnVelocity = liftVelocity = 0;
  }

  function goTo(position,heading=0){
    clearInput();
    const values=Array.isArray(position)?position:[position.x,position.y,position.z];
    for(const [i,axis] of ['x','y','z'].entries()){
      const value=Number.isFinite(values[i])?values[i]:state.position[axis];
      state.position[axis]=clamp(value,...FLIGHT_BOUNDS[axis]);
    }
    state.yaw=Number.isFinite(heading)?heading:0;state.pitch=state.bank=state.speed=0;
    state.active=true;velocity.set(0,0,0);desiredVelocity.set(0,0,0);
    turnVelocity=liftVelocity=0;orbitOffset.set(0,0,0);offsetVelocity.set(0,0,0);
  }

  function constrainPosition(dt) {
    // A soft outer band slows outward movement before the hard safety bound.
    // The expanded vertical range includes the rivers below the cloud sea.
    for (const [axis, min, max, band] of [['x', ...FLIGHT_BOUNDS.x, 20], ['y', ...FLIGHT_BOUNDS.y, 9], ['z', ...FLIGHT_BOUNDS.z, 20]]) {
      const before = oldPosition[axis];
      const movement = state.position[axis] - before;
      const outwardDistance = movement > 0 ? max - before : before - min;
      if (outwardDistance < band) {
        const resistance = clamp(outwardDistance / band, 0, 1);
        state.position[axis] = before + movement * (0.12 + resistance * 0.88);
      }
      state.position[axis] = clamp(state.position[axis], min, max);
      velocity[axis] = (state.position[axis] - before) / dt;
    }
  }

  function update(dt, time = 0) {
    // A resumed or throttled tab cannot teleport the whale across the scene.
    if (!Number.isFinite(dt) || dt <= 0) return state;
    dt = Math.min(dt, 0.1);
    oldPosition.copy(state.position);
    const previousYaw = state.yaw;

    if (state.active) {
      const forward = Number(down('KeyW', 'ArrowUp')) - Number(down('KeyS', 'ArrowDown'));
      const turn = Number(down('KeyA', 'ArrowLeft')) - Number(down('KeyD', 'ArrowRight'));
      const lift = Number(down('Space')) - Number(down('ShiftLeft', 'ShiftRight'));
      // The head sees the intended direction before the heavier body and
      // flight velocity catch up. The rig smooths these cues independently.
      state.steerYaw = turn;
      state.steerPitch = lift;
      state.boost = forward > 0 && down('KeyE', 'ControlLeft', 'ControlRight');
      const targetSpeed = forward > 0 ? (state.boost ? 18 : 10) : forward < 0 ? -4 : 0;
      state.speed = damp(state.speed, targetSpeed, forward ? 1.25 : 2.2, dt);
      turnVelocity = damp(turnVelocity, turn * 0.66, 3, dt);
      state.yaw += turnVelocity * dt;
      liftVelocity = damp(liftVelocity, lift * (state.boost ? 7 : 5), lift ? 2.0 : 3.0, dt);
      const climb = liftVelocity / (state.boost ? 7 : 5);
      state.pitch = damp(state.pitch, clamp(lift * 0.16 + climb * 0.30, -0.46, 0.46), 2.0, dt);
      const horizontal = Math.cos(state.pitch) * state.speed;
      desiredVelocity.set(-Math.cos(state.yaw) * horizontal, Math.sin(state.pitch) * state.speed + liftVelocity, Math.sin(state.yaw) * horizontal);
      velocity.lerp(desiredVelocity, 1 - Math.exp(-4 * dt));
      state.position.addScaledVector(velocity, dt);
      constrainPosition(dt);
    } else {
      state.boost = false;
      state.steerYaw = state.steerPitch = 0;
      orbitPhase += orbitRate * dt;
      orbitAt(orbitPhase);
      // Exact critically damped spring integration preserves momentum when
      // switching from keyboard control back to the autonomous cruise.
      const decay = Math.exp(-returnSpring * dt);
      springTerm.copy(offsetVelocity).addScaledVector(orbitOffset, returnSpring);
      orbitOffset.addScaledVector(springTerm, dt).multiplyScalar(decay);
      offsetVelocity.addScaledVector(springTerm, -returnSpring * dt).multiplyScalar(decay);
      state.position.copy(orbitPosition).add(orbitOffset);
      constrainPosition(dt);
      // Keep the spring anchored to the corrected position near scene bounds.
      orbitOffset.copy(state.position).sub(orbitPosition);
      const horizontalSpeed = Math.hypot(velocity.x, velocity.z);
      if (horizontalSpeed > 0.025) {
        const heading = nearAngle(Math.atan2(velocity.z, -velocity.x), state.yaw);
        state.yaw = damp(state.yaw, heading, 1.35, dt);
      }
      state.pitch = damp(state.pitch, clamp(Math.atan2(velocity.y, horizontalSpeed + 0.001), -0.25, 0.25), 1.5, dt);
      state.speed = damp(state.speed, horizontalSpeed, 1.8, dt);
    }

    const yawRate = (state.yaw - previousYaw) / dt;
    const breathing = Math.sin((Number.isFinite(time) ? time : 0) * 0.7) * 0.008;
    state.bank = damp(state.bank, clamp(-yawRate * 0.27, -0.18, 0.18) + breathing, 2.5, dt);
    state.travel += state.position.distanceTo(oldPosition);
    return state;
  }

  return { state, keys, setActive, clearInput, reset, update, goTo };
}
