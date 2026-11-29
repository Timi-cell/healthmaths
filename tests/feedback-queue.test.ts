import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

// The queue persists in IndexedDB. Each test gets a fresh, isolated database by
// swapping in a new IDBFactory and re-importing the modules (which resets the
// cached connection and the per-context `syncing` guard).
type Outbox = typeof import("../lib/outbox");
type DB = import("../lib/feedback-db").FeedbackDB;

let outbox: Outbox;
let db: DB;

const okResponse = () => ({ ok: true, status: 200 }) as unknown as Response;
const statusResponse = (status: number) =>
  ({ ok: status >= 200 && status < 300, status }) as unknown as Response;

async function load(factory: IDBFactory): Promise<Outbox> {
  vi.stubGlobal("indexedDB", factory);
  vi.stubGlobal("IDBKeyRange", IDBKeyRange);
  await import("../lib/feedback-db.js");
  db = (globalThis as unknown as { HealthMathsFeedbackDB: DB })
    .HealthMathsFeedbackDB;
  return import("../lib/outbox");
}

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("navigator", { onLine: true });
  outbox = await load(new IDBFactory());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const input = (message = "hello") => ({
  type: "General feedback",
  message,
  email: "",
});

describe("offline feedback queue", () => {
  it("1. online submission succeeds without storing a record", async () => {
    const fetchMock = vi.fn(async () => okResponse());
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await outbox.submitFeedback(input());
    expect(outcome.kind).toBe("sent");
    expect(await outbox.pending()).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("2. offline feedback is persisted (not reported as sent)", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const outcome = await outbox.submitFeedback(input("offline msg"));
    expect(outcome).toEqual({ kind: "queued", reason: "offline" });
    const records = await outbox.pending();
    expect(records).toHaveLength(1);
    expect(records[0].status).toBe("pending");
    expect(records[0].message).toBe("offline msg");
  });

  it("3. a temporary server failure (5xx) queues the feedback", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(503)));
    const outcome = await outbox.submitFeedback(input());
    expect(outcome).toEqual({ kind: "queued", reason: "temporary" });
    const records = await outbox.pending();
    expect(records).toHaveLength(1);
    expect(records[0].lastError).toBe("http-503");
  });

  it("4. queued feedback survives a reload (new module instance, same DB)", async () => {
    const factory = new IDBFactory();
    vi.resetModules();
    outbox = await load(factory);
    await outbox.enqueue(input("survives"));
    // Simulate a page reload: fresh module state, same IndexedDB factory.
    vi.resetModules();
    const reloaded = await load(factory);
    const records = await reloaded.pending();
    expect(records).toHaveLength(1);
    expect(records[0].message).toBe("survives");
  });

  it("5. successful synchronisation removes the record", async () => {
    await outbox.enqueue(input("sync me"));
    const fetchMock = vi.fn(async () => okResponse());
    vi.stubGlobal("fetch", fetchMock);
    const result = await outbox.syncFeedback();
    expect(result.sent).toBe(1);
    expect(await outbox.pending()).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("6. a failed synchronisation preserves the record for retry", async () => {
    await outbox.enqueue(input("keep me"));
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(503)));
    const result = await outbox.syncFeedback();
    expect(result.sent).toBe(0);
    const records = await outbox.pending();
    expect(records).toHaveLength(1);
    expect(records[0].status).toBe("pending");
    expect(records[0].retryCount).toBe(1);
    expect(records[0].nextAttemptAt).toBeGreaterThan(Date.now());
  });

  it("7. retry limits and exponential backoff work", async () => {
    // Backoff grows and is capped.
    const delays = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
      outbox.backoffDelay(n),
    );
    expect(delays[1]).toBeGreaterThan(delays[0]);
    expect(delays[7]).toBeLessThanOrEqual(5 * 60 * 1000 + 1);
    expect(outbox.backoffDelay(50)).toBeLessThanOrEqual(5 * 60 * 1000 + 1);

    // A record one retry below the limit becomes permanently failed.
    const rec = outbox.makeRecord(input("exhaust"));
    await db.put({ ...rec, retryCount: 7, nextAttemptAt: 0 });
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(503)));
    await outbox.syncFeedback();
    const [after] = await outbox.pending();
    expect(after.status).toBe("failed");
    expect(after.retryCount).toBe(8);
  });

  it("8. permanent 4xx errors are handled (submit fails, sync marks failed)", async () => {
    // Submit-time rejection is not queued.
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(400)));
    const submit = await outbox.submitFeedback(input("bad"));
    expect(submit.kind).toBe("failed");
    expect(await outbox.pending()).toHaveLength(0);

    // A queued record rejected with 4xx is marked failed, not deleted or looped.
    await outbox.enqueue(input("rejected later"));
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(422)));
    await outbox.syncFeedback();
    const records = await outbox.pending();
    expect(records).toHaveLength(1);
    expect(records[0].status).toBe("failed");
  });

  it("9. duplicate prevention: idempotency key is stable and sent as a header", async () => {
    await outbox.enqueue(input("dedupe"));
    const [rec] = await outbox.pending();
    const key = rec.idempotencyKey;
    expect(key).toBeTruthy();

    // First attempt fails at the network level after the server may have
    // processed it; the record (and its key) must be preserved.
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }));
    await outbox.syncFeedback();
    const [kept] = await outbox.pending();
    expect(kept.idempotencyKey).toBe(key);

    // Retry sends the SAME idempotency key, so a server that honours it can
    // dedupe. (This stateless backend cannot guarantee it - documented.)
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) => okResponse(),
    );
    vi.stubGlobal("fetch", fetchMock);
    await db.put({ ...kept, nextAttemptAt: 0 });
    await outbox.syncFeedback();
    const headers = (fetchMock.mock.calls[0][1] as RequestInit).headers as Record<
      string,
      string
    >;
    expect(headers["Idempotency-Key"]).toBe(key);
    expect(await outbox.pending()).toHaveLength(0);
  });

  it("10. concurrent synchronisation attempts do not send a record twice", async () => {
    await outbox.enqueue(input("once"));
    let resolveFetch: (r: Response) => void = () => {};
    const fetchMock = vi.fn(
      () => new Promise<Response>((r) => (resolveFetch = r)),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = outbox.syncFeedback();
    // Wait until the first attempt is actually in flight (fetch called).
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const second = await outbox.syncFeedback(); // guarded by the syncing flag
    expect(second.sent).toBe(0);

    resolveFetch(okResponse());
    const result = await first;
    expect(result.sent).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("11. background sync registration works when supported", async () => {
    const register = vi.fn(async () => {});
    vi.stubGlobal("navigator", {
      onLine: true,
      serviceWorker: { ready: Promise.resolve({ sync: { register } }) },
    });
    const ok = await outbox.registerBackgroundSync();
    expect(ok).toBe(true);
    expect(register).toHaveBeenCalledWith("healthmaths-feedback-sync");
  });

  it("12. fallback synchronisation works when Background Sync is unavailable", async () => {
    // No serviceWorker.sync -> registration reports unsupported.
    vi.stubGlobal("navigator", { onLine: false });
    expect(await outbox.registerBackgroundSync()).toBe(false);

    // The fallback path (online event / reopen) simply drains the queue.
    await outbox.enqueue(input("fallback"));
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", vi.fn(async () => okResponse()));
    const result = await outbox.syncFeedback();
    expect(result.sent).toBe(1);
    expect(await outbox.pending()).toHaveLength(0);
  });

  it("13. IndexedDB failures are handled without falsely reporting success", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const put = vi
      .spyOn(db, "put")
      .mockRejectedValue(new Error("quota exceeded"));
    const outcome = await outbox.submitFeedback(input("nope"));
    expect(outcome.kind).toBe("storage-error");
    expect(put).toHaveBeenCalled();
  });
});