(function () {
  var TEXT = "Welcome Stranger, This is Luke Poh's personal portfolio";
  var CHAR_MS = 130;     // time per letter
  var FAST_MS = 25;      // time per letter after a click
  var PAUSE_MS = 1400;   // pause after "Welcome Stranger," only
  var FLOW_MS = 110;     // gap between the other words
  var WALK_IN = 260;     // how far the entrance walks you in
  var MAX_WALK = 3150;   // stops just short of the back wall
  var DOWNLIGHT_STEP_MS = 110;

  // Downlights in a grid across the ceiling, like the reference room
  var DOWNLIGHT_COLS = [-420, 0, 420];
  var DOWNLIGHT_ROWS = [-300, -680, -1060, -1440, -1820, -2200, -2580, -2960, -3340];
  var DOWNLIGHTS = [];
  DOWNLIGHT_ROWS.forEach(function (z) {
    DOWNLIGHT_COLS.forEach(function (x) { DOWNLIGHTS.push({ z: z, x: x }); });
  });

  var body = document.body;
  var intro = document.getElementById('intro');
  var typed = document.getElementById('typed');
  var warpCanvas = document.getElementById('warp');
  var flash = document.getElementById('flash');
  var cam = document.getElementById('cam');
  var floor = document.querySelector('.wall.floor');
  var site = document.getElementById('site');
  var year = document.getElementById('year');
  var ring = document.getElementById('cursor-ring');
  var label = document.getElementById('cursor-label');
  var paintings = document.querySelectorAll('.painting');
  var bulb = document.querySelector('.fixture.first');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var started = false;
  var typingDone = false;
  var fastForward = false;
  var downs = [];
  var pools = [];
  var cam0 = document.getElementById('cam');

  if (year) year.textContent = new Date().getFullYear();

  // A plinth under each project
  for (var pi = 0; pi < document.querySelectorAll('.painting').length; pi++) {
    var pe = document.querySelectorAll('.painting')[pi];
    var plinth = document.createElement('span');
    plinth.className = 'plinth';
    plinth.style.setProperty('--x', pe.style.getPropertyValue('--x') || '0px');
    plinth.style.setProperty('--z', pe.style.getPropertyValue('--z'));
    cam0.appendChild(plinth);
  }
  if (finePointer) document.documentElement.classList.add('has-cursor');

  // Build downlights and their floor pools
  DOWNLIGHTS.forEach(function (d) {
    var f = document.createElement('div');
    f.className = 'fixture down';
    f.style.setProperty('--x', d.x + 'px');
    f.style.setProperty('--z', d.z + 'px');
    f.innerHTML = '<span class="can"></span><span class="beam"></span>';
    cam.appendChild(f);
    downs.push(f);

    var p = document.createElement('span');
    p.className = 'pool down';
    p.style.setProperty('--x', d.x + 'px');
    p.style.setProperty('--z', d.z + 'px');
    floor.appendChild(p);
    pools.push(p);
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

  // ----- Cursor and camera state -----
  var mx = window.innerWidth / 2, my = window.innerHeight / 2;
  var rx = mx, ry = my;
  var pointerSeen = false;
  var yaw = 0, pitch = 0, tYaw = 0, tPitch = 0;
  var camCur = 0, camTarget = 0;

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
    if (!finePointer) return;
    label.classList.toggle('on', on);
  }

  // ----- Walk through the room with the wheel, touch or keys -----
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  window.addEventListener('wheel', function (e) {
    if (!body.classList.contains('open')) return;
    e.preventDefault();
    var step = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaY;
    camTarget = clamp(camTarget + step * 0.3, 0, MAX_WALK);
  }, { passive: false });

  var touchY = null;
  window.addEventListener('touchstart', function (e) {
    touchY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!body.classList.contains('open') || touchY === null) return;
    var y = e.touches[0].clientY;
    camTarget = clamp(camTarget + (touchY - y) * 1.4, 0, MAX_WALK);
    touchY = y;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', function () { touchY = null; });

  window.addEventListener('keydown', function (e) {
    if (!body.classList.contains('open')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      camTarget = clamp(camTarget + 300, 0, MAX_WALK);
      e.preventDefault();
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      camTarget = clamp(camTarget - 300, 0, MAX_WALK);
      e.preventDefault();
    }
  });

  // ----- Frame loop -----
  function loop() {
    rx += (mx - rx) * 0.25;
    ry += (my - ry) * 0.25;
    if (ring) { ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; }
    if (label) { label.style.left = (mx + 30) + 'px'; label.style.top = (my + 24) + 'px'; }

    if (finePointer && pointerSeen && body.classList.contains('open')) {
      tYaw = ((mx / window.innerWidth) - 0.5) * 10;
      tPitch = -((my / window.innerHeight) - 0.5) * 6;
    }
    yaw += (tYaw - yaw) * 0.06;
    pitch += (tPitch - pitch) * 0.06;

    camCur += (camTarget - camCur) * 0.05;

    if (cam) {
      cam.style.transform =
        'rotateX(' + pitch.toFixed(2) + 'deg) rotateY(' + yaw.toFixed(2) + 'deg) translate3d(0,0,' +
        camCur.toFixed(1) + 'px)';
    }

    // Paintings sit in the dark until the downlights come on, then brighten as you approach
    var roomLit = body.classList.contains('room-lit');
    for (var i = 0; i < paintings.length; i++) {
      var z = parseFloat(paintings[i].getAttribute('data-z')) + camCur;
      var near = clamp(1 - Math.abs(z + 380) / 900, 0, 1);
      var base = roomLit ? 0.8 : 0.15;
      paintings[i].style.opacity = (base + (1 - base) * near).toFixed(2);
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

  // ----- Entrance -----
  function finish() {
    body.classList.add('open');
    site.removeAttribute('aria-hidden');
    setLabelVisible(false);
  }

  // Once the bulb has settled, the downlights switch on one after another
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
      camTarget = WALK_IN; // you walk in a little

      // One bulb flickers on first
      setTimeout(function () { bulb.classList.add('on', 'flicker'); }, 500);
      // Then every downlight comes on
      setTimeout(lightDownlights, 2300);
      setTimeout(finish, 2300 + downs.length * DOWNLIGHT_STEP_MS + 1200);
    });
  }

  // Click during typing speeds it up; click after it finishes enters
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
