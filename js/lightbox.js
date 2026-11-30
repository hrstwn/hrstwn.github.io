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

function createPhotoCardHtml(src, alt) {
  return '<div class="lb-photo-card">' +
           '<div class="lb-photo-frame">' +
             '<img src="' + src + '" alt="' + alt + '" />' +
           '</div>' +
         '</div>';
}

function getStackLayersHtml(activeIndex) {
  if (images.length < 2) return '';
  var nextIdx = (activeIndex + 1) % images.length;
  var nextImg = images[nextIdx];
  var nextSrc = nextImg ? nextImg.getAttribute('src') : '';
  var nextAlt = nextImg ? (nextImg.getAttribute('alt') || '') : '';

  var html = '<div class="lb-stack-bg">';
  if (images.length > 2) {
    var backIdx = (activeIndex + 2) % images.length;
    var backImg = images[backIdx];
    var backSrc = backImg ? backImg.getAttribute('src') : '';
    var backAlt = backImg ? (backImg.getAttribute('alt') || '') : '';
    html += '<div class="lb-stack-layer lb-stack-back">' +
              '<div class="lb-photo-card">' +
                '<div class="lb-photo-frame">' +
                  '<img src="' + backSrc + '" alt="' + backAlt + '" />' +
                '</div>' +
              '</div>' +
            '</div>';
  }
  // Picture right below the current image is always the next picture
  html += '<div class="lb-stack-layer lb-stack-next">' +
            '<div class="lb-photo-card">' +
              '<div class="lb-photo-frame">' +
                '<img src="' + nextSrc + '" alt="' + nextAlt + '" />' +
              '</div>' +
            '</div>' +
          '</div>';
  html += '</div>';
  return html;
}

function bindStackListeners(container) {
  var stackNextCard = container.querySelector('.lb-stack-next .lb-photo-card');
  if (stackNextCard) {
    stackNextCard.addEventListener('click', function (e) {
      e.stopPropagation();
      navigate(1);
    });
  }
}

function renderImage(src, alt) {
  var hasMultiple = images.length > 1;
  lb.innerHTML =
    '<button id="lb-close" aria-label="Close lightbox"></button>' +
    (hasMultiple ? '<button id="lb-prev" aria-label="Previous image">&#8249;</button>' : '') +
    '<div class="lb-stage">' +
      getStackLayersHtml(imgIndex) +
      '<div class="lb-img-wrap lb-anim-in">' +
        createPhotoCardHtml(src, alt) +
      '</div>' +
    '</div>' +
    (hasMultiple ? '<button id="lb-next" aria-label="Next image">&#8250;</button>' : '') +
    (alt ? '<span class="lb-caption">' + alt + '</span>' : '');

  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  if (hasMultiple) {
    document.getElementById('lb-prev').addEventListener('click', function (e) {
      e.stopPropagation();
      navigate(-1);
    });
    document.getElementById('lb-next').addEventListener('click', function (e) {
      e.stopPropagation();
      navigate(1);
    });
    bindStackListeners(lb);
  }
}

function updateStackLayers(activeIndex, dir) {
  var stage = lb.querySelector('.lb-stage');
  if (!stage) return;
  var oldBg = stage.querySelector('.lb-stack-bg');
  if (oldBg) oldBg.remove();

  var temp = document.createElement('div');
  temp.innerHTML = getStackLayersHtml(activeIndex);
  var newBg = temp.firstElementChild;
  if (newBg) {
    var nextLayer = newBg.querySelector('.lb-stack-next');
    var backLayer = newBg.querySelector('.lb-stack-back');
    var animLayers = [];

    if (dir === 'right' && backLayer && nextLayer) {
      // Bottommost image lifts up & rotates from back (-5.5deg) to next (4.8deg)
      nextLayer.classList.add('lb-stack-from-back');
      animLayers.push({ el: nextLayer, cls: 'lb-stack-from-back' });

      // New bottommost image fades and scales in
      backLayer.classList.add('lb-stack-bottom-enter');
      animLayers.push({ el: backLayer, cls: 'lb-stack-bottom-enter' });
    } else if (dir === 'left' && backLayer) {
      backLayer.classList.add('lb-stack-from-next');
      animLayers.push({ el: backLayer, cls: 'lb-stack-from-next' });
    } else {
      var bottomLayer = backLayer || nextLayer;
      if (bottomLayer) {
        bottomLayer.classList.add('lb-stack-bottom-enter');
        animLayers.push({ el: bottomLayer, cls: 'lb-stack-bottom-enter' });
      }
    }

    stage.insertBefore(newBg, stage.firstChild);
    bindStackListeners(newBg);

    if (animLayers.length) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          animLayers.forEach(function (item) {
            item.el.classList.remove(item.cls);
          });
        });
      });
    }
  }
}

function removeWrapAfterTransition(wrap, targetProp) {
  var removed = false;
  function cleanup() {
    if (removed) return;
    removed = true;
    wrap.remove();
  }
  wrap.addEventListener('transitionend', function (e) {
    if (e.target !== wrap && !e.target.classList.contains('lb-photo-card')) return;
    if (!targetProp || e.propertyName === targetProp) {
      cleanup();
    }
  });
  window.setTimeout(cleanup, 520);
}

function swapImage(src, alt, dir, nextIndex) {
  var stage = lb.querySelector('.lb-stage');
  if (!stage) return;

  // Clean up any wraps already mid-exit from rapid clicks
  stage.querySelectorAll('.lb-img-wrap.lb-is-exiting').forEach(function (el) {
    el.remove();
  });

  var oldWrap = stage.querySelector('.lb-img-wrap');
  var newWrap = document.createElement('div');

  if (dir === 'right') {
    // Next: current fades out on top; the next picture below animates slowly from rotated to normal
    newWrap.className = 'lb-img-wrap lb-anim-enter-from-stack';
    newWrap.innerHTML = createPhotoCardHtml(src, alt);
    stage.appendChild(newWrap);

    if (oldWrap) {
      oldWrap.classList.remove('lb-anim-in');
      oldWrap.classList.add('lb-is-exiting', 'lb-anim-fade-out');
    }

    updateStackLayers(nextIndex, dir);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        newWrap.classList.remove('lb-anim-enter-from-stack');
        if (oldWrap) {
          removeWrapAfterTransition(oldWrap, 'opacity');
        }
      });
    });
  } else {
    // Previous: current rotates a bit from normal into the stack; previous fades in & scales down from 1.1 to 1
    newWrap.className = 'lb-img-wrap lb-anim-enter-prev';
    newWrap.innerHTML = createPhotoCardHtml(src, alt);
    stage.appendChild(newWrap);

    if (oldWrap) {
      oldWrap.classList.remove('lb-anim-in');
      oldWrap.classList.add('lb-is-exiting', 'lb-anim-rotate-under');
    }

    updateStackLayers(nextIndex, dir);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        newWrap.classList.remove('lb-anim-enter-prev');
        if (oldWrap) {
          removeWrapAfterTransition(oldWrap, 'transform');
        }
      });
    });
  }

  // Update caption
  var cap = lb.querySelector('.lb-caption');
  if (cap) {
    cap.textContent = alt;
  } else if (alt) {
    cap = document.createElement('span');
    cap.className = 'lb-caption';
    cap.textContent = alt;
    lb.appendChild(cap);
  }
}

function navigate(delta) {
  var dir = delta > 0 ? 'right' : 'left';
  var nextIndex = (imgIndex + delta + images.length) % images.length;
  swapImage(
    images[nextIndex].getAttribute('src'),
    images[nextIndex].getAttribute('alt') || '',
    dir,
    nextIndex
  );
  imgIndex = nextIndex;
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
              createPhotoCardHtml(src, title) +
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
