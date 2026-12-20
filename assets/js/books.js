/* 小说书架：运行时读取本站 bookslist/ 下的月度 JSON（由 PersonalFiction 自动同步），渲染首页预览与 books.html 列表 */
(function () {
  'use strict';

  var UI = window.SiteUI;
  if (!UI) return;

  var DATA = window.SITE_DATA || {};
  var cfg = DATA.books || {};
  var owner = cfg.owner || 'LiueCreater';
  var repo = cfg.repo || 'PersonalFiction';
  var branch = cfg.branch || 'main';
  var booksDir = cfg.booksDir || 'BooksList';
  var startMonth = (window.SITE_AUTO && window.SITE_AUTO.books && window.SITE_AUTO.books.earliestMonth) || cfg.startMonth || '2026-12';
  var siteOwner = (DATA.site && DATA.site.owner) || owner;
  var siteRepo = (DATA.site && DATA.site.repo) || 'LiueCreater.github.io';
  var siteBranch = (DATA.site && DATA.site.branch) || 'main';
  var siteBooksDir = cfg.siteDir || 'bookslist';

  var rawRoot = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/refs/heads/' + branch + '/';
  var blobBase = 'https://github.com/' + owner + '/' + repo + '/blob/' + branch + '/';
  var siteBooksBase = new URL(siteBooksDir + '/', document.baseURI).href;
  var siteBooksUrl = 'https://github.com/' + siteOwner + '/' + siteRepo + '/tree/' + siteBranch + '/' + siteBooksDir;

  var esc = UI.escapeHtml;

  var MONTHS_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  var icons = {
    book:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/><path d="M8 7.5h8M8 11h5"/></svg>',
    file:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    download:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    arrowSmall: UI.icons.arrowSmall,
  };

  /* ---------- 工具函数 ---------- */

  function encodePath(path) {
    return String(path || '').split('/').map(encodeURIComponent).join('/');
  }

  function rawFileUrl(location) {
    return rawRoot + encodePath(location);
  }

  function blobFileUrl(location) {
    return blobBase + encodePath(location);
  }

  function formatBytes(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + ' MB';
    return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  function parseMonth(month) {
    var parts = String(month || '').split('-');
    return { year: Number(parts[0]), month: Number(parts[1]) };
  }

  function monthLabel(month) {
    var parts = parseMonth(month);
    if (!parts.year || !parts.month) return month;
    return parts.year + ' 年 ' + parts.month + ' 月';
  }

  function formatBeijingTime(value) {
    if (!value) return '—';
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    var bj = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    function pad(n) { return String(n).padStart(2, '0'); }
    return bj.getUTCFullYear() + '-' + pad(bj.getUTCMonth() + 1) + '-' + pad(bj.getUTCDate()) +
      ' ' + pad(bj.getUTCHours()) + ':' + pad(bj.getUTCMinutes());
  }

  function monthEnLabel(month) {
    var parts = parseMonth(month);
    if (!parts.year || !parts.month) return '';
    return MONTHS_EN[parts.month - 1] + ' ' + parts.year;
  }

  function currentBeijingMonth() {
    var now = new Date(Date.now() + 8 * 60 * 60 * 1000);
    return now.getUTCFullYear() + '-' + String(now.getUTCMonth() + 1).padStart(2, '0');
  }

  function endMonthKey() {
    var current = currentBeijingMonth();
    var autoLatest = window.SITE_AUTO && window.SITE_AUTO.books && window.SITE_AUTO.books.latestMonth;
    if (autoLatest && /^\d{4}-\d{2}$/.test(autoLatest) && autoLatest > current) return autoLatest;
    return current;
  }

  function listMonthKeys() {
    var start = parseMonth(startMonth);
    var endMonth = endMonthKey();
    var end = parseMonth(endMonth);
    if (!start.year || !start.month) return [];
    var keys = [];
    var y = start.year;
    var m = start.month;
    var endValue = end.year * 12 + end.month;
    var guard = 0;
    while (y * 12 + m <= endValue && guard < 240) {
      keys.push(y + '-' + String(m).padStart(2, '0'));
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      guard += 1;
    }
    if (!keys.length) keys.push(startMonth);
    return keys.reverse();
  }

  function compareBooks(a, b) {
    if (a.filename !== b.filename) return a.filename < b.filename ? -1 : 1;
    if (a.location !== b.location) return a.location < b.location ? -1 : 1;
    return 0;
  }

  function normalizeItem(item, month) {
    if (!item || typeof item !== 'object' || typeof item.location !== 'string') return null;
    var location = item.location;
    var filename = typeof item.filename === 'string' && item.filename
      ? item.filename
      : location.split('/').pop();
    var rawlink = typeof item.rawlink === 'string' && item.rawlink
      ? item.rawlink
      : rawFileUrl(location);
    var size = Number(item.size);
    if (!isFinite(size) || size < 0) size = 0;
    var dot = filename.lastIndexOf('.');
    var ext = dot > -1 ? filename.slice(dot + 1).toLowerCase() : 'file';
    return {
      filename: filename,
      size: size,
      location: location,
      rawlink: rawlink,
      uploadtime: typeof item.uploadtime === 'string' ? item.uploadtime : '',
      updatetime: typeof item.updatetime === 'string' ? item.updatetime : '',
      ext: ext,
      month: month || '',
    };
  }

  function updateBookCounters(total) {
    document.querySelectorAll('[data-book-count]').forEach(function (el) {
      el.textContent = String(total);
    });
    var statBooks = document.querySelector('[data-stat="books"]');
    if (statBooks) statBooks.textContent = String(total);
  }

  /* ---------- 读取本站 bookslist 的月度 JSON ---------- */

  var libraryCache = null;

  function fetchMonth(month) {
    var url = siteBooksBase + 'List' + month.replace('-', '') + '.json?v=' + Date.now();
    return fetch(url, { cache: 'no-store' }).then(function (res) {
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json().then(function (doc) {
        var list = doc && Array.isArray(doc.items) ? doc.items : [];
        var items = list.map(function (item) { return normalizeItem(item, month); }).filter(Boolean).sort(compareBooks);
        if (!items.length) return null;
        return { month: month, items: items };
      });
    });
  }

  function loadLibrary(force) {
    if (libraryCache && !force) return Promise.resolve(libraryCache);
    var keys = listMonthKeys();
    var hadError = false;
    return Promise.all(keys.map(function (month) {
      return fetchMonth(month).catch(function () {
        hadError = true;
        return null;
      });
    })).then(function (results) {
      var months = results.filter(Boolean).sort(function (a, b) {
        return a.month < b.month ? 1 : -1;
      });
      var total = months.reduce(function (sum, group) {
        return sum + group.items.length;
      }, 0);
      if (!months.length && hadError) {
        throw new Error('书架数据加载失败');
      }
      libraryCache = { months: months, total: total };
      return libraryCache;
    });
  }

  /* ---------- 卡片与状态模板 ---------- */

  function cardHTML(item, index, query) {
    var ext = item.ext || 'file';
    var extLabel = ext === 'file' ? 'FILE' : ext.toUpperCase();
    var uploadDate = item.uploadtime ? item.uploadtime.slice(0, 10) : '';
    var fileHref = blobFileUrl(item.location);
    var downloadHref = item.rawlink;

    return (
      '<article class="book-card" data-format="' + esc(ext) + '" data-reveal style="--reveal-delay:' + Math.min(index, 8) * 45 + 'ms">' +
        '<div class="book-card-top">' +
          '<span class="book-icon" aria-hidden="true">' + icons.book + '</span>' +
          '<span class="book-format">' + esc(extLabel) + '</span>' +
          '<span class="book-size" title="' + esc(item.size) + ' 字节">' + esc(formatBytes(item.size)) + '</span>' +
        '</div>' +
        '<h3 class="book-title" title="' + esc(item.filename) + '"><button class="book-title-btn" type="button" data-book-open="' + esc(item.location) + '" aria-label="查看 ' + esc(item.filename) + ' 的基本信息与评论">' + UI.highlight(item.filename, query) + '</button></h3>' +
        '<p class="book-path" title="' + esc(item.location) + '">' + esc(item.location) + '</p>' +
        '<div class="book-meta">' +
          (uploadDate ? '<span class="book-meta-item">' + icons.clock + '<span>上传 ' + esc(uploadDate) + '</span></span>' : '') +
        '</div>' +
        '<div class="book-actions">' +
          '<a class="book-action book-action-file" href="' + esc(fileHref) + '" target="_blank" rel="noopener" title="在 GitHub 查看文件" aria-label="在 GitHub 查看 ' + esc(item.filename) + '">' +
            icons.file + '<span>文件链接</span>' +
          '</a>' +
          '<a class="book-action book-action-download" href="' + esc(downloadHref) + '" target="_blank" rel="noopener" download title="下载原文件" aria-label="下载 ' + esc(item.filename) + '">' +
            icons.download + '<span>下载链接</span>' +
          '</a>' +
        '</div>' +
      '</article>'
    );
  }

  function findBook(location) {
    var libs = [libraryCache, pageState.library];
    for (var l = 0; l < libs.length; l += 1) {
      var lib = libs[l];
      if (!lib || !Array.isArray(lib.months)) continue;
      for (var m = 0; m < lib.months.length; m += 1) {
        var list = lib.months[m].items || [];
        for (var i = 0; i < list.length; i += 1) {
          if (list[i].location === location) return list[i];
        }
      }
    }
    return null;
  }

  function bookModalHTML(item) {
    var ext = item.ext || 'file';
    var extLabel = ext === 'file' ? 'FILE' : ext.toUpperCase();
    var fileHref = blobFileUrl(item.location);
    var downloadHref = item.rawlink;
    var month = item.month ? monthLabel(item.month) : '—';

    return (
      '<div class="book-modal-theme" data-format="' + esc(ext) + '">' +
        '<div class="site-modal-head">' +
          '<span class="book-icon" aria-hidden="true">' + icons.book + '</span>' +
          '<div>' +
            '<span class="site-modal-kicker">图书详情 · ' + esc(extLabel) + '</span>' +
            '<h2 class="site-modal-title">' + esc(item.filename) + '</h2>' +
            '<div class="site-modal-sub">' + esc(item.location) + '</div>' +
          '</div>' +
        '</div>' +
        '<section class="site-modal-section">' +
          '<h3>基本信息</h3>' +
          '<dl class="site-modal-meta">' +
            '<div class="site-modal-meta-item"><dt>书名</dt><dd>' + esc(item.filename) + '</dd></div>' +
            '<div class="site-modal-meta-item"><dt>格式</dt><dd>' + esc(extLabel) + '</dd></div>' +
            '<div class="site-modal-meta-item"><dt>大小</dt><dd>' + esc(formatBytes(item.size)) + '（' + esc(item.size) + ' 字节）</dd></div>' +
            '<div class="site-modal-meta-item"><dt>所在月份</dt><dd>' + esc(month) + '</dd></div>' +
            '<div class="site-modal-meta-item"><dt>所在路径</dt><dd>' + esc(item.location) + '</dd></div>' +
            '<div class="site-modal-meta-item"><dt>上传时间（北京时间）</dt><dd>' + esc(formatBeijingTime(item.uploadtime)) + '</dd></div>' +
            '<div class="site-modal-meta-item"><dt>最后修改（北京时间）</dt><dd>' + esc(formatBeijingTime(item.updatetime)) + '</dd></div>' +
          '</dl>' +
        '</section>' +
        '<div class="site-modal-actions">' +
          '<a class="btn btn-ghost" href="' + esc(fileHref) + '" target="_blank" rel="noopener">' + icons.file + '<span>文件链接</span></a>' +
          '<a class="btn btn-primary" href="' + esc(downloadHref) + '" target="_blank" rel="noopener" download>' + icons.download + '<span>下载链接</span></a>' +
        '</div>' +
        '<section class="site-modal-section site-modal-comments">' +
          '<h3>评论</h3>' +
          '<p class="site-modal-note">读过或在读这本书？欢迎在下方留下你的想法。</p>' +
          '<div class="site-comments" data-comments data-comment-compact data-comment-key="books/' + esc(item.location) + '"></div>' +
        '</section>' +
      '</div>'
    );
  }

  function openBookModal(location) {
    var item = findBook(location);
    if (!item || !window.SiteModal) return;
    window.SiteModal.open({
      label: item.filename + ' 详情',
      html: bookModalHTML(item),
    });
  }

  function stateErrorHTML(message) {
    return (
      '<div class="book-state book-state-error">' +
        '<strong>暂时无法读取藏书索引</strong>' +
        '<span>' + esc(message || '请检查网络连接后再试。') + '</span>' +
        '<div class="book-state-actions">' +
          '<button class="btn btn-ghost btn-sm" type="button" data-book-retry>重新加载</button>' +
          '<a class="btn btn-ghost btn-sm" href="' + esc(siteBooksUrl) + '" target="_blank" rel="noopener">前往仓库 ↗</a>' +
        '</div>' +
      '</div>'
    );
  }

  function stateEmptyHTML() {
    return (
      '<div class="book-state">' +
        '<strong>书架暂时为空</strong>' +
        '<span>PersonalFiction 的 BooksList 中还没有可显示的月度索引。</span>' +
        '<div class="book-state-actions">' +
          '<a class="btn btn-ghost btn-sm" href="' + esc(siteBooksUrl) + '" target="_blank" rel="noopener">前往仓库 ↗</a>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- 首页：最新月份预览 ---------- */

  function initHomeShowcase() {
    var host = document.getElementById('bookShowcase');
    if (!host) return;

    function load(force) {
      host.innerHTML =
        '<div class="book-state book-state-loading">' +
          '<strong>正在读取个人藏书…</strong>' +
          '<span>数据来自本站 bookslist 目录（由 PersonalFiction 自动同步）。</span>' +
        '</div>';

      loadLibrary(force).then(function (lib) {
        updateBookCounters(lib.total);
        if (!lib.months.length) {
          host.innerHTML = stateEmptyHTML();
          return;
        }
        var latest = lib.months[0];
        var preview = latest.items.slice(0, 6);
        host.innerHTML =
          '<div class="book-group">' +
            '<div class="book-group-head">' +
              '<div class="book-group-title">' +
                '<h3>' + esc(monthLabel(latest.month)) + '</h3>' +
                '<span class="book-count">' + latest.items.length + ' 本</span>' +
                '<span class="book-group-en">' + esc(monthEnLabel(latest.month)) + '</span>' +
              '</div>' +
              '<a class="text-link" href="books.html?month=' + encodeURIComponent(latest.month) + '">' +
                '查看本月全部 ' + icons.arrowSmall +
              '</a>' +
            '</div>' +
            '<div class="book-grid">' +
              preview.map(function (item, index) { return cardHTML(item, index, ''); }).join('') +
            '</div>' +
          '</div>';
        UI.observeReveal(host);
      }).catch(function () {
        host.innerHTML = stateErrorHTML('请检查网络连接后再试。');
        var retry = host.querySelector('[data-book-retry]');
        if (retry) retry.addEventListener('click', function () { load(true); });
      });
    }

    load(false);
  }

  /* ---------- 独立书架页：按月分组 + 搜索筛选 ---------- */

  var pageState = {
    library: null,
    month: 'all',
    query: '',
  };

  function filteredGroups() {
    if (!pageState.library) return [];
    var query = pageState.query.toLowerCase();
    return pageState.library.months.map(function (group) {
      if (pageState.month !== 'all' && group.month !== pageState.month) return null;
      var items = group.items.filter(function (item) {
        if (!query) return true;
        return [item.filename, item.location, item.ext].join(' ').toLowerCase().indexOf(query) !== -1;
      });
      if (!items.length) return null;
      return { month: group.month, items: items };
    }).filter(Boolean);
  }

  function renderBookPills() {
    var pillsEl = document.getElementById('bookPills');
    if (!pillsEl || !pageState.library) return;
    var lib = pageState.library;
    var html = '<button class="pill' + (pageState.month === 'all' ? ' is-active' : '') + '" type="button" data-book-filter="all" aria-pressed="' + (pageState.month === 'all') + '">全部 <span class="pill-count">' + lib.total + '</span></button>';
    lib.months.forEach(function (group) {
      var active = pageState.month === group.month;
      html += '<button class="pill' + (active ? ' is-active' : '') + '" type="button" data-book-filter="' + esc(group.month) + '" aria-pressed="' + active + '">' +
        esc(monthLabel(group.month)) + ' <span class="pill-count">' + group.items.length + '</span></button>';
    });
    pillsEl.innerHTML = html;
  }

  function syncBookUrl() {
    if (!window.history || !window.history.replaceState) return;
    var url = new URL(window.location.href);
    if (pageState.month === 'all') url.searchParams.delete('month');
    else url.searchParams.set('month', pageState.month);
    if (pageState.query) url.searchParams.set('q', pageState.query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function updateBookList() {
    var host = document.getElementById('bookMonths');
    var empty = document.getElementById('bookEmpty');
    var countEl = document.getElementById('bookResultCount');
    var resetBtn = document.getElementById('bookReset');
    if (!host || !pageState.library) return;

    var lib = pageState.library;
    var groups = filteredGroups();
    var visible = groups.reduce(function (sum, group) { return sum + group.items.length; }, 0);

    host.innerHTML = groups.map(function (group) {
      return (
        '<section class="book-month" id="month-' + esc(group.month) + '" data-month="' + esc(group.month) + '" aria-labelledby="book-month-' + esc(group.month) + '">' +
          '<div class="book-month-head">' +
            '<h2 id="book-month-' + esc(group.month) + '">' + esc(monthLabel(group.month)) + '</h2>' +
            '<span class="book-month-count">' + group.items.length + ' 本</span>' +
            '<span class="book-month-en">' + esc(monthEnLabel(group.month)) + '</span>' +
          '</div>' +
          '<div class="book-grid">' +
            group.items.map(function (item, index) { return cardHTML(item, index, pageState.query); }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');

    var isEmpty = visible === 0;
    host.hidden = isEmpty;
    host.style.display = isEmpty ? 'none' : '';
    if (empty) empty.hidden = !isEmpty;

    if (countEl) {
      if (visible === lib.total) {
        countEl.innerHTML = '共 <strong>' + lib.total + '</strong> 本图书';
      } else {
        countEl.innerHTML = '显示 <strong>' + visible + '</strong> / ' + lib.total + ' 本图书';
      }
    }
    if (resetBtn) {
      resetBtn.hidden = !(pageState.query || pageState.month !== 'all');
    }
    UI.observeReveal(host);
  }

  function initBooksPage() {
    var host = document.getElementById('bookMonths');
    if (!host) return;

    var status = document.getElementById('bookStatus');
    var searchInput = document.getElementById('bookSearch');
    var searchBox = document.getElementById('bookSearchBox');
    var searchClear = document.getElementById('bookSearchClear');
    var pillsEl = document.getElementById('bookPills');
    var resetBtn = document.getElementById('bookReset');
    var params = new URLSearchParams(window.location.search);
    var initialMonth = params.get('month');
    var initialQuery = params.get('q') || '';

    pageState.month = initialMonth || 'all';
    pageState.query = initialQuery;
    if (searchInput) searchInput.value = initialQuery;
    if (searchBox && initialQuery) searchBox.classList.add('has-value');

    function bindEvents() {
      if (searchInput) {
        searchInput.addEventListener('input', function () {
          pageState.query = searchInput.value.trim();
          if (searchBox) searchBox.classList.toggle('has-value', searchInput.value.length > 0);
          updateBookList();
          syncBookUrl();
        });
      }
      if (searchClear) {
        searchClear.addEventListener('click', function () {
          if (!searchInput) return;
          searchInput.value = '';
          pageState.query = '';
          if (searchBox) searchBox.classList.remove('has-value');
          searchInput.focus();
          updateBookList();
          syncBookUrl();
        });
      }
      if (pillsEl) {
        pillsEl.addEventListener('click', function (e) {
          var btn = e.target.closest ? e.target.closest('button[data-book-filter]') : null;
          if (!btn) return;
          pageState.month = btn.getAttribute('data-book-filter') || 'all';
          renderBookPills();
          updateBookList();
          syncBookUrl();
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          pageState.month = 'all';
          pageState.query = '';
          if (searchInput) searchInput.value = '';
          if (searchBox) searchBox.classList.remove('has-value');
          renderBookPills();
          updateBookList();
          syncBookUrl();
        });
      }
    }

    function load(force) {
      if (status) {
        status.hidden = false;
        status.className = 'book-state book-state-loading';
        status.innerHTML = '<strong>正在读取藏书索引…</strong><span>数据来自本站 bookslist 目录（由 PersonalFiction 自动同步）。</span>';
      }
      host.hidden = true;
      var empty = document.getElementById('bookEmpty');
      if (empty) empty.hidden = true;

      loadLibrary(force).then(function (lib) {
        pageState.library = lib;
        updateBookCounters(lib.total);
        if (pageState.month !== 'all' && !lib.months.some(function (g) { return g.month === pageState.month; })) {
          pageState.month = 'all';
        }
        if (status) status.hidden = true;
        renderBookPills();
        updateBookList();
        syncBookUrl();
      }).catch(function () {
        if (status) {
          status.hidden = false;
          status.className = 'book-state book-state-error';
          status.innerHTML = stateErrorHTML('请检查网络连接后再试。');
          var retry = status.querySelector('[data-book-retry]');
          if (retry) retry.addEventListener('click', function () { load(true); });
        }
      });
    }

    bindEvents();
    load(false);
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-book-open]') : null;
    if (!trigger) return;
    e.preventDefault();
    openBookModal(trigger.getAttribute('data-book-open'));
  });

  function init() {
    initHomeShowcase();
    initBooksPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SiteBooks = {
    loadLibrary: loadLibrary,
    formatBytes: formatBytes,
    blobFileUrl: blobFileUrl,
    rawFileUrl: rawFileUrl,
    siteBooksBase: siteBooksBase,
  };
})();
