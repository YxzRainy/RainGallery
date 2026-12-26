# 天空中的世界树 · World Tree in the Sky

[← 全部作品](../) · [自由探索](https://yxzrainy.github.io/RainGallery/world-tree/) · [20 秒昼夜漫游](https://yxzrainy.github.io/RainGallery/world-tree/?preview=20) · [完整源码](./source/)

[![极光照亮树冠，树下的木屋亮起了灯，两道瀑布落入云海](https://yxzrainy.github.io/RainGallery/world-tree/cover.webp)](https://yxzrainy.github.io/RainGallery/world-tree/)

云海上漂着一座小岛。树下有人浇花，有人放风筝，一只小狗跟着提灯的旅人走过木屋。拖动画面环顾四周，用滚轮或双指缩放，双击居民看近景。点右上角的播放键看日落，点右下角的扬声器听风声、水声和鸟鸣。

Drag to orbit the island, scroll or pinch to zoom, and double-click a villager for a closer look. Press play to watch the sun set over the village. Turn on the speaker to hear the wind, waterfalls and birds.

## 本地运行与构建

场景由 Three.js 和 WebGL 2 实时绘制，环境音由 Web Audio 合成。下载[离线网页](./index.html) 后可以直接打开，文件内含完整场景和 Three.js 的 MIT 许可。

修改作品时，参考[开发说明](./source/README.md)。在 `source/` 运行 `npm ci` 和 `npm run build`，将生成的 `天空中的世界树.html` 复制为 `../index.html`。画廊首页和雨宙共用这个入口。
