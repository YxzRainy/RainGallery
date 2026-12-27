import * as THREE from 'three';
import {
  addMesh, box, rbox, cylinder, torus, tubeFromPoints, clamp01, smoothstep, lerp,
} from '../builders.js';

/* -------------------------------------------------------------------------- */
/*  procedural surface textures                                               */
/* -------------------------------------------------------------------------- */

function makeWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 256;
  const ctx = c.getContext('2d');

  const base = ctx.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0, '#3f2a1b');
  base.addColorStop(0.32, '#67462b');
  base.addColorStop(0.58, '#5a3a23');
  base.addColorStop(0.8, '#6d4a2d');
  base.addColorStop(1, '#382417');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 768, 256);

  // Broad flame figure, the part of the grain that reads first at a distance.
  for (let i = 0; i < 18; i++) {
    const y0 = Math.random() * 256;
    ctx.strokeStyle = `rgba(${32 + Math.random() * 25}, ${17 + Math.random() * 15}, 8, ${0.05 + Math.random() * 0.1})`;
    ctx.lineWidth = 7 + Math.random() * 22;
    ctx.beginPath();
    for (let x = 0; x <= 768; x += 12) {
      const y = y0 + Math.sin(x * (0.003 + Math.random() * 0.004) + i) * (10 + Math.random() * 22);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Tight grain lines.
  for (let i = 0; i < 112; i++) {
    const y0 = (i / 112) * 256 + Math.random() * 4;
    const amp = 1.2 + Math.random() * 5;
    const freq = 0.006 + Math.random() * 0.011;
    const alpha = 0.08 + Math.random() * 0.26;
    ctx.strokeStyle = `rgba(${18 + Math.random() * 24}, ${8 + Math.random() * 14}, 4, ${alpha})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.8;
    ctx.beginPath();
    for (let x = 0; x <= 768; x += 8) {
      const y = y0 + Math.sin(x * freq + i * 1.7) * amp
        + Math.sin(x * freq * 3.1 + i) * amp * 0.28;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Dark pores, tiny checks, and a few knots.
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 768;
    const y = Math.random() * 256;
    ctx.fillStyle = `rgba(18, 9, 5, ${0.08 + Math.random() * 0.3})`;
    ctx.fillRect(x, y, 1 + Math.random() * 9, 0.5 + Math.random() * 1.4);
  }
  for (const [cx, cy, r] of [[200, 94, 14], [560, 186, 10], [430, 52, 7]]) {
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `rgba(24, 12, 6, ${0.1 + i * 0.018})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r + i * 3.5, (r + i * 3.5) * 0.28, 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // A thin shellac sheen, unevenly distributed.
  const sheen = ctx.createLinearGradient(0, 0, 768, 0);
  sheen.addColorStop(0, 'rgba(220,165,105,0)');
  sheen.addColorStop(0.3, 'rgba(220,165,105,0.05)');
  sheen.addColorStop(0.55, 'rgba(220,165,105,0)');
  sheen.addColorStop(0.8, 'rgba(220,165,105,0.04)');
  sheen.addColorStop(1, 'rgba(220,165,105,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 768, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.25, 1);
  tex.anisotropy = 8;
  return tex;
}

function makeStippleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#818181';
  ctx.fillRect(0, 0, 256, 256);
  // A moulded polymer skin is not flat: it carries a dense, slightly uneven
  // pebble grain plus a few polishing streaks around the high spots.
  for (let i = 0; i < 14500; i++) {
    const v = 66 + Math.random() * 112;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.28 + Math.random() * 0.55})`;
    const s = Math.random() < 0.84 ? 1 : 2;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s);
  }
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = `rgba(190,190,190,${0.025 + Math.random() * 0.05})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    const y = Math.random() * 256;
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (Math.random() - 0.5) * 8);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 4;
  return tex;
}

function makePolymerRoughnessTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 178 + Math.random() * 54;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.18 + Math.random() * 0.4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 1.4);
  }
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(126,126,126,${0.03 + Math.random() * 0.1})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    const y = Math.random() * 256;
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (Math.random() - 0.5) * 10);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

// A neutral, low-contrast colour map for moulded polymer and composite skins.
// It is multiplied by the per-weapon material colour, so the same texture can
// give the AWM its olive mottling and the Barrett its charcoal grain.
function makeCompositeColorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dedede';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const r = 16 + Math.random() * 74;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const v = Math.random() < 0.5 ? 216 : 190;
    g.addColorStop(0, `rgba(${v},${v},${v},${0.09 + Math.random() * 0.12})`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 15000; i++) {
    const v = 202 + Math.random() * 34;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.1 + Math.random() * 0.25})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 1, 1);
  }
  for (let i = 0; i < 22; i++) {
    ctx.strokeStyle = `rgba(158,158,158,${0.03 + Math.random() * 0.09})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.4;
    ctx.beginPath();
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 + Math.random() * 42, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.6);
  tex.anisotropy = 4;
  return tex;
}

function makeMetalColorTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4c4c4';
  ctx.fillRect(0, 0, 1024, 256);
  // Oxidation, oil films and handling wear live at a much larger scale than
  // the bead-blast grain. These soft patches are what stop a receiver reading
  // as one perfectly uniform sheet of dark plastic.
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 256;
    const r = 34 + Math.random() * 170;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() < 0.56;
    const v = dark ? 144 + Math.random() * 32 : 214 + Math.random() * 25;
    g.addColorStop(0, `rgba(${v},${v},${v},${0.1 + Math.random() * 0.2})`);
    g.addColorStop(0.6, `rgba(${v},${v},${v},${0.04 + Math.random() * 0.1})`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 13000; i++) {
    const v = 130 + Math.random() * 120;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.04 + Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 256, Math.random() < 0.9 ? 1 : 2, 1);
  }
  // Long draw marks and occasional bright scratches from bolt travel and
  // sling hardware. Keep them directional so they follow the receiver.
  for (let i = 0; i < 86; i++) {
    const y = Math.random() * 256;
    ctx.strokeStyle = `rgba(${Math.random() < 0.28 ? 235 : 70},${Math.random() < 0.28 ? 235 : 70},${Math.random() < 0.28 ? 235 : 70},${0.025 + Math.random() * 0.07})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 1024;
    const y = 20 + Math.random() * 216;
    const len = 10 + Math.random() * 90;
    ctx.strokeStyle = `rgba(236,236,236,${0.04 + Math.random() * 0.08})`;
    ctx.lineWidth = 0.45 + Math.random() * 0.65;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(.66, 1.36);
  tex.anisotropy = 8;
  return tex;
}

// Roughness maps multiply the material roughness. A mid-grey base therefore
// turns a nominally matte 0.7 roughness into a glossy 0.38. Keeping this map
// near white is what gives the rifles their flat, bead-blasted military finish.
function makeMetalSurfaceTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9b9b9';
  ctx.fillRect(0, 0, 1024, 256);

  // Patches of oil, polishing and dry phosphate break up the roughness so
  // highlights vary along the receiver instead of washing it uniformly grey.
  for (let i = 0; i < 32; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 256;
    const r = 26 + Math.random() * 150;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const v = Math.random() < 0.55 ? 128 + Math.random() * 35 : 222 + Math.random() * 25;
    g.addColorStop(0, `rgba(${v},${v},${v},${0.08 + Math.random() * 0.16})`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine phosphate / bead-blast grain, high frequency and now with enough
  // contrast to catch the studio strips at close inspection.
  for (let i = 0; i < 36000; i++) {
    const v = 150 + Math.random() * 94;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.09 + Math.random() * 0.18})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 256, Math.random() < 0.92 ? 1 : 2, 1);
  }

  // Faint draw-filing and machining direction.
  for (let i = 0; i < 92; i++) {
    const y = Math.random() * 256;
    ctx.strokeStyle = `rgba(${Math.random() < 0.5 ? 226 : 110},${Math.random() < 0.5 ? 226 : 110},${Math.random() < 0.5 ? 226 : 110},${0.02 + Math.random() * 0.06})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = 40 + Math.random() * 900;
    const y = 30 + Math.random() * 190;
    const len = 8 + Math.random() * 65;
    ctx.strokeStyle = `rgba(238,238,238,${0.05 + Math.random() * 0.09})`;
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(.83, 1.50);
  tex.anisotropy = 8;
  return tex;
}

function makeCheckeringTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c7c7c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(190,190,190,0.46)';
  ctx.lineWidth = 1;
  for (let i = -256; i < 512; i += 9) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }
  for (let i = 0; i < 700; i++) {
    const v = 50 + Math.random() * 60;
    ctx.fillStyle = `rgba(${v},${v},${v},0.15)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 2.2);
  return tex;
}

function makeWoodRoughnessTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a0a0a0';
  ctx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 38; i++) {
    const y = Math.random() * 128;
    ctx.strokeStyle = `rgba(80,80,80,${0.06 + Math.random() * 0.18})`;
    ctx.lineWidth = 0.6 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 16) {
      ctx.lineTo(x, y + Math.sin(x * 0.021 + i) * 2.4);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 420; i++) {
    const v = 100 + Math.random() * 80;
    ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 128, 1.5, 0.7);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1);
  return tex;
}

export function makeGunMarkTexture(title, subtitle, serial, color = 'rgba(220,228,227,0.72)') {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 768, 160);
  ctx.fillStyle = 'rgba(210,218,218,0.32)';
  ctx.font = '500 17px "SFMono-Regular", Menlo, monospace';
  ctx.fillText(subtitle, 16, 108);
  ctx.fillStyle = color;
  ctx.font = '600 37px "Helvetica Neue", Arial, sans-serif';
  ctx.letterSpacing = '3px';
  ctx.fillText(title, 16, 73);
  ctx.fillStyle = 'rgba(198,206,205,0.3)';
  ctx.font = '400 14px "SFMono-Regular", Menlo, monospace';
  ctx.fillText(serial, 16, 137);
  // Inspection stamp instead of a decorative accent bar.
  ctx.strokeStyle = 'rgba(205,215,214,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(688, 106, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(205,215,214,0.3)';
  ctx.font = '600 13px "SFMono-Regular", Menlo, monospace';
  ctx.fillText('QC', 677, 111);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeLensTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');

  // Anti-reflective optical coating: nearly black at the rim, a faint blue
  // centre and one soft studio reflection across the upper left. A flat white
  // disc reads as a plastic cap; this stays glassy at close inspection.
  const base = ctx.createRadialGradient(250, 246, 8, 256, 256, 252);
  base.addColorStop(0, '#0a202b');
  base.addColorStop(0.35, '#06131b');
  base.addColorStop(0.72, '#030a0e');
  base.addColorStop(0.92, '#061013');
  base.addColorStop(1, '#020506');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const glint = ctx.createRadialGradient(188, 176, 2, 188, 176, 176);
  glint.addColorStop(0, 'rgba(161,216,235,0.65)');
  glint.addColorStop(0.32, 'rgba(80,162,190,0.28)');
  glint.addColorStop(1, 'rgba(5,22,30,0)');
  ctx.fillStyle = glint;
  ctx.fillRect(0, 0, 512, 512);

  const coat = ctx.createRadialGradient(352, 358, 0, 352, 358, 156);
  coat.addColorStop(0, 'rgba(115,70,172,0.32)');
  coat.addColorStop(0.55, 'rgba(38,62,94,0.06)');
  coat.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coat;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  ctx.translate(256,256);
  ctx.rotate(-.52);
  const strip=ctx.createLinearGradient(0,-175,0,-38);
  strip.addColorStop(0,'rgba(175,220,245,0)');
  strip.addColorStop(.5,'rgba(150,217,247,.42)');
  strip.addColorStop(1,'rgba(150,217,247,0)');
  ctx.fillStyle=strip;
  ctx.beginPath();ctx.ellipse(-20,-95,180,58,0,0,Math.PI * 2);ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(97,174,193,0.16)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  materials                                                                 */
/* -------------------------------------------------------------------------- */

const THEMES = {
  barrett: {
    steel: 0x454c51, steelDark: 0x23272c, steelBright: 0x717879,
    phosphate: 0x373d41, aluminum: 0x4d5154, polymer: 0x171c1e,
    polymer2: 0x242b2d, stock: 0x202729, lens: 0x0a2028,
    accent: 0xffb066,
  },
  awm: {
    steel: 0x3e4647, steelDark: 0x171d1e, steelBright: 0x7d8888,
    phosphate: 0x343b35, aluminum: 0x4a524b, polymer: 0x151b1c,
    polymer2: 0x1f261a, stock: 0x383c26, lens: 0x0d2626,
    accent: 0x9bd5b2,
  },
  ak: {
    steel: 0x3e4643, steelDark: 0x1a1f1e, steelBright: 0x7d8884,
    phosphate: 0x333a35, aluminum: 0x424a47, polymer: 0x151b1a,
    polymer2: 0x2c2a24, stock: 0x6b4b30, lens: 0x0f2427,
    accent: 0xff8d58,
  },
};

export function createGunMaterials(themeName = 'barrett') {
  const cfg = THEMES[themeName] || THEMES.barrett;
  const woodMap = makeWoodTexture();
  const woodRoughness = makeWoodRoughnessTexture();
  const stippleMap = makeStippleTexture();
  const polymerRoughness = makePolymerRoughnessTexture();
  const compositeMap = makeCompositeColorTexture();
  const metalSurface = makeMetalSurfaceTexture();
  const metalColor = makeMetalColorTexture();
  const checkeringMap = makeCheckeringTexture();

  // Metal must read as oiled, parkerised steel rather than a smooth plastic
  // shell. The roughness map sits near white, so these values remain genuinely
  // matte instead of being multiplied down into glossy game-metal.
  const standard = (color, metalness, roughness, env = 1, useSurface = true) => {
    const m = new THREE.MeshStandardMaterial({
      color, metalness, roughness, envMapIntensity: env,
    });
    if (useSurface) {
      m.map = metalColor;
      m.roughnessMap = metalSurface;
      m.bumpMap = metalSurface;
      m.bumpScale = 0.006;
      m.userData.patina = true;
    }
    return m;
  };

  const steel = standard(cfg.steel, 0.8, 0.55, 1.24);
  const steelDark = standard(cfg.steelDark, 0.73, 0.65, 1.12);
  const steelBright = standard(cfg.steelBright, 0.9, 0.46, 1.38);
  const phosphate = standard(cfg.phosphate, 0.54, 0.76, 1.04);
  const aluminum = standard(cfg.aluminum, 0.72, 0.66, 1.16);
  const blued = standard(0x2f3942, 0.84, 0.54, 1.18);

  const polymer = new THREE.MeshStandardMaterial({
    color: cfg.polymer, metalness: 0.02, roughness: 0.94,
    roughnessMap: polymerRoughness,
    bumpMap: stippleMap, bumpScale: 0.009, envMapIntensity: 0.44,
  });
  const polymerGrip = new THREE.MeshStandardMaterial({
    color: cfg.polymer2, metalness: 0.02, roughness: 0.94,
    roughnessMap: polymerRoughness,
    bumpMap: stippleMap, bumpScale: 0.012, envMapIntensity: 0.42,
  });
  const stockPolymer = new THREE.MeshStandardMaterial({
    color: cfg.stock, map: compositeMap, metalness: 0.01, roughness: 0.9,
    roughnessMap: polymerRoughness,
    bumpMap: stippleMap, bumpScale: 0.012, envMapIntensity: 0.42,
  });
  const checkered = new THREE.MeshStandardMaterial({
    color: cfg.polymer2, metalness: 0.01, roughness: 0.96,
    bumpMap: checkeringMap, bumpScale: 0.024, envMapIntensity: 0.3,
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x090b0c, metalness: 0.02, roughness: 1.0, envMapIntensity: 0.12,
  });

  // AK furniture is amber-shellacked birch, but field-grade shellac is a low
  // satin sheen, not lacquer. Keep the clearcoat barely present.
  const wood = new THREE.MeshPhysicalMaterial({
    color: 0xfac391, map: woodMap, roughnessMap: woodRoughness,
    bumpMap: woodRoughness, bumpScale: 0.016, metalness: 0.0,
    roughness: 0.68, envMapIntensity: 0.38, clearcoat: 0.07, clearcoatRoughness: 0.56,
  });
  const woodDark = new THREE.MeshPhysicalMaterial({
    color: 0xca925e, map: woodMap, roughnessMap: woodRoughness,
    bumpMap: woodRoughness, bumpScale: 0.014, metalness: 0.0,
    roughness: 0.79, envMapIntensity: 0.28, clearcoat: 0.05, clearcoatRoughness: 0.62,
  });
  const brass = standard(0xc29a58, 0.95, 0.5, 0.8, false);
  const copper = standard(0xa86c43, 0.93, 0.52, 0.8, false);
  const lead = standard(0x4c4f4f, 0.7, 0.72, 0.5, false);
  const lens = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: makeLensTexture(), metalness: 0.18, roughness: 0.105,
    envMapIntensity: 0.24, emissive: new THREE.Color(cfg.lens), emissiveIntensity: 0.1,
  });
  const glassDark = new THREE.MeshBasicMaterial({ color: 0x040809, toneMapped: false });
  const reticle = new THREE.MeshBasicMaterial({
    color: 0x92edd6, transparent: true, opacity: 0, toneMapped: false,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const gas = new THREE.MeshBasicMaterial({
    color: 0xbfd4d8, transparent: true, opacity: 0, depthWrite: false,
    toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const heat = new THREE.MeshStandardMaterial({
    color: 0x261b17, metalness: 0.7, roughness: 0.4,
    emissive: new THREE.Color(0xff6b35), emissiveIntensity: 0,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: cfg.steelDark, metalness: 0.55, roughness: 0.4,
    emissive: new THREE.Color(cfg.accent), emissiveIntensity: 0.12,
  });

  return {
    cfg,
    steel, steelDark, steelBright, phosphate, aluminum, blued,
    polymer, polymerGrip, stockPolymer, checkered, rubber, wood, woodDark,
    brass, copper, lead, lens, glassDark, reticle, gas, heat, accent,
    woodMap, stippleMap, checkeringMap,
  };
}

/* -------------------------------------------------------------------------- */
/*  common detail helpers                                                     */
/* -------------------------------------------------------------------------- */

export function screw(parent, x, y, z, M, radius = 0.024, depth = 0.022, axis = 'z', material = null) {
  const mat = material || M.steelBright;
  const rotation = axis === 'z'
    ? [Math.PI / 2, 0, 0]
    : axis === 'x'
      ? [0, 0, Math.PI / 2]
      : [0, 0, 0];
  cylinder(parent, radius, radius, depth, 10, mat, [x, y, z], rotation);
  cylinder(parent, radius * 0.46, radius * 0.46, depth + 0.006, 8, M.steelDark, [x, y, z], rotation);
}

export function screwLine(parent, xs, y, z, M, radius = 0.022, axis = 'z') {
  for (const x of xs) screw(parent, x, y, z, M, radius, 0.018, axis);
}

// A real welded receiver has a slightly proud bead along the plate seams.
// Building it as a tiny tube reads at close inspection without adding noisy
// normal-map detail across the whole gun.
export function weldSeam(parent, points, M, radius = 0.009, material = null) {
  return tubeFromPoints(parent, points, radius, material || M.steelDark, 24);
}

// Low-profile polymer rail cover with the transverse ribs of a real KAC panel.
export function railCover(parent, M, {
  x = 0, y = 0, z = 0, length = 0.56, width = 0.3, height = 0.055,
  mat = null, ribs = 5,
} = {}) {
  const material = mat || M.polymer;
  rbox(parent, length, height, width, 0.018, material, [x, y, z]);
  const step = length / (ribs + 1);
  for (let i = 1; i <= ribs; i++) {
    box(parent, 0.035, height * 0.42, width * 1.02, M.polymerGrip, [
      x - length * 0.5 + i * step, y + height * 0.42, z,
    ]);
  }
  for (const sx of [-0.5, 0.5]) {
    box(parent, 0.055, height * 0.7, width * 0.7, M.steelDark, [
      x + sx * length * 0.86, y + height * 0.35, z,
    ]);
  }
}

// QD flush cup / heavy-duty sling socket used across all three platforms.
export function qdCup(parent, M, x, y, z, {
  radius = 0.07, axis = 'z', material = null,
} = {}) {
  const mat = material || M.steelDark;
  const rotation = axis === 'z'
    ? [Math.PI / 2, 0, 0]
    : axis === 'x'
      ? [0, 0, Math.PI / 2]
      : [0, 0, 0];
  cylinder(parent, radius, radius, 0.045, 16, mat, [x, y, z], rotation);
  cylinder(parent, radius * 0.72, radius * 0.72, 0.052, 16, M.steel, [x, y, z], rotation);
  cylinder(parent, radius * 0.35, radius * 0.35, 0.056, 12, M.steelDark, [x, y, z], rotation);
}

export function etchedDecal(map, {
  opacity = 0.48, color = 0xcfd7d8, side = THREE.FrontSide,
} = {}) {
  return new THREE.MeshStandardMaterial({
    map,
    color,
    transparent: true,
    opacity,
    roughness: 0.82,
    metalness: 0.28,
    depthWrite: false,
    side,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function picatinny(parent, M, {
  x = 0, y = 0, z = 0, length = 2.4, teeth = 14,
  mat = null, toothMat = null, height = 0.07, width = 0.26,
  toothHeight = 0.045, toothWidth = 0.085,
} = {}) {
  const baseMat = mat || M.steelDark;
  const teethMaterial = toothMat || M.steel;
  box(parent, length, height, width, baseMat, [x, y, z]);
  box(parent, length * 0.94, height * 0.35, width * 0.78, teethMaterial, [x, y + height * 0.58, z]);
  const start = x - length * 0.47;
  const step = (length * 0.94) / Math.max(1, teeth - 1);
  for (let i = 0; i < teeth; i++) {
    box(parent, toothWidth, toothHeight, width * 0.92, teethMaterial, [
      start + i * step, y + height * 0.5 + toothHeight * 0.5, z,
    ]);
  }
}

export function lensDisc(parent, M, radius, position, rotation, color = null) {
  const mat = color ? new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  }) : M.lens;
  return addMesh(parent, new THREE.CircleGeometry(radius, 32), mat, position, rotation);
}

export function makeSpring(parent, M, {
  x = 0, y = 0, z = 0, length = 1, radius = 0.06, turns = 12,
  material = null, axis = 'x', tube = 0.008,
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const mat = material || M.steelBright;
  for (let i = 0; i < turns; i++) {
    const t = turns <= 1 ? 0 : i / (turns - 1);
    const rotation = axis === 'x' ? [0, Math.PI / 2, 0] : axis === 'y' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    const pos = axis === 'x' ? [t * length, 0, 0]
      : axis === 'y' ? [0, t * length, 0] : [0, 0, t * length];
    torus(group, radius, tube, 4, 12, mat, pos, rotation);
  }
  parent.add(group);
  return {
    group,
    setCompression(k) {
      const s = lerp(1, 0.55, clamp01(k));
      if (axis === 'x') group.scale.x = s;
      else if (axis === 'y') group.scale.y = s;
      else group.scale.z = s;
    },
  };
}

export function addRound(parent, M, {
  x = 0, y = 0, z = 0, length = 0.45, radius = 0.037,
  axis = 'x', bullet = true, rotationY = 0,
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  parent.add(group);
  const rot = axis === 'x' ? [0, 0, Math.PI / 2] : [0, 0, 0];
  cylinder(group, radius, radius, length, 10, M.brass, [0, 0, 0], rot);
  if (bullet) {
    if (axis === 'x') {
      cylinder(group, radius * 0.92, radius * 0.92, 0.035, 10, M.brass, [length * 0.5, 0, 0], rot);
      addMesh(group, new THREE.ConeGeometry(radius * 0.9, radius * 3.2, 10), M.copper, [length * 0.5 + radius * 1.6, 0, 0], [0, 0, -Math.PI / 2]);
    } else {
      addMesh(group, new THREE.ConeGeometry(radius * 0.9, radius * 3.2, 10), M.copper, [0, length * 0.5 + radius * 1.6, 0]);
    }
  }
  return group;
}

export function gasJet(parent, M, {
  x = 0, y = 0, z = 0, length = 0.7, radius = 0.09, rotation = [0, 0, 0],
} = {}) {
  const mat = M.gas.clone();
  mat.opacity = 0;
  const mesh = addMesh(
    parent,
    new THREE.ConeGeometry(radius, length, 8, 1, true),
    mat, [x, y, z], rotation,
  );
  mesh.userData.noPick = true;
  const glow = new THREE.MeshBasicMaterial({
    color: 0xffc58a, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const core = addMesh(
    parent,
    new THREE.ConeGeometry(radius * 0.45, length * 0.82, 7, 1, true),
    glow, [x, y, z], rotation,
  );
  core.userData.noPick = true;
  return {
    mesh, core, mat, glow,
    set(k) {
      const v = clamp01(k);
      mat.opacity = v * 0.2;
      glow.opacity = v * 0.14;
    },
  };
}

export function makeAmmoBoxOrTool() {
  return new THREE.Group();
}

export function makeMuzzleFlash(M, scale = 0.3) {
  const mat = M.gas.clone();
  mat.opacity = 0;
  mat.color.set(0xffd2a3);
  const group = new THREE.Group();
  const outer = addMesh(
    group,
    new THREE.ConeGeometry(scale, scale * 3.2, 9, 1, true),
    mat, [0, 0, 0], [0, 0, -Math.PI / 2],
  );
  outer.userData.noPick = true;
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xfff1cf, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const inner = addMesh(
    group,
    new THREE.ConeGeometry(scale * 0.5, scale * 1.9, 8, 1, true),
    innerMat, [0, 0, 0], [0, 0, -Math.PI / 2],
  );
  inner.userData.noPick = true;
  group.userData.noPick = true;
  return {
    group,
    set(k) {
      const v = clamp01(k);
      mat.opacity = v * 0.34;
      innerMat.opacity = v * 0.5;
    },
  };
}

export function stepAt(age, a, b) {
  if (age > b) return 2;
  if (age > a) return 1;
  return 0;
}

export function pulse01(t, speed = 1, phase = 0) {
  return 0.5 + 0.5 * Math.sin(t * speed + phase);
}

export { smoothstep, clamp01, lerp };
