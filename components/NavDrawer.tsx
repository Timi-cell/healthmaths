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
};

export default function NavDrawer({
  open,
  theme,
  onClose,
  onSelectTheme,
  onPrivacy,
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
      </div>
    </dialog>
  );
}
