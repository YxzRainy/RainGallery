import { PARTS, PART_ORDER } from '../data.js';
import { buildChassis } from '../chassis.js';
import { buildCore } from '../parts/core.js';
import { buildRails } from '../parts/rails.js';
import { buildFins } from '../parts/fins.js';
import { buildScope } from '../parts/scope.js';
import { buildStabilizer } from '../parts/stab.js';
import { buildMagazine } from '../parts/magazine.js';
import { buildMuzzle } from '../parts/muzzle.js';
import { buildStock } from '../parts/stock.js';

const SOCKETS = {
  core: [0.15, 0.0, 0.0],
  rails: [3.2, 0.18, 0.0],
  fins: [2.78, 0.82, 0.0],
  scope: [0.28, 0.86, 0.0],
  stab: [-3.18, 0.18, 0.0],
  magazine: [0.35, -0.62, 0.0],
  muzzle: [4.72, 0.09, 0.0],
  stock: [-3.72, 0.25, 0.0],
};

const BRACKETS = {
  core: { center: [0.15, 0.0, 0.0], half: [0.92, 0.58, 0.52], rails: false },
  rails: { center: [3.2, 0.18, 0.0], half: [2.12, 0.55, 1.62], rails: true },
  fins: { center: [2.78, 0.98, 0.0], half: [1.12, 0.62, 0.56] },
  scope: { center: [0.3, 1.3, 0.0], half: [1.02, 0.52, 0.4] },
  stab: { center: [-3.35, 0.02, 0.0], half: [1.32, 0.64, 0.5] },
  magazine: { center: [0.35, -1.05, 0.0], half: [0.62, 0.64, 0.42] },
  muzzle: { center: [5.18, 0.09, 0.0], half: [0.64, 0.5, 0.4] },
  stock: { center: [-4.26, 0.12, 0.0], half: [0.62, 0.94, 0.45] },
};

const CALLOUTS = {
  core: { dx: -128, dy: 92 },
  rails: { dx: 24, dy: 112 },
  fins: { dx: 24, dy: -62 },
  scope: { dx: -132, dy: -56 },
  stab: { dx: -140, dy: 94 },
  magazine: { dx: 28, dy: 86 },
  muzzle: { dx: 22, dy: 72 },
  stock: { dx: -120, dy: -78 },
};

export const K9_SPEC = {
  id: 'k9',
  index: 1,
  selectCode: 'K–9',
  selectName: '磁轨',
  brandLead: 'KESTREL',
  brandModel: 'K–9',
  subtitle: '磁轨突击平台 · 全长 1,055 mm',
  oal: 1055,
  oalText: '1,055 mm',
  title: 'KESTREL K-9 — 磁轨突击平台 · 交互拆解档案',
  ariaLabel: '可交互的 KESTREL K-9 磁轨步枪三维模型',
  accent: '#6fe7ff',
  accentRGB: '111, 231, 255',
  fit: 1,
  rootY: 0.15,
  focusY: 0.34,
  rootTilt: -0.012,
  initialYaw: 0.07,
  autoSpeed: 0.048,
  parts: PARTS,
  partOrder: PART_ORDER,
  sockets: SOCKETS,
  brackets: BRACKETS,
  callouts: CALLOUTS,
};

const BUILDERS = {
  core: buildCore,
  rails: buildRails,
  fins: buildFins,
  scope: buildScope,
  stab: buildStabilizer,
  magazine: buildMagazine,
  muzzle: buildMuzzle,
  stock: buildStock,
};

export function createK9Kit() {
  const parts = {};
  for (const id of PART_ORDER) parts[id] = BUILDERS[id]();
  return { chassis: buildChassis(), parts };
}
