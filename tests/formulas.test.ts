import { describe, expect, it } from "vitest";
import {
  F,
  GC,
  GFR_STAGES,
  HU,
  IC,
  PCV_REFERENCE,
  WHO_HB_ADULT,
  ZG,
  classifyAdultHb,
  gfrResultBlocks,
  gfrStageFor,
  type V,
} from "../lib/formulas";
import { U } from "../lib/units";

const run = (id: string, v: V) => {
  const f = F.find((x) => x.id === id)!;
  const res = f.f(v);
  if ("err" in res) throw new Error(res.err);
  return res;
};

// Worked examples, calculated by hand. Inputs are in BASE units (kg, cm, mmHg, ms, mg/dL, g/dL, mmol/L).
describe("formula maths", () => {
  it("BMI: 70 kg, 175 cm", () =>
    expect(run("bmi", { w: 70, h: 175 }).val).toBeCloseTo(22.86, 2));
  it("BSA (Mosteller): 70 kg, 175 cm", () =>
    expect(run("bsa", { w: 70, h: 175 }).val).toBeCloseTo(1.845, 3));
  it("MAP: 120/80", () =>
    expect(run("map", { s: 120, dd: 80 }).val).toBeCloseTo(93.33, 2));
  it("MAP rejects diastolic >= systolic", () =>
    expect(F.find((f) => f.id === "map")!.f({ s: 80, dd: 120 })).toHaveProperty(
      "err",
    ));
  it("QTc (Bazett): QT 400 ms, HR 75", () =>
    expect(run("qtc", { qt: 400, hr: 75 }).val).toBeCloseTo(447.21, 2));
  it("P/F ratio: PaO2 90 mmHg on 40%", () =>
    expect(run("pf", { pa: 90, fi: 40 }).val).toBeCloseTo(225, 5));
  it("Pack-years: 40 cigarettes/day for 15 years", () => {
    const result = run("pky", { c: 40, y: 15 });
    expect(result.val).toBe(30);
    expect(result.note).toContain("20 or more pack-years");
  });
  it("eGFR CKD-EPI 2021: female, 60 y, creatinine 1 mg/dL", () =>
    expect(run("egfr", { a: 60, c: 1, x: 0 }).val).toBeCloseTo(64.5, 0));
  it("eGFR CKD-EPI 2021: male, 60 y, creatinine 1 mg/dL", () =>
    expect(run("egfr", { a: 60, c: 1, x: 1 }).val).toBeCloseTo(86.2, 0));
  it("eGFR rejects an age below 18 years", () =>
    expect(F.find((f) => f.id === "egfr")!.f({ a: 17, c: 1, x: 0 })).toHaveProperty(
      "err",
    ));
  it("PCV: RBC 5.0 ×10¹²/L and MCV 90 fL gives 45%", () =>
    expect(run("pcv", { rbc: 5, mcv: 90, sex: 0 }).val).toBeCloseTo(45, 5));
  it("PCV: female reference marks 34.4% as low", () => {
    const result = run("pcv", { rbc: 4.3, mcv: 80, sex: 1 });
    expect(result.val).toBeCloseTo(34.4, 5);
    expect(result.note).toContain("Low PCV");
    expect(result.note).toContain("36–46%");
  });
  it("PCV: male reference marks 45% as within range", () => {
    const result = run("pcv", { rbc: 5, mcv: 90, sex: 0 });
    expect(result.note).toContain("Within reference range");
    expect(result.note).toContain("41–53%");
  });
  it("PCV: male reference marks 55% as high", () => {
    const result = run("pcv", { rbc: 5.5, mcv: 100, sex: 0 });
    expect(result.val).toBeCloseTo(55, 5);
    expect(result.note).toContain("High PCV");
  });
  it("PCV rejects missing or invalid inputs", () => {
    const formula = F.find((f) => f.id === "pcv")!;
    expect(formula.f({})).toHaveProperty("err");
    expect(formula.f({ rbc: 0, mcv: 90, sex: 0 })).toHaveProperty("err");
    expect(formula.f({ rbc: 5, mcv: 0, sex: 0 })).toHaveProperty("err");
  });
  it("PCV units convert ×10⁶/µL to ×10¹²/L one-to-one", () =>
    expect(U.rbc["×10⁶/µL"]).toBe(U.rbc["×10¹²/L"]));
  it("haemoglobin reference data includes WHO adult thresholds and conversion", () => {
    expect(WHO_HB_ADULT.nonPregnantWomen.noAnaemia).toBe(12);
    expect(WHO_HB_ADULT.men.noAnaemia).toBe(13);
    expect(WHO_HB_ADULT.nonPregnantWomen.mild).toEqual([11, 11.9]);
    expect(WHO_HB_ADULT.men.mild).toEqual([11, 12.9]);
    expect(1 * U.hb["g/L"]).toBeCloseTo(0.1, 5);
  });
  it("haemoglobin classification distinguishes mild, moderate and severe anaemia", () => {
    expect(classifyAdultHb(12.5, "nonPregnantWomen")).toBe("No anaemia");
    expect(classifyAdultHb(11.5, "nonPregnantWomen")).toBe("Mild anaemia");
    expect(classifyAdultHb(9, "nonPregnantWomen")).toBe("Moderate anaemia");
    expect(classifyAdultHb(7.9, "nonPregnantWomen")).toBe("Severe anaemia");
    expect(classifyAdultHb(13.2, "men")).toBe("No anaemia");
    expect(classifyAdultHb(12, "men")).toBe("Mild anaemia");
    expect(classifyAdultHb(10, "men")).toBe("Moderate anaemia");
    expect(classifyAdultHb(7.9, "men")).toBe("Severe anaemia");
  });
  it("PCV reference and limitations communicate pregnancy and paediatric exclusions", () => {
    const formula = F.find((f) => f.id === "pcv")!;
    const more = Array.isArray(formula.more) ? formula.more.join(" ") : formula.more;
    expect(more).toContain("trimester-specific");
    expect(more).toContain("age-specific");
    expect(more).toContain("do not independently establish its cause");
    expect(PCV_REFERENCE.male.pcv).toEqual([41, 53]);
    expect(PCV_REFERENCE.female.haemoglobin).toEqual([12, 15]);
  });
  it("ANC: WBC 5.2, neutrophils 60%, bands 2%", () =>
    expect(run("anc", { w: 5.2, n: 60, b: 2 }).val).toBeCloseTo(3.224, 3));
  it("FENa: urine Na 40, serum Na 140, urine Cr 100, serum Cr 1", () =>
    expect(run("fena", { un: 40, sn: 140, uc: 100, sc: 1 }).val).toBeCloseTo(
      0.286,
      3,
    ));
  it("Glasgow-Blatchford: lowest-risk inputs score 0", () =>
    expect(
      run("gbs", { u: 5, h: 13, x: 0, s: 120, p: 80, m: 0, y: 0, l: 0, f: 0 })
        .val,
    ).toBe(0));
  it("GCS adds eye, verbal and motor scores", () =>
    expect(run("gcs", { e: 3, v: 4, m: 5 }).val).toBe(15));
  it("PHQ-2 sums the two item scores", () =>
    expect(run("phq2", { i: 2, d: 1 }).val).toBe(3));
  it("spherical equivalent is sphere plus half cylinder", () =>
    expect(run("se", { s: -1.5, c: -1 }).val).toBe(-2));
  it("TUG reports the entered test time", () =>
    expect(run("tug", { t: 14 }).note).toContain("13.5 seconds"));
  it("6MWT records distance in base metres", () =>
    expect(run("sixmwd", { d: 420 }).val).toBe(420));
  it("outcome score improvement respects lower-is-better direction", () =>
    expect(run("outcome-change", { b: 8, f: 4, direction: 0 }).val).toBe(50));
  it("outcome score worsening is reported as a negative change", () =>
    expect(run("outcome-change", { b: 8, f: 12, direction: 0 }).val).toBe(-50));
  it("gait speed uses the measured distance and time", () =>
    expect(run("gait-speed", { d: 10, t: 8 }).val).toBe(1.25));
  it("30-second chair stand records the completed repetitions", () =>
    expect(run("chair-stand-30", { reps: 12 }).val).toBe(12));
  it("IV drip rate converts a 1 L / 8 h infusion using a 20 gtt/mL set", () =>
    expect(run("ivdrip", { v: 1000, t: 480, g: 2 }).val).toBeCloseTo(41.67, 2));
  it("estimated due date adds 280 days to LMP", () => {
    const lmp = Date.parse("2024-01-01T00:00:00Z") / 86400000;
    expect(run("edd", { lmp }).val).toBe(lmp + 280);
  });
  it("gestational age reports completed weeks and days from LMP", () => {
    const today = Math.floor(Date.now() / 86400000);
    const result = run("gest-age", { lmp: today - 86 });
    expect(result.val).toBeCloseTo(86 / 7, 5);
    expect(result.steps).toContain("Completed weeks = 12 weeks");
    expect(result.steps).toContain("Remaining days = 2 days");
  });
  it("gestational age rejects an LMP date in the future", () => {
    const today = Math.floor(Date.now() / 86400000);
    expect(
      F.find((f) => f.id === "gest-age")!.f({ lmp: today + 1 }),
    ).toHaveProperty("err");
  });
  it("Cockcroft-Gault, male: 60 y, 70 kg, Cr 1.0", () =>
    expect(run("crcl", { a: 60, w: 70, c: 1, x: 0 }).val).toBeCloseTo(
      77.78,
      2,
    ));
  it("Cockcroft-Gault, female is x0.85", () =>
    expect(run("crcl", { a: 60, w: 70, c: 1, x: 1 }).val).toBeCloseTo(
      66.11,
      2,
    ));
  it("Anion gap: Na 140, Cl 104, HCO3 24", () =>
    expect(run("ag", { na: 140, cl: 104, hc: 24 }).val).toBe(12));
  it("Corrected calcium: Ca 8.0, albumin 2.0 g/dL", () =>
    expect(run("cca", { ca: 8, al: 2 }).val).toBeCloseTo(9.6, 5));
  it.each([
    [8, 32],
    [10, 40],
    [15, 50],
    [20, 60],
    [25, 65],
  ])("4-2-1 fluids: %i kg -> %i mL/hr", (w, ml) =>
    expect(run("fl", { w }).val).toBe(ml),
  );
  it("NEWS2: normal observations score zero", () =>
    expect(
      run("news2", {
        rr: 16,
        sp: 98,
        scale: 0,
        oxygen: 0,
        sbp: 120,
        hr: 75,
        temp: 37,
        consciousness: 0,
      }).val,
    ).toBe(0));
  it("NEWS2: a single severe parameter triggers an alert note", () => {
    const result = run("news2", {
      rr: 25,
      sp: 98,
      scale: 0,
      oxygen: 0,
      sbp: 120,
      hr: 75,
      temp: 37,
      consciousness: 0,
    });
    expect(result.val).toBe(3);
    expect(result.note).toContain("single parameter scores 3");
  });
  it("NEWS2: Scale 2 and supplemental oxygen use the prescribed score bands", () =>
    expect(
      run("news2", {
        rr: 16,
        sp: 90,
        scale: 1,
        oxygen: 1,
        sbp: 120,
        hr: 75,
        temp: 37,
        consciousness: 0,
      }).val,
    ).toBe(2));
  it("Winter formula: bicarbonate 24 mmol/L gives expected PaCO2 44 mmHg", () =>
    expect(run("winters", { hco3: 24 }).val).toBe(44));
  it("corrected sodium: 140 mmol/L sodium at 11.2 mmol/L glucose gives 141.6", () =>
    expect(run("corrected-na", { na: 140, glucose: 11.2 }).val).toBeCloseTo(
      141.6,
      5,
    ));
  it("estimated potassium deficit uses weight, potassium gap and 0.4 L/kg", () =>
    expect(
      run("potassium-deficit", { w: 70, k: 3, target: 4 }).val,
    ).toBe(28));
  it("calculated serum osmolality includes sodium, glucose and urea", () =>
    expect(
      run("serum-osmolality", { na: 140, glucose: 5, urea: 5 }).val,
    ).toBe(290));
  it("free water deficit converts the estimate to millilitres", () =>
    expect(
      run("free-water-deficit", {
        w: 70,
        fraction: 0,
        na: 154,
        target: 140,
      }).val,
    ).toBeCloseTo(4200, 5));
  it("qSOFA sums the three criteria", () =>
    expect(run("qsofa", { rr: 1, sbp: 0, mentation: 1 }).val).toBe(2));
  it("risk difference reports number needed to harm when treatment risk is higher", () => {
    const result = run("risk-reduction", { control: 10, treatment: 15 });
    expect(result.val).toBe(20);
    expect(result.note).toContain("NNH = 20");
  });
  it("eAG converts the ADAG estimate into mmol/L", () =>
    expect(run("estimated-average-glucose", { a1c: 7 }).val).toBeCloseTo(
      154.2 / 18,
      5,
    ));
  it("APRI normalizes AST to its laboratory upper limit before platelet adjustment", () =>
    expect(run("apri", { ast: 80, uln: 40, platelets: 200 }).val).toBe(1));
  it("Parkland estimate uses the entered TBSA percentage and reports the 8/16-hour split", () => {
    const result = run("parkland", { weight: 70, tbsa: 30 });
    expect(result.val).toBe(8400);
    expect(result.steps).toContain(
      "First half = 4200 mL over the first 8 hours from injury (525 mL per hour as an arithmetic estimate)",
    );
    expect(result.steps).toContain(
      "Second half = 4200 mL over the following 16 hours (263 mL per hour as an arithmetic estimate)",
    );
  });
  it("weight-based daily dose is divided across the selected daily frequency", () => {
    const result = run("dose-weight", {
      weight: 20,
      prescribed: 30,
      basis: 1,
      frequency: 3,
    });
    expect(result.val).toBe(200);
    expect(result.steps).toContain(
      "Amount per dose = 600 mg/day ÷ 3 doses/day = 200 mg",
    );
  });
  it("Mosteller BSA scales the prescribed dose per square metre", () =>
    expect(
      run("dose-bsa", { weight: 70, height: 175, prescribed: 100 }).val,
    ).toBeCloseTo(184.5, 1));
  it("dose-to-volume conversion respects concentration units", () =>
    expect(
      run("dose-volume", { dose: 250, concentration: 50 }).val,
    ).toBe(5));
  it("weight-based infusion calculates rate and total amount over duration", () => {
    const result = run("dose-infusion", {
      weight: 70,
      rate: 5,
      concentration: 2,
      duration: 4,
    });
    expect(result.val).toBeCloseTo(10.5, 5);
    expect(result.steps.at(-1)).toContain("84 mg total in 42 mL");
  });
  it("loading and maintenance estimates apply bioavailability", () => {
    expect(
      run("dose-loading", {
        target: 10,
        volume: 40,
        bioavailability: 100,
      }).val,
    ).toBe(400);
    expect(
      run("dose-maintenance", {
        target: 10,
        clearance: 5,
        interval: 12,
        bioavailability: 100,
      }).val,
    ).toBe(600);
  });
  it("paediatric dose is capped at the verified maximum entered", () => {
    const result = run("dose-pediatric-cap", {
      weight: 20,
      prescribed: 10,
      maximum: 150,
    });
    expect(result.val).toBe(150);
    expect(result.note).toContain("was capped");
  });
});

describe("eGFR GFR staging", () => {
  it.each([
    [95, "G1"],
    [75, "G2"],
    [52, "G3a"],
    [35, "G3b"],
    [20, "G4"],
    [12, "G5"],
  ])("maps eGFR %i to %s", (value, code) => {
    expect(gfrStageFor(value).code).toBe(code);
  });

  it.each([
    [90, "G1"],
    [60, "G2"],
    [45, "G3a"],
    [30, "G3b"],
    [15, "G4"],
    [14.9, "G5"],
  ])("assigns boundary eGFR %i to %s", (value, code) => {
    expect(gfrStageFor(value).code).toBe(code);
  });

  it("uses the exact six-category breakdown and descriptions", () => {
    expect(
      GFR_STAGES.map(({ code, range, interpretation }) => ({
        code,
        range,
        interpretation,
      })),
    ).toEqual([
      { code: "G1", range: "≥90", interpretation: "Normal or high" },
      { code: "G2", range: "60–89", interpretation: "Mildly decreased" },
      {
        code: "G3a",
        range: "45–59",
        interpretation: "Mildly to moderately decreased",
      },
      {
        code: "G3b",
        range: "30–44",
        interpretation: "Moderately to severely decreased",
      },
      { code: "G4", range: "15–29", interpretation: "Severely decreased" },
      { code: "G5", range: "<15", interpretation: "Kidney failure" },
    ]);
  });

  it("highlights the dynamically selected category and no other", () => {
    const blocks = gfrResultBlocks(52);
    const breakdown = blocks.find((block) => block.type === "stages");
    if (!breakdown || breakdown.type !== "stages")
      throw new Error("GFR stage breakdown is missing.");
    expect(breakdown.items.filter((item) => item.active).map((item) => item.code)).toEqual([
      "G3a",
    ]);
  });

  it("eGFR result blocks highlight the category from the calculated value", () => {
    const result = run("egfr", { a: 60, c: 1, x: 0 });
    const breakdown = result.blocks?.find((block) => block.type === "stages");
    if (!breakdown || breakdown.type !== "stages")
      throw new Error("GFR stage breakdown is missing.");
    expect(breakdown.items.filter((item) => item.active).map((item) => item.code)).toEqual([
      "G2",
    ]);
  });

  it("presents category, interpretation, breakdown, then clinical context", () => {
    const titles = gfrResultBlocks(12)
      .map((block) => block.title)
      .filter(Boolean);
    expect(titles).toEqual([
      "GFR Category",
      "Interpretation",
      "GFR Stage Breakdown",
      "Clinical context",
    ]);
  });

  it("includes the full clinical context and avoids a standalone diagnosis claim", () => {
    const context = gfrResultBlocks(12).find(
      (block) => block.type === "text" && block.title === "Clinical context",
    );
    if (!context || context.type !== "text")
      throw new Error("Clinical context is missing.");
    expect(context.text).toContain("do not independently establish a diagnosis");
    expect(context.text).toContain("at least three months");
    expect(context.text).toContain("Albuminuria");
    expect(context.text).toContain("should not be treated as a complete diagnosis");
  });
});

describe("anthropometry formula maths", () => {
  it("WHR: waist 90 cm, hip 100 cm", () =>
    expect(run("whr", { waist: 90, hip: 100 }).val).toBeCloseTo(0.9, 4));
  it("WHR rejects zero hip", () =>
    expect(F.find((f) => f.id === "whr")!.f({ waist: 90, hip: 0 })).toHaveProperty(
      "err",
    ));
  it("WHtR: waist 80 cm, height 170 cm", () =>
    expect(run("whtr", { waist: 80, height: 170 }).val).toBeCloseTo(
      80 / 170,
      4,
    ));
  it("Ponderal index: 70 kg, 175 cm", () =>
    expect(run("ponderal-index", { w: 70, h: 175 }).val).toBeCloseTo(
      70 / (1.75 ** 3),
      4,
    ));
  it("BAI: hip 100 cm, height 170 cm", () => {
    const result = run("bai", { hip: 100, height: 170 });
    expect(result.val).toBeCloseTo(100 / (1.7 ** 1.5) - 18, 4);
  });
  it("ABSI: waist 90 cm, 70 kg, height 170 cm", () => {
    const hM = 1.7;
    const bmi = 70 / (hM * hM);
    expect(run("absi", { waist: 90, weight: 70, height: 170 }).val).toBeCloseTo(
      0.9 / (bmi ** (2 / 3) * Math.sqrt(hM)),
      4,
    );
  });
  it("BRI: waist 90 cm, height 170 cm", () => {
    const waistM = 0.9;
    const hM = 1.7;
    const inner = (waistM * waistM) / (((Math.PI / 2) ** 2) * (hM * hM));
    expect(run("bri", { waist: 90, height: 170 }).val).toBeCloseTo(
      364.2 - 365.5 * Math.sqrt(1 - inner),
      4,
    );
  });
  it("BRI rejects waist too large relative to height", () =>
    expect(F.find((f) => f.id === "bri")!.f({ waist: 250, height: 50 })).toHaveProperty(
      "err",
    ));
  it("Conicity index: waist 90 cm, 70 kg, height 170 cm", () => {
    const hM = 1.7;
    const denom = 200 * Math.sqrt((Math.PI * 70) / (1000 * hM));
    expect(run("conicity-index", { waist: 90, weight: 70, height: 170 }).val).toBeCloseTo(
      90 / denom,
      4,
    );
  });
  it("PBW male 175 cm", () => {
    const inches = 175 / 2.54 - 60;
    expect(run("pbw", { h: 175, sex: 0 }).val).toBeCloseTo(50 + 2.3 * inches, 4);
  });
  it("PBW female 160 cm", () => {
    const inches = 160 / 2.54 - 60;
    expect(run("pbw", { h: 160, sex: 1 }).val).toBeCloseTo(45.5 + 2.3 * inches, 4);
  });
  it("Sum of four skinfolds", () =>
    expect(
      run("skinfolds-sum", {
        biceps: 10,
        triceps: 15,
        subscapular: 20,
        suprailiac: 25,
      }).val,
    ).toBe(70));
  it("MAMC: MUAC 28 cm, triceps 10 mm", () =>
    expect(run("mamc", { muac: 28, triceps: 10 }).val).toBeCloseTo(
      28 - Math.PI * 1,
      4,
    ));
  it("MAMA: MAMC 25 cm", () =>
    expect(run("mama", { mamc: 25 }).val).toBeCloseTo(
      (25 * 25) / (4 * Math.PI),
      4,
    ));
  it("Body density Durnin-Womersley male 25 y, sum4 60 mm", () => {
    const L = Math.log10(60);
    expect(run("body-density", { age: 25, sex: 0, sum4: 60 }).val).toBeCloseTo(
      1.1631 - 0.0632 * L,
      5,
      );
    });
  it("Body density Durnin-Womersley female 45 y, sum4 80 mm", () => {
    const L = Math.log10(80);
    expect(run("body-density", { age: 45, sex: 1, sum4: 80 }).val).toBeCloseTo(
      1.1333 - 0.0612 * L,
      5,
      );
    });
  it("Body density rejects age under 18", () =>
    expect(
      F.find((f) => f.id === "body-density")!.f({ age: 10, sex: 0, sum4: 60 }),
    ).toHaveProperty("err"));
  it("Body fat % Siri: density 1.05 g/mL", () =>
    expect(run("body-fat-percent", { density: 1.05 }).val).toBeCloseTo(
      (4.95 / 1.05 - 4.5) * 100,
      4,
    ));
  it("Fat mass: 70 kg at 20% body fat", () =>
    expect(run("fat-mass", { weight: 70, bodyFat: 20 }).val).toBe(14));
  it("Fat-free mass: 70 kg weight, 14 kg fat mass", () =>
    expect(run("fat-free-mass", { weight: 70, fatMass: 14 }).val).toBe(56));
  it("Fat-free mass rejects fat mass above weight", () =>
    expect(
      F.find((f) => f.id === "fat-free-mass")!.f({ weight: 50, fatMass: 60 }),
    ).toHaveProperty("err"));
});

describe("paediatrics formula maths", () => {
  it("Weight-for-age z-score: boys 9.65 kg at 12 months near median", () => {
    const result = run("peds-wfa-z", { ageMonths: 1, sex: 0, weight: 9.65 });
    expect(result.val).toBeCloseTo(0, 1);
  });
  it("Weight-for-age z-score rejects age above 24 months", () => {
    const result = F.find((f) => f.id === "peds-wfa-z")!.f({
      ageMonths: 3,
      sex: 0,
      weight: 10,
    });
    expect(result).toHaveProperty("err");
  });
  it("Length-for-age z-score: boys 75.75 cm at 12 months near median", () => {
    const result = run("peds-lfa-z", { ageMonths: 1, sex: 0, length: 75.75 });
    expect(result.val).toBeCloseTo(0, 1);
  });
  it("MUAC screening: 110 mm at 12 months is SAM", () => {
    const result = run("peds-muac-screen", { ageMonths: 1, muac: 110, oedema: 0 });
    expect(result.val).toBe(2);
    expect(result.note).toContain("SAM");
  });
  it("MUAC screening: 120 mm at 12 months is MAM", () => {
    const result = run("peds-muac-screen", { ageMonths: 1, muac: 120, oedema: 0 });
    expect(result.val).toBe(1);
    expect(result.note).toContain("MAM");
  });
  it("MUAC screening: 130 mm at 12 months is normal", () => {
    const result = run("peds-muac-screen", { ageMonths: 1, muac: 130, oedema: 0 });
    expect(result.val).toBe(0);
    expect(result.note).toContain("Normal");
  });
  it("MUAC screening: oedema is SAM regardless of MUAC", () => {
    const result = run("peds-muac-screen", { ageMonths: 1, muac: 130, oedema: 1 });
    expect(result.val).toBe(2);
    expect(result.note).toContain("SAM");
  });
  it("MUAC screening rejects age outside 6–59 months", () => {
    const result = F.find((f) => f.id === "peds-muac-screen")!.f({
      ageMonths: 0.25,
      muac: 120,
      oedema: 0,
    });
    expect(result).toHaveProperty("err");
  });
});

describe("unit conversions (base = value x factor)", () => {
  it("creatinine 88.4 umol/L = 1 mg/dL", () =>
    expect(88.4 * U.cr["µmol/L"]).toBeCloseTo(1, 5));
  it("calcium 2.5 mmol/L = 10.02 mg/dL", () =>
    expect(2.5 * U.ca["mmol/L"]).toBeCloseTo(10.02, 2));
  it("albumin 40 g/L = 4 g/dL", () =>
    expect(40 * U.alb["g/L"]).toBeCloseTo(4, 5));
  it("120 mmHg = 16.0 kPa", () => expect(120 / U.press.kPa).toBeCloseTo(16, 1));
  it("154 lb = 69.85 kg", () => expect(154 * U.mass.lb).toBeCloseTo(69.85, 2));
  it("6 ft = 182.88 cm", () => expect(6 * U.len.ft).toBeCloseTo(182.88, 2));
  it("65 mL/hr = 1560 mL/day", () =>
    expect(65 / U.rate["mL/day"]).toBeCloseTo(1560, 5));
  it("drug concentration units convert to mg/mL", () => {
    expect(1 * U.drugConcentration["g/L"]).toBe(1);
    expect(1000 * U.drugConcentration["mg/L"]).toBe(1);
  });
  it("weight-based infusion units convert to mcg/kg/min", () =>
    expect(U.doseRate["mg/kg/hr"]).toBeCloseTo(1000 / 60, 8));
});

describe("registry integrity (catches mistakes when you add formulas)", () => {
  it("contains 128 formulas", () =>
    expect(F).toHaveLength(128));
  it("includes the intended formula additions", () => {
    expect(F.map((f) => f.id)).toEqual(
      expect.arrayContaining([
        "potassium-deficit",
        "pcv",
        "serum-osmolality",
        "osmolar-gap",
        "free-water-deficit",
        "albumin-corrected-ag",
        "delta-ratio",
        "ibw",
        "adjusted-weight",
        "qsofa",
        "curb65",
        "child-pugh",
        "apgar",
        "bishop",
        "corrected-retic",
        "retic-production-index",
        "schwartz-egfr",
        "feurea",
        "homa-ir",
        "urine-acr",
        "risk-reduction",
        "estimated-average-glucose",
        "apri",
        "parkland",
        "dose-weight",
        "dose-bsa",
        "dose-volume",
        "dose-infusion",
        "dose-loading",
        "dose-maintenance",
        "dose-pediatric-cap",
        "weight-measure",
        "height-measure",
        "waist-circumference",
        "hip-circumference",
        "muac-measure",
        "head-circumference",
        "calf-circumference",
        "whr",
        "whtr",
        "ponderal-index",
        "bai",
        "absi",
        "bri",
        "conicity-index",
        "pbw",
        "biceps-skinfold",
        "triceps-skinfold",
        "subscapular-skinfold",
        "suprailiac-skinfold",
        "skinfolds-sum",
        "mamc",
        "mama",
        "body-density",
        "body-fat-percent",
        "fat-mass",
        "fat-free-mass",
        "peds-wfa-z",
        "peds-lfa-z",
        "peds-muac-screen",
      ]),
    );
  });
  it("ids are unique", () =>
    expect(new Set(F.map((f) => f.id)).size).toBe(F.length));
  it("every dimension and output unit exists", () => {
    for (const f of F) {
      expect(U[f.out], `${f.id} out`).toBeDefined();
      for (const i of f.in)
        if (!i.o && i.type !== "date")
          expect(U[i.d ?? ""], `${f.id}.${i.id}`).toBeDefined();
    }
  });
  it("every formula has a source, a description and a styled body system", () => {
    for (const f of F) {
      expect(f.src.length).toBeGreaterThan(3);
      expect(f.d.length).toBeGreaterThan(10);
      expect(IC[f.s], f.s).toBeDefined();
      expect(HU[f.s], f.s).toBeDefined();
      expect(f.math, `${f.id} equation`).toBeDefined();
      expect(f.systems?.length, `${f.id} body system tags`).toBeGreaterThan(0);
      expect(f.departments?.length, `${f.id} department tags`).toBeGreaterThan(
        0,
      );
    }
  });
  it("groups cardiovascular topics under one body-system category", () => {
    const topics = new Set([
      "Haemodynamics",
      "Echo",
      "ECG",
      "Risk scores",
      "Lipids",
    ]);
    const cardiovascular = F.filter((f) => topics.has(f.s));
    expect(cardiovascular.length).toBeGreaterThan(0);
    expect(
      cardiovascular.every((f) => f.systems?.[0] === "Cardiovascular"),
    ).toBe(true);
  });
  it("lists maintenance fluids under Paediatrics and Surgery", () =>
    expect(F.find((f) => f.id === "fl")?.departments).toEqual([
      "Paediatrics",
      "Surgery",
    ]));
  it("cross-lists other common calculations by their clinical services", () => {
    const departments = (id: string) =>
      F.find((f) => f.id === id)?.departments ?? [];
    expect(departments("gbs")).toEqual([
      "Gastroenterology",
      "Emergency Medicine",
      "Surgery",
    ]);
    expect(departments("egfr")).toEqual(["Medicine", "Nephrology"]);
    expect(departments("tug")).toEqual([
      "Physiotherapy",
      "Rehabilitation Medicine",
    ]);
  });
  it("does not expose cardiovascular subtopics or old category abbreviations as filters", () => {
    const systems = new Set(F.flatMap((f) => f.systems ?? []));
    const departments = F.flatMap((f) => f.departments ?? []);
    expect(
      ["Haemodynamics", "Echo", "ECG", "Risk scores", "Lipids"].some((x) =>
        systems.has(x),
      ),
    ).toBe(false);
    expect(departments.some((x) => x.includes("(O&G)"))).toBe(false);
  });
  it("publishes general dose arithmetic without the retired generic dose formula", () => {
    expect(F.some((f) => f.id === "dose")).toBe(false);
    expect(
      F.filter((f) => f.s === "Pharmacology").map((f) => f.id),
    ).toEqual([
      "dose-weight",
      "dose-bsa",
      "dose-volume",
      "dose-infusion",
      "dose-loading",
      "dose-maintenance",
      "dose-pediatric-cap",
    ]);
  });
  it("every formula runs at mid-range inputs and explains its steps", () => {
    for (const f of F) {
      const v: V = {};
      for (const i of f.in)
        v[i.id] = i.o ? 0 : ((i.min ?? 0) + (i.max ?? 0)) / 2;
      const res = f.f(v);
      expect("err" in res, `${f.id} returned an error`).toBe(false);
      if ("steps" in res) {
        expect(res.steps.length).toBeGreaterThan(0);
        expect(Number.isFinite(res.val), f.id).toBe(true);
      }
    }
  });
  it("gauge zones are ascending, end at max, and use known colours", () => {
    for (const [id, g] of Object.entries(ZG)) {
      expect(
        F.some((f) => f.id === id),
        `${id} not a formula`,
      ).toBe(true);
      let prev = g.min;
      for (const [to, c] of g.z) {
        expect(to).toBeGreaterThan(prev);
        expect(GC[c]).toBeDefined();
        prev = to;
      }
      expect(prev).toBe(g.max);
    }
  });
});
