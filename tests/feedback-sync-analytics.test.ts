import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

// The analytics module is mocked so we can assert exactly when feedback_submitted
// is recorded. The outbox and IndexedDB layer run for real (fake-indexeddb).
vi.mock("../lib/analytics", () => ({
  track: vi.fn(),
}));

import { track } from "../lib/analytics";
import type { FeedbackDB } from "../lib/feedback-db";

type Outbox = typeof import("../lib/outbox");

const mockTrack = vi.mocked(track);
const okResponse = () => ({ ok: true, status: 200 }) as unknown as Response;
const statusResponse = (status: number) =>
  ({ ok: status >= 200 && status < 300, status }) as unknown as Response;

let outbox: Outbox;
let db: FeedbackDB;

async function load(factory: IDBFactory): Promise<Outbox> {
  vi.stubGlobal("indexedDB", factory);
  vi.stubGlobal("IDBKeyRange", IDBKeyRange);
  await import("../lib/feedback-db.js");
  db = (globalThis as unknown as { HealthMathsFeedbackDB: FeedbackDB })
    .HealthMathsFeedbackDB;
  return import("../lib/outbox");
}

const input = (type = "General feedback", message = "hello") => ({
  type,
  message,
  email: "",
});

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("navigator", { onLine: true });
  outbox = await load(new IDBFactory());
  mockTrack.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("feedback_submitted tracking on synchronisation", () => {
  it("1. records feedback_submitted after a queued submission is delivered", async () => {
    await outbox.enqueue(input("Request a formula", "queued while offline"));
    vi.stubGlobal("fetch", vi.fn(async () => okResponse()));

    const result = await outbox.syncFeedback();

    expect(result.sent).toBe(1);
    expect(mockTrack).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith("feedback_submitted", {
      feedback_type: "Request a formula",
    }, expect.any(String));
  });

  it("2. does not record anything when delivery fails (5xx)", async () => {
    await outbox.enqueue(input("Report a mistake"));
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(503)));

    const result = await outbox.syncFeedback();

    expect(result.sent).toBe(0);
    expect(mockTrack).not.toHaveBeenCalled();
  });

  it("3. records exactly once after a retry that eventually succeeds", async () => {
    await outbox.enqueue(input("General feedback"));
    vi.stubGlobal("fetch", vi.fn(async () => statusResponse(503)));
    await outbox.syncFeedback();
    expect(mockTrack).not.toHaveBeenCalled();

    // Make the record immediately eligible and let the server accept it.
    const [kept] = await outbox.pending();
    await db.put({ ...kept, nextAttemptAt: 0 });
    vi.stubGlobal("fetch", vi.fn(async () => okResponse()));

    await outbox.syncFeedback();

    expect(mockTrack).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith("feedback_submitted", {
      feedback_type: "General feedback",
    }, expect.any(String));
    expect(await outbox.pending()).toHaveLength(0);
  });

  it("4. a duplicate drain does not re-track an already delivered submission", async () => {
    await outbox.enqueue(input("General feedback"));
    vi.stubGlobal("fetch", vi.fn(async () => okResponse()));

    await outbox.syncFeedback();
    await outbox.syncFeedback();

    expect(mockTrack).toHaveBeenCalledTimes(1);
  });

  it("5. preserves each canonical feedback_type", async () => {
    const types = ["Request a formula", "Report a mistake", "General feedback"];
    for (const type of types) {
      mockTrack.mockClear();
      await outbox.enqueue(input(type));
      vi.stubGlobal("fetch", vi.fn(async () => okResponse()));
      await outbox.syncFeedback();
      expect(mockTrack).toHaveBeenCalledWith("feedback_submitted", {
        feedback_type: type,
      }, expect.any(String));
    }
  });

  it("6. an online submission that never queues is tracked by submitFeedback, not the drain", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => okResponse()));
    await outbox.submitFeedback(input("General feedback", "online now"));
    // submitFeedback tracks once; a subsequent drain has nothing to deliver.
    expect(mockTrack).toHaveBeenCalledTimes(1);
    await outbox.syncFeedback();
    expect(mockTrack).toHaveBeenCalledTimes(1);
  });
});