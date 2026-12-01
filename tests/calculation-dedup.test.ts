import { describe, expect, it } from "vitest";
import {
  CalculationDeduper,
  calculationSignature,
} from "../lib/calculation-dedup";

const sig = (
  formulaId: string,
  text: string,
  vals: Record<string, string>,
  units: Record<string, string> = {},
) => calculationSignature({ formulaId, text, vals, units });

describe("calculation completion de-duplication", () => {
  it("1. reports an automatic calculation completion once", () => {
    const deduper = new CalculationDeduper();
    const s = sig("egfr", "45 mL/min", { scr: "120" });

    expect(deduper.shouldReport(s)).toBe(true);
    // A duplicate settle of the same inputs must not report again.
    expect(deduper.shouldReport(s)).toBe(false);
  });

  it("2. reports a manual result action once", () => {
    const deduper = new CalculationDeduper();
    const s = sig("qsofa", "2", { resp: "1", sbp: "1" });

    expect(deduper.shouldReport(s)).toBe(true);
    expect(deduper.shouldReport(s)).toBe(false);
  });

  it("3. the automatic effect and the manual action cannot double-count one calculation", () => {
    const deduper = new CalculationDeduper();
    const s = sig("egfr", "45 mL/min", { scr: "120" });

    // Automatic settle reports first...
    expect(deduper.shouldReport(s)).toBe(true);
    // ...then the manual Get Result for the same calculation is a no-op.
    expect(deduper.shouldReport(s)).toBe(false);
  });

  it("4. a genuinely new calculation with changed inputs is countable", () => {
    const deduper = new CalculationDeduper();

    expect(deduper.shouldReport(sig("egfr", "45 mL/min", { scr: "120" }))).toBe(
      true,
    );
    // Same formula, different input -> new signature -> counts again.
    expect(deduper.shouldReport(sig("egfr", "60 mL/min", { scr: "90" }))).toBe(
      true,
    );
    // A different result text with the same inputs is also a new signature.
    expect(deduper.shouldReport(sig("egfr", "60 mL/min", { scr: "90" }))).toBe(
      false,
    );
  });

  it("5. reset() allows an identical calculation to be counted again", () => {
    const deduper = new CalculationDeduper();
    const s = sig("egfr", "45 mL/min", { scr: "120" });

    expect(deduper.shouldReport(s)).toBe(true);
    expect(deduper.shouldReport(s)).toBe(false);

    deduper.reset();

    expect(deduper.shouldReport(s)).toBe(true);
  });

  it("signature changes when units change even if the displayed text matches", () => {
    const a = sig("egfr", "45 mL/min", { scr: "120" }, { scr: "mg/dL" });
    const b = sig("egfr", "45 mL/min", { scr: "120" }, { scr: "umol/L" });
    expect(a).not.toBe(b);
  });

  it("signature is stable for identical inputs", () => {
    const a = sig("egfr", "45 mL/min", { scr: "120" });
    const b = sig("egfr", "45 mL/min", { scr: "120" });
    expect(a).toBe(b);
  });
});