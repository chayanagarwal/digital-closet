import { describe, expect, it } from "vitest";
import { type ScorableItem, scoreOutfit, shouldRecommendLayer, targetWarmth } from "./rules";

const whiteTop: ScorableItem = {
  id: "t1",
  category: "top",
  colors: ["white"],
  pattern: "solid",
  warmth: 1,
  formality: 2,
};
const creamChinos: ScorableItem = {
  id: "b1",
  category: "bottom",
  colors: ["cream"],
  pattern: "solid",
  warmth: 2,
  formality: 3,
};
const sneakers: ScorableItem = {
  id: "s1",
  category: "shoes",
  colors: ["white"],
  pattern: "solid",
  warmth: 2,
  formality: 1,
};
const gown: ScorableItem = {
  id: "d1",
  category: "dress",
  colors: ["black"],
  pattern: "floral",
  warmth: 2,
  formality: 5,
};
const heels: ScorableItem = {
  id: "s2",
  category: "shoes",
  colors: ["black"],
  pattern: "solid",
  warmth: 1,
  formality: 4,
};

describe("fashion rules engine", () => {
  it("scores an evening gown + heels higher for Event Night than gown + sneakers", () => {
    const good = scoreOutfit([gown, heels], { occasion: "event", timeOfDay: "night", tempC: 20 });
    const bad = scoreOutfit([gown, sneakers], { occasion: "event", timeOfDay: "night", tempC: 20 });
    expect(good.score).toBeGreaterThan(bad.score + 10);
    expect(bad.warnings.length).toBeGreaterThan(0);
  });

  it("scores casual separates high for a warm casual afternoon", () => {
    const res = scoreOutfit([whiteTop, creamChinos, sneakers], {
      occasion: "casual",
      timeOfDay: "afternoon",
      tempC: 24,
    });
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.reasons.length).toBeGreaterThan(0);
  });

  it("recommends a layer when cold or raining", () => {
    expect(shouldRecommendLayer(13, "afternoon", false)).toBe(true);
    expect(shouldRecommendLayer(22, "afternoon", true)).toBe(true);
    expect(shouldRecommendLayer(26, "afternoon", false)).toBe(false);
    expect(targetWarmth(10, "night", false)).toBe(5);
  });

  it("boosts score when pieces match user saved taste", () => {
    const base = scoreOutfit([whiteTop, creamChinos, sneakers], {
      occasion: "casual",
      timeOfDay: "afternoon",
      tempC: 22,
    });
    const learned = scoreOutfit([whiteTop, creamChinos, sneakers], {
      occasion: "casual",
      timeOfDay: "afternoon",
      tempC: 22,
      likedItemIds: new Set(["t1", "b1"]),
    });
    expect(learned.score).toBeGreaterThan(base.score);
  });
});
