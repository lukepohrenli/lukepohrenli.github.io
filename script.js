(function () {
  var PROJECTS = [
    { id: 'fpo', title: 'Fab Parts Ordering', kind: 'Full-stack · Aulick Industries', year: '',
      desc: 'A full-stack web app for ordering fabricated parts, built as a capstone and internship project.',
      tags: [], img: 'images/projects/fpo.jpg', ph: 'fpo.jpg', link: '#' },
    { id: 'cleardollar', title: 'ClearDollar', kind: 'Full-stack · Client work', year: '2025',
      desc: 'A web application built with React, TypeScript, C#, .NET and SQL Server.',
      tags: ['React', 'TypeScript', 'C#', '.NET', 'SQL Server'], img: 'images/projects/clear-dollar.jpg', ph: 'clear-dollar.jpg', link: '#' },
    { id: 'nichi', title: 'Nichi Electric', kind: 'Website · Nichi Electric', year: '2026',
      desc: 'A dark, scroll-driven site for a lighting consultancy in Kuala Lumpur, with a colour-temperature guide and English, Malay and Chinese versions.',
      tags: ['GSAP', 'Lenis', 'Multilingual'], img: 'images/projects/nichi-electric.jpg', ph: 'nichi-electric.jpg', link: '#' }
  ];
  var N = PROJECTS.length;

  var TEXT = "Welcome Visitor, This is Luke Poh's personal portfolio";
  var CHAR_MS = 130, FAST_MS = 25, PAUSE_MS = 1400, FLOW_MS = 110;
  var DOWN_STEP_MS = 110, STEP_COOLDOWN_MS = 700;
  var DOWN_COLS = [-420, 0, 420];
  var CORR = 12000;
  var DOWN_ROWS = [];
  for (var zr = -300; zr > -CORR + 600; zr -= 900) DOWN_ROWS.push(zr);
  var CAM_MIN = 0, CAM_MAX = CORR - 1200, WALK_STEP = 250;

  var body = document.body;
  var intro = document.getElementById('intro');
  var typed = document.getElementById('typed');
  var warpCanvas = document.getElementById('warp');
  var flash = document.getElementById('flash');
  var cam = document.getElementById('cam');
  var floor = document.querySelector('.wall.floor');
  var bulb = document.querySelector('.fixture.first');
  var scenesEl = document.getElementById('scenes');
  var dotsEl = document.getElementById('dots');
  var curEl = document.getElementById('cur');
  var totalEl = document.getElementById('total');
  var workList = document.getElementById('work-list');
  var menuBtns = document.querySelectorAll('.menu button');
  var detailEl = document.getElementById('detail');
  var detImg = document.getElementById('det-img');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var started = false, typingDone = false, fastForward = false;
  var mode = 'gallery', current = 0, detailIndex = -1;
  var camCur = 200, camTarget = 200;
  var yaw = 0, pitch = 0, yawT = 0, pitchT = 0;
  var downs = [], pools = [];

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function pad(n) { return String(n + 1).padStart(2, '0'); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  // ----- Build the room, the works and the lists from one data list -----
  function build() {
    DOWN_ROWS.forEach(function (z) {
      DOWN_COLS.forEach(function (x) {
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

    PROJECTS.forEach(function (p, i) {
      var left = i % 2 === 0;
      var a = document.createElement('a');
      a.className = 'art';
      a.href = '#';
      a.setAttribute('data-open', i);
      a.style.setProperty('--x', (left ? -684 : 684) + 'px');
      a.style.setProperty('--z', (-700 - i * 1400) + 'px');
      a.style.setProperty('--r', (left ? 90 : -90) + 'deg');
      a.innerHTML = '<span class="frame-pic"><img src="' + p.img + '" alt=""></span>' +
        '<span class="plate"><b>' + esc(p.title) + '</b><i>' + esc(p.kind.split(' · ').pop()) + '</i></span>' +
        '<span class="wash"></span>';
      cam.appendChild(a);
      a.querySelector('img').addEventListener('error', function () { this.style.visibility = 'hidden'; });
    });

    var rows = '';
    PROJECTS.forEach(function (p, i) {
      rows += '<li><button type="button" data-open="' + i + '"><span class="n">' + pad(i) + '</span>' +
        '<span class="t">' + esc(p.title) + '</span><span class="k">' + esc(p.kind) + '</span>' +
        '<span class="y">' + esc(p.year) + '</span></button></li>';
    });
    workList.innerHTML = rows;

    var scenes = '', dots = '';
    PROJECTS.forEach(function (p, i) {
      var tags = p.tags.length ? '<ul class="tags">' + p.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '';
      scenes += '<section class="scene" aria-label="Project ' + (i + 1) + ' of ' + N + '">' +
        '<div class="copy"><p class="num">' + pad(i) + '</p><p class="kind">' + esc(p.kind) + '</p>' +
        '<h2>' + esc(p.title) + '</h2><p class="desc">' + esc(p.desc) + '</p>' + tags +
        '<button class="link" type="button" data-open="' + i + '">View project <span aria-hidden="true">→</span></button></div>' +
        '<figure class="pane"><div class="frame"><span class="ph">Screenshot · ' + esc(p.ph) + '</span>' +
        '<img src="' + p.img + '" alt="' + esc(p.title) + '"></div><figcaption>' + esc(p.title) + '</figcaption></figure></section>';
      dots += '<button type="button" data-go="' + i + '" aria-label="Project ' + (i + 1) + '"></button>';
    });
    scenesEl.innerHTML = scenes;
    dotsEl.innerHTML = dots;
    totalEl.textContent = pad(N - 1);
    scenesEl.querySelectorAll('.frame img').forEach(function (img) {
      img.addEventListener('error', function () { this.style.visibility = 'hidden'; });
    });
  }
  build();

  // ----- Typewriter (click to speed up) -----
  function typeDone() { typingDone = true; intro.classList.add('ready'); }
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

  // ----- Modes: gallery (walk the room), work, portfolio, contact -----
  function setMode(m) {
    if (detailIndex >= 0) closeDetail();
    mode = m;
    body.setAttribute('data-mode', m);
    for (var b = 0; b < menuBtns.length; b++) {
      menuBtns[b].setAttribute('aria-current', menuBtns[b].getAttribute('data-mode') === m ? 'true' : 'false');
    }
    if (m === 'portfolio') go(current);
    document.querySelectorAll('.sec').forEach(function (s) { s.scrollTop = 0; });
  }

  // ----- Work grows out of its wall into the detail view -----
  function expandFrom(artEl, i) {
    var r = artEl.querySelector('.frame-pic').getBoundingClientRect();
    var fly = document.createElement('div');
    fly.className = 'fly';
    fly.style.left = r.left + 'px';
    fly.style.top = r.top + 'px';
    fly.style.width = r.width + 'px';
    fly.style.height = r.height + 'px';
    fly.innerHTML = '<img src="' + PROJECTS[i].img + '" alt="">';
    document.body.appendChild(fly);
    openDetail(i);
    detImg.style.opacity = '0';
    var t = detImg.getBoundingClientRect();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        fly.style.left = t.left + 'px';
        fly.style.top = t.top + 'px';
        fly.style.width = t.width + 'px';
        fly.style.height = t.height + 'px';
      });
    });
    setTimeout(function () { detImg.style.opacity = '1'; fly.remove(); }, 950);
  }

  // ----- Detail view -----
  function openDetail(i) {
    detailIndex = (i + N) % N;
    var p = PROJECTS[detailIndex];
    detImg.style.visibility = '';
    detImg.src = p.img;
    detImg.alt = p.title;
    document.getElementById('det-num').textContent = pad(detailIndex) + ' / ' + pad(N - 1);
    document.getElementById('det-title').textContent = p.title;
    document.getElementById('det-kind').textContent = p.kind + (p.year ? ' · ' + p.year : '');
    document.getElementById('det-desc').textContent = p.desc;
    document.getElementById('det-tags').innerHTML = p.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    document.getElementById('det-link').setAttribute('href', p.link);
    body.classList.add('detail-open');
  }
  function closeDetail() {
    detailIndex = -1;
    body.classList.remove('detail-open');
  }
  function stepDetail(d) { openDetail(detailIndex + d); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-open], [data-mode], [data-go], [data-close], [data-step]');
    if (!t) return;
    if (t.hasAttribute('data-open')) {
      e.preventDefault();
      var oi = parseInt(t.getAttribute('data-open'), 10);
      if (t.classList.contains('art')) expandFrom(t, oi); else openDetail(oi);
      return;
    }
    if (t.hasAttribute('data-close')) { closeDetail(); return; }
    if (t.hasAttribute('data-step')) { stepDetail(parseInt(t.getAttribute('data-step'), 10)); return; }
    if (t.hasAttribute('data-go')) { go(parseInt(t.getAttribute('data-go'), 10)); return; }
    if (t.hasAttribute('data-mode')) {
      e.preventDefault();
      if (started) setMode(t.getAttribute('data-mode'));
    }
  });

  // ----- Portfolio steps -----
  function go(i) {
    current = clamp(i, 0, N - 1);
    var scenes = scenesEl.querySelectorAll('.scene');
    var dots = dotsEl.querySelectorAll('button');
    for (var k = 0; k < scenes.length; k++) {
      scenes[k].classList.toggle('active', k === current);
      scenes[k].classList.toggle('before', k < current);
    }
    for (var d = 0; d < dots.length; d++) dots[d].classList.toggle('on', d === current);
    curEl.textContent = pad(current);
  }

  var lastStep = 0, wheelAcc = 0;
  function stepPortfolio(dir) { go(current + dir); }

  // ----- Mouse look and walking -----
  window.addEventListener('pointermove', function (e) {
    if (mode !== 'gallery' || detailIndex >= 0) return;
    yawT = (e.clientX / window.innerWidth - 0.5) * 12;
    pitchT = -(e.clientY / window.innerHeight - 0.5) * 6;
  }, { passive: true });

  window.addEventListener('wheel', function (e) {
    if (!started) return;
    if (detailIndex >= 0) { e.preventDefault(); return; }
    if (mode === 'gallery') {
      e.preventDefault();
      camTarget = clamp(camTarget + e.deltaY * 0.5, CAM_MIN, CAM_MAX);
      return;
    }
    if (mode === 'portfolio') {
      e.preventDefault();
      wheelAcc += e.deltaY;
      var now = performance.now();
      if (Math.abs(wheelAcc) > 40 && now - lastStep > STEP_COOLDOWN_MS) {
        stepPortfolio(wheelAcc > 0 ? 1 : -1);
        lastStep = now;
        wheelAcc = 0;
      } else if (now - lastStep > STEP_COOLDOWN_MS) {
        wheelAcc = clamp(wheelAcc, -200, 200);
      }
    }
  }, { passive: false });

  var touchY = null;
  window.addEventListener('touchstart', function (e) { touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (touchY === null || !started) return;
    var dy = touchY - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 40) {
      if (detailIndex >= 0) stepDetail(dy > 0 ? 1 : -1);
      else if (mode === 'portfolio') stepPortfolio(dy > 0 ? 1 : -1);
    }
    touchY = null;
  });

  window.addEventListener('keydown', function (e) {
    if (!started) return;
    if (detailIndex >= 0) {
      if (e.key === 'Escape') closeDetail();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') stepDetail(1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') stepDetail(-1);
      return;
    }
    if (mode === 'gallery') {
      if (e.key === 'ArrowUp') { camTarget = clamp(camTarget + WALK_STEP, CAM_MIN, CAM_MAX); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { camTarget = clamp(camTarget - WALK_STEP, CAM_MIN, CAM_MAX); e.preventDefault(); }
    } else if (mode === 'portfolio') {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { stepPortfolio(1); e.preventDefault(); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { stepPortfolio(-1); e.preventDefault(); }
    }
    if (e.key === 'Escape' && mode !== 'gallery') setMode('gallery');
  });

  // ----- Frame loop: camera easing -----
  function loop() {
    camCur += (camTarget - camCur) * 0.05;
    yaw += (yawT - yaw) * 0.05;
    pitch += (pitchT - pitch) * 0.05;
    cam.style.transform = 'rotateX(' + pitch.toFixed(3) + 'deg) rotateY(' + yaw.toFixed(3) + 'deg) translate3d(0,0,' + camCur.toFixed(1) + 'px)';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ----- Hyperspace jump -----
  function warp(duration, done) {
    var c = warpCanvas;
    var ctx = c.getContext('2d');
    var stars = [];
    function size() { c.width = window.innerWidth; c.height = window.innerHeight; }
    size();
    window.addEventListener('resize', size);
    c.classList.add('show');
    for (var i = 0; i < 500; i++) {
      stars.push({ a: Math.random() * Math.PI * 2, d: Math.random() * 60, v: 0.4 + Math.random() * 0.8, w: 0.5 + Math.random() });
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
        if (s.d > maxD) { s.a = Math.random() * Math.PI * 2; s.d = Math.random() * 40; continue; }
        var cos = Math.cos(s.a), sin = Math.sin(s.a);
        ctx.strokeStyle = 'rgba(200, 225, 255, ' + Math.min(1, s.d / maxD + 0.3) + ')';
        ctx.lineWidth = s.w * (1 + t * 2);
        ctx.beginPath();
        ctx.moveTo(cx + cos * d0, cy + sin * d0);
        ctx.lineTo(cx + cos * s.d, cy + sin * s.d);
        ctx.stroke();
      }
      if (t < 1) requestAnimationFrame(frame);
      else {
        c.classList.remove('show');
        window.removeEventListener('resize', size);
        done();
      }
    }
    requestAnimationFrame(frame);
  }

  // ----- Entrance: bulb flickers, downlights come on, the name lights up -----
  function lightDownlights() {
    body.classList.add('room-lit');
    downs.forEach(function (f, i) {
      setTimeout(function () { f.classList.add('on'); pools[i].classList.add('on'); }, i * DOWN_STEP_MS);
    });
    setTimeout(function () { body.classList.add('led-on'); }, downs.length * DOWN_STEP_MS + 400);
  }

  function finish() {
    body.classList.add('open');
    setMode('gallery');
  }

  function startEntrance() {
    if (started) return;
    started = true;
    intro.classList.add('warping');
    if (reduceMotion) {
      intro.classList.add('gone');
      body.classList.add('room-on', 'room-lit', 'led-on');
      bulb.classList.add('on');
      downs.forEach(function (f, i) { f.classList.add('on'); pools[i].classList.add('on'); });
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
      setTimeout(finish, 2300 + downs.length * DOWN_STEP_MS + 1200);
    });
  }

  function onActivate() {
    if (started) return;
    if (!typingDone) { fastForward = true; return; }
    startEntrance();
  }
  intro.addEventListener('click', onActivate);
  intro.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onActivate(); }
  });
})();
