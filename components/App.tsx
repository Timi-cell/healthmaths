"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  memo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { F, HU, type Formula } from "@/lib/formulas";
import AboutDialog from "./AboutDialog";
import Calculator from "./Calculator";
import ChristmasLogo from "./ChristmasLogo";
import { AnimatedListEntry } from "./AnimatedListEntry";
import FeedbackDialog from "./FeedbackDialog";
import Icon from "./Icon";
import InstallPrompt from "./InstallPrompt";
import NavDrawer from "./NavDrawer";
import ProfileDialog from "./ProfileDialog";
import type { ProfileShareResult } from "./ProfileDialog";
import SystemSheet from "./SystemSheet";
import WhatsNewDialog from "./WhatsNewDialog";
import type { CategoryMode } from "./SystemSheet";
import { WHATS_NEW } from "@/lib/whats-new";
import { pickTip } from "@/lib/tips";
import {
  clearLocalProfile,
  getProfileDataConsent,
  loadLocalProfile,
  isProfileComplete,
  setProfileDataConsent,
  saveLocalProfile,
  type LocalProfile,
} from "@/lib/profile";
import { failedRecords, registerBackgroundSync, syncFeedback } from "@/lib/outbox";
import {
  clearProfileFromPostHog,
  flushAnalytics,
  getAnalyticsConsent,
  initializeAnalyticsConsent,
  isAnalyticsConfigured,
  sendProfileDetailsToPostHog,
  setAnalyticsConsent,
  track,
  type AnalyticsMetadata,
  type ProfileShareAction,
} from "@/lib/analytics";
import { SearchTracker } from "@/lib/search-tracking";
import {
  KEYS,
  addEntry,
  ago,
  load,
  save,
  type Entry,
  type Theme,
  type Used,
} from "@/lib/store";

const THEME_OPTIONS: [Theme, string][] = [
  ["light", "HealthMaths Light"],
  ["dark", "HealthMaths Dark"],
  ["green", "HealthMaths Green"],
];
// Background colour used by the circular theme reveal for each theme. Mirrors
// the --bg variable in globals.css so the expanding circle is the new theme's
// surface colour.
const THEME_BG: Record<Theme, string> = {
  light: "#f5f7f8",
  dark: "#081a20",
  green: "#06120b",
};
const X_URL = process.env.NEXT_PUBLIC_X_URL || "https://x.com/usehealthmaths";
const BUILDER_URL = "https://x.com/thecrackdev";

const ECG =
  "M0 40H150l10-4 8 4h14l8-8 12 52 12-70 12 26h12l10-6 14 6H420l10-4 8 4h14l8-8 12 52 12-70 12 26h12l10-6 14 6H600";
type Tab = "all" | "used" | "history" | "whatsNew";
type PendingDeletion =
  | { type: "used-item"; id: string }
  | { type: "history-item"; id: string }
  | { type: "clear-used" }
  | { type: "clear-history" };
type WhatsNewState = {
  read: string[];
  dismissed: string[];
  opened: string[];
};
const CATEGORY_MODES: [CategoryMode, string][] = [
  ["systems", "Body systems"],
  ["departments", "Departments"],
];
const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const TABS: [Tab, string, string][] = [
  ["all", "formulas", "Formulas"],
  ["used", "used", "Used"],
  ["history", "history", "History"],
  ["whatsNew", "new", "What's New"],
];
// Two-panel, independently scrollable workspace. Kept in sync with the
// matching media query in globals.css so scroll save/restore targets the
// element that actually owns scrolling at the current viewport.
const WORKSPACE_QUERY = "(min-width: 861px) and (min-height: 600px)";

const FormulaButton = memo(function FormulaButton({
  formula,
  sub,
  compact,
  current,
  onOpen,
  onMouseMove,
}: {
  formula: Formula;
  sub?: string;
  compact?: boolean;
  current: boolean;
  onOpen: (formula: Formula) => void;
  onMouseMove: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      className={`item${compact ? " rc" : ""}`}
      aria-current={current}
      style={{ "--h": HU[formula.systems?.[0] ?? formula.s] } as CSSProperties}
      onMouseMove={onMouseMove}
      onClick={() => onOpen(formula)}
    >
      <div>
        <b>{formula.n}</b>
        {!compact && (
          <span>
            {sub ??
              (formula.kind === "outcome-measure"
                ? "Outcome measure"
                : (formula.systems?.[0] ?? formula.s))}
          </span>
        )}
      </div>
    </button>
  );
});

const FormulaListEntry = memo(function FormulaListEntry({
  formula,
  index,
  current,
  onOpen,
  onMouseMove,
}: {
  formula: Formula;
  index: number;
  current: boolean;
  onOpen: (formula: Formula) => void;
  onMouseMove: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <AnimatedListEntry index={index}>
      <FormulaButton
        formula={formula}
        current={current}
        onOpen={onOpen}
        onMouseMove={onMouseMove}
      />
    </AnimatedListEntry>
  );
});

export default function App() {
  const [q, setQ] = useState("");
  const [categoryMode, setCategoryMode] = useState<CategoryMode>("systems");
  const [category, setCategory] = useState("All");
  const [cur, setCur] = useState(F[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const [theme, setTheme] = useState<Theme>("light");
  const [formulaOpened, setFormulaOpened] = useState(false);
  const [hist, setHist] = useState<Entry[]>([]);
  const [used, setUsed] = useState<Used>({});
  const [whatsNew, setWhatsNew] = useState<WhatsNewState>({
    read: [],
    dismissed: [],
    opened: [],
  });
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [analyticsConsent, setAnalyticsConsentState] = useState<boolean | null>(
    null,
  );
  const [introComplete, setIntroComplete] = useState(false);
  const [privacyChoicesOpen, setPrivacyChoicesOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [seed, setSeed] = useState<{
    key: number;
    vals: Record<string, string>;
    units: Record<string, string>;
  } | null>(null);
  const [fb, setFb] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState<LocalProfile | null>(null);
  const [shareProfileData, setShareProfileData] = useState(false);
  const [profileStorageError, setProfileStorageError] = useState<string | null>(
    null,
  );
  const [sheet, setSheet] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [animatedTab, setAnimatedTab] = useState<Tab | null>(null);
  const [iconAnimation, setIconAnimation] = useState(0);
  const [pendingDeletion, setPendingDeletion] =
    useState<PendingDeletion | null>(null);
  const [installPromptKey, setInstallPromptKey] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const calculator = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const formulaListScroll = useRef<number | null>(null);
  const restoreFormulaListScroll = useRef<number | null>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const privacyDialog = useRef<HTMLDialogElement>(null);
  const appOpened = useRef(false);
  const profileTipShown = useRef(false);
  const profileReminderTimer = useRef<number | null>(null);
  const profileReminderStarted = useRef(false);
  const previousOnline = useRef<boolean | null>(null);
  const themeTransitionTimer = useRef<number | null>(null);
  const themeTransitionInProgress = useRef(false);

  const visibleUpdates = WHATS_NEW.filter(
    (item) => !whatsNew.dismissed.includes(item.id),
  );
  const greetingName = profile?.username.trim() ?? "";
  const unreadUpdateIds = visibleUpdates
    .filter((item) => !whatsNew.read.includes(item.id))
    .map((item) => item.id);
  const unreadUpdates = unreadUpdateIds.length;
  const categories = useMemo(() => {
    const labels =
      categoryMode === "systems"
        ? F.flatMap((formula) => formula.systems ?? [formula.s])
        : F.flatMap((formula) => formula.departments ?? []);
    return ["All", ...new Set(labels)];
  }, [categoryMode]);
  const shown = useMemo(() => {
    const terms = normalizeSearch(q).split(/\s+/).filter(Boolean);
    return F.filter(
      (f) =>
        (category === "All" ||
          (categoryMode === "systems"
            ? (f.systems ?? [f.s]).includes(category)
            : (f.departments ?? []).includes(category))) &&
        terms.every((term) =>
          normalizeSearch(
            `${f.n} ${f.al} ${f.s} ${(f.systems ?? []).join(" ")} ${(f.departments ?? []).join(" ")}`,
          ).includes(term),
        ),
    );
  }, [q, category, categoryMode]);
  const usedList = useMemo(
    () =>
      Object.entries(used)
        .flatMap(([id, u]) => {
          const f = F.find((x) => x.id === id);
          return f ? [{ f, ...u }] : [];
        })
        .sort((a, b) => b.last - a.last),
    [used],
  );

  // Saved on this device: load once, then save on every change.
  useEffect(() => {
    setHist(load<Entry[]>(KEYS.history, []));
    setUsed(load<Used>(KEYS.used, {}));
    const savedWhatsNew = load<Partial<WhatsNewState>>(KEYS.whatsNew, {});
    setWhatsNew({
      read: Array.isArray(savedWhatsNew.read)
        ? savedWhatsNew.read.filter((id) => typeof id === "string")
        : [],
      dismissed: Array.isArray(savedWhatsNew.dismissed)
        ? savedWhatsNew.dismissed.filter((id) => typeof id === "string")
        : [],
      opened: Array.isArray(savedWhatsNew.opened)
        ? savedWhatsNew.opened.filter((id) => typeof id === "string")
        : [],
    });
    setFormulaOpened(load<boolean>(KEYS.formulaOpened, false));
    try {
      setProfile(loadLocalProfile());
    } catch {
      setProfileStorageError(
        "Your saved profile could not be read from this browser.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || !introComplete || profileTipShown.current) return;
    profileTipShown.current = true;
    const tip = pickTip(!!profile);
    window.dispatchEvent(
      new CustomEvent("healthmaths:toast", {
        detail: { message: tip.text, durationMs: 7000 },
      }),
    );
  }, [ready, introComplete, profile]);
  // Automatic profile completion reminder: open immediately on launch if incomplete.
  useEffect(() => {
    if (!ready || !introComplete || profileReminderStarted.current) return;
    profileReminderStarted.current = true;
    if (!isProfileComplete(profile)) setProfileOpen(true);
  }, [ready, introComplete, profile]);
  // Schedule a repeat 2 minutes after dismissal while profile remains incomplete.
  useEffect(() => {
    if (!ready || !introComplete) return;
    if (isProfileComplete(profile)) {
      if (profileReminderTimer.current !== null) {
        window.clearTimeout(profileReminderTimer.current);
        profileReminderTimer.current = null;
      }
      return;
    }
    if (profileOpen) {
      if (profileReminderTimer.current !== null) {
        window.clearTimeout(profileReminderTimer.current);
        profileReminderTimer.current = null;
      }
      return;
    }
    if (profileReminderTimer.current !== null) return;
    profileReminderTimer.current = window.setTimeout(() => {
      profileReminderTimer.current = null;
      if (!isProfileComplete(profile)) setProfileOpen(true);
    }, 120000);
    return () => {
      if (profileReminderTimer.current !== null) {
        window.clearTimeout(profileReminderTimer.current);
        profileReminderTimer.current = null;
      }
    };
  }, [ready, introComplete, profile, profileOpen]);
  useEffect(() => {
    const finishIntro = () => setIntroComplete(true);
    if (document.documentElement.dataset.showIntro !== "true") {
      finishIntro();
      return;
    }
    window.addEventListener("healthmaths:intro-complete", finishIntro);
    return () =>
      window.removeEventListener("healthmaths:intro-complete", finishIntro);
  }, []);
  useEffect(() => {
    if (!ready || !introComplete) return;
    const savedConsent = getAnalyticsConsent();
    const consent = initializeAnalyticsConsent();
    if (savedConsent === null) setPrivacyChoicesOpen(true);
    setAnalyticsConsentState(consent);
    try {
      const profileSharing = getProfileDataConsent();
      if (consent !== true && profileSharing) {
        setProfileDataConsent(false);
        setShareProfileData(false);
      } else {
        setShareProfileData(profileSharing);
      }
    } catch {
      setShareProfileData(false);
    }
    if (consent === true && !appOpened.current) {
      track("app_opened");
      appOpened.current = true;
    }
  }, [ready, introComplete]);
  useEffect(() => {
    const savedTheme = load<Theme>(KEYS.theme, "light");
    const valid: Theme =
      savedTheme === "dark" || savedTheme === "green" ? savedTheme : "light";
    setTheme(valid);
    document.documentElement.dataset.theme = valid;
  }, []);
  useEffect(() => {
    if (ready) save(KEYS.history, hist);
  }, [hist, ready]);
  useEffect(() => {
    if (ready) save(KEYS.used, used);
  }, [used, ready]);
  useEffect(() => {
    if (ready) save(KEYS.whatsNew, whatsNew);
  }, [whatsNew, ready]);
  useEffect(() => {
    const dialog = deleteDialog.current;
    if (!dialog) return;
    if (pendingDeletion && !dialog.open) dialog.showModal();
    if (!pendingDeletion && dialog.open) dialog.close();
  }, [pendingDeletion]);
  useEffect(() => {
    const dialog = privacyDialog.current;
    if (!dialog) return;
    if (privacyChoicesOpen && !dialog.open) dialog.showModal();
    if (!privacyChoicesOpen && dialog.open) dialog.close();
  }, [privacyChoicesOpen]);

  const confirmDeletion = () => {
    if (!pendingDeletion) return;
    switch (pendingDeletion.type) {
      case "used-item":
        setUsed((items) => {
          const next = { ...items };
          delete next[pendingDeletion.id];
          return next;
        });
        break;
      case "history-item":
        setHist((entries) =>
          entries.filter((entry) => entry.id !== pendingDeletion.id),
        );
        break;
      case "clear-used":
        setUsed({});
        break;
      case "clear-history":
        setHist([]);
        break;
    }
    setPendingDeletion(null);
  };

  useEffect(() => {
    const openFromAddress = () => {
      const id = new URL(window.location.href).searchParams.get("f");
      const formula = F.find((item) => item.id === id);
      if (formula) {
        markFormulaOpened();
        track("formula_viewed", {
          formula_name: formula.n,
          category: formula.systems?.[0] ?? formula.s,
        });
        setCur(formula);
        setSelectedId(formula.id);
        setSeed(null);
        setTab("all");
        setOpen(window.matchMedia("(max-width: 860px)").matches);
      } else {
        restoreFormulaListScroll.current = formulaListScroll.current;
        formulaListScroll.current = null;
        setSeed(null);
        setTab("all");
        setOpen(false);
      }
    };
    openFromAddress();
    window.addEventListener("popstate", openFromAddress);
    return () => window.removeEventListener("popstate", openFromAddress);
  }, []);

  // Send queued feedback when connectivity returns, when the app is reopened or
  // resumed, and when the service worker reports a background sync. This is the
  // fallback path for browsers without Background Sync (e.g. iOS Safari).
  useEffect(() => {
    let failedNotified = false;
    const update = () => setOnline(navigator.onLine);
    const notifyFailed = async () => {
      if (failedNotified) return;
      const failed = await failedRecords();
      if (failed.length > 0) {
        failedNotified = true;
        window.dispatchEvent(
          new CustomEvent("healthmaths:toast", {
            detail:
              "Some feedback couldn't be sent. Open Send feedback to retry or remove it.",
          }),
        );
      }
    };
    const sync = async () => {
      update();
      if (!navigator.onLine) return;
      void flushAnalytics();
      const result = await syncFeedback();
      if (result.sent > 0)
        window.dispatchEvent(
          new CustomEvent("healthmaths:toast", {
            detail: "Your feedback has been sent successfully.",
          }),
        );
      if (result.failed > 0) void notifyFailed();
    };
    sync();
    void registerBackgroundSync();
    addEventListener("online", sync);
    addEventListener("offline", update);
    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    const sw = navigator.serviceWorker;
    const onSwMessage = (e: MessageEvent) => {
      const data = e.data as
        | { type?: unknown; sent?: unknown; feedbackTypes?: unknown }
        | null;
      if (!data || data.type !== "FEEDBACK_SYNCED" || !(Number(data.sent) > 0))
        return;
      // The service worker delivered queued feedback while the app was open but
      // idle. Record each accepted submission exactly once; the worker only
      // reports records it successfully delivered and deleted.
      const types = Array.isArray(data.feedbackTypes)
        ? data.feedbackTypes.filter(
            (value): value is string => typeof value === "string",
          )
        : [];
      for (const feedbackType of types)
        track("feedback_submitted", { feedback_type: feedbackType });
      window.dispatchEvent(
        new CustomEvent("healthmaths:toast", {
          detail: "Your feedback has been sent successfully.",
        }),
      );
    };
    sw?.addEventListener("message", onSwMessage);
    return () => {
      removeEventListener("online", sync);
      removeEventListener("offline", update);
      document.removeEventListener("visibilitychange", onVisible);
      sw?.removeEventListener("message", onSwMessage);
    };
  }, []);
  const searchTracker = useMemo(
    () =>
      new SearchTracker(
        {
          onSearch: (query: string, resultCount: number) => {
            if (resultCount > 0) {
              const metadata: AnalyticsMetadata = {
                search_query: query,
                resultCount,
              };
              if (category !== "All") metadata.category = category;
              track("formula_searched", metadata);
            }
          },
          onNoResults: (query: string) => {
            track("search_no_results", { search_query: query });
          },
        },
        5000,
      ),
    [category],
  );

  useEffect(() => {
    if (!q.trim()) {
      searchTracker.cancel();
      return;
    }
    searchTracker.track(q, shown.length);
    return () => searchTracker.cancel();
  }, [q, shown, searchTracker]);
  useEffect(() => {
    previousOnline.current = online;
  }, [online]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName ?? "";
      if (e.key === "/" && tag !== "INPUT" && tag !== "SELECT") {
        e.preventDefault();
        search.current?.focus();
      }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  useEffect(() => {
    const scrollTop = restoreFormulaListScroll.current;
    if (scrollTop === null || open || tab !== "all") return;
    restoreFormulaListScroll.current = null;
    let restoreFrame = 0;
    const frame = window.requestAnimationFrame(() => {
      restoreFrame = window.requestAnimationFrame(() => {
        const list = listRef.current;
        if (window.matchMedia(WORKSPACE_QUERY).matches && list) {
          list.scrollTop = scrollTop;
        } else if (document.scrollingElement) {
          document.scrollingElement.scrollTop = scrollTop;
        } else {
          window.scrollTo(0, scrollTop);
        }
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(restoreFrame);
    };
  }, [open, tab]);

  const onResult = useCallback((e: Omit<Entry, "id" | "at">) => {
    const at = Date.now();
    setHist((h) => addEntry(h, { ...e, id: `${at}-${e.fid}`, at }));
    setUsed((u) => ({
      ...u,
      [e.fid]: { count: (u[e.fid]?.count ?? 0) + 1, last: at },
    }));
  }, []);

  const revealCalculator = useCallback(() => {
    if (window.matchMedia("(min-width: 861px)").matches) {
      requestAnimationFrame(() => {
        const panel = calculator.current;
        if (!panel) return;
        const { top, bottom } = panel.getBoundingClientRect();
        if (top < window.innerHeight && bottom > 0) return;
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, []);
  const setFormulaAddress = useCallback((id?: string, replace = false) => {
    const address = id ? `/?f=${encodeURIComponent(id)}` : "/";
    if (`${window.location.pathname}${window.location.search}` === address)
      return;
    if (replace) window.history.replaceState(window.history.state, "", address);
    else window.history.pushState(window.history.state, "", address);
  }, []);
  const markFormulaOpened = useCallback(() => {
    setFormulaOpened(true);
    save(KEYS.formulaOpened, true);
  }, []);
  // On the desktop workspace the formula list owns its own scrolling; elsewhere
  // the page scrolls. Read from whichever element is actually scrollable so
  // scroll restoration stays correct across breakpoints.
  const readFormulaListScroll = useCallback(
    () =>
      window.matchMedia(WORKSPACE_QUERY).matches && listRef.current
        ? listRef.current.scrollTop
        : (document.scrollingElement?.scrollTop ?? window.scrollY),
    [],
  );
  const openFormula = useCallback((f: Formula) => {
    formulaListScroll.current = readFormulaListScroll();
    markFormulaOpened();
    track("formula_viewed", {
      formula_name: f.n,
      category: f.systems?.[0] ?? f.s,
    });
    setCur(f);
    setSelectedId(f.id);
    setSeed(null);
    setOpen(window.matchMedia("(max-width: 860px)").matches);
    setFormulaAddress(f.id);
    revealCalculator();
  }, [markFormulaOpened, readFormulaListScroll, revealCalculator, setFormulaAddress]);
  const openEntry = (e: Entry) => {
    const f = F.find((x) => x.id === e.fid);
    if (!f) return;
    formulaListScroll.current = readFormulaListScroll();
    markFormulaOpened();
    track("formula_viewed", {
      formula_name: f.n,
      category: f.systems?.[0] ?? f.s,
    });
    setCur(f);
    setSelectedId(f.id);
    setSeed({ key: e.at, vals: e.vals, units: e.units });
    setOpen(window.matchMedia("(max-width: 860px)").matches);
    setFormulaAddress(f.id);
    revealCalculator();
  };
  const goTab = (t: Tab) => {
    setTab(t);
    setOpen(false);
    setAnimatedTab(t === "whatsNew" ? null : t);
    setIconAnimation((key) => key + 1);
    setFormulaAddress(undefined, true);
    if (t === "whatsNew") {
      setWhatsNewOpen(true);
    } else {
      setWhatsNewOpen(false);
      if (t === "all") window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const backToFormulas = () => {
    restoreFormulaListScroll.current = formulaListScroll.current;
    formulaListScroll.current = null;
    setTab("all");
    setOpen(false);
    setWhatsNewOpen(false);
    setFormulaAddress(undefined, true);
  };
  const closeWhatsNew = () => {
    setWhatsNewOpen(false);
    setTab((current) => (current === "whatsNew" ? "all" : current));
  };
  const readAllUpdates = () => {
    setWhatsNew((current) => ({
      ...current,
      read: [
        ...new Set([
          ...current.read,
          ...WHATS_NEW.filter(
            (item) => !current.dismissed.includes(item.id),
          ).map((item) => item.id),
        ]),
      ],
    }));
  };
  const clearAllUpdates = () => {
    setWhatsNew((current) => ({
      read: current.read,
      opened: current.opened,
      dismissed: [
        ...new Set([
          ...current.dismissed,
          ...WHATS_NEW.filter(
            (item) => !current.dismissed.includes(item.id),
          ).map((item) => item.id),
        ]),
      ],
    }));
  };
  const selectTheme = (next: Theme) => {
    if (next === theme || themeTransitionInProgress.current) return;
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
<<<<<<< ours
    if (themeTransitionTimer.current !== null) {
      window.clearTimeout(themeTransitionTimer.current);
      themeTransitionTimer.current = null;
    }
    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => {
        finished?: Promise<unknown>;
      };
    };
    if (!prefersReducedMotion && transitionDocument.startViewTransition) {
      root.classList.remove("theme-transitioning");
      themeTransitionInProgress.current = true;
      const transition = transitionDocument.startViewTransition?.(applyTheme);
      const finished =
        transition && typeof (transition as any).finished?.then === "function"
          ? (transition as any).finished
          : null;
      if (finished) {
        finished.then(() => {
          themeTransitionInProgress.current = false;
          themeTransitionTimer.current = null;
        });
      } else {
        themeTransitionTimer.current = window.setTimeout(() => {
          themeTransitionInProgress.current = false;
          themeTransitionTimer.current = null;
        }, 520);
      }
      return;
    }
    if (!prefersReducedMotion) {
      root.classList.add("theme-transitioning");
=======
    const supportsReveal =
      typeof CSS !== "undefined" &&
      CSS.supports("transform", "scale(1)") &&
      CSS.supports("animation", "name");
    if (!prefersReducedMotion && supportsReveal) {
      // Clean up any in-progress reveal from a previous theme switch.
      document.querySelectorAll(".theme-reveal").forEach((el) => el.remove());
      if (themeTransitionTimer.current !== null) {
        window.clearTimeout(themeTransitionTimer.current);
        themeTransitionTimer.current = null;
      }
      const reveal = document.createElement("div");
      reveal.className = "theme-reveal";
      reveal.style.background = THEME_BG[next];
      reveal.style.transform = "scale(0)";
      document.body.appendChild(reveal);
      // Force layout before starting the animation.
      void reveal.getBoundingClientRect();
      reveal.classList.add("theme-reveal--active");
      const finish = () => {
        reveal.removeEventListener("animationend", finish);
        setTheme(next);
        root.dataset.theme = next;
        save(KEYS.theme, next);
        reveal.remove();
      };
      reveal.addEventListener("animationend", finish, { once: true });
      if (themeTransitionTimer.current !== null) {
        window.clearTimeout(themeTransitionTimer.current);
      }
>>>>>>> theirs
      themeTransitionTimer.current = window.setTimeout(() => {
        reveal.removeEventListener("animationend", finish);
        setTheme(next);
        root.dataset.theme = next;
        save(KEYS.theme, next);
        reveal.remove();
        themeTransitionTimer.current = null;
<<<<<<< ours
      }, 260);
    } else {
      root.classList.remove("theme-transitioning");
=======
      }, 1000);
      return;
>>>>>>> theirs
    }
    // Reduced motion or unsupported browser: instant theme switch, no reveal.
    setTheme(next);
    root.dataset.theme = next;
    save(KEYS.theme, next);
  };
  const chooseAnalytics = (enabled: boolean) => {
    if (enabled && !isAnalyticsConfigured()) return;
    if (!setAnalyticsConsent(enabled)) {
      window.dispatchEvent(
        new CustomEvent("healthmaths:toast", {
          detail: "Your privacy choice could not be saved in this browser.",
        }),
      );
      return;
    }
    setAnalyticsConsentState(enabled);
    if (!enabled) setShareProfileData(false);
    setPrivacyChoicesOpen(false);
    if (enabled && !appOpened.current) {
      track("app_opened");
      appOpened.current = true;
    }
  };
  const triggerInstallPrompt = () => {
    setInstallPromptKey((k) => k + 1);
  };
  const spot = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    const c = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - c.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - c.top}px`);
  }, []);
  const hue = (f?: Formula) =>
    ({ "--h": f ? HU[f.systems?.[0] ?? f.s] : 262 }) as CSSProperties;
  const navigationLabel = (key: Tab, label: string) => {
    if (key === "whatsNew")
      return (
        <span className="whats-new-label">
          What&apos;s{" "}
          <span className="new-word">
            New
            {unreadUpdates > 0 && (
              <>
                {/* <i className="update-dot" aria-hidden="true" /> */}
                <span className="update-badge" aria-hidden="true">
                  NEW
                </span>
              </>
            )}
          </span>
          {unreadUpdates > 0 && (
            <span className="visually-hidden">
              , {unreadUpdates} unread update{unreadUpdates === 1 ? "" : "s"}
            </span>
          )}
        </span>
      );
    if (key === "used") return `${label} · ${usedList.length}`;
    if (key === "history") return `${label} · ${hist.length}`;
    return label;
  };
  const deletionCopy = (() => {
    switch (pendingDeletion?.type) {
      case "clear-used":
        return {
          title: "Clear all used formulas?",
          description:
            "This removes every formula from your Used list on this device. This action cannot be undone.",
          action: "Clear Used",
        };
      case "clear-history":
        return {
          title: "Clear all calculation history?",
          description:
            "This permanently removes all saved calculations from this device. This action cannot be undone.",
          action: "Clear history",
        };
      case "used-item":
        return {
          title: "Remove this formula from Used?",
          description: `${F.find((formula) => formula.id === pendingDeletion.id)?.n ?? "This formula"} will be removed from your Used list. Your calculation history will not be affected.`,
          action: "Remove formula",
        };
      case "history-item": {
        const entry = hist.find((item) => item.id === pendingDeletion.id);
        return {
          title: "Delete this calculation?",
          description: entry
            ? `${entry.n} · ${entry.t} will be permanently removed from your history.`
            : "This calculation will be permanently removed from your history.",
          action: "Delete calculation",
        };
      }
      default:
        return {
          title: "",
          description: "",
          action: "Delete",
        };
    }
  })();
  // A plain render function (not a nested component) so buttons keep their state between renders.
  const formulaKey = (f: Formula, sub?: string, compact?: boolean) =>
    `${f.id}:${sub ?? "main"}:${compact ? "compact" : "full"}`;
  const formulaBtn = (f: Formula, sub?: string, compact?: boolean) => (
    <FormulaButton
      key={formulaKey(f, sub, compact)}
      formula={f}
      sub={sub}
      compact={compact}
      current={selectedId === f.id}
      onOpen={openFormula}
      onMouseMove={spot}
    />
  );

  return (
    <div className={`shell${open ? " open" : ""}`}>
      <header className={greetingName ? "header-with-greeting" : undefined}>
        <div className="top">
          <div className="logo">
            <ChristmasLogo width={36} height={36} alt="" />
            HealthMaths
          </div>
          <div className="topr">
            <nav className="headernav" aria-label="Primary">
              <a href={BUILDER_URL} target="_blank" rel="noopener noreferrer">
                Meet The Founder!
              </a>
              <a href={X_URL} target="_blank" rel="noopener noreferrer">
                Follow HealthMaths
              </a>
            </nav>
            <span
              className={`connection-status ${online ? "online" : "offline"}`}
              role="status"
              aria-live="polite"
              aria-label={online ? "Online" : "Offline"}
              title={online ? "Online" : "Offline"}
            />
            {/* <button
              className="menu-btn"
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              onClick={() => setDrawerOpen(true)}
            >
              <Icon name="menu" />
            </button> */}
            {/* <span className="pill">v1.0</span> */}
            <div
              className={`profile-anchor${greetingName ? " has-greeting" : ""}`}
            >
              <button
                className="profile-trigger"
                type="button"
                onClick={() => {
                  setProfileOpen(true);
                }}
                aria-label={
                  profile?.username
                    ? `Open profile for ${profile.username}`
                    : "Open profile"
                }
                aria-haspopup="dialog"
                title="Profile"
              >
                <Icon name="profile" />
                {!profile?.username && <span>Profile</span>}
              </button>
              {greetingName && (
                <span className="profile-greeting" aria-hidden="true">
                  Hi, {greetingName}
                </span>
              )}
            </div>
            <button
              className="menu-btn"
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              onClick={() => setDrawerOpen(true)}
            >
              <Icon name="menu" />
            </button>
            <div className="theme-picker" role="radiogroup" aria-label="Theme">
              {THEME_OPTIONS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={theme === value}
                  aria-label={label}
                  title={label}
                  onClick={() => selectTheme(value)}
                >
                  <span
                    className={`theme-swatch swatch-${value}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="hero">
          {/* <button
            className="about-trigger"
            onClick={() => setAboutOpen(true)}
            aria-haspopup="dialog"
          >
            Why HealthMaths?
          </button> */}
          <h1>
            Maths in Healthcare,
            <br />
            made easier.
          </h1>
          <svg
            className="ecg"
            viewBox="0 0 600 80"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="g" x1="0" x2="1">
                <stop offset="0" stopColor="var(--brand)" />
                <stop offset=".5" stopColor="var(--action)" />
                <stop offset="1" stopColor="#D5F4E6" />
              </linearGradient>
            </defs>
            <path className="b" pathLength={1000} d={ECG} />
            <path className="p" pathLength={1000} d={ECG} />
          </svg>
          {/* <p className="tag">
            Clinical formulas by body system or department, with clear
            equations, worked steps and unit conversion.
          </p> */}
          {/* <div className="stats">
            <span>
              <b>{F.length}</b> formulas
            </span>
            <span>
              <b>{systems.length - 1}</b> body systems
            </span>
            <span>
              <b>Every</b> step shown
            </span>
          </div> */}
        </div>
      </header>

      <div className="bar">
        <div className="wrap">
          <div className="search">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={search}
              type="text"
              inputMode="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setTab("all");
                setOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && q) {
                  setQ("");
                  e.currentTarget.focus();
                }
              }}
              placeholder={
                profile?.username
                  ? `Hi, ${profile.username}. What formula?...`
                  : "Hi, what formula?..."
              }
              aria-label="Search formulas"
              autoComplete="off"
            />
            {q ? (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQ("");
                  search.current?.focus();
                }}
              >
                Clear
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
        </div>
      </div>
      <div
        className={`wrap category-toolbar${tab !== "all" ? " category-toolbar-hidden" : ""}`}
        role="group"
        aria-label="Browse by body system or department"
      >
        {CATEGORY_MODES.map(([mode, label]) => (
          <button
            key={mode}
            className={`category-mode${categoryMode === mode && category !== "All" ? " category-selected" : ""}`}
            aria-pressed={categoryMode === mode && category !== "All"}
            aria-label={`${label}${categoryMode === mode && category !== "All" ? `: ${category}` : ""}`}
            onClick={() => {
              if (categoryMode !== mode) setCategory("All");
              setCategoryMode(mode);
              setTab("all");
              setSheet(true);
            }}
          >
            <Icon name={mode === "systems" ? "all" : "scale"} />
            <span className="category-label">{label}</span>
            <span className="category-choice">
              {categoryMode === mode && category !== "All"
                ? category
                : "Choose"}
            </span>
          </button>
        ))}
      </div>
      {/* {category !== "All" && (
        <div className="wrap filter-context" aria-live="polite">
          <span>
            {categoryMode === "systems" ? "Body System" : "Department"}:
          </span>
          <strong>{category}</strong>
        </div>
      )} */}
      <main>
        <div className="left">
          <InstallPrompt
            key={installPromptKey}
            show={formulaOpened}
            onManualTrigger={triggerInstallPrompt}
          />
          <div className="tabs" role="tablist" aria-label="Library">
            {TABS.map(([k, icon, l]) => (
              <button
                key={k}
                role="tab"
                className="tab"
                aria-selected={tab === k}
                onClick={() => goTab(k)}
              >
                <Icon
                  key={`${k}-${animatedTab === k ? iconAnimation : "idle"}`}
                  name={icon}
                  className={
                    animatedTab === k && k !== "whatsNew"
                      ? "nav-icon-animated"
                      : ""
                  }
                />
                {navigationLabel(k, l)}
              </button>
            ))}
          </div>

          <nav className="list" aria-label="Formulas" ref={listRef}>
            {tab === "all" &&
              (shown.length ? (
                shown.map((f) => (
                  <FormulaListEntry
                    key={formulaKey(f)}
                    formula={f}
                    index={F.indexOf(f)}
                    current={selectedId === f.id}
                    onOpen={openFormula}
                    onMouseMove={spot}
                  />
                ))
              ) : (
                <div className="empty">
                  Formula not found! <br /> <br /> Try another word or request
                  for the formula by clicking the "Send Feedback" button. We'll
                  add it promptly.
                </div>
              ))}
            {tab === "used" &&
              (usedList.length ? (
                <>
                  <div className="list-tools">
                    <span>Formulas you’ve used</span>
                    <button
                      className="btn danger-outline"
                      aria-label="Clear all used formulas"
                      onClick={() => setPendingDeletion({ type: "clear-used" })}
                    >
                      Clear all
                    </button>
                  </div>
                  {usedList.map(({ f, count, last }, index) => (
                    <AnimatedListEntry key={f.id} index={index}>
                      <div className="item-row">
                        {formulaBtn(f, `Used ${count}× · ${ago(last)}`)}
                        <button
                          className="remove-btn"
                          aria-label={`Remove ${f.n} from Used`}
                          title="Remove from Used"
                          onClick={() =>
                            setPendingDeletion({ type: "used-item", id: f.id })
                          }
                        >
                          ×
                        </button>
                      </div>
                    </AnimatedListEntry>
                  ))}
                </>
              ) : (
                <div className="empty">
                  Formulas you use will be kept here, saved on this device.
                </div>
              ))}
            {tab === "history" &&
              (hist.length ? (
                <>
                  <div className="list-tools">
                    <span>Recent calculations</span>
                    <button
                      className="btn danger-outline"
                      aria-label="Clear all history"
                      onClick={() =>
                        setPendingDeletion({ type: "clear-history" })
                      }
                    >
                      Clear all
                    </button>
                  </div>
                  {hist.map((e, index) => {
                    const f = F.find((x) => x.id === e.fid);
                    return (
                      <AnimatedListEntry key={e.id} index={index}>
                        <div className="item-row">
                          <button
                            className="item"
                            style={hue(f)}
                            onMouseMove={spot}
                            onClick={() => openEntry(e)}
                          >
                            <div>
                              <b>{e.t}</b>
                              <span>
                                {e.n} · {ago(e.at)}
                              </span>
                            </div>
                          </button>
                          <button
                            className="remove-btn"
                            aria-label={`Delete ${e.t} from history`}
                            title="Delete from History"
                            onClick={() =>
                              setPendingDeletion({
                                type: "history-item",
                                id: e.id,
                              })
                            }
                          >
                            ×
                          </button>
                        </div>
                      </AnimatedListEntry>
                    );
                  })}
                </>
              ) : (
                <div className="empty">
                  Your calculations are saved here automatically, on this device
                  only. No account needed.
                </div>
              ))}
          </nav>
        </div>
        <div className="right" ref={calculator}>
          <Calculator
            key={`${cur.id}:${seed?.key ?? 0}`}
            f={cur}
            theme={theme}
            seed={seed}
            onResult={onResult}
            onBack={backToFormulas}
          />
        </div>
      </main>

      <footer>
        <span>
          For education and decision support only. HealthMaths does not replace
          clinical judgment. Always check results against your local protocol.
        </span>
        <div className="footer-links">
          <div className="footer-privacy">
            <button
              className="linkbtn"
              type="button"
              onClick={() => setPrivacyChoicesOpen(true)}
            >
              Privacy choices
            </button>
          </div>
        </div>
        {/* <button className="linkbtn" onClick={() => setFb(true)}>
          Request a formula or send feedback
        </button> */}
      </footer>
      <button
        className="btn feedback-fab"
        onClick={() => setFb(true)}
        aria-haspopup="dialog"
        aria-controls="feedback-dialog"
      >
        Send feedback
      </button>
      <FeedbackDialog open={fb} onClose={() => setFb(false)} />
      <ProfileDialog
        open={profileOpen}
        profile={profile}
        storageError={profileStorageError}
        shareProfileData={shareProfileData}
        analyticsEnabled={analyticsConsent === true}
        onClose={() => setProfileOpen(false)}
        onComplete={() => {
          setProfileOpen(false);
          setTab("all");
          setOpen(false);
          setQ("");
        }}
        onSave={async (
          nextProfile,
          shareDetails,
        ): Promise<ProfileShareResult> => {
          const wasShared = shareProfileData;
          saveLocalProfile(nextProfile);
          setProfileDataConsent(shareDetails);
          setProfile(nextProfile);
          setShareProfileData(shareDetails);
          setProfileStorageError(null);

          if (shareDetails && !wasShared) {
            return sendProfileDetailsToPostHog(nextProfile, "shared");
          }
          if (shareDetails && wasShared) {
            return sendProfileDetailsToPostHog(nextProfile, "updated");
          }
          if (!shareDetails && wasShared) {
            return clearProfileFromPostHog();
          }
          return "not-consented";
        }}
        onClear={() => {
          const wasShared = shareProfileData;
          clearLocalProfile();
          setProfile(null);
          setShareProfileData(false);
          setProfileStorageError(null);
          if (wasShared) {
            void clearProfileFromPostHog();
          }
        }}
      />
      <dialog
        ref={privacyDialog}
        className="privacy-dialog"
        aria-labelledby="analytics-consent-title"
        aria-describedby="analytics-consent-description"
        onClose={() => setPrivacyChoicesOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget)
            setPrivacyChoicesOpen(false);
        }}
      >
        <div className="privacy-dialog-heading">
          <div className="logo">
            <ChristmasLogo width={36} height={36} alt="" />
          </div>
          <button
            className="dialog-close"
            type="button"
            aria-label="Close privacy choices"
            onClick={() => setPrivacyChoicesOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        {/* <span className="eyebrow">Your choice, your control</span> */}
        <h2 id="analytics-consent-title">Analytics are on by default</h2>
        <p id="analytics-consent-description" className="privacy-lead">
          HealthMaths uses limited usage events to understand which formulas and
          features are useful. 
        </p>
        {/* <div className="privacy-choice-card">
          <strong>What is collected</strong>
          <p>
            Event names, formula IDs/categories, search result counts, and
            general device and online/offline status.
          </p>
          <p>
            Profile details are shared only if you separately enable profile
            sharing.
          </p>
        </div>
        <div className="privacy-choice-card privacy-choice-no">
          <strong>Turn analytics off</strong>
          <p>
            This stops future events and clears unsent events on this device.
          </p>
        </div> */}
        {!isAnalyticsConfigured() && (
          <p className="privacy-config-note" role="status">
            Analytics is not connected in this app build yet, so nothing can be
            sent. It will be available soon.
            {/* It will be available after the PostHog project settings
            are configured and the app is redeployed. */}
          </p>
        )}
        {analyticsConsent !== null && (
          <p className="privacy-status" role="status">
            Your current choice:{" "}
            {analyticsConsent ? "Analytics On" : "Analytics Off"}.
          </p>
        )}
        <div className="privacy-dialog-actions">
          <button
            className="btn primary"
            type="button"
            disabled={!isAnalyticsConfigured()}
            onClick={() => chooseAnalytics(true)}
          >
            Keep analytics on
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => chooseAnalytics(false)}
          >
            Turn analytics off
          </button>
        </div>
        <p className="privacy-footnote">
          You can change this at any time using Privacy Choices.
        </p>
      </dialog>
      <NavDrawer
        open={drawerOpen}
        theme={theme}
        onClose={() => setDrawerOpen(false)}
        onSelectTheme={selectTheme}
        onPrivacy={() => setPrivacyChoicesOpen(true)}
      />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <WhatsNewDialog
        open={whatsNewOpen}
        onClose={closeWhatsNew}
        entries={visibleUpdates}
        unreadIds={unreadUpdateIds}
        openedIds={whatsNew.opened}
        unreadCount={unreadUpdates}
        onRead={(id) => {
          setWhatsNew((current) => ({
            ...current,
            read: [...new Set([...current.read, id])],
            opened: [...new Set([...current.opened, id])],
          }));
        }}
        onReadAll={readAllUpdates}
        onClearAll={clearAllUpdates}
        onExplore={(formulaId) => {
          const formula = F.find((item) => item.id === formulaId);
          if (formula) {
            closeWhatsNew();
            openFormula(formula);
          }
        }}
      />
      <dialog
        ref={deleteDialog}
        className="delete-dialog"
        aria-labelledby="delete-confirmation-title"
        aria-describedby="delete-confirmation-description"
        onClose={() => setPendingDeletion(null)}
      >
        <div className="delete-dialog-icon" aria-hidden="true">
          !
        </div>
        <h3 id="delete-confirmation-title">{deletionCopy.title}</h3>
        <p id="delete-confirmation-description">{deletionCopy.description}</p>
        <div className="actions">
          <button
            className="btn"
            type="button"
            onClick={() => setPendingDeletion(null)}
            autoFocus
          >
            Cancel
          </button>
          <button
            className="btn danger"
            type="button"
            onClick={confirmDeletion}
          >
            {deletionCopy.action}
          </button>
        </div>
      </dialog>
      <SystemSheet
        open={sheet}
        onClose={() => setSheet(false)}
        mode={categoryMode}
        categories={categories}
        category={category}
        onPickMode={(mode) => {
          if (categoryMode !== mode) setCategory("All");
          setCategoryMode(mode);
          setTab("all");
        }}
        onPickCategory={(item) => {
          if (category !== item) track("category_selected", { category: item });
          setCategory(item);
          setTab("all");
          setSheet(false);
        }}
      />

      {/* Phone navigation, in the thumb zone */}
      <nav className="bnav" aria-label="Main">
        {TABS.map(([k, icon, l]) => (
          <button key={k} aria-current={tab === k} onClick={() => goTab(k)}>
            <Icon
              key={`${k}-${animatedTab === k ? iconAnimation : "idle"}`}
              name={icon}
              className={
                animatedTab === k && k !== "whatsNew" ? "nav-icon-animated" : ""
              }
            />
            <span>{navigationLabel(k, l)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
