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
    var onScroll = function () {
      var y = window.scrollY || 0;
      var room = document.documentElement.scrollHeight - window.innerHeight;
      nav.classList.toggle('scrolled', y > 2);
      var lbl = document.getElementById('proglabel');
      if (lbl) {
        /* the panel that owns the middle of the screen, measured, not offsetTop */
        var ps = document.querySelectorAll('.reel > .panel'), cur = null, mid = window.innerHeight * 0.5;
        for (var i = 0; i < ps.length; i++) {
          var r = ps[i].getBoundingClientRect();
          if (r.top <= mid && r.bottom > mid) { cur = ps[i]; break; }
        }
        if (!cur) {
          var near = 1e9;
          for (var k = 0; k < ps.length; k++) {
            var rk = ps[k].getBoundingClientRect(), d = Math.abs(rk.top - mid);
            if (d < near) { near = d; cur = ps[k]; }
          }
        }
        if (cur) {
          var name = cur.getAttribute('data-label') || cur.id;
          if (lbl.textContent !== name) lbl.textContent = name;
        }
        lbl.classList.toggle('on', room > 24);
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('scrollend', onScroll);
    onScroll();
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
    /* a menu link closes the menu and takes you to the page */
    [].forEach.call(sheet.querySelectorAll('a[href^="#"]'), function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        sheet.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.documentElement.style.overflow = '';
        var id = (a.getAttribute('href') || '').replace('#', '');
        if (window.__navJump) { window.__navJump(id); return; }
        var ids = window.__reel ? window.__reel.ids() : [];
        var k = ids.indexOf(id);
        if (k >= 0 && window.__reel) window.__reel.go(k);
        else if (id) location.hash = '#' + id;
      });
    });
    addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet.classList.contains('open')) sheetClose.click();
    });
  }

  /* ---------- the clock, on a twelve hour day ---------- */
  (function () {
    var c = document.getElementById('clock');
    if (!c) return;
    var clock = function () {
      var d = new Date();
      var s = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Cairo' });
      c.textContent = s.replace(/\s?(AM|PM)$/i, function (m, p) { return ' ' + p.toUpperCase(); });
    };
    clock(); setInterval(clock, 1000);
  })();

/* ---------- the headline: three roles, one of them showing ---------- */
  (function () {
    var lineEl = document.querySelector('.line');
    if (!lineEl) return;

    var LINES = [].slice.call(document.querySelectorAll('.line .ln'));
    if (!LINES.length) return;
    var VW = [].slice.call(document.querySelectorAll('.vw i'));
    var heroEl = document.querySelector('.hero');
    var HOLD = 1100, SD = 1000 / 20, NSTEP = 12, STEP = HOLD + NSTEP * SD, TOTAL = 2 * STEP + HOLD;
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
      { o: 0.20, s: 0.0, sl: null },
      { o: 0.26, s: 0.0, sl: null },
      { o: 0.32, s: 0.0, sl: null },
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
      var sl = BANDS.map(function (bd, bi) {
        var n = document.createElement('span'); n.className = 'slice'; n.setAttribute('aria-hidden', 'true'); n.innerHTML = el.innerHTML;
        n.style.clipPath = 'inset(' + bd[0] + '% 0 ' + (100 - bd[1]) + '% 0)';
        n.style.color = bi % 2 ? 'var(--split-b)' : 'var(--split-r)';
        g.appendChild(n); return n;
      });
      return { grp: g, base: el, r: r, b: b, sl: sl };
    }
    var LN = LINES.map(build);
    /* the first role is on screen before any timer runs */
    try { paint(0, 1, 0); } catch (e) {}
    var narrow = function () { return window.matchMedia('(max-width:760px),(max-height:520px)').matches; };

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

    /* the slot is sized to the tallest role, so the paragraph under it cannot move */
    function reserve() {
      var rh = 0;
      LN.forEach(function (it) { rh = Math.max(rh, it.base.getBoundingClientRect().height); });
      if (rh > 0) { lineEl.style.height = Math.ceil(rh) + 'px'; lineEl.style.minHeight = Math.ceil(rh) + 'px'; }
    }

    function paint(i, o, split, sl) {
      /* the whole word is copied twice, once red and once cyan. The copies sit a
         few pixels out from the text, smeared and half faded, then close on it as
         the word arrives. Whole word, never sliced bands. */
      var it = LN[i];
      if (!it) return;
      it.grp.style.opacity = o;
      var sp = split || 0;
      if (it.r) { it.r.style.marginLeft = (-sp).toFixed(2) + 'px'; it.r.style.opacity = sp ? (0.55 * o) : 0; }
      if (it.b) { it.b.style.marginLeft = sp.toFixed(2) + 'px'; it.b.style.opacity = sp ? (0.55 * o) : 0; }
      (it.sl || []).forEach(function (n, k) {
        var d = (sl && sl[k]) ? sl[k] : 0;
        n.style.marginLeft = d.toFixed(2) + 'px';
        n.style.marginTop = (-d * 0.3).toFixed(2) + 'px';
        n.style.opacity = d ? (0.8 * o) : 0;
      });
    }
    function clearAll() { LN.forEach(function (it) { it.grp.style.opacity = 0; }); }

    var cur = 0, nextIdx = 1, timer = 0, bootT = 0, autoT = 0, busy = false, runId = 0, shown = 0, said = -1;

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
      if (local < HOLD) { paint(from, 1, 0); shown = from; announce(from); return; }
      var k = Math.max(0, Math.min(NSTEP - 1, Math.round((local - HOLD) / SD)));
      var st = SEQ[k], idx = k < 8 ? from : to;
      shown = idx;
      /* never leave the slot empty: the outgoing role holds a floor until the next arrives */
      paint(idx, st.o > 0 ? st.o : 0.55, st.s);
      announce(idx);
    }

    function slide(i, p, dir) {
      var it = LN[i]; if (!it) return;
      it.grp.style.position = 'absolute';
      it.grp.style.left = '0'; it.grp.style.top = '0'; it.grp.style.width = '100%';
      var H = lineEl.getBoundingClientRect().height || 0;
      it.grp.style.transform = 'translate3d(0,' + ((dir < 0 ? -p : (1 - p)) * H).toFixed(2) + 'px,0)';
      it.grp.style.opacity = 1;
    }
    function unslide() {
      LN.forEach(function (it) {
        it.grp.style.position = ''; it.grp.style.left = ''; it.grp.style.top = '';
        it.grp.style.width = ''; it.grp.style.transform = '';
      });
    }

    function reset() {
      LN.forEach(function (it) {
        it.grp.style.opacity = 0;
        it.r.style.transform = ''; it.b.style.transform = '';
        it.r.style.marginLeft = ''; it.b.style.marginLeft = '';
        (it.sl || []).forEach(function (n) { n.style.transform = ''; n.style.opacity = 0; n.style.marginLeft = ''; n.style.marginTop = ''; });
      });
      lineEl.style.transform = '';
      unslide();
    }

    function holdAt(i) {
      if (timer) { clearInterval(timer); timer = 0; }
      busy = false;
      cur = i; nextIdx = (i + 1) % 3; shown = i;
      unslide();
      clearAll(); paint(cur, 1, 0, null);
      announce(cur);
      document.body.dataset.play = 'idle';
      /* the reel keeps turning: after the hold, advance on its own */
      if (autoT) { clearTimeout(autoT); autoT = 0; }
      if (!FREEZE && !(reduce && reduce.matches)) {
        autoT = setTimeout(function () { autoT = 0; advance(); }, 2600);
      }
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
      var myRun = ++runId;
      setT(0, 0, 1); tick(); timer = setInterval(tick, step);
      /* a throttled tab must still land on a role, not on a blank frame */
      setTimeout(function () { if (busy && myRun === runId) holdAt(2); }, TOTAL + 400);
    }

    function advance() {
      if (timer) { clearInterval(timer); timer = 0; }
      if (autoT) { clearTimeout(autoT); autoT = 0; }
      if (bootT) { clearTimeout(bootT); bootT = 0; }
      var from = shown, to = (from + 1) % 3;
      if (reduce && reduce.matches) { holdAt(to); return; }
      cur = from; nextIdx = to;
      busy = true;
      document.body.dataset.play = 'run';
      var t0 = from * STEP + HOLD, t1 = from * STEP + STEP, step = 1000 / 24, n = 0, span = t1 - t0;
      var tick = function () {
        var t = t0 + n * step; n++;
        if (t >= t1) { holdAt(to); return; }
        var p = Math.min(1, Math.max(0, (t - t0) / span));
        var k = Math.max(0, Math.min(NSTEP - 1, Math.round(p * NSTEP)));
        var st = SEQ[k];
        /* the hacker glitch: the word tears itself into red and blue slices, stutters,
           disappears for a beat, then the next one snaps in the same way and settles */
        if (p < 0.52) {
          var flick = (n % 3 === 0) ? 0.25 : 1;
          paint(from, st.o * flick, st.s, st.sl);
          paint(to, 0, 0, null);
        } else {
          paint(from, 0, 0, null);
          paint(to, Math.min(1, st.o * 1.15), st.s, st.sl);
        }
      };
      var myRun = ++runId;
      reset();
      paint(from, 1, 0, null); paint(to, 0, 0, null);
      tick(); timer = setInterval(tick, step);
      setTimeout(function () { if (busy && myRun === runId) holdAt(to); }, (t1 - t0) + 400);
    }

    var QS = new URLSearchParams(location.search);
    var FREEZE = QS.get('t') !== null;

    function boot() {
      measure(); reserve();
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

    /* the first role is on screen at once: the headline must not wait for a font
       or for the sequence to start, so the largest paint is the first paint */
    measure(); reserve(); holdAt(0);
    if (autoT) { clearTimeout(autoT); autoT = 0; }   /* the sequence starts on its own once fonts are ready */

    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);

    /* the kicker holds two legible lines on a phone, and the chip stays beside it */
    var kickFit = function () {
      var k = document.querySelector('.kick .label');
      if (!k) return;
      if (window.matchMedia('(max-width:760px)').matches) {
        k.style.setProperty('font-size', '9.5px', 'important');
        k.style.setProperty('letter-spacing', '.05em', 'important');
        k.style.setProperty('white-space', 'normal', 'important');
        k.style.setProperty('line-height', '1.5', 'important');
        k.style.setProperty('max-width', 'calc(100% - 92px)', 'important');
        k.style.setProperty('display', 'inline-block', 'important');
        var chip = document.querySelector('.kick .vw');
        if (chip) chip.style.setProperty('margin-left', 'auto', 'important');
      } else {
        ['font-size','letter-spacing','white-space','line-height','max-width','display'].forEach(function (p) { k.style.removeProperty(p); });
      }
    };
    kickFit();
    window.addEventListener('resize', kickFit);

    var onScroll = function () { document.body.classList.toggle('scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    lineEl.addEventListener('click', advance);
    lineEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); advance(); }
    });
    /* a throttled or backgrounded tab must never come back to a blank headline */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && busy) holdAt(nextIdx);
    });
    window.addEventListener('resize', function () {
      measure(); reserve();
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
        /* reveal once and stay revealed: a row that is already in view must never paint faded */
        if (en.isIntersecting) en.target.classList.add('in');
      });
    }, { threshold: 0, rootMargin: '0px 0px -2% 0px' });
    els.forEach(function (el) { io.observe(el); });
    /* settle: anything in view at load or after a snap jump reveals even if the observer missed it */
    var settle = function () {
      els.forEach(function (el) {
        var b = el.getBoundingClientRect();
        if (b.bottom > 0 && b.top < window.innerHeight) el.classList.add('in');
      });
    };
    [80, 400, 900, 1600].forEach(function (d) { setTimeout(settle, d); });
    addEventListener('scroll', function () { clearTimeout(window.__rvT); window.__rvT = setTimeout(settle, 120); }, { passive: true });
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


  /* ---------- the nav: every item owns a panel, and a page with sub-pages
     unfolds them under the bar while you are inside it ---------- */
  (function () {
    var nav = document.getElementById('navbar');
    if (!nav) return;
    var items = [].slice.call(nav.querySelectorAll('.nbi'));
    var GROUPS = {
      '#top':      { ids: ['top'],                 label: 'Home' },
      '#about':    { ids: ['about', 'skills'], label: 'About' },
      '#projects': { ids: ['pdev'],                label: 'Projects' },
      '#contact':  { ids: ['links', 'garden-panel'], label: 'Contact' }
    };
    var SUBS = {};

    var sub = document.createElement('div');
    sub.className = 'navsub';
    sub.id = 'navsub';
    var subLinks = {};
    Object.keys(SUBS).forEach(function (owner) {
      SUBS[owner].forEach(function (pair) {
        var a = document.createElement('a');
        a.className = 'nsi';
        a.href = '#' + pair[0];
        a.textContent = pair[1];
        a.addEventListener('click', function (e) {
          e.preventDefault();
          jump(pair[0]);
        });
        sub.appendChild(a);
        subLinks[pair[0]] = a;
      });
    });
    /* the same two rectangles inside the phone menu, between Projects and Contact */
    var sheet = document.getElementById('sheet');
    var subM = null;
    if (sheet) {
      var pLink = sheet.querySelector('a[href="#projects"]');
      if (pLink) {
        subM = document.createElement('div');
        subM.className = 'navsub navsub--sheet';
        subM.id = 'navsubSheet';
        Object.keys(SUBS).forEach(function (owner) {
          SUBS[owner].forEach(function (pair) {
            var a = document.createElement('a');
            a.className = 'nsi';
            a.href = '#' + pair[0];
            a.textContent = pair[1];
            a.addEventListener('click', function (e) {
              e.preventDefault();
              if (sheet) sheet.classList.remove('open');
              jump(pair[0]);
            });
            subM.appendChild(a);
          });
        });
        pLink.parentNode.insertBefore(subM, pLink.nextSibling);
      }
    }

    /* the sub-pages ride inside the bar itself, between Projects and Contact */
    var anchor = null;
    items.forEach(function (a) { if (a.getAttribute('href') === '#contact') anchor = a; });
    if (anchor) nav.insertBefore(sub, anchor); else nav.appendChild(sub);

    function jump(id) {
      if (window.__jump && window.__jump(id)) return;
      var el = document.getElementById(id);
      if (el) { window.__snapTo(el, 'smooth'); return; }
      location.hash = '#' + id;
    }
    /* a menu href (#projects) means the first page of that group */
    window.__navJump = function (id) {
      var g = GROUPS['#' + String(id).replace('#', '')];
      jump(g ? g.ids[0] : String(id).replace('#', ''));
    };

    items.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var g = GROUPS[a.getAttribute('href')];
        if (g) jump(g.ids[0]);
      });
    });

    window.__navSync = function (panelId) {
      var owner = null;
      items.forEach(function (a) {
        var g = GROUPS[a.getAttribute('href')];
        var on = !!(g && g.ids.indexOf(panelId) >= 0);
        a.classList.toggle('on', on);
        if (on) { a.setAttribute('aria-current', 'true'); owner = a.getAttribute('href'); }
        else a.removeAttribute('aria-current');
      });
      var open = !!(owner && SUBS[owner]);
      sub.classList.toggle('on', open);
      if (subM) subM.classList.toggle('on', open);
      Object.keys(subLinks).forEach(function (id) {
        var on = id === panelId;
        subLinks[id].classList.toggle('on', on);
        if (on) subLinks[id].setAttribute('aria-current', 'true');
        else subLinks[id].removeAttribute('aria-current');
      });
    };
  })();


  /* the home panel owns the table and the clock; the rest carry the section index */
  (function () {
    var top = document.getElementById('top');
    if (!top || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        document.body.classList.toggle('on-home', e.isIntersecting && e.intersectionRatio > 0.35);
      });
    }, { threshold: [0, 0.35, 0.7] });
    io.observe(top);
  })();


  /* ---------- the name panel: one composer, one entry point ----------
     The inline form here was dead (its script is not loaded). The panel keeps a
     real button that opens the garden composer, which is the only form. */
  (function () {
    var open = document.getElementById('openName');
    if (!open) return;
    open.addEventListener('click', function () {
      var plus = document.querySelector('.gl-plus');
      if (!plus) return;
      plus.click();
      setTimeout(function () {
        var f = document.querySelector('#gl-form input[name="name"]');
        if (f) f.focus();
      }, 80);
    });
  })();

})();

/* ---------- project cards: a preview panel pinned to the hovered card ----------
   geometry and timing follow the reference: 400px panel, 0.15s fade, 0.2s
   ease-out scale from .96 with a 4.8px drop, and every other card in the grid
   dims to .35 while one is hovered. */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.pcard'));
  if (!cards.length) return;
  cards.forEach(function (c) {
    var shot = c.getAttribute('data-shot');
    if (!shot) return;
    var h3 = c.querySelector('h3');
    var note = c.querySelector('.note');
    var body = c.querySelector('.pc-body');
    var go = c.querySelector('.go');
    var href = go ? go.getAttribute('href') : '';
    var pv = document.createElement('div');
    pv.className = 'pv';
    pv.setAttribute('aria-hidden', 'true');

    var bar = document.createElement('div');
    bar.className = 'pv-bar';
    var host = href ? href.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'case study';
    var dots = document.createElement('span'); dots.className = 'pv-dots';
    var lab = document.createElement('span'); lab.className = 'pv-host'; lab.textContent = host;
    bar.appendChild(dots); bar.appendChild(lab);
    pv.appendChild(bar);

    if (shot) {
      var im = document.createElement('img');
      im.src = shot; im.alt = ''; im.width = 640; im.height = 400; im.decoding = 'async';
      pv.appendChild(im);
    } else {
      var bd = document.createElement('div');
      bd.className = 'pv-body';
      var t = document.createElement('b'); t.textContent = h3 ? h3.textContent : '';
      bd.appendChild(t);
      if (note) { var e = document.createElement('em'); e.textContent = note.textContent; bd.appendChild(e); }
      if (body) { var p = document.createElement('p'); p.textContent = body.textContent; bd.appendChild(p); }
      pv.appendChild(bd);
    }
    c.appendChild(pv);

    c.addEventListener('pointerenter', function () {
      var r = c.getBoundingClientRect();
      c.classList.toggle('pv-below', r.top < 360);
    });
  });
})();

/* ---------- skills: a small line icon beside each title, as in the reference ---------- */
(function () {
  var ICONS = {
    'Software Testing': '<circle cx="7.5" cy="7.5" r="5.6"/><path d="M5.1 7.6l1.7 1.7 3.2-3.4"/>',
    'Web and Mobile Testing': '<rect x="1.6" y="2.6" width="8.4" height="6"/><rect x="8.6" y="5.6" width="4.8" height="7.8" rx="1"/>',
    'API Testing': '<path d="M5.6 3.2c-1.4 0-1.6.7-1.6 2s-.5 2.3-2 2.3c1.5 0 2 .9 2 2.3s.2 2 1.6 2"/><path d="M9.4 3.2c1.4 0 1.6.7 1.6 2s.5 2.3 2 2.3c-1.5 0-2 .9-2 2.3s-.2 2-1.6 2"/>',
    'Test Management and Tools': '<rect x="1.8" y="2.4" width="11.4" height="3.2"/><rect x="1.8" y="9.4" width="11.4" height="3.2"/><path d="M4.2 4h.01M4.2 11h.01"/>',
    'Technical and Security': '<path d="M7.5 1.8l4.7 1.7v3.7c0 2.6-1.9 4.6-4.7 5.9-2.8-1.3-4.7-3.3-4.7-5.9V3.5z"/><path d="M5.4 7.5l1.5 1.5 2.8-2.9"/>',
    'Development': '<path d="M4.6 4.4L1.9 7.5l2.7 3.1"/><path d="M10.4 4.4l2.7 3.1-2.7 3.1"/><path d="M8.7 2.6l-2.4 9.8"/>'
  };
  var FALLBACK = '<circle cx="7.5" cy="7.5" r="5.4"/>';
  [].slice.call(document.querySelectorAll('.skills--tiles .sk')).forEach(function (sk) {
    var h = sk.querySelector('h3');
    if (!h || h.querySelector('.sk-i')) return;
    var d = ICONS[sk.getAttribute('data-t')] || FALLBACK;
    var sp = document.createElement('span');
    sp.className = 'sk-i';
    sp.setAttribute('aria-hidden', 'true');
    sp.innerHTML = '<svg viewBox="0 0 15 15" width="15" height="15" fill="none" stroke="currentColor" ' +
      'stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
    h.insertBefore(sp, h.firstChild);
  });
})();


/* ---------- an ordinary page: sections scroll, and the page knows which one you are on ---------- */
(function () {
  var reel = document.getElementById('reel');
  if (!reel) return;
  var panels = [].slice.call(reel.querySelectorAll(':scope > .panel'));
  if (!panels.length) return;

  /* the small bar on the right: one mark per section, the one you are on lit */
  var ind = document.createElement('div');
  ind.className = 'pind'; ind.id = 'pind'; ind.setAttribute('role', 'navigation'); ind.setAttribute('aria-label', 'Sections');
  var marks = [];
  panels.forEach(function (p, i) {
    var b = document.createElement('b');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('aria-label', 'Jump to ' + (p.getAttribute('data-label') || p.id));
    b.addEventListener('click', function () { window.__snapTo(p, 'smooth'); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.__snapTo(p, 'smooth'); }
    });
    ind.appendChild(b); marks.push(b);
  });
  document.body.appendChild(ind);

  var cur = -1;
  function setActive(i) {
    panels.forEach(function (p, k) { p.classList.toggle('is-active', k === i); });
    marks.forEach(function (m, k) { m.classList.toggle('on', k === i); });
    var id = panels[i].id;
    document.body.classList.toggle('on-garden', id === 'garden-panel');
    document.body.classList.toggle('on-foot', id === 'foot');
    if (window.__navSync) window.__navSync(id);
  }
  function update() {
    var line = window.innerHeight * 0.4, best = 0;
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].getBoundingClientRect().top <= line) best = i;
    }
    if (best !== cur) { cur = best; setActive(best); }
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();

  window.__jump = function (id) {
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].id === id) { window.__snapTo(panels[i], 'smooth'); return true; }
    }
    return false;
  };
})();
/* the home table scrolls and fades with the hero, like the rest of the panel */
/* the home table sits 26px from the window edge whatever the panel's padding is */
(function(){
  try{
    var m=document.querySelector('#top .meta')||document.querySelector('.meta');
    if(!m) return;
    var panel=m.closest('.panel')||m.parentElement;
    function place(){
      var pad=parseFloat(getComputedStyle(panel).paddingRight)||0;
      m.style.setProperty('right',(26-pad)+'px','important');
    }
    window.addEventListener('resize',place);
    setTimeout(place,600);
  }catch(e){}
})();
/* a panel's side padding changes when it becomes active, which shoves its content
   sideways mid-scroll. lock the resting padding on the two panels that showed it. */
/* a smooth jump can stop short when content above grows mid-scroll (a late font swap);
   once the scroll settles, put the target's top exactly at the top of the viewport */
window.__snapTo=function(el,behavior){
  if(!el) return;
  el.scrollIntoView({behavior:behavior||'smooth',block:'start'});
  var done=false;
  function fix(){
    if(done) return; done=true;
    var r=el.getBoundingClientRect();
    if(r.top>-2&&r.top<60&&Math.abs(r.top)>0.5){ window.scrollTo({top:r.top+window.scrollY,behavior:'auto'}); }
  }
  if('onscrollend' in window) window.addEventListener('scrollend',fix,{once:true});
  setTimeout(fix,2200);
};
(function(){
  try{
    function lock(){
      var wide=window.innerWidth>900;
      ['#top','#about'].forEach(function(sel){
        var p=document.querySelector(sel); if(!p) return;
        if(wide) p.style.setProperty('padding-right','200px','important');
        else p.style.removeProperty('padding-right');
        if(sel==='#about'){
          var cs=getComputedStyle(p);
          p.style.setProperty('--about-pad-l',cs.paddingLeft);
          p.style.setProperty('--about-pad-r',cs.paddingRight);
        }
      });
      centreHead();
    }
    function centreHead(){
      var hd=document.querySelector('#about .phead--centre');
      if(!hd) return;
      var tx=0;
      try{var mm=new DOMMatrixReadOnly(getComputedStyle(hd).transform);if(mm&&mm.m41)tx=mm.m41;}catch(e){}
      var hr=hd.getBoundingClientRect();
      var cx=hr.left+hr.width/2-tx;
      hd.style.setProperty('--about-shift',((window.innerWidth/2)-cx).toFixed(2)+'px');
    }
    window.addEventListener('load',centreHead);
    [120,400,1200,2600].forEach(function(t){setTimeout(centreHead,t);});
    if(window.ResizeObserver){var ro=new ResizeObserver(centreHead);
      var ab=document.querySelector('#about');if(ab)ro.observe(ab);
      var hh=document.querySelector('#about .phead--centre');if(hh)ro.observe(hh);}
    lock();
    window.addEventListener('resize',lock);
  }catch(e){}
})();
