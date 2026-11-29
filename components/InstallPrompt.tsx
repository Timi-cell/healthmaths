"use client";
import { useEffect, useState, useCallback } from "react";
import { track } from "@/lib/analytics";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Snooze = { until: number };
const KEY = "healthmaths:install-dismissed";
const PERMANENTLY_DISMISSED = "installed";
const SNOOZE_DELAY = 24 * 60 * 60 * 1000;
const INITIAL_SNOOZE_DELAY = 7 * 24 * 60 * 60 * 1000;

function readSnooze(): Snooze | null {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved || saved === PERMANENTLY_DISMISSED) return null;
    if (saved === "1") {
      const migrated = { until: Date.now() + INITIAL_SNOOZE_DELAY };
      saveSnooze(migrated);
      return migrated;
    }
    const value = JSON.parse(saved) as { until?: unknown; activeMs?: unknown };
    if (typeof value.until === "number") return { until: value.until };
    if (typeof value.activeMs === "number") {
      const migrated = { until: Date.now() + INITIAL_SNOOZE_DELAY };
      saveSnooze(migrated);
      return migrated;
    }
  } catch {
    return null;
  }
  return null;
}

function saveSnooze(snooze: Snooze) {
  try {
    localStorage.setItem(KEY, JSON.stringify(snooze));
  } catch {
    // The reminder still works for this session if storage is unavailable.
  }
}

function markPermanentlyDismissed() {
  try {
    localStorage.setItem(KEY, PERMANENTLY_DISMISSED);
  } catch {
    // The prompt still stays dismissed for this session.
  }
}

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mql = window.matchMedia("(display-mode: standalone)");
  if (mql.matches) return true;
  const fullscreenMql = window.matchMedia("(display-mode: fullscreen)");
  if (fullscreenMql.matches) return true;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  return false;
}

interface InstallPromptProps {
  show: boolean;
  onManualTrigger?: () => void;
}

export default function InstallPrompt({ show, onManualTrigger }: InstallPromptProps) {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [permanentlyDismissed, setPermanentlyDismissed] = useState(false);
  const [snooze, setSnooze] = useState<Snooze | null>(null);
  const [promptReported, setPromptReported] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);
  const [promptVisible, setPromptVisible] = useState(false);

  useEffect(() => {
    const standalone = isStandalone();
    setInstalled(standalone);
    try {
      setPermanentlyDismissed(localStorage.getItem(KEY) === PERMANENTLY_DISMISSED);
    } catch {
      setPermanentlyDismissed(false);
    }
    setIos(isIOS());
    setPrefersReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      track("pwa_installed");
      setInstalled(true);
      setPermanentlyDismissed(true);
      setInstallSuccess(true);
      setPromptVisible(false);
      markPermanentlyDismissed();
      window.dispatchEvent(
        new CustomEvent("healthmaths:toast", {
          detail: { message: "HealthMaths installed! Enjoy OFFLINE access.", durationMs: 4000 },
        }),
      );
    };
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => {
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    setSnooze(readSnooze());
  }, []);

  useEffect(() => {
    if (!snooze) return;
    const clearExpiredSnooze = () => {
      if (Date.now() < snooze.until) return;
      try {
        localStorage.removeItem(KEY);
      } catch {
        // The prompt can still be shown for this session.
      }
      setSnooze(null);
    };
    const timer = window.setTimeout(
      clearExpiredSnooze,
      Math.max(0, snooze.until - Date.now()),
    );
    document.addEventListener("visibilitychange", clearExpiredSnooze);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", clearExpiredSnooze);
    };
  }, [snooze]);

  const shouldShow =
    show &&
    !installed &&
    !permanentlyDismissed &&
    !(snooze && Date.now() < snooze.until) &&
    Boolean(evt || ios);

  useEffect(() => {
    if (shouldShow && !promptReported) {
      track("pwa_install_prompt_shown");
      setPromptReported(true);
    }
    if (!shouldShow) setPromptReported(false);
    if (shouldShow) {
      setPromptVisible(true);
    }
  }, [shouldShow, promptReported]);

  const dismiss = useCallback(() => {
    const next = { until: Date.now() + SNOOZE_DELAY };
    saveSnooze(next);
    setSnooze(next);
    setPromptVisible(false);
  }, []);

  const acknowledge = useCallback(() => {
    setPermanentlyDismissed(true);
    markPermanentlyDismissed();
    setPromptVisible(false);
  }, []);

  const handleInstall = useCallback(async () => {
    if (!evt) return;
    try {
      await evt.prompt();
      const choice = await evt.userChoice;
      if (choice.outcome === "accepted") {
        track("pwa_install_accepted");
      } else {
        track("pwa_install_dismissed");
      }
    } catch {
      track("pwa_install_error");
    } finally {
      setEvt(null);
    }
  }, [evt]);

  if (!promptVisible) return null;

  const isIosDevice = ios && !evt;

  return (
    <div
      className={`install${prefersReducedMotion ? " install--reduced-motion" : ""}`}
      role="dialog"
      aria-labelledby="install-title"
      aria-describedby="install-description"
      aria-modal="false"
    >
      <div className="install__content">
        <b id="install-title">Install HealthMaths</b>
        <p id="install-description">
          {evt
            ? "It opens like an app, works offline, and stores recent calculations on this device."
            : "Tap the Share button in Safari, then “Add to Home Screen”. Your recent calculations stay on this device."}
        </p>
        {isIosDevice && (
          <div className="install__ios-guide" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="28"
              height="28"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span>Share → Add to Home Screen</span>
          </div>
        )}
        <div className="install__actions">
          {evt && (
            <button
              className="btn btn--primary"
              onClick={handleInstall}
              disabled={installSuccess}
            >
              {installSuccess ? "Installed" : "Install"}
            </button>
          )}
          <button className="btn ml-2" onClick={dismiss}>
            Not now
          </button>
          <button className="btn btn--quiet ml-2" onClick={acknowledge}>
            Don't ask again
          </button>
        </div>
      </div>
    </div>
  );
}