import { Die, TAU, V, sat } from './metal.js';
import { CubicBezierCurve3, Euler, Matrix4, Quaternion } from 'three';

const { cos, sin, PI } = Math;
export const marks = [19.55, 22.95, 26.35, 29.75, 33.15, 36.55, 39.95, 43.35, 46.75, 50.15, 53.55, 56.95];
export const names = ["盾", "法杖", "战镰", "大剑", "骑士剑", "太刀", "忍刀", "东方棍", "双剑", "爪", "战矛", "步枪"];
export function motor(t, a, b) {
  const u = sat((t - a) / (b - a)), d = 0.18, k = 1 / (1 - d);
  return u < d ? k * u * u / (2 * d) : u > 1 - d ? 1 - k * (1 - u) * (1 - u) / (2 * d) : k * (u - d / 2);
}
const releases = [1.95, 1.87, 1.98, 1.82, 1.91, 1.75, 1.82, 1.73, 1.85, 1.79, 2.02, 1.89, 1.9];
export function phase(t) {
  const a = [];
  let prev = 0;
  for (let i = 0; i <= 12; i++) {
    const m = marks[i] ?? 62.45;
    let v = i === 7 ? motor(t, 41.74, 43.19) : i === 8 ? motor(t, 44.89, 46.04) : i === 9 ? motor(t, 48.46, 49.74) : motor(t, m - releases[i] + (i === 5 || i === 6 || i === 10 ? 0.28 : 0.157), m - (i === 5 || i === 6 || i === 10 ? 0.32 : 0.18));
    if (i > 0) a.push(prev - v);
    prev = v;
  }
  return a;
}
function cam(t, i, k = 0) {
  const begin = marks[i], end = marks[i + 1] ?? 62.45;
  if (i === 2) return motor(t, 25.323 + 0.573 * k, 25.781 + 0.492 * k) - motor(t, 27.927 - 0.408 * k, 28.335 - 0.277 * k);
  if (i === 6) return motor(t, 38.91 + k * 0.35, 39.54 + k * 0.34) - motor(t, 41.35 - 0.17 * k, 41.97 - 0.22 * k);
  if (i === 7) return motor(t, 42.39 + 0.105 * k, 43.1 + 0.14 * k) - motor(t, 44.42 - 0.043 * k, 44.98 - 0.11 * k);
  if (i === 8) return motor(t, 45.76 + k * 0.32, 46.41 + k * 0.273) - motor(t, 48.23 - 0.16 * k, 48.84 - 0.19 * k);
  if (i === 9) return motor(t, 49.12 + k * 0.25, 49.87 + k * 0.21) - motor(t, 51.82 - k * 0.12, 52.37 - k * 0.18);
  return motor(t, begin - 1.288 + k * 0.381, begin - 0.446 + k * 0.343) - motor(t, end - 1.68 - k * 0.134, end - 1.014 - k * 0.18);
}
function sector(w, r, inner, m) {
  let path = [];
  for (let i = 0; i <= 6; i++) {
    let a = (i / 6 - 0.5) * w;
    path.push([sin(a) * r, cos(a) * r]);
  }
  for (let i = 6; i >= 0; i--) {
    let a = (i / 6 - 0.5) * w;
    path.push([sin(a) * inner, cos(a) * inner]);
  }
  return new Die().plate(path, 0, 0.063, m, 9e-3, 2);
}
export function arsenal({ group, press, root, hilt, body, core, hub }) {
  const splines = [];
  for (let side = 0; side < 2; side++) {
    const mount = group(side ? hub : core, 0, -0.54, 0);
    if (side) mount.rotation.z = -PI;
    for (let branch = -1; branch <= 1; branch++) {
      let joints = [];
      for (let i = 0; i < 7; i++) joints.push(group(mount));
      splines.push({ side, branch, joints, mount });
    }
  }
  const cradle = group(hub), axle = group(cradle), fork = group(axle), pinion = group(axle);
  const ways = [group(cradle), group(cradle), group(cradle)];
  const race = new Die();
  for (const s of [-1, 1]) {
    race.at(0, 0, 0).plate([[-0.114, -0.103], [0.071, -0.103], [0.136, -0.059], [0.136, 0.064], [0.088, 0.103], [-0.114, 0.103]], s * 0.092, 0.054, 1, 0.01, 3).plate([[-0.101, -0.072], [0.058, -0.072], [0.109, 0], [0.058, 0.072], [-0.101, 0.072]], s * 0.123, 0.015, 8, 5e-3, 4).trace([[-0.091, -0.044], [0.047, -0.044], [0.087, 0], [0.047, 0.044], [-0.091, 0.044]], s * 0.133, 0.011, 5).trace([[-0.084, 0], [0.041, 0]], s * 0.135, 0.025, 6);
  }
  race.at(0, 0, 0).box(0, 0.082, 0, 0.247, 0.038, 0.176, 4).box(0, -0.082, 0, 0.247, 0.038, 0.176, 4);
  press(race, ways);
  const carriage = new Die();
  for (const s of [-1, 1]) {
    carriage.at(0, 0, 0).plate([[-0.139, -0.106], [-0.134, 0.115], [-0.038, 0.187], [0.106, 0.141], [0.119, -0.106], [0.072, -0.385], [-0.057, -0.439]], s * 0.116, 0.032, 0, 8e-3, 3).plate([[-0.077, -0.071], [0.063, -0.068], [0.065, -0.131], [0.033, -0.37], [-0.047, -0.323]], s * 0.136, 0.016, 4, 4e-3, 5).trace([[0.04, -0.138], [0.012, -0.31], [-0.024, -0.335]], s * 0.147, 0.016, 6).at(0, 0, 0, PI / 2);
  }
  carriage.shaft(-0.154, 0.154, 0.135, 1, 0.014, 24);
  press(carriage, fork);
  const clutch = new Die().at(0, 0, 0, PI / 2).shaft(-0.203, 0.203, 0.058, 5, 7e-3, 10);
  for (const s of [-1, 1]) {
    clutch.gear(0.162 * s, 0.139, 0.025, 18, 4, 0.012).band(0.179 * s, 0.103, 0.023, 1, 5e-3, 24).band(0.193 * s, 0.083, 0.013, 5, 4e-3, 16).band(0.202 * s, 0.053, 0.012, 8, 3e-3, 8);
  }
  press(clutch, pinion);
  for (let i = 0; i < 7; i++) {
    let tip = i === 6, w = 0.113 - 38e-4 * i, L = 0.726;
    let blade = new Die().plate([[-w, -0.059], [w, -0.061], [w, L * (tip ? 0.34 : 1)], [tip ? -0.011 : 0, L + 0.048], [-w, L * (tip ? 0.52 : 1)]], 0, 0.055, 2, 0.017, 3);
    for (let side of [-1, 1]) {
      let z = side * 0.029;
      blade.plate([[-w * 0.63, -0.011], [w * 0.45, 0.043], [w * 0.39, tip ? 0.205 : 0.63], [-w * 0.41, tip ? 0.403 : 0.723]], z, 7e-3, 9, 2e-3, 3).trace([[-0.027, 0.01], [-0.028, tip ? 0.338 : 0.68]], z + side * 6e-3, 0.013, tip ? 11 : 8).trace([[4e-3, 0.061], [6e-3, tip ? 0.194 : 0.53], [-0.018, tip ? 0.263 : 0.64]], z + side * 6e-3, 0.013, 6).trace([[w * 0.751, -0.031], [w * 0.744, tip ? 0.203 : 0.727]], z + side * 3e-3, 0.017, 3);
    }
    for (const s of [-1, 1]) {
      let z = 0.031 * s;
      blade.plate([[w * 0.54, -0.027], [w * 0.97, -0.027], [w * 0.975, tip ? 0.196 : L], [tip ? -0.01 : w * 0.56, tip ? 0.735 : L], [w * 0.527, tip ? 0.179 : 0.4]], z, 9e-3, 12, 2e-3, 2).trace([[-w * 0.76, 0.04], [-w * 0.766, tip ? 0.263 : L]], z + s * 4e-3, 9e-3, 4);
    }
    blade.at(0, 0.026, 0, PI / 2).shaft(-0.049, 0.049, 0.043, 4, 5e-3, 12).shaft(-0.051, 0.051, 0.026, 5, 2e-3, 8).shaft(-0.053, 0.053, 0.014, 8, 1e-3, 6);
    for (const s of [-1, 1]) blade.at(0, 0, 0).trace([[-0.079, 0.102], [-0.015, 0.154], [0.056, 0.114]], s * 0.039, 0.018, 5).trace([[-0.079, 0.142], [-0.015, 0.194], [0.056, 0.154]], s * 0.039, 9e-3, 4);
    press(blade, splines.map((b) => b.joints[i]));
  }
  const quillons = [];
  for (let j = 0; j < 2; j++) for (let s of [-1, 1]) {
    let node = group(j ? hub : core);
    quillons.push({ node, j, s });
  }
  const quill = new Die().plate([[-0.096, -0.09], [0.096, -0.09], [0.111, 0.32], [0.067, 0.612], [0.133, 0.81], [0.046, 1.066], [-0.069, 0.835], [-0.096, 0.244]], 0, 0.134, 1, 0.017, 2).plate([[0, 0.105], [0.073, 0.424], [0.023, 0.609], [0.077, 0.806], [0.041, 0.966], [-0.042, 0.803], [-0.059, 0.421]], 0.075, 0.026, 4, 6e-3, 5).trace([[0, 0.127], [0.025, 0.438], [3e-3, 0.612], [0.045, 0.816]], 0.094, 0.012, 7);
  quill.at(0, 0.267, 0, PI / 2).gear(0, 0.114, 0.149, 14, 4, 9e-3).shaft(-0.091, 0.091, 0.088, 1, 7e-3, 12).shaft(-0.097, 0.097, 0.04, 5, 4e-3, 8);
  press(quill, quillons.map((q) => q.node));
  const brackets = [group(core), group(hub)];
  const hands = brackets.map((g) => [group(g), group(g), group(g)]);
  for (let k = 0; k < 3; k++) {
    const s = k - 1, x = s * 0.204;
    let palm = new Die().plate([[-0.142, -0.224], [0.142, -0.224], [0.142, 0.109], [0.078, 0.151], [-0.081, 0.151], [-0.142, 0.084]].map(([a, b]) => [a + x * 0.74, b]), 0, 0.175, 1, 0.013, 2);
    if (s) palm.box(0.084 * s, -0.048, 0, 0.179, 0.19, 0.205, 1, 8e-3, 4);
    palm.at(x, -0.026, 0).box(0, 0, 0, 0.195, 0.304, 0.231, 1, 0.012, 2).box(0, 0.101, 0, 0.223, 0.061, 0.255, 4, 9e-3, 5).at(x, -0.051, 0, PI / 2).shaft(-0.137, 0.143, 0.083, 4, 4e-3, 12).shaft(-0.148, 0.157, 0.061, 1, 5e-3, 10).shaft(0.156, 0.162, 0.034, 3, 2e-3, 6);
    if (!s) palm.at(0, -0.318, 0, PI / 2).gear(0, 0.133, 0.279, 16, 1, 0.014).shaft(-0.149, 0.149, 0.113, 4, 5e-3, 16).shaft(-0.159, 0.159, 0.072, 1, 3e-3, 8);
    press(palm, hands.map((h) => h[k]));
  }
  const mounts = [group(core), group(hub)], grips = mounts.map((n) => group(n));
  const sleeves = grips.map((n) => group(n)), dogs = mounts.map((n) => group(n));
  const baton = group(core);
  const sleeveDie = new Die().shaft(-1.143, 0.569, 0.151, 1, 0.011, 24).band(0.548, 0.191, 0.096, 4, 8e-3, 24).band(0.286, 0.171, 0.076, 2).band(0.485, 0.181, 0.022, 2).band(-0.067, 0.181, 0.052, 5, 6e-3, 24).shaft(0.58, 0.628, 0.158, 0, 8e-3, 20, 0.133).band(0.604, 0.158, 0.026, 5, 2e-3, 24);
  for (let j = 0; j < 12; j++) {
    const a = j * TAU / 12;
    sleeveDie.at(0.152 * sin(a), 0.084, 0.152 * cos(a), 0, a).box(0, 0, 0, 0.061, 0.349, 0.016, 0, 4e-3, 2).box(0, 0.024, 0.011, 0.013, 0.215, 8e-3, j % 3 ? 2 : 11, 3e-3).box(0, 0.302, 0, 0.031, 0.148, 0.013, 4, 4e-3);
  }
  press(sleeveDie, baton);
  const saddle = new Die();
  for (const side of [-1, 1]) {
    saddle.at(0, 0, 0).plate([[-0.136, -0.1], [-0.041, -0.164], [0.085, -0.144], [0.169, -0.046], [0.157, 0.065], [0.056, 0.144], [-0.102, 0.144], [-0.154, 0.044]], side * 0.103, 0.048, 1, 8e-3, 2).at(0, 0, 0.134 * side, side * PI / 2).band(2e-3, 0.126, 0.023, 4, 4e-3, 28).gear(0.013, 0.108, 0.026, 16, 2, 0.012).shaft(-0.017, 0.036, 0.082, 0, 8e-3, 24).band(0.033, 0.078, 0.011, 11, 2e-3, 20);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4;
      saddle.at(0.099 * sin(a), 0.099 * cos(a), 0.156 * side, side * PI / 2).shaft(-0.01, 0.012, 0.013, 5, 3e-3, 8);
    }
  }
  saddle.at(0, 0, 0, PI / 2).shaft(-0.163, 0.163, 0.046, 4, 4e-3, 16);
  press(saddle, mounts);
  const pin = new Die().at(0, 0, 0, PI / 2).shaft(-0.188, 0.188, 0.052, 2, 4e-3, 12).band(0.181, 0.062, 0.024, 5, 3e-3, 12).shaft(0.19, 0.199, 0.038, 8, 3e-3, 6).shaft(0.197, 0.201, 0.024, 4, 1e-3, 6).band(-0.182, 0.061, 0.019, 5, 3e-3, 12).shaft(-0.197, -0.189, 0.033, 8, 2e-3, 6);
  press(pin, dogs);
  const tang = new Die().at(0, 0, 0, PI / 2).shaft(-0.076, 0.076, 0.122, 4, 7e-3, 24).at(0, 0, 0).shaft(0.057, 0.541, 0.075, 2, 8e-3, 20).band(0.164, 0.118, 0.086, 1, 9e-3, 24).band(0.211, 0.105, 0.02, 5, 3e-3, 24).band(0.275, 0.083, 0.023, 4, 3e-3, 16).band(0.306, 0.083, 0.019, 1, 3e-3, 16);
  for (let s of [-1, 1]) tang.at(0, 0, 0).box(s * 0.066, 0.368, 0, 0.036, 0.252, 0.034, 1, 6e-3);
  press(tang, grips);
  const rubber = new Die().shaft(0.187, 0.709, 0.097, 0, 0.011, 24).band(0.197, 0.115, 0.052, 4, 5e-3, 24).band(0.241, 0.108, 0.031, 2, 4e-3, 20).band(0.678, 0.113, 0.053, 4, 4e-3, 24).band(0.657, 0.113, 0.016, 2, 2e-3, 24).shaft(0.692, 0.783, 0.109, 1, 9e-3, 24, 0.139).band(0.774, 0.145, 0.044, 4, 4e-3, 24).shaft(0.794, 0.819, 0.121, 2, 4e-3, 24, 0.104).shaft(0.817, 0.821, 0.076, 8, 2e-3, 12).shaft(0.82, 0.825, 0.041, 5, 1e-3, 8);
  for (let i = 0; i < 8; i++) rubber.band(0.28 + i * 0.048, 0.104, 0.039, i === 0 || i === 7 ? 1 : 0, 3e-3, 24);
  for (const sign2 of [-1, 1]) for (let i = 0; i < 8; i++) {
    let prev;
    for (let j = 0; j <= 16; j++) {
      const a = i * TAU / 8 + sign2 * j * 0.19635, y = 0.272 + j * 0.023, r = sign2 < 0 ? 0.105 : 0.1065;
      const edge = [-7e-3, 7e-3].map((v2) => rubber.vertex(r * sin(a), y + v2, r * cos(a), sign2 > 0 ? 1 : 4, a * 0.101, y));
      if (j) sign2 > 0 ? rubber.quad(prev[0], edge[0], edge[1], prev[1]) : rubber.quad(edge[0], prev[0], prev[1], edge[1]);
      prev = edge;
    }
  }
  press(rubber, sleeves);
  const astrolabe = group(hub), wheels = [];
  for (let j = 0; j < 3; j++) {
    const ring2 = group(astrolabe), n = 12 - j * 2, r = 1.101 - j * 0.237, g = [];
    const arc = sector(TAU / n * 0.976, r, r - 0.096, j === 1 ? 4 : 1);
    arc.box(0, r - 0.048, 0.038, 0.098, 0.066, 0.028, 5, 7e-3).box(0, r - 0.048, 0.055, 0.035, 0.034, 0.017, 6, 3e-3);
    for (let s of [-1, 1]) arc.trace([[0.032 * s, r - 0.045], [0.142 * s, r - 0.057], [0.211 * s, r - 0.073]], 0.036, 0.013, 11);
    if (!j) arc.plate([[-0.068, r - 0.034], [0, r + 0.244], [0.068, r - 0.034], [0, r - 0.187]], 0, 0.087, 4, 9e-3, 3).plate([[0, r - 0.118], [-0.038, r], [0, r + 0.141], [0.038, r]], 0.049, 0.017, 0, 3e-3, 5);
    for (let i = 0; i < n; i++) g.push(group(ring2));
    press(arc, g);
    wheels.push({ ring: ring2, g, r, n });
  }
  const jewel = group(astrolabe);
  press(new Die().turn([[-0.381, 0], [-0.19, 0.177, 3], [-0.151, 0.202, 4], [0, 0.245, 6], [0.15, 0.205, 1], [0.186, 0.179, 5], [0.397, 0, 2]], 8).gear(0, 0.249, 0.05, 18, 4, 0.014), jewel);
  const chain = Array.from({ length: 52 }, () => group(root));
  const link = new Die(), wire = 0.0124, shoulder = 0.04, straight = 0.037, pitch = 0.127;
  const ring = [];
  for (const s of [1, -1]) for (let i = 0; i <= 9; i++) {
    const a = PI * (i / 9 + (s === 1 ? 0 : 1));
    ring.push([shoulder * cos(a), s * straight + shoulder * sin(a), a]);
  }
  let lastRow;
  for (let j = 0; j <= ring.length; j++) {
    const [x, y, a] = ring[j % ring.length], row = [];
    for (let i = 0; i <= 10; i++) {
      let b = TAU * i / 10, d = wire * cos(b);
      row.push(link.vertex(x + cos(a) * d, y + sin(a) * d, wire * sin(b), i === 3 ? 3 : 2, 0.011 * i, 0.011 * j));
      if (i && j) link.quad(lastRow[i - 1], row[i - 1], row[i], lastRow[i]);
    }
    lastRow = row;
  }
  press(link, chain);
  const sockets = [group(core), group(hub)], rollers = sockets.map((p) => group(p));
  sockets[0].rotation.z = PI;
  const port = new Die().shaft(-0.182, 0.067, 0.115, 1, 9e-3, 24, 0.103).band(0.018, 0.139, 0.038, 4, 5e-3, 24).band(0.069, 0.111, 0.047, 2, 4e-3, 24).turn([[0.064, 0.105], [0.103, 0.091, 4], [0.136, 0.08, 2], [0.142, 0.058, 5], [0.131, 0.051, 8], [0.065, 0.051, 8]], 24);
  for (let s of [-1, 1]) port.at(0, 0, 0).plate([[-0.076, 0.059], [0.076, 0.059], [0.064, 0.148], [0, 0.18], [-0.065, 0.147]], s * 0.058, 0.038, 1, 5e-3, 2);
  press(port, sockets);
  press(new Die().at(0, 0.136, 0, PI / 2).shaft(-0.085, 0.085, 0.037, 4, 3e-3, 12).shaft(-0.09, 0.09, 0.025, 2, 2e-3, 8).shaft(-0.093, 0.093, 0.013, 8, 1e-3, 6), rollers);
  const hook = group(root);
  press(new Die().shaft(-0.069, 0.021, 0.047, 1, 7e-3, 16).band(-0.059, 0.054, 0.026, 4, 3e-3, 16).shaft(0.019, 0.052, 0.048, 5, 5e-3, 12, 0.026), hook);
  const curve = new CubicBezierCurve3(V(), V(), V(), V());
  curve.arcLengthDivisions = 68;
  const tangent = V(), normal = V(), cross = V(), plane = V(), basis = new Matrix4();
  const vanes = [];
  for (let i = 0; i < 11; i++) vanes.push(group(hub));
  let feather = new Die().plate([[-0.092, -0.081], [0.092, -0.081], [0.184, 1.78], [0.223, 2.225], [0, 2.433], [-0.217, 2.305], [-0.19, 1.81]], 0, 0.051, 1, 0.011, 3).plate([[-0.047, 0.033], [0.047, 0.033], [0.1, 1.89], [0, 2.318], [-0.106, 1.86]], 0.032, 0.027, 0, 8e-3, 5).plate([[-0.214, 2.167], [0.206, 2.095], [0.226, 2.295], [-0.217, 2.414]], 0, 0.072, 2, 0.016, 3).trace([[0, 0.024], [0, 1.93]], 0.048, 0.012, 11);
  for (let s of [-1, 1]) feather.trace([[s * 0.16, 1.998], [s * 0.055, 1.753], [s * 0.033, 0.43]], 0.034, 9e-3, 4);
  for (let s of [-1, 1]) {
    feather.at(0, 0, 0).trace([[s * 0.197, 2.035], [s * 0.102, 1.883], [s * 0.046, 0.748]], 0.051, 0.016, 11).trace([[s * 0.17, 2.085], [0, 1.924], [s * 0.089, 1.752]], 0.052, 0.011, 5).trace([[s * 0.128, 1.462], [s * 0.076, 1.299], [s * 0.113, 1.145]], 0.051, 0.017, 2);
  }
  feather.at(0, 2.013, 0, PI / 2).shaft(-0.061, 0.072, 0.069, 4, 7e-3, 10).shaft(-0.073, 0.077, 0.042, 2, 2e-3, 6);
  press(feather, vanes);
  const inv = new Quaternion(), v = V(), up = V(0, 1, 0);
  const vecA = V(), vecB = V(), end = V(), delta = V();
  const quat = new Quaternion(), angles = new Euler(0, 0, 0, "YXZ");
  const centres = [
    [[-2.095, 0.135, -1.377, 0.25], [-0.47, -0.986, -1.415, -0.34]],
    [[-1.056, 0.708, -1.686, 0.266], [-0.325, -0.738, -1.477, -0.245]],
    [[0.061, 0.578, -1.351, 0.175], [0.145, -0.639, -1.791, -0.184]],
    [[-1.755, -0.932, -1.066, 0.641], [1.808, -0.98, -2.077, -0.655]],
    [[-1.354, 1.023, -1.764, 0.393], [-1.069, -0.875, -1.578, -0.384]]
  ];
  function update(t, state) {
    const [shield, staff, scythe, great, knight, katana, ninja, tonfa, dual, claw] = state;
    const split = katana + ninja + tonfa + dual + claw;
    const draw = motor(t, 41.58, 42.28) - motor(t, 42.45, 43.22);
    const flip = ninja + tonfa + claw;
    inv.copy(root.quaternion).invert();
    for (let j = 0; j < 2; j++) {
      const p = j ? body : hilt;
      p.position.set(0, -0.54 * (1 - split), 0);
      p.quaternion.identity();
      if (split > 1e-7) {
        let tilt = 0;
        for (let i = 0; i < 5; i++) {
          let [x, y, z, d] = centres[i][j];
          let w = state[5 + i];
          p.position.addScaledVector(v.set(x, y, d).applyQuaternion(inv), w);
          tilt += z * w;
        }
        const turn = j ? PI * flip : 0;
        const sweep = sin(turn);
        v.set(j ? 0.958 : 1.071, j ? -0.132 : 0.013, j ? -1.15 : 0.757).multiplyScalar(draw);
        v.z -= 1.35 * sweep;
        v.y -= 0.23 * sweep;
        if (claw > 0) v.x += (j ? 1.34 : -0.31) * sin(PI * split);
        p.position.add(v.applyQuaternion(inv));
        tilt += (j ? -0.072 : 0.14) * draw;
        angles.set(0, turn, tilt / split, "YXZ");
        quat.setFromEuler(angles).premultiply(inv);
        p.quaternion.slerp(quat, split);
        p.position.addScaledVector(v.copy(up).applyQuaternion(p.quaternion), (j ? -1.28 : 1.192) * split);
      }
      p.updateMatrix();
    }
    const drives = Array.from({ length: 7 }, (_, j) => marks.map((m, i) => cam(t, i, j / 6)));
    const dock = drives[0];
    const rack = motor(t, 24.32, 24.967) - motor(t, 28.838, 29.28);
    const out = motor(t, 24.75, 25.158) - motor(t, 28.533, 28.926);
    const swing = motor(t, 25.049, 25.628) - motor(t, 28.192, 28.682);
    const index = motor(t, 25.127, 25.483) - motor(t, 28.321, 28.612);
    const lock = motor(t, 26.201, 26.35) - motor(t, 27.451, 27.606);
    const lateral = 0.634 * out - 0.029 * lock;
    cradle.position.set(0, -0.432 + 2.471 * rack, 0);
    axle.position.x = lateral;
    fork.rotation.z = 1.875 * swing;
    pinion.rotation.z = 1.875 * swing + 3.843 * out + 0.427 * lock;
    for (let j = 0; j < ways.length; j++) ways[j].position.set(lateral * (j + 0.49) / 3, 0, (j - 1) * 38e-4);
    for (const { side, branch: b, joints, mount } of splines) {
      let x = 0, y = side ? -0.231 : -0.204;
      mount.position.x = side * lateral;
      mount.position.y = -0.54 + side * (2.348 * rack + 1.801 * dock[3] * (1 - rack)) - 0.283 * (1 - side) * dock[4] - (1 - side) * 0.505 * (motor(t, 41.65, 41.98) - motor(t, 45.54, 45.89));
      for (let i = 0; i < 7; i++) {
        const A = drives[i], node = joints[i], u = i / 6;
        const straight2 = A[4] * (1 - side), kat = A[5] * (1 - side), nin = A[6] * (1 - side), sc = A[2] * side, pair = A[8], talon = A[9];
        const reach = sat(straight2 + kat + nin + sc + pair + talon);
        let rot = side * 1.875 * swing - 0.221 * i * sc + 0.048 * kat * (i - 1) + (0.042 * i - 0.085) * pair * (1 - side) + 0.036 * b * talon + 0.067 * talon * i;
        let width = 0.198 * straight2 + 0.063 * kat + 0.121 * nin + 0.135 * pair + 0.172 * sc * (1 - 0.422 * u) + 0.352 * talon;
        let step = 0.698 * straight2 + 0.68 * kat + 0.404 * nin + (0.495 + 0.066 * side) * pair + 0.621 * sc + (0.377 + 0.064 * side) * talon;
        let spread = b * width * (1 - (0.706 * straight2 + 0.64 * kat + 0.535 * nin + 0.528 * pair + 0.748 * sc) * u);
        if (i === 6) {
          rot += spread * 0.945 * (1 - talon);
          spread *= 1 - 0.627 * (1 - talon);
        }
        const pack = side * index * (1 - reach);
        const clearance = b * (0.11 * pack + spread * b);
        node.position.set(x + cos(rot) * clearance + (1 - reach) * (1 - pack) * b * 0.018, y + sin(rot) * clearance - (i === 6 && b !== 0 ? 0.143 : 0) * (reach - talon), b * (0.034 + 0.051 * pack) + i % 2 * 9e-3 + side * rack * (u - 0.5) * 0.044);
        node.rotation.set(0, (1 - reach - pack) * PI * 0.5 + b * (0.25 * straight2 + 0.041 * sc + 0.19 * pair) + 0.15 * kat, rot, "ZXY");
        const travel = step + pack * 0.034;
        x -= sin(rot) * travel;
        y += cos(rot) * travel - 0.071 * (1 - reach - pack);
      }
    }
    for (const { node, j, s } of quillons) {
      const A = drives[s < 0 ? 1 : 3];
      let knightA = A[4] * (1 - j), kat = A[5] * (1 - j), k = A[8] + knightA, st = A[1] * j;
      node.position.set(0.057 * s, -0.575 + 0.08 * j - 0.256 * knightA + 2.024 * st + 0.042 * kat, -0.04 * j);
      node.rotation.set(0, 0, s * ((j ? 0 : PI) * (1 - k - kat - st) + k * (PI * 0.467) + kat * PI * 0.754 + st * 0.73));
    }
    for (let j = 0; j < 2; j++) {
      let p = grips[j], plate = brackets[j];
      plate.position.y = -0.54 + (j ? 1 : -1) * (0.263 + 0.186 * (1 - dock[9]));
      plate.rotation.set(0, 0, j ? PI : 0);
      for (const [k, sector2] of hands[j].entries()) {
        const s = k - 1;
        sector2.position.x = 0.147 * s;
        sector2.rotation.z = -s * 1.574 * (1 - dock[9]);
      }
      const unlock = motor(t, 41.53, 41.71) - motor(t, 43.13, 43.335);
      const carriage2 = motor(t, 41.72 + j * 0.048, 42.49 + j * 0.063) - motor(t, 44.68 - j * 0.05, 45.04 - j * 0.03);
      const swivel = motor(t, 42.448 + j * 0.052, 43.073 + j * 0.04) - motor(t, 44.38 - j * 0.04, 44.85 - j * 0.07);
      const extend = motor(t, 42.716 + j * 0.055, 43.226 + j * 0.04) - motor(t, 44.236 - j * 0.04, 44.65 - j * 0.05);
      baton.position.y = -1.149 + 0.791 * (motor(t, 41.75, 42.39) - motor(t, 45.03, 45.58));
      mounts[j].position.set((j ? 0.421 : -0.235) * carriage2, -0.54 + (j ? 0.31 : -0.414), 0);
      dogs[j].position.z = unlock * (j ? -0.087 : 0.087);
      dogs[j].rotation.z = swivel * PI * 0.43;
      p.rotation.z = j ? -swivel * PI * 0.5 : PI - swivel * PI * 0.5;
      sleeves[j].position.y = -0.06 + 0.351 * extend;
      sleeves[j].rotation.y = (j ? -1 : 1) * extend * PI * 0.46;
    }
    astrolabe.position.set(0, 1.514 + 1.169 * dock[1], 0);
    astrolabe.rotation.z = (t - 22.3) * 0.62 * dock[1];
    for (let j = 0; j < 3; j++) {
      let { ring: ring2, g, r, n } = wheels[j], rot = drives[6][1];
      ring2.rotation.set(j === 2 ? sin(t * 2.9) * rot * 0.77 : 0, j === 1 ? cos(t * 3.85) * rot * 1.16 : 0, (t - 22) * (j % 2 ? 0.51 : -0.36) * dock[1]);
      for (let i = 0; i < n; i++) {
        const node = g[i], a = i * TAU / n, k = drives[2 * j + i % 3][1];
        node.position.set(-sin(a) * (k - 1) * r, cos(a) * (k - 1) * r, (i - n * 0.5) * 0.019 * (1 - k));
        node.rotation.z = a;
      }
    }
    jewel.rotation.y = t * 2.1;
    for (let i = 0; i < 11; i++) {
      let n = vanes[i], a = (i - 5) / 5, f = drives[Math.abs(i - 5) + 1][3];
      n.position.set(0.15 * dock[3], -0.531 + (1.15 + a * 0.157) * dock[3], (i - 5) * (0.018 + 0.038 * dock[3]));
      n.rotation.set(0, (1 - dock[3]) * PI * 0.5, -f * (PI * 0.493 - 0.838 * a), "ZXY");
    }
    const docked = motor(t, 39.06, 39.56) - motor(t, 44.89, 45.29);
    const pay = motor(t, 39.558, 39.951) - motor(t, 44.48, 44.89);
    sockets[0].position.y = -2.895 + 0.455 * (1 - docked);
    sockets[1].position.y = 2.028 - 0.591 * (1 - docked);
    hook.visible = pay > 9e-3;
    for (const c of chain) c.visible = false;
    if (hook.visible) {
      vecA.set(0, sockets[0].position.y + 0.54 - 0.153, 0).applyMatrix4(hilt.matrix);
      vecB.set(0, sockets[1].position.y + 0.54 + 0.153, 0).applyMatrix4(body.matrix);
      end.lerpVectors(vecA, vecB, pay);
      const snap3 = motor(t, 41.965, 42.283) - motor(t, 42.437, 42.91);
      const slack = (0.657 + 0.108 * sin(3.6 * t) + 0.439 * draw - 0.32 * tonfa) * (1 - 0.956 * snap3);
      const drop = slack * pay;
      const outward = v.set(-1.006 * drop, -0.313 * drop, 0.209 * drop).applyQuaternion(inv);
      curve.v0.copy(vecA);
      curve.v3.copy(end);
      curve.v1.lerpVectors(vecA, end, 0.294).addScaledVector(outward, 1.47);
      curve.v2.lerpVectors(vecA, end, 0.728).addScaledVector(outward, 1.17);
      curve.updateArcLengths();
      const length = curve.getLength();
      hook.position.copy(end);
      curve.getTangentAt(1, tangent);
      hook.quaternion.setFromUnitVectors(up, tangent);
      const rot = length / 0.077;
      for (let j = 0; j < 2; j++) rollers[j].rotation.z = (j ? -1 : 1) * rot;
      plane.set(0, 0, 1).applyQuaternion(inv);
      for (let i = 0; i < chain.length; i++) {
        const distance = 0.068 + pitch * i;
        if (distance > length + 0.025) break;
        const node = chain[i], u = sat(1 - distance / length);
        node.visible = true;
        curve.getPointAt(u, node.position);
        curve.getTangentAt(u, tangent);
        if (distance > length) node.position.addScaledVector(tangent, length - distance);
        normal.copy(plane).addScaledVector(tangent, -plane.dot(tangent));
        if (normal.lengthSq() < 1e-5) normal.set(1, 0, 0);
        normal.normalize();
        cross.crossVectors(tangent, normal).normalize();
        normal.crossVectors(cross, tangent).normalize();
        basis.makeBasis(cross, tangent, normal);
        plane.copy(normal);
        node.quaternion.setFromRotationMatrix(basis);
        node.rotateY(i % 2 * PI * 0.5 + 0.36);
      }
    }
  }
  update.conductors = { splines, jewel };
  return update;
}
