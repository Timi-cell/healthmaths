import { type Formula } from "./formulas";
import { r } from "./units";

const LOG10_PI = Math.log(10);

const log10 = (x: number): number => Math.log(x) / LOG10_PI;

// Shared sex option ordering used across anthropometry formulas.
const SEX_OPTS = ["Male", "Female"];

const sexBase = (sexIndex: number): number =>
  sexIndex === 0 ? 50 : 45.5;

const inchesOverFiveFeet = (hCm: number): number => hCm / 2.54 - 60;

// ---------------------------------------------------------------------------
// Measurement recorders: these record a measured value and convert units.
// They perform no clinical calculation and return the entered measurement.
// ---------------------------------------------------------------------------

const measurementRecorder = (
  id: string,
  name: string,
  aliases: string,
  description: string,
  dimension: "mass" | "len" | "circ",
  defaultUnit: string,
  min: number,
  max: number,
  source: string,
): Formula => ({
  id,
  n: name,
   al: aliases,
  s: "General",
  d: description,
  src: source,
  lim: "Measurement record only. This records and unit-converts an entered value; it does not calculate a result or diagnose a condition.",
  math: {
    label: name,
    rhs: "Recorded measurement (unit conversion only)",
  },
  in: [
    {
      id: "value",
      l: name,
      d: dimension,
      min,
      max,
      u: defaultUnit,
    },
  ],
  out: dimension,
  dg: 1,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    const x = v.value;
    return {
      val: x,
      steps: [
        `${name} recorded = ${r(x, 1)} ${defaultUnit}`,
        "No calculation performed; this is a measurement record.",
      ],
      note: "Recorded measurement. Interpret against the appropriate reference range for the person's age, sex and population.",
    };
  },
});

// ---------------------------------------------------------------------------
// Computed anthropometric indices.
// ---------------------------------------------------------------------------

export const whr: Formula = {
  id: "whr",
  n: "Waist-to-hip ratio (WHR)",
  al: "waist hip ratio WHR central obesity fat distribution",
  s: "General",
  d: "Waist circumference divided by hip circumference. Screens for central (android) fat distribution and related cardiometabolic risk.",
  src: "WHO waist-hip ratio cut-offs; WHO STEPS surveillance manual",
  lim: "WHR is a screening index, not a diagnosis. Cut-offs vary by population and ethnicity; the commonly cited values below are not universal.",
  math: {
    label: "WHR",
    numerator: "Waist circumference (cm)",
    denominator: "Hip circumference (cm)",
  },
  in: [
    { id: "waist", l: "Waist circumference", d: "circ", min: 20, max: 250, u: "cm" },
    { id: "hip", l: "Hip circumference", d: "circ", min: 20, max: 250, u: "cm" },
  ],
  out: "ratio",
  dg: 3,
  departments: ["Nutrition", "Medicine", "Primary Care", "Endocrinology", "Anthropometry"],
  f: (v) => {
    const w = v.waist;
    const h = v.hip;
    if (h <= 0) return { err: "Hip circumference must be greater than zero." };
    const x = w / h;
    let note: string;
    if (x < 0.75) note = "Below the commonly cited lower reference range.";
    else if (x < 0.9) note = "Within the commonly cited lower-risk range for men.";
    else if (x < 1.0) note = "At or above 0.90: increased central-fat risk commonly cited for men (population-specific).";
    else note = "At or above 1.0: markedly increased central-fat risk; clinical assessment advised.";
    return {
      val: x,
      steps: [
        `WHR = waist ÷ hip = ${r(w, 1)} cm ÷ ${r(h, 1)} cm = ${r(x, 3)}`,
      ],
      note: `${note} Confirm the person's sex before applying sex-specific cut-offs; cut-offs are population-specific.`,
    };
  },
};

export const whtr: Formula = {
  id: "whtr",
  n: "Waist-to-height ratio (WHtR)",
  al: "waist height ratio WHtR waist-to-height central adiposity",
  s: "General",
  d: "Waist circumference divided by height. A simple index of central adiposity; a value of 0.5 or more is commonly associated with increased cardiometabolic risk.",
  src: "Browning LM et al. Waist-to-height ratio as a screening tool. Nutrition Research Reviews 2010; Ashwell M et al.",
  lim: "WHtR is a screening index, not a diagnosis. The 0.5 cut-off is evidence-based in many adult populations but is not universal; confirm against local guidance.",
  math: {
    label: "WHtR",
    numerator: "Waist circumference (cm)",
    denominator: "Height (cm)",
  },
  in: [
    { id: "waist", l: "Waist circumference", d: "circ", min: 20, max: 250, u: "cm" },
    { id: "height", l: "Height", d: "len", min: 50, max: 250, u: "cm" },
  ],
  out: "ratio",
  dg: 3,
  departments: ["Nutrition", "Medicine", "Primary Care", "Anthropometry"],
  f: (v) => {
    const waistCm = v.waist;
    const heightCm = v.height / 1;
    const x = waistCm / heightCm;
    return {
      val: x,
      steps: [
        `Height in centimetres = ${r(heightCm, 1)} cm`,
        `WHtR = waist ÷ height = ${r(waistCm, 1)} cm ÷ ${r(heightCm, 1)} cm = ${r(x, 3)}`,
      ],
      note:
        x >= 0.5
          ? "At or above 0.5: increased cardiometabolic risk commonly cited (adults); not a diagnosis."
          : "Below 0.5: below the commonly cited increased-risk cut-off; interpret in context.",
    };
  },
};

export const ponderalIndex: Formula = {
  id: "ponderal-index",
  n: "Ponderal index",
  al: "ponderal index PI weight height cubed corpulence index",
  s: "General",
  d: "Weight divided by the cube of height. An index of leanness used in adults and newborns; less height-dependent than BMI in some populations.",
  src: "Rohrer H. Anthropometrische Vorgabe. 1921; standard ponderal index equation",
  lim: "Ponderal index is an index, not a diagnosis. There is no single universal cut-off; reference values differ between adults and neonates.",
  math: {
    label: "Ponderal index",
    numerator: "Weight (kg)",
    denominator: "Height (m)³",
  },
  in: [
    { id: "w", l: "Weight", d: "mass", min: 0.5, max: 500 },
    { id: "h", l: "Height", d: "len", min: 30, max: 250 },
  ],
  out: "pi",
  dg: 2,
  departments: ["Nutrition", "Medicine", "Neonatology", "Paediatrics", "Anthropometry"],
  f: (v) => {
    const hM = v.h / 100;
    const x = v.w / (hM * hM * hM);
    return {
      val: x,
      steps: [
        `Height in metres = ${r(v.h, 1)} cm ÷ 100 = ${r(hM, 2)} m`,
        `Height cubed = ${r(hM, 2)}³ = ${r(hM * hM * hM, 3)} m³`,
        `Ponderal index = ${r(v.w, 1)} kg ÷ ${r(hM * hM * hM, 3)} m³ = ${r(x, 2)} kg/m³`,
      ],
      note: "An index of relative leanness, not a diagnosis; reference ranges differ by age and population.",
    };
  },
};

export const bai: Formula = {
  id: "bai",
  n: "Body Adiposity Index (BAI)",
  al: "BAI body adiposity index hip height percentage body fat",
  s: "General",
  d: "Estimates percentage body fat from hip circumference and height. BAI does not require body weight.",
  src: "Bergman RN et al. A better index of body adiposity. Obesity 2011;19(5):1083–1089",
  lim: "BAI estimates % body fat but is not validated across all ethnicities and body types. It is an estimate, not a measured fat mass, and has no universal diagnostic cut-off.",
  math: {
    label: "BAI",
    rhs: "(Hip circumference ÷ Height^1.5) − 18",
  },
  in: [
    { id: "hip", l: "Hip circumference", d: "circ", min: 20, max: 250, u: "cm" },
    { id: "height", l: "Height", d: "len", min: 50, max: 250, u: "cm" },
  ],
  out: "pct",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Primary Care", "Anthropometry"],
  f: (v) => {
    const hM = v.height / 100;
    const x = v.hip / Math.pow(hM, 1.5) - 18;
    return {
      val: x,
      steps: [
        `Height in metres = ${r(v.height, 1)} cm ÷ 100 = ${r(hM, 2)} m`,
        `Height^1.5 = ${r(Math.pow(hM, 1.5), 3)}`,
        `BAI = (${r(v.hip, 1)} ÷ ${r(Math.pow(hM, 1.5), 3)}) − 18 = ${r(x, 1)} %`,
      ],
      note: "Estimated percentage of body fat, not a direct measurement. No universal diagnostic cut-off; interpret with population-specific evidence.",
    };
  },
};

export const absi: Formula = {
  id: "absi",
  n: "A Body Shape Index (ABSI)",
  al: "ABSI body shape index waist height weight mortality risk",
  s: "General",
  d: "Waist circumference adjusted for BMI and height. ABSI is an index of body shape associated with mortality risk in some cohorts.",
  src: "Krakauer NY, Krakauer JC. A new body shape index predicts mortality hazard independently of BMI. PLoS ONE 2012;7(7):e39504",
  lim: "ABSI is a research index, not a validated clinical diagnosis. It has no universally accepted risk cut-off and should not be used alone to classify risk.",
  math: {
    label: "ABSI",
    rhs: "Waist ÷ (BMI^(2/3) × √height)",
  },
  in: [
    { id: "waist", l: "Waist circumference", d: "circ", min: 20, max: 250, u: "cm" },
    { id: "weight", l: "Weight", d: "mass", min: 2, max: 500 },
    { id: "height", l: "Height", d: "len", min: 50, max: 250, u: "cm" },
  ],
  out: "ratio",
  dg: 4,
  departments: ["Nutrition", "Medicine", "Primary Care", "Public Health", "Anthropometry"],
  f: (v) => {
    const waistM = v.waist / 100;
    const hM = v.height / 100;
    const bmi = v.weight / (hM * hM);
    const denominator = Math.pow(bmi, 2 / 3) * Math.sqrt(hM);
    const x = waistM / denominator;
    return {
      val: x,
      steps: [
        `Waist in metres = ${r(v.waist, 1)} cm ÷ 100 = ${r(waistM, 3)} m`,
        `Height in metres = ${r(v.height, 1)} cm ÷ 100 = ${r(hM, 3)} m`,
        `BMI = ${r(v.weight, 1)} ÷ ${r(hM * hM, 3)} = ${r(bmi, 2)} kg/m²`,
        `BMI^(2/3) × √height = ${r(Math.pow(bmi, 2 / 3), 4)} × ${r(Math.sqrt(hM), 4)} = ${r(denominator, 4)}`,
        `ABSI = ${r(waistM, 3)} ÷ ${r(denominator, 4)} = ${r(x, 4)}`,
      ],
      note: "A body-shape index associated with mortality in some cohorts, not a diagnosis; no universal risk cut-off.",
    };
  },
};

export const bri: Formula = {
  id: "bri",
  n: "Body Roundness Index (BRI)",
  al: "BRI body roundness index waist height body fat distribution",
  s: "General",
  d: "Index of body roundness based on waist circumference and height. Higher values indicate rounder body shape; associated with cardiometabolic risk in some studies.",
  src: "Thomas DM et al. A body shape index (ABSI) and body roundness index (BRI). 2013; mathematical model of body roundness",
  lim: "BRI is an index, not a diagnosis. It estimates body roundness/shape and has no universal diagnostic risk cut-off.",
  math: {
    label: "BRI",
    rhs: "364.2 − 365.5 × √(1 − (waist² ÷ ((π/2)² × height²)))",
  },
  in: [
    { id: "waist", l: "Waist circumference", d: "circ", min: 20, max: 250, u: "cm" },
    { id: "height", l: "Height", d: "len", min: 50, max: 250, u: "cm" },
  ],
  out: "ratio",
  dg: 2,
  departments: ["Nutrition", "Medicine", "Primary Care", "Anthropometry"],
  f: (v) => {
    const waistM = v.waist / 100;
    const hM = v.height / 100;
    const inner = (waistM * waistM) / (((Math.PI / 2) ** 2) * (hM * hM));
    if (inner >= 1) return { err: "Waist circumference too large relative to height for this equation." };
    const x = 364.2 - 365.5 * Math.sqrt(1 - inner);
    return {
      val: x,
      steps: [
        `Waist in metres = ${r(v.waist, 1)} cm ÷ 100 = ${r(waistM, 3)} m`,
        `Height in metres = ${r(v.height, 1)} cm ÷ 100 = ${r(hM, 3)} m`,
        `BRI = 364.2 − 365.5 × √(1 − (${r(waistM, 3)}² ÷ (((π/2)²) × ${r(hM, 3)}²))) = ${r(x, 2)}`,
      ],
      note: "A body-roundness index, not a diagnosis; no universal risk cut-off. Interpret in clinical context.",
    };
  },
};

export const conicityIndex: Formula = {
  id: "conicity-index",
  n: "Conicity Index (CI)",
  al: "conicity index CI waist weight height body shape central obesity",
  s: "General",
  d: "Waist circumference relative to the circumference of a cylinder with the same weight and height (trunk modelled as a cylinder). Higher values indicate greater central adiposity.",
  src: "Valdez R et al. Anthropometry-based conicity index. Nutrition Research 1993; cylinder model of the trunk",
  lim: "Conicity index is an index, not a diagnosis. It has no universal diagnostic cut-off and should not be used alone to classify risk. The equation assumes a fixed body density for the cylinder model.",
  math: {
    label: "Conicity index",
    rhs: "Waist ÷ (200 × √(π × weight ÷ (1000 × height)))",
  },
  in: [
    { id: "waist", l: "Waist circumference", d: "circ", min: 20, max: 250, u: "cm" },
    { id: "weight", l: "Weight", d: "mass", min: 2, max: 500 },
    { id: "height", l: "Height", d: "len", min: 50, max: 250, u: "cm" },
  ],
  out: "ratio",
  dg: 3,
  departments: ["Nutrition", "Medicine", "Primary Care", "Anthropometry"],
  f: (v) => {
    const hM = v.height / 100;
    const denominator = 200 * Math.sqrt((Math.PI * v.weight) / (1000 * hM));
    const x = v.waist / denominator;
    return {
      val: x,
      steps: [
        `Height in metres = ${r(v.height, 1)} cm ÷ 100 = ${r(hM, 3)} m`,
        `Cylinder waist = 200 × √(π × ${r(v.weight, 1)} ÷ (1000 × ${r(hM, 3)})) = ${r(denominator, 2)} cm`,
        `Conicity index = ${r(v.waist, 1)} ÷ ${r(denominator, 2)} = ${r(x, 3)}`,
      ],
      note: "A body-shape index based on a cylinder model of the trunk, not a diagnosis; no universal risk cut-off.",
    };
  },
};

export const pbw: Formula = {
  id: "pbw",
  n: "Predicted body weight (PBW)",
  al: "predicted body weight PBW ARDS tidal volume height sex",
  s: "General",
  d: "Predicted body weight used to set ventilator tidal volumes in acute respiratory distress syndrome (ARDS). Based on height and sex.",
  src: "ARDSnet / Acute Respiratory Distress Syndrome Network; predicted body weight equation",
  lim: "PBW is a ventilatory-weight estimate, not a measure of ideal or healthy body weight. Use only for the intended clinical purpose (tidal volume setting).",
  math: {
    label: "PBW",
    rhs: "50 kg (male) or 45.5 kg (female) + 2.3 kg per inch over 5 feet",
  },
  in: [
    { id: "h", l: "Height", d: "len", min: 120, max: 250 },
    { id: "sex", l: "Equation", o: SEX_OPTS },
  ],
  out: "mass",
  dg: 1,
  departments: ["Intensive Care", "Respiratory Medicine", "Anaesthesia", "Anthropometry"],
  f: (v) => {
    const base = sexBase(v.sex);
    const inches = inchesOverFiveFeet(v.h);
    const value = base + 2.3 * inches;
    return {
      val: value,
      steps: [
        `Height above 5 feet = ${r(v.h, 1)} ÷ 2.54 − 60 = ${r(inches, 2)} inches`,
        `PBW = ${base} + 2.3 × ${r(inches, 2)} = ${r(value, 1)} kg`,
      ],
      note: "Predicted body weight for ventilator tidal-volume settings (ARDS); not a target or healthy body weight.",
    };
  },
};

// ---------------------------------------------------------------------------
// Body composition: skinfolds, Durnin–Womersley density, Siri conversion.
// ---------------------------------------------------------------------------

export const bicepsSkinfold = measurementRecorder(
  "biceps-skinfold",
  "Biceps skinfold",
  "biceps skinfold triceps skinfold thickness mm",
  "Vertical skinfold fold at the mid-biceps, recorded in millimetres.",
  "circ",
  "mm",
  1,
  100,
  "Durnin JVGA, Womersley J. Br J Nutr 1974;32:77 (measurement site).",
);

export const tricepsSkinfold = measurementRecorder(
  "triceps-skinfold",
  "Triceps skinfold",
  "triceps skinfold thickness mm upper arm",
  "Vertical skinfold fold midway between the acromion and olecranon, recorded in millimetres.",
  "circ",
  "mm",
  1,
  100,
  "Durnin JVGA, Womersley J. Br J Nutr 1974;32:77 (measurement site).",
);

export const subscapularSkinfold = measurementRecorder(
  "subscapular-skinfold",
  "Subscapular skinfold",
  "subscapular skinfold thickness mm scapula",
  "Diagonal skinfold fold just below the inferior angle of the scapula, recorded in millimetres.",
  "circ",
  "mm",
  1,
  100,
  "Durnin JVGA, Womersley J. Br J Nutr 1974;32:77 (measurement site).",
);

export const suprailiacSkinfold = measurementRecorder(
  "suprailiac-skinfold",
  "Suprailiac skinfold",
  "suprailiac skinfold thickness mm iliac crest",
  "Diagonal skinfold fold just above the iliac crest at the mid-axillary line, recorded in millimetres.",
  "circ",
  "mm",
  1,
  100,
  "Durnin JVGA, Womersley J. Br J Nutr 1974;32:77 (measurement site).",
);

export const skinfoldsSum: Formula = {
  id: "skinfolds-sum",
  n: "Sum of four skinfolds",
  al: "sum of skinfolds biceps triceps subscapular suprailiac Durnin Womersley",
  s: "General",
  d: "Sum of skinfold thickness at the four Durnin–Womersley sites: biceps, triceps, subscapular and suprailiac (all in millimetres).",
  src: "Durnin JVGA, Womersley J. Br J Nutr 1974;32:77",
  lim: "A raw measurement sum used as input to body-density equations; it is not a body-fat percentage by itself.",
  math: {
    label: "Σ4 skinfolds",
    rhs: "Biceps + triceps + subscapular + suprailiac",
  },
  in: [
    { id: "biceps", l: "Biceps skinfold", d: "mm", min: 1, max: 100 },
    { id: "triceps", l: "Triceps skinfold", d: "mm", min: 1, max: 100 },
    { id: "subscapular", l: "Subscapular skinfold", d: "mm", min: 1, max: 100 },
    { id: "suprailiac", l: "Suprailiac skinfold", d: "mm", min: 1, max: 100 },
  ],
  out: "mm",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    const sum = v.biceps + v.triceps + v.subscapular + v.suprailiac;
    return {
      val: sum,
      steps: [
        `Sum of four skinfolds = ${r(v.biceps, 1)} + ${r(v.triceps, 1)} + ${r(v.subscapular, 1)} + ${r(v.suprailiac, 1)} = ${r(sum, 1)} mm`,
      ],
      note: "Sum of biceps, triceps, subscapular and suprailiac skinfolds (mm). Use as input to a validated body-density equation matched to age and sex.",
    };
  },
};

export const mamc: Formula = {
  id: "mamc",
  n: "Mid-arm muscle circumference (MAMC)",
  al: "MAMC mid arm muscle circumference MUAC triceps muscle",
  s: "General",
  d: "Estimates arm muscle circumference from mid-upper arm circumference and triceps skinfold: MAMC = MUAC − π × triceps skinfold.",
  src: "Standard arm anthropometry equation; Durnin & Womersley measurement sites",
  lim: "An estimate of muscle circumference, not a direct measurement of muscle mass. Accuracy depends on precise MUAC and triceps skinfold measurement.",
  math: {
    label: "MAMC",
    rhs: "MUAC − π × triceps skinfold",
  },
  in: [
    { id: "muac", l: "Mid-upper arm circumference (MUAC)", d: "circ", min: 10, max: 80, u: "cm" },
    { id: "triceps", l: "Triceps skinfold", d: "mm", min: 1, max: 100 },
  ],
  out: "circ",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Paediatrics", "Anthropometry"],
  f: (v) => {
    const tricepsCm = v.triceps / 10;
    const value = v.muac - Math.PI * tricepsCm;
    if (value <= 0) return { err: "MAMC is not positive; check MUAC and triceps skinfold inputs." };
    return {
      val: value,
      steps: [
        `Triceps skinfold in centimetres = ${r(v.triceps, 1)} mm ÷ 10 = ${r(tricepsCm, 2)} cm`,
        `π × triceps skinfold = ${r(Math.PI, 3)} × ${r(tricepsCm, 2)} = ${r(Math.PI * tricepsCm, 2)} cm`,
        `MAMC = ${r(v.muac, 1)} − ${r(Math.PI * tricepsCm, 2)} = ${r(value, 1)} cm`,
      ],
      note: "Estimated muscle circumference, not a direct measurement of muscle mass.",
    };
  },
};

export const mama: Formula = {
  id: "mama",
  n: "Mid-arm muscle area (MAMA)",
  al: "MAMA mid arm muscle area MAMC muscle area",
  s: "General",
  d: "Estimates mid-arm muscle area from MAMC: MAMA = MAMC² ÷ (4π). Uses the circular cross-section assumption; method and limitations documented below.",
  src: "Standard arm anthropometry; Heymsfield SB et al. Human body composition",
  lim: "MAMA assumes the arm is a circular cylinder and overestimates muscle in obesity. It is an estimate, not a direct measurement of muscle area.",
  math: {
    label: "MAMA",
    rhs: "MAMC² ÷ (4π)",
  },
  in: [
    { id: "mamc", l: "Mid-arm muscle circumference (MAMC)", d: "circ", min: 5, max: 80, u: "cm" },
  ],
  out: "cm2",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    const value = (v.mamc * v.mamc) / (4 * Math.PI);
    return {
      val: value,
      steps: [
        `MAMC² = ${r(v.mamc, 1)}² = ${r(v.mamc * v.mamc, 2)} cm²`,
        `MAMA = ${r(v.mamc * v.mamc, 2)} ÷ (4 × π) = ${r(value, 1)} cm²`,
      ],
      note: "Assumes a circular arm cross-section; an estimate that can overestimate muscle area in obesity.",
    };
  },
};

// Durnin–Womersley (1974) body-density equations.
// Age bands (years) → [men intercept, men slope, women intercept, women slope].
// D = intercept − slope × log10(sum of 4 skinfolds in mm). Adults only (≥ 18).
const DURNIN_WOMERSLEY: Record<string, [number, number, number, number]> = {
  "18-19": [1.162, 0.063, 1.1549, 0.0678],
  "20-29": [1.1631, 0.0632, 1.1599, 0.0717],
  "30-39": [1.1422, 0.0544, 1.1423, 0.0632],
  "40-49": [1.162, 0.07, 1.1333, 0.0612],
  "50+": [1.1715, 0.0779, 1.1339, 0.0645],
};

const durninBand = (ageYears: number): string => {
  if (ageYears < 18) return "unsupported";
  if (ageYears <= 19) return "18-19";
  if (ageYears <= 29) return "20-29";
  if (ageYears <= 39) return "30-39";
  if (ageYears <= 49) return "40-49";
  return "50+";
};

export const bodyDensity: Formula = {
  id: "body-density",
  n: "Body density (Durnin–Womersley)",
  al: "body density Durnin Womersley skinfold sum age sex four site",
  s: "General",
  d: "Estimates body density (g/mL) from the sum of four skinfolds (biceps, triceps, subscapular, suprailiac), using age- and sex-specific Durnin–Womersley equations. Adults only (≥ 18 years).",
  src: "Durnin JVGA, Womersley J. Body fat assessed from total body density and its estimation from skinfold thickness. Br J Nutr 1974;32:77",
  lim: "An estimate of body density, not a direct measurement of body fat. The Durnin–Womersley equations are adult equations (derived in people aged 16–72); do not apply them to children. Results are population-dependent and should be interpreted as an estimate.",
  math: {
    label: "Body density",
    rhs: "D = intercept − slope × log10(sum of 4 skinfolds)",
  },
  in: [
    { id: "age", l: "Age", d: "yr", min: 18, max: 100 },
    { id: "sex", l: "Sex used by the equation", o: SEX_OPTS },
    { id: "sum4", l: "Sum of four skinfolds", d: "mm", min: 4, max: 200 },
  ],
  out: "density",
  dg: 4,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    if (v.age < 18) {
      return {
        err: "Durnin–Womersley is an adult equation; it must not be applied to children under 18.",
      };
    }
    const band = durninBand(v.age);
    const [mi, ms, wi, ws] = DURNIN_WOMERSLEY[band];
    const intercept = v.sex === 0 ? mi : wi;
    const slope = v.sex === 0 ? ms : ws;
    const L = log10(v.sum4);
    const value = intercept - slope * L;
    if (!Number.isFinite(value) || value <= 0) {
      return { err: "Body density could not be computed from the entered skinfold sum." };
    }
    return {
      val: value,
      steps: [
        `Age band = ${band}; sex = ${SEX_OPTS[v.sex]}`,
        `L = log10(sum of four skinfolds) = log10(${r(v.sum4, 1)}) = ${r(L, 4)}`,
        `Body density D = ${r(intercept, 4)} − ${r(slope, 4)} × ${r(L, 4)} = ${r(value, 4)} g/mL`,
      ],
      note: "Estimated body density (g/mL), not body fat. Convert to % body fat with a documented equation (e.g. Siri). Adult equation only; do not use in children.",
    };
  },
};

export const bodyFatPercent: Formula = {
  id: "body-fat-percent",
  n: "Body fat percentage (Siri)",
  al: "body fat percentage Siri density body density percent fat",
  s: "General",
  d: "Converts body density to percentage body fat using the Siri equation: %BF = (4.95 ÷ density − 4.50) × 100. An estimate, not a direct measurement of fat mass.",
  src: "Siri WE. Body composition from fluid space and density. 1961",
  lim: "The Siri equation assumes constant densities of fat and fat-free mass; it is an estimate and can be inaccurate in some populations and at extremes of body fat. Not a clinical diagnosis.",
  math: {
    label: "Body fat % (Siri)",
    rhs: "(4.95 ÷ body density − 4.50) × 100",
  },
  in: [
    { id: "density", l: "Body density", d: "density", min: 0.9, max: 1.2 },
  ],
  out: "pct",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    const value = (4.95 / v.density - 4.5) * 100;
    if (!Number.isFinite(value)) return { err: "Invalid body density." };
    return {
      val: value,
      steps: [
        `4.95 ÷ density = 4.95 ÷ ${r(v.density, 4)} = ${r(4.95 / v.density, 3)}`,
        `%BF = (${r(4.95 / v.density, 3)} − 4.50) × 100 = ${r(value, 1)} %`,
      ],
      note: "Estimated percentage of body fat using the Siri equation; an estimate, not a direct measurement of body fat.",
    };
  },
};

export const fatMass: Formula = {
  id: "fat-mass",
  n: "Fat mass",
  al: "fat mass body weight body fat percentage",
  s: "General",
  d: "Fat mass = body weight × body fat percentage ÷ 100.",
  src: "Standard body-composition equation",
  lim: "Depends on the accuracy of the entered body-fat percentage estimate. Not a direct measurement of fat mass.",
  math: {
    label: "Fat mass",
    rhs: "Weight × body fat % ÷ 100",
  },
  in: [
    { id: "weight", l: "Body weight", d: "mass", min: 0.5, max: 500 },
    { id: "bodyFat", l: "Body fat percentage", d: "pct", min: 0, max: 60 },
  ],
  out: "mass",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    const value = (v.weight * v.bodyFat) / 100;
    return {
      val: value,
      steps: [
        `Fat mass = ${r(v.weight, 1)} × ${r(v.bodyFat, 1)} ÷ 100 = ${r(value, 1)} kg`,
      ],
      note: "Calculated from an estimated body-fat percentage; not a direct measurement.",
    };
  },
};

export const fatFreeMass: Formula = {
  id: "fat-free-mass",
  n: "Fat-free mass (lean mass)",
  al: "fat free mass FFM lean mass body weight fat mass",
  s: "General",
  d: "Fat-free mass = body weight − fat mass.",
  src: "Standard body-composition equation",
  lim: "Depends on the accuracy of the entered fat mass. Not a direct measurement of lean mass.",
  math: {
    label: "Fat-free mass",
    rhs: "Weight − fat mass",
  },
  in: [
    { id: "weight", l: "Body weight", d: "mass", min: 0.5, max: 500 },
    { id: "fatMass", l: "Fat mass", d: "mass", min: 0, max: 300 },
  ],
  out: "mass",
  dg: 1,
  departments: ["Nutrition", "Medicine", "Anthropometry"],
  f: (v) => {
    const value = v.weight - v.fatMass;
    if (value < 0) return { err: "Fat mass cannot exceed body weight." };
    return {
      val: value,
      steps: [
        `Fat-free mass = ${r(v.weight, 1)} − ${r(v.fatMass, 1)} = ${r(value, 1)} kg`,
      ],
      note: "Calculated from body weight and fat mass; not a direct measurement of lean mass.",
    };
  },
};

// ---------------------------------------------------------------------------
// Pack export and optional gauge zones.
// ---------------------------------------------------------------------------

export const anthropometry: Formula[] = [
  measurementRecorder(
    "weight-measure",
    "Weight measurement",
    "weight mass kg lb body weight measurement",
    "Record a body weight with unit conversion. No calculation is performed.",
    "mass",
    "kg",
    0.1,
    500,
    "Measurement record; unit conversion only.",
  ),
  measurementRecorder(
    "height-measure",
    "Height/length measurement",
    "height length cm m measurement recumbent standing",
    "Record a height or length with unit conversion. No calculation is performed.",
    "len",
    "cm",
    10,
    250,
    "Measurement record; unit conversion only.",
  ),
  measurementRecorder(
    "waist-circumference",
    "Waist circumference",
    "waist circumference cm measurement central adiposity",
    "Record a waist circumference with unit conversion. No calculation is performed.",
    "circ",
    "cm",
    10,
    250,
    "Measurement record; unit conversion only.",
  ),
  measurementRecorder(
    "hip-circumference",
    "Hip circumference",
    "hip circumference cm measurement",
    "Record a hip circumference with unit conversion. No calculation is performed.",
    "circ",
    "cm",
    10,
    250,
    "Measurement record; unit conversion only.",
  ),
  measurementRecorder(
    "muac-measure",
    "Mid-upper arm circumference (MUAC)",
    "MUAC mid upper arm circumference cm measurement nutrition",
    "Record a mid-upper arm circumference with unit conversion. No calculation is performed.",
    "circ",
    "cm",
    5,
    80,
    "Measurement record; unit conversion only.",
  ),
  measurementRecorder(
    "head-circumference",
    "Head circumference",
    "head circumference cm measurement occipitofrontal",
    "Record a head circumference with unit conversion. No calculation is performed.",
    "circ",
    "cm",
    10,
    80,
    "Measurement record; unit conversion only.",
  ),
  measurementRecorder(
    "calf-circumference",
    "Calf circumference",
    "calf circumference cm measurement sarcopenia older adult",
    "Record a calf circumference with unit conversion. No calculation is performed.",
    "circ",
    "cm",
    10,
    80,
    "Measurement record; unit conversion only.",
  ),
  whr,
  whtr,
  ponderalIndex,
  bai,
  absi,
  bri,
  conicityIndex,
  pbw,
  bicepsSkinfold,
  tricepsSkinfold,
  subscapularSkinfold,
  suprailiacSkinfold,
  skinfoldsSum,
  mamc,
  mama,
  bodyDensity,
  bodyFatPercent,
  fatMass,
  fatFreeMass,
];

export const anthropometryZG: Record<string, { min: number; max: number; z: [number, string][] }> = {
  "body-fat-percent": {
    min: 5,
    max: 55,
    z: [
      [15, "r"],   // low essential-fat range indicator (sex-dependent; shown as indicative)
      [25, "g"],
      [35, "a"],
      [55, "r"],
    ],
  },
};
