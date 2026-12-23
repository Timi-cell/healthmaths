export type WhatsNewEntry = {
  id: string;
  title: string;
  body: string[];
  date?: string;
  action?: { label: string; formulaId: string };
};

// Add a new, never-reused ID here before deploying a release with news.
// The What's New indicator stays visible until each user clears all updates.
export const WHATS_NEW: WhatsNewEntry[] = [
  {
    id: "2026-11-drug-dosage-calculations",
    title: "Drug dosage calculations",
    body: [
      "Explore weight-based, body-surface-area, dose-to-volume, infusion, loading and maintenance, and capped paediatric dose calculations.",
      "Verify every value, unit, dose limit, and protocol with a qualified clinician.",
    ],
    date: "Nov 15, 2026",
    action: { label: "Try it out", formulaId: "dose-weight" },
  },
  {
    id: "2026-11-paediatric-maintenance-fluids-update",
    title: "Paediatric maintenance fluids",
    body: [
      "The 4-2-1 maintenance fluid calculator has been updated with a defined weight range of 3–60 kg and a maximum calculated routine maintenance rate of 100 mL/hr.",
      "Neonates and premature infants are excluded. Always assess individual fluid requirements and verify calculations against appropriate clinical guidelines.",
    ],
    date: "Nov 21, 2026",
    action: { label: "Try it out", formulaId: "fl" },
  },
  {
    id: "2026-11-anthropometry-paediatrics",
    title: "Anthropometry and paediatric growth",
    body: [
      "New adult anthropometry calculators: WHR, WHtR, ponderal index, BAI, ABSI, BRI, conicity index, predicted body weight, four-site skinfold sum, MAMC, MAMA, Durnin–Womersley body density, Siri body-fat %, fat mass and fat-free mass, plus measurement recorders for weight, height, waist, hip, MUAC, head and calf circumference.",
      "New paediatric calculators: WHO weight-for-age and length-for-age z-scores (0–24 months, LMS method), and WHO MUAC nutritional screening (6–59 months, SAM/MAM/Normal with oedema rule).",
      "Always verify results against local clinical protocols before making care decisions.",
    ],
    date: "Nov 29, 2026",
    action: { label: "Try it out", formulaId: "whr" },
  },
  {
    id: "2026-11-app-update",
    title: "New UI and improved navigation",
    body: [
      "HealthMaths has been updated with a new user interface, including a new colour scheme, improved navigation, and a new home screen.",
      "The new interface is designed to improve usability and accessibility, making it easier for users to find the information they need and perform calculations quickly and accurately.",
    ],
    date: "Nov 29, 2026",
  },
  {
    id: "2026-12-christmas-update",
    title: "December with HealthMaths🎄",
    body: [
      "HealthMaths has been updated with a festive theme for the holiday season. We hope you enjoy the new look and feel of the app and we wish you a happy new month!",
    ],
    date: "Dec 1, 2026",
  },
  {
    id: "2026-12-maddrey-mdf",
    title: "Maddrey’s Modified Discriminant Function",
    body: [
      "New hepatology calculator: Maddrey’s Modified Discriminant Function (mDF) for severity and short-term prognosis of alcohol-associated hepatitis.",
      "Supports bilirubin in mg/dL or µmol/L with automatic conversion.",
    ],
    date: "Dec 23, 2026",
    action: { label: "Try it out", formulaId: "maddrey-mdf" },
  },
];
