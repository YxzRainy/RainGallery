# RainGallery · 雨宙代码画廊

[在线画廊](https://yxzrainy.github.io/RainGallery/) · [在雨宙中打开](https://rainverse.pages.dev/code)

| 预览 | 作品 |
| :--- | :--- |
| [<img src="./world-tree/thumb.webp" width="240" alt="极光下的世界树与浮岛上的村庄">](./world-tree/) | **[天空中的世界树](./world-tree/)**<br>World Tree in the Sky<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/world-tree/) · [源码](./world-tree/source/) |
| [<img src="./gargantua/thumb.webp" width="240" alt="卡冈图雅 · 环形空间站">](./gargantua/) | **[卡冈图雅 · 环形空间站](./gargantua/)**<br>Gargantua · Orbital Station<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/gargantua/) · [源码](./gargantua/) |
| [<img src="./hadal-07/thumb.webp" width="240" alt="深层工业井">](./hadal-07/) | **[深层工业井](./hadal-07/)**<br>HADAL 07<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/hadal-07/) · [源码](./hadal-07/) |
| [<img src="./starwhale/thumb.webp" width="240" alt="星海游鲸">](./starwhale/) | **[星海游鲸](./starwhale/)**<br>A Whale Among Stars<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/starwhale/) · [源码](./starwhale/) |
| [<img src="./vanta-vx9/thumb.webp" width="240" alt="VANTA VX-9 · 无人机拆解">](./vanta-vx9/) | **[VANTA VX-9 · 无人机拆解](./vanta-vx9/)**<br>VANTA VX-9 · Drone<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/vanta-vx9/) · [源码](./vanta-vx9/) |
| [<img src="./kestrel-k9/thumb.webp" width="240" alt="KESTREL K–9 · 步枪拆解">](./kestrel-k9/) | **[KESTREL K–9 · 步枪拆解](./kestrel-k9/)**<br>KESTREL K–9 · Interactive Model<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/kestrel-k9/) · [源码](./kestrel-k9/) |
| [<img src="./aurelis/thumb.webp" width="240" alt="AURELIS · 镂空机械腕表">](./aurelis/) | **[AURELIS · 镂空机械腕表](./aurelis/)**<br>AURELIS · Calibre A–01<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/aurelis/) · [源码](./aurelis/) |
| [<img src="./halcyon/thumb.webp" width="240" alt="HALCYON · 热带海岛">](./halcyon/) | **[HALCYON · 热带海岛](./halcyon/)**<br>HALCYON · Tropical Island<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/halcyon/) · [源码](./halcyon/) |
| [<img src="./pelican-ride/thumb.webp" width="240" alt="海风骑行">](./pelican-ride/) | **[海风骑行](./pelican-ride/)**<br>Pelican Ride<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/pelican-ride/) · [演示代码](./pelican-ride/index.html) |
| [<img src="./meridian/thumb.webp" width="240" alt="逐光五千年">](./meridian/) | **[逐光五千年](./meridian/)**<br>Meridian<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/meridian/) · [演示代码](./meridian/index.html) |
| [<img src="./rainline/thumb.webp" width="240" alt="雨线 · SU7 Ultra">](./rainline/) | **[雨线 · SU7 Ultra](./rainline/)**<br>Rainline · SU7 Ultra<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/rainline/) · [演示代码](./rainline/index.html) |
| [<img src="./megacity/thumb.webp" width="240" alt="无限巨城">](./megacity/) | **[无限巨城](./megacity/)**<br>Infinite Brutalist Megacity<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/megacity/#preview) · [演示代码](./megacity/index.html) |
| [<img src="./eclipse/thumb.webp" width="240" alt="蚀日">](./eclipse/) | **[蚀日](./eclipse/)**<br>Eclipse<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/eclipse/) · [演示代码](./eclipse/index.html) |
| [<img src="./frost-chi/thumb.webp" width="240" alt="霜螭">](./frost-chi/) | **[霜螭](./frost-chi/)**<br>Frost Chi<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/frost-chi/) · [演示代码](./frost-chi/index.html) |

<details>
<summary>本地预览与添加作品</summary>

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开[本地画廊](http://127.0.0.1:8000/)。预览无需安装依赖。

1. 每件作品放在独立目录，包含演示入口 `index.html`、封面 `cover.webp`、列表缩略图 `thumb.webp` 和作品页 `README.md`。可参考[天空中的世界树](./world-tree/)。
2. 在上表添加一行。缩略图和标题都链接到作品目录，作品页展示完整封面，点击大图进入演示。
3. 在 [works.json](./works.json) 添加唯一的 `id`、中英文标题和说明、标签、封面、缩略图、演示路径和源码链接。雨宙按清单顺序展示作品。
4. 早期作品通过 [gallery-controls.js](./gallery-controls.js) 接入雨宙右下角的控件开关。参考 [深层工业井](./hadal-07/index.html) 的 `<head>`，把 `bridge.dataset.ui` 设为该作品的界面选择器，避开画布和加载失败提示。只在雨宙嵌入时默认隐藏界面，独立打开保持原样。
5. 新增的六件演示共用 [gallery-minimal.js](./gallery-minimal.js)。独立页用右下角按钮或 H 键切换控件，雨宙嵌入时沿用外层按钮。影片以原始音视频流分段，通过 HTTP 预览。
6. 在手机和电脑上分别展开、收起控件。确认右下角有足够的点击空间，画面不会重置，再测试独立入口。

GitHub Pages 从 `main` 分支的根目录发布。更换在线画廊的首页作品时同步更新根目录的 `index.html`。

</details>
