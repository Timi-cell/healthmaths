import { r } from "../units";

// ---------------------------------------------------------------------------
// LMS growth reference engine
// ---------------------------------------------------------------------------

export interface LMSRow {
  month: number;
  L: number;
  M: number;
  S: number;
}

export interface Reference {
  id: string;
  name: string;
  sex: "male" | "female";
  indicator: "weight-for-age" | "length-for-age" | "height-for-age" | "bmi-for-age" | "head-circumference-for-age";
  unit: string;
  months: number[];
  rows: LMSRow[];
  provenance: string;
  supportedMonths: [number, number];
}

// Find the two bracketing rows for interpolation, or the exact row.
function bracket(rows: LMSRow[], month: number): { lo: LMSRow; hi: LMSRow; exact?: LMSRow } {
  if (month <= rows[0].month) return { lo: rows[0], hi: rows[0], exact: rows[0] };
  if (month >= rows[rows.length - 1].month)
    return { lo: rows[rows.length - 1], hi: rows[rows.length - 1], exact: rows[rows.length - 1] };
  let lo = rows[0];
  let hi = rows[rows.length - 1];
  for (let i = 0; i < rows.length - 1; i++) {
    if (rows[i].month <= month && rows[i + 1].month >= month) {
      lo = rows[i];
      hi = rows[i + 1];
      break;
    }
  }
  return { lo, hi };
}

export function interpolateLMS(
  rows: LMSRow[],
  month: number,
): { L: number; M: number; S: number } {
  const b = bracket(rows, month);
  if (b.exact) return { L: b.exact.L, M: b.exact.M, S: b.exact.S };
  const t = (month - b.lo.month) / (b.hi.month - b.lo.month);
  return {
    L: b.lo.L + t * (b.hi.L - b.lo.L),
    M: b.lo.M + t * (b.hi.M - b.lo.M),
    S: b.lo.S + t * (b.hi.S - b.lo.S),
  };
}

// WHO z-score from measurement using LMS method.
// z = ((X/M)^L − 1) / (L × S)  when L ≠ 0
// z = ln(X / M) / S             when L = 0
export function zScore(value: number, L: number, M: number, S: number): number {
  if (M <= 0 || S <= 0) return NaN;
  if (Math.abs(L) < 1e-9) return Math.log(value / M) / S;
  return (Math.pow(value / M, L) - 1) / (L * S);
}

// Measurement from z-score (inverse LMS).
// X = M × (1 + L × S × Z)^(1/L)  when L ≠ 0
// X = M × exp(S × Z)             when L = 0
export function valueFromZ(z: number, L: number, M: number, S: number): number {
  if (M <= 0 || S <= 0) return NaN;
  if (Math.abs(L) < 1e-9) return M * Math.exp(S * z);
  return M * Math.pow(1 + L * S * z, 1 / L);
}

// Standard normal CDF (z → percentile), using Abramowitz–Stegun 7.1.26 approximation.
function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t -
      0.284496736) *
      t +
      0.254829592) *
      t) *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

// Percentile (0–100) from z-score.
export function percentileFromZ(z: number): number {
  return normalCdf(z) * 100;
}

// z-score from percentile (0–100), using bisection on the normal CDF.
export function zFromPercentile(p: number): number {
  const pClamped = Math.min(Math.max(p / 100, 0.0001), 0.9999);
  let lo = -6;
  let hi = 6;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (normalCdf(mid) < pClamped) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// Assess a measurement against a reference: returns z-score, percentile, and classification.
export function assess(
  value: number,
  ref: Reference,
  month: number,
): {
  z: number;
  percentile: number;
  lms: { L: number; M: number; S: number };
  supported: boolean;
  classification?: string;
} {
  const { L, M, S } = interpolateLMS(ref.rows, month);
  const z = zScore(value, L, M, S);
  const percentile = percentileFromZ(z);
  const supported =
    month >= ref.supportedMonths[0] && month <= ref.supportedMonths[1];

  let classification: string | undefined;
  if (supported && Number.isFinite(z)) {
    if (z < -3) classification = "Severe wasting / very low (< −3 SD)";
    else if (z < -2) classification = "Moderate wasting / low (−2 to −3 SD)";
    else if (z <= 2) classification = "Normal (−2 to +2 SD)";
    else if (z <= 3) classification = "High (+2 to +3 SD)";
    else classification = "Very high (> +3 SD)";
  }

  return { z, percentile, lms: { L, M, S }, supported, classification };
}