/* AnTools Harness 页面：最新三个发行版 + 插件中心（搜索 / 筛选 / 详情 / 多版本下载） */
(function () {
  'use strict';

  var UI = window.SiteUI;
  if (!UI) return;

  var DATA = window.SITE_DATA || {};
  var cfg = DATA.antools || {};
  var pluginRepo = cfg.pluginRepo || 'https://github.com/LiueCreater/AnTools-Plugins';
  var harnessRepo = cfg.harnessRepo || 'https://github.com/LiueCreater/AnTools-Harness';
  var pluginBranch = cfg.pluginBranch || 'main';
  var releasesFile = cfg.releasesFile || 'plugins/releases.json';
  var pluginsIndex = cfg.pluginsIndex || 'plugins/index.json';

  var pluginRawBase = 'https://raw.githubusercontent.com/LiueCreater/AnTools-Plugins/refs/heads/' + pluginBranch + '/';
  var pluginDirBase = pluginRepo + '/tree/' + pluginBranch + '/';
  var siteOwner = (DATA.site && DATA.site.owner) || 'LiueCreater';
  var siteRepo = (DATA.site && DATA.site.repo) || 'LiueCreater.github.io';
  var siteBranch = (DATA.site && DATA.site.branch) || 'main';

  var esc = UI.escapeHtml;

  var icons = {
    download:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>',
    clock:
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    external:
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    arrow:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  };

  var TYPE_LABELS = {
    tool: '工具',
    automation: '自动化',
    bundle: '整合包',
    appearance: '外观',
    app: '应用',
  };

  var PERMISSION_LABELS = {
    'file.limited': '受限文件访问',
    'file.full': '完全文件访问',
    'ui.toast': '界面轻提示',
    'ui.openExternal': '打开外部应用',
    share: '系统分享',
    'clipboard.read': '读取剪贴板',
    'clipboard.write': '写入剪贴板',
    webview: '网页视图',
    download: '下载文件',
    background: '后台运行',
    'media.mux': '音视频合并',
    'launch.app': '拉起其他应用',
    'launch.plugin': '拉起其他插件',
    camera: '相机',
    mic: '麦克风',
    notification: '系统通知',
    automation: '后台自动化',
    overlay: '悬浮窗',
    accessibility: '无障碍服务',
    cache: '插件缓存',
    hub: '开放接口',
  };

  var COLOR_PAIRS = [
    ['#15803d', '#0f766e'],
    ['#2563eb', '#7c3aed'],
    ['#b45309', '#dc2626'],
    ['#0e7490', '#2563eb'],
    ['#7c3aed', '#db2777'],
    ['#4d7c0f', '#15803d'],
  ];

  function safeFetchJson(url, timeoutMs) {
var options = { cache: 'no-store' };
var timer = null;
var controller = null;
if (timeoutMs && typeof AbortController !== 'undefined') {
  controller = new AbortController();
  options.signal = controller.signal;
  timer = setTimeout(function () { controller.abort(); }, timeoutMs);
}
return fetch(url, options)
  .then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  })
  .finally(function () {
    if (timer) clearTimeout(timer);
  });
  }

  function formatBytes(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }

  function beijingParts(value) {
    var date = value ? new Date(value) : null;
    if (!date || isNaN(date.getTime())) return null;
    var shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    return {
      year: shifted.getUTCFullYear(),
      month: String(shifted.getUTCMonth() + 1).padStart(2, '0'),
      day: String(shifted.getUTCDate()).padStart(2, '0'),
      hour: String(shifted.getUTCHours()).padStart(2, '0'),
      minute: String(shifted.getUTCMinutes()).padStart(2, '0'),
    };
  }

  function formatDate(value) {
    var p = beijingParts(value);
    return p ? p.year + '-' + p.month + '-' + p.day : '—';
  }

  function formatDateTime(value) {
    var p = beijingParts(value);
    return p ? p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute : '—';
  }

  function encodePath(path) {
    return String(path || '').split('/').map(encodeURIComponent).join('/');
  }

  function pluginZipUrl(plugin, zip) {
    return pluginRawBase + encodeURIComponent(plugin.package) + '/' + encodeURIComponent(zip || '');
  }

  function pluginDirUrl(plugin) {
    return pluginDirBase + encodeURIComponent(plugin.package);
  }

  function colorFor(pkg) {
    var hash = 0;
    String(pkg || '').split('').forEach(function (ch) {
      hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    });
    return COLOR_PAIRS[hash % COLOR_PAIRS.length];
  }

  function monogramFor(plugin) {
    var source = String(plugin.short || plugin.name || plugin.package || '?').trim();
    return source ? source.charAt(0).toUpperCase() : '?';
  }

  function permLabel(perm) {
    if (String(perm).indexOf('net[') === 0) return '限定域名联网';
    return PERMISSION_LABELS[perm] || '插件权限';
  }

  function typeLabel(type) {
    return TYPE_LABELS[type] || type || '工具';
  }

  function compareVersion(a, b) {
    return String(b || '').localeCompare(String(a || ''), undefined, { numeric: true });
  }

  /* ---------- 发行版 ---------- */

  var releasesState = { loaded: false, loading: false };

  function setStat(key, value) {
    document.querySelectorAll('[data-antools-stat="' + key + '"]').forEach(function (el) {
      el.textContent = value;
    });
  }

  function releaseCardHTML(release, index, latestTag) {
    var isLatest = index === 0 || release.tag === latestTag;
    var actions = '';
    if (release.apkUrl) {
      actions += '<a class="btn btn-primary btn-sm" href="' + esc(release.apkUrl) + '" target="_blank" rel="noopener" title="' + esc(release.apkName || '下载 APK') + '">' + icons.download + '下载 APK</a>';
    }
    if (release.sourceUrl) {
      actions += '<a class="btn btn-ghost btn-sm" href="' + esc(release.sourceUrl) + '" target="_blank" rel="noopener">' + icons.download + '源码</a>';
    }
    if (release.releaseUrl) {
      actions += '<a class="btn btn-ghost btn-sm" href="' + esc(release.releaseUrl) + '" target="_blank" rel="noopener">说明' + icons.external + '</a>';
    }
    return (
      '<article class="release-card' + (isLatest ? ' is-latest' : '') + '" data-reveal style="--reveal-delay:' + index * 60 + 'ms">' +
        '<div class="release-top">' +
          '<span class="release-badge">' + (isLatest ? '最新版' : '历史版本') + '</span>' +
          '<span class="release-code">' + (release.code != null ? 'versionCode ' + esc(release.code) : esc(release.tag || '')) + '</span>' +
        '</div>' +
        '<h3>' + esc(release.name || release.tag || '') + '</h3>' +
        '<span class="release-date">' + icons.clock + formatDateTime(release.publishedAt) + '</span>' +
        (release.summary ? '<p class="release-summary">' + esc(release.summary) + '</p>' : '') +
        (actions ? '<div class="release-actions">' + actions + '</div>' : '') +
      '</article>'
    );
  }

  function renderReleases(payload) {
    var grid = document.getElementById('releaseGrid');
    var status = document.getElementById('releaseStatus');
    if (!grid) return;
    var releases = payload && Array.isArray(payload.releases) ? payload.releases : [];
    if (!releases.length) {
      if (status) {
        status.hidden = false;
        status.className = 'antools-state';
        status.innerHTML = '<strong>暂无发行版数据</strong><span>Sync Plugins 工作流同步后会自动出现在这里。</span>';
      }
      grid.hidden = true;
      return;
    }
    if (status) status.hidden = true;
    grid.hidden = false;
    var latestTag = payload.latest && payload.latest.name;
    grid.innerHTML = releases.map(function (release, index) {
      return releaseCardHTML(release, index, latestTag);
    }).join('');
    setStat('latest', (payload.latest && payload.latest.name) || releases[0].name || '—');
    setStat('releaseUpdated', formatDate(payload.updatedAt || releases[0].publishedAt));
    UI.observeReveal(grid);
  }

  function renderReleasesError(message) {
    var grid = document.getElementById('releaseGrid');
    var status = document.getElementById('releaseStatus');
    if (grid) grid.hidden = true;
    if (!status) return;
    status.hidden = false;
    status.className = 'antools-state is-error';
    status.innerHTML =
      '<strong>读取发行版失败</strong>' +
      '<span>' + esc(message || '请检查网络后重试，或直接前往 GitHub 查看 Release。') + '</span>' +
      '<div class="antools-state-actions">' +
        '<button class="btn btn-ghost btn-sm" type="button" data-retry-releases>重试</button>' +
        '<a class="btn btn-ghost btn-sm" href="' + esc(harnessRepo + '/releases') + '" target="_blank" rel="noopener">前往 GitHub Releases' + icons.external + '</a>' +
      '</div>';
  }

  function loadReleases() {
    if (releasesState.loading) return;
    releasesState.loading = true;
    var status = document.getElementById('releaseStatus');
    if (status) {
      status.hidden = false;
      status.className = 'antools-state';
      status.innerHTML = '<strong>正在读取最新发行版…</strong><span>数据来自本站同步的 plugins/releases.json。</span>';
    }
    safeFetchJson(releasesFile)
      .then(function (payload) {
        releasesState.loaded = true;
        releasesState.loading = false;
        renderReleases(payload);
      })
      .catch(function (error) {
        releasesState.loading = false;
        renderReleasesError(error && error.message);
      });
  }

  /* ---------- 插件列表 ---------- */

  var pluginState = {
    loaded: false,
    loading: false,
    all: [],
    query: '',
    type: 'all',
    sort: 'updated-desc',
  };

  function normalizePlugin(detail, entry) {
    var plugin = detail && typeof detail === 'object' ? detail : {
      name: (entry && entry.name) || '',
      author: (entry && entry.author) || '',
      package: (entry && entry.package) || '',
      version: '—',
      brief: '',
      desc: '插件详情暂未同步，请稍后重试。',
      versions: [],
    };
    plugin.package = plugin.package || (entry && entry.package) || '';
    plugin.name = plugin.name || (entry && entry.name) || plugin.package;
    plugin.author = plugin.author || (entry && entry.author) || '';
    plugin.versions = Array.isArray(plugin.versions) ? plugin.versions.slice() : [];
    plugin.permissions = Array.isArray(plugin.permissions) ? plugin.permissions : [];
    return plugin;
  }

  function pluginSignature(list) {
    return JSON.stringify((list || []).map(function (plugin) {
      return {
        package: plugin.package || '',
        version: plugin.version || '',
        updatetime: plugin.updatetime || '',
        zip: plugin.zip || '',
        size: plugin.size || 0,
        versions: (plugin.versions || []).map(function (ver) {
          return [ver.version || '', ver.zip || '', ver.size || 0, ver.updatetime || ''];
        }),
      };
    }).sort(function (a, b) {
      return String(a.package).localeCompare(String(b.package));
    }));
  }

  function loadRemotePlugins() {
    var stamp = '?t=' + Date.now();
    return safeFetchJson(pluginRawBase + 'index.json' + stamp, 6000).then(function (index) {
      if (!Array.isArray(index) || !index.length) throw new Error('插件仓库索引为空');
      return Promise.all(index.map(function (entry) {
        var pkg = entry && entry.package;
        if (!pkg) return Promise.resolve(null);
        return safeFetchJson(pluginRawBase + encodeURIComponent(pkg) + '/plugin.json' + stamp, 6000)
          .then(function (detail) { return normalizePlugin(detail, entry); })
          .catch(function () { return normalizePlugin(null, entry); });
      }));
    }).then(function (list) {
      return list.filter(Boolean);
    });
  }

  function refreshPluginsFromSource() {
    if (pluginState.liveChecking) return;
    pluginState.liveChecking = true;
    loadRemotePlugins()
      .then(function (live) {
        pluginState.liveChecking = false;
        if (!live.length || pluginSignature(live) === pluginSignature(pluginState.all)) return;
        pluginState.all = live;
        pluginState.loaded = true;
        renderPlugins();
        updatePluginStats();
        refreshPluginsFromSource();
      })
      .catch(function () {
        pluginState.liveChecking = false;
      });
  }

  function loadPlugins() {
    if (pluginState.loading) return;
    pluginState.loading = true;
    var status = document.getElementById('pluginStatus');
    var grid = document.getElementById('pluginGrid');
    if (status) {
      status.hidden = false;
      status.className = 'antools-state';
      status.innerHTML = '<strong>正在读取插件索引…</strong><span>数据来自本站 plugins/ 目录，并会向 AnTools-Plugins 仓库校验最新版本。</span>';
    }
    if (grid) grid.hidden = true;

    safeFetchJson(pluginsIndex)
      .then(function (index) {
        if (!Array.isArray(index)) throw new Error('plugins/index.json 格式不正确');
        if (!index.length) {
          pluginState.loading = false;
          pluginState.loaded = true;
          pluginState.all = [];
          if (status) {
            status.hidden = false;
            status.className = 'antools-state';
            status.innerHTML =
              '<strong>暂无插件</strong>' +
              '<span>AnTools-Plugins 仓库发布插件后，Sync Plugins 工作流会把索引同步到这里。</span>' +
              '<div class="antools-state-actions"><a class="btn btn-ghost btn-sm" href="' + esc(pluginRepo) + '" target="_blank" rel="noopener">前往插件仓库' + icons.external + '</a></div>';
          }
          updatePluginStats();
          refreshPluginsFromSource();
          return null;
        }
        return Promise.all(index.map(function (entry) {
          var pkg = entry && entry.package;
          if (!pkg) return Promise.resolve(null);
          return safeFetchJson('plugins/' + encodeURIComponent(pkg) + '/plugin.json')
            .then(function (detail) { return normalizePlugin(detail, entry); })
            .catch(function () { return normalizePlugin(null, entry); });
        }));
      })
      .then(function (list) {
        if (list === null) return;
        pluginState.all = list.filter(Boolean);
        pluginState.loaded = true;
        pluginState.loading = false;
        initPluginControls();
        renderPlugins();
        updatePluginStats();
      })
      .catch(function (error) {
        pluginState.loading = false;
        if (grid) grid.hidden = true;
        if (status) {
          status.hidden = false;
          status.className = 'antools-state is-error';
          status.innerHTML =
            '<strong>读取插件索引失败</strong>' +
            '<span>' + esc((error && error.message) || '请检查网络后重试。') + '</span>' +
            '<div class="antools-state-actions">' +
              '<button class="btn btn-ghost btn-sm" type="button" data-retry-plugins>重试</button>' +
              '<a class="btn btn-ghost btn-sm" href="' + esc(pluginRepo) + '" target="_blank" rel="noopener">前往插件仓库' + icons.external + '</a>' +
            '</div>';
        }
      });
  }

  function updatePluginStats() {
    var count = pluginState.all.length;
    setStat('plugins', String(count));
    var versionCount = pluginState.all.reduce(function (sum, plugin) {
      return sum + (plugin.versions ? plugin.versions.length : 1);
    }, 0);
    setStat('pluginVersions', String(versionCount));
  }

  function pluginTypes() {
    var counts = {};
    pluginState.all.forEach(function (plugin) {
      var type = plugin.type || 'tool';
      counts[type] = (counts[type] || 0) + 1;
    });
    return counts;
  }

  function renderTypePills() {
    var el = document.getElementById('pluginPills');
    if (!el) return;
    var counts = pluginTypes();
    var total = pluginState.all.length;
    var html = '<button class="pill' + (pluginState.type === 'all' ? ' is-active' : '') + '" type="button" data-plugin-type="all" aria-pressed="' + (pluginState.type === 'all') + '">全部 <span class="pill-count">' + total + '</span></button>';
    Object.keys(counts).forEach(function (type) {
      var active = pluginState.type === type;
      html += '<button class="pill' + (active ? ' is-active' : '') + '" type="button" data-plugin-type="' + esc(type) + '" aria-pressed="' + active + '">' +
        esc(typeLabel(type)) + ' <span class="pill-count">' + counts[type] + '</span></button>';
    });
    el.innerHTML = html;
  }

  function filteredPlugins() {
    var query = pluginState.query.toLowerCase();
    var list = pluginState.all.filter(function (plugin) {
      if (pluginState.type !== 'all' && (plugin.type || 'tool') !== pluginState.type) return false;
      if (!query) return true;
      var haystack = [
        plugin.name,
        plugin.short,
        plugin.package,
        plugin.author,
        plugin.brief,
        plugin.desc,
        plugin.version,
        typeLabel(plugin.type),
        plugin.permissions.join(' '),
      ].join(' ').toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    list.sort(function (a, b) {
      if (pluginState.sort === 'name-asc') {
        return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
      }
      if (pluginState.sort === 'versions-desc') {
        var diff = (b.versions ? b.versions.length : 0) - (a.versions ? a.versions.length : 0);
        if (diff !== 0) return diff;
      }
      if (pluginState.sort === 'size-asc') {
        var sizeDiff = Number(a.size || 0) - Number(b.size || 0);
        if (sizeDiff !== 0) return sizeDiff;
      }
      var byTime = String(b.updatetime || '').localeCompare(String(a.updatetime || ''));
      if (byTime !== 0) return byTime;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });
    return list;
  }

  function pluginMetaHTML(plugin) {
    var versionsCount = plugin.versions ? plugin.versions.length : 1;
    return (
      '<div class="plugin-facts">' +
        '<span>v' + esc(plugin.version || '—') + '</span>' +
        '<span>' + esc(formatBytes(plugin.size)) + '</span>' +
        '<span>' + esc(versionsCount) + ' 个版本</span>' +
        '<span>minApi ' + esc(plugin.minApi != null ? plugin.minApi : '—') + '</span>' +
        '<span>更新 ' + esc(formatDate(plugin.updatetime)) + '</span>' +
      '</div>'
    );
  }

  function pluginCardHTML(plugin, index) {
    var pair = colorFor(plugin.package);
    var perms = plugin.permissions || [];
    var permHTML = perms.slice(0, 3).map(function (perm) {
      return '<span class="plugin-perm" title="' + esc(permLabel(perm)) + '">' + esc(perm) + '</span>';
    }).join('');
    if (perms.length > 3) {
      permHTML += '<span class="plugin-perm is-more" title="全部 ' + perms.length + ' 项权限，点击详情查看">+' + (perms.length - 3) + '</span>';
    }
    var downloadHref = plugin.zip ? pluginZipUrl(plugin, plugin.zip) : '';
    return (
      '<article class="plugin-card" data-plugin="' + esc(plugin.package) + '" style="--plugin-color:' + pair[0] + ';--plugin-color-2:' + pair[1] + ';" data-reveal>' +
        '<div class="plugin-card-head">' +
          '<span class="plugin-icon" aria-hidden="true">' + esc(monogramFor(plugin)) + '</span>' +
          '<div class="plugin-heading">' +
            '<div class="plugin-name-row">' +
              '<h3>' + esc(plugin.name) + '</h3>' +
              '<span class="plugin-version">v' + esc(plugin.version || '—') + '</span>' +
            '</div>' +
            '<div class="plugin-sub">' + esc(plugin.package) + (plugin.author ? ' · ' + esc(plugin.author) : '') + '</div>' +
          '</div>' +
        '</div>' +
        (plugin.brief ? '<p class="plugin-brief">' + esc(plugin.brief) + '</p>' : '') +
        '<p class="plugin-desc">' + esc(plugin.desc || '暂无介绍') + '</p>' +
        pluginMetaHTML(plugin) +
        (permHTML ? '<div class="plugin-perms" aria-label="权限">' + permHTML + '</div>' : '') +
        '<div class="plugin-card-actions">' +
          (downloadHref ? '<a class="btn btn-primary btn-sm" href="' + esc(downloadHref) + '" target="_blank" rel="noopener">' + icons.download + '下载最新版</a>' : '') +
          '<button class="btn btn-ghost btn-sm" type="button" data-plugin-open="' + esc(plugin.package) + '">详情与版本' + icons.arrow + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderPlugins() {
    var grid = document.getElementById('pluginGrid');
    var status = document.getElementById('pluginStatus');
    var empty = document.getElementById('pluginEmpty');
    var countEl = document.getElementById('pluginResultCount');
    var resetBtn = document.getElementById('pluginReset');
    if (!grid || !countEl) return;

    var list = filteredPlugins();
    grid.innerHTML = list.map(function (plugin, index) {
      return pluginCardHTML(plugin, index);
    }).join('');
    grid.hidden = list.length === 0;
    if (empty) empty.hidden = list.length !== 0;
    if (status) status.hidden = true;

    if (list.length === pluginState.all.length) {
      countEl.innerHTML = '共 <strong>' + pluginState.all.length + '</strong> 个插件';
    } else {
      countEl.innerHTML = '显示 <strong>' + list.length + '</strong> / ' + pluginState.all.length + ' 个插件';
    }
    if (resetBtn) {
      resetBtn.hidden = !(pluginState.query || pluginState.type !== 'all' || pluginState.sort !== 'updated-desc');
    }
    UI.observeReveal(grid);
  }

  function syncPluginUrl() {
    if (!window.history || !window.history.replaceState) return;
    var url = new URL(window.location.href);
    if (pluginState.query) url.searchParams.set('q', pluginState.query);
    else url.searchParams.delete('q');
    if (pluginState.type !== 'all') url.searchParams.set('type', pluginState.type);
    else url.searchParams.delete('type');
    if (pluginState.sort !== 'updated-desc') url.searchParams.set('sort', pluginState.sort);
    else url.searchParams.delete('sort');
    window.history.replaceState(null, '', url.pathname + url.search + (url.hash || ''));
  }

  function readPluginUrl() {
    var params = new URLSearchParams(window.location.search);
    pluginState.query = params.get('q') || '';
    pluginState.type = params.get('type') || 'all';
    var sort = params.get('sort');
    if (sort && ['updated-desc', 'name-asc', 'versions-desc', 'size-asc'].indexOf(sort) !== -1) {
      pluginState.sort = sort;
    }
    var input = document.getElementById('pluginSearch');
    var box = document.getElementById('pluginSearchBox');
    var select = document.getElementById('pluginSort');
    if (input && pluginState.query) input.value = pluginState.query;
    if (box && input && input.value) box.classList.add('has-value');
    if (select) select.value = pluginState.sort;
  }

  var pluginControlsReady = false;

  function initPluginControls() {
    var searchInput = document.getElementById('pluginSearch');
    var searchBox = document.getElementById('pluginSearchBox');
    var searchClear = document.getElementById('pluginSearchClear');
    var sortSelect = document.getElementById('pluginSort');
    var pillsEl = document.getElementById('pluginPills');
    var resetBtn = document.getElementById('pluginReset');

    readPluginUrl();
    renderTypePills();

    if (pluginControlsReady) return;
    pluginControlsReady = true;

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        pluginState.query = searchInput.value.trim();
        if (searchBox) searchBox.classList.toggle('has-value', searchInput.value.length > 0);
        renderPlugins();
        syncPluginUrl();
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        if (!searchInput) return;
        searchInput.value = '';
        pluginState.query = '';
        if (searchBox) searchBox.classList.remove('has-value');
        searchInput.focus();
        renderPlugins();
        syncPluginUrl();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        pluginState.sort = sortSelect.value;
        renderPlugins();
        syncPluginUrl();
      });
    }

    if (pillsEl) {
      pillsEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button[data-plugin-type]') : null;
        if (!btn) return;
        pluginState.type = btn.getAttribute('data-plugin-type') || 'all';
        renderTypePills();
        renderPlugins();
        syncPluginUrl();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        pluginState.query = '';
        pluginState.type = 'all';
        pluginState.sort = 'updated-desc';
        if (searchInput) searchInput.value = '';
        if (searchBox) searchBox.classList.remove('has-value');
        if (sortSelect) sortSelect.value = 'updated-desc';
        renderTypePills();
        renderPlugins();
        syncPluginUrl();
      });
    }
  }

  /* ---------- 插件详情弹窗 ---------- */

  var modal = null;
  var modalPreviousFocus = null;
  var modalScrollY = 0;

  function versionRowsHTML(plugin) {
    var versions = plugin.versions && plugin.versions.length ? plugin.versions : [];
    if (!versions.length) {
      if (!plugin.zip) return '<p class="modal-desc">暂无版本信息。</p>';
      versions = [{ version: plugin.version, zip: plugin.zip, size: plugin.size, updatetime: plugin.updatetime }];
    }
    return versions.map(function (ver, index) {
      return (
        '<div class="modal-version">' +
          '<div class="modal-version-main">' +
            '<div class="modal-version-name">v' + esc(ver.version || '—') +
              (index === 0 ? '<span class="modal-version-badge">最新</span>' : '') +
            '</div>' +
            '<div class="modal-version-meta">' + esc(formatDateTime(ver.updatetime)) + ' · ' + esc(formatBytes(ver.size)) + '</div>' +
          '</div>' +
          (ver.zip ? '<a class="btn btn-ghost btn-sm" href="' + esc(pluginZipUrl(plugin, ver.zip)) + '" target="_blank" rel="noopener">' + icons.download + '下载</a>' : '') +
        '</div>'
      );
    }).join('');
  }

  function modalHTML(plugin) {
    var pair = colorFor(plugin.package);
    var perms = plugin.permissions || [];
    var permsHTML = perms.length
      ? '<div class="modal-perms">' + perms.map(function (perm) {
          return '<span class="plugin-perm" title="' + esc(permLabel(perm)) + '">' + esc(perm) + ' · ' + esc(permLabel(perm)) + '</span>';
        }).join('') + '</div>'
      : '<p class="modal-desc">未声明额外权限。</p>';
    var accept = plugin.accept ? esc(plugin.accept) : '—';
    var latestZip = plugin.zip || (plugin.versions && plugin.versions[0] && plugin.versions[0].zip) || '';
    return (
      '<div class="plugin-modal-backdrop" data-modal-close></div>' +
      '<div class="plugin-modal-panel" role="dialog" aria-modal="true" aria-labelledby="pluginModalTitle">' +
        '<button class="plugin-modal-close" type="button" data-modal-close aria-label="关闭详情">×</button>' +
        '<div class="modal-head">' +
          '<span class="plugin-icon" style="--plugin-color:' + pair[0] + ';--plugin-color-2:' + pair[1] + ';" aria-hidden="true">' + esc(monogramFor(plugin)) + '</span>' +
          '<div>' +
            '<h3 class="modal-title" id="pluginModalTitle">' + esc(plugin.name) + ' <span class="plugin-version">v' + esc(plugin.version || '—') + '</span></h3>' +
            '<div class="modal-sub">' + esc(plugin.package) + (plugin.author ? ' · ' + esc(plugin.author) : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="modal-section">' +
          '<h4>插件介绍</h4>' +
          '<p class="modal-desc">' + esc(plugin.desc || plugin.brief || '暂无介绍。') + '</p>' +
        '</div>' +
        '<div class="modal-section">' +
          '<h4>基本信息</h4>' +
          '<dl class="modal-meta">' +
            '<div class="modal-meta-item"><dt>类型</dt><dd>' + esc(typeLabel(plugin.type)) + '（' + esc(plugin.type || 'tool') + '）</dd></div>' +
            '<div class="modal-meta-item"><dt>作者</dt><dd>' + esc(plugin.author || '—') + '</dd></div>' +
            '<div class="modal-meta-item"><dt>包名</dt><dd>' + esc(plugin.package) + '</dd></div>' +
            '<div class="modal-meta-item"><dt>最低 API</dt><dd>' + esc(plugin.minApi != null ? plugin.minApi : '—') + '</dd></div>' +
            '<div class="modal-meta-item"><dt>最新版本</dt><dd>v' + esc(plugin.version || '—') + ' · ' + esc(formatBytes(plugin.size)) + '</dd></div>' +
            '<div class="modal-meta-item"><dt>更新时间（北京时间）</dt><dd>' + esc(formatDateTime(plugin.updatetime)) + '</dd></div>' +
            '<div class="modal-meta-item"><dt>首次上传</dt><dd>' + esc(formatDateTime(plugin.uploadtime)) + '</dd></div>' +
            '<div class="modal-meta-item"><dt>接收分享</dt><dd>' + accept + '</dd></div>' +
          '</dl>' +
        '</div>' +
        '<div class="modal-section">' +
          '<h4>权限声明</h4>' +
          permsHTML +
        '</div>' +
        '<div class="modal-section">' +
          '<h4>历史版本（' + (plugin.versions ? plugin.versions.length : 1) + '）</h4>' +
          '<div class="modal-versions">' + versionRowsHTML(plugin) + '</div>' +
        '</div>' +
        '<div class="modal-actions">' +
          (latestZip ? '<a class="btn btn-primary btn-sm" href="' + esc(pluginZipUrl(plugin, latestZip)) + '" target="_blank" rel="noopener">' + icons.download + '下载最新版</a>' : '') +
          '<a class="btn btn-ghost btn-sm" href="' + esc(pluginDirUrl(plugin)) + '" target="_blank" rel="noopener">GitHub 插件目录' + icons.external + '</a>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-modal-close>关闭</button>' +
        '</div>' +
        '<div class="modal-section modal-comments">' +
          '<h4>插件评论</h4>' +
          '<p class="modal-comment-note">每个插件拥有独立的评论区。登录 GitHub 账号后即可留言、回复或点赞，评论保存在公开的 GitHub Discussions 仓库。</p>' +
          '<div class="plugin-comments" data-comments data-comment-compact data-comment-key="antools/' + esc(plugin.package) + '"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function focusWithoutScroll(el) {
    if (!el || !el.focus) return;
    try {
      el.focus({ preventScroll: true });
    } catch (e) {
      el.focus();
    }
  }

  function openPluginModal(pkg) {
    var plugin = pluginState.all.filter(function (item) { return item.package === pkg; })[0];
    if (!plugin || !modal) return;
    modalPreviousFocus = document.activeElement;
    modalScrollY = window.scrollY || window.pageYOffset || 0;
    modal.innerHTML = modalHTML(plugin);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var closeBtn = modal.querySelector('.plugin-modal-close');
    focusWithoutScroll(closeBtn);
    var panel = modal.querySelector('.plugin-modal-panel');
    if (panel) panel.scrollTop = 0;
    if (window.SiteComments && window.SiteComments.mountAll) window.SiteComments.mountAll();
  }

  function closePluginModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    if (window.SiteComments && window.SiteComments.restoreParked) window.SiteComments.restoreParked();
    document.body.classList.remove('modal-open');
    focusWithoutScroll(modalPreviousFocus);
    modalPreviousFocus = null;
    var html = document.documentElement;
    var previousBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, modalScrollY);
    html.style.scrollBehavior = previousBehavior;
  }

  function initModal() {
    modal = document.getElementById('pluginModal');
    if (!modal) return;
    document.addEventListener('click', function (e) {
      var opener = e.target.closest ? e.target.closest('[data-plugin-open]') : null;
      if (opener) {
        openPluginModal(opener.getAttribute('data-plugin-open'));
        return;
      }
      if (e.target.closest && e.target.closest('[data-modal-close]')) closePluginModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closePluginModal();
    });
  }

  /* ---------- 初始化 ---------- */

  function init() {
    if (document.body.getAttribute('data-page') !== 'antools') return;
    initModal();
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-retry-releases]')) loadReleases();
      if (e.target.closest && e.target.closest('[data-retry-plugins]')) loadPlugins();
    });
    loadReleases();
    loadPlugins();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
