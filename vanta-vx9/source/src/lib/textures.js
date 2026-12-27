import * as THREE from "three";

const TAU = Math.PI * 2;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1013904223);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y, seed = 1) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smooth(x - x0);
  const ty = smooth(y - y0);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

function fbm(x, y, seed = 1, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

function canvasOf(size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function makeTexture(canvas, { srgb = false, repeat = false, anisotropy = 8 } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = anisotropy;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  else texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function heightToNormal(height, size, strength) {
  const canvas = canvasOf(size);
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const data = image.data;

  for (let y = 0; y < size; y++) {
    const yUp = (y - 1 + size) % size;
    const yDown = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xLeft = (x - 1 + size) % size;
      const xRight = (x + 1) % size;
      const dx = height[y * size + xRight] - height[y * size + xLeft];
      const dy = height[yDown * size + x] - height[yUp * size + x];
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * size + x) * 4;
      data[i] = (nx * 0.5 + 0.5) * 255;
      data[i + 1] = (ny * 0.5 + 0.5) * 255;
      data[i + 2] = (nz * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas;
}

function heightToRoughness(height, size, low = 0.62, high = 1) {
  const canvas = canvasOf(size);
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let i = 0; i < height.length; i++) {
    const v = low + (high - low) * height[i];
    const c = Math.max(0, Math.min(255, Math.round(v * 255)));
    const p = i * 4;
    data[p] = c;
    data[p + 1] = c;
    data[p + 2] = c;
    data[p + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function createBrushedMaps({ circular = false, size = 256, maxAnisotropy = 8 } = {}) {
  const height = new Float32Array(size * size);
  const random = mulberry32(circular ? 91 : 17);
  const center = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h;
      if (circular) {
        const dx = x - center;
        const dy = y - center;
        const r = Math.hypot(dx, dy);
        const theta = Math.atan2(dy, dx);
        h =
          0.5 +
          0.24 * valueNoise(r * 0.17, theta * 5.2, 5) +
          0.13 * valueNoise(r * 0.62, theta * 2.4, 12) +
          0.08 * fbm(x * 0.018, y * 0.018, 29, 3) +
          (random() - 0.5) * 0.035;
      } else {
        h =
          0.5 +
          0.28 * valueNoise(x * 0.015, y * 0.7, 4) +
          0.12 * valueNoise(x * 0.06, y * 2.2, 9) +
          0.1 * fbm(x * 0.02, y * 0.025, 21, 3) +
          (random() - 0.5) * 0.04;
      }
      height[y * size + x] = Math.max(0, Math.min(1, h));
    }
  }

  const normalMap = makeTexture(heightToNormal(height, size, circular ? 3.4 : 2.8), {
    repeat: true,
    anisotropy: maxAnisotropy,
  });
  const roughnessMap = makeTexture(heightToRoughness(height, size, 0.68, 1), {
    repeat: true,
    anisotropy: maxAnisotropy,
  });
  return { normalMap, roughnessMap };
}

export function createCompositeMaps({ size = 256, maxAnisotropy = 8 } = {}) {
  const height = new Float32Array(size * size);
  const random = mulberry32(311);

  // Matte compression-moulded composite: fine orange-peel grain, faint tool
  // marks and broad resin mottling instead of a repeating woven pattern.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const peel =
        0.5 +
        0.055 * valueNoise(x * 0.62, y * 0.62, 7) +
        0.028 * valueNoise(x * 2.1, y * 2.1, 13);
      const tool = 0.012 * Math.sin(y * 0.045 + valueNoise(x * 0.01, y * 0.02, 33) * 4.2);
      const patch = (fbm(x * 0.011, y * 0.011, 61, 3) - 0.5) * 0.03;
      const fleck = (random() - 0.5) * 0.012;
      height[y * size + x] = Math.max(0, Math.min(1, peel + tool + patch + fleck));
    }
  }

  const normalMap = makeTexture(heightToNormal(height, size, 1.15), {
    repeat: true,
    anisotropy: maxAnisotropy,
  });
  const roughnessMap = makeTexture(heightToRoughness(height, size, 0.72, 0.98), {
    repeat: true,
    anisotropy: maxAnisotropy,
  });
  return { normalMap, roughnessMap };
}

export function createCarbonMaps({ size = 256, maxAnisotropy = 8 } = {}) {
  const height = new Float32Array(size * size);
  const random = mulberry32(73);
  const pitch = size / 30;

  // 2x2 twill: alternating two-over-two tows, each tow slightly crowned and
  // with fibres running along its length. Adjacent tows get a small height
  // offset so the weave catches light as direction changes.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / pitch;
      const v = y / pitch;
      const iu = Math.floor(u);
      const iv = Math.floor(v);
      const over = (((iu + iv) % 4) + 4) % 4 < 2;
      const fu = u - iu;
      const fv = v - iv;
      const warp = Math.sin(Math.PI * fu);
      const weft = Math.sin(Math.PI * fv);
      const tow = over ? warp : weft;
      const fibre = over
        ? valueNoise(x * 0.9, y * 0.045, 41) * 0.06
        : valueNoise(x * 0.045, y * 0.9, 47) * 0.06;
      const towTone = ((iu + iv) % 2 === 0 ? 0.012 : -0.012) * (over ? 1 : -1);
      const resin = (random() - 0.5) * 0.02;
      height[y * size + x] = Math.max(0, Math.min(1, 0.36 + tow * 0.3 + fibre + towTone + resin));
    }
  }

  const normalMap = makeTexture(heightToNormal(height, size, 1.55), {
    repeat: true,
    anisotropy: maxAnisotropy,
  });
  const roughnessMap = makeTexture(heightToRoughness(height, size, 0.44, 0.7), {
    repeat: true,
    anisotropy: maxAnisotropy,
  });
  return { normalMap, roughnessMap };
}

export function createMeshTexture({ size = 64 } = {}) {
  const canvas = canvasOf(size);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#6f7a83";
  ctx.lineWidth = 2;
  const pitch = size / 8;
  for (let i = -size; i < size * 2; i += pitch) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  const texture = makeTexture(canvas, { srgb: true, repeat: true });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function createPcbMaps({ size = 512, maxAnisotropy = 8 } = {}) {
  const albedo = canvasOf(size);
  const emissive = canvasOf(size);
  const color = albedo.getContext("2d");
  const glow = emissive.getContext("2d");
  const random = mulberry32(505);

  color.fillStyle = "#0b100e";
  color.fillRect(0, 0, size, size);
  glow.fillStyle = "#000000";
  glow.fillRect(0, 0, size, size);

  const grid = size / 16;

  for (let i = 0; i < 190; i++) {
    const gx = Math.floor(random() * 16);
    const gy = Math.floor(random() * 16);
    let x = (gx + 0.5) * grid;
    let y = (gy + 0.5) * grid;
    const lit = random() > 0.34;
    color.strokeStyle = lit ? "rgba(196,178,120,0.5)" : "rgba(120,132,124,0.32)";
    glow.strokeStyle = lit ? "rgba(255,170,74,0.85)" : "rgba(86,200,255,0.5)";
    color.lineWidth = 2;
    glow.lineWidth = 2;
    const segments = 2 + Math.floor(random() * 4);
    color.beginPath();
    glow.beginPath();
    color.moveTo(x, y);
    glow.moveTo(x, y);
    for (let s = 0; s < segments; s++) {
      if (random() > 0.5) x += (random() > 0.5 ? 1 : -1) * grid * (1 + Math.floor(random() * 2));
      else y += (random() > 0.5 ? 1 : -1) * grid * (1 + Math.floor(random() * 2));
      x = Math.max(grid * 0.5, Math.min(size - grid * 0.5, x));
      y = Math.max(grid * 0.5, Math.min(size - grid * 0.5, y));
      color.lineTo(x, y);
      glow.lineTo(x, y);
    }
    color.stroke();
    glow.stroke();

    color.fillStyle = "rgba(214,196,138,0.75)";
    glow.fillStyle = "rgba(255,196,110,0.9)";
    for (let p = 0; p < 3; p++) {
      const px = Math.max(6, Math.min(size - 6, x + (random() - 0.5) * grid));
      const py = Math.max(6, Math.min(size - 6, y + (random() - 0.5) * grid));
      color.beginPath();
      color.arc(px, py, 4, 0, TAU);
      color.fill();
      glow.beginPath();
      glow.arc(px, py, 4, 0, TAU);
      glow.fill();
    }
  }

  const chips = [
    { x: 0.2, y: 0.22, w: 0.2, h: 0.16 },
    { x: 0.56, y: 0.14, w: 0.13, h: 0.11 },
    { x: 0.16, y: 0.62, w: 0.16, h: 0.19 },
    { x: 0.62, y: 0.6, w: 0.2, h: 0.13 },
    { x: 0.44, y: 0.42, w: 0.09, h: 0.09 },
  ];
  for (const chip of chips) {
    const x = chip.x * size;
    const y = chip.y * size;
    const w = chip.w * size;
    const h = chip.h * size;
    color.fillStyle = "#111517";
    color.fillRect(x, y, w, h);
    color.strokeStyle = "rgba(206,222,214,0.24)";
    color.lineWidth = 3;
    color.strokeRect(x, y, w, h);
    color.fillStyle = "rgba(226,236,230,0.5)";
    color.font = `${Math.round(size * 0.016)}px "SF Mono", Menlo, monospace`;
    color.fillText("VX-9", x + w * 0.12, y + h * 0.62);
    color.fillStyle = "rgba(8,10,9,0.9)";
    const pins = Math.round(w / (size * 0.02));
    for (let p = 0; p < pins; p++) {
      const px = x + (p + 0.5) * (w / pins);
      color.fillRect(px - 2, y - 6, 4, 6);
      color.fillRect(px - 2, y + h, 4, 6);
    }
  }

  for (let i = 0; i < 90; i++) {
    const x = random() * size;
    const y = random() * size;
    const w = 8 + random() * 26;
    const h = 6 + random() * 12;
    color.fillStyle = "rgba(32,38,40,0.9)";
    color.fillRect(x, y, w, h);
    color.fillStyle = "rgba(214,224,218,0.6)";
    color.fillRect(x, y, w * 0.4, 2);
  }

  const map = makeTexture(albedo, { srgb: true, repeat: false, anisotropy: maxAnisotropy });
  const emissiveMap = makeTexture(emissive, {
    srgb: true,
    repeat: false,
    anisotropy: maxAnisotropy,
  });
  return { map, emissiveMap };
}

export function createPropSkinTexture({ width = 256, height = 80 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const base = ctx.createLinearGradient(0, 0, width, 0);
  base.addColorStop(0, "#262b30");
  base.addColorStop(0.5, "#2e343a");
  base.addColorStop(0.8, "#252a2f");
  base.addColorStop(1, "#1b1f23");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // Fine twill under the clear coat: alternating light and shadow diagonals
  // give the blade a readable weave without turning into a printed pattern.
  ctx.save();
  for (let x = -height; x < width + height; x += 8) {
    ctx.strokeStyle = "rgba(150,172,188,0.19)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.26)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 4, 0);
    ctx.lineTo(x + 4 + height, height);
    ctx.stroke();
    ctx.strokeStyle = "rgba(150,172,188,0.11)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + height, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < 520; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? "208,224,234" : "0,0,0"},${0.02 + Math.random() * 0.04})`;
    ctx.fillRect(x, y, 3 + Math.random() * 14, 1);
  }

  const span = ctx.createLinearGradient(0, 0, width, 0);
  span.addColorStop(0, "rgba(255,255,255,0)");
  span.addColorStop(0.7, "rgba(255,255,255,0.03)");
  span.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = span;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 240; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    ctx.fillStyle = `rgba(255,255,255,${0.012 + Math.random() * 0.02})`;
    ctx.fillRect(x, y, 1 + Math.random() * 3, 1);
  }

  // Painted tip band with a fine warning pinstripe, the kind of marking a
  // production blade carries so orientation reads from the ground.
  ctx.fillStyle = "rgba(176,188,196,0.82)";
  ctx.fillRect(width * 0.9, 0, width * 0.055, height);
  ctx.fillStyle = "rgba(206,216,222,0.5)";
  ctx.fillRect(width * 0.898, 0, width * 0.004, height);
  ctx.fillStyle = "rgba(255,138,42,0.6)";
  ctx.fillRect(width * 0.958, 0, width * 0.008, height);
  ctx.fillStyle = "rgba(8,10,12,0.35)";
  ctx.fillRect(width * 0.9, 0, width * 0.004, height);

  ctx.fillStyle = "rgba(222,232,238,0.24)";
  ctx.font = `600 ${Math.round(height * 0.11)}px "SF Mono", Menlo, monospace`;
  ctx.fillText("VX-9", width * 0.62, height * 0.22);
  ctx.fillStyle = "rgba(222,232,238,0.16)";
  ctx.font = `500 ${Math.round(height * 0.055)}px "SF Mono", Menlo, monospace`;
  ctx.fillText("D-90A · CF", width * 0.62, height * 0.31);

  const sheen = ctx.createLinearGradient(0, 0, 0, height);
  sheen.addColorStop(0, "rgba(214,232,244,0.1)");
  sheen.addColorStop(0.35, "rgba(214,232,244,0.015)");
  sheen.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  return makeTexture(canvas, { srgb: true, anisotropy: 8 });
}

export function createSoftDiscTexture(size = 64) {
  const canvas = canvasOf(size);
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.15, "rgba(255,255,255,0.72)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.12)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return makeTexture(canvas, { srgb: false });
}

export function createTextTexture({
  lines,
  width = 256,
  height = 64,
  color = "#dfe9ee",
  font = '"SF Mono", "Menlo", "PingFang SC", monospace',
  align = "center",
} = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  const x = align === "center" ? width / 2 : 44;
  const total = lines.reduce((s, l) => s + (l.size || 48) * 1.5, 0);
  let y = height / 2 - total / 2 + 20;
  for (const line of lines) {
    const size = line.size || 48;
    ctx.font = `${line.weight || 400} ${size}px ${line.font || font}`;
    ctx.letterSpacing = `${line.spacing || 0}px`;
    ctx.globalAlpha = line.opacity ?? 1;
    ctx.fillText(line.text, x, y + size * 0.45);
    y += size * 1.5;
  }
  return makeTexture(canvas, { srgb: true, anisotropy: 8 });
}