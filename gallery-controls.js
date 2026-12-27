// The parent owns the corner switch. Standalone and ordinary iframe views
// never change. Each work declares only its UI layers, never the canvas.
(() => {
  if (window === parent || new URLSearchParams(location.search).get('embed') !== 'rainverse') return;
  const ui = document.currentScript.dataset.ui;
  if (!ui) return;
  const style = document.createElement('style');
  style.textContent = `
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
  parent.postMessage('rainverse:ready', '*');
})();
