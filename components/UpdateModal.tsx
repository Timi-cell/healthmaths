"use client";
import { useEffect, useRef } from "react";

export default function UpdateModal({
  open,
  onUpdate,
  onIgnore,
}: {
  open: boolean;
  onUpdate: () => void;
  onIgnore: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      primaryRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onIgnore();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onIgnore]);

  return (
    <dialog
      ref={dialogRef}
      className="update-modal"
      aria-labelledby="update-modal-title"
      aria-describedby="update-modal-desc"
      onClose={onIgnore}
      onClick={(e) => {
        if (e.target === e.currentTarget) onIgnore();
      }}
    >
      <div className="update-modal-card">
        <div className="update-modal-icon" aria-hidden="true">
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-3-6.7" />
            <path d="M21 3v6h-6" />
          </svg>
        </div>
        <h2 id="update-modal-title">A new update for you</h2>
        <p id="update-modal-desc">
          We&apos;ve made improvements to HealthMaths. Update now to enjoy the
          latest experience.
        </p>
        <div className="update-modal-actions">
          <button
            ref={primaryRef}
            type="button"
            className="btn primary update-modal-primary"
            onClick={onUpdate}
          >
            Update app
          </button>
          <button
            type="button"
            className="btn update-modal-secondary"
            onClick={onIgnore}
          >
            Ignore update
          </button>
        </div>
      </div>
    </dialog>
  );
}
