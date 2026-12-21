/* The wall's store: where a name and a note live.

   Firestore, read and written straight from the page with the modular SDK,
   which is fetched on demand so nothing here delays the page. The rules are
   the real guard: anyone may read a note and add one, and nobody may change
   or delete one from the browser. This file does not try to get around that.
   When the store refuses something, the refusal is turned into a sentence a
   person can read, so a failed write never looks like a silent one.

   Everything that comes back is treated as hostile: trimmed, capped, and only
   ever written into the page as text. */
(function () {
  'use strict';

  var CONFIG = {
    apiKey: 'AIzaSyAr14xXgYIb3FLUz04dcSYxZMtPMziKD0I',
    authDomain: 'portfolio-25e9a.firebaseapp.com',
    projectId: 'portfolio-25e9a',
    storageBucket: 'portfolio-25e9a.firebasestorage.app',
    messagingSenderId: '428918890663',
    appId: '1:428918890663:web:8b8b8f98948dc273c5fb82'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/12.0.0/';
  var COLLECTION = 'notes';
  var MAX_NAME = 24, MAX_MSG = 140, MAX_STORED = 400;

  function clean(s, n) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028\u2029]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);
  }
  function makeId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* one sentence for every way the store can say no */
  function refuse(err, what) {
    var code = String((err && err.code) || '');
    var out = new Error();
    out.code = code;
    out.cause = err;
    if (what === 'delete') {
      out.reason = 'the store does not let the page delete a note';
    } else if (code === 'permission-denied') {
      out.reason = 'the store refused it';
    } else if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'network-request-failed') {
      out.reason = 'the store could not be reached';
    } else if (code === 'invalid-argument') {
      out.reason = (err && err.message) ? String(err.message) : 'the note was not valid';
    } else {
      out.reason = (err && err.message) ? String(err.message) : 'the store refused it';
    }
    out.message = out.reason;
    return out;
  }

  /* the same limits the rules check, said before anything is sent */
  function check(entry) {
    var e = entry || {};
    var name = clean(e.n, 1000), msg = clean(e.m, 1000);
    if (!name && !msg) return refuse({ code: 'invalid-argument', message: 'a note needs a name or a message' }, 'create');
    if (name.length > MAX_NAME) return refuse({ code: 'invalid-argument', message: 'the name is ' + name.length + ' characters; the limit is ' + MAX_NAME }, 'create');
    if (msg.length > MAX_MSG) return refuse({ code: 'invalid-argument', message: 'the message is ' + msg.length + ' characters; the limit is ' + MAX_MSG }, 'create');
    return null;
  }

  var loaded = null;
  function sdk() {
    if (!loaded) {
      loaded = Promise.all([
        import(SDK + 'firebase-app.js'),
        import(SDK + 'firebase-firestore.js')
      ]).then(function (m) {
        var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(CONFIG);
        return { fs: m[1], db: m[1].getFirestore(app) };
      });
    }
    return loaded;
  }

  function shape(id, v) {
    v = v || {};
    return { id: String(id), n: clean(v.name, MAX_NAME), m: clean(v.message, MAX_MSG), t: stamp(v.createdAt) };
  }
  function stamp(v) {
    if (!v) return 0;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v.seconds === 'number') return v.seconds * 1000;
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  var store = {
    /* newest first, which is the order the garden expects */
    read: function () {
      return sdk().then(function (s) {
        return s.fs.getDocs(s.fs.query(s.fs.collection(s.db, COLLECTION),
            s.fs.orderBy('createdAt', 'desc'), s.fs.limit(MAX_STORED)))
          .then(function (snap) {
            var out = [];
            snap.forEach(function (d) { out.push(shape(d.id, d.data())); });
            out = out.filter(function (n) { return n.n || n.m; });
            out.sort(function (a, b) { return b.t - a.t; });
            return out;
          })
          .catch(function (err) { throw refuse(err, 'read'); });
      }).catch(function (err) { throw (err && err.reason) ? err : refuse(err, 'read'); });
    },

    add: function (entry) {
      var bad = check(entry);
      if (bad) return Promise.reject(bad);
      var e = entry || {};
      var doc = { name: clean(e.n, MAX_NAME) || 'Visitor', message: clean(e.m, MAX_MSG), createdAt: null };
      return sdk().then(function (s) {
        doc.createdAt = s.fs.serverTimestamp();
        return s.fs.addDoc(s.fs.collection(s.db, COLLECTION), doc).then(function (ref) {
          return store.read().catch(function () {
            /* the write landed but the read did not: show the note anyway */
            return [{ id: ref.id, n: doc.name, m: doc.message, t: Date.now() }];
          });
        });
      }).catch(function (err) { throw (err && err.reason) ? err : refuse(err, 'create'); });
    },

    /* the rules refuse this; it exists so a refusal is a message, not silence */
    remove: function (id) {
      if (!id) return Promise.reject(refuse({ code: 'invalid-argument', message: 'no note was named' }, 'delete'));
      return sdk().then(function (s) {
        return s.fs.deleteDoc(s.fs.doc(s.db, COLLECTION, String(id))).then(function () { return true; });
      }).catch(function (err) { throw refuse(err, 'delete'); });
    }
  };

  window.NotesStore = {
    read: store.read, add: store.add, remove: store.remove,
    check: check, clean: clean, makeId: makeId,
    MAX_NAME: MAX_NAME, MAX_MSG: MAX_MSG
  };
})();
