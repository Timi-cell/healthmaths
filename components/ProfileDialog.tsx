"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NIGERIAN_HEALTH_INSTITUTIONS, type LocalProfile } from "@/lib/profile";
import { isValidEmail } from "@/lib/email";
import Icon from "./Icon";

type Props = {
  open: boolean;
  profile: LocalProfile | null;
  storageError: string | null;
  shareProfileData: boolean;
  analyticsEnabled: boolean;
  onClose: () => void;
  onComplete: () => void;
  onInstallTrigger: () => void;
  onSave: (
    profile: LocalProfile,
    shareDetails: boolean,
  ) => Promise<ProfileShareResult>;
  onClear: () => void;
};

export type ProfileShareResult =
  | "sent"
  | "offline"
  | "not-consented"
  | "not-configured"
  | "failed";

const emptyProfile: LocalProfile = {
  username: "",
  email: "",
  institution: "",
  professionCourse: "",
  studentLevel: "",
};

export default function ProfileDialog({
  open,
  profile,
  storageError,
  shareProfileData,
  analyticsEnabled,
  onClose,
  onComplete,
  onSave,
  onClear,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<LocalProfile>(emptyProfile);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [otherInstitution, setOtherInstitution] = useState("");
  const [shareDetails, setShareDetails] = useState(false);
  const wasOpen = useRef(false);

  const hasDraftInstitution =
    !!draft.institution &&
    NIGERIAN_HEALTH_INSTITUTIONS.includes(draft.institution);
  const institutionChoice = hasDraftInstitution
    ? draft.institution
    : draft.institution
      ? "Other"
      : "";

  const showSaved = !!profile && !editing;

  const institutionValue =
    draft.institution === "Other"
      ? otherInstitution.trim()
      : draft.institution;
  const requiredFieldsValid =
    draft.username.trim() !== "" &&
    draft.email.trim() !== "" &&
    isValidEmail(draft.email.trim()) &&
    draft.institution !== "" &&
    (draft.institution !== "Other" || otherInstitution.trim() !== "") &&
    draft.professionCourse.trim() !== "" &&
    draft.studentLevel.trim() !== "";
  const consentSatisfied = shareDetails || !analyticsEnabled;
  const canSave = !showSaved && requiredFieldsValid && consentSatisfied;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (open && !wasOpen.current) {
      const savedInstitution = profile?.institution ?? "";
      const isListedInstitution =
        NIGERIAN_HEALTH_INSTITUTIONS.includes(savedInstitution);
      setDraft(
        profile
          ? {
              ...profile,
              institution:
                savedInstitution && !isListedInstitution
                  ? "Other"
                  : savedInstitution,
            }
          : emptyProfile,
      );
      setOtherInstitution(
        savedInstitution && !isListedInstitution ? savedInstitution : "",
      );
      setEditing(false);
      setError(storageError);
      setStatus(null);
      setShareDetails(shareProfileData);
    }
    wasOpen.current = open;
  }, [open, profile, shareProfileData, storageError]);

  const update = (key: keyof LocalProfile, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(null);
    setStatus(null);
  };

  const startEditing = () => {
    setEditing(true);
    setShareDetails(false);
    setError(null);
    setStatus(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (showSaved || !requiredFieldsValid || !consentSatisfied) return;
    const next = {
      username: draft.username.trim(),
      email: draft.email.trim(),
      institution: institutionValue,
      professionCourse: draft.professionCourse.trim(),
      studentLevel: draft.studentLevel.trim(),
    };

    if (next.email && !isValidEmail(next.email)) {
      setError("Please enter a valid email address.");
      setStatus(null);
      return;
    }

    try {
      const shareResult = await onSave(next, shareDetails);
      setDraft(next);
      setEditing(false);
      setError(null);
      if (shareDetails && shareResult !== "sent") {
        setStatus({
          offline:
            "Profile is saved on this device, but the selected details were not sent while offline. They were not queued; try saving again when online.",
          "not-consented":
            "Profile is saved on this device, but analytics is off, so the selected details were not sent.",
          "not-configured":
            "Profile is saved on this device, but PostHog is not configured in this build, so the selected details were not sent.",
          failed:
            "Profile is saved on this device, but PostHog could not receive the selected details. Try saving again.",
          sent: "",
        }[shareResult]);
        return;
      }
      onComplete();
      window.dispatchEvent(
        new CustomEvent("healthmaths:toast", {
          detail: {
            message: "Profile saved, enjoy HealthMaths!",
            durationMs: 3000,
          },
        }),
      );
    } catch {
      setError(
        "We couldn't save your profile in this browser. Check storage settings and try again.",
      );
      setStatus(null);
    }
  };

  const clear = () => {
    try {
      onClear();
      setDraft(emptyProfile);
      setOtherInstitution("");
      setShareDetails(false);
      setEditing(false);
      setError(null);
      setStatus(null);
      onComplete();
      window.dispatchEvent(
        new CustomEvent("healthmaths:toast", {
          detail: {
            message: "Your profile has been cleared",
            durationMs: 3000,
          },
        }),
      );
    } catch {
      setError(
        "We couldn't clear your profile in this browser. Check storage settings and try again.",
      );
      setStatus(null);
    }
  };

  return (
    <dialog
      ref={ref}
      className="profile-dialog"
      aria-labelledby="profile-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="profile-heading">
        <div className="privacy-mark" aria-hidden="true">
          <Icon name="profile" />
        </div>
        <button
          className="dialog-close"
          type="button"
          aria-label="Close profile"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {/* <span className="eyebrow">On this device only</span> */}
      <div className="profile-title-row">
        <h2 id="profile-title">Your profile</h2>
        {showSaved && (
          <button
            className="btn edit-profile-btn"
            type="button"
            onClick={startEditing}
          >
            Edit profile
          </button>
        )}
      </div>
      {/* <p className="profile-intro">
        Save a local profile for your reference. Your username labels the
        Profile button; these details do not change calculator behavior. There
        is no account, and this profile is not sent to HealthMaths or included
        in analytics.
      </p>
      <p className="profile-privacy">
        Your details are stored in this browser&apos;s local storage, which is
        not encrypted. Anyone with access to this browser or device may be able
        to see them. Email is optional.
      </p> */}
      {/* <p className="profile-privacy">
        Profile details stay in this browser unless you separately choose to
        share them below. Browser storage is not encrypted. Email is never sent
        to PostHog.
      </p> */}
      <form className="profile-form" onSubmit={submit}>
        <div className="row">
          <label htmlFor="profile-username">Username</label>
          <input
            id="profile-username"
            autoComplete="nickname"
            maxLength={60}
            required
            disabled={showSaved}
            placeholder="Enter your username here..."
            value={draft.username}
            onChange={(event) => update("username", event.target.value)}
          />
        </div>
        <div className="row">
          <label htmlFor="profile-email">Email</label>
          <input
            id="profile-email"
            type="text"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            disabled={showSaved}
            placeholder="Enter your email here..."
            value={draft.email}
            onChange={(event) => {
              const value = event.target.value;
              event.currentTarget.setCustomValidity(
                value.trim() && !isValidEmail(value.trim())
                  ? "Enter a valid email address."
                  : "",
              );
              update("email", value);
            }}
          />
        </div>
        <div className="row">
          <label htmlFor="profile-institution">Institution</label>
          <select
            id="profile-institution"
            value={institutionChoice}
            required
            disabled={showSaved}
            onChange={(event) => {
              update("institution", event.target.value);
              if (event.target.value !== "Other") setOtherInstitution("");
            }}
          >
            <option value="">Select an institution</option>
            {NIGERIAN_HEALTH_INSTITUTIONS.map((institution) => (
              <option key={institution} value={institution}>
                {institution}
              </option>
            ))}
            <option value="Other">Other</option>
          </select>
        </div>
        {institutionChoice === "Other" && (
          <div className="row">
            <label htmlFor="profile-other-institution">Other institution</label>
            <input
              id="profile-other-institution"
              maxLength={120}
              disabled={showSaved}
              placeholder="Enter other institution here..."
              required
              value={otherInstitution}
              onChange={(event) => {
                setOtherInstitution(event.target.value);
                setError(null);
                setStatus(null);
              }}
            />
          </div>
        )}
        <div className="row">
          <label htmlFor="profile-profession">Profession/Course of study</label>
          <input
            id="profile-profession"
            maxLength={120}
            disabled={showSaved}
            placeholder="Enter your profession/course of study..."
            required
            value={draft.professionCourse}
            onChange={(event) => update("professionCourse", event.target.value)}
          />
        </div>
        <div className="row">
          <label htmlFor="profile-level">School level, if you're a student</label>
          <input
            id="profile-level"
            maxLength={80}
            disabled={showSaved}
            required
            placeholder="Enter your school level here..."
            value={draft.studentLevel}
            onChange={(event) => update("studentLevel", event.target.value)}
          />
        </div>
        <div className="profile-share">
          <label>
            <input
              type="checkbox"
              checked={shareDetails}
              required
              disabled={!analyticsEnabled || showSaved}
              onChange={(event) => {
                setShareDetails(event.target.checked);
                setError(null);
                setStatus(null);
              }}
            />
            <span>Share my profile with HealthMaths</span>
          </label>
          <p>
            If selected, each save sends your information (except your email) to
            HealthMaths.
          </p>
          {!analyticsEnabled && (
            <p className="profile-share-note">
              Turn on usage analytics in Privacy choices before sharing profile
              details.
            </p>
          )}
        </div>
        {error && (
          <p className="profile-message error" role="alert">
            {error}
          </p>
        )}
        {status && (
          <p className="profile-message" role="status">
            {status}
          </p>
        )}
        <div className="profile-actions">
          <button
            className="btn primary"
            type="submit"
            disabled={!canSave}
          >
            Save profile
          </button>
          <button
            className="btn danger-outline"
            type="button"
            disabled={!profile}
            onClick={clear}
          >
            Clear profile
          </button>
        </div>
      </form>
    </dialog>
  );
}