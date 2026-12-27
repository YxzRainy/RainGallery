import * as THREE from 'three';
import { WEAPONS, WEAPON_ORDER } from './weapons/index.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function createUI({
  initialWeapon = WEAPONS.k9,
  onSelect,
  onDeselect,
  onToggleExplode,
  onReset,
  onReplay,
  onHover,
  onSwitchWeapon,
}) {
  const app = document.getElementById('app');
  const detail = document.getElementById('detail');
  const detailClose = document.getElementById('detailClose');
  const detailTitle = document.getElementById('detailTitle');
  const replayBtn = document.getElementById('replayBtn');
  const explodeBtn = document.getElementById('explodeBtn');
  const explodeLabel = document.getElementById('explodeLabel');
  const resetBtn = document.getElementById('resetBtn');
  const calloutWrap = document.getElementById('callouts');
  const calloutSvg = document.getElementById('calloutLines');
  const intro = document.getElementById('intro');
  const introTitle = intro?.querySelector('.intro-title');
  const introSub = intro?.querySelector('.intro-sub');
  const moduleList = document.getElementById('moduleList');
  const platformSwitch = document.getElementById('platformSwitch');
  const brandTitle = document.getElementById('brandTitle');
  const brandSubtitle = document.getElementById('brandSubtitle');
  const moduleCount = document.getElementById('moduleCount');
  const moduleCountStatus = document.getElementById('moduleCountStatus');
  const scene = document.getElementById('scene');

  let weapon = initialWeapon;
  let selectedId = null;
  let hoveredId = null;
  let explodedState = false;

  const moduleEls = new Map();
  let calloutEls = {};
  let calloutLines = {};
  const platformEls = new Map();

  /* ---------------------------------------------------------------------- */
  /*  dynamic module index and callouts                                      */
  /* ---------------------------------------------------------------------- */

  function bindModule(btn, id) {
    btn.addEventListener('click', () => onSelect(id));
    btn.addEventListener('pointerenter', () => onHover(id));
    btn.addEventListener('pointerleave', () => onHover(null));
  }

  function buildModules() {
    moduleList.replaceChildren();
    moduleEls.clear();
    for (const id of weapon.partOrder) {
      const def = weapon.parts[id];
      const btn = document.createElement('button');
      btn.className = 'module';
      btn.dataset.part = id;
      btn.title = def.name;
      btn.setAttribute('aria-label', `查看${def.name}`);
      btn.setAttribute('aria-pressed', 'false');
      const text = document.createElement('span');
      text.className='m-text';
      const name = document.createElement('b');
      name.textContent=def.name;
      text.append(name);
      btn.append(text);
      bindModule(btn, id);
      moduleList.appendChild(btn);
      moduleEls.set(id, btn);
    }
    const count = String(weapon.partOrder.length).padStart(2, '0');
    moduleCount.textContent = count;
    moduleCountStatus.textContent = `${count} MODULES`;
  }

  function buildCallouts() {
    calloutWrap.replaceChildren();
    calloutSvg.replaceChildren();
    calloutEls = {};
    calloutLines = {};

    for (const id of weapon.partOrder) {
      const def = weapon.parts[id];
      const btn = document.createElement('button');
      btn.className = 'callout';
      btn.dataset.part = id;
      btn.style.setProperty('--accent', def.accent);
      btn.style.setProperty('--accent-rgb', def.accentRGB);
      btn.setAttribute('aria-label', `查看${def.name}模块`);
      btn.innerHTML = `
        <span class="c-index">${def.num}</span>
        <span class="c-text"><b>${def.name}</b></span>
      `;
      bindModule(btn, id);
      calloutWrap.appendChild(btn);
      calloutEls[id] = btn;

      const g = document.createElementNS(SVG_NS, 'g');
      const poly = document.createElementNS(SVG_NS, 'polyline');
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', def.accent);
      poly.setAttribute('stroke-width', '0.7');
      poly.setAttribute('opacity', '0');
      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('r', '2');
      dot.setAttribute('fill', def.accent);
      dot.setAttribute('opacity', '0');
      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('r', '5');
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', def.accent);
      ring.setAttribute('stroke-width', '0.6');
      ring.setAttribute('opacity', '0');
      g.appendChild(poly);
      g.appendChild(ring);
      g.appendChild(dot);
      calloutSvg.appendChild(g);
      calloutLines[id] = { poly, dot, ring };
    }
  }

  function buildPlatforms() {
    platformSwitch.replaceChildren();
    platformEls.clear();
    for (const id of WEAPON_ORDER) {
      const w = WEAPONS[id];
      const btn = document.createElement('button');
      btn.className = 'platform';
      btn.dataset.weapon = id;
      btn.style.setProperty('--p-accent', w.accent);
      btn.setAttribute('aria-label', `切换至 ${w.brandLead} ${w.brandModel}`);
      btn.innerHTML = `
        <span class="p-code">${w.selectCode}</span>
        <span class="p-name">${w.selectName}</span>
      `;
      btn.addEventListener('click', () => {
        if (weapon.id !== id) onSwitchWeapon(id);
      });
      platformSwitch.appendChild(btn);
      platformEls.set(id, btn);
    }
  }

  function updatePlatformState() {
    for (const [id, btn] of platformEls) {
      const active = id === weapon.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
    }
  }

  function setWeapon(next) {
    weapon = typeof next === 'string' ? WEAPONS[next] : next;
    selectedId = null;
    hoveredId = null;
    app.classList.remove('part-open');
    detail.classList.remove('is-open');
    detail.setAttribute('aria-hidden', 'true');
    setAccent(null);

    document.title = weapon.title;
    scene.setAttribute('aria-label', weapon.ariaLabel);
    brandTitle.innerHTML = `${weapon.brandLead} <em>${weapon.brandModel}</em>`;
    brandSubtitle.textContent = weapon.subtitle;
    app.dataset.weapon = weapon.id;

    // Deep links such as ?weapon=awm enter the correct platform directly, so
    // the boot sequence must carry the same identity as the stage.
    if (introTitle) {
      introTitle.innerHTML = `${weapon.brandLead} <span>${weapon.brandModel}</span>`;
      introTitle.classList.toggle('is-long', `${weapon.brandLead} ${weapon.brandModel}`.length > 16);
    }
    if (introSub) introSub.textContent = weapon.subtitle;

    buildModules();
    buildCallouts();
    updatePlatformState();
  }

  /* ---------------------------------------------------------------------- */
  /*  callout positioning                                                    */
  /* ---------------------------------------------------------------------- */

  function updateCallouts(parts, camera, progress, introReady, selected, hovered) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const visible = introReady && progress > 0.58 && w > 1320 && !selected;
    const world = new THREE.Vector3();
    const ndc = new THREE.Vector3();

    for (const id of weapon.partOrder) {
      const el = calloutEls[id];
      const line = calloutLines[id];
      const part = parts[id];
      if (!el || !line || !part) continue;

      if (!visible) {
        el.classList.remove('is-visible');
        line.poly.setAttribute('opacity', '0');
        line.dot.setAttribute('opacity', '0');
        line.ring.setAttribute('opacity', '0');
        continue;
      }

      part.anchor.getWorldPosition(world);
      ndc.copy(world).project(camera);

      if (ndc.z > 1 || ndc.z < -1 || Math.abs(ndc.x) > 1.35 || Math.abs(ndc.y) > 1.35) {
        el.classList.remove('is-visible');
        line.poly.setAttribute('opacity', '0');
        line.dot.setAttribute('opacity', '0');
        line.ring.setAttribute('opacity', '0');
        continue;
      }

      const x = (ndc.x * 0.5 + 0.5) * w;
      const y = (-ndc.y * 0.5 + 0.5) * h;
      const off = weapon.callouts[id] || { dx: 24, dy: 72 };
      let lx = x + off.dx;
      let ly = y + off.dy;

      const alignLeft = off.dx < 0;
      const boxW = el.offsetWidth || 152;
      const rightLimit = w - 330;
      if (alignLeft) {
        lx = Math.max(80 + boxW, Math.min(rightLimit, lx));
      } else {
        lx = Math.max(120, Math.min(rightLimit - boxW, lx));
      }
      ly = Math.max(96, Math.min(h - 118, ly));

      const elbowX = x + (alignLeft ? -26 : 26);
      line.poly.setAttribute('points', `${x.toFixed(1)},${y.toFixed(1)} ${elbowX.toFixed(1)},${y.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}`);
      line.dot.setAttribute('cx', x.toFixed(1));
      line.dot.setAttribute('cy', y.toFixed(1));
      line.ring.setAttribute('cx', x.toFixed(1));
      line.ring.setAttribute('cy', y.toFixed(1));

      const active = selected === id;
      const dim = selected && !active;
      const hot = hovered === id;
      const baseOpacity = active ? 0.9 : dim ? 0.18 : 0.42;
      line.poly.setAttribute('opacity', (baseOpacity * (hot ? 1.25 : 1)).toFixed(2));
      line.dot.setAttribute('opacity', (active || hot ? 0.95 : 0.55).toFixed(2));
      line.ring.setAttribute('opacity', (active || hot ? 0.55 : 0.18).toFixed(2));
      line.ring.setAttribute('r', active ? '6' : '5');

      el.style.left = `${lx}px`;
      el.style.top = `${ly}px`;
      el.classList.toggle('align-left', alignLeft);
      el.classList.add('is-visible');
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dim', !!dim);
      el.classList.toggle('is-hot', hot);
    }
  }

  /* ---------------------------------------------------------------------- */
  /*  detail panel                                                           */
  /* ---------------------------------------------------------------------- */

  function setAccent(def) {
    const accent = def ? def.accent : weapon.accent;
    const rgb = def ? def.accentRGB : weapon.accentRGB;
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-rgb', rgb);
  }

  function populateDetail(id) {
    detailTitle.textContent=weapon.parts[id].name;
  }

  function showSelected(id) {
    selectedId = id;
    app.classList.toggle('part-open', !!id);
    setAccent(id ? weapon.parts[id] : null);

    for (const [pid, el] of moduleEls) {
      const active = pid === id;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    for (const [pid, el] of Object.entries(calloutEls)) {
      el.classList.toggle('is-active', pid === id);
      el.classList.toggle('is-dim', !!id && pid !== id);
    }

    if (!id) {
      detail.classList.remove('is-open');
      detail.setAttribute('aria-hidden', 'true');
      return;
    }

    populateDetail(id);
    const wasOpen = detail.classList.contains('is-open');
    detail.setAttribute('aria-hidden', 'false');
    if (!wasOpen) {
      requestAnimationFrame(() => detail.classList.add('is-open'));
    } else {
      detail.classList.add('is-open');
    }
  }

  function showHovered(id) {
    hoveredId = id;
    for (const [pid, el] of moduleEls) {
      el.classList.toggle('is-hover', pid === id);
    }
    for (const [pid, el] of Object.entries(calloutEls)) {
      el.classList.toggle('is-hot', pid === id);
    }
  }

  function setExploded(value) {
    explodedState = value;
    explodeLabel.textContent = value ? '重组' : '拆解';
    explodeBtn.setAttribute('aria-pressed', value ? 'true' : 'false');
  }

  function setIntroProgress(pct, label) {
    const bar = document.getElementById('introBar');
    const pctEl = document.getElementById('introPct');
    const logEl = document.getElementById('introLog');
    if (bar) bar.style.width = `${pct}%`;
    if (pctEl) pctEl.textContent = String(Math.round(pct)).padStart(3, '0');
    if (logEl && label) logEl.textContent = label;
  }

  function hideIntro() {
    if (!intro) return;
    intro.classList.add('is-gone');
    setTimeout(() => intro.remove(), 1200);
  }

  function setReady() {
    app.classList.add('ui-ready');
  }

  /* ---------------------------------------------------------------------- */
  /*  events                                                                 */
  /* ---------------------------------------------------------------------- */

  detailClose.addEventListener('click', () => onDeselect());
  replayBtn.addEventListener('click', () => onReplay());
  explodeBtn.addEventListener('click', () => onToggleExplode());
  resetBtn.addEventListener('click', () => onReset());

  buildPlatforms();
  setWeapon(weapon);

  return {
    showSelected,
    showHovered,
    setExploded,
    updateCallouts,
    setIntroProgress,
    hideIntro,
    setReady,
    setAccent,
    setWeapon,
    get weapon() { return weapon; },
    get selectedId() { return selectedId; },
    get hoveredId() { return hoveredId; },
    get exploded() { return explodedState; },
  };
}
