// One WebGL 2 context, one scene clock. The mesh contains no pixel frames.
(() => {
  'use strict'
  const canvas = document.querySelector('canvas')
  const seek = document.querySelector('#seek')
  const button = document.querySelector('#play')
  const sound = document.querySelector('#sound')
  const retry = document.querySelector('#retry')
  const embedded = window.galleryPlayback
  const id = document.documentElement.dataset.studio
  const blade = id === 'eclipse' || id === 'frost-chi'
  const duration = Number(seek.max)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !embedded && !motion.matches
  const heroTime = {rainline:8.43, eclipse:28.9, 'frost-chi':23.7}[id]
  let preview = !embedded && !playing
  let time = 0, last = 0, lastDraw = 0, raf = 0, frame, soundscape
  let width = 0, height = 0, budget = 1320000, ceiling = 1500000, average = 0, samples = 0
  let ready = false, lost = false, revision = 0
  const reveal = () => {
    if (ready) return
    ready = true
    document.dispatchEvent(new Event('gallery:ready'))
  }
  function fail(error) {
    console.error(error)
    playing = false
    retry.hidden = false
    retry.textContent = '无法绘制场景，点击重试'
    if (embedded) embedded.sync(false)
    document.getElementById('gallery-play')?.setAttribute('hidden', '')
    soundscape?.close()
    reveal()
  }
  retry.onclick = () => location.reload()

  // One user-activated Web Audio source follows the same clock as the camera.
  // Audio-only files are loaded on demand. A paused or hidden frame cannot emit sound.
  function createMix() {
    const ac = window.takeGalleryAudio?.() ?? new AudioContext()
    let source, buffer, origin, enabled = false, disposed = false, waiting = true
    function stop() {
      if (source) { source.stop(); source.disconnect(); source = null }
    }
    function start() {
      stop()
      if (!buffer || !enabled || disposed || lost) return
      source = ac.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.loopEnd = Math.min(buffer.duration, duration)
      source.connect(ac.destination)
      origin = ac.currentTime - time
      source.start(0, time % source.loopEnd)
    }
    // Hold the opening pose until the first audible sample, with a silent fallback
    // if a missing audio file would otherwise stall the scene.
    const timeout = setTimeout(() => { waiting = false; request() }, 1500)
    fetch(sound.dataset.mix, {credentials:'omit'}).then(r => {
      if (!r.ok) throw Error('Audio unavailable')
      return r.arrayBuffer()
    }).then(bytes => ac.decodeAudioData(bytes)).then(audio => {
      buffer = audio
      start()
    }).catch(err => {
      if (disposed) return
      console.warn('Soundtrack',err)
      enabled = false
      sound.setAttribute('aria-pressed','false')
      ac.close().catch(() => {})
      soundscape = null
    }).finally(() => {
      waiting = false
      clearTimeout(timeout)
      if (!disposed) request()
    })
    return {
      get buffering() { return enabled && waiting && time === 0 },
      tick() {
        if (!source) return
        const delta = Math.abs((ac.currentTime - origin) % duration - time)
        if (delta > .105 && delta < duration - .105) start()
      },
      sync(on) {
        enabled = on
        if (!on) { stop(); ac.suspend().catch(() => {}); return }
        ac.resume().catch(() => {})
        start()
      },
      close() { disposed = true; clearTimeout(timeout); stop(); ac.close().catch(() => {}) },
    }
  }

  // Wind, spray and short impact envelopes are driven by the same clock as the model.
  function createEffects() {
    const ac = window.takeGalleryAudio?.() ?? new AudioContext()
    const level = ac.createGain()
    level.gain.value = 0
    level.connect(ac.destination)
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const track = noise.getChannelData(0)
    for (let i = 0; i < track.length; i++) track[i] = Math.random() * 2 - 1
    const air = ac.createBufferSource(), filter = ac.createBiquadFilter(), rumble = ac.createOscillator()
    air.loop = true
    air.buffer = noise
    filter.type = 'lowpass'
    air.connect(filter).connect(level)
    const bass = ac.createGain()
    bass.gain.value = .11
    rumble.connect(bass).connect(level)
    air.start()
    rumble.start()
    const events = [1.04, 5.66, 8.42, 10.61]
    return {
      tick() {
        const now = ac.currentTime
        const hit = events.reduce((v, at) => time >= at ? Math.max(v, Math.exp(-(time - at) * 10)) : v, 0)
        const wind = .35 + .27 * Math.sin(time * 2.7) + .33 * Math.exp(-((time - 5.74) ** 2) * 8)
        rumble.frequency.setTargetAtTime(43 + wind * 65 + hit * 56, now, .024)
        filter.frequency.setTargetAtTime(260 + wind * 3100 + hit * 5400, now, .012)
        level.gain.setTargetAtTime(.12 + hit * .27 + wind * .21, now, .018)
      },
      sync(on) { if (on) ac.resume().catch(() => {}); else ac.suspend().catch(() => {}) },
      close: () => ac.close(),
    }
  }
  const syncSound = () => soundscape?.sync(playing && !document.hidden && !lost && sound.getAttribute('aria-pressed') === 'true')
  sound.onclick = () => {
    if (!window.AudioContext) return
    try { soundscape ??= blade ? createMix() : createEffects() } catch { return }
    sound.setAttribute('aria-pressed', String(sound.getAttribute('aria-pressed') !== 'true'))
    syncSound()
    request()
  }
  function request() {
    if (!raf && !lost && !document.hidden && frame) raf = requestAnimationFrame(tick)
  }
  function toggle() {
    if (!retry.hidden) return
    preview = false
    if (time >= duration) time = 0
    playing = !playing
    last = 0
    embedded?.sync(playing)
    syncSound()
    request()
  }
  if (embedded) embedded.toggle = toggle
  canvas.onclick = button.onclick = toggle
  seek.oninput = () => { preview = false; time = seek.valueAsNumber; last = 0; request() }
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.target.closest('button, input') || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); toggle() }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      preview = false
      if (playing) toggle()
      time = Math.min(duration, Math.max(0, time + (e.key === 'ArrowLeft' ? -1 : 1) / 60))
      request()
    }
  })
  function resize() {
    const ratio = 16/9
    const w = Math.min(innerWidth,innerHeight*ratio), h = w/ratio
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    const scale = Math.min(w < 540 ? 1.5 : (devicePixelRatio || 1), 1.5, Math.sqrt(budget / (w * h)))
    width = Math.max(2, Math.round(w * scale / 2) * 2)
    height = Math.max(2, Math.round(h * scale / 2) * 2)
    request()
  }
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => {
    last = 0
    syncSound()
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else request()
  })
  function tick(now) {
    raf = 0
    if (document.hidden || lost) return
    if (ready && playing && soundscape?.buffering) { last = 0; return }
    const ms = last ? now - last : 0
    if (playing && ms > 0) {
      time = (time + Math.min(ms, 150) / 1000) % duration
    }
    last = playing ? now : 0
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    try {
      if (!frame(preview ? heroTime : time, width, height)) { request(); return }
    } catch (e) { fail(e); return }
    if (playing && ms > 0 && lastDraw) {
      average += now - lastDraw
      if (++samples === 24) {
        const before = budget
        if (average / samples > 25) budget = Math.max(195000, Math.floor(budget * .69))
        else if (average / samples < 18.5 && budget < ceiling) budget = Math.min(ceiling, Math.floor(budget * 1.22))
        samples = average = 0
        if (before !== budget) resize()
      }
    }
    lastDraw = playing ? now : 0
    if (document.documentElement.dataset.galleryUi === 'visible' || !ready || !playing) {
      seek.value = time
      const label = playing ? '暂停' : '播放'
      if (label !== button.textContent) button.textContent = label
    }
    if (sound.getAttribute('aria-pressed') === 'true' && playing) soundscape?.tick()
    reveal()
    if (playing) request()
  }
  document.addEventListener('gallery:visibility', request)
  new MutationObserver(request).observe(document.documentElement, { attributes: true, attributeFilter: ['data-gallery-ui'] })
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    lost = true
    revision++
    frame = null
    cancelAnimationFrame(raf)
    raf = last = 0
    syncSound()
  })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; boot().catch(fail) })
  addEventListener('pagehide', e => { if (!e.persisted) soundscape?.close() })

  async function unpack(text) {
    const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : Uint8Array.from(atob(text), c => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
    return new Response(stream).arrayBuffer()
  }
  async function decode([origin, span, n, count, encoded]) {
    return unfilter(origin,span,n,count,new Uint8Array(await unpack(encoded)),20)
  }
  function unfilter(origin,span,n,count,data,stride) {
    const vertices = new Uint8Array(n * stride)
    const indices = new Uint32Array(count)
    const raw = new Uint8Array(indices.buffer)
    let cursor = 0
    for (let i = 0; i < stride; i++) {
      let byte = 0
      for (let j = i; j < vertices.length; j += stride) vertices[j] = byte += data[cursor++]
    }
    for (let i = 0; i < 4; i++) {
      for (let j = i; j < raw.length; j += 4) raw[j] = data[cursor++]
    }
    for (let j = 1; j < count; j++) indices[j] += indices[j - 1]
    return { origin, span, vertices, indices }
  }
  const vertex = `out vec2 coord;
void main(){
  coord=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(coord*2.-1.,0.,1.);
}`
  async function boot() {
    const run = ++revision
    const gl = canvas.getContext('webgl2', { antialias:false, alpha:false, depth:false, powerPreference:'high-performance' })
    if (!gl) throw Error('WebGL 2 unavailable')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    if (info && /swiftshader|llvmpipe|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) {
      budget = ceiling = 230400
    } else if (matchMedia('(pointer:coarse)').matches) budget = ceiling = 720000
    const fences = []
    const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
    const asyncCompile = gl.getExtension('KHR_parallel_shader_compile')
    const header = '#version 300 es\nprecision highp float;\nprecision highp int;\n'
    const queue = [], meshes = {}, maps = {}
    function program(v, f, samplers = {}) {
      const prog = gl.createProgram()
      const source = [v || vertex, f]
      const shaders = source.map((str,i) => {
        const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
        gl.shaderSource(shader,header + str)
        gl.compileShader(shader)
        gl.attachShader(prog,shader)
        return shader
      })
      gl.linkProgram(prog)
      queue.push({prog, shaders, samplers, source})
      return prog
    }
    const buffer = gl.createBuffer()
    gl.bindBufferBase(gl.UNIFORM_BUFFER,0,buffer)
    gl.bufferData(gl.UNIFORM_BUFFER,256,gl.DYNAMIC_DRAW)
    function set(params) { gl.bufferSubData(gl.UNIFORM_BUFFER,0,params) }
    function bind(slot, tex) {
      gl.activeTexture(gl.TEXTURE0+slot)
      gl.bindTexture(gl.TEXTURE_2D,tex)
    }
    function texture(slot, repeat, mips) {
      const tex = gl.createTexture()
      bind(slot, tex)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      return tex
    }
    // Each target is allocated only on first use or a resolution change.
    function target(depth = false, mip = false) {
      const tex = texture(0,gl.CLAMP_TO_EDGE,mip)
      const fb = gl.createFramebuffer()
      const z = depth && gl.createRenderbuffer()
      let w, h
      function begin(x,y) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
        if (x !== w || y !== h) {
          w=x; h=y
          bind(15,tex)
          gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null)
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
          if (z) {
            gl.bindRenderbuffer(gl.RENDERBUFFER,z)
            gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z)
          }
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete target')
        }
        gl.viewport(0,0,x,y)
        if (z) gl.clear(gl.DEPTH_BUFFER_BIT)
      }
      return {begin, tex, finish(slot) {
        bind(slot,tex)
        if (mip) gl.generateMipmap(gl.TEXTURE_2D)
      }}
    }
    function draw(prog, count=3) {
      gl.useProgram(prog)
      gl.drawArrays(gl.TRIANGLES,0,count)
    }
    function screen(prog) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.viewport(0,0,width,height)
      draw(prog)
    }
    function pose(t,params,stride,cut,rate=60) {
      const k = maps.keys
      const cursor = Math.min(t*rate,k.length/stride-1)
      const i = Math.floor(cursor)*stride, j=Math.min(k.length-stride,i+stride)
      const f = cut && cut(k,i,j) ? 0 : cursor - Math.floor(cursor)
      for (let n=0;n<stride;n++) params[n]=k[i+n]+(k[j+n]-k[i+n])*f
    }
    const render = window.createScene({gl,program,target,set,draw,screen,meshes,maps,pose,bind})
    if (document.readyState !== 'complete' && !window.geometry) {
      await new Promise(done => document.addEventListener('DOMContentLoaded',done,{once:true}))
    }
    if (revision !== run) return
    const data = window.geometry
    if (!data || (!data.url && !window.maps)) throw Error('Scene resources unavailable')
    if (data.url) await loadBundle(data)
    else await loadLegacy(data)
    if (revision!==run) return

    // Material textures are unpacked independently of geometry. Raw channels are
    // used for masks whose alpha is data rather than transparency.
    async function loadBundle({url,items}) {
      const response = await fetch(url, {credentials:'omit'})
      if (!response.ok) throw Error('Scene data unavailable')
      const packed = await response.arrayBuffer()
      if (revision!==run) return
      await Promise.all(Object.entries(items).map(async ([name,item]) => {
        const {start,size,kind,width:w,height:h} = item
        const bytes = new Uint8Array(packed,start,size)
        const blob = new Blob([bytes],{type:kind==='image'?'image/webp':'application/octet-stream'})
        const buf = kind==='image' ? null :
          await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
        if (revision!==run) return
        if (kind==='camera') { maps.keys=new Float32Array(buf); return }
        if (kind==='mesh') {
          const {origin,span,vertices,indices} = item
          register(name,unfilter(origin,span,vertices,indices,new Uint8Array(buf),24),24)
          return
        }
        if (kind==='volume') {
          const tex=maps[name]=gl.createTexture()
          gl.bindTexture(gl.TEXTURE_3D,tex)
          gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
          gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,w,w,w,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(buf))
          return
        }
        if (kind==='table'||kind==='motion') {
          maps[name]=texture(0,gl.CLAMP_TO_EDGE,false)
          for (const prop of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,prop,gl.NEAREST)
          if (kind==='table') {
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,1,0,gl.RGBA,gl.FLOAT,new Float32Array(buf))
          } else {
            const bytes=new Uint8Array(buf), frames=new Uint8Array(bytes.length)
            const row=w*16
            let cursor=0
            for (let i=0;i<row;i++) {
              let value=0
              for (let j=i;j<frames.length;j+=row) frames[j]=value+=bytes[cursor++]
            }
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,new Uint16Array(frames.buffer))
          }
          return
        }
        const image = kind==='image' && await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
        if (revision!==run) { if (image) image.close(); return }
        const wrap = ['hammer','relief','winter','sky','massif','ice','slate'].includes(name)
          ? gl.MIRRORED_REPEAT : ['seal','fault','steppe','footprint','vista','crags'].includes(name) ? gl.CLAMP_TO_EDGE : gl.REPEAT
        maps[name]=texture(0,wrap,true)
        if (image) {
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
          image.close()
        } else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(buf))
        gl.generateMipmap(gl.TEXTURE_2D)
      }))
    }
    async function loadLegacy(data) {
      const tasks = Object.entries(window.maps).map(async ([name,url]) => {
        const img = new Image()
        img.src = url
        await img.decode()
        if (revision !== run) return
        const wrap = ['plate','panel','hammer'].includes(name) ? gl.MIRRORED_REPEAT : ['decals','canopy','logo'].includes(name) ? gl.CLAMP_TO_EDGE : gl.REPEAT
        maps[name] = texture(0,wrap,true)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
        gl.generateMipmap(gl.TEXTURE_2D)
      })
      const motion = unpack(data.keys).then(buf => { maps.keys = new Float32Array(buf) })
      if (data.trail) tasks.push(unpack(data.trail).then(buf => {
        if (revision !== run) return
        maps.trail = texture(0,gl.CLAMP_TO_EDGE,false)
        for (const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,1320,1,0,gl.RGBA,gl.FLOAT,new Float32Array(buf))
      }))
      for (const [key, encoded] of Object.entries(data)) {
        if (!Array.isArray(encoded)) continue
        tasks.push(decode(encoded).then(mesh => register(key,mesh,20)))
      }
      await Promise.all([motion,...tasks])
    }
    function register(key,{vertices,indices,origin,span},stride) {
      if (revision !== run) return
      const vao = gl.createVertexArray()
      gl.bindVertexArray(vao)
      for (const [target,bytes] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]) {
        gl.bindBuffer(target,gl.createBuffer())
        gl.bufferData(target,bytes,gl.STATIC_DRAW)
      }
      const layout = stride===24
        ? [[3,gl.UNSIGNED_SHORT,true,0],[3,gl.SHORT,true,6],[3,gl.HALF_FLOAT,false,12],[3,gl.HALF_FLOAT,false,18]]
        : [[3,gl.UNSIGNED_SHORT,true,0],[3,gl.BYTE,true,6],[1,gl.UNSIGNED_BYTE,false,9],[2,gl.HALF_FLOAT,false,10],[2,gl.HALF_FLOAT,false,14]]
      layout.forEach(([size,type,norm,offset],i) => {
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i,size,type,norm,stride,offset)
        })
      gl.bindVertexArray(null)
      const locations = new Map()
      meshes[key] = (prog, trim = 0, last = 0) => {
        gl.useProgram(prog)
        if (!locations.has(prog)) locations.set(prog,['origin','span'].map(n => gl.getUniformLocation(prog,n)))
        const [a,b] = locations.get(prog)
        gl.uniform3fv(a,origin)
        gl.uniform3fv(b,span)
        gl.bindVertexArray(vao)
        gl.drawElements(gl.TRIANGLES,last || indices.length-trim,gl.UNSIGNED_INT,last ? (indices.length-last)*4 : 0)
        gl.bindVertexArray(null)
      }
    }
    if (asyncCompile) {
      while (revision===run && queue.some(({prog})=>!gl.getProgramParameter(prog,asyncCompile.COMPLETION_STATUS_KHR))) {
        await new Promise(done => setTimeout(done,8))
      }
    }
    if (revision!==run) return
    let failed = false
    for (const {prog,shaders,samplers,source} of queue) {
      if (!gl.getProgramParameter(prog,gl.LINK_STATUS)) {
        for (const [i,s] of shaders.entries()) {
          const error = gl.getShaderInfoLog(s)
          if (error) console.error(error.replace(/ERROR: 0:(\d+):/g, (_,n)=>n+' '+source[i].split('\n')[n-4]+' :'))
        }
        console.error(gl.getProgramInfoLog(prog))
        failed = true
        continue
      }
      for (const s of shaders) gl.deleteShader(s)
      gl.useProgram(prog)
      for (const [name,slot] of Object.entries(samplers)) gl.uniform1i(gl.getUniformLocation(prog,name),slot)
    }
    last=0
    if (failed) throw Error('Shader compile failed')
    frame=(t,w,h) => {
      // At most two in-flight frames. Never stall the main thread on a slow GPU.
      if (fences.length>=2) {
        if (playing && gl.clientWaitSync(fences[0],0,0)===gl.TIMEOUT_EXPIRED) return false
        gl.deleteSync(fences.shift())
      }
      render(t,w,h)
      fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0))
      return true
    }
    syncSound()
    resize()
  }
  window.startScene = create => {
    window.createScene = create
    boot().catch(fail)
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.createScene) fail(Error('Scene program unavailable'))
  }, {once:true})
})()
