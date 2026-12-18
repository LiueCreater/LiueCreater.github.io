/* 小游戏与桌游工具：首页展示 + 独立列表页的筛选与搜索 */
(function () {
  'use strict';

  var UI = window.SiteUI;
  var DATA = window.SITE_DATA || {};
  var mg = DATA.minigames || { groups: [], items: [] };
  var groups = mg.groups || [];
  var items = mg.items || [];

  var groupMap = {};
  groups.forEach(function (group) {
    groupMap[group.id] = group;
  });

  var mgIcons = {
    chess:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="6.5" r="2.8"/><path d="M12 9.3c-2.6 1.8-4.2 4.6-4.2 7.7h8.4c0-3.1-1.6-5.9-4.2-7.7zM6.5 20.5h11"/></svg>',
    stones:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="17" r="2.6"/><circle cx="17" cy="7" r="2.6" fill="currentColor" stroke="none"/><circle cx="7" cy="17" r="2.6" fill="currentColor" stroke="none"/></svg>',
    checkers:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    grid:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>',
    cards:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="11" height="15" rx="2"/><path d="M6 20.5h9a2 2 0 0 0 2-2V7"/></svg>',
    dice:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" stroke="none"/></svg>',
    chart:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20v-6M10 20V8M16 20V4"/><path d="M2.5 20h19"/></svg>',
    gamepad:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="5"/><path d="M7 10v4M5 12h4M15 11h.01M18 13h.01"/></svg>',
  };

  function esc(value) {
    return UI.escapeHtml(value);
  }

  function groupOf(item) {
    return groupMap[item.group] || { id: item.group, name: item.group, en: '' };
  }

  function itemHref(item) {
    return item.href || '#';
  }

  function iconOf(item) {
    return mgIcons[item.icon] || mgIcons[item.group] || mgIcons.gamepad;
  }

  function cardHTML(item, index, query) {
    var group = groupOf(item);
    var tags = (item.tags || []).map(function (tag) {
      return '<span class="tag">' + esc(tag) + '</span>';
    }).join('');
    var href = itemHref(item);
    var path = href.replace(/^minigames\//, '');

    return (
      '<a class="mg-card" data-group="' + esc(item.group) + '" href="' + esc(href) + '" data-reveal style="--reveal-delay:' + Math.min(index, 8) * 45 + 'ms" aria-label="打开 ' + esc(item.name) + '">' +
        '<div class="mg-card-top">' +
          '<span class="mg-icon" aria-hidden="true">' + iconOf(item) + '</span>' +
          '<span class="mg-badge">' + esc(group.name) + '</span>' +
          '<span class="mg-launch" aria-hidden="true">' + UI.icons.arrowUpRight + '</span>' +
        '</div>' +
        '<h3>' + UI.highlight(item.name, query) + '</h3>' +
        (item.en ? '<span class="mg-en">' + esc(item.en) + '</span>' : '') +
        '<p class="mg-desc">' + UI.highlight(item.summary || '', query) + '</p>' +
        (tags ? '<div class="mg-tags">' + tags + '</div>' : '') +
        '<div class="mg-foot">' +
          '<span class="mg-path">' + esc(path) + '</span>' +
          '<span class="mg-play">开始 ' + UI.icons.arrowSmall + '</span>' +
        '</div>' +
      '</a>'
    );
  }

  function updateTotalCounts() {
    document.querySelectorAll('[data-minigame-count]').forEach(function (el) {
      el.textContent = String(items.length);
    });
    var statMinigames = document.querySelector('[data-stat="minigames"]');
    if (statMinigames) statMinigames.textContent = String(items.length);
  }

  /* ---------- 首页：按分组展示全部小游戏 ---------- */

  function renderHomeShowcase() {
    var host = document.getElementById('minigameShowcase');
    if (!host) return;

    updateTotalCounts();

    host.innerHTML = groups.map(function (group) {
      var list = items.filter(function (item) {
        return item.group === group.id;
      });
      if (!list.length) return '';

      return (
        '<div class="mg-group">' +
          '<div class="mg-group-head">' +
            '<h3>' + esc(group.name) + '</h3>' +
            '<span class="mg-group-count">' + list.length + ' 个</span>' +
            (group.description ? '<p>' + esc(group.description) + '</p>' : '') +
          '</div>' +
          '<div class="mg-grid" data-group="' + esc(group.id) + '">' +
            list.map(function (item, index) {
              return cardHTML(item, index, '');
            }).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');

    UI.observeReveal(host);
  }

  /* ---------- 小游戏页：搜索 + 分组筛选 ---------- */

  var browserState = {
    group: 'all',
    query: '',
  };

  function renderPills() {
    var pillsEl = document.getElementById('mgPills');
    if (!pillsEl) return;

    var counts = {};
    items.forEach(function (item) {
      counts[item.group] = (counts[item.group] || 0) + 1;
    });

    var html = '<button class="pill' + (browserState.group === 'all' ? ' is-active' : '') + '" type="button" data-mg-filter="all" aria-pressed="' + (browserState.group === 'all') + '">全部 <span class="pill-count">' + items.length + '</span></button>';
    groups.forEach(function (group) {
      var active = browserState.group === group.id;
      html += '<button class="pill' + (active ? ' is-active' : '') + '" type="button" data-mg-filter="' + esc(group.id) + '" aria-pressed="' + active + '">' +
        esc(group.name) + ' <span class="pill-count">' + (counts[group.id] || 0) + '</span></button>';
    });
    pillsEl.innerHTML = html;
  }

  function syncBrowserUrl() {
    if (!window.history || !window.history.replaceState) return;
    var url = new URL(window.location.href);
    if (browserState.group === 'all') url.searchParams.delete('group');
    else url.searchParams.set('group', browserState.group);
    if (browserState.query) url.searchParams.set('q', browserState.query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function filteredItems() {
    var query = browserState.query.toLowerCase();
    return items.filter(function (item) {
      if (browserState.group !== 'all' && item.group !== browserState.group) return false;
      if (!query) return true;
      var group = groupOf(item);
      var haystack = [
        item.name,
        item.en || '',
        item.summary || '',
        (item.tags || []).join(' '),
        group.name,
        group.en || '',
      ].join(' ').toLowerCase();
      return haystack.indexOf(query) !== -1;
    });
  }

  function updateList() {
    var grid = document.getElementById('minigameGrid');
    var empty = document.getElementById('mgEmptyState');
    var countEl = document.getElementById('mgResultCount');
    var resetBtn = document.getElementById('mgReset');
    if (!grid) return;

    var list = filteredItems();
    grid.innerHTML = list.map(function (item, index) {
      return cardHTML(item, index, browserState.query);
    }).join('');

    var isEmpty = list.length === 0;
    if (empty) empty.hidden = !isEmpty;
    grid.hidden = isEmpty;
    grid.style.display = isEmpty ? 'none' : '';

    if (countEl) {
      if (list.length === items.length) {
        countEl.innerHTML = '共 <strong>' + items.length + '</strong> 个小游戏';
      } else {
        countEl.innerHTML = '显示 <strong>' + list.length + '</strong> / ' + items.length + ' 个小游戏';
      }
    }

    if (resetBtn) {
      resetBtn.hidden = !(browserState.query || browserState.group !== 'all');
    }

    updateTotalCounts();
    UI.observeReveal(grid);
  }

  function initMinigamesPage() {
    var grid = document.getElementById('minigameGrid');
    if (!grid) return;

    var searchInput = document.getElementById('mgSearch');
    var searchBox = document.getElementById('mgSearchBox');
    var searchClear = document.getElementById('mgSearchClear');
    var pillsEl = document.getElementById('mgPills');
    var resetBtn = document.getElementById('mgReset');

    var params = new URLSearchParams(window.location.search);
    var initialGroup = params.get('group');
    var initialQuery = params.get('q') || '';
    if (initialGroup && groupMap[initialGroup]) {
      browserState.group = initialGroup;
    }
    browserState.query = initialQuery;
    if (searchInput) searchInput.value = initialQuery;
    if (searchBox && initialQuery) searchBox.classList.add('has-value');

    renderPills();
    updateList();

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        browserState.query = searchInput.value.trim();
        if (searchBox) searchBox.classList.toggle('has-value', searchInput.value.length > 0);
        updateList();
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
        updateList();
        syncBrowserUrl();
      });
    }

    if (pillsEl) {
      pillsEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button[data-mg-filter]') : null;
        if (!btn) return;
        browserState.group = btn.getAttribute('data-mg-filter') || 'all';
        renderPills();
        updateList();
        syncBrowserUrl();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        browserState.group = 'all';
        browserState.query = '';
        if (searchInput) searchInput.value = '';
        if (searchBox) searchBox.classList.remove('has-value');
        renderPills();
        updateList();
        syncBrowserUrl();
      });
    }
  }

  function init() {
    renderHomeShowcase();
    initMinigamesPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
