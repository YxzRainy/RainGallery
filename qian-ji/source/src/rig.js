import { Die, TAU, V, ease, factory, mix, sat } from './metal.js';
import { AdditiveBlending, Euler, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, SphereGeometry } from 'three';
import { arsenal, marks, motor, phase } from './arsenal.js';
import { CONTACT, DOWN, LAKE_Z, POINT_Y } from './cues.js';

const { sin, cos, PI } = Math;
export function makeRig(scene, material) {
  const { group, press, sync } = factory(scene, material), root = group(scene), hilt = group(root), body = group(root), lower = group(hilt, 0, 0.54, 0), upper = group(body, 0, 0.54, 0), cage = group(upper);
  const flights = [], drops = [];
  let seed = 5142;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const zero = V(), one = V(1, 1, 1), tmp2 = V(), target = V(), rot = new Quaternion(), startQ = rot.clone(), position = V(), spin = rot.clone(), axis = V(0, 1, 0), world = new Matrix4();
  function release(g, y, weight, initial) {
    const transform2 = g.userData.transport = { matrix: new Matrix4(), hidden: true, active: true };
    const event = { point: V(), time: 0, weight };
    drops.push(event);
    flights.push({ g, event, initial, offset: V(0, y, 0), transform: transform2 });
    return g;
  }
  function layout() {
    const zones = /* @__PURE__ */ new Map();
    function assign(g, x, z, time, ring2, az, height, start2, end, style = 0, k = null) {
      if (z > 3.5 && Math.abs(x - z * 0.34) < 4.9) time = Math.max(time, 7.41 + 0.067 * (z - 10));
      zones.set(g, { x, z, time, ring: ring2, az, height, start: start2, end, style, k });
    }
    assign(slider, -2.69, -2.04, 4.47, 2.83, -2.13, 3.79, 8.64, 10.74, 1);
    assign(ratchet, 2.93, -1.69, 4.69, 2.78, 1.86, 2.68, 8.79, 10.97, -1);
    assign(core, -6.67, -0.78, 5.48, 5.18, -1.51, 2.49, 8.32, 10.32, -1);
    assign(inner, 6.91, 0.61, 5.82, 5.36, 1.38, 5.97, 8.48, 10.48, 1);
    assign(hub, 4.31, 4.72, 5.66, 5.09, 0.938, 6.68, 8.92, 10.89, 1);
    assign(socket, -5.59, 4.41, 6.02, 5.51, -0.86, 1.51, 8.98, 11.19, -1);
    assign(breech, 1.65, -7.07, 6.44, 5.26, 2.84, 4.15, 8.89, 10.99);
    assign(stock, 6.15, -4.37, 6.25, 6.49, 2.31, 1.48, 8.61, 10.66, -1);
    assign(nose, -4.23, -6.32, 6.19, 6.31, -2.37, 6.77, 9.08, 11.11, 1);
    pinions.forEach((g, i) => {
      const a = 0.552 + i * PI * 0.5;
      assign(g, 8.32 * sin(a), 8.32 * cos(a), 6.14 + i * 0.322, 6.97, a + 0.16, 2.42 + 1.43 * cos(i * 1.8), 9.16 + 0.08 * i, 11.39 + 0.054 * i);
    });
    for (let i = 0; i < 6; i += 2) {
      const a = TAU * i / 6 - 0.178;
      assign(clevis[i], 5.18 * sin(a), 5.18 * cos(a), 5.93 + i * 0.27, 4.4, a + 0.15, 4.19 + 0.91 * sin(i * 1.2), 8.98 + 0.078 * i, 11.18 + 0.054 * i);
    }
    function sector2(g, i, k, ring2, height, time, start2, end) {
      const seat = 0.58 + i * TAU / 12;
      const angle = seat + 0.096 * sin(i * 2.6 + k * 0.91) + 0.133 * (k + 0.5);
      const radius = ring2 * (1.16 + 0.079 * cos(2.2 * i + k));
      const az = seat + 0.06 * sin(i * 1.4 + k) + 0.081 * (k - 0.5);
      assign(g, radius * sin(angle), radius * cos(angle), time, ring2, az, height, start2, end, 0, k);
    }
    for (let i = 0; i < 12; i++) {
      const u = i * 5 % 12 / 11, s = sin(i * 1.97);
      sector2(pistons[i], i, -2, 8.54 + 0.65 * s, 4.23 + s * 2.31, 5.95 + 1.83 * u, 8.91 + 0.48 * u, 11.2 + 0.29 * u);
      sector2(ribs[i].parent, i, -1, 11.61 + 0.727 * s, 4.43 + 1.46 * sin(i * 1.47), 5.69 + 1.38 * u, 9.06 + 0.47 * u, 11.68 + 0.32 * u);
    }
    for (const { node, i, k } of plates) {
      const u = (i * 7 + k * 3) % 12 / 11;
      sector2(
        node,
        i,
        k,
        13.92 + 0.612 * k + 0.634 * cos(i * 1.57 + 1.31 * k),
        8.23 - 2.03 * k + 0.56 * sin(i * 1.28 + k * 0.81),
        6.06 + 0.462 * k + u * 0.986,
        9.23 + 0.224 * k + u * 0.369,
        12.022 + 0.117 * k + 0.147 * u
      );
    }
    for (const f of flights) {
      const e = zones.get(f.g);
      if (!e) throw new Error("unindexed mechanical part");
      const { x, z, time, az, ring: ring2, height, k } = e;
      Object.assign(f, e);
      f.event.point.set(x, 0, z);
      f.event.time = time;
      f.entry = Math.hypot(x, z);
      const delta = Math.atan2(x, z) - az;
      f.bearing = Math.atan2(sin(delta), cos(delta));
      f.drift = 0.11 + 0.16 * rand();
      f.sign = rand() < 0.5 ? 1 : -1;
      const duration = 1.242 + height * 0.137 + 0.31 * rand();
      f.hover = Math.min(e.start - 0.143, Math.max(7.86 + rand() * 0.295, time + duration));
      f.dir = V(sin(az), 0, cos(az));
      const yaw = az + 0.036 * sin(az * 6);
      const attitude = (x2, y, z2) => new Quaternion().setFromEuler(new Euler(x2, y, z2, "YXZ"));
      f.q = f.initial ? attitude(...f.initial) : attitude((rand() - 0.5) * 0.46, az + 0.61 * rand(), k === -1 ? 1.38 : 1.04 + 0.73 * rand());
      if (k !== null) {
        const lean = k === -1 ? 0.199 : k === -2 ? 0.436 : 0.613 + 0.16 * k;
        f.indexed = attitude(0.05, yaw, lean + 0.12 * sin(yaw * 3));
      } else if (f.g === ratchet || f.g === slider || f.g === hub) {
        f.indexed = attitude(f.g === ratchet ? 1.32 : 0.69, f.g === hub ? 1.18 : 0.65, f.g === hub ? 0.81 : 0.21);
      } else {
        f.indexed = attitude(0.14, yaw, 0.221 * f.sign);
      }
    }
  }
  function riseAt(f, t, out) {
    const { event, az, ring: ring2, height, hover } = f, age = t - event.time;
    const u = sat(age / (hover - event.time));
    const lift = u * u * (2.24 - 0.48 * u - 0.76 * u * u);
    const phi = az + f.bearing * (1 - lift) + (0.031 * (t - hover) + 6e-3 * sin(2 * t + az)) * lift;
    const slope2 = 0.231 + 0.094 * event.weight;
    const peel = age < 0 ? slope2 * age - 3.18 * age * age : slope2 * age * (1 - lift);
    const liftY = height * lift + peel + 0.063 * sin(2.3 * t + az) * lift;
    const r = mix(f.entry, ring2, lift);
    return out.set(r * sin(phi), liftY, r * cos(phi));
  }
  function launchPieces(t) {
    for (const part of flights) {
      const { event, transform: transform2, g, offset, q, sign: sign2, start: start2, end, dir, style, drift, ring: ring2, az } = part;
      transform2.hidden = t < event.time - 1.135;
      transform2.active = t < end;
      if (transform2.hidden || !transform2.active) continue;
      const turn = ease(t, start2 - 0.14, end - 0.34);
      const approach = ease(t, start2, end - 0.194), dock = motor(t, end - 0.202, end);
      const travel = approach * (1 - dock), dwell = ease(t, event.time + 0.19, part.hover);
      world.copy(g.matrixWorld);
      target.copy(offset).applyMatrix4(world);
      rot.setFromRotationMatrix(world);
      startQ.copy(q).slerp(part.indexed, ease(t, event.time + 0.215, part.hover + 0.05)).slerp(rot, turn);
      spin.setFromAxisAngle(axis, sign2 * (drift * dwell * (1 - turn) + 0.152 * sin(turn * PI)));
      startQ.premultiply(spin);
      riseAt(part, t, position);
      const r = ring2 * (1 - approach);
      const angle = az + 0.084 * drift;
      const radial2 = style ? 0 : 0.181;
      const path = sin(PI * approach);
      position.lerp(target, approach);
      position.x += dir.x * radial2 * travel + cos(angle) * r * 0.107 * path;
      position.z += dir.z * radial2 * travel - sin(angle) * r * 0.107 * path;
      position.y += style * 0.299 * travel + (0.049 * ring2 + 0.117) * path;
      position.sub(tmp2.copy(offset).applyQuaternion(startQ));
      transform2.matrix.compose(position, startQ, one).multiply(world.invert());
    }
  }
  function radial(parent, n, y, r, phase2 = 0) {
    return Array.from({ length: n }, (_, i) => {
      let a = TAU * i / n + phase2;
      const joint = group(parent, r * sin(a), y, r * cos(a), a);
      joint.rotation.order = "YXZ";
      return joint;
    });
  }
  function d() {
    return new Die();
  }
  const key = group(lower, 0, -1.465, 0.34), keyFace = group(key);
  const emblem = d().plate([[-0.085, 0.25], [0.085, 0.25], [0.155, 0.13], [0.155, -0.115], [0.071, -0.25], [0, -0.29], [-0.071, -0.25], [-0.155, -0.115], [-0.155, 0.13]], 0, 0.113, 1, 0.016, 3).plate([[0, 0.236], [0.112, 0.108], [0.108, -0.096], [0, -0.241], [-0.108, -0.096], [-0.112, 0.108]], 0.061, 0.046, 4, 8e-3, 5).plate([[0, 0.19], [0.078, 0.071], [0.078, -0.067], [0, -0.188], [-0.078, -0.067], [-0.078, 0.071]], 0.085, 0.02, 8, 5e-3, 11).plate([[0, 0.156], [0.064, 0], [0, -0.156], [-0.064, 0]], 0.097, 0.016, 4, 4e-3, 5).plate([[0, 0.139], [0.052, 0], [0, -0.139], [-0.052, 0]], 0.105, 0.012, 5, 2e-3);
  for (let s of [-1, 1]) {
    emblem.box(s * 0.074, 0.015, -0.105, 0.054, 0.27, 0.133, 4, 9e-3).box(s * 0.074, 0.015, -0.178, 0.076, 0.166, 0.028, 2, 6e-3);
    emblem.trace([[s * 0.066, 0.2], [s * 0.13, 0.115], [s * 0.13, -0.097], [s * 0.054, -0.222]], 0.058, 8e-3, 7);
    for (let j = -1; j < 2; j++) emblem.box(s * 0.112, j * 0.04, 0.085, 0.026, 0.015, 0.018, 11, 3e-3);
  }
  for (const s of [-1, 1]) {
    let side = (arr) => arr.map(([x, y]) => [x * s, y]);
    emblem.trace(side([[2e-3, 0.186], [0.091, 0.08], [0.091, 0.022], [0.057, 0.022], [0.057, 0.054], [0.075, 0.054]]), 0.087, 56e-4, 5).trace(side([[5e-3, -0.185], [0.094, -0.077], [0.094, -0.03], [0.061, -0.03], [0.061, -0.06], [0.073, -0.06]]), 0.087, 56e-4, 5);
    for (let sideY of [-0.107, 0.112]) emblem.at(s * 0.125, sideY, 0.055, PI / 2).shaft(-7e-3, 0.012, 0.016, 4, 3e-3, 12).shaft(0.011, 0.015, 9e-3, 8, 1e-3, 6);
    emblem.at(0, 0, 0);
  }
  emblem.plate([[0, 0.127], [0.046, 0], [0, -0.127], [-0.046, 0]], 0.112, 7e-3, 8, 1e-3, 4).plate([[0, 0.091], [0.026, 0], [0, -0.091], [-0.026, 0]], 0.1158, 3e-3, 7, 1e-3);
  const jewel = group(key), crystal = d();
  const cut = [[0, 0.119], [-0.032, 0.039], [-0.042, 0], [-0.032, -0.039], [0, -0.119], [0.032, -0.039], [0.042, 0], [0.032, 0.039]];
  const corner = (i, s, z) => [cut[i % 8][0] * s, cut[i % 8][1] * s, z];
  function facet(...vs) {
    const ids = vs.map(([x, y, z]) => crystal.vertex(x, y, z, 13, x + z * 0.25, y + z * 0.027));
    crystal.idx.push(...ids);
  }
  for (let i = 0; i < 8; i++) {
    const a = corner(i, 1, 0.019), b = corner(i + 1, 1, 0.019);
    const c = corner(i, i % 2 ? 0.603 : 0.492, 0.041), e = corner(i + 1, i % 2 ? 0.492 : 0.603, 0.041);
    const g = corner(i, 0.72, 1e-3), h = corner(i + 1, 0.72, 1e-3);
    facet(g, h, a);
    facet(a, h, b);
    facet(a, b, c);
    facet(c, b, e);
    facet(c, e, [0, 0, 0.05]);
    facet(h, g, [0, 0, 1e-3]);
  }
  press(crystal, jewel);
  const paws = [-1, 1].map((s) => group(key, s * 0.047, 0, 0.112));
  press(d().plate([[0, 0.026], [-9e-3, 9e-3], [-9e-3, -9e-3], [0, -0.026], [9e-3, -9e-3], [9e-3, 9e-3]], 9e-3, 0.026, 4, 3e-3, 5).box(0, 0, 0.024, 9e-3, 0.012, 5e-3, 1, 1e-3), paws);
  for (const s of [-1, 1]) {
    emblem.at(0, 0, 0);
    for (let i = 0; i < 7; i++) {
      emblem.box(s * 0.141, 0.073 - i * 0.024, 0.057, 8e-3, 4e-3, 4e-3, i === 3 ? 5 : 11, 1e-3);
    }
    for (const side of [-1, 1]) {
      const path = [[s * 0.102, side * 0.044], [s * 0.102, side * 0.097], [s * 0.076, side * 0.128]];
      emblem.trace(path, 0.086, 23e-4, 2, 17e-4);
      emblem.at(s * 0.125, side * 0.109, 0.071, PI / 2).shaft(-2e-3, 2e-3, 65e-4, 8, 1e-3, 6);
      emblem.at(0, 0, 0);
    }
  }
  press(emblem, keyFace);
  const socket = release(group(lower), -1.466, 0.99, [0.82, 0.5, 0.41]);
  let socketDie = d().shaft(-1.69, -1.24, 0.237, 1, 0.013, 48).band(-1.47, 0.278, 0.4, 0, 0.014, 24).band(-1.288, 0.306, 0.054, 11).band(-1.653, 0.306, 0.052, 11);
  for (let j = 0; j < 12; j++) {
    let a = j * TAU / 12;
    socketDie.at(0.281 * sin(a), -1.467, 0.281 * cos(a), 0, a).box(0, 0, 0, 0.097, 0.286, 0.038, 1, 9e-3, 2).box(0, 0, 0.02, 0.022, 0.179, 9e-3, j % 2 ? 4 : 7, 2e-3);
  }
  socketDie.at(0, -1.465, 0.249).box(0, 0, 0, 0.361, 0.36, 0.088, 8, 0.016);
  for (let s of [-1, 1]) socketDie.box(s * 0.167, 0, 0.061, 0.04, 0.4, 0.083, 11, 9e-3).box(s * 0.164, 0, 0.108, 0.016, 0.27, 0.011, 7, 2e-3);
  for (let j = 0; j < 12; j++) {
    let a = j * TAU / 12;
    let sn = sin(a), cs = cos(a);
    socketDie.at(0.281 * sn, -1.47, 0.281 * cs, 0, a);
    for (let s of [-1, 1]) {
      socketDie.box(0, s * 0.137, 0.024, 0.075, 9e-3, 6e-3, 5, 1e-3);
      socketDie.trace([[0, s * 0.091], [0.029, s * 0.105], [0.029, s * 0.123], [-0.029, s * 0.123], [-0.029, s * 0.105], [0, s * 0.091]], 0.023, 5e-3, 4);
    }
  }
  socketDie.at(0, 0, 0).band(-1.239, 0.272, 0.04, 2).band(-1.205, 0.24, 0.018, 5).band(-1.699, 0.28, 0.024, 2);
  press(socketDie, socket);
  const sleeveRing = group(socket, 0, -1.156, 0);
  const lip = d().turn([[-0.086, 0.181], [-0.086, 0.256, 1], [-0.071, 0.284, 2], [-0.041, 0.291, 1], [-0.033, 0.292, 4], [-0.027, 0.288, 5], [-0.022, 0.276, 1], [0.014, 0.276, 0], [0.027, 0.284, 2], [0.055, 0.294, 1], [0.065, 0.282, 2], [0.065, 0.241, 0], [0.031, 0.218, 1], [-0.086, 0.181, 1]], 96).band(-4e-3, 0.282, 0.013, 11, 2e-3, 72);
  for (let i = 0; i < 24; i++) {
    const a = (i + 0.5) * TAU / 24;
    lip.at(0.274 * sin(a), 0.012, 0.274 * cos(a), 0, a).box(0, 0, 0, 0.019, 0.024, 0.018, 8, 2e-3, 2).box(0, 1e-3, 0.011, 7e-3, 0.015, 4e-3, i % 2 ? 5 : 6, 1e-3);
  }
  press(lip, sleeveRing);
  const catches = radial(sleeveRing, 12, 0.017, 0.281);
  const tang = d().plate([[-0.043, -0.051], [0.043, -0.051], [0.052, 0.047], [0.032, 0.105], [0, 0.129], [-0.032, 0.105], [-0.052, 0.047]], 0, 0.042, 1, 5e-3, 2).plate([[-0.031, 3e-3], [0.031, 3e-3], [0.035, 0.052], [0, 0.097], [-0.035, 0.052]], 0.023, 0.013, 0, 3e-3, 11).at(0, 0.031, 0.035, PI / 2).shaft(-0.01, 6e-3, 0.019, 4, 2e-3, 20).shaft(5e-3, 7e-3, 0.011, 8, 1e-3, 6);
  press(tang, catches);
  const guide = d();
  for (const s of [-1, 1]) {
    guide.at(s * 0.172, -1.464, 0.296).box(0, 0, 0, 0.048, 0.338, 0.096, 1, 8e-3, 2).box(0, 0, 0.053, 0.033, 0.226, 0.018, 0, 3e-3, 4);
    for (let j = -1; j <= 1; j++) guide.box(0, j * 0.054, 0.064, 0.024, 0.012, 8e-3, j ? 11 : 5, 2e-3);
  }
  for (let j = 0; j < 4; j++) {
    const a = PI / 4 + j * PI * 0.5;
    guide.at(0.304 * sin(a), -1.467, 0.304 * cos(a), 0, a).box(0, 0.135, 4e-3, 0.168, 0.036, 0.025, 1, 6e-3, 4).box(0, -0.135, 4e-3, 0.168, 0.036, 0.025, 1, 6e-3, 4);
  }
  press(guide, socket);
  const pinions = radial(socket, 4, -1.466, 0.303, Math.PI / 4).map((n) => {
    const disk = group(n);
    disk.rotation.x = Math.PI / 2;
    return group(disk);
  });
  const pinion = d().gear(0.013, 0.108, 0.016, 18, 4, 9e-3).shaft(4e-3, 0.022, 0.089, 0, 3e-3, 24).band(0.023, 0.079, 9e-3, 5, 2e-3, 32).shaft(0.018, 0.033, 0.045, 4, 5e-3, 24).shaft(0.031, 0.041, 0.026, 8, 2e-3, 6);
  for (let j = 0; j < 6; j++) {
    const a = j * TAU / 6;
    pinion.at(0.06 * sin(a), 0.023, 0.06 * cos(a), 0, a).box(0, 0, 0, 0.013, 9e-3, 0.036, 2, 2e-3);
  }
  pinion.at(0, 0, 0).band(0.026, 0.073, 5e-3, 11, 1e-3, 48).band(0.026, 0.084, 4e-3, 1, 1e-3, 48);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    pinion.at(0.092 * sin(a), 0.024, 0.092 * cos(a), 0, a).box(0, 0, 0, 6e-3, 5e-3, 0.012, 1, 1e-3, 2);
    if (i % 2) pinion.at(0.059 * sin(a), 0.023, 0.059 * cos(a), 0, a).shaft(-3e-3, 4e-3, 9e-3, 4, 1e-3, 10).shaft(4e-3, 5e-3, 5e-3, 8, 7e-4, 6);
  }
  press(pinion, pinions);
  const core = release(group(lower), -1.647, 0.94, [0.26, -0.12, -1.27]);
  let stem = d().shaft(-2.74, -0.54, 0.109, 1, 0.011, 32).shaft(-2.71, -1.77, 0.139, 0, 0.017, 24).shaft(-2.87, -2.62, 0.122, 4, 0.018, 12, 0.178).band(-2.705, 0.186, 0.066, 1).band(-2.751, 0.169, 0.02, 7).band(-2.813, 0.155, 0.036, 2).shaft(-2.931, -2.838, 0.051, 5, 6e-3, 12, 0.113);
  for (let j = 0; j < 11; j++) stem.band(-2.589 + j * 0.075, 0.147, 0.052, j % 5 ? 1 : 4, 9e-3, 16);
  for (let j = 0; j < 8; j++) {
    let a = TAU * j / 8;
    stem.at(0.113 * sin(a), 0, 0.113 * cos(a), 0, a).box(0, -0.907, 0, 0.033, 0.724, 0.026, 2, 5e-3).box(0, -0.907, 0.014, 0.013, 0.715, 6e-3, j % 2 ? 5 : 7, 2e-3);
  }
  press(stem, core);
  const inner = release(group(upper), 0.644, 1, [0.3, 0.18, 1.16]);
  let runnerStem = d().shaft(-0.54, 1.88, 0.108, 1, 0.01, 24).band(-0.532, 0.161, 0.071, 4).band(-0.46, 0.159, 0.03, 2);
  for (let j = 0; j < 8; j++) {
    let a = TAU * j / 8;
    runnerStem.at(0.116 * sin(a), 0.52, 0.116 * cos(a), 0, a).box(0, 0, 0, 0.021, 2.07, 0.017, 2, 5e-3).box(0, 0, 0.011, 9e-3, 1.854, 4e-3, j % 2 ? 4 : 7, 1e-3);
  }
  press(runnerStem, inner);
  const hub = release(group(cage), 1.67, 0.95, [0.43, -0.09, 1.18]);
  let capital = d().shaft(1.45, 1.86, 0.232, 1, 0.014, 24, 0.276).band(1.52, 0.268, 0.078, 4).band(1.61, 0.288, 0.047, 0).band(1.655, 0.283, 0.02, 6).band(1.735, 0.374, 0.103, 1, 0.01, 24).band(1.793, 0.355, 0.024, 5).band(1.831, 0.31, 0.032, 0).band(1.855, 0.3, 0.018, 6);
  for (let i = 0; i < 12; i++) {
    let a = i * TAU / 12;
    capital.at(0.294 * sin(a), 1.739, 0.294 * cos(a), 0, a).plate([[-0.049, 0.149], [0.049, 0.149], [0.086, -0.024], [0, -0.139], [-0.086, -0.024]], 0.063, 0.055, 4, 8e-3, 5).plate([[0, 0.092], [0.044, 0], [0, -0.089], [-0.044, 0]], 0.094, 0.012, 0, 3e-3).plate([[0, 0.057], [0.015, 3e-3], [0, -0.057], [-0.015, 3e-3]], 0.103, 7e-3, 6, 2e-3);
  }
  press(capital, hub);
  const wheel = group(hub), gears = radial(hub, 6, 1.414, 0.216);
  press(d().gear(1.414, 0.145, 0.065, 24, 4, 0.013).band(1.367, 0.157, 0.024, 2), wheel);
  press(d().gear(0, 0.058, 0.059, 10, 2, 0.013).shaft(-0.049, 0.052, 0.03, 4, 4e-3, 10), gears);
  const slider = release(group(upper), -0.219, 0.86, [1.04, -0.19, 0.28]);
  const slide = group(slider);
  press(d().shaft(-0.23, 0.23, 0.164, 0, 0.01, 16).band(0.19, 0.203, 0.068, 2).band(0.115, 0.196, 0.052, 4).band(0.081, 0.181, 0.018, 6).band(-0.19, 0.194, 0.04, 2), slide);
  const ratchet = release(group(slide), -0.087, 1, [1.38, -0.23, -0.37]);
  const ring = d().gear(-0.088, 0.299, 0.079, 32, 1, 0.032).band(-0.088, 0.233, 0.096, 2, 3e-3, 48).band(-0.088, 0.123, 0.102, 4, 5e-3, 32);
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    ring.at(0, -0.088, 0, 0, a).box(0, 0, 0.156, 0.036, 0.084, 0.096, 1, 4e-3, 2).at(0.257 * sin(a), -0.088, 0.257 * cos(a), 0, a).shaft(-0.047, 0.047, 0.018, 4, 4e-3, 8).shaft(-0.049, 0.049, 0.01, 8, 2e-3, 6);
  }
  press(ring, ratchet);
  const clevis = radial(slide, 6, 0.105, 0.18);
  const shoe = d().box(0, 0, 0.019, 0.128, 0.134, 0.077, 0, 0.014, 2);
  for (const s of [-1, 1]) shoe.at(s * 0.057, 0, 0, 0, PI / 2).plate([[-0, 0.065], [-0.095, 0.045], [-0.143, 0.034], [-0.162, 0], [-0.143, -0.034], [-0.095, -0.045], [0, -0.065]], 0, 0.034, 1, 6e-3, 3).at(s * 0.074, 0, 0.119, 0, 0, PI / 2).shaft(-0.013, 0.013, 0.032, 4, 3e-3, 16).shaft(-0.014, 0.014, 0.018, 8, 2e-3, 6);
  shoe.at(0, 0, 0.119, 0, 0, PI / 2).shaft(-0.064, 0.064, 0.024, 2, 4e-3, 16);
  press(shoe, clevis);
  for (let i = 0; i < 6; i += 2) release(clevis[i], 0, 0.46, [0.6, 0.13, -0.22]);
  for (let i = 0; i < 4; i++) release(pinions[i], 0.015, 0.38);
  const slots = radial(cage, 12, 1.635, 0.258);
  const shoulders = radial(hub, 4, 1.622, 0, PI / 6);
  const saddle = d().box(0, 0, -0.209, 0.123, 0.119, 0.447, 1, 0.013, 2).box(0, 0.06, -0.206, 0.071, 0.019, 0.376, 8, 4e-3, 11).box(0, 0.071, -0.206, 0.021, 5e-3, 0.298, 4, 1e-3).box(0, 0, 0.02, 0.308, 0.122, 0.116, 1, 0.013, 2).box(0, 0, 0.081, 0.148, 0.075, 0.016, 0, 5e-3, 11);
  for (const s of [-1, 1]) saddle.at(s * 0.114, 0, 0.073, PI / 2).shaft(-0.01, 0.019, 0.035, 4, 4e-3, 16).shaft(0.019, 0.022, 0.019, 8, 2e-3, 6);
  press(saddle, shoulders);
  const feet = radial(slider, 4, -0.219, 0, PI / 4);
  press(d().box(0, 0, -0.17, 0.083, 0.075, 0.442, 1, 9e-3, 2).box(0, 0, 0.024, 0.229, 0.096, 0.067, 0, 7e-3, 4).at(0, 0, 0.059, PI / 2).shaft(0, 8e-3, 0.031, 2, 3e-3, 12).shaft(8e-3, 0.012, 0.017, 8, 2e-3, 6), feet);
  const ribs = slots.map((p, i) => group(release(group(p), -1.409, 0.784)));
  const tracks = [];
  for (let j = 0; j < 4; j++) {
    const r = 0.084 - j * 9e-3;
    const segments = ribs.map((bone) => group(bone, 0, -j * 0.661, 0));
    tracks.push(segments);
    const rail = d().box(0, -0.391, -0.029, r, 0.843, r, 1, 9e-3).box(0, -0.381, -0.029 - r * 0.5, 0.026, 0.722, 0.022, 4).box(0, -0.386, -0.039 - r * 0.5, 0.011, 0.69, 7e-3, 6, 2e-3).box(0, -0.724, -0.029, r + 0.034, 0.151, r + 0.025, 1, 0.011, 2);
    for (let y of [0, -0.724]) {
      rail.at(0, y, -0.029, 0, 0, -PI / 2).shaft(-0.041, 0.041, 0.043, 1, 4e-3, 20).shaft(-0.047, 0.047, 0.031, 5, 4e-3, 16).shaft(-0.052, 0.052, 0.017, 8, 3e-3, 6);
    }
    press(rail, segments);
  }
  const pistons = slots.map((p, i) => release(group(p), 0.336, 0.431)), rods = pistons.map((p) => group(p)), tubes = pistons.map((p) => group(p));
  press(d().shaft(-0.416, 0, 0.025, 1, 3e-3, 12).band(-0.046, 0.031, 0.07, 4, 4e-3, 12), tubes);
  press(d().shaft(0, 0.614, 0.032, 2, 4e-3, 10).band(0.589, 0.032, 0.05, 4, 4e-3, 12).band(0.477, 0.029, 0.09, 0, 5e-3, 10).band(0.415, 0.026, 0.031, 5, 3e-3, 10), pistons);
  press(d().shaft(-0.722, 0, 0.022, 3, 3e-3, 8).band(-0.06, 0.021, 0.079, 4, 4e-3, 10), rods);
  let plates = [], wings = [];
  for (let k = 0; k < 4; k++) {
    const A = [0.015, 0.579, 1.211, 1.973][k], B = [0.776, 1.461, 2.224, 2.9][k], L = B - A;
    let nodes = ribs.map((r, i) => {
      let node = release(group(r, 0, -A, 0.077 - k * 0.012), -L * 0.51, 0.503);
      plates.push({ node, k, i, A });
      return node;
    });
    const center = d().plate([[-0.042, 0.053], [0.042, 0.053], [0.075, -0.15], [0.074, -L + 0.198], [0, -L - 0.061], [-0.074, -L + 0.198], [-0.075, -0.15]], 0, 0.048, 1, 9e-3, 3).plate([[0, 0.012], [0.054, -0.209], [0.038, -L + 0.21], [0, -L + 0.036], [-0.038, -L + 0.21], [-0.054, -0.209]], 0.028, 0.019, 0, 4e-3, 11).plate([[0, -0.058], [0.019, -0.218], [0.012, -L + 0.231], [0, -L + 0.092], [-0.012, -L + 0.231], [-0.019, -0.218]], 0.04, 9e-3, k % 2 ? 6 : 7, 1e-3).plate([[0, -L + 0.238], [0.048, -L + 0.153], [0, -L - 0.063], [-0.048, -L + 0.153]], 0.031, 0.027, 4, 5e-3, 5).plate([[0, -L + 0.192], [0.024, -L + 0.139], [0, -L + 0.024], [-0.024, -L + 0.139]], 0.046, 0.01, 6, 2e-3);
    for (let s of [-1, 1]) center.trace([[s * 0.052, -0.14], [s * 0.059, -0.23], [s * 0.053, -L + 0.199], [s * 0.015, -L + 0.086]], 0.027, 7e-3, 5);
    center.at(0, -0.096, 0.047, PI / 2).shaft(-0.017, 0.015, 0.033, 5, 4e-3, 8).shaft(0.014, 0.019, 0.017, 8, 1e-3, 6);
    press(center, nodes);
    let count = [2, 3, 4, 5][k];
    for (let j = 0; j < count; j++) {
      const spread = ((A + B) * 0.5 * 0.966 + 0.26) * 0.271 - 0.033;
      let pitch = spread / count, dr = L * 0.26 / count;
      const left = 0.045 + j * (pitch - dr * 0.5), right = 0.045 + j * (pitch + dr * 0.5);
      let wingNodes = [];
      for (const [i, parent] of nodes.entries()) for (const s of [-1, 1]) {
        let wing = group(parent);
        wings.push({ wing, i, k, s, j, left, right, pitch, dr, count, L });
        wingNodes.push(wing);
      }
      for (let s of [-1, 1]) {
        let wa = pitch - dr * 0.5 + 0.024, wb = pitch + dr * 0.5 + 0.024;
        let P = (x, y) => [s * (x + (right - left) * (-y / L)), y];
        let plate = d().plate([P(-0.012, 0.021), P(wa - 8e-3, 0.021), P(wb, -L + 0.092), P(wb * 0.53, -L + 0.061), P(-0.01, -L + 0.083)], 0, 0.024, k % 2 === 0 ? 0 : 1, 4e-3, 1);
        let C = (x, u) => P(x * mix(wa, wb, u), -u * L);
        plate.plate([C(0.18, 0.09), C(0.83, 0.155), C(0.83, 0.7), C(0.53, 0.87), C(0.19, 0.732)], 0.011, 5e-3, 0, 1e-3, 1);
        plate.trace([C(0.04, 0.03), C(0.069, 0.72), C(0.53, 0.932), C(0.922, 0.76)], 0.016, 5e-3, j === count - 1 ? 11 : 1).trace([C(0.28, 0.16), C(0.28, 0.58), C(0.52, 0.688), C(0.73, 0.596), C(0.73, 0.482), C(0.51, 0.415), C(0.51, 0.54)], 0.015, 45e-4, j % 2 ? 1 : 4).trace([C(0.21, 0.781), C(0.52, 0.887), C(0.83, 0.783)], 0.017, 9e-3, j === count - 1 ? 6 : 4);
        if (k === 3) plate.trace([C(-0.01, 0.861), C(0.5, 0.877), C(1, 0.856)], 0.02, 0.019, 11).trace([C(-0.01, 0.822), C(0.5, 0.839), C(1, 0.82)], 0.02, 0.01, j === count - 1 ? 7 : 5);
        if (k === 2) plate.trace([C(0.01, 0.846), C(0.53, 0.828), C(0.99, 0.855)], 0.02, 0.013, 6);
        for (let n = 0; n < 3; n++) {
          const h = 0.24 + n * 0.063;
          plate.trace([C(0.46, h), C(0.765, h + 0.045)], 0.015, 7e-3, n === 1 && j % 2 ? 6 : 1);
        }
        press(plate, wingNodes.filter((node, h) => s < 0 ? h % 2 === 0 : h % 2 === 1));
      }
    }
  }
  const nose = release(group(upper), 1.12, 0.61), barrels = [];
  for (let j = 0; j < 3; j++) {
    let stage = group(nose), r = 0.258 - j * 0.049;
    barrels.push(stage);
    const b = d().turn([[-0.656, r - 0.038], [-0.656, r - 8e-3, 1], [-0.643, r, 3], [-0.112, r, 1], [-0.087, r + 0.016, 2], [-0.04, r + 0.016, 0], [-0.024, r + 9e-3, 5], [0, r + 9e-3, 1], [0.012, r - 0.016, 3], [0.012, r - 0.029, 4], [-3e-3, r - 0.038, 2], [-0.656, r - 0.038, 8]], 48).band(-0.048, r + 0.02, 0.012, j === 2 ? 10 : 6, 2e-3).band(-0.168, r + 7e-3, 0.041, 11, 5e-3).band(-0.24, r + 6e-3, 0.055, 0);
    for (let i = 0; i < 12; i++) {
      let a = TAU * i / 12;
      b.at(r * sin(a), 0, r * cos(a), 0, a).box(0, -0.4, 4e-3, 0.035, 0.242, 0.016, 2, 4e-3).box(0, -0.38, 0.013, 0.014, 0.185, 4e-3, i % 2 ? 7 : 6, 1e-3);
    }
    press(b, stage);
  }
  let tip = group(nose);
  const lance = d().shaft(-1.36, -0.716, 0.098, 0, 7e-3, 16).band(-0.751, 0.107, 0.052, 5, 4e-3, 12).plate([[-0.045, -0.928], [-0.117, -0.602], [-0.116, -0.262], [-0.052, 0.273], [0, 0.568], [0.052, 0.273], [0.116, -0.262], [0.117, -0.602], [0.045, -0.928]], 0, 0.084, 2, 0.026, 3);
  for (let s of [-1, 1]) {
    lance.plate([[0, -0.835], [-0.071, -0.524], [0, 0.408], [0.071, -0.524]], s * 0.046, 0.013, 0, 2e-3, 11).plate([[0, -0.708], [-0.031, -0.481], [0, 0.323], [0.031, -0.481]], s * 0.053, 8e-3, 7, 2e-3, 5).trace([[0, -0.507], [0, 0.319]], s * 0.058, 5e-3, 3);
  }
  press(lance, tip);
  const blades = radial(tip, 2, -0.29, 0, PI / 2);
  const blade = d().plate([[-0.012, -0.378], [0.095, -0.297], [0.149, -0.114], [0.119, 0.164], [0, 0.738], [-0.116, 0.102], [-0.098, -0.15]], 5e-3, 0.061, 2, 0.019, 3).plate([[-0.067, -0.126], [0, -0.291], [0.084, -0.085], [0.066, 0.126], [0, 0.504], [-0.053, 0.049]], 0.042, 0.025, 0, 4e-3, 11).plate([[0, -0.231], [0.036, -0.066], [0, 0.386], [-0.022, -0.031]], 0.057, 9e-3, 7, 2e-3);
  for (let s of [-1, 1]) blade.trace([[s * 0.061, -0.17], [s * 0.073, -0.043], [s * 0.038, 0.229], [0, 0.53]], -0.026, 0.012, 7);
  press(blade, blades);
  const chamber = group(nose);
  press(d().shaft(-0.285, -0.09, 0.118, 8, 5e-3, 32).shaft(-0.1, -0.085, 0.096, 10, 2e-3, 40).band(-0.05, 0.119, 0.023, 10, 2e-3), chamber);
  const jaws = radial(nose, 6, 0, 0);
  press(d().plate([[-0.046, -0.938], [0.046, -0.938], [0.112, -0.304], [0.094, 0.028], [0.042, 0.211], [-0.064, 0.182], [-0.112, -0.299]], 0, 0.087, 1, 9e-3, 3).plate([[-0.072, -0.244], [0, -0.731], [0.078, -0.228], [0.049, 8e-3], [-0.049, 0.068]], 0.046, 0.022, 0, 7e-3, 5).trace([[0, -0.67], [0, -0.217], [0.044, -0.132], [0.044, -0.027]], 0.061, 0.018, 10).box(0, 0.116, 0.046, 0.112, 0.028, 0.018, 5), jaws);
  const breech = release(group(upper), 0, 0.61), stock = release(group(lower), -2.32, 0.61), wingsRear = radial(stock, 8, -1.715, 0.148);
  const fins = radial(stock, 6, -2.58, 0.164);
  const vanes = d().plate([[-0.037, 0.062], [0.058, 0.062], [0.061, -0.437], [0.031, -0.624], [-0.029, -0.57]], 0, 0.056, 1, 9e-3, 2).plate([[0, -0.016], [0.04, -0.331], [0, -0.53], [-0.031, -0.35]], 0.034, 0.018, 0, 4e-3, 5).box(0, -0.276, 0.047, 0.016, 0.284, 0.012, 10, 2e-3);
  press(vanes, fins);
  const fin = d().plate([[-0.058, 0], [0.058, 0], [0.047, -0.74], [0, -0.95], [-0.048, -0.745]], 0, 0.063, 1, 9e-3, 2).plate([[0, -0.044], [0.039, -0.588], [0, -0.82], [-0.039, -0.602]], 0.034, 0.012, 0, 3e-3, 11).trace([[0, -0.155], [0, -0.753]], 0.041, 0.017, 10);
  for (let i = 0; i < 5; i++) fin.box(0, -0.43 - i * 0.074, 0.049, 0.08, 0.019, 0.015, 4, 3e-3);
  press(fin, wingsRear);
  const guard = radial(breech, 2, -0.06, 0, PI / 2);
  const casing = d().plate([[-0.15, -1.026], [0.186, -1.026], [0.236, -0.596], [0.253, 0.485], [0.142, 1.051], [-0.138, 1.051], [-0.271, 0.697], [-0.238, -0.773]], 0, 0.129, 1, 0.016, 2).plate([[-0.122, -0.933], [0.137, -0.918], [0.197, 0.46], [0.112, 0.944], [-0.112, 0.974], [-0.193, 0.501]], 0.067, 0.037, 0, 0.01, 11);
  for (let i = 0; i < 9; i++) casing.trace([[-0.146, -0.77 + i * 0.153], [0.107, -0.688 + i * 0.153]], 0.09, 0.041, i % 3 === 0 ? 10 : 2, 0.016);
  casing.box(0, 0.689, 0.086, 0.129, 0.231, 0.03, 4, 8e-3).box(0, 0.689, 0.106, 0.056, 0.166, 0.015, 10);
  for (let s of [-1, 1]) {
    casing.trace([[s * 0.12, -0.87], [s * 0.173, -0.49], [s * 0.198, 0.446], [s * 0.102, 0.92]], 0.089, 0.014, 5);
    casing.trace([[0, 0.852], [s * 0.082, 0.736], [s * 0.082, 0.57], [0, 0.472]], 0.097, 0.014, 11);
    for (let j = 0; j < 6; j++) casing.box(s * 0.206, -0.616 + j * 0.217, 0.062, 0.034, 0.098, 0.043, 2, 6e-3);
  }
  press(casing, guard);
  const mag = group(breech), grip = group(stock);
  const pivots = [group(breech), group(stock)];
  const bearing = d().box(-0.138, 0, 0, 0.346, 0.092, 0.118, 1, 9e-3, 2).at(0, 0, 0, PI / 2).shaft(-0.147, 0.147, 0.096, 1, 8e-3, 24).shaft(-0.154, 0.154, 0.074, 4, 7e-3, 20).shaft(-0.159, 0.159, 0.047, 2, 6e-3, 12).shaft(-0.164, 0.164, 0.021, 8, 3e-3, 6);
  press(bearing, pivots);
  const magazine = d().plate([[-0.115, 0.087], [0.108, 0.087], [0.115, -0.91], [0.066, -1.191], [-0.125, -1.124]], 0, 0.455, 1, 0.021, 3);
  for (let s of [-1, 1]) {
    magazine.box(0, -0.611, s * 0.231, 0.201, 0.828, 0.056, 0, 0.013, 5);
    for (let i = 0; i < 6; i++) magazine.box(0, -0.29 - i * 0.105, s * 0.261, 0.125, 0.049, 0.017, 10, 4e-3);
  }
  magazine.box(0, -1.044, 0, 0.284, 0.102, 0.512, 0, 0.012, 2).box(0, -1.106, 0, 0.268, 0.027, 0.478, 5, 5e-3);
  for (let s of [-1, 1]) {
    magazine.box(0, -0.585, s * 0.275, 0.038, 0.83, 0.018, 4, 4e-3);
    magazine.box(s * 0.113, -0.577, 0, 0.032, 0.89, 0.15, 0, 4e-3).box(s * 0.128, -0.577, 0, 8e-3, 0.702, 0.042, 10, 2e-3);
  }
  press(magazine, mag);
  press(d().plate([[-0.081, 0.09], [0.119, 0.09], [0.126, -0.66], [0.081, -0.936], [-0.107, -0.914]], 0, 0.238, 0, 0.015, 4).box(0, -0.795, 0, 0.216, 0.068, 0.259, 5, 6e-3), grip);
  const transform = arsenal({ group, press, root, hilt, body, core, hub: nose });
  layout();
  const stream = [];
  for (const part of flights) {
    const { g, event, q } = part;
    if (g !== ratchet && g !== slide.parent && g !== hub) continue;
    const radius = g === ratchet ? 0.313 : g === hub ? 0.358 : 0.181;
    for (let j = 0; j < 21; j++) {
      const theta = (j / 20 - 0.5) * 2.9 + PI;
      const tooth = V(radius * sin(theta), 0.03 * (rand() - 0.5), radius * cos(theta)).applyQuaternion(q);
      const begin = event.time + 0.246 + rand() * 0.682;
      const thick = 135e-5 + 34e-4 * rand();
      for (let i = 0; i < 7; i++) stream.push({
        birth: begin + i * (0.014 + 9e-3 * rand()),
        tooth,
        part,
        thickness: thick * (i === 0 ? 1.63 : 0.66 + rand() * 0.32),
        velocity: 0.29 + rand() * 0.15
      });
    }
  }
  const beads = new InstancedMesh(new SphereGeometry(1, 6, 4), new MeshBasicMaterial({ color: 8822706, transparent: true, opacity: 0.52, blending: AdditiveBlending, depthWrite: false }), stream.length);
  beads.frustumCulled = false;
  scene.add(beads);
  function shedding(t) {
    let n = 0;
    if (t >= 4.47 && t < 8.96) {
      for (const bead of stream) {
        const { birth, tooth, part, thickness, velocity } = bead;
        const dt = t - birth;
        if (dt < 0 || dt > 0.52) continue;
        const point = riseAt(part, birth, tmp2);
        const y0 = point.y + tooth.y;
        const y = y0 - dt * (velocity + 4.9 * dt);
        if (y < 5e-3) continue;
        const r = thickness;
        world.makeScale(r, r * (1.24 + dt * 14), r).setPosition(point.x + tooth.x * (1 + dt * 0.166), y, point.z + tooth.z);
        beads.setMatrixAt(n++, world);
      }
    }
    beads.visible = !!n;
    beads.count = n;
    beads.instanceMatrix.needsUpdate = true;
  }
  const muzzle = V(), tail = V(), lock = V();
  function pose(t) {
    const f = (a, b) => ease(t, a, b), move = (a, b) => motor(t, a, b);
    const awake = f(5.97, 8.65), lift = f(15.04, 16.35);
    const index = f(60.56, 62.363), lakeZ = LAKE_Z * index;
    const u = sat((t - DOWN) / (CONTACT - DOWN)), travel = 2.513;
    const crane = 30.41 * lift - (34 - POINT_Y - travel) * u * u * (2 - u) * (2 - u);
    const altitude = crane - travel * u * u * (1.83 - 0.83 * u);
    const state = phase(t);
    const [open, staff, sickle, great, knight, kat, nin, tonfa, dual, claw, spear, gun] = state;
    const charge = (0.24 * f(56.6, 57.43) + 0.76 * f(57.65, 59.51)) * (1 - f(59.55, 59.749));
    const slash = f(53.31, 53.69) - f(53.69, 54.52);
    const recoil = move(59.76, 59.881) - f(59.936, 60.546);
    const freeze = t - 0.988 * Math.max(0, Math.min(0.75, t - 13.06));
    const drift = (0.033 * sin(freeze * 1.64) + 0.023 * sin(freeze * 2.75)) * (1 - index);
    root.position.set(-0.034 * (1 - awake) + 0.52 * slash - 0.648 * recoil, 2.002 + 1.588 * awake + altitude + drift - 0.09 * gun - 0.514 * recoil - 0.136 * (f(14.61, 15.04) - f(15.04, 15.33)), lakeZ);
    root.rotation.order = "ZXY";
    const bank = f(15.42, 17.61);
    root.rotation.z = -0.412 * bank - 0.558 * open - 0.301 * staff - 0.116 * sickle - 0.247 * great - 0.917 * knight - 0.794 * (kat + nin + tonfa + dual + claw) - 0.77 * spear - 1.048 * gun + 0.598 * f(57.42, 59.378) - 0.359 * slash + 0.038 * recoil;
    if (t >= 60.56) root.rotation.z = mix(-0.862, -PI, index);
    root.rotation.x = 0.041 * sin(freeze * 1.23) * awake * (1 - index) * (1 - gun) + 0.256 * open + 0.03 * staff + 0.156 * f(15.08, 15.84) * (1 - bank);
    root.rotation.y = 0.21 * sin((freeze - 6.1) * 1.03) * (f(6.26, 8.67) - f(8.67, 11.62)) + 0.11 * sin(freeze * 0.86) * lift * (1 - index);
    transform(t, state);
    let latch = 0;
    for (let mark of [...marks, 62.45]) latch += move(mark - 1.95, mark - 1.684) - move(mark - 0.252, mark - 0.026);
    cage.rotation.y = 0.58 * f(8.32, 10.93) + 1.23 * f(15.04, 16.55) + 1.75 * f(17.68, 19.69) + TAU * f(20.33, 22.48) + 1.14 * f(28.11, 29.71) + TAU * f(51.9, 53.91) + (TAU * 3 - PI * 5 / 12 - (0.58 + 1.23 + 1.75 + TAU * 2 + 1.14)) * f(54.941, 55.296);
    const clear = move(55.208, 55.679) - move(62.028, 62.425);
    const gapRadius = 0.437 * clear;
    for (let j = 0; j < 4; j++) {
      const a = TAU * j / 4 + PI / 6;
      const r = 0.198 + gapRadius;
      shoulders[j].position.set(r * sin(a), 1.622, r * cos(a));
      const s = TAU * j / 4 + PI / 4;
      feet[j].position.set((0.157 + gapRadius) * sin(s), -0.219, (0.157 + gapRadius) * cos(s));
    }
    const gap = 0.292 * (1 - f(7.16, 12.93)) + 0.131 * (1 - move(12.947, 13.398)) + 0.026 * (1 - f(13.32, 13.544));
    key.position.z = 0.351 + gap + 0.091 * latch;
    const suspended = f(10.38, 13.27) - Math.pow(sat((t - 13.594) / 0.226), 2.31);
    const braced = f(11.048, 12.89) - move(13.776, 13.849);
    jewel.position.set(-0.084 * suspended, 0.041 * suspended, 0.1176 + 0.337 * suspended);
    jewel.rotation.set(-0.114 * suspended, 0.631 * suspended, -0.157 * suspended);
    paws[0].position.x = -0.047 - 0.019 * braced;
    paws[1].position.x = -paws[0].position.x;
    const releaseLatch = move(17.59, 17.916) - move(22.162, 22.679);
    sleeveRing.rotation.y = 0.58 - 0.42 * (1 - f(11.69, 12.46)) + 0.161 * latch;
    sleeveRing.position.y = -1.156 - 0.055 * releaseLatch;
    for (const tab of catches) tab.rotation.x = 0.15 + 0.438 * releaseLatch + 0.18 * latch + 0.253 * (1 - move(13.753, 13.947));
    key.position.y = -1.466 + 0.01 * (1 - awake) * sin(t * 1.76) - 0.061 * latch;
    key.rotation.set(0.175 * (1 - awake) + 0.09 * latch, -0.394 * (1 - awake) * cos(t * 0.609), -0.374 * (1 - awake) + 0.021 * sin(t * 2.5) * (1 - awake));
    for (let g of pinions) g.rotation.y = latch * 1.37 + 3.14 * f(11.62, 13.09) + 0.34 * open + 1.84 * move(13.81, 13.986);
    wheel.rotation.y = 6 * open + 2.5 * gun + 3.91 * f(10.91, 13.09) + 1.415 * latch;
    for (let i = 0; i < 6; i++) gears[i].rotation.y = TAU * i / 6 - 2.4 * wheel.rotation.y + 0.21;
    const sleeve = move(31.53, 32.49) - move(35.18, 35.919);
    const rails = move(31.382, 32.203) - move(35.484, 36.388);
    upper.position.y = 0.54 - 1.387 * sleeve;
    for (let j = 1; j < 4; j++) for (const track of tracks[j]) track.position.y = -j * (0.661 - 0.505 * rails - 0.076 * (nin + kat + tonfa + dual + claw));
    const up = move(18.482, 19.106) - move(21.314, 21.931);
    const runner = -0.219 + 0.948 * up + 0.015 * latch;
    const park = move(54.842, 55.347) - move(62.13, 62.45);
    slide.position.y = runner + 1.549 * park;
    ratchet.rotation.y = 0.42 * latch + 1.57 * up + 3.1 * move(11.11, 12.83);
    const arm = [];
    for (let i = 0; i < 12; i++) {
      const q = i % 6 * 0.038;
      const p = move(17.941 + q, 19.027 + q) - move(21.434 + q, 22.42 + q);
      arm[i] = p;
      const guide2 = TAU * Math.floor(i / 3) / 4 + PI / 6, az = TAU * i / 12;
      slots[i].position.set(0.258 * sin(az) + gapRadius * sin(guide2), 1.635, 0.258 * cos(az) + gapRadius * cos(guide2));
      let alpha = 0.011 + 1.222 * p - 7e-3 * spear + (0.016 + 0.036 * (i % 2)) * gun + 0.042 * latch;
      alpha += 0.033 * claw + 0.021 * tonfa;
      ribs[i].rotation.x = -alpha;
      const anchorY = 1.635 - 1.12 * cos(alpha) - 0.029 * sin(alpha), anchorR = 0.258 + 1.12 * sin(alpha) - 0.029 * cos(alpha);
      const len = Math.hypot(anchorY - runner, anchorR - 0.175);
      let piston = pistons[i];
      piston.position.set(0, runner - 1.635, 0.175 - 0.258);
      piston.rotation.x = Math.atan2(anchorR - 0.175, anchorY - runner);
      tubes[i].position.y = 0.593 + 0.5 * (len - 0.637);
      rods[i].position.y = len;
    }
    for (let { node, k, i, A } of plates) {
      const lag = k * 0.085 + i % 3 * 0.052;
      const slide2 = move(18.285 + lag, 19.062 + lag) - move(21.397 - lag * 0.5, 22.122 - lag * 0.5);
      node.position.y = -A + (0.068 * k + 0.025) * (1 - slide2) + 0.084 * k * gun + 0.116 * k * (sickle + staff) + 0.076 * k * (kat + nin + tonfa + dual + claw) + 6e-3 * k * (1 - slide2) + (0.779 * A - 0.068 * k) * rails;
      node.position.z = 0.055 - k * 7e-3 + 0.019 * (3 - k) * (1 - slide2) + 0.034 * gun + 0.029 * k * rails;
    }
    for (let { wing, i, k, s, j, left, right, pitch, dr, count, L } of wings) {
      const phase2 = 0.079 * k + 0.047 * j + 0.015 * (i % 4);
      let ext = move(18.535 + phase2, 19.053 + phase2) - move(21.365 - phase2 * 0.426, 21.956 - phase2 * 0.51);
      let stack = 1 - ext;
      wing.position.set(s * mix(-pitch * 0.455, left, ext), -0.033 * j * stack, -0.026 - 0.018 * j * stack - 3e-3 * j);
      wing.rotation.z = -s * Math.atan2(right - left, L) * stack;
    }
    let last, stroke = 0;
    for (let j = 0; j < 3; j++) {
      let ex = move(51.999 + 0.302 * j, 52.648 + 0.302 * j) - move(61.706 - j * 0.306, 62.27 - j * 0.306);
      const chambering = move(55.313 + 0.27 * j, 55.737 + 0.27 * j) - move(55.92 + 0.27 * j, 56.263 + 0.27 * j);
      stroke += 0.492 * ex - 0.241 * chambering - 0.114 * recoil;
      last = 1.918 + j * 0.051 + stroke;
      barrels[j].position.y = last;
      barrels[j].rotation.y = (j % 2 ? 1 : -1) * (ex * 1.54 + gun * 2.83);
    }
    const edge = move(52.754, 53.392) - move(55.247, 55.733);
    tip.position.y = last - 0.042 + 0.923 * edge - 0.77 * gun - 0.532 * (kat + nin + tonfa + dual + claw + staff + sickle + great);
    tip.rotation.y = -0.135 * edge;
    for (let i = 0; i < 2; i++) {
      let s = i ? -1 : 1, blade2 = blades[i];
      const spread = move(53.05, 53.462) - move(55.094, 55.349);
      blade2.position.x = s * (0.018 + 0.169 * spread);
      blade2.position.y = -0.268 - 0.488 * edge;
      blade2.rotation.x = -0.011;
      blade2.rotation.z = s * (0.041 + 0.207 * spread);
      blade2.rotation.y = s * PI * 0.5 * (1 - 0.843 * spread);
      const fore = move(55.55, 56.192) - move(61.446, 62.077);
      guard[i].rotation.y = i * PI;
      guard[i].position.z = s * (0.108 + 0.553 * fore);
      guard[i].position.y = -0.045 + 0.391 * open + 0.475 * (kat + nin + tonfa + dual + claw) + 1.124 * sleeve;
      guard[i].rotation.x = s * 0.043 * fore;
    }
    chamber.position.y = last;
    const port = move(56.041, 56.767) - move(60.78, 61.37);
    for (let i = 0; i < 6; i++) {
      let a = i * TAU / 6 + TAU * (1.1 * charge + 3 * f(58.41, 59.754)) + gun * 2.73;
      jaws[i].position.set((0.152 + 0.124 * port) * sin(a), last - 0.561 + 0.53 * port, (0.152 + 0.124 * port) * cos(a));
      jaws[i].rotation.y = a;
      jaws[i].rotation.x = -0.128 * port;
    }
    const vanesOpen = move(56.26, 56.89) - move(60.694, 61.02);
    for (let p of wingsRear) p.rotation.x = -0.027 - 0.446 * vanesOpen;
    for (let p of fins) {
      p.rotation.x = -PI + 0.024 + (PI - 0.82) * vanesOpen;
      p.position.y = -2.58 + 0.48 * vanesOpen;
    }
    const feed = move(55.868, 56.586) - move(61.189, 61.677), handle = move(55.624, 56.149) - move(61.407, 61.91);
    mag.position.set(0.035 + 0.379 * feed, 0.649 + 0.412 * open, 0);
    mag.rotation.z = 1.272 * feed;
    grip.position.set(0.074 + 0.271 * handle, -0.913, 0);
    grip.rotation.z = 1.137 * handle;
    pivots[0].position.set(0.13 + 0.285 * feed, 0.649 + 0.412 * open, 0);
    pivots[1].position.set(0.128 + 0.217 * handle, -0.913, 0);
    root.updateMatrixWorld(true);
    launchPieces(t);
    shedding(t);
    muzzle.set(0, mix(tip.position.y + 0.568, last, gun), 0).applyMatrix4(upper.matrixWorld);
    tail.set(0, -2.541, 0).applyMatrix4(lower.matrixWorld);
    keyFace.getWorldPosition(lock);
    lock.lerp(jewel.getWorldPosition(tmp2), 0.41 * (f(12.4, 13.12) - f(13.823, 13.932)));
    sync();
    return { open, gun, spear, charge, awake, slash, staff, lift, crane, lakeZ, state, recoil };
  }
  return { pose, root, cage, muzzle, tail, lock, drops, conductors: transform.conductors };
}
