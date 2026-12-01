import { describe, it, expect } from "vitest";
import { getCurrentSeason, isChristmasActive } from "../lib/seasonal";

describe("seasonal", () => {
  it("returns christmas on December 1, 2026 (start date)", () => {
    const date = new Date("2026-12-01T00:00:00.000Z");
    expect(getCurrentSeason(date)).toBe("christmas");
    expect(isChristmasActive(date)).toBe(true);
  });

  it("returns christmas on December 25, 2026 (Christmas Day)", () => {
    const date = new Date("2026-12-25T12:00:00.000Z");
    expect(getCurrentSeason(date)).toBe("christmas");
    expect(isChristmasActive(date)).toBe(true);
  });

  it("returns christmas on December 31, 2026 (New Year's Eve)", () => {
    const date = new Date("2026-12-31T23:59:59.999Z");
    expect(getCurrentSeason(date)).toBe("christmas");
    expect(isChristmasActive(date)).toBe(true);
  });

  it("returns christmas on January 1, 2027 (New Year's Day)", () => {
    const date = new Date("2027-01-01T23:59:59.999Z");
    expect(getCurrentSeason(date)).toBe("christmas");
    expect(isChristmasActive(date)).toBe(true);
  });

  it("returns none on January 2, 2027 (end date, exclusive)", () => {
    const date = new Date("2027-01-02T00:00:00.000Z");
    expect(getCurrentSeason(date)).toBe("none");
    expect(isChristmasActive(date)).toBe(false);
  });

  it("returns none before December 1, 2026", () => {
    const date = new Date("2026-11-30T23:59:59.999Z");
    expect(getCurrentSeason(date)).toBe("none");
    expect(isChristmasActive(date)).toBe(false);
  });

  it("returns none after January 2, 2027", () => {
    const date = new Date("2027-01-03T00:00:00.000Z");
    expect(getCurrentSeason(date)).toBe("none");
    expect(isChristmasActive(date)).toBe(false);
  });
});
