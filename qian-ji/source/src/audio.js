import { CUES, DROP, CONTACT, FLASHES } from './cues.js';
import { renderFoley } from './foley.js';

const rate = 32000;

// A classic script works from a double-clicked index.html as well as over HTTP.
function loadSamples() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './samples.js';
    script.onload = () => {
      resolve(window.qianJiSamples);
      delete window.qianJiSamples;
      script.remove();
    };
    script.onerror = () => {
      script.remove();
      reject(Error('音效素材加载失败'));
    };
    document.head.append(script);
  });
}

async function mixChannels(args) {
  const code = 'self.onmessage = ({ data }) => { const channels = (' +
    renderFoley.toString() + ')(...data); self.postMessage(channels, channels.map(c => c.buffer)); }';
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  let worker;
  try {
    worker = new Worker(url);
    return await new Promise((resolve, reject) => {
      worker.onmessage = event => resolve(event.data);
      worker.onerror = worker.onmessageerror = reject;
      worker.postMessage(args);
    });
  } catch {
    // Some browsers disallow workers for local documents.
    return renderFoley(...args);
  } finally {
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}

export function createAudio(drops, button, playhead, notify) {
  const contacts = drops.map(({ point, time, weight }) => [time, point.x, point.z, weight])
    .sort((a, b) => a[0] - b[0]);
  const buffers = new Map();
  let context, samples, active, enabled = false, playing = false, short = false, revision = 0;

  async function prepare(cut) {
    samples ??= loadSamples();
    const args = [cut, rate, CUES, DROP, CONTACT, contacts, await samples, FLASHES];
    const channels = await mixChannels(args);
    const buffer = context.createBuffer(2, channels[0].length, rate);
    channels.forEach((channel, i) => buffer.copyToChannel(channel, i));
    return buffer;
  }

  function stop() {
    if (!active) return;
    const { source, gain } = active;
    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, 0.002);
    source.stop(now + 0.012);
    active = null;
  }

  // Sound may finish loading after a pause, a jump, or a change of cut.
  // Only the newest request may start a source, at the current visual time.
  async function sync() {
    const id = ++revision;
    stop();
    button.setAttribute('aria-pressed', String(enabled));
    if (!enabled) return;
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      await context.resume();
      if (id !== revision) return;
      if (!buffers.has(short)) buffers.set(short, prepare(short));
      const buffer = await buffers.get(short);
      if (id !== revision || !playing) return;

      const offset = playhead();
      if (offset >= buffer.duration) return;
      const source = context.createBufferSource();
      const fader = context.createGain();
      source.buffer = buffer;
      source.connect(fader).connect(context.destination);
      const now = context.currentTime;
      fader.gain.setValueAtTime(0, now);
      fader.gain.linearRampToValueAtTime(1, now + 0.006);
      source.onended = () => {
        source.disconnect();
        fader.disconnect();
        if (active?.source === source) active = null;
      };
      source.start(now, offset);
      active = { source, gain: fader.gain };
    } catch (error) {
      if (id !== revision) return;
      samples = null;
      buffers.delete(short);
      enabled = false;
      button.setAttribute('aria-pressed', 'false');
      notify('声音暂不可用，可再次开启');
      console.warn(error);
    }
  }

  button.onclick = () => {
    enabled = !enabled;
    sync();
  };
  return (run, cut) => {
    playing = run;
    short = cut;
    sync();
  };
}
