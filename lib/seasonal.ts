export type Season = "none" | "christmas";

const CHRISTMAS_START = new Date("2026-12-01T00:00:00.000Z");
const CHRISTMAS_END = new Date("2027-01-02T00:00:00.000Z");

export function getCurrentSeason(date = new Date()): Season {
  const time = date.getTime();
  if (time >= CHRISTMAS_START.getTime() && time < CHRISTMAS_END.getTime()) {
    return "christmas";
  }
  return "none";
}

export function isChristmasActive(date = new Date()): boolean {
  return getCurrentSeason(date) === "christmas";
}

export { CHRISTMAS_START, CHRISTMAS_END };
