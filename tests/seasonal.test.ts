import { describe, expect, it } from "vitest";
import { activeSeason, isChristmasActive } from "../lib/seasonal";

// Local-time dates, matching the local-time boundaries in lib/seasonal.ts.
const d = (y: number, month: number, day: number, h = 12, min = 0) =>
  new Date(y, month - 1, day, h, min, 0, 0);

describe("Christmas seasonal activation", () => {
  it("is inactive before 1 December 2026", () => {
    expect(isChristmasActive(d(2026, 11, 30, 23))).toBe(false);
    expect(isChristmasActive(d(2026, 6, 15))).toBe(false);
  });

  it("activates on 1 December 2026", () => {
    expect(isChristmasActive(d(2026, 12, 1, 0))).toBe(true);
    expect(activeSeason(d(2026, 12, 1, 0))).toBe("christmas");
  });

  it("is active on 25 December 2026", () => {
    expect(isChristmasActive(d(2026, 12, 25))).toBe(true);
  });

  it("is active on 31 December 2026 (last moment)", () => {
    expect(isChristmasActive(d(2026, 12, 31, 23, 59))).toBe(true);
  });

  it("deactivates on 1 January 2027 (exclusive boundary)", () => {
    expect(isChristmasActive(d(2027, 1, 1, 0))).toBe(false);
    expect(activeSeason(d(2027, 1, 1, 0))).toBeNull();
  });

  it("is inactive on 2 January 2027", () => {
    expect(isChristmasActive(d(2027, 1, 2))).toBe(false);
  });

  it("defaults to the current date when no date is supplied", () => {
    // Just assert it returns a valid value without throwing.
    expect(["christmas", null]).toContain(activeSeason());
  });
});