import { WORLD, Y, ROAD_SPEED, wrap } from './world.js'
import { el } from './svg.js'

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Repeat a single tile past the right edge even at the end of its travel.
function makeStrip(parent, tileW, draw) {
  const g = el('g', {}, parent)
  const id = 'coast-' + parent.childElementCount
  const tile = el('g', { id }, g)
  draw(tile)
  for (let x = tileW; x < WORLD.w + tileW; x += tileW) {
    el('use', { href: '#' + id, x }, g)
  }
  return { g, tileW }
}

function hillPath(tileW, baseline, seamRise, inner, depth) {
  const pts = [[0, seamRise], ...inner, [tileW, seamRise]]
  const n = pts.length
  const at = (i) => {
    if (i < 0) return [pts[n - 2][0] - tileW, pts[n - 2][1]]
    if (i >= n) return [pts[1][0] + tileW, pts[1][1]]
    return pts[i]
  }
  const yOf = (rise) => baseline - rise
  let d = `M 0 ${yOf(seamRise).toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const y1 = yOf(p1[1])
    const y2 = yOf(p2[1])
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = y1 + (y2 - yOf(p0[1])) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = y2 - (yOf(p3[1]) - y1) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${y2.toFixed(1)}`
  }
  d += ` L ${tileW} ${(baseline + depth).toFixed(1)} L 0 ${(baseline + depth).toFixed(1)} Z`
  return d
}

function cloud(parent, x, y, scale, opacity) {
  const g = el('g', { transform: `translate(${x},${y}) scale(${scale})`, opacity }, parent)
  const puffs = [
    [0, 0, 38],
    [30, 8, 28],
    [-32, 10, 26],
    [10, -18, 24],
    [42, -4, 18],
    [-12, 6, 20],
  ]
  for (const [dx, dy, r] of puffs) {
    el('circle', { cx: dx, cy: dy, r, fill: 'url(#cloud)' }, g)
  }
}

function cypress(parent, x, y, scale) {
  const g = el('g', { transform: `translate(${x},${y}) scale(${scale})` }, parent)
  el('path', {
    d: 'M 0,0 C 4,-28 16,-58 28,-92',
    stroke: '#1C3330',
    'stroke-width': 3.2,
    fill: 'none',
    'stroke-linecap': 'round',
  }, g)
  el('ellipse', { cx: 36, cy: -98, rx: 28, ry: 13, fill: '#243E3A' }, g)
  el('ellipse', { cx: 16, cy: -104, rx: 22, ry: 12, fill: '#2C4A44' }, g)
  el('ellipse', { cx: 46, cy: -90, rx: 16, ry: 9, fill: '#1E3834' }, g)
  el('ellipse', { cx: 26, cy: -112, rx: 14, ry: 8, fill: '#31564E' }, g)
}

function lighthouse(parent, x, y) {
  el('path', {
    d: `M ${x - 8} ${y} L ${x - 4.5} ${y - 52} L ${x + 4.5} ${y - 52} L ${x + 8} ${y} Z`,
    fill: '#E7EEF0',
  }, parent)
  el('rect', { x: x - 6, y: y - 62, width: 12, height: 12, rx: 0.5, fill: '#E4D7B8' }, parent)
  el('polygon', {
    points: `${x - 9},${y - 62} ${x},${y - 76} ${x + 9},${y - 62}`,
    fill: '#A45A52',
  }, parent)
  el('rect', { x: x - 10, y: y - 3, width: 20, height: 5, rx: 1, fill: '#F2EFE8' }, parent)
  el('rect', { x: x - 2.2, y: y - 58, width: 4.4, height: 6, fill: '#F6E7C0', opacity: 0.9 }, parent)
}

function sailboat(parent) {
  el('path', {
    d: 'M -18,0 Q 0,8 20,0 Q 8,4 -18,0 Z',
    fill: '#F6F1E8',
  }, parent)
  el('path', {
    d: 'M -14,0 Q 0,5 16,0',
    stroke: '#CDB89A',
    'stroke-width': 1,
    fill: 'none',
  }, parent)
  el('line', { x1: 1, y1: 0, x2: 1, y2: -32, stroke: '#5C5148', 'stroke-width': 1.1 }, parent)
  el('path', { d: 'M 2,-30 L 2,-4 L 16,-9 Z', fill: '#FFF9F2' }, parent)
  el('path', { d: 'M 0,-26 L 0,-6 L -12,-10 Z', fill: '#F0E2D0' }, parent)
  el('ellipse', { cx: 2, cy: 5, rx: 14, ry: 2.2, fill: '#1A4E5C', opacity: 0.18 }, parent)
}

function buoy(parent) {
  el('ellipse', { cx: 0, cy: 8, rx: 8, ry: 2.4, fill: '#1A4E5C', opacity: 0.2 }, parent)
  el('line', { x1: 0, y1: 6, x2: 0, y2: -2, stroke: '#8A7568', 'stroke-width': 1.4 }, parent)
  el('circle', { cy: -6, r: 5.2, fill: '#D06A58' }, parent)
  el('circle', { cx: -1.4, cy: -7.6, r: 1.6, fill: '#F2C2B4', opacity: 0.8 }, parent)
}

function blade(parent, x, y, h, lean, color, width) {
  el('path', {
    d: `M ${x.toFixed(1)} ${y.toFixed(1)} C ${(x + lean * 0.35).toFixed(1)} ${(y - h * 0.45).toFixed(1)}, ${(x + lean).toFixed(1)} ${(y - h * 0.78).toFixed(1)}, ${(x + lean * 1.05).toFixed(1)} ${(y - h).toFixed(1)}`,
    stroke: color,
    'stroke-width': width,
    fill: 'none',
    'stroke-linecap': 'round',
  }, parent)
}

function flower(parent, x, y, color) {
  el('line', {
    x1: x, y1: y, x2: x + 1, y2: y - 14,
    stroke: '#5C7A48',
    'stroke-width': 1.15,
    'stroke-linecap': 'round',
  }, parent)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - 0.4
    el('circle', {
      cx: (x + 1 + Math.cos(a) * 3.1).toFixed(2),
      cy: (y - 14 + Math.sin(a) * 3.1).toFixed(2),
      r: 2,
      fill: color,
    }, parent)
  }
  el('circle', { cx: x + 1, cy: y - 14, r: 1.45, fill: '#F6E7A8' }, parent)
}

// The profile is periodic. Only the phase moves, so paths are built once.
function swell(parent, y, amplitude, wavelength, speed, attrs, bottom) {
  const g = el('g', {}, parent)
  const size = Math.ceil(WORLD.w / wavelength) + 1
  const arc = wavelength / 4
  let d = 'M 0 ' + y
  for (let i = 0; i < size; i++) {
    d += ` q ${arc} ${-2 * amplitude} ${2 * arc} 0 t ${2 * arc} 0`
  }
  if (bottom) d += ` V ${bottom} H 0 Z`
  el('path', { d, ...attrs }, g)
  return { strip: { g, tileW: wavelength }, speed }
}

function grassField(parent, tileW, baseY, seed, opts) {
  const rand = mulberry32(seed)
  const colors = ['#6E8F5C', '#557844', '#87A56C', '#3F6240', '#75945E']
  const step = opts.step
  for (let x = 0; x < tileW; x += step) {
    const n = rand()
    const swell = Math.sin((x / tileW) * Math.PI * 2) * opts.swell
    const h = opts.h0 + n * opts.h1 + swell
    const lean = (rand() - 0.42) * opts.lean
    const y = baseY + rand() * opts.jitter
    blade(parent, x, y, h, lean, colors[(rand() * colors.length) | 0], opts.width * (0.75 + rand() * 0.6))
    if (rand() > 0.86) {
      const tipX = x + lean * 1.05
      const tipY = y - h
      el('ellipse', {
        cx: tipX.toFixed(1),
        cy: tipY.toFixed(1),
        rx: 1.5,
        ry: 3.2,
        fill: '#C9D3A4',
        opacity: 0.8,
      }, parent)
    }
  }
}

export function createScenery(svg, defs) {
  el('linearGradient', { id: 'sky', x1: '0', y1: '0', x2: '0', y2: '1' }, defs)
  const sky = svg.querySelector('#sky')
  const skyStops = [
    ['0%', '#6EADD0'],
    ['30%', '#93C6DE'],
    ['58%', '#B9D8E8'],
    ['80%', '#D7E6EE'],
    ['91%', '#E7EAE4'],
    ['97%', '#F6E7C8'],
    ['100%', '#F4D9B6'],
  ]
  for (const [offset, color] of skyStops) {
    el('stop', { offset, 'stop-color': color }, sky)
  }

  el('radialGradient', { id: 'sunHalo', cx: '50%', cy: '50%', r: '50%' }, defs)
  const halo = svg.querySelector('#sunHalo')
  el('stop', { offset: '0%', 'stop-color': '#FFF8E6', 'stop-opacity': '1' }, halo)
  el('stop', { offset: '16%', 'stop-color': '#FFE3A6', 'stop-opacity': '0.95' }, halo)
  el('stop', { offset: '42%', 'stop-color': '#FFD9A0', 'stop-opacity': '0.28' }, halo)
  el('stop', { offset: '100%', 'stop-color': '#FFD9A0', 'stop-opacity': '0' }, halo)

  el('radialGradient', { id: 'cloud', cx: '50%', cy: '45%', r: '50%' }, defs)
  const cloudG = svg.querySelector('#cloud')
  el('stop', { offset: '0%', 'stop-color': '#FFF9F2', 'stop-opacity': '0.92' }, cloudG)
  el('stop', { offset: '55%', 'stop-color': '#FFF9F2', 'stop-opacity': '0.45' }, cloudG)
  el('stop', { offset: '100%', 'stop-color': '#FFF9F2', 'stop-opacity': '0' }, cloudG)

  el('linearGradient', { id: 'sea', x1: '0', y1: '0', x2: '0', y2: '1' }, defs)
  const sea = svg.querySelector('#sea')
  el('stop', { offset: '0%', 'stop-color': '#8EB8C2' }, sea)
  el('stop', { offset: '28%', 'stop-color': '#3E92A0' }, sea)
  el('stop', { offset: '62%', 'stop-color': '#1C6E80' }, sea)
  el('stop', { offset: '100%', 'stop-color': '#2F9C98' }, sea)

  el('linearGradient', { id: 'road', x1: '0', y1: '0', x2: '0', y2: '1' }, defs)
  const road = svg.querySelector('#road')
  el('stop', { offset: '0%', 'stop-color': '#6C747A' }, road)
  el('stop', { offset: '22%', 'stop-color': '#596168' }, road)
  el('stop', { offset: '100%', 'stop-color': '#3C444A' }, road)

  el('linearGradient', { id: 'bank', x1: '0', y1: '0', x2: '0', y2: '1' }, defs)
  const bank = svg.querySelector('#bank')
  el('stop', { offset: '0%', 'stop-color': '#D2C09A' }, bank)
  el('stop', { offset: '28%', 'stop-color': '#B7C48A' }, bank)
  el('stop', { offset: '62%', 'stop-color': '#6E8A58' }, bank)
  el('stop', { offset: '100%', 'stop-color': '#4E6A48' }, bank)

  el('radialGradient', { id: 'glitter', cx: '50%', cy: '50%', r: '50%' }, defs)
  const glitter = svg.querySelector('#glitter')
  el('stop', { offset: '0%', 'stop-color': '#FFF2CC', 'stop-opacity': '0.55' }, glitter)
  el('stop', { offset: '100%', 'stop-color': '#FFF2CC', 'stop-opacity': '0' }, glitter)

  const root = el('g', { id: 'scenery' }, svg)

  el('rect', { x: 0, y: 0, width: WORLD.w, height: Y.horizon + 12, fill: 'url(#sky)' }, root)
  el('ellipse', {
    cx: 1180, cy: Y.horizon - 8, rx: 420, ry: 70,
    fill: '#F8E2B8', opacity: 0.45,
  }, root)
  const sun = el('g', { id: 'sun' }, root)
  el('circle', { cx: 1160, cy: 438, r: 210, fill: 'url(#sunHalo)' }, sun)
  el('circle', { cx: 1160, cy: 438, r: 28, fill: '#FFE7B0' }, sun)
  el('circle', { cx: 1160, cy: 438, r: 14, fill: '#FFF8E8' }, sun)

  const farClouds = makeStrip(root, 2000, (g) => {
    cloud(g, 120, 168, 1.15, 0.85)
    cloud(g, 520, 230, 0.8, 0.7)
    cloud(g, 860, 140, 1.35, 0.8)
    cloud(g, 1280, 210, 0.95, 0.75)
    cloud(g, 1680, 160, 1.05, 0.72)
  })

  const farHills = makeStrip(root, 1600, (g) => {
    el('path', {
      d: hillPath(1600, Y.horizon + 6, 24, [
        [150, 30], [300, 54], [460, 32], [620, 68], [800, 38],
        [980, 74], [1160, 36], [1340, 58],
      ], 160),
      fill: '#D3E2EA',
    }, g)
  })

  const midHills = makeStrip(root, 1700, (g) => {
    const peaks = [
      [130, 44], [280, 86], [430, 58], [590, 122], [760, 70],
      [940, 102], [1120, 56], [1300, 92], [1500, 48],
    ]
    el('path', {
      d: hillPath(1700, Y.horizon + 2, 36, peaks, 180),
      fill: '#9BB4C2',
    }, g)
    lighthouse(g, 590, Y.horizon + 2 - 122)
  })

  const nearHills = makeStrip(root, 1600, (g) => {
    el('path', {
      d: hillPath(1600, Y.horizon, 22, [
        [110, 26], [250, 52], [390, 30], [540, 58], [720, 28],
        [900, 66], [1080, 34], [1260, 54], [1440, 26],
      ], 170),
      fill: '#6D8C9C',
    }, g)
    cypress(g, 250, Y.horizon - 52, 0.72)
    cypress(g, 900, Y.horizon - 66, 1)
    cypress(g, 1260, Y.horizon - 54, 0.84)
  })

  const nearClouds = makeStrip(root, 1800, (g) => {
    cloud(g, 200, 300, 1.05, 0.9)
    cloud(g, 640, 360, 0.75, 0.8)
    cloud(g, 980, 280, 1.2, 0.85)
    cloud(g, 1420, 340, 0.85, 0.78)
    cloud(g, 1680, 520, 0.7, 0.55)
  })

  el('rect', {
    x: 0, y: Y.horizon - 4, width: WORLD.w, height: Y.roadTop - Y.horizon + 20,
    fill: 'url(#sea)',
  }, root)

  const reflection = el('ellipse', {
    cx: 1160,
    cy: Y.horizon + 78,
    rx: 26,
    ry: 48,
    fill: 'url(#glitter)',
    opacity: 0.4,
  }, root)

  const waves = [
    swell(root, Y.horizon + 26, 5.5, 570, 77, { fill: '#3E8C9A', opacity: 0.3 }, Y.horizon + 130),
    swell(root, Y.horizon + 58, 4.2, 392, 84, { fill: '#D7F3EE', opacity: 0.14 }, Y.horizon + 110),
    swell(root, Y.horizon + 92, 8.5, 740, -76, { fill: '#1A6574', opacity: 0.34 }, Y.horizon + 210),
    swell(root, Y.horizon + 138, 11, 870, 146, { fill: '#145E6C', opacity: 0.22 }, Y.shore + 8),
  ]

  const gulls = []
  const gullStrip = makeStrip(root, 2100, (g) => {
    const specs = [
      { x: 180, y: 188, s: 1, flap: 2.1, phase: 0.2 },
      { x: 620, y: 150, s: 0.65, flap: 1.5, phase: 1.5 },
      { x: 1040, y: 240, s: 1.1, flap: 2.5, phase: 2.2 },
      { x: 1560, y: 176, s: 0.8, flap: 1.8, phase: 0.7 },
      { x: 1880, y: 210, s: 0.55, flap: 2.8, phase: 3 },
    ]
    for (const spec of specs) {
      const group = el('g', { transform: `translate(${spec.x},${spec.y + 280})` }, g)
      el('ellipse', { rx: 2.2 * spec.s, ry: 1.1 * spec.s, fill: '#F7F5F1' }, group)
      const left = el('line', {
        x1: 0, y1: 0, x2: -12 * spec.s, y2: -4,
        stroke: '#F7F5F1',
        'stroke-width': 1.35 * spec.s,
        'stroke-linecap': 'round',
      }, group)
      const right = el('line', {
        x1: 0, y1: 0, x2: 13 * spec.s, y2: -3,
        stroke: '#F4F1EA',
        'stroke-width': 1.35 * spec.s,
        'stroke-linecap': 'round',
      }, group)
      gulls.push({ ...spec, left, right })
    }
  })

  let boat, marker
  const seaLife = makeStrip(root, 2400, (g) => {
    boat = el('g', {}, g)
    sailboat(boat)
    marker = el('g', {}, g)
    buoy(marker)
  })

  const sparkles = []
  for (let i = 0; i < 18; i++) {
    const node = el('ellipse', {
      rx: 1.3,
      ry: 0.7,
      fill: '#F8FBFA',
    }, root)
    sparkles.push({
      node,
      x0: (i * 97 + 40) % WORLD.w,
      y: Y.horizon + 36 + ((i * 47) % 150),
      phase: i * 0.7,
    })
  }

  const caps = []
  for (let i = 0; i < 9; i++) {
    const node = el('path', {
      d: 'M 0 0 q 9 -3.4 18 0.4',
      fill: 'none',
      stroke: '#F4FBFA',
      'stroke-width': 1.6,
      'stroke-linecap': 'round',
    }, root)
    caps.push({ node, x0: (i * 180 + 30) % WORLD.w, phase: i * 1.3 })
  }

  el('rect', {
    x: 0, y: Y.shore - 8, width: WORLD.w, height: Y.roadTop - Y.shore + 28,
    fill: '#E6D2A6',
  }, root)
  el('rect', {
    x: 0, y: Y.shore - 2, width: WORLD.w, height: 16,
    fill: '#C9B48A',
    opacity: 0.85,
  }, root)
  el('rect', {
    x: 0, y: Y.roadTop - 26, width: WORLD.w, height: 36,
    fill: '#B39A78',
  }, root)
  el('path', {
    d: `M 0 ${Y.roadTop - 8} Q 180 ${Y.roadTop - 20} 360 ${Y.roadTop - 6} T 760 ${Y.roadTop - 10} T 1200 ${Y.roadTop - 4} T 1600 ${Y.roadTop - 12}`,
    stroke: '#8C7356',
    'stroke-width': 2,
    fill: 'none',
    opacity: 0.45,
  }, root)

  waves.push(
    swell(root, Y.shore + 2, 4.2, 350, 67, { fill: 'none', stroke: '#F7FBFA', 'stroke-width': 3.4, opacity: 0.72 }),
    swell(root, Y.shore - 1, 3.2, 310, 53, { fill: 'none', stroke: '#FFFFFF', 'stroke-width': 1.3, opacity: 0.8 }),
  )

  el('rect', {
    x: 0, y: Y.roadTop, width: WORLD.w, height: Y.roadBottom - Y.roadTop,
    fill: 'url(#road)',
  }, root)
  el('rect', {
    x: 0, y: Y.roadTop, width: WORLD.w, height: 10,
    fill: '#000',
    opacity: 0.06,
  }, root)
  el('line', {
    x1: 0, y1: Y.roadTop + 14, x2: WORLD.w, y2: Y.roadTop + 14,
    stroke: '#EFE4CC',
    'stroke-width': 3,
    opacity: 0.8,
  }, root)
  el('line', {
    x1: 0, y1: Y.roadBottom - 10, x2: WORLD.w, y2: Y.roadBottom - 10,
    stroke: '#E7DCC4',
    'stroke-width': 3,
    opacity: 0.55,
  }, root)
  el('rect', {
    x: 0, y: Y.roadBottom, width: WORLD.w, height: Y.plants + 80,
    fill: '#D2C09A',
  }, root)
  el('rect', {
    x: 0, y: Y.plants + 20, width: WORLD.w, height: WORLD.h,
    fill: 'url(#bank)',
  }, root)

  const dashes = makeStrip(root, 240, (g) => {
    el('rect', {
      x: 0,
      y: Y.ground - 26,
      width: 52,
      height: 6,
      rx: 2,
      fill: '#F3E6C4', opacity: 0.72,
    }, g)
  })

  const stains = makeStrip(root, 1440, (g) => {
    const marks = [
      [80, Y.ground - 8, 36, 7],
      [260, Y.ground + 18, 50, 8],
      [480, Y.ground - 40, 24, 5],
      [700, Y.ground + 8, 64, 9],
      [980, Y.ground - 14, 30, 6],
      [1200, Y.ground + 24, 44, 7],
    ]
    for (const [x, y, rx, ry] of marks) {
      el('ellipse', { cx: x, cy: y, rx, ry, fill: '#4A5258', opacity: 0.28 }, g)
    }
    el('path', {
      d: `M 540 ${Y.ground - 6} q 12 8 8 18 q 6 6 16 8`,
      stroke: '#343B40',
      'stroke-width': 1.1,
      fill: 'none',
      opacity: 0.45,
    }, g)
  })

  const meadow = makeStrip(root, 1100, g => {
    el('path', {
      d: 'M-1 1185 Q130 1202 275 1187 T550 1189 T825 1184 Q968 1168 1101 1185 V1310 H0Z',
      fill: '#adb77e',
    }, g)
    el('path', {
      d: 'M-1 1208 Q110 1183 230 1203 T502 1200 T786 1212 Q966 1238 1101 1208 V1310 H0Z',
      fill: '#849c70',
    }, g)
  })

  const fringe = makeStrip(root, 1100, (g) => {
    grassField(g, 1100, Y.plants + 52, 3, {
      step: 18, h0: 28, h1: 42, lean: 18, swell: 8, jitter: 10, width: 1.35,
    })
    el('path', {
      d: 'M-1 1218 Q180 1243 380 1224 T740 1220 Q920 1193 1101 1218 V1310 H0Z',
      fill: '#547d62',
    }, g)
    const rand = mulberry32(11)
    for (let i = 0; i < 9; i++) {
      flower(g, 40 + rand() * 1040, Y.plants + 28 + rand() * 36, rand() > 0.5 ? '#FFF7E2' : '#F7AC56')
    }
  })

  const strips = [
    { strip: farClouds, speed: 8 },
    { strip: farHills, speed: 12 },
    { strip: midHills, speed: 22 },
    { strip: nearHills, speed: 36 },
    { strip: nearClouds, speed: 18 },
    { strip: gullStrip, speed: 30 },
    { strip: seaLife, speed: 48 },
    ...waves,
    { strip: dashes, speed: ROAD_SPEED },
    { strip: stains, speed: ROAD_SPEED },
    { strip: meadow, speed: 227 },
    { strip: fringe, speed: 248 },
  ]

  return {
    update(t) {
      for (const { strip, speed } of strips) {
        const offset = -wrap(speed * t, strip.tileW)
        strip.g.setAttribute('transform', `translate(${offset.toFixed(2)},0)`)
      }

      reflection.setAttribute('ry', (46 + Math.sin(t * 1.6) * 6).toFixed(2))
      reflection.setAttribute('opacity', (0.28 + Math.sin(t * 2.2) * 0.06).toFixed(3))

      const boatY = Y.horizon + 92 + Math.sin(t * 1.25 + 0.4) * 2.6
      boat.setAttribute('transform', `translate(1280,${boatY.toFixed(2)})`)
      const buoyY = Y.horizon + 148 + Math.sin(t * 1.8 + 1.2) * 1.8
      marker.setAttribute('transform', `translate(460,${buoyY.toFixed(2)})`)

      for (const g of gulls) {
        const flap = Math.sin(t * g.flap + g.phase)
        const lift = 3.2 + flap * 5.2
        g.left.setAttribute('y2', (-lift * g.s).toFixed(2))
        g.right.setAttribute('y2', ((-lift + 0.8) * g.s).toFixed(2))
      }

      for (const s of sparkles) {
        const x = wrap(s.x0 - t * 36, WORLD.w)
        const tw = Math.sin(t * 2.4 + s.phase)
        s.node.setAttribute('cx', x.toFixed(1))
        s.node.setAttribute('cy', (s.y + Math.sin(t * 1.2 + s.phase) * 2).toFixed(1))
        s.node.setAttribute('opacity', (0.05 + 0.7 * Math.pow(Math.max(0, tw), 3)).toFixed(3))
      }

      for (const c of caps) {
        const x = wrap(c.x0 - t * 64, WORLD.w)
        const y = Y.horizon + 118 + Math.sin(t * 1.4 + c.phase) * 7
        const o = 0.15 + 0.45 * Math.max(0, Math.sin(t * 1.1 + c.phase))
        c.node.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`)
        c.node.setAttribute('opacity', o.toFixed(3))
      }
    },
  }
}
