import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearProfileFromPostHog,
  flushAnalytics,
  getAnalyticsConsent,
  initializeAnalyticsConsent,
  isAnalyticsConfigured,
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
  });

  it("does not collect events before an analytics preference is initialized", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");

    track("formula_searched", { resultCount: 0 });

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
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
    });

    expect(result).toBe("not-consented");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not share profile details when analytics consent is missing", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog({
      username: "Amina",
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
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
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
    });

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(result).toBe("sent");
    expect(payload.event).toBe("profile_details_shared");
    expect(payload.properties).toHaveProperty("$set");
    expect(payload.properties.$set).toEqual({
      username: "Amina",
      institution: "Test University",
      profession_course: "Nursing",
      student_level: "Year 2",
    });
    expect(Object.keys(payload.properties.$set)).toEqual([
      "username",
      "institution",
      "profession_course",
      "student_level",
    ]);
    expect(payload.properties).not.toHaveProperty("username");
    expect(payload.properties).not.toHaveProperty("institution");
    expect(payload.properties).not.toHaveProperty("profession_course");
    expect(payload.properties).not.toHaveProperty("student_level");
    expect(payload.properties.email).toBeUndefined();
  });

  it("sends profile details with trimmed and length-limited values", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const longUsername = "A".repeat(100);
    const longInstitution = "B".repeat(200);
    const longProfession = "C".repeat(200);
    const longLevel = "D".repeat(150);

    await sendProfileDetailsToPostHog({
      username: longUsername,
      institution: longInstitution,
      professionCourse: longProfession,
      studentLevel: longLevel,
    });

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.properties.$set.username).toHaveLength(60);
    expect(payload.properties.$set.institution).toHaveLength(120);
    expect(payload.properties.$set.profession_course).toHaveLength(120);
    expect(payload.properties.$set.student_level).toHaveLength(80);
  });

  it("profile edits update the same distinct ID rather than creating another identity", async () => {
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
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
    });

    const firstPayload = JSON.parse(fetchMock.mock.calls[0][1].body);
    const firstDistinctId = firstPayload.distinct_id;

    await sendProfileDetailsToPostHog({
      username: "Amina Updated",
      institution: "Updated University",
      professionCourse: "Medicine",
      studentLevel: "Year 3",
    });

    const secondPayload = JSON.parse(fetchMock.mock.calls[1][1].body);
    const secondDistinctId = secondPayload.distinct_id;

    expect(secondDistinctId).toBe(firstDistinctId);
    expect(firstDistinctId).toBeTruthy();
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
      institution: "",
      professionCourse: "",
      studentLevel: "",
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
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
    });

    expect(result).toBe("failed");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("returns failed when network request returns non-ok response", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await sendProfileDetailsToPostHog({
      username: "Amina",
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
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
      resultCount: 0,
      category: "Renal",
      formulaId: "egfr",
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
      resultCount: 0,
      category: "Renal",
      formulaId: "egfr",
    });
    expect(JSON.stringify(queued)).not.toContain("patient name");
  });

  it("removes submitted events from the local queue", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    setAnalyticsConsent(true);
    track("history_viewed");
    await vi.waitFor(async () => {
      await flushAnalytics();
      expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBe("[]");
    });

    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBe("[]");
  });
});

describe("PostHog person property management", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("clears profile with correct $unset payload containing exactly the four property names", async () => {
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
    expect(payload.event).toBe("profile_cleared");
    expect(payload.properties).toHaveProperty("$unset");
    expect(payload.properties.$unset).toEqual([
      "username",
      "institution",
      "profession_course",
      "student_level",
    ]);
    expect(payload.properties.$unset).toHaveLength(4);
  });

  it("does not clear profile without analytics consent", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    storage.setItem("healthmaths:v1:profile-data-consent", "yes");

    const result = await clearProfileFromPostHog();

    expect(result).toBe("not-consented");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not clear profile without profile data consent", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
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
      institution: "Test University",
      professionCourse: "Nursing",
      studentLevel: "Year 2",
    });

    const firstPayload = JSON.parse(fetchMock.mock.calls[0][1].body);
    const firstDistinctId = firstPayload.distinct_id;

    await clearProfileFromPostHog();

    const clearPayload = JSON.parse(fetchMock.mock.calls[1][1].body);
    const clearDistinctId = clearPayload.distinct_id;

    expect(clearDistinctId).toBe(firstDistinctId);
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
    track("history_viewed");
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

describe("existing unrelated analytics behaviour remains intact", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("tracks regular events without profile properties", async () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    setAnalyticsConsent(true);

    track("formula_viewed", { formulaId: "egfr", category: "Renal" });

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.event).toBe("formula_viewed");
    expect(payload.properties).toMatchObject({
      formulaId: "egfr",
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

  it("does not track when analytics consent is false", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-project-key");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://example.test");
    setAnalyticsConsent(false);

    track("formula_searched", { resultCount: 5 });

    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
  });

  it("does not track when not configured", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "");
    setAnalyticsConsent(true);

    track("formula_searched", { resultCount: 5 });

    expect(localStorage.getItem("healthmaths:v1:analytics-queue")).toBeNull();
  });
});