import { createRider } from './rider.js'
import { createScenery } from './scenery.js'
import { el } from './svg.js'

export function createSeaside() {
  const svg = el('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    width: 1440, height: 1080, viewBox: '120 250 1360 1020',
  })
  const defs = el('defs', {}, svg)
  let seconds = 4.16
  const scenery = createScenery(svg, defs)
  scenery.update(seconds)
  const rider = createRider(svg, defs)
  // Only the last pose is visible. Settle the same springs without writing intermediate SVGs.
  for (let frame = -84; frame < 0; frame++) rider.update(seconds + frame / 60, 1 / 60, false)
  rider.update(seconds, 1 / 60)

  function advance(dt) {
    seconds += dt
    scenery.update(seconds)
    rider.update(seconds, dt)
  }
  return { svg, advance }
}
