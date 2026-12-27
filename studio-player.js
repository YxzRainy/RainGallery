// The engine keeps its keyboard shortcuts, touch controls, and detail panels.
// Mirror only its primary actions here, including changes made via shortcuts.
(() => {
  const work = document.currentScript.dataset.work
  const root = document.documentElement
  root.dataset.studio = work
  const standalone = window === parent
  if (standalone) root.setAttribute('data-standalone','')
  // Rainverse handles loading until the engine delivers its first frame.
  if (window === parent || new URLSearchParams(location.search).get('embed') !== 'rainverse') {
    const art = new URL(work + '/cover.webp', document.currentScript.src)
    root.style.setProperty('--poster', 'url("' + art + '")')
  }
  // Only advance on real engine milestones. Remove the bar on first paint.
  let progress=0
  root.dataset.boot='loading'
  window.studioLoad=value=>{
    value=Math.min(1,Math.floor(value*100)/100)
    if(value<=progress || progress>=1)return
    progress=value
    root.style.setProperty('--rx-progress',String(progress))
    performance.mark('studio-'+Math.round(progress*100))
    if(progress===1){
      root.dataset.boot='ready'
      root.dispatchEvent(new Event('studio-ready'))
      setTimeout(()=>delete root.dataset.boot,380)
    }
  }
  window.studioStage=async value=>{
    window.studioLoad(value)
    if(!document.hidden)await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
  }
  const fail=()=>window.studioLoad(1)
  window.addEventListener('error',fail,{once:true})
  window.addEventListener('unhandledrejection',fail,{once:true})
  window.studioLoad(.06)
  const paths = {
    choose: 'M6 9l6 6 6-6',
    cube: 'M12 2.5 21 7.4v9.2l-9 4.9-9-4.9V7.4L12 2.5ZM3 7.4l9 4.9 9-4.9M12 12.3v9.2',
    film: 'M3 5h18v14H3zM10 9l5 3-5 3z',
    replay: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
    play: 'M6.8 4.8v14.4L19 12Z', pause: 'M8 5v14M16 5v14',
    reset: 'M3.5 4.5v5h5M4 9a8.5 8.5 0 1 1-.1 5.5',
    orbit: 'M5.4 8C3.3 9 2 10.4 2 12c0 3.1 4.5 5.6 10 5.6h3M12 14.6l3 3-3 3M18 16c2.4-1 4-2.4 4-4 0-3.1-4.5-5.6-10-5.6H9M12 3.4l-3 3 3 3',
    movie: 'M3 5h18v14H3zM10 9l5 3-5 3z',
    layers: 'M2.5 7.5 12 3l9.5 4.5-9.5 4.6ZM2.5 12 12 16.6 21.5 12M2.5 16.4 12 21l9.5-4.6',
    merge: 'M3 12 12 8l9 4-9 4ZM9 2l3 3 3-3M9 22l3-3 3 3',
    flip: 'M4 7h16l-4-4M20 17H4l4 4',
    list: 'M8 6h12M8 12h12M8 18h12M3.5 6h.7m-.7 6h.7m-.7 6h.7',
    adjust: 'M3 8h3m4 0h11M3 16h11m4 0h3M10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    quality: 'M3 4h18v13H3zM8 21h8M12 17v4M7 13l3-4 3 3 2-2 2 3',
    full: 'M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5',
    night: 'M20.8 14A9 9 0 0 1 10 3.2 8.5 8.5 0 1 0 20.8 14Z',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
    storm: 'M6 15a4 4 0 1 1 0-8 6 6 0 0 1 11.6 1.4A3.4 3.4 0 1 1 18 15M11 12l-2 5h5l-3 5',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
    camera: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    island: 'M2 19Q12 10 22 19M12 15Q12 10 9 7M3 11q0-5 6-4 0-5 6-4M4 4q4-1 5 3 6-2 8 3',
    shore: 'M2 9q2 3 5 0t5 0 5 0 5 0M2 15q2 3 5 0t5 0 5 0 5 0',
    tower: 'M7 20 9 10h6l2 10M5 20h14M7 10h10M9 10V5h6v5M8 5l4-3 4 3M3 6l2 1m14 0 2-1',
    fly: 'M12 2 3.8 21 12 17.5 20.2 21Z',
    palette: 'M12 3a9 9 0 1 0 0 18c2 0 2-1 1.4-2.6s.2-3 2-3H18c6 0 4-12.4-6-12.4ZM7 12h.5M9 8h.5M14 7h.5M17 10h.5',
    depth: 'M4 5h16M4 19h16M12 8v8m-4-4 4 4 4-4'
  }
  const $ = s => document.querySelector(s)
  function element(tag, parent, cls) {
    const el = document.createElement(tag)
    if (cls) el.className = 'rx-' + cls
    parent.append(el)
    return el
  }
  // The native thumb travels (width - 10px). Align the fill to its center.
  function paintRange(input) {
    const f=Math.max(0,Math.min(1,(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min)||1)))
    const offset=5-10*f
    const stop='calc('+(100*f).toFixed(3)+(offset<0?'% - ':'% + ')+Math.abs(offset).toFixed(3)+'px)'
    if(input.style.getPropertyValue('--fill')!==stop)input.style.setProperty('--fill',stop)
  }
  window.studioRange=paintRange
  document.addEventListener('input',e=>{if(e.target.matches?.('.rx-player input[type=range]'))paintRange(e.target)})
  function init() {
    const tray = element('div',document.body,'player')
    const dock = element('div',tray,'dock')
    const top = element('div',tray,'top')
    const panel = element('div',tray,'panel')
    panel.hidden = true
    top.hidden=true
    for (const [group,label] of [[dock,'播放与视角'],[top,'场景'],[panel,'更多选项']]) {
      group.setAttribute('role','group')
      group.setAttribute('aria-label',label)
    }
    const readers = []
    function key(group, icon, name, action, read) {
      const b = element('button',group,'key')
      b.type = 'button'
      b.onclick = action
      const sync = () => {
        const [next=icon, label=name, pressed, hide=false] = read?.() || []
        if (b.dataset.icon !== next) {
          b.dataset.icon = next
          b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[next]+'"/></svg>'
        }
        if (b.title!==label) {
          b.title = label
          b.setAttribute('aria-label',label)
        }
        if (pressed !== undefined && b.getAttribute('aria-pressed')!==String(pressed)) b.setAttribute('aria-pressed',String(pressed))
        if (b.hidden!==hide) b.hidden=hide
      }
      if (read) readers.push(sync)
      sync()
      return b
    }
    function bind(group, selector, icon, name, alt, nextName) {
      const source = $(selector)
      if (!source) return
      return key(group,icon,name,()=>source.click(),()=>{
        const flag = source.getAttribute('aria-pressed') ?? source.getAttribute('aria-checked')
        const on = flag==='true'
        return [on && alt || icon, on && nextName || name, flag===null ? undefined : on,source.hidden]
      })
    }
    function action(...args) {return bind(dock,...args)}
    // Text is reserved for actions where an icon alone is ambiguous.
    function caption(b,label){
      b.classList.add('rx-caption')
      b.dataset.caption=label
      return b
    }
    function choices(label, items) {
      top.setAttribute('aria-label',label)
      const trigger=caption(key(dock,'choose',label,event=>{
        if(!panel.hidden)dock.querySelector('[aria-expanded=true]')?.click()
        top.hidden=!top.hidden
        trigger.setAttribute('aria-expanded',String(!top.hidden))
        if (standalone && !top.hidden && !event.detail) {
          const selected = top.querySelector('[aria-pressed=true]') || top.firstElementChild
          selected.focus({preventScroll:true})
        }
      }),label)
      trigger.setAttribute('aria-expanded','false')
      const close=()=>{if(!top.hidden)trigger.click()}
      for(const [selector,name] of items){
        const source=$(selector)
        const option=element('button',top,'key')
        option.type='button'
        option.textContent=name
        option.classList.add('rx-model')
        option.onclick=()=>{source.click();close();trigger.focus({preventScroll:true})}
        readers.push(()=>{
          const active=source.dataset.weapon ? source.dataset.weapon===$('#app').dataset.weapon : source.getAttribute('aria-pressed')==='true'
          if(option.getAttribute('aria-pressed')!==String(active))option.setAttribute('aria-pressed',String(active))
          if(active && source.dataset.weapon && trigger.dataset.caption!==name)trigger.dataset.caption=name
        })
      }
      document.addEventListener('pointerdown',e=>{if(!top.contains(e.target)&&!trigger.contains(e.target))close()})
      if (!standalone) window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!top.hidden){close();trigger.focus()}})
      return trigger
    }
    function extras(icon, label, cls) {
      const b = key(dock,icon,label,event=>{
        if(!top.hidden)dock.querySelector('[data-icon=choose]').click()
        if (standalone && cls==='rx-index' && panel.hidden && $('#app.part-open')) $('#detailClose').click()
        panel.hidden = !panel.hidden
        if (cls) document.body.classList.toggle(cls,!panel.hidden)
        b.setAttribute('aria-expanded',String(!panel.hidden))
        if (cls==='rx-index') window.dispatchEvent(new Event('resize'))
        if (standalone && !panel.hidden && !event.detail) {
          const container = cls==='rx-index' ? $('.modules') : panel
          container.querySelector('button,input')?.focus({preventScroll:true})
        }
      })
      b.setAttribute('aria-expanded','false')
      function close() { if (!panel.hidden) b.click() }
      document.addEventListener('pointerdown',event=>{
        if (!tray.contains(event.target) && !event.target.closest('.modules, #hud')) close()
      })
      if (!standalone) window.addEventListener('keydown',event=>{ if (event.key==='Escape') close() })
      if (cls) panel.classList.add('rx-external')
      if (cls==='rx-index') $('.modules').addEventListener('click',close)
      return b
    }
    function slider(id,label) {
      const original = $('#'+id)
      const input = element('input',panel)
      for (const property of ['type','min','max','step','value']) input[property]=original[property]
      input.title=label
      input.setAttribute('aria-label',label)
      input.oninput=()=>{
        original.value=input.value
        original.dispatchEvent(new Event('input',{bubbles:true}))
      }
      readers.push(()=>{
        if (!input.matches(':active')) input.value=original.value
        paintRange(input)
        input.setAttribute('aria-valuetext', original.getAttribute('aria-valuetext') || original.value)
      })
    }
    function explosion(id){
      const b=caption(action(id,'layers','拆解','merge','合拢'),'拆解')
      readers.push(()=>{b.dataset.caption=b.dataset.icon==='merge'?'合拢':'拆解'})
    }
    switch(work) {
      case 'world-tree':
        // The tour owns both the light and the camera until it releases them.
        if (standalone) dock.addEventListener('click',event=>{
          if (!document.body.classList.contains('preview')) return
          const icon=event.target.closest('button')?.dataset.icon
          if (icon==='night' || icon==='sun') {
            event.stopPropagation()
            window.dispatchEvent(new KeyboardEvent('keydown',{key:icon==='night'?'n':'d'}))
          } else if (icon==='orbit' || icon==='full') {
            window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
          }
        },true)
        key(dock,'play','昼夜漫游',()=> {
          if (document.body.classList.contains('preview')) window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
          else $('#preview-toggle').click()
        },()=>document.body.classList.contains('preview') ? ['pause','结束漫游',true] : ['play','昼夜漫游',false])
        key(dock,'night','夜晚',()=>$('#mode-toggle').click(),()=>document.body.classList.contains('night')?['sun','白天']:[])
        action('#orbit-toggle','orbit','自动环游')
        key(dock,'reset','复位',()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'r',code:'KeyR'})))
        action('#immersive-enter','full','沉浸体验')
        break
      case 'gargantua': {
        const film = $('#film')
        const isLive = () => $('#transport').hidden
        const spill=document.createElement('canvas')
        spill.width=56
        spill.height=32
        spill.setAttribute('aria-hidden','true')
        spill.className='spill'
        film.before(spill)
        const context=spill.getContext('2d')
        function spillLight() {
          if (isLive() || document.hidden || film.readyState < 2) return
          context.drawImage(film,0,0,56,32)
        }
        film.addEventListener('loadeddata',spillLight)
        film.addEventListener('seeked',spillLight)
        film.addEventListener('timeupdate',spillLight)
        spillLight()
        const play = key(dock,'play','播放',()=>$('#toggle').click(),()=>[
          film.ended?'replay':film.paused?'play':'pause',film.ended?'重播':film.paused?'播放':'暂停',undefined,isLive()
        ])
        const progress=$('#scrub')
        dock.append(progress)
        for (const event of ['play','pause','ended']) film.addEventListener(event,()=>update())
        const wait=()=>{if(!film.paused && !isLive())root.setAttribute('data-buffering','')}
        const clear=()=>root.removeAttribute('data-buffering')
        for(const e of ['waiting','seeking']) film.addEventListener(e,wait)
        for(const e of ['playing','seeked','pause','error','ended']) film.addEventListener(e,clear)
        const modeKey=key(dock,'cube','自由观察',()=>{ if(!panel.hidden) tune.click(); $('#viewMode').click() },
          ()=>isLive()?['film','返回影片']:[])
        caption(modeKey,'自由视角')
        readers.push(()=>{modeKey.dataset.caption=isLive()?'回到影片':'自由视角'})
        const tune=extras('adjust','渲染参数')
        for(const [name,label] of [['spin','自旋'],['exposure','曝光']]) {
          element('span',panel,'setting').textContent=label
          slider(name,label)
        }
        action('#reset','reset','复位')
        action('#fullscreen','full','全屏')
        readers.push(()=>{tune.hidden=!isLive();progress.hidden=isLive();play.hidden=isLive()})
        break
      }
      case 'hadal-07':
        action('#motion','pause','暂停推进','play','继续推进')
        action('#reel','movie','超广角漫游')
        if ($('#route-time')) {
          slider('route-time','巡航进度')
          const seek=panel.querySelector('input')
          dock.insertBefore(seek,dock.children[1])
          if (standalone) seek.addEventListener('keydown',event=>{
            if (event.key.startsWith('Arrow')) event.stopPropagation()
          })
          const syncSeek=()=>{
            seek.hidden=$('#reel').getAttribute('aria-pressed')!=='true'
            if (!seek.matches(':active')) seek.value=$('#route-time').value
            paintRange(seek)
          }
          readers.push(syncSeek)
          // The native flight camera advances independently of the overlay.
          setInterval(()=>{if (!document.hidden && !seek.hidden)syncSeek()},110)
        }
        caption(action('#pilot','fly','手动飞行'),'飞行')
        action('#palette','palette','切换配色')
        extras('depth','井深数据','rx-readings')
        break
      case 'starwhale': {
        choices('场景', ['灯城','圣殿','花冠','瀑布'].map((name,i)=>['[data-destination="'+['city','temple','flower','falls'][i]+'"]',name]))
        const fly=caption(action('#pilot','fly','驾驶巨鲸 · WASD','fly','退出驾驶'),'驾驶')
        readers.push(()=>{fly.dataset.caption=fly.getAttribute('aria-pressed')==='true'?'退出':'驾驶'})
        action('#orbit','orbit','环绕')
        action('#reset','reset','复位')
        break
      }
      case 'vanta-vx9':
        action('#cinema-btn','play','影像模式')
        explosion('#explode-btn')
        action('#data-toggle','list','部件')
        if (standalone) document.addEventListener('pointerdown',event=>{
          if ($('#app.is-hud-open') && !event.target.closest('#hud-left,.rx-key[data-icon=list]')) $('#data-toggle').click()
        })
        $('#hud-left').addEventListener('click',event=>{
          if (event.target.closest('.tree__leaf') && $('#app').classList.contains('is-hud-open')) $('#data-toggle').click()
        })
        action('#reset-btn','reset','复位')
        break
      case 'kestrel-k9': {
        choices('型号',Array.from(document.querySelectorAll('#platformSwitch [data-weapon]'),source=>
          ['#platformSwitch [data-weapon="'+source.dataset.weapon+'"]',source.querySelector('.p-code').textContent]))
        explosion('#explodeBtn')
        extras('list','组件索引','rx-index')
        action('#resetBtn','reset','复位')
        break
      }
      case 'aurelis':
        action('#btn-immersive','play','微距巡览')
        explosion('#btn-explode')
        action('#btn-side','flip','翻转腕表')
        action('#btn-spin','orbit','自动旋转')
        action('#btn-reset','reset','复位')
        break
      case 'halcyon': {
        choices('视角',[['[data-camera="island"]','全岛'],['[data-camera="shore"]','小屋'],['[data-camera="lighthouse"]','灯塔'],['#reset','复位']])
        action('#pause','pause','暂停','play','继续')
        action('#orbit','orbit','环岛漫游')
        extras('adjust','天气、时间和截图')
        for(const [id,icon,label] of [['sunny','sun','晴天'],['storm','storm','暴雨'],['night','night','夜晚']])
          bind(panel,'[data-weather="'+id+'"]',icon,label)
        slider('time','当地时间')
        bind(panel,'#time-flow','clock','时间流动')
        const quality=$('#quality')
        const settings=element('label',panel,'key')
        settings.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(standalone?paths.quality:paths.adjust)+'"/></svg>'
        settings.append(quality)
        if (standalone) quality.setAttribute('aria-label','画面质量')
        const qualityText=()=>{quality.title='画面质量 · '+quality.selectedOptions[0].text}
        quality.addEventListener('change',qualityText)
        qualityText()
        const save = bind(panel,'#capture','camera','保存画面')
        if (standalone) readers.push(()=>{save.disabled=$('#capture').disabled})
        action('#fullscreen','full','全屏')
        break
      }
    }
    const update=()=>readers.forEach(fn=>fn())
    // The drone's parts rail belongs to its engine, outside the shared player.
    function openTrigger() {
      return dock.querySelector('[aria-expanded=true]') ||
        (work==='vanta-vx9' && $('#app.is-hud-open:not(.is-cinema)') ? dock.querySelector('[data-icon=list]') : null)
    }
    // An explicit choice stays in effect even when a finger drags the scene.
    document.addEventListener('gallery:visibility', () => {
      if (root.dataset.galleryUi !== 'hidden') return
      openTrigger()?.click()
      if (tray.contains(document.activeElement)) document.activeElement.blur()
    })
    window.addEventListener('keydown',e=>{
      if (e.metaKey||e.ctrlKey||e.altKey||e.isComposing || root.dataset.galleryUi === 'hidden') return
      if (standalone && !top.hidden && top.contains(e.target) && ['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault()
        e.stopImmediatePropagation()
        const item = e.key==='ArrowLeft' ? e.target.previousElementSibling || top.lastElementChild :
          e.target.nextElementSibling || top.firstElementChild
        item.focus({preventScroll:true})
        return
      }
      if (standalone && e.key==='Escape') {
        const trigger = openTrigger()
        if (trigger) {
          e.stopImmediatePropagation()
          trigger.click()
          trigger.focus({preventScroll:true})
          return
        }
      }
    },true)
    // Avoid observing rapidly animated nodes or the controls we mirror.
    const watcher = new MutationObserver(update)
    for(const el of document.querySelectorAll('body, #app, button:not(.rx-key), #time, #transport')) {
      const attributes = ['aria-pressed','aria-checked','hidden','class','data-weapon','aria-valuetext']
      if (standalone && el.id==='capture') attributes.push('disabled')
      watcher.observe(el,{attributeFilter:attributes})
    }
    update()
    root.classList.add('rx-mounted')
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true})
  else init()
})()
