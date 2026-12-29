import { COLOR_NAMES, ItemTags } from "@wardrobe/schemas";
import { EMBEDDING_DIM } from "./models";
import type { AiProvider, TagRequest, TryOnRequest } from "./types";

/** Deterministic hash → number, so the same image always gives the same mock tags. */
function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FIXTURES: ItemTags[] = [
  {
    category: "top",
    subcategory: "knit",
    colors: ["burgundy", "pink"],
    pattern: "solid",
    material: "knit",
    warmth: 3,
    formality: 2,
    seasons: ["autumn", "winter"],
    fit: "regular",
    photoType: "flat_lay",
    name: "Burgundy cardigan with pink border",
    confidence: 0.93,
  },
  {
    category: "bottom",
    subcategory: "trousers",
    colors: ["grey"],
    pattern: "solid",
    material: "cotton",
    warmth: 2,
    formality: 3,
    seasons: ["spring", "autumn"],
    fit: "relaxed",
    photoType: "flat_lay",
    name: "Light grey trousers",
    confidence: 0.91,
  },
  {
    category: "shoes",
    subcategory: "sneakers",
    colors: ["white", "silver"],
    pattern: "solid",
    material: "leather",
    warmth: 2,
    formality: 2,
    seasons: ["spring", "summer", "autumn"],
    fit: "regular",
    photoType: "flat_lay",
    name: "White and silver sneakers",
    confidence: 0.88,
  },
  {
    category: "outerwear",
    subcategory: "jacket",
    colors: ["brown"],
    pattern: "solid",
    material: "leather",
    warmth: 4,
    formality: 3,
    seasons: ["autumn", "winter"],
    fit: "regular",
    photoType: "hanger",
    name: "Brown leather jacket",
    confidence: 0.55,
  },
  {
    category: "top",
    subcategory: "t_shirt",
    colors: ["white"],
    pattern: "solid",
    material: "cotton",
    warmth: 1,
    formality: 1,
    seasons: ["spring", "summer"],
    fit: "regular",
    photoType: "flat_lay",
    name: "White cotton tee",
    confidence: 0.96,
  },
];

export class MockProvider implements AiProvider {
  readonly name = "mock";

  async tagItem(req: TagRequest) {
    const idx = hashSeed(req.imageBase64.slice(0, 256)) % FIXTURES.length;
    const tags = ItemTags.parse(FIXTURES[idx]);
    return { tags, usage: { inputTokens: 0, outputTokens: 0 } };
  }

  async embed(text: string) {
    // Pseudo-random but deterministic unit-ish vector derived from the text.
    let seed = hashSeed(text);
    const vector = Array.from({ length: EMBEDDING_DIM }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0xffffffff - 0.5;
    });
    return { vector, usage: { inputTokens: 0, outputTokens: 0 } };
  }

  async tryOn(req: TryOnRequest) {
    const key = [...req.itemIds].sort().join(",");
    const preset = key.includes("d-dress-3")
      ? "tryon:dress-black-gown"
      : key.includes("d-dress-")
        ? "tryon:dress-sage-heels"
        : key.includes("d-layer-2")
          ? "tryon:layered-leather-dark"
          : key.includes("d-top-3")
            ? "tryon:separates-shirt-cream"
            : "tryon:separates-white-jeans";
    return { imageUri: preset, usage: { inputTokens: 0, outputTokens: 0 } };
  }
}

export const KNOWN_COLORS = COLOR_NAMES;
