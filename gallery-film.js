(() => {
  const find = id => document.getElementById(id)
  const video = document.querySelector('video')
  const play = find('play')
  const sound = find('sound')
  const seek = find('seek')
  const retry = find('retry')
  const playlist = './film/tour.m3u8'
  video.muted = true
  let resume = false
  let failed = false
  let ready = false
  function reveal() {
    if (ready) return
    ready = true
    document.dispatchEvent(new Event('gallery:ready'))
  }
  function fail() {
    failed = true
    retry.textContent = '重新加载'
    retry.hidden = false
    reveal()
  }
  async function start() {
    if (document.hidden) { resume = true; return }
    try {
      await video.play()
    } catch (error) {
      if (error.name === 'AbortError') return
      if (error.name !== 'NotAllowedError') return fail()
      // With autoplay disabled the full picture remains a play target.
      // Cancel WebKit's pending autoplay before the first tap can start it twice.
      video.autoplay = false
      play.textContent = '播放'
      reveal()
    }
  }
  function toggle() { if (video.paused) start(); else video.pause() }
  function mute() {
    video.muted = !video.muted
    sound.textContent = video.muted ? '开启声音' : '静音'
  }
  video.addEventListener('error', fail)
  video.addEventListener('loadeddata', reveal, { once: true })
  video.addEventListener('playing', () => { retry.hidden = true; reveal() })
  video.addEventListener('play', () => { play.textContent = '暂停' })
  video.addEventListener('pause', () => { play.textContent = '播放' })
  video.addEventListener('durationchange', () => {
    if (Number.isFinite(video.duration)) { seek.max = video.duration; seek.disabled = false }
  })
  video.addEventListener('timeupdate', () => {
    if (document.documentElement.dataset.galleryUi === 'visible') seek.value = video.currentTime
  })
  seek.oninput = () => { video.currentTime = Number(seek.value) }
  retry.onclick = () => location.reload()
  play.onclick = toggle
  video.onclick = event => { event.preventDefault(); toggle() }
  sound.onclick = mute
  document.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
    if (event.code === 'KeyM') mute()
    if (event.code === 'Space' && event.target === document.body) { event.preventDefault(); toggle() }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resume = !video.paused
      video.pause()
    } else if (resume) {
      resume = false
      start()
    }
  })

  // The HLS playlist contains only independent, multiplexed H.264 + AAC fragments.
  // On browsers without native HLS, reuse those exact bytes in a bounded MSE window.
  async function stream() {
    const source = new MediaSource()
    const url = URL.createObjectURL(source)
    const opened = new Promise(resolve => source.addEventListener('sourceopen', resolve, { once: true }))
    video.src = url
    const get = async path => {
      const response = await fetch(path)
      if (!response.ok) throw Error('Missing film data')
      return response
    }
    const [list, init] = await Promise.all([
      get(playlist).then(r => r.text()), get('./film/start.mp4').then(r => r.arrayBuffer()), opened,
    ])
    URL.revokeObjectURL(url)
    const parts = []
    let duration = 0
    for (const [,seconds,file] of list.matchAll(/#EXTINF:([\d.]+),\s*(scene-\d+\.m4s)/g)) {
      const start = duration
      duration += Number(seconds)
      parts.push({ file, start, end: duration })
    }
    if (!parts.length) throw Error('Empty playlist')
    const buffer = source.addSourceBuffer('video/mp4; codecs="avc1.' + video.dataset.avc + ', mp4a.40.2"')
    function write(operation) {
      return new Promise((resolve, reject) => {
        buffer.onupdateend = resolve
        buffer.onerror = reject
        operation()
      })
    }
    await write(() => buffer.appendBuffer(init))
    source.duration = Math.round(duration * 1000) / 1000
    // AAC packet boundaries can differ from the 60 Hz cuts by one packet.
    function buffered(part) {
      const ranges = buffer.buffered
      for (let i = 0; i < ranges.length; i++) {
        if (ranges.start(i) < part.start + .075 && ranges.end(i) > part.end - .075) return true
      }
      return false
    }
    let busy = false
    async function pump() {
      if (busy || failed || source.readyState === 'closed' || document.hidden) return
      busy = true
      try {
        while (!document.hidden && !failed) {
          const t = Math.min(video.currentTime, duration - .001)
          const next = parts.find(p => p.end > t && p.start <= t + (video.paused ? 0 : 4) && !buffered(p))
          if (!next) {
            if (t >= parts.at(-1).start && source.readyState === 'open') source.endOfStream()
            return
          }
          const oldest = parts.find(p => p.end >= t - 2)?.start ?? 0
          if (oldest && buffer.buffered.length && buffer.buffered.start(0) < oldest - .1) {
            await write(() => buffer.remove(0, oldest))
          }
          const response = await get('./film/' + next.file)
          // Append progressively on cold starts and seeks. Avoid a full segment copy.
          const reader = response.body.getReader()
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            await write(() => buffer.appendBuffer(value))
          }
          if (!buffered(next)) throw Error('Incomplete fragment')
        }
      } catch {
        if (source.readyState !== 'closed') fail()
      } finally { busy = false }
    }
    for (const event of ['seeking','play','waiting','timeupdate']) video.addEventListener(event, pump)
    document.addEventListener('visibilitychange', pump)
    start()
    await pump()
  }

  // Studio can play the original local file directly, even from a file: page.
  if (location.protocol === 'file:' || (location.port === '34950' && ['localhost','127.0.0.1'].includes(location.hostname))) {
    video.src = './film/offline.mp4'
    start()
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = playlist
    start()
  } else if (window.MediaSource) stream().catch(fail)
  else fail()
})()
