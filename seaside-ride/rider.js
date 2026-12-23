import {
  ANCHOR_X,
  CONTACT_LOCAL,
  CRANK_RATE,
  PHASE0,
  ROAD_SPEED,
  SCALE,
  WHEEL_R,
  Y,
} from './world.js'
import { Spring } from './spring.js'
import { solveTwoBone } from './ik.js'
import { arcPath, el, setLine, taperedPolygon } from './svg.js'

const GEO = {
  rear: { x: -112, y: 6 },
  front: { x: 172, y: 6 },
  seat: { x: -44, y: -122 },
  headTop: { x: 122, y: -118 },
  headBot: { x: 130, y: -98 },
  grip: { x: 166, y: -116 },
  hip: { x: -30, y: -102 },
  shoulder: { x: 18, y: -148 },
  head: { x: 58, y: -272 },
  pivot: { x: -18, y: -112 },
  tail: { x: -102, y: -98 },
  neckRoot: { x: 6, y: -156 },
}

const CRANK_R = 33
const THIGH = 72
const SHIN = 70
const ARM_UPPER = 82
const ARM_FORE = 78
const KNEE_BEND = -1
const ELBOW_BEND = -1

const SKULL = 'M -30,5 C -34,-12 -22,-27 -2,-27 C 18,-26 32,-14 33,-1 C 34,13 18,24 -2,22 C -20,20 -28,14 -30,5 Z'
const BODY = 'M -112,-90 C -126,-120 -110,-160 -58,-168 C -6,-176 42,-162 58,-136 C 68,-118 52,-102 28,-108 C 6,-114 -10,-124 -24,-116 C -42,-106 -64,-100 -88,-108 C -102,-114 -108,-104 -112,-90 Z'
const WING = 'M -68,-154 C -14,-172 38,-160 52,-136 C 42,-128 20,-124 6,-130 C -6,-120 -20,-128 -32,-118 C -46,-128 -58,-116 -72,-128 C -86,-140 -90,-152 -68,-154 Z'
const WING_BAR = 'M -46,-152 C -8,-162 26,-154 38,-140 C 18,-146 -10,-150 -34,-140 Z'
const FAR_WING = 'M -34,-162 C 8,-180 34,-170 26,-150 C 8,-158 -16,-160 -34,-162 Z'
const FEATHER = 'M 0,0 C 8,-5 30,-6 42,0 C 30,4 10,3.2 0,0 Z'
const FOOT = 'M -11,0 C -13,11 -7,18 0,19 C 7,18 13,11 11,0 L 7,-3 L -7,-3 Z'
const BEAK = 'M 0,-9 C 36,-20 82,-18 118,-8 Q 136,-3 124,4 Q 132,12 112,7 C 72,3 34,3 0,6 Z'
const MANDIBLE = 'M 0,6 C 40,8 82,12 112,8 C 80,14 38,13 0,9 Z'
const POUCH = 'M 2,0 C 30,4 74,14 108,28 C 98,56 52,68 20,54 C 6,44 -6,20 2,0 Z'

function bodyPoint(local, bobY, rotDeg) {
  const p = GEO.pivot
  const dx = local.x - p.x
  const dy = local.y - p.y
  const a = (rotDeg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  return {
    x: p.x + dx * c - dy * s,
    y: p.y + bobY + dx * s + dy * c,
  }
}

function localTo(ox, oy, rotDeg, p) {
  const a = (rotDeg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  return {
    x: ox + p.x * c - p.y * s,
    y: oy + p.x * s + p.y * c,
  }
}

function downNormal(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  let nx = -dy / len
  let ny = dx / len
  if (ny < 0) {
    nx = -nx
    ny = -ny
  }
  return { nx, ny, len }
}

function upOffset(a, b, amount) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  let nx = -dy / len
  let ny = dx / len
  if (ny > 0) {
    nx = -nx
    ny = -ny
  }
  return {
    a: { x: a.x + nx * amount, y: a.y + ny * amount },
    b: { x: b.x + nx * amount, y: b.y + ny * amount },
  }
}

function neckCurve(p0, p1, p2, p3) {
  return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} C ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}, ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`
}

function rimStop(from, hub) {
  const dx = hub.x - from.x
  const dy = hub.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const stop = WHEEL_R + 3
  return {
    x: hub.x - (dx / len) * stop,
    y: hub.y - (dy / len) * stop,
  }
}

function drawTube(parent, a, b, width) {
  el('line', {
    x1: a.x, y1: a.y, x2: b.x, y2: b.y,
    stroke: '#C4B39A',
    'stroke-width': width + 1.6,
    'stroke-linecap': 'round',
  }, parent)
  el('line', {
    x1: a.x, y1: a.y, x2: b.x, y2: b.y,
    stroke: '#F3E7D4',
    'stroke-width': width,
    'stroke-linecap': 'round',
  }, parent)
  const hi = upOffset(a, b, width * 0.22)
  el('line', {
    x1: hi.a.x, y1: hi.a.y, x2: hi.b.x, y2: hi.b.y,
    stroke: '#FFFcf7',
    'stroke-width': Math.max(1.1, width * 0.28),
    'stroke-linecap': 'round',
    opacity: 0.9,
  }, parent)
}

function buildWheel(parent, hub) {
  const g = el('g', { transform: `translate(${hub.x},${hub.y})` }, parent)
  el('circle', { r: WHEEL_R, fill: 'none', stroke: '#262B2E', 'stroke-width': 7.5 }, g)
  el('circle', { r: WHEEL_R - 5.4, fill: 'none', stroke: '#D9CDBB', 'stroke-width': 2.2 }, g)
  el('circle', { r: WHEEL_R - 8.4, fill: 'none', stroke: '#E7E1D6', 'stroke-width': 1.5 }, g)
  el('path', {
    d: arcPath(0, 0, WHEEL_R - 1, -1.2, -0.15),
    fill: 'none',
    stroke: '#FFFFFF',
    'stroke-width': 2,
    opacity: 0.32,
    'stroke-linecap': 'round',
  }, g)
  const spin = el('g', {}, g)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    el('line', {
      x1: Math.cos(a) * 7,
      y1: Math.sin(a) * 7,
      x2: Math.cos(a) * (WHEEL_R - 10),
      y2: Math.sin(a) * (WHEEL_R - 10),
      stroke: '#F4F0E8',
      'stroke-width': 1.05,
      'stroke-linecap': 'round',
    }, spin)
  }
  el('circle', { cx: WHEEL_R - 12, cy: 0, r: 1.7, fill: '#C6A15A' }, spin)
  el('circle', { cx: -(WHEEL_R - 12), cy: 0, r: 1.8, fill: '#C4553A' }, spin)
  el('circle', { r: 6, fill: '#C6A15A' }, g)
  el('circle', { r: 2.4, fill: '#F6F0E4' }, g)
  el('circle', { r: 1, fill: '#A6843E' }, g)
  return spin
}

function fender(parent, hub) {
  const r = WHEEL_R + 8
  el('path', {
    d: arcPath(hub.x, hub.y, r, Math.PI + 0.22, Math.PI * 2 - 0.22),
    fill: 'none',
    stroke: '#E7D8C4',
    'stroke-width': 4.2,
    'stroke-linecap': 'round',
  }, parent)
  el('path', {
    d: arcPath(hub.x, hub.y, r + 1.6, Math.PI + 0.35, Math.PI * 2 - 0.35),
    fill: 'none',
    stroke: '#FFF8EE',
    'stroke-width': 1.1,
    opacity: 0.8,
    'stroke-linecap': 'round',
  }, parent)
}

function makeCrank(parent, armColor) {
  const g = el('g', {}, parent)
  el('line', {
    x1: 0, y1: 0, x2: CRANK_R, y2: 0,
    stroke: armColor,
    'stroke-width': 5,
    'stroke-linecap': 'round',
  }, g)
  const pedalPivot = el('g', { transform: `translate(${CRANK_R},0)` }, g)
  const level = el('g', {}, pedalPivot)
  el('rect', { x: -12, y: -3, width: 24, height: 6, rx: 1.6, fill: '#2C3136' }, level)
  el('rect', { x: -12, y: -3, width: 24, height: 1.5, rx: 0.6, fill: '#D5CFC4' }, level)
  el('path', {
    d: 'M -6,-2.2 Q 0,-8 6,-2.2',
    stroke: '#8C5A3C',
    'stroke-width': 1.3,
    fill: 'none',
    'stroke-linecap': 'round',
  }, level)
  return { g, level }
}

function makeFoot(parent, fill) {
  const g = el('g', {}, parent)
  el('path', { d: FOOT, fill }, g)
  for (const x of [-4, 0, 4]) {
    el('line', {
      x1: x, y1: 8, x2: x + 0.8, y2: 13,
      stroke: '#2A2628',
      'stroke-width': 1,
      'stroke-linecap': 'round',
    }, g)
  }
  return g
}

export function createRider(svg, defs) {
  el('linearGradient', { id: 'bodyGrad', x1: '0', y1: '1', x2: '1', y2: '0' }, defs)
  const bodyGrad = svg.querySelector('#bodyGrad')
  el('stop', { offset: '0%', 'stop-color': '#4A382F' }, bodyGrad)
  el('stop', { offset: '48%', 'stop-color': '#6E5648' }, bodyGrad)
  el('stop', { offset: '100%', 'stop-color': '#A08B78' }, bodyGrad)

  el('radialGradient', { id: 'headGrad', cx: '62%', cy: '28%', r: '75%' }, defs)
  const headGrad = svg.querySelector('#headGrad')
  el('stop', { offset: '0%', 'stop-color': '#FFF9F2' }, headGrad)
  el('stop', { offset: '55%', 'stop-color': '#F3EBDF' }, headGrad)
  el('stop', { offset: '100%', 'stop-color': '#E4D8C8' }, headGrad)

  el('linearGradient', { id: 'beakGrad', x1: '0', y1: '0', x2: '1', y2: '0.2' }, defs)
  const beakGrad = svg.querySelector('#beakGrad')
  el('stop', { offset: '0%', 'stop-color': '#A87D45' }, beakGrad)
  el('stop', { offset: '55%', 'stop-color': '#D4A85C' }, beakGrad)
  el('stop', { offset: '100%', 'stop-color': '#F0D59A' }, beakGrad)

  el('radialGradient', { id: 'pouchGrad', cx: '35%', cy: '28%', r: '80%' }, defs)
  const pouchGrad = svg.querySelector('#pouchGrad')
  el('stop', { offset: '0%', 'stop-color': '#F6C49A' }, pouchGrad)
  el('stop', { offset: '48%', 'stop-color': '#E39255' }, pouchGrad)
  el('stop', { offset: '100%', 'stop-color': '#C46238' }, pouchGrad)

  const neckGrad = el('linearGradient', {
    id: 'neckGrad',
    gradientUnits: 'userSpaceOnUse',
    x1: '0', y1: '0', x2: '1', y2: '0',
  }, defs)
  el('stop', { offset: '0%', 'stop-color': '#6E5648' }, neckGrad)
  el('stop', { offset: '34%', 'stop-color': '#C4896A' }, neckGrad)
  el('stop', { offset: '68%', 'stop-color': '#F3EBE2' }, neckGrad)
  el('stop', { offset: '100%', 'stop-color': '#F7F3EC' }, neckGrad)

  const shade = el('radialGradient', { id: 'contactShade' }, defs)
  el('stop', { offset: '0%', 'stop-color': '#142026' }, shade)
  el('stop', { offset: '100%', 'stop-color': '#142026', 'stop-opacity': 0 }, shade)

  const root = el('g', {
    transform: `translate(${ANCHOR_X},${Y.ground}) scale(${SCALE}) translate(0,${-CONTACT_LOCAL})`,
  }, svg)

  const shadow = el('ellipse', {
    cx: 24,
    cy: CONTACT_LOCAL + 2,
    rx: 128,
    ry: 11,
    fill: 'url(#contactShade)',
  }, root)

  const rearSpin = buildWheel(root, GEO.rear)
  const frontSpin = buildWheel(root, GEO.front)

  const farCrank = makeCrank(root, '#4A5156')
  const farFoot = makeFoot(root, '#2C292B')

  const farThigh = el('line', {
    stroke: '#3A3638', 'stroke-width': 7.2, 'stroke-linecap': 'round',
  }, root)
  const farShin = el('line', {
    stroke: '#3A3638', 'stroke-width': 4.8, 'stroke-linecap': 'round',
  }, root)
  const farKnee = el('circle', { r: 3.6, fill: '#3A3638' }, root)
  root.appendChild(farFoot)

  fender(root, GEO.rear)
  fender(root, GEO.front)

  const frame = el('g', {}, root)
  drawTube(frame, { x: 0, y: 0 }, GEO.seat, 7)
  drawTube(frame, { x: 0, y: 0 }, GEO.headBot, 7.2)
  drawTube(frame, GEO.seat, GEO.headTop, 6.6)
  drawTube(frame, GEO.headTop, GEO.headBot, 8.2)
  drawTube(frame, { x: 0, y: 0 }, rimStop({ x: 0, y: 0 }, GEO.rear), 5)
  drawTube(frame, GEO.seat, rimStop(GEO.seat, GEO.rear), 4.6)
  drawTube(frame, GEO.headBot, rimStop(GEO.headBot, GEO.front), 5.4)
  el('circle', { cx: GEO.seat.x, cy: GEO.seat.y, r: 5.5, fill: '#F4EBDD', stroke: '#C4B39A', 'stroke-width': 1.4 }, frame)
  el('circle', { cx: GEO.headTop.x, cy: GEO.headTop.y, r: 5.2, fill: '#F4EBDD', stroke: '#C4B39A', 'stroke-width': 1.4 }, frame)

  el('path', {
    d: 'M -76,-116 C -60,-132 -26,-134 -10,-120 C -24,-116 -56,-114 -76,-116 Z',
    fill: '#7A4B34',
  }, frame)
  el('path', {
    d: 'M -68,-120 C -52,-128 -30,-128 -18,-120',
    stroke: '#A56B4E',
    'stroke-width': 2,
    fill: 'none',
    'stroke-linecap': 'round',
  }, frame)

  el('path', {
    d: 'M 122,-118 C 136,-134 154,-140 170,-122',
    fill: 'none',
    stroke: '#C4B39A',
    'stroke-width': 7,
    'stroke-linecap': 'round',
  }, frame)
  el('path', {
    d: 'M 122,-118 C 136,-134 154,-140 170,-122',
    fill: 'none',
    stroke: '#F3E7D4',
    'stroke-width': 5.2,
    'stroke-linecap': 'round',
  }, frame)
  el('path', {
    d: 'M 156,-130 C 164,-126 172,-120 174,-112',
    fill: 'none',
    stroke: '#CDB89A',
    'stroke-width': 7.4,
    'stroke-linecap': 'round',
  }, frame)
  el('ellipse', { cx: 156, cy: -128, rx: 4.2, ry: 3.2, fill: '#E7D3B8' }, frame)

  const bell = el('g', {}, frame)
  el('circle', { r: 5.2, fill: '#D4B15E' }, bell)
  el('circle', { r: 3.2, fill: '#F0D48A' }, bell)
  el('path', {
    d: 'M -2.1,1.4 Q 0,3.3 2.1,1.4',
    stroke: '#A6843E',
    'stroke-width': 0.8,
    fill: 'none',
  }, bell)
  el('circle', { cy: 4.3, r: 1.05, fill: '#C49A45' }, bell)

  const nearThigh = el('line', {
    stroke: '#6A5E56', 'stroke-width': 9.2, 'stroke-linecap': 'round',
  }, root)
  const nearShin = el('line', {
    stroke: '#6A5E56', 'stroke-width': 6.2, 'stroke-linecap': 'round',
  }, root)
  const nearThighHi = el('line', {
    stroke: '#C9B8A8', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.8,
  }, root)
  const nearKnee = el('circle', { r: 4, fill: '#4E4846' }, root)

  const nearCrank = makeCrank(root, '#2A3034')
  el('circle', { r: 8, fill: '#2A3034' }, nearCrank.g)
  el('circle', { r: 3.2, fill: '#C6A15A' }, nearCrank.g)
  const nearFoot = makeFoot(root, '#3E3A3C')

  const bodyG = el('g', {}, root)
  const tail = el('g', {}, bodyG)
  const tailColors = ['#3E312B', '#5C463C', '#6A5348', '#4A382F']
  ;[156, 174, 194, 212].forEach((rot, i) => {
    el('path', {
      d: FEATHER,
      fill: tailColors[i],
      transform: `rotate(${rot}) scale(${1 - i * 0.06})`,
    }, tail)
  })
  el('path', { d: FAR_WING, fill: '#3E312B' }, bodyG)
  el('path', { d: BODY, fill: 'url(#bodyGrad)' }, bodyG)
  el('path', {
    d: 'M -20,-112 C 2,-120 28,-112 36,-104 C 18,-112 -6,-114 -20,-112 Z',
    fill: '#3A2C26',
    opacity: 0.28,
  }, bodyG)
  el('path', {
    d: 'M -52,-158 C -16,-170 18,-164 28,-148 C 6,-156 -24,-156 -52,-158 Z',
    fill: '#C2A892',
    opacity: 0.42,
  }, bodyG)
  el('path', { d: WING, fill: '#5A443C' }, bodyG)
  el('path', { d: WING_BAR, fill: '#C4B2A2', opacity: 0.9 }, bodyG)

  const neck = el('path', {
    fill: 'none',
    stroke: 'url(#neckGrad)',
    'stroke-width': 15,
    'stroke-linecap': 'round',
  }, root)

  const scarf = el('g', {}, root)
  const ribbon = el('path', { fill: '#cc5438' }, scarf)
  el('path', { d: 'M-12 -4 Q-2 1 10 -3 L9 5 Q0 10 -12 4Z', fill: '#e66e41' }, scarf)
  el('circle', { cx: -10, r: 5, fill: '#f58c54' }, scarf)

  const head = el('g', {}, root)
  el('path', { d: SKULL, fill: '#B7C6CE', transform: 'translate(-1.6,1.8)', opacity: 0.55 }, head)
  el('path', { d: SKULL, fill: 'url(#headGrad)' }, head)
  el('ellipse', { cx: 2, cy: -13, rx: 15, ry: 8.5, fill: '#E4C56A', opacity: 0.4 }, head)
  const nape = el('g', { transform: 'translate(-22,-6)' }, head)
  for (const rot of [-18, 0, 16]) {
    el('path', {
      d: 'M 0,0 C 5,2 9,8 7,16 C 3,10 1,4 0,0 Z',
      fill: '#C17A5A',
      transform: `rotate(${rot})`,
    }, nape)
  }
  el('ellipse', { cx: 16, cy: -2, rx: 11, ry: 9, fill: '#D5E2DF' }, head)
  const eye = el('g', { 'clip-path': 'url(#eyeClip)' }, head)
  el('clipPath', { id: 'eyeClip' }, defs)
  el('ellipse', { cx: 17, cy: -3, rx: 7.6, ry: 7 }, svg.querySelector('#eyeClip'))
  el('circle', { cx: 17.6, cy: -3.2, r: 4.3, fill: '#F6F1E4' }, eye)
  el('circle', { cx: 18.3, cy: -3.1, r: 2.35, fill: '#1A1612' }, eye)
  el('circle', { cx: 19.4, cy: -4.3, r: 1.05, fill: '#FFFFFF' }, eye)
  const lid = el('rect', { x: 8, y: -22, width: 20, height: 14, rx: 2, fill: '#F4EEE6' }, eye)

  const beak = el('g', { transform: 'translate(24,2)' }, head)
  el('path', { d: BEAK, fill: 'url(#beakGrad)' }, beak)
  el('path', {
    d: 'M 6,-7 C 40,-15 82,-13 110,-6',
    stroke: '#8C7044',
    'stroke-width': 1.15,
    fill: 'none',
    'stroke-linecap': 'round',
  }, beak)
  el('path', {
    d: 'M 30,-5 C 40,-8 48,-6 50,-3.5',
    stroke: '#8C7044',
    'stroke-width': 0.9,
    fill: 'none',
  }, beak)
  el('path', { d: MANDIBLE, fill: '#C4A46A' }, beak)
  const pouch = el('g', { transform: 'translate(8,8)' }, beak)
  el('path', { d: POUCH, fill: 'url(#pouchGrad)' }, pouch)
  el('path', {
    d: 'M 18,8 C 40,14 62,18 80,16',
    stroke: '#C46238',
    'stroke-width': 0.9,
    fill: 'none',
    opacity: 0.45,
  }, pouch)
  el('path', {
    d: 'M 22,6 C 46,10 64,18 74,26',
    stroke: '#FFF2E4',
    'stroke-width': 1.4,
    fill: 'none',
    opacity: 0.35,
    'stroke-linecap': 'round',
  }, pouch)
  const glint = el('ellipse', {
    cx: 48, cy: -8, rx: 12, ry: 2.6,
    fill: '#FFFFFF', opacity: 0.35,
    transform: 'rotate(-8)',
  }, beak)

  const upperArm = el('path', { fill: '#5C463C' }, root)
  const foreArm = el('path', { fill: '#6A5348' }, root)
  const upperHi = el('line', {
    stroke: '#8D7364', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.75,
  }, root)
  const fringes = [0, 1, 2, 3].map(() => el('path', { fill: '#4A382F' }, root))
  const feathers = el('g', {}, root)
  for (const node of [
    upperArm, foreArm, upperHi, ...fringes, neck, scarf, head, feathers,
    nearThigh, nearShin, nearThighHi, nearKnee, nearCrank.g, nearFoot,
  ]) {
    root.appendChild(node)
  }
  el('ellipse', { cx: -3, cy: 0.5, rx: 8, ry: 4.6, fill: '#5C463C' }, feathers)
  ;[-26, -8, 12].forEach((rot, i) => {
    el('path', {
      d: 'M 0,0 C 8,-3.2 26,-2.4 36,0 C 24,2.6 8,2 0,0 Z',
      fill: i === 1 ? '#7A6154' : '#5A443C',
      transform: `rotate(${rot})`,
    }, feathers)
  })

  const springs = {
    headX: new Spring(52, 11),
    headY: new Spring(52, 11),
    p1x: new Spring(28, 10),
    p1y: new Spring(28, 10),
    p2x: new Spring(26, 9),
    p2y: new Spring(26, 9),
    pouch: new Spring(20, 6.5),
    beak: new Spring(42, 10),
    tail: new Spring(16, 6.5),
    nape: new Spring(18, 7),
  }
  let prevHeadY = null
  let synced = false

  function pose(phase, t) {
    const lift = Math.sin(phase * 2)
    const breath = Math.sin(t * 1.15) * 0.85
    const bobY = -lift * 4.8 - breath
    const bodyRot = -lift * 1.05 + Math.sin(phase) * 1.25
    return { lift, bobY, bodyRot }
  }

  return {
    update(t, dt, draw = true) {
      const phase = CRANK_RATE * t + PHASE0
      const { lift, bobY, bodyRot } = pose(phase, t)
      const neckRoot = bodyPoint(GEO.neckRoot, bobY, bodyRot)
      const headBase = bodyPoint(GEO.head, bobY, bodyRot)
      const stretchX = Math.sin(phase * 2 - 0.45) * 4
      const stretchY = Math.sin(phase * 2 - 0.7) * 3.4
      const headTargetX = headBase.x + stretchX
      const headTargetY = headBase.y + stretchY
      const follow = synced ? (target, spring) => spring.step(target, dt) : (target, spring) => spring.sync(target)
      const hx = follow(headTargetX, springs.headX)
      const hy = follow(headTargetY, springs.headY)

      let vy = 0
      if (prevHeadY != null && dt > 0) vy = (hy - prevHeadY) / dt
      prevHeadY = hy

      const headRot = -bodyRot * 0.82 + Math.sin(phase * 2 - 0.3) * 0.55
      const pouchTarget = Math.max(-12, Math.min(12, -vy * 0.075)) + Math.sin(phase * 2 - 0.4) * 2.4
      const pouchV = follow(pouchTarget, springs.pouch)
      const beakV = follow(Math.sin(phase * 2 - 0.55) * 1.8 + pouchV * 0.1, springs.beak)
      const tailV = follow(Math.sin(phase * 2 - 1.05) * 3.6 - bodyRot * 0.45, springs.tail)
      const napeV = follow(Math.sin(phase * 2 - 1.25) * 5, springs.nape)
      const neckEnd = localTo(hx, hy, headRot, { x: -18, y: 12 })
      const p1x = follow(neckRoot.x - 20, springs.p1x)
      const p1y = follow(neckRoot.y - 46, springs.p1y)
      const p2x = follow(neckEnd.x - 18, springs.p2x)
      const p2y = follow(neckEnd.y + 14, springs.p2y)
      synced = true
      if (!draw) return

      bodyG.setAttribute(
        'transform',
        `translate(${GEO.pivot.x},${(GEO.pivot.y + bobY).toFixed(2)}) rotate(${bodyRot.toFixed(3)}) translate(${-GEO.pivot.x},${-GEO.pivot.y})`,
      )

      const hip = bodyPoint(GEO.hip, bobY, bodyRot)
      const shoulder = bodyPoint(GEO.shoulder, bobY, bodyRot)
      head.setAttribute('transform', `translate(${hx.toFixed(2)},${hy.toFixed(2)}) rotate(${headRot.toFixed(3)})`)

      tail.setAttribute(
        'transform',
        `translate(${GEO.tail.x},${GEO.tail.y}) rotate(${tailV.toFixed(2)})`,
      )
      nape.setAttribute('transform', `translate(-22,-6) rotate(${napeV.toFixed(2)})`)

      const sy = Math.max(0.82, 1 + pouchV * 0.022)
      beak.setAttribute('transform', `translate(24,2) rotate(${beakV.toFixed(2)})`)
      pouch.setAttribute(
        'transform',
        `translate(6,10) rotate(${(pouchV * 0.85).toFixed(2)}) scale(1,${sy.toFixed(3)})`,
      )
      const blinkCycle = 5.4
      const bp = ((t % blinkCycle) + blinkCycle) % blinkCycle
      let blink = 0
      if (bp > 5.1) blink = Math.sin(Math.min(1, (bp - 5.1) / 0.3) * Math.PI)
      lid.setAttribute('transform', `translate(0,${(blink * 13).toFixed(2)})`)
      glint.setAttribute('cx', (46 + Math.sin(t * 1.7) * 10).toFixed(2))
      glint.setAttribute('opacity', (0.22 + Math.sin(t * 2.1) * 0.12).toFixed(3))

      const p0 = neckRoot
      const p1 = { x: p1x, y: p1y }
      const p2 = { x: p2x, y: p2y }
      const p3 = neckEnd
      neck.setAttribute('d', neckCurve(p0, p1, p2, p3))
      // Midpoint of the cubic neck, with the loose end trailing in the wind.
      const scarfX = (p0.x + 3 * p1.x + 3 * p2.x + p3.x) / 8
      const scarfY = (p0.y + 3 * p1.y + 3 * p2.y + p3.y) / 8
      const flutter = Math.sin(t * 8) * 6
      scarf.setAttribute('transform', `translate(${scarfX},${scarfY})`)
      ribbon.setAttribute('d', `M-8 -3 Q-26 ${flutter - 8} -46 -5 T-88 ${-12 - flutter} l9 8 -11 6 Q-63 ${9 - flutter} -45 4 T-8 3Z`)
      neckGrad.setAttribute('x1', p0.x.toFixed(2))
      neckGrad.setAttribute('y1', p0.y.toFixed(2))
      neckGrad.setAttribute('x2', p3.x.toFixed(2))
      neckGrad.setAttribute('y2', p3.y.toFixed(2))

      const crankDeg = (phase * 180) / Math.PI
      const wheelDeg = ((ROAD_SPEED * t / (WHEEL_R * SCALE)) * 180) / Math.PI
      rearSpin.setAttribute('transform', `rotate(${wheelDeg.toFixed(2)})`)
      frontSpin.setAttribute('transform', `rotate(${wheelDeg.toFixed(2)})`)

      farCrank.g.setAttribute('transform', `rotate(${(crankDeg + 180).toFixed(2)})`)
      farCrank.level.setAttribute('transform', `rotate(${(-(crankDeg + 180)).toFixed(2)})`)
      nearCrank.g.setAttribute('transform', `rotate(${crankDeg.toFixed(2)})`)
      nearCrank.level.setAttribute('transform', `rotate(${(-crankDeg).toFixed(2)})`)

      const nearPedal = {
        x: Math.cos(phase) * CRANK_R,
        y: Math.sin(phase) * CRANK_R,
      }
      const farPedal = {
        x: Math.cos(phase + Math.PI) * CRANK_R,
        y: Math.sin(phase + Math.PI) * CRANK_R,
      }
      const farHip = { x: hip.x - 7, y: hip.y + 2 }
      const nearKneePt = solveTwoBone(hip, nearPedal, THIGH, SHIN, KNEE_BEND)
      const farKneePt = solveTwoBone(farHip, farPedal, THIGH, SHIN, KNEE_BEND)
      setLine(nearThigh, hip, nearKneePt)
      setLine(nearShin, nearKneePt, nearPedal)
      const thi = upOffset(hip, nearKneePt, 2.1)
      setLine(nearThighHi, thi.a, thi.b)
      nearKnee.setAttribute('cx', nearKneePt.x.toFixed(2))
      nearKnee.setAttribute('cy', nearKneePt.y.toFixed(2))
      setLine(farThigh, farHip, farKneePt)
      setLine(farShin, farKneePt, farPedal)
      farKnee.setAttribute('cx', farKneePt.x.toFixed(2))
      farKnee.setAttribute('cy', farKneePt.y.toFixed(2))
      nearFoot.setAttribute('transform', `translate(${nearPedal.x.toFixed(2)},${nearPedal.y.toFixed(2)})`)
      farFoot.setAttribute('transform', `translate(${farPedal.x.toFixed(2)},${farPedal.y.toFixed(2)})`)

      const elbow = solveTwoBone(shoulder, GEO.grip, ARM_UPPER, ARM_FORE, ELBOW_BEND)
      upperArm.setAttribute('d', taperedPolygon(shoulder, elbow, 6.2, 4.2))
      foreArm.setAttribute('d', taperedPolygon(elbow, GEO.grip, 4.2, 2.5))
      const uhi = upOffset(shoulder, elbow, 2.4)
      setLine(upperHi, uhi.a, uhi.b)

      const nrm = downNormal(elbow, GEO.grip)
      const ax = GEO.grip.x - elbow.x
      const ay = GEO.grip.y - elbow.y
      for (let i = 0; i < fringes.length; i++) {
        const u = 0.38 + i * 0.16
        const len = 16 + (i % 2) * 7
        const base = { x: elbow.x + ax * u, y: elbow.y + ay * u }
        const tip = {
          x: base.x + nrm.nx * len - (ax / nrm.len) * 6,
          y: base.y + nrm.ny * len - (ay / nrm.len) * 6,
        }
        fringes[i].setAttribute('d', taperedPolygon(base, tip, 3.1 - i * 0.25, 0.35))
      }
      const foreDeg = (Math.atan2(ay, ax) * 180) / Math.PI
      feathers.setAttribute(
        'transform',
        `translate(${GEO.grip.x},${GEO.grip.y}) rotate(${foreDeg.toFixed(2)})`,
      )

      bell.setAttribute(
        'transform',
        `translate(148,-134) rotate(${(Math.sin(phase * 2 - 0.2) * 3.2).toFixed(2)})`,
      )

      const shadowRx = 126 - lift * 7
      shadow.setAttribute('rx', shadowRx.toFixed(2))
      shadow.setAttribute('opacity', (0.15 - lift * 0.03).toFixed(3))
    },
  }
}
