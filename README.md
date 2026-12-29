# 方林 · 个人主页（原创双栏卷轴版）

一款极简、高辨识度的原创学术个人主页，采用零框架原生 HTML / CSS / JavaScript，结合「建筑画册双栏卷轴」排版与「静水焦散 · 锦鲤寻踪」实时互动光影。

## 设计特点

- **原创双栏卷轴排版**：顶部极简书眉栏 + 左侧固定个人名帖（拱窗圆角肖像、朱砂微印「方」、实时 ScrollSpy 目录与 2×2 外链矩阵）+ 右侧磨砂素纸内容流（研究自述、期刊徽章论文卡、竖向时间轴教育经历与双列荣誉铭牌）。
- **静水焦散 × 锦鲤食字**：全程序化 WebGL2 光学水波焦散石墙与 11 节柔体脊柱水墨丹青锦鲤；支持点击任意正文文字“撒字喂鱼”，也可在顶部书眉开启「食字」连续模式让锦鲤沿光标路径啃食文字（被吃掉的字会在原地留空不重排，14 秒自动渗墨复原或右下角一键复原）。
- **工程与无障碍打磨**：静态预渲染兜底、完整 `<header>/<aside>/<main>/<footer>` 地标、中英双语切换、论文 Abstract / BibTeX 一键复制、支持 `prefers-reduced-motion` 与 `@media print`。

## 目录结构

```text
fanglin-homepage/
├── index.html          # 语义化静态页面入口（默认中文，含 OG 社交分享元数据）
├── css/
│   └── style.css       # 双栏卷轴样式系统（青瓷石墙 × 深松墨 × 朱砂微印）
├── js/
│   ├── content.js      # 所有个人资料与中英双语内容（日常只需编辑此文件）
│   ├── app.js          # 双语切换、ScrollSpy 目录高亮、邮箱复制、BibTeX 折叠
│   ├── light.js        # 原创 WebGL2 静水光学焦散波纹引擎
│   └── koi.js          # 11 节柔体脊柱水墨锦鲤光标寻踪与水面涟漪联动引擎
└── assets/
    ├── avatar.svg      # 青瓷水雾风占位头像（可替换为 avatar.jpg / avatar.webp）
    └── icon.svg        # 站点图标（Favicon）
```

## 快速替换为你的真实信息

1. **修改文字内容**：直接编辑 `js/content.js` 中的 `email`、`zh` 与 `en` 区块。
2. **更换个人照片**：将照片放入 `assets/avatar.jpg`（推荐竖幅或正方形 640×740 左右），并替换 `index.html` 中的 `assets/avatar.svg`。
3. **本地预览**：

```powershell
python -m http.server 8765
```

浏览器访问 `http://127.0.0.1:8765`。
