import { createRider } from './rider.js'
import { createScenery } from './scenery.js'
import { el } from './svg.js'

export function createSeaside() {
  const svg = el('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    width: 1440, height: 1080, viewBox: '120 250 1360 1020',
  })
  const defs = el('defs', {}, svg)
  const scenery = createScenery(svg, defs)
  const rider = createRider(svg, defs)
  const sun = svg.querySelector('#sun')
  let seconds

  function reset() {
    seconds = 4.16
    scenery.update(seconds)
    // Settle the springs before drawing the initial pose.
    for (let frame = -84; frame <= 0; frame++) rider.update(seconds + frame / 60, 1 / 60, frame === 0)
  }

  function advance(dt) {
    if (dt <= 0) return
    // Integrate a slow frame in small steps, but write to the DOM only once.
    const steps = Math.ceil(dt * 60)
    const step = dt / steps
    for (let i = 1; i <= steps; i++) {
      seconds += step
      rider.update(seconds, step, i === steps)
    }
    scenery.update(seconds)
  }

  function fit(width, height) {
    if (!width || !height) return
    // Preserve the 4:3 cover framing and keep the wheel contact line stable on resize.
    const ratio = Math.min(2.1, Math.max(0.56, width / height))
    const w = Math.min(1550, Math.max(1360, 760 * ratio), 1190 * ratio)
    const viewHeight = w / ratio
    const top = 1072 - viewHeight * (822 / 1020)
    svg.setAttribute('viewBox', [800 - w / 2, top, w, viewHeight].join(' '))
    sun.setAttribute('transform', `translate(${Math.min(0, w * 0.34 - 360)},${Math.max(0, top + 80 - 438)})`)
  }
  reset()
  return { svg, advance, reset, fit }
}
