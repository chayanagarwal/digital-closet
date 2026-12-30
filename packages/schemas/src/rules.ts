import type { Occasion, TimeOfDay } from "./enums";

export interface ScorableItem {
  id: string;
  category: string;
  subcategory?: string;
  colors: string[];
  pattern?: string;
  warmth: number;
  formality: number;
  wearCount?: number;
}

export interface StylingContext {
  occasion: Occasion;
  timeOfDay: TimeOfDay;
  tempC: number | null;
  rain?: boolean;
  /** Item IDs the user has previously saved or worn (on-device personal taste signal). */
  likedItemIds?: Set<string>;
  /** Colour counts from previously saved outfits (on-device colour taste signal). */
  likedColors?: Record<string, number>;
}

export interface OutfitScore {
  /** Normalized compatibility score 0..100. */
  score: number;
  /** Short, human-friendly explanations of why this look works. */
  reasons: string[];
  /** Gentle styling cautions if any piece clashes or mismatches weather. */
  warnings: string[];
}

const NEUTRALS = new Set([
  "black",
  "white",
  "grey",
  "charcoal",
  "cream",
  "beige",
  "tan",
  "brown",
  "navy",
  "silver",
  "gold",
]);

const DARK_TONES = new Set(["black", "charcoal", "navy", "burgundy", "brown", "olive", "purple"]);
const LIGHT_TONES = new Set([
  "white",
  "cream",
  "beige",
  "light_blue",
  "pink",
  "mint",
  "lavender",
  "yellow",
]);

/** Curated pleasing non-neutral pairings (symmetric). */
const GOOD_PAIRS = new Set([
  "blue:white",
  "blue:cream",
  "blue:tan",
  "blue:beige",
  "olive:cream",
  "olive:white",
  "olive:tan",
  "olive:black",
  "burgundy:pink",
  "burgundy:grey",
  "burgundy:cream",
  "red:black",
  "red:white",
  "red:navy",
  "red:olive",
  "green:gold",
  "green:cream",
  "green:black",
  "light_blue:white",
  "light_blue:cream",
  "light_blue:navy",
  "pink:grey",
  "pink:black",
]);

const CLASH_PAIRS = new Set([
  "red:orange",
  "red:pink",
  "orange:purple",
  "green:orange",
  "yellow:pink",
]);

function pairKey(a: string, b: string) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** Target formality [min, ideal, max] by occasion + time of day. */
export function targetFormality(
  occasion: Occasion,
  timeOfDay: TimeOfDay,
): [number, number, number] {
  const eveningBump = timeOfDay === "evening" || timeOfDay === "night" ? 0.5 : 0;
  switch (occasion) {
    case "sport":
      return [1, 1, 2];
    case "casual":
      return [1, 1.5 + eveningBump * 0.5, 3];
    case "work":
      return [2.5, 3.2, 4.5];
    case "date":
      return [2, 3 + eveningBump, 5];
    case "event":
      return [3.5, 4.5, 5];
    case "festive":
      return [3, 4.2, 5];
  }
}

/** Target garment warmth (1..5) from temperature, rain and time of day. */
export function targetWarmth(tempC: number | null, timeOfDay: TimeOfDay, rain = false): number {
  const base = tempC ?? 20;
  const effective =
    base - (timeOfDay === "night" ? 4 : timeOfDay === "evening" ? 2 : 0) - (rain ? 2 : 0);
  if (effective >= 27) return 1;
  if (effective >= 21) return 2;
  if (effective >= 15) return 3;
  if (effective >= 9) return 4;
  return 5;
}

/** Whether the generator should auto-enable an outer jacket/layer for the current weather. */
export function shouldRecommendLayer(
  tempC: number | null,
  timeOfDay: TimeOfDay,
  rain = false,
): boolean {
  if (rain) return true;
  if (tempC === null) return timeOfDay === "night";
  const effective = tempC - (timeOfDay === "night" ? 4 : timeOfDay === "evening" ? 2 : 0);
  return effective <= 18;
}

/** Infers current TimeOfDay from a 0..23 hour clock. */
export function getCurrentTimeOfDay(hour = new Date().getHours()): TimeOfDay {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

/**
 * Pure, zero-token fashion compatibility scorer (docs/TRD.md §4 & docs/specs/learning.md).
 * Runs identically on-device (offline, <5ms for 500 combos) and on the API server.
 */
export function scoreOutfit(items: ScorableItem[], ctx: StylingContext): OutfitScore {
  if (items.length === 0) return { score: 0, reasons: [], warnings: ["Add items to score"] };

  let points = 55; // Baseline neutral outfit
  const reasons: string[] = [];
  const warnings: string[] = [];

  // 1. Occasion + Time-of-Day formality match (up to +20 / -25)
  const [fMin, fIdeal, fMax] = targetFormality(ctx.occasion, ctx.timeOfDay);
  const avgFormality = items.reduce((s, i) => s + i.formality, 0) / items.length;
  const fDist = Math.abs(avgFormality - fIdeal);
  if (avgFormality >= fMin - 0.3 && avgFormality <= fMax + 0.3) {
    points += Math.round(Math.max(4, 18 - fDist * 6));
    reasons.push(`Fits ${ctx.occasion} ${ctx.timeOfDay} vibe`);
  } else {
    points -= Math.round(Math.min(24, fDist * 10));
    warnings.push(
      avgFormality < fMin ? `A bit casual for ${ctx.occasion}` : `A bit dressy for ${ctx.occasion}`,
    );
  }

  // 2. Formality coherence across pieces (don't pair formal gown with casual sneakers)
  const formalities = items.map((i) => i.formality);
  const spread = Math.max(...formalities) - Math.min(...formalities);
  if (spread <= 1) {
    points += 8;
  } else if (spread === 2) {
    points += 2;
  } else {
    points -= (spread - 2) * 10;
    warnings.push("Mixed formality levels across pieces");
  }

  // 3. Weather & Warmth fit (up to +14 / -18)
  const tWarmth = targetWarmth(ctx.tempC, ctx.timeOfDay, ctx.rain);
  const wearable = items.filter((i) => !["bag", "jewellery", "accessory"].includes(i.category));
  const maxWarmth = Math.max(...wearable.map((i) => i.warmth), 1);
  const avgWarmth = wearable.reduce((s, i) => s + i.warmth, 0) / Math.max(wearable.length, 1);
  const effectiveWarmth = wearable.some((i) => i.category === "outerwear")
    ? Math.max(avgWarmth + 0.8, maxWarmth)
    : avgWarmth;
  const wDist = Math.abs(effectiveWarmth - tWarmth);
  if (wDist <= 1.1) {
    points += 12;
    if (ctx.tempC !== null) {
      reasons.push(
        ctx.rain
          ? `Rain-ready for ${Math.round(ctx.tempC)}°C`
          : `Comfortable for ${Math.round(ctx.tempC)}°C`,
      );
    }
  } else {
    points -= Math.round(Math.min(18, (wDist - 1) * 9));
    warnings.push(
      effectiveWarmth < tWarmth
        ? "May feel chilly — try adding a layer"
        : "May feel warm for the weather",
    );
  }

  // 4. Colour harmony (up to +15 / -18)
  const primaryColors = items.map((i) => i.colors[0]).filter((c): c is string => Boolean(c));
  const nonNeutrals = [...new Set(primaryColors.filter((c) => !NEUTRALS.has(c)))];
  let hasClash = false;
  let goodPairBonus = 0;

  for (let i = 0; i < primaryColors.length; i++) {
    for (let j = i + 1; j < primaryColors.length; j++) {
      const a = primaryColors[i];
      const b = primaryColors[j];
      if (!a || !b) continue;
      const k = pairKey(a, b);
      if (CLASH_PAIRS.has(k)) hasClash = true;
      if (GOOD_PAIRS.has(k)) goodPairBonus += 3;
    }
  }

  if (hasClash) {
    points -= 16;
    warnings.push("Strong colour clash between pieces");
  } else if (nonNeutrals.length <= 1) {
    points += 11 + Math.min(4, goodPairBonus);
    reasons.push(
      nonNeutrals.length === 1
        ? `Clean neutrals with a pop of ${nonNeutrals[0]?.replace("_", " ")}`
        : "Cohesive neutral palette",
    );
  } else if (nonNeutrals.length === 2 && goodPairBonus > 0) {
    points += 9;
    reasons.push("Well-balanced colour pairing");
  } else if (nonNeutrals.length >= 3) {
    points -= 10;
    warnings.push("Too many competing accent colours");
  }

  // 5. Time-of-day tone synergy (subtle +4)
  const darkCount = primaryColors.filter((c) => DARK_TONES.has(c)).length;
  const lightCount = primaryColors.filter((c) => LIGHT_TONES.has(c)).length;
  if ((ctx.timeOfDay === "evening" || ctx.timeOfDay === "night") && darkCount >= 1) {
    points += 4;
  } else if ((ctx.timeOfDay === "morning" || ctx.timeOfDay === "afternoon") && lightCount >= 1) {
    points += 3;
  }

  // 6. Pattern mixing rule (max 1 bold pattern)
  const boldPatterns = items.filter((i) => i.pattern && !["solid", "other"].includes(i.pattern));
  if (boldPatterns.length > 1) {
    points -= 12;
    warnings.push("Multiple bold patterns competing");
  }

  // 7. On-device personal taste learning boost (from user's saved & worn looks)
  if (ctx.likedItemIds && ctx.likedItemIds.size > 0) {
    const likedHits = items.filter((i) => ctx.likedItemIds?.has(i.id)).length;
    if (likedHits > 0) {
      points += Math.min(7, likedHits * 3);
      reasons.push("Matches pieces you've saved before");
    }
  }
  if (ctx.likedColors) {
    const colorAffinity = primaryColors.reduce((s, c) => s + (ctx.likedColors?.[c] ?? 0), 0);
    if (colorAffinity >= 2) points += 3;
  }

  const score = Math.max(15, Math.min(99, Math.round(points)));
  return { score, reasons: reasons.slice(0, 3), warnings: warnings.slice(0, 2) };
}
