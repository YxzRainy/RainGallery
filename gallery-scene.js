// A single clock for each 16:9 scene. The gallery owns browsing and its
// controls button. No timers, rendering or audio while the frame is hidden.
const Gallery = (() => {
  'use strict'
  const root = document.documentElement
  const embedded = window !== parent && new URLSearchParams(location.search).get('embed') === 'rainverse'
  const send = data => { if (embedded) parent.postMessage(data, '*') }
  const visible = () => root.dataset.galleryUi === 'visible'
  const button = document.querySelector('#reveal')
  let tick, context, resumeContext, frameId = 0, last = 0, playing = true
  let inView = true, open = true, active = false, ready = false, failed = false, repaint = true
  let browse = false, drag, width, height
  const touch = matchMedia('(pointer:coarse)').matches

  function measure() {
    width = Math.max(1, Math.round(Math.min(innerWidth, innerHeight * 16 / 9)))
    height = Math.max(1, Math.round(width * 9 / 16))
    document.body.style.width = width + 'px'
    document.body.style.height = height + 'px'
    invalidate()
  }
  function setUI(value) {
    root.dataset.galleryUi = value ? 'visible' : 'hidden'
    button.setAttribute('aria-expanded', String(value))
    button.setAttribute('aria-label', value ? '隐藏控件' : '显示控件')
    if (!value && document.activeElement?.closest('button, input, select')) document.activeElement.blur()
    document.dispatchEvent(new Event('gallery:visibility'))
    invalidate()
  }
  function toggleUI() {
    setUI(!visible())
    if (embedded) send('rainverse:toggle-controls')
  }
  button.hidden = embedded
  button.onclick = toggleUI
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.target.isContentEditable) return
    if (e.code === 'KeyH') {
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) toggleUI()
    }
  }, true)

  function fail(error) {
    if (failed) return
    failed = true
    if (error) console.error(error)
    sync()
    root.dataset.scene = 'failed'
    send('rainverse:failed')
  }
  window.addEventListener('error', event => {
    if (event.target?.tagName === 'SCRIPT' || (!ready && event.error)) fail()
  }, true)
  window.addEventListener('unhandledrejection', event => { if (!ready) fail(event.reason) })
  window.addEventListener('webglcontextlost', () => fail(), true)

  function step(now) {
    frameId = 0
    if (!active && !repaint) return
    const dt = active && last ? Math.min((now - last) / 1000, .25) : 0
    last = active ? now : 0
    repaint = false
    try {
      tick(now, dt)
      if (!ready) {
        ready = true
        root.dataset.scene = 'ready'
        send('rainverse:ready')
        send({type: 'rainverse:playback', playing: active})
      }
    } catch (e) {
      fail(e)
      return
    }
    queue()
  }
  function queue() {
    if (tick && !frameId && !failed && open && !document.hidden && (inView || !ready) && (active || repaint))
      frameId = requestAnimationFrame(step)
  }
  function invalidate() { repaint = true; queue() }
  function sync() {
    const enabled = !!tick && playing && inView && open && !document.hidden && !failed
    if (enabled !== active) {
      active = enabled
      last = 0
      if (ready) send({type:'rainverse:playback', playing: active})
      const ctx = context?.()
      if (!active) {
        if (frameId) cancelAnimationFrame(frameId)
        frameId = 0
        if (ctx?.state === 'running') {
          resumeContext = ctx
          ctx.suspend().catch(() => {})
        }
      } else if (resumeContext) {
        resumeContext.resume().catch(() => {})
        resumeContext = null
      }
    }
    queue()
  }
  function play(on) { playing = !!on; sync() }
  function run(callback, audioContext) {
    tick = callback
    context = audioContext
    sync()
  }
  addEventListener('resize', measure)
  addEventListener('pagehide', () => { open = false; sync() })
  addEventListener('pageshow', () => { open = true; sync() })
  document.addEventListener('visibilitychange', sync)
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    }).observe(document.body)
  }
  if (embedded) {
    send('rainverse:loading')
    addEventListener('message', e => {
      if (e.source !== parent) return
      const msg = e.data
      if (msg?.type === 'rainverse:controls' && typeof msg.visible === 'boolean') setUI(msg.visible)
      if (msg?.type === 'rainverse:browse') { browse = msg.enabled === true; drag = null }
      if (msg?.type === 'rainverse:play' && ready) send('rainverse:started')
    })
    // A horizontal gesture is always left to the scene. Pinching and the
    // original zoom controls remain available with the tool panel open.
    addEventListener('wheel', e => {
      if (!browse || visible() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      send({type:'rainverse:wheel', delta:e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1)})
    }, {capture:true, passive:false})
    addEventListener('pointerdown', e => {
      if (drag?.moving) send({type:'rainverse:swipe',step:0})
      drag = browse && !visible() && e.isPrimary && e.button === 0
        ? { y: e.screenY, x: e.screenX, moving:false, id:e.pointerId, cy:e.clientY, axis:1 } : null
    }, true)
    addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return
      const dy = drag.y - e.screenY, dx = drag.x - e.screenX
      if (!drag.moving && Math.abs(dx) > 9 && Math.abs(dx) >= Math.abs(dy)) { drag = null; return }
      if (!drag.moving && Math.abs(dy) < 12) return
      if (!drag.moving) {
        drag.axis = (drag.cy-e.clientY)*dy < 0 ? -1 : 1
        e.target.setPointerCapture?.(e.pointerId)
      }
      drag.moving = true
      e.stopImmediatePropagation()
      send({ type:'rainverse:drag', offset:-dy*drag.axis })
    }, true)
    function finish(e) {
      if (drag?.moving) {
        const dy = (drag.y - e.screenY)*drag.axis
        send({type:'rainverse:swipe', step:e.type === 'pointerup' && Math.abs(dy) > 42 ? Math.sign(dy) : 0})
      }
      drag = null
    }
    addEventListener('pointerup', finish, true)
    addEventListener('pointercancel', finish, true)
    addEventListener('blur', finish)
  }
  measure()
  return {
    run, play, fail, visible, invalidate, toggleUI, touch,
    get width() { return width }, get height() { return height },
    get left() { return (innerWidth - width) / 2 }, get top() { return (innerHeight - height) / 2 },
    // Bound both retina scaling and total GPU allocation, including 4K displays.
    ratio(pixels = 2073600) {
      return Math.min(devicePixelRatio || 1, touch ? 1.45 : 1.25,
        Math.sqrt((touch ? Math.min(pixels, 1048576) : pixels) / (width * height)))
    },
    progress(value) { if (!ready) send({type:'rainverse:progress', value:Math.max(1, Math.min(97, value))}) },
  }
})()
