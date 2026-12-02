// Offline-first service worker. public/sw.js is GENERATED from this file by scripts/build-sw.mjs
// (it stamps a new version on every build, so users are told when an update exists).
//
// Install: download the page AND every script, stylesheet and font it uses.
// Fetch:   cache-first. Hashed build files never change, so no revalidation is needed.
// Update:  a new version installs quietly in the background and WAITS. The app shows
//          "New version ready"; tapping Update sends SKIP_WAITING and the page reloads.
//
// Feedback: a Background Sync task drains the shared IndexedDB queue
// (lib/feedback-db.js, copied to /feedback-db.js by scripts/build-sw.mjs) and
// POSTs each record to /api/feedback, deleting it only after a server ack.
importScripts("/feedback-db.js");
const VERSION = "healthmaths-__VERSION__";
const CORE = [
  "/",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon.png",
  "/apple-icon.png",
];
const ASSET = /\/_next\/static\/[^"'\\\s)<>]+/g;
const FEEDBACK_SYNC_TAG = "healthmaths-feedback-sync";
const FEEDBACK_ENDPOINT = "/api/feedback";
const FEEDBACK_MAX_RETRIES = 8;

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await cache.addAll(CORE);
      const html = await (await cache.match("/")).text();
      const files = new Set(html.match(ASSET) || []);
      await Promise.all([...files].map((u) => cache.add(u).catch(() => {})));
      // Fonts are referenced inside the CSS files, so read those too.
      for (const u of [...files].filter((x) => x.endsWith(".css"))) {
        const css = await (await cache.match(u))?.text();
        const fonts = new Set((css || "").match(ASSET) || []);
        await Promise.all([...fonts].map((f) => cache.add(f).catch(() => {})));
      }
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
  if (e.data && e.data.type === "SYNC_FEEDBACK") e.waitUntil(syncFeedback());
});

// --- Offline feedback synchronisation ------------------------------------
const CLAIM_TIMEOUT_MS = 5 * 60 * 1000;

function feedbackBackoff(retryCount) {
  const exp = Math.min(
    5 * 60 * 1000,
    1000 * Math.pow(2, Math.max(0, retryCount - 1)),
  );
  const jittered = exp + Math.random() * 0.2 * exp;
  return Math.min(5 * 60 * 1000, Math.round(jittered));
}

function isPermanentStatus(status) {
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

async function syncFeedback() {
  const db = self.HealthMathsFeedbackDB;
  if (!db) return;
  let records;
  try {
    records = await db.getAll();
  } catch {
    return;
  }
  records = records
    .filter(
      (r) =>
        r &&
        (r.status === "pending" || r.status === "syncing") &&
        typeof r.nextAttemptAt === "number",
    )
    .sort((a, b) => a.at - b.at);

  let sent = 0;
  const deliveredTypes = [];
  for (const rec of records) {
    if (rec.status === "failed") {
      continue;
    }

    let claimed;
    if (rec.status === "syncing") {
      // Reclaim a stale claim or skip an active one
      if (rec.claimedAt && Date.now() - rec.claimedAt > CLAIM_TIMEOUT_MS) {
        claimed = await db.claimRecord(rec.id, "syncing");
        if (!claimed) continue;
      } else {
        continue;
      }
    } else if (rec.status === "pending") {
      if (rec.nextAttemptAt > Date.now()) {
        continue;
      }
      claimed = await db.claimRecord(rec.id, "pending");
      if (!claimed) continue;
    } else {
      continue;
    }

    let res;
    try {
      res = await fetch(FEEDBACK_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": claimed.idempotencyKey,
        },
        body: JSON.stringify({
          type: claimed.type,
          message: claimed.message,
          email: claimed.email,
        }),
      });
    } catch {
      const retryCount = claimed.retryCount + 1;
      try {
        await db.put({
          ...claimed,
          status: "pending",
          claimedAt: null,
          retryCount,
          lastError: "network",
          nextAttemptAt: Date.now() + feedbackBackoff(retryCount),
        });
      } catch {
        /* keep the claimed copy; it will be reclaimed after the timeout */
      }
      return; // still offline
    }

    if (res.ok) {
      try {
        await db.delete(claimed.id);
        sent++;
        if (typeof rec.type === "string") deliveredTypes.push(rec.type);
      } catch {
        /* record stays; a later run will retry (server is idempotent-ish) */
      }
      continue;
    }

    if (isPermanentStatus(res.status)) {
      try {
        await db.put({
          ...claimed,
          status: "failed",
          claimedAt: null,
          lastError: "http-" + res.status,
        });
      } catch {
        /* ignore */
      }
      continue;
    }

    const retryCount = claimed.retryCount + 1;
    const exhausted = retryCount >= FEEDBACK_MAX_RETRIES;
    try {
      await db.put({
        ...claimed,
        status: exhausted ? "failed" : "pending",
        claimedAt: null,
        retryCount,
        lastError: "http-" + res.status,
        nextAttemptAt: Date.now() + feedbackBackoff(retryCount),
      });
    } catch {
      /* ignore */
    }
    return; // server trouble: stop this cycle
  }

  if (sent > 0) {
    const clients = await self.clients.matchAll({
      includeUncontrolled: true,
      type: "window",
    });
    clients.forEach((c) =>
      c.postMessage({ type: "FEEDBACK_SYNCED", sent, feedbackTypes: deliveredTypes }),
    );
  }
}

self.addEventListener("sync", (e) => {
  if (e.tag === FEEDBACK_SYNC_TAG) e.waitUntil(syncFeedback());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    url.pathname.startsWith("/_vercel/")
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req, {
        ignoreSearch: req.mode === "navigate",
      });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return req.mode === "navigate"
          ? (await cache.match("/")) || Response.error()
          : Response.error();
      }
    })(),
  );
});
