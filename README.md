# LiueCreater.github.io

按分类展示公开仓库与项目简介，收录在线小游戏与桌游工具、AnTools Harness 发行版与插件中心、giscus 论坛与留言板，并从 PersonalFiction 仓库的 BooksList 月度 JSON 同步小说书架的纯静态站点。无框架、无构建步骤，直接部署在 GitHub Pages。

## 目录结构

```text
.
├── index.html              # 首页：Hero、分类、精选仓库、小说书架、小游戏与工具、WebBoard
├── repositories.html       # 全部仓库：搜索 / 分类筛选 / 排序
├── repo.html               # 仓库详情：?name=仓库名
├── books.html              # 小说书架：读取本站 bookslist/，按月分组、搜索筛选
├── minigames.html          # 小游戏与工具：搜索 / 分组筛选
├── antools.html            # AnTools Harness：最新三个发行版 + AnTools-Plugins 插件搜索与详情
├── forum.html              # 论坛：Forum 分类帖子列表、搜索与排序，发帖直达 GitHub
├── forum-thread.html       # 论坛帖子详情：?number=讨论编号，Markdown 正文 + giscus 点赞与回复
├── webboard.html           # 留言板：giscus 完整留言列表与 GitHub 登录留言
├── 404.html                # 404 页面
├── .nojekyll               # 跳过 Jekyll 处理，原样发布静态文件
├── .github/
│   ├── workflows/
│   │   ├── sync-bookslist.yml  # 定时 / 手动从 PersonalFiction 同步 bookslist/
│   │   ├── sync-webboard.yml   # 同步 giscus 配置与最近留言到 assets/data/
│   │   ├── sync-forum.yml      # 定时同步 Discussions 的 Forum 分类到 assets/data/forum*
│   │   ├── sync-plugins.yml    # 同步 AnTools-Plugins 插件索引与 AnTools-Harness 最新发行版到 plugins/
│   │   └── sync-readmes.yml    # 定时 / 手动同步各仓库 README 到 assets/data/readmes.json
│   └── scripts/
│       ├── sync_webboard.py    # 调用 giscus API 生成 webboard.json / giscus.json
│       ├── sync_forum.py       # 用 GitHub GraphQL 同步 Forum 帖子与正文 JSON
│       ├── sync_plugins.py     # 拉取插件 index.json / plugin.json 与发行版数据写入 plugins/
│       └── sync_meta.py        # 根据 plugins/ 与 bookslist/ 自动生成 site-auto.js
├── bookslist/              # 由 workflow 从 PersonalFiction/BooksList 同步的月度索引
│   ├── List202612.json     # 月度图书列表（List<yyyyMM>.json）
│   └── bookdirs.json       # 书籍目录配置
├── plugins/                # 由 workflow 同步的插件索引与 Harness 发行版
│   ├── index.json          # 插件列表：只有 name / author / package，顺序即最近更新
│   ├── releases.json       # AnTools-Harness 最新三个发行版（APK / 源码 / 说明摘要）
│   └── <包名>/plugin.json  # 单个插件的完整元信息与版本列表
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
│   │   ├── books.css       # 小说书架卡片、月份分组与格式配色
│   │   ├── antools.css     # AnTools Harness 发行版卡片、插件卡片与详情弹窗
│   │   ├── detail-modal.css # 小游戏与小说书架共用的详情弹窗样式
│   │   ├── readme.css      # 仓库详情页 README 的 Markdown 排版样式
│   │   └── comments.css    # 留言板预览、评论区与 giscus 容器样式
│   ├── data/
│   │   ├── giscus.json     # giscus 仓库 ID、分类 ID 与安装状态（workflow 自动生成）
│   │   ├── readmes.json    # 各仓库 README 内容、图片映射与来源信息（workflow 自动生成）
│   │   ├── readme-assets/  # README 引用的图片本地副本（workflow 自动生成）
│   │   └── webboard.json   # 最近留言与总数（workflow 自动生成）
│   ├── js/
│   │   ├── data.js         # 站点配置：分类、仓库、小游戏与书架配置（支持 {{auto.key}} 占位符）
│   │   ├── site-auto.js    # 自动生成：插件 / 发行版 / 书架的数量、更新日期与名称
│   │   ├── theme.js        # 深色 / 浅色主题切换与持久化
│   │   ├── main.js         # 公共逻辑：渲染、筛选、搜索、入场动画、页面过渡
│   │   ├── repo.js         # 仓库详情页渲染与 README 读取 / Markdown 渲染
│   │   ├── vendor/
│   │   │   ├── marked.min.js   # 本地托管的 Markdown 解析器（marked 12.0.2，MIT）
│   │   │   └── purify.min.js   # 本地托管的 HTML 清洗库（DOMPurify 3.1.6）
│   │   ├── detail-modal.js # 通用详情弹窗：滚动锁定、Esc 关闭、评论挂载与恢复
│   │   ├── minigames.js    # 小游戏首页展示、列表筛选搜索、版本详情弹窗
│   │   ├── books.js        # 读取本站 bookslist/ 月度 JSON，渲染书架、图书详情弹窗与文件 / 下载链接
│   │   ├── antools.js      # 读取本站 plugins/，渲染发行版、插件搜索、详情与版本下载
│   │   ├── comments.js     # 加载 giscus 评论（WebBoard 与各内容页）
│   │   ├── webboard.js     # 首页 WebBoard 最近留言预览
│   │   ├── forum.js        # 读取 forum-index.json，渲染论坛列表、搜索、排序与统计
│   │   └── forum-thread.js # 读取单帖 JSON，渲染 Markdown 并挂载 giscus 点赞与回复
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

仓库详情页会自动展示仓库根目录的 README（默认 `README.md`，找不到时依次尝试 `readme.md` / `README` / `README.markdown` / `readme.markdown`），用 `marked` 解析并通过 `DOMPurify` 清洗后展示，同时把 README 里的相对链接解析到 GitHub 对应地址。`.github/workflows/sync-readmes.yml` 每 30 分钟及手动触发时运行 `.github/scripts/sync_readmes.py`：把 `data.js` 中所有仓库的 README 内容同步到本站 `assets/data/readmes.json`，并把 README 引用的图片（Markdown `![]()`、引用式图片、HTML `<img>` / `<source srcset>`，最多每个仓库 60 张、单张 8MB）下载到 `assets/data/readme-assets/<仓库名>/…`，在 `readmes.json` 的 `images` 字段里记录「原引用 → 站内路径」映射。页面优先读取同源 JSON 与本地图片，避免浏览器直接访问 raw.githubusercontent.com 时的 CORS / DNS 问题；读取 `readmes.json` 与 `marked` / `DOMPurify` 组件失败时会自动重试，不再把不可用的 raw 直连作为主要显示路径；JSON 中确实没有对应仓库时才回退 raw。可在仓库对象中通过 `branch`（默认 `main`）和 `readme`（字符串或文件名数组）覆盖默认行为；若仓库需要额外认证或不希望加载 README，可设置 `readme: false`。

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
  detail: "详情弹窗里的详细介绍（可选，缺省使用 summary）",
  version: "2.0",                                  // 可选：最新版本号
  tags: ["标签一", "标签二"],
  versions: [                                      // 可选：按新到旧排列；缺省视为只有 href 一个当前版本
    { version: "2.0", title: "版本标题", href: "minigames/gametools/my-game2.0.html", note: "最新版" },
    { version: "1.0", title: "旧版标题", href: "minigames/gametools/my-game1.0.html", note: "旧版" },
  ],
}
```

卡片交互：点击卡片标题或右上角箭头，打开详情弹窗，展示详细介绍、全部可用版本和各版本入口，并在弹窗内挂载该小游戏的独立评论区；点击右下角「开始」直接进入 `versions[0].href`（未配置 `versions` 时为 `href`）。首页预览与 `minigames.html` 共用同一套卡片和弹窗逻辑。

首页「小游戏与桌游工具」区块、`minigames.html` 的筛选 / 搜索与数量统计都会自动更新，不需要改 HTML。

### 新增小游戏分组

在 `minigames.groups` 中追加 `{ id, name, en, description }`，并在 `assets/css/minigames.css` 顶部为 `.mg-card[data-group="你的分组"]` 添加 `--mg-color` 与 `--mg-bg`（深色主题同理）。

## 小说书架

小说书架不把书目写死在站点里，而是由浏览器读取本站 `bookslist/` 下的月度 JSON（`List<yyyyMM>.json`）：

- 首页展示最新有书的月份预览与图书总数；`books.html` 按月份分组展示全部图书，支持搜索和按月份筛选。
- 每张图书卡片提供「文件链接」（GitHub 文件页面）与「下载链接」（JSON 里的 `rawlink` 原文件直链）。
- 点击书名打开图书详情弹窗，展示书名、格式、大小、所在月份、路径、上传时间与最后修改时间（北京时间），并提供文件 / 下载链接与该书的独立评论区。
- 书籍新增、修改、移动或删除由 PersonalFiction 的 GitHub Actions 自动更新其 `BooksList/` 月度 JSON；本站的 `.github/workflows/sync-bookslist.yml` 每 5 分钟以及被手动 / `repository_dispatch` 触发时，从 PersonalFiction 拉取 `BooksList/List*.json` 与 `bookdirs.json` 到 `bookslist/`，校验 JSON 后提交并推送到本站 `main`，GitHub Pages 自动更新。
- 也可以在 Actions 页面手动运行 `Sync BooksList` 工作流立即同步；本站 `bookslist/` 有变动时也会自动触发校验同步。
- 如需在 PersonalFiction 的 BooksList 更新后立即同步，可在 PersonalFiction 仓库添加名为 `WEBSITE_SYNC_TOKEN` 的 Secret（对本站有写权限的 PAT）；其 `BooksList Sync` 工作流会在索引变化后通过 `repository_dispatch` 立即触发本站 `Sync BooksList`。未配置该 Secret 时，由本站每 5 分钟定时同步兜底。
- 仓库、分支、书籍目录、站点同步目录和起始月份在 `assets/js/data.js` 的 `books` 配置中修改；起始月份默认取 `site-auto.js` 中自动计算的最早月份（缺省 `2026-12`），逐月探测到当前北京时间月份。新增月份或下载图书无需改站点代码，同步工作流会自动发现并展示。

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

## 插件索引（AnTools-Plugins）

本站不直接读 AnTools-Plugins，而是由 `.github/workflows/sync-plugins.yml` 把它的索引同步进来，避免跨域与跨仓库写权限：

- 每 10 分钟（也可在 Actions 手动运行 `Sync Plugins & Releases`，或由 AnTools-Plugins 通过 `repository_dispatch` 触发）从 `LiueCreater/AnTools-Plugins` 的 `main` 拉取：
  - `index.json` → 写入本站 `plugins/index.json`；
  - 每个 `<包名>/plugin.json` → 写入本站 `plugins/<包名>/plugin.json`。
- 源仓库已删除的插件，本站同步时一并移除；
- 源仓库还没生成 `index.json` 时只告警，保留现有数据，不会把目录清空；
- 写库用本站自带的 `GITHUB_TOKEN`，不需要任何 PAT 或 Secret。

数据结构约定见 AnTools-Plugins 仓库的 `README.md` 与 `schema/plugin.schema.json`：`index.json` 只含 `name`、`author`、`package`，数组顺序就是「最近更新倒序」；版本、介绍、图标、权限、体积等去各插件的 `plugin.json` 取。

```json
// plugins/index.json
[
  {"name": "B站下载", "author": "Liue", "package": "com.antools.bilidownload.li"}
]
```

```json
// plugins/com.antools.bilidownload.li/plugin.json（节选）
{
  "schema": 1,
  "name": "B站下载",
  "package": "com.antools.bilidownload.li",
  "version": "1.0.2",
  "desc": "解析 B 站缓存视频，导出可播放的 MP4。",
  "zip": "com.antools.bilidownload.li-1.0.2.zip",
  "size": 183422,
  "sha256": "9f2c…",
  "permissions": ["file.full", "net[bilibili.com]"],
  "uploadtime": "2026-12-18T11:20:00+08:00",
  "updatetime": "2026-12-18T15:02:00+08:00",
  "versions": [
    {"version": "1.0.2", "zip": "com.antools.bilidownload.li-1.0.2.zip", "size": 183422, "sha256": "9f2c…", "updatetime": "2026-12-18T15:02:00+08:00"}
  ]
}
```

插件下载直链为 `https://raw.githubusercontent.com/LiueCreater/AnTools-Plugins/main/<包名>/<zip 文件名>`，用 `plugin.json` 里的 `sha256` 校验即可。

### AnTools Harness 展示页

`antools.html`（顶部导航「AnTools Harness」）包含两部分：

- **最新三个发行版**：读取本站 `plugins/releases.json`，展示版本号、versionCode、发布时间、摘要，以及 APK、源码与发行说明入口。该文件由 `sync_plugins.py` 在每次同步时读取 `AnTools-Harness` 的 `versions.json`、`versions.tsv` 与 `releases.atom` 生成，按 `order` 取最新三个版本。
- **插件中心**：读取本站 `plugins/index.json` 与各 `<包名>/plugin.json`，支持按名称 / 包名 / 作者 / 权限搜索、按类型筛选、按更新时间 / 名称 / 版本数量 / 体积排序；卡片提供下载最新版按钮，详情弹窗展示完整介绍、权限声明、基本信息、全部历史版本下载，以及该插件独立的 giscus 评论区。

首页统计与仓库列表也已收录 `AnTools-Harness`、`AnTools-Plugins`（Android 工具分类）与 `PersonalFiction`（学习资料分类）。

### 自动展示数据（site-auto.js）

`.github/scripts/sync_meta.py` 会读取本站已同步的 `plugins/` 与 `bookslist/`，生成 `assets/js/site-auto.js`（`window.SITE_AUTO`），`sync-plugins.yml` 与 `sync-bookslist.yml` 在同步后都会自动运行它并提交变化。`assets/js/data.js` 中相关仓库简介、亮点与 `updatedAt` 使用 `{{plugins.count}}`、`{{plugins.versions}}`、`{{plugins.names}}`、`{{releases.latest}}`、`{{books.total}}`、`{{books.directoryNames}}` 等占位符，由 `main.js` 在渲染前替换。

因此更新 AnTools Harness 发行版、新增 / 更新 / 删除插件、或者 PersonalFiction 增删图书与新增月份后，仓库卡片、详情页、首页统计与书架都会随同步工作流自动更新，不需要再手动改站点代码；只有新增一个全新仓库时，才需要在 `data.js` 的 `repos` 中登记一次。

## 留言板与评论（giscus）

留言板与各内容页评论使用 [giscus](https://giscus.app/)，后台是公开仓库 `LiueCreater/Discussions`。网站按「来源 + 页面」区分 Discussion：

- 留言板：`LiueCreater.github.io/messages`（首页 WebBoard 与 `webboard.html` 共用这一条 Discussion）
- 内容页评论：`LiueCreater.github.io/comments/<page-key>`，例如 `LiueCreater.github.io/comments/books`、`LiueCreater.github.io/comments/repo/AnTools-Harness`
- 插件独立评论：`LiueCreater.github.io/comments/antools/<包名>`，在 AnTools Harness 插件详情弹窗内展示；打开弹窗时会自动挂载该插件的独立评论区，关闭后释放，不影响页面评论区。
- 小游戏 / 工具独立评论：`LiueCreater.github.io/comments/minigames/<id>`，在游戏 / 工具详情弹窗内展示。
- 图书独立评论：`LiueCreater.github.io/comments/books/<location>`，在图书详情弹窗内展示；key 规范化时保留中文，过长时自动截断并追加短哈希避免不同书籍串评论。
- 以后接入其他站点时，按 `<source>/messages` 与 `<source>/comments/<page-key>` 继续扩展，具体约定见 Discussions 仓库的 `README.md` 与对应目录说明。

工作方式：

- `webboard.html` 与内容页通过 `assets/js/comments.js` 读取 `assets/data/giscus.json`，选择分类并加载 giscus；未登录访客可以浏览，登录 GitHub 后可以留言、回复、点赞。
- 首页 `index.html` 的 WebBoard 预览通过 `assets/js/webboard.js` 读取本站 `assets/data/webboard.json`；`.github/workflows/sync-webboard.yml` 每 5 分钟调用 giscus 公共 API 更新 `assets/data/webboard.json` 与 `assets/data/giscus.json`（也支持在 Actions 页面手动运行 `Sync WebBoard`）。
- 首次启用需要仓库 owner 手动完成：在 `LiueCreater/Discussions` 仓库 Settings → Features 中开启 Discussions；在 [giscus app](https://github.com/apps/giscus/installations/new) 安装到该仓库；如需区分来源，可新建 `WebBoard`、`Comments` 分类，否则会自动回退到 `General`。完成后运行一次 `Sync WebBoard` 工作流（或等待 5 分钟），站点会自动读取配置并启用评论区。
- 配置与来源前缀定义在 `assets/js/comments.js` 与 `assets/js/webboard.js` 顶部的 `FALLBACK` 配置对象中；新增评论位置只需在页面放置：

```html
<div class="comments-card" data-comments data-comment-key="your-page-key"></div>
```

并引入 `assets/css/comments.css` 与 `assets/js/comments.js`。

## 论坛（giscus + Forum 分类）

论坛基于同一个 `LiueCreater/Discussions` 仓库的独立 `Forum` 分类，与留言板、内容页评论完全分开：

- `forum.html` 读取本站 `assets/data/forum-index.json`，提供帖子列表、搜索、排序与统计。点击「发帖」会直接打开 `https://github.com/LiueCreater/Discussions/discussions/new?category=forum`（已预选 Forum 分类），网站不提供发帖编辑器。
- `forum-thread.html?number=<讨论编号>` 读取 `assets/data/forum/<编号>.json`，用本地 `marked` + `DOMPurify` 渲染正文；帖子下方通过 giscus 的 `data-mapping="number"` 按讨论编号挂载，展示该帖的 Reactions 点赞与评论 / 嵌套回复；主题切换会同步到 giscus。
- `.github/workflows/sync-forum.yml` 每 10 分钟（也支持手动 `workflow_dispatch`、`repository_dispatch` 的 `forum-updated`，以及脚本 / 工作流更新时）运行 `.github/scripts/sync_forum.py`，使用工作流自带的 `GITHUB_TOKEN` 通过 GitHub GraphQL 读取 Forum 分类，生成 `assets/data/forum-index.json` 与 `assets/data/forum/<编号>.json` 并自动提交；删除或移出 Forum 分类的帖子会从本站数据中清理。
- 帖子正文、标题、作者、发布时间、更新时间、回复数与 Reactions 均由同步脚本写入静态 JSON，页面不直接访问 GitHub API；若某次同步失败，会保留上一版数据，避免论坛列表被清空。
- 新站点如需复用论坛，可在新仓库 Discussions 中建立独立分类，并在 `data.js` 的 `forum` 配置与同步脚本中替换分类 ID 和来源。

## 扩展页面

- 新增独立页面时，复制任一 HTML 的 `<head>`、页头与页脚，设置 `<body data-page="你的页面名">`，并按需引入 `data.js` / `theme.js` / `main.js`。
- 公共工具挂在 `window.SiteUI` 上：`icons`、`escapeHtml`、`repoHref`、`categoryHref`、`observeReveal` 等，可直接复用；新增页面时同样要引入 `assets/js/site-auto.js`（放在 `data.js` 之后、`main.js` 之前）。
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
