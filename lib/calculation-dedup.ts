// Canonical identity and de-duplication for completed calculations.
//
// A calculation can be reported from two places in the calculator: the automatic
// "input settled" effect and the explicit Get Result action. Both funnel through
// CalculationDeduper so a single calculation is reported once, while a genuinely
// new calculation (changed inputs -> new signature) remains countable.

export type CalculationSignature = string;

export function calculationSignature(input: {
  formulaId: string;
  text: string;
  vals: Record<string, string>;
  units: Record<string, string>;
}): CalculationSignature {
  return `${input.formulaId}|${input.text}|${JSON.stringify(input.vals)}|${JSON.stringify(input.units)}`;
}

export class CalculationDeduper {
  private last: CalculationSignature | null = null;

  /** Returns true (and records the signature) the first time a signature is seen. */
  shouldReport(signature: CalculationSignature): boolean {
    if (this.last === signature) return false;
    this.last = signature;
    return true;
  }

  /** Forget the last reported signature so an identical calculation can count again. */
  reset(): void {
    this.last = null;
  }
}