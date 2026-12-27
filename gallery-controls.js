// The parent owns the corner switch. Standalone and ordinary iframe views
// never change. Each work declares only its UI layers, never the canvas.
(() => {
  if (window === parent || new URLSearchParams(location.search).get('embed') !== 'rainverse') return;
  const { ui, readyClass, loaderId = 'loading', readyOn } = document.currentScript.dataset;
  if (!ui) return;
  const style = document.createElement('style');
  style.textContent = `
    html[data-rainverse][data-boot]::before,
    html[data-rainverse][data-boot]::after { display:none !important; }
    html[data-rainverse="preview"] :is(${ui}),
    html[data-rainverse="preview"] :is(${ui}) * {
      visibility: hidden !important;
      pointer-events: none !important;
    }
  `;
  document.head.append(style);
  const root = document.documentElement;
  root.dataset.rainverse = 'preview';
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'rainverse:controls') return;
    if (typeof event.data.visible !== 'boolean') return;
    root.dataset.rainverse = event.data.visible ? 'interactive' : 'preview';
  });
  const ready = () => parent.postMessage('rainverse:ready', '*');
  // Let the parent keep its loader until a real frame is available.
  parent.postMessage('rainverse:loading', '*');
  function followLoader() {
    if (!readyClass) {
      if (root.dataset.boot !== 'loading') return ready();
      root.addEventListener('studio-ready', ready, { once: true });
      return;
    }
    const loader = document.getElementById(loaderId);
    if (!loader) return ready();
    loader.style.setProperty('transition', 'none', 'important');
    const target = readyOn === 'body' ? document.body : loader;
    if (target.classList.contains(readyClass)) return ready();
    const observer = new MutationObserver(() => {
      if (!target.classList.contains(readyClass)) return;
      observer.disconnect();
      ready();
    });
    observer.observe(target, { attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', followLoader, { once: true });
  } else followLoader();
})();
