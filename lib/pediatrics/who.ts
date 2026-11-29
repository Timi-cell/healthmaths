import type { Reference } from "./lms";

// ---------------------------------------------------------------------------
// WHO Child Growth Standards reference datasets (CDC-hosted CSVs).
// Source: https://ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/
// These files cover birth to 24 months. Age 0 = birth; months are single-month
// points (0, 1, 2, ... 24). LMS interpolation is linear between adjacent rows.
// ---------------------------------------------------------------------------

// Weight-for-age BOYS 0–24 months (kg). Columns: Month,L,M,S,...
const WFA_BOYS_0_24: [number, number, number, number][] = [
  [0, 0.3487, 3.3464, 0.14602],
  [1, 0.2297, 4.4709, 0.13395],
  [2, 0.197, 5.5675, 0.12385],
  [3, 0.1738, 6.3762, 0.11727],
  [4, 0.1553, 7.0023, 0.11316],
  [5, 0.1395, 7.5105, 0.1108],
  [6, 0.1257, 7.934, 0.10958],
  [7, 0.1134, 8.297, 0.10902],
  [8, 0.1021, 8.6151, 0.10882],
  [9, 0.0917, 8.9014, 0.10881],
  [10, 0.082, 9.1649, 0.10891],
  [11, 0.073, 9.4122, 0.10906],
  [12, 0.0644, 9.6479, 0.10925],
  [13, 0.0563, 9.8749, 0.10949],
  [14, 0.0487, 10.0953, 0.10976],
  [15, 0.0413, 10.3108, 0.11007],
  [16, 0.0343, 10.5228, 0.11041],
  [17, 0.0275, 10.7319, 0.11079],
  [18, 0.0211, 10.9385, 0.11119],
  [19, 0.0148, 11.143, 0.11164],
  [20, 0.0087, 11.3462, 0.11211],
  [21, 0.0029, 11.5486, 0.11261],
  [22, -0.0028, 11.7504, 0.11314],
  [23, -0.0083, 11.9514, 0.11369],
  [24, -0.0137, 12.1515, 0.11426],
];

// Weight-for-age GIRLS 0–24 months (kg).
const WFA_GIRLS_0_24: [number, number, number, number][] = [
  [0, 0.3809, 3.2322, 0.14171],
  [1, 0.1714, 4.1873, 0.13724],
  [2, 0.0962, 5.1282, 0.13],
  [3, 0.0402, 5.8458, 0.12619],
  [4, -0.005, 6.4237, 0.12402],
  [5, -0.043, 6.8985, 0.12274],
  [6, -0.0756, 7.297, 0.12204],
  [7, -0.1039, 7.6422, 0.12178],
  [8, -0.1288, 7.9487, 0.12181],
  [9, -0.1507, 8.2254, 0.12199],
  [10, -0.17, 8.48, 0.12223],
  [11, -0.1872, 8.7192, 0.12247],
  [12, -0.2024, 8.9481, 0.12268],
  [13, -0.2158, 9.1699, 0.12283],
  [14, -0.2278, 9.387, 0.12294],
  [15, -0.2384, 9.6008, 0.12299],
  [16, -0.2478, 9.8124, 0.12303],
  [17, -0.2562, 10.0226, 0.12306],
  [18, -0.2637, 10.2315, 0.12309],
  [19, -0.2703, 10.4393, 0.12315],
  [20, -0.2762, 10.6464, 0.12323],
  [21, -0.2815, 10.8534, 0.12335],
  [22, -0.2862, 11.0608, 0.1235],
  [23, -0.2903, 11.2688, 0.12369],
  [24, -0.2941, 11.4775, 0.1239],
];

// Length-for-age BOYS 0–24 months (cm).
const LFA_BOYS_0_24: [number, number, number, number][] = [
  [0, 1, 49.8842, 0.03795],
  [1, 1, 54.7244, 0.03557],
  [2, 1, 58.4249, 0.03424],
  [3, 1, 61.4292, 0.03328],
  [4, 1, 63.886, 0.03257],
  [5, 1, 65.9026, 0.03204],
  [6, 1, 67.6236, 0.03165],
  [7, 1, 69.1645, 0.03139],
  [8, 1, 70.5994, 0.03124],
  [9, 1, 71.9687, 0.03117],
  [10, 1, 73.2812, 0.03118],
  [11, 1, 74.5388, 0.03125],
  [12, 1, 75.7488, 0.03137],
  [13, 1, 76.9186, 0.03154],
  [14, 1, 78.0497, 0.03174],
  [15, 1, 79.1458, 0.03197],
  [16, 1, 80.2113, 0.03222],
  [17, 1, 81.2487, 0.0325],
  [18, 1, 82.2587, 0.03279],
  [19, 1, 83.2418, 0.0331],
  [20, 1, 84.1996, 0.03342],
  [21, 1, 85.1348, 0.03376],
  [22, 1, 86.0477, 0.0341],
  [23, 1, 86.941, 0.03445],
  [24, 1, 87.8161, 0.03479],
];

// Length-for-age GIRLS 0–24 months (cm).
const LFA_GIRLS_0_24: [number, number, number, number][] = [
  [0, 1, 49.1477, 0.0379],
  [1, 1, 53.6872, 0.0364],
  [2, 1, 57.0673, 0.03568],
  [3, 1, 59.8029, 0.0352],
  [4, 1, 62.0899, 0.03486],
  [5, 1, 64.0301, 0.03463],
  [6, 1, 65.7311, 0.03448],
  [7, 1, 67.2873, 0.03441],
  [8, 1, 68.7498, 0.0344],
  [9, 1, 70.1435, 0.03444],
  [10, 1, 71.4818, 0.03452],
  [11, 1, 72.771, 0.03464],
  [12, 1, 74.015, 0.03479],
  [13, 1, 75.2176, 0.03496],
  [14, 1, 76.3817, 0.03514],
  [15, 1, 77.5099, 0.03534],
  [16, 1, 78.6055, 0.03555],
  [17, 1, 79.671, 0.03576],
  [18, 1, 80.7079, 0.03598],
  [19, 1, 81.7182, 0.0362],
  [20, 1, 82.7036, 0.03643],
  [21, 1, 83.6654, 0.03666],
  [22, 1, 84.604, 0.03688],
  [23, 1, 85.5202, 0.03711],
  [24, 1, 86.4153, 0.03734],
];

const rowsFrom = (data: [number, number, number, number][]): import("./lms").LMSRow[] =>
  data.map(([month, L, M, S]) => ({ month, L, M, S }));

export const WHO_REFERENCES: Reference[] = [
  {
    id: "who-wfa-boys-0-24",
    name: "WHO weight-for-age, boys, birth–24 months",
    sex: "male",
    indicator: "weight-for-age",
    unit: "kg",
    months: WFA_BOYS_0_24.map(([m]) => m),
    rows: rowsFrom(WFA_BOYS_0_24),
    provenance:
      "WHO Child Growth Standards, weight-for-age boys birth to 24 months. CDC-hosted CSV: WHO-Boys-Weight-for-age-Percentiles.csv (ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/).",
    supportedMonths: [0, 24],
  },
  {
    id: "who-wfa-girls-0-24",
    name: "WHO weight-for-age, girls, birth–24 months",
    sex: "female",
    indicator: "weight-for-age",
    unit: "kg",
    months: WFA_GIRLS_0_24.map(([m]) => m),
    rows: rowsFrom(WFA_GIRLS_0_24),
    provenance:
      "WHO Child Growth Standards, weight-for-age girls birth to 24 months. CDC-hosted CSV: WHO-Girls-Weight-for-age Percentiles.csv (ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/).",
    supportedMonths: [0, 24],
  },
  {
    id: "who-lfa-boys-0-24",
    name: "WHO length-for-age, boys, birth–24 months",
    sex: "male",
    indicator: "length-for-age",
    unit: "cm",
    months: LFA_BOYS_0_24.map(([m]) => m),
    rows: rowsFrom(LFA_BOYS_0_24),
    provenance:
      "WHO Child Growth Standards, length-for-age boys birth to 24 months. CDC-hosted CSV: WHO-Boys-Length-for-age-Percentiles.csv (ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/).",
    supportedMonths: [0, 24],
  },
  {
    id: "who-lfa-girls-0-24",
    name: "WHO length-for-age, girls, birth–24 months",
    sex: "female",
    indicator: "length-for-age",
    unit: "cm",
    months: LFA_GIRLS_0_24.map(([m]) => m),
    rows: rowsFrom(LFA_GIRLS_0_24),
    provenance:
      "WHO Child Growth Standards, length-for-age girls birth to 24 months. CDC-hosted CSV: WHO-Girls-Length-for-age-Percentiles.csv (ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/).",
    supportedMonths: [0, 24],
  },
];

export function findReference(
  indicator: "weight-for-age" | "length-for-age",
  sex: "male" | "female",
): Reference | undefined {
  return WHO_REFERENCES.find(
    (r) => r.indicator === indicator && r.sex === sex,
  );
}

export const UNSUPPORTED_INDICATORS = [
  { id: "who-wfa-boys-24-60", note: "WHO weight-for-age boys 24–60 months: source dataset not yet loaded." },
  { id: "who-wfa-girls-24-60", note: "WHO weight-for-age girls 24–60 months: source dataset not yet loaded." },
  { id: "who-lfa-boys-24-60", note: "WHO length/stature-for-age boys 24–60 months: source dataset not yet loaded." },
  { id: "who-lfa-girls-24-60", note: "WHO length/stature-for-age girls 24–60 months: source dataset not yet loaded." },
  { id: "who-bmi-boys-0-60", note: "WHO BMI-for-age boys 0–60 months: source dataset not yet loaded." },
  { id: "who-bmi-girls-0-60", note: "WHO BMI-for-age girls 0–60 months: source dataset not yet loaded." },
  { id: "who-cdc-boys-2-20", note: "CDC weight-for-age / stature-for-age / BMI-for-age boys 2–20 years: CDC (non-WHO) reference; source dataset not yet loaded." },
  { id: "who-cdc-girls-2-20", note: "CDC weight-for-age / stature-for-age / BMI-for-age girls 2–20 years: CDC (non-WHO) reference; source dataset not yet loaded." },
];
