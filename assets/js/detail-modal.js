/* 通用详情弹窗：小游戏 / 工具与小说书架共用，支持滚动锁定与动态挂载 giscus 评论 */
(function () {
  'use strict';

  var modal = null;
  var previousFocus = null;
  var savedScrollY = 0;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function ensureModal() {
    if (modal && document.body.contains(modal)) return modal;
    modal = document.getElementById('siteDetailModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'siteDetailModal';
      modal.className = 'site-modal';
      modal.hidden = true;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function focusWithoutScroll(el) {
    if (!el || !el.focus) return;
    try {
      el.focus({ preventScroll: true });
    } catch (e) {
      el.focus();
    }
  }

  function open(options) {
    options = options || {};
    var root = ensureModal();
    previousFocus = document.activeElement;
    savedScrollY = window.scrollY || window.pageYOffset || 0;

    root.innerHTML =
      '<div class="site-modal-backdrop" data-site-modal-close></div>' +
      '<div class="site-modal-panel" role="dialog" aria-modal="true" aria-label="' + esc(options.label || '详情') + '">' +
        '<button class="site-modal-close" type="button" data-site-modal-close aria-label="关闭详情">×</button>' +
        (options.html || '') +
      '</div>';

    root.hidden = false;
    document.body.classList.add('modal-open');
    var closeBtn = root.querySelector('.site-modal-close');
    focusWithoutScroll(closeBtn);
    var panel = root.querySelector('.site-modal-panel');
    if (panel) panel.scrollTop = 0;
    if (window.SiteComments && window.SiteComments.mountAll) window.SiteComments.mountAll();
    return root;
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    if (window.SiteComments && window.SiteComments.restoreParked) window.SiteComments.restoreParked();
    document.body.classList.remove('modal-open');
    focusWithoutScroll(previousFocus);
    previousFocus = null;

    var html = document.documentElement;
    var previousBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, savedScrollY);
    html.style.scrollBehavior = previousBehavior;
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-site-modal-close]')) close();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  window.SiteModal = {
    open: open,
    close: close,
  };
})();