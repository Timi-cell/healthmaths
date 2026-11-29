import { type Formula } from "../formulas";
import { r } from "../units";
import { assess } from "./lms";
import { findReference } from "./who";

const SEX_OPTS: string[] = ["Male", "Female"];

const monthsInput = (min: number, max: number) => ({
  id: "ageMonths",
  l: "Age (years)",
  d: "yr",
  min,
  max,
});

const sexInput = () => ({
  id: "sex",
  l: "Sex",
  o: SEX_OPTS,
});

// ---------------------------------------------------------------------------
// Weight-for-age z-score (WHO 0–24 months)
// ---------------------------------------------------------------------------

export const pedsWfaZ: Formula = {
  id: "peds-wfa-z",
  n: "Weight-for-age z-score (WHO 0–24 months)",
  al: "weight for age z score WHO paediatric growth child",
  s: "Paediatrics",
  d: "WHO weight-for-age z-score and percentile for children birth to 24 months, using the WHO Child Growth Standards LMS method.",
  src: "WHO Child Growth Standards, weight-for-age, birth to 24 months (CDC-hosted LMS data).",
  lim: "Supported for ages 0–24 months only. Outside this range the result is marked unsupported. Use clinical judgment alongside growth charts.",
  math: {
    label: "Weight-for-age z-score",
    rhs: "((weight / M)^L − 1) / (L × S), or ln(weight / M) / S when L = 0",
  },
  in: [
    monthsInput(0, 2),
    sexInput(),
    { id: "weight", l: "Weight", d: "mass", min: 0.5, max: 30, u: "kg" },
  ],
  out: "ratio",
  dg: 2,
  departments: ["Paediatrics", "Nutrition", "Medicine"],
  f: (v) => {
    const ref = findReference("weight-for-age", v.sex === 0 ? "male" : "female");
    if (!ref) return { err: "Reference dataset not available." };
    const result = assess(v.weight, ref, v.ageMonths * 12);
    if (!result.supported)
      return { err: `Age ${(v.ageMonths * 12).toFixed(0)} months is outside the supported range (0–24 months).` };
    return {
      val: result.z,
      steps: [
        `Reference: ${ref.name}`,
        `Age = ${(v.ageMonths * 12).toFixed(0)} months`,
        `L = ${r(result.lms.L, 4)}, M = ${r(result.lms.M, 3)}, S = ${r(result.lms.S, 4)}`,
        `z-score = ${r(result.z, 2)}`,
        `Percentile = ${r(result.percentile, 1)}th`,
      ],
      note: `${result.classification}. Percentile: ${r(result.percentile, 1)}th.`,
    };
  },
};

// ---------------------------------------------------------------------------
// Length-for-age z-score (WHO 0–24 months)
// ---------------------------------------------------------------------------

export const pedsLfaZ: Formula = {
  id: "peds-lfa-z",
  n: "Length-for-age z-score (WHO 0–24 months)",
  al: "length for age z score WHO paediatric growth child stunting",
  s: "Paediatrics",
  d: "WHO length-for-age z-score and percentile for children birth to 24 months, using the WHO Child Growth Standards LMS method.",
  src: "WHO Child Growth Standards, length-for-age, birth to 24 months (CDC-hosted LMS data).",
  lim: "Supported for ages 0–24 months only. Outside this range the result is marked unsupported. Use clinical judgment alongside growth charts.",
  math: {
    label: "Length-for-age z-score",
    rhs: "((length / M)^L − 1) / (L × S), or ln(length / M) / S when L = 0",
  },
  in: [
    monthsInput(0, 2),
    sexInput(),
    { id: "length", l: "Length/height", d: "len", min: 30, max: 100, u: "cm" },
  ],
  out: "ratio",
  dg: 2,
  departments: ["Paediatrics", "Nutrition", "Medicine"],
  f: (v) => {
    const ref = findReference("length-for-age", v.sex === 0 ? "male" : "female");
    if (!ref) return { err: "Reference dataset not available." };
    const result = assess(v.length, ref, v.ageMonths * 12);
    if (!result.supported)
      return { err: `Age ${(v.ageMonths * 12).toFixed(0)} months is outside the supported range (0–24 months).` };
    return {
      val: result.z,
      steps: [
        `Reference: ${ref.name}`,
        `Age = ${(v.ageMonths * 12).toFixed(0)} months`,
        `L = ${r(result.lms.L, 4)}, M = ${r(result.lms.M, 3)}, S = ${r(result.lms.S, 4)}`,
        `z-score = ${r(result.z, 2)}`,
        `Percentile = ${r(result.percentile, 1)}th`,
      ],
      note: `${result.classification}. Percentile: ${r(result.percentile, 1)}th.`,
    };
  },
};

// ---------------------------------------------------------------------------
// MUAC nutritional screening (WHO 6–59 months)
// ---------------------------------------------------------------------------

export const pedsMUACScreen: Formula = {
  id: "peds-muac-screen",
  n: "MUAC nutritional screening (WHO 6–59 months)",
  al: "MUAC mid upper arm circumference severe acute malnutrition moderate acute malnutrition screening",
  s: "Paediatrics",
  d: "Mid-upper arm circumference (MUAC) nutritional screening for children 6–59 months. WHO cut-offs: ≥125 mm normal, 115–<125 mm moderate acute malnutrition (MAM), <115 mm severe acute malnutrition (SAM). Nutritional oedema classifies as SAM regardless of MUAC.",
  src: "WHO guideline: Updates on the management of severe acute malnutrition in infants and children, ISBN 9789240082830.",
  lim: "MUAC screening is for children aged 6–59 months only. Nutritional oedema always indicates SAM. Confirm with clinical assessment and weight-for-height/length where available.",
  math: {
    label: "MUAC classification",
    rhs: "WHO MUAC cut-offs: <115 mm SAM, 115–<125 mm MAM, ≥125 mm normal",
  },
  in: [
    { id: "ageMonths", l: "Age (months)", d: "yr", min: 0.5, max: 5, u: "years" },
    { id: "muac", l: "MUAC", d: "circ", min: 50, max: 200, u: "mm" },
    { id: "oedema", l: "Nutritional oedema", o: ["No", "Yes"] },
  ],
  out: "pts",
  dg: 0,
  departments: ["Paediatrics", "Nutrition", "Medicine"],
  f: (v) => {
    const ageMonths = v.ageMonths * 12;
    if (ageMonths < 6 || ageMonths > 59)
      return { err: `Age ${ageMonths.toFixed(0)} months is outside the MUAC screening range (6–59 months).` };
    const muacMm = v.muac;
    let classification: string;
    if (v.oedema === 1) {
      classification = "SAM — Severe acute malnutrition (nutritional oedema)";
    } else if (muacMm < 115) {
      classification = "SAM — Severe acute malnutrition (MUAC < 115 mm)";
    } else if (muacMm < 125) {
      classification = "MAM — Moderate acute malnutrition (MUAC 115–<125 mm)";
    } else {
      classification = "Normal — MUAC ≥ 125 mm";
    }
    return {
      val: v.oedema === 1 ? 2 : muacMm < 115 ? 2 : muacMm < 125 ? 1 : 0,
      steps: [
        `Age = ${ageMonths.toFixed(0)} months (within 6–59 month screening range)`,
        `MUAC = ${r(muacMm / 10, 1)} cm (${muacMm} mm)`,
        `Nutritional oedema = ${SEX_OPTS[v.oedema]}`,
        `Classification: ${classification}`,
      ],
      note: `${classification}. Refer to local acute malnutrition management protocol.`,
    };
  },
};
