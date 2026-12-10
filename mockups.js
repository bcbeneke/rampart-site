// Solution-page hero mockups: a short looping story on each, from an earlier state to the one in the markup.
// The markup is the finished state, so no JS and reduced motion both show it still.
(function () {
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var PAUSE = '<svg class="pm-i-pause" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  var PLAY = '<svg class="pm-i-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';

  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function swap(el) { el.classList.remove('pm-swap'); void el.offsetWidth; el.classList.add('pm-swap'); }
  function setChip(el, text, mod) {
    if (el.textContent === text) return;
    el.textContent = text; el.className = 'pm-chip' + (mod ? ' pm-chip--' + mod : ''); swap(el);
  }

  // ---------- Enterprise: the parallel run checks off line by line ----------
  function runStory(fig) {
    var rows = $$(fig, '.pm-table tbody tr'), note = fig.querySelector('.pm-note');
    var foot = fig.querySelector('.pm-foot > span:first-child'), chip = fig.querySelector('.pm-foot .pm-chip');
    var statutory = rows.filter(function (r) { return !r.classList.contains('pm-diff'); }).length;
    var footFinal = foot.textContent, AT = rows.map(function (_, i) { return 0.8 + i * 0.45; });
    var NOTE = AT[AT.length - 1] + 0.7, CHIP = NOTE + 0.7;
    return {
      fade: [fig.querySelector('.pm-table'), note, fig.querySelector('.pm-foot')],
      T: { out: 10.2 },
      render: function (t) {
        var n = 0;
        rows.forEach(function (r, i) {
          var on = t >= AT[i]; r.classList.toggle('is-wait', !on);
          if (on && !r.classList.contains('pm-diff')) n++;
        });
        note.classList.toggle('is-wait', t < NOTE);
        chip.classList.toggle('is-wait', t < CHIP);
        var s = n === statutory ? footFinal : n === 0 ? 'Comparing line by line' : n + ' of ' + statutory + ' statutory lines match';
        if (foot.textContent !== s) foot.textContent = s;
      }
    };
  }

  // ---------- HCM: runs change state in the partner app, events tick into the stream ----------
  function brandStory(fig) {
    var chips = $$(fig, '.pm-runs .pm-chip'), ol = fig.querySelector('.pm-stream ol');
    var finals = chips.map(function (c) { var m = c.className.match(/pm-chip--(\w+)/); return [c.textContent, m ? m[1] : '']; });
    // Index into the runs list: 0 Germany, 1 France, 2 United Kingdom, 3 Sweden.
    var START = [['Calculating', 'calc'], finals[1], ['Approved', ''], ['Filing submitted', '']];
    // Older events, newest first; they sit below the three in the markup and scroll away.
    var OLDER = [['14:01:52', 'pay_run.approved', 'fr', 'France'], ['14:01:37', 'pay_run.approved', 'gb', 'United Kingdom'], ['14:01:09', 'filing.submitted', 'se', 'Sweden']];
    var live = $$(ol, 'li').reverse();   // the markup lists oldest first; show newest on top
    live.forEach(function (li) { ol.appendChild(li); });
    OLDER.forEach(function (e) {
      var li = document.createElement('li');
      li.innerHTML = '<time>' + e[0] + '</time><code>' + e[1] + '</code><span><i class="pm-flag dc-' + e[2] + '" aria-hidden="true"></i> ' + e[3] + '</span>';
      ol.appendChild(li);
    });
    var items = $$(ol, 'li'), N = live.length;
    // Each step: [time, run index, event index (in newest-first order)].
    var STEPS = [[1.0, 0, 2], [2.8, 2, 1], [4.6, 3, 0]];
    ol.classList.add('pm-window');
    function measure() { var h = items[N].offsetHeight || items[0].offsetHeight; ol.style.setProperty('--pm-row', h + 'px'); ol.style.blockSize = (h * N) + 'px'; }
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(ol); measure();
    var lastK = -1;
    return {
      fade: [fig.querySelector('.pm-runs'), ol],
      T: { out: 9.6 },
      render: function (t) {
        var k = 0;
        chips.forEach(function (c, i) {
          var st = START[i];
          STEPS.forEach(function (s) { if (s[1] === i && t >= s[0]) st = finals[i]; });
          setChip(c, st[0], st[1]);
        });
        STEPS.forEach(function (s) { if (t >= s[0]) k++; });
        if (k !== lastK) {
          ol.style.setProperty('--pm-k', String(N - k));
          items.forEach(function (li, i) {
            var shown = i >= N - k && i < 2 * N - k;
            li.setAttribute('aria-hidden', shown ? 'false' : 'true');
            li.classList.toggle('is-new', k > lastK && lastK >= 0 && i === N - k);
          });
          lastK = k;
        }
      }
    };
  }

  // ---------- Providers: rows advance draft → approved → paid ----------
  function consoleStory(fig) {
    var NAMES = ['', 'Draft', 'Approved', 'Paid'], MOD = ['', 'draft', 'approved', 'paid'];
    var rows = $$(fig, '.pm-table tbody tr').map(function (r) {
      var st = r.querySelector('.pm-st'), bars = $$(r, '.pm-steps i');
      return { st: st, bars: bars, final: NAMES.indexOf(st.textContent.trim()) };
    });
    var chip = fig.querySelector('.pm-foot .pm-chip');
    // [time, row]: each listed row moves up one stage, in this order.
    var STEPS = [[1.0, 1], [1.9, 0], [2.8, 4], [3.7, 3], [4.6, 6]];
    var start = rows.map(function (r, i) {
      var moves = STEPS.filter(function (s) { return s[1] === i; }).length; return r.final - moves;
    });
    return {
      fade: [fig.querySelector('.pm-table tbody'), fig.querySelector('.pm-foot')],
      T: { out: 9.6 },
      render: function (t) {
        var count = [0, 0, 0, 0];
        rows.forEach(function (r, i) {
          var s = start[i];
          STEPS.forEach(function (x) { if (x[1] === i && t >= x[0]) s++; });
          count[s]++;
          if (r.st.textContent !== NAMES[s]) { r.st.textContent = NAMES[s]; r.st.className = 'pm-st pm-st--' + MOD[s]; swap(r.st); }
          r.bars.forEach(function (b, j) { b.classList.toggle('is-done', j < s); });
        });
        var txt = count[3] + ' paid · ' + count[2] + ' approved · ' + count[1] + ' draft';
        if (chip.textContent !== txt) { chip.textContent = txt; swap(chip); }
      }
    };
  }

  var STORIES = { run: runStory, brand: brandStory, console: consoleStory };

  function setup(fig) {
    var kind = fig.getAttribute('data-pm'), story = STORIES[kind] && STORIES[kind](fig);
    if (!story) return;
    var OUT = story.T.out, RESET = OUT + 0.4, LOOP = RESET + 0.1, HOLD = OUT - 0.01;
    story.fade.forEach(function (el) { el && el.classList.add('pm-fade'); });

    // Pause control, beside the caption.
    var cap = fig.querySelector('figcaption'), meta = document.createElement('div'), btn = document.createElement('button');
    meta.className = 'pm-meta'; fig.insertBefore(meta, cap); meta.appendChild(cap);
    btn.type = 'button'; btn.className = 'pm-toggle'; btn.setAttribute('aria-label', 'Pause animation'); btn.innerHTML = PAUSE + PLAY;
    meta.appendChild(btn);

    // F14: open on the finished state and hold it for 3 s, then loop the story from its start.
    var t = Math.max(0, OUT - 3), last = null, raf = 0, running = false, userPaused = false, onScreen = true;
    function apply() {
      story.render(t >= RESET ? 0 : t);
      fig.classList.toggle('pm-out', t >= OUT);
    }
    function frame(now) {
      if (last !== null) { t += Math.min(0.1, (now - last) / 1000); if (t >= LOOP) t = 0; }
      last = now; apply(); raf = requestAnimationFrame(frame);
    }
    function play() { if (running) return; running = true; last = null; raf = requestAnimationFrame(frame); }
    function stop() {
      running = false; cancelAnimationFrame(raf);
      if (t >= OUT) { t = HOLD; apply(); }   // never freeze on the fade between loops
    }
    function sync() { (!mq.matches && !userPaused && onScreen && !document.hidden) ? play() : stop(); }
    function setMotion() {
      if (mq.matches) {
        stop(); fig.classList.remove('pm-anim'); t = HOLD; apply(); btn.hidden = true;
      } else {
        fig.classList.add('pm-anim'); btn.hidden = false; apply(); sync();
      }
    }
    btn.addEventListener('click', function () {
      userPaused = !userPaused; fig.classList.toggle('is-paused-user', userPaused);
      btn.setAttribute('aria-label', userPaused ? 'Play animation' : 'Pause animation'); sync();
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }, { threshold: 0.15 }).observe(fig);
    document.addEventListener('visibilitychange', sync);
    if (mq.addEventListener) mq.addEventListener('change', setMotion); else if (mq.addListener) mq.addListener(setMotion);
    setMotion();
    fig.classList.add('pm-ready');
  }

  function boot() { $$(document, '[data-pm]').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
