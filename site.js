/* Khaled Anter — site script.
   The switcher, the pointer, the field, the clock, the strip that indexes a
   page, the rail that says where you are in the reel, the headline sequence
   and the wall's neighbours. Everything is guarded, so one file serves every
   page. */
(function () {
  'use strict';

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var smooth = !(reduce && reduce.matches);

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  if (nav) {
    var prog = document.querySelector('.navprogress');
    var progFill = prog ? prog.querySelector('i') : null;
    var onScroll = function () {
      var y = window.scrollY || 0;
      var room = document.documentElement.scrollHeight - window.innerHeight;
      nav.classList.toggle('scrolled', y > 2);
      if (prog) {
        prog.classList.toggle('on', room > 24);
        if (progFill && room > 0) progFill.style.transform = 'scaleX(' + Math.min(1, y / room).toFixed(4) + ')';
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  /* the switcher: one control that says where you are and opens the index */
  var sw = document.getElementById('sw');
  var swBtn = document.getElementById('swBtn');
  var swTimer = 0;
  function swSet(on) {
    if (!sw || !swBtn) return;
    sw.classList.toggle('open', on);
    swBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  if (sw && swBtn) {
    swBtn.addEventListener('click', function (e) { e.stopPropagation(); swSet(!sw.classList.contains('open')); });
    sw.addEventListener('pointerenter', function () { clearTimeout(swTimer); swSet(true); });
    sw.addEventListener('pointerleave', function () { clearTimeout(swTimer); swTimer = setTimeout(function () { swSet(false); }, 240); });
    sw.addEventListener('focusin', function () { clearTimeout(swTimer); swSet(true); });
    sw.addEventListener('focusout', function (e) { if (!sw.contains(e.relatedTarget)) swSet(false); });
    addEventListener('click', function (e) { if (sw && !sw.contains(e.target)) swSet(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') swSet(false); });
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
  [].forEach.call(document.querySelectorAll('.sw-panel a, .sheet a'), mark);
  var swCur = document.querySelector('.sw-cur');
  var swOn = document.querySelector('.sw-panel a.on');
  if (swCur && swOn) swCur.textContent = swOn.querySelector('.sw-l').textContent;

  /* ---------- the pointer: the arrow you know, on a pixel grid ----------
     One bitmap, drawn twice: white arrow with a black edge on the dark
     ground, black arrow with a white edge over anything light. The tip is
     the hotspot, so nothing shifts when it changes. */
  (function () {
    var el = document.getElementById('pxcursor');
    if (!el) return;
    var fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (!fine || (reduce && reduce.matches)) { el.parentNode.removeChild(el); return; }

    /* the size the OS draws its own arrow: 16 x 24 CSS px. One sprite
       pixel per device pixel, so it is sharp at any pixel ratio and never
       gets scaled up into a blur. */
    var CW = 16, CH = 24, DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
    var S = 24 / 19;
    var POLY = [[0.6, 0], [0.6, 16.2], [4.3, 12.4], [6.7, 18.2], [8.9, 17.3], [6.4, 11.4], [11.2, 11.4]]
      .map(function (q) { return [q[0] * S, q[1] * S]; });
    var grid = [], x, y;
    function inside(px, py) {
      var c = false, i, j, xi, yi, xj, yj;
      for (i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
        xi = POLY[i][0]; yi = POLY[i][1]; xj = POLY[j][0]; yj = POLY[j][1];
        if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) c = !c;
      }
      return c;
    }
    for (y = 0; y < CH; y++) { grid[y] = []; for (x = 0; x < CW; x++) grid[y][x] = inside(x + 0.5, y + 0.5) ? 'W' : '.'; }
    for (y = 0; y < CH; y++) for (x = 0; x < CW; x++) {
      if (grid[y][x] !== '.') continue;
      var near = false;
      for (var dy = -1; dy <= 1 && !near; dy++) for (var dx = -1; dx <= 1; dx++) {
        var ny = y + dy, nx = x + dx;
        if (ny < 0 || nx < 0 || ny >= CH || nx >= CW) continue;
        if (grid[ny][nx] === 'W') { near = true; break; }
      }
      if (near) grid[y][x] = 'O';
    }

    var cv = el.querySelector('.arw'), cx2 = cv.getContext('2d');
    cv.width = CW * DPR; cv.height = CH * DPR;
    cv.style.width = CW + 'px';
    cv.style.height = CH + 'px';
    cx2.imageSmoothingEnabled = false;

    var dark = true;
    function paint(isDark) {
      dark = isDark;
      cx2.clearRect(0, 0, CW * DPR, CH * DPR);
      for (var yy = 0; yy < CH; yy++) for (var xx = 0; xx < CW; xx++) {
        var c = grid[yy][xx];
        if (c === '.') continue;
        cx2.fillStyle = c === 'W' ? (isDark ? '#FFFFFF' : '#000000') : (isDark ? '#000000' : '#FFFFFF');
        cx2.fillRect(xx * DPR, yy * DPR, DPR, DPR);
      }
    }
    paint(true);

    /* is the page under this point light or dark? */
    var cacheEl = null, cacheVal = true;
    function luminance(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
    function lightUnder(px, py) {
      var t = document.elementFromPoint(px, py);
      if (!t) return false;
      if (t === cacheEl) return cacheVal;
      var node = t, steps = 0, found = false, col = null;
      while (node && node.nodeType === 1 && steps++ < 14) {
        var bg = getComputedStyle(node).backgroundColor || '';
        var m = bg.match(/rgba?\(([^)]+)\)/);
        if (m) {
          var p = m[1].split(',').map(parseFloat);
          var a = p.length > 3 ? p[3] : 1;
          if (a > 0.55) { col = p; found = true; break; }
        }
        node = node.parentElement;
      }
      var light = false;
      if (found && col) light = luminance(col[0], col[1], col[2]) > 0.55;
      else if (t.closest && t.closest('[data-light]')) light = true;
      cacheEl = t; cacheVal = light;
      return light;
    }

    var hot = false, live = false;
    function place(px, py) { el.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)'; }
    function theme(px, py) {
      var light = lightUnder(px, py);
      if (light === dark) paint(!light);
    }

    /* the pointer is already where it was on the page you came from */
    var sx = -1, sy = -1;
    try {
      var last = sessionStorage.getItem('px');
      if (last) { var a = last.split(','); sx = +a[0]; sy = +a[1]; }
    } catch (e) {}
    if (sx >= 0) { place(sx, sy); el.classList.add('on'); }

    addEventListener('pointermove', function (e) {
      var px = e.clientX, py = e.clientY;
      if (!live) { live = true; el.classList.add('on'); }
      place(px, py);
      theme(px, py);
      try { sessionStorage.setItem('px', px + ',' + py); } catch (e2) {}
    }, { passive: true });
    addEventListener('pointerdown', function () { el.classList.add('down'); });
    addEventListener('pointerup', function () { el.classList.remove('down'); });
    addEventListener('pointerleave', function () { el.classList.remove('on'); live = false; });
    addEventListener('pointerover', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var field = t.closest('input,textarea,select,[contenteditable]');
      el.classList.toggle('text', !!field);
    });
    addEventListener('blur', function () { el.classList.remove('on'); live = false; });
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

  /* ---------- the clock, on a twelve hour day ---------- */
  (function () {
    var c = document.getElementById('clock');
    if (!c) return;
    var clock = function () {
      var d = new Date();
      var s = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZone: 'Africa/Cairo' });
      c.textContent = s.replace(/\s?(AM|PM)$/i, function (m, p) { return ' ' + p.toUpperCase(); });
    };
    clock(); setInterval(clock, 1000);
  })();

  /* ---------- the strip under the title: everything on the page, indexed ----------
     One bar per item, in reading order. Hover a bar to read what it is, click
     it to go there, and the bar of whatever you are looking at lights. */
  (function () {
    var tick = document.getElementById('tick');
    var lab = document.getElementById('ticklab');
    if (!tick) return;
    var items = [].slice.call(document.querySelectorAll('[data-t]'));
    if (!items.length) { tick.parentNode.removeChild(tick); if (lab) lab.parentNode.removeChild(lab); return; }
    var bars = [], rr = 20261220;
    function n() { rr = (rr * 1103515245 + 12345) & 0x7fffffff; return rr / 0x7fffffff; }
    items.forEach(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tb';
      b.setAttribute('aria-label', item.getAttribute('data-t'));
      var bar = document.createElement('i');
      bar.style.setProperty('--h', (5 + Math.floor(n() * 14)) + 'px');
      b.appendChild(bar);
      b.addEventListener('mouseenter', function () { if (lab) { lab.textContent = item.getAttribute('data-t'); lab.classList.add('on'); } });
      b.addEventListener('focus', function () { if (lab) { lab.textContent = item.getAttribute('data-t'); lab.classList.add('on'); } });
      b.addEventListener('mouseleave', function () { if (lab) lab.classList.remove('on'); });
      b.addEventListener('blur', function () { if (lab) lab.classList.remove('on'); });
      b.addEventListener('click', function () {
        item.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
      });
      tick.appendChild(b);
      bars.push(b);
    });
    if (!window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = items.indexOf(en.target);
        if (i < 0) return;
        if (en.isIntersecting) bars.forEach(function (b, k) { b.classList.toggle('on', k === i); });
      });
    }, { threshold: 0.6, rootMargin: '-10% 0px -10% 0px' });
    items.forEach(function (it) { io.observe(it); });
  })();

  /* ---------- the rail: where you are in the reel, on the right ---------- */
  (function () {
    var rail = document.getElementById('rail');
    var panels = [].slice.call(document.querySelectorAll('.panel'));
    if (!rail || panels.length < 2) { if (rail) rail.parentNode.removeChild(rail); return; }
    var segs = panels.map(function (p, i) {
      var b = document.createElement('b');
      b.setAttribute('role', 'button');
      b.setAttribute('tabindex', '0');
      var name = p.getAttribute('data-label') || ('Screen ' + (i + 1));
      b.setAttribute('aria-label', name);
      b.title = name;
      b.addEventListener('click', function () { p.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }); } });
      rail.appendChild(b);
      return b;
    });
    if (!window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = panels.indexOf(en.target);
        if (i < 0 || !en.isIntersecting) return;
        segs.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      });
    }, { threshold: 0.55 });
    panels.forEach(function (p) { io.observe(p); });
  })();

  /* ---------- the headline: three roles, one of them showing ---------- */
  (function () {
    var lineEl = document.querySelector('.line');
    if (!lineEl) return;

    var LINES = [].slice.call(document.querySelectorAll('.line .ln'));
    if (!LINES.length) return;
    var VW = [].slice.call(document.querySelectorAll('.vw i'));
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
    var LN = LINES.map(build);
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
      window.__fs = FS.toFixed(1);
    }

    function paint(i, o, split, sl) {
      var it = LN[i];
      if (!it) return;
      var s = split * A, v = VERT * Math.sign(split) * Math.min(1, Math.abs(split));
      it.grp.style.opacity = o;
      it.r.style.transform = 'translate3d(' + (-s).toFixed(2) + 'px,' + (-v).toFixed(2) + 'px,0)';
      it.b.style.transform = 'translate3d(' + (s).toFixed(2) + 'px,' + (v).toFixed(2) + 'px,0)';
      it.r.style.opacity = it.b.style.opacity = split ? 1 : 0;
      it.sl.forEach(function (n, k) {
        var off = sl ? sl[k] : 0;
        n.style.transform = 'translate3d(' + off + 'px,0,0)'; n.style.opacity = sl ? 1 : 0;
      });
    }
    function clearAll() { LN.forEach(function (it) { it.grp.style.opacity = 0; }); }

    var cur = 0, nextIdx = 1, timer = 0, bootT = 0, busy = false, shown = 0, said = -1;

    function announce(i) {
      if (said === i) return;
      said = i;
      LINES.forEach(function (el, k) {
        if (k === i) el.removeAttribute('aria-hidden');
        else el.setAttribute('aria-hidden', 'true');
      });
      VW.forEach(function (w, k) { w.classList.toggle('on', k === i); });
    }

    function setT(t, from, to) {
      var i0 = Math.min(Math.floor(t / STEP), 2), local = t - i0 * STEP;
      clearAll();
      if (local < HOLD) { paint(from, 1, 0, null); shown = from; announce(from); return; }
      var k = Math.max(0, Math.min(NSTEP - 1, Math.round((local - HOLD) / SD)));
      var st = SEQ[k], idx = k < 8 ? from : to;
      shown = idx;
      if (st.o > 0) paint(idx, st.o, st.s, st.sl);
      announce(idx);
    }

    function reset() {
      LN.forEach(function (it) {
        it.grp.style.opacity = 0;
        it.r.style.transform = ''; it.b.style.transform = '';
        it.sl.forEach(function (n) { n.style.transform = ''; n.style.opacity = 0; });
      });
      lineEl.style.transform = '';
    }

    function holdAt(i) {
      if (timer) { clearInterval(timer); timer = 0; }
      busy = false;
      cur = i; nextIdx = (i + 1) % 3; shown = i;
      clearAll(); paint(cur, 1, 0, null);
      announce(cur);
      document.body.dataset.play = 'idle';
    }

    function play() {
      if (timer) { clearInterval(timer); timer = 0; }
      if (bootT) { clearTimeout(bootT); bootT = 0; }
      reset();
      busy = true;
      cur = 0; nextIdx = 1; shown = 0;
      document.body.dataset.play = 'run';
      var step = 1000 / 24, n = 0;
      var tick = function () {
        var t = n * step; n++;
        if (t >= TOTAL) { holdAt(2); return; }
        var from = Math.min(Math.floor(t / STEP), 2);
        setT(t, from, Math.min(from + 1, 2));
      };
      setT(0, 0, 1); tick(); timer = setInterval(tick, step);
    }

    function advance() {
      if (timer) { clearInterval(timer); timer = 0; }
      if (bootT) { clearTimeout(bootT); bootT = 0; }
      var from = shown, to = (from + 1) % 3;
      if (reduce && reduce.matches) { holdAt(to); return; }
      cur = from; nextIdx = to;
      busy = true;
      document.body.dataset.play = 'run';
      var t0 = from * STEP + HOLD, t1 = from * STEP + STEP, step = 1000 / 24, n = 0;
      var tick = function () {
        var t = t0 + n * step; n++;
        if (t >= t1) { holdAt(to); return; }
        setT(t, from, to);
      };
      reset();
      setT(t0, from, to); tick(); timer = setInterval(tick, step);
    }

    var QS = new URLSearchParams(location.search);
    var FREEZE = QS.get('t') !== null;

    function boot() {
      measure();
      if (FREEZE) {
        var fz = parseFloat(QS.get('t'));
        cur = Math.min(Math.floor(fz / STEP), 2); nextIdx = (cur + 1) % 3; shown = cur;
        setT(fz, cur, Math.min(cur + 1, 2));
        announce(cur);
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

  /* ---------- what arrives as you move ---------- */
  (function () {
    if (reduce && reduce.matches) return;
    var els = [].slice.call(document.querySelectorAll(
      '.sechead, .row, .pcard, .sk, .lister .it, .links a, .links .static, .prose, .cvrow, .phead h1, .phead .lede, .foot .in, .notes'
    ));
    if (!els.length || !window.IntersectionObserver) return;
    els.forEach(function (el, i) {
      el.classList.add('rv');
      el.style.setProperty('--d', String(i % 4));
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) en.target.classList.add('in');
        else en.target.classList.remove('in');
      });
    }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- clicking the dots and the lines lights them ---------- */
  (function () {
    var c = document.getElementById('stars');
    if (!c || !window.field) return;

    function toField(clientX, clientY) {
      var w = window.innerWidth, h = window.innerHeight;
      var s = Math.max(w / window.field.W, h / window.field.H);
      return { x: (clientX - (w - window.field.W * s) / 2) / s, y: (clientY - (h - window.field.H * s) / 2) / s };
    }

    addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      var f = toField(e.clientX, e.clientY);
      var p = window.field.hitTest(f.x, f.y, 52);
      if (p) window.field.flareAt(p.x, p.y, true);
      else window.field.flareAt(f.x, f.y, false);
    }, { passive: true });

    var lines = document.querySelectorAll('.conn .cl');
    [].forEach.call(lines, function (g) {
      var dot = g.querySelector('circle');
      var clear = function () { g.classList.remove('lit'); if (dot) dot.classList.remove('lit'); };
      var light = function () {
        g.classList.add('lit');
        if (dot) dot.classList.add('lit');
        clearTimeout(g._t);
        g._t = setTimeout(clear, 1400);
      };
      g.addEventListener('click', light);
      g.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); light(); }
      });
    });
  })();

  /* ---------- page to page, where the browser cannot animate it itself ---------- */
  (function () {
    if (window.CSS && CSS.supports && CSS.supports('view-transition-name: none')) return;
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:|javascript:)/i.test(href)) return;
      if (a.host && a.host !== location.host) return;
      e.preventDefault();
      document.documentElement.classList.add('leaving');
      setTimeout(function () { location.href = href; }, 230);
    });
  })();

})();
