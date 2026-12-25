(function () {
  var TEXT = "Welcome Stranger, This is Luke Poh's personal portfolio";
  var CHAR_MS = 130;   // time per letter
  var PAUSE_MS = 1400; // pause after "Welcome Stranger," only
  var FLOW_MS = 110;   // gap between the other words
  var DOLLY_MS = 3800; // how long the walk-in takes
  var DOLLY_FROM = -240;

  var body = document.body;
  var intro = document.getElementById('intro');
  var typed = document.getElementById('typed');
  var warpCanvas = document.getElementById('warp');
  var flash = document.getElementById('flash');
  var cam = document.getElementById('cam');
  var site = document.getElementById('site');
  var year = document.getElementById('year');
  var ring = document.getElementById('cursor-ring');
  var dot = document.getElementById('cursor-dot');
  var label = document.getElementById('cursor-label');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var started = false;

  if (year) year.textContent = new Date().getFullYear();
  if (finePointer) document.documentElement.classList.add('has-cursor');

  // ----- Typewriter -----
  if (reduceMotion) {
    typed.textContent = TEXT;
    intro.classList.add('ready');
  } else {
    var words = TEXT.split(' ');
    var wi = 0, ci = 0, out = '';
    var tick = function () {
      if (wi >= words.length) { intro.classList.add('ready'); return; }
      var w = words[wi];
      if (ci < w.length) {
        out += w.charAt(ci);
        ci++;
        typed.textContent = out;
        setTimeout(tick, CHAR_MS);
      } else {
        var pauseAfter = w.charAt(w.length - 1) === ',';
        wi++;
        ci = 0;
        if (wi < words.length) out += ' ';
        typed.textContent = out;
        setTimeout(tick, pauseAfter ? PAUSE_MS : FLOW_MS);
      }
    };
    setTimeout(tick, 700);
  }

  // ----- Custom cursor -----
  var mx = window.innerWidth / 2, my = window.innerHeight / 2;
  var rx = mx, ry = my;
  var pointerSeen = false;

  document.addEventListener('pointermove', function (e) {
    mx = e.clientX;
    my = e.clientY;
    pointerSeen = true;
  }, { passive: true });

  document.addEventListener('pointerover', function (e) {
    var hot = e.target.closest && e.target.closest('a, button, [role="button"]');
    ring.classList.toggle('hover', !!hot);
  });

  document.addEventListener('pointerdown', function (e) {
    ring.classList.add('press');
    var b = document.createElement('span');
    b.className = 'burst';
    b.style.left = e.clientX + 'px';
    b.style.top = e.clientY + 'px';
    document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 800);
  });
  document.addEventListener('pointerup', function () { ring.classList.remove('press'); });

  function setLabelVisible(on) {
    if (!finePointer) return;
    label.classList.toggle('on', on);
  }

  // ----- Look around and walk forward -----
  var yaw = 0, pitch = 0, tYaw = 0, tPitch = 0;
  var dollyStart = 0;
  var entranceZ = reduceMotion ? 0 : DOLLY_FROM;
  var scrollZ = 0;

  function onScroll() {
    scrollZ = Math.min(window.scrollY * 0.15, 240);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  function loop(now) {
    // Cursor: the ring trails the pointer, the dot and label sit on it
    rx += (mx - rx) * 0.2;
    ry += (my - ry) * 0.2;
    ring.style.left = rx + 'px';
    ring.style.top = ry + 'px';
    dot.style.left = mx + 'px';
    dot.style.top = my + 'px';
    label.style.left = (mx + 22) + 'px';
    label.style.top = (my + 20) + 'px';

    // Camera: mouse steers the view, the walk-in and scrolling move it forward
    if (finePointer && pointerSeen) {
      tYaw = ((mx / window.innerWidth) - 0.5) * 22;
      tPitch = -((my / window.innerHeight) - 0.5) * 12;
    }
    yaw += (tYaw - yaw) * 0.06;
    pitch += (tPitch - pitch) * 0.06;

    if (dollyStart) {
      var t = Math.min((now - dollyStart) / DOLLY_MS, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      entranceZ = DOLLY_FROM * (1 - eased);
    }

    if (cam) {
      cam.style.transform =
        'rotateX(' + pitch.toFixed(2) + 'deg) rotateY(' + yaw.toFixed(2) + 'deg) translateZ(' +
        (entranceZ + scrollZ).toFixed(1) + 'px)';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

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

  // ----- Entrance sequence -----
  function finish() {
    body.classList.add('open');
    intro.classList.add('gone');
    site.removeAttribute('aria-hidden');
    setLabelVisible(false);
  }

  function startEntrance() {
    if (started) return;
    started = true;
    setLabelVisible(false);
    body.classList.add('warping');
    intro.classList.add('warping');

    if (reduceMotion) {
      body.classList.add('room-on', 'room-lit');
      finish();
      return;
    }

    warp(2800, function () {
      body.classList.remove('warping');
      flash.classList.add('on');
      setTimeout(function () { flash.classList.remove('on'); }, 60);

      intro.classList.add('gone');
      body.classList.add('room-on');
      dollyStart = performance.now();
      setTimeout(function () { body.classList.add('room-lit'); }, 900);
      setTimeout(finish, DOLLY_MS + 400);
    });
  }

  intro.addEventListener('click', startEntrance);
  intro.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startEntrance();
    }
  });

  // Show the "Click to enter" label beside the cursor while the intro waits
  var checkLabel = setInterval(function () {
    if (started) { clearInterval(checkLabel); return; }
    setLabelVisible(intro.classList.contains('ready'));
  }, 200);

  // ----- Light each exhibit as it reaches the middle of the screen -----
  var exhibits = document.querySelectorAll('.exhibit');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        en.target.classList.toggle('lit', en.isIntersecting);
      });
    }, { threshold: 0.4 });
    exhibits.forEach(function (el) { io.observe(el); });
  } else {
    exhibits.forEach(function (el) { el.classList.add('lit'); });
  }
})();
