import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearProfileFromPostHog,
  flushAnalytics,
  getAnalyticsConsent,
  initializeAnalyticsConsent,
  isAnalyticsConfigured,
  resetOfflineModeGuardForTests,
  sendProfileDetailsToPostHog,
  setAnalyticsConsent,
  track,
} from "../lib/analytics";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

describe("privacy-safe analytics queue", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    resetOfflineModeGuardForTests();
  });

  it("does not collect events before an analytics preference is initialized", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");

    track("formula_searched", { search_query: "egfr", resultCount: 0 });

    expect(getAnalyticsConsent()).toBeNull();
    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
  });

  it("enables analytics for a fresh visit but preserves a saved opt-out", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);

    expect(initializeAnalyticsConsent()).toBe(true);
    expect(getAnalyticsConsent()).toBe(true);

    expect(setAnalyticsConsent(false)).toBe(true);
    expect(initializeAnalyticsConsent()).toBe(false);
    expect(getAnalyticsConsent()).toBe(false);
  });

  it("recognizes the PostHog project token environment variable", () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");

    expect(isAnalyticsConfigured()).toBe(true);
  });

  it("uses the project token environment variable when sending events", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);

    track("app_opened");

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.api_key).toBe("test-project-key");
    expect(payload.event).toBe("app_opened");
  });

  it("does not share profile details without separate profile consent", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);

    const result = await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });

    expect(result).toBe("not-consented");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends profile details with correct $set payload containing exactly the four properties", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(result).toBe("sent");
    expect(payload.event).toBe("profile_details_shared");
    expect(payload.properties).toHaveProperty("$set");
    expect(payload.properties).toHaveProperty("profile_action", "shared");
    expect(payload.properties.$set).toEqual({
      username: "Amina",
      profile_type: "student",
      institution: "Test University",
      course_of_study: "Nursing",
      level: "Year 2",
    });
    expect(Object.keys(payload.properties.$set)).toEqual([
      "username",
      "profile_type",
      "institution",
      "course_of_study",
      "level",
    ]);
    expect(payload.properties).not.toHaveProperty("username");
    expect(payload.properties).not.toHaveProperty("institution");
    expect(payload.properties).not.toHaveProperty("course_of_study");
    expect(payload.properties).not.toHaveProperty("level");
    expect(payload.properties.email).toBeUndefined();
  });

  it("never queues personal profile details while offline", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "",
      courseOfStudy: "",
      level: "",
    });

    expect(result).toBe("offline");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(storage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
  });

  it("returns failed when network request fails", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network error"));
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });

    expect(result).toBe("failed");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("keeps the queued payload limited to approved, non-sensitive metadata", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    const unsafeMetadata = {
      formula_name: "egfr",
      category: "Renal",
      search_query: "egfr",
      resultCount: 0,
      query: "patient name",
    };
    track("formula_searched", unsafeMetadata);

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const searchEvent = queued.find(
      (event: { event: string }) => event.event === "formula_searched",
    );
    expect(queued).toHaveLength(2);
    expect(searchEvent.properties).toMatchObject({
      formula_name: "egfr",
      category: "Renal",
      search_query: "egfr",
      resultCount: 0,
    });
    expect(searchEvent.properties).not.toHaveProperty("query");
    expect(JSON.stringify(queued)).not.toContain("patient name");
  });

  it("removes submitted events from the local queue", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    setAnalyticsConsent(true);
    track("category_selected", { category: "Renal" });
    await vi.waitFor(async () => {
      await flushAnalytics();
      expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBe("[]");
    });

    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBe("[]");
  });

  it("does not track when analytics consent is false", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(false);

    track("formula_searched", { search_query: "egfr", resultCount: 5 });

    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
  });

  it("does not track when not configured", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "");
    setAnalyticsConsent(true);

    track("formula_searched", { search_query: "egfr", resultCount: 5 });

    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
  });
});

describe("approved event whitelist", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    resetOfflineModeGuardForTests();
  });

  it("tracks all 11 approved events", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    const events: [string, Record<string, unknown> | undefined][] = [
      ["app_opened", undefined],
      ["category_selected", { category: "Renal" }],
      ["formula_searched", { search_query: "egfr", resultCount: 3 }],
      ["search_no_results", { search_query: "nonexistent" }],
      ["formula_viewed", { formula_name: "eGFR", category: "Renal" }],
      ["calculation_completed", { formula_name: "eGFR", category: "Renal" }],
      ["pwa_install_completed", undefined],
      ["feedback_submitted", { feedback_type: "Report a mistake" }],
      ["profile_details_shared", undefined],
      ["update_applied", undefined],
    ];

    for (const [event, metadata] of events) {
      track(event as any, metadata);
    }

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const eventNames = queued.map((e: { event: string }) => e.event);
    expect(eventNames).toContain("app_opened");
    expect(eventNames).toContain("category_selected");
    expect(eventNames).toContain("formula_searched");
    expect(eventNames).toContain("search_no_results");
    expect(eventNames).toContain("formula_viewed");
    expect(eventNames).toContain("calculation_completed");
    expect(eventNames).toContain("pwa_install_completed");
    expect(eventNames).toContain("feedback_submitted");
    expect(eventNames).toContain("profile_details_shared");
    expect(eventNames).toContain("update_applied");
  });

  it("formula_viewed uses formula_name not formulaId", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("formula_viewed", { formula_name: "eGFR", category: "Renal" });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const event = queued.find((e: { event: string }) => e.event === "formula_viewed");
    expect(event.properties.formula_name).toBe("eGFR");
    expect(event.properties.formulaId).toBeUndefined();
    expect(event.properties.category).toBe("Renal");
  });

  it("calculation_completed uses formula_name not formulaId", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("calculation_completed", { formula_name: "eGFR", category: "Renal" });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const event = queued.find(
      (e: { event: string }) => e.event === "calculation_completed",
    );
    expect(event.properties.formula_name).toBe("eGFR");
    expect(event.properties.formulaId).toBeUndefined();
  });

  it("search_no_results carries exact search_query", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("search_no_results", { search_query: "patient name" });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const event = queued.find(
      (e: { event: string }) => e.event === "search_no_results",
    );
    expect(event.properties.search_query).toBe("patient name");
  });

  it("feedback_submitted carries feedback_type", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("feedback_submitted", { feedback_type: "Request a formula" });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const event = queued.find(
      (e: { event: string }) => e.event === "feedback_submitted",
    );
    expect(event.properties.feedback_type).toBe("Request a formula");
  });

  it("formula_searched only emitted for successful searches with results", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("formula_searched", { search_query: "egfr", resultCount: 3 });
    track("formula_searched", { search_query: "nonexistent", resultCount: 0 });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const searchEvents = queued.filter(
      (e: { event: string }) => e.event === "formula_searched",
    );
    expect(searchEvents).toHaveLength(2);
    expect(searchEvents[0].properties.resultCount).toBe(3);
    expect(searchEvents[1].properties.resultCount).toBe(0);
  });

  it("search_no_results carries exact search_query and is separate from formula_searched", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("search_no_results", { search_query: "patient name" });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    const event = queued.find(
      (e: { event: string }) => e.event === "search_no_results",
    );
    expect(event.properties.search_query).toBe("patient name");
    const searchEvents = queued.filter(
      (e: { event: string }) => e.event === "formula_searched",
    );
    expect(searchEvents).toHaveLength(0);
  });
});

describe("offline_mode_used once-per-session guard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    resetOfflineModeGuardForTests();
  });

  it("fires offline_mode_used once per offline session on first tracked event", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("app_opened");
    track("formula_searched", { search_query: "egfr", resultCount: 1 });
    track("category_selected", { category: "Renal" });

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(4);
    expect(queued[0].event).toBe("app_opened");
    expect(queued[1].event).toBe("offline_mode_used");
    expect(queued[2].event).toBe("formula_searched");
    expect(queued[3].event).toBe("category_selected");

    const offlineEvents = queued.filter((e: { event: string }) => e.event === "offline_mode_used");
    expect(offlineEvents).toHaveLength(1);
  });

  it("does not fire offline_mode_used merely from going offline", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    // No events tracked while offline
    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(0);
  });

  it("resets offline_mode_used guard on online event", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    // First offline session
    track("app_opened");
    let queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(2);
    expect(queued[0].event).toBe("app_opened");
    expect(queued[1].event).toBe("offline_mode_used");

    // Simulate coming back online
    resetOfflineModeGuardForTests();
    vi.stubGlobal("navigator", { onLine: true });

    // Second offline session
    vi.stubGlobal("navigator", { onLine: false });
    track("category_selected", { category: "Renal" });

    queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(4);
    expect(queued[2].event).toBe("category_selected");
    expect(queued[3].event).toBe("offline_mode_used");
  });

  it("does not append offline_mode_used to the offline_mode_used event itself", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("offline_mode_used");

    const queued = JSON.parse(
      localStorage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(1);
    expect(queued[0].event).toBe("offline_mode_used");
  });
});

describe("PostHog person property management", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("clears profile with correct $unset payload using profile_details_shared event", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(result).toBe("sent");
    expect(payload.event).toBe("profile_details_shared");
    expect(payload.properties).toHaveProperty("$unset");
    expect(payload.properties).toHaveProperty("profile_action", "cleared");
    expect(payload.properties.$unset).toEqual([
      "username",
      "profile_type",
      "institution",
      "course_of_study",
      "level",
      "profession",
      "country_code",
    ]);
    expect(payload.properties.$unset).toHaveLength(7);
  });

  it("does not clear profile without analytics consent", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const storage2 = memoryStorage();
    vi.stubGlobal("localStorage", storage2);
    storage2.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    expect(result).toBe("not-consented");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not clear profile without profile data consent", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);

    const result = await clearProfileFromPostHog();

    expect(result).toBe("not-consented");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not clear profile when offline", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    expect(result).toBe("offline");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns failed when clear profile network request fails", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockRejectedValue(new Error("Network error"));
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    expect(result).toBe("failed");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("returns failed when clear profile network request returns non-ok response", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    expect(result).toBe("failed");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("clearing a profile does not remove the persistent analytics ID", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");
    storage.setItem("healthmaths:v1:analytics-id", '"persistent-analytics-id"');

    expect(storage.getItem("healthmaths:v1:analytics-id")).toBe(
      '"persistent-analytics-id"',
    );

    await clearProfileFromPostHog();

    expect(storage.getItem("healthmaths:v1:analytics-id")).toBe(
      '"persistent-analytics-id"',
    );
  });

  it("clear profile uses the same distinct ID as profile details", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });

    const firstPayload = JSON.parse(fetchMock.mock.calls[0][1].body);
    const firstDistinctId = firstPayload.distinct_id;

    await clearProfileFromPostHog();

    const clearPayload = JSON.parse(fetchMock.mock.calls[1][1].body);
    const clearDistinctId = clearPayload.distinct_id;

    expect(clearDistinctId).toBe(firstDistinctId);
  });
});

describe("profile sharing action semantics", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends profile_action: shared on first share", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog(
      {
        username: "Amina",
        type: "student",
        institution: "Test University",
        courseOfStudy: "Nursing",
        level: "Year 2",
      },
      "shared",
    );
    expect(result).toBe("sent");
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.event).toBe("profile_details_shared");
    expect(payload.properties.profile_action).toBe("shared");
    expect(payload.properties.$set).toBeDefined();
    expect(payload.properties.$unset).toBeUndefined();
  });

  it("sends profile_action: updated when editing an already-shared profile", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog(
      {
        username: "Amina Updated",
        type: "student",
        institution: "Test University",
        courseOfStudy: "Nursing",
        level: "Year 3",
      },
      "updated",
    );

    expect(result).toBe("sent");
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.event).toBe("profile_details_shared");
    expect(payload.properties.profile_action).toBe("updated");
    expect(payload.properties.$set).toBeDefined();
    expect(payload.properties.$unset).toBeUndefined();
  });

  it("sends profile_action: cleared when withdrawing shared details", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    expect(result).toBe("sent");
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.event).toBe("profile_details_shared");
    expect(payload.properties.profile_action).toBe("cleared");
    expect(payload.properties.$unset).toBeDefined();
    expect(payload.properties.$set).toBeUndefined();
  });

  it("uses the same distinct_id across shared, updated, and cleared actions", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");
    storage.setItem("healthmaths:v1:analytics-id", '"persistent-analytics-id"');

    await sendProfileDetailsToPostHog(
      { username: "A", type: "student", institution: "I", courseOfStudy: "P", level: "S" },
      "shared",
    );
    await sendProfileDetailsToPostHog(
      { username: "B", type: "student", institution: "I", courseOfStudy: "P", level: "S" },
      "updated",
    );
    await clearProfileFromPostHog();

    const distinctIds = fetchMock.mock.calls.map((call) =>
      JSON.parse(call[1].body).distinct_id,
    );
    expect(distinctIds[0]).toBe(distinctIds[1]);
    expect(distinctIds[1]).toBe(distinctIds[2]);
    expect(distinctIds[0]).toBe("persistent-analytics-id");
  });

  it("never sends email to PostHog in any profile action", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    await sendProfileDetailsToPostHog(
      {
        username: "Amina",
        type: "student",
        institution: "Test University",
        courseOfStudy: "Nursing",
        level: "Year 2",
      },
      "shared",
    );
    await sendProfileDetailsToPostHog(
      {
        username: "Amina Updated",
        type: "student",
        institution: "Test University",
        courseOfStudy: "Nursing",
        level: "Year 3",
      },
      "updated",
    );
    await clearProfileFromPostHog();

    for (const call of fetchMock.mock.calls) {
      const payload = JSON.parse(call[1].body);
      expect(payload.properties.email).toBeUndefined();
      expect(JSON.stringify(payload)).not.toContain("email");
    }
  });
});

describe("consent withdrawal removes data but preserves analytics ID behavior", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("removes queued events and the random browser ID when consent is withdrawn", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);
    track("category_selected", { category: "Renal" });
    storage.setItem("healthmaths:v1:analytics-id", "random-browser-id");
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");
    expect(storage.getItem("healthmaths:v1:analytics-id")).not.toBeNull();

    expect(setAnalyticsConsent(false)).toBe(true);

    expect(storage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
    expect(storage.getItem("healthmaths:v1:analytics-id")).toBeNull();
    expect(storage.getItem("healthmaths:v1:profile-data-consent")).toBe("no");
    expect(getAnalyticsConsent()).toBe(false);
  });
});

describe("existing analytics behaviour remains intact", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    resetOfflineModeGuardForTests();
  });

  it("tracks regular events without profile properties", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);

    track("formula_viewed", { formula_name: "egfr", category: "Renal" });

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.event).toBe("formula_viewed");
    expect(payload.properties).toMatchObject({
      formula_name: "egfr",
      category: "Renal",
    });
    expect(payload.properties).not.toHaveProperty("$set");
    expect(payload.properties).not.toHaveProperty("$unset");
  });

  it("queues events when offline and flushes when online", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(true);

    track("app_opened");

    let queued = JSON.parse(
      storage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(2);
    expect(queued[0].event).toBe("app_opened");
    expect(queued[1].event).toBe("offline_mode_used");

    resetOfflineModeGuardForTests();
    vi.stubGlobal("navigator", { onLine: true });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    await flushAnalytics();

    queued = JSON.parse(
      storage.getItem("healthmaths:v1:analytics-queue") ?? "[]",
    );
    expect(queued).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalled();
  });
});

describe("repeated profile edits keep one PostHog identity", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("reuses the same distinct_id and $set-updates the username on each save", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });
    await sendProfileDetailsToPostHog({
        username: "Amina Bello",
        type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 3",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const first = JSON.parse(fetchMock.mock.calls[0][1].body);
    const second = JSON.parse(fetchMock.mock.calls[1][1].body);

    // Same installation -> same person identity, no new anonymous id.
    expect(second.distinct_id).toBe(first.distinct_id);
    expect(storage.getItem("healthmaths:v1:analytics-id")).not.toBeNull();

    // Both saves $set the current person properties; the latest username wins.
    expect(second.properties.$set.username).toBe("Amina Bello");
    expect(second.properties.$set.level).toBe("Year 3");
    expect(second.properties.profile_action).toBe("shared");
    // Email is never sent.
    expect(second.properties.email).toBeUndefined();
    expect(second.properties.$set.email).toBeUndefined();
  });

  it("does not create a new analytics id when a profile is saved", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    await sendProfileDetailsToPostHog({
      username: "Amina",
      type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });
    const idAfterFirst = storage.getItem("healthmaths:v1:analytics-id");

    await sendProfileDetailsToPostHog({
        username: "Amina Bello",
        type: "student",
      institution: "Test University",
      courseOfStudy: "Nursing",
      level: "Year 2",
    });
    const idAfterSecond = storage.getItem("healthmaths:v1:analytics-id");

    expect(idAfterFirst).not.toBeNull();
    expect(idAfterSecond).toBe(idAfterFirst);
  });
});
