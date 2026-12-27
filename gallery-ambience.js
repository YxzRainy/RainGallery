// Optional sound for the seven silent scenes. All motion is on the audio clock.
window.createGalleryAmbience = function (work, onChange) {
  const byId = id => document.getElementById(id)
  const pressed = el => el.getAttribute('aria-pressed') === 'true'
  let context, master, latch, sleep, enabled = false, revision = 0
  let paused = () => false

  function watch(el, attribute, change) {
    new MutationObserver(change).observe(el, { attributeFilter: [attribute] })
  }
  if (work === 'gargantua') {
    const film = byId('film'), transport = byId('transport')
    paused = () => !transport.hidden && (film.paused || film.ended || film.readyState < 3)
    watch(transport, 'hidden', sync)
    for (const name of ['playing', 'pause', 'waiting', 'ended', 'canplay']) film.addEventListener(name, sync)
  } else if (work === 'megacity') {
    paused = () => document.body.hasAttribute('data-flight-paused')
    watch(document.body, 'data-flight-paused', sync)
  } else if (work === 'aurelis') {
    paused = () => document.body.classList.contains('is-immersive-paused')
    watch(document.body, 'class', sync)
  } else if (work === 'hadal-07' || work === 'vanta-vx9') {
    const pause = byId(work === 'hadal-07' ? 'motion' : 'immersive-pause')
    paused = () => pressed(pause)
    watch(pause, 'aria-pressed', sync)
  }

  function source(buffer, loop, output) {
    const node = context.createBufferSource()
    node.buffer = buffer
    node.loop = loop
    if (output) node.connect(output)
    node.start()
    return node
  }

  // Short decaying impacts. The watch alternates its two escapement strikes
  // at the same 1.65 Hz balance frequency as the visible mechanism.
  function mechanism(isWatch) {
    const rate = context.sampleRate
    const buffer = context.createBuffer(1, Math.round(rate * (isWatch ? 1 / 1.65 : .21)), rate)
    const samples = buffer.getChannelData(0)
    function tap(at, hz, level, decay) {
      const start = Math.round(at * rate)
      for (let i = 0; i < rate * decay * 7; i++) {
        const t = i / rate
        const impact = Math.sin(2 * Math.PI * hz * t) + (Math.random() - .5) * 1.6
        samples[start + i] += level * Math.exp(-t / decay) * impact
      }
    }
    if (isWatch) {
      tap(0, 1820, .085, .005)
      tap(.009, 2650, .041, .003)
      tap(.5 / 1.65, 1450, .073, .006)
      tap(.5 / 1.65 + .007, 2140, .033, .004)
    } else {
      tap(0, 590, .058, .013)
      tap(.033, 980, .027, .019)
      tap(.136, 345, .082, .01)
    }
    return buffer
  }

  const parts = document.querySelector('#explodeBtn, #explode-btn, #btn-explode')
  if (parts) {
    let open = pressed(parts)
    watch(parts, 'aria-pressed', () => {
      if (open === pressed(parts)) return
      open = !open
      if (enabled && !document.hidden && !paused()) source(latch, false, master)
    })
  }

  function build() {
    context = new (window.AudioContext || window.webkitAudioContext)()
    master = context.createGain()
    master.gain.value = 0
    master.connect(context.destination)
    if (parts) latch = mechanism(false)
    if (work === 'aurelis') source(mechanism(true), true, master)
    else {
      // One stereo noise bed. Each band drifts independently, softening the loop.
      const noise = context.createBuffer(2, Math.round(context.sampleRate * 2.37), context.sampleRate)
      for (let channel = 0; channel < 2; channel++) {
        const data = noise.getChannelData(channel)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      const air = source(noise, true)
      function modulate(target, speed, depth) {
        const lfo = context.createOscillator(), level = context.createGain()
        lfo.frequency.value = speed
        level.gain.value = depth
        lfo.connect(level).connect(target)
        lfo.start()
      }
      function band(hz, q, gain, drift) {
        const filter = context.createBiquadFilter(), level = context.createGain()
        filter.type = 'bandpass'
        filter.frequency.value = hz
        filter.Q.value = q
        level.gain.value = gain
        air.connect(filter).connect(level).connect(master)
        modulate(filter.frequency, drift, hz * .27)
        return level.gain
      }
      switch (work) {
        case 'gargantua': // Deep hull rumble and cabin ventilation.
          band(76, 1.8, .43, .053)
          band(294, 1.1, .09, .089)
          break
        case 'hadal-07': // Turbine wash and exhaust.
          modulate(band(145, 2.2, .34, .071), 8.7, .07)
          band(650, 1.6, .071, .26)
          break
        case 'starwhale': // Slow underwater swells.
          band(126, .74, .18, .064)
          modulate(band(334, 5, .22, .11), .092, .17)
          break
        case 'megacity': // Distant traffic and air passing the camera.
          band(130, .9, .18, .12)
          modulate(band(850, .81, .044, .21), .18, .032)
          break
        case 'vanta-vx9':
          modulate(band(230, 1.8, .18, .14), 38, .076)
          band(960, 1.2, .032, .33)
          break
        case 'kestrel-k9': // Quiet workshop air between mechanical actions.
          band(188, 1.4, .137, .063)
          band(544, 1.1, .033, .109)
          break
      }
    }
  }

  async function sync() {
    if (!context) return
    const ticket = ++revision
    clearTimeout(sleep)
    try {
      const audible = enabled && !document.hidden && !paused()
      const now = context.currentTime
      master.gain.setTargetAtTime(audible ? 1 : 0, now, audible ? .052 : .017)
      if (audible) await context.resume()
      else if (document.hidden) await context.suspend()
      else sleep = setTimeout(() => context.suspend().catch(() => {}), 125)
    } catch {
      if (ticket === revision) fail()
    }
  }
  function fail() {
    enabled = false
    clearTimeout(sleep)
    context?.close().catch(() => {})
    context = master = latch = null
    onChange(false)
  }
  function toggle() {
    try {
      if (!context) build()
      enabled = !enabled
      onChange(enabled)
      return sync()
    } catch { fail() }
  }

  document.addEventListener('visibilitychange', sync)
  onChange(false)
  return { toggle }
}
