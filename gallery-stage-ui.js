// Shared by the standalone Studio players and the simpler scene pages.
// Rainverse already supplies its own visibility button outside the iframe.
(() => {
  const root = document.documentElement
  const embedded = window !== parent && new URLSearchParams(location.search).get('embed') === 'rainverse'
  const { ui, work = root.dataset.studio } = document.currentScript.dataset
  const cinema = document.currentScript.hasAttribute('data-cinema')
  // Keep the gesture inside the artwork. A message from the outer window
  // cannot unlock Web Audio in a sandboxed frame.
  function createPlayback() {
    let state = 'idle'
    let repaint = true
    root.dataset.galleryPlayback = state
    window.addEventListener('resize', () => { repaint = true })
    return {
      get state() { return state },
      get paused() { return state !== 'playing' },
      // Free-running scenes draw their first frame and redraw on resize.
      // Works with a timeline replace toggle and report their own state.
      skipFrame() {
        const skip = this.paused && !repaint
        repaint = false
        return skip
      },
      toggle() { this.sync(this.paused) },
      pause() { if (!this.paused) this.toggle() },
      sync(playing, ended = false) {
        const next = playing ? 'playing' : ended ? 'ended' : 'paused'
        if (state === next || (!cinema && state === 'idle' && next === 'paused')) return
        state = next
        root.dataset.galleryPlayback = state
        if (embedded) parent.postMessage({ type: 'rainverse:playback', playing: state === 'playing' }, '*')
        document.dispatchEvent(new Event('gallery:playback'))
      },
    }
  }
  const playback = embedded || cinema ? createPlayback() : null
  if (playback) window.galleryPlayback = playback
  if (ui) {
    const style = document.createElement('style')
    style.textContent = `
      html[data-gallery-ui="hidden"] :is(${ui}),
      html[data-gallery-ui="hidden"] :is(${ui}) * {
        visibility: hidden !important; pointer-events: none !important;
      }
    `
    document.head.append(style)
    if (embedded) {
      parent.postMessage('rainverse:loading', '*')
      document.addEventListener('gallery:ready', () => parent.postMessage('rainverse:ready', '*'), { once: true })
      window.addEventListener('message', event => {
        if (event.source !== parent || event.data?.type !== 'rainverse:controls') return
        if (typeof event.data.visible === 'boolean') root.dataset.galleryUi = event.data.visible ? 'visible' : 'hidden'
      })
    }
  }
  // Older embedded scenes receive their visibility from gallery-controls.js.
  if (!embedded || ui) root.dataset.galleryUi = 'hidden'

  // Wheel and pointer events don't bubble across an iframe. Only opt in
  // when the host has another work and the scene tools are closed.
  if (embedded) {
    bindBrowsing()
    parent.postMessage('rainverse:can-pause', '*')
    window.addEventListener('message', event => {
      if (event.source !== parent || event.data?.type !== 'rainverse:pause') return
      playback.pause()
      if (playback.paused) parent.postMessage('rainverse:paused', '*')
    })
    // The cinema player reports its own model, sound and GPU milestones.
    if (!cinema) {
      const report = value => parent.postMessage({ type: 'rainverse:progress', value }, '*')
      report(8)
      if (window.studioLoad) {
        const update = () => report(100 * Number(root.style.getPropertyValue('--rx-progress')))
        const observer = new MutationObserver(update)
        observer.observe(root, { attributes: true, attributeFilter: ['style'] })
        root.addEventListener('studio-ready', () => observer.disconnect(), { once: true })
        update()
      } else {
        document.addEventListener('DOMContentLoaded', () => report(36), { once: true })
        window.addEventListener('load', () => report(70), { once: true })
      }
    }
  }
  function bindBrowsing() {
    let enabled = false
    let drag
    let screenAxis
    let moved = false
    function cancelDrag() {
      if (drag && moved) parent.postMessage({ type: 'rainverse:swipe', step: 0 }, '*')
      drag = undefined
    }
    window.addEventListener('message', event => {
      if (event.source !== parent || event.data?.type !== 'rainverse:browse') return
      enabled = event.data.enabled === true
      root.toggleAttribute('data-gallery-browse', enabled)
      cancelDrag()
    })
    const available = () => enabled && !document.fullscreenElement && !document.pointerLockElement
    window.addEventListener('wheel', event => {
      if (!available() || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
        || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      event.preventDefault()
      event.stopPropagation()
      const delta = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 100 : 1)
      parent.postMessage({ type: 'rainverse:wheel', delta }, '*')
    }, { capture: true, passive: false })

    window.addEventListener('pointerdown', event => {
      cancelDrag()
      moved = false
      if (!available() || !event.isPrimary || event.button !== 0) return
      if (event.target.closest('button:not(#gallery-play), a, input, select, textarea, [role="slider"]')) return
      drag = event
    }, true)
    window.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.pointerId) return
      if (!moved) {
        const dx = Math.abs(event.clientX - drag.clientX)
        const dy = Math.abs(event.clientY - drag.clientY)
        if (Math.max(dx, dy) < 8) return
        moved = true
        if (dx >= dy) {
          drag = undefined
          return
        }
        // Once the host translates this frame, clientY is relative to a
        // moving origin. Calibrate screenY before moving (some WebKit
        // hosts report screen coordinates increasing upwards).
        screenAxis = (event.clientY - drag.clientY) * (event.screenY - drag.screenY) < 0 ? -1 : 1
        drag.target.setPointerCapture(event.pointerId)
      }
      // Keep a vertical swipe from also orbiting the model. Let the engine
      // see pointerup so it releases any capture it took on pointerdown.
      event.stopPropagation()
      parent.postMessage({ type: 'rainverse:drag', offset: (event.screenY - drag.screenY) * screenAxis }, '*')
    }, true)
    for (const type of ['pointercancel', 'lostpointercapture']) {
      window.addEventListener(type, event => {
        if (event.pointerId === drag?.pointerId) cancelDrag()
      }, true)
    }
    window.addEventListener('blur', cancelDrag)
    window.addEventListener('pointerup', event => {
      if (event.pointerId !== drag?.pointerId) return
      const dy = moved ? (drag.screenY - event.screenY) * screenAxis : drag.clientY - event.clientY
      const dx = drag.clientX - event.clientX
      const threshold = event.timeStamp - drag.timeStamp < 300 ? 28 : 56
      if (!available() || Math.abs(dy) < threshold || Math.abs(dy) <= Math.abs(dx) * 1.25) return cancelDrag()
      drag = undefined
      moved = true
      parent.postMessage({ type: 'rainverse:swipe', step: Math.sign(dy) }, '*')
    }, true)
    // A drag that started on the central play button isn't a play gesture.
    window.addEventListener('click', event => {
      if (!moved || !event.detail) return
      event.preventDefault()
      event.stopPropagation()
      moved = false
    }, true)
  }

  function corner(id, shortcut, paths) {
    const button = document.createElement('button')
    button.type = 'button'
    button.id = id
    button.className = 'gallery-corner'
    button.setAttribute('aria-keyshortcuts', shortcut)
    // Trace the silhouette behind the glyph so it stays visible over bright artwork.
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
      <g class="edge">${paths}</g><g class="line">${paths}</g>
    </svg>`
    // A mouse click shouldn't steal Space from the scene, or start a camera drag.
    button.addEventListener('pointerdown', event => {
      event.stopPropagation()
      if (event.pointerType === 'mouse') event.preventDefault()
    })
    button.addEventListener('keydown', event => {
      if (event.code === 'Space' || event.key === 'Enter') event.stopPropagation()
    })
    button.addEventListener('click', event => {
      event.stopPropagation()
      // Bring shortcuts into the frame on click. Blurring on pointerdown cancels :active.
      if (embedded && event.detail && (!event.pointerType || event.pointerType === 'mouse')) {
        button.focus({ preventScroll: true })
        button.blur()
      }
    })
    document.body.append(button)
    return button
  }

  function label(button, name) {
    button.setAttribute('aria-label', name)
    button.title = name + ' (' + button.getAttribute('aria-keyshortcuts') + ')'
  }

  function mount() {
    const transport = playback && corner('gallery-play', 'Space', `
      <path class="start" d="M6 5.5C6 3.8 7.7 2.9 9.1 3.7L20.1 10.2C21.5 11 21.5 13 20.1 13.8L9.1 20.3C7.7 21.1 6 20.2 6 18.5Q6.55 12 6 5.5Z"/>
      <g class="pause">
        <rect x="5.5" y="4" width="4.4" height="16" rx="1.5"/>
        <rect x="14.1" y="4" width="4.4" height="16" rx="1.5"/>
      </g>
      <path class="replay" d="M4 10a8.2 8.2 0 1 1 .7 5.6M4 4.5V10h5.5"/>`)
    const speaker = corner('gallery-sound', 'M', `
      <path d="M6.7 8.5 11 5q1-.8 1 .5v13q0 1.3-1 .5l-4.3-3.5H4q-1.5 0-1.5-1.5v-4q0-1.5 1.5-1.5Z"/>
      <path class="waves" d="M15.8 8.8a4.8 4.8 0 0 1 0 6.4M18.7 5.9a9 9 0 0 1 0 12.2"/>
      <path class="quiet" d="m16 9.5 5 5m0-5-5 5"/>`)
    // A direct play gesture starts the original mix unless the viewer opted out.
    let soundOnStart = true
    let started = false
    function reflect(enabled) {
      if (playback && !started) enabled = soundOnStart
      speaker.setAttribute('aria-pressed', String(enabled))
      label(speaker, enabled ? '静音' : '开启声音')
    }
    reflect(false)

    // Opening the device can block the first input event. Reserve only a
    // suspended context after paint. No sources exist until the play gesture.
    if (playback && ['rainline','eclipse','frost-chi','gargantua'].includes(work) && window.AudioContext) {
      let reserved
      function prepare() {
        if (started || !soundOnStart || document.hidden || reserved || !root.hasAttribute('data-gallery-browse')) return
        try {
          reserved = new AudioContext()
          reserved.suspend().catch(() => {})
        } catch { /* Retry from the user gesture. */ }
      }
      function afterPaint() {
        if (window.requestIdleCallback) requestIdleCallback(prepare)
        else setTimeout(prepare, 60)
      }
      if (work === 'gargantua') root.addEventListener('studio-ready', afterPaint, { once:true })
      else document.addEventListener('gallery:ready', afterPaint, { once:true })
      window.takeGalleryAudio = () => {
        const context = reserved
        reserved = undefined
        return context?.state !== 'closed' ? context : undefined
      }
      addEventListener('pagehide', () => window.takeGalleryAudio()?.close().catch(() => {}))
    }
    const engine = document.querySelector('#sound-toggle, #sound')
    let toggleSound
    if (!cinema && !(window.AudioContext || window.webkitAudioContext)) {
      speaker.hidden = true
    } else if (engine) {
      // Use the original mix and the engine's own async enable/disable logic.
      engine.hidden = true
      function sync() {
        speaker.disabled = engine.disabled
        reflect(engine.getAttribute('aria-pressed') === 'true')
      }
      new MutationObserver(sync).observe(engine, { attributeFilter: ['aria-pressed', 'disabled'] })
      toggleSound = () => engine.click()
      sync()
    } else if (window.createGalleryAmbience) {
      const ambience = window.createGalleryAmbience(work, reflect)
      toggleSound = () => ambience.toggle()
    } else {
      // Artwork without an audio source needs only the play control.
      speaker.hidden = true
    }
    speaker.onclick = () => {
      if (!playback || started) return toggleSound?.()
      soundOnStart = !soundOnStart
      reflect(false)
    }
    if (transport) {
      const names = { idle: '开始播放', playing: '暂停', paused: '继续播放', ended: '重播' }
      function update() {
        label(transport, names[playback.state])
        if (started || playback.paused) return
        started = true
        // Apply the initial choice just once. Resuming must respect a later mute.
        if (soundOnStart && engine?.getAttribute('aria-pressed') !== 'true') toggleSound?.()
      }
      transport.onclick = () => playback.toggle()
      document.addEventListener('gallery:playback', update)
      update()
      // Only a committed swipe starts the waiting scene. A parent message
      // is not a sound gesture, and must never resume a user-paused work.
      if (embedded) window.addEventListener('message', event => {
        if (event.source !== parent || event.data?.type !== 'rainverse:play') return
        if (!document.hidden && playback.state === 'idle') {
          soundOnStart = false
          reflect(false)
          playback.toggle()
        }
        // Give this player's first playback tick priority over the next scene.
        requestAnimationFrame(() => parent.postMessage('rainverse:started', '*'))
      })
    }

    const eye = !embedded && corner('gallery-toggle', 'H', `
      <g class="iris"><path d="M1.8 12S5.5 5.3 12 5.3 22.2 12 22.2 12 18.5 18.7 12 18.7 1.8 12 1.8 12Z"/>
        <circle cx="12" cy="12" r="3"/></g>
      <path class="lid" d="M2.2 9.5Q12 20.7 21.8 9.5M5.8 12.8l-2 2.5M12 15.1v3.1M18.2 12.8l2 2.5"/>`)
    function show(visible) {
      root.dataset.galleryUi = visible ? 'visible' : 'hidden'
      eye.setAttribute('aria-expanded', String(visible))
      label(eye, visible ? '隐藏控件' : '显示控件')
      document.dispatchEvent(new Event('gallery:visibility'))
    }
    if (eye) {
      eye.onclick = () => show(root.dataset.galleryUi !== 'visible')
      show(false)
    }

    // Capture once, before any of the original scene-specific H / M handlers.
    window.addEventListener('keydown', event => {
      if (cinema && root.dataset.boot !== 'ready') return
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing ||
          event.target.isContentEditable || event.target.matches?.('input:not([type=range]), textarea, select')) return
      const space = event.code === 'Space' && transport && !event.target.closest?.('button, a, input')
        && !document.body.classList.contains('piloting')
      const target = space ? transport : event.code === 'KeyM' ? speaker : event.code === 'KeyH' ? eye : null
      if (!target) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (!event.repeat) target.click()
    }, true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true })
  else mount()
})()
