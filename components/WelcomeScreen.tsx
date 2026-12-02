"use client";
import { useLayoutEffect, useRef } from "react";
import ChristmasLogo from "./ChristmasLogo";

const TAGLINE = "Maths in healthcare, made easier";

// Delicate frost crystals scattered along the track. Each sits at a fixed
// position and is revealed once the green fill reaches it, so the frost looks
// like it is accumulating behind the advancing progress indicator.
const CRYSTALS = [
  { left: 7, size: 3 },
  { left: 19, size: 2 },
  { left: 33, size: 4 },
  { left: 47, size: 2 },
  { left: 58, size: 3 },
  { left: 71, size: 2 },
  { left: 83, size: 4 },
  { left: 93, size: 2 },
];

export default function WelcomeScreen() {
  const trackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let unmounted = false;
    let fontsReady = false;

    const setProgress = (value: number) => {
      trackRef.current?.style.setProperty("--p", String(value));
    };

    const clearTimers = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    const finishIntro = (updated: boolean) => {
      if (unmounted) return;
      clearTimers();
      // Fade the overlay out to reveal the already-mounted app underneath.
      root.dataset.introLeaving = "true";
      const fadeMs = reduceMotion ? 0 : 400;
      timeoutRef.current = window.setTimeout(() => {
        timeoutRef.current = null;
        delete root.dataset.showIntro;
        delete root.dataset.introStart;
        delete root.dataset.updating;
        delete root.dataset.introLeaving;
        window.dispatchEvent(new Event("healthmaths:intro-complete"));
        if (updated) {
          root.dataset.updateComplete = "true";
          window.dispatchEvent(new Event("healthmaths:update-complete"));
        }
      }, fadeMs);
    };

    // A genuine readiness milestone: the display + UI web fonts have loaded.
    // The bar runs on its own staged timeline but only completes once this is
    // true (or a safety timeout elapses, so it can never get stuck).
    if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          fontsReady = true;
        })
        .catch(() => {
          fontsReady = true;
        });
    } else {
      fontsReady = true;
    }

    const start = (updating: boolean) => {
      if (unmounted) return;
      clearTimers();
      delete root.dataset.introLeaving;
      setProgress(0);
      const startedAt = performance.now();
      const RAMP = reduceMotion ? 0 : 1300;
      const MIN = reduceMotion ? 1200 : 0;
      const MAX = reduceMotion ? 1600 : 2400;

      const tick = (now: number) => {
        if (unmounted) return;
        const elapsed = now - startedAt;
        const progress = reduceMotion
          ? 1
          : 1 - Math.pow(1 - Math.min(1, elapsed / RAMP), 3);
        setProgress(progress);
        const done = reduceMotion
          ? elapsed >= MIN
          : progress >= 1 && (fontsReady || elapsed >= MAX);
        if (done) {
          setProgress(1);
          finishIntro(updating);
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    };

    const updatingAfterReload = root.dataset.updating === "true";
    if (root.dataset.showIntro === "true") start(updatingAfterReload);

    // A live service-worker update can request the intro at any time.
    const onUpdating = () => {
      root.dataset.showIntro = "true";
      root.dataset.updating = "true";
      root.dataset.introStart = String(Date.now());
      start(true);
    };
    window.addEventListener("healthmaths:updating", onUpdating);

    return () => {
      unmounted = true;
      window.removeEventListener("healthmaths:updating", onUpdating);
      clearTimers();
    };
  }, []);

  return (
    <div className="welcome" role="status" aria-live="polite">
      <div className="welcome-logo">
        <ChristmasLogo width={96} height={96} alt="HealthMaths" />
      </div>
      <p className="welcome-tagline">{TAGLINE}</p>
      <p className="welcome-updating">Updating your app…</p>
      <div className="welcome-track" ref={trackRef} aria-hidden="true">
        <span className="welcome-fill" />
        <span className="welcome-frost">
          {CRYSTALS.map((crystal) => (
            <i
              key={crystal.left}
              className="welcome-crystal"
              style={{
                left: `${crystal.left}%`,
                width: crystal.size,
                height: crystal.size,
              }}
            />
          ))}
        </span>
      </div>
      <span className="sr-only">Loading HealthMaths</span>
    </div>
  );
}