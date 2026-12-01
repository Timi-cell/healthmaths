// Offline-first feedback queue.
//
// Flow:
//   1. User submits feedback.
//   2. If online, try the existing server submission first.
//   3. Success  -> report "sent".
//   4. Offline / temporary failure -> persist the record in IndexedDB and
//      register a Background Sync task (where supported).
//   5. The service worker (sw/sw.template.js) drains the same IndexedDB store
//      and POSTs each record to the existing endpoint, deleting a record only
//      after a successful server acknowledgement.
//
// The IndexedDB primitives live in ./feedback-db.js so the service worker can
// reuse the exact same database and object store. This module adds the
// application-side orchestration: retry/backoff, idempotency, concurrency
// control and the online/visibility fallbacks.
import "./feedback-db.js";
import type { FeedbackDB, FeedbackRecord } from "./feedback-db";
import { track } from "./analytics";

export const ENDPOINT = "/api/feedback";
export const SYNC_TAG = "healthmaths-feedback-sync";
export const IDEMPOTENCY_HEADER = "Idempotency-Key";

const MAX_RETRIES = 8;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 5 * 60 * 1000;
const CLAIM_TIMEOUT_MS = 5 * 60 * 1000;

export type FeedbackInput = { type: string; message: string; email: string };

export type SubmitOutcome =
  | { kind: "sent" }
  | { kind: "queued"; reason: "offline" | "temporary" }
  | { kind: "failed"; error: string }
  | { kind: "storage-error"; error: string };

export type SyncResult = { sent: number; failed: number; skipped: number };

function db(): FeedbackDB {
  const store = (globalThis as unknown as { HealthMathsFeedbackDB?: FeedbackDB })
    .HealthMathsFeedbackDB;
  if (!store) throw new Error("Feedback storage unavailable");
  return store;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function makeRecord(input: FeedbackInput): FeedbackRecord {
  const at = Date.now();
  return {
    id: newId(),
    idempotencyKey: newId(),
    type: input.type,
    message: input.message,
    email: input.email,
    at,
    status: "pending",
    retryCount: 0,
    lastAttemptAt: null,
    nextAttemptAt: at,
    lastError: null,
    claimedAt: null,
  };
}

/** All records currently stored on the device, oldest first. */
export async function pending(): Promise<FeedbackRecord[]> {
  const all = await db().getAll();
  return all.sort((a, b) => a.at - b.at);
}

/** Persist a new record and return it. Throws if IndexedDB fails. */
export async function enqueue(input: FeedbackInput): Promise<FeedbackRecord> {
  const record = makeRecord(input);
  await db().put(record);
  return record;
}

/** POST a record to the existing feedback endpoint (idempotency key included). */
export function post(
  endpoint: string,
  m: Pick<FeedbackRecord, "type" | "message" | "email" | "idempotencyKey">,
): Promise<Response> {
  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      [IDEMPOTENCY_HEADER]: m.idempotencyKey,
    },
    body: JSON.stringify({ type: m.type, message: m.message, email: m.email }),
  });
}

/** Exponential backoff with jitter, capped at MAX_DELAY_MS. */
export function backoffDelay(retryCount: number): number {
  const exp = Math.min(
    MAX_DELAY_MS,
    BASE_DELAY_MS * Math.pow(2, Math.max(0, retryCount - 1)),
  );
  const jittered = exp + Math.random() * 0.2 * exp;
  return Math.min(MAX_DELAY_MS, Math.round(jittered));
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

function isPermanentStatus(status: number): boolean {
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

/** Register a Background Sync task where the API is supported. */
export async function registerBackgroundSync(): Promise<boolean> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator))
    return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sync = (reg as unknown as { sync?: { register(tag: string): Promise<void> } })
      .sync;
    if (!sync) return false;
    await sync.register(SYNC_TAG);
    return true;
  } catch {
    return false;
  }
}

async function persist(record: FeedbackRecord, error: string): Promise<void> {
  await db().put({
    ...record,
    status: "pending",
    retryCount: 0,
    lastAttemptAt: null,
    nextAttemptAt: Date.now(),
    lastError: error,
    claimedAt: null,
  });
}

/**
 * Submit feedback from the UI.
 * - Online + server ack  -> "sent".
 * - Online + 4xx reject   -> "failed" (not queued forever).
 * - Offline / 5xx / network -> persisted + "queued".
 * - IndexedDB failure      -> "storage-error" (never claims it was queued).
 */
export async function submitFeedback(
  input: FeedbackInput,
): Promise<SubmitOutcome> {
  const record = makeRecord(input);

  if (isOnline()) {
    try {
      const res = await post(ENDPOINT, record);
      if (res.ok) {
        track("feedback_submitted", { feedback_type: input.type });
        return { kind: "sent" };
      }
      if (isPermanentStatus(res.status))
        return { kind: "failed", error: `http-${res.status}` };
      // Temporary server error: queue and retry later.
      await persist(record, `http-${res.status}`);
      void registerBackgroundSync();
      return { kind: "queued", reason: "temporary" };
    } catch {
      // Network failure (fetch rejects with TypeError).
      try {
        await persist(record, "network");
        void registerBackgroundSync();
        return { kind: "queued", reason: "temporary" };
      } catch (err) {
        return { kind: "storage-error", error: String(err) };
      }
    }
  }

  // Offline: store locally and sync later.
  try {
    await persist(record, "offline");
    void registerBackgroundSync();
    return { kind: "queued", reason: "offline" };
  } catch (err) {
    return { kind: "storage-error", error: String(err) };
  }
}

let syncing = false;

async function runSync(endpoint: string): Promise<SyncResult> {
  const result: SyncResult = { sent: 0, failed: 0, skipped: 0 };
  const records = await pending();

  for (const rec of records) {
    if (rec.status === "failed") {
      result.skipped++;
      continue;
    }

    let claimed: FeedbackRecord | null = null;

    if (rec.status === "syncing") {
      // Reclaim a stale claim (a worker died mid-send) or skip an active one.
      if (rec.claimedAt && Date.now() - rec.claimedAt > CLAIM_TIMEOUT_MS) {
        claimed = await db().claimRecord(rec.id, "syncing");
        if (!claimed) {
          result.skipped++;
          continue;
        }
        // reclaimed has status="syncing" with updated claimedAt, proceed with it
      } else {
        result.skipped++;
        continue;
      }
    }

    // Try to atomically claim a pending record
    if (rec.status === "pending") {
      if (rec.nextAttemptAt > Date.now()) {
        result.skipped++;
        continue;
      }
      claimed = await db().claimRecord(rec.id, "pending");
      if (!claimed) {
        // Another sync got it first, or status changed
        result.skipped++;
        continue;
      }
    }

    // If we have a claimed record (either reclaimed stale syncing or newly claimed pending), process it
    if (claimed) {
      let res: Response;
      try {
        res = await post(endpoint, claimed);
      } catch {
        const retryCount = claimed.retryCount + 1;
        await db().put({
          ...claimed,
          status: "pending",
          claimedAt: null,
          retryCount,
          lastError: "network",
          nextAttemptAt: Date.now() + backoffDelay(retryCount),
        });
        result.failed++;
        break; // still offline: stop this cycle
      }

      if (res.ok) {
        await db().delete(claimed.id);
        // Track analytics on successful server acceptance with stable $insert_id
        track("feedback_submitted", { feedback_type: claimed.type }, claimed.idempotencyKey);
        result.sent++;
        continue;
      }

      if (isPermanentStatus(res.status)) {
        await db().put({
          ...claimed,
          status: "failed",
          claimedAt: null,
          lastError: `http-${res.status}`,
        });
        result.failed++;
        continue; // permanent for this record only
      }

      // Retryable (5xx, 408, 429, unexpected).
      const retryCount = claimed.retryCount + 1;
      const exhausted = retryCount >= MAX_RETRIES;
      await db().put({
        ...claimed,
        status: exhausted ? "failed" : "pending",
        claimedAt: null,
        retryCount,
        lastError: `http-${res.status}`,
        nextAttemptAt: Date.now() + backoffDelay(retryCount),
      });
      result.failed++;
      break; // server trouble: stop to avoid aggressive requests
    }
  }

  return result;
}

/**
 * Drain the queue once. Concurrent callers (page + service worker + tabs) are
 * serialised with the Web Locks API where available, and a per-context guard
 * otherwise. A record is only deleted after a successful server acknowledgement.
 */
export async function syncFeedback(
  endpoint: string = ENDPOINT,
): Promise<SyncResult> {
  const run = () => runSync(endpoint);
  const nav = (globalThis as unknown as {
    navigator?: { locks?: { request: (name: string, opts: unknown, cb: () => Promise<SyncResult>) => Promise<SyncResult> } };
  }).navigator;
  if (nav?.locks?.request) {
    return nav.locks.request(SYNC_TAG, { mode: "exclusive" }, run);
  }
  if (syncing) return { sent: 0, failed: 0, skipped: 0 };
  syncing = true;
  try {
    return await run();
  } finally {
    syncing = false;
  }
}

/** Remove a permanently failed record (user chose to discard it). */
export async function removeRecord(id: string): Promise<void> {
  await db().delete(id);
}

/** Re-queue a permanently failed record so it is retried. */
export async function retryRecord(id: string): Promise<void> {
  const rec = await db().get(id);
  if (!rec) return;
  await db().put({
    ...rec,
    status: "pending",
    retryCount: 0,
    claimedAt: null,
    lastError: null,
    nextAttemptAt: Date.now(),
  });
}

/** Records that permanently failed and need user attention. */
export async function failedRecords(): Promise<FeedbackRecord[]> {
  return (await pending()).filter((r) => r.status === "failed");
}