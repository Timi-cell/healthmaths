// Shared IndexedDB layer for the offline feedback queue.
//
// This file is intentionally a plain classic script (no import/export) so it can
// be loaded in two very different contexts:
//   * In the page: bundled by webpack via `import "./feedback-db.js"`, which sets
//     `globalThis.HealthMathsFeedbackDB`.
//   * In the service worker: `importScripts("/feedback-db.js")` at the top of
//     sw/sw.template.js, which sets `self.HealthMathsFeedbackDB`.
//
// The service worker cannot import application modules, so the database name,
// object-store name, version and record shape defined here are the single shared
// contract. Keep them in sync with lib/outbox.ts and lib/feedback-db.d.ts.
(function (root) {
  "use strict";

  var DB_NAME = "healthmaths";
  var DB_VERSION = 1;
  var STORE = "feedback";
  var KEY_PATH = "id";

  var dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (typeof indexedDB === "undefined") {
        dbPromise = null;
        reject(new Error("IndexedDB is not available"));
        return;
      }
      var req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        dbPromise = null;
        reject(err);
        return;
      }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          var store = db.createObjectStore(STORE, { keyPath: KEY_PATH });
          store.createIndex("status", "status", { unique: false });
          store.createIndex("nextAttemptAt", "nextAttemptAt", { unique: false });
        }
      };
      req.onsuccess = function () {
        var db = req.result;
        db.onversionchange = function () {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = function () {
        dbPromise = null;
        reject(req.error || new Error("Could not open IndexedDB"));
      };
      req.onblocked = function () {
        dbPromise = null;
        reject(new Error("IndexedDB open blocked"));
      };
    });
    return dbPromise;
  }

  function getAll() {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, "readonly");
        var req = t.objectStore(STORE).getAll();
        req.onsuccess = function () {
          resolve(req.result || []);
        };
        req.onerror = function () {
          reject(req.error || new Error("Could not read feedback queue"));
        };
      });
    });
  }

  function get(id) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, "readonly");
        var req = t.objectStore(STORE).get(id);
        req.onsuccess = function () {
          resolve(req.result);
        };
        req.onerror = function () {
          reject(req.error || new Error("Could not read feedback record"));
        };
      });
    });
  }

  function put(record) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, "readwrite");
        t.objectStore(STORE).put(record);
        t.oncomplete = function () {
          resolve();
        };
        t.onerror = function () {
          reject(t.error || new Error("Could not save feedback record"));
        };
        t.onabort = function () {
          reject(t.error || new Error("Could not save feedback record"));
        };
      });
    });
  }

  function del(id) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, "readwrite");
        t.objectStore(STORE).delete(id);
        t.oncomplete = function () {
          resolve();
        };
        t.onerror = function () {
          reject(t.error || new Error("Could not remove feedback record"));
        };
        t.onabort = function () {
          reject(t.error || new Error("Could not remove feedback record"));
        };
      });
    });
  }

  function clear() {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, "readwrite");
        t.objectStore(STORE).clear();
        t.oncomplete = function () {
          resolve();
        };
        t.onerror = function () {
          reject(t.error || new Error("Could not clear feedback queue"));
        };
        t.onabort = function () {
          reject(t.error || new Error("Could not clear feedback queue"));
        };
      });
    });
  }

  root.HealthMathsFeedbackDB = {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    STORE: STORE,
    open: open,
    getAll: getAll,
    get: get,
    put: put,
    delete: del,
    clear: clear,
  };
})(globalThis);