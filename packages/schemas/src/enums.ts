import { z } from "zod";

export const CATEGORIES = [
  "top",
  "bottom",
  "dress",
  "outerwear",
  "shoes",
  "bag",
  "accessory",
  "activewear",
  "other",
] as const;
export const Category = z.enum(CATEGORIES);
export type Category = z.infer<typeof Category>;

/** Subcategories per category. Keep short: they are part of the tagging JSON schema. */
export const SUBCATEGORIES = {
  top: ["t_shirt", "shirt", "blouse", "knit", "sweatshirt", "tank", "bodysuit", "other"],
  bottom: ["jeans", "trousers", "shorts", "skirt", "leggings", "other"],
  dress: ["mini", "midi", "maxi", "jumpsuit", "other"],
  outerwear: ["jacket", "blazer", "coat", "cardigan", "vest", "other"],
  shoes: ["sneakers", "boots", "heels", "flats", "sandals", "loafers", "other"],
  bag: ["tote", "crossbody", "backpack", "clutch", "other"],
  accessory: ["scarf", "hat", "belt", "jewellery", "sunglasses", "other"],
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

export const Pattern = z.enum(["solid", "stripe", "check", "floral", "graphic", "animal", "other"]);
export const Material = z.enum([
  "cotton",
  "denim",
  "wool",
  "knit",
  "leather",
  "silk",
  "linen",
  "synthetic",
  "unknown",
]);
export const Fit = z.enum(["slim", "regular", "relaxed", "oversized", "unknown"]);
export const Season = z.enum(["spring", "summer", "autumn", "winter"]);
export const Slot = z.enum(["top", "bottom", "dress", "shoes", "layer", "accessory"]);
export type Slot = z.infer<typeof Slot>;
export const Occasion = z.enum(["casual", "work", "date", "event", "sport"]);
export type Occasion = z.infer<typeof Occasion>;
