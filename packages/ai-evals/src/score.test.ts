import { describe, expect, it } from "vitest";
import { scoreTagging } from "./score";

describe("scoreTagging", () => {
  const truth = [
    { file: "a", label: { category: "top", colors: ["red"], formality: 2 } },
    { file: "b", label: { category: "bottom", colors: ["navy"], formality: 3 } },
  ];
  it("passes on perfect predictions", () => {
    const r = scoreTagging(
      truth,
      truth.map((t) => ({ file: t.file, ...t.label })),
    );
    expect(r.pass).toBe(true);
  });
  it("fails when categories are wrong", () => {
    const preds = truth.map((t) => ({ file: t.file, ...t.label, category: "shoes" }));
    expect(scoreTagging(truth, preds).pass).toBe(false);
  });
});
