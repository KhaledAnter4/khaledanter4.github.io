/* Life Note: the site's living layer.

   Every visitor plants one thing on the ground, and every note becomes a star
   in the sky. A name alone is a plant. A name with a note is a plant and a
   star, joined for a moment by a beam of light when it is written.

   The layer is one canvas behind the page: it draws the garden, the stars and
   the two animations, and it hit-tests taps so a star shows its message and a
   plant shows its name. The store lives in notes.js. */
(function () {
  'use strict';

  var STORE = window.NotesStore;
  var canvas = document.getElementById('life');
  if (!STORE || !canvas) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var quiet = !!(reduce && reduce.matches);

  var MAX_PLANTS = 90, MAX_STARS = 140;
  var STAR_MIN = 1.9, STAR_MAX = 4.6;

  var entries = [], plants = [], stars = [], beams = [], flights = [];
  var W = 0, H = 0, dpr = 1, groundY = 0, footH = 62;
  var hover = null, sprite = null, start = performance.now(), linked = null, linkedAt = 0, linkedRects = [];

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeBack(t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  /* the star sprite: one small light with four rays, drawn once and blitted */
  function makeSprite() {
    var s = document.createElement('canvas'), k = 64;
    s.width = s.height = k;
    var c = s.getContext('2d');
    var g = c.createRadialGradient(k / 2, k / 2, 0, k / 2, k / 2, k / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.16, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.36, 'rgba(214,232,255,0.30)');
    g.addColorStop(0.66, 'rgba(200,220,255,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, k, k);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(4, k / 2); c.lineTo(k - 4, k / 2); c.moveTo(k / 2, 4); c.lineTo(k / 2, k - 4); c.stroke();
    return s;
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    footH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--foot-h')) || 62;
    groundY = Math.round(H - footH - 10);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
  }

  function layout() {
    plants = []; stars = [];
    var live = entries.slice(0, MAX_PLANTS).slice().sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
    var n = live.length;
    var pad = W < 600 ? 18 : 60;
    var span = Math.max(1, W - pad * 2);
    live.forEach(function (e, i) {
      var h1 = hash(e.id + 'p'), h2 = hash(e.id + 'k'), h3 = hash(e.id + 's');
      var slot = n <= 1 ? 0.5 : i / (n - 1);
      var x = pad + span * slot + (h1 - 0.5) * (span / Math.max(6, n * 1.6));
      x = Math.max(12, Math.min(W - 12, x));
      var tall = W < 600 ? 0.78 : 1;
      plants.push({
        e: e, x: x,
        kind: h2 < 0.42 ? 0 : 1,
        h: (26 + h3 * 34) * tall,
        branches: 2 + Math.floor(h1 * 2),
        phase: h3 * 6.283,
        grow: 1
      });
      if (e.m) {
        var sx = pad * 0.6 + hash(e.id + 'x') * (W - pad * 1.2);
        var top = 70, bottom = Math.max(120, groundY - (W < 600 ? 190 : 240));
        var sy = top + hash(e.id + 'y') * (bottom - top);
        stars.push({
          e: e, x: sx, y: sy,
          r: STAR_MIN + hash(e.id + 'r') * (STAR_MAX - STAR_MIN),
          phase: hash(e.id + 'ph') * 6.283,
          scale: 1, alpha: 1
        });
      }
    });
    stars = stars.slice(0, MAX_STARS);
    /* keep the sky legible: no two stars on top of each other */
    for (var pass = 0; pass < 8; pass++) {
      for (var a = 0; a < stars.length; a++) {
        for (var b = a + 1; b < stars.length; b++) {
          var A = stars[a], B = stars[b];
          var dx = B.x - A.x, dy = B.y - A.y;
          var d = Math.sqrt(dx * dx + dy * dy) || 0.01;
          var min = (A.r + B.r) * 7 + 16;
          if (d < min) {
            var push = (min - d) / 2;
            dx /= d; dy /= d;
            A.x -= dx * push; A.y -= dy * push;
            B.x += dx * push; B.y += dy * push;
            A.x = Math.max(24, Math.min(W - 24, A.x)); B.x = Math.max(24, Math.min(W - 24, B.x));
            A.y = Math.max(60, Math.min(groundY - 150, A.y)); B.y = Math.max(60, Math.min(groundY - 150, B.y));
          }
        }
      }
    }
  }

  /* ---------- drawing ---------- */
  function drawGround() {
    ctx.strokeStyle = 'rgba(255,255,255,0.055)';
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.moveTo(0, groundY + 0.5); ctx.lineTo(W, groundY + 0.5); ctx.stroke();
  }

  function drawPlant(p, now) {
    var g = p.grow <= 0 ? 0 : easeOut(Math.min(1, p.grow));
    if (g <= 0.01) return;
    var h = p.h * g, x = p.x, y = groundY;
    var fresh = p.e.fresh && now - (p.e.born || 0) < 4000;
    var base = fresh ? 0.72 : 0.40;
    ctx.strokeStyle = 'rgba(232,238,245,' + base + ')';
    ctx.fillStyle = fresh ? 'rgba(79,227,164,0.85)' : 'rgba(226,232,240,0.42)';
    ctx.lineWidth = 1.15;

    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();

    if (p.kind === 0) {
      for (var i = 0; i < p.branches; i++) {
        var by = y - h * (0.42 + 0.5 * (i / p.branches));
        var dir = i % 2 ? 1 : -1;
        var len = h * (0.34 - 0.06 * i);
        ctx.beginPath();
        ctx.moveTo(x, by);
        ctx.quadraticCurveTo(x + dir * len * 0.55, by - len * 0.35, x + dir * len, by - len * 0.8);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(x + dir * len, by - len * 0.8, 1.6, 0, 6.283); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y - h, 2.4, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(232,238,245,0.10)';
      ctx.beginPath(); ctx.arc(x, y - h, 5.2, 0, 6.283); ctx.fill();
    } else {
      var fy = y - h;
      for (var k = 0; k < 5; k++) {
        var a = k / 5 * 6.283 + p.phase;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 2.7, fy + Math.sin(a) * 2.7, 2.1, 1.4, a, 0, 6.283);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, fy, 1.4, 0, 6.283);
      ctx.fillStyle = fresh ? '#4FE3A4' : 'rgba(255,255,255,0.55)';
      ctx.fill();
    }
    if (fresh) {
      ctx.fillStyle = 'rgba(79,227,164,0.30)';
      ctx.beginPath(); ctx.arc(x, y - h, 4.5, 0, 6.283); ctx.fill();
    }
  }

  function drawStar(s, now) {
    if (s.scale <= 0.01) return;
    var tw = quiet ? 0.85 : 0.6 + 0.4 * Math.sin((now - start) * 0.0011 + s.phase);
    var r = s.r * s.scale;
    ctx.globalAlpha = s.alpha * tw;
    var d = r * 7.2;
    ctx.drawImage(sprite, s.x - d / 2, s.y - d / 2, d, d);
    ctx.globalAlpha = 1;
    if (hover && hover.type === 'star' && hover.item === s) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 3.4 + 5, 0, 6.283); ctx.stroke();
    }
  }

  function drawBeam(b, now) {
    var age = now - b.t0, life = 1500;
    if (age > life) return false;
    var a = (1 - age / life);
    a = a * a * 0.75;
    var g = ctx.createLinearGradient(b.x1, b.y1, b.x2, b.y2);
    g.addColorStop(0, 'rgba(79,227,164,' + (a * 0.85).toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(220,255,240,' + (a * 0.5).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,255,255,' + (a * 0.9).toFixed(3) + ')');
    ctx.strokeStyle = g; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    return true;
  }

  function drawFlight(f, now) {
    var age = now - f.t0, life = 1200;
    if (age > life) return false;
    var u = Math.min(1, age / life), e = easeOut(u);
    var x = f.x1 + (f.x2 - f.x1) * e;
    var y = f.y1 + (f.y2 - f.y1) * e;
    var a = u < 0.15 ? u / 0.15 : (u > 0.72 ? (1 - u) / 0.28 : 1);
    ctx.save();
    ctx.globalAlpha = Math.max(0, a) * 0.92;
    ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#EAF6F0';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, x, y);
    ctx.restore();
    return true;
  }

  /* the beam is light, not ink: it drops almost to nothing as it passes behind
     any type and comes back to full strength in the open, so it never draws a
     line through a headline */
  var CLEAR = 74;
  function rectDist(x, y, r) {
    var dx = x < r.x1 ? r.x1 - x : (x > r.x2 ? x - r.x2 : 0);
    var dy = y < r.y1 ? r.y1 - y : (y > r.y2 ? y - r.y2 : 0);
    return Math.hypot(dx, dy);
  }
  function drawLinked(l, now) {
    var la = Math.min(1, (now - linkedAt) / 420);
    var pulse = 0.55 + 0.2 * Math.sin((now - start) * 0.0022);
    var N = 150;
    ctx.save();
    ctx.lineWidth = 1.1;
    for (var i = 0; i < N; i++) {
      var t0 = i / N, t1 = (i + 1) / N;
      var x0 = l.x1 + (l.x2 - l.x1) * t0, y0 = l.y1 + (l.y2 - l.y1) * t0;
      var x1 = l.x1 + (l.x2 - l.x1) * t1, y1 = l.y1 + (l.y2 - l.y1) * t1;
      var f = 1;
      for (var k = 0; k < linkedRects.length; k++) {
        var d = rectDist((x0 + x1) / 2, (y0 + y1) / 2, linkedRects[k]);
        if (d < CLEAR) { var g = d / CLEAR; if (g < f) f = g; }
      }
      var near = f * f * (3 - 2 * f);
      var dim = 0.25 + 0.75 * near;
      ctx.globalAlpha = la * dim * (t0 < 0.5 ? 0.78 : 0.5 + 0.25 * pulse);
      ctx.strokeStyle = t0 < 0.5 ? 'rgba(255,255,255,0.8)' : 'rgba(120,240,190,0.85)';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.restore();
  }

  function typeRects() {
    var out = [], els = document.querySelectorAll('h1,h2,h3,p,.lede,.kick,.phead,.sechead,.prose,.lab,.note,input,textarea,button,label');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') {
        var r = el.getBoundingClientRect();
        if (r.width > 1 && r.height > 1) out.push({ x1: r.left, y1: r.top, x2: r.right, y2: r.bottom });
        continue;
      }
      var range = document.createRange();
      range.selectNodeContents(el);
      var rs = range.getClientRects();
      for (var j = 0; j < rs.length; j++) {
        var q = rs[j];
        if (q.width > 1 && q.height > 1) out.push({ x1: q.left, y1: q.top, x2: q.right, y2: q.bottom });
      }
    }
    return out;
  }

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    drawGround();
    for (var i = 0; i < plants.length; i++) drawPlant(plants[i], now);
    for (var j = 0; j < stars.length; j++) drawStar(stars[j], now);
    if (linked) drawLinked(linked, now);
    beams = beams.filter(function (b) { return drawBeam(b, now); });
    flights = flights.filter(function (f) { return drawFlight(f, now); });
    var busy = linked || beams.length || flights.length || plants.some(function (p) { return p.grow < 1; });
    if (busy || !quiet) requestAnimationFrame(frame);
    else requestAnimationFrame(function () { if (beams.length || flights.length) frame(performance.now()); });
  }

  function kick() { if (!frame.on) { frame.on = true; requestAnimationFrame(function (t) { frame.on = false; frame(t); }); } }

  /* ---------- the popover: a star shows its note, a plant shows its name ---------- */
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } if (linked) { linked = null; kick(); } }
  function openPop(kind, item, cx, cy) {
    closePop();
    if (kind === 'star') {
      var home = plants.find(function (q) { return q.e.id === item.e.id; });
      if (home) {
        linked = { x1: item.x, y1: item.y, x2: home.x, y2: groundY - home.h };
        linkedAt = performance.now();
        linkedRects = typeRects();
      }
    }
    pop = document.createElement('div');
    pop.className = 'lifepop';
    var top = document.createElement('b');
    top.textContent = item.e.n || 'someone';
    pop.appendChild(top);
    if (kind === 'star' && item.e.m) {
      var when = document.createElement('span');
      when.className = 'when';
      when.textContent = 'note';
      pop.appendChild(when);
      var p = document.createElement('p');
      p.textContent = item.e.m;
      pop.appendChild(p);
    }
    document.body.appendChild(pop);
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.max(12, Math.min(W - w - 12, cx - w / 2));
    var tp = cy - h - 14;
    if (tp < 96) tp = cy + 20;
    if (tp + h > H - 12) tp = Math.max(96, H - 12 - h);
    pop.style.left = left + 'px';
    pop.style.top = tp + 'px';
    pop.classList.add('on');
  }

  function hit(cx, cy) {
    var best = null, bd = 1e9;
    stars.forEach(function (s) {
      var d = Math.hypot(s.x - cx, s.y - cy);
      if (d < Math.max(16, s.r * 3.6 + 8) && d < bd) { bd = d; best = { type: 'star', item: s }; }
    });
    if (best) return best;
    plants.forEach(function (p) {
      var dx = Math.abs(p.x - cx), dy = groundY - cy;
      if (dx < 12 && dy > -4 && dy < p.h * p.grow + 12) { best = { type: 'plant', item: p }; }
    });
    return best;
  }

  document.addEventListener('click', function (e) {
    var h = hit(e.clientX, e.clientY);
    if (h) {
      e.preventDefault();
      openPop(h.type, h.item, h.type === 'star' ? h.item.x : h.item.x, h.type === 'star' ? h.item.y : groundY - h.item.h);
    } else closePop();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
  addEventListener('scroll', closePop, { passive: true });
  addEventListener('pointermove', function (e) {
    var h = hit(e.clientX, e.clientY);
    var was = hover;
    hover = h;
    canvas.style.cursor = h ? 'pointer' : '';
    if ((!!was) !== (!!h) || (h && was && h.item !== was.item)) kick();
  }, { passive: true });

  /* ---------- planting ---------- */
  function plant(entry, animate) {
    entry.fresh = animate !== false;
    entry.born = performance.now();
    entries.unshift(entry);
    layout();
    var p = plants.find(function (q) { return q.e.id === entry.id; });
    var s = stars.find(function (q) { return q.e.id === entry.id; });
    if (p) p.grow = animate === false ? 1 : 0;
    if (s) s.scale = animate === false ? 1 : 0;
    if (animate !== false && p) {
      var t0 = performance.now();
      (function grow() {
        var u = Math.min(1, (performance.now() - t0) / 900);
        p.grow = u;
        if (u < 1) requestAnimationFrame(grow); else if (entry.m && s) launch(p, s);
      })();
    } else if (entry.m && s) { /* already there */ }
    kick();
  }

  function launch(p, s) {
    var from = { x: p.x, y: groundY - p.h - 6 };
    flights.push({ x1: from.x, y1: from.y, x2: s.x, y2: s.y, text: s.e.m, t0: performance.now() });
    var t0 = performance.now();
    (function fly() {
      var u = Math.min(1, (performance.now() - t0) / 1150);
      if (u < 1) { requestAnimationFrame(fly); return; }
      s.scale = 0.01;
      var t1 = performance.now();
      (function pop() {
        var v = Math.min(1, (performance.now() - t1) / 460);
        s.scale = Math.max(0.01, easeBack(v));
        if (v < 1) requestAnimationFrame(pop);
        else { s.scale = 1; beams.push({ x1: from.x, y1: from.y, x2: s.x, y2: s.y, t0: performance.now() }); }
      })();
    })();
    kick();
  }


  /* ---------- the form that plants you ---------- */
  (function mount() {
    var form = document.getElementById('pForm');
    if (!form) return;
    var nameEl = document.getElementById('pName');
    var msgEl = document.getElementById('pMsg');
    var hint = document.getElementById('pHint');
    var btn = document.getElementById('pBtn');
    var hp = document.getElementById('pHp');
    function say(text, bad) {
      if (!hint) return;
      hint.textContent = text;
      hint.classList.toggle('bad', !!bad);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (hp && hp.value) return;
      var name = STORE.clean(nameEl.value, STORE.MAX_NAME);
      var msg = STORE.clean(msgEl.value, STORE.MAX_MSG);
      if (!name) { say('a name, so the garden knows who you are', true); nameEl.focus(); return; }
      var sent = Number(sessionStorage.getItem('planted') || 0);
      var last = Number(sessionStorage.getItem('planted-at') || 0);
      if (sent >= 3) { say('you have planted enough for today', true); return; }
      if (Date.now() - last < 4000) { say('one at a time', true); return; }
      var entry = { id: STORE.makeId(), n: name, m: msg, t: Date.now() };
      btn.disabled = true;
      say(msg ? 'planting you, and carrying your note up' : 'planting you\u2026');
      plant(entry, true);
      STORE.add(entry).then(function () {
        sessionStorage.setItem('planted', String(sent + 1));
        sessionStorage.setItem('planted-at', String(Date.now()));
        nameEl.value = ''; msgEl.value = '';
        say(msg ? 'you are in the ground, and your note is a star' : 'you are in the ground');
      }).catch(function () {
        say('that did not reach the garden. try once more.', true);
      }).then(function () { btn.disabled = false; });
    });
  })();

  /* ---------- boot ---------- */
  sprite = makeSprite();
  resize();
  addEventListener('resize', function () { resize(); kick(); });

  STORE.read().then(function (list) {
    entries = list.slice(0, MAX_PLANTS).map(function (e) { return e; });
    layout();
    kick();
  }).catch(function () { /* the garden stays empty and the form says so */ });

  window.LifeNote = {
    plant: function (entry) { plant(entry, true); },
    refresh: function () { STORE.read().then(function (l) { entries = l; layout(); kick(); }); },
    stars: function () { return stars.map(function (s) { return { x: s.x, y: s.y, n: s.e.n, m: s.e.m }; }); },
    plants: function () { return plants.map(function (p) { return { x: p.x, y: groundY - p.h, n: p.e.n }; }); }
  };

  if (!quiet) requestAnimationFrame(frame);
})();
