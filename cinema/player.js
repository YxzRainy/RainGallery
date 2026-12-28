(() => {
  'use strict'
  const root = document.documentElement
  const embedded = window !== parent && new URLSearchParams(location.search).get('embed') === 'rainverse'
  const el = id => document.getElementById(id)
  const start = el('gallery-play'), toggle = el('gallery-toggle'), speaker = el('gallery-sound')
  const scrub = el('timeline'), bar = el('bar'), play = el('play'), poster = el('poster')
  const paths = {
    play:'M7 4.5L19 12 7 19.5z',pause:'M8 5v14M16 5v14',
    again:'M4 10a8 8 0 1 1 1 7M4 4v6h6',on:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6M19 6q5 6 0 12',
    off:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5M21 10l-5 5',
    eye:'M2 12q10-15 20 0-10 15-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    hide:'M3 3l18 18M5 7l-3 5q6 8 13 6M9 6q7-3 13 6l-3 4',
    wide:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5'
  }
  function icon(button, name, label) {
    button.title = label
    button.setAttribute('aria-label',label)
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="'+(name==='play'?'currentColor':'none')+'" d="'+paths[name]+'"/></svg>'
  }
  function tools(show) {
    root.dataset.galleryUi = show ? 'visible' : 'hidden'
    icon(toggle,show?'hide':'eye',show?'收起控制条 (H)':'显示控制条 (H)')
  }
  toggle.onclick = () => tools(root.dataset.galleryUi === 'hidden')
  toggle.hidden = embedded
  tools(false)
  const signal = state => {if(embedded) parent.postMessage('rainverse:'+state,'*')}
  signal('loading')
  if(embedded) {
    window.addEventListener('message', e => {
      if(e.source===parent && e.data?.type==='rainverse:controls' && typeof e.data.visible==='boolean') tools(e.data.visible)
    })
    bindBrowsing()
  }
  function bindBrowsing() {
    let enabled = false
    let drag
    let moved = false
    window.addEventListener('message', event => {
      if (event.source !== parent || event.data?.type !== 'rainverse:browse') return
      enabled = event.data.enabled === true
      root.toggleAttribute('data-gallery-browse', enabled)
      drag = undefined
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
      drag = undefined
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
        drag.target.setPointerCapture(event.pointerId)
      }
      // Keep a vertical swipe from also orbiting the model. Let the engine
      // see pointerup so it releases any capture it took on pointerdown.
      event.stopPropagation()
    }, true)
    window.addEventListener('pointercancel', () => { drag = undefined }, true)
    window.addEventListener('pointerup', event => {
      if (event.pointerId !== drag?.pointerId) return
      const dy = drag.clientY - event.clientY
      const dx = drag.clientX - event.clientX
      const threshold = event.timeStamp - drag.timeStamp < 300 ? 28 : 56
      drag = undefined
      if (!available() || Math.abs(dy) < threshold || Math.abs(dy) <= Math.abs(dx) * 1.25) return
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
  const failed = error => {
    console.error(error)
    start.disabled=false
    icon(start,'again','场景加载失败，点击重试')
    start.onclick=()=>location.reload()
    signal('ready')
  }
  window.Reel = { mount, failed }
  const ready = () => signal('ready')
  if(poster.complete) ready()
  else poster.addEventListener('load',ready,{once:true})
  async function load() {
    try {
      await import(new URL('./app.js?v='+root.dataset.build,document.baseURI).href)
    } catch(e) {failed(e)}
  }
  if(location.protocol==='file:'){
    start.disabled=false
    icon(start,'play','在线播放')
    start.onclick=()=>location.assign('https://yxzrainy.github.io/RainGallery/'+document.body.dataset.work+'/')
  }else load()
  function mount({duration,frame,resize,extra,tail,keys,reset}) {
    let t=0, status='idle', base=0, raf=0, endTime=0, sound=false, seekPlay=false
    const fx = new Audio()
    fx.preload='none'
    fx.src='fx.mp3'
    fx.volume=0.86
    fx.addEventListener('playing',()=>{
      if(Math.abs(t-fx.currentTime)>.12)fx.currentTime=t
    })
    function sync(){
      if(!sound || status!=='playing'){fx.pause();return}
      if(Math.abs(fx.currentTime-t)>.085) fx.currentTime=t
      if(fx.paused) fx.play().catch(e=>{if(e.name!=='AbortError'&&sound) mute()})
    }
    const mute=()=>{
      sound=!sound
      speaker.setAttribute('aria-pressed',String(sound))
      icon(speaker,sound?'on':'off',sound?'关闭声音 (M)':'开启声音 (M)')
      sync()
    }
    speaker.onclick=mute
    icon(speaker,'off','开启声音 (M)')
    const stamp = tick => Math.floor(tick/60)+':'+String(Math.floor(tick%60)).padStart(2,'0')
    const total = stamp(Math.round(duration))
    scrub.max=duration
    function update(){
      scrub.value=t
      el('clock').textContent=stamp(t)+' / '+total
    }
    function paint(){
      frame(t)
      update()
    }
    function mode(value){
      status=root.dataset.galleryPlayback=value
      const idle=status==='idle', moving=status==='playing', ended=status==='ended'
      const name=moving?'pause':ended?'again':'play'
      const label=moving?'暂停':ended?'重播':'播放'
      icon(start,name,label)
      icon(play,name,label+' (空格)')
      start.hidden=moving || (ended && !!tail) || (ended && !!reset)
      poster.hidden=!idle
      speaker.hidden=idle && !sound
      cancelAnimationFrame(raf)
      sync()
      if(moving || (ended && tail)) raf=requestAnimationFrame(tick)
    }
    function tick(now){
      if(status==='ended') {
        tail((now-endTime)/1000)
        raf=requestAnimationFrame(tick)
        return
      }
      if(!base)base=now-t*1000
      // Bound the jump after a suspended render thread or a first-use shader compile.
      if(now-base-t*1000>150)base=now-t*1000-80
      t=Math.min(duration,Math.max(0,(now-base)/1000))
      if(sound&&!fx.paused&&fx.readyState>2&&Math.abs(fx.currentTime-t)>.24)fx.currentTime=t
      paint()
      if(t>=duration){endTime=now;mode('ended')}
      else raf=requestAnimationFrame(tick)
    }
    function run(){
      if(status==='ended'||status==='idle'||t>=duration){t=0;reset?.();paint()}
      base=0
      mode('playing')
    }
    const pause=()=>{if(status==='playing')mode('paused')}
    function seek(sec,go=false){
      if(!Number.isFinite(sec))return
      t=Math.max(0,Math.min(sec,duration))
      base=0
      paint()
      endTime=performance.now()
      mode(t>=duration?'ended':go?'playing':'paused')
    }
    function pressed(){
      if(status==='playing') pause()
      else run()
    }
    start.onclick=play.onclick=pressed
    scrub.addEventListener('pointerdown',()=>{seekPlay=status==='playing';pause()})
    scrub.oninput=()=>seek(+scrub.value)
    const release=()=>{if(seekPlay&&status==='paused')run();seekPlay=false}
    scrub.onchange=release
    scrub.addEventListener('pointerup',release)
    scrub.addEventListener('pointercancel',release)
    const wide=el('wide')
    icon(wide,'wide','全屏 (F)')
    wide.hidden=!document.fullscreenEnabled
    wide.onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen?.()
    const api=window.reel={seek,run,pause,toggle:pressed,get time(){return t},get state(){return status}}
    extra?.(bar,api)
    let anchor
    const stage = el('stage')
    stage.addEventListener('pointerdown',e=>{anchor=[e.clientX,e.clientY]})
    stage.addEventListener('click',e=>{
      if(anchor&&Math.hypot(anchor[0]-e.clientX,anchor[1]-e.clientY)<5)pressed()
    })
    addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('select'))return
      const k=e.key.toLowerCase()
      if(e.target===scrub && k.startsWith('arrow'))return
      const shortcuts={' ':pressed,r:()=>seek(0,true),h:()=>toggle.click(),f:()=>wide.click(),m:mute,arrowleft:()=>seek(t-5,status==='playing'),arrowright:()=>seek(t+5,status==='playing')}
      const fn=shortcuts[k]||keys?.[k]
      if(fn){e.preventDefault();fn(api)}
    })
    function updateSize(){resize?.();if(status==='paused'||(status==='ended'&&!tail))paint()}
    window.addEventListener('resize',()=>requestAnimationFrame(updateSize))
    document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()})
    window.addEventListener('pagehide',()=>{fx.pause();cancelAnimationFrame(raf)})
    resize?.()
    paint()
    mode('idle')
    start.disabled=false
    bar.hidden=false
    ready()
  }
})()
