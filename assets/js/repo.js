/* 仓库详情页渲染：根据 ?name= 从 SITE_DATA 中读取并展示 */
(function () {
  'use strict';

  var README_CANDIDATES = ['README.md', 'readme.md', 'README', 'README.markdown', 'readme.markdown'];

  function repoCoordinates(repo) {
    var value = repo.repoUrl || '';
    try {
      var url = new URL(value);
      var parts = url.pathname.replace(/^\/+|\/+$/g, '').split('/');
      if (parts.length >= 2) {
        return { owner: parts[0], name: parts[1].replace(/\.git$/, '') };
      }
    } catch (e) {}
    var site = (window.SITE_DATA && window.SITE_DATA.site) || {};
    return { owner: repo.owner || site.owner || 'LiueCreater', name: repo.name };
  }

  function encodePath(path) {
    return String(path || '').split('/').map(encodeURIComponent).join('/');
  }

  function fetchText(url, timeoutMs) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs || 12000) : null;
    var options = { cache: 'no-store' };
    if (controller) options.signal = controller.signal;
    return fetch(url, options).then(function (res) {
      if (timer) clearTimeout(timer);
      return res;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function loadReadmeFile(files, index, rawBase) {
    if (index >= files.length) return Promise.resolve(null);
    var file = files[index];
    return fetchText(rawBase + encodePath(file)).then(function (res) {
      if (res.status === 404) return loadReadmeFile(files, index + 1, rawBase);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text().then(function (text) {
        return { text: text, file: file };
      });
    });
  }

  function slugifyHeading(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^\w\u3400-\u9fff-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  }

  function addHeadingAnchors(root) {
    var used = {};
    var headings = root.querySelectorAll('h1, h2, h3, h4, h5, h6');
    for (var i = 0; i < headings.length; i++) {
      var heading = headings[i];
      var base = heading.id || slugifyHeading(heading.textContent);
      var id = base;
      if (used[id]) {
        used[base] += 1;
        id = base + '-' + used[base];
      } else {
        used[base] = 1;
      }
      heading.id = id;
    }
  }

  var README_LIB_ASSETS = {
    marked: 'assets/js/vendor/marked.min.js',
    purify: 'assets/js/vendor/purify.min.js',
  };

  function readmeLibsReady() {
    return !!(window.marked && window.marked.parse && window.DOMPurify);
  }

  function injectScript(src, attempt) {
    return new Promise(function (resolve) {
      var script = document.createElement('script');
      script.src = src + '?retry=' + Date.now() + '-' + attempt;
      script.async = true;
      script.onload = function () { resolve(true); };
      script.onerror = function () {
        if (script.parentNode) script.parentNode.removeChild(script);
        if (attempt >= 2) {
          resolve(false);
          return;
        }
        setTimeout(function () {
          injectScript(src, attempt + 1).then(resolve);
        }, 500 * (attempt + 1));
      };
      document.head.appendChild(script);
    });
  }

  function ensureReadmeLibs() {
    var tasks = [];
    if (!(window.marked && window.marked.parse)) tasks.push(README_LIB_ASSETS.marked);
    if (!window.DOMPurify) tasks.push(README_LIB_ASSETS.purify);
    if (!tasks.length) return Promise.resolve(true);
    return tasks.reduce(function (chain, asset) {
      return chain.then(function (ok) {
        if (ok === false) return false;
        return injectScript(new URL(asset, document.baseURI).href, 0);
      });
    }, Promise.resolve(true)).then(function () {
      return readmeLibsReady();
    });
  }

  function normalizeAssetKey(value) {
    var key = String(value || '').trim();
    try { key = decodeURIComponent(key); } catch (e) {}
    while (key.indexOf('./') === 0) key = key.slice(2);
    return key;
  }

  function lookupLocalAsset(src, imageMap) {
    if (!imageMap) return '';
    var decoded = src;
    try { decoded = decodeURIComponent(src); } catch (e) {}
    var noHash = src.split('#')[0].split('?')[0];
    var candidates = [src, decoded, noHash, normalizeAssetKey(noHash), normalizeAssetKey(src), normalizeAssetKey(decoded)];
    for (var i = 0; i < candidates.length; i++) {
      var value = imageMap[candidates[i]];
      if (typeof value === 'string' && value) return value;
    }
    return '';
  }

  function resolveReadmeUrls(root, blobDocBase, rawDocBase, imageMap) {
    function absoluteOrKeep(value) {
      if (!value || /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return value;
      try {
        return new URL(value, blobDocBase).href;
      } catch (e) {
        return value;
      }
    }

    function resolveImageSource(src) {
      var local = lookupLocalAsset(src, imageMap);
      if (local) {
        try {
          return { value: new URL(encodePath(local), document.baseURI).href, local: true };
        } catch (e) {}
      }
      if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) return { value: src, local: false };
      try {
        return { value: new URL(src, rawDocBase).href, local: false };
      } catch (e) {
        return { value: src, local: false };
      }
    }

    var links = root.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var href = link.getAttribute('href') || '';
      if (/^#/.test(href)) continue;
      link.setAttribute('href', absoluteOrKeep(href));
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    }

    var images = root.querySelectorAll('img[src]');
    for (var j = 0; j < images.length; j++) {
      var img = images[j];
      var src = img.getAttribute('src') || '';
      var resolved = resolveImageSource(src);
      if (resolved.value !== src) img.setAttribute('src', resolved.value);
      if (resolved.local) {
        img.removeAttribute('referrerpolicy');
      } else {
        img.setAttribute('referrerpolicy', 'no-referrer');
      }
      img.setAttribute('loading', 'lazy');
      img.setAttribute('decoding', 'async');
    }

    var sources = root.querySelectorAll('source[srcset]');
    for (var k = 0; k < sources.length; k++) {
      var source = sources[k];
      var srcset = source.getAttribute('srcset') || '';
      var parts = srcset.split(',');
      for (var p = 0; p < parts.length; p++) {
        var tokens = parts[p].trim().split(/\s+/);
        if (!tokens[0]) continue;
        var parsed = resolveImageSource(tokens[0]);
        tokens[0] = parsed.value;
        parts[p] = tokens.join(' ');
      }
      source.setAttribute('srcset', parts.join(', '));
    }
  }

  function initReadme(repo, detail) {
    if (repo.readme === false) return;
    var box = detail.querySelector('#repoReadme');
    if (!box) return;
    var coords = repoCoordinates(repo);
    var site = (window.SITE_DATA && window.SITE_DATA.site) || {};
    var branch = repo.branch || site.branch || 'main';
    var sourceLink = detail.querySelector('#repoReadmeSource');
    var files = Array.isArray(repo.readme)
      ? repo.readme.slice()
      : (repo.readme ? [repo.readme] : README_CANDIDATES.slice());
    var libsRetrying = false;

    function badgeLink() {
      return '<a class="btn btn-ghost btn-sm" href="' + (repo.repoUrl || '#') + '#readme" target="_blank" rel="noopener">在 GitHub 查看 ↗</a>';
    }

    function showMissing() {
      box.innerHTML =
        '<div class="readme-state">' +
          '<strong>暂未找到 README</strong>' +
          '<span>该仓库根目录下没有可显示的 README 文件。</span>' +
          '<div class="readme-state-actions">' + badgeLink() + '</div>' +
        '</div>';
    }

    function showError(message) {
      box.innerHTML =
        '<div class="readme-state readme-error">' +
          '<strong>暂时无法读取 README</strong>' +
          '<span>' + (window.SiteUI ? window.SiteUI.escapeHtml(message || '请检查网络连接后再试。') : '请检查网络连接后再试。') + '</span>' +
          '<div class="readme-state-actions">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-readme-retry>重新加载</button>' +
            badgeLink() +
          '</div>' +
        '</div>';
      var retry = box.querySelector('[data-readme-retry]');
      if (retry) retry.addEventListener('click', load);
    }

    function renderReadme(result, activeBranch, imageMap) {
      var rawBase = 'https://raw.githubusercontent.com/' + coords.owner + '/' + coords.name + '/' + activeBranch + '/';
      var blobBase = 'https://github.com/' + coords.owner + '/' + coords.name + '/blob/' + activeBranch + '/';
      if (sourceLink && result.file) sourceLink.setAttribute('href', blobBase + encodePath(result.file));
      if (!result.text || !result.text.trim()) {
        box.innerHTML =
          '<div class="readme-state">' +
            '<strong>README 暂无内容</strong>' +
            '<span>仓库中的 README 文件目前为空。</span>' +
            '<div class="readme-state-actions">' + badgeLink() + '</div>' +
          '</div>';
        return;
      }
      if (!readmeLibsReady()) {
        if (libsRetrying) {
          showError('Markdown 渲染组件加载失败，请刷新页面重试。');
          return;
        }
        libsRetrying = true;
        box.innerHTML = '<div class="readme-state readme-loading">正在加载 README 渲染组件…</div>';
        ensureReadmeLibs().then(function (ok) {
          libsRetrying = false;
          if (!ok) {
            showError('Markdown 渲染组件加载失败，请刷新页面重试。');
            return;
          }
          renderReadme(result, activeBranch, imageMap);
        });
        return;
      }
      var rawHtml;
      try {
        rawHtml = window.marked.parse(result.text, { gfm: true, breaks: false });
      } catch (e) {
        showError('README 内容解析失败。');
        return;
      }
      var safeHtml = window.DOMPurify.sanitize(rawHtml, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ['style', 'script', 'iframe', 'form', 'button'],
      });
      box.innerHTML = safeHtml;
      addHeadingAnchors(box);
      var slash = result.file.lastIndexOf('/');
      var dir = slash >= 0 ? result.file.slice(0, slash + 1) : '';
      resolveReadmeUrls(box, blobBase + encodePath(dir), rawBase + encodePath(dir), imageMap);
    }

    function loadFromRaw() {
      var rawBase = 'https://raw.githubusercontent.com/' + coords.owner + '/' + coords.name + '/' + branch + '/';
      box.innerHTML = '<div class="readme-state readme-loading">正在读取 README…</div>';
      return loadReadmeFile(files, 0, rawBase).then(function (result) {
        if (!result) {
          showMissing();
          return;
        }
        renderReadme(result, branch, null);
      }).catch(function (err) {
        showError(err && err.name === 'AbortError' ? '请求超时，请稍后重试。' : '请检查网络连接后再试。');
      });
    }

    function fetchSiteDoc(attempt) {
      var url = new URL('assets/data/readmes.json?v=' + Date.now(), document.baseURI).href;
      return fetchText(url, 10000).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).catch(function (err) {
        if (attempt >= 2) throw err;
        return new Promise(function (resolve) {
          setTimeout(resolve, 450 * (attempt + 1));
        }).then(function () {
          return fetchSiteDoc(attempt + 1);
        });
      });
    }

    function loadFromSite() {
      return fetchSiteDoc(0).then(function (doc) {
        var entry = doc && doc.repos && doc.repos[repo.name];
        if (!entry || typeof entry.markdown !== 'string') return false;
        if (entry.status === 'missing') {
          showMissing();
          return true;
        }
        if (entry.status === 'disabled') return true;
        renderReadme(
          { text: entry.markdown, file: entry.file || files[0] || 'README.md' },
          entry.branch || branch,
          entry.images || null
        );
        return true;
      });
    }

    function load() {
      box.innerHTML = '<div class="readme-state readme-loading">正在读取 README…</div>';
      loadFromSite().then(function (handled) {
        if (!handled) return loadFromRaw();
        return null;
      }).catch(function () {
        showError('README 数据暂时不可用，请稍后重试。');
      });
    }

    load();
  }

  function render() {
    var detail = document.getElementById('repoDetail');
    var breadcrumb = document.getElementById('breadcrumb');
    if (!detail || !window.SiteUI) return;

    var ui = window.SiteUI;
    var repos = ui.repos || [];
    var params = new URLSearchParams(window.location.search);
    var name = params.get('name') || '';
    var repo = null;
    for (var i = 0; i < repos.length; i++) {
      if (repos[i].name === name) {
        repo = repos[i];
        break;
      }
    }

    if (!repo) {
      document.title = '未找到仓库 · Liue';
      if (breadcrumb) {
        breadcrumb.innerHTML =
          '<a href="index.html">首页</a><span class="sep">/</span>' +
          '<a href="repositories.html">仓库</a><span class="sep">/</span>' +
          '<span class="current">未找到</span>';
      }
      detail.innerHTML =
        '<section class="missing-state">' +
          '<p class="missing-code" aria-hidden="true">404</p>' +
          '<h1>未找到该仓库</h1>' +
          '<p>你访问的仓库可能已更名、设为私有，或者链接有误。</p>' +
          '<div class="missing-actions">' +
            '<a class="btn btn-primary" href="repositories.html">浏览全部仓库</a>' +
            '<a class="btn btn-ghost" href="index.html">返回首页</a>' +
          '</div>' +
        '</section>';
      return;
    }

    var cat = ui.categoryOf(repo);
    var index = repos.indexOf(repo);
    var total = repos.length;
    var prev = repos[(index - 1 + total) % total];
    var next = repos[(index + 1) % total];
    var related = repos.filter(function (item) {
      return item.category === repo.category && item.name !== repo.name;
    }).slice(0, 4);

    var icons = ui.icons;
    var esc = ui.escapeHtml;
    var tagHtml = (repo.tags || []).map(function (tag) {
      return '<span class="tag">' + esc(tag) + '</span>';
    }).join('');

    var introHtml = (repo.intro || [repo.summary || '']).map(function (paragraph) {
      return '<p>' + esc(paragraph) + '</p>';
    }).join('');

    var featuresHtml = (repo.highlights || []).map(function (item) {
      return '<li><span class="feature-check" aria-hidden="true">' + icons.check + '</span><span>' + esc(item) + '</span></li>';
    }).join('');

    var homepageHtml = repo.homepage
      ? '<a class="btn btn-ghost" href="' + esc(repo.homepage) + '" target="_blank" rel="noopener">' +
          icons.link + ' 访问在线站点 ' + icons.external +
        '</a>'
      : '';

    var sideHomepage = repo.homepage
      ? '<a class="side-link" href="' + esc(repo.homepage) + '" target="_blank" rel="noopener">' +
          '<span class="side-link-main">' + icons.link + '<span>在线站点</span></span>' + icons.external +
        '</a>'
      : '';

    var relatedHtml = related.length
      ? '<div class="side-card" data-reveal>' +
          '<h3>同分类仓库</h3>' +
          related.map(function (item) {
            return '<a class="related-repo" href="' + ui.repoHref(item) + '"><span>' + esc(item.name) + '</span><span aria-hidden="true">→</span></a>';
          }).join('') +
        '</div>'
      : '';

    document.title = repo.name + ' · Liue';
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', repo.summary || repo.name);

    if (breadcrumb) {
      breadcrumb.innerHTML =
        '<a href="index.html">首页</a><span class="sep">/</span>' +
        '<a href="repositories.html">仓库</a><span class="sep">/</span>' +
        '<a href="' + ui.categoryHref(repo.category) + '">' + esc(cat.name) + '</a>' +
        '<span class="sep">/</span><span class="current">' + esc(repo.name) + '</span>';
    }

    detail.innerHTML =
      '<section class="detail-hero" data-cat="' + esc(repo.category) + '">' +
        '<div class="detail-head">' +
          '<div class="detail-title-row">' +
            '<span class="repo-badge">' + esc(cat.name) + '</span>' +
          '</div>' +
          '<h1 class="detail-title">' + esc(repo.name) + '</h1>' +
          '<p class="detail-summary">' + esc(repo.summary || '') + '</p>' +
          '<div class="detail-actions">' +
            '<a class="btn btn-primary" href="' + esc(repo.repoUrl) + '" target="_blank" rel="noopener">' +
              icons.github + ' 在 GitHub 查看源码 ' + icons.external +
            '</a>' +
            homepageHtml +
          '</div>' +
          '<div class="meta-grid">' +
            '<div class="meta-item">' +
              '<div class="meta-label">Language</div>' +
              '<div class="meta-value"><span class="lang-dot"' + (repo.languageColor ? ' style="--dot-color:' + esc(repo.languageColor) + '"' : '') + '></span>' + esc(repo.language || '—') + '</div>' +
            '</div>' +
            '<div class="meta-item">' +
              '<div class="meta-label">Updated</div>' +
              '<div class="meta-value">' + esc(repo.updatedAt || '—') + '</div>' +
            '</div>' +
            '<div class="meta-item">' +
              '<div class="meta-label">License</div>' +
              '<div class="meta-value">' + esc(repo.license || '未标注') + '</div>' +
            '</div>' +
            '<div class="meta-item">' +
              '<div class="meta-label">Stars</div>' +
              '<div class="meta-value">' + icons.star + ' ' + Number(repo.stars || 0) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="detail-layout">' +
        '<div class="detail-main">' +
          '<section class="detail-card" data-cat="' + esc(repo.category) + '" data-reveal>' +
            '<h2><span class="h-bar" aria-hidden="true"></span>项目介绍</h2>' +
            introHtml +
          '</section>' +
          '<section class="detail-card" data-cat="' + esc(repo.category) + '" data-reveal>' +
            '<h2><span class="h-bar" aria-hidden="true"></span>功能要点</h2>' +
            '<ul class="feature-list">' + featuresHtml + '</ul>' +
          '</section>' +
          (tagHtml
            ? '<section class="detail-card" data-cat="' + esc(repo.category) + '" data-reveal>' +
                '<h2><span class="h-bar" aria-hidden="true"></span>标签</h2>' +
                '<div class="tag-list">' + tagHtml + '</div>' +
              '</section>'
            : '') +
          (repo.readme === false
            ? ''
            : '<section class="detail-card readme-card" id="readme" data-cat="' + esc(repo.category) + '" data-reveal>' +
                '<div class="readme-head">' +
                  '<h2><span class="h-bar" aria-hidden="true"></span>README</h2>' +
                  '<a class="readme-source" id="repoReadmeSource" href="' + esc(repo.repoUrl) + '#readme" target="_blank" rel="noopener">在 GitHub 查看 README ' + icons.external + '</a>' +
                '</div>' +
                '<div class="readme-body markdown-body" id="repoReadme" aria-live="polite">' +
                  '<div class="readme-state readme-loading">正在读取 README…</div>' +
                '</div>' +
              '</section>') +
        '</div>' +

        '<aside class="detail-side">' +
          '<div class="side-card" data-reveal>' +
            '<h3>Repository</h3>' +
            '<a class="side-link" href="' + esc(repo.repoUrl) + '" target="_blank" rel="noopener">' +
              '<span class="side-link-main">' + icons.github + '<span>GitHub 源码</span></span>' + icons.external +
            '</a>' +
            sideHomepage +
            (repo.readme === false
              ? ''
              : '<a class="side-link" href="#readme">' +
                  '<span class="side-link-main">' + icons.link + '<span>README 文档</span></span>' + icons.arrowSmall +
                '</a>') +
            '<a class="side-link" href="' + ui.categoryHref(repo.category) + '">' +
              '<span class="side-link-main">' + icons.repo + '<span>' + esc(cat.name) + '</span></span>' + icons.arrowSmall +
            '</a>' +
            '<a class="side-link" href="repositories.html">' +
              '<span class="side-link-main">' + icons.repo + '<span>全部仓库</span></span>' + icons.arrowSmall +
            '</a>' +
          '</div>' +

          '<div class="side-card" data-reveal>' +
            '<h3>Info</h3>' +
            '<div class="side-link">' +
              '<span class="side-link-main">' + icons.star + '<span>Stars</span></span><span>' + Number(repo.stars || 0) + '</span>' +
            '</div>' +
            '<div class="side-link">' +
              '<span class="side-link-main">' + icons.fork + '<span>Forks</span></span><span>' + Number(repo.forks || 0) + '</span>' +
            '</div>' +
            '<div class="side-link">' +
              '<span class="side-link-main">' + icons.clock + '<span>更新于</span></span><span>' + esc(repo.updatedAt || '—') + '</span>' +
            '</div>' +
          '</div>' +

          relatedHtml +
        '</aside>' +
      '</div>' +

      '<nav class="repo-nav" aria-label="切换仓库">' +
        '<a class="repo-nav-link prev" href="' + ui.repoHref(prev) + '">' +
          '<span class="repo-nav-label">← 上一个</span>' +
          '<span class="repo-nav-name">' + esc(prev.name) + '</span>' +
        '</a>' +
        '<a class="repo-nav-link next" href="' + ui.repoHref(next) + '">' +
          '<span class="repo-nav-label">下一个 →</span>' +
          '<span class="repo-nav-name">' + esc(next.name) + '</span>' +
        '</a>' +
      '</nav>';

    ui.observeReveal(detail);
    initReadme(repo, detail);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
