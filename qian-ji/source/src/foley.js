// This mixer runs in a worker and uses only the arguments supplied by the player.
export function renderFoley(short, rate2, cut, dropTime, contactTime, contacts, bank, strokes) {
  const duration = short ? 28 : 68, count = duration * rate2;
  const L = new Float32Array(count), R = new Float32Array(count);
  function T(t) {
    if (!short) return t;
    let i = 1;
    while (i < cut.length - 1 && cut[i][0] < t) i++;
    const [a2, b2] = cut[i - 1], [c2, d] = cut[i];
    return b2 + (d - b2) * (t - a2) / (c2 - a2);
  }
  let seed = 1256594236;
  const random3 = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const between = (a2, b2) => a2 + random3() * (b2 - a2);
  const span = () => random3() * 2 - 1;
  const smooth = (x) => (x = x > 1 ? 1 : x < 0 ? 0 : x, x * x * (3 - 2 * x));
  const packed = atob(bank.data), bytes = new Uint8Array(packed.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = packed.charCodeAt(i);
  const pcm = new Int16Array(bytes.buffer), cues = {};
  for (const [name, [start2, n, on]] of Object.entries(bank.samples)) {
    const src = pcm.subarray(start2, start2 + n);
    let peak = 1;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(src[i]));
    cues[name] = { src, on, peak };
  }
  function foley(time, name, level, pan = 0, speed2 = 1, edge = 1, pre = 2, post = 2) {
    const { src, on, peak } = cues[name];
    const lead = Math.min(Math.round(on / speed2), Math.round(pre * rate2));
    const tail = Math.min(Math.floor((src.length - on - 2) / speed2), Math.round(post * rate2));
    const start2 = Math.round(time * rate2) - lead, n = tail + lead;
    const shift = Math.round(pan * 13), l = start2 + Math.max(0, shift), r = start2 + Math.max(0, -shift);
    const nearL = 1 - 0.593 * pan, nearR = 1 + 0.593 * pan, shade = 0.49 * Math.abs(pan);
    const eL = edge * (pan > 0 ? 1 - shade : 1), eR = edge * (pan < 0 ? 1 - shade : 1);
    const gain = level / peak, attack = 1 / Math.min(178, Math.max(24, lead * 0.64));
    const out = 1 / Math.min(1600, Math.max(130, tail * 0.36));
    const k = speed2 > 1 ? 0.56 : 0.414;
    let lp = 0;
    for (let i = Math.max(0, -Math.min(l, r)), lim = Math.min(n, count - Math.max(l, r)); i < lim; i++) {
      const x = Math.max(0, on + speed2 * (i - lead)), j = x | 0, u = x - j;
      const a2 = src[j], b2 = src[j + 1], v = a2 + (b2 - a2) * u;
      lp += k * (v - lp);
      const g = gain * Math.min(1, i * attack, (n - 1 - i) * out);
      L[l + i] += (lp + (v - lp) * eL) * g * nearL;
      R[r + i] += (lp + (v - lp) * eR) * g * nearR;
    }
  }
  let drawSeed = 1006151517;
  function pick() {
    drawSeed = 1664525 * drawSeed + 1013904223 >>> 0;
    return drawSeed / 4294967296;
  }
  const choose = (names2) => names2[Math.floor(pick() * names2.length)];
  function band(t, d, lo, hi, level, p = 0, q = p, crest = 0.02, loss = 5, ratio = 1, grain = 0) {
    const s = Math.round(t * rate2), n = Math.min(count - s, Math.round(d * rate2));
    if (n <= 1 || s < 0) return;
    let hiK = 1 - Math.exp(-6.283 * hi / rate2), loK = 1 - Math.exp(-6.283 * lo / rate2);
    const dh = (1 - Math.exp(-6.283 * hi * ratio / rate2) - hiK) / n;
    const dl = (1 - Math.exp(-6.283 * lo * ratio / rate2) - loK) / n;
    const peak = Math.max(1, n * crest), decay = Math.exp(-loss / Math.max(1, n - peak));
    const dp = (q - p) / n, rise = 1 / peak, tail = 1 / Math.min(n * 0.16, rate2 * 0.052);
    const norm = level * 3.32 / Math.sqrt(hiK);
    let x = 0, y = 0, z = 0, env = 1, r = seed | 0, rough = 1;
    for (let i = 0; i < n; i++) {
      r = Math.imul(r, 1664525) + 1013904223 | 0;
      x += hiK * (r / 2147483648 - x);
      y += hiK * (x - y);
      z += loK * (y - z);
      if (i > peak) env *= decay;
      if (grain && (i & 31) === 0) rough = 1 + grain * r / 2147483648;
      const v = (y - z) * norm * env * rough * Math.min(1, i * rise, (n - i) * tail);
      L[s + i] += v * (1 - 0.733 * p);
      R[s + i] += v * (1 + 0.733 * p);
      p += dp;
      hiK += dh;
      loK += dl;
    }
    seed = r >>> 0;
  }
  const steel = [];
  for (let k = 0; k < 16; k++) {
    const mass = 0.53 + 0.075 * k, n = Math.round((0.037 + 0.019 * mass) * rate2);
    const ir = new Float32Array(n);
    const d1 = Math.round(mass * between(14, 23)), d2 = Math.round(mass * between(29, 42)), d3 = Math.round(mass * between(48, 66));
    const damping = between(0.34, 0.61) / mass;
    let v = 0, low2 = 0, peak = 0.01;
    for (let i = 0; i < n; i++) {
      const drive2 = i < 26e-4 * rate2 ? span() * (1 - i / (26e-4 * rate2)) : 0;
      const echo = (i >= d1 ? 0.47 * ir[i - d1] : 0) - (i >= d2 ? 0.37 * ir[i - d2] : 0) + (i >= d3 ? 0.28 * ir[i - d3] : 0);
      v += Math.min(0.961, damping) * (drive2 + echo - v);
      low2 += 0.072 * (v - low2);
      ir[i] = v - low2;
      peak = Math.max(peak, Math.abs(ir[i]));
    }
    for (let i = 0; i < n; i++) ir[i] /= peak;
    steel.push(ir);
  }
  function pin(t, a2, p, m = 1) {
    const ir = steel[Math.min(15, Math.max(0, Math.round(13 * m + between(-8, -3))))];
    const s = Math.round(t * rate2), dt = Math.round(p * 9), l = s + Math.max(0, dt), r = s + Math.max(0, -dt);
    const n = Math.min(count - Math.max(l, r), ir.length), g = a2 * (0.86 + 0.26 * random3());
    for (let i = 0; i < n; i++) {
      const x = ir[i] * g * 0.27;
      L[l + i] += x * (1 - 0.67 * p);
      R[r + i] += x * (1 + 0.67 * p);
    }
  }
  function fitting(t, g, p, m = 1) {
    const light = m < 0.93;
    const key = light ? choose(["catch", "detent", "chip", "barStop", "tooth2"]) : choose(["tooth", "clink", "chip", "barStop", "catch"]);
    const v = (0.65 + 0.29 * pick()) / Math.sqrt(m);
    foley(t, key, g * 1.16, p, v, 0.94, 0.017, 0.155);
    if (g > 0.177) foley(t, "girder", g * 0.45, p, 0.72 + 0.225 * m, 0.954, 9e-3, 0.124);
    if (g > 0.126) foley(t + 2e-3, "steel", g * 0.157, p * 0.55, 1.32 + 0.53 * pick(), 0.78, 0.01, 0.076);
  }
  function pawl(t, g, p, m = 1) {
    if (g < 0.245) fitting(t, g, p, m);
    pin(t, g, p, m);
    const gap = between(2e-3, 9e-3) * m;
    pin(t + gap, g * between(0.21, 0.54), p * 0.84, m * 0.8);
    if (random3() > 0.28) pin(t + gap + between(4e-3, 0.013), g * 0.2, p * 0.9, m * 0.71);
    band(t, 0.031 * m, 570 / m, 4260 / m, g * 0.056, p, p, 0.029, 5, 0.53, 0.39);
  }
  let stops = 0;
  function lock(t, g, p, m = 1, approach = 1) {
    const part = ["breech", "boltStop", "detent", "snick", "breech", "boltStop", "clink", "breech", "detent"][stops++];
    const speed2 = (0.987 + 0.137 * pick()) / m;
    foley(t, part, g * 1.244, p, speed2, 0.99, short ? 0.102 : 0.225, short ? 0.316 : 0.476);
    const metal = [0.66, 0.71, 0.563, 0.843, 0.536, 0.73, 0.826, 0.612, 0.777][stops - 1];
    foley(t, "girder", g * (m > 1.295 ? 0.788 : 0.573), p * 0.79, metal, 0.824, 9e-3, short ? 0.194 : 0.396);
    foley(t - 3e-3, "slab", g * (m > 0.98 ? 0.369 : 0.259), p * 0.42, 1.26 * speed2 ** 0.58, 0.93, 0.014, short ? 0.226 : 0.414);
    foley(t + 8e-3, choose(["edge", "chip", "catch", "tooth"]), g * 0.47, -0.39 * p, 0.526 + 0.156 * pick(), 0.81, 8e-3, 0.17);
    const lead = between(0.021, 0.071) * approach;
    band(t - lead, lead + 0.023, 280 / m, 2260 / m, g * 0.071, p * 0.73, p, 0.66, 4, 1.73, 0.64);
    pin(t - lead * 0.35, g * 0.37, p, m * 0.77);
    pawl(t, g, p, m);
    band(t, 0.104 * m, 132 / m, 1190 / m, g * 0.107, p * 0.43, p * 0.71, 0.018, 5, 0.446, 0.59);
    band(t + 1e-3, 0.071 * m, 218 / m, 617 / m, g * 0.092, p * 0.51, p * 0.29, 0.051, 5, 0.65, 0.37);
    for (let j = 0; j < 3; j++) {
      const lag = between(6e-3, 0.028) + j * between(0.012, 0.031);
      pin(t + lag, g * between(0.407, 0.692) / (1 + j * 0.63), p * 0.83 + 0.09 * span(), m * between(0.57, 1.14));
    }
  }
  function vent(t, d, g, p, q) {
    band(t, d, 1480, 6920, g * 0.431, p, q, 0.046, 4, 0.55, 0.19);
    band(t + 9e-3, d * 1.13, 345, 2220, g * 0.754, p, q, 0.16, 3, 0.43, 0.27);
    band(t, d * 0.81, 95, 570, g, p * 0.54, q * 0.72, 0.131, 3, 0.67, 0.32);
  }
  function drive(t, d, g, p, q, type) {
    const cable = type === "cable", slide = type === "slide", clutch = type === "clutch";
    const weight2 = clutch ? 1.42 : cable ? 0.69 : slide ? 0.88 : 1.09;
    const travel = slide ? "rasp" : clutch ? "pull" : cable ? "rack" : "chain";
    const speed2 = slide ? 0.802 : clutch ? 0.767 : cable ? 0.92 : 0.884;
    foley(t + d * 0.156, travel, g * (slide ? 4.22 : clutch ? 2.62 : cable ? 3.04 : 2.36), p * 0.72 + q * 0.28, speed2, 0.85, d * 0.151, d * 0.814);
    if (d > 0.335) {
      const key = cable ? "loop" : slide ? "bar" : clutch ? "links" : "pawl";
      foley(t + d * 0.648, key, g * (slide ? 3.37 : 2.83), p * 0.34 + q * 0.66, 0.714 + 0.228 * pick(), 0.831, d * 0.212, d * 0.342);
    }
    g *= slide ? 0.46 : clutch ? 0.53 : cable ? 0.55 : 0.51;
    const density = cable ? 113 : slide ? 23 : clutch ? 42 : 74;
    const teeth = Math.max(4, Math.round(d * density * between(0.8, 1.2)));
    band(t, d, 108 / weight2, 662 / weight2, 0.89 * g, p, q, 0.637, 3.2, 1.36, 0.42);
    band(t, d, 512 / weight2, 2478 / weight2, g * (slide ? 0.546 : 0.34), p, q, 0.29, 2.1, 0.64, 0.61);
    if (cable || slide) band(t + 0.022 * d, d * 0.94, 1980, 7270, g * (cable ? 0.266 : 0.355), p, q, 0.712, 3, 1.28, 0.41);
    const toothMass = between(0.75, 1.24) * weight2;
    for (let i = 0; i < teeth; i++) {
      const x = (i + between(0.14, 0.89)) / teeth;
      const u = 0.5 - Math.asin(1 - 2 * x) / Math.PI;
      const pan = p + (q - p) * u;
      const f = between(0.24, 1.38) * (i % 7 === 2 ? 1.51 : 1);
      const contact = t + u * d;
      pin(contact, f * g * (slide ? 0.864 : cable ? 1.15 : 2.05), pan, toothMass);
      if (random3() < 0.26) pin(contact + between(1e-3, 8e-3), g * 0.64, pan, weight2 * 0.67);
      if (random3() < 0.093) band(contact, between(0.014, 0.043), 512, 5481, g * 0.34, pan, pan, 0.14, 3, 0.45, 0.79);
    }
  }
  function gust(t, d, g, p, q) {
    band(t, d, 37, 221, g, p * 0.55, q * 0.55, 0.49, 3, 0.59);
    band(t + d * 0.11, d * 0.77, 248, 1792, g * 0.395, p, q, 0.512, 4, 0.32, 0.13);
    band(t + d * 0.246, d * 0.565, 777, 4306, g * 0.126, p, q, 0.57, 4, 0.46);
  }
  function rain(t, g, p) {
    const s = Math.round(t * rate2), n = Math.min(count - s, Math.round(rate2 * between(0.035, 0.092)));
    let low2 = 0, pass = 0, step = between(0.071, 0.186);
    const inc = step * between(0.71, 1.97) / n;
    for (let i = 0; i < n; i++) {
      low2 += pass * step;
      pass += step * (span() * (1 - i / n) - low2 - 0.099 * pass);
      const v = pass * g * (1 - i / n) ** 2;
      L[s + i] += v * (1 - p * 0.69);
      R[s + i] += v * (1 + p * 0.69);
      step += inc;
    }
    band(t, 0.039, 1232, 5179, g * 0.275, p, p, 0.051, 4, 0.48);
  }
  function thunder(t, d, g, p, q) {
    band(t, d, 22, 111, g, p * 0.62, q * 0.42, 0.148, 3, 0.65, 0.027);
    band(t + 0.072 * d, d * 0.905, 46, 259, g * 0.452, -p * 0.58, q, 0.26, 3, 0.587, 0.071);
    for (let j = 0; j < 7; j++) {
      const u = random3() ** 1.4 * 0.547, pan = p + (q - p) * u;
      band(t + u * d, d * between(0.143, 0.41), 32, 553, g * between(0.182, 0.56), pan, pan * 0.6, 0.114, 3, 0.291, 0.214);
    }
  }
  function muzzle(t, g) {
    const s = Math.round(t * rate2);
    for (let i = 0; i < rate2 * 0.08; i++) {
      const u = i / (rate2 * 67e-4), x = g * (1 - u) * Math.exp(-u) * Math.min(1, i / 6);
      L[s + i] += x;
      R[s + i] += x;
    }
    band(t, 0.291, 148, 7584, g * 0.285, -0.18, 0.27, 6e-3, 7, 0.19, 0.217);
    band(t + 8e-3, 0.483, 46, 1338, g * 0.362, 0.15, -0.28, 0.022, 5, 0.164, 0.132);
    band(t + 0.014, 0.972, 21, 118, g * 0.398, 0, 0.1, 0.028, 4, 0.529);
    for (let j = 0; j < 14; j++) {
      const lag = random3() ** 2 * 0.247, p = span();
      band(t + lag, between(0.039, 0.141), 339, 5571, g * 0.075, p * 0.31, p, 0.091, 5, 0.49, 0.68);
    }
    for (const side of [-1, 1]) {
      band(t + 0.013, 0.681, 616, 10416, 0.128, 0, side, 0.056, 5, 0.138, 0.47);
      band(t + 0.033, 1.13, 64, 771, 0.171, side * 0.13, side, 0.178, 3, 0.313, 0.182);
      band(t + 0.066, 1.49, 226, 3166, 0.083, 0, side, 0.159, 3, 0.64, 0.42);
      for (let i = 0; i < 15; i++) {
        const u = random3() ** 1.61;
        band(t + 0.013 + u * 0.64, between(0.031, 0.169), 619, 8614, between(0.022, 0.086) * (1 - u * 0.68), u * side, side, 0.067, 5, 0.241, 0.853);
      }
    }
  }
  const stroke = (a2, b2, g, p, q, k) => drive(T(a2), T(b2) - T(a2), g, p, q, k);
  const blow = (a2, b2, g, p, q) => gust(T(a2), T(b2) - T(a2), g, p, q);
  const jet = (a2, b2, g, p, q) => vent(T(a2), Math.max(0.19, T(b2) - T(a2)), g, p, q);
  const bed = (a2, b2, f, h, g, p, q, crest, loss, ratio = 1) => band(T(a2), T(b2) - T(a2), f, h, g, p, q, crest, loss, ratio);
  for (const p of [-0.76, 0.76]) {
    bed(0, 11.61, 29, 139, 0.017, p, p * 0.4, 0.231, 1.59, 0.76);
    bed(0, 8.64, 142, 676, 5e-3, p, -p * 0.46, 0.292, 2, 0.81);
    bed(0.15, 5.14, 648, 3864, 143e-5, p, p * 0.34, 0.472, 2, 0.69);
  }
  thunder(T(0.44), T(4.83) - T(0.44), 0.018, -0.77, 0.24);
  function waterContact(t, landing) {
    if (landing) {
      foley(t, "dip", 0.174, 0.11, 1.028, 0.96, 0.012);
      foley(t + 0.012, "plip", 0.168, 0.08, 0.899, 0.89, 0.015);
      foley(t + 3e-3, "rim", 0.076, 0.16, 1.067, 0.86, 8e-3);
    } else {
      foley(t, "rim", 0.105, -0.046, 1.068, 0.85, 8e-3);
      foley(t + 9e-3, "plip", 0.224, 0.014, 0.972, 1, 0.011);
      foley(t + 0.028, "rim2", 0.066, 0.034, 0.997, 0.87, 0.019);
      foley(t + 0.047, "film", 0.048, -0.083, 1.014, 0.85, 0.023);
    }
  }
  const waterTime = T(dropTime);
  for (let i = Math.round((waterTime - 0.15) * rate2); i < Math.round((waterTime + 0.45) * rate2); i++) {
    const dt = i / rate2 - waterTime;
    const air = 1 - 0.54 * smooth((dt + 0.15) / 0.14) * (1 - smooth((dt - 0.061) / 0.389));
    L[i] *= air;
    R[i] *= air;
  }
  waterContact(waterTime, false);
  seed = short ? 1375028281 : 657484799;
  const stocks = {};
  for (const [name, ms, bright, body, depth, echo] of [
    ["link", 51, 0.94, 0.315, 10, 0.63],
    ["brass", 63, 0.64, 0.149, 18, 0.56],
    ["leaf", 36, 0.97, 0.23, 27, 0.36],
    ["socket", 79, 0.26, 0.024, 53, 0.43]
  ]) {
    const bank2 = stocks[name] = [];
    for (let j = 0; j < 7; j++) {
      const n = Math.round(rate2 * ms * 1e-3), a2 = new Float32Array(n);
      const u = Math.round(depth * between(0.78, 1.28)), v = Math.round(depth * between(1.36, 1.85));
      const noiseLength = Math.round(rate2 * between(4e-4, 11e-4) / bright);
      let high2 = 0, base = 0, peak = 0.01;
      for (let i = 0; i < n; i++) {
        const impulse = i < noiseLength ? span() * (1 - i / noiseLength) : 0;
        const bounce = (i >= u ? a2[i - u] : 0) - 0.46 * (i >= v ? a2[i - v] : 0);
        high2 += bright * (impulse + echo * bounce - high2);
        base += body * (high2 - base);
        a2[i] = high2 - base;
        peak = Math.max(peak, Math.abs(a2[i]));
      }
      for (let i = 0; i < n; i++) a2[i] /= peak;
      bank2.push(a2);
    }
  }
  function touch(t, g, p, name) {
    const hardware = t < T(13.1) || t > T(17.1);
    if (hardware) {
      if (name === "socket" && g > 0.101) {
        foley(t, "steel", g * 0.314, p * 0.78, 0.995 + pick() * 0.52, 0.83, 0.013, 0.129);
        foley(t, choose(["detent", "barStop", "chip"]), g * 0.917, p, 0.634 + 0.25 * pick(), 0.91, 0.012, 0.11);
      } else if (name === "leaf" && g > 0.051) {
        foley(t, choose(["catch", "reed", "chip", "tooth2", "link"]), g * 1.048, p, 0.631 + 0.417 * pick(), 0.934, 0.011, 0.086);
      } else if (name === "brass" && g > 0.099) {
        foley(t, choose(["tooth", "chip", "catch", "barStop"]), g * 0.774, p, 0.719 + 0.296 * pick(), 0.9, 9e-3, 0.073);
      } else if (name === "link" && g > 0.118) {
        foley(t, choose(["link", "tooth2", "chip", "reed"]), g * 0.637, p, 0.747 + 0.243 * pick(), 0.967, 0.013, 0.078);
      }
      g *= 0.212;
    }
    const bank2 = stocks[name], ir = bank2[Math.floor(random3() * bank2.length)];
    const s = Math.round(t * rate2), dt = Math.round(15 * p), l = s + Math.max(0, dt), r = s + Math.max(0, -dt);
    const n = Math.min(count - Math.max(l, r), ir.length);
    let shadow = 0;
    for (let i = 0; i < n; i++) {
      const x = ir[i] * g;
      shadow += 0.36 * (x - shadow);
      const far = x + (shadow - x) * Math.abs(p) * 0.63;
      L[l + i] += (p > 0 ? far : x) * (1 - 0.59 * p);
      R[r + i] += (p < 0 ? far : x) * (1 + 0.59 * p);
    }
  }
  function hinge(t, g, p) {
    if (g > 0.168) foley(t, "girder", g * 0.521, p * 0.918, 0.898 - 0.163 * p, 0.847, 9e-3, short ? 0.122 : 0.198);
    foley(t, choose(["barStop", "clink", "snick", "tooth", "detent"]), g * 1.034, p, 0.636 + 0.294 * pick(), 0.99, 0.033, 0.173);
    touch(t, g, p, "brass");
    band(t, 0.084, 353, 2274, g * 0.058, p, p * 0.78, 0.026, 4, 0.377, 0.411);
    touch(t + between(4e-3, 0.014), g * 0.47, p * 0.9, "brass");
    touch(t + between(0.018, 0.038), g * 0.29, p * 0.71, "socket");
  }
  function scales(a2, b2, num, p, q, g) {
    const t = T(a2), d = T(b2) - t, n = short ? Math.ceil(num * 0.62) : num;
    foley(t + d * 0.139, "links", g * 1.23, p, 0.789 + 0.273 * pick(), 0.858, d * 0.132, d * 0.498);
    foley(t + d * 0.616, "clink", g * 1.12, q, 0.794 + 0.266 * pick(), 0.968, d * 0.272, d * 0.399);
    band(t, d, 737, 5340, g * 0.044, p, q, 0.621, 3, 0.487, 0.448);
    for (let i = 0; i < n; i++) {
      const x = (i + between(0.03, 0.88)) / n, u = x * (1.69 - 0.69 * x);
      const pan = p + (q - p) * u, f = g * between(0.39, 1.16);
      touch(t + u * d, f, pan, "leaf");
      touch(t + u * d + between(2e-3, 0.013), f * 0.42, pan * 0.84, "brass");
    }
  }
  function chain(a2, b2, p, q, closing) {
    const t = T(a2), d = T(b2) - t, n = short ? 11 : 23;
    foley(t + d * 0.097, closing ? "chain" : "links", 0.166, p * 0.69 + q * 0.31, 0.822, 0.939, d * 0.092, d * 0.85);
    foley(t + d * 0.693, closing ? "clink" : "loop", 0.156, p * 0.31 + q * 0.69, 0.702, 0.982, d * 0.238, d * 0.333);
    band(t, d, 1360, 6770, 5e-3, p, q, closing ? 0.71 : 0.34, 2.35, closing ? 0.79 : 1.26, 0.82);
    for (let j = 0; j < n; j++) {
      const x = (j + between(0.04, 0.82)) / n, u = closing ? x * (1.54 - 0.54 * x) : x * (0.58 + 0.42 * x);
      const time = t + d * u, pan = p + u * (q - p);
      const load = closing ? 0.59 + 0.41 * u : 1 - 0.46 * u;
      const force = between(0.075, 0.208) * load;
      touch(time, force, pan, "link");
      touch(time + between(12e-4, 5e-3), force * 0.677, pan * 0.88, "link");
      if (j % 3 === 0 || random3() < 0.23) touch(time + between(5e-3, 0.016), force * 0.576, pan, "brass");
      if (j % 4 === 0) band(time, 0.036, 1382, 8266, force * 0.131, pan, pan, 0.041, 4, 0.439, 0.444);
    }
  }
  function bead(t, g, p, m) {
    const start2 = Math.round(t * rate2), delay = Math.round(p * 10);
    const left = start2 + Math.max(0, delay), right = start2 + Math.max(0, -delay);
    const hz = between(1230, 3160) / m;
    const decay = between(26e-4, 64e-4) * m, len = Math.round(6.6 * decay * rate2);
    let phase2 = 0, low2 = 0, prev = 0;
    const speed2 = 2 * Math.PI * hz / rate2;
    for (let i = 0; i < len; i++) {
      const x = i / (rate2 * decay), n = span();
      low2 += 0.45 * (n - low2);
      const splash = (low2 - prev) * Math.exp(-3.8 * x);
      prev += 0.15 * (low2 - prev);
      phase2 += speed2 * (1 - 0.069 * Math.exp(-x * 3.1) + 9e-3 * low2);
      const y = (0.64 * Math.sin(phase2) + 0.19 * Math.sin(phase2 * 1.879 + 0.99) * Math.exp(-1.4 * x)) * Math.exp(-x);
      const v = g * (y + 1.33 * splash) * smooth(i / 13) * smooth((len - i) / 26);
      L[left + i] += v * (1 - 0.56 * p);
      R[right + i] += v * (1 + 0.56 * p);
    }
  }
  for (const [when, x, z, mass] of contacts) {
    const radius = Math.hypot(x, z), near = radius < 8;
    const t = T(when), az = 0.012 + 0.107 * Math.max(0, when - 4.6) ** 1.42;
    const side = (x * Math.cos(az) - z * Math.sin(az)) / radius;
    const p = side * 0.84;
    const audible = near ? 0.95 : short ? 0.31 : 0.43;
    const g = audible * (0.011 + 0.028 * mass) * Math.min(1, 6 / radius);
    const spanTime = T(when + 0.44) - t;
    if (near || mass > 0.69) {
      const patch = choose(["skim", "film", "rim", "tiny"]);
      foley(t, patch, g * (near ? 1.79 : 1.36), p, 0.863 + 0.246 * pick(), 0.938, 0.011, short ? 0.157 : 0.214);
    }
    if (near || mass > 0.7) {
      band(t - 0.021, 0.091, 227, 1010, 0.4 * g, p, p, 0.29, 5, 0.57);
      band(t, 0.087, 1250, 6870, 0.235 * g, p, p, 0.09, 5, 0.68);
    }
    const grains = near ? short ? 10 : 15 : short ? 2 : 4;
    for (let i = 0; i < grains; i++) {
      const u = (i + random3()) / grains;
      const at = t + spanTime * (0.49 * u * u + 0.21 * u);
      const size = between(0.79, 1.46) * (0.86 + 0.35 * mass) * (1 - 0.29 * u);
      bead(at, g * between(0.2, 0.56) * (1 - 0.48 * u), p + 0.057 * span(), size);
    }
    const count2 = near ? short ? 4 : 7 : 2;
    for (let i = 0; i < count2; i++) {
      const h = between(0.046, 0.52);
      const lag = between(0.046, 0.54) + Math.sqrt(2 * h / 9.81);
      const at = T(when + lag);
      bead(at, g * between(0.28, 0.73), p * 0.92, between(0.76, 1.18));
      if (i % 3 === 0) bead(at + between(7e-3, 0.019), g * 0.26, p * 0.93, 0.68);
    }
  }
  drawSeed = 2578962849;
  seed = short ? 2335513773 : 288952489;
  stroke(8.44, 9.691, 0.016, -0.76, 0.17, "cable");
  stroke(9.683, 10.293, 0.023, 0.59, -0.17, "slide");
  bed(9.39, 13.176, 33, 149, 0.048, 0.19, -0.22, 0.787, 3, 0.817);
  seed = short ? 520043052 : 1349109616;
  lock(T(10.32), 0.356, -0.146, 1.397);
  touch(T(10.48), 0.212, 0.246, "socket");
  foley(T(10.66), "tooth", 0.182, 0.314, 0.725, 0.912, 0.037, 0.143);
  foley(T(10.74), "bolt", 0.294, -0.672, 0.825, 1, short ? 0.153 : 0.353, 0.268);
  foley(T(10.74), "girder", 0.161, -0.66, 0.747, 0.884, 8e-3, short ? 0.117 : 0.264);
  foley(T(10.74) + 2e-3, "steel", 0.081, -0.462, 1.184, 0.971, 0.021, 0.144);
  foley(T(10.97), "clink", 0.176, 0.486, 0.896, 0.965, 0.021, 0.192);
  foley(T(10.99), "barStop", 0.165, -0.12, 0.603, 0.884, 0.018, 0.103);
  stroke(10.48, 10.883, 0.023, -0.18, 0.42, "clutch");
  hinge(T(10.894), 0.234, 0.53);
  hinge(T(11.11), 0.212, -0.48);
  foley(T(11.19), "barStop", 0.181, -0.436, 0.691, 0.912, 0.016, 0.105);
  foley(T(11.19), "girder", 0.101, -0.42, 0.617, 0.918, 8e-3, short ? 0.126 : 0.175);
  stroke(11.117, 11.798, 0.027, -0.38, 0.39, "gear");
  for (let j = 0; j < 6; j++) {
    const u = j / 5, t = 11.264 + 0.497 * u * (1.22 - 0.22 * u);
    const pan = 0.89 - 0.417 * u;
    if (j % 2 === 0) foley(T(t + 0.055), "girder", 0.074, -pan, 0.916 - 0.254 * u, 0.833, 8e-3, short ? 0.106 : 0.168);
    pawl(T(t), between(0.105, 0.169), pan, 1.105);
    hinge(T(t + 0.055), between(0.078, 0.143), -pan);
  }
  foley(T(12.025), "draw", 0.095, 0.39, 0.813, 0.718, short ? 0.118 : 0.326, short ? 0.131 : 0.177);
  foley(T(12.07), "chain", short ? 0.101 : 0.143, -0.18, 0.877, 0.916, 0.114, T(12.54) - T(12.07));
  scales(11.859, 12.46, 18, -0.739, 0.42, 0.109);
  scales(12.028, 12.504, 11, 0.729, -0.37, 0.115);
  lock(T(12.52), 0.318, 0.147, 1.083);
  jet(12.576, 13.032, 0.023, -0.26, 0.68);
  bed(12.79, 13.889, 25, 116, 0.048, -0.19, 0.1, 0.273, 1.8);
  const seat = T(13.82);
  foley(seat, "girder", 0.296, 0.024, 0.453, 0.887, 7e-3, 0.385);
  foley(seat, "barStop", 0.33, -0.06, 0.751, 0.96, 4e-3, 0.088);
  touch(seat, 0.482, -0.034, "socket");
  touch(seat + 46e-5, 0.327, 0.084, "brass");
  pin(seat + 12e-4, 0.364, -0.061, 1.419);
  band(seat, 0.114, 461, 6573, 0.212, -0.083, 0.171, 0.013, 6, 0.24, 0.239);
  band(seat, 0.264, 96, 1407, 0.355, 0.064, -0.133, 0.022, 6, 0.173, 0.193);
  band(seat, 0.631, 22, 176, 0.377, 0, 0.045, 0.017, 6, 0.239, 0.044);
  {
    const s = Math.round(seat * rate2), n = Math.round(rate2 * 0.452);
    let x = 0, v = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate2;
      const k = (31 + 78 * Math.exp(-33 * t) + 18 * Math.exp(-7.6 * t)) * 6.283 / rate2;
      v += (i < 23 ? 0.037 : 0) - k * (x + 0.157 * v);
      x += k * v;
      const y = x * Math.min(1, (n - i) / 320);
      L[s + i] += y;
      R[s + i] += y;
    }
  }
  bed(13.9, 15.23, 43, 216, 0.068, -0.11, 0.19, 0.278, 2.4, 0.73);
  for (const p of [-0.93, 0.93]) {
    bed(13.902, 15.196, 118, 934, 0.058, p * 0.14, p, 0.38, 2.73, 0.602);
    bed(13.966, 15.249, 522, 4849, 0.029, p * 0.37, p, 0.456, 3, 0.671);
    bed(14.126, 15.24, 2094, 8812, 0.011, p * 0.91, p * 0.51, 0.44, 2.23, 0.762);
    for (let j = 0; j < (short ? 11 : 22); j++) {
      const u = random3(), pan = p * (0.29 + 0.71 * u);
      rain(T(14.044 + 0.992 * u), between(5e-3, 0.019), pan);
    }
    bed(14.136, 15.83, 261, 2251, 0.014, p, p * 0.74, 0.407, 2.38, 0.661);
    for (let j = 0; j < (short ? 5 : 9); j++) {
      const u = random3(), pan = p * between(0.49, 1);
      const t = T(14.19 + 1.131 * u), g = between(0.031, 0.081) * (1 - 0.51 * u);
      touch(t, g, pan, "socket");
      band(t, 0.101, 126, 1689, g * 0.246, pan, pan, 0.037, 5, 0.37, 0.54);
      band(t + between(0.028, 0.076), 0.053, 731, 4607, g * 0.176, pan * 0.92, pan, 0.023, 5, 0.631, 0.798);
    }
  }
  bed(15.04, 16.465, 38, 272, 0.102, 0.17, -0.24, 0.559, 3.2, 1.41);
  bed(15.075, 16.39, 276, 1284, 0.036, -0.48, 0.59, 0.608, 3, 1.78);
  for (const p of [-0.81, 0.81]) {
    bed(15.07, 16.417, 81, 451, 0.063, p * 0.15, p, 0.527, 3, 0.875);
    bed(15.096, 16.36, 576, 2971, 0.022, p * 0.31, p, 0.614, 3, 1.18);
    const end2 = T(61.7);
    for (let t = T(16.172); t < end2; t += between(2.13, 3.79)) {
      const d = Math.min(end2 - t, between(4.56, 6.57));
      band(t, d, 36, between(174, 267), between(0.012, 0.022), p * 0.647, p * 0.21, 0.377, 2, 0.61);
      band(t, d * 0.948, 247, between(794, 1799), between(3e-3, 6e-3), p, -p * 0.39, 0.572, 2, 0.677);
    }
  }
  const flash = T(16.42);
  band(flash, 0.196, 980, 9477, 0.023, 0.59, 0.24, 0.021, 6, 0.167, 0.689);
  band(flash + 9e-3, 0.522, 281, 3428, 0.031, 0.47, -0.61, 0.069, 4, 0.234, 0.54);
  thunder(flash + (short ? 0.067 : 0.147), short ? 1.047 : 2.461, 0.052, 0.588, -0.76);
  for (const [a2, b2, g, p] of [
    [23.49, 28.73, 0.032, 0.78],
    [30.08, 34.31, 0.043, -0.51],
    [38.84, 44.28, 0.029, 0.57],
    [48.53, 54.87, 0.035, -0.67],
    [55.51, 59.86, 0.044, 0.76]
  ]) {
    thunder(T(a2), T(b2) - T(a2), g, p, -p * 0.48);
  }
  drawSeed = 2354748499;
  seed = short ? 2428303853 : 3793206837;
  hinge(T(17.668), 0.172, 0.19);
  stroke(17.802, 18.448, 0.034, -0.14, 0.61, "cable");
  for (let i = 0; i < 12; i++) {
    const u = (i + random3() * 0.38) / 12;
    const p = i % 2 ? 0.757 - u * 0.39 : -0.757 + u * 0.39;
    hinge(T(18.426 + 0.858 * (1 - (1 - u) ** 1.24)), between(0.087, 0.17), p);
  }
  scales(18.914, 19.501, 14, 0.68, -0.38, 0.083);
  blow(18.67, 20.09, 0.056, -0.58, 0.61);
  foley(T(19.55), "blade", 0.104, 0.157, 0.69, 0.731, short ? 0.18 : 0.444, 0.278);
  lock(T(19.55), 0.36, -0.172, 1.31);
  jet(19.61, 20.34, 0.025, 0.1, -0.71);
  jet(21.152, 21.623, 0.026, 0.27, -0.49);
  stroke(21.418, 22.051, 0.028, -0.32, 0.28, "slide");
  touch(T(22.082), 0.182, 0.32, "socket");
  bed(22.267, 22.871, 496, 2013, 0.014, 0.21, -0.51, 0.67, 3, 0.6);
  touch(T(22.744), 0.111, -0.51, "brass");
  hinge(T(22.95), 0.262, -0.38);
  foley(T(22.95), "breech", 0.273, -0.227, 0.898, 0.942, short ? 0.094 : 0.175, 0.249);
  pawl(T(24.572), 0.163, -0.18, 0.712);
  stroke(24.613, 25.158, 0.028, -0.19, -0.56, "slide");
  foley(T(25.158), "detent", 0.207, -0.53, 0.79, 0.9, 0.031, 0.139);
  stroke(25.134, 25.631, 0.03, -0.56, -0.31, "gear");
  scales(25.53, 26.276, 7, -0.176, -0.631, 0.091);
  hinge(T(25.688), 0.168, 0.471);
  blow(25.701, 26.728, 0.063, -0.92, 0.79);
  bed(25.897, 26.307, 1330, 7070, 0.017, 0.76, -0.48, 0.576, 3, 0.44);
  foley(T(26.35), "blade", 0.189, 0.461, 0.719, 0.839, short ? 0.226 : 0.593, short ? 0.309 : 0.535);
  foley(T(26.35), "bolt", 0.201, 0.235, 0.914, 0.89, short ? 0.171 : 0.404, 0.23);
  lock(T(26.35), 0.322, 0.51, 1.11);
  jet(27.962, 28.484, 0.033, -0.23, 0.67);
  stroke(28.258, 29.081, 0.047, 0.44, -0.32, "clutch");
  for (const [t, p, g] of [[28.769, -0.24, 0.128], [29.101, 0.49, 0.162], [29.429, -0.49, 0.194], [29.643, 0.27, 0.214]]) {
    foley(T(t), "girder", 0.544 * g, p, 0.638 + p * 0.226, 0.84, 9e-3, short ? 0.109 : 0.211);
    touch(T(t), g, p, "socket");
    band(T(t), 0.098, 187, 1394, g * 0.237, p, 0.12, 0.027, 5, 0.572, 0.33);
  }
  lock(T(29.75), 0.409, -0.26, 1.52);
  jet(29.79, 30.207, 0.022, -0.29, -0.72);
  hinge(T(31.393), 0.174, 0.41);
  stroke(31.656, 32.457, 0.029, -0.66, 0.16, "gear");
  stroke(32.567, 33.019, 0.022, 0.65, -0.14, "slide");
  touch(T(32.961), 0.131, 0.46, "brass");
  touch(T(33.041), 0.139, -0.52, "brass");
  foley(T(33.15), "blade", 0.133, -0.168, 0.826, 0.808, short ? 0.194 : 0.381, short ? 0.226 : 0.464);
  lock(T(33.15), 0.29, -0.22, 1.13);
  pawl(T(34.85), 0.163, -0.36, 0.85);
  bed(35.077, 36.338, 352, 2148, 0.023, 0.735, -0.8, 0.548, 2, 1.76);
  bed(35.497, 36.521, 2160, 8397, 0.014, 0.61, -0.77, 0.676, 3, 1.22);
  blow(36.094, 36.819, 0.038, 0.8, -0.73);
  foley(T(36.55), "blade", 0.214, -0.398, 0.89, 0.963, short ? 0.261 : 0.524, short ? 0.348 : 0.659);
  foley(T(36.55), "bolt", 0.271, -0.356, 0.796, 1, short ? 0.233 : 0.48, 0.231);
  foley(T(36.55), "steel", 0.058, -0.165, 1.385, 0.924, 0.011, 0.124);
  touch(T(36.55), 0.293, -0.41, "leaf");
  touch(T(36.55) + 0.016, 0.149, -0.31, "brass");
  scales(38.223, 38.694, 7, -0.42, 0.44, 0.092);
  stroke(38.841, 39.303, 0.028, 0.56, -0.37, "slide");
  hinge(T(39.364), 0.146, -0.27);
  jet(39.491, 39.824, 0.018, -0.37, 0.52);
  foley(T(39.95), "snick", 0.188, 0.328, 0.933, 1, short ? 0.086 : 0.107, 0.147);
  pawl(T(39.95), 0.242, 0.24, 0.72);
  pawl(T(41.55), 0.193, -0.37, 0.72);
  touch(T(41.636), 0.127, -0.433, "link");
  chain(41.72, 42.26, -0.45, 0.1, false);
  blow(41.832, 42.329, 0.035, -0.42, 0.18);
  const taut = T(42.28);
  foley(taut, "girder", 0.117, 0.074, 0.956, 0.91, 9e-3, short ? 0.115 : 0.181);
  foley(taut, "haul", 0.216, 0.119, 0.814, 0.933, T(42.28) - T(41.76), short ? 0.082 : 0.169);
  touch(taut, 0.272, 0.114, "link");
  touch(taut + 3e-3, 0.185, 0.048, "link");
  touch(taut + 7e-3, 0.163, -0.23, "brass");
  band(taut, 0.116, 141, 1598, 0.072, 0.15, -0.17, 0.018, 5, 0.481, 0.494);
  band(taut + 4e-3, 0.102, 2016, 7022, 0.034, 0.13, -0.29, 0.062, 5, 0.43, 0.663);
  chain(42.45, 43.1, 0.1, -0.34, true);
  stroke(42.515, 43.031, 0.027, 0.24, -0.39, "clutch");
  hinge(T(42.777), 0.156, -0.482);
  blow(42.883, 43.416, 0.043, 0.25, -0.39);
  touch(T(43.132), 0.151, -0.29, "brass");
  const seated = T(43.35);
  foley(seated, "girder", 0.208, 0.179, 0.722, 0.852, 9e-3, short ? 0.228 : 0.32);
  foley(seated, "boltStop", 0.341, 0.222, 0.72, 0.984, short ? 0.061 : 0.105, 0.26);
  foley(seated, "slab", 0.07, 0.11, 1.37, 0.939, 0.015, 0.214);
  touch(seated, 0.372, 0.18, "socket");
  band(seated, 0.174, 86, 924, 0.049, 0.21, -0.13, 0.017, 5, 0.479, 0.416);
  touch(seated + 0.011, 0.188, -0.176, "brass");
  touch(seated + 0.032, 0.137, 0.123, "socket");
  band(seated + 0.032, 0.147, 425, 1704, 0.029, -0.233, 0.08, 0.097, 5, 0.33, 0.27);
  hinge(T(44.982), 0.176, 0.09);
  stroke(45.264, 45.814, 0.026, 0.08, -0.21, "slide");
  bed(45.818, 46.444, 821, 3969, 0.016, -0.03, -0.89, 0.684, 2, 0.75);
  bed(45.966, 46.705, 773, 4179, 0.016, 0.02, 0.86, 0.637, 2, 0.83);
  foley(T(46.484), "blade", 0.148, -0.628, 0.763, 0.824, short ? 0.117 : 0.332, short ? 0.136 : 0.25);
  foley(T(46.75), "blade", 0.173, 0.643, 0.936, 0.868, short ? 0.07 : 0.238, short ? 0.284 : 0.477);
  foley(T(46.484), "snick", 0.181, -0.669, 0.775, 1, short ? 0.137 : 0.193, 0.205);
  foley(T(46.75), "boltStop", 0.218, 0.695, 0.948, 0.962, short ? 0.086 : 0.145, 0.206);
  pawl(T(46.484), 0.215, -0.691, 0.83);
  pawl(T(46.75), 0.231, 0.67, 0.89);
  jet(48.371, 48.759, 0.024, 0.51, -0.39);
  for (const [a2, b2, p] of [[48.714, 49.224, -0.64], [49.141, 49.773, 0.23], [49.706, 50.15, 0.61]]) {
    scales(a2, b2, 6, -p * 0.38, p, 0.083);
    foley(T(b2), "boltStop", 0.116, p, 0.864 + 0.198 * p, 1, short ? 0.065 : 0.121, 0.154);
    pawl(T(b2), 0.218, p, 0.68);
  }
  stroke(51.79, 52.338, 0.032, -0.59, 0.51, "cable");
  for (const [a2, b2, p] of [[52.317, 52.701, -0.48], [52.754, 53.142, 0.47], [53.198, 53.55, -0.27]]) {
    jet(a2, b2, 0.025, p * 0.39, p);
    foley(T(b2), "breech", 0.184, p, 0.756 - 0.151 * p, 0.971, short ? 0.074 : 0.185, short ? 0.126 : 0.23);
    hinge(T(b2), 0.227, p);
  }
  foley(T(53.55), "blade", 0.133, -0.239, 0.638, 0.812, short ? 0.085 : 0.279, short ? 0.212 : 0.421);
  blow(53.206, 54.117, 0.091, 0.91, -0.87);
  stroke(55.164, 55.816, 0.037, 0.69, -0.43, "clutch");
  lock(T(55.86), 0.249, -0.49, 1.22);
  jet(56.031, 56.482, 0.032, -0.3, 0.51);
  foley(T(56.27), "bolt", 0.292, -0.372, 0.811, 0.918, short ? 0.123 : 0.289, short ? 0.124 : 0.232);
  stroke(56.431, 56.906, 0.037, -0.33, 0.41, "gear");
  lock(T(56.95), 0.39, 0.203, 1.309);
  seed = short ? 1587105808 : 4108496425;
  bed(56.817, 59.609, 30, 123, 0.123, -0.12, 0.18, 0.951, 4, 1.64);
  bed(57.112, 59.602, 159, 956, 0.056, 0.74, -0.52, 0.909, 3, 2.84);
  bed(57.55, 59.603, 560, 3874, 0.025, -0.65, 0.41, 0.89, 3, 1.86);
  stroke(57.033, 59.55, 0.032, -0.43, 0.57, "cable");
  for (let j = 0; j < (short ? 15 : 41); j++) {
    const u = 1 - random3() ** 1.66;
    band(T(57.32 + 2.241 * u), between(0.017, 0.081), 1401, 8743, between(8e-3, 0.038), span() * 0.78, 0.08, 0.09, 5, 0.372, 0.79);
  }
  const fire = T(59.76);
  muzzle(fire, 1.207);
  thunder(T(60.146), T(61.695) - T(60.146), 0.132, -0.67, 0.8);
  for (const p of [-0.92, 0.92]) {
    bed(59.858, 60.944, 144, 1485, 0.052, p * 0.18, p, 0.369, 3, 1.674);
    bed(60.116, 61.452, 813, 5144, 0.024, p * 0.066, p, 0.282, 3, 0.674);
  }
  function storm(at, energy2, side, speed2, lag, far = false) {
    const time = T(at) + lag;
    if (!far) {
      const ridge = at === 19.55 || at === 33.15 || at === 46.75 || at === 56.95;
      const dark = at === 39.95 || at === 26.35;
      foley(time, ridge ? "echo" : "boltAir", (ridge ? 0.449 : dark ? 0.428 : 0.539) * energy2, side * 0.75, speed2, ridge ? 0.58 : 0.823, 0.025, short ? 0.938 : 2.17);
      foley(time + (ridge ? 9e-3 : 0.031), "rip", (ridge ? 0.134 : 0.219) * energy2, side * 0.43, (dark ? 0.8 : 0.641) * speed2, 0.64, 0.017, short ? 0.48 : 0.828);
    }
    foley(time + (far ? 0 : 0.052), "thunder", energy2 * (far ? 0.57 : 0.35), side * 0.36, 0.983 * speed2, 0.54, 0.061, short ? 1.21 : 2.671);
    foley(time + (short ? 0.108 : 0.268), "rolling", energy2 * 0.236, -side * 0.627, speed2 * 0.93, 0.42, 0.12, short ? 1.33 : 2.624);
  }
  storm(5.19, 0.125, -0.54, 0.921, short ? 0.123 : 0.231, true);
  const weight = [1, 0.439, 0.647, 0.453, 0.518, 0.452, 0.774, 0.488];
  const speed = [0.996, 0.72, 0.852, 1.071, 0.741, 0.986, 0.795, 0.957];
  for (const [j, t] of strokes.entries()) {
    storm(
      t,
      weight[j],
      [-0.23, 0.63, -0.61, 0.58, -0.46, 0.42, -0.604, -0.39][j],
      speed[j],
      j === 0 ? 0.038 : (short ? 0.047 : 0.085) + 0.014 * (j % 3)
    );
  }
  foley(seat + 3e-3, "boltAir", 0.432, 5e-3, 0.696, 0.699, 4e-3, short ? 0.92 : 1.494);
  foley(seat + 0.016, "thunder", 0.359, -0.19, 0.876, 0.57, 0.015, short ? 1.066 : 1.983);
  foley(T(14.365), "surf", 0.183, 0.021, short ? 1.11 : 0.868, 0.991, T(14.365) - seat, short ? 0.796 : 1.452);
  foley(T(14.32), "talus", 0.104, -0.807, 0.904, 0.822, T(14.32) - T(14.078), short ? 0.704 : 1.137);
  foley(T(14.535), "rubble", 0.082, 0.781, 0.779, 0.913, 0.113, short ? 0.598 : 1.163);
  foley(T(60.13) + 0.029, "boltAir", 0.259, 0.39, 0.886, 0.864, 0.016, short ? 0.683 : 1.228);
  const clearing = T(60.3), clear = T(61.7);
  for (let i = Math.round(clearing * rate2); i < count; i++) {
    const gain = 1 - smooth((i / rate2 - clearing) / (clear - clearing));
    L[i] *= gain;
    R[i] *= gain;
  }
  for (const p of [-0.786, 0.786]) {
    bed(60.31, 64.58, 217, 1281, 0.0122, p * 0.24, p, 0.342, 2.07, 1.31);
    bed(60.687, 64.77, 1082, 5968, 48e-4, p * 0.74, -p * 0.31, 0.341, 2.19, 0.844);
    bed(61.324, 68, 96, 446, 81e-4, p * 0.85, p * 0.17, 0.469, 1.62, 0.854);
  }
  stroke(60.591, 61.724, 0.033, 0.61, -0.65, "cable");
  stroke(61.123, 62.426, 0.034, -0.58, 0.16, "gear");
  jet(61.838, 62.53, 0.026, 0.13, 0.77);
  for (let j = 0; j < 7; j++) pawl(T(60.79 + 1.526 * random3()), between(0.066, 0.154), span() * 0.63, 0.84);
  lock(T(62.45), 0.259, 0.117, 1.12);
  bed(62.501, contactTime - 0.074, 87, 443, 0.014, 0.16, -0.09, 0.417, 3.2, 1.04);
  bed(62.633, contactTime - 0.024, 347, 2648, 6e-3, -0.24, 0.05, 0.446, 3.6, 0.754);
  const hit = T(contactTime);
  waterContact(hit, true);
  band(hit + 0.014, 0.153, 640, 3490, 6e-3, 0.16, 0.073, 0.051, 5, 0.65);
  for (const p of [-0.72, 0.72]) {
    bed(contactTime - 0.52, 68, 137, 789, 79e-4, p, p * 0.46, 0.328, 2, 0.816);
    bed(contactTime + 0.017, 68, 729, 3953, 49e-4, p * 0.11, p, 0.192, 2, 0.737);
  }
  const A = new Float32Array(4493), B = new Float32Array(7393), C = new Float32Array(9907);
  const low = T(13.06), high = T(13.8), inhale = T(59.57), end = duration - (short ? 0.044 : 0.12);
  let a = 0, b = 0, c = 0, hL = 0, hR = 0, lL = 0, lR = 0;
  for (let i = 0; i < count; i++) {
    const t = i / rate2;
    a += 0.29 * (A[i % 4493] - a);
    b += 0.23 * (B[i % 7393] - b);
    c += 0.18 * (C[i % 9907] - c);
    A[i % 4493] = L[i] + 0.21 * (b - c);
    B[i % 7393] = R[i] + 0.22 * (c + a);
    C[i % 9907] = (L[i] + R[i]) * 0.5 + 0.19 * (a - b);
    const pause = t < low - 0.066 || t > high ? 0 : smooth((t - low + 0.066) / 0.088) * smooth((high - t) / 0.018);
    const draw = t < inhale - 0.05 || t > fire ? 0 : smooth((t - inhale + 0.05) / 0.056) * smooth((fire - t) / 0.028);
    const k = 1 - 0.982 * pause - 0.864 * draw;
    const g = (1 - 0.808 * pause - 0.76 * draw) * smooth(t * 2.49) * smooth((end - t) / (short ? 0.826 : 1.387));
    const wall = t < seat || t > seat + 0.74 ? 1 : 0.164 + 0.836 * smooth((t - seat - 0.328) / 0.412);
    lL += k * (L[i] + wall * (0.108 * b + 0.079 * c) - lL);
    lR += k * (R[i] + wall * (0.121 * a + 0.071 * c) - lR);
    hL += 383e-5 * (lL - hL);
    hR += 383e-5 * (lR - hR);
    L[i] = 0.85 * Math.tanh(g * 1.326 * (lL - hL));
    R[i] = 0.85 * Math.tanh(g * 1.326 * (lR - hR));
  }
  for (const ch of [L, R]) {
    const start2 = Math.round((fire - 6e-3) * rate2), end2 = Math.round((fire + 0.24) * rate2);
    let prev = ch[start2 - 1];
    for (let i = start2; i < end2; i++) {
      const x = ch[i], w = 0.16 * smooth((i - start2) / 160) * smooth((end2 - i) / 1728);
      ch[i] = x + w * (prev + ch[i + 1] - 2 * x);
      prev = x;
    }
  }
  return [L, R];
}
