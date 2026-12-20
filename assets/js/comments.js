/* 评论区：基于 giscus + LiueCreater/Discussions，按 source term 区分来源 */
(function () {
  'use strict';

  var DATA = (window.SITE_DATA && window.SITE_DATA.giscus) || {};
  var FALLBACK = {
    owner: 'LiueCreater',
    repo: 'Discussions',
    repoId: 'R_kgDOWYOsWw',
    siteKey: 'LiueCreater.github.io',
    messagesTerm: 'LiueCreater.github.io/messages',
    commentsPrefix: 'LiueCreater.github.io/comments/',
    webboardCategory: 'WebBoard',
    commentsCategory: 'Comments',
    fallbackCategory: 'General',
    configUrl: 'assets/data/giscus.json',
    discussionsUrl: 'https://github.com/LiueCreater/Discussions/discussions',
    repoUrl: 'https://github.com/LiueCreater/Discussions',
  };
  var CFG = Object.assign({}, FALLBACK, DATA);

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function themeName() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function shortHash(value) {
    var h = 5381;
    for (var i = 0; i < value.length; i += 1) {
      h = ((h << 5) + h + value.charCodeAt(i)) >>> 0;
    }
    return h.toString(36);
  }

  function cleanKey(value) {
    var key = String(value || '')
      .trim()
      .replace(/^\/+|\/+$/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9._/\-\u3400-\u9fff]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-/]+|[-/]+$/g, '');
    if (!key) return 'page';
    if (key.length > 68) {
      key = key.slice(0, 54).replace(/[-/]+$/g, '') + '-' + shortHash(key);
    }
    return key;
  }

  function repoNameFromUrl() {
    try {
      return new URLSearchParams(window.location.search).get('name') || '';
    } catch (e) {
      return '';
    }
  }

  function sourceFor(key) {
    var normalized = cleanKey(key);
    if (normalized === 'messages' || normalized === CFG.messagesTerm) {
      return {
        term: CFG.messagesTerm,
        preferredCategory: CFG.webboardCategory,
        title: '留言板',
        kicker: 'WebBoard',
        description: '欢迎留下想说的话。登录 GitHub 账号后即可发布留言或回复；留言保存在公开的 GitHub Discussions 仓库。',
      };
    }
    if (normalized === 'repo') {
      var name = repoNameFromUrl();
      normalized = 'repo/' + (name ? cleanKey(name) : 'unknown');
    }
    return {
      term: CFG.commentsPrefix + normalized,
      preferredCategory: CFG.commentsCategory,
      title: '评论与讨论',
      kicker: 'Comments',
      description: '对这部分内容有想法？登录 GitHub 账号后即可发表评论、回复或点赞；评论按页面分别归档到 GitHub Discussions。',
    };
  }

  function pickCategory(categories, preferredName) {
    var list = Array.isArray(categories) ? categories : [];
    if (!list.length) return null;
    var prefs = [preferredName, CFG.fallbackCategory, 'General'].filter(Boolean);
    for (var i = 0; i < prefs.length; i++) {
      var wanted = String(prefs[i]).toLowerCase();
      var match = list.find(function (cat) {
        return String(cat && cat.name ? cat.name : '').toLowerCase() === wanted;
      });
      if (match && match.id) return match;
    }
    return list.find(function (cat) {
      return cat && cat.id;
    }) || null;
  }

  function statusHTML(title, text, link) {
    return (
      '<div class="comments-status">' +
        '<strong>' + esc(title) + '</strong>' +
        '<span>' + esc(text) + '</span>' +
        (link ? '<span>' + link + '</span>' : '') +
      '</div>'
    );
  }

  function loadConfig() {
    return fetch(CFG.configUrl + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('config ' + res.status);
        return res.json();
      })
      .catch(function () {
        return null;
      });
  }

  var parkedGiscus = [];

  function parkOtherGiscus(keepBody) {
    var nodes = document.querySelectorAll('.giscus');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (keepBody && keepBody.contains(node)) continue;
      if (parkedGiscus.indexOf(node) === -1) parkedGiscus.push(node);
      node.classList.remove('giscus');
      node.classList.add('giscus-parked');
    }
  }

  function restoreParkedGiscus() {
    for (var i = 0; i < parkedGiscus.length; i++) {
      var node = parkedGiscus[i];
      if (!node) continue;
      node.classList.remove('giscus-parked');
      node.classList.add('giscus');
    }
    parkedGiscus = [];
  }

  function loadGiscus(body, source, config) {
    var category = pickCategory(config.categories, source.preferredCategory);
    var repoId = config.repositoryId || CFG.repoId;
    if (!config.ready || !category || !repoId) {
      body.innerHTML = statusHTML(
        '评论区暂未开放',
        '留言和评论功能正在配置中，稍后再来看看。',
        '<a href="' + esc(CFG.repoUrl) + '" target="_blank" rel="noopener">查看 Discussions 仓库 ↗</a>'
      );
      return;
    }

    var compact = !!(body.closest && body.closest('[data-comment-compact]'));
    if (compact) parkOtherGiscus(body);

    var giscus = document.createElement('div');
    giscus.className = 'giscus';
    body.innerHTML = '';
    body.appendChild(giscus);

    var script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    var attrs = {
      'data-repo': CFG.owner + '/' + CFG.repo,
      'data-repo-id': repoId,
      'data-category': category.name,
      'data-category-id': category.id,
      'data-mapping': 'specific',
      'data-term': source.term,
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
      body.innerHTML = statusHTML(
        '评论区加载失败',
        '无法加载 giscus 组件，请检查网络连接后刷新页面。',
        '<a href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">直接前往 GitHub Discussions ↗</a>'
      );
    };
    giscus.appendChild(script);
  }

  function syncGiscusTheme() {
    var iframes = document.querySelectorAll('iframe.giscus-frame');
    for (var i = 0; i < iframes.length; i++) {
      var iframe = iframes[i];
      if (!iframe || !iframe.contentWindow) continue;
      try {
        iframe.contentWindow.postMessage(
          { giscus: { setConfig: { theme: themeName() } } },
          'https://giscus.app'
        );
      } catch (e) {}
    }
  }

  function mount(el) {
    if (el.dataset.commentsMounted === '1') return;
    el.dataset.commentsMounted = '1';
    var key = el.getAttribute('data-comment-key') || 'comments';
    var source = sourceFor(key);
    var link = '<a class="text-link" href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">' +
      (source.term === CFG.messagesTerm ? '留言板归档' : '全部讨论') + ' ↗</a>';

    var compact = el.hasAttribute('data-comment-compact');
    el.classList.toggle('is-compact', compact);
    if (compact) {
      el.innerHTML =
        '<div class="comments-body">' +
          statusHTML('正在加载评论区…', '首次打开可能需要几秒钟。', '') +
        '</div>';
    } else {
      el.innerHTML =
        '<div class="comments-head">' +
          '<div>' +
            '<p class="section-kicker">' + esc(source.kicker) + '</p>' +
            '<h2 class="section-title">' + esc(source.title) + '</h2>' +
            '<p class="section-desc">' + esc(source.description) + '</p>' +
          '</div>' +
          link +
        '</div>' +
        '<div class="comments-body">' +
          statusHTML('正在加载评论区…', '首次打开可能需要几秒钟。', '') +
        '</div>';
    }

    var body = el.querySelector('.comments-body');
    loadConfig().then(function (config) {
      if (!document.body || !document.body.contains(el)) return;
      loadGiscus(body, source, config || { ready: false });
    });
  }

  function init() {
    var els = document.querySelectorAll('[data-comments]');
    for (var i = 0; i < els.length; i++) mount(els[i]);

    if (window.MutationObserver) {
      var observer = new MutationObserver(function () {
        syncGiscusTheme();
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });
    }
  }

  window.SiteComments = {
    mountAll: function () {
      var els = document.querySelectorAll('[data-comments]:not([data-comments-mounted="1"])');
      for (var i = 0; i < els.length; i++) mount(els[i]);
    },
    syncTheme: syncGiscusTheme,
    restoreParked: restoreParkedGiscus,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();