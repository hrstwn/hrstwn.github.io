(function () {
  var root = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var supportsCrossDocVT = 'onpagereveal' in window;

  var REVEAL_SELECTOR = [
    '#profile > h1',
    '#profile > p',
    '.profile-pic',
    '.profile-page > h1',
    '.profile-page > h4',
    '.profile-page > p',
    '.profile-page > ul',
    '.container > h1',
    '.container > h2',
    '.container > h3',
    '.container > p',
    '.container > ul',
    '.container > ol',
    '.container > blockquote',
    '.container > .tag-link',
    '.container > .imgsmall',
    '.container > .imgmedium',
    '.container > .morework',
    '.post-navigation',
    '.snippets > h1',
    '.thumb-unit',
    '#footer'
  ].join(', ');

  function revealImmediately(elements) {
    elements.forEach(function (el) {
      el.classList.add('vt-in');
    });
  }

  function initStaggeredReveal() {
    var targets = Array.prototype.slice.call(document.querySelectorAll(REVEAL_SELECTOR));
    if (!targets.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealImmediately(targets);
      return;
    }

    var stepMs = 65;
    var maxDelayMs = 450;

    var observer = new IntersectionObserver(
      function (entries) {
        var batchIndex = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          if (!el.classList.contains('vt-in')) {
            var delay = Math.min(batchIndex * stepMs, maxDelayMs);
            el.style.setProperty('--vt-delay', delay + 'ms');
            el.classList.add('vt-in');
            batchIndex += 1;
          }
          observer.unobserve(el);
        });
      },
      { threshold: 0, rootMargin: '60px 0px 60px 0px' }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStaggeredReveal);
  } else {
    initStaggeredReveal();
  }

  window.addEventListener('pageshow', function () {
    root.classList.remove('vt-leaving');
    var previewing = document.querySelectorAll('.post-nav-previous a.is-previewing, .post-nav-next a.is-previewing');
    previewing.forEach(function (el) {
      el.classList.remove('is-previewing');
    });
  });

  function isMobileTouch() {
    return window.matchMedia('(hover: none), (pointer: coarse), (max-width: 768px)').matches;
  }

  function handlePostNavClick(event, link) {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    var preview = link.querySelector('.post-nav-preview');
    if (!preview || !isMobileTouch()) return;

    event.preventDefault();
    link.classList.add('is-previewing');

    window.setTimeout(function () {
      if (supportsCrossDocVT || reducedMotion) {
        window.location.href = link.href;
      } else {
        root.classList.add('vt-leaving');
        window.setTimeout(function () {
          window.location.href = link.href;
        }, 180);
      }
    }, 1000);
  }

  document.addEventListener('click', function (event) {
    var postNavLink = event.target.closest('.post-nav-previous a, .post-nav-next a');
    if (postNavLink) {
      handlePostNavClick(event, postNavLink);
      if (event.defaultPrevented) return;
    }

    if (supportsCrossDocVT) return;
    if (event.defaultPrevented || reducedMotion) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    var link = event.target.closest('a');
    if (!link || !link.href) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;
    if (link.origin !== window.location.origin) return;
    if (link.pathname === window.location.pathname && link.search === window.location.search && link.hash) return;
    if (link.className.indexOf('lightbox-') !== -1) return;

    event.preventDefault();
    root.classList.add('vt-leaving');

    window.setTimeout(function () {
      window.location.href = link.href;
    }, 180);
  });
})();
