// A small stereo soundscape. No files, recordings, or permission to use a microphone.
export function createSoundscape(camera, springs, button, announcement) {
  const Context = window.AudioContext || window.webkitAudioContext;
  let context, master, songBus, wind, falls, birds, sources;
  let enabled = false, suspendTimer, nextCall = 0, nextDrop = 0, last = -1;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
  const gain = (value, output) => {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  };
  function pan(output, direction) {
    const node = context.createStereoPanner();
    node.pan.value = direction;
    node.connect(output);
    return node;
  }

  // Use a different section, band and rate for each layer. Their combined
  // period is much longer than the source noise buffer.
  function noiseLayer(buffer, output, type, hz, q, level, rate) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const volume = gain(level, output);
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(filter).connect(volume);
    source.start(0, Math.random() * buffer.duration);
    return { freq: filter.frequency, level: volume.gain };
  }

  // A surface breaking into small resonant air pockets. Unlike filtered
  // spray these grains have an upward sweep and a very short ring-out.
  function streamGrains(){
    const sr=context.sampleRate;
    const buffer=context.createBuffer(1,Math.floor(sr*8.31),sr);
    const samples=buffer.getChannelData(0);
    for(let grain=0;grain<1450;grain++){
      const start=Math.floor(rand(0,samples.length));
      const size=rand(0,1);
      const pitch=rand(420,630)+size*size*2700;
      const decay=rand(60,115)*(1+size);
      const strength=rand(.015,.104)*(.9-.55*size);
      let phase=0;
      for(let j=0;j<5*sr/decay;j++){
        const t=j/sr;
        phase+=2*Math.PI*pitch*(1+t*5.8)/sr;
        const env=Math.min(1,900*t)*Math.exp(-t*decay);
        samples[(start+j)%samples.length]+=strength*env*(Math.sin(phase)+.15*Math.sin(phase*2.07));
      }
    }
    return buffer;
  }

  function build() {
    context = new Context();
    master = gain(0, context.destination);
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 7.63), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
    wind = [-.76, .76].map((side, i) => {
      const air = pan(master, side);
      return {
        body: noiseLayer(buffer, air, 'bandpass', 210, .75, .63, .71 + .08 * i),
        leaves: noiseLayer(buffer, air, 'bandpass', 890, .62, .054, .96 + .051 * i)
      };
    });
    const bubbles = streamGrains();
    const streamBus = gain(.89, master);
    falls = springs.map(({ x, z, width }, i) => {
      const direction = pan(streamBus, 0);
      const volume = gain(.7, direction);
      const surface=context.createBufferSource();
      surface.buffer=bubbles;
      surface.loop=true;
      surface.playbackRate.value=.9+i*.21;
      surface.connect(gain(.94,volume));
      surface.start(0,i*3.48);
      noiseLayer(buffer, volume, 'bandpass', 425 + 90 * i, .5, .245, .57 + .1 * i);
      const spray = noiseLayer(buffer, volume, 'bandpass', 2450, .59, .085, .865 - .17 * i);
      const current = noiseLayer(buffer, volume, 'bandpass', 1170, 2, .092, .89 + .23 * i);
      return { x, z, width, volume, direction, spray, current };
    });
    songBus = gain(1, master);
    // A quiet, low-passed single reflection from the far side of the valley.
    const echo = context.createDelay(.5);
    echo.delayTime.value = .187;
    const distant = context.createBiquadFilter();
    distant.frequency.value = 2700;
    echo.connect(distant).connect(gain(.15, songBus));
    birds = [[-10, 2], [8, -7], [5, 10]].map(([x, z]) => {
      const direction = pan(songBus, 0);
      direction.connect(echo);
      return { x, z, direction };
    });
    sources = [...falls, ...birds];
  }

  // Sweep the instantaneous frequency along a curved contour. Soft attacks
  // and a decaying tail keep the small chirps and bubbles free of clicks.
  function chirp(output, at, duration, contour, level, vibrato = 0) {
    const source = context.createOscillator();
    const envelope = gain(0, output);
    const frequency = new Float32Array(56);
    const phase = rand(0, 6.28);
    for (let k = 0; k < frequency.length; k++) {
      const t = k / (frequency.length - 1);
      const u = t * (contour.length - 1), i = Math.min(contour.length - 2, Math.floor(u));
      const f = u - i;
      frequency[k] = contour[i] + (contour[i + 1] - contour[i]) * f * f * (3 - 2 * f)
        + vibrato * (Math.sin(phase + t * 26) + .38 * Math.sin(t * 43));
    }
    source.frequency.setValueCurveAtTime(frequency, at, duration);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + duration * .13);
    if (vibrato) {
      envelope.gain.exponentialRampToValueAtTime(level*.81, at + duration*.48);
      envelope.gain.exponentialRampToValueAtTime(level*.22, at + duration*.76);
    }
    envelope.gain.exponentialRampToValueAtTime(.00001, at + duration);
    source.connect(envelope);
    source.onended = () => { source.disconnect(); envelope.disconnect(); };
    source.start(at);
    source.stop(at + duration + .006);
  }

  function call(now) {
    const index = Math.floor(Math.random() * birds.length);
    const output = birds[index].direction;
    const pitch = [2380, 1740, 2780][index] * rand(.89, 1.12);
    const contours = [
      [[.75, 1, 1.16, .83], [.84, 1.19, 1.26, 1.12], [1.12, 1.02, 1.08, .75]],
      [[1.12, .98, .78, .84, .92], [.91, 1.18, 1.34, 1.1], [1.2, .89, .62, .67]],
      [[1.16, 1.07, .93, .83], [1, .81, 1.17, 1.1], [.75, .98, .82, .68]],
    ][index];
    let at = now + .04;
    const count = Math.random() < .35 ? 2 : 3;
    for (const shape of contours.slice(0, count)) {
      const length = (index === 1 ? .34 : .216) * rand(.73, 1.25);
      const hz = shape.map(value => value * pitch);
      const level = rand(.091, .142);
      chirp(output, at, length, hz, level, pitch * .012);
      chirp(output, at, length * .93, hz.map(f => f * 2.013), level * .085, pitch * .026);
      at += length * rand(.72, .98) + rand(.02, .08);
    }
    nextCall = at + rand(3.1, 8.3);
  }

  function update(time, night) {
    if (!enabled || document.hidden || context.state !== 'running') return;
    const now = context.currentTime;
    if (now - last < .055) return;
    last = now;
    const smooth = (param, value, lag = .16) => param.setTargetAtTime(value, now, lag);
    const rightX = camera.matrixWorld.elements[0], rightZ = camera.matrixWorld.elements[2];
    const distance = camera.position.length();
    const approach = clamp(67 / distance, .47, 1.65);
    const gust = .54 + .24 * Math.sin(time * .37) + .19 * Math.sin(time * .71 - .68);
    for (let i = 0; i < wind.length; i++) {
      const { body, leaves } = wind[i];
      const breeze = gust + .1 * Math.sin(time * .55 + i * 2.9);
      smooth(body.freq, 155 + breeze * 135);
      smooth(body.level, (.212 + breeze * .301) * (1 - .24 * night));
      smooth(leaves.freq, 770 + 790 * breeze);
      smooth(leaves.level, (.011 + .022 * breeze) * (1.1 - night * .4));
    }
    for (const source of sources) {
      const projection = (source.x * rightX + source.z * rightZ) / 14;
      smooth(source.direction.pan, clamp(projection * Math.sqrt(approach), -.88, .88), .09);
    }
    for (const { x, z, volume, spray, current, width } of falls) {
      const separation = Math.hypot(camera.position.x - x, camera.position.y + 3, camera.position.z - z);
      smooth(volume.gain, Math.sqrt(width) * clamp(53 / separation, .23, 1.55));
      smooth(spray.freq, 1750 + approach * 660 + 320 * Math.sin(now * 1.75 + z));
      smooth(spray.level, .066 + .014 * Math.sin(now * 2.2 + x) + .01 * Math.cos(now * 4.3 + z));
      smooth(current.freq, 1220 + Math.sin(3 * now + x) * 250 + 120 * Math.sin(6.8 * now + z), .08);
    }
    if (now >= nextDrop && falls.length) {
      const output = falls[Math.floor(Math.random() * falls.length)].volume;
      const hz = rand(670, 2050);
      chirp(output, now + .02, rand(.065, .13), [hz, hz * 1.09, hz * 1.24], rand(.026, .089));
      nextDrop = now + rand(.089, .29);
    }
    smooth(songBus.gain, Math.sqrt(approach) * (1 - night) ** 2);
    if (now >= nextCall && night < .36) call(now);
  }

  async function sync() {
    clearTimeout(suspendTimer);
    if (!context) return;
    const audible = enabled && !document.hidden;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(audible ? .56 : 0, context.currentTime, audible ? .42 : .055);
    if (audible) {
      last = -1;
      nextCall = context.currentTime + rand(1.1, 2.5);
      await context.resume();
    } else {
      suspendTimer = setTimeout(() => {
        if (!enabled || document.hidden) context.suspend().catch(() => {});
      }, 360);
    }
  }
  function reflectState() {
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? '关闭环境音' : '开启环境音');
    announcement.textContent = enabled ? '已开启环境音。' : '已关闭环境音。';
  }
  async function toggle() {
    if (!Context) return;
    try {
      if (!context) build();
      enabled = !enabled;
      reflectState();
      await sync();
    } catch {
      enabled = false;
      reflectState();
      announcement.textContent = '当前浏览器无法播放环境音。';
    }
  }
  if (!Context) button.hidden = true;
  button.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', () => sync().catch(() => {}));
  return { update, toggle };
}
