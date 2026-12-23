/* 论坛帖子列表：读取本站 assets/data/forum-index.json，提供搜索、排序与统计 */
(function () {
  'use strict';

  var DATA = (window.SITE_DATA && window.SITE_DATA.forum) || {};
  var FALLBACK = {
    indexUrl: 'assets/data/forum-index.json',
    threadBase: 'assets/data/forum/',
    category: 'Forum',
    newThreadUrl: 'https://github.com/LiueCreater/Discussions/discussions/new?category=forum',
    discussionsUrl: 'https://github.com/LiueCreater/Discussions/discussions',
    repoUrl: 'https://github.com/LiueCreater/Discussions',
  };
  var CFG = Object.assign({}, FALLBACK, DATA);

  var root = document.getElementById('forumList');
  if (!root) return;

  var searchInput = document.getElementById('forumSearch');
  var searchBox = document.getElementById('forumSearchBox');
  var searchClear = document.getElementById('forumSearchClear');
  var sortSelect = document.getElementById('forumSort');
  var countEl = document.getElementById('forumCount');
  var syncEl = document.getElementById('forumSync');
  var stats = {
    threads: document.querySelector('[data-forum-stat="threads"]'),
    comments: document.querySelector('[data-forum-stat="comments"]'),
    likes: document.querySelector('[data-forum-stat="likes"]'),
    synced: document.querySelector('[data-forum-stat="synced"]'),
  };

  var SORTS = ['active', 'new', 'comments', 'likes'];
  var state = {
    status: 'loading',
    threads: [],
    query: '',
    sort: 'active',
    syncedAt: '',
    error: '',
  };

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

  function formatCompactDate(value) {
    var date = parseDate(value);
    if (!date) return '—';
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    return date.getFullYear() + '/' + pad(date.getMonth() + 1) + '/' + pad(date.getDate());
  }

  function toNumber(value) {
    var n = Number(value);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function normalizeThread(item) {
    var author = item && item.author && typeof item.author === 'object' ? item.author : {};
    var reactions = Array.isArray(item && item.reactions) ? item.reactions : [];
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
    if (!reactionTotal && item && item.reactionTotal) reactionTotal = toNumber(item.reactionTotal);
    var number = toNumber(item && item.number);
    var createdAt = String((item && item.createdAt) || '');
    var updatedAt = String((item && item.updatedAt) || createdAt);
    return {
      number: number,
      title: String((item && item.title) || '未命名帖子'),
      url: String((item && item.url) || CFG.discussionsUrl),
      author: {
        login: String(author.login || 'ghost'),
        avatarUrl: String(author.avatarUrl || ''),
        url: String(author.url || ''),
      },
      createdAt: createdAt,
      updatedAt: updatedAt,
      excerpt: String((item && item.excerpt) || '作者没有填写正文，欢迎进入帖子查看或参与讨论。'),
      reactions: reactionList,
      reactionTotal: reactionTotal,
      commentCount: toNumber(item && item.commentCount),
      locked: !!(item && item.locked),
    };
  }

  function threadHref(thread) {
    return 'forum-thread.html?number=' + encodeURIComponent(String(thread.number));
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

  function metricsHTML(thread, includeLock) {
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
    html += reactionChipsHTML(thread.reactions, 3);
    if (includeLock && thread.locked) {
      html += '<span class="forum-metric">' + ICONS.lock + '<span>已锁定</span></span>';
    }
    html += '</div>';
    return html;
  }

  function cardHTML(thread, index) {
    var href = threadHref(thread);
    var timeLabel = thread.updatedAt && thread.updatedAt !== thread.createdAt
      ? '更新于 ' + formatDate(thread.updatedAt)
      : '发起于 ' + formatDate(thread.createdAt);
    return (
      '<article class="forum-card" data-reveal style="--reveal-delay:' + Math.min(index, 8) * 45 + 'ms">' +
        '<div class="forum-card-head">' +
          '<div class="forum-card-author">' +
            avatarHTML(thread.author) +
            '<div class="forum-author-text">' +
              '<span class="forum-login">' + esc(thread.author.login) + '</span>' +
              '<span class="forum-date">' + esc(timeLabel) + '</span>' +
            '</div>' +
          '</div>' +
          (thread.locked ? '<span class="forum-badge is-muted">' + ICONS.lock + '已锁定</span>' : '') +
        '</div>' +
        '<h2><a class="forum-card-title" href="' + esc(href) + '">' + esc(thread.title) + '</a></h2>' +
        '<p class="forum-excerpt">' + esc(thread.excerpt) + '</p>' +
        '<div class="forum-card-foot">' +
          metricsHTML(thread, false) +
          '<a class="forum-read" href="' + esc(href) + '">查看帖子 →</a>' +
        '</div>' +
      '</article>'
    );
  }

  function skeletonHTML() {
    var cards = '';
    for (var i = 0; i < 3; i++) {
      cards +=
        '<div class="forum-skeleton-card">' +
          '<div class="forum-skeleton-line is-short"></div>' +
          '<div class="forum-skeleton-line is-title"></div>' +
          '<div class="forum-skeleton-line"></div>' +
          '<div class="forum-skeleton-line is-mid"></div>' +
        '</div>';
    }
    return '<div class="forum-skeleton" aria-hidden="true">' + cards + '</div>';
  }

  function stateHTML(title, text, actions, extraClass) {
    return (
      '<div class="forum-state' + (extraClass ? ' ' + extraClass : '') + '">' +
        '<strong>' + esc(title) + '</strong>' +
        '<span>' + esc(text) + '</span>' +
        (actions ? '<div class="forum-state-actions">' + actions + '</div>' : '') +
      '</div>'
    );
  }

  function errorHTML() {
    return stateHTML(
      '论坛暂时无法加载',
      '读取论坛数据失败，请稍后重试；也可以直接前往 GitHub Discussions 查看。',
      '<button class="btn btn-ghost btn-sm" id="forumRetry" type="button">重新加载</button>' +
      '<a class="btn btn-primary btn-sm" href="' + esc(CFG.newThreadUrl) + '" target="_blank" rel="noopener">去 GitHub 发帖 ↗</a>',
      'is-error'
    );
  }

  function emptyHTML() {
    return stateHTML(
      '还没有帖子',
      '来发起 Forum 分类的第一个讨论吧。点击「发第一帖」会前往 GitHub 新建讨论，发布后会自动同步到这里。',
      '<a class="btn btn-primary btn-sm" href="' + esc(CFG.newThreadUrl) + '" target="_blank" rel="noopener">发第一帖 ↗</a>' +
      '<a class="btn btn-ghost btn-sm" href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">GitHub 讨论区 ↗</a>'
    );
  }

  function searchEmptyHTML() {
    return stateHTML(
      '没有找到匹配的帖子',
      '换一个关键词试试，或清空搜索查看全部帖子。',
      '<button class="btn btn-ghost btn-sm" id="forumClearSearch" type="button">清空搜索</button>' +
      '<a class="btn btn-primary btn-sm" href="' + esc(CFG.newThreadUrl) + '" target="_blank" rel="noopener">去 GitHub 发帖 ↗</a>'
    );
  }

  function updateStats() {
    if (stats.threads) stats.threads.textContent = state.status === 'loading' ? '—' : String(state.threads.length);
    if (stats.comments) {
      stats.comments.textContent = state.status === 'loading'
        ? '—'
        : String(state.threads.reduce(function (sum, item) { return sum + item.commentCount; }, 0));
    }
    if (stats.likes) {
      stats.likes.textContent = state.status === 'loading'
        ? '—'
        : String(state.threads.reduce(function (sum, item) { return sum + item.reactionTotal; }, 0));
    }
    if (stats.synced) {
      stats.synced.textContent = state.status === 'loading' ? '—' : formatCompactDate(state.syncedAt);
      stats.synced.title = state.syncedAt ? '最近同步：' + state.syncedAt : '';
    }
  }

  function getFilteredThreads() {
    var tokens = String(state.query || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    var list = state.threads.slice();
    if (tokens.length) {
      list = list.filter(function (thread) {
        var haystack = [
          thread.title,
          thread.excerpt,
          thread.author.login,
          '#' + thread.number,
        ].join(' ').toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (haystack.indexOf(tokens[i]) === -1) return false;
        }
        return true;
      });
    }
    list.sort(function (a, b) {
      var byUpdated = String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      var byCreated = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      if (state.sort === 'new') return byCreated || byUpdated;
      if (state.sort === 'comments') return (b.commentCount - a.commentCount) || byUpdated;
      if (state.sort === 'likes') return (b.reactionTotal - a.reactionTotal) || byUpdated;
      return byUpdated || byCreated;
    });
    return list;
  }

  function updateUrl() {
    try {
      var url = new URL(window.location.href);
      if (state.query) url.searchParams.set('q', state.query);
      else url.searchParams.delete('q');
      if (state.sort !== 'active') url.searchParams.set('sort', state.sort);
      else url.searchParams.delete('sort');
      window.history.replaceState(null, '', url.toString());
    } catch (e) {}
  }

  function renderList() {
    if (state.status === 'loading') {
      root.innerHTML = skeletonHTML();
      if (countEl) countEl.textContent = '正在读取论坛数据…';
      if (syncEl) syncEl.textContent = '';
      return;
    }
    if (state.status === 'error') {
      root.innerHTML = errorHTML();
      if (countEl) countEl.textContent = '读取失败';
      if (syncEl) syncEl.textContent = '';
      return;
    }

    var total = state.threads.length;
    var visible = getFilteredThreads();
    if (total === 0) {
      root.innerHTML = emptyHTML();
      if (countEl) countEl.innerHTML = '共 <strong>0</strong> 篇帖子';
      if (syncEl) syncEl.textContent = state.syncedAt ? '同步于 ' + formatCompactDate(state.syncedAt) : '';
      return;
    }
    if (visible.length === 0) {
      root.innerHTML = searchEmptyHTML();
      if (countEl) countEl.innerHTML = '找到 <strong>0</strong> / ' + total + ' 篇帖子';
      if (syncEl) syncEl.textContent = state.syncedAt ? '同步于 ' + formatCompactDate(state.syncedAt) : '';
      return;
    }

    root.innerHTML = visible.map(cardHTML).join('');
    if (countEl) {
      countEl.innerHTML = state.query.trim()
        ? '找到 <strong>' + visible.length + '</strong> / ' + total + ' 篇帖子'
        : '共 <strong>' + total + '</strong> 篇帖子';
    }
    if (syncEl) {
      syncEl.textContent = state.syncedAt
        ? '数据同步于 ' + formatCompactDate(state.syncedAt) + ' · LiueCreater/Discussions'
        : 'LiueCreater/Discussions';
    }
    if (window.SiteUI && window.SiteUI.observeReveal) window.SiteUI.observeReveal(root);
  }

  function load() {
    state.status = 'loading';
    state.error = '';
    updateStats();
    renderList();
    fetch(CFG.indexUrl + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('forum index ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.threads)) throw new Error('论坛数据格式无效');
        if (data.status === 'error' && !data.threads.length) throw new Error(data.error || '论坛数据同步失败');
        state.threads = data.threads.map(normalizeThread).filter(function (thread) {
          return thread.number > 0 && thread.title;
        });
        state.syncedAt = String(data.syncedAt || '');
        state.status = 'ready';
        updateStats();
        renderList();
      })
      .catch(function (err) {
        state.status = 'error';
        state.error = String((err && err.message) || err || '');
        state.threads = [];
        state.syncedAt = '';
        updateStats();
        renderList();
      });
  }

  function syncSearchBox() {
    if (!searchBox || !searchInput) return;
    var hasValue = !!searchInput.value;
    searchBox.classList.toggle('has-value', hasValue);
  }

  function applyQuery() {
    state.query = searchInput ? searchInput.value : '';
    syncSearchBox();
    updateUrl();
    renderList();
  }

  function clearSearch(focus) {
    if (searchInput) searchInput.value = '';
    state.query = '';
    syncSearchBox();
    updateUrl();
    renderList();
    if (focus && searchInput) searchInput.focus();
  }

  function init() {
    try {
      var params = new URLSearchParams(window.location.search);
      var initialQuery = params.get('q');
      if (initialQuery && searchInput) {
        searchInput.value = initialQuery;
        state.query = initialQuery;
      }
      var initialSort = params.get('sort');
      if (initialSort && SORTS.indexOf(initialSort) !== -1) {
        state.sort = initialSort;
        if (sortSelect) sortSelect.value = initialSort;
      }
    } catch (e) {}
    syncSearchBox();

    if (searchInput) {
      searchInput.addEventListener('input', applyQuery);
    }
    if (searchClear) {
      searchClear.addEventListener('click', function () {
        clearSearch(true);
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        var next = sortSelect.value;
        state.sort = SORTS.indexOf(next) !== -1 ? next : 'active';
        updateUrl();
        renderList();
      });
    }
    root.addEventListener('click', function (event) {
      var target = event.target && event.target.closest ? event.target.closest('#forumRetry, #forumClearSearch') : null;
      if (!target) return;
      if (target.id === 'forumRetry') {
        load();
      } else if (target.id === 'forumClearSearch') {
        clearSearch(true);
      }
    });

    load();
  }

  init();
})();