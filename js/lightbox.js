// ─── Helpers ────────────────────────────────────────────────────────────────

function is_imagelink(url) {
  return /\.(jpg|jpeg|png|gif|webp|avif|svg)(\?.*)?$/i.test(url);
}
function is_youtubelink(url) {
  var p = /^(?:https?:\/\/)?(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))((\w|-){11})(?:\S+)?$/;
  return (url.match(p)) ? RegExp.$1 : false;
}
function is_vimeolink(url, el) {
  var xhr = new XMLHttpRequest();
  xhr.onreadystatechange = function () {
    if (xhr.readyState === XMLHttpRequest.DONE && xhr.status === 200) {
      var id = JSON.parse(xhr.responseText).video_id;
      el.setAttribute('data-id', id);
      el.classList.add('lightbox-vimeo');
      el.addEventListener('click', function (e) {
        e.preventDefault();
        openVideo('vimeo', this.getAttribute('data-id'));
      });
    }
  };
  xhr.open('GET', 'https://vimeo.com/api/oembed.json?url=' + url, true);
  xhr.send();
}

// ─── State ───────────────────────────────────────────────────────────────────

var lb;
var images   = [];   // all lb-trigger <img> elements on the page
var imgIndex = 0;    // which one is currently shown

// ─── Open / close ────────────────────────────────────────────────────────────

function openImage(index, dir) {
  if (!lb) return;
  imgIndex = ((index % images.length) + images.length) % images.length;

  var img  = images[imgIndex];
  var src  = img.getAttribute('src');
  var alt  = img.getAttribute('alt') || '';
  var dir  = dir || 'in';   // 'in' | 'left' | 'right'

  // If lightbox is already open, animate the swap; otherwise open it fresh.
  var alreadyOpen = lb.classList.contains('is-open');

  if (alreadyOpen) {
    swapImage(src, alt, dir);
  } else {
    renderImage(src, alt);
    lb.classList.add('is-open');
    document.body.classList.add('lb-lock');
    updateNav();
  }
}

function renderImage(src, alt) {
  var hasMultiple = images.length > 1;
  lb.innerHTML =
    '<button id="lb-close" aria-label="Close lightbox"></button>' +
    (hasMultiple ? '<button id="lb-prev" aria-label="Previous image">&#8249;</button>' : '') +
    '<div class="lb-stage">' +
      '<div class="lb-img-wrap lb-anim-in">' +
        '<img src="' + src + '" alt="' + alt + '" />' +
      '</div>' +
    '</div>' +
    (hasMultiple ? '<button id="lb-next" aria-label="Next image">&#8250;</button>' : '') +
    (alt ? '<span class="lb-caption">' + alt + '</span>' : '');

  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  if (hasMultiple) {
    document.getElementById('lb-prev').addEventListener('click', function () { navigate(-1); });
    document.getElementById('lb-next').addEventListener('click', function () { navigate(1); });
  }
}

function swapImage(src, alt, dir) {
  var stage = lb.querySelector('.lb-stage');
  if (!stage) return;

  // Animate the old wrap out
  var oldWrap = stage.querySelector('.lb-img-wrap');
  if (oldWrap) {
    oldWrap.classList.add(dir === 'right' ? 'lb-anim-exit-left' : 'lb-anim-exit-right');
  }

  // Build new wrap, start off-screen
  var newWrap = document.createElement('div');
  newWrap.className = 'lb-img-wrap ' + (dir === 'right' ? 'lb-anim-enter-right' : 'lb-anim-enter-left');
  newWrap.innerHTML = '<img src="' + src + '" alt="' + alt + '" />';
  stage.appendChild(newWrap);

  // Trigger reflow, then slide into view
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      newWrap.classList.remove('lb-anim-enter-right', 'lb-anim-enter-left');
      newWrap.classList.add('lb-anim-in');
      if (oldWrap) {
        oldWrap.addEventListener('transitionend', function () {
          oldWrap.remove();
        }, { once: true });
      }
    });
  });

  // Update caption
  var cap = lb.querySelector('.lb-caption');
  if (cap) cap.textContent = alt;
}

function navigate(delta) {
  var dir = delta > 0 ? 'right' : 'left';
  swapImage(
    images[(imgIndex + delta + images.length) % images.length].getAttribute('src'),
    images[(imgIndex + delta + images.length) % images.length].getAttribute('alt') || '',
    dir
  );
  imgIndex = (imgIndex + delta + images.length) % images.length;
  updateNav();
}

function updateNav() {
  var counter = lb.querySelector('.lb-counter');
  if (counter) counter.textContent = (imgIndex + 1) + ' / ' + images.length;
}

function openVideo(type, id) {
  if (!lb) return;
  var src = type === 'youtube'
    ? 'https://www.youtube.com/embed/' + id + '?autoplay=1&showinfo=0&rel=0'
    : 'https://player.vimeo.com/video/' + id + '/?autoplay=1&byline=0&title=0&portrait=0';
  lb.innerHTML =
    '<button id="lb-close" aria-label="Close lightbox"></button>' +
    '<div class="lb-stage">' +
      '<div class="lb-video-wrap lb-anim-in">' +
        '<div class="videoWrapper">' +
          '<iframe src="' + src + '" allowfullscreen></iframe>' +
        '</div>' +
      '</div>' +
    '</div>';
  lb.classList.add('is-open');
  document.body.classList.add('lb-lock');
  document.getElementById('lb-close').addEventListener('click', closeLightbox);
}

function closeLightbox() {
  if (!lb) return;
  lb.classList.add('is-closing');
  lb.addEventListener('animationend', function () {
    lb.classList.remove('is-open', 'is-closing');
    lb.innerHTML = '';
    document.body.classList.remove('lb-lock');
  }, { once: true });
}

// ─── Keyboard navigation ─────────────────────────────────────────────────────

document.addEventListener('keydown', function (e) {
  if (!lb || !lb.classList.contains('is-open')) return;
  if (e.key === 'Escape')      closeLightbox();
  if (e.key === 'ArrowRight' && images.length > 1) navigate(1);
  if (e.key === 'ArrowLeft'  && images.length > 1) navigate(-1);
});

// ─── Init ────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function () {
  // Create overlay
  lb = document.createElement('div');
  lb.id = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  document.body.appendChild(lb);

  // Close on backdrop click or on the padding area around the image
  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target.classList.contains('lb-img-wrap') || e.target.classList.contains('lb-stage')) {
      closeLightbox();
    }
  });

  // ── Collect all post images ───────────────────────────────────────────────
  document.querySelectorAll('.container img').forEach(function (img) {
    if (img.closest('a') || img.closest('.thumb-unit')) return;
    var src = img.getAttribute('src');
    if (!src || !is_imagelink(src)) return;

    img.classList.add('lb-trigger');
    var idx = images.length;
    images.push(img);

    img.addEventListener('click', function () {
      openImage(idx, 'in');
    });
  });

  // ── Explicit <a href="image"> links ─────────────────────────────────────
  document.querySelectorAll('a').forEach(function (el) {
    var url = el.getAttribute('href');
    if (!url || el.classList.contains('no-lightbox')) return;

    if (url.indexOf('vimeo') !== -1) {
      is_vimeolink(url, el);
    } else if (is_youtubelink(url)) {
      el.classList.add('lightbox-youtube');
      el.setAttribute('data-id', is_youtubelink(url));
      el.addEventListener('click', function (e) {
        e.preventDefault();
        openVideo('youtube', this.getAttribute('data-id'));
      });
    } else if (is_imagelink(url)) {
      el.classList.add('lightbox-image');
      el.addEventListener('click', function (e) {
        e.preventDefault();
        // Treat linked images as one-off (no gallery nav)
        var src   = this.getAttribute('href');
        var title = this.getAttribute('title') || src.split('/').pop().split('.')[0];
        lb.innerHTML =
          '<button id="lb-close" aria-label="Close lightbox"></button>' +
          '<div class="lb-stage">' +
            '<div class="lb-img-wrap lb-anim-in">' +
              '<img src="' + src + '" alt="' + title + '" />' +
            '</div>' +
          '</div>' +
          (title ? '<span class="lb-caption">' + title + '</span>' : '');
        lb.classList.add('is-open');
        document.body.classList.add('lb-lock');
        document.getElementById('lb-close').addEventListener('click', closeLightbox);
      });
    }
  });
});
