import { createSeaside } from './scene.js'

const { svg, advance } = createSeaside()
const button = document.querySelector('button')
const zh = navigator.language.startsWith('zh')
document.documentElement.lang = zh ? 'zh-CN' : 'en'
svg.setAttribute('role', 'img')
svg.setAttribute('aria-label', zh ? '一只鹈鹕沿着海岸骑车' : 'A pelican cycles along the coast')
button.before(svg)

const motion = matchMedia('(prefers-reduced-motion: reduce)')
let paused = motion.matches
let frame = 0
let previous = 0

function draw(now) {
  if (previous) advance(Math.min((now - previous) / 1000, 0.05))
  previous = now
  frame = requestAnimationFrame(draw)
}

function sync() {
  cancelAnimationFrame(frame)
  previous = 0
  button.toggleAttribute('data-paused', paused)
  button.title = paused ? (zh ? '播放' : 'Play') : (zh ? '暂停' : 'Pause')
  button.setAttribute('aria-label', button.title)
  if (!paused && !document.hidden) frame = requestAnimationFrame(draw)
}

button.addEventListener('click', () => {
  paused = !paused
  sync()
})
motion.addEventListener('change', () => {
  paused = motion.matches
  sync()
})
document.addEventListener('visibilitychange', sync)
sync()
