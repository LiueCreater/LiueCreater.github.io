/* 论坛帖子详情：读取 assets/data/forum/<number>.json，渲染 Markdown，并用 giscus 按讨论编号挂载点赞与回复 */
(function () {
  'use strict';

  var DATA = (window.SITE_DATA && window.SITE_DATA.forum) || {};
  var FALLBACK = {
    threadBase: 'assets/data/forum/',
    giscusConfigUrl: 'assets/data/giscus.json',
    category: 'Forum',
    newThreadUrl: 'https://github.com/LiueCreater/Discussions/discussions/new?category=forum',
    discussionsUrl: 'https://github.com/LiueCreater/Discussions/discussions',
    repoUrl: 'https://github.com/LiueCreater/Discussions',
  };
  var CFG = Object.assign({}, FALLBACK, DATA);

  var GISCUS_FALLBACK = {
    owner: 'LiueCreater',
    repo: 'Discussions',
    repoId: 'R_kgDOWYOsWw',
    categoryName: 'Forum',
    categoryId: 'DIC_kwDOWYOsW84DOOKv',
  };

  var root = document.getElementById('threadRoot');
  if (!root) return;
  var crumb = document.getElementById('threadCrumb');

  var REACTION_LABELS = {
    THUMBS_UP: '赞',
    THUMBS_DOWN: '踩',
    LAUGH: '哈哈',
    HOORAY: '庆祝',
    CONFUSED: '疑惑',
    HEART: '喜欢',
    ROCKET: '火箭',
    EYES: '关注',
  };
  var REACTION_EMOJI = {
    THUMBS_UP: '👍',
    THUMBS_DOWN: '👎',
    LAUGH: '😄',
    HOORAY: '🎉',
    CONFUSED: '😕',
    HEART: '❤️',
    ROCKET: '🚀',
    EYES: '👀',
  };

  var ICONS = {
    reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-7a8 8 0 1 1 18-4z"/></svg>',
    like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v10H4V10zM7 10l4-7a2 2 0 0 1 3.6 1.8L14 9h4.2a2 2 0 0 1 2 2.4l-1.3 6.7A2 2 0 0 1 17 20H7"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseDate(value) {
    if (!value) return null;
    var date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value) {
    var date = parseDate(value);
    if (!date) return String(value || '').slice(0, 10) || '—';
    try {
      return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return date.toISOString().slice(0, 10);
    }
  }

  function formatDateTime(value) {
    var date = parseDate(value);
    if (!date) return formatDate(value);
    try {
      return date.toLocaleString('zh-CN', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
    } catch (e) {
      return formatDate(value);
    }
  }

  function toNumber(value) {
    var n = Number(value);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function threadNumber() {
    try {
      var raw = new URLSearchParams(window.location.search).get('number') || '';
      if (!/^\d+$/.test(raw)) return 0;
      var n = parseInt(raw, 10);
      return n > 0 ? n : 0;
    } catch (e) {
      return 0;
    }
  }

  function normalizeThread(raw) {
    var author = raw && raw.author && typeof raw.author === 'object' ? raw.author : {};
    var reactions = Array.isArray(raw && raw.reactions) ? raw.reactions : [];
    var reactionList = [];
    var reactionTotal = 0;
    for (var i = 0; i < reactions.length; i++) {
      var reaction = reactions[i];
      if (!reaction || !reaction.content) continue;
      var count = toNumber(reaction.count);
      if (!count) continue;
      reactionList.push({ content: String(reaction.content), count: count });
      reactionTotal += count;
    }
    if (!reactionTotal && raw && raw.reactionTotal) reactionTotal = toNumber(raw.reactionTotal);
    var createdAt = String((raw && raw.createdAt) || '');
    var updatedAt = String((raw && raw.updatedAt) || createdAt);
    return {
      number: toNumber(raw && raw.number),
      title: String((raw && raw.title) || '未命名帖子'),
      url: String((raw && raw.url) || CFG.discussionsUrl),
      author: {
        login: String(author.login || 'ghost'),
        avatarUrl: String(author.avatarUrl || ''),
        url: String(author.url || ''),
      },
      createdAt: createdAt,
      updatedAt: updatedAt,
      body: String((raw && raw.body) || ''),
      excerpt: String((raw && raw.excerpt) || ''),
      reactions: reactionList,
      reactionTotal: reactionTotal,
      commentCount: toNumber(raw && raw.commentCount),
      locked: !!(raw && raw.locked),
      category: raw && raw.category && typeof raw.category === 'object' ? raw.category : { name: CFG.category },
    };
  }

  function avatarHTML(author) {
    var login = author.login || 'ghost';
    if (author.avatarUrl) {
      return '<img class="forum-avatar" src="' + esc(author.avatarUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer">';
    }
    return '<span class="forum-avatar is-fallback" aria-hidden="true">' + esc(login.slice(0, 1).toUpperCase()) + '</span>';
  }

  function reactionChipsHTML(reactions, limit) {
    if (!Array.isArray(reactions) || !reactions.length) return '';
    var html = '';
    var shown = 0;
    for (var i = 0; i < reactions.length && shown < limit; i++) {
      var reaction = reactions[i];
      if (!reaction || !reaction.count) continue;
      var content = String(reaction.content);
      var emoji = REACTION_EMOJI[content] || '👍';
      var label = REACTION_LABELS[content] || content;
      html +=
        '<span class="forum-metric forum-reaction-chip" title="' + esc(label) + '">' +
          '<span aria-hidden="true">' + emoji + '</span>' +
          '<span>' + esc(label) + ' ' + esc(reaction.count) + '</span>' +
        '</span>';
      shown += 1;
    }
    return html;
  }

  function metricsHTML(thread) {
    var html = '<div class="forum-metrics">';
    html +=
      '<span class="forum-metric" title="回复数">' +
        ICONS.reply +
        '<span>' + esc(thread.commentCount) + ' 条回复</span>' +
      '</span>';
    html +=
      '<span class="forum-metric" title="点赞与表情总数">' +
        ICONS.like +
        '<span>' + esc(thread.reactionTotal) + ' 点赞</span>' +
      '</span>';
    html += reactionChipsHTML(thread.reactions, 5);
    if (thread.locked) {
      html += '<span class="forum-metric">' + ICONS.lock + '<span>已锁定</span></span>';
    }
    html += '</div>';
    return html;
  }

  function skeletonHTML() {
    return (
      '<div class="forum-skeleton" aria-hidden="true">' +
        '<div class="forum-skeleton-card">' +
          '<div class="forum-skeleton-line is-short"></div>' +
          '<div class="forum-skeleton-line is-title"></div>' +
          '<div class="forum-skeleton-line is-mid"></div>' +
          '<div class="forum-skeleton-line"></div>' +
        '</div>' +
        '<div class="forum-skeleton-card">' +
          '<div class="forum-skeleton-line is-mid"></div>' +
          '<div class="forum-skeleton-line"></div>' +
          '<div class="forum-skeleton-line"></div>' +
          '<div class="forum-skeleton-line is-short"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function stateHTML(title, text, actions, extraClass) {
    return (
      '<div class="forum-state forum-thread-state' + (extraClass ? ' ' + extraClass : '') + '">' +
        '<strong>' + esc(title) + '</strong>' +
        '<span>' + esc(text) + '</span>' +
        (actions ? '<div class="forum-state-actions">' + actions + '</div>' : '') +
      '</div>'
    );
  }

  function renderMissing(title, text) {
    if (crumb) crumb.textContent = '帖子不存在';
    document.title = '帖子不存在 · 论坛 · Liue';
    root.innerHTML = stateHTML(
      title,
      text,
      '<a class="btn btn-primary btn-sm" href="forum.html">返回论坛</a>' +
      '<a class="btn btn-ghost btn-sm" href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">GitHub 讨论区 ↗</a>',
      'is-error'
    );
  }

  function renderError() {
    if (crumb) crumb.textContent = '加载失败';
    document.title = '帖子加载失败 · 论坛 · Liue';
    root.innerHTML = stateHTML(
      '帖子暂时无法加载',
      '读取帖子内容失败，请稍后重试；也可以直接前往 GitHub 查看原讨论。',
      '<button class="btn btn-ghost btn-sm" id="threadRetry" type="button">重新加载</button>' +
      '<a class="btn btn-primary btn-sm" href="forum.html">返回论坛</a>' +
      '<a class="btn btn-ghost btn-sm" href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">GitHub 讨论区 ↗</a>',
      'is-error'
    );
  }

  function renderThread(thread) {
    if (crumb) crumb.textContent = '#' + thread.number + ' ' + thread.title;
    document.title = thread.title + ' · 论坛 · Liue';

    var updatedLabel = thread.updatedAt && thread.updatedAt !== thread.createdAt
      ? '更新于 ' + formatDate(thread.updatedAt)
      : '发起于 ' + formatDate(thread.createdAt);
    var replyLabel = thread.locked ? '在 GitHub 查看' : '在 GitHub 回复';

    root.innerHTML =
      '<article class="forum-thread">' +
        '<header class="forum-thread-hero">' +
          '<div class="forum-thread-hero-inner">' +
            '<div class="forum-thread-topline">' +
              '<div class="forum-thread-badges">' +
                '<span class="forum-badge">' + esc(thread.category.name || CFG.category) + ' · #' + esc(thread.number) + '</span>' +
                (thread.locked ? '<span class="forum-badge is-muted">' + ICONS.lock + '已锁定</span>' : '') +
              '</div>' +
              '<a class="forum-thread-link" href="' + esc(thread.url) + '" target="_blank" rel="noopener">在 GitHub 查看 ↗</a>' +
            '</div>' +
            '<h1 class="forum-thread-title">' + esc(thread.title) + '</h1>' +
            '<div class="forum-thread-submeta">' +
              '<div class="forum-card-author">' +
                avatarHTML(thread.author) +
                '<div class="forum-author-text">' +
                  '<span class="forum-login">' + esc(thread.author.login) + '</span>' +
                  '<span class="forum-date">' + esc(updatedLabel) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="forum-thread-dates">' +
                '<span>发起于 ' + esc(formatDate(thread.createdAt)) + '</span>' +
                '<span>最近活跃 ' + esc(formatDate(thread.updatedAt)) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="forum-thread-metrics">' + metricsHTML(thread) + '</div>' +
          '</div>' +
        '</header>' +
        '<div class="forum-thread-layout">' +
          '<section class="forum-post-card" aria-label="帖子正文">' +
            '<p class="forum-post-kicker">帖子正文</p>' +
            '<div class="forum-post-body readme-body" id="threadBody"></div>' +
          '</section>' +
          '<aside class="forum-side-card" aria-label="本帖信息">' +
            '<h3>本帖信息</h3>' +
            '<div class="forum-side-list">' +
              '<div class="forum-side-item"><span class="forum-side-label">讨论编号</span><span class="forum-side-value">#' + esc(thread.number) + '</span></div>' +
              '<div class="forum-side-item"><span class="forum-side-label">分类</span><span class="forum-side-value">' + esc(thread.category.name || CFG.category) + '</span></div>' +
              '<div class="forum-side-item"><span class="forum-side-label">发布时间</span><span class="forum-side-value">' + esc(formatDateTime(thread.createdAt)) + '</span></div>' +
              '<div class="forum-side-item"><span class="forum-side-label">最近活跃</span><span class="forum-side-value">' + esc(formatDateTime(thread.updatedAt)) + '</span></div>' +
              '<div class="forum-side-item"><span class="forum-side-label">回复数</span><span class="forum-side-value">' + esc(thread.commentCount) + '</span></div>' +
              '<div class="forum-side-item"><span class="forum-side-label">点赞 / 表情</span><span class="forum-side-value">' + esc(thread.reactionTotal) + '</span></div>' +
            '</div>' +
            '<div class="forum-side-actions">' +
              '<a class="btn btn-primary" href="' + esc(thread.url) + '" target="_blank" rel="noopener">' + esc(replyLabel) + ' ↗</a>' +
              '<a class="btn btn-ghost" href="forum.html">返回论坛</a>' +
            '</div>' +
          '</aside>' +
        '</div>' +
        '<section class="comments-card forum-replies-card" aria-label="点赞与回复">' +
          '<div class="comments-head">' +
            '<div>' +
              '<p class="section-kicker">Reactions &amp; Replies</p>' +
              '<h2 class="section-title">点赞与回复</h2>' +
              '<p class="section-desc">登录 GitHub 账号后，可以直接在下方为帖子点赞、发表评论或嵌套回复；所有互动会实时保存到 GitHub Discussions 的这条帖子中。</p>' +
            '</div>' +
            '<a class="text-link" href="' + esc(thread.url) + '" target="_blank" rel="noopener">在 GitHub 打开 ↗</a>' +
          '</div>' +
          '<div class="comments-body" id="threadGiscus">' +
            '<div class="comments-status"><strong>正在加载 giscus 评论区…</strong><span>首次打开可能需要几秒钟。</span></div>' +
          '</div>' +
        '</section>' +
      '</article>';

    renderBody(thread.body);
    mountGiscus(thread.number);
  }

  function renderBody(markdown) {
    var box = document.getElementById('threadBody');
    if (!box) return;
    var source = String(markdown || '').trim();
    if (!source) {
      box.innerHTML = '<p class="forum-empty-body">作者没有填写正文，欢迎在下方点赞或回复。</p>';
      return;
    }
    if (window.marked && window.marked.parse && window.DOMPurify) {
      try {
        var rawHtml = window.marked.parse(source, { gfm: true, breaks: false });
        var safeHtml = window.DOMPurify.sanitize(rawHtml, {
          USE_PROFILES: { html: true },
          FORBID_TAGS: ['style', 'script', 'iframe', 'form', 'button'],
        });
        box.innerHTML = safeHtml;
        var links = box.querySelectorAll('a[href]');
        for (var i = 0; i < links.length; i++) {
          var href = String(links[i].getAttribute('href') || '');
          if (/^(https?:)?\/\//i.test(href) || /^mailto:/i.test(href)) {
            links[i].setAttribute('target', '_blank');
            links[i].setAttribute('rel', 'noopener noreferrer');
          }
        }
        var images = box.querySelectorAll('img');
        for (var j = 0; j < images.length; j++) {
          images[j].setAttribute('loading', 'lazy');
          images[j].setAttribute('referrerpolicy', 'no-referrer');
        }
        return;
      } catch (e) {}
    }
    box.innerHTML = '';
    var fallback = document.createElement('p');
    fallback.className = 'forum-empty-body';
    fallback.style.whiteSpace = 'pre-wrap';
    fallback.textContent = source;
    box.appendChild(fallback);
  }

  function themeName() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function pickCategory(config, preferredName) {
    var list = config && Array.isArray(config.categories) ? config.categories : [];
    var wanted = String(preferredName || CFG.category || 'Forum').toLowerCase();
    for (var i = 0; i < list.length; i++) {
      var cat = list[i];
      if (cat && cat.id && String(cat.name || '').toLowerCase() === wanted) {
        return { id: String(cat.id), name: String(cat.name) };
      }
    }
    return null;
  }

  function fetchGiscusConfig() {
    return fetch(CFG.giscusConfigUrl + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('giscus config ' + res.status);
        return res.json();
      })
      .catch(function () {
        return null;
      });
  }

  function syncGiscusTheme() {
    var frames = document.querySelectorAll('iframe.giscus-frame');
    for (var i = 0; i < frames.length; i++) {
      var iframe = frames[i];
      if (!iframe || !iframe.contentWindow) continue;
      try {
        iframe.contentWindow.postMessage(
          { giscus: { setConfig: { theme: themeName() } } },
          'https://giscus.app'
        );
      } catch (e) {}
    }
  }

  function mountGiscus(number) {
    var body = document.getElementById('threadGiscus');
    if (!body) return;
    fetchGiscusConfig().then(function (config) {
      if (!document.body.contains(body)) return;
      var category = pickCategory(config, CFG.category) || {
        id: GISCUS_FALLBACK.categoryId,
        name: GISCUS_FALLBACK.categoryName,
      };
      var repoId = (config && config.repositoryId) || GISCUS_FALLBACK.repoId;

      var giscus = document.createElement('div');
      giscus.className = 'giscus';
      body.innerHTML = '';
      body.appendChild(giscus);

      var script = document.createElement('script');
      script.src = 'https://giscus.app/client.js';
      script.async = true;
      script.crossOrigin = 'anonymous';
      var attrs = {
        'data-repo': GISCUS_FALLBACK.owner + '/' + GISCUS_FALLBACK.repo,
        'data-repo-id': repoId,
        'data-category': category.name,
        'data-category-id': category.id,
        'data-mapping': 'number',
        'data-term': String(number),
        'data-strict': '0',
        'data-reactions-enabled': '1',
        'data-emit-metadata': '0',
        'data-input-position': 'top',
        'data-theme': themeName(),
        'data-lang': 'zh-CN',
        'data-loading': 'lazy',
      };
      Object.keys(attrs).forEach(function (key) {
        script.setAttribute(key, attrs[key]);
      });
      script.onerror = function () {
        body.innerHTML =
          '<div class="comments-status">' +
            '<strong>评论区加载失败</strong>' +
            '<span>无法加载 giscus 组件，请检查网络连接后刷新页面。</span>' +
            '<span><a href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">直接前往 GitHub Discussions ↗</a></span>' +
          '</div>';
      };
      giscus.appendChild(script);
    });
  }

  function load(number) {
    root.innerHTML = skeletonHTML();
    fetch(CFG.threadBase + encodeURIComponent(String(number)) + '.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (res.status === 404) {
          var notFound = new Error('not-found');
          notFound.code = 404;
          throw notFound;
        }
        if (!res.ok) throw new Error('thread ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || typeof data !== 'object' || !data.number) throw new Error('帖子数据格式无效');
        var thread = normalizeThread(data);
        if (thread.number !== number) throw new Error('帖子编号不匹配');
        renderThread(thread);
      })
      .catch(function (err) {
        if (err && err.code === 404) {
          renderMissing(
            '帖子不存在或尚未同步',
            '这条帖子可能已被删除，或已移出 Forum 分类。等待下一次同步后它会从论坛列表移除。'
          );
        } else {
          renderError();
        }
      });
  }

  function init() {
    var number = threadNumber();
    if (!number) {
      renderMissing('帖子编号无效', '请从论坛列表选择一篇帖子进入；链接应形如 forum-thread.html?number=1。');
      return;
    }
    if (crumb) crumb.textContent = '#' + number;
    document.title = '帖子 #' + number + ' · 论坛 · Liue';

    root.addEventListener('click', function (event) {
      var target = event.target && event.target.closest ? event.target.closest('#threadRetry') : null;
      if (target) load(number);
    });

    if (window.MutationObserver) {
      var observer = new MutationObserver(function () {
        syncGiscusTheme();
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });
    }

    load(number);
  }

  init();
})();