import { load, save, type Theme } from "./store";
import { getProfileDataConsent, setProfileDataConsent } from "./profile";

export type AnalyticsEvent =
  | "app_opened"
  | "category_selected"
  | "formula_searched"
  | "search_no_results"
  | "formula_viewed"
  | "calculation_completed"
  | "pwa_install_completed"
  | "offline_mode_used"
  | "feedback_submitted"
  | "profile_details_shared"
  | "update_applied";

export type AnalyticsMetadata = {
  formula_name?: string;
  category?: string;
  search_query?: string;
  feedback_type?: string;
  resultCount?: number;
  theme?: Theme;
};
type ProfileDetails = {
  username: string;
  type: "student" | "professional";
  institution?: string;
  courseOfStudy?: string;
  level?: string;
  profession?: string;
  countryCode?: string;
};

type QueuedEvent = {
  id: string;
  event: AnalyticsEvent;
  properties: AnalyticsMetadata & {
    app_version: string;
    device_type: "mobile" | "desktop";
    online: boolean;
  };
  timestamp: string;
  queuedAt: number;
};

const CONSENT_KEY = "healthmaths:v1:analytics-consent";
const ID_KEY = "healthmaths:v1:analytics-id";
const QUEUE_KEY = "healthmaths:v1:analytics-queue";
const MAX_QUEUE = 100;
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
let flushing = false;

let offlineSessionStarted = false;
let onlineListenerAttached = false;

function attachOnlineResetListener() {
  if (onlineListenerAttached || typeof window === "undefined") return;
  onlineListenerAttached = true;
  window.addEventListener("online", () => {
    offlineSessionStarted = false;
  });
}

export function resetOfflineModeGuardForTests() {
  offlineSessionStarted = false;
}

export function isAnalyticsConfigured() {
  return Boolean(
    (process.env.NEXT_PUBLIC_POSTHOG_KEY ||
      process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN) &&
      process.env.NEXT_PUBLIC_POSTHOG_HOST,
  );
}

function projectToken() {
  return (
    process.env.NEXT_PUBLIC_POSTHOG_KEY ||
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
  );
}

function endpoint() {
  return `${process.env.NEXT_PUBLIC_POSTHOG_HOST!.replace(/\/+$/, "")}/i/v0/e/`;
}

function deviceType(): "mobile" | "desktop" {
  return typeof window !== "undefined" &&
    window.matchMedia("(max-width: 700px)").matches
    ? "mobile"
    : "desktop";
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function distinctId() {
  const saved = load<string>(ID_KEY, "");
  if (saved) return saved;
  const id = newId();
  save(ID_KEY, id);
  return id;
}

function pending() {
  const now = Date.now();
  const saved = load<unknown>(QUEUE_KEY, []);
  const events = Array.isArray(saved)
    ? saved.filter(
        (event): event is QueuedEvent =>
          typeof event === "object" &&
          event !== null &&
          "id" in event &&
          typeof event.id === "string" &&
          "event" in event &&
          typeof event.event === "string" &&
          "queuedAt" in event &&
          typeof event.queuedAt === "number" &&
          now - event.queuedAt < MAX_AGE,
      )
    : [];
  const recent = events.slice(-MAX_QUEUE);
  if (recent.length !== (Array.isArray(saved) ? saved.length : 0))
    save(QUEUE_KEY, recent);
  return recent;
}

export function getAnalyticsConsent(): boolean | null {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    return saved === "yes" ? true : saved === "no" ? false : null;
  } catch {
    return null;
  }
}

export function initializeAnalyticsConsent(): boolean | null {
  const savedChoice = getAnalyticsConsent();
  if (savedChoice !== null) return savedChoice;
  return setAnalyticsConsent(true) ? true : null;
}

export function setAnalyticsConsent(enabled: boolean) {
  try {
    localStorage.setItem(CONSENT_KEY, enabled ? "yes" : "no");
  } catch {
    return false;
  }
  if (!enabled) {
    try {
      localStorage.removeItem(QUEUE_KEY);
      localStorage.removeItem(ID_KEY);
      setProfileDataConsent(false);
    } catch {
      return false;
    }
    return true;
  }
  void flushAnalytics();
  return true;
}

const PROFILE_PROPERTIES = [
  "username",
  "profile_type",
  "institution",
  "course_of_study",
  "level",
  "profession",
  "country_code",
] as const;

export type ProfileShareAction = "shared" | "updated";

export async function sendProfileDetailsToPostHog(
  profile: ProfileDetails,
  action: ProfileShareAction = "shared",
): Promise<"sent" | "offline" | "not-consented" | "not-configured" | "failed"> {
  if (!isAnalyticsConfigured()) return "not-configured";
  if (getAnalyticsConsent() !== true || !getProfileDataConsent())
    return "not-consented";
  if (typeof navigator === "undefined" || navigator.onLine === false)
    return "offline";

  const profileProperties: Record<string, string> = {
    username: profile.username.trim().slice(0, 60),
    profile_type: profile.type,
  };
  if (profile.type === "student") {
    if (profile.institution)
      profileProperties.institution = profile.institution.trim().slice(0, 120);
    if (profile.courseOfStudy)
      profileProperties.course_of_study = profile.courseOfStudy.trim().slice(0, 120);
    if (profile.level)
      profileProperties.level = profile.level.trim().slice(0, 80);
  } else {
    if (profile.profession)
      profileProperties.profession = profile.profession.trim().slice(0, 120);
    if (profile.countryCode)
      profileProperties.country_code = profile.countryCode.trim().slice(0, 2);
  }
  const properties = {
    $set: profileProperties,
    profile_action: action,
    app_version: process.env.NEXT_PUBLIC_APP_VERSION ?? "1.0.0",
    device_type: deviceType(),
    online: true,
    $insert_id: newId(),
  };
  try {
    const response = await fetch(endpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: projectToken(),
        event: "profile_details_shared",
        distinct_id: distinctId(),
        properties,
        timestamp: new Date().toISOString(),
      }),
      keepalive: true,
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function clearProfileFromPostHog(): Promise<
  "sent" | "offline" | "not-consented" | "not-configured" | "failed"
> {
  if (!isAnalyticsConfigured()) return "not-configured";
  if (getAnalyticsConsent() !== true || !getProfileDataConsent())
    return "not-consented";
  if (typeof navigator === "undefined" || navigator.onLine === false)
    return "offline";

  const properties = {
    $unset: PROFILE_PROPERTIES,
    profile_action: "cleared",
    app_version: process.env.NEXT_PUBLIC_APP_VERSION ?? "1.0.0",
    device_type: deviceType(),
    online: true,
    $insert_id: newId(),
  };
  try {
    const response = await fetch(endpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: projectToken(),
        event: "profile_details_shared",
        distinct_id: distinctId(),
        properties,
        timestamp: new Date().toISOString(),
      }),
      keepalive: true,
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

function makeEvent(
  event: AnalyticsEvent,
  metadata: AnalyticsMetadata,
  insertId?: string,
): QueuedEvent {
  const safeMetadata: AnalyticsMetadata = {};
  if (typeof metadata.formula_name === "string")
    safeMetadata.formula_name = metadata.formula_name;
  if (typeof metadata.category === "string")
    safeMetadata.category = metadata.category;
  if (typeof metadata.search_query === "string")
    safeMetadata.search_query = metadata.search_query;
  if (typeof metadata.feedback_type === "string")
    safeMetadata.feedback_type = metadata.feedback_type;
  if (
    typeof metadata.resultCount === "number" &&
    Number.isFinite(metadata.resultCount)
  )
    safeMetadata.resultCount = metadata.resultCount;
  if (
    metadata.theme === "light" ||
    metadata.theme === "dark" ||
    metadata.theme === "green"
  )
    safeMetadata.theme = metadata.theme;
  return {
    id: insertId ?? newId(),
    event,
    properties: {
      ...safeMetadata,
      app_version: process.env.NEXT_PUBLIC_APP_VERSION ?? "1.0.0",
      device_type: deviceType(),
      online: typeof navigator === "undefined" || navigator.onLine !== false,
    },
    timestamp: new Date().toISOString(),
    queuedAt: Date.now(),
  };
}

function enqueue(event: QueuedEvent) {
  save(QUEUE_KEY, [...pending(), event].slice(-MAX_QUEUE));
}

export function track(
  event: AnalyticsEvent,
  metadata: AnalyticsMetadata = {},
  insertId?: string,
) {
  if (getAnalyticsConsent() !== true || !isAnalyticsConfigured()) return;
  attachOnlineResetListener();

  const isOffline =
    typeof navigator === "undefined" || navigator.onLine === false;
  const events: QueuedEvent[] = [makeEvent(event, metadata, insertId)];

  if (isOffline && !offlineSessionStarted && event !== "offline_mode_used") {
    offlineSessionStarted = true;
    events.push(makeEvent("offline_mode_used", metadata));
  }

  events.forEach(enqueue);
  void flushAnalytics();
}

export async function flushAnalytics(): Promise<number> {
  if (
    flushing ||
    getAnalyticsConsent() !== true ||
    !isAnalyticsConfigured() ||
    (typeof navigator !== "undefined" && navigator.onLine === false)
  )
    return 0;
  flushing = true;
  let sent = 0;
  try {
    for (const event of pending()) {
      let response: Response;
      try {
        response = await fetch(endpoint(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            api_key: projectToken(),
            event: event.event,
            distinct_id: distinctId(),
            properties: { ...event.properties, $insert_id: event.id },
            timestamp: event.timestamp,
          }),
          keepalive: true,
        });
      } catch {
        break;
      }
      if (!response.ok) break;
      save(
        QUEUE_KEY,
        pending().filter((queued) => queued.id !== event.id),
      );
      sent++;
    }
  } finally {
    flushing = false;
  }
  return sent;
}
