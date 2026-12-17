/* 主题切换：深色 / 浅色，偏好保存在 localStorage，未选择时跟随系统 */
(function () {
  var root = document.documentElement;
  var KEY = 'liue-theme';
  var timer = null;

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function syncUI() {
    var dark = currentTheme() === 'dark';
    var label = dark ? '切换到浅色主题' : '切换到深色主题';

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0b0c0f' : '#fafaf8');
  }

  function applyTheme(theme, persist) {
    if (timer) window.clearTimeout(timer);
    root.classList.add('theme-anim');
    root.setAttribute('data-theme', theme);

    if (persist) {
      try {
        localStorage.setItem(KEY, theme);
      } catch (e) {}
    }

    syncUI();
    timer = window.setTimeout(function () {
      root.classList.remove('theme-anim');
    }, 420);
  }

  document.addEventListener('click', function (e) {
    var target = e.target;
    var btn = target && target.closest ? target.closest('[data-theme-toggle]') : null;
    if (!btn) return;
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (ev) {
      var saved = null;
      try {
        saved = localStorage.getItem(KEY);
      } catch (e) {}
      if (!saved) applyTheme(ev.matches ? 'dark' : 'light', false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncUI);
  } else {
    syncUI();
  }
})();
