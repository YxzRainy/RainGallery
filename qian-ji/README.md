# 千机 · Qian Ji

[![千机伞落回湖面，远山间的云层散开](./cover.webp)](https://yxzrainy.github.io/RainGallery/qian-ji/)

千机伞在雷云间变换十二种形态。云开后，伞尖落回湖面。

[在线体验](https://yxzrainy.github.io/RainGallery/qian-ji/) · [在雨宙中打开](https://rainxen.cn/code?work=qian-ji) · [源码](./source/src/) · [全部作品](../)

作品默认静音播放 68 秒长版。点画面或按空格暂停、继续，定格后再点可重播。

- 点右上角喇叭或按 `M` 开关原声。首次开启时加载雨声、雷声和机械音效。
- 点右下角眼睛或按 `H` 展开进度条。切换长版与 28 秒速览时，画面留在同一个动作上。
- 按左右方向键逐个查看形态。进度条获得焦点后，方向键改为微调时间。按 `F` 切换全屏。

## 本地运行

用支持 WebGL 2 和浮点渲染的浏览器打开 [index.html](./index.html)。保留同目录的 `samples.js` 和仓库根目录的 `gallery-minimal.js`、`gallery-minimal.css`。

在仓库根目录运行 `npm install`，再运行 `npm run bundle -- qian-ji`，即可从 [source/src](./source/src/) 重新生成入口中的脚本。场景沿用 Three.js r170，镜头和片长映射分别由 [camera.js](./source/src/camera.js) 和 [cues.js](./source/src/cues.js) 控制。
