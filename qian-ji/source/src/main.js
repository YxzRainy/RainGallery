import { createScene } from './scene.js';
import { createAudio } from './audio.js';
import { marks, names } from './arsenal.js';
import { CONTACT, convertTime } from './cues.js';
import { ease } from './metal.js';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const status = $('#status');
const loading = $('#loading');
const controls = $('#controls');
const toggle = $('#toggle');
const sound = $('#sound');
const seek = $('#seek');
const elapsed = $('#elapsed');
const length = $('#length');
const form = $('#form');
const signature = $('#signature');
const timecode = time => [Math.floor(time / 60), Math.floor(time % 60)]
  .map(n => String(n).padStart(2, '0')).join(':');

let messageTimer;
function notify(message) {
  clearTimeout(messageTimer);
  status.textContent = message;
  messageTimer = setTimeout(() => { status.textContent = ''; }, 2400);
}

const formAt = t => marks.findIndex(m => t > m - 0.18 && t < m + 1.445);
function captions(t) {
  const i = formAt(t);
  if (i < 0) form.style.opacity = 0;
  else {
    if (form.textContent !== names[i]) form.textContent = names[i];
    const dt = t - marks[i];
    form.style.opacity = 0.83 * (ease(dt, -0.16, 0.143) - ease(dt, 1.007, 1.44));
  }
  signature.style.opacity = 0.976 * ease(t, CONTACT + 0.082, CONTACT + 0.563);
}

async function start() {
  const scene = createScene(canvas);
  // Warm the expensive weather, metal and particle passes before starting the clock.
  const stages = [6.082, 9.37, 0.26, 1.926, 6.11, 9.516, 14.357, 15.777, 16.42, 19.66, 39.96, 59.11, 59.88, 61.08, 64.46, 0];
  for (const [i, t] of stages.entries()) {
    await new Promise(requestAnimationFrame);
    scene.render(t, false, i < 2 && canvas.width > 1632 ? 0.836 : 1, true);
    loading.style.setProperty('--progress', (i + 1) / stages.length);
  }

  let playing = false, short = false, offset = 0, origin = 0, handle;
  let stamp = 0, slow = 0, frames = 0, total = 0, quality = 1;
  let drag = null, resumeOnReturn = false;
  const duration = () => short ? 28 : 68;
  const sceneTime = time => short ? convertTime(time, 1) : time;
  const cutTime = time => short ? convertTime(time, 0) : time;
  const playhead = () => playing ? Math.min(duration(), (performance.now() - origin) / 1000) : offset;
  const syncAudio = createAudio(scene.drops, sound, playhead, notify);

  function draw(time, seeking = false) {
    const t = sceneTime(time);
    scene.render(t, short, quality, seeking);
    captions(t);
    seek.valueAsNumber = time;
    seek.style.setProperty('--progress', 100 * time / duration() + '%');
    const shown = timecode(time);
    if (shown !== elapsed.textContent || seeking) {
      elapsed.textContent = shown;
      seek.setAttribute('aria-valuetext', shown + ' / ' + length.textContent);
    }
  }

  function tick(now) {
    const time = playhead();
    if (time >= duration()) {
      setPlayback(duration(), false);
      return;
    }
    // Keep the display size constant. Reduce only the internal render passes.
    if (stamp && time > 0.32 && quality > 0.65) {
      total += Math.min(now - stamp, 34);
      if (++frames === 21) {
        const mean = total / frames;
        slow = mean > 17.77 ? slow + 1 : Math.max(0, slow - 1);
        if (slow >= 2 || mean > 20.15) {
          quality = quality > 0.88 ? 0.836 : 0.643;
          slow = 0;
        }
        frames = total = 0;
      }
    }
    stamp = now;
    draw(time);
    handle = requestAnimationFrame(tick);
  }

  function setPlayback(time, run) {
    cancelAnimationFrame(handle);
    offset = Math.max(0, Math.min(time, duration()));
    playing = run && offset < duration() && !document.hidden;
    if (offset === 0) quality = 1;
    stamp = frames = total = slow = 0;
    draw(offset, true);
    origin = performance.now() - offset * 1000;
    syncAudio(playing, short);
    if (playing) handle = requestAnimationFrame(tick);
    const label = playing ? '暂停' : offset === duration() ? '重播' : '播放';
    toggle.setAttribute('aria-label', label);
    toggle.title = label + ' (空格)';
    toggle.dataset.playing = String(playing);
  }

  function togglePlay() {
    if (drag) return;
    setPlayback(!playing && offset >= duration() ? 0 : playhead(), !playing);
  }

  function changeCut(quick) {
    if (drag || short === quick) return;
    const t = sceneTime(playhead());
    short = quick;
    seek.max = duration();
    length.textContent = timecode(duration());
    $('#long').setAttribute('aria-pressed', String(!short));
    $('#short').setAttribute('aria-pressed', String(short));
    setPlayback(cutTime(t), playing);
  }

  $('#long').onclick = () => changeCut(false);
  $('#short').onclick = () => changeCut(true);
  toggle.onclick = canvas.onclick = togglePlay;
  controls.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.target.closest('button')) event.preventDefault();
  });

  seek.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, run: playing };
    setPlayback(playhead(), false);
  });
  seek.addEventListener('input', () => setPlayback(seek.valueAsNumber, playing));
  function release(event) {
    if (event.pointerId !== drag?.id) return;
    const run = drag.run && event.type === 'pointerup';
    drag = null;
    if (run) setPlayback(seek.valueAsNumber, true);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  seek.addEventListener('keydown', event => {
    const step = event.shiftKey ? 5 : 1;
    const time = seek.valueAsNumber;
    const jumps = { ArrowLeft: time - step, ArrowRight: time + step, ArrowUp: time + step,
      ArrowDown: time - step, Home: 0, End: duration() };
    if (!Object.hasOwn(jumps, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    setPlayback(jumps[event.key], playing);
  });

  document.addEventListener('keydown', event => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing || drag) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const t = sceneTime(playhead());
      const current = formAt(t);
      const right = event.key === 'ArrowRight';
      const next = current < 0 ? marks.filter(m => m < t).length - (right ? 0 : 1)
        : current + (right ? 1 : -1);
      const index = (next + marks.length) % marks.length;
      setPlayback(cutTime(marks[index] + 0.51), false);
    } else if (event.code === 'Space' || event.key === 'Enter') {
      if (event.target.closest('button')) return;
      event.preventDefault();
      togglePlay();
    } else if (event.code === 'KeyF') {
      const action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      action?.catch(() => notify('请使用浏览器菜单进入全屏'));
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeOnReturn = playing;
      drag = null;
      if (playing) setPlayback(playhead(), false);
    } else if (resumeOnReturn) {
      resumeOnReturn = false;
      setPlayback(offset, true);
    }
  });
  window.addEventListener('resize', () => {
    scene.resize();
    draw(playhead(), true);
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(handle);
    syncAudio(false, short);
    status.textContent = '图形上下文已中断，正在恢复';
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  loading.remove();
  controls.hidden = false;
  sound.disabled = false;
  delete document.documentElement.dataset.boot;
  resumeOnReturn = document.hidden;
  setPlayback(0, true);
}

start().catch(error => {
  console.error(error);
  loading.remove();
  status.textContent = '画面加载失败，请开启硬件加速并使用支持 WebGL 2 与浮点渲染的浏览器。';
}).finally(() => document.dispatchEvent(new Event('gallery:ready')));
