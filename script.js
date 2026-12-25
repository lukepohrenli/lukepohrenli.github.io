(function () {
  var TEXT = "Welcome Stranger, This is Luke Poh's personal portfolio";
  var CHAR_MS = 130;        // time per letter
  var PAUSE_MS = 1400;      // pause after "Welcome Stranger," only
  var FLOW_MS = 110;        // gap between the other words

  var body = document.body;
  var intro = document.getElementById('intro');
  var typed = document.getElementById('typed');
  var warpCanvas = document.getElementById('warp');
  var flash = document.getElementById('flash');
  var room = document.getElementById('room');
  var site = document.getElementById('site');
  var year = document.getElementById('year');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var started = false;

  if (year) year.textContent = new Date().getFullYear();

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
      var boost = 1 + Math.pow(t, 3) * 40; // accelerates into the jump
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
    room.classList.add('out');
    body.classList.add('open');
    intro.classList.add('gone');
    site.removeAttribute('aria-hidden');
  }

  function startEntrance() {
    if (started) return;
    started = true;
    intro.classList.add('warping');

    if (reduceMotion) {
      finish();
      return;
    }

    warp(2800, function () {
      flash.classList.add('on');
      setTimeout(function () { flash.classList.remove('on'); }, 60);
      room.classList.add('show');
      setTimeout(function () { room.classList.add('lit'); }, 700);
      setTimeout(finish, 4800);
    });
  }

  intro.addEventListener('click', startEntrance);
  intro.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startEntrance();
    }
  });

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
