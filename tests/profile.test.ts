import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HEALTHCARE_COURSES,
  HEALTHCARE_PROFESSIONS,
  NIGERIAN_HEALTH_INSTITUTIONS,
  clearLocalProfile,
  loadLocalProfile,
  getProfileDataConsent,
  isProfileComplete,
  PROFILE_STORAGE_KEY,
  schoolLevels,
  setProfileDataConsent,
  saveLocalProfile,
  type LocalProfile,
  type ProfessionalProfile,
  type StudentProfile,
} from "../lib/profile";
import {
  HEALTH_INSTITUTION_RECORDS,
  INSTITUTION_DATA_SOURCES,
} from "../lib/institutions";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

const studentProfile: StudentProfile = {
  type: "student",
  username: "Amina",
  email: "amina@example.test",
  institution: "University of Lagos",
  courseOfStudy: "Nursing",
  level: "300 Level",
};

const professionalProfile: ProfessionalProfile = {
  type: "professional",
  username: "Dr James",
  email: "james@example.test",
  profession: "Medical Doctor",
  countryCode: "NG",
};

// Shape saved before profile types were introduced.
const legacyProfile = {
  username: "Amina",
  email: "amina@example.test",
  institution: "Other College of Health Sciences",
  professionCourse: "Nursing",
  studentLevel: "Year 3",
  type: "student",
  country: "",
};

describe("local profile storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves and reloads student profiles", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);

    saveLocalProfile(studentProfile);

    expect(storage.getItem(PROFILE_STORAGE_KEY)).toBe(
      JSON.stringify(studentProfile),
    );
    expect(loadLocalProfile()).toEqual(studentProfile);
  });

  it("saves and reloads professional profiles with an ISO country code", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);

    saveLocalProfile(professionalProfile);

    expect(storage.getItem(PROFILE_STORAGE_KEY)).toBe(
      JSON.stringify(professionalProfile),
    );
    expect(loadLocalProfile()).toEqual(professionalProfile);
  });

  it("migrates legacy stored profiles without a type to student profiles", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(legacyProfile));

    const loaded = loadLocalProfile();

    expect(loaded?.type).toBe("student");
    expect(loaded).toEqual({
      type: "student",
      username: "Amina",
      email: "amina@example.test",
      institution: "Other College of Health Sciences",
      courseOfStudy: "Nursing",
      level: "Year 3",
    });
  });

  it("clears the saved profile", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    saveLocalProfile(studentProfile);

    clearLocalProfile();

    expect(loadLocalProfile()).toBeNull();
  });

  it("persists separate profile-sharing consent and clears it with the profile", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    setProfileDataConsent(true);
    expect(getProfileDataConsent()).toBe(true);

    clearLocalProfile();

    expect(getProfileDataConsent()).toBe(false);
  });

  it("reports invalid stored profile data instead of treating it as an empty profile", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ username: "Amina" }));

    expect(() => loadLocalProfile()).toThrow(
      "Saved profile data has an unexpected format.",
    );
  });

  it("does not save a profile with an invalid email address", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);

    expect(() =>
      saveLocalProfile({ ...studentProfile, email: "not-an-email" } as LocalProfile),
    ).toThrow("Profile email must be a valid email address.");
    expect(storage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
  });
});

describe("profile dropdown datasets", () => {
  it("provides a broad, unique institution catalog with source metadata", () => {
    expect(NIGERIAN_HEALTH_INSTITUTIONS.length).toBeGreaterThan(300);
    expect(new Set(NIGERIAN_HEALTH_INSTITUTIONS).size).toBe(
      NIGERIAN_HEALTH_INSTITUTIONS.length,
    );
    expect(NIGERIAN_HEALTH_INSTITUTIONS).toContain("University of Lagos");
    expect(NIGERIAN_HEALTH_INSTITUTIONS).toContain(
      "Abia State College of Nursing Sciences, Aba",
    );
    expect(
      new Set(
        HEALTH_INSTITUTION_RECORDS.filter((record) => record.source === "CHPRBN")
          .map((record) => record.state)
          .filter((state): state is string => state !== null),
      ).size,
    ).toBe(37);
    expect(
      HEALTH_INSTITUTION_RECORDS.filter((record) => record.source === "CHPRBN")
        .every((record) =>
          ["Active", "Expiring soon"].includes(record.sourceStatus),
        ),
    ).toBe(true);
    expect(
      HEALTH_INSTITUTION_RECORDS.some(
        (record) =>
          record.source === "NBTE" &&
          record.sourceStatus.includes("expired"),
      ),
    ).toBe(true);
    expect(
      HEALTH_INSTITUTION_RECORDS.filter(
        (record) => record.source === "Legacy catalog",
      ).every(
        (record) => record.state !== null && record.ownership !== "Not specified",
      ),
    ).toBe(true);
    expect(
      HEALTH_INSTITUTION_RECORDS.find(
        (record) => record.name === "Abobo Confluence College of Health Technology",
      )?.category,
    ).toBe("College of health technology");
    expect(INSTITUTION_DATA_SOURCES.length).toBeGreaterThanOrEqual(4);
  });

  it("keeps the standard school levels and Other option", () => {
    expect(schoolLevels()).toEqual([
      "100 Level",
      "200 Level",
      "300 Level",
      "400 Level",
      "500 Level",
      "600 Level",
      "Other",
    ]);
  });

  it("provides healthcare course and profession options", () => {
    expect(HEALTHCARE_COURSES).toContain("Medicine and Surgery");
    expect(HEALTHCARE_COURSES).toContain("Medical Laboratory Science");
    expect(HEALTHCARE_COURSES).toContain("Other");
    expect(HEALTHCARE_PROFESSIONS).toContain("Medical Doctor");
    expect(HEALTHCARE_PROFESSIONS).toContain("Medical Laboratory Scientist");
    expect(HEALTHCARE_PROFESSIONS).toContain("Other");
  });
});

describe("profile completion", () => {
  it("recognises a complete student profile", () => {
    expect(isProfileComplete(studentProfile)).toBe(true);
  });

  it("recognises incomplete student profiles", () => {
    expect(
      isProfileComplete({ ...studentProfile, level: "" }),
    ).toBe(false);
    expect(
      isProfileComplete({ ...studentProfile, courseOfStudy: "" }),
    ).toBe(false);
    expect(
      isProfileComplete({ ...studentProfile, institution: "" }),
    ).toBe(false);
    expect(
      isProfileComplete({ ...studentProfile, email: "not-an-email" }),
    ).toBe(false);
  });

  it("recognises a complete professional profile", () => {
    expect(isProfileComplete(professionalProfile)).toBe(true);
  });

  it("recognises incomplete professional profiles", () => {
    expect(isProfileComplete({ ...professionalProfile, profession: "" })).toBe(
      false,
    );
    expect(
      isProfileComplete({ ...professionalProfile, countryCode: "" }),
    ).toBe(false);
    expect(
      isProfileComplete({ ...professionalProfile, email: "not-an-email" }),
    ).toBe(false);
  });

  it("returns false when there is no profile", () => {
    expect(isProfileComplete(null)).toBe(false);
  });
});
