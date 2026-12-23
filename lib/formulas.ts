import { r } from "./units";
import { cardio, cardioZG, cardioIC, cardioHU } from "./cardio";
import { anthropometry, anthropometryZG } from "./anthropometry";
import { pedsLfaZ, pedsMUACScreen, pedsWfaZ } from "./pediatrics/formulas";
import { physicalActivity } from "./physicalActivity";

export type V = Record<string, number>;
export type ResultStage = {
  code: string;
  range: string;
  interpretation: string;
  active?: boolean;
};
export type ResultBlock =
  | { type: "text"; title: string; text: string }
  | { type: "stages"; title: string; items: ResultStage[] };
export type Result =
  | { val: number; steps: string[]; note?: string; blocks?: ResultBlock[] }
  | { err: string };
export type Input = {
  id: string;
  l: string;
  d?: string;
  min?: number;
  max?: number;
  u?: string;
  o?: string[];
  type?: "date";
};
export type FormulaMath = {
  label: string;
  rhs?: string;
  prefix?: string;
  suffix?: string;
  numerator?: string;
  denominator?: string;
  radical?: boolean;
};
export type Formula = {
  id: string;
  n: string;
  al: string;
  s: string;
  systems?: string[];
  d: string;
  src: string;
  lim?: string;
  in: Input[];
  out: string;
  dg?: number;
  math?: FormulaMath;
  more?: string | string[];
  departments?: string[];
  kind?: "outcome-measure";
  f: (v: V) => Result;
};

export const GFR_STAGES = [
  {
    code: "G1",
    range: "≥90",
    interpretation: "Normal or high",
    min: 90,
    max: Infinity,
  },
  {
    code: "G2",
    range: "60–89",
    interpretation: "Mildly decreased",
    min: 60,
    max: 90,
  },
  {
    code: "G3a",
    range: "45–59",
    interpretation: "Mildly to moderately decreased",
    min: 45,
    max: 60,
  },
  {
    code: "G3b",
    range: "30–44",
    interpretation: "Moderately to severely decreased",
    min: 30,
    max: 45,
  },
  {
    code: "G4",
    range: "15–29",
    interpretation: "Severely decreased",
    min: 15,
    max: 30,
  },
  {
    code: "G5",
    range: "<15",
    interpretation: "Kidney failure",
    min: 0,
    max: 15,
  },
] as const;

export const PCV_REFERENCE = {
  male: {
    label: "Adult male",
    pcv: [41, 53],
    haemoglobin: [13.0, 17.0],
  },
  female: {
    label: "Adult female",
    pcv: [36, 46],
    haemoglobin: [12.0, 15.0],
  },
} as const;

export const WHO_HB_ADULT = {
  nonPregnantWomen: {
    noAnaemia: 12.0,
    mild: [11.0, 11.9],
    moderate: [8.0, 10.9],
    severeBelow: 8.0,
  },
  men: {
    noAnaemia: 13.0,
    mild: [11.0, 12.9],
    moderate: [8.0, 10.9],
    severeBelow: 8.0,
  },
} as const;

export function gfrStageFor(value: number) {
  return (
    GFR_STAGES.find((stage) => value >= stage.min && value < stage.max) ??
    GFR_STAGES[GFR_STAGES.length - 1]
  );
}

export function gfrResultBlocks(value: number): ResultBlock[] {
  const current = gfrStageFor(value);
  return [
    { type: "text", title: "GFR Category", text: current.code },
    {
      type: "text",
      title: "Interpretation",
      text: current.interpretation,
    },
    {
      type: "stages",
      title: "GFR Stage Breakdown",
      items: GFR_STAGES.map((stage) => ({
        code: stage.code,
        range: stage.range,
        interpretation: stage.interpretation,
        active: stage.code === current.code,
      })),
    },
    {
      type: "text",
      title: "Clinical context",
      text: "GFR categories describe the level of kidney function; they do not independently establish a diagnosis of chronic kidney disease. CKD requires kidney abnormalities or markers of kidney damage persisting for at least three months. G1 and G2 alone do not establish CKD in the absence of other evidence of kidney damage. Albuminuria and the clinical context are important when assessing CKD. An isolated eGFR result should not be treated as a complete diagnosis.",
    },
  ];
}

export type AdultHbPopulation = "nonPregnantWomen" | "men";

export function classifyAdultHb(
  value: number,
  population: AdultHbPopulation,
): "No anaemia" | "Mild anaemia" | "Moderate anaemia" | "Severe anaemia" {
  const thresholds = WHO_HB_ADULT[population];
  if (value >= thresholds.noAnaemia) return "No anaemia";
  if (value >= thresholds.mild[0]) return "Mild anaemia";
  if (value >= thresholds.moderate[0]) return "Moderate anaemia";
  return "Severe anaemia";
}

// The formula registry: add a new calculator by adding one object here.
export const F: Formula[] = [
  {
    id: "bmi",
    n: "Body mass index (BMI)",
    al: "bmi obesity weight height quetelet",
    s: "General",
    d: "Weight relative to height. A quick screen for under- and overweight in adults.",
    src: "WHO adult BMI classification",
    lim: "For adults only. It does not separate muscle from fat, and some populations use different cut-offs.",
    math: {
      label: "BMI",
      numerator: "Weight (kg)",
      denominator: "Height (m)²",
    },
    in: [
      { id: "w", l: "Weight", d: "mass", min: 2, max: 500 },
      { id: "h", l: "Height", d: "len", min: 50, max: 250 },
    ],
    out: "idx",
    f: (v) => {
      const m = v.h / 100,
        b = v.w / (m * m);
      return {
        val: b,
        steps: [
          `Height in metres = ${r(v.h, 1)} cm ÷ 100 = ${r(m, 2)} m`,
          `BMI = weight ÷ height² = ${r(v.w, 1)} ÷ ${r(m * m, 3)}`,
          `BMI = ${r(b, 1)} kg/m²`,
        ],
        note:
          b < 18.5
            ? "Underweight (below 18.5)"
            : b < 25
              ? "Normal range (18.5 to 24.9)"
              : b < 30
                ? "Overweight (25 to 29.9)"
                : "Obese (30 or above)",
      };
    },
  },
  {
    id: "bsa",
    n: "Body surface area (Mosteller)",
    al: "bsa chemotherapy dosing surface area",
    s: "General",
    d: "Surface area of the body, used to scale drug doses such as chemotherapy.",
    src: "Mosteller RD. N Engl J Med 1987",
    math: {
      label: "BSA",
      numerator: "Height (cm) × Weight (kg)",
      denominator: "3600",
      radical: true,
    },
    in: [
      { id: "w", l: "Weight", d: "mass", min: 2, max: 500 },
      { id: "h", l: "Height", d: "len", min: 30, max: 250 },
    ],
    out: "area",
    dg: 2,
    f: (v) => {
      const p = (v.h * v.w) / 3600,
        b = Math.sqrt(p);
      return {
        val: b,
        steps: [
          `Height × weight = ${r(v.h, 1)} × ${r(v.w, 1)} = ${r(v.h * v.w, 0)}`,
          `Divide by 3600 = ${r(p, 3)}`,
          `Square root = ${r(b, 2)} m²`,
        ],
      };
    },
  },
  {
    id: "map",
    n: "Mean arterial pressure (MAP)",
    al: "map blood pressure perfusion shock",
    s: "Haemodynamics",
    d: "Average pressure driving blood through the organs over one cardiac cycle.",
    src: "Standard physiological estimate",
    lim: "The one-third rule assumes a normal heart rate. It is less accurate in tachycardia.",
    math: { label: "MAP", rhs: "DBP + ⅓ × (SBP − DBP)" },
    in: [
      { id: "s", l: "Systolic BP", d: "press", min: 40, max: 300 },
      { id: "dd", l: "Diastolic BP", d: "press", min: 20, max: 200 },
    ],
    out: "press",
    f: (v) => {
      if (v.dd >= v.s) return { err: "Diastolic must be lower than systolic." };
      const m = v.dd + (v.s - v.dd) / 3;
      return {
        val: m,
        steps: [
          `Pulse pressure = ${r(v.s, 0)} − ${r(v.dd, 0)} = ${r(v.s - v.dd, 0)} mmHg`,
          `MAP = diastolic + ⅓ × pulse pressure`,
          `MAP = ${r(v.dd, 0)} + ${r((v.s - v.dd) / 3, 1)} = ${r(m, 0)} mmHg`,
        ],
        note:
          m < 65
            ? "Below 65 mmHg: organ perfusion may be at risk"
            : m <= 100
              ? "Within the usual target range"
              : "Above the usual range",
      };
    },
  },
  {
    id: "qtc",
    n: "Corrected QT (Bazett)",
    al: "qtc ecg qt interval arrhythmia",
    s: "ECG",
    d: "QT interval corrected for heart rate, to judge risk of arrhythmia.",
    src: "Bazett HC. Heart 1920",
    lim: "Bazett over-corrects at fast heart rates and under-corrects at slow ones. Consider another correction formula outside 60 to 100 bpm.",
    math: {
      label: "QTc",
      numerator: "QT interval",
      denominator: "√RR interval",
    },
    in: [
      { id: "qt", l: "QT interval", d: "time", min: 200, max: 800, u: "ms" },
      { id: "hr", l: "Heart rate", d: "bpm", min: 30, max: 220 },
    ],
    out: "time",
    f: (v) => {
      const rr = 60 / v.hr,
        q = v.qt / Math.sqrt(rr);
      return {
        val: q,
        steps: [
          `RR interval = 60 ÷ ${r(v.hr, 0)} = ${r(rr, 2)} s`,
          `QTc = QT ÷ √RR = ${r(v.qt, 0)} ÷ ${r(Math.sqrt(rr), 2)}`,
          `QTc = ${r(q, 0)} ms`,
        ],
        note:
          q < 450
            ? "Within normal limits"
            : q <= 470
              ? "Borderline (450 to 470 ms)"
              : "Prolonged (above 470 ms)",
      };
    },
  },
  {
    id: "pf",
    n: "PaO₂/FiO₂ ratio",
    al: "p/f ratio ards oxygenation hypoxaemia abg",
    s: "Respiratory",
    d: "Compares arterial oxygen with the oxygen fraction delivered. Used to grade lung injury.",
    src: "ARDS Definition Task Force, Berlin definition, JAMA 2012",
    lim: "The Berlin definition also needs PEEP of 5 cmH₂O or more and a compatible clinical picture.",
    math: {
      label: "P/F ratio",
      numerator: "PaO₂ (mmHg)",
      denominator: "FiO₂ (as a fraction)",
    },
    in: [
      { id: "pa", l: "PaO₂", d: "press", min: 10, max: 700 },
      { id: "fi", l: "FiO₂", d: "pct", min: 21, max: 100 },
    ],
    out: "ratio",
    f: (v) => {
      const x = v.pa / (v.fi / 100);
      return {
        val: x,
        steps: [
          `FiO₂ as a fraction = ${r(v.fi, 0)} ÷ 100 = ${r(v.fi / 100, 2)}`,
          `Ratio = PaO₂ ÷ FiO₂ = ${r(v.pa, 0)} ÷ ${r(v.fi / 100, 2)} = ${r(x, 0)} mmHg`,
        ],
        note:
          x > 300
            ? "Above 300: no ARDS-range impairment"
            : x > 200
              ? "200 to 300: mild range"
              : x > 100
                ? "100 to 200: moderate range"
                : "Below 100: severe range",
      };
    },
  },
  {
    id: "crcl",
    n: "Creatinine clearance (Cockcroft-Gault)",
    al: "cockcroft gault renal gfr kidney drug dosing creatinine",
    s: "Renal",
    d: "Estimates kidney function from serum creatinine. Commonly used to adjust drug doses.",
    src: "Cockcroft DW, Gault MH. Nephron 1976",
    lim: "Uses actual body weight; it can overestimate clearance in obesity and oedema. Not validated in unstable kidney function.",
    math: {
      label: "CrCl",
      numerator: "(140 − Age) × Weight (kg)",
      denominator: "72 × Serum creatinine (mg/dL)",
      rhs: "× 0.85 if female",
    },
    in: [
      { id: "a", l: "Age", d: "yr", min: 18, max: 110 },
      { id: "w", l: "Weight", d: "mass", min: 20, max: 300 },
      { id: "c", l: "Serum creatinine", d: "cr", min: 0.2, max: 20 },
      { id: "x", l: "Sex", o: ["Male", "Female"] },
    ],
    out: "crcl",
    f: (v) => {
      const fem = v.x === 1,
        n = (140 - v.a) * v.w,
        k = n / (72 * v.c),
        c = fem ? k * 0.85 : k;
      return {
        val: c,
        steps: [
          `(140 − age) × weight = (140 − ${r(v.a, 0)}) × ${r(v.w, 1)} = ${r(n, 0)}`,
          `Divide by 72 × creatinine = ${r(n, 0)} ÷ ${r(72 * v.c, 1)} = ${r(k, 1)}`,
          fem
            ? `Female: × 0.85 = ${r(c, 1)} mL/min`
            : `Male: no adjustment = ${r(c, 1)} mL/min`,
        ],
        note:
          c >= 90
            ? "90 or above: normal range"
            : c >= 60
              ? "60 to 89: mildly reduced"
              : c >= 30
                ? "30 to 59: moderately reduced"
                : c >= 15
                  ? "15 to 29: severely reduced"
                  : "Below 15: kidney failure range",
      };
    },
  },
  {
    id: "ag",
    n: "Anion gap",
    al: "anion gap acidosis metabolic sodium chloride bicarbonate",
    s: "Renal",
    d: "Helps sort metabolic acidosis into high and normal anion gap causes.",
    src: "Standard acid-base formula (without potassium)",
    math: { label: "Anion gap", rhs: "Na⁺ − (Cl⁻ + HCO₃⁻)" },
    in: [
      { id: "na", l: "Sodium", d: "mmol", min: 100, max: 180 },
      { id: "cl", l: "Chloride", d: "mmol", min: 60, max: 140 },
      { id: "hc", l: "Bicarbonate", d: "mmol", min: 2, max: 50 },
    ],
    out: "mmol",
    f: (v) => {
      const g = v.na - (v.cl + v.hc);
      return {
        val: g,
        steps: [
          `Chloride + bicarbonate = ${r(v.cl, 0)} + ${r(v.hc, 0)} = ${r(v.cl + v.hc, 0)}`,
          `Anion gap = sodium − ${r(v.cl + v.hc, 0)} = ${r(g, 0)} mmol/L`,
        ],
        note:
          g > 12
            ? "Above the typical 8 to 12 range. Lab ranges vary."
            : g < 8
              ? "Below the typical 8 to 12 range. Lab ranges vary."
              : "Within the typical 8 to 12 range. Lab ranges vary.",
      };
    },
  },
  {
    id: "cca",
    n: "Corrected calcium",
    al: "corrected calcium albumin hypocalcaemia hypercalcaemia",
    s: "Endocrine",
    d: "Adjusts total calcium for low albumin, which lowers the measured value.",
    src: "Payne RB et al. BMJ 1973",
    lim: "Less reliable in critical illness and with very low albumin. Ionised calcium is the gold standard.",
    math: { label: "Corrected Ca", rhs: "Measured Ca + 0.8 × (4.0 − Albumin)" },
    in: [
      { id: "ca", l: "Total calcium", d: "ca", min: 3, max: 20 },
      { id: "al", l: "Albumin", d: "alb", min: 0.5, max: 6 },
    ],
    out: "ca",
    dg: 2,
    f: (v) => {
      const c = v.ca + 0.8 * (4 - v.al);
      return {
        val: c,
        steps: [
          `Albumin deficit = 4.0 − ${r(v.al, 1)} = ${r(4 - v.al, 1)} g/dL`,
          `Correction = 0.8 × ${r(4 - v.al, 1)} = ${r(0.8 * (4 - v.al), 2)} mg/dL`,
          `Corrected Ca = ${r(v.ca, 2)} + ${r(0.8 * (4 - v.al), 2)} = ${r(c, 2)} mg/dL`,
        ],
        note:
          c < 8.5
            ? "Below 8.5 mg/dL: low"
            : c > 10.5
              ? "Above 10.5 mg/dL: high"
              : "Within the usual 8.5 to 10.5 mg/dL range",
      };
    },
  },

  {
    id: "fl",
    n: "Maintenance fluids (4-2-1 rule)",
    al: "fluids paediatric maintenance holliday segar iv",
    s: "Paediatrics",
    d: "Hourly maintenance IV fluid requirement for children using the Holliday–Segar 4-2-1 rule (excludes neonates and premature infants.)",
    src: "Holliday MA, Segar WE. Pediatrics 1957",
    math: {
      label: "4–2–1 rule",
      rhs: "4 mL/kg/hr (first 10 kg) + 2 mL/kg/hr (next 10 kg) + 1 mL/kg/hr (each kg above 20)",
    },
    in: [
      {
        id: "w",
        l: "Weight",
        d: "mass",
        min: 3,
        max: 60,
      },
    ],
    out: "rate",
    dg: 0,
    f: (v) => {
      const w = v.w;

      const calculatedRate =
        w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20);

      const h = Math.min(calculatedRate, 100);

      return {
        val: h,
        steps: [
          `First 10 kg at 4 mL/kg/hr, next 10 kg at 2, then 1 per kg after`,
          `Weight = ${r(w, 1)} kg`,
          `Calculated rate = ${r(calculatedRate, 0)} mL/hr`,
          calculatedRate > 100
            ? `Rate capped at 100 mL/hr for routine paediatric maintenance`
            : `Maintenance rate = ${r(h, 0)} mL/hr`,
        ],
      };
    },
  },

  {
    id: "parkland",
    n: "Parkland burn fluid estimate",
    al: "parkland formula burns resuscitation crystalloid total body surface area TBSA",
    s: "Integumentary",
    d: "Estimates the traditional first-24-hour crystalloid volume from body weight and burn size.",
    src: "Baxter CR, Shires T. Physiological response to crystalloid resuscitation of severe burns. Ann N Y Acad Sci. 1968;150(3):874–894. doi:10.1111/j.1749-6632.1968.tb14738.x",
    lim: "This historical estimate is not a fluid prescription. Use current burn-service/local guidance and titrate to clinical endpoints. Count the first 8 hours from the time of injury; children and special burn populations may need additional or different management.",
    in: [
      { id: "weight", l: "Body weight", d: "mass", min: 1, max: 500 },
      {
        id: "tbsa",
        l: "Burn size (% total body surface area)",
        d: "pct",
        min: 1,
        max: 100,
      },
    ],
    out: "vol",
    dg: 0,
    math: {
      label: "Traditional Parkland estimate",
      rhs: "4 mL × body weight (kg) × burn size (%TBSA)",
    },
    departments: ["Burns", "Emergency Medicine", "Surgery"],
    f: (v) => {
      const total = 4 * v.weight * v.tbsa;
      const half = total / 2;
      return {
        val: total,
        steps: [
          `First-24-hour estimate = 4 × ${r(v.weight, 1)} kg × ${r(v.tbsa, 1)} = ${r(total, 0)} mL`,
          `First half = ${r(half, 0)} mL over the first 8 hours from injury (${r(half / 8, 0)} mL per hour as an arithmetic estimate)`,
          `Second half = ${r(half, 0)} mL over the following 16 hours (${r(half / 16, 0)} mL per hour as an arithmetic estimate)`,
        ],
        note: "High-risk estimate: use a current burn protocol and clinical reassessment; do not use the calculated rates as an automatic order.",
      };
    },
  },
  {
    id: "pky",
    n: "Pack-Years (smoking)",
    al: "pack year pack-years smoking tobacco cigarettes copd lung cancer screening",
    s: "Respiratory",
    d: "A measure of lifetime cigarette exposure: packs smoked per day multiplied by years smoked. One pack-year is 20 cigarettes a day for one year.",
    src: "Standard definition (1 pack = 20 cigarettes)",
    lim: "If smoking intensity changed over time, calculate each period separately and add the results. Screening criteria vary by guideline, so check your local one.",
    math: {
      label: "Pack-years",
      numerator: "Cigarettes per day",
      denominator: "20",
      rhs: "× Years smoked",
    },
    in: [
      { id: "c", l: "Cigarettes smoked per day", d: "cpd", min: 1, max: 200 },
      { id: "y", l: "Years smoked", d: "yr", min: 0.1, max: 80 },
    ],
    out: "pky",
    dg: 1,
    f: (v) => {
      const packs = v.c / 20,
        x = packs * v.y;
      return {
        val: x,
        steps: [
          `Packs per day = cigarettes per day ÷ 20 = ${r(v.c, 1)} ÷ 20 = ${r(packs, 2)}`,
          `Pack-years = packs per day × years smoked = ${r(packs, 2)} × ${r(v.y, 1)} = ${r(x, 1)}`,
        ],
        note:
          x < 10
            ? "Under 10 pack-years"
            : x < 20
              ? "10 to 19 pack-years"
              : "20 or more pack-years: a common threshold for lung cancer screening eligibility (age and quit-time criteria also apply)",
      };
    },
  },
  {
    id: "edd",
    n: "Estimated due date (LMP)",
    al: "estimated due date pregnancy obstetrics lmp naegele gestation",
    s: "Reproductive",
    d: "Estimates a due date by adding 280 days to the first day of the last menstrual period.",
    src: "Naegele's rule",
    lim: "Assumes a 28-day cycle with ovulation around day 14. Early ultrasound dating or local obstetric guidance may be more appropriate.",
    in: [{ id: "lmp", l: "Click here to choose the first day of last menstrual period", type: "date" }],
    out: "date",
    math: { label: "Estimated due date", rhs: "First day of LMP + 280 days" },
    departments: ["Obstetrics & Gynaecology"],
    f: (v) => {
      const due = v.lmp + 280;
      const date = new Date(due * 86400000).toISOString().slice(0, 10);
      return {
        val: due,
        steps: [
          `LMP date = ${new Date(v.lmp * 86400000).toISOString().slice(0, 10)}`,
          `Estimated due date = LMP + 280 days = ${date}`,
        ],
      };
    },
  },
  {
    id: "gest-age",
    n: "Gestational age (LMP)",
    al: "gestational age pregnancy weeks days obstetrics lmp",
    s: "Reproductive",
    d: "Estimates gestational age from the first day of the last menstrual period.",
    src: "Standard obstetric dating convention",
    lim: "This estimate assumes the LMP is known and cycles are reasonably regular. Early ultrasound dating and local obstetric guidance may be more appropriate.",
    in: [{ id: "lmp", l: "Click here to choose the first day of last menstrual period", type: "date" }],
    out: "gestAge",
    dg: 2,
    math: {
      label: "Gestational age",
      numerator: "Current date − LMP date",
      denominator: "7 days",
    },
    departments: ["Obstetrics & Gynaecology"],
    f: (v) => {
      const today = Math.floor(Date.now() / 86400000);
      const days = today - v.lmp;
      if (days < 0)
        return {
          err: "The last menstrual period date cannot be in the future.",
        };
      const weeks = Math.floor(days / 7);
      const remainingDays = days % 7;
      return {
        val: days / 7,
        steps: [
          `Days since LMP = ${r(days, 0)} days`,
          `Completed weeks = ${weeks} weeks`,
          `Remaining days = ${remainingDays} days`,
          `Gestational age = ${weeks} weeks + ${remainingDays} days (${r(days / 7, 2)} weeks)`,
        ],
      };
    },
  },
  {
    id: "gcs",
    n: "Glasgow Coma Scale (GCS)",
    al: "glasgow coma scale gcs eye verbal motor neurology consciousness",
    s: "Nervous",
    d: "Adds eye, verbal and motor response scores to record a Glasgow Coma Scale total.",
    src: "Teasdale G, Jennett B. Lancet 1974",
    lim: "Record the E, V and M components as well as the total. Intubation, language barriers, sedation and other factors can make a component untestable; the score does not replace a neurological examination.",
    in: [
      {
        id: "e",
        l: "Eye response",
        o: ["1 — None", "2 — To pressure", "3 — To sound", "4 — Spontaneous"],
      },
      {
        id: "v",
        l: "Verbal response",
        o: [
          "1 — None",
          "2 — Incomprehensible",
          "3 — Inappropriate",
          "4 — Confused",
          "5 — Orientated",
        ],
      },
      {
        id: "m",
        l: "Motor response",
        o: [
          "1 — None",
          "2 — Extension",
          "3 — Abnormal flexion",
          "4 — Normal flexion",
          "5 — Localises",
          "6 — Obeys commands",
        ],
      },
    ],
    out: "pts",
    math: {
      label: "GCS",
      rhs: "Eye response + Verbal response + Motor response",
    },
    departments: [
      "Neurology",
      "Emergency Medicine",
      "Intensive Care",
      "Surgery",
    ],
    f: (v) => {
      const eye = v.e + 1;
      const verbal = v.v + 1;
      const motor = v.m + 1;
      const score = eye + verbal + motor;
      return {
        val: score,
        steps: [
          `Eye response (E) = ${eye}`,
          `Verbal response (V) = ${verbal}`,
          `Motor response (M) = ${motor}`,
          `GCS = E + V + M = ${eye} + ${verbal} + ${motor} = ${score}`,
        ],
        note:
          score <= 8
            ? "Severe range (8 or less); interpret with the individual E, V and M responses and clinical context."
            : score <= 12
              ? "Moderate range (9 to 12); interpret with the individual E, V and M responses and clinical context."
              : "Mild range (13 to 15); interpret with the individual E, V and M responses and clinical context.",
      };
    },
  },
  {
    id: "phq2",
    n: "PHQ-2 depression screen",
    al: "phq2 phq-2 depression screening psychiatry mood",
    s: "Nervous",
    d: "Sums the two PHQ-2 frequency responses as a brief depression screen.",
    src: "Kroenke K, Spitzer RL, Williams JBW. Med Care 2003",
    lim: "A score of 3 or more is a positive screen, not a diagnosis. Follow local guidance for further assessment.",
    in: [
      {
        id: "i",
        l: "Little interest or pleasure in doing things",
        o: [
          "Not at all (0)",
          "Several days (1)",
          "More than half the days (2)",
          "Nearly every day (3)",
        ],
      },
      {
        id: "d",
        l: "Feeling down, depressed or hopeless",
        o: [
          "Not at all (0)",
          "Several days (1)",
          "More than half the days (2)",
          "Nearly every day (3)",
        ],
      },
    ],
    out: "pts",
    math: { label: "PHQ-2", rhs: "Response 1 + Response 2 (range 0–6)" },
    departments: ["Psychiatry", "Primary Care", "Medicine"],
    f: (v) => {
      const score = v.i + v.d;
      return {
        val: score,
        steps: [
          `Item 1 score = ${v.i}`,
          `Item 2 score = ${v.d}`,
          `PHQ-2 total = ${v.i} + ${v.d} = ${score} / 6`,
        ],
        note:
          score >= 3
            ? "Positive screen (3 or more): consider further assessment; this is not a diagnosis."
            : "Below the usual positive-screen threshold of 3; use clinical judgment if concerns remain.",
      };
    },
  },
  {
    id: "se",
    n: "Spherical equivalent (refraction)",
    al: "spherical equivalent sphere cylinder diopter ophthalmology refraction",
    s: "Ophthalmology",
    d: "Converts a sphere and cylinder refraction into a single spherical-equivalent value.",
    src: "Standard optometric calculation",
    lim: "This is a summary of refractive power, not a prescription recommendation. Clinical interpretation depends on the full refraction and examination.",
    in: [
      { id: "s", l: "Sphere", d: "diopter", min: -30, max: 30 },
      { id: "c", l: "Cylinder", d: "diopter", min: -30, max: 30 },
    ],
    out: "diopter",
    dg: 2,
    math: {
      label: "Spherical equivalent",
      prefix: "Sphere + ",
      numerator: "Cylinder",
      denominator: "2",
    },
    departments: ["Ophthalmology"],
    f: (v) => {
      const value = v.s + v.c / 2;
      return {
        val: value,
        steps: [
          `Half the cylinder = ${r(v.c, 2)} ÷ 2 = ${r(v.c / 2, 2)} D`,
          `Spherical equivalent = sphere + half cylinder = ${r(v.s, 2)} + ${r(v.c / 2, 2)} = ${r(value, 2)} D`,
        ],
      };
    },
  },
  {
    id: "tug",
    n: "Timed Up and Go (TUG)",
    al: "timed up and go tug physiotherapy mobility balance falls outcome measure",
    s: "Rehabilitation",
    d: "Records the time taken to stand, walk three metres, turn, return and sit.",
    src: "Podsiadlo D, Richardson S. J Am Geriatr Soc 1991",
    lim: "A time around 13.5 seconds has been studied as a fall-risk cut-off in community-dwelling older adults, but accuracy is limited and the threshold is not universal. Use the same protocol and clinical context when comparing results.",
    in: [{ id: "t", l: "TUG time", d: "sec", min: 0.1, max: 300 }],
    out: "sec",
    dg: 1,
    math: {
      label: "TUG score",
      rhs: "Time to complete the standardised test (seconds)",
    },
    kind: "outcome-measure",
    departments: ["Physiotherapy", "Rehabilitation Medicine"],
    more: [
      "The Timed Up and Go is a brief functional mobility test: the person rises from a chair, walks three metres, turns, walks back and sits down. The result is the elapsed time in seconds, so the test itself is an outcome measure rather than a multi-step arithmetic formula.",
      "Use a consistent chair, walkway, footwear, assistive device and instruction protocol on repeat testing. A single time should not be used alone to diagnose fall risk or determine treatment.",
    ],
    f: (v) => ({
      val: v.t,
      steps: [`TUG time = ${r(v.t, 1)} seconds`],
      note:
        v.t >= 13.5
          ? "At or above 13.5 seconds: a commonly studied cut-off in some older adult populations, not a diagnosis."
          : "Below 13.5 seconds; this does not by itself rule out mobility or fall risk.",
    }),
  },
  {
    id: "sixmwd",
    n: "Six-minute walk distance (6MWT)",
    al: "six minute walk test 6mwd distance physiotherapy rehabilitation outcome measure",
    s: "Rehabilitation",
    d: "Records the total distance covered during a standard six-minute walk test.",
    src: "ATS Committee on Proficiency Standards for Clinical Pulmonary Function Laboratories. Am J Respir Crit Care Med 2002",
    lim: "Use a consistent standardised corridor, instructions and encouragement. Distance is affected by age, height, weight, health and protocol; interpret change against the person's context and an appropriate reference.",
    in: [{ id: "d", l: "Distance walked", d: "walkDist", min: 0, max: 2000 }],
    out: "walkDist",
    dg: 0,
    math: { label: "6MWT distance", rhs: "Total distance walked in 6 minutes" },
    kind: "outcome-measure",
    departments: ["Physiotherapy", "Rehabilitation Medicine"],
    more: [
      "The six-minute walk test measures the distance a person can walk on a flat, straight course in six minutes. It is commonly used to assess functional exercise capacity, including in cardiopulmonary rehabilitation.",
      "This calculator records the measured distance and converts the displayed unit; it does not estimate a predicted value or diagnose a condition. Repeat testing should use the same protocol and be interpreted with symptoms and clinical context.",
    ],
    f: (v) => ({
      val: v.d,
      steps: [`6MWT distance = ${r(v.d, 0)} m`],
    }),
  },
  {
    id: "outcome-change",
    n: "Outcome measure change (%)",
    al: "physiotherapy outcome measure percent change rehabilitation score baseline follow-up",
    s: "Rehabilitation",
    d: "Calculates percentage improvement between baseline and follow-up scores when the scale direction is known.",
    src: "Percentage change calculation",
    lim: "Do not compare percentages across different instruments. A percentage change is not the same as a minimal clinically important difference; interpret against the specific measure and population.",
    in: [
      { id: "b", l: "Baseline score", d: "score", min: 0, max: 1000 },
      { id: "f", l: "Follow-up score", d: "score", min: 0, max: 1000 },
      {
        id: "direction",
        l: "Score direction",
        o: ["Lower score is better", "Higher score is better"],
      },
    ],
    out: "pct",
    dg: 1,
    math: {
      label: "Change (%)",
      numerator: "Improvement",
      denominator: "Baseline score",
      rhs: "× 100",
    },
    kind: "outcome-measure",
    departments: ["Physiotherapy", "Rehabilitation Medicine"],
    more: [
      "Outcome measures track a person's symptoms, activity or function over time. This calculator expresses the difference between two scores as a percentage of the baseline, with the direction setting used to label improvement as positive.",
      "It is suitable only when the scale has a meaningful numeric direction and a non-zero baseline. The value is not a minimal clinically important difference and does not replace validated interpretation guidance for a specific instrument.",
    ],
    f: (v) => {
      if (v.b <= 0)
        return {
          err: "Baseline score must be greater than zero to calculate percentage change.",
        };
      const improvement = v.direction === 0 ? v.b - v.f : v.f - v.b;
      const change = (improvement / v.b) * 100;
      return {
        val: change,
        steps: [
          `Improvement = ${v.direction === 0 ? "baseline − follow-up" : "follow-up − baseline"} = ${r(improvement, 2)}`,
          `Percentage change = (improvement ÷ baseline) × 100 = (${r(improvement, 2)} ÷ ${r(v.b, 2)}) × 100 = ${r(change, 1)}%`,
        ],
        note:
          change > 0
            ? "Positive value: improvement in the selected score direction."
            : change < 0
              ? "Negative value: worsening in the selected score direction."
              : "No change from baseline.",
      };
    },
  },
  {
    id: "gait-speed",
    n: "Gait speed",
    al: "gait speed walking velocity physiotherapy 10 metre walk test mobility",
    s: "Rehabilitation",
    d: "Calculates walking speed from the distance walked and elapsed time.",
    src: "Standard distance ÷ time calculation used with gait-speed assessments",
    lim: "Use a consistent protocol, including the timed distance, pace instructions and assistive device. Interpret against the relevant population and test protocol.",
    in: [
      {
        id: "d",
        l: "Timed walking distance",
        d: "walkDist",
        min: 0.1,
        max: 1000,
      },
      { id: "t", l: "Time taken", d: "sec", min: 0.1, max: 3600 },
    ],
    out: "vel",
    dg: 2,
    math: {
      label: "Gait speed",
      numerator: "Distance walked (m)",
      denominator: "Time (s)",
    },
    kind: "outcome-measure",
    departments: ["Physiotherapy", "Rehabilitation Medicine"],
    more: [
      "Gait speed is calculated by dividing the measured walking distance by the time taken. Record the protocol and whether the participant used their usual walking aid.",
      "The result is a functional measure, not a diagnosis. Compare repeat results using the same setup and interpret them in the person's clinical context.",
    ],
    f: (v) => {
      const speed = v.d / v.t;
      return {
        val: speed,
        steps: [
          `Gait speed = distance ÷ time`,
          `Gait speed = ${r(v.d, 2)} m ÷ ${r(v.t, 2)} s = ${r(speed, 2)} m/s`,
        ],
      };
    },
  },
  {
    id: "chair-stand-30",
    n: "30-second chair stand",
    al: "30 second chair stand test repetitions physiotherapy lower limb strength",
    s: "Rehabilitation",
    d: "Records the number of full stands completed during a standardised 30-second chair stand test.",
    src: "Jones CJ, Rikli RE, Beam WC. Research Quarterly for Exercise and Sport 1999",
    lim: "Use the standardised chair, instructions and safety precautions. Reference values depend on age, sex and protocol; the repetition count alone is not a diagnosis.",
    in: [
      { id: "reps", l: "Full stands completed", d: "count", min: 0, max: 100 },
    ],
    out: "count",
    dg: 0,
    math: {
      label: "30-second chair stand",
      rhs: "Number of full stands in 30 seconds",
    },
    kind: "outcome-measure",
    departments: ["Physiotherapy", "Rehabilitation Medicine"],
    more: [
      "Count each complete stand performed in 30 seconds using the standardised test protocol. Follow local guidance on chair height, arm position, pacing and safety.",
      "The result is a performance measure. Interpret it using appropriate age- and population-specific references rather than as a standalone diagnosis.",
    ],
    f: (v) => ({
      val: v.reps,
      steps: [`Completed stands = ${r(v.reps, 0)} repetitions in 30 seconds`],
    }),
  },
  {
    id: "ivdrip",
    n: "IV drip rate (drops/min)",
    al: "iv infusion drip rate drops per minute gtt nursing",
    s: "General",
    d: "Estimates a gravity infusion rate in drops per minute from volume, time and the giving set drop factor.",
    src: "Standard infusion-rate calculation",
    lim: "Use the drop factor printed on the specific giving set. This does not replace an infusion pump or local medication-safety checks.",
    in: [
      { id: "v", l: "Volume to infuse", d: "vol", min: 1, max: 10000 },
      { id: "t", l: "Infusion time", d: "min", min: 1, max: 100000 },
      {
        id: "g",
        l: "Giving set drop factor",
        o: ["10 gtt/mL", "15 gtt/mL", "20 gtt/mL", "60 gtt/mL"],
      },
    ],
    out: "gtt",
    dg: 0,
    math: {
      label: "Drip rate",
      numerator: "Volume (mL) × Drop factor (gtt/mL)",
      denominator: "Time (minutes)",
    },
    departments: ["Medicine", "Surgery", "Paediatrics", "Emergency Medicine"],
    f: (v) => {
      const dropFactor = [10, 15, 20, 60][v.g];
      const rate = (v.v * dropFactor) / v.t;
      return {
        val: rate,
        steps: [
          `Drop factor = ${dropFactor} gtt/mL`,
          `Drip rate = (volume × drop factor) ÷ time = (${r(v.v, 0)} × ${dropFactor}) ÷ ${r(v.t, 0)} = ${r(rate, 0)} gtt/min`,
        ],
      };
    },
  },
  {
    id: "egfr",
    n: "eGFR (CKD-EPI 2021 creatinine)",
    al: "egfr kidney function ckd epi 2021 renal creatinine",
    s: "Renal",
    d: "Estimates glomerular filtration rate from age, serum creatinine and sex using the 2021 CKD-EPI creatinine equation.",
    src: "Inker LA et al. N Engl J Med 2021",
    lim: "Not validated for acute changes in kidney function, pregnancy or every clinical context. Interpret with urine albumin, trend, body size and local guidance; it is not interchangeable with creatinine clearance for all drug dosing.",
    in: [
      { id: "a", l: "Age", d: "yr", min: 18, max: 120 },
      { id: "c", l: "Serum creatinine", d: "cr", min: 0.1, max: 20 },
      { id: "x", l: "Sex used by CKD-EPI equation", o: ["Female", "Male"] },
    ],
    out: "egfr",
    dg: 0,
    math: {
      label: "eGFR",
      rhs: "142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^−1.200 × 0.9938^Age × 1.012 (if female)",
    },
    departments: ["Medicine", "Nephrology"],
    more: "The 2021 CKD-EPI creatinine equation estimates eGFR in mL/min/1.73 m² without a race coefficient. The sex-specific constants are κ = 0.7 and α = −0.241 for females, and κ = 0.9 and α = −0.302 for males. eGFR is an estimate, not a direct measurement, and creatinine-based estimates can be misleading when kidney function is changing rapidly or muscle mass is atypical. Interpret with clinical context and current local guidance.",
    f: (v) => {
      if (!Number.isFinite(v.a) || !Number.isFinite(v.c) || v.a < 18)
        return { err: "This adult eGFR equation requires age 18 years or older." };
      const female = v.x === 0;
      const kappa = female ? 0.7 : 0.9;
      const alpha = female ? -0.241 : -0.302;
      const ratio = v.c / kappa;
      const value =
        142 *
        Math.min(ratio, 1) ** alpha *
        Math.max(ratio, 1) ** -1.2 *
        0.9938 ** v.a *
        (female ? 1.012 : 1);
      return {
        val: value,
        steps: [
          `κ = ${kappa}; α = ${alpha}; serum creatinine / κ = ${r(v.c, 2)} ÷ ${kappa} = ${r(ratio, 3)}`,
          `eGFR = 142 × min(${r(ratio, 3)}, 1)^${alpha} × max(${r(ratio, 3)}, 1)^−1.200 × 0.9938^${r(v.a, 0)}${female ? " × 1.012" : ""}`,
          `eGFR = ${r(value, 0)} mL/min/1.73 m²`,
        ],
        blocks: gfrResultBlocks(value),
      };
    },
  },
  {
    id: "pcv",
    n: "Packed cell volume (PCV) / haematocrit",
    al: "pcv packed cell volume haematocrit hematocrit anaemia anemia haemoglobin hemoglobin red cell count mcv",
    s: "Haematology",
    d: "Calculates packed cell volume (haematocrit) from the red blood cell count and mean corpuscular volume, with adult sex-specific interpretation.",
    src: "Standard PCV = RBC × MCV ÷ 10; WHO 2024 haemoglobin thresholds",
    lim: "Educational adult reference intervals only. The reporting laboratory's own reference interval should take precedence. PCV alone does not confirm anaemia or determine its cause; interpret with haemoglobin, RBC indices, clinical context and the full blood count.",
    in: [
      {
        id: "rbc",
        l: "Red blood cell count (RBC)",
        d: "rbc",
        min: 0.1,
        max: 10,
        u: "×10¹²/L",
      },
      {
        id: "mcv",
        l: "Mean corpuscular volume (MCV)",
        d: "mcv",
        min: 10,
        max: 200,
        u: "fL",
      },
      {
        id: "sex",
        l: "Sex for adult reference interval",
        o: ["Male", "Female"],
      },
    ],
    out: "pct",
    dg: 1,
    math: {
      label: "PCV",
      numerator: "RBC (×10¹²/L) × MCV (fL)",
      denominator: "10",
    },
    departments: ["Haematology", "Medicine"],
    more: [
      "PCV (packed cell volume), also called haematocrit, is the proportion of blood occupied by red cells. It is calculated from the red-cell count and mean corpuscular volume. It is not the same as haemoglobin and is not calculated here from haemoglobin.",
      "Adult reference intervals used for this educational interpretation: male PCV 41–53% and haemoglobin 13.0–17.0 g/dL; female PCV 36–46% and haemoglobin 12.0–15.0 g/dL. These are approximate adult reference intervals, not universal laboratory limits; the reporting laboratory's own reference interval should take precedence.",
      "WHO 2024 haemoglobin thresholds for adults aged 15–65 years (1 g/dL = 10 g/L): non-pregnant women — no anaemia ≥12.0 g/dL, mild anaemia 11.0–11.9 g/dL, moderate anaemia 8.0–10.9 g/dL, severe anaemia <8.0 g/dL; men — no anaemia ≥13.0 g/dL, mild anaemia 11.0–12.9 g/dL, moderate anaemia 8.0–10.9 g/dL, severe anaemia <8.0 g/dL.",
      "Pregnancy requires trimester-specific WHO cutoffs; do not apply non-pregnant female thresholds to pregnant users. Children and adolescents require age-specific thresholds; do not apply adult ranges to paediatric patients. WHO thresholds define anaemia but do not independently establish its cause, and PCV alone cannot determine the severity or cause of anaemia.",
    ],
    f: (v) => {
      if (
        !Number.isFinite(v.rbc) ||
        !Number.isFinite(v.mcv) ||
        v.rbc <= 0 ||
        v.mcv <= 0
      )
        return { err: "Enter valid red blood cell count and MCV values." };
      const value = (v.rbc * v.mcv) / 10;
      const reference = v.sex === 0 ? PCV_REFERENCE.male : PCV_REFERENCE.female;
      const [low, high] = reference.pcv;
      const status =
        value < low ? "Low PCV" : value > high ? "High PCV" : "Within reference range";
      const finding =
        value < low
          ? "below"
          : value > high
            ? "above"
            : "within";
      const implication =
        value < low
          ? "A low PCV may support suspicion of anaemia, but it does not confirm anaemia or its cause."
          : value > high
            ? "A high PCV may be seen with dehydration or a raised red-cell mass; interpret it with the clinical context and laboratory report."
            : "A PCV within the selected reference interval does not exclude anaemia or other red-cell disorders.";
      return {
        val: value,
        steps: [
          "PCV = (RBC × MCV) ÷ 10",
          `PCV = (${r(v.rbc, 2)} × ${r(v.mcv, 1)}) ÷ 10 = ${r(value, 1)}%`,
        ],
        note: `Classification: ${status} (${r(value, 1)}%). ${finding === "below" ? "Below" : finding === "above" ? "Above" : "Within"} the ${reference.label.toLowerCase()} reference interval of ${low}–${high}%. ${implication} Interpret with haemoglobin, RBC indices, clinical context and the laboratory report.`,
      };
    },
  },
  {
    id: "anemia-severity-pcv",
    n: "Anemia severity from PCV",
    al: "pcv anaemia anemia haemoglobin hemoglobin severity who",
    s: "Haematology",
    d: "Estimates haemoglobin from PCV and classifies anaemia severity using WHO 2024 adult thresholds.",
    src: "WHO 2024 haemoglobin thresholds for adults aged 15-65 years; PCV / 3 approximation",
    lim: "Educational estimation only. PCV is not haemoglobin; PCV / 3 is approximate. Use laboratory-measured haemoglobin for diagnosis. Adult non-pregnant thresholds; do not apply to pregnant women or children.",
    in: [
      { id: "pcv", l: "PCV (%)", d: "pct", min: 1, max: 75, u: "%" },
      { id: "sex", l: "Sex reference category", o: ["Male", "Female"] },
    ],
    out: "alb",
    dg: 1,
    math: { label: "Estimated Hb", numerator: "PCV (%)", denominator: "3" },
    departments: ["Haematology", "Medicine"],
    more: [
      "PCV is not the same measurement as haemoglobin. PCV / 3 is an approximate relationship that can vary with red cell size, hydration and other clinical factors.",
      "Anaemia severity should be determined using directly measured haemoglobin. The estimated classification does not identify the cause of anaemia.",
      "WHO thresholds apply to adults aged 15-65 years and non-pregnant women. Do not apply these adult thresholds to pregnant women or children.",
      "A normal estimated haemoglobin does not definitively exclude anaemia.",
    ],
    f: (v) => {
      if (!Number.isFinite(v.pcv) || v.pcv <= 0 || v.pcv > 75) {
        return { err: "Enter a valid PCV value greater than zero and within a plausible range." };
      }
      const hb = v.pcv / 3;
      const population = v.sex === 0 ? "men" : "nonPregnantWomen";
      const classification = classifyAdultHb(hb, population);
      const thresholds =
        population === "men"
          ? "Men: no anaemia >=13.0, mild 11.0-12.9, moderate 8.0-10.9, severe <8.0 g/dL"
          : "Non-pregnant women: no anaemia >=12.0, mild 11.0-11.9, moderate 8.0-10.9, severe <8.0 g/dL";
      return {
        val: hb,
        steps: [
          "Estimated Hb (g/dL) = PCV (%) / 3",
          `Estimated Hb = ${r(v.pcv, 2)} / 3 = ${r(hb, 1)} g/dL`,
        ],
        note: `Entered PCV: ${r(v.pcv, 1)}%. Sex reference category: ${v.sex === 0 ? "Male" : "Female"}. Estimated haemoglobin: ${r(hb, 1)} g/dL. Estimated classification: ${classification}. Applicable WHO thresholds: ${thresholds}. Important: PCV-to-haemoglobin is an approximation, not a direct measurement; diagnose and grade anaemia using laboratory-measured haemoglobin.`,
      };
    },
  },
  {
    id: "anc",
    n: "Absolute neutrophil count (ANC)",
    al: "absolute neutrophil count anc neutrophils bands white blood cell mls",
    s: "Haematology",
    d: "Estimates the absolute neutrophil count from the white cell count and differential percentages.",
    src: "Standard haematology calculation",
    lim: "Use the differential and units reported by the laboratory. Clinical thresholds and actions depend on the patient's context and local protocol.",
    in: [
      { id: "w", l: "White blood cell count", d: "wbc", min: 0.1, max: 500 },
      { id: "n", l: "Neutrophils", d: "pct", min: 0, max: 100 },
      { id: "b", l: "Bands", d: "pct", min: 0, max: 100 },
    ],
    out: "wbc",
    dg: 2,
    math: {
      label: "ANC",
      prefix: "WBC × ",
      numerator: "Neutrophils % + Bands %",
      denominator: "100",
    },
    departments: ["Haematology", "Medicine"],
    f: (v) => {
      const pct = v.n + v.b;
      const value = v.w * (pct / 100);
      return {
        val: value,
        steps: [
          `Neutrophils + bands = ${r(v.n, 1)}% + ${r(v.b, 1)}% = ${r(pct, 1)}%`,
          `ANC = ${r(v.w, 2)} × (${r(pct, 1)} ÷ 100) = ${r(value, 2)} ×10⁹/L`,
        ],
      };
    },
  },
  {
    id: "fena",
    n: "Fractional excretion of sodium (FENa)",
    al: "fena fractional excretion sodium urine serum creatinine renal",
    s: "Renal",
    d: "Estimates the percentage of filtered sodium excreted in urine from paired urine and serum values.",
    src: "Standard renal physiology calculation",
    lim: "Diuretics, chronic kidney disease and other conditions can make FENa misleading. It should not be used alone to diagnose the cause of acute kidney injury.",
    in: [
      { id: "un", l: "Urine sodium", d: "mmol", min: 1, max: 500 },
      { id: "sn", l: "Serum sodium", d: "mmol", min: 80, max: 200 },
      { id: "uc", l: "Urine creatinine", d: "cr", min: 0.1, max: 1000 },
      { id: "sc", l: "Serum creatinine", d: "cr", min: 0.1, max: 20 },
    ],
    out: "pct",
    dg: 2,
    math: {
      label: "FENa (%)",
      numerator: "Urine Na × Serum creatinine",
      denominator: "Serum Na × Urine creatinine",
      rhs: "× 100",
    },
    departments: ["Nephrology", "Emergency Medicine"],
    f: (v) => {
      const value = ((v.un * v.sc) / (v.sn * v.uc)) * 100;
      return {
        val: value,
        steps: [
          `FENa = (urine Na × serum creatinine) ÷ (serum Na × urine creatinine) × 100`,
          `= (${r(v.un, 1)} × ${r(v.sc, 2)}) ÷ (${r(v.sn, 1)} × ${r(v.uc, 2)}) × 100 = ${r(value, 2)}%`,
        ],
      };
    },
  },
  {
    id: "gbs",
    n: "Glasgow-Blatchford score",
    al: "glasgow blatchford score gbs upper gastrointestinal bleeding gi bleed",
    s: "Gastrointestinal",
    d: "Adds clinical and laboratory criteria to estimate the need for intervention in upper gastrointestinal bleeding.",
    src: "Blatchford O et al. Lancet 2000",
    lim: "A risk score does not replace clinical assessment or local upper-GI-bleed pathways. Ensure inputs are measured before treatment where appropriate.",
    in: [
      { id: "u", l: "Blood urea", d: "urea", min: 0.1, max: 100 },
      { id: "h", l: "Haemoglobin", d: "hb", min: 2, max: 25 },
      { id: "x", l: "Sex", o: ["Male", "Female"] },
      { id: "s", l: "Systolic blood pressure", d: "press", min: 40, max: 300 },
      { id: "p", l: "Heart rate", d: "bpm", min: 20, max: 250 },
      { id: "m", l: "Melena", o: ["No", "Yes"] },
      { id: "y", l: "Syncope", o: ["No", "Yes"] },
      { id: "l", l: "Hepatic disease", o: ["No", "Yes"] },
      { id: "f", l: "Heart failure", o: ["No", "Yes"] },
    ],
    out: "pts",
    math: {
      label: "GBS",
      rhs: "Urea points + Haemoglobin points + Blood pressure points + Other clinical points",
    },
    departments: ["Gastroenterology", "Emergency Medicine", "Surgery"],
    f: (v) => {
      const urea =
        v.u < 6.5 ? 0 : v.u < 8 ? 2 : v.u < 10 ? 3 : v.u < 25 ? 4 : 6;
      const hb =
        v.x === 0
          ? v.h >= 13
            ? 0
            : v.h >= 12
              ? 1
              : v.h >= 10
                ? 3
                : 6
          : v.h >= 12
            ? 0
            : v.h >= 10
              ? 1
              : 6;
      const pressure = v.s >= 110 ? 0 : v.s >= 100 ? 1 : v.s >= 90 ? 2 : 3;
      const pulse = v.p >= 100 ? 1 : 0;
      const score =
        urea + hb + pressure + pulse + v.m + 2 * v.y + 2 * v.l + 2 * v.f;
      return {
        val: score,
        steps: [
          `Urea points = ${urea}; haemoglobin points = ${hb}`,
          `Systolic pressure points = ${pressure}; pulse points = ${pulse}`,
          `Melena = ${v.m}; syncope = ${2 * v.y}; hepatic disease = ${2 * v.l}; heart failure = ${2 * v.f}`,
          `Glasgow-Blatchford total = ${score}`,
        ],
        note:
          score === 0
            ? "Score 0 is a very-low-risk group in the original study; follow local care pathways."
            : "Interpret against a validated local pathway; the score alone does not determine disposition.",
      };
    },
  },
  {
    id: "news2",
    n: "National Early Warning Score 2 (NEWS2)",
    al: "news2 early warning deterioration vital signs hospital observations",
    s: "General",
    d: "Scores six adult vital signs and supplemental oxygen use to support recognition of acute deterioration.",
    src: "Royal College of Physicians. National Early Warning Score (NEWS) 2, 2017.",
    lim: "For adults in acute-care settings; do not use as a paediatric score. SpO₂ Scale 2 is only for patients with clinician-confirmed hypercapnic respiratory failure and an authorised target range. Follow local escalation protocols and act on clinical concern regardless of score.",
    in: [
      { id: "rr", l: "Respiratory rate", d: "bpm", min: 0, max: 80 },
      { id: "sp", l: "Oxygen saturation (SpO₂)", d: "pct", min: 50, max: 100 },
      {
        id: "scale",
        l: "SpO₂ scoring scale",
        o: ["Scale 1 (most patients)", "Scale 2 (clinician-prescribed)"],
      },
      { id: "oxygen", l: "Supplemental oxygen", o: ["No", "Yes"] },
      {
        id: "sbp",
        l: "Systolic blood pressure",
        d: "press",
        min: 30,
        max: 300,
      },
      { id: "hr", l: "Heart rate", d: "bpm", min: 0, max: 300 },
      { id: "temp", l: "Temperature", d: "temp", min: 30, max: 45 },
      {
        id: "consciousness",
        l: "Consciousness",
        o: ["Alert", "New confusion", "Voice", "Pain", "Unresponsive"],
      },
    ],
    out: "pts",
    math: {
      label: "NEWS2",
      rhs: "Respiratory rate + SpO₂ + supplemental oxygen + systolic BP + pulse + consciousness + temperature",
    },
    f: (v) => {
      const rr =
        v.rr <= 8 || v.rr >= 25
          ? 3
          : v.rr >= 21
            ? 2
            : v.rr >= 9 && v.rr <= 11
              ? 1
              : 0;
      const spo2 =
        v.scale === 0
          ? v.sp <= 91
            ? 3
            : v.sp <= 93
              ? 2
              : v.sp <= 95
                ? 1
                : 0
          : v.sp <= 83
            ? 3
            : v.sp <= 85
              ? 2
              : v.sp <= 87 || (v.sp >= 93 && v.sp <= 94)
                ? 1
                : v.sp >= 95
                  ? v.sp <= 96
                    ? 2
                    : 3
                  : 0;
      const sbp =
        v.sbp <= 90
          ? 3
          : v.sbp <= 100
            ? 2
            : v.sbp <= 110
              ? 1
              : v.sbp >= 220
                ? 3
                : 0;
      const hr =
        v.hr <= 40 || v.hr >= 131
          ? 3
          : v.hr <= 50
            ? 1
            : v.hr <= 90
              ? 0
              : v.hr <= 110
                ? 1
                : 2;
      const temp =
        v.temp <= 35
          ? 3
          : v.temp <= 36
            ? 1
            : v.temp <= 38
              ? 0
              : v.temp <= 39
                ? 1
                : 2;
      const consciousness = v.consciousness === 0 ? 0 : 3;
      const oxygen = v.oxygen === 1 ? 2 : 0;
      const parts: [string, number][] = [
        ["Respiratory rate", rr],
        ["SpO₂", spo2],
        ["Supplemental oxygen", oxygen],
        ["Systolic blood pressure", sbp],
        ["Heart rate", hr],
        ["Consciousness", consciousness],
        ["Temperature", temp],
      ];
      const score = parts.reduce((total, [, points]) => total + points, 0);
      const anyThree = parts.some(([, points]) => points === 3);
      const risk =
        score >= 7
          ? "High risk"
          : score >= 5
            ? "Medium risk"
            : anyThree
              ? "Low–medium risk (a single parameter scores 3)"
              : "Low risk";
      return {
        val: score,
        steps: [
          ...parts.map(
            ([label, points]) =>
              `${label}: ${points} point${points === 1 ? "" : "s"}`,
          ),
          `NEWS2 total = ${score} points`,
        ],
        note: `${risk}. Use the appropriate local response pathway; a low score does not rule out serious illness.`,
      };
    },
  },
  {
    id: "winters",
    n: "Expected PaCO₂ (Winter’s formula)",
    al: "winter formula metabolic acidosis expected respiratory compensation blood gas",
    s: "Respiratory",
    d: "Estimates expected respiratory compensation in metabolic acidosis from the serum bicarbonate.",
    src: "Winter RW. Clinical and metabolic aspects of acid-base balance. 1967.",
    lim: "Use only when assessing metabolic acidosis alongside a blood gas and clinical context. The expected range is approximate; this is not a diagnosis.",
    in: [
      {
        id: "hco3",
        l: "Serum bicarbonate (HCO₃⁻)",
        d: "mmol",
        min: 1,
        max: 60,
      },
    ],
    out: "press",
    dg: 0,
    math: {
      label: "Expected PaCO₂",
      rhs: "1.5 × HCO₃⁻ + 8 (expected range ± 2 mmHg)",
    },
    departments: [
      "Medicine",
      "Emergency Medicine",
      "Intensive Care",
      "Nephrology",
    ],
    f: (v) => {
      const expected = 1.5 * v.hco3 + 8;
      return {
        val: expected,
        steps: [
          `1.5 × bicarbonate = 1.5 × ${r(v.hco3, 1)} = ${r(1.5 * v.hco3, 1)} mmHg`,
          `Expected PaCO₂ = ${r(1.5 * v.hco3, 1)} + 8 = ${r(expected, 1)} mmHg`,
          `Approximate expected range = ${r(expected - 2, 1)}–${r(expected + 2, 1)} mmHg`,
        ],
        note: "Compare with measured PaCO₂; a value outside the expected range may indicate an additional respiratory disturbance.",
      };
    },
  },
  {
    id: "corrected-na",
    n: "Corrected sodium in hyperglycaemia",
    al: "corrected sodium glucose hyperglycaemia hypertonicity",
    s: "Endocrine",
    d: "Estimates serum sodium after accounting for the dilutional effect of raised glucose.",
    src: "Katz MA. N Engl J Med 1973; Tzamaloukas AH et al. Front Med 2017;4:1.",
    lim: "An estimate, not a treatment target or fluid prescription. The correction factor is approximate and may differ in extreme hyperglycaemia or profound volume disturbance; repeat measurements and follow local emergency protocols.",
    in: [
      { id: "na", l: "Measured serum sodium", d: "mmol", min: 80, max: 200 },
      { id: "glucose", l: "Serum glucose", d: "mmol", min: 5.6, max: 100 },
    ],
    out: "mmol",
    dg: 1,
    math: {
      label: "Corrected Na⁺",
      prefix: "Measured Na⁺ + 1.6 × [",
      numerator: "Glucose − 5.6",
      denominator: "5.6",
      suffix: "]",
    },
    departments: [
      "Endocrinology",
      "Medicine",
      "Emergency Medicine",
      "Intensive Care",
    ],
    f: (v) => {
      const rise = v.glucose - 5.6;
      const correction = (1.6 * rise) / 5.6;
      const sodium = v.na + correction;
      return {
        val: sodium,
        steps: [
          `Glucose above 5.6 mmol/L = ${r(v.glucose, 1)} − 5.6 = ${r(rise, 1)} mmol/L`,
          `Sodium correction = 1.6 × (${r(rise, 1)} ÷ 5.6) = ${r(correction, 2)} mmol/L`,
          `Corrected sodium = ${r(v.na, 1)} + ${r(correction, 2)} = ${r(sodium, 1)} mmol/L`,
        ],
        note: "Interpret with measured sodium, hydration and osmolality; corrected sodium can change during treatment.",
      };
    },
  },
  {
    id: "potassium-deficit",
    n: "Estimated potassium deficit",
    al: "potassium deficit hypokalaemia potassium replacement estimate",
    s: "Renal",
    d: "Estimates a possible total-body potassium deficit from body weight and the gap between measured and selected target potassium.",
    src: "Approximate clinical rule of thumb using an estimated potassium distribution volume of 0.4 L/kg",
    lim: "This is a rough total-body deficit estimate, not a replacement dose or prescription. Serum potassium does not reliably predict total-body stores; account for renal function, ongoing losses, ECG, magnesium, route and local monitoring protocols.",
    in: [
      { id: "w", l: "Body weight", d: "mass", min: 2, max: 300 },
      { id: "k", l: "Measured serum potassium", d: "mmol", min: 1, max: 8 },
      {
        id: "target",
        l: "Selected target potassium",
        d: "mmol",
        min: 3.5,
        max: 5.5,
      },
    ],
    out: "mmolAmount",
    dg: 0,
    math: {
      label: "Estimated K⁺ deficit",
      rhs: "max(0, target K⁺ − measured K⁺) × weight (kg) × 0.4 L/kg",
    },
    f: (v) => {
      const gap = Math.max(0, v.target - v.k);
      const deficit = gap * v.w * 0.4;
      return {
        val: deficit,
        steps: [
          `Potassium gap = max(0, ${r(v.target, 1)} − ${r(v.k, 1)}) = ${r(gap, 1)} mmol/L`,
          `Estimated deficit = ${r(gap, 1)} × ${r(v.w, 1)} × 0.4 = ${r(deficit, 0)} mmol`,
        ],
        note:
          gap === 0
            ? "No deficit is estimated relative to the selected target."
            : "Approximate estimate only; it must not be used as a potassium replacement dose.",
      };
    },
  },
  {
    id: "serum-osmolality",
    n: "Calculated serum osmolality",
    al: "serum osmolality sodium glucose urea osmolarity",
    s: "Renal",
    d: "Estimates serum osmolality from sodium, glucose and urea reported in mmol/L.",
    src: "Standard calculated serum osmolality equation",
    lim: "This estimate assumes inputs use mmol/L. Use measured osmolality and clinical context when assessing suspected toxic alcohol exposure or a significant osmolar gap.",
    in: [
      { id: "na", l: "Serum sodium", d: "mmol", min: 80, max: 200 },
      { id: "glucose", l: "Serum glucose", d: "glucose", min: 0.1, max: 100 },
      { id: "urea", l: "Serum urea", d: "urea", min: 0.1, max: 100 },
    ],
    out: "osmol",
    dg: 0,
    math: {
      label: "Calculated osmolality",
      rhs: "2 × Na⁺ + glucose + urea (all in mmol/L)",
    },
    departments: [
      "Medicine",
      "Nephrology",
      "Emergency Medicine",
      "Intensive Care",
    ],
    f: (v) => {
      const value = 2 * v.na + v.glucose + v.urea;
      return {
        val: value,
        steps: [
          `2 × sodium = 2 × ${r(v.na, 1)} = ${r(2 * v.na, 1)} mOsm/kg`,
          `Add glucose and urea = ${r(2 * v.na, 1)} + ${r(v.glucose, 1)} + ${r(v.urea, 1)} = ${r(value, 0)} mOsm/kg`,
        ],
      };
    },
  },
  {
    id: "osmolar-gap",
    n: "Osmolar gap",
    al: "osmolar gap osmolality toxic alcohol calculated measured",
    s: "Renal",
    d: "Subtracts calculated serum osmolality from measured osmolality to estimate the osmolar gap.",
    src: "Standard osmolar gap calculation",
    lim: "A normal gap does not exclude toxic alcohol poisoning, and an elevated gap is not specific. Calculated osmolality should include sodium, glucose and urea in mmol/L; interpret urgently with clinical context and local toxicology guidance.",
    in: [
      {
        id: "measured",
        l: "Measured serum osmolality",
        d: "osmol",
        min: 100,
        max: 500,
      },
      { id: "na", l: "Serum sodium", d: "mmol", min: 80, max: 200 },
      { id: "glucose", l: "Serum glucose", d: "glucose", min: 0.1, max: 100 },
      { id: "urea", l: "Serum urea", d: "urea", min: 0.1, max: 100 },
    ],
    out: "osmol",
    dg: 0,
    math: {
      label: "Osmolar gap",
      rhs: "Measured osmolality − (2 × Na⁺ + glucose + urea)",
    },
    departments: [
      "Emergency Medicine",
      "Intensive Care",
      "Nephrology",
      "Medicine",
    ],
    f: (v) => {
      const calculated = 2 * v.na + v.glucose + v.urea;
      const gap = v.measured - calculated;
      return {
        val: gap,
        steps: [
          `Calculated osmolality = 2 × ${r(v.na, 1)} + ${r(v.glucose, 1)} + ${r(v.urea, 1)} = ${r(calculated, 0)} mOsm/kg`,
          `Osmolar gap = ${r(v.measured, 0)} − ${r(calculated, 0)} = ${r(gap, 0)} mOsm/kg`,
        ],
        note: "Reference ranges vary by laboratory; this result alone cannot confirm or exclude poisoning.",
      };
    },
  },
  {
    id: "free-water-deficit",
    n: "Free water deficit estimate",
    al: "free water deficit hypernatraemia sodium water estimate",
    s: "Renal",
    d: "Estimates a free-water deficit from body weight, selected total-body-water fraction and serum sodium.",
    src: "Standard free-water deficit equation",
    lim: "An estimate, not a fluid prescription. Total-body-water fractions are approximate; correction rate, ongoing losses, comorbidities and local protocols require clinical assessment.",
    in: [
      { id: "w", l: "Body weight", d: "mass", min: 2, max: 300 },
      {
        id: "fraction",
        l: "Estimated total-body-water fraction",
        o: ["Adult male (0.6)", "Adult female (0.5)", "Older adult (0.45)"],
      },
      { id: "na", l: "Measured serum sodium", d: "mmol", min: 100, max: 200 },
      { id: "target", l: "Reference sodium", d: "mmol", min: 135, max: 145 },
    ],
    out: "vol",
    dg: 0,
    math: {
      label: "Free water deficit",
      rhs: "Weight × TBW fraction × (measured Na⁺ / reference Na⁺ − 1)",
    },
    departments: [
      "Medicine",
      "Nephrology",
      "Emergency Medicine",
      "Intensive Care",
    ],
    f: (v) => {
      const fraction = [0.6, 0.5, 0.45][v.fraction];
      const liters = v.w * fraction * (v.na / v.target - 1);
      const value = Math.max(0, liters * 1000);
      return {
        val: value,
        steps: [
          `Estimated total body water = ${r(v.w, 1)} × ${fraction} = ${r(v.w * fraction, 2)} L`,
          `Deficit = max(0, ${r(v.w * fraction, 2)} × (${r(v.na, 1)} ÷ ${r(v.target, 1)} − 1)) = ${r(value, 0)} mL`,
        ],
        note: "The result is an estimate and does not specify fluid type, route, or correction rate.",
      };
    },
  },
  {
    id: "albumin-corrected-ag",
    n: "Albumin-corrected anion gap",
    al: "albumin corrected anion gap metabolic acidosis",
    s: "Renal",
    d: "Adjusts the measured anion gap for low serum albumin, a major unmeasured anion.",
    src: "Figge J et al. Crit Care Med 1998",
    lim: "The correction is an estimate; laboratory reference ranges and clinical context matter. This does not replace blood-gas interpretation.",
    in: [
      {
        id: "ag",
        l: "Measured anion gap (without potassium)",
        d: "mmol",
        min: 0,
        max: 60,
      },
      { id: "albumin", l: "Serum albumin", d: "alb", min: 0.1, max: 8 },
    ],
    out: "mmol",
    dg: 1,
    math: {
      label: "Corrected anion gap",
      rhs: "Measured anion gap + 2.5 × (4.0 − albumin in g/dL)",
    },
    departments: [
      "Medicine",
      "Nephrology",
      "Emergency Medicine",
      "Intensive Care",
    ],
    f: (v) => {
      const correction = 2.5 * (4 - v.albumin);
      const value = v.ag + correction;
      return {
        val: value,
        steps: [
          `Albumin correction = 2.5 × (4.0 − ${r(v.albumin, 1)}) = ${r(correction, 1)} mmol/L`,
          `Corrected anion gap = ${r(v.ag, 1)} + ${r(correction, 1)} = ${r(value, 1)} mmol/L`,
        ],
        note: "Interpret against the laboratory's reference range and the full clinical picture.",
      };
    },
  },
  {
    id: "delta-ratio",
    n: "Delta ratio",
    al: "delta ratio delta gap anion gap metabolic acidosis",
    s: "Renal",
    d: "Compares the rise in anion gap with the fall in bicarbonate when assessing high-anion-gap metabolic acidosis.",
    src: "Standard delta-ratio calculation",
    lim: "Use in the context of a confirmed metabolic acidosis and local reference ranges. This heuristic does not diagnose a mixed disorder.",
    in: [
      {
        id: "ag",
        l: "Anion gap (without potassium)",
        d: "mmol",
        min: 12.1,
        max: 60,
      },
      { id: "hco3", l: "Serum bicarbonate", d: "mmol", min: 0, max: 46 },
    ],
    out: "ratioIndex",
    dg: 2,
    math: {
      label: "Delta ratio",
      numerator: "Anion gap − 12",
      denominator: "24 − bicarbonate",
    },
    departments: [
      "Medicine",
      "Nephrology",
      "Emergency Medicine",
      "Intensive Care",
    ],
    f: (v) => {
      const denominator = 24 - v.hco3;
      if (v.ag <= 12 || denominator <= 0)
        return {
          err: "Use an elevated anion gap and bicarbonate below 24 mmol/L.",
        };
      const value = (v.ag - 12) / denominator;
      return {
        val: value,
        steps: [
          `Change in anion gap = ${r(v.ag, 1)} − 12 = ${r(v.ag - 12, 1)}`,
          `Change in bicarbonate = 24 − ${r(v.hco3, 1)} = ${r(denominator, 1)}`,
          `Delta ratio = ${r(v.ag - 12, 1)} ÷ ${r(denominator, 1)} = ${r(value, 2)}`,
        ],
        note: "Interpret cautiously; baseline values and albumin correction can affect the ratio.",
      };
    },
  },
  {
    id: "ibw",
    n: "Ideal body weight (Devine)",
    al: "ideal body weight ibw height Devine",
    s: "General",
    d: "Estimates ideal body weight from height and the sex-specific Devine equation.",
    src: "Devine BJ. Drug Intell Clin Pharm 1974",
    lim: "A population-derived estimate, not an individual's healthy or target weight. Do not use alone to select a medication dose.",
    in: [
      { id: "h", l: "Height", d: "len", min: 120, max: 250 },
      { id: "sex", l: "Equation", o: ["Male", "Female"] },
    ],
    out: "mass",
    dg: 1,
    math: {
      label: "IBW",
      rhs: "50 kg (male) or 45.5 kg (female) + 2.3 kg per inch over 5 feet",
    },
    departments: [
      "Medicine",
      "Anaesthesia",
      "Respiratory Medicine",
      "Nutrition",
    ],
    f: (v) => {
      const inchesOverFiveFeet = v.h / 2.54 - 60;
      const base = v.sex === 0 ? 50 : 45.5;
      const value = base + 2.3 * inchesOverFiveFeet;
      return {
        val: value,
        steps: [
          `Height above 5 feet = ${r(v.h, 1)} ÷ 2.54 − 60 = ${r(inchesOverFiveFeet, 2)} inches`,
          `IBW = ${base} + 2.3 × ${r(inchesOverFiveFeet, 2)} = ${r(value, 1)} kg`,
        ],
      };
    },
  },
  {
    id: "adjusted-weight",
    n: "Adjusted body weight",
    al: "adjusted body weight dosing obesity correction",
    s: "General",
    d: "Calculates adjusted body weight from actual body weight and an entered ideal body weight.",
    src: "Common adjusted-body-weight estimate (0.4 correction factor)",
    lim: "The correction factor is not universal and is not appropriate for every medicine or patient. Use a drug-specific reference and local prescribing protocol.",
    in: [
      { id: "actual", l: "Actual body weight", d: "mass", min: 2, max: 500 },
      { id: "ideal", l: "Ideal body weight", d: "mass", min: 2, max: 300 },
    ],
    out: "mass",
    dg: 1,
    math: {
      label: "Adjusted body weight",
      rhs: "Ideal body weight + 0.4 × (actual body weight − ideal body weight)",
    },
    departments: ["Medicine", "Anaesthesia", "Pharmacy", "Nutrition"],
    f: (v) => {
      const difference = v.actual - v.ideal;
      const value = v.ideal + 0.4 * difference;
      return {
        val: value,
        steps: [
          `Weight difference = ${r(v.actual, 1)} − ${r(v.ideal, 1)} = ${r(difference, 1)} kg`,
          `Adjusted weight = ${r(v.ideal, 1)} + 0.4 × ${r(difference, 1)} = ${r(value, 1)} kg`,
        ],
        note: "Confirm the appropriate weight scalar for the specific clinical use.",
      };
    },
  },
  {
    id: "qsofa",
    n: "Quick SOFA (qSOFA)",
    al: "qsofa quick sofa sepsis respiratory rate blood pressure consciousness",
    s: "General",
    d: "Counts three bedside qSOFA criteria in adults with suspected infection.",
    src: "Singer M et al. JAMA 2016",
    lim: "qSOFA is not a sepsis screening or diagnostic test by itself. A low score does not rule out sepsis; follow current local assessment and escalation pathways.",
    in: [
      { id: "rr", l: "Respiratory rate ≥22/min", o: ["No", "Yes"] },
      { id: "sbp", l: "Systolic blood pressure ≤100 mmHg", o: ["No", "Yes"] },
      { id: "mentation", l: "Altered mentation", o: ["No", "Yes"] },
    ],
    out: "pts",
    math: {
      label: "qSOFA",
      rhs: "One point each: respiratory rate ≥22, systolic BP ≤100, altered mentation",
    },
    departments: ["Emergency Medicine", "Medicine", "Intensive Care"],
    f: (v) => {
      const score = v.rr + v.sbp + v.mentation;
      return {
        val: score,
        steps: [
          `Respiratory rate criterion = ${v.rr}`,
          `Systolic pressure criterion = ${v.sbp}`,
          `Altered mentation criterion = ${v.mentation}`,
          `qSOFA total = ${score} / 3`,
        ],
        note: "A score of 2 or more identifies increased risk in the intended context; it is not a diagnosis.",
      };
    },
  },
  {
    id: "curb65",
    n: "CURB-65 score",
    al: "curb65 curb-65 pneumonia severity community acquired",
    s: "Respiratory",
    d: "Counts five clinical criteria used to assess severity in adults with community-acquired pneumonia.",
    src: "Lim WS et al. Thorax 2003; British Thoracic Society guideline",
    lim: "Use only after clinical assessment of suspected community-acquired pneumonia. The score does not replace clinical judgment or local admission and treatment guidance.",
    in: [
      { id: "confusion", l: "New confusion", o: ["No", "Yes"] },
      { id: "urea", l: "Blood urea >7 mmol/L", o: ["No", "Yes"] },
      { id: "rr", l: "Respiratory rate ≥30/min", o: ["No", "Yes"] },
      {
        id: "bp",
        l: "Systolic BP <90 or diastolic BP ≤60 mmHg",
        o: ["No", "Yes"],
      },
      { id: "age", l: "Age ≥65 years", o: ["No", "Yes"] },
    ],
    out: "pts",
    math: {
      label: "CURB-65",
      rhs: "One point each: confusion, urea >7, RR ≥30, low blood pressure, age ≥65",
    },
    departments: ["Respiratory Medicine", "Emergency Medicine", "Medicine"],
    f: (v) => {
      const score = v.confusion + v.urea + v.rr + v.bp + v.age;
      return {
        val: score,
        steps: [
          `Confusion = ${v.confusion}; urea criterion = ${v.urea}`,
          `Respiratory rate = ${v.rr}; blood pressure = ${v.bp}; age = ${v.age}`,
          `CURB-65 total = ${score} / 5`,
        ],
        note: "Interpret using the full clinical presentation and the relevant local guideline.",
      };
    },
  },
  {
    id: "child-pugh",
    n: "Child-Pugh score",
    al: "child pugh score cirrhosis liver bilirubin albumin INR ascites encephalopathy",
    s: "Gastrointestinal",
    d: "Combines five clinical and laboratory measures to classify chronic liver disease severity.",
    src: "Pugh RN et al. Br J Surg 1973; Child CG, Turcotte JG 1964",
    lim: "Clinical features and laboratory thresholds require judgment; this score does not establish a diagnosis or determine treatment by itself.",
    in: [
      {
        id: "bilirubin",
        l: "Total bilirubin",
        d: "bilirubin",
        min: 0.1,
        max: 60,
      },
      { id: "albumin", l: "Albumin", d: "alb", min: 0.1, max: 8 },
      { id: "inr", l: "INR", d: "inr", min: 0.5, max: 10 },
      {
        id: "ascites",
        l: "Ascites",
        o: ["None", "Mild / controlled", "Moderate to severe"],
      },
      {
        id: "encephalopathy",
        l: "Encephalopathy",
        o: ["None", "Grade I–II", "Grade III–IV"],
      },
    ],
    out: "pts",
    math: {
      label: "Child-Pugh",
      rhs: "Bilirubin + albumin + INR + ascites + encephalopathy points",
    },
    departments: ["Gastroenterology", "Medicine", "Surgery"],
    f: (v) => {
      const bilirubin = v.bilirubin < 2 ? 1 : v.bilirubin <= 3 ? 2 : 3;
      const albumin = v.albumin > 3.5 ? 1 : v.albumin >= 2.8 ? 2 : 3;
      const inr = v.inr < 1.7 ? 1 : v.inr <= 2.3 ? 2 : 3;
      const score =
        bilirubin + albumin + inr + v.ascites + 1 + v.encephalopathy + 1;
      return {
        val: score,
        steps: [
          `Bilirubin points = ${bilirubin}; albumin points = ${albumin}; INR points = ${inr}`,
          `Ascites points = ${v.ascites + 1}; encephalopathy points = ${v.encephalopathy + 1}`,
          `Child-Pugh total = ${score} / 15`,
        ],
        note:
          score <= 6
            ? "Class A (5–6 points)."
            : score <= 9
              ? "Class B (7–9 points)."
              : "Class C (10–15 points).",
      };
    },
  },
  {
    id: "maddrey-mdf",
    n: "Maddrey’s Modified Discriminant Function",
    al: "Discriminant function for alcohol-associated liver disease prognosis Maddrey Discriminant Function Modified Maddrey Score Maddrey's DF mDF Alcohol-associated hepatitis severity score",
    s: "Gastrointestinal",
    d: "Assesses the severity and short-term prognosis of alcohol-associated hepatitis.",
    src: "Maddrey WC et al. Corticosteroid therapy of alcoholic hepatitis. Gastroenterology. 1978; Maddrey modified discriminant function.",
    lim: "An mDF score of 32 or higher may support consideration of corticosteroid therapy, but it is not an automatic instruction to prescribe corticosteroids. Treatment decisions require clinical assessment, including evaluation for contraindications and the patient's overall condition.",
    in: [
      { id: "ptPatient", l: "Patient Prothrombin Time (PT)", d: "sec", min: 0.1, u: "s" },
      { id: "ptControl", l: "Control Prothrombin Time (PT)", d: "sec", min: 0.1, u: "s" },
      { id: "bilirubin", l: "Total Serum Bilirubin", d: "bilirubin", min: 0 },
    ],
    out: "score",
    math: { label: "mDF", rhs: "4.6 × (Patient PT − Control PT) + Total Bilirubin" },
    departments: ["Gastroenterology", "Medicine"],
    f: (v) => {
      const diff = v.ptPatient - v.ptControl;
      const score = 4.6 * diff + v.bilirubin;
      if (!Number.isFinite(score)) return { err: "Invalid inputs." };
      const severe = score >= 32;
      return {
        val: score,
        steps: [
          `Patient PT = ${v.ptPatient} s; Control PT = ${v.ptControl} s`,
          `PT difference = ${diff} s`,
          `Total bilirubin = ${v.bilirubin} mg/dL`,
          `mDF = 4.6 × (${v.ptPatient} − ${v.ptControl}) + ${v.bilirubin} = ${score.toFixed(2)}`,
        ],
        note: severe
          ? "Severe alcohol-associated hepatitis. Increased short-term mortality risk. An mDF score of 32 or higher may support consideration of corticosteroid therapy, but it is not an automatic instruction to prescribe corticosteroids."
          : "Not classified as severe by mDF.",
      };
    },
  },
  {
    id: "apri",
    n: "AST-to-platelet ratio index (APRI)",
    al: "APRI AST platelet ratio index liver fibrosis cirrhosis hepatitis",
    s: "Gastrointestinal",
    d: "Calculates a non-invasive index from AST relative to its upper limit of normal and the platelet count.",
    src: "Wai CT et al. A simple noninvasive index can predict both significant fibrosis and cirrhosis in patients with chronic hepatitis C. Hepatology. 2003;38(2):518–526. doi:10.1053/jhep.2003.50346",
    lim: "Developed and validated primarily in chronic hepatitis C; accuracy and decision thresholds vary by disease and population. Use the laboratory-specific AST upper limit and interpret with other clinical data; APRI is not a diagnosis.",
    in: [
      { id: "ast", l: "AST", d: "ast", min: 0, max: 2000 },
      {
        id: "uln",
        l: "AST upper limit of normal",
        d: "ast",
        min: 1,
        max: 1000,
      },
      {
        id: "platelets",
        l: "Platelet count",
        d: "wbc",
        min: 1,
        max: 2000,
        u: "×10⁹/L",
      },
    ],
    out: "ratioIndex",
    dg: 2,
    math: {
      label: "APRI",
      numerator: "(AST ÷ AST upper limit of normal) × 100",
      denominator: "Platelet count (×10⁹/L)",
    },
    departments: ["Gastroenterology", "Medicine"],
    f: (v) => {
      const normalizedAst = v.ast / v.uln;
      const value = (normalizedAst * 100) / v.platelets;
      return {
        val: value,
        steps: [
          `AST relative to upper limit = ${r(v.ast, 1)} U per L ÷ ${r(v.uln, 1)} U per L = ${r(normalizedAst, 3)}`,
          `APRI = (${r(normalizedAst, 3)} × 100) ÷ ${r(v.platelets, 1)} = ${r(value, 2)}`,
        ],
        note: "Interpret using disease-specific evidence and local guidance; no universal cut-off applies.",
      };
    },
  },
  {
    id: "apgar",
    n: "Apgar score",
    al: "apgar newborn neonatal appearance pulse grimace activity respiration",
    s: "Reproductive",
    d: "Adds the five standard newborn assessment components to record an Apgar score.",
    src: "American Academy of Pediatrics and American College of Obstetricians and Gynecologists. The Apgar Score",
    lim: "The score describes the newborn's condition and response to resuscitation; it does not predict an individual outcome or determine whether resuscitation should begin.",
    in: [
      {
        id: "appearance",
        l: "Appearance (colour)",
        o: [
          "0 — Blue or pale",
          "1 — Body pink, extremities blue",
          "2 — Completely pink",
        ],
      },
      {
        id: "pulse",
        l: "Pulse",
        o: ["0 — Absent", "1 — Below 100/min", "2 — 100/min or more"],
      },
      {
        id: "grimace",
        l: "Grimace (reflex response)",
        o: ["0 — No response", "1 — Grimace", "2 — Cry, cough or sneeze"],
      },
      {
        id: "activity",
        l: "Activity (muscle tone)",
        o: ["0 — Limp", "1 — Some flexion", "2 — Active motion"],
      },
      {
        id: "respiration",
        l: "Respiration",
        o: ["0 — Absent", "1 — Slow or irregular", "2 — Good effort / crying"],
      },
    ],
    out: "pts",
    math: {
      label: "Apgar",
      rhs: "Appearance + Pulse + Grimace + Activity + Respiration (each 0–2)",
    },
    departments: ["Paediatrics", "Neonatology", "Obstetrics & Gynaecology"],
    f: (v) => {
      const score =
        v.appearance + v.pulse + v.grimace + v.activity + v.respiration;
      return {
        val: score,
        steps: [
          `Appearance = ${v.appearance}; pulse = ${v.pulse}; grimace = ${v.grimace}`,
          `Activity = ${v.activity}; respiration = ${v.respiration}`,
          `Apgar total = ${score} / 10`,
        ],
        note: "Record the assessment time; do not use the score alone to decide resuscitation.",
      };
    },
  },
  {
    id: "bishop",
    n: "Bishop score",
    al: "bishop score cervix cervical ripening induction labour obstetrics",
    s: "Reproductive",
    d: "Adds cervical dilation, effacement, station, consistency and position scores.",
    src: "Bishop EH. Obstet Gynecol 1964",
    lim: "The score supports assessment of cervical favourability but does not determine whether or how to induce labour. Follow obstetric guidance and consider the full clinical context.",
    in: [
      {
        id: "dilation",
        l: "Cervical dilation",
        o: ["Closed (0)", "1–2 cm (1)", "3–4 cm (2)", "≥5 cm (3)"],
      },
      {
        id: "effacement",
        l: "Cervical effacement",
        o: ["0–30% (0)", "40–50% (1)", "60–70% (2)", "≥80% (3)"],
      },
      {
        id: "station",
        l: "Fetal station",
        o: ["−3 (0)", "−2 (1)", "−1 or 0 (2)", "+1 or +2 (3)"],
      },
      {
        id: "consistency",
        l: "Cervical consistency",
        o: ["Firm (0)", "Medium (1)", "Soft (2)"],
      },
      {
        id: "position",
        l: "Cervical position",
        o: ["Posterior (0)", "Mid-position (1)", "Anterior (2)"],
      },
    ],
    out: "pts",
    math: {
      label: "Bishop score",
      rhs: "Dilation + effacement + station + consistency + position points",
    },
    departments: ["Obstetrics & Gynaecology", "Paediatrics"],
    f: (v) => {
      const score =
        v.dilation + v.effacement + v.station + v.consistency + v.position;
      return {
        val: score,
        steps: [
          `Dilation = ${v.dilation}; effacement = ${v.effacement}; station = ${v.station}`,
          `Consistency = ${v.consistency}; position = ${v.position}`,
          `Bishop total = ${score} / 13`,
        ],
        note: "Interpret according to local obstetric guidance; the score is not a standalone decision rule.",
      };
    },
  },
  {
    id: "corrected-retic",
    n: "Corrected reticulocyte count",
    al: "corrected reticulocyte count anaemia hematocrit reticulocytes",
    s: "Haematology",
    d: "Corrects the reticulocyte percentage for the patient's haematocrit relative to a selected reference.",
    src: "Standard haematology calculation",
    lim: "A screening calculation only; interpretation depends on the blood count, reticulocyte method and clinical context.",
    in: [
      { id: "retic", l: "Reticulocytes", d: "pct", min: 0, max: 100 },
      { id: "hct", l: "Patient haematocrit", d: "pct", min: 1, max: 80 },
      {
        id: "sex",
        l: "Reference haematocrit",
        o: ["Male (45%)", "Female (42%)"],
      },
    ],
    out: "pct",
    dg: 2,
    math: {
      label: "Corrected reticulocyte count",
      numerator: "Reticulocyte % × patient haematocrit",
      denominator: "Reference haematocrit",
    },
    departments: ["Haematology", "Medicine"],
    f: (v) => {
      const reference = v.sex === 0 ? 45 : 42;
      const value = (v.retic * v.hct) / reference;
      return {
        val: value,
        steps: [
          `Corrected reticulocytes = ${r(v.retic, 2)}% × ${r(v.hct, 1)} ÷ ${reference}`,
          `Corrected reticulocyte count = ${r(value, 2)}%`,
        ],
      };
    },
  },
  {
    id: "retic-production-index",
    n: "Reticulocyte production index (RPI)",
    al: "reticulocyte production index RPI anaemia maturation correction",
    s: "Haematology",
    d: "Adjusts the corrected reticulocyte count for delayed reticulocyte maturation in anaemia.",
    src: "Standard haematology calculation",
    lim: "The maturation correction is an approximation. Use laboratory guidance and interpret alongside the blood film and clinical context.",
    in: [
      { id: "retic", l: "Reticulocytes", d: "pct", min: 0, max: 100 },
      { id: "hct", l: "Patient haematocrit", d: "pct", min: 1, max: 80 },
      {
        id: "sex",
        l: "Reference haematocrit",
        o: ["Male (45%)", "Female (42%)"],
      },
      {
        id: "maturation",
        l: "Maturation correction",
        o: ["1.0", "1.5", "2.0", "2.5"],
      },
    ],
    out: "ratioIndex",
    dg: 2,
    math: {
      label: "RPI",
      rhs: "(Reticulocyte % × patient Hct / reference Hct) ÷ maturation correction",
    },
    departments: ["Haematology", "Medicine"],
    f: (v) => {
      const reference = v.sex === 0 ? 45 : 42;
      const factor = [1, 1.5, 2, 2.5][v.maturation];
      const corrected = (v.retic * v.hct) / reference;
      const value = corrected / factor;
      return {
        val: value,
        steps: [
          `Corrected reticulocyte count = ${r(v.retic, 2)} × ${r(v.hct, 1)} ÷ ${reference} = ${r(corrected, 2)}%`,
          `RPI = ${r(corrected, 2)} ÷ ${factor} = ${r(value, 2)}`,
        ],
        note: "The selected maturation factor is approximate and should match the applicable laboratory convention.",
      };
    },
  },
  {
    id: "schwartz-egfr",
    n: "eGFR (bedside Schwartz)",
    al: "schwartz egfr paediatric pediatric kidney function creatinine height",
    s: "Renal",
    d: "Estimates paediatric eGFR from height and serum creatinine using the bedside Schwartz equation.",
    src: "Schwartz GJ et al. J Am Soc Nephrol 2009",
    lim: "For children and adolescents when the equation is appropriate; not validated for adults or rapidly changing kidney function. Assay and local reporting methods matter.",
    in: [
      { id: "h", l: "Height", d: "len", min: 30, max: 220 },
      { id: "cr", l: "Serum creatinine", d: "cr", min: 0.1, max: 20 },
    ],
    out: "egfr",
    dg: 0,
    math: {
      label: "eGFR",
      rhs: "0.413 × height (cm) ÷ serum creatinine (mg/dL)",
    },
    departments: ["Paediatrics", "Nephrology", "Medicine"],
    f: (v) => {
      const value = (0.413 * v.h) / v.cr;
      return {
        val: value,
        steps: [
          `0.413 × height = 0.413 × ${r(v.h, 1)} = ${r(0.413 * v.h, 2)}`,
          `eGFR = ${r(0.413 * v.h, 2)} ÷ ${r(v.cr, 2)} = ${r(value, 0)} mL/min/1.73 m²`,
        ],
      };
    },
  },
  {
    id: "feurea",
    n: "Fractional excretion of urea (FEUrea)",
    al: "feurea fractional excretion urea urine serum kidney acute injury",
    s: "Renal",
    d: "Estimates the percentage of filtered urea excreted using paired urine and serum urea and creatinine.",
    src: "Carvounis CP et al. Kidney Int 2002",
    lim: "Diuretics and other clinical factors can affect interpretation. FEUrea should not be used alone to diagnose the cause of acute kidney injury.",
    in: [
      { id: "uu", l: "Urine urea", d: "urea", min: 0.1, max: 1000 },
      { id: "su", l: "Serum urea", d: "urea", min: 0.1, max: 100 },
      { id: "uc", l: "Urine creatinine", d: "cr", min: 0.1, max: 1000 },
      { id: "sc", l: "Serum creatinine", d: "cr", min: 0.1, max: 20 },
    ],
    out: "pct",
    dg: 2,
    math: {
      label: "FEUrea (%)",
      numerator: "Urine urea × Serum creatinine",
      denominator: "Serum urea × Urine creatinine",
      rhs: "× 100",
    },
    departments: ["Nephrology", "Emergency Medicine", "Medicine"],
    f: (v) => {
      const value = ((v.uu * v.sc) / (v.su * v.uc)) * 100;
      return {
        val: value,
        steps: [
          `FEUrea = (urine urea × serum creatinine) ÷ (serum urea × urine creatinine) × 100`,
          `= (${r(v.uu, 1)} × ${r(v.sc, 2)}) ÷ (${r(v.su, 1)} × ${r(v.uc, 2)}) × 100 = ${r(value, 2)}%`,
        ],
      };
    },
  },
  {
    id: "homa-ir",
    n: "HOMA-IR",
    al: "HOMA-IR insulin resistance fasting glucose insulin",
    s: "Endocrine",
    d: "Calculates the homeostatic model assessment of insulin resistance from fasting glucose and insulin.",
    src: "Matthews DR et al. Diabetologia 1985",
    lim: "Requires fasting values and is sensitive to assay and population. It is not a standalone diagnostic test; thresholds vary and should follow local practice.",
    in: [
      { id: "glucose", l: "Fasting glucose", d: "glucose", min: 1, max: 40 },
      { id: "insulin", l: "Fasting insulin", d: "insulin", min: 0.1, max: 500 },
    ],
    out: "ratioIndex",
    dg: 2,
    math: {
      label: "HOMA-IR",
      numerator: "Fasting glucose (mmol/L) × fasting insulin (µU/mL)",
      denominator: "22.5",
    },
    departments: ["Endocrinology", "Medicine", "Primary Care"],
    f: (v) => {
      const value = (v.glucose * v.insulin) / 22.5;
      return {
        val: value,
        steps: [
          `HOMA-IR = ${r(v.glucose, 2)} × ${r(v.insulin, 1)} ÷ 22.5`,
          `HOMA-IR = ${r(value, 2)}`,
        ],
        note: "Use fasting samples and interpret with assay- and population-specific guidance.",
      };
    },
  },
  {
    id: "urine-acr",
    n: "Urine albumin-to-creatinine ratio (ACR)",
    al: "urine albumin creatinine ratio ACR kidney disease proteinuria",
    s: "Renal",
    d: "Calculates urine albumin-to-creatinine ratio from a spot urine albumin and creatinine concentration.",
    src: "KDIGO Clinical Practice Guideline for the Evaluation and Management of CKD",
    lim: "Use the same urine sample and the units reported by the laboratory. ACR varies biologically; confirm abnormal results and interpret using current local guidance.",
    in: [
      {
        id: "albumin",
        l: "Urine albumin",
        d: "urineAlbumin",
        min: 0,
        max: 10000,
      },
      {
        id: "creatinine",
        l: "Urine creatinine",
        d: "urineCreatinine",
        min: 0.01,
        max: 100,
      },
    ],
    out: "acr",
    dg: 1,
    math: {
      label: "Urine ACR",
      numerator: "Urine albumin (mg/L)",
      denominator: "Urine creatinine (mmol/L)",
    },
    departments: ["Nephrology", "Medicine", "Primary Care", "Endocrinology"],
    f: (v) => {
      const value = v.albumin / v.creatinine;
      return {
        val: value,
        steps: [
          `Urine ACR = ${r(v.albumin, 1)} mg/L ÷ ${r(v.creatinine, 2)} mmol/L`,
          `Urine ACR = ${r(value, 1)} mg/mmol`,
        ],
        note:
          value < 3
            ? "Below 3 mg/mmol; interpret with the full clinical picture."
            : value <= 30
              ? "3–30 mg/mmol range; confirmation and clinical context are important."
              : "Above 30 mg/mmol; confirmation and clinical context are important.",
      };
    },
  },
  {
    id: "risk-reduction",
    n: "Absolute risk difference and NNT/NNH",
    al: "absolute risk reduction relative risk reduction number needed to treat harm NNT NNH",
    s: "General",
    d: "Compares event risks in treatment and control groups to calculate absolute risk difference and number needed to treat or harm.",
    src: "Standard clinical epidemiology calculations",
    lim: "Use comparable populations, time periods and outcomes. NNT/NNH depends on baseline risk and follow-up duration; this calculation does not establish causality.",
    in: [
      {
        id: "control",
        l: "Control group event risk",
        d: "pct",
        min: 0,
        max: 100,
      },
      {
        id: "treatment",
        l: "Treatment group event risk",
        d: "pct",
        min: 0,
        max: 99,
      },
    ],
    out: "count",
    dg: 0,
    math: {
      label: "Absolute risk difference",
      rhs: "Control risk − treatment risk; NNT/NNH = 1 ÷ absolute risk difference",
    },
    departments: ["Medicine", "Primary Care", "Public Health"],
    f: (v) => {
      const difference = v.control - v.treatment;
      if (difference === 0)
        return {
          err: "There is no risk difference, so NNT/NNH is not finite.",
        };
      const value = Math.ceil(100 / Math.abs(difference));
      const relative = v.control > 0 ? (difference / v.control) * 100 : 0;
      return {
        val: value,
        steps: [
          `Absolute risk difference = ${r(v.control, 1)}% − ${r(v.treatment, 1)}% = ${r(difference, 1)} percentage points`,
          `Relative risk reduction = ${r(relative, 1)}%`,
          `Number needed = round up(100 ÷ ${r(Math.abs(difference), 1)}) = ${value}`,
        ],
        note:
          difference > 0
            ? `NNT = ${value} over the stated follow-up period.`
            : `NNH = ${value} over the stated follow-up period.`,
      };
    },
  },
  {
    id: "estimated-average-glucose",
    n: "Estimated average glucose (eAG)",
    al: "estimated average glucose eAG HbA1c diabetes glycated haemoglobin",
    s: "Endocrine",
    d: "Converts HbA1c to an estimated average glucose using the ADAG study relationship.",
    src: "Nathan DM et al. Diabetes Care 2008;31:1473–1478",
    lim: "This population-level estimate is not a substitute for measured glucose or continuous glucose monitoring and may be less reliable in some conditions affecting red-cell turnover.",
    in: [{ id: "a1c", l: "HbA1c", d: "pct", min: 3, max: 20 }],
    out: "glucose",
    dg: 1,
    math: {
      label: "Estimated average glucose",
      rhs: "28.7 × HbA1c (%) − 46.7 (mg/dL)",
    },
    departments: ["Endocrinology", "Medicine", "Primary Care"],
    f: (v) => {
      const mgdl = 28.7 * v.a1c - 46.7;
      const mmol = mgdl / 18;
      return {
        val: mmol,
        steps: [
          `eAG = 28.7 × ${r(v.a1c, 1)} − 46.7 = ${r(mgdl, 1)} mg/dL`,
          `Convert to mmol/L = ${r(mgdl, 1)} ÷ 18 = ${r(mmol, 1)} mmol/L`,
        ],
        note: "An estimate of average glucose; it is not an individual glucose measurement.",
      };
    },
  },
  {
    id: "dose-weight",
    n: "Weight-based dose",
    al: "drug medication dose mg kg weight daily per dose divided doses",
    s: "Pharmacology",
    d: "Calculates a prescribed weight-based amount per dose, or divides a prescribed total daily amount across the selected number of doses.",
    src: "Standard dimensional-analysis dosing equations",
    lim: "Use only a dose and schedule prescribed for the specific medicine and patient. This arithmetic does not check indication, age, organ function, interactions, or a medicine-specific maximum.",
    in: [
      { id: "weight", l: "Patient weight", d: "mass", min: 0.1, max: 500 },
      {
        id: "prescribed",
        l: "Prescribed dose per kg",
        d: "doseMass",
        min: 0.001,
        max: 100000,
      },
      {
        id: "basis",
        l: "Dose basis",
        o: ["Per dose (mg/kg/dose)", "Per day (mg/kg/day)"],
      },
      {
        id: "frequency",
        l: "Doses per day",
        d: "doseFrequency",
        min: 1,
        max: 24,
      },
    ],
    out: "doseMass",
    dg: 2,
    math: {
      label: "Weight-based dose",
      rhs: "Weight (kg) × prescribed dose (mg/kg); divide by doses/day for a daily dose",
    },
    departments: ["Pharmacy", "Medicine", "Paediatrics"],
    more: "For a per-day prescription, the result is divided evenly by the entered number of daily doses. Confirm whether the prescription is written per dose or per day before using the result.",
    f: (v) => {
      const dailyDose = v.weight * v.prescribed;
      const dose = v.basis === 0 ? dailyDose : dailyDose / v.frequency;
      return {
        val: dose,
        steps: [
          `Weight-based amount = ${r(v.weight, 2)} kg × ${r(v.prescribed, 3)} mg/kg = ${r(dailyDose, 2)} mg`,
          v.basis === 0
            ? `Amount per dose = ${r(dose, 2)} mg`
            : `Amount per dose = ${r(dailyDose, 2)} mg/day ÷ ${r(v.frequency, 0)} doses/day = ${r(dose, 2)} mg`,
          `Daily total = ${r(dose, 2)} mg/dose × ${r(v.frequency, 0)} doses/day = ${r(dose * v.frequency, 2)} mg/day`,
        ],
        note: "Arithmetic only. Verify the prescribed dose basis and frequency.",
      };
    },
  },
  {
    id: "dose-bsa",
    n: "Body-surface-area dose",
    al: "drug medication dose BSA body surface area mg square metre Mosteller",
    s: "Pharmacology",
    d: "Calculates a prescribed dose per square metre using body surface area estimated by the Mosteller equation.",
    src: "Mosteller RD. N Engl J Med 1987;317:1098",
    lim: "Use only a medicine-specific prescription. This calculation does not confirm that BSA dosing is appropriate or apply regimen-specific dose modifications or caps.",
    in: [
      { id: "weight", l: "Patient weight", d: "mass", min: 0.1, max: 500 },
      { id: "height", l: "Patient height", d: "len", min: 30, max: 250 },
      {
        id: "prescribed",
        l: "Prescribed dose",
        d: "bsaDose",
        min: 0.001,
        max: 100000,
      },
    ],
    out: "doseMass",
    dg: 2,
    math: {
      label: "BSA dose",
      rhs: "Prescribed dose (mg/m²) × √[height (cm) × weight (kg) ÷ 3600]",
    },
    departments: ["Pharmacy", "Medicine", "Oncology"],
    f: (v) => {
      const bsa = Math.sqrt((v.height * v.weight) / 3600);
      const dose = v.prescribed * bsa;
      return {
        val: dose,
        steps: [
          `BSA = √(${r(v.height, 1)} cm × ${r(v.weight, 2)} kg ÷ 3600) = ${r(bsa, 3)} m²`,
          `Dose = ${r(v.prescribed, 3)} mg/m² × ${r(bsa, 3)} m² = ${r(dose, 2)} mg`,
        ],
        note: "Arithmetic only. Verify the prescribed dose and any regimen-specific cap or adjustment.",
      };
    },
  },
  {
    id: "dose-volume",
    n: "Dose-to-volume conversion",
    al: "drug medication dose volume concentration mg mL liquid oral injectable",
    s: "Pharmacology",
    d: "Converts a prescribed medicine amount and verified product concentration into a volume.",
    src: "Standard concentration and dimensional-analysis conversion",
    lim: "Enter the concentration from the exact product being used. This does not select a dose, identify a formulation, or account for device measurement limits.",
    in: [
      {
        id: "dose",
        l: "Prescribed dose",
        d: "doseMass",
        min: 0.001,
        max: 100000,
      },
      {
        id: "concentration",
        l: "Product concentration",
        d: "drugConcentration",
        min: 0.000001,
        max: 100000,
      },
    ],
    out: "vol",
    dg: 2,
    math: {
      label: "Volume to administer",
      numerator: "Prescribed amount (mg)",
      denominator: "Product concentration (mg/mL)",
    },
    departments: ["Pharmacy", "Medicine", "Paediatrics", "Nursing"],
    f: (v) => {
      const volume = v.dose / v.concentration;
      return {
        val: volume,
        steps: [
          `Volume = prescribed amount ÷ product concentration`,
          `${r(v.dose, 3)} mg ÷ ${r(v.concentration, 4)} mg/mL = ${r(volume, 2)} mL`,
        ],
        note: "Confirm the medicine, formulation, concentration, and measuring device before use.",
      };
    },
  },
  {
    id: "dose-infusion",
    n: "Weight-based infusion rate and total dose",
    al: "drug medication infusion rate mcg kg min mg hour concentration duration total amount",
    s: "Pharmacology",
    d: "Converts a prescribed continuous weight-based dose rate and product concentration into an infusion volume rate and total amount over a duration.",
    src: "Standard dimensional-analysis infusion equations",
    lim: "Use only the prescribed infusion rate and verified product concentration. This calculation does not set or validate a titration target, pump settings, compatibility, or patient-specific monitoring.",
    in: [
      { id: "weight", l: "Patient weight", d: "mass", min: 0.1, max: 500 },
      {
        id: "rate",
        l: "Prescribed dose rate",
        d: "doseRate",
        min: 0.0001,
        max: 100000,
      },
      {
        id: "concentration",
        l: "Infusion concentration",
        d: "drugConcentration",
        min: 0.000001,
        max: 100000,
      },
      {
        id: "duration",
        l: "Infusion duration",
        d: "timeHours",
        min: 0.01,
        max: 10000,
      },
    ],
    out: "rate",
    dg: 2,
    math: {
      label: "Infusion volume rate",
      rhs: "Dose rate × weight ÷ concentration; total dose = dose rate × weight × duration",
    },
    departments: [
      "Pharmacy",
      "Medicine",
      "Emergency Medicine",
      "Intensive Care",
    ],
    more: "The result is a mathematical conversion, not an infusion order. Independently check pump units, concentration, line setup, and local monitoring requirements.",
    f: (v) => {
      const doseMgPerHour = (v.rate * v.weight * 60) / 1000;
      const volumeMlPerHour = doseMgPerHour / v.concentration;
      const totalDoseMg = doseMgPerHour * v.duration;
      const totalVolumeMl = volumeMlPerHour * v.duration;
      return {
        val: volumeMlPerHour,
        steps: [
          `Dose rate = ${r(v.rate, 4)} mcg/kg/min × ${r(v.weight, 2)} kg = ${r(v.rate * v.weight, 3)} mcg/min`,
          `Convert to hourly amount = ${r(v.rate * v.weight, 3)} mcg/min × 60 ÷ 1000 = ${r(doseMgPerHour, 3)} mg/hr`,
          `Volume rate = ${r(doseMgPerHour, 3)} mg/hr ÷ ${r(v.concentration, 4)} mg/mL = ${r(volumeMlPerHour, 3)} mL/hr`,
          `Over ${r(v.duration, 2)} hr: ${r(totalDoseMg, 3)} mg total in ${r(totalVolumeMl, 2)} mL`,
        ],
        note: "Verify all pump settings and units independently against the prescription and local protocol.",
      };
    },
  },
  {
    id: "dose-loading",
    n: "Loading dose (pharmacokinetic estimate)",
    al: "drug loading dose target concentration volume distribution bioavailability",
    s: "Pharmacology",
    d: "Estimates a loading amount from an entered target concentration, volume of distribution, and bioavailability.",
    src: "Standard pharmacokinetic loading-dose equation",
    lim: "This simplified equation omits drug-specific kinetics, target selection, dose caps, route, patient factors, and clinical monitoring. Use clinician-verified parameters only.",
    in: [
      {
        id: "target",
        l: "Prescribed target concentration",
        d: "drugLevel",
        min: 0.001,
        max: 100000,
      },
      {
        id: "volume",
        l: "Volume of distribution",
        d: "drugVolume",
        min: 0.001,
        max: 100000,
      },
      {
        id: "bioavailability",
        l: "Bioavailability",
        d: "pct",
        min: 0.01,
        max: 100,
      },
    ],
    out: "doseMass",
    dg: 2,
    math: {
      label: "Loading dose",
      rhs: "Target concentration × volume of distribution ÷ bioavailability fraction",
    },
    departments: ["Pharmacy", "Medicine"],
    f: (v) => {
      const fraction = v.bioavailability / 100;
      const dose = (v.target * v.volume) / fraction;
      return {
        val: dose,
        steps: [
          `Bioavailability fraction = ${r(v.bioavailability, 2)}% ÷ 100 = ${r(fraction, 4)}`,
          `Loading amount = ${r(v.target, 3)} mg/L × ${r(v.volume, 3)} L ÷ ${r(fraction, 4)} = ${r(dose, 2)} mg`,
        ],
        note: "A pharmacokinetic estimate only. A clinician must confirm the target and medicine-specific regimen.",
      };
    },
  },
  {
    id: "dose-maintenance",
    n: "Maintenance dose (pharmacokinetic estimate)",
    al: "drug maintenance dose target concentration clearance interval bioavailability",
    s: "Pharmacology",
    d: "Estimates an amount per dosing interval from an entered target concentration, clearance, interval, and bioavailability.",
    src: "Standard pharmacokinetic maintenance-dose equation",
    lim: "This simplified equation assumes steady-state linear pharmacokinetics and omits drug-specific kinetics, dose limits, route, patient factors, and clinical monitoring. Use clinician-verified parameters only.",
    in: [
      {
        id: "target",
        l: "Prescribed target concentration",
        d: "drugLevel",
        min: 0.001,
        max: 100000,
      },
      {
        id: "clearance",
        l: "Medicine clearance",
        d: "drugClearance",
        min: 0.001,
        max: 100000,
      },
      {
        id: "interval",
        l: "Dosing interval",
        d: "doseInterval",
        min: 0.01,
        max: 10000,
      },
      {
        id: "bioavailability",
        l: "Bioavailability",
        d: "pct",
        min: 0.01,
        max: 100,
      },
    ],
    out: "doseMass",
    dg: 2,
    math: {
      label: "Maintenance amount per interval",
      rhs: "Target concentration × clearance × dosing interval ÷ bioavailability fraction",
    },
    departments: ["Pharmacy", "Medicine"],
    f: (v) => {
      const fraction = v.bioavailability / 100;
      const dose = (v.target * v.clearance * v.interval) / fraction;
      return {
        val: dose,
        steps: [
          `Bioavailability fraction = ${r(v.bioavailability, 2)}% ÷ 100 = ${r(fraction, 4)}`,
          `Amount per interval = ${r(v.target, 3)} mg/L × ${r(v.clearance, 3)} L/hr × ${r(v.interval, 2)} hr ÷ ${r(fraction, 4)} = ${r(dose, 2)} mg`,
        ],
        note: "A pharmacokinetic estimate only. A clinician must confirm the target and medicine-specific regimen.",
      };
    },
  },
  {
    id: "dose-pediatric-cap",
    n: "Paediatric weight-based dose with maximum",
    al: "paediatric pediatric child drug dose weight mg kg maximum cap adult",
    s: "Pharmacology",
    d: "Calculates a prescribed per-dose amount by weight and applies the maximum per-dose limit entered by the user.",
    src: "Standard dimensional-analysis dosing equation",
    lim: "Enter a medicine-specific prescribed dose and verified maximum. This does not determine a safe paediatric dose or check age, indication, organ function, formulation, or daily maximum.",
    in: [
      { id: "weight", l: "Patient weight", d: "mass", min: 0.1, max: 500 },
      {
        id: "prescribed",
        l: "Prescribed dose per kg per dose",
        d: "doseMass",
        min: 0.001,
        max: 100000,
      },
      {
        id: "maximum",
        l: "Verified maximum per dose (adult maximum if applicable)",
        d: "doseMass",
        min: 0.001,
        max: 100000,
      },
    ],
    out: "doseMass",
    dg: 2,
    math: {
      label: "Capped dose",
      rhs: "Lower of (weight × prescribed dose per kg per dose) or verified maximum per dose",
    },
    departments: ["Pharmacy", "Paediatrics"],
    f: (v) => {
      const calculated = v.weight * v.prescribed;
      const dose = Math.min(calculated, v.maximum);
      return {
        val: dose,
        steps: [
          `Weight-based amount = ${r(v.weight, 2)} kg × ${r(v.prescribed, 3)} mg/kg/dose = ${r(calculated, 2)} mg`,
          `Compare with verified maximum = ${r(v.maximum, 2)} mg per dose`,
          `Amount after cap = ${r(dose, 2)} mg per dose`,
        ],
        note:
          calculated > v.maximum
            ? "The calculated amount exceeded the entered maximum and was capped. Verify that maximum for this medicine and patient."
            : "The calculated amount is below the entered maximum. Verify the prescribed dose and maximum independently.",
      };
    },
  },
];

export const GC: Record<string, string> = {
  r: "#FB7185",
  o: "#FB923C",
  a: "#FBBF24",
  l: "#A3E635",
  g: "#34D399",
};
// Gauge zones in base output units: [upper bound, colour key]
export const ZG: Record<
  string,
  { min: number; max: number; z: [number, string][] }
> = {
  bmi: {
    min: 12,
    max: 40,
    z: [
      [18.5, "a"],
      [25, "g"],
      [30, "a"],
      [40, "r"],
    ],
  },
  map: {
    min: 40,
    max: 140,
    z: [
      [65, "r"],
      [100, "g"],
      [140, "a"],
    ],
  },
  qtc: {
    min: 330,
    max: 550,
    z: [
      [450, "g"],
      [470, "a"],
      [550, "r"],
    ],
  },
  pf: {
    min: 0,
    max: 500,
    z: [
      [100, "r"],
      [200, "o"],
      [300, "a"],
      [500, "g"],
    ],
  },
  crcl: {
    min: 0,
    max: 140,
    z: [
      [15, "r"],
      [30, "o"],
      [60, "a"],
      [90, "l"],
      [140, "g"],
    ],
  },
  ag: {
    min: 0,
    max: 30,
    z: [
      [8, "a"],
      [12, "g"],
      [30, "r"],
    ],
  },
  cca: {
    min: 6,
    max: 13,
    z: [
      [8.5, "r"],
      [10.5, "g"],
      [13, "a"],
    ],
  },
};

export const IC: Record<string, string> = {
  General: "scale",
  Pharmacology: "scale",
  Cardiovascular: "heart",
  Respiratory: "lungs",
  Renal: "droplet",
  Endocrine: "endocrine",
  Paediatrics: "paediatrics",
  Reproductive: "paediatrics",
  Nervous: "ecg",
  Gastrointestinal: "droplet",
  Rehabilitation: "scale",
  Haematology: "droplet",
  Ophthalmology: "target",
  Integumentary: "scale",
};
export const HU: Record<string, number> = {
  General: 220,
  Pharmacology: 315,
  Cardiovascular: 350,
  Respiratory: 195,
  Renal: 210,
  Endocrine: 280,
  Paediatrics: 35,
  Reproductive: 300,
  Nervous: 245,
  Gastrointestinal: 35,
  Rehabilitation: 195,
  Haematology: 280,
  Ophthalmology: 195,
  Integumentary: 35,
};

// Merge the cardiology pack (lib/cardio.ts)
F.push(...cardio);
Object.assign(ZG, cardioZG);
Object.assign(IC, cardioIC);
Object.assign(HU, cardioHU);

// Merge the anthropology pack (lib/anthropometry.ts)
F.push(...anthropometry);
Object.assign(ZG, anthropometryZG);

// Merge the paediatrics pack (lib/pediatrics/formulas.ts)
F.push(pedsWfaZ, pedsLfaZ, pedsMUACScreen);

// Merge the physical activity pack (lib/physicalActivity.ts)
F.push(...physicalActivity);

const systemByTopic: Record<string, string> = {
  Haemodynamics: "Cardiovascular",
  Echo: "Cardiovascular",
  ECG: "Cardiovascular",
  "Risk scores": "Cardiovascular",
  Lipids: "Cardiovascular",
  Paediatrics: "Paediatrics",
  Rehabilitation: "General",
  Haematology: "General",
  Ophthalmology: "General",
};
const departmentsByTopic: Record<string, string[]> = {
  General: ["Medicine"],
  Haemodynamics: ["Cardiology", "Emergency Medicine", "Intensive Care"],
  Echo: ["Cardiology", "Intensive Care"],
  ECG: ["Cardiology", "Emergency Medicine", "Medicine"],
  "Risk scores": ["Cardiology", "Emergency Medicine", "Medicine"],
  Lipids: ["Cardiology", "Endocrinology", "Medicine"],
  Respiratory: ["Respiratory Medicine", "Emergency Medicine", "Intensive Care"],
  Renal: ["Medicine", "Nephrology"],
  Endocrine: ["Medicine", "Endocrinology"],
  Paediatrics: ["Paediatrics"],
  Gastrointestinal: ["Gastroenterology", "Emergency Medicine", "Surgery"],
  Reproductive: ["Obstetrics & Gynaecology"],
  Nervous: ["Neurology", "Emergency Medicine"],
  Rehabilitation: ["Physiotherapy", "Rehabilitation Medicine"],
  Haematology: ["Haematology", "Medicine"],
  Ophthalmology: ["Ophthalmology"],
};
const departmentsByFormula: Record<string, string[]> = {
  bmi: ["Medicine", "Physiotherapy"],
  bsa: ["Medicine", "Oncology"],
  map: ["Medicine", "Emergency Medicine", "Anaesthesia", "Intensive Care"],
  qtc: ["Cardiology", "Emergency Medicine", "Medicine"],
  pf: ["Respiratory Medicine", "Emergency Medicine", "Intensive Care"],
  crcl: ["Medicine", "Nephrology"],
  ag: ["Emergency Medicine", "Intensive Care", "Nephrology"],
  cca: ["Medicine", "Endocrinology"],
  fl: ["Paediatrics", "Surgery"],
  pky: ["Respiratory Medicine", "Primary Care"],
  edd: ["Obstetrics & Gynaecology"],
  gcs: ["Neurology", "Emergency Medicine", "Intensive Care", "Surgery"],
  phq2: ["Psychiatry", "Primary Care", "Medicine"],
  se: ["Ophthalmology"],
  tug: ["Physiotherapy", "Rehabilitation Medicine"],
  sixmwd: ["Physiotherapy", "Rehabilitation Medicine"],
  "outcome-change": ["Physiotherapy", "Rehabilitation Medicine"],
  ivdrip: ["Medicine", "Surgery", "Paediatrics", "Emergency Medicine"],
  egfr: ["Medicine", "Nephrology"],
  anc: ["Haematology", "Medicine"],
  fena: ["Nephrology", "Emergency Medicine"],
  gbs: ["Gastroenterology", "Emergency Medicine", "Surgery"],
  rcri: ["Surgery", "Medicine"],
  news2: ["Medicine", "Emergency Medicine", "Surgery", "Intensive Care"],
  winters: ["Medicine", "Emergency Medicine", "Intensive Care", "Nephrology"],
  "corrected-na": [
    "Endocrinology",
    "Medicine",
    "Emergency Medicine",
    "Intensive Care",
  ],
  "potassium-deficit": [
    "Nephrology",
    "Emergency Medicine",
    "Medicine",
    "Intensive Care",
  ],
  "serum-osmolality": [
    "Medicine",
    "Nephrology",
    "Emergency Medicine",
    "Intensive Care",
  ],
  "osmolar-gap": [
    "Emergency Medicine",
    "Intensive Care",
    "Nephrology",
    "Medicine",
  ],
  "free-water-deficit": [
    "Medicine",
    "Nephrology",
    "Emergency Medicine",
    "Intensive Care",
  ],
  "albumin-corrected-ag": [
    "Medicine",
    "Nephrology",
    "Emergency Medicine",
    "Intensive Care",
  ],
  "delta-ratio": [
    "Medicine",
    "Nephrology",
    "Emergency Medicine",
    "Intensive Care",
  ],
  ibw: ["Medicine", "Anaesthesia", "Respiratory Medicine", "Nutrition"],
  "adjusted-weight": ["Medicine", "Anaesthesia", "Pharmacy", "Nutrition"],
  qsofa: ["Emergency Medicine", "Medicine", "Intensive Care"],
  curb65: ["Respiratory Medicine", "Emergency Medicine", "Medicine"],
  "maddrey-mdf": ["Gastroenterology", "Medicine"],
  "child-pugh": ["Gastroenterology", "Medicine", "Surgery"],
  apgar: ["Paediatrics", "Neonatology", "Obstetrics & Gynaecology"],
  bishop: ["Obstetrics & Gynaecology", "Paediatrics"],
  "corrected-retic": ["Haematology", "Medicine"],
  "retic-production-index": ["Haematology", "Medicine"],
  "schwartz-egfr": ["Paediatrics", "Nephrology", "Medicine"],
  feurea: ["Nephrology", "Emergency Medicine", "Medicine"],
  "homa-ir": ["Endocrinology", "Medicine", "Primary Care"],
  "urine-acr": ["Nephrology", "Medicine", "Primary Care", "Endocrinology"],
  "risk-reduction": ["Medicine", "Primary Care", "Public Health"],
  "estimated-average-glucose": ["Endocrinology", "Medicine", "Primary Care"],
  parkland: ["Burns", "Emergency Medicine", "Surgery"],
  "dose-weight": ["Pharmacy", "Medicine", "Paediatrics"],
  "dose-bsa": ["Pharmacy", "Medicine", "Oncology"],
  "dose-volume": ["Pharmacy", "Medicine", "Paediatrics", "Nursing"],
  "dose-infusion": [
    "Pharmacy",
    "Medicine",
    "Emergency Medicine",
    "Intensive Care",
  ],
  "dose-loading": ["Pharmacy", "Medicine"],
  "dose-maintenance": ["Pharmacy", "Medicine"],
  "dose-pediatric-cap": ["Pharmacy", "Paediatrics"],
  apri: ["Gastroenterology", "Medicine"],
  pp: ["Cardiology", "Emergency Medicine", "Intensive Care"],
  si: ["Cardiology", "Emergency Medicine", "Intensive Care"],
  sv: ["Cardiology", "Anaesthesia", "Intensive Care"],
  co: ["Cardiology", "Anaesthesia", "Intensive Care"],
  ci: ["Cardiology", "Anaesthesia", "Intensive Care"],
  svr: ["Cardiology", "Anaesthesia", "Intensive Care"],
  pvr: ["Cardiology", "Anaesthesia", "Intensive Care"],
  do2: ["Cardiology", "Anaesthesia", "Intensive Care"],
  ef: ["Cardiology", "Intensive Care"],
  fs: ["Cardiology", "Intensive Care"],
  grad: ["Cardiology", "Intensive Care"],
  ava: ["Cardiology", "Intensive Care"],
  rvsp: ["Cardiology", "Intensive Care"],
  qtcf: ["Cardiology", "Emergency Medicine", "Medicine"],
  qtck: ["Cardiology", "Emergency Medicine", "Medicine"],
  qtch: ["Cardiology", "Emergency Medicine", "Medicine"],
  hrs: ["Cardiology", "Emergency Medicine", "Medicine"],
  cha: ["Cardiology", "Medicine"],
  bled: ["Cardiology", "Medicine"],
  heart: ["Cardiology", "Emergency Medicine"],
  timi: ["Cardiology", "Emergency Medicine"],
  wpe: ["Medicine", "Emergency Medicine", "Surgery"],
  wdvt: ["Medicine", "Emergency Medicine", "Surgery"],
  duke: ["Cardiology"],
  ldl: ["Cardiology", "Endocrinology", "Medicine"],
  nhdl: ["Cardiology", "Endocrinology", "Medicine"],
};
const mathByFormula: Record<string, FormulaMath> = {
  pp: { label: "Pulse pressure", rhs: "Systolic BP − Diastolic BP" },
  si: {
    label: "Shock index",
    numerator: "Heart rate (beats/min)",
    denominator: "Systolic BP (mmHg)",
  },
  sv: {
    label: "Stroke volume",
    rhs: "End-diastolic volume − End-systolic volume",
  },
  co: { label: "Cardiac output", rhs: "Heart rate × Stroke volume" },
  ci: {
    label: "Cardiac index",
    numerator: "Cardiac output",
    denominator: "Body surface area",
  },
  svr: {
    label: "SVR",
    numerator: "80 × (Mean arterial pressure − Central venous pressure)",
    denominator: "Cardiac output",
  },
  pvr: {
    label: "PVR",
    numerator: "80 × (Mean pulmonary artery pressure − Wedge pressure)",
    denominator: "Cardiac output",
  },
  do2: {
    label: "Oxygen delivery",
    rhs: "Cardiac output × Arterial oxygen content × 10",
  },
  ef: {
    label: "Ejection fraction (%)",
    numerator: "End-diastolic volume − End-systolic volume",
    denominator: "End-diastolic volume",
    rhs: "× 100",
  },
  fs: {
    label: "Fractional shortening (%)",
    numerator: "LVIDd − LVIDs",
    denominator: "LVIDd",
    rhs: "× 100",
  },
  grad: { label: "Pressure gradient", rhs: "4 × (Peak velocity)²" },
  ava: {
    label: "Aortic valve area",
    numerator: "LVOT area × LVOT VTI",
    denominator: "Aortic valve VTI",
  },
  rvsp: { label: "RVSP", rhs: "4 × (TR velocity)² + Right atrial pressure" },
  qtcf: {
    label: "QTc (Fridericia)",
    numerator: "QT interval",
    denominator: "RR interval^(1/3)",
  },
  qtck: { label: "QTc (Framingham)", rhs: "QT + 154 × (1 − RR interval)" },
  qtch: { label: "QTc (Hodges)", rhs: "QT + 1.75 × (Heart rate − 60)" },
  hrs: {
    label: "Heart rate",
    numerator: "300",
    denominator: "Number of large ECG boxes between R waves",
  },
  cha: {
    label: "CHA₂DS₂-VASc",
    rhs: "Sum of points for each applicable risk factor",
  },
  bled: {
    label: "HAS-BLED",
    rhs: "Sum of points for each applicable risk factor",
  },
  heart: {
    label: "HEART score",
    rhs: "History + ECG + Age + Risk factors + Troponin points",
  },
  timi: {
    label: "TIMI score",
    rhs: "Sum of points for each applicable criterion",
  },
  wpe: {
    label: "Wells score (PE)",
    rhs: "Sum of points for each applicable criterion",
  },
  wdvt: {
    label: "Wells score (DVT)",
    rhs: "Sum of points for each applicable criterion",
  },
  rcri: { label: "RCRI", rhs: "Sum of points for each applicable risk factor" },
  duke: {
    label: "Duke treadmill score",
    rhs: "Exercise time − 5 × ST deviation − 4 × angina index",
  },
  ldl: {
    label: "LDL cholesterol",
    prefix: "Total cholesterol − HDL cholesterol − (",
    numerator: "Triglycerides",
    denominator: "5",
    suffix: ")",
  },
  nhdl: {
    label: "Non-HDL cholesterol",
    rhs: "Total cholesterol − HDL cholesterol",
  },
};
for (const formula of F) {
  formula.systems = [systemByTopic[formula.s] ?? formula.s];
  formula.departments =
    departmentsByFormula[formula.id] ??
    formula.departments ??
    departmentsByTopic[formula.s] ??
    [];
  formula.math ??= mathByFormula[formula.id];
}
