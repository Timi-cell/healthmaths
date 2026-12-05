import { describe, expect, it } from "vitest";
import { F, gfrResultBlocks } from "../lib/formulas";
import { formatResultForCopy } from "../lib/share";

describe("copying a calculated result", () => {
  it("formats the result, inputs, interpretation, and calculator link on separate lines", () => {
    const formula = F.find((item) => item.id === "map");
    if (!formula) throw new Error("MAP formula is missing.");

    expect(
      formatResultForCopy(
        formula,
        "93 mmHg",
        { s: "120", dd: "80" },
        {},
        "Within the usual target range",
        "https://healthmaths.example/?f=map",
      ),
    ).toBe(
      "Mean arterial pressure (MAP): 93 mmHg\n" +
        "Inputs: Systolic BP 120 mmHg; Diastolic BP 80 mmHg\n" +
        "Interpretation: Within the usual target range\n" +
        "Calculated with HealthMaths: https://healthmaths.example/?f=map",
    );
  });

  it("omits the interpretation line when a formula has no interpretation", () => {
    const formula = F.find((item) => item.id === "map");
    if (!formula) throw new Error("MAP formula is missing.");

    const copied = formatResultForCopy(
      formula,
      "93 mmHg",
      { s: "120", dd: "80" },
      {},
      undefined,
      "https://healthmaths.example/?f=map",
    );

    expect(copied.split("\n")).toHaveLength(3);
    expect(copied).not.toContain("Interpretation:");
  });

  it("includes the dynamic eGFR stage and complete breakdown when copied", () => {
    const formula = F.find((item) => item.id === "egfr");
    if (!formula) throw new Error("eGFR formula is missing.");

    const copied = formatResultForCopy(
      formula,
      "52 mL/min/1.73 m²",
      { a: "60", c: "1", x: "0" },
      {},
      undefined,
      "https://healthmaths.example/?f=egfr",
      gfrResultBlocks(52),
    );

    expect(copied).toContain("eGFR (CKD-EPI 2021 creatinine): 52 mL/min/1.73 m²");
    expect(copied).toContain("GFR Category: G3a");
    expect(copied).toContain("Interpretation: Mildly to moderately decreased");
    expect(copied).toContain(
      "GFR Stage Breakdown:\n" +
        "G1 (≥90): Normal or high\n" +
        "G2 (60–89): Mildly decreased\n" +
        "G3a (45–59): Mildly to moderately decreased\n" +
        "G3b (30–44): Moderately to severely decreased\n" +
        "G4 (15–29): Severely decreased\n" +
        "G5 (<15): Kidney failure",
    );
    expect(copied).toContain("Clinical context:");
    expect(copied).toContain("Calculated with HealthMaths:");
  });

  it("uses the actual calculated eGFR category in copied results", () => {
    const formula = F.find((item) => item.id === "egfr");
    if (!formula) throw new Error("eGFR formula is missing.");

    const copied = formatResultForCopy(
      formula,
      "12 mL/min/1.73 m²",
      { a: "60", c: "1", x: "0" },
      {},
      undefined,
      "https://healthmaths.example/?f=egfr",
      gfrResultBlocks(12),
    );

    expect(copied).toContain("GFR Category: G5");
    expect(copied).toContain("Interpretation: Kidney failure");
    expect(copied).toContain("G5 (<15): Kidney failure");
  });
});
