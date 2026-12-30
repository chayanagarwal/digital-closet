import { z } from "zod";

export const CATEGORIES = [
  "top",
  "bottom",
  "dress",
  "outerwear",
  "shoes",
  "bag",
  "accessory",
  "jewellery",
  "traditional",
  "activewear",
  "other",
] as const;
export const Category = z.enum(CATEGORIES);
export type Category = z.infer<typeof Category>;

/** Subcategories per category. Keep short: they are part of the tagging JSON schema. */
export const SUBCATEGORIES = {
  top: ["t_shirt", "shirt", "blouse", "knit", "sweatshirt", "tank", "bodysuit", "kurta", "other"],
  bottom: ["jeans", "trousers", "shorts", "skirt", "leggings", "salwar", "other"],
  dress: ["mini", "midi", "maxi", "gown", "jumpsuit", "romper", "other"],
  outerwear: ["jacket", "blazer", "coat", "cardigan", "vest", "shawl", "other"],
  shoes: ["sneakers", "boots", "heels", "flats", "sandals", "loafers", "ethnic_footwear", "other"],
  bag: ["tote", "crossbody", "backpack", "clutch", "handbag", "other"],
  accessory: ["scarf", "dupatta", "hat", "belt", "sunglasses", "watch", "other"],
  jewellery: ["earrings", "necklace", "bracelet", "ring", "set", "other"],
  traditional: ["saree", "lehenga", "kurta_set", "sherwani", "abaya", "kimono", "other"],
  activewear: ["top", "bottom", "set", "other"],
  other: ["other"],
} as const satisfies Record<Category, readonly string[]>;
export const ALL_SUBCATEGORIES = [...new Set(Object.values(SUBCATEGORIES).flat())] as [
  string,
  ...string[],
];

/** 24-colour named palette with hex, used for tagging and colour-harmony rules. */
export const PALETTE = {
  black: "#111111",
  white: "#F7F7F5",
  grey: "#8C8C8C",
  charcoal: "#3B3B3D",
  cream: "#F1E8D6",
  beige: "#D2B98F",
  tan: "#B08A5B",
  brown: "#6B4A32",
  navy: "#1D2A4A",
  blue: "#3B6FD0",
  light_blue: "#9CC3EA",
  teal: "#2A8C8C",
  green: "#3F7A4D",
  olive: "#6B7040",
  mint: "#A9D9C0",
  yellow: "#E8C547",
  orange: "#E27D2F",
  red: "#C0332E",
  burgundy: "#7B2237",
  pink: "#E7A1B8",
  purple: "#6E4AA3",
  lavender: "#BBA7DD",
  gold: "#C9A24A",
  silver: "#BFC3C8",
} as const;
export const COLOR_NAMES = Object.keys(PALETTE) as [
  keyof typeof PALETTE,
  ...(keyof typeof PALETTE)[],
];
export const ColorName = z.enum(COLOR_NAMES);
export type ColorName = z.infer<typeof ColorName>;

export const Pattern = z.enum([
  "solid",
  "stripe",
  "check",
  "floral",
  "graphic",
  "animal",
  "embroidered",
  "other",
]);
export const Material = z.enum([
  "cotton",
  "denim",
  "wool",
  "knit",
  "leather",
  "silk",
  "linen",
  "chiffon",
  "synthetic",
  "unknown",
]);
export const Fit = z.enum(["slim", "regular", "relaxed", "oversized", "tailored", "unknown"]);
export const Season = z.enum(["spring", "summer", "autumn", "winter"]);
export const PhotoType = z.enum([
  "flat_lay",
  "hanger",
  "folded",
  "worn_selfie",
  "store_screenshot",
  "other",
]);
export type PhotoType = z.infer<typeof PhotoType>;

/** Dynamic outfit slots supporting separates, dresses, multi-layer and traditional/formal looks. */
export const SLOTS = [
  "base_top",
  "top",
  "bottom",
  "dress",
  "layer",
  "outerwear",
  "shoes",
  "bag",
  "belt",
  "jewellery",
  "scarf_drape",
  "accessory",
] as const;
export const Slot = z.enum(SLOTS);
export type Slot = z.infer<typeof Slot>;

export const OUTFIT_ARCHETYPES = [
  "separates",
  "one_piece",
  "layered",
  "coord_suit",
  "traditional",
  "active",
] as const;
export const OutfitArchetype = z.enum(OUTFIT_ARCHETYPES);
export type OutfitArchetype = z.infer<typeof OutfitArchetype>;

/** Core and optional slots per archetype (docs/TRD.md §4). */
export const ARCHETYPE_SLOTS: Record<
  OutfitArchetype,
  { label: string; required: Slot[]; optional: Slot[] }
> = {
  separates: {
    label: "Separates",
    required: ["top", "bottom", "shoes"],
    optional: ["outerwear", "bag", "accessory", "jewellery"],
  },
  one_piece: {
    label: "Dress / One-Piece",
    required: ["dress", "shoes"],
    optional: ["outerwear", "bag", "belt", "jewellery", "accessory"],
  },
  layered: {
    label: "Layered",
    required: ["base_top", "top", "bottom", "outerwear", "shoes"],
    optional: ["scarf_drape", "bag", "accessory"],
  },
  coord_suit: {
    label: "Suited / Co-ord",
    required: ["top", "outerwear", "bottom", "shoes"],
    optional: ["belt", "bag", "accessory"],
  },
  traditional: {
    label: "Formal / Traditional",
    required: ["dress", "shoes"],
    optional: ["scarf_drape", "jewellery", "bag", "outerwear"],
  },
  active: {
    label: "Active",
    required: ["top", "bottom", "shoes"],
    optional: ["outerwear", "bag", "accessory"],
  },
};

export const Occasion = z.enum(["casual", "work", "date", "event", "festive", "sport"]);
export type Occasion = z.infer<typeof Occasion>;

export const TIME_OF_DAY = ["morning", "afternoon", "evening", "night"] as const;
export const TimeOfDay = z.enum(TIME_OF_DAY);
export type TimeOfDay = z.infer<typeof TimeOfDay>;
