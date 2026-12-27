# 天空中的世界树 · World Tree in the Sky

[← 全部作品](../) · [自由探索](https://yxzrainy.github.io/RainGallery/world-tree/) · [20 秒昼夜漫游](https://yxzrainy.github.io/RainGallery/world-tree/?preview=20) · [完整源码](./source/)

[![极光照亮树冠，树下的木屋亮起了灯，两道瀑布落入云海](https://yxzrainy.github.io/RainGallery/world-tree/cover.webp)](https://yxzrainy.github.io/RainGallery/world-tree/)

云海上漂着一座小岛。树下有人浇花，有人放风筝，一只小狗跟着提灯的旅人走过木屋。拖动画面环顾四周，用滚轮或双指缩放，双击居民看近景。点右下角的眼睛展开工具栏，按播放键看日落。点右上角的扬声器听风声、水声和鸟鸣。

Drag to orbit the island, scroll or pinch to zoom, and double-click a villager for a closer look. Press play to watch the sun set over the village. Turn on the speaker to hear the wind, waterfalls and birds.

## 本地运行与构建

场景由 Three.js 和 WebGL 2 实时绘制，环境音由 Web Audio 合成。请保留仓库根目录的共用播放器文件，确保[作品入口](./index.html)能加载声音和工具栏开关。

修改场景后，在仓库根目录运行 `npm install` 和 `npm run bundle -- world-tree`。这一命令会更新入口中的场景代码并保留画廊控件。
