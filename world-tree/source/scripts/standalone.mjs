import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const jsTag = /<script[^>]+src="([^"]+)"[^>]*><\/script>/;
const cssTag = /<link[^>]+href="([^"]+\.css)"[^>]*>/;
let html = await read('dist/index.html');
const [js, css, license] = await Promise.all([
  read('dist/' + html.match(jsTag)[1]),
  read('dist/' + html.match(cssTag)[1]),
  read('node_modules/three/LICENSE'),
]);

// Keep the shell and MIT notice readable. Decode the single, already bundled
// module in memory so the offline file never needs an HTTP server or network.
const gzip = gzipSync(js, {level: 9}).toString('base64');
const script = `<script type="module">
try {
  const encoded="${gzip}";
  let bytes;
  if (Uint8Array.fromBase64) {
    bytes=Uint8Array.fromBase64(encoded);
  } else {
    const raw=atob(encoded);
    bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const code=await new Response(stream).arrayBuffer();
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  try { await import(url); } finally { URL.revokeObjectURL(url); }
} catch(err) {
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('error-detail').textContent='请用支持 WebGL 2 和 gzip 解压的新版浏览器打开离线文件。';
  document.getElementById('error').hidden=false;
  console.error(err);
}
</script>`;
html = html.replace('<head>', () => `<head>\n<!-- Bundled Three.js license:\n${license}\n-->`)
  .replace(jsTag, () => script).replace(cssTag, () => `<style>${css}</style>`);
await writeFile(new URL('../天空中的世界树.html', import.meta.url), html);
console.log('Standalone offline page:', Buffer.byteLength(html), 'bytes');
