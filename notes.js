/* The wall's store: where a name and a note live.

   One small module, two halves that are promises. It talks to an n:point bin,
   a public JSON document that answers with CORS from any origin and needs no
   key. To move to Firestore, replace read/write with the same two promises and
   nothing else in the site changes.

   Everything that comes back is treated as hostile: trimmed, capped, and only
   ever written into the page as text. */
(function () {
  'use strict';

  var ENDPOINT = 'https://api.npoint.io/607147c8ab8e95d050dd';
  var MAX_NAME = 24, MAX_MSG = 140, MAX_STORED = 400;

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
      return { id: String(n.id || ''), n: clean(n.n, MAX_NAME), m: clean(n.m, MAX_MSG), t: Number(n.t) || 0 };
    }).filter(function (n) { return n && (n.n || n.m); });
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
        body: JSON.stringify({ v: 2, notes: list.slice(0, MAX_STORED) })
      }).then(function (r) { if (!r.ok) throw new Error('write ' + r.status); return true; });
    },
    add: function (entry) {
      return store.read().then(function (list) {
        return store.write([entry].concat(list)).then(store.read).then(function (after) {
          if (after.some(function (n) { return n.id === entry.id; })) return after;
          return store.write([entry].concat(after)).then(function () { return [entry].concat(after); });
        });
      });
    }
  };

  window.NotesStore = {
    read: store.read, add: store.add, clean: clean, makeId: makeId,
    MAX_NAME: MAX_NAME, MAX_MSG: MAX_MSG
  };
})();
