"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  HEALTHCARE_COURSES,
  HEALTHCARE_PROFESSIONS,
  NIGERIAN_HEALTH_INSTITUTIONS,
  schoolLevels,
  type LocalProfile,
  type ProfileType,
} from "@/lib/profile";
import { isValidEmail } from "@/lib/email";
import Icon from "./Icon";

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
};

function ProfileSearchSelect({
  id,
  label,
  placeholder,
  value,
  options,
  disabled,
  searchable = true,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: readonly string[];
  disabled: boolean;
  searchable?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const filtered = options.filter((option) =>
    option.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.requestAnimationFrame(() => {
      if (searchable) {
        searchRef.current?.focus();
      } else {
        rootRef.current
          ?.querySelector<HTMLElement>('[data-profile-option-index="0"]')
          ?.focus();
      }
    });
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, searchable]);

  useEffect(() => setHighlighted(0), [query]);

  const select = (option: string, restoreFocus = false) => {
    onChange(option);
    setQuery("");
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const focusOption = (index: number) => {
    window.requestAnimationFrame(() => {
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-profile-option-index="${index}"]`)
        ?.focus();
    });
  };

  return (
    <div className="profile-search-select" ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="profile-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setHighlighted(0);
          }
        }}
      >
        <span className={value ? "" : "profile-select-placeholder"}>
          {value || placeholder}
        </span>
        <span className="profile-select-chevron" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div className="profile-select-menu" role="presentation">
          {searchable && (
            <div className="profile-select-search-wrap">
              <input
                ref={searchRef}
                className="profile-select-search"
                type="search"
                value={query}
                placeholder={`Search ${label.toLocaleLowerCase()}...`}
                aria-label={`Search ${label}`}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }
                  if (event.key === "Enter" && filtered[highlighted]) {
                    event.preventDefault();
                    select(filtered[highlighted], true);
                  }
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    if (!filtered.length) return;
                    setHighlighted((current) =>
                      Math.min(current + 1, filtered.length - 1),
                    );
                  }
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setHighlighted((current) => Math.max(current - 1, 0));
                  }
                }}
              />
            </div>
          )}
          <div className="profile-select-list" role="listbox" aria-label={label}>
            {filtered.length ? (
              filtered.map((option, index) => (
                <button
                  key={option}
                  type="button"
                  data-profile-option-index={index}
                  role="option"
                  aria-selected={value === option}
                  tabIndex={searchable || index === highlighted ? 0 : -1}
                  className={[
                    "profile-select-option",
                    value === option ? "profile-select-option-selected" : "",
                    highlighted === index ? "profile-select-option-highlighted" : "",
                  ].filter(Boolean).join(" ")}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={(event) => select(option, event.detail === 0)}
                  onKeyDown={(event) => {
                    if (searchable) return;
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setOpen(false);
                      triggerRef.current?.focus();
                    } else if (event.key === "ArrowDown") {
                      event.preventDefault();
                      const next = Math.min(index + 1, filtered.length - 1);
                      setHighlighted(next);
                      focusOption(next);
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      if (index === 0) {
                        triggerRef.current?.focus();
                      } else {
                        const next = index - 1;
                        setHighlighted(next);
                        focusOption(next);
                      }
                    } else if (event.key === "Home" || event.key === "End") {
                      event.preventDefault();
                      const next = event.key === "Home" ? 0 : filtered.length - 1;
                      setHighlighted(next);
                      focusOption(next);
                    }
                  }}
                >
                  <span>{option}</span>
                  {value === option && <span aria-hidden="true">✓</span>}
                </button>
              ))
            ) : (
              <div className="profile-select-empty">No matching {label.toLocaleLowerCase()} found.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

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
  const [otherCourse, setOtherCourse] = useState("");
  const [otherLevel, setOtherLevel] = useState("");
  const [otherProfession, setOtherProfession] = useState("");
  const [countryChoice, setCountryChoice] = useState<"Nigeria" | "outside" | "">("");
  const [outsideCountry, setOutsideCountry] = useState("");
  const [shareDetails, setShareDetails] = useState(false);
  const wasOpen = useRef(false);

  const isStudent = tab === "student";

  const showSaved = !!profile && !editing;

  const requiredFieldsValid = isStudent
    ? studentDraft.username.trim() !== "" &&
      studentDraft.email.trim() !== "" &&
      isValidEmail(studentDraft.email.trim()) &&
      (studentDraft.institution === "Other"
        ? otherInstitution.trim() !== ""
        : studentDraft.institution.trim() !== "") &&
      (studentDraft.courseOfStudy === "Other"
        ? otherCourse.trim() !== ""
        : studentDraft.courseOfStudy.trim() !== "") &&
      (studentDraft.level === "Other"
        ? otherLevel.trim() !== ""
        : studentDraft.level.trim() !== "")
    : professionalDraft.username.trim() !== "" &&
      professionalDraft.email.trim() !== "" &&
      isValidEmail(professionalDraft.email.trim()) &&
      (professionalDraft.profession === "Other"
        ? otherProfession.trim() !== ""
        : professionalDraft.profession.trim() !== "") &&
      (countryChoice === "Nigeria"
        ? true
        : countryChoice === "outside"
          ? outsideCountry.trim() !== ""
          : false);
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
      const saved = profile;
      const type: ProfileType = (saved && saved.type) ?? "student";
      setTab(type);
      if (saved) {
        if (saved.type === "student") {
          const institutionChoice =
            saved.institution &&
            NIGERIAN_HEALTH_INSTITUTIONS.includes(saved.institution)
              ? saved.institution
              : saved.institution
                ? "Other"
                : "";
          const courseChoice = HEALTHCARE_COURSES.includes(saved.courseOfStudy)
            ? saved.courseOfStudy
            : saved.courseOfStudy
              ? "Other"
              : "";
          const levelChoice = schoolLevels().includes(saved.level)
            ? saved.level
            : saved.level
              ? "Other"
              : "";
          setStudentDraft({
            type: "student",
            username: saved.username,
            email: saved.email,
            institution: institutionChoice,
            courseOfStudy: courseChoice,
            level: levelChoice,
          });
          setOtherInstitution(
            institutionChoice === "Other" ? saved.institution : "",
          );
          setOtherCourse(courseChoice === "Other" ? saved.courseOfStudy : "");
          setOtherLevel(levelChoice === "Other" ? saved.level : "");
        } else {
          const professionChoice = HEALTHCARE_PROFESSIONS.includes(
            saved.profession,
          )
            ? saved.profession
            : saved.profession
              ? "Other"
              : "";
          setProfessionalDraft({
            type: "professional",
            username: saved.username,
            email: saved.email,
            profession: professionChoice,
            countryCode:
              saved.countryCode.trim().toLocaleLowerCase() === "nigeria"
                ? "Nigeria"
                : saved.countryCode,
          });
          setOtherProfession(
            professionChoice === "Other" ? saved.profession : "",
          );
          if (saved.countryCode.trim().toLocaleLowerCase() === "nigeria") {
            setCountryChoice("Nigeria");
            setOutsideCountry("");
          } else {
            setCountryChoice(saved.countryCode.trim() ? "outside" : "");
            setOutsideCountry(saved.countryCode);
          }
        }
      } else {
        setStudentDraft(emptyStudent);
        setProfessionalDraft(emptyProfessional);
        setOtherInstitution("");
        setOtherCourse("");
        setOtherLevel("");
        setOtherProfession("");
        setCountryChoice("");
        setOutsideCountry("");
        setOtherCourse("");
        setOtherLevel("");
        setOtherProfession("");
        setCountryChoice("");
        setOutsideCountry("");
      }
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

  const startEditing = () => {
    setEditing(true);
    setError(null);
    setStatus(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (showSaved || !requiredFieldsValid || !consentSatisfied) return;

    let next: LocalProfile;
    if (isStudent) {
      const studentNext: StudentDraft = {
        type: "student",
        username: studentDraft.username.trim(),
        email: studentDraft.email.trim(),
        institution:
          studentDraft.institution === "Other"
            ? otherInstitution.trim()
            : studentDraft.institution,
        courseOfStudy:
          studentDraft.courseOfStudy === "Other"
            ? otherCourse.trim()
            : studentDraft.courseOfStudy,
        level:
          studentDraft.level === "Other"
            ? otherLevel.trim()
            : studentDraft.level,
      };
      next = studentNext;
      setStudentDraft((current) => ({ ...current, ...studentNext }));
    } else {
      const professionalNext: ProfessionalDraft = {
        type: "professional",
        username: professionalDraft.username.trim(),
        email: professionalDraft.email.trim(),
        profession:
          professionalDraft.profession === "Other"
            ? otherProfession.trim()
            : professionalDraft.profession.trim(),
        countryCode:
          countryChoice === "Nigeria"
            ? "Nigeria"
            : outsideCountry.trim(),
      };
      next = professionalNext;
      setProfessionalDraft((current) => ({
        ...current,
        ...professionalNext,
      }));
    }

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

  const levels = schoolLevels();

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
                <Icon name="student" />
                <span>I&apos;m a Student</span>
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
                <Icon name="professional" />
                <span>I&apos;m a Professional</span>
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
                    <ProfileSearchSelect
                      id="profile-institution"
                      label="institution"
                      placeholder="Select your institution"
                      value={studentDraft.institution}
                      options={[...NIGERIAN_HEALTH_INSTITUTIONS, "Other"]}
                      disabled={showSaved}
                      onChange={(value) => {
                        updateStudentField("institution", value);
                        if (value !== "Other") setOtherInstitution("");
                      }}
                    />
                  </div>
                  {studentDraft.institution === "Other" && (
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
                    <ProfileSearchSelect
                      id="profile-course-of-study"
                      label="course of study"
                      placeholder="Select your course of study"
                      value={studentDraft.courseOfStudy}
                      options={HEALTHCARE_COURSES}
                      disabled={showSaved}
                      onChange={(value) => {
                        updateStudentField("courseOfStudy", value);
                        if (value !== "Other") setOtherCourse("");
                      }}
                    />
                  </div>
                  {studentDraft.courseOfStudy === "Other" && (
                    <div className="row">
                      <label htmlFor="profile-other-course">
                        Other Course of Study
                      </label>
                      <input
                        id="profile-other-course"
                        maxLength={120}
                        disabled={showSaved}
                        placeholder="Enter your course of study"
                        required
                        value={otherCourse}
                        onChange={(event) => setOtherCourse(event.target.value)}
                      />
                    </div>
                  )}
                  <div className="row">
                    <label htmlFor="profile-level">Level in school</label>
                    <ProfileSearchSelect
                      id="profile-level"
                      label="level"
                      placeholder="Select your level"
                      value={studentDraft.level}
                      options={levels}
                      disabled={showSaved}
                      searchable={false}
                      onChange={(value) => {
                        updateStudentField("level", value);
                        if (value !== "Other") setOtherLevel("");
                      }}
                    />
                  </div>
                  {studentDraft.level === "Other" && (
                    <div className="row">
                      <label htmlFor="profile-other-level">Other Level</label>
                      <input
                        id="profile-other-level"
                        maxLength={80}
                        disabled={showSaved}
                        placeholder="Enter your current level"
                        required
                        value={otherLevel}
                        onChange={(event) => setOtherLevel(event.target.value)}
                      />
                    </div>
                  )}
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
                    <ProfileSearchSelect
                      id="profile-profession"
                      label="profession"
                      placeholder="Select your profession"
                      value={professionalDraft.profession}
                      options={HEALTHCARE_PROFESSIONS}
                      disabled={showSaved}
                      onChange={(value) => {
                        updateProfessionalField("profession", value);
                        if (value !== "Other") setOtherProfession("");
                      }}
                    />
                  </div>
                  {professionalDraft.profession === "Other" && (
                    <div className="row">
                      <label htmlFor="profile-other-profession">
                        Other Profession
                      </label>
                      <input
                        id="profile-other-profession"
                        maxLength={120}
                        disabled={showSaved}
                        placeholder="Enter your profession"
                        required
                        value={otherProfession}
                        onChange={(event) => setOtherProfession(event.target.value)}
                      />
                    </div>
                  )}
                  <div className="row">
                    <label htmlFor="profile-country">
                      Country of Residence
                    </label>
                    <div className="country-residence-options" role="radiogroup" aria-label="Country of Residence">
                      <label>
                        <input
                          type="radio"
                          name="country-residence"
                          value="Nigeria"
                          checked={countryChoice === "Nigeria"}
                          disabled={showSaved}
                          onChange={() => {
                            setCountryChoice("Nigeria");
                            setOutsideCountry("");
                            updateProfessionalField("countryCode", "Nigeria");
                          }}
                        />
                        <span>Nigeria</span>
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="country-residence"
                          value="outside"
                          checked={countryChoice === "outside"}
                          disabled={showSaved}
                          onChange={() => {
                            setCountryChoice("outside");
                            updateProfessionalField("countryCode", outsideCountry);
                          }}
                        />
                        <span>Outside Nigeria</span>
                      </label>
                    </div>
                    {countryChoice === "outside" && (
                      <input
                        id="profile-country"
                        className="country-outside-input"
                        maxLength={120}
                        disabled={showSaved}
                        placeholder="What country are you in?"
                        required
                        value={outsideCountry}
                        onChange={(event) => {
                          const value = event.target.value;
                          setOutsideCountry(value);
                          updateProfessionalField("countryCode", value);
                        }}
                      />
                    )}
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
                    Country of Residence
                  </label>
                  <input
                    id="profile-country"
                    maxLength={120}
                    disabled
                    placeholder="Country of Residence"
                    value={profile.countryCode}
                    readOnly
                  />
                </div>
              </>
            )}
          </>
        )}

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
