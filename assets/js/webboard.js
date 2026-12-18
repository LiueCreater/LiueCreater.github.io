/* 首页 WebBoard 最近留言预览：读取本站 assets/data/webboard.json */
(function () {
  'use strict';

  var DATA = (window.SITE_DATA && window.SITE_DATA.giscus) || {};
  var FALLBACK = {
    webboardUrl: 'assets/data/webboard.json',
    discussionsUrl: 'https://github.com/LiueCreater/Discussions/discussions',
    repoUrl: 'https://github.com/LiueCreater/Discussions',
  };
  var CFG = Object.assign({}, FALLBACK, DATA);
  var root = document.getElementById('webboardPreview');
  if (!root) return;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(value) {
    if (!value) return '';
    var date = new Date(value);
    if (isNaN(date.getTime())) return '';
    try {
      return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return value.slice(0, 10);
    }
  }

  function skeleton() {
    root.innerHTML =
      '<div class="webboard-skeleton" aria-hidden="true">' +
        '<span></span><span></span><span></span>' +
      '</div>';
  }

  function noteHTML(message) {
    var author = message.author || {};
    var login = author.login || 'ghost';
    var avatar = author.avatarUrl
      ? '<img class="webboard-avatar" src="' + esc(author.avatarUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer">'
      : '<span class="webboard-avatar is-fallback" aria-hidden="true">' + esc(login.slice(0, 1).toUpperCase()) + '</span>';
    var replyMeta = message.replyCount ? '<span>' + Number(message.replyCount) + ' 条回复</span>' : '<span></span>';
    return (
      '<a class="webboard-note" href="' + esc(message.url || CFG.discussionsUrl) + '" target="_blank" rel="noopener">' +
        '<div class="webboard-note-head">' +
          avatar +
          '<div class="webboard-note-user">' +
            '<span class="webboard-login">' + esc(login) + '</span>' +
            '<span class="webboard-time">' + esc(formatDate(message.createdAt)) + '</span>' +
          '</div>' +
        '</div>' +
        '<p class="webboard-text">' + esc(message.bodyText || '') + '</p>' +
        '<div class="webboard-note-foot">' +
          replyMeta +
          '<span class="webboard-open">查看 ↗</span>' +
        '</div>' +
      '</a>'
    );
  }

  function emptyHTML(title, text) {
    return (
      '<div class="webboard-empty">' +
        '<strong>' + esc(title) + '</strong>' +
        '<span>' + esc(text) + '</span>' +
        '<a class="btn btn-primary" href="webboard.html">进入留言板写留言</a>' +
      '</div>'
    );
  }

  function render(data) {
    var messages = Array.isArray(data && data.messages) ? data.messages.slice(0, 6) : [];
    var total = data && typeof data.totalCount === 'number' ? data.totalCount : messages.length;
    var status = data && data.status ? data.status : 'error';
    var html = '';

    if (messages.length) {
      html += '<div class="webboard-grid">' + messages.map(noteHTML).join('') + '</div>';
    } else if (status === 'not_configured') {
      html += emptyHTML('留言板即将开放', '评论区正在配置中，稍后再来看看，或先前往 GitHub Discussions。');
    } else if (status === 'error' || status === 'stale') {
      html += emptyHTML('留言暂时无法加载', '稍后刷新页面再试试，也可以直接前往 GitHub 查看。');
    } else {
      html += emptyHTML('还没有留言', '来写下第一条留言吧，登录 GitHub 账号即可发布。');
    }

    var meta = '共 ' + total + ' 条留言';
    if (data && data.syncedAt) {
      meta += ' · 最近同步 ' + formatDate(data.syncedAt);
    }
    html +=
      '<div class="webboard-foot">' +
        '<p class="webboard-meta">' +
          esc(meta) +
          ' · <a href="' + esc(CFG.repoUrl) + '" target="_blank" rel="noopener">LiueCreater/Discussions ↗</a>' +
        '</p>' +
        '<div class="webboard-actions">' +
          '<a class="btn btn-primary" href="webboard.html">查看全部留言' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
          '</a>' +
          '<a class="btn btn-ghost" href="' + esc(CFG.discussionsUrl) + '" target="_blank" rel="noopener">GitHub 讨论区 ↗</a>' +
        '</div>' +
      '</div>';

    root.innerHTML = html;
    if (window.SiteUI && window.SiteUI.observeReveal) window.SiteUI.observeReveal(root);
    var countEl = document.querySelector('[data-webboard-count]');
    if (countEl) countEl.textContent = String(total);
  }

  skeleton();

  fetch(CFG.webboardUrl + '?v=' + Date.now(), { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('webboard ' + res.status);
      return res.json();
    })
    .then(render)
    .catch(function () {
      render({ status: 'error', messages: [], totalCount: 0 });
    });
})();