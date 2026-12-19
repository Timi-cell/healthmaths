import { isValidEmail } from "./email";
export { NIGERIAN_HEALTH_INSTITUTIONS } from "./institutions";

export type ProfileType = "student" | "professional";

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
};

export type LocalProfile = StudentProfile | ProfessionalProfile;

export const PROFILE_STORAGE_KEY = "healthmaths:v1:profile";
export const PROFILE_DATA_CONSENT_KEY = "healthmaths:v1:profile-data-consent";

const STUDIO_LEVELS = [
  "100 Level",
  "200 Level",
  "300 Level",
  "400 Level",
  "500 Level",
  "600 Level",
  "Other",
];

export function schoolLevels(): readonly string[] {
  return STUDIO_LEVELS;
}

export const HEALTHCARE_COURSES = [
  "Anaesthesia Technology",
  "Anatomy",
  "Audiology",
  "Biochemistry",
  "Bioinformatics",
  "Biological Sciences",
  "Biomedical Engineering",
  "Biomedical Science",
  "Biotechnology",
  "Cardiac Technology",
  "Cell Biology",
  "Community Health",
  "Community Health Nursing",
  "Dental Surgery",
  "Dentistry",
  "Dietetics",
  "Environmental Health Science",
  "Epidemiology",
  "Food Science and Technology",
  "Forensic Science",
  "Genetics",
  "Haematology",
  "Health Administration",
  "Health Education",
  "Health Information Management",
  "Health Services Management",
  "Histopathology",
  "Human Anatomy",
  "Human Nutrition and Dietetics",
  "Human Physiology",
  "Immunology",
  "Medical Biochemistry",
  "Medical Laboratory Science",
  "Medical Laboratory Technology",
  "Medical Microbiology",
  "Medical Rehabilitation",
  "Medical Sociology",
  "Medicine and Surgery",
  "Microbiology",
  "Midwifery",
  "Molecular Biology",
  "Mortuary Science",
  "Nursing Science",
  "Nutrition and Dietetics",
  "Occupational Therapy",
  "Optometry",
  "Orthopaedic Technology",
  "Pharmaceutical Chemistry",
  "Pharmaceutical Technology",
  "Pharmacology",
  "Pharmacy",
  "Physiology",
  "Physiotherapy",
  "Prosthetics and Orthotics",
  "Public Health",
  "Public Health Nursing",
  "Radiography",
  "Radiography and Radiation Science",
  "Respiratory Therapy",
  "Speech and Language Therapy",
  "Virology",
  "Zoology",
  "Other",
].sort((a, b) => {
  if (a === "Other") return 1;
  if (b === "Other") return -1;
  return a.localeCompare(b);
});

export const HEALTHCARE_PROFESSIONS = [
  "Anaesthesiologist",
  "Audiologist",
  "Biomedical Scientist",
  "Biomedical Engineer",
  "Cardiac Physiologist",
  "Clinical Pharmacist",
  "Clinical Psychologist",
  "Community Health Nurse",
  "Community Health Worker",
  "Consultant Physician",
  "Dental Hygienist",
  "Dental Therapist",
  "Dentist",
  "Dietitian",
  "Emergency Medicine Physician",
  "Environmental Health Officer",
  "Epidemiologist",
  "Family Physician",
  "General Practitioner",
  "Gynaecologist",
  "Health Administrator",
  "Health Educator",
  "Health Information Manager",
  "Health Researcher",
  "Healthcare Manager",
  "Histotechnologist",
  "Hospital Pharmacist",
  "Medical Doctor",
  "Medical Laboratory Scientist",
  "Medical Laboratory Technician",
  "Medical Microbiologist",
  "Medical Physicist",
  "Medical Record Officer",
  "Medical Social Worker",
  "Midwife",
  "Nutritionist",
  "Obstetrician",
  "Obstetrician and Gynaecologist",
  "Occupational Therapist",
  "Optometrist",
  "Orthopaedic Technician",
  "Paediatrician",
  "Paramedic",
  "Pathologist",
  "Pharmacist",
  "Pharmaceutical Scientist",
  "Pharmacy Technician",
  "Physiotherapist",
  "Psychiatrist",
  "Public Health Practitioner",
  "Radiographer",
  "Radiologist",
  "Registered Nurse",
  "Sonographer",
  "Speech and Language Therapist",
  "Surgeon",
  "Other",
].sort((a, b) => {
  if (a === "Other") return 1;
  if (b === "Other") return -1;
  return a.localeCompare(b);
});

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
  return normalizeProfile(parsed);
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
  courseOfStudy: "",
  level: "",
  type: "student",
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
  if (profile.type === "student") {
    if (!profile.institution.trim()) return false;
    if (!profile.courseOfStudy.trim()) return false;
    if (!profile.level.trim()) return false;
  } else {
    if (!profile.profession.trim()) return false;
    if (!profile.countryCode.trim()) return false;
  }
  return true;
}
