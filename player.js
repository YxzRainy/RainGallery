const zh = navigator.language.startsWith('zh')
const label = (cn, en) => zh ? cn : en
const embedded = window.self !== window.top
const root = document.documentElement
const main = document.querySelector('main')
const stage = document.querySelector('.stage')
const solo = document.body.classList.contains('solo')
root.lang = zh ? 'zh-CN' : 'en'
root.classList.toggle('embedded', embedded)

function icon(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`
}

function tool(name, title, paths, href) {
  const el = document.createElement(href ? 'a' : 'button')
  if (href) el.href = href
  el.className = name
  el.title = title
  el.setAttribute('aria-label', title)
  el.innerHTML = icon(paths)
  return el
}

function header() {
  const bar = document.createElement('header')
  const logo = document.createElement(solo ? 'a' : 'span')
  if (solo) logo.href = '../'
  logo.className = 'brand'
  logo.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="21" cy="11" r="7" fill="#ef9854"/>
    <path d="M3 19Q10 13 18 19T33 19M3 26Q10 20 18 26T33 26"/>
  </svg>RainGallery`
  const rain = tool('planet', label('回到雨宙', 'Rainverse'), `
    <circle cx="12" cy="12" r="8"/>
    <path d="M4.1 12.6C-5 22 23 13 22.6 7.7q-.1-1.4-4.5-.8"/>
    <circle cx="16.5" cy="2.5" r="1" fill="currentColor" stroke="none"/>`, 'https://rainverse.pages.dev/code?work=seaside')
  const github = tool('code', label('查看 GitHub 源码', 'Source on GitHub'), `
    <path d="m6.5 6.5-5 5.5 5 5.5"/><path d="M14 4l-4 16"/><path d="m17.5 6.5 5 5.5-5 5.5"/>`,
    'https://github.com/YxzRainy/RainGallery' + (solo ? '/tree/main/seaside-ride' : ''))
  bar.append(logo, rain, github)
  return bar
}

export function mountPlayer({ svg, advance, reset, fit }) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = motion.matches
  let frame = 0
  let previous = null
  let speed = 1
  const controls = document.createElement('div')
  controls.className = 'controls'
  const play = tool('play', '', '<path d="M8 5v14"/><path d="M16 5v14"/><path d="M7 4 20 12 7 20Z"/>')
  const restart = tool('restart', label('重播', 'Replay'), '<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>')
  const rate = tool('rate', '', '<path d="M4 18a10 10 0 1 1 16 0M12 4v1M5.4 7.2l.8.8m12.4-.8-.8.8"/><path class="needle" d="M12 14V8"/><circle cx="12" cy="14" r="1"/>')
  const expand = tool('expand', '', '<path d="M9 4H4v5"/><path d="M15 4h5v5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>')
  if (!embedded) {
    main.before(header())
    const footer = document.createElement('footer')
    const title = document.createElement('h1')
    title.innerHTML = '海风骑行 <i lang="en">Seaside Ride</i>'
    footer.append(title, controls)
    main.append(footer)
  } else {
    stage.append(controls)
  }
  controls.append(restart, play, rate, expand)
  stage.querySelector('img').replaceWith(svg)
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', label('一只鹈鹕沿着海岸骑车', 'A pelican cycles along the coast'))
  new ResizeObserver(([{contentRect}]) => fit(contentRect.width, contentRect.height)).observe(stage)

  function draw(now) {
    if (previous !== null) advance(Math.min((now - previous) / 1000, 0.08) * speed)
    previous = now
    frame = requestAnimationFrame(draw)
  }

  function sync() {
    cancelAnimationFrame(frame)
    previous = null
    main.classList.toggle('paused', paused)
    play.title = paused ? label('播放', 'Play') : label('暂停', 'Pause')
    play.setAttribute('aria-label', play.title)
    if (!paused && !document.hidden) frame = requestAnimationFrame(draw)
  }

  function toggle() {
    paused = !paused
    sync()
  }
  play.onclick = toggle
  stage.onclick = e => { if (!controls.contains(e.target)) toggle() }
  restart.onclick = () => {
    reset()
    paused = false
    sync()
  }
  function updateRate() {
    rate.style.setProperty('--angle', (speed - 1) * 110 + 'deg')
    rate.dataset.speed = speed + '×'
    rate.title = label('切换速度', 'Change speed') + ' · ' + rate.dataset.speed
    rate.setAttribute('aria-label', rate.title)
  }
  rate.onclick = () => {
    speed = speed === 1.5 ? 0.5 : speed + 0.5
    updateRate()
  }

  function updateFull() {
    const full = !!document.fullscreenElement || root.classList.contains('focus')
    root.classList.toggle('full', full)
    expand.title = full ? label('退出全屏', 'Exit full screen') : label('全屏', 'Full screen')
    expand.setAttribute('aria-label', expand.title)
  }
  expand.onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen()
    if (document.fullscreenEnabled && !root.classList.contains('focus')) {
      try { await root.requestFullscreen(); return } catch { /* Use the viewport if fullscreen is unavailable. */ }
    }
    root.classList.toggle('focus')
    updateFull()
  }
  document.addEventListener('fullscreenchange', updateFull)
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    if (e.key === 'Escape' && root.classList.contains('focus')) expand.click()
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault()
      toggle()
    }
  })
  motion.addEventListener('change', () => { paused = motion.matches; sync() })
  document.addEventListener('visibilitychange', sync)
  updateRate()
  updateFull()
  sync()
}
