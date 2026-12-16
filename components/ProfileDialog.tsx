"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  NIGERIAN_HEALTH_INSTITUTIONS,
<<<<<<< ours
  schoolLevels,
  type LocalProfile,
  type ProfileType,
} from "@/lib/profile";
import { findCountryByCode } from "@/lib/countries";
import { isValidEmail } from "@/lib/email";
import Icon from "./Icon";
import CountryComboBox from "./CountryComboBox";
=======
  type LocalProfile,
  type ProfileType,
  emptyProfile,
} from "@/lib/profile";
import { isValidEmail } from "@/lib/email";
import Icon from "./Icon";
import CountrySelector from "./CountrySelector";
>>>>>>> theirs

export type ProfileShareResult =
  | "sent"
  | "offline"
  | "not-consented"
  | "not-configured"
  | "failed";

export type ProfileDialogProps = {
  open: boolean;
  profile: LocalProfile | null;
  storageError: string | null;
  shareProfileData: boolean;
  analyticsEnabled: boolean;
  onClose: () => void;
  onComplete: () => void;
  onSave: (
    profile: LocalProfile,
    shareDetails: boolean,
  ) => Promise<ProfileShareResult>;
  onClear: () => void;
};

<<<<<<< ours
export type ProfileShareResult =
  | "sent"
  | "offline"
  | "not-consented"
  | "not-configured"
  | "failed";

type ProfileTab = "student" | "professional";

type StudentDraft = {
  type: "student";
  username: string;
  email: string;
  institution: string;
  courseOfStudy: string;
  level: string;
};

type ProfessionalDraft = {
  type: "professional";
  username: string;
  email: string;
  profession: string;
  countryCode: string;
  countryName: string;
};

const emptyStudent: StudentDraft = {
  type: "student",
  username: "",
  email: "",
  institution: "",
  courseOfStudy: "",
  level: "",
};

const emptyProfessional: ProfessionalDraft = {
  type: "professional",
  username: "",
  email: "",
  profession: "",
  countryCode: "",
  countryName: "",
};

=======
>>>>>>> theirs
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
}: ProfileDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [studentDraft, setStudentDraft] = useState<StudentDraft>(emptyStudent);
  const [
    professionalDraft,
    setProfessionalDraft,
  ] = useState<ProfessionalDraft>(emptyProfessional);
  const [tab, setTab] = useState<ProfileTab>("student");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [otherInstitution, setOtherInstitution] = useState("");
  const [shareDetails, setShareDetails] = useState(false);
  const wasOpen = useRef(false);

  const isStudent = tab === "student";

  const showSaved = !!profile && !editing;

<<<<<<< ours
  const requiredFieldsValid = isStudent
    ? studentDraft.username.trim() !== "" &&
      studentDraft.email.trim() !== "" &&
      isValidEmail(studentDraft.email.trim()) &&
      (() => {
        const hasInstitution =
          !!studentDraft.institution &&
          NIGERIAN_HEALTH_INSTITUTIONS.includes(studentDraft.institution);
        const choice = hasInstitution
          ? studentDraft.institution
          : studentDraft.institution
            ? "Other"
            : "";
        const value =
          choice === "Other" ? otherInstitution.trim() : studentDraft.institution;
        return (
          value !== "" &&
          (choice !== "Other" || otherInstitution.trim() !== "") &&
          studentDraft.courseOfStudy.trim() !== "" &&
          studentDraft.level.trim() !== ""
        );
      })()
    : professionalDraft.username.trim() !== "" &&
      professionalDraft.email.trim() !== "" &&
      isValidEmail(professionalDraft.email.trim()) &&
      professionalDraft.profession.trim() !== "" &&
      professionalDraft.countryCode.trim() !== "";
=======
  const institutionValue =
    draft.institution === "Other"
      ? otherInstitution.trim()
      : draft.institution;
  const requiredFieldsValid =
    draft.username.trim() !== "" &&
    draft.email.trim() !== "" &&
    isValidEmail(draft.email.trim()) &&
    draft.institution.trim() !== "" &&
    (draft.institution !== "Other" || otherInstitution.trim() !== "") &&
    draft.professionCourse.trim() !== "" &&
    (draft.type === "student"
      ? draft.studentLevel.trim() !== ""
      : draft.country.trim() !== "");
>>>>>>> theirs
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
<<<<<<< ours
      const saved = profile;
      const type: ProfileType = (saved && saved.type) ?? "student";
      setTab(type);
      if (saved) {
        if (saved.type === "student") {
          setStudentDraft({
            type: "student",
            username: saved.username,
            email: saved.email,
            institution: saved.institution,
            courseOfStudy: saved.courseOfStudy,
            level: saved.level,
          });
        } else {
          const country = findCountryByCode(saved.countryCode);
          setProfessionalDraft({
            type: "professional",
            username: saved.username,
            email: saved.email,
            profession: saved.profession,
            countryCode: saved.countryCode,
            countryName: country?.name ?? "",
          });
        }
      } else {
        setStudentDraft(emptyStudent);
        setProfessionalDraft(emptyProfessional);
      }
=======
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
              type: profile.type ?? "student",
              country: profile.country ?? "",
            }
          : emptyProfile,
      );
      setOtherInstitution(
        savedInstitution && !isListedInstitution ? savedInstitution : "",
      );
>>>>>>> theirs
      setEditing(false);
      setError(null);
      setStatus(null);
      setShareDetails(shareProfileData);
    }
    wasOpen.current = open;
  }, [open, profile, shareProfileData, storageError]);

  const updateStudentField = (key: keyof StudentDraft, value: string) => {
    setError(null);
    setStatus(null);
    setStudentDraft((current) => ({ ...current, [key]: value }));
  };

  const updateProfessionalField = (key: keyof ProfessionalDraft, value: string) => {
    setError(null);
    setStatus(null);
    setProfessionalDraft((current) => ({ ...current, [key]: value }));
  };

  const updateCountry = (code: string, name: string) => {
    setError(null);
    setStatus(null);
    setProfessionalDraft((current) => ({
      ...current,
      countryCode: code,
      countryName: name,
    }));
  };

  const setType = (next: ProfileType) => {
    setDraft((current) => ({ ...current, type: next }));
    setError(null);
    setStatus(null);
  };

  const startEditing = () => {
    setEditing(true);
    setError(null);
    setStatus(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (showSaved || !requiredFieldsValid || !consentSatisfied) return;
<<<<<<< ours

    let next: LocalProfile;
    if (isStudent) {
      const institutionChoice =
        !!studentDraft.institution &&
        NIGERIAN_HEALTH_INSTITUTIONS.includes(studentDraft.institution)
          ? studentDraft.institution
          : studentDraft.institution
            ? "Other"
            : "";
      const studentNext: StudentDraft = {
        type: "student",
        username: studentDraft.username.trim(),
        email: studentDraft.email.trim(),
        institution:
          institutionChoice === "Other"
            ? otherInstitution.trim()
            : studentDraft.institution,
        courseOfStudy: studentDraft.courseOfStudy.trim(),
        level: studentDraft.level.trim(),
      };
      next = studentNext;
      setStudentDraft((current) => ({ ...current, ...studentNext }));
    } else {
      const professionalNext: ProfessionalDraft = {
        type: "professional",
        username: professionalDraft.username.trim(),
        email: professionalDraft.email.trim(),
        profession: professionalDraft.profession.trim(),
        countryCode: professionalDraft.countryCode.trim(),
        countryName: professionalDraft.countryName,
      };
      next = professionalNext;
      setProfessionalDraft((current) => ({
        ...current,
        ...professionalNext,
      }));
    }
=======
    const next: LocalProfile = {
      username: draft.username.trim(),
      email: draft.email.trim(),
      institution: institutionValue,
      professionCourse: draft.professionCourse.trim(),
      studentLevel: draft.studentLevel.trim(),
      type: draft.type,
      country: draft.country,
    };
>>>>>>> theirs

    if (next.email && !isValidEmail(next.email)) {
      setError("Please enter a valid email address.");
      setStatus(null);
      return;
    }

    try {
      const shareResult = await onSave(next, shareDetails);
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
      setStudentDraft(emptyStudent);
      setProfessionalDraft(emptyProfessional);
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

<<<<<<< ours
  const levels = schoolLevels();
=======
  const tabLabel = (type: ProfileType) =>
    type === "student" ? "Student" : "Professional";
>>>>>>> theirs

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
<<<<<<< ours
=======
      {!showSaved && (
        <div className="profile-tabs" role="tablist" aria-label="Profile type">
          <button
            type="button"
            role="tab"
            aria-selected={draft.type === "student"}
            className={`profile-tab${
              draft.type === "student" ? " profile-tab--active" : ""
            }`}
            onClick={() => setType("student")}
          >
            {tabLabel("student")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={draft.type === "professional"}
            className={`profile-tab${
              draft.type === "professional" ? " profile-tab--active" : ""
            }`}
            onClick={() => setType("professional")}
          >
            {tabLabel("professional")}
          </button>
        </div>
      )}
>>>>>>> theirs
      <form className="profile-form" onSubmit={submit}>
        {!showSaved && (
          <>
            <div
              className="profile-tabs"
              role="tablist"
              aria-label="Profile type"
              data-state={tab}
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "student"}
                data-selected={tab === "student"}
                onClick={() => {
                  setTab("student");
                  setError(null);
                  setStatus(null);
                }}
              >
                I&apos;m a Student
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "professional"}
                data-selected={tab === "professional"}
                onClick={() => {
                  setTab("professional");
                  setError(null);
                  setStatus(null);
                }}
              >
                I&apos;m a Professional
              </button>
            </div>
            <div className="profile-fields" data-tab={tab}>
              {tab === "student" && (
                <div data-active>
                  <div className="row">
                    <label htmlFor="profile-username">Username</label>
                    <input
                      id="profile-username"
                      autoComplete="nickname"
                      maxLength={60}
                      required
                      disabled={showSaved}
                      placeholder="Enter your username here..."
                      value={studentDraft.username}
                      onChange={(event) =>
                        updateStudentField("username", event.target.value)
                      }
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
                      value={studentDraft.email}
                      onChange={(event) => {
                        const value = event.target.value;
                        event.currentTarget.setCustomValidity(
                          value.trim() && !isValidEmail(value.trim())
                            ? "Enter a valid email address."
                            : "",
                        );
                        updateStudentField("email", value);
                      }}
                    />
                  </div>
                  <div className="row">
                    <label htmlFor="profile-institution">Institution</label>
                    <select
                      id="profile-institution"
                      value={
                        !!studentDraft.institution &&
                        NIGERIAN_HEALTH_INSTITUTIONS.includes(
                          studentDraft.institution,
                        )
                          ? studentDraft.institution
                          : studentDraft.institution
                            ? "Other"
                            : ""
                      }
                      required
                      disabled={showSaved}
                      onChange={(event) => {
                        updateStudentField("institution", event.target.value);
                        if (event.target.value !== "Other")
                          setOtherInstitution("");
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
                  {(
                    !!studentDraft.institution &&
                    studentDraft.institution === "Other"
                  ) && (
                    <div className="row">
                      <label htmlFor="profile-other-institution">
                        Other institution
                      </label>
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
                    <label htmlFor="profile-course-of-study">
                      Course of study
                    </label>
                    <input
                      id="profile-course-of-study"
                      maxLength={120}
                      disabled={showSaved}
                      placeholder="Enter your course of study..."
                      required
                      value={studentDraft.courseOfStudy}
                      onChange={(event) =>
                        updateStudentField("courseOfStudy", event.target.value)
                      }
                    />
                  </div>
                  <div className="row">
                    <label htmlFor="profile-level">Level in school</label>
                    <select
                      id="profile-level"
                      value={studentDraft.level}
                      required
                      disabled={showSaved}
                      onChange={(event) =>
                        updateStudentField("level", event.target.value)
                      }
                    >
                      <option value="">Select your level</option>
                      {levels.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
              {tab === "professional" && (
                <div data-active>
                  <div className="row">
                    <label htmlFor="profile-username">Username</label>
                    <input
                      id="profile-username"
                      autoComplete="nickname"
                      maxLength={60}
                      required
                      disabled={showSaved}
                      placeholder="Enter your username here..."
                      value={professionalDraft.username}
                      onChange={(event) =>
                        updateProfessionalField("username", event.target.value)
                      }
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
                      value={professionalDraft.email}
                      onChange={(event) => {
                        const value = event.target.value;
                        event.currentTarget.setCustomValidity(
                          value.trim() && !isValidEmail(value.trim())
                            ? "Enter a valid email address."
                            : "",
                        );
                        updateProfessionalField("email", value);
                      }}
                    />
                  </div>
                  <div className="row">
                    <label htmlFor="profile-profession">Profession</label>
                    <input
                      id="profile-profession"
                      maxLength={120}
                      disabled={showSaved}
                      placeholder="e.g. Medical Doctor, Nurse, Pharmacist..."
                      required
                      value={professionalDraft.profession}
                      onChange={(event) =>
                        updateProfessionalField("profession", event.target.value)
                      }
                    />
                  </div>
                  <div className="row">
                    <label htmlFor="profile-country">
                      Country of residence
                    </label>
                    <CountryComboBox
                      id="profile-country"
                      label="Country of residence"
                      value={professionalDraft.countryCode}
                      onChange={updateCountry}
                      required
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
        {showSaved && (
          <>
            <div className="row">
              <label htmlFor="profile-username">Username</label>
              <input
                id="profile-username"
                autoComplete="nickname"
                maxLength={60}
                required
                disabled
                placeholder="Enter your username here..."
                value={profile.username}
                readOnly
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
                disabled
                placeholder="Enter your email here..."
                value={profile.email}
                readOnly
              />
            </div>
            {profile.type === "student" && (
              <>
                <div className="row">
                  <label htmlFor="profile-institution">Institution</label>
                  <input
                    id="profile-institution"
                    maxLength={120}
                    disabled
                    placeholder="Institution"
                    value={profile.institution}
                    readOnly
                  />
                </div>
                <div className="row">
                  <label htmlFor="profile-course-of-study">
                    Course of study
                  </label>
                  <input
                    id="profile-course-of-study"
                    maxLength={120}
                    disabled
                    placeholder="Course of study"
                    value={profile.courseOfStudy}
                    readOnly
                  />
                </div>
                <div className="row">
                  <label htmlFor="profile-level">Level in school</label>
                  <input
                    id="profile-level"
                    maxLength={80}
                    disabled
                    placeholder="Level in school"
                    value={profile.level}
                    readOnly
                  />
                </div>
              </>
            )}
            {profile.type === "professional" && (
              <>
                <div className="row">
                  <label htmlFor="profile-profession">Profession</label>
                  <input
                    id="profile-profession"
                    maxLength={120}
                    disabled
                    placeholder="Profession"
                    value={profile.profession}
                    readOnly
                  />
                </div>
                <div className="row">
                  <label htmlFor="profile-country">
                    Country of residence
                  </label>
                  <input
                    id="profile-country"
                    maxLength={120}
                    disabled
                    placeholder="Country of residence"
                    value={findCountryByCode(profile.countryCode)?.name || profile.countryCode}
                    readOnly
                  />
                </div>
              </>
            )}
          </>
        )}
<<<<<<< ours
=======
        <div className="row">
          <label htmlFor="profile-profession">
            {draft.type === "student"
              ? "Course of study"
              : "Profession"}
          </label>
          <input
            id="profile-profession"
            maxLength={120}
            disabled={showSaved}
            placeholder="Enter your profession or course of study..."
            required
            value={draft.professionCourse}
            onChange={(event) =>
              update("professionCourse", event.target.value)
            }
          />
        </div>
        {draft.type === "student" && (
          <div className="row">
            <label htmlFor="profile-level">School level</label>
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
        )}
        {draft.type === "professional" && (
          <div className="row">
            <label htmlFor="profile-country">Country</label>
            <CountrySelector
              value={draft.country}
              onChange={(code) => {
                setDraft((current) => ({ ...current, country: code }));
                setError(null);
                setStatus(null);
              }}
              disabled={showSaved}
            />
          </div>
        )}
>>>>>>> theirs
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
