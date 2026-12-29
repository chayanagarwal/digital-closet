export interface Label {
  category: string;
  colors: string[];
  formality: number;
}
export type Prediction = { file: string } & Label;

/** Bars from docs/AI-DESIGN.md §7. */
export const BARS = { category: 0.95, colour: 0.9, formalityWithin1: 0.85 };

export function scoreTagging(truth: { file: string; label: Label }[], preds: Prediction[]) {
  const byFile = new Map(preds.map((p) => [p.file, p]));
  let cat = 0;
  let col = 0;
  let form = 0;
  for (const t of truth) {
    const p = byFile.get(t.file);
    if (!p) continue;
    if (p.category === t.label.category) cat++;
    if (p.colors[0] === t.label.colors[0]) col++;
    if (Math.abs(p.formality - t.label.formality) <= 1) form++;
  }
  const n = truth.length || 1;
  const r = { category: cat / n, colour: col / n, formalityWithin1: form / n };
  return {
    n: truth.length,
    ...r,
    pass:
      r.category >= BARS.category &&
      r.colour >= BARS.colour &&
      r.formalityWithin1 >= BARS.formalityWithin1,
  };
}
