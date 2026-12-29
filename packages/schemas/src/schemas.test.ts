import { describe, expect, it } from "vitest";
import {
  ARCHETYPE_SLOTS,
  CATEGORIES,
  EVENT_TYPES,
  EVENT_WEIGHTS,
  ItemMetadata,
  ItemTags,
  itemToRow,
  OUTFIT_ARCHETYPES,
  SUBCATEGORIES,
  UserProfile,
} from "./index";

describe("ItemTags", () => {
  const ok = {
    category: "top",
    subcategory: "knit",
    colors: ["burgundy", "pink"],
    pattern: "solid",
    material: "knit",
    warmth: 3,
    formality: 2,
    seasons: ["autumn", "winter"],
    fit: "regular",
    name: "Burgundy cardigan with pink trim",
    confidence: 0.9,
  };

  it("accepts a valid tag set and defaults photoType", () => {
    const parsed = ItemTags.parse(ok);
    expect(parsed.photoType).toBe("flat_lay");
  });

  it("rejects unknown colours and out-of-range scales", () => {
    expect(ItemTags.safeParse({ ...ok, colors: ["fuchsia"] }).success).toBe(false);
    expect(ItemTags.safeParse({ ...ok, warmth: 6 }).success).toBe(false);
    expect(ItemTags.safeParse({ ...ok, colors: [] }).success).toBe(false);
  });
});

describe("progressive metadata & profiles", () => {
  it("allows empty metadata and defaults profile to privacy-first closet_only", () => {
    expect(ItemMetadata.parse({})).toEqual({});
    const profile = UserProfile.parse({});
    expect(profile.tier).toBe("closet_only");
    expect(profile.mannequin.style).toBe("tailor_form");
    expect(profile.faceColour).toBeNull();
  });
});

describe("enums & archetypes", () => {
  it("has subcategories for every category", () => {
    for (const c of CATEGORIES) expect(SUBCATEGORIES[c].length).toBeGreaterThan(0);
  });
  it("has slot definitions for every outfit archetype", () => {
    for (const a of OUTFIT_ARCHETYPES)
      expect(ARCHETYPE_SLOTS[a].required.length).toBeGreaterThan(0);
  });
  it("has a weight for every event type", () => {
    for (const t of EVENT_TYPES) expect(EVENT_WEIGHTS[t]).toBeTypeOf("number");
  });
});

describe("itemToRow", () => {
  it("builds a compact prompt row", () => {
    const row = itemToRow({
      id: "41ab-0000",
      category: "top",
      colors: ["burgundy"],
      material: "knit",
      formality: 2,
      warmth: 3,
    });
    expect(row).toBe("41ab|top|burgundy|knit|F2|W3");
  });
});
