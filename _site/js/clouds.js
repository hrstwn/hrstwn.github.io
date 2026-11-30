(function () {
  var container = document.querySelector('.cloud-bg');
  if (!container) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.innerWidth < 768;
  var count = isMobile ? 6 : 9;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  // Divide viewport height into exclusive horizontal lanes so clouds never overlap
  var vh = window.innerHeight || 800;
  var topMargin = vh * 0.04;
  var usableHeight = vh * 0.88;
  var laneHeight = usableHeight / count;

  // Shuffle lane order so sizes/blurs aren't ordered top-to-bottom
  var lanes = [];
  for (var i = 0; i < count; i++) lanes.push(i);
  for (var j = lanes.length - 1; j > 0; j--) {
    var k = Math.floor(Math.random() * (j + 1));
    var tmp = lanes[j];
    lanes[j] = lanes[k];
    lanes[k] = tmp;
  }

  function styleCloud(el, laneIndex, isInitial) {
    var minSize = isMobile ? 75 : 100;
    var maxSize = isMobile ? 155 : 230;
    // Cap size to lane height (with a little breathing room; SVG cloud occupies ~30% of box height)
    var size = rand(minSize, maxSize);
    var visualHeight = size * 0.35;
    var laneStart = topMargin + laneIndex * laneHeight;
    var maxOffset = Math.max(0, laneHeight - visualHeight);
    var topPx = laneStart + rand(0, maxOffset) - size * 0.32;

    var duration = rand(90, 175);
    var opacity = rand(0.22, 0.5);
    var reverse = Math.random() < 0.35;
    var blur = Math.random() < 0.45 ? rand(1.5, 5) : 0;

    el.style.width = size.toFixed(0) + 'px';
    el.style.height = size.toFixed(0) + 'px';
    el.style.top = topPx.toFixed(1) + 'px';
    el.style.setProperty('--cloud-opacity', opacity.toFixed(2));
    el.style.filter = blur > 0 ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';

    if (reducedMotion) {
      el.style.left = rand(2, 86).toFixed(2) + '%';
      el.style.animation = 'none';
      return;
    }

    el.style.animationName = reverse ? 'cloud-drift-left' : 'cloud-drift-right';
    el.style.animationDuration = duration.toFixed(1) + 's';
    el.style.animationTimingFunction = 'linear';
    el.style.animationIterationCount = '1';
    el.style.animationFillMode = 'forwards';
    el.style.animationDelay = isInitial
      ? (-rand(0, duration)).toFixed(2) + 's'
      : '0s';
  }

  for (var idx = 0; idx < count; idx++) {
    (function (laneIndex) {
      var cloud = document.createElement('div');
      cloud.className = 'cloud-item';
      styleCloud(cloud, laneIndex, true);

      if (!reducedMotion) {
        cloud.addEventListener('animationend', function () {
          cloud.style.animation = 'none';
          void cloud.offsetWidth;
          styleCloud(cloud, laneIndex, false);
        });
      }

      container.appendChild(cloud);
    })(lanes[idx]);
  }
})();
