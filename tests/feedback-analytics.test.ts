import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/analytics", () => ({
  track: vi.fn(),
  isAnalyticsConfigured: vi.fn(() => true),
  getAnalyticsConsent: vi.fn(() => true),
}));

import { track } from "../lib/analytics";
import { submitFeedback } from "../lib/outbox";

const mockTrack = vi.mocked(track);

describe("feedback analytics", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    mockTrack.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("calls track with feedback_submitted and feedback_type on successful submission", async () => {
    await submitFeedback({
      type: "Request a formula",
      message: "Add eGFR",
      email: "user@example.test",
    });

    expect(mockTrack).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith("feedback_submitted", {
      feedback_type: "Request a formula",
    });
  });

  it("calls track with each canonical feedback category", async () => {
    const types = ["Request a formula", "Report a mistake", "General feedback"];
    for (const type of types) {
      mockTrack.mockClear();
      await submitFeedback({ type, message: "hello", email: "" });
      expect(mockTrack).toHaveBeenCalledTimes(1);
      expect(mockTrack).toHaveBeenCalledWith("feedback_submitted", {
        feedback_type: type,
      });
    }
  });
});
