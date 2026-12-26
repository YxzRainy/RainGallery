# RainGallery · 雨宙代码画廊

[画廊首页](https://yxzrainy.github.io/RainGallery/) · [在雨宙中打开](https://rainverse.pages.dev/code?work=world-tree)

## 天空中的世界树 · World Tree in the Sky

[![极光下的世界树，树下的木屋亮起了灯](./world-tree/cover.webp)](https://yxzrainy.github.io/RainGallery/world-tree/)

[自由探索 / Explore](https://yxzrainy.github.io/RainGallery/world-tree/) · [20 秒昼夜漫游 / Day to night](https://yxzrainy.github.io/RainGallery/world-tree/?preview=20) · [完整源码 / Source](./world-tree/source/)

云海上漂着一座小岛。树下有人浇花，有人放风筝，一只小狗跟着提灯的旅人走过木屋。拖动旋转视角，滚轮或双指缩放，双击居民看近景。点右上角的播放键看日落，点右下角的扬声器听风声、水声和鸟鸣。

Drag to orbit the island, scroll or pinch to zoom, and double-click a villager for a closer look. Press play to watch the sun set over the village. Turn on the speaker to hear the wind, waterfalls and birds.

场景由 Three.js 和 WebGL 2 实时绘制，环境音由 Web Audio 合成。[离线网页](./world-tree/index.html) 内含完整场景和 Three.js 的 MIT 许可，可下载后直接打开。

## 本地预览与构建

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开[本地画廊](http://127.0.0.1:8000/)。预览无需安装依赖。

修改世界树时，参考[开发说明](./world-tree/source/README.md)。在 `world-tree/source/` 运行 `npm ci` 和 `npm run build`，将生成的 `天空中的世界树.html` 复制为 `../index.html`。画廊首页和雨宙共用这个入口。

## 添加作品

每件作品放在独立目录，使用相对路径引用资源。在 [works.json](./works.json) 添加唯一的 `id`、中英文标题和说明、标签、封面、演示路径和源码链接。雨宙按清单顺序展示作品。更换首页作品时同步更新根目录的 `index.html`。

GitHub Pages 从 `main` 分支的根目录发布。这里只存放可以公开的文件。
