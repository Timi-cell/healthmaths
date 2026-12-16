import { isValidEmail } from "./email";

export type ProfileType = "student" | "professional";

<<<<<<< ours
export type StudentProfile = {
  type: "student";
  username: string;
  email: string;
  institution: string;
  courseOfStudy: string;
  level: string;
};

export type ProfessionalProfile = {
  type: "professional";
  username: string;
  email: string;
  profession: string;
  countryCode: string;
=======
export type LocalProfile = {
  username: string;
  email: string;
  institution: string;
  professionCourse: string;
  studentLevel: string;
  type: ProfileType;
  country: string; // ISO 3166-1 alpha-2 code (meaningful for professionals)
>>>>>>> theirs
};

export type LocalProfile = StudentProfile | ProfessionalProfile;

export const PROFILE_STORAGE_KEY = "healthmaths:v1:profile";
export const PROFILE_DATA_CONSENT_KEY = "healthmaths:v1:profile-data-consent";

export const NIGERIAN_HEALTH_INSTITUTIONS = [
  "Abia State University",
  "Ahmadu Bello University",
  "Ambrose Alli University",
  "Babcock University",
  "Bayero University Kano",
  "Benue State University",
  "Bowen University",
  "Delta State University",
  "Ebonyi State University",
  "Ekiti State University",
  "Enugu State University of Science and Technology",
  "Imo State University",
  "Kaduna State University",
  "Lagos State University",
  "Niger Delta University",
  "Nnamdi Azikiwe University",
  "Obafemi Awolowo University",
  "Osun State University",
  "University of Abuja",
  "University of Benin",
  "University of Calabar",
  "University of Ibadan",
  "University of Ilorin",
  "University of Jos",
  "University of Lagos",
  "University of Maiduguri",
  "University of Nigeria",
  "University of Port Harcourt",
  "University of Uyo",
  "Usmanu Danfodiyo University",
  "University of Medical Sciences, Ondo",
  "Federal University of Health Sciences, Azare",
  "Federal University of Health Sciences, Ila-Orangun",
  "Federal University of Health Sciences, Otukpo",
];

const STUDIO_LEVELS = [
  "100 Level",
  "200 Level",
  "300 Level",
  "400 Level",
  "500 Level",
  "600 Level",
];

export function schoolLevels(): readonly string[] {
  return STUDIO_LEVELS;
}

// Legacy profile shape saved before profile types were introduced.
type LegacyProfile = {
  username: string;
  email: string;
  institution: string;
  professionCourse: string;
  studentLevel: string;
};

const isLegacyProfile = (value: unknown): value is LegacyProfile =>
  typeof value === "object" &&
  value !== null &&
  "username" in value &&
  typeof (value as LegacyProfile).username === "string" &&
  "email" in value &&
  typeof (value as LegacyProfile).email === "string";

// Accepts both the current typed profile and legacy stored profiles so
// existing users never lose their saved data.
const isLocalProfile = (value: unknown): value is LocalProfile =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Record<string, unknown>).username === "string" &&
  typeof (value as Record<string, unknown>).email === "string";

// Migrates legacy (pre-type) stored profiles to the student profile type.
// Legacy profiles have no `type` field, so they are treated as student
// profiles with professionCourse -> courseOfStudy and studentLevel -> level.
function normalizeProfile(profile: LocalProfile): LocalProfile {
  if (profile.type === "professional") return profile;
  const legacy = profile as Record<string, unknown>;
  return {
    type: "student",
    username: profile.username,
    email: profile.email,
    institution: typeof legacy.institution === "string" ? legacy.institution : "",
    courseOfStudy:
      typeof legacy.courseOfStudy === "string"
        ? legacy.courseOfStudy
        : typeof legacy.professionCourse === "string"
        ? legacy.professionCourse
        : "",
    level:
      typeof legacy.level === "string"
        ? legacy.level
        : typeof legacy.studentLevel === "string"
        ? legacy.studentLevel
        : "",
  };
}

function inferProfileType(value: { studentLevel: string }): ProfileType {
  return value.studentLevel.trim() ? "student" : "professional";
}

export function loadLocalProfile(): LocalProfile | null {
  const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
  if (!saved) return null;

  const parsed: unknown = JSON.parse(saved);
  if (!isLocalProfile(parsed)) {
    throw new Error("Saved profile data has an unexpected format.");
  }
<<<<<<< ours
  return normalizeProfile(parsed);
=======

  // Migrate profiles saved before the type/country fields existed. Existing
  // student profiles carry a school level, so they migrate as students.
  return {
    ...parsed,
    type: (parsed.type === "student" || parsed.type === "professional"
      ? parsed.type
      : inferProfileType(parsed)) as ProfileType,
    country: typeof parsed.country === "string" ? parsed.country : "",
  };
>>>>>>> theirs
}

export function saveLocalProfile(profile: LocalProfile): void {
  if (profile.email && !isValidEmail(profile.email)) {
    throw new Error("Profile email must be a valid email address.");
  }
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

export function clearLocalProfile(): void {
  localStorage.removeItem(PROFILE_STORAGE_KEY);
  localStorage.removeItem(PROFILE_DATA_CONSENT_KEY);
}

export const emptyProfile: LocalProfile = {
  username: "",
  email: "",
  institution: "",
  professionCourse: "",
  studentLevel: "",
  type: "student",
  country: "",
};

export function getProfileDataConsent(): boolean {
  try {
    return localStorage.getItem(PROFILE_DATA_CONSENT_KEY) === "yes";
  } catch {
    return false;
  }
}

export function setProfileDataConsent(enabled: boolean): void {
  localStorage.setItem(PROFILE_DATA_CONSENT_KEY, enabled ? "yes" : "no");
}

export function isProfileComplete(profile: LocalProfile | null): boolean {
  if (!profile) return false;
  if (!profile.username.trim()) return false;
  if (!profile.email.trim() || !isValidEmail(profile.email.trim())) return false;
<<<<<<< ours
  if (profile.type === "student") {
    if (!profile.institution.trim()) return false;
    if (!profile.courseOfStudy.trim()) return false;
    if (!profile.level.trim()) return false;
  } else {
    if (!profile.profession.trim()) return false;
    if (!profile.countryCode.trim()) return false;
=======
  if (!profile.institution.trim()) return false;
  if (!profile.professionCourse.trim()) return false;
  if (profile.type === "student") {
    if (!profile.studentLevel.trim()) return false;
  } else {
    if (!profile.country.trim()) return false;
>>>>>>> theirs
  }
  return true;
}
