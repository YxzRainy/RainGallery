// Shared by the standalone Studio players and the simpler film/scene pages.
// Rainverse already supplies its own visibility button outside the iframe.
(() => {
  const root = document.documentElement
  const embedded = window !== parent && new URLSearchParams(location.search).get('embed') === 'rainverse'
  const { ui, work = root.dataset.studio } = document.currentScript.dataset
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

  function corner(id, shortcut, paths) {
    const button = document.createElement('button')
    button.type = 'button'
    button.id = id
    button.className = 'gallery-corner'
    button.setAttribute('aria-keyshortcuts', shortcut)
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>'
    // A mouse click shouldn't steal Space from the film, or start a camera drag.
    button.addEventListener('pointerdown', event => {
      event.stopPropagation()
      if (event.pointerType === 'mouse') event.preventDefault()
    })
    button.addEventListener('keydown', event => {
      if (event.code === 'Space' || event.key === 'Enter') event.stopPropagation()
    })
    button.addEventListener('click', event => event.stopPropagation())
    document.body.append(button)
    return button
  }

  function label(button, name) {
    button.setAttribute('aria-label', name)
    button.title = name + ' (' + button.getAttribute('aria-keyshortcuts') + ')'
  }

  function mount() {
    const speaker = corner('gallery-sound', 'M', `
      <path d="M3 9h4l5-4v14l-5-4H3z"/>
      <path class="waves" d="M15.6 8.9a4.6 4.6 0 0 1 0 6.2M18.6 6a8.6 8.6 0 0 1 0 12"/>
      <path class="quiet" d="m16.5 9.8 4.4 4.4m0-4.4-4.4 4.4"/>`)
    function reflect(enabled) {
      speaker.setAttribute('aria-pressed', String(enabled))
      label(speaker, enabled ? '静音' : '开启声音')
    }
    reflect(false)

    const engine = document.querySelector('#sound-toggle, #sound')
    const film = document.querySelector('video[data-avc]')
    if (engine) {
      // Use the original mix and the engine's own async enable/disable logic.
      engine.hidden = true
      function sync() {
        speaker.disabled = engine.disabled
        reflect(engine.getAttribute('aria-pressed') === 'true')
      }
      new MutationObserver(sync).observe(engine, { attributeFilter: ['aria-pressed', 'disabled'] })
      speaker.onclick = () => engine.click()
      sync()
    } else if (film) {
      const sync = () => reflect(!film.muted && film.volume > 0)
      film.addEventListener('volumechange', sync)
      speaker.onclick = () => {
        const audible = !film.muted && film.volume > 0
        if (!film.volume) film.volume = 1
        film.muted = audible
      }
      sync()
    } else if (window.createGalleryAmbience) {
      const ambience = window.createGalleryAmbience(work, reflect)
      speaker.onclick = () => ambience.toggle()
    } else {
      // A missing optional sound script must not trap the viewer in clean mode.
      speaker.disabled = true
      label(speaker, '声音暂不可用')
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
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing ||
          event.target.isContentEditable || event.target.matches?.('input:not([type=range]), textarea, select')) return
      const target = event.code === 'KeyM' ? speaker : event.code === 'KeyH' ? eye : null
      if (!target) return
      event.stopImmediatePropagation()
      if (!event.repeat) target.click()
    }, true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true })
  else mount()
})()
