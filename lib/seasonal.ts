// Central seasonal activation for the removable Christmas design layer.
//
// This file is the single switch for the whole seasonal treatment. To disable
// the Christmas experience permanently, delete this file together with
// components/ChristmasLayer.tsx, components/ChristmasLogo.tsx and
// app/christmas.css, then remove their imports/usages (see the integration
// points in app/layout.tsx, components/App.tsx and components/WelcomeScreen.tsx).
//
// Activation is automatic and date-based only: no user setting, no theme
// option and nothing is persisted to local storage or the profile.

export type Season = "christmas" | null;

// Local-time boundaries. The season runs from 1 December 2026 up to (but not
// including) 1 January 2027.
const CHRISTMAS_START = new Date(2026, 11, 1, 0, 0, 0, 0);
const CHRISTMAS_END = new Date(2027, 0, 1, 0, 0, 0, 0);

/**
 * Returns the active season for the given instant, or null when no seasonal
 * treatment should be shown. The date is injectable so the boundaries can be
 * tested without changing the system clock.
 */
export function activeSeason(now: Date = new Date()): Season {
  return now >= CHRISTMAS_START && now < CHRISTMAS_END ? "christmas" : null;
}

/** Convenience boolean form of {@link activeSeason}. */
export function isChristmasActive(now: Date = new Date()): boolean {
  return activeSeason(now) === "christmas";
}