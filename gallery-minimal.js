// This runs in the head, before any inline scene can paint or signal readiness.
(() => {
  const root = document.documentElement
  const ui = document.currentScript.dataset.ui
  const embedded = window !== parent && new URLSearchParams(location.search).get('embed') === 'rainverse'
  const style = document.createElement('style')
  style.textContent = `
    html[data-gallery-ui="hidden"] :is(${ui}),
    html[data-gallery-ui="hidden"] :is(${ui}) * {
      visibility: hidden !important; pointer-events: none !important;
    }
    #gallery-toggle {
      position: fixed; z-index: 2147483646; inset: auto max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) auto;
      display: grid; place-items: center; box-sizing: border-box; width: 44px; height: 44px;
      margin: 0; border: 6px solid transparent; border-radius: 50%; padding: 0;
      color: #263b44; background: rgb(249 251 253 / 82%) padding-box;
      cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent;
    }
    #gallery-toggle:hover { background-color: #fff }
    #gallery-toggle:focus-visible { outline: 2px solid #77efe0; outline-offset: -3px }
    #gallery-toggle path { stroke-dasharray: 10 20 }
    #gallery-toggle[aria-expanded="true"] path { stroke-dashoffset: -10 }
    @media (prefers-reduced-motion: no-preference) {
      #gallery-toggle path { transition: stroke-dashoffset .18s ease-out }
    }
  `
  document.head.append(style)
  root.dataset.galleryUi = 'hidden'
  if (embedded) {
    parent.postMessage('rainverse:loading', '*')
    document.addEventListener('gallery:ready', () => parent.postMessage('rainverse:ready', '*'), { once: true })
    window.addEventListener('message', event => {
      if (event.source !== parent || event.data?.type !== 'rainverse:controls') return
      if (typeof event.data.visible === 'boolean') root.dataset.galleryUi = event.data.visible ? 'visible' : 'hidden'
    })
    return
  }

  function mount() {
    const button = document.createElement('button')
    button.type = 'button'
    button.id = 'gallery-toggle'
    button.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M8 3V8H3V3H8 M16 3V8H21V3H16 M8 21V16H3V21H8 M16 21V16H21V21H16"/></svg>'
    function show(visible) {
      root.dataset.galleryUi = visible ? 'visible' : 'hidden'
      button.title = (visible ? '隐藏控件' : '显示控件') + ' (H)'
      button.setAttribute('aria-label', button.title)
      button.setAttribute('aria-expanded', String(visible))
    }
    show(false)
    document.body.append(button)
    button.addEventListener('click', event => {
      event.stopPropagation()
      show(root.dataset.galleryUi !== 'visible')
    })
    window.addEventListener('keydown', event => {
      if (event.code !== 'KeyH' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
      if (event.target.isContentEditable || event.target.matches?.('input:not([type=range]), textarea, select')) return
      show(root.dataset.galleryUi !== 'visible')
    })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true })
  else mount()
})()
