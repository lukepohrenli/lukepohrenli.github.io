(function () {
  var TEXT = "Welcome Stranger, This is Luke Poh's personal portfolio right click to access";
  var CHAR_MS = 130;   // time per letter
  var WORD_PAUSE_MS = 900; // pause after each word

  var body = document.body;
  var intro = document.getElementById('intro');
  var typed = document.getElementById('typed');
  var enterBtn = document.getElementById('enter');
  var site = document.getElementById('site');
  var year = document.getElementById('year');
  var entered = false;

  if (year) year.textContent = new Date().getFullYear();

  function enter() {
    if (entered) return;
    entered = true;
    body.classList.add('open');
    intro.classList.add('gone');
    site.removeAttribute('aria-hidden');
  }

  function showEnterButton() {
    enterBtn.classList.add('show');
  }

  // Typewriter: letters one at a time, a pause after each word
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) {
    typed.textContent = TEXT;
    showEnterButton();
  } else {
    var words = TEXT.split(' ');
    var wi = 0, ci = 0, out = '';
    var tick = function () {
      if (wi >= words.length) { showEnterButton(); return; }
      var w = words[wi];
      if (ci < w.length) {
        out += w.charAt(ci);
        ci++;
        typed.textContent = out;
        setTimeout(tick, CHAR_MS);
      } else {
        wi++;
        ci = 0;
        if (wi < words.length) out += ' ';
        typed.textContent = out;
        setTimeout(tick, WORD_PAUSE_MS);
      }
    };
    setTimeout(tick, 700);
  }

  // Right-click anywhere to enter (the browser menu is replaced for this step only)
  document.addEventListener('contextmenu', function (e) {
    if (!entered) {
      e.preventDefault();
      enter();
    }
  });

  // Tap / click for touch screens and keyboards
  enterBtn.addEventListener('click', enter);

  // Light each exhibit as it reaches the middle of the screen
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
