/* Khaled Anter — site script.
   nav states and the draggable page pill, the background field, the clock and
   tick, the headline sequence and the pointer. Everything is guarded, so one
   file serves every page. */
(function () {
  'use strict';

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  var glass = document.getElementById('navglass');
  var head = document.querySelector('.hero') || document.querySelector('.phead');

  if (nav) {
    var onScroll = function () {
      var y = window.scrollY || 0;
      var h = head ? head.offsetHeight : window.innerHeight;
      nav.classList.toggle('stuck', y > h - 96);
      nav.classList.toggle('scrolled', y > 2);
      if (glass) glass.classList.toggle('on', y > 2);
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();

    /* the sheen follows the pointer across the glass */
    nav.addEventListener('pointermove', function (e) {
      var r = nav.getBoundingClientRect();
      nav.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  var menuBtn = document.getElementById('menuBtn');
  var sheet = document.getElementById('sheet');
  var sheetClose = document.getElementById('sheetClose');
  if (menuBtn && sheet) {
    menuBtn.addEventListener('click', function () {
      var open = sheet.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    });
    if (sheetClose) sheetClose.addEventListener('click', function () {
      sheet.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      document.documentElement.style.overflow = '';
    });
    addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet.classList.contains('open')) sheetClose.click();
    });
  }

  /* the page you are on carries the dot */
  var here = (location.pathname.split('/').pop() || 'index.html');
  if (here === '') here = 'index.html';
  var mark = function (a) {
    var href = (a.getAttribute('href') || '').split('#')[0].split('/').pop();
    if (href === here) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
  };
  [].forEach.call(document.querySelectorAll('.navlinks a, .sheet a'), mark);

  /* ---------- the page pill: pick it up and drop it on another page ---------- */
  (function () {
    var links = document.querySelector('.navlinks');
    if (!links || !window.PointerEvent) return;
    var ghost = null, origin = null, target = null;
    var startX = 0, startY = 0, moved = false, box = null, baseLeft = 0, dead = false;

    var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

    var targetAt = function (x, y) {
      var items = links.querySelectorAll('a');
      for (var i = 0; i < items.length; i++) {
        var r = items[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return items[i];
      }
      return null;
    };
    var clearTarget = function () {
      if (target) target.classList.remove('droptarget');
      target = null;
    };
    var blockDrag = function (ev) { ev.preventDefault(); };
    var off = function (e) {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('dragstart', blockDrag, true);
      links.classList.remove('dragging');
      document.documentElement.style.cursor = '';
      if (origin) { try { origin.releasePointerCapture(e.pointerId); } catch (err) {} }
    };

    function onMove(e) {
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!moved) { moved = true; document.documentElement.style.cursor = 'grabbing'; }
      var x = clamp(baseLeft + dx, box.left, box.right - ghost.offsetWidth);
      ghost.style.transform = 'translate3d(' + (x - baseLeft) + 'px,0,0)';
      var t = targetAt(e.clientX, e.clientY);
      if (t !== target) {
        clearTarget();
        if (t && t !== origin) { target = t; target.classList.add('droptarget'); }
      }
      if (e.cancelable) e.preventDefault();
    }

    function onUp(e) {
      off(e);
      if (e.type === 'pointercancel') {
        clearTarget();
        if (ghost) { ghost.remove(); ghost = null; }
        return;
      }
      if (!moved) {
        if (ghost) { ghost.remove(); ghost = null; }
        return;
      }
      /* the browser still fires a click on the pill we picked up; swallow it */
      var kill = function (ev) { ev.preventDefault(); ev.stopPropagation(); removeEventListener('click', kill, true); };
      addEventListener('click', kill, true);
      var herePage = (location.pathname.split('/').pop() || 'index.html');
      var href = target ? (target.getAttribute('href') || '').split('#')[0] : '';
      if (href && href !== herePage) { location.href = href; return; }
      clearTarget();
      var g = ghost; ghost = null;
      g.classList.remove('live');
      g.style.transform = 'translate3d(0,0,0)';
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 220);
    }

    links.addEventListener('pointerdown', function (e) {
      if (dead || e.button !== 0 || e.pointerType !== 'mouse') return;
      if (reduce && reduce.matches) return;
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a || !a.classList.contains('on')) return;
      origin = a; startX = e.clientX; startY = e.clientY; moved = false; target = null;
      box = links.getBoundingClientRect();
      var r = a.getBoundingClientRect();
      baseLeft = r.left;
      ghost = document.createElement('span');
      ghost.className = 'dragpill live';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.left = r.left + 'px';
      ghost.style.top = r.top + 'px';
      ghost.style.width = r.width + 'px';
      ghost.style.height = r.height + 'px';
      document.body.appendChild(ghost);
      links.classList.add('dragging');
      addEventListener('dragstart', blockDrag, true);
      try { a.setPointerCapture(e.pointerId); } catch (err) {}
      addEventListener('pointermove', onMove);
      addEventListener('pointerup', onUp);
      addEventListener('pointercancel', onUp);
    });

    if (reduce && reduce.addEventListener) reduce.addEventListener('change', function (e) { dead = e.matches; });
  })();

  /* ---------- the pointer ---------- */
  (function () {
    if (!window.matchMedia || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    if (reduce && reduce.matches) return;
    var el = document.createElement('div');
    el.className = 'cursor';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="ring"></span><span class="dot"></span>';
    document.body.appendChild(el);
    document.documentElement.classList.add('cursor-on');
    var ring = el.querySelector('.ring'), dot = el.querySelector('.dot');
    var x = -100, y = -100, rx = x, ry = y, live = false;

    addEventListener('pointermove', function (e) {
      x = e.clientX; y = e.clientY;
      if (!live) { live = true; el.classList.add('on'); }
    }, { passive: true });
    addEventListener('pointerdown', function () { el.classList.add('down'); });
    addEventListener('pointerup', function () { el.classList.remove('down'); });
    addEventListener('pointerleave', function () { el.classList.remove('on'); live = false; });
    addEventListener('pointerover', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var field = t.closest('input,textarea,select,[contenteditable]');
      var hot = t.closest('a,button,[role="button"],h1.line,.brand');
      el.classList.toggle('text', !!field);
      el.classList.toggle('hot', !!hot && !field);
    });

    (function frame() {
      rx += (x - rx) * 0.22; ry += (y - ry) * 0.22;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      ring.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)';
      requestAnimationFrame(frame);
    })();
  })();

  /* ---------- the field behind the page ---------- */
  (function () {
    var c = document.getElementById('stars');
    if (!c || !window.drawField) return;
    var ctx = c.getContext('2d'), W = 1440, H = 900;
    var variant = c.getAttribute('data-variant') || 'hero';
    function paint() {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = window.innerWidth, h = window.innerHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      var s = Math.max(w / W, h / H);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, (w * dpr - W * s * dpr) / 2, (h * dpr - H * s * dpr) / 2);
      window.drawField(ctx, variant, 20261220);
    }
    paint();
    var t;
    addEventListener('resize', function () { clearTimeout(t); t = setTimeout(paint, 180); });

    /* the field sits a little behind the page: it drifts against the pointer */
    if (reduce && reduce.matches) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, moving = false;
    addEventListener('pointermove', function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * -16;
      ty = (e.clientY / window.innerHeight - 0.5) * -12;
      if (!moving) { moving = true; requestAnimationFrame(step); }
    }, { passive: true });
    function step() {
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      c.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0) scale(1.02)';
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) requestAnimationFrame(step);
      else moving = false;
    }
  })();

  /* ---------- clock and tick ---------- */
  (function () {
    var c = document.getElementById('clock');
    if (c) {
      var clock = function () {
        var d = new Date();
        c.textContent = d.toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Africa/Cairo' });
      };
      clock(); setInterval(clock, 1000);
    }
    var tk = document.getElementById('tick');
    if (tk) {
      var h = '', used = 0, rr = 20261220;
      function n() { rr = (rr * 1103515245 + 12345) & 0x7fffffff; return rr / 0x7fffffff; }
      while (used < 190) {
        var w = 1 + Math.floor(n() * 3), gap = 1 + Math.floor(n() * 2), hh = 4 + Math.floor(n() * 8);
        h += '<i style="width:' + w + 'px;height:' + hh + 'px;margin-right:' + gap + 'px"></i>'; used += w + gap;
      }
      tk.innerHTML = h;
    }
  })();

  /* ---------- the headline: three roles, one of them showing ---------- */
  (function () {
    var lineEl = document.querySelector('.line');
    if (!lineEl) return;

    var LINES = [].slice.call(document.querySelectorAll('.line .ln'));
    if (!LINES.length) return;
    var KICKS = [].slice.call(document.querySelectorAll('.vk .v'));
    var heroEl = document.querySelector('.hero');
    var HOLD = 1000, SD = 1000 / 24, NSTEP = 12, STEP = HOLD + NSTEP * SD, TOTAL = 2 * STEP + HOLD;
    var COLCSS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hero-col')) || 740;
    var COL = COLCSS, A = 5.2, KA = 1.6, VERT = 0.7;
    var BANDS = [[0, 18], [18, 34], [34, 55], [55, 100]];
    var FS = 96;
    var SEQ = [
      { o: 1.00, s: 4.2, sl: [-6, 3, -2, 7] },
      { o: 1.00, s: -3.4, sl: [5, -7, 4, -3] },
      { o: 0.72, s: 6.8, sl: [-9, 6, -4, 2] },
      { o: 0.38, s: 1.6, sl: null },
      { o: 0.14, s: 7.5, sl: [7, -5, 3, -8] },
      { o: 0.00, s: 0.0, sl: null },
      { o: 0.00, s: 0.0, sl: null },
      { o: 0.00, s: 0.0, sl: null },
      { o: 0.30, s: 6.2, sl: [-7, 4, -3, 6] },
      { o: 0.75, s: 2.2, sl: [3, -2, 1, -3] },
      { o: 1.00, s: 0.6, sl: null },
      { o: 1.00, s: 0.0, sl: null }
    ];

    function build(el) {
      var g = document.createElement('span'); g.className = 'grp';
      el.parentNode.insertBefore(g, el); g.appendChild(el);
      var mk = function (cls, inner) {
        var n = document.createElement('span'); n.className = cls; n.setAttribute('aria-hidden', 'true');
        n.innerHTML = inner; g.insertBefore(n, el); return n;
      };
      var r = mk('ca r', el.innerHTML), b = mk('ca b', el.innerHTML);
      var sl = BANDS.map(function (bd) {
        var n = document.createElement('span'); n.className = 'slice'; n.setAttribute('aria-hidden', 'true'); n.innerHTML = el.innerHTML;
        n.style.clipPath = 'inset(' + bd[0] + '% 0 ' + (100 - bd[1]) + '% 0)';
        g.appendChild(n); return n;
      });
      return { grp: g, base: el, r: r, b: b, sl: sl };
    }
    var LN = LINES.map(build), KC = KICKS.map(build);
    var narrow = function () { return window.matchMedia('(max-width:760px)').matches; };

    function measure() {
      if (narrow()) {
        lineEl.style.fontSize = '';
        lineEl.style.height = 'auto';
        var hs = LINES.map(function (l) { return l.getBoundingClientRect().height; });
        lineEl.style.height = Math.ceil(Math.max.apply(null, hs)) + 'px';
        window.__fs = 'narrow'; return;
      }
      var pad0 = parseFloat(getComputedStyle(heroEl).paddingLeft) || 80;
      COL = Math.min(COLCSS, Math.max(240, heroEl.clientWidth - pad0 * 2));
      lineEl.style.fontSize = '96px';
      var need = 0;
      LINES.forEach(function (l) { need = Math.max(need, l.getBoundingClientRect().width); });
      FS = Math.min(96, 96 * COL / need);
      lineEl.style.fontSize = FS.toFixed(2) + 'px';
      var hb = heroEl.getBoundingClientRect(), lb = lineEl.getBoundingClientRect();
      var pad = parseFloat(getComputedStyle(heroEl).paddingLeft) || 80;
      var maxRight = Math.max.apply(null, LINES.map(function (l) { return l.getBoundingClientRect().width; }));
      var top = lb.top - hb.top + 6, bot = lb.bottom - hb.top - 14;
      var brks = [].slice.call(document.querySelectorAll('.brk'));
      if (brks.length === 4) {
        brks[0].style.left = (pad - 16) + 'px'; brks[2].style.left = (pad - 16) + 'px';
        var right = heroEl.clientWidth - (pad + maxRight) - 16;
        brks[1].style.right = right + 'px'; brks[3].style.right = right + 'px';
        brks[0].style.top = top + 'px'; brks[1].style.top = top + 'px';
        brks[2].style.top = (bot - 14) + 'px'; brks[3].style.top = (bot - 14) + 'px';
        brks.forEach(function (b) {
          b.style.borderTopWidth = '1px'; b.style.borderBottomWidth = '1px';
          b.style.borderLeftWidth = (b.classList.contains('a') || b.classList.contains('c')) ? '1px' : '0';
          brks.forEach(function (x) { });
          b.style.borderRightWidth = (b.classList.contains('b') || b.classList.contains('d')) ? '1px' : '0';
        });
      }
      window.__fs = FS.toFixed(1);
    }

    function paint(i, o, split, sl) {
      [[LN[i], A], [KC[i], KA]].forEach(function (pair) {
        var it = pair[0], amp = pair[1];
        if (!it) return;
        var s = split * amp, v = VERT * Math.sign(split) * Math.min(1, Math.abs(split));
        it.grp.style.opacity = o;
        it.r.style.transform = 'translate3d(' + (-s).toFixed(2) + 'px,' + (-v).toFixed(2) + 'px,0)';
        it.b.style.transform = 'translate3d(' + (s).toFixed(2) + 'px,' + (v).toFixed(2) + 'px,0)';
        it.sl.forEach(function (n, k) {
          var off = sl ? sl[k] : 0;
          n.style.transform = 'translate3d(' + off + 'px,0,0)'; n.style.opacity = sl ? 1 : 0;
        });
      });
    }
    function clearAll() { LN.concat(KC).forEach(function (it) { it.grp.style.opacity = 0; }); }

    var cur = 0, nextIdx = 1, timer = 0, bootT = 0, busy = false;

    function announce(i) {
      LINES.forEach(function (el, k) {
        if (k === i) el.removeAttribute('aria-hidden');
        else el.setAttribute('aria-hidden', 'true');
      });
    }

    function setT(t) {
      var i0 = Math.min(Math.floor(t / STEP), 2), local = t - i0 * STEP;
      clearAll();
      if (local < HOLD) { paint(cur, 1, 0, null); return; }
      var k = Math.max(0, Math.min(NSTEP - 1, Math.round((local - HOLD) / SD)));
      var st = SEQ[k], idx = k < 8 ? cur : nextIdx;
      if (st.o > 0) paint(idx, st.o, st.s, st.sl);
    }

    function reset() {
      LN.concat(KC).forEach(function (it) {
        it.grp.style.opacity = 0;
        it.r.style.transform = '';
        it.b.style.transform = '';
        it.sl.forEach(function (n) { n.style.transform = ''; n.style.opacity = 0; });
      });
      lineEl.style.transform = '';
    }

    function holdAt(i) {
      if (timer) { clearInterval(timer); timer = 0; }
      busy = false;
      cur = i; nextIdx = (i + 1) % 3;
      clearAll(); paint(cur, 1, 0, null);
      announce(cur);
      document.body.dataset.play = 'idle';
    }

    function play() {
      if (timer) { clearInterval(timer); timer = 0; }
      if (bootT) { clearTimeout(bootT); bootT = 0; }
      reset();
      busy = true;
      cur = 0; nextIdx = 1;
      document.body.dataset.play = 'run';
      var step = 1000 / 24, n = 0;
      var tick = function () {
        var t = n * step; n++;
        if (t >= TOTAL) { holdAt(2); return; }
        setT(t);
      };
      setT(0); tick(); timer = setInterval(tick, step);
    }

    /* one step forward, on a click or the keyboard */
    function advance() {
      if (busy) return;
      if (timer) { clearInterval(timer); timer = 0; }
      if (bootT) { clearTimeout(bootT); bootT = 0; }
      var from = cur, to = (cur + 1) % 3;
      if (reduce && reduce.matches) { holdAt(to); return; }
      cur = from; nextIdx = to;
      busy = true;
      document.body.dataset.play = 'run';
      var t0 = from * STEP + HOLD, t1 = from * STEP + STEP, step = 1000 / 24, n = 0;
      var tick = function () {
        var t = t0 + n * step; n++;
        if (t >= t1) { holdAt(to); return; }
        setT(t);
      };
      setT(t0); tick(); timer = setInterval(tick, step);
    }

    var QS = new URLSearchParams(location.search);
    var FREEZE = QS.get('t') !== null;

    function boot() {
      measure();
      if (FREEZE) {
        var fz = parseFloat(QS.get('t'));
        cur = Math.min(Math.floor(fz / STEP), 2); nextIdx = (cur + 1) % 3;
        setT(fz); announce(cur);
        document.body.dataset.play = 'idle';
        return;
      }
      if (reduce && reduce.matches) { holdAt(0); return; }
      bootT = setTimeout(play, 260);
    }

    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);

    lineEl.addEventListener('click', advance);
    lineEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); advance(); }
    });
    window.addEventListener('resize', function () {
      measure();
      if (!FREEZE && !busy) { clearAll(); paint(cur, 1, 0, null); }
    });
  })();
})();
