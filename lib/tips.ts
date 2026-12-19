export type Tip = {
  id: string;
  text: string;
  kind: "profile" | "clinical";
};

// Shown more frequently to users who haven't completed their profile.
export const PROFILE_TIP: Tip = {
  id: "complete-profile",
  text: "Tip: Complete your profile to personalize your HealthMaths experience.",
  kind: "profile",
};

export const CLINICAL_TIPS: Tip[] = [
  // ==========================================
  // ANTHROPOMETRY & NUTRITION
  // ==========================================
  {
    id: "bmi-screen",
    text: "Tip: BMI is a screening tool, not a diagnosis. It does not distinguish muscle from fat.",
    kind: "clinical",
  },
  {
    id: "bmi-populations",
    text: "Tip: Standard adult BMI categories should not be applied directly to children. Use age- and sex-specific growth charts.",
    kind: "clinical",
  },
  {
    id: "bmi-pregnancy",
    text: "Tip: BMI interpretation during pregnancy requires special consideration. Pre-pregnancy BMI is commonly used for weight-related assessment.",
    kind: "clinical",
  },
  {
    id: "bmi-units",
    text: "Tip: BMI requires weight in kilograms and height in metres squared. Check your units before calculating.",
    kind: "clinical",
  },
  {
    id: "bsa",
    text: "Tip: Body surface area (BSA) is commonly used in chemotherapy dosing. Always verify the formula and dosing protocol required.",
    kind: "clinical",
  },
  {
    id: "bsa-mosteller",
    text: "Tip: The Mosteller formula estimates BSA using weight and height. Ensure both measurements are accurate.",
    kind: "clinical",
  },
  {
    id: "ideal-body-weight",
    text: "Tip: Ideal body weight is an estimate, not a measurement of actual body composition.",
    kind: "clinical",
  },
  {
    id: "weight-height",
    text: "Tip: Accurate height and weight measurements are essential for reliable anthropometric calculations.",
    kind: "clinical",
  },
  {
    id: "waist-circumference",
    text: "Tip: Waist circumference can provide additional information about central adiposity and cardiometabolic risk.",
    kind: "clinical",
  },
  {
    id: "growth-charts",
    text: "Tip: Children's growth should be assessed using appropriate age- and sex-specific growth charts, not adult reference ranges.",
    kind: "clinical",
  },
  {
    id: "weight-for-age",
    text: "Tip: Weight-for-age alone cannot distinguish between wasting and stunting. Consider other growth indicators.",
    kind: "clinical",
  },
  {
    id: "bmi-limitations",
    text: "Tip: BMI may be misleading in athletes, individuals with oedema, and people with unusual body composition.",
    kind: "clinical",
  },

  // ==========================================
  // FLUIDS & ELECTROLYTES
  // ==========================================
  {
    id: "maintenance-4-2-1",
    text: "Tip: The 4-2-1 rule estimates hourly maintenance fluids: 4 mL/kg/hr for the first 10 kg, 2 for the next 10 kg, then 1 for each kg above 20.",
    kind: "clinical",
  },
  {
    id: "maintenance-formula",
    text: "Tip: The Holliday-Segar method estimates daily maintenance fluid requirements using 100-50-20 mL/kg/day weight bands.",
    kind: "clinical",
  },
  {
    id: "maintenance-not-prescription",
    text: "Tip: Calculated maintenance fluid requirements are estimates. Actual prescriptions must account for clinical condition, ongoing losses and fluid balance.",
    kind: "clinical",
  },
  {
    id: "neonatal-fluids",
    text: "Tip: Neonates have different fluid requirements from older children. Use neonatal-specific guidelines rather than the routine 4-2-1 rule.",
    kind: "clinical",
  },
  {
    id: "fluid-deficit",
    text: "Tip: Fluid deficit calculations estimate dehydration-related fluid loss. Assess the patient clinically before planning replacement.",
    kind: "clinical",
  },
  {
    id: "fluid-balance",
    text: "Tip: Fluid balance is the difference between fluid intake and output. Remember to account for all relevant sources.",
    kind: "clinical",
  },
  {
    id: "ongoing-losses",
    text: "Tip: Maintenance fluids do not automatically replace ongoing abnormal losses such as vomiting, diarrhoea or excessive drainage.",
    kind: "clinical",
  },
  {
    id: "fluid-overload",
    text: "Tip: Excess fluid administration can cause fluid overload. Monitor clinical status, urine output and fluid balance.",
    kind: "clinical",
  },
  {
    id: "isotonic-fluid",
    text: "Tip: Isotonic maintenance fluids are recommended for many hospitalized children, but fluid choice must follow patient-specific guidelines.",
    kind: "clinical",
  },
  {
    id: "sodium-correction",
    text: "Tip: Sodium abnormalities require careful assessment and monitored correction. Overly rapid correction can cause serious neurological complications.",
    kind: "clinical",
  },
  {
    id: "potassium-safety",
    text: "Tip: Never administer potassium chloride by direct IV push. Potassium replacement requires appropriate dilution and controlled administration.",
    kind: "clinical",
  },
  {
    id: "urine-output",
    text: "Tip: Urine output is an important indicator of renal perfusion and fluid status. Interpret it in the context of the patient's condition.",
    kind: "clinical",
  },

  // ==========================================
  // PHARMACOLOGY & DRUG DOSING
  // ==========================================
  {
    id: "weight-based-dose",
    text: "Tip: Always confirm a patient's current weight in kilograms before performing a weight-based dose calculation.",
    kind: "clinical",
  },
  {
    id: "dose-limits",
    text: "Tip: Always check recommended dose limits and maximum daily doses before administering a calculated dose.",
    kind: "clinical",
  },
  {
    id: "mg-vs-mcg",
    text: "Tip: Milligrams (mg) and micrograms (mcg) are not interchangeable. One milligram equals 1,000 micrograms.",
    kind: "clinical",
  },
  {
    id: "dose-per-kg",
    text: "Tip: Distinguish between mg/kg/dose and mg/kg/day. Confusing them can lead to significant dosing errors.",
    kind: "clinical",
  },
  {
    id: "dose-frequency",
    text: "Tip: A daily dose may need to be divided according to the prescribed dosing frequency. Always verify the number of doses per day.",
    kind: "clinical",
  },
  {
    id: "drug-concentration",
    text: "Tip: Drug concentration tells you how much medication is present in a given volume. Check it before calculating the administration volume.",
    kind: "clinical",
  },
  {
    id: "dose-volume",
    text: "Tip: To calculate administration volume, divide the required dose by the available drug concentration. Ensure the units are compatible.",
    kind: "clinical",
  },
  {
    id: "maximum-adult-dose",
    text: "Tip: A calculated paediatric dose should not automatically exceed the recommended maximum adult dose.",
    kind: "clinical",
  },
  {
    id: "renal-dosing",
    text: "Tip: Renal impairment can affect drug elimination. Check whether a medication requires renal dose adjustment.",
    kind: "clinical",
  },
  {
    id: "creatinine-clearance",
    text: "Tip: Creatinine clearance estimates renal drug clearance and may guide dose adjustments. Use the appropriate formula for the clinical context.",
    kind: "clinical",
  },
  {
    id: "egfr-vs-crcl",
    text: "Tip: eGFR and creatinine clearance are related but not interchangeable in every drug-dosing situation.",
    kind: "clinical",
  },
  {
    id: "drug-allergy",
    text: "Tip: Always check a patient's documented drug allergies and previous reactions before prescribing or administering medication.",
    kind: "clinical",
  },
  {
    id: "decimal-safety",
    text: "Tip: Use a leading zero for doses below one, such as 0.5 mg. Avoid trailing zeros, such as 5.0 mg.",
    kind: "clinical",
  },
  {
    id: "dose-independent-check",
    text: "Tip: High-alert medications deserve an independent double-check according to your institution's medication safety policy.",
    kind: "clinical",
  },

  // ==========================================
  // INFUSIONS & ADMINISTRATION
  // ==========================================
  {
    id: "infusion-rate",
    text: "Tip: Infusion rate depends on both volume and time. Double-check the units before setting an infusion pump.",
    kind: "clinical",
  },
  {
    id: "drops-per-minute",
    text: "Tip: A manual IV drip rate depends on the infusion volume, duration and giving set's drop factor.",
    kind: "clinical",
  },
  {
    id: "drop-factor",
    text: "Tip: Giving sets have different drop factors. Never assume that every IV set delivers the same number of drops per millilitre.",
    kind: "clinical",
  },
  {
    id: "pump-vs-gravity",
    text: "Tip: Pump rates are generally expressed in mL/hr, while gravity infusion rates are commonly expressed in drops/min.",
    kind: "clinical",
  },
  {
    id: "infusion-units",
    text: "Tip: Confirm whether an infusion prescription uses mcg/min, mcg/kg/min, mg/hr or another unit before calculating its rate.",
    kind: "clinical",
  },
  {
    id: "infusion-duration",
    text: "Tip: When calculating infusion duration, remember that the total volume and delivery rate determine how long an infusion will run.",
    kind: "clinical",
  },

  // ==========================================
  // VITALS & CLINICAL ASSESSMENT
  // ==========================================
  {
    id: "normal-values",
    text: "Tip: Normal vital sign ranges vary with age. Always use age-appropriate reference ranges, especially in paediatrics.",
    kind: "clinical",
  },
  {
    id: "blood-pressure",
    text: "Tip: Blood pressure interpretation depends on age, clinical context and measurement technique.",
    kind: "clinical",
  },
  {
    id: "heart-rate",
    text: "Tip: Heart rate should be interpreted alongside the patient's age, temperature, activity and clinical condition.",
    kind: "clinical",
  },
  {
    id: "respiratory-rate",
    text: "Tip: Count respiratory rate carefully. An abnormal respiratory rate can be an early indicator of clinical deterioration.",
    kind: "clinical",
  },
  {
    id: "oxygen-saturation",
    text: "Tip: Pulse oximetry estimates oxygen saturation, not ventilation. A normal SpO2 does not rule out carbon dioxide retention.",
    kind: "clinical",
  },
  {
    id: "gcs",
    text: "Tip: The Glasgow Coma Scale assesses eye, verbal and motor responses. Record the individual components, not just the total.",
    kind: "clinical",
  },
  {
    id: "temperature",
    text: "Tip: Temperature readings can vary with the measurement site and device. Interpret results using the appropriate reference range.",
    kind: "clinical",
  },
  {
    id: "shock-index",
    text: "Tip: Shock index is calculated as heart rate divided by systolic blood pressure. Interpret it alongside the overall clinical picture.",
    kind: "clinical",
  },
  {
    id: "early-warning",
    text: "Tip: Early warning scores support recognition of deterioration, but they never replace clinical assessment.",
    kind: "clinical",
  },

  // ==========================================
  // RENAL & METABOLIC CALCULATIONS
  // ==========================================
  {
    id: "creatinine-units",
    text: "Tip: Serum creatinine may be reported in different units, including µmol/L and mg/dL. Check the units before using a formula.",
    kind: "clinical",
  },
  {
    id: "renal-function-trend",
    text: "Tip: A trend in renal function can be more informative than a single creatinine result. Consider previous values.",
    kind: "clinical",
  },
  {
    id: "anion-gap",
    text: "Tip: The anion gap helps assess metabolic acidosis. Remember that albumin levels can affect its interpretation.",
    kind: "clinical",
  },
  {
    id: "corrected-calcium",
    text: "Tip: Total calcium is influenced by albumin concentration. Consider albumin when interpreting calcium results.",
    kind: "clinical",
  },
  {
    id: "glucose-units",
    text: "Tip: Blood glucose may be reported in mmol/L or mg/dL. Confirm the unit before interpreting the result.",
    kind: "clinical",
  },
  {
    id: "hba1c",
    text: "Tip: HbA1c reflects average glycaemic exposure over approximately the previous 2–3 months, not just today's blood glucose.",
    kind: "clinical",
  },
  {
    id: "osmolality",
    text: "Tip: Serum osmolality reflects the concentration of dissolved particles in blood and is useful in assessing fluid and electrolyte disorders.",
    kind: "clinical",
  },
  {
    id: "corrected-sodium",
    text: "Tip: Hyperglycaemia can lower measured serum sodium. Consider glucose when interpreting sodium abnormalities.",
    kind: "clinical",
  },

  // ==========================================
  // HAEMATOLOGY & TRANSFUSION
  // ==========================================
  {
    id: "haematocrit",
    text: "Tip: Haematocrit represents the proportion of blood volume occupied by red blood cells.",
    kind: "clinical",
  },
  {
    id: "mcv",
    text: "Tip: Mean corpuscular volume (MCV) helps classify anaemia as microcytic, normocytic or macrocytic.",
    kind: "clinical",
  },
  {
    id: "mchc",
    text: "Tip: MCHC describes the average haemoglobin concentration within red blood cells and helps characterize anaemia.",
    kind: "clinical",
  },
  {
    id: "reticulocytes",
    text: "Tip: Reticulocyte count helps assess how actively the bone marrow is producing red blood cells.",
    kind: "clinical",
  },
  {
    id: "blood-transfusion",
    text: "Tip: Blood transfusion decisions should consider symptoms, haemodynamic status, haemoglobin levels and applicable clinical guidelines.",
    kind: "clinical",
  },
  {
    id: "blood-group",
    text: "Tip: Always verify patient identity and compatibility requirements before blood transfusion.",
    kind: "clinical",
  },

  // ==========================================
  // OBSTETRICS & SPECIAL POPULATIONS
  // ==========================================
  {
    id: "pregnancy-dating",
    text: "Tip: Gestational age is conventionally calculated from the first day of the last menstrual period, not the date of conception.",
    kind: "clinical",
  },
  {
    id: "edd",
    text: "Tip: Naegele's rule estimates the expected date of delivery using the last menstrual period, assuming a regular 28-day cycle.",
    kind: "clinical",
  },
  {
    id: "pregnancy-weight",
    text: "Tip: Weight-related assessments during pregnancy should consider gestational age and pre-pregnancy measurements.",
    kind: "clinical",
  },
  {
    id: "paediatric-dosing",
    text: "Tip: Children's doses are not simply smaller adult doses. Age, weight, organ maturity and drug-specific guidelines matter.",
    kind: "clinical",
  },
  {
    id: "elderly-dosing",
    text: "Tip: Older adults may require individualized dosing because of changes in renal function, body composition and drug sensitivity.",
    kind: "clinical",
  },
  {
    id: "neonatal-calculations",
    text: "Tip: Neonates require specialized reference ranges and dosing protocols. Do not automatically apply older paediatric standards.",
    kind: "clinical",
  },

  // ==========================================
  // CLINICAL REASONING & PATIENT SAFETY
  // ==========================================
  {
    id: "recheck-inputs",
    text: "Tip: A result is only as reliable as its inputs. Recheck height, weight, age and laboratory values before accepting a result.",
    kind: "clinical",
  },
  {
    id: "units",
    text: "Tip: Mixing mg and mcg can cause serious medication errors. Confirm units at every step of a calculation.",
    kind: "clinical",
  },
  {
    id: "formula-context",
    text: "Tip: Before using a clinical formula, understand what it estimates, its assumptions and when it should not be used.",
    kind: "clinical",
  },
  {
    id: "formula-variations",
    text: "Tip: Some clinical parameters have multiple accepted calculation methods. Confirm which formula your institution or protocol requires.",
    kind: "clinical",
  },
  {
    id: "interpret-results",
    text: "Tip: A calculated number is not a clinical diagnosis. Always interpret results alongside the patient's history and examination.",
    kind: "clinical",
  },
  {
    id: "reference-ranges",
    text: "Tip: Laboratory reference ranges can vary between institutions. Use the reference range supplied with the patient's results.",
    kind: "clinical",
  },
  {
    id: "clinical-trends",
    text: "Tip: Serial measurements can reveal clinical changes that a single isolated result may miss.",
    kind: "clinical",
  },
  {
    id: "clinical-judgement",
    text: "Tip: Clinical calculators support decision-making; they do not replace clinical judgement or established protocols.",
    kind: "clinical",
  },
  {
    id: "verify",
    text: "Tip: HealthMaths is a learning aid. Verify every value, unit and protocol with an appropriate clinical reference.",
    kind: "clinical",
  },

  // ==========================================
  // HEALTHMATHS & LEARNING
  // ==========================================
  {
    id: "offline",
    text: "Tip: HealthMaths works offline, so you can access supported clinical calculations without an internet connection.",
    kind: "clinical",
  },
  {
    id: "learn-formulas",
    text: "Tip: Don't just memorize a formula. Understand what each variable represents and why it matters.",
    kind: "clinical",
  },
  {
    id: "check-units-first",
    text: "Tip: One of the easiest ways to prevent calculation errors is to write down the units before starting.",
    kind: "clinical",
  },
  {
    id: "rounding",
    text: "Tip: Avoid rounding intermediate values too early. Follow the precision and rounding requirements of the relevant protocol.",
    kind: "clinical",
  },
  {
    id: "double-check",
    text: "Tip: When a result seems unexpected, repeat the calculation and independently verify the inputs.",
    kind: "clinical",
  },
  {
    id: "understand-why",
    text: "Tip: Understanding why a clinical calculation works makes it easier to recognize when its result doesn't make sense.",
    kind: "clinical",
  },
  {
    id: "clinical-learning",
    text: "Tip: Every clinical calculation is an opportunity to connect medical theory with practical patient care.",
    kind: "clinical",
  },
  {
    id: "do-not-forget",
    text: "Tip: YOU CAN USE HEALTHMATHS OFFLINE TOO.",
    kind: "clinical",
  },
  {
    id: "calculator-purpose",
    text: "Tip: Before calculating, confirm that the calculator matches the clinical question and patient population it is intended for.",
    kind: "clinical",
  },
  {
    id: "input-order",
    text: "Tip: Enter one value at a time and confirm that each input belongs in the correct field before reviewing the result.",
    kind: "clinical",
  },
  {
    id: "patient-age",
    text: "Tip: For age-dependent formulas, confirm whether the calculator expects exact age, age group or gestational age.",
    kind: "clinical",
  },
  {
    id: "measurement-quality",
    text: "Tip: A precise calculator result cannot correct a poorly measured or incorrectly recorded input.",
    kind: "clinical",
  },
  {
    id: "result-confidence",
    text: "Tip: Use the result's range or category only within the limits defined by the formula and relevant clinical guideline.",
    kind: "clinical",
  },
  {
    id: "unexpected-result",
    text: "Tip: If a result appears implausible, check the units and inputs first rather than assuming the calculator is at fault.",
    kind: "clinical",
  },
  {
    id: "transcription-check",
    text: "Tip: Read values back from the source before transcription. Copying the wrong decimal place can materially change a result.",
    kind: "clinical",
  },
  {
    id: "formula-boundaries",
    text: "Tip: Check whether a formula has age, weight, sex, pregnancy or kidney-function exclusions before using it.",
    kind: "clinical",
  },
  {
    id: "single-result",
    text: "Tip: A single calculated value is a snapshot. History, examination, trends and patient preferences provide essential context.",
    kind: "clinical",
  },
  {
    id: "escalation",
    text: "Tip: Calculator results must not delay urgent clinical assessment or escalation when a patient appears seriously unwell.",
    kind: "clinical",
  },
  {
    id: "study-active-recall",
    text: "Tip: After a calculation, explain its variables and purpose aloud or in notes to strengthen understanding.",
    kind: "clinical",
  },
  {
    id: "study-source-check",
    text: "Tip: When learning a formula, verify it against a current textbook, guideline or approved institutional reference.",
    kind: "clinical",
  },
  {
    id: "study-worked-examples",
    text: "Tip: Practise with worked examples and then independently solve a similar question to test your reasoning.",
    kind: "clinical",
  },
  {
    id: "share-safely",
    text: "Tip: Avoid sharing identifiable patient data while practising or discussing calculations.",
    kind: "clinical",
  },
  {
    id: "healthmaths-search",
    text: "Tip: Use the formula search to find a calculation by name or clinical topic, then review its inputs before use.",
    kind: "clinical",
  },
  {
    id: "recent-formulas",
    text: "Tip: Review recently used formulas to revisit the inputs and clinical context you have already practised.",
    kind: "clinical",
  },
  {
    id: "offline-readiness",
    text: "Tip: Open HealthMaths once before going offline so supported app resources are ready when connectivity is limited.",
    kind: "clinical",
  },
  {
    id: "profile-personalization",
    text: "Tip: A complete profile helps HealthMaths tailor reminders and your in-app experience without changing clinical calculations.",
    kind: "clinical",
  },
  {
    id: "theme-settings",
    text: "Tip: Choose the light or dark theme that makes your device easier to read for the current environment.",
    kind: "clinical",
  },
  {
    id: "calculator-feedback",
    text: "Tip: If a calculator's description or result is unclear, send feedback so the app can improve its learning support.",
    kind: "clinical",
  },
];

// Pick a tip for each app launch.
function randomClinicalTip(): Tip {
  return CLINICAL_TIPS[Math.floor(Math.random() * CLINICAL_TIPS.length)];
}

export function pickTip(hasProfile: boolean): Tip {
  if (!hasProfile && Math.random() < 0.8) {
    return PROFILE_TIP;
  }

  return randomClinicalTip();
}
