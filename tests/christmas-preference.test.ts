import { describe, expect, it } from "vitest";
import { resolveChristmasPreference } from "../lib/useChristmasPreference";

describe("Christmas preference", () => {
  it("defaults to enabled during the season when no preference is saved", () => {
    expect(resolveChristmasPreference(null, true)).toBe(true);
  });

  it("defaults to disabled outside the season when no preference is saved", () => {
    expect(resolveChristmasPreference(null, false)).toBe(false);
  });

  it("never overwrites an explicit saved preference", () => {
    expect(resolveChristmasPreference(false, true)).toBe(false);
    expect(resolveChristmasPreference(true, false)).toBe(true);
  });
});