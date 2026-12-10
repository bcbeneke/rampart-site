// Home hero: quiet routes across the lattice globe. Arcs travel between the city points
// already printed in the image, the destination glows softly, and one orbit glint circles slowly.
// Coordinates are in the 1200 x 1200 space of img/lattice-globe.webp.
(function () {
  var cv = document.querySelector('.hero-lines'); if (!cv || !cv.getContext) return;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var ctx = cv.getContext('2d'), S = 1200, RES = 1400;
  cv.width = RES; cv.height = RES; ctx.scale(RES / S, RES / S);

  var P = {
    uk: [690, 424], de: [758, 452], fr: [718, 491], es: [641, 588], pl: [862, 414],
    hu: [845, 493], ro: [863, 493], it: [838, 618], atl: [410, 475], us: [215, 575], af: [915, 868]
  };
  var ROUTES = [['uk', 'de'], ['de', 'pl'], ['fr', 'es'], ['uk', 'atl'], ['es', 'it'], ['de', 'hu'],
                ['atl', 'us'], ['fr', 'it'], ['pl', 'ro'], ['es', 'af'], ['uk', 'fr'], ['de', 'it']];
  var CITIES = ['uk', 'de', 'fr', 'es', 'pl', 'hu', 'ro', 'it'];
  var C = [600, 600], DUR = 3.6, TAIL = 0.38, EVERY = 2.4, BLOOM = 1.6;

  function curve(a, b) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = mx - C[0], dy = my - C[1];
    var len = Math.hypot(dx, dy) || 1, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    var k = 0.3 * d;   // bulge away from the globe's centre, like a route over the curve
    return [a, [mx + dx / len * k, my + dy / len * k], b];
  }
  function at(c, t) {
    var u = 1 - t;
    return [u * u * c[0][0] + 2 * u * t * c[1][0] + t * t * c[2][0], u * u * c[0][1] + 2 * u * t * c[1][1] + t * t * c[2][1]];
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  var arcs = [], blooms = [], next = 0.4, ri = 0, clock = 0, last = null, raf = 0, running = false, onScreen = true;

  function spawn() {
    var r = ROUTES[ri++ % ROUTES.length];
    arcs.push({ c: curve(P[r[0]], P[r[1]]), to: P[r[1]], born: clock, bloomed: false });
  }

  function draw() {
    ctx.clearRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';

    // Orbit glint: a short bright run travelling the globe's printed orbit, about 22 s a lap.
    var o = (clock / 22) % 1, N = 40;
    for (var i = 0; i < N; i++) {
      var a0 = (o - i * 0.004) * Math.PI * 2, a1 = (o - (i + 1) * 0.004) * Math.PI * 2;
      var p0 = orbit(a0), p1 = orbit(a1), al = 0.32 * (1 - i / N) * (0.4 + 0.6 * Math.max(0, Math.sin(a0)));
      line(p0, p1, al, 1.4);
    }

    // City points breathe very slightly, out of step with each other.
    CITIES.forEach(function (k, i) {
      var v = 0.5 + 0.5 * Math.sin(clock * 0.7 + i * 1.9);
      dot(P[k], 3.2, 0.16 + 0.14 * v);
    });

    // Routes.
    arcs = arcs.filter(function (a) {
      var p = (clock - a.born) / DUR; if (p > 1 + TAIL) return false;
      var head = ease(Math.min(1, p)), tail = ease(Math.max(0, Math.min(1, p - TAIL)));
      // The whole route, barely there, while it is in use.
      var trace = 0.1 * Math.sin(Math.min(1, p / (1 + TAIL)) * Math.PI);
      seg(a.c, 0, 1, function () { return trace; }, 1.4);
      seg(a.c, tail, head, function (f) { return 0.7 * f * f; }, 2.6);
      var h = at(a.c, head); if (p < 1) dot(h, 3, 0.55);
      if (p >= 1 && !a.bloomed) { a.bloomed = true; blooms.push({ at: a.to, born: clock }); }
      return true;
    });
    blooms = blooms.filter(function (b) {
      var p = (clock - b.born) / BLOOM; if (p > 1) return false;
      var e = 1 - Math.pow(1 - p, 3);
      ring(b.at, 4 + 16 * e, 0.32 * (1 - p));
      dot(b.at, 4, 0.45 * (1 - p));
      return true;
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function orbit(a) {   // the thin ellipse printed around the globe, tilted to match
    var rx = 545, ry = 150, rot = -0.33, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [C[0] + 20 + x * Math.cos(rot) - y * Math.sin(rot), C[1] + 70 + x * Math.sin(rot) + y * Math.cos(rot)];
  }
  function line(p0, p1, al, w) {
    if (al <= 0.003) return;
    ctx.strokeStyle = 'rgba(110, 64, 166,' + al + ')'; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  function seg(c, t0, t1, alpha, w) {
    if (t1 - t0 < 0.002) return;
    var n = Math.max(2, Math.ceil((t1 - t0) * 48)), prev = at(c, t0);
    for (var i = 1; i <= n; i++) {
      var t = t0 + (t1 - t0) * i / n, p = at(c, t);
      line(prev, p, alpha(i / n), w); prev = p;
    }
  }
  function dot(p, r, al) {
    var g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 3);
    g.addColorStop(0, 'rgba(150, 96, 214,' + al + ')');
    g.addColorStop(0.35, 'rgba(150, 96, 214,' + al * 0.4 + ')');
    g.addColorStop(1, 'rgba(150, 96, 214, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 3, 0, Math.PI * 2); ctx.fill();
  }
  function ring(p, r, al) {
    ctx.strokeStyle = 'rgba(110, 64, 166,' + al + ')'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.stroke();
  }

  function frame(now) {
    if (last !== null) clock += Math.min(0.1, (now - last) / 1000);
    last = now;
    if (clock >= next) { spawn(); next = clock + EVERY; }
    draw(); raf = requestAnimationFrame(frame);
  }
  function play() { if (running) return; running = true; last = null; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function sync() {
    if (mq.matches) { stop(); cv.hidden = true; return; }
    cv.hidden = false; (onScreen && !document.hidden) ? play() : stop();
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }).observe(cv);
  document.addEventListener('visibilitychange', sync);
  if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
  sync();
})();
