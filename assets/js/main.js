/* 站点公共逻辑：渲染、筛选、搜索、滚动入场动画与页面过渡 */
(function () {
  'use strict';

  var DATA = window.SITE_DATA || { site: {}, categories: [], repos: [] };

  /* 将 data.js 中的 {{auto.key}} 占位符替换为 site-auto.js 的自动同步数据 */
  var AUTO = window.SITE_AUTO || {};
  function autoValue(key) {
    return String(key || '').split('.').reduce(function (value, part) {
      if (value == null) return undefined;
      return value[part];
    }, AUTO);
  }

  function resolveAutoString(value) {
    return String(value).replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, function (match, key) {
      var resolved = autoValue(key);
      if (resolved === undefined || resolved === null || resolved === '') return match;
      return String(resolved);
    });
  }

  function resolveAutoDeep(value) {
    if (typeof value === 'string') return resolveAutoString(value);
    if (Array.isArray(value)) {
      for (var i = 0; i < value.length; i++) value[i] = resolveAutoDeep(value[i]);
      return value;
    }
    if (value && typeof value === 'object') {
      Object.keys(value).forEach(function (key) {
        value[key] = resolveAutoDeep(value[key]);
      });
    }
    return value;
  }

  if (window.SITE_AUTO) {
    resolveAutoDeep(DATA.categories || []);
    resolveAutoDeep(DATA.repos || []);
  }

  var categories = DATA.categories || [];
  var repos = DATA.repos || [];
  var categoryMap = {};
  categories.forEach(function (cat) {
    categoryMap[cat.id] = cat;
  });

  var reducedMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

  var icons = {
    repo:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    arrowSmall:
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    arrowUpRight:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg>',
    star:
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    fork:
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M6 7v3a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7M12 12v5"/></svg>',
    github:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4.5 1.4-4.5-2.3-6-2.8m12 5.3v-3.4a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6A4.7 4.7 0 0 0 18.4 6a4.4 4.4 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.1 0C6.4 2.4 5.4 2.7 5.4 2.7A4.4 4.4 0 0 0 5.3 6 4.7 4.7 0 0 0 4 9.5c0 4.7 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V21"/></svg>',
    external:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    link:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/></svg>',
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlight(text, query) {
    var raw = String(text == null ? '' : text);
    if (!query) return escapeHtml(raw);
    var lower = raw.toLowerCase();
    var q = query.toLowerCase();
    var index = lower.indexOf(q);
    if (index === -1) return escapeHtml(raw);
    var before = raw.slice(0, index);
    var hit = raw.slice(index, index + query.length);
    var after = raw.slice(index + query.length);
    return escapeHtml(before) + '<span class="search-hit">' + escapeHtml(hit) + '</span>' + escapeHtml(after);
  }

  function categoryOf(repo) {
    return categoryMap[repo.category] || { id: repo.category, name: repo.category, en: '' };
  }

  function repoHref(repo) {
    return 'repo.html?name=' + encodeURIComponent(repo.name);
  }

  function categoryHref(id) {
    return 'repositories.html?category=' + encodeURIComponent(id);
  }

  function countByCategory() {
    var counts = {};
    categories.forEach(function (cat) {
      counts[cat.id] = 0;
    });
    repos.forEach(function (repo) {
      counts[repo.category] = (counts[repo.category] || 0) + 1;
    });
    return counts;
  }

  function latestUpdated() {
    var latest = '';
    repos.forEach(function (repo) {
      if (repo.updatedAt && repo.updatedAt > latest) latest = repo.updatedAt;
    });
    return latest || '—';
  }

  /* ---------- 卡片模板 ---------- */

  function categoryCardHTML(cat, index, counts) {
    return (
      '<a class="category-card" data-cat="' + escapeHtml(cat.id) + '" href="' + categoryHref(cat.id) + '" data-reveal style="--reveal-delay:' + index * 70 + 'ms">' +
        '<div class="category-top">' +
          '<span class="category-num">' + String(index + 1).padStart(2, '0') + '</span>' +
          '<span class="category-count">' + (counts[cat.id] || 0) + ' 个仓库</span>' +
        '</div>' +
        '<h3>' + escapeHtml(cat.name) + '</h3>' +
        '<span class="category-en">' + escapeHtml(cat.en || '') + '</span>' +
        '<p>' + escapeHtml(cat.description || '') + '</p>' +
        '<span class="category-arrow" aria-hidden="true">' + icons.arrowUpRight + '</span>' +
      '</a>'
    );
  }

  function repoCardHTML(repo, index, query) {
    var cat = categoryOf(repo);
    var tags = (repo.tags || []).slice(0, 3).map(function (tag) {
      return '<span class="tag">' + escapeHtml(tag) + '</span>';
    }).join('');
    var dotColor = repo.languageColor ? ' style="--dot-color:' + escapeHtml(repo.languageColor) + '"' : '';

    return (
      '<article class="repo-card" data-cat="' + escapeHtml(repo.category) + '" data-reveal style="--reveal-delay:' + Math.min(index, 6) * 55 + 'ms">' +
        '<div class="repo-card-top">' +
          '<span class="repo-icon" aria-hidden="true">' + icons.repo + '</span>' +
          '<span class="repo-badge">' + escapeHtml(cat.name) + '</span>' +
        '</div>' +
        '<h3>' + highlight(repo.name, query) + '</h3>' +
        '<p class="repo-desc">' + highlight(repo.summary || '', query) + '</p>' +
        (tags ? '<div class="repo-tags">' + tags + '</div>' : '') +
        '<div class="repo-meta">' +
          '<span class="repo-meta-item"><span class="lang-dot"' + dotColor + '></span>' + escapeHtml(repo.language || '—') + '</span>' +
          (repo.license ? '<span class="repo-meta-item">' + escapeHtml(repo.license) + '</span>' : '') +
          '<span class="repo-meta-item">' + icons.clock + '<span>' + escapeHtml(repo.updatedAt || '—') + '</span></span>' +
          '<span class="repo-more">详情 ' + icons.arrowSmall + '</span>' +
        '</div>' +
        '<a class="repo-card-stretch" href="' + repoHref(repo) + '" aria-label="查看 ' + escapeHtml(repo.name) + ' 详情"></a>' +
      '</article>'
    );
  }

  /* ---------- 滚动入场动画 ---------- */

  var revealObserver = null;

  function observeReveal(scope) {
    var root = scope || document;
    var items = root.querySelectorAll('[data-reveal]:not(.is-visible)');
    if (!items.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    }

    items.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ---------- 首页 ---------- */

  function renderHome() {
    var counts = countByCategory();

    document.querySelectorAll('[data-repo-count]').forEach(function (el) {
      el.textContent = String(repos.length);
    });
    var statRepos = document.querySelector('[data-stat="repos"]');
    var statCats = document.querySelector('[data-stat="categories"]');
    var statUpdated = document.querySelector('[data-stat="updated"]');
    if (statRepos) statRepos.textContent = String(repos.length);
    if (statCats) statCats.textContent = String(categories.length);
    if (statUpdated) statUpdated.textContent = latestUpdated();

    var catGrid = document.getElementById('categoryGrid');
    if (catGrid) {
      catGrid.innerHTML = categories.map(function (cat, index) {
        return categoryCardHTML(cat, index, counts);
      }).join('');
    }

    var featGrid = document.getElementById('featuredGrid');
    if (featGrid) {
      var featured = repos.filter(function (repo) { return repo.featured; });
      if (!featured.length) featured = repos.slice(0, 4);
      featGrid.innerHTML = featured.map(function (repo, index) {
        return repoCardHTML(repo, index, '');
      }).join('');
    }

    observeReveal(document);
  }

  /* ---------- 仓库列表页 ---------- */

  var browserState = {
    category: 'all',
    query: '',
    sort: 'updated-desc',
  };

  function renderPills() {
    var pillsEl = document.getElementById('categoryPills');
    if (!pillsEl) return;
    var counts = countByCategory();
    var html = '<button class="pill' + (browserState.category === 'all' ? ' is-active' : '') + '" type="button" data-filter="all" aria-pressed="' + (browserState.category === 'all') + '">全部 <span class="pill-count">' + repos.length + '</span></button>';
    categories.forEach(function (cat) {
      var active = browserState.category === cat.id;
      html += '<button class="pill' + (active ? ' is-active' : '') + '" type="button" data-filter="' + escapeHtml(cat.id) + '" aria-pressed="' + active + '">' +
        escapeHtml(cat.name) + ' <span class="pill-count">' + (counts[cat.id] || 0) + '</span></button>';
    });
    pillsEl.innerHTML = html;
  }

  function syncBrowserUrl() {
    if (!window.history || !window.history.replaceState) return;
    var url = new URL(window.location.href);
    if (browserState.category === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', browserState.category);
    if (browserState.query) url.searchParams.set('q', browserState.query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function filteredRepos() {
    var query = browserState.query.toLowerCase();
    var catOrder = {};
    categories.forEach(function (cat, index) {
      catOrder[cat.id] = index;
    });

    var list = repos.filter(function (repo) {
      if (browserState.category !== 'all' && repo.category !== browserState.category) return false;
      if (!query) return true;
      var cat = categoryOf(repo);
      var haystack = [
        repo.name,
        repo.summary,
        (repo.tags || []).join(' '),
        repo.language || '',
        cat.name,
        cat.en || '',
      ].join(' ').toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    list.sort(function (a, b) {
      if (browserState.sort === 'name-asc') {
        return a.name.localeCompare(b.name);
      }
      if (browserState.sort === 'category') {
        var diff = (catOrder[a.category] || 0) - (catOrder[b.category] || 0);
        if (diff !== 0) return diff;
      }
      var byDate = String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      if (byDate !== 0) return byDate;
      return a.name.localeCompare(b.name);
    });

    return list;
  }

  function updateRepoList() {
    var grid = document.getElementById('repoGrid');
    var empty = document.getElementById('emptyState');
    var countEl = document.getElementById('resultCount');
    var resetBtn = document.getElementById('resetFilters');
    if (!grid || !countEl) return;

    var list = filteredRepos();
    grid.innerHTML = list.map(function (repo, index) {
      return repoCardHTML(repo, index, browserState.query);
    }).join('');

    var isEmpty = list.length === 0;
    if (empty) empty.hidden = !isEmpty;
    grid.hidden = isEmpty;
    grid.style.display = isEmpty ? 'none' : '';

    if (list.length === repos.length) {
      countEl.innerHTML = '共 <strong>' + repos.length + '</strong> 个仓库';
    } else {
      countEl.innerHTML = '显示 <strong>' + list.length + '</strong> / ' + repos.length + ' 个仓库';
    }

    if (resetBtn) {
      resetBtn.hidden = !(browserState.query || browserState.category !== 'all' || browserState.sort !== 'updated-desc');
    }

    observeReveal(grid);
  }

  function initRepositories() {
    var searchInput = document.getElementById('repoSearch');
    var searchBox = document.getElementById('searchBox');
    var searchClear = document.getElementById('searchClear');
    var sortSelect = document.getElementById('repoSort');
    var pillsEl = document.getElementById('categoryPills');
    var resetBtn = document.getElementById('resetFilters');

    /* 从 URL 恢复筛选状态 */
    var params = new URLSearchParams(window.location.search);
    var initialCategory = params.get('category');
    var initialQuery = params.get('q') || '';
    if (initialCategory && categoryMap[initialCategory]) {
      browserState.category = initialCategory;
    }
    browserState.query = initialQuery;
    if (searchInput) searchInput.value = initialQuery;
    if (searchBox && initialQuery) searchBox.classList.add('has-value');

    renderPills();
    updateRepoList();

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        browserState.query = searchInput.value.trim();
        if (searchBox) searchBox.classList.toggle('has-value', searchInput.value.length > 0);
        updateRepoList();
        syncBrowserUrl();
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        if (!searchInput) return;
        searchInput.value = '';
        browserState.query = '';
        if (searchBox) searchBox.classList.remove('has-value');
        searchInput.focus();
        updateRepoList();
        syncBrowserUrl();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        browserState.sort = sortSelect.value;
        updateRepoList();
      });
    }

    if (pillsEl) {
      pillsEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button[data-filter]') : null;
        if (!btn) return;
        var value = btn.getAttribute('data-filter') || 'all';
        browserState.category = value;
        renderPills();
        updateRepoList();
        syncBrowserUrl();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        browserState.category = 'all';
        browserState.query = '';
        browserState.sort = 'updated-desc';
        if (searchInput) searchInput.value = '';
        if (searchBox) searchBox.classList.remove('has-value');
        if (sortSelect) sortSelect.value = 'updated-desc';
        renderPills();
        updateRepoList();
        syncBrowserUrl();
      });
    }
  }

  /* ---------- 公共初始化 ---------- */

  function initHeaderScroll() {
    var header = document.getElementById('siteHeader');
    if (!header) return;
    var update = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  function initPageTransitions() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var anchor = e.target.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      var href = anchor.getAttribute('href');
      if (!href || href.charAt(0) === '#' || href.indexOf('mailto:') === 0 || href.indexOf('javascript:') === 0) return;

      var url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch (err) {
        return;
      }
      if (url.origin !== window.location.origin) return;

      /* 同页面仅锚点，不触发过渡 */
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        if (url.hash) return;
        e.preventDefault();
        return;
      }
      if (url.pathname === window.location.pathname && url.hash) return;

      e.preventDefault();
      document.body.classList.add('is-leaving');
      window.setTimeout(function () {
        window.location.href = url.href;
      }, reducedMotion ? 0 : 180);
    });

    window.addEventListener('pageshow', function () {
      document.body.classList.remove('is-leaving');
    });
  }

  function initMobileNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.getElementById('siteNav');
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (e.target.closest && (e.target.closest('#siteNav') || e.target.closest('[data-nav-toggle]'))) return;
      setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 760) setOpen(false);
    });
  }

  function initYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = year;
    });
  }

  function init() {
    initHeaderScroll();
    initPageTransitions();
    initMobileNav();
    initYear();

    var page = document.body.getAttribute('data-page');
    if (page === 'home') renderHome();
    else if (page === 'repositories') initRepositories();
    else observeReveal(document);
  }

  window.SiteUI = {
    data: DATA,
    categories: categories,
    repos: repos,
    icons: icons,
    escapeHtml: escapeHtml,
    highlight: highlight,
    categoryOf: categoryOf,
    repoHref: repoHref,
    categoryHref: categoryHref,
    observeReveal: observeReveal,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
