# 机械神明 · 觉醒 Ⅵ

[![空中交锋](./cover.webp)](https://yxzrainy.github.io/RainGallery/awakening-vi/)

机甲踏地挣断腕链，在夜空中击飞黄色生物。沿用《断链与击飞》定稿的 1049 帧时间线。

[在雨宙中打开](https://rainxen.cn/code?work=awakening-vi) · [独立播放](https://yxzrainy.github.io/RainGallery/awakening-vi/) · [场景代码](./app.js) · [全部作品](../)

[![机械关节](./view-1.webp)](./view-1.webp)
[![面甲苏醒](./view-2.webp)](./view-2.webp)

17.48 秒。点击画面或按空格播放、暂停，按 `R` 重播。按 `M` 开关音效，按 `H` 显示进度条，按 `F` 切换全屏。按 `J` 跳到第 13.5 秒查看交锋段落。

[机甲生成器](./forge.wasm) 运行原工程的几何构造、镜头与动作计算。[黄色生物 V4](../cinema/yellow-v4.glb) 使用定稿的 [43 根骨骼矩阵及接触点](./motion.bin)。[WebGL 渲染代码](./app.js) 负责蒙皮、阴影、体积雾和景深。

本地运行时保留同级的 [cinema](../cinema/) 共享文件夹。在仓库根目录启动 HTTP 服务，用支持 WebGL 2 的浏览器打开 [入口](./index.html)。
