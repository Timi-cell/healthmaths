import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";

// Loads the real service-worker template in an isolated VM context with mocked
// browser globals. This exercises the actual Background Sync handler, not a
// re-implementation. It is still a mock of browser behaviour, not proof of real
// Background Sync delivery.
const feedbackDbSource = readFileSync(
  new URL("../lib/feedback-db.js", import.meta.url),
  "utf8",
);
const template = readFileSync(
  new URL("../sw/sw.template.js", import.meta.url),
  "utf8",
);

type Rec = {
  id: string;
  idempotencyKey: string;
  type: string;
  message: string;
  email: string;
  at: number;
  status: "pending" | "syncing" | "failed";
  retryCount: number;
  lastAttemptAt: number | null;
  nextAttemptAt: number;
  lastError: string | null;
  claimedAt: number | null;
};

const record = (message: string, over: Partial<Rec> = {}): Rec => ({
  id: `id-${message}`,
  idempotencyKey: `key-${message}`,
  type: "General feedback",
  message,
  email: "",
  at: Date.now(),
  status: "pending",
  retryCount: 0,
  lastAttemptAt: null,
  nextAttemptAt: 0,
  lastError: null,
  claimedAt: null,
  ...over,
});

function makeSw(fetchImpl: (url: string, init: RequestInit) => Promise<unknown>) {
  const listeners: Record<string, ((e: any) => void)[]> = {};
  const posted: any[] = [];
  const sandbox: Record<string, unknown> = {
    console,
    Date,
    Math,
    Promise,
    JSON,
    Object,
    Array,
    String,
    Number,
    Error,
    setTimeout,
    clearTimeout,
    indexedDB: new IDBFactory(),
    IDBKeyRange,
    fetch: fetchImpl,
    caches: {
      open: async () => ({
        addAll: async () => {},
        add: async () => {},
        match: async () => null,
        put: async () => {},
      }),
      keys: async () => [],
      delete: async () => true,
      match: async () => null,
    },
    clients: {
      matchAll: async () => [
        {
          postMessage: (message: unknown) => {
            posted.push(message);
          },
        },
      ],
      claim: async () => {},
    },
    addEventListener: (t: string, fn: (e: any) => void) => {
      (listeners[t] ||= []).push(fn);
    },
    removeEventListener: () => {},
    skipWaiting: () => {},
    importScripts: () => {},
  };
  sandbox.self = sandbox;
  const ctx = createContext(sandbox);
  sandbox.importScripts = () => runInContext(feedbackDbSource, ctx);
  runInContext(template, ctx);

  const db = (sandbox as { HealthMathsFeedbackDB: import("../lib/feedback-db").FeedbackDB })
    .HealthMathsFeedbackDB;

  const runSyncEvent = () => {
    let promise: Promise<unknown> | undefined;
    listeners.sync[0]({
      tag: "healthmaths-feedback-sync",
      waitUntil: (p: Promise<unknown>) => (promise = p),
    });
    return promise!;
  };
  const runMessage = () => {
    let promise: Promise<unknown> | undefined;
    listeners.message[0]({
      data: { type: "SYNC_FEEDBACK" },
      waitUntil: (p: Promise<unknown>) => (promise = p),
    });
    return promise!;
  };

  return { db, runSyncEvent, runMessage, posted };
}

const ok = () => ({ ok: true, status: 200 });
const status = (s: number) => ({ ok: s >= 200 && s < 300, status: s });

describe("service worker feedback sync", () => {
  it("drains pending records on a sync event and deletes them after ack", async () => {
    const fetchMock = vi.fn(async () => ok());
    const sw = makeSw(fetchMock as never);
    await sw.db.put(record("a"));
    await sw.db.put(record("b"));

    await sw.runSyncEvent();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await sw.db.getAll()).toHaveLength(0);
  });

  it("keeps the record when the server is temporarily failing (5xx)", async () => {
    const sw = makeSw((async () => status(503)) as never);
    await sw.db.put(record("a"));

    await sw.runSyncEvent();

    const [rec] = await sw.db.getAll();
    expect(rec.status).toBe("pending");
    expect(rec.retryCount).toBe(1);
    expect(rec.lastError).toBe("http-503");
  });

  it("marks a record failed on a permanent 4xx without deleting it", async () => {
    const sw = makeSw((async () => status(400)) as never);
    await sw.db.put(record("a"));

    await sw.runSyncEvent();

    const [rec] = await sw.db.getAll();
    expect(rec.status).toBe("failed");
  });

  it("sends the idempotency key header for each record", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) => ok(),
    );
    const sw = makeSw(fetchMock as never);
    await sw.db.put(record("a"));

    await sw.runSyncEvent();

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers["Idempotency-Key"]).toBe("key-a");
  });

  it("also syncs when the page asks via the SYNC_FEEDBACK message", async () => {
    const fetchMock = vi.fn(async () => ok());
    const sw = makeSw(fetchMock as never);
    await sw.db.put(record("a"));

    await sw.runMessage();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await sw.db.getAll()).toHaveLength(0);
  });

  it("reports the delivered feedback types to the page for analytics", async () => {
    const sw = makeSw((async () => ok()) as never);
    await sw.db.put(record("a", { type: "Request a formula" }));
    await sw.db.put(record("b", { type: "Report a mistake" }));

    await sw.runSyncEvent();

    const message = sw.posted.find(
      (m) => m && m.type === "FEEDBACK_SYNCED",
    );
    expect(message).toBeTruthy();
    expect(message.sent).toBe(2);
    expect(message.feedbackTypes).toEqual([
      "Request a formula",
      "Report a mistake",
    ]);
  });

  it("does not message the page when nothing was delivered", async () => {
    const sw = makeSw((async () => status(503)) as never);
    await sw.db.put(record("a"));

    await sw.runSyncEvent();

    expect(sw.posted).toHaveLength(0);
  });
});