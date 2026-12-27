import * as THREE from 'three';

/* ============================================================
   Deterministic procedural texture atelier
   ============================================================ */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  return { canvas, ctx };
}

function finishTexture(texture, renderer, { srgb = false, repeat = null, anisotropy = true } = {}) {
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  else texture.colorSpace = THREE.NoColorSpace;
  if (anisotropy) texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  if (repeat) texture.repeat.set(repeat[0], repeat[1]);
  texture.needsUpdate = true;
  return texture;
}

function makeBrushedTexture(renderer, size = 1024, seed = 11) {
  const random = mulberry32(seed);
  const { canvas, ctx } = canvas2d(size, size);
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(0, 0, size, size);

  // Long, directional polishing marks.
  for (let i = 0; i < 3600; i += 1) {
    const y = random() * size;
    const x = random() * size * 0.45;
    const length = size * (0.2 + random() * 0.9);
    const value = Math.round(90 + random() * 115);
    ctx.strokeStyle = `rgba(${value},${value},${value},${0.055 + random() * 0.22})`;
    ctx.lineWidth = random() < 0.9 ? 0.6 : 1.35;
    ctx.beginPath();
    ctx.moveTo(x, y + (random() - 0.5) * 1.2);
    ctx.lineTo(x + length, y + (random() - 0.5) * 1.2);
    ctx.stroke();
  }

  // Sparse deeper scratches retain a hand-finished feel.
  for (let i = 0; i < 90; i += 1) {
    const y = random() * size;
    const value = 52 + Math.round(random() * 25);
    ctx.strokeStyle = `rgba(${value},${value},${value},${0.1 + random() * 0.15})`;
    ctx.lineWidth = 0.5 + random() * 0.8;
    ctx.beginPath();
    ctx.moveTo(random() * size * 0.5, y);
    ctx.lineTo(random() * size, y + (random() - 0.5) * 4);
    ctx.stroke();
  }

  // Ultrafine grain so polished metal has micro-contrast under the studio lights.
  const image = ctx.getImageData(0, 0, size, size);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = (random() - 0.5) * 12;
    data[i] = Math.max(0, Math.min(255, data[i] + noise));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  return finishTexture(texture, renderer, { repeat: [0.16, 0.16] });
}

function makePerlageTexture(renderer, size = 768, seed = 207) {
  const random = mulberry32(seed);
  const { canvas, ctx } = canvas2d(size, size);
  ctx.fillStyle = '#6f6f6f';
  ctx.fillRect(0, 0, size, size);

  const step = size / 11;
  for (let row = -1; row < 13; row += 1) {
    for (let col = -1; col < 13; col += 1) {
      const cx = col * step + (row % 2 ? step * 0.5 : 0);
      const cy = row * step * 0.82;
      const r = step * (0.34 + random() * 0.1);
      const value = Math.round(118 + random() * 45);
      const gradient = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, 0, cx, cy, r);
      gradient.addColorStop(0, `rgba(${value + 20},${value + 20},${value + 20},0.55)`);
      gradient.addColorStop(0.72, `rgba(${value},${value},${value},0.26)`);
      gradient.addColorStop(1, 'rgba(45,45,45,0.12)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(215,215,215,${0.055 + random() * 0.04})`;
      ctx.lineWidth = 0.55;
      for (let a = 0; a < 4; a += 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (0.35 + a * 0.16), 0.4 + random(), 2.1 + random() * 2.6);
        ctx.stroke();
      }
    }
  }

  ctx.globalAlpha = 0.15;
  for (let i = 0; i < 5000; i += 1) {
    const v = random() > 0.5 ? 220 : 40;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(random() * size, random() * size, 0.6, 0.6);
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  return finishTexture(texture, renderer, { repeat: [0.19, 0.19] });
}

function makeGenevaTexture(renderer, size = 768, seed = 301) {
  const random = mulberry32(seed);
  const { canvas, ctx } = canvas2d(size, size);
  ctx.fillStyle = '#767676';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-0.64);
  ctx.translate(-size, -size);

  const stripeWidth = size * 0.135;
  for (let x = -size; x < size * 3; x += stripeWidth) {
    const gradient = ctx.createLinearGradient(x, 0, x + stripeWidth, 0);
    gradient.addColorStop(0, 'rgba(38,38,38,0.36)');
    gradient.addColorStop(0.15, 'rgba(205,205,205,0.27)');
    gradient.addColorStop(0.44, 'rgba(156,156,156,0.08)');
    gradient.addColorStop(0.7, 'rgba(228,228,228,0.21)');
    gradient.addColorStop(1, 'rgba(46,46,46,0.34)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, -size, stripeWidth, size * 5);

    // Fine Côtes de Genève hairlines.
    for (let i = 0; i < 34; i += 1) {
      const lineX = x + (i / 34) * stripeWidth + (random() - 0.5) * 1.3;
      ctx.strokeStyle = `rgba(${random() > 0.45 ? 240 : 25},${random() > 0.45 ? 240 : 25},${random() > 0.45 ? 240 : 25},${0.025 + random() * 0.045})`;
      ctx.lineWidth = 0.5 + random() * 0.5;
      ctx.beginPath();
      ctx.moveTo(lineX, -size);
      ctx.lineTo(lineX + (random() - 0.5) * 3, size * 4);
      ctx.stroke();
    }
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  return finishTexture(texture, renderer, { repeat: [0.18, 0.18] });
}

function makeLeatherTexture(renderer, size = 512, seed = 814) {
  const random = mulberry32(seed);
  const { canvas, ctx } = canvas2d(size, size);
  const image = ctx.createImageData(size, size);
  const data = image.data;

  // Jittered-cell Worley pattern produces natural pebbled calf leather.
  const grid = 22;
  const cell = size / grid;
  const points = new Float32Array(grid * grid * 2);
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      const index = (y * grid + x) * 2;
      points[index] = (x + 0.1 + random() * 0.8) * cell;
      points[index + 1] = (y + 0.1 + random() * 0.8) * cell;
    }
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const gx = Math.floor(x / cell);
      const gy = Math.floor(y / cell);
      let nearest = 1e12;
      let second = 1e12;
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const pxx = (gx + ox + grid) % grid;
          const pyy = (gy + oy + grid) % grid;
          const idx = (pyy * grid + pxx) * 2;
          const dx = x - points[idx];
          const dy = y - points[idx + 1];
          const dist = dx * dx + dy * dy;
          if (dist < nearest) {
            second = nearest;
            nearest = dist;
          } else if (dist < second) {
            second = dist;
          }
        }
      }
      const edge = Math.sqrt(second) - Math.sqrt(nearest);
      const crease = Math.min(1, Math.max(0, edge / (cell * 0.38)));
      const fine = (random() - 0.5) * 24;
      const value = Math.round(102 + crease * 112 + fine);
      const i = (y * size + x) * 4;
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // Distinct pores add scale to the grain.
  for (let i = 0; i < 2600; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const r = 0.35 + random() * 1.15;
    ctx.strokeStyle = `rgba(32,32,32,${0.08 + random() * 0.14})`;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (0.6 + random()), r * 0.55, random() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  return finishTexture(texture, renderer, { repeat: [0.62, 0.72] });
}

function makeLeatherAlbedo(renderer, sourceCanvas, repeat) {
  const size = sourceCanvas.width;
  const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  const source = srcCtx.getImageData(0, 0, size, size).data;
  const { canvas, ctx } = canvas2d(size, size);
  const image = ctx.createImageData(size, size);
  const out = image.data;
  for (let i = 0; i < source.length; i += 4) {
    const h = source[i] / 255;
    // Indigo leather, with darker valleys between the scales.
    out[i] = 7 + h * 19;
    out[i + 1] = 9 + h * 24;
    out[i + 2] = 12 + h * 35;
    out[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

function makeHDRStudioEnvironment(renderer) {
  // A HDR environment gives metal its contrast: a handful of bright softboxes
  // against near black, rather than an evenly lit room. PMREM is generated from
  // an actual scene so the softboxes can carry values well above 1.0.
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x020305);

  const size = 512;
  const panelCanvas = document.createElement('canvas');
  panelCanvas.width = size;
  panelCanvas.height = size;
  const pctx = panelCanvas.getContext('2d');
  const c = size / 2;
  const edge = pctx.createRadialGradient(c, c, size * 0.08, c, c, size * 0.62);
  edge.addColorStop(0, 'rgba(255,255,255,1)');
  edge.addColorStop(0.55, 'rgba(255,255,255,0.92)');
  edge.addColorStop(0.82, 'rgba(255,255,255,0.34)');
  edge.addColorStop(1, 'rgba(255,255,255,0)');
  pctx.fillStyle = edge;
  pctx.fillRect(0, 0, size, size);
  // A softer, elongated falloff towards the top and bottom.
  pctx.globalCompositeOperation = 'destination-in';
  const vertical = pctx.createLinearGradient(0, 0, 0, size);
  vertical.addColorStop(0, 'rgba(0,0,0,0)');
  vertical.addColorStop(0.13, 'rgba(0,0,0,1)');
  vertical.addColorStop(0.86, 'rgba(0,0,0,1)');
  vertical.addColorStop(1, 'rgba(0,0,0,0)');
  pctx.fillStyle = vertical;
  pctx.fillRect(0, 0, size, size);
  pctx.globalCompositeOperation = 'source-over';
  const panelTexture = new THREE.CanvasTexture(panelCanvas);
  panelTexture.colorSpace = THREE.SRGBColorSpace;
  panelTexture.needsUpdate = true;

  const panelGeometry = new THREE.PlaneGeometry(1, 1);
  const panels = [];

  function addPanel({
    width,
    height,
    position,
    intensity,
    tint = [1, 1, 1],
    rotation = 0,
    feather = 1,
    map = true,
  }) {
    const color = new THREE.Color(
      tint[0] * intensity,
      tint[1] * intensity,
      tint[2] * intensity,
    );
    const material = new THREE.MeshBasicMaterial({
      color,
      map: map ? panelTexture : null,
      transparent: map,
      opacity: map ? feather : 1,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
      blending: map ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const panel = new THREE.Mesh(panelGeometry, material);
    panel.scale.set(width, height, 1);
    panel.position.set(position[0], position[1], position[2]);
    panel.lookAt(0, 0, 0);
    panel.rotateZ(rotation);
    envScene.add(panel);
    panels.push(panel);
    return panel;
  }

  // Frontal fill for flat silver surfaces facing the main camera hemisphere.
  addPanel({ width: 36, height: 58, position: [12, 11, 48], intensity: 1.75, tint: [1.0, 0.96, 0.9] });
  addPanel({ width: 2.3, height: 52, position: [0.5, 11, 50], intensity: 7.5, tint: [1.0, 0.98, 0.94] });
  addPanel({ width: 19, height: 34, position: [-27, 22, 34], intensity: 4.2, tint: [1.0, 0.93, 0.82], rotation: -0.19 });
  addPanel({ width: 8, height: 40, position: [44, 8, 8], intensity: 4.2, tint: [0.82, 0.9, 1.0] });
  addPanel({ width: 1.2, height: 35, position: [38, 9, 18], intensity: 8.5, tint: [0.9, 0.95, 1.0], rotation: 0.15 });
  addPanel({ width: 32, height: 48, position: [-7, 13, -50], intensity: 2.3, tint: [0.84, 0.9, 1.0] });
  addPanel({ width: 2.2, height: 41, position: [-4, 10, -50], intensity: 6.8, tint: [0.9, 0.94, 1.0] });
  addPanel({ width: 5, height: 33, position: [27, 7, -39], intensity: 4.2, tint: [1.0, 0.86, 0.7], rotation: 0.3 });
  addPanel({ width: 43, height: 15, position: [0, 50, 2], intensity: 1.4, tint: [1.0, 0.98, 0.94] });
  addPanel({ width: 1.1, height: 37, position: [-20, 20, 38], intensity: 6.5, tint: [1.0, 0.94, 0.84], rotation: -0.1 });
  addPanel({ width: 20, height: 10, position: [-28, -20, 18], intensity: 0.9, tint: [1.0, 0.9, 0.78] });
  addPanel({ width: 1.8, height: 21, position: [22, 18, -30], intensity: 5.0, tint: [0.82, 0.9, 1.0], rotation: 0.2 });
  addPanel({ width: 18, height: 20, position: [-14, 34, 17], intensity: 1.5, tint: [1.0, 0.94, 0.85] });

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const target = pmrem.fromScene(envScene, 0.025, 0.1, 120);
  pmrem.dispose();
  panelTexture.dispose();
  panelGeometry.dispose();
  panels.forEach((panel) => panel.material.dispose());
  envScene.clear();
  return target.texture;
}


function makeChapterTexture(renderer) {
  const size = 2048;
  const { canvas, ctx } = canvas2d(size, size);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(234,233,227,0.72)';
  ctx.lineCap = 'butt';

  const outer = size * 0.482;
  const inner = size * 0.402;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(0, 0, outer, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, inner, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 300; i += 1) {
    const angle = (i / 300) * Math.PI * 2;
    const major = i % 25 === 0;
    const mid = i % 5 === 0;
    const length = major ? size * 0.047 : mid ? size * 0.028 : size * 0.014;
    const width = major ? 4.1 : mid ? 2.3 : 1.2;
    const rOuter = outer - size * 0.008;
    ctx.strokeStyle = major
      ? 'rgba(245,244,238,0.9)'
      : mid
        ? 'rgba(235,234,228,0.62)'
        : 'rgba(235,234,228,0.4)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * rOuter, Math.sin(angle) * rOuter);
    ctx.lineTo(Math.cos(angle) * (rOuter - length), Math.sin(angle) * (rOuter - length));
    ctx.stroke();
  }

  // Minute numerals are pad printed on the inner rail.
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#f2e4c8';
  ctx.font='500 48px "Avenir Next",sans-serif';
  for(let i=0;i<12;i++){
    ctx.save();
    ctx.rotate(i*Math.PI/6);
    ctx.fillText(String(i*5 || 60).padStart(2,'0'),0,-size*.421);
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

function makeTextTexture(renderer, {
  title = 'AURELIS',
  subtitle = 'GENÈVE',
  footer = '',
  width = 1024,
  height = 320,
  color = 'rgba(230,226,216,0.92)',
  letterSpacing = 18,
  align = 'center',
  italic = false,
} = {}) {
  const { canvas, ctx } = canvas2d(width, height);
  ctx.clearRect(0, 0, width, height);
  const cx = align === 'center' ? width / 2 : 24;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `${italic ? 'italic ' : ''}400 ${Math.round(height * 0.33)}px "Bodoni 72", Didot, Georgia, serif`;
  ctx.letterSpacing = `${letterSpacing}px`;
  ctx.fillText(title, cx, height * 0.37);
  if (subtitle) {
    ctx.font = `400 ${Math.round(height * 0.1)}px "Avenir Next", "Helvetica Neue", sans-serif`;
    ctx.letterSpacing = `${Math.round(letterSpacing * 0.8)}px`;
    ctx.fillStyle = 'rgba(214,201,178,0.64)';
    ctx.fillText(subtitle, cx, height * 0.64);
  }
  if (footer) {
    ctx.font = `400 ${Math.round(height * 0.064)}px "Avenir Next", "Helvetica Neue", sans-serif`;
    ctx.letterSpacing = `${Math.round(letterSpacing * 0.55)}px`;
    ctx.fillStyle = 'rgba(230,226,216,0.34)';
    ctx.fillText(footer, cx, height * 0.82);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

function makeHaloTexture(renderer) {
  const size = 1024;
  const { canvas, ctx } = canvas2d(size, size);
  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center * 0.92, 5, center, center, center * 0.98);
  gradient.addColorStop(0, 'rgba(240,220,187,0.52)');
  gradient.addColorStop(0.16, 'rgba(184,153,110,0.27)');
  gradient.addColorStop(0.46, 'rgba(110,131,152,0.19)');
  gradient.addColorStop(0.72, 'rgba(64,82,100,0.085)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

function makeDustTexture(renderer) {
  const size = 64;
  const { canvas, ctx } = canvas2d(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,250,238,1)');
  g.addColorStop(0.28, 'rgba(255,247,229,0.7)');
  g.addColorStop(1, 'rgba(255,245,225,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/* ============================================================
   Material library
   ============================================================ */

export function createMaterials(renderer) {
  const brushedMap = makeBrushedTexture(renderer);
  const perlageMap = makePerlageTexture(renderer);
  const genevaMap = makeGenevaTexture(renderer);
  const leatherMap = makeLeatherTexture(renderer);
  const leatherAlbedo = makeLeatherAlbedo(renderer, leatherMap.image, [0.62, 0.72]);
  const chapterMap = makeChapterTexture(renderer);
  const haloMap = makeHaloTexture(renderer);
  const dustMap = makeDustTexture(renderer);
  const environment = makeHDRStudioEnvironment(renderer);

  const silverFace = new THREE.MeshPhysicalMaterial({
    name: 'Rhodium · brushed',
    color: 0xb9c6ce,
    metalness: 0.9,
    roughness: 0.3,
    roughnessMap: brushedMap,
    bumpMap: brushedMap,
    bumpScale: 0.024,
    envMapIntensity: 1.05,
    clearcoat: 0.06,
    clearcoatRoughness: 0.32,
  });

  const silverEdge = new THREE.MeshPhysicalMaterial({
    name: 'Rhodium · hand-polished',
    color: 0xf2f3f3,
    metalness: 1,
    roughness: 0.05,
    envMapIntensity: 1.25,
    clearcoat: 0.15,
    clearcoatRoughness: 0.05,
  });

  const silverSatin = new THREE.MeshPhysicalMaterial({
    name: 'Rhodium · satin',
    color: 0xc7cbce,
    metalness: 0.9,
    roughness: 0.36,
    roughnessMap: brushedMap,
    bumpMap: brushedMap,
    bumpScale: 0.015,
    envMapIntensity: 0.9,
    clearcoat: 0.05,
  });

  const polished = new THREE.MeshPhysicalMaterial({
    name: 'Cold-polished steel',
    color: 0xf4f5f5,
    metalness: 1,
    roughness: 0.027,
    envMapIntensity: 1.4,
    clearcoat: 0.25,
    clearcoatRoughness: 0.03,
  });

  const darkSteel = new THREE.MeshPhysicalMaterial({
    name: 'Black-polished steel',
    color: 0x41464a,
    metalness: 1,
    roughness: 0.14,
    roughnessMap: brushedMap,
    envMapIntensity: 1.35,
    clearcoat: 0.25,
  });

  const bluedSteel = new THREE.MeshPhysicalMaterial({
    name: 'Flame-blued steel',
    color: 0x214c7a,
    metalness: 1,
    roughness: 0.13,
    envMapIntensity: 1.55,
    clearcoat: 0.36,
    clearcoatRoughness: 0.1,
  });

  const gold = new THREE.MeshPhysicalMaterial({
    name: 'Warm gold chaton',
    color: 0xf3b375,
    metalness: 0.9,
    roughness: 0.3,
    envMapIntensity: 1.3,
    clearcoat: 0.08,
  });

  const ruby = new THREE.MeshPhysicalMaterial({
    name: 'Magenta ruby jewel',
    color: 0x9d1335,
    metalness: 0.03,
    roughness: 0.26,
    clearcoat: 0.4,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.24,
    emissive: 0x6c0418,
    emissiveIntensity: 0.8,
    ior: 1.76,
    specularIntensity: 0.65,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xe00050),
    sheenRoughness: 0.4,
  });

  const rubyAccent = new THREE.MeshBasicMaterial({
    name: 'Ruby cabochon accent',
    color: 0xa40043,
    toneMapped: true,
  });

  const springSteel = new THREE.MeshPhysicalMaterial({
    name: 'Tempered mainspring',
    color: 0x687079,
    metalness: 1,
    roughness: 0.23,
    envMapIntensity: 1.25,
    clearcoat: 0.22,
  });

  const leather = new THREE.MeshPhysicalMaterial({
    name: 'Black alligator leather',
    color: 0xffffff,
    map: leatherAlbedo,
    metalness: 0,
    bumpMap: leatherMap, bumpScale: .17, roughness: .53, ior: 1.49,
    specularIntensity: .5, envMapIntensity: .72, clearcoat:.055, clearcoatRoughness:.46,
    sheen:.12, sheenColor:new THREE.Color(0x5c6876), sheenRoughness:.76,
  });

  const leatherEdge = new THREE.MeshPhysicalMaterial({
    name: 'Leather edge paint',
    color: 0x171c26,
    metalness: 0,
    roughness: 0.34,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.55,
  });

  const stitching = new THREE.MeshStandardMaterial({
    name: 'Ivory saddle stitch',
    color: 0xbba280,
    metalness: 0,
    roughness: 0.78,
    envMapIntensity: 0.3,
  });

  const gasket = new THREE.MeshPhysicalMaterial({
    name: 'Viton gasket',
    color: 0x17100d,
    metalness: 0,
    roughness: 0.4,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.4,
  });

  const blackEnamel = new THREE.MeshPhysicalMaterial({
    name: 'Black grand feu enamel',
    color: 0x050506,
    metalness: 0.1,
    roughness: 0.17,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.7,
  });

  const caseSteel = new THREE.MeshStandardMaterial({
    name: 'Palladium case', color:0xbec8d4, metalness:.91, roughness:.23,
    roughnessMap:brushedMap, envMapIntensity:1.18,
  });

  const sapphireCrystal = new THREE.MeshPhysicalMaterial({
    name: 'AR-coated sapphire crystal',
    color: 0xeaf3ff,
    metalness: 0.14,
    roughness: 0.008,
    transmission: 0,
    transparent: true,
    opacity: .034,
    thickness: 0.4,
    ior: 1.77,
    clearcoat: 1,
    clearcoatRoughness: 0.008,
    envMapIntensity: 2.1,
    specularIntensity: 1.25,
    iridescence: 0.2,
    iridescenceIOR: 1.34,
    iridescenceThicknessRange: [170, 300],
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const sapphireCrystalEdge = new THREE.MeshPhysicalMaterial({
    name: 'Polished sapphire bevel',
    color: 0xdcecff,
    metalness: 0.35,
    roughness: 0.015,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.01,
    envMapIntensity: 2.4,
    ior: 1.77,
    specularIntensity: 1.35,
    iridescence: 0.24,
    iridescenceIOR: 1.36,
    iridescenceThicknessRange: [150, 300],
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const chapterPrint = new THREE.MeshBasicMaterial({
    name: 'Chapter ring printing',
    map: chapterMap,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    opacity: 0.95,
  });

  const makeFaceMaterial = (map, tint = 0xc7cacc, roughness = 0.29) => new THREE.MeshPhysicalMaterial({
    name: 'Rhodium · decorated',
    color: tint,
    metalness: 0.9,
    roughness,
    roughnessMap: map,
    bumpMap: map,
    bumpScale: 0.055,
    envMapIntensity: 1.02,
    clearcoat: 0.12,
    clearcoatRoughness: 0.3,
  });

  const plateMaterial = makeFaceMaterial(perlageMap, 0x26374d, 0.5);
  const bridgeMaterial = makeFaceMaterial(genevaMap, 0x8196a9, 0.49);
  const bridgeEdge = silverEdge.clone();
  bridgeEdge.name = 'Bridge anglage';

  const labelMaterial = (options) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(renderer, options),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    opacity: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  return {
    maps: {
      brushedMap,
      perlageMap,
      genevaMap,
      leatherMap,
      chapterMap,
      haloMap,
      dustMap,
    },
    environment,
    silverFace,
    silverEdge,
    silverSatin,
    polished,
    darkSteel,
    bluedSteel,
    gold,
    ruby,
    rubyAccent,
    springSteel,
    leather,
    leatherEdge,
    stitching,
    gasket,
    blackEnamel,
    caseSteel,
    sapphireCrystal,
    sapphireCrystalEdge,
    chapterPrint,
    plateMaterial,
    bridgeMaterial,
    bridgeEdge,
    labelMaterial,
    studioEnvironmentTexture: environment,
    createSapphire: () => sapphireCrystal,
    createFacePair: (kind = 'silver') => {
      if (kind === 'dark') {
        return [darkSteel.clone(), polished.clone()];
      }
      if (kind === 'spring') {
        return [springSteel.clone(), polished.clone()];
      }
      const face = silverFace.clone();
      const edge = silverEdge.clone();
      face.name = `${kind} face`;
      edge.name = `${kind} polished flanks`;
      return [face, edge];
    },
  };
}

export function disposeMaterials(materials) {
  Object.values(materials).forEach((value) => {
    if (value && value.isMaterial) value.dispose();
    if (value && value.isTexture) value.dispose();
  });
}
