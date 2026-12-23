# RainGallery · 雨宙代码画廊

[画廊首页](https://yxzrainy.github.io/RainGallery/) · [雨宙](https://rainverse.pages.dev/code?work=seaside)

## 海风骑行 · Seaside Ride

[![一只鹈鹕沿着海岸骑车](./seaside-ride/cover.png)](https://yxzrainy.github.io/RainGallery/seaside-ride/)

[播放动画 / Play](https://yxzrainy.github.io/RainGallery/seaside-ride/) · [查看源码 / Source](./seaside-ride/)

车轮转动时，脚蹼跟着踏板走。腿部用两段式逆向运动学计算关节位置，长嘴和喉囊靠弹簧模拟产生轻微的滞后。海面、山丘和路边的草以不同速度向后移动。

The pelican’s feet follow the pedals using two-bone inverse kinematics. Springs give its bill and pouch a slight lag. The entire scene uses SVG and JavaScript.

## 本地预览

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 [本地画廊](http://127.0.0.1:8000/)。无需安装前端依赖。

## 添加作品

每件作品放在独立目录，使用相对路径引用资源。在 [works.json](./works.json) 添加唯一的 `id`、中英文标题和说明、标签、封面、演示路径和源码链接。雨宙用 `id` 定位作品，海风骑行沿用 `seaside`。如需在画廊首页展示新作，同步更新 [index.html](./index.html)。

GitHub Pages 从 `main` 分支的根目录发布。这里只存放可以公开的文件。
