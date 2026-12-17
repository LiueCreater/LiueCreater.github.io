/* 仓库详情页渲染：根据 ?name= 从 SITE_DATA 中读取并展示 */
(function () {
  'use strict';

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
        '</div>' +

        '<aside class="detail-side">' +
          '<div class="side-card" data-reveal>' +
            '<h3>Repository</h3>' +
            '<a class="side-link" href="' + esc(repo.repoUrl) + '" target="_blank" rel="noopener">' +
              '<span class="side-link-main">' + icons.github + '<span>GitHub 源码</span></span>' + icons.external +
            '</a>' +
            sideHomepage +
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
