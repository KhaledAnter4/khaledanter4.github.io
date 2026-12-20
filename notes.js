/* The wall: notes people leave for Khaled, seen by everyone.

   One small module, two halves. `store` is the only part that knows where
   the notes live. It talks to an n:point bin — a public JSON document that
   answers with CORS from any origin and needs no key. To move to Firestore,
   replace read/write with the same three promises and nothing else changes.

   Everything that comes back is treated as hostile: trimmed, capped, and
   written with textContent, never as markup. */
(function () {
  'use strict';

  var ENDPOINT = 'https://api.npoint.io/607147c8ab8e95d050dd';
  var MAX_NAME = 24, MAX_MSG = 140, MAX_STORED = 240, RENDER = 60;
  var EMOJI = ['\u{1F331}', '\u{1F33F}', '\u2726', '\u26A1', '\u263E', '\u2605', '\u{1F525}', '\u{1FA90}'];

  function clean(s, n) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028\u2029]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);
  }
  function makeId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function shape(raw) {
    var list = raw && Array.isArray(raw.notes) ? raw.notes : [];
    return list.map(function (n) {
      if (!n || typeof n !== 'object') return null;
      return { id: String(n.id || ''), n: clean(n.n, MAX_NAME), m: clean(n.m, MAX_MSG), e: clean(n.e, 8), t: Number(n.t) || 0 };
    }).filter(function (n) { return n && n.m; });
  }

  var store = {
    read: function () {
      return fetch(ENDPOINT + '?t=' + Date.now(), { cache: 'no-store', headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('read ' + r.status); return r.json(); })
        .then(shape);
    },
    write: function (list) {
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ v: 1, notes: list.slice(0, MAX_STORED) })
      }).then(function (r) { if (!r.ok) throw new Error('write ' + r.status); return true; });
    },
    add: function (note) {
      return store.read().then(function (list) {
        return store.write([note].concat(list)).then(store.read).then(function (after) {
          if (after.some(function (n) { return n.id === note.id; })) return after;
          return store.write([note].concat(after)).then(function () { return [note].concat(after); });
        });
      });
    }
  };

  function ago(t) {
    if (!t) return '';
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 90) return 'just now';
    if (s < 5400) return Math.round(s / 60) + 'm';
    if (s < 129600) return Math.round(s / 3600) + 'h';
    return Math.round(s / 86400) + 'd';
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function noteEl(n) {
    var a = el('article', 'note');
    if (n.e) a.appendChild(el('span', 'e', n.e));
    a.appendChild(el('p', 'm', n.m));
    var who = el('div', 'who');
    who.appendChild(el('b', null, n.n || 'someone'));
    who.appendChild(el('span', null, ago(n.t)));
    a.appendChild(who);
    return a;
  }

  function mount() {
    var form = document.getElementById('nForm');
    var wall = document.getElementById('wall');
    if (!form || !wall) return;
    var nameEl = document.getElementById('nName');
    var msgEl = document.getElementById('nMsg');
    var hint = document.getElementById('nHint');
    var btn = document.getElementById('nBtn');
    var hp = document.getElementById('nHp');
    var emoBox = document.getElementById('nEmo');
    var picked = EMOJI[0];

    function say(text, bad) {
      hint.textContent = text;
      hint.classList.toggle('bad', !!bad);
    }

    EMOJI.forEach(function (e, i) {
      var b = el('button', null, e);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', i === 0 ? 'true' : 'false');
      b.setAttribute('aria-label', 'emoji ' + (i + 1));
      b.addEventListener('click', function () {
        picked = e;
        [].forEach.call(emoBox.children, function (c) { c.setAttribute('aria-checked', c === b ? 'true' : 'false'); });
      });
      emoBox.appendChild(b);
    });

    function render(list) {
      wall.textContent = '';
      if (!list.length) {
        wall.appendChild(el('p', 'empty', 'Nothing here yet. Leave the first note.'));
        return;
      }
      list.slice(0, RENDER).forEach(function (n, i) {
        var node = noteEl(n);
        node.style.animationDelay = Math.min(i, 8) * 40 + 'ms';
        wall.appendChild(node);
      });
    }

    store.read().then(render).catch(function () {
      wall.textContent = '';
      wall.appendChild(el('p', 'empty', 'The wall is not answering right now. Try again in a moment.'));
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (hp && hp.value) return;
      var name = clean(nameEl.value, MAX_NAME);
      var msg = clean(msgEl.value, MAX_MSG);
      if (msg.length < 2) { say('a few more words, please', true); msgEl.focus(); return; }

      var sent = Number(sessionStorage.getItem('notes-sent') || 0);
      var last = Number(sessionStorage.getItem('notes-at') || 0);
      if (sent >= 3) { say('that is enough notes from this browser for now', true); return; }
      if (Date.now() - last < 4000) { say('one at a time, please', true); return; }

      var note = { id: makeId(), n: name || 'anonymous', m: msg, e: picked, t: Date.now() };
      btn.disabled = true;
      say('planting it\u2026');
      store.add(note).then(function (list) {
        render(list);
        sessionStorage.setItem('notes-sent', String(sent + 1));
        sessionStorage.setItem('notes-at', String(Date.now()));
        msgEl.value = '';
        say('saved. thank you.');
      }).catch(function () {
        say('could not save that. try once more in a moment.', true);
      }).then(function () { btn.disabled = false; });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
