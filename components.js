// Delivery chain: scale the 1440 x 552 drawing to its column, pause it off screen and on request.
(function () {
  var root = document.querySelector('[data-dc-chain]'); if (!root) return;
  var stage = root.querySelector('.dc-stage'), canvas = root.querySelector('.dc-canvas'), btn = root.querySelector('.dc-toggle');
  var W = 1344, MIN = 0.6, userPaused = false, onScreen = true;
  function fit() { root.style.setProperty('--dc-s', Math.max(MIN, Math.min(1, stage.clientWidth / W))); }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage); fit();
  function sync() { root.classList.toggle('dc-still', userPaused || !onScreen || document.hidden); }
  btn.addEventListener('click', function () {
    userPaused = !userPaused; root.classList.toggle('is-paused-user', userPaused);
    btn.setAttribute('aria-label', userPaused ? 'Play animation' : 'Pause animation'); sync();
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }).observe(root);
  document.addEventListener('visibilitychange', sync);
  var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq && mq.matches) btn.hidden = true;
})();

// Retro catch-up (component as supplied).

(function () {
  // Timeline in seconds.
  var T = { type: 0.5, card2: 4.3, q: 4.9, hov: 6.5, pick: 6.9, card3: 8.0, done: 8.25, lnk: 10.0, card4: 10.6, facts: 11.2, count: 11.2,
            out: 17.6, reset: 18.05, back: 18.5, loop: 18.6 };
  var CARD_AT = [0, T.card2, T.card3, T.card4];
  var STOP = [4.05, 7.7, 9.9, 14.0];   // where a step button lands: that card with its moment finished
  var CPS = 36, COUNT_DUR = 0.8;   // replays type the request in about 2.3 s

  function setup(root) {
    if (root.__rpx) return; root.__rpx = true;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var cards = Array.prototype.slice.call(root.querySelectorAll('.rpx-c'));
    var stepBtns = Array.prototype.slice.call(root.querySelectorAll('.rpx-step'));
    var bar = root.querySelector('.rpx-bar'), btn = root.querySelector('.rpx-toggle');
    var full = root.querySelector('.rpx-q-full'), typed = root.querySelector('.rpx-q-typed');
    var text = full.textContent.replace(/\s+/g, ' ').trim();
    var textNode = document.createTextNode(''), caret = document.createElement('span');
    caret.className = 'rpx-caret'; typed.appendChild(textNode); typed.appendChild(caret);
    var amts = Array.prototype.map.call(root.querySelectorAll('[data-rpx-amount]'), function (el, i) {
      return { el: el, final: el.textContent, to: parseFloat(el.getAttribute('data-rpx-amount')), at: T.count + i * 0.6, last: '' };
    });

    // Keystroke times with a little human jitter (seeded, so every loop types the same way).
    var seed = 11, times = [], tt = T.type;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < text.length; i++) { times.push(tt); tt += (1 / CPS) * (0.6 + rnd() * 0.8); }
    var typeEnd = tt;

    var t = 0, last = null, raf = 0, running = false, userPaused = false, onScreen = true, lastN = -1, lastFront = -1;
    var firstPass = true;   // the first card opens with the whole request; typing only on replays

    function on(cls, v) { root.classList.toggle(cls, v); }
    function apply() {
      var live = t < T.reset, front = 0;
      for (var c = 0; c < CARD_AT.length; c++) if (live && t >= CARD_AT[c]) front = c;
      if (front !== lastFront) {
        cards.forEach(function (el, i) { el.setAttribute('data-pos', String(Math.max(-3, Math.min(1, i - front)))); });
        stepBtns.forEach(function (b, i) { if (i === front) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
        lastFront = front;
      }
      var n = 0;
      if (live) { if (firstPass) n = times.length; else while (n < times.length && times[n] <= t) n++; }
      if (n !== lastN) { textNode.nodeValue = text.slice(0, n); lastN = n; }
      typed.classList.toggle('is-typing', !firstPass && t >= T.type - 0.05 && t < typeEnd + 0.12);
      on('rpx-sent', live && t >= T.card2 - 0.2);
      on('rpx-qon', live && t >= T.q);
      on('rpx-hov', live && t >= T.hov);
      on('rpx-pick', live && t >= T.pick);
      on('rpx-done', live && t >= T.done);
      on('rpx-lnk', live && t >= T.lnk);
      on('rpx-facts-on', live && t >= T.facts);
      on('rpx-out', t >= T.out && t < T.back);
      amts.forEach(function (a) {
        var p = Math.max(0, Math.min(1, (t - a.at) / COUNT_DUR)), e = 1 - Math.pow(1 - p, 3);
        var s = p >= 1 ? a.final : '+€' + (a.to * e).toFixed(2);
        if (s !== a.last) { a.el.textContent = s; a.last = s; }
      });
    }
    function frame(now) {
      if (last !== null) { var nt = t + Math.min(0.1, (now - last) / 1000); if (nt >= T.loop) firstPass = false; t = nt % T.loop; }
      last = now; apply(); raf = requestAnimationFrame(frame);
    }
    function play() { if (running) return; running = true; last = null; root.classList.remove('is-paused'); raf = requestAnimationFrame(frame); }
    function stop() {
      running = false; cancelAnimationFrame(raf); root.classList.add('is-paused');
      if (root.classList.contains('rpx-out')) { t = 0; apply(); }   // never freeze on the blank fade between loops
    }
    function sync() { (!mq.matches && !userPaused && onScreen && !document.hidden) ? play() : stop(); }
    function setUserPaused(v) {
      userPaused = v; root.classList.toggle('is-paused-user', v);
      btn.setAttribute('aria-label', v ? 'Play animation' : 'Pause animation');
    }
    function setMotion() {
      root.classList.add('is-anim'); bar.hidden = false;
      if (mq.matches) {
        // No autoplay: show the last card; the step buttons still work, with no motion.
        stop(); root.classList.add('is-still'); btn.hidden = true; t = STOP[3]; apply();
      } else {
        root.classList.remove('is-still'); btn.hidden = false; apply(); sync();
      }
    }

    stepBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { t = STOP[i]; if (!mq.matches) setUserPaused(true); sync(); apply(); });
    });
    btn.addEventListener('click', function () { setUserPaused(!userPaused); sync(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; sync(); }, { threshold: 0.2 }).observe(root);
    }
    document.addEventListener('visibilitychange', sync);
    if (mq.addEventListener) mq.addEventListener('change', setMotion); else if (mq.addListener) mq.addListener(setMotion);
    setMotion();
  }

  function boot() { var els = document.querySelectorAll('[data-rpx-retro]'); for (var i = 0; i < els.length; i++) setup(els[i]); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

