import { U } from "./units";
import type { Formula, ResultBlock } from "./formulas";

export function formatResultForCopy(
  formula: Formula,
  result: string,
  values: Record<string, string>,
  units: Record<string, string>,
  interpretation: string | undefined,
  url: string,
  blocks?: ResultBlock[],
) {
  const inputs = formula.in
    .map((input) => {
      const value = values[input.id] ?? input.o?.[0] ?? "";
      const unit = input.o || input.type === "date"
        ? ""
        : (units[input.id] ?? input.u ?? Object.keys(U[input.d ?? ""])[0]);
      return `${input.l} ${value}${unit ? ` ${unit}` : ""}`;
    })
    .join("; ");
  const lines = [`${formula.n}: ${result}`, `Inputs: ${inputs}`];

  if (interpretation) lines.push(`Interpretation: ${interpretation}`);
  for (const block of blocks ?? []) {
    if (block.type === "stages") {
      lines.push(`${block.title}:`);
      for (const item of block.items)
        lines.push(
          `${item.code} (${item.range}): ${item.interpretation}`,
        );
    } else {
      lines.push(`${block.title}: ${block.text}`);
    }
  }
  lines.push(`Calculated with HealthMaths: ${url}`);
  return lines.join("\n");
}
