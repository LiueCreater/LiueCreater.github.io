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
    github: "https://github.com/LiueCreater",
    title: "Liue · 公开仓库",
    description: "按分类整理的公开仓库与项目索引。",
  },

  /* 分类顺序即页面展示顺序 */
  categories: [
    {
      id: "dsh",
      name: "DSH 插件",
      en: "DSH Plugins",
      description: "为 DeepSeek Harness 提供外观与适配能力的插件。",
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
      id: "AnTools-Harness",
      name: "AnTools-Harness",
      category: "android",
      featured: true,
      summary:
        "插件化安卓工具载体：本体提供插件运行环境、权限与外观框架，具体功能由 ZIP 插件提供。",
      intro: [
        "AnTools Harness 是一个安卓「工具载体」：本体只提供插件运行环境、权限与外观框架，具体功能由插件（ZIP）提供。包名 com.antools.harness.liue，minSdk 24 / target 34。",
        "仓库内包含应用教程、面向真人开发者与 AI 开发者的两份插件规范，以及版本发布清单。每个版本对应一个 tag 与 Release，附件包含 APK 与源码 ZIP。",
      ],
      highlights: [
        "插件以 ZIP 分发，支持 basic.txt、权限声明、整合包、自动化与分享接收。",
        "权限分九类，危险权限逐条申请；高风险权限会在安装与详情页提示。",
        "每个版本对应 tag 与 Release，应用内可根据 versionCode 检查更新。",
        "本体以 MIT 开源，第三方插件版权归各插件作者所有。",
        "提供真人开发者与 AI 开发者两份插件规范文档。",
      ],
      tags: ["android", "plugin", "apk", "sdk"],
      language: "Android",
      languageColor: "#3ddc84",
      license: "MIT",
      updatedAt: "2026-11-25",
      stars: 0,
      forks: 0,
      repoUrl: "https://github.com/LiueCreater/AnTools-Harness",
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
};
