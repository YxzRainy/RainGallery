# RainGallery · 雨宙代码画廊

[在线画廊](https://yxzrainy.github.io/RainGallery/) · [在雨宙中打开](https://rainverse.pages.dev/code)

| 预览 | 作品 |
| :--- | :--- |
| [<img src="https://yxzrainy.github.io/RainGallery/world-tree/cover.webp" width="240" alt="极光下的世界树与浮岛上的村庄">](./world-tree/) | **[天空中的世界树](./world-tree/)**<br>World Tree in the Sky<br><br>[在线体验](https://yxzrainy.github.io/RainGallery/world-tree/) · [源码](./world-tree/source/) |

<details>
<summary>本地预览与添加作品</summary>

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开[本地画廊](http://127.0.0.1:8000/)。预览无需安装依赖。

1. 每件作品放在独立目录，包含演示入口 `index.html`、封面 `cover.webp` 和作品页 `README.md`。可参考[天空中的世界树](./world-tree/)。
2. 在上表添加一行。缩略图和标题都链接到作品目录，作品页用同一张封面展示大图，点击大图进入演示。
3. 在 [works.json](./works.json) 添加唯一的 `id`、中英文标题和说明、标签、封面、演示路径和源码链接。雨宙按清单顺序展示作品。

GitHub Pages 从 `main` 分支的根目录发布。更换在线画廊的首页作品时同步更新根目录的 `index.html`。

</details>
