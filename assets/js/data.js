/*
 * 站点数据源
 * ------------------------------------------------------------
 * 新增仓库：在 repos 数组中追加一个对象即可。
 * 新增分类：在 categories 数组中追加一个对象，并在 assets/css/base.css 里
 *           为 [data-cat="你的分类"] 添加一组 --cat-color / --cat-bg。
 * 页面会自动根据这里的数据渲染，不需要改 HTML。
 */
window.SITE_DATA = {
  site: {
    name: "Liue",
    owner: "LiueCreater",
    repo: "LiueCreater.github.io",
    branch: "main",
    github: "https://github.com/LiueCreater",
    title: "Liue · 公开仓库",
    description: "按分类整理的公开仓库与项目索引。",
  },

  /* 小说书架：页面运行时从本站 bookslist/List<yyyyMM>.json 读取，数据由 GitHub Actions 从 PersonalFiction 同步 */
  books: {
    owner: "LiueCreater",
    repo: "PersonalFiction",
    branch: "main",
    booksDir: "BooksList",
    siteDir: "bookslist",
    startMonth: "2026-12",
  },

  /* AnTools Harness 展示页：运行时读取本站 plugins/ 下的同步数据 */
  antools: {
    pluginsIndex: "plugins/index.json",
    releasesFile: "plugins/releases.json",
    pluginRepo: "https://github.com/LiueCreater/AnTools-Plugins",
    harnessRepo: "https://github.com/LiueCreater/AnTools-Harness",
    pluginBranch: "main",
  },

  /* 论坛：帖子列表与详情读取本站同步的 JSON，点赞与回复由 giscus 加载 LiueCreater/Discussions 的 Forum 分类 */
  forum: {
    indexUrl: "assets/data/forum-index.json",
    threadBase: "assets/data/forum/",
    giscusConfigUrl: "assets/data/giscus.json",
    category: "Forum",
    newThreadUrl: "https://github.com/LiueCreater/Discussions/discussions/new?category=forum",
    discussionsUrl: "https://github.com/LiueCreater/Discussions/discussions",
    repoUrl: "https://github.com/LiueCreater/Discussions",
  },

  /* 分类顺序即页面展示顺序 */
  categories: [
    {
      id: "dsh",
      name: "DSH 插件",
      en: "DSH Plugins",
      description: "为 DeepSeek Harness 提供外观、适配与 UI 工坊能力的插件。",
    },
    {
      id: "android",
      name: "Android 工具",
      en: "Android",
      description: "插件化的安卓工具载体与应用。",
    },
    {
      id: "study",
      name: "学习资料",
      en: "Study Notes",
      description: "课程与学科资料的整理归档。",
    },
    {
      id: "site",
      name: "站点建设",
      en: "Web",
      description: "本站与前端静态页面的源码。",
    },
  ],

  /* 仓库列表：updatedAt 为 YYYY-MM-DD，用于展示与排序 */
  repos: [
    {
      id: "dsh-lifiwallpaper",
      name: "dsh-lifiwallpaper",
      category: "dsh",
      featured: true,
      summary:
        "为 DeepSeek Harness 提供整窗壁纸、卡片玻璃、图片取色与侧栏用量组件的外观插件。",
      intro: [
        "dsh-lifiwallpaper 是面向 DeepSeek Harness 的外观插件，用一张壁纸重塑整个界面：支持整窗图片或视频背景、拖动裁切与模糊，并为卡片、输入框和弹窗套上玻璃质感。",
        "插件同时提供图片取色主题与侧栏余额 / token 用量小组件。浅色与深色主题各自保存一套配置，并可通过带校验的样式包 ZIP 导入导出。",
      ],
      highlights: [
        "支持图片 / 视频壁纸，拖放上传、缩放裁切与 0–32px 模糊（高斯 / 线性）。",
        "四种卡片质感：无 / 半透明 / 磨砂 / 液态，支持强度与圆角调节。",
        "从壁纸自动提取主题色，浅色与深色主题分别保存调色板与配置。",
        "样式包 ZIP 导出 / 导入，带整体与逐文件 SHA-256 校验。",
        "侧栏余额与今日 token / 花费小组件，每轮对话结束自动刷新。",
      ],
      tags: ["dsh-plugin", "dsh-plugin-theme", "dsh-plugins"],
      language: "JavaScript",
      languageColor: "#f1e05a",
      license: "MIT",
      updatedAt: "2026-11-20",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/dsh-lifiwallpaper",
      homepage: "",
    },
    {
      id: "dsh-lifi-adapters",
      name: "dsh-lifi-adapters",
      category: "dsh",
      featured: true,
      summary:
        "把第三方 DSH 插件接入 Lifiwallpaper 玻璃体系的适配层，提供统一的玻璃表面契约。",
      intro: [
        "dsh-lifi-adapters 是 Lifiwallpaper 的独立适配插件，负责把第三方 DSH 插件的页面与卡片接入玻璃体系，并由本包提供对外的玻璃表面契约：.lifi-glass 类、--lifi-* 变量与 window.dshLifiGlass。",
        "它只包含客户端 CSS 与少量 JS，没有 Host 端口、网络请求或数据读写；通过版本绑定保证只有匹配的 Lifiwallpaper 版本才会生效。",
      ],
      highlights: [
        "提供 .lifi-glass 类、--lifi-* 变量与 window.dshLifiGlass 契约。",
        "纯客户端 CSS + 少量 JS，无 Host 端口、无网络请求、无数据读写。",
        "版本绑定：0.1.0 仅兼容 Lifiwallpaper 0.2.7，检测不到时不注入样式。",
        "已适配记忆 / 技能 / 待办 / Memory Evolve 等第三方页面。",
      ],
      tags: ["dsh-plugin", "dsh-plugin-ui", "dsh-plugins"],
      language: "JavaScript",
      languageColor: "#f1e05a",
      license: "MIT",
      updatedAt: "2026-11-21",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/dsh-lifi-adapters",
      homepage: "",
    },
    {
      id: "dsh-lifiui",
      name: "dsh-lifiui",
      category: "dsh",
      featured: true,
      summary:
        "面向 DeepSeek Harness 开发者的 LiFi UI 插件工坊：5 套主题、80 个控件级自定义与样式接口，附带 Agent Skill、宿主工具和脚手架导出。",
      intro: [
        "dsh-lifiui（LiFi UI）是为 DeepSeek Harness（dsh）制作插件的一套 UI 工坊，集主题范本、控件目录、方案库、样式接口、交互规范与脚手架于一体。一个包提供客户端设置页「插件工坊」、宿主工具与 Agent Skill 三种形态。",
        "在工坊中可以挑选主题、调整圆角、配色与控件细节并保存为启用方案；之后 DSH 里的模型生成插件，或其它声明了 data-lifi-skin 的插件，都会自动套用当前方案并在方案更新时热同步。",
      ],
      highlights: [
        "5 套整套主题：现代风 / 复古风 / 简洁风 / 玻璃拟态 / 终端极客，均含浅色与深色 token。",
        "80 个控件 / 7 组控件目录，覆盖插件默认、简单自定义、完全自定义与创意工坊四种模式。",
        "方案库支持多套命名方案、7 套内置精选，以及 .lifiskin.json 导入导出与热同步。",
        "提供 data-lifi-skin 样式接口、window.LifiUI 与 /dsh-lifiui/* HTTP 路由，其它插件可自动同步用户方案。",
        "内置 Agent Skill、lifiui_kit / lifiui_scaffold 宿主工具与可安装脚手架 ZIP 导出，当前版本 v0.4.0。",
      ],
      tags: ["dsh-plugin", "dsh-plugins", "ui-kit", "themes", "scaffold"],
      language: "JavaScript",
      languageColor: "#f1e05a",
      license: "MIT",
      updatedAt: "2026-12-25",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/dsh-lifiui",
      homepage: "",
    },
    {
      id: "AnTools-Harness",
      name: "AnTools-Harness",
      category: "android",
      featured: true,
      summary:
        "插件化安卓工具载体：本体提供插件运行环境、权限与外观框架，当前最新版本 {{releases.latest}}（versionCode {{releases.latestCode}}，{{releases.latestDate}}），具体功能由 ZIP 插件提供。",
      intro: [
        "AnTools Harness 是一个安卓「工具载体」：本体只提供插件运行环境、权限与外观框架，具体功能由插件（ZIP）提供。包名 com.antools.harness.liue，minSdk 24 / target 34。当前最新发行版为 {{releases.latest}}（versionCode {{releases.latestCode}}，发布于 {{releases.latestDate}}）。",
        "仓库内包含应用教程、面向真人开发者与 AI 开发者的两份插件规范，以及版本发布清单。每个版本对应一个 tag 与 Release，附件包含 APK 与源码 ZIP，站点 AnTools Harness 页面会自动同步展示最新 {{releases.count}} 个发行版。",
      ],
      highlights: [
        "最近发行版：{{releases.latest}}（versionCode {{releases.latestCode}}，{{releases.latestDate}}），APK、源码与说明自动同步到站点。",
        "插件以 ZIP 分发，支持 basic.txt、权限声明、整合包、自动化与分享接收。",
        "权限分九类，危险权限逐条申请；高风险权限会在安装与详情页提示。",
        "插件仓库当前收录 {{plugins.count}} 个插件、{{plugins.versions}} 个版本，随同步工作流自动更新。",
        "每个版本对应 tag 与 Release，应用内可根据 versionCode 检查更新；本体以 MIT 开源。",
      ],
      tags: ["android", "plugin", "apk", "sdk"],
      language: "Android",
      languageColor: "#3ddc84",
      license: "MIT",
      updatedAt: "{{releases.updatedAt}}",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/AnTools-Harness",
      homepage: "https://liuecreater.github.io/antools.html",
    },
    {
      id: "AnTools-Plugins",
      name: "AnTools-Plugins",
      category: "android",
      featured: true,
      summary:
        "AnTools Harness 的插件仓库：集中存放插件 ZIP、plugin.json 与 index.json，当前收录 {{plugins.count}} 个插件、{{plugins.versions}} 个版本。",
      intro: [
        "AnTools-Plugins 存放运行在 AnTools Harness 上的插件包。每个插件使用独立的包名目录并保留多个历史版本 ZIP，通过 GitHub Actions 自动校验 basic.txt 与压缩包结构，生成各自的 plugin.json 和根目录 index.json。",
        "当前收录 {{plugins.names}} 共 {{plugins.count}} 个插件、{{plugins.versions}} 个版本；站点 AnTools Harness 页面会读取自动同步后的 plugins/ 数据，提供搜索、类型筛选、版本列表、插件评论与下载入口。",
      ],
      highlights: [
        "当前插件：{{plugins.names}}（共 {{plugins.count}} 个，{{plugins.versions}} 个历史版本）。",
        "每个插件保留多个历史版本 ZIP，统一命名为 <包名>-<版本名>.zip。",
        "GitHub Actions 自动校验并生成 plugin.json / index.json，同步到本站 plugins/ 与仓库展示数据，无需手动补充。",
        "支持站内搜索、类型筛选、详情查看、每个插件独立评论与插件包下载。",
      ],
      tags: ["android", "antools", "plugins", "apk"],
      language: "JavaScript",
      languageColor: "#f1e05a",
      license: "未标注",
      updatedAt: "{{plugins.updatedAt}}",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/AnTools-Plugins",
      homepage: "https://liuecreater.github.io/antools.html",
    },
    {
      id: "Textbooks-Debugs-Li",
      name: "Textbooks-Debugs-Li",
      category: "android",
      featured: true,
      summary:
        "WoduChapterSpider（textbooks.debugs.li）的公开归档仓库：面向个人学习与章节抓取验证的 Android 工具，包含 Kotlin 源码、选择器配置与发布产物（当前 v0.3.1）。",
      intro: [
        "Textbooks-Debugs-Li 是安卓工具 WoduChapterSpider 的公开归档仓库，包名 textbooks.debugs.li，当前版本 v0.3.1（versionCode 4，minSdk 24 / target 34）。仓库包含 android/ 工程源码、presets/ 预设、skill/novel-selector-config/ 选择器配置 Skill 与版本说明。",
        "应用支持单章、指定范围与全量抓取，提供目录解析、章内分页合并、正文清洗、UTF-8 / GBK / GB2312 编码探测，以及严格串行的批量抓取（默认间隔 1500ms、下限 800ms）、暂停恢复、断网暂停与失败重试。",
      ],
      highlights: [
        "最新版本 v0.3.1：Kotlin Android 工程，提供 APK、源码 ZIP 与选择器配置 Skill 附件。",
        "8 字段选择器配置支持编辑、测试与导入导出，支持目录搜索与横竖屏双栏布局。",
        "Room 续抓记录、多章合并 TXT（UTF-8 BOM）导出与分享，支持暂停恢复与断网暂停。",
        "仅用于个人学习与技术验证；仓库内附首屏合规声明与 robots.txt 提示。",
      ],
      tags: ["android", "kotlin", "spider", "novel"],
      language: "Kotlin",
      languageColor: "#A97BFF",
      license: "未标注",
      updatedAt: "2026-12-30",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/Textbooks-Debugs-Li",
      homepage: "",
    },
    {
      id: "PersonalCourse",
      name: "PersonalCourse",
      category: "study",
      featured: true,
      summary:
        "个人课程学习资料归档，当前包含高中物理公式的微积分形式总结（Markdown / LaTeX / PDF）。",
      intro: [
        "PersonalCourse 是个人课程学习资料归档仓库，目前收录高中物理公式的微积分形式总结，包含 Markdown、LaTeX 与 PDF 三种形式。",
        "资料按学科目录组织，提供「数学规范形式」与「物理通用表达」两份 PDF，同时保留可继续编辑的 Markdown 与 LaTeX 源文件。",
      ],
      highlights: [
        "高中物理公式微积分形式总结，提供数学规范形式与物理通用表达两份 PDF。",
        "同步提供 Markdown 与 LaTeX 源文件，便于继续编辑与排版。",
        "按学科目录组织，后续可扩展更多课程资料。",
      ],
      tags: ["physics", "latex", "notes"],
      language: "TeX",
      languageColor: "#3D6117",
      license: "未标注",
      updatedAt: "2026-12-17",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/PersonalCourse",
      homepage: "",
    },
    {
      id: "PersonalFiction",
      name: "PersonalFiction",
      category: "study",
      featured: true,
      summary:
        "个人小说与文本资料归档，按收集来源分目录保存；当前收藏 {{books.total}} 本（{{books.directoryNames}}），并通过 BooksList 月度 JSON 同步到本站书架。",
      intro: [
        "PersonalFiction 用于归档个人收集的小说与文本资料，{{books.directoryNames}} 等目录用于区分收集来源，后续可继续新增书籍目录并登记到书籍目录 JSON。",
        "仓库内的 rule.txt 规范了文件格式、单文件 HTML 限制与元数据字段；GitHub Actions 会生成 BooksList 下的月度 JSON 索引，并自动同步到本站 bookslist/ 目录供小说书架页面读取。当前书架已收录 {{books.total}} 本，最近更新月份为 {{books.latestMonthLabel}}。",
      ],
      highlights: [
        "当前收藏 {{books.total}} 本，来源目录：{{books.directoryNames}}（共 {{books.directories}} 个目录）。",
        "支持 txt、pdf、epub、docx、mobi、md 与单文件 HTML 等格式；当前书架包含 {{books.formats}} 格式。",
        "书籍目录与来源解耦，使用独立 JSON 记录目录列表，方便扩展新来源。",
        "每月自动生成索引 JSON，记录上传时间、最新修改时间、大小与 raw 链接；本站书架按月展示并提供文件链接与下载链接。",
      ],
      tags: ["novel", "ebook", "archive", "json-index"],
      language: "Python",
      languageColor: "#3572A5",
      license: "未标注",
      updatedAt: "{{books.updatedAt}}",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/PersonalFiction",
      homepage: "https://liuecreater.github.io/books.html",
    },
    {
      id: "LiueCreater.github.io",
      name: "LiueCreater.github.io",
      category: "site",
      featured: false,
      summary:
        "本站源码与公开项目索引，使用纯静态 HTML / CSS / JavaScript 实现，可直接部署到 GitHub Pages。",
      intro: [
        "LiueCreater.github.io 是本站的源码仓库：一个不依赖框架与构建步骤的纯静态站点，用于分类展示公开仓库与项目简介。",
        "站点支持深色 / 浅色主题切换、滚动与页面过渡动画，全部仓库数据集中在 assets/js/data.js，方便后续扩展新页面或新增仓库。",
      ],
      highlights: [
        "按分类展示公开仓库、简介与功能要点。",
        "支持深色 / 浅色主题切换，偏好保存在浏览器本地。",
        "纯 HTML / CSS / JavaScript，无框架、无构建步骤。",
        "数据与视图分离，新增仓库只需修改 assets/js/data.js。",
      ],
      tags: ["github-pages", "static-site", "vanilla-js"],
      language: "HTML",
      languageColor: "#e34c26",
      license: "未标注",
      updatedAt: "2026-12-17",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/LiueCreater.github.io",
      homepage: "https://liuecreater.github.io/",
    },
  ],

  /*
   * 小游戏与桌游工具
   * ------------------------------------------------------------
   * 新增小游戏：把 HTML 放到 minigames/ 下，然后在 items 中追加：
   * { id, name, en, group, href, icon, summary, tags }
   * 新增分组：在 groups 中追加 { id, name, en, description }，
   *           并在 assets/css/minigames.css 里为 [data-group="你的分组"] 添加配色。
   */
  minigames: {
    groups: [
      {
        id: "games",
        name: "小游戏",
        en: "Mini Games",
        description: "打开浏览器就能玩的纯前端棋类与数字小游戏。",
      },
      {
        id: "tools",
        name: "桌游工具",
        en: "Tabletop Tools",
        description: "线下桌游、跑团与聚会时用得上的辅助工具。",
      },
    ],
    items: [
      {
        id: "chinesechess",
        name: "中国象棋",
        en: "Chinese Chess",
        group: "games",
        href: "minigames/games/chinesechess.html",
        icon: "chess",
        summary: "完整规则的中国象棋对弈，支持合法走法校验、将军与将死判定，并带对局计时。",
        tags: ["棋类", "双人"],
      },
      {
        id: "internationalchess",
        name: "国际象棋",
        en: "International Chess",
        group: "games",
        href: "minigames/games/internationalchess.html",
        icon: "chess",
        summary: "8×8 棋盘的国际象棋，支持王车易位、吃过路兵、兵升变等规则与将军判定。",
        tags: ["棋类", "双人"],
      },
      {
        id: "games_gomoku",
        name: "五子棋",
        en: "Gomoku",
        group: "games",
        href: "minigames/games/games_gomoku.html",
        icon: "stones",
        summary: "15×15 木质棋盘，支持悔棋、连子提示，以及可无限延伸的扩展棋盘模式。",
        tags: ["棋类", "双人"],
      },
      {
        id: "games_go",
        name: "围棋",
        en: "Go",
        group: "games",
        href: "minigames/games/games_go.html",
        icon: "stones",
        summary: "支持 9 路 / 19 路棋盘切换，含提子、禁着点与打劫规则的完整判定。",
        tags: ["棋类", "双人"],
      },
      {
        id: "checkers",
        name: "跳棋",
        en: "Chinese Checkers",
        group: "games",
        href: "minigames/games/checkers.html",
        icon: "checkers",
        summary: "六角棋盘跳棋，支持 2 / 3 / 4 / 6 人对局，可单步、连跳并自动计时。",
        tags: ["棋类", "多人"],
      },
      {
        id: "2048",
        name: "合成 2048",
        en: "2048",
        group: "games",
        href: "minigames/games/2048.html",
        icon: "grid",
        summary: "合并相同数字方块冲击 2048，支持方向键 / WASD 操作并保存最高分。",
        tags: ["数字", "单人"],
      },
      {
        id: "langrensha",
        name: "狼人杀记录板",
        en: "Werewolf Board",
        group: "tools",
        version: "2.0",
        href: "minigames/gametools/werewolf2.0.html",
        icon: "cards",
        summary: "狼人杀发牌机与法官记录板，覆盖夜间流程、警长竞选与多种角色技能结算。",
        detail: "狼人杀记录板提供法官记录与发牌辅助。当前推荐使用 2.0 法官板；同时保留 0.3.2 发牌机 & 法官记录板旧版本，可按需选择版本进入。",
        tags: ["桌游", "多人"],
        versions: [
          {
            version: "2.0",
            title: "狼人杀 · 法官板",
            href: "minigames/gametools/werewolf2.0.html",
            note: "最新版 · 法官板",
          },
          {
            version: "0.3.2",
            title: "狼人杀 · 发牌机 & 法官记录板",
            href: "minigames/gametools/werewolf0.3.2.html",
            note: "旧版 · 发牌机与法官记录板",
          },
        ],
      },
      {
        id: "dice",
        name: "多面骰",
        en: "Polyhedral Dice",
        group: "tools",
        href: "minigames/gametools/dice.html",
        icon: "dice",
        summary: "2–50 面骰子投掷动画，自动统计各点数出现次数与总投掷次数。",
        tags: ["骰子", "工具"],
      },
      {
        id: "pointrecord",
        name: "计分板",
        en: "Score Board",
        group: "tools",
        href: "minigames/gametools/pointrecodedemo1.html",
        icon: "chart",
        summary: "可自定义玩家与计分项，自动计算总分并以条形图对比，支持深浅配色。",
        tags: ["计分", "工具"],
      },
    ],
  },
};
