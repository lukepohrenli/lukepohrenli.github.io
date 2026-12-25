(function () {
  var TEXT = "Welcome Stranger, This is Luke Poh's personal portfolio";
  var CHAR_MS = 130;
  var FAST_MS = 25;
  var PAUSE_MS = 1400;
  var FLOW_MS = 110;
  var DOWNLIGHT_STEP_MS = 110;
  var STEP_COOLDOWN_MS = 700;

  // Downlights in a grid across the ceiling
  var DOWNLIGHT_COLS = [-420, 0, 420];
  var DOWNLIGHT_ROWS = [-300, -680, -1060, -1440, -1820, -2200, -2580, -2960, -3340];

  var body = document.body;
  var intro = document.getElementById('intro');
  var typed = document.getElementById('typed');
  var warpCanvas = document.getElementById('warp');
  var flash = document.getElementById('flash');
  var floor = document.querySelector('.wall.floor');
  var cam = document.getElementById('cam');
  var site = document.getElementById('site');
  var year = null;
  var ring = document.getElementById('cursor-ring');
  var label = document.getElementById('cursor-label');
  var bulb = document.querySelector('.fixture.first');
  var scenes = document.querySelectorAll('.scene');
  var dots = document.querySelectorAll('.progress button');
  var counter = document.getElementById('cur');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var started = false;
  var typingDone = false;
  var fastForward = false;
  var current = 0;
  var downs = [];
  var pools = [];

  if (finePointer) document.documentElement.classList.add('has-cursor');

  // Build the ceiling downlights and their floor pools
  DOWNLIGHT_ROWS.forEach(function (z) {
    DOWNLIGHT_COLS.forEach(function (x) {
      var f = document.createElement('div');
      f.className = 'fixture down';
      f.style.setProperty('--x', x + 'px');
      f.style.setProperty('--z', z + 'px');
      f.innerHTML = '<span class="can"></span>';
      cam.appendChild(f);
      downs.push(f);

      var p = document.createElement('span');
      p.className = 'pool';
      p.style.setProperty('--x', x + 'px');
      p.style.setProperty('--z', z + 'px');
      floor.appendChild(p);
      pools.push(p);
    });
  });

  var hubPool = document.createElement('span');
  hubPool.className = 'pool hub-pool';
  hubPool.style.setProperty('--x', '0px');
  hubPool.style.setProperty('--z', '-3350px');
  floor.appendChild(hubPool);

  // ----- Typewriter (click to speed up) -----
  function typeDone() {
    typingDone = true;
    intro.classList.add('ready');
  }

  if (reduceMotion) {
    typed.textContent = TEXT;
    typeDone();
  } else {
    var words = TEXT.split(' ');
    var wi = 0, ci = 0, out = '';
    var tick = function () {
      if (wi >= words.length) { typeDone(); return; }
      var w = words[wi];
      if (ci < w.length) {
        out += w.charAt(ci);
        ci++;
        typed.textContent = out;
        setTimeout(tick, fastForward ? FAST_MS : CHAR_MS);
      } else {
        var pauseAfter = !fastForward && w.charAt(w.length - 1) === ',';
        wi++;
        ci = 0;
        if (wi < words.length) out += ' ';
        typed.textContent = out;
        setTimeout(tick, pauseAfter ? PAUSE_MS : (fastForward ? 0 : FLOW_MS));
      }
    };
    setTimeout(tick, 700);
  }

  // ----- Arrow cursor and label -----
  var mx = window.innerWidth / 2, my = window.innerHeight / 2;
  var rx = mx, ry = my;

  document.addEventListener('pointermove', function (e) {
    mx = e.clientX;
    my = e.clientY;
  }, { passive: true });

  document.addEventListener('pointerover', function (e) {
    var hot = e.target.closest && e.target.closest('a, button, [role="button"]');
    ring.classList.toggle('hover', !!hot);
  });

  document.addEventListener('pointerdown', function (e) {
    ring.classList.add('press');
    if (started) {
      var b = document.createElement('span');
      b.className = 'burst';
      b.style.left = e.clientX + 'px';
      b.style.top = e.clientY + 'px';
      document.body.appendChild(b);
      requestAnimationFrame(function () {
        b.style.transform = 'scale(6)';
        b.style.opacity = '0';
      });
      setTimeout(function () { b.remove(); }, 800);
    }
  });
  document.addEventListener('pointerup', function () { ring.classList.remove('press'); });

  function setLabelVisible(on) {
    if (finePointer) label.classList.toggle('on', on);
  }

  function loop() {
    rx += (mx - rx) * 0.25;
    ry += (my - ry) * 0.25;
    ring.style.left = rx + 'px';
    ring.style.top = ry + 'px';
    label.style.left = (mx + 30) + 'px';
    label.style.top = (my + 24) + 'px';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ----- The set: step from one project to the next -----
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function go(i) {
    current = clamp(i, 0, scenes.length - 1);
    for (var k = 0; k < scenes.length; k++) {
      scenes[k].classList.toggle('active', k === current);
      scenes[k].classList.toggle('before', k < current);
    }
    for (var d = 0; d < dots.length; d++) {
      dots[d].classList.toggle('on', d === current);
    }
    if (counter) counter.textContent = String(current + 1).padStart(2, '0');
  }

  var lastStep = 0;
  var wheelAcc = 0;
  window.addEventListener('wheel', function (e) {
    if (!body.classList.contains('open')) return;
    e.preventDefault();
    wheelAcc += e.deltaY;
    var now = performance.now();
    if (Math.abs(wheelAcc) > 40 && now - lastStep > STEP_COOLDOWN_MS) {
      go(current + (wheelAcc > 0 ? 1 : -1));
      lastStep = now;
      wheelAcc = 0;
    } else if (now - lastStep > STEP_COOLDOWN_MS) {
      wheelAcc = clamp(wheelAcc, -200, 200);
    }
  }, { passive: false });

  var touchY = null;
  window.addEventListener('touchstart', function (e) {
    touchY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (!body.classList.contains('open') || touchY === null) return;
    var dy = touchY - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 40) go(current + (dy > 0 ? 1 : -1));
    touchY = null;
  });

  window.addEventListener('keydown', function (e) {
    if (!body.classList.contains('open')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      go(current + 1); e.preventDefault();
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      go(current - 1); e.preventDefault();
    } else if (e.key === 'Home') {
      go(0); e.preventDefault();
    } else if (e.key === 'End') {
      go(scenes.length - 1); e.preventDefault();
    }
  });

  for (var b = 0; b < dots.length; b++) {
    dots[b].addEventListener('click', function (e) {
      go(parseInt(e.currentTarget.getAttribute('data-go'), 10));
    });
  }

  // ----- Hyperspace jump -----
  function warp(duration, done) {
    var c = warpCanvas;
    var ctx = c.getContext('2d');
    var stars = [];
    var i;

    function size() { c.width = window.innerWidth; c.height = window.innerHeight; }
    size();
    window.addEventListener('resize', size);
    c.classList.add('show');

    for (i = 0; i < 500; i++) {
      stars.push({
        a: Math.random() * Math.PI * 2,
        d: Math.random() * 60,
        v: 0.4 + Math.random() * 0.8,
        w: 0.5 + Math.random()
      });
    }

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, c.width, c.height);

    var start = performance.now();
    function frame(now) {
      var t = Math.min((now - start) / duration, 1);
      var boost = 1 + Math.pow(t, 3) * 40;
      var cx = c.width / 2, cy = c.height / 2;
      var maxD = Math.hypot(cx, cy);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(0, 0, c.width, c.height);

      for (var k = 0; k < stars.length; k++) {
        var s = stars[k];
        var d0 = s.d;
        s.d += s.v * boost * (s.d * 0.02 + 1);
        if (s.d > maxD) {
          s.a = Math.random() * Math.PI * 2;
          s.d = Math.random() * 40;
          continue;
        }
        var cos = Math.cos(s.a), sin = Math.sin(s.a);
        ctx.strokeStyle = 'rgba(200, 225, 255, ' + Math.min(1, s.d / maxD + 0.3) + ')';
        ctx.lineWidth = s.w * (1 + t * 2);
        ctx.beginPath();
        ctx.moveTo(cx + cos * d0, cy + sin * d0);
        ctx.lineTo(cx + cos * s.d, cy + sin * s.d);
        ctx.stroke();
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        c.classList.remove('show');
        window.removeEventListener('resize', size);
        done();
      }
    }
    requestAnimationFrame(frame);
  }

  // ----- Entrance -----
  function finish() {
    body.classList.add('open');
    site.removeAttribute('aria-hidden');
    setLabelVisible(false);
    go(0);
  }

  function lightDownlights() {
    body.classList.add('room-lit');
    downs.forEach(function (f, i) {
      setTimeout(function () {
        f.classList.add('on');
        pools[i].classList.add('on');
      }, i * DOWNLIGHT_STEP_MS);
    });
    setTimeout(function () { hubPool.classList.add('on'); }, downs.length * DOWNLIGHT_STEP_MS);
  }

  function startEntrance() {
    if (started) return;
    started = true;
    setLabelVisible(false);
    intro.classList.add('warping');

    if (reduceMotion) {
      intro.classList.add('gone');
      body.classList.add('room-on');
      bulb.classList.add('on');
      downs.forEach(function (f, i) { f.classList.add('on'); pools[i].classList.add('on'); });
      hubPool.classList.add('on');
      body.classList.add('room-lit');
      finish();
      return;
    }

    warp(2800, function () {
      flash.classList.add('on');
      setTimeout(function () { flash.classList.remove('on'); }, 60);
      intro.classList.add('gone');
      body.classList.add('room-on');
      setTimeout(function () { bulb.classList.add('on', 'flicker'); }, 500);
      setTimeout(lightDownlights, 2300);
      setTimeout(finish, 2300 + downs.length * DOWNLIGHT_STEP_MS + 1200);
    });
  }

  function onActivate() {
    if (started) return;
    if (!typingDone) {
      fastForward = true;
      return;
    }
    startEntrance();
  }

  intro.addEventListener('click', onActivate);
  intro.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onActivate();
    }
  });

  var checkLabel = setInterval(function () {
    if (started) { clearInterval(checkLabel); return; }
    setLabelVisible(typingDone);
  }, 200);
})();
