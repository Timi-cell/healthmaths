"use client";
import { useEffect, useRef, useState } from "react";
import type { Theme } from "@/lib/store";
import Icon from "./Icon";

const THEMES: [Theme, string][] = [
  ["light", "HealthMaths Light"],
  ["dark", "HealthMaths Dark"],
  ["green", "HealthMaths Green"],
];

const X_URL = process.env.NEXT_PUBLIC_X_URL || "https://x.com/usehealthmaths";
const BUILDER_URL = "https://x.com/thecrackdev";

type Props = {
  open: boolean;
  theme: Theme;
  onClose: () => void;
  onSelectTheme: (theme: Theme) => void;
  onPrivacy: () => void;
  christmasEnabled: boolean;
  onToggleChristmas: () => void;
};

export default function NavDrawer({
  open,
  theme,
  onClose,
  onSelectTheme,
  onPrivacy,
  christmasEnabled,
  onToggleChristmas,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      setClosing(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      setClosing(true);
      const timer = window.setTimeout(() => {
        dialog.close();
        setClosing(false);
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`navdrawer${closing ? " is-closing" : ""}`}
      aria-labelledby="navdrawer-title"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="navdrawer-panel">
        <div className="navdrawer-head">
          <span id="navdrawer-title" className="navdrawer-title">
            HealthMaths
          </span>
          <button
            className="dialog-close"
            type="button"
            aria-label="Close menu"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="navdrawer-section">
          <h2 className="navdrawer-label">What theme would you like?</h2>
          <div
            className="navdrawer-themes"
            role="radiogroup"
            aria-label="Change theme"
          >
            {THEMES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={theme === value}
                className={`navdrawer-theme${theme === value ? " is-active" : ""}`}
                onClick={() => onSelectTheme(value)}
              >
                <span
                  className={`theme-swatch swatch-${value}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
                {theme === value && (
                  <Icon name="check" className="theme-check" />
                )}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={christmasEnabled}
          aria-label="Christmas Decorations"
          onClick={onToggleChristmas}
          className="navdrawer-toggle"
        >
          <span className="navdrawer-toggle-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            >
              <path d="M12 2v20M4.2 7l15.6 10M19.8 7 4.2 17M8.6 3.4 7.4 6.4M15.4 3.4l1.2 3M8.6 19.6l-1.2-3M15.4 19.6l1.2-3" />
            </svg>
          </span>
          <span className="navdrawer-toggle-copy">
            <span className="navdrawer-toggle-title">
              Christmas Decorations
            </span>
            <span className="navdrawer-toggle-hint">
              {christmasEnabled
                ? "Snow is on"
                : "Snow is off"}
            </span>
          </span>
          <span className="navdrawer-switch" aria-hidden="true">
            <span className="navdrawer-knob" />
          </span>
        </button>

        <nav className="navdrawer-links" aria-label="Elsewhere">
          <h2 className="navdrawer-label">More from us</h2>

          <a
            className="navdrawer-link"
            href={X_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
          >
            {/* <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <path d="M18.9 1.15h3.68l-8.04 9.2L24 22.85h-7.41l-5.8-7.57-6.64 7.57H.47l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.66h2.04L6.49 3.08H4.3z" />
            </svg> */}
            Join the HealthMaths community
          </a>
          <a
            className="navdrawer-link"
            href={BUILDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
          >
            {/* <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <path d="M18.9 1.15h3.68l-8.04 9.2L24 22.85h-7.41l-5.8-7.57-6.64 7.57H.47l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.66h2.04L6.49 3.08H4.3z" />
            </svg> */}
            Who built HealthMaths?
          </a>
          <button
            className="navdrawer-link"
            type="button"
            onClick={() => {
              onClose();
              onPrivacy();
            }}
          >
            {/* <Icon name="shield" /> */}
            Privacy choices
          </button>
        </nav>

        <section
          className="navdrawer-coming"
          aria-labelledby="navdrawer-coming-title"
        >
          <h2 id="navdrawer-coming-title" className="navdrawer-label">
            Coming Soon!
          </h2>
          <div className="navdrawer-coming-item">
            <span className="navdrawer-coming-text">
              HealthMaths MOBILE APP
            </span>
            <span className="navdrawer-store">
              <svg viewBox="0 0 640 640" width="35" height="35" fill="currentColor" aria-hidden="true">
                <path d="M319.9 184.9L329 169.2C334.6 159.4 347.1 156.1 356.9 161.7C366.7 167.3 370 179.8 364.4 189.6L276.9 341.1L340.2 341.1C360.7 341.1 372.2 365.2 363.3 381.9L177.8 381.9C166.5 381.9 157.4 372.8 157.4 361.5C157.4 350.2 166.5 341.1 177.8 341.1L229.8 341.1L296.4 225.7L275.6 189.6C270 179.8 273.3 167.4 283.1 161.7C292.9 156.1 305.3 159.4 311 169.2L319.9 184.9zM241.2 402.9L221.6 436.9C216 446.7 203.5 450 193.7 444.4C183.9 438.8 180.6 426.3 186.2 416.5L200.8 391.3C217.2 386.2 230.6 390.1 241.2 402.9zM410.1 341.2L463.2 341.2C474.5 341.2 483.6 350.3 483.6 361.6C483.6 372.9 474.5 382 463.2 382L433.7 382L453.6 416.5C459.2 426.3 455.9 438.7 446.1 444.4C436.3 450 423.9 446.7 418.2 436.9C384.7 378.8 359.5 335.3 342.8 306.3C325.7 276.8 337.9 247.2 350 237.2C363.4 260.2 383.4 294.9 410.1 341.2zM320 72C183 72 72 183 72 320C72 457 183 568 320 568C457 568 568 457 568 320C568 183 457 72 320 72zM104 320C104 200.7 200.7 104 320 104C439.3 104 536 200.7 536 320C536 439.3 439.3 536 320 536C200.7 536 104 439.3 104 320z" />
              </svg>
              <span className="visually-hidden">App Store</span>
              <svg viewBox="0 0 24 24" width="35" height="35" aria-hidden="true">
                <path d="M3.609 1.814L13.792 12 3.609 22.186a.996.996 0 01-.609-.92V2.734a.996.996 0 01.609-.92z" fill="#4285F4" />
                <path d="M17.5 11.09L14.606 9.25l-2.302 2.302 2.302 2.302L17.5 12.91c.779-.488.779-1.332 0-1.82z" fill="#FBBC04" />
                <path d="M14.606 9.25L5.48 3.127l9.019 9.58-2.302-2.302 2.409-1.155z" fill="#EA4335" />
                <path d="M14.606 14.75L5.48 20.873l9.019-9.58 2.302 2.302-2.195 1.155z" fill="#34A853" />
              </svg>
              <span className="visually-hidden">Google Play</span>
            </span>
          </div>
        </section>
      </div>
    </dialog>
  );
}
