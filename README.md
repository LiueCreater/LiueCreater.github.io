# LiueCreater.github.io

按分类展示公开仓库与项目简介，收录在线小游戏与桌游工具，并从 PersonalFiction 仓库的 BooksList 月度 JSON 同步小说书架的纯静态站点。无框架、无构建步骤，直接部署在 GitHub Pages。

## 目录结构

```text
.
├── index.html              # 首页：Hero、分类、精选仓库、小说书架、小游戏与工具
├── repositories.html       # 全部仓库：搜索 / 分类筛选 / 排序
├── repo.html               # 仓库详情：?name=仓库名
├── books.html              # 小说书架：读取本站 bookslist/，按月分组、搜索筛选
├── minigames.html          # 小游戏与工具：搜索 / 分组筛选
├── 404.html                # 404 页面
├── .nojekyll               # 跳过 Jekyll 处理，原样发布静态文件
├── .github/workflows/
│   └── sync-bookslist.yml  # 定时 / 手动从 PersonalFiction 同步 bookslist/
├── bookslist/              # 由 workflow 从 PersonalFiction/BooksList 同步的月度索引
│   ├── List202612.json     # 月度图书列表（List<yyyyMM>.json）
│   └── bookdirs.json       # 书籍目录配置
├── minigames/              # 小游戏与工具的独立 HTML 页面
│   ├── index.html          # 旧的演示入口页（独立页面，可保留或删除）
│   ├── games/              # 小游戏：象棋、国际象棋、五子棋、围棋、跳棋、2048
│   └── gametools/          # 桌游工具：狼人杀记录板、多面骰、计分板
├── assets/
│   ├── css/
│   │   ├── base.css        # 主题变量、基础排版、页头页脚、Hero
│   │   ├── components.css  # 分类卡片、仓库卡片、筛选工具栏
│   │   ├── pages.css       # 详情页、404、动画与响应式
│   │   ├── minigames.css   # 小游戏卡片、分组标题与配色
│   │   └── books.css       # 小说书架卡片、月份分组与格式配色
│   ├── js/
│   │   ├── data.js         # 站点配置：分类、仓库、小游戏与书架仓库配置
│   │   ├── theme.js        # 深色 / 浅色主题切换与持久化
│   │   ├── main.js         # 公共逻辑：渲染、筛选、搜索、入场动画、页面过渡
│   │   ├── repo.js         # 仓库详情页渲染
│   │   ├── minigames.js    # 小游戏首页展示与列表页筛选、搜索
│   │   └── books.js        # 读取本站 bookslist/ 月度 JSON，渲染书架与文件 / 下载链接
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

## 新增 / 修改小游戏

1. 把新的 HTML 文件放到 `minigames/games/` 或 `minigames/gametools/` 下。
2. 在 `assets/js/data.js` 的 `minigames.items` 中追加一个对象：

```js
{
  id: "my-game",
  name: "显示名称",
  en: "English Name",
  group: "games",                                  // 对应 minigames.groups 里的 id
  href: "minigames/games/my-game.html",            // 相对于站点根目录
  icon: "gamepad",                                 // 可选：chess / stones / checkers / grid / cards / dice / chart / gamepad
  summary: "一句话简介",
  tags: ["标签一", "标签二"],
}
```

首页「小游戏与桌游工具」区块、`minigames.html` 的筛选 / 搜索与数量统计都会自动更新，不需要改 HTML。

### 新增小游戏分组

在 `minigames.groups` 中追加 `{ id, name, en, description }`，并在 `assets/css/minigames.css` 顶部为 `.mg-card[data-group="你的分组"]` 添加 `--mg-color` 与 `--mg-bg`（深色主题同理）。

## 小说书架

小说书架不把书目写死在站点里，而是由浏览器读取本站 `bookslist/` 下的月度 JSON（`List<yyyyMM>.json`）：

- 首页展示最新有书的月份预览与图书总数；`books.html` 按月份分组展示全部图书，支持搜索和按月份筛选。
- 每张图书卡片提供「文件链接」（GitHub 文件页面）与「下载链接」（JSON 里的 `rawlink` 原文件直链）。
- 书籍新增、修改、移动或删除由 PersonalFiction 的 GitHub Actions 自动更新其 `BooksList/` 月度 JSON；本站的 `.github/workflows/sync-bookslist.yml` 每 5 分钟以及被手动 / `repository_dispatch` 触发时，从 PersonalFiction 拉取 `BooksList/List*.json` 与 `bookdirs.json` 到 `bookslist/`，校验 JSON 后提交并推送到本站 `main`，GitHub Pages 自动更新。
- 也可以在 Actions 页面手动运行 `Sync BooksList` 工作流立即同步；本站 `bookslist/` 有变动时也会自动触发校验同步。
- 如需在 PersonalFiction 的 BooksList 更新后立即同步，可在 PersonalFiction 仓库添加名为 `WEBSITE_SYNC_TOKEN` 的 Secret（对本站有写权限的 PAT）；其 `BooksList Sync` 工作流会在索引变化后通过 `repository_dispatch` 立即触发本站 `Sync BooksList`。未配置该 Secret 时，由本站每 5 分钟定时同步兜底。
- 仓库、分支、书籍目录、站点同步目录和起始月份在 `assets/js/data.js` 的 `books` 配置中修改；默认从 `2026-12` 开始逐月探测到当前北京时间月份。若以后需要展示更早的月份或改用其他仓库，修改这里的配置即可。

```js
books: {
  owner: "LiueCreater",
  repo: "PersonalFiction",
  branch: "main",
  booksDir: "BooksList",
  siteDir: "bookslist",
  startMonth: "2026-12",
}
```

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
