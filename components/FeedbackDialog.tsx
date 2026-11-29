"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  failedRecords,
  removeRecord,
  retryRecord,
  submitFeedback,
  syncFeedback,
} from "@/lib/outbox";
import type { FeedbackRecord } from "@/lib/feedback-db";
import { track } from "@/lib/analytics";
import { isValidEmail } from "@/lib/email";

// Posts to our own /api/feedback route, which emails you through Resend.
// If the phone is offline (or the server is temporarily unavailable) the message
// is saved on the device and sent later (see lib/outbox.ts + sw/sw.template.js).
const TYPES = ["Request a formula", "Report a mistake", "General feedback"];

type Status =
  | "idle"
  | "sending"
  | "sent"
  | "queued"
  | "syncing"
  | "failed"
  | "storage-error";

export default function FeedbackDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState(TYPES[0]);
  const [msg, setMsg] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [trap, setTrap] = useState(""); // honeypot: real users never fill this
  const [status, setStatus] = useState<Status>("idle");
  const [queueReason, setQueueReason] = useState<"offline" | "temporary">(
    "offline",
  );
  const [failed, setFailed] = useState<FeedbackRecord[]>([]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // Surface any records that permanently failed in the background.
      void failedRecords().then(setFailed);
    }
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (open) void failedRecords().then(setFailed);
  }, [open, status]);

  const placeholderMsg = (t: string) => {
    if (t === "Request a formula") return "Which formula, and where is it used?";
    if (t === "Report a mistake")
      return "What is the mistake, and where did you see it?";
    return "Your feedback is valuable. Please share your thoughts.";
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (trap) return; // bot
    const normalizedEmail = email.trim();
    if (normalizedEmail && !isValidEmail(normalizedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    setEmailError(null);
    setStatus("sending");
    const outcome = await submitFeedback({
      type,
      message: msg,
      email: normalizedEmail,
    });
    if (outcome.kind === "sent") {
      setStatus("sent");
      setMsg("");
    } else if (outcome.kind === "queued") {
      setQueueReason(outcome.reason);
      setStatus("queued");
      setMsg("");
    } else if (outcome.kind === "failed") {
      setStatus("failed");
    } else {
      setStatus("storage-error");
    }
  }

  async function retry(id: string) {
    setStatus("syncing");
    await retryRecord(id);
    await syncFeedback();
    setFailed(await failedRecords());
    setStatus("idle");
  }

  async function remove(id: string) {
    await removeRecord(id);
    setFailed(await failedRecords());
    setStatus("idle");
  }

  const close = () => {
    setStatus("idle");
    onClose();
  };

  return (
    <dialog
      id="feedback-dialog"
      ref={ref}
      onClose={() => {
        setStatus("idle");
        onClose();
      }}
    >
      {status === "sent" ? (
        <>
          <h3>Thank you!</h3>
          <p className="desc">
            Thanks! Your feedback has been sent. Every feedback/request from you
            helps to decide what gets built next.
          </p>
          <button className="btn" onClick={close}>
            Close
          </button>
        </>
      ) : status === "queued" ? (
        <>
          <h3>Saved on your device</h3>
          <p className="desc">
            {queueReason === "offline"
              ? "You're offline. Your feedback has been saved and will be sent when you're back online."
              : "We couldn't send your feedback right now. It's safely saved and will be retried."}
          </p>
          <button className="btn" onClick={close}>
            Close
          </button>
        </>
      ) : status === "syncing" ? (
        <>
          <h3>Sending…</h3>
          <p className="desc">Trying to send your saved feedback.</p>
          <button className="btn" onClick={close}>
            Close
          </button>
        </>
      ) : status === "failed" ? (
        <>
          <h3>Could not send</h3>
          <p className="desc">
            We couldn&apos;t send your feedback and it was not saved. Please try
            again.
          </p>
          <div className="actions">
            <button className="btn" onClick={() => setStatus("idle")}>
              Try again
            </button>
            <button className="btn" type="button" onClick={close}>
              Cancel
            </button>
          </div>
        </>
      ) : status === "storage-error" ? (
        <>
          <h3>Could not save feedback</h3>
          <p className="desc">
            Your device could not safely save this feedback, so it was not
            queued. Please check available storage and try again.
          </p>
          <div className="actions">
            <button className="btn" onClick={() => setStatus("idle")}>
              Try again
            </button>
            <button className="btn" type="button" onClick={close}>
              Cancel
            </button>
          </div>
        </>
      ) : failed.length > 0 ? (
        <>
          <h3>Some feedback needs attention</h3>
          <p className="desc">
            These messages could not be sent. Retry, or remove them.
          </p>
          <ul className="feedback-failed-list">
            {failed.map((r) => (
              <li key={r.id}>
                <span className="feedback-failed-text">
                  {r.message.length > 80 ? `${r.message.slice(0, 80)}…` : r.message}
                </span>
                <span className="feedback-failed-actions">
                  <button className="btn" onClick={() => retry(r.id)}>
                    Retry
                  </button>
                  <button className="btn" onClick={() => remove(r.id)}>
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <button className="btn" onClick={() => setStatus("idle")}>
            Write new feedback
          </button>
        </>
      ) : (
        <form onSubmit={submit}>
          <h3>Help shape HealthMaths</h3>
          <p className="desc">
            Can&apos;t find a formula? Spotted a mistake? Something else? <br />
            Tell us about it. It takes less than a minute.
          </p>
          <div className="row">
            <select
              className="sel"
              aria-label="Type of message"
              value={type}
              onChange={(e) => setType(e.target.value)}
              style={{ padding: 14 }}
            >
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="row">
            <textarea
              required
              aria-label="Your message"
              placeholder={placeholderMsg(type)}
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
            />
          </div>
          <div className="row">
            <input
              type="text"
              inputMode="email"
              aria-label="Email (optional)"
              autoComplete="email"
              maxLength={254}
              placeholder="Email (optional, if you want a reply)"
              value={email}
              onChange={(e) => {
                const value = e.target.value;
                e.currentTarget.setCustomValidity(
                  value.trim() && !isValidEmail(value.trim())
                    ? "Enter a valid email address."
                    : "",
                );
                setEmail(value);
                setEmailError(null);
              }}
            />
          </div>
          {emailError && (
            <p className="err" role="alert">
              {emailError}
            </p>
          )}
          <input
            className="hp"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
          <div className="actions">
            <button
              className="btn"
              type="submit"
              disabled={status === "sending"}
              aria-busy={status === "sending"}
            >
              {status === "sending" ? (
                <>
                  <span className="button-spinner" aria-hidden="true" />
                  Sending…
                </>
              ) : (
                "Send"
              )}
            </button>
            <button className="btn" type="button" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}