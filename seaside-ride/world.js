export const WORLD = { w: 1600, h: 1780 }

export const Y = {
  horizon: 748,
  shore: 918,
  roadTop: 1004,
  ground: 1072,
  roadBottom: 1140,
  plants: 1172,
}

export const SCALE = 1.22
export const ANCHOR_X = 800
export const WHEEL_R = 46
export const CONTACT_LOCAL = 52
export const ROAD_SPEED = 210
export const CRANK_RATE = 0.98 * Math.PI * 2
export const PHASE0 = 0.55

export function wrap(v, m) {
  return ((v % m) + m) % m
}
