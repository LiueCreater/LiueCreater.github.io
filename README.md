# LiueCreater.github.io

按分类展示公开仓库与项目简介的纯静态站点，无框架、无构建步骤，直接部署在 GitHub Pages。

## 目录结构

```text
.
├── index.html              # 首页：Hero、分类、精选仓库
├── repositories.html       # 全部仓库：搜索 / 分类筛选 / 排序
├── repo.html               # 仓库详情：?name=仓库名
├── 404.html                # 404 页面
├── .nojekyll               # 跳过 Jekyll 处理，原样发布静态文件
├── assets/
│   ├── css/
│   │   ├── base.css        # 主题变量、基础排版、页头页脚、Hero
│   │   ├── components.css  # 分类卡片、仓库卡片、筛选工具栏
│   │   └── pages.css       # 详情页、404、动画与响应式
│   ├── js/
│   │   ├── data.js         # 唯一数据源：分类与仓库信息
│   │   ├── theme.js        # 深色 / 浅色主题切换与持久化
│   │   ├── main.js         # 公共逻辑：渲染、筛选、搜索、入场动画、页面过渡
│   │   └── repo.js         # 仓库详情页渲染
│   └── img/
│       └── favicon.svg
└── README.md
```

## 新增 / 修改仓库

只需要编辑 `assets/js/data.js` 的 `repos` 数组，追加一个对象：

```js
{
  id: "my-repo",
  name: "my-repo",              // 与 GitHub 仓库名一致，详情页通过它定位
  category: "dsh",              // 对应 categories 里的 id
  featured: true,               // 是否出现在首页「仓库精选」
  summary: "一句话简介",
  intro: ["详情页介绍段落 1", "详情页介绍段落 2"],
  highlights: ["功能要点 1", "功能要点 2"],
  tags: ["tag-a", "tag-b"],
  language: "JavaScript",
  languageColor: "#f1e05a",
  license: "MIT",
  updatedAt: "2026-12-17",      // YYYY-MM-DD，用于展示与排序
  stars: 0,
  forks: 0,
  repoUrl: "https://github.com/LiueCreater/my-repo",
  homepage: "",                 // 可选：在线演示地址
}
```

首页统计、分类数量、精选卡片、列表页搜索 / 筛选 / 排序、详情页都会自动更新，不需要改 HTML。

## 新增分类

1. 在 `assets/js/data.js` 的 `categories` 中追加：

```js
{
  id: "category-id",
  name: "分类名称",
  en: "Category Name",
  description: "分类简介",
}
```

2. 在 `assets/css/base.css` 顶部的「分类配色」区域，为 `[data-cat="category-id"]` 添加 `--cat-color` 与 `--cat-bg`（深色主题同理）。

## 扩展页面

- 新增独立页面时，复制任一 HTML 的 `<head>`、页头与页脚，设置 `<body data-page="你的页面名">`，并按需引入 `data.js` / `theme.js` / `main.js`。
- 公共工具挂在 `window.SiteUI` 上：`icons`、`escapeHtml`、`repoHref`、`categoryHref`、`observeReveal` 等，可直接复用。
- 需要新页面逻辑时，在 `assets/js/` 下新建脚本并在页面中引入即可。

## 主题与样式

- 颜色全部由 CSS 变量控制：`:root` 为浅色主题，`[data-theme="dark"]` 为深色主题，修改 `assets/css/base.css` 第 1 部分即可换肤。
- 主题偏好保存在 `localStorage` 的 `liue-theme` 键；首次访问跟随系统 `prefers-color-scheme`。
- 页面入场、滚动显现、卡片悬停与主题切换过渡均已适配 `prefers-reduced-motion`。

## 本地预览

直接双击打开 `index.html` 即可；或启动一个本地静态服务器：

```bash
python3 -m http.server 8080
# 访问 http://localhost:8080/
```

## 部署

推送到 `LiueCreater/LiueCreater.github.io` 的 `main` 分支，GitHub Pages 会自动更新。

## 设计参考

页面版式与交互动效参考了纯 HTML / CSS / JS 的极简作品集思路：

- Minimal Portfolio Template — <https://www.webportfolios.dev/portfolio-templates/html/minimal-portfolio-template>
- Hailee Portfolio Template — <https://template0.com/item/hailee>

本项目代码为独立实现，仅在风格与结构上做了参考。
