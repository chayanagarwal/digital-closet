import { type ColorName, PALETTE } from "@wardrobe/schemas";
import { db } from "../../db/client";
import { items, type NewItemRow } from "../../db/schema";

/** Dev-only demo closet based on the reel. Real items come from scanning (Phase 1). */
const now = () => new Date().toISOString();
const demo = (
  id: string,
  category: string,
  subcategory: string,
  colors: ColorName[],
  name: string,
  formality: number,
  warmth: number,
): NewItemRow => ({
  id,
  status: "tagged",
  category,
  subcategory,
  colors,
  seasons: ["autumn", "winter"],
  name,
  formality,
  warmth,
  updatedAt: now(),
});

export const DEMO_ITEMS: NewItemRow[] = [
  demo("d-top-1", "top", "knit", ["burgundy", "pink"], "Burgundy cardigan with pink border", 2, 3),
  demo("d-top-2", "top", "knit", ["pink", "grey"], "Pink and grey striped sweater", 2, 3),
  demo("d-top-3", "top", "t_shirt", ["white"], "White cotton tee", 1, 1),
  demo("d-bot-1", "bottom", "trousers", ["grey"], "Light grey trousers", 3, 2),
  demo("d-bot-2", "bottom", "jeans", ["light_blue"], "Light wash jeans", 1, 2),
  demo("d-bot-3", "bottom", "trousers", ["charcoal"], "Charcoal wide-leg trousers", 3, 2),
  demo("d-shoe-1", "shoes", "sneakers", ["white", "silver"], "White and silver sneakers", 2, 2),
  demo("d-shoe-2", "shoes", "boots", ["black"], "Black leather boots", 3, 3),
  demo("d-layer-1", "outerwear", "jacket", ["brown"], "Brown leather jacket", 3, 4),
  demo("d-layer-2", "outerwear", "cardigan", ["grey"], "Grey wool cardigan", 2, 3),
];

export async function seedDemoClosetIfEmpty() {
  const existing = await db.select({ id: items.id }).from(items).limit(1);
  if (existing.length === 0) await db.insert(items).values(DEMO_ITEMS);
}

export const swatch = (colors: string[]) =>
  PALETTE[(colors[0] ?? "grey") as ColorName] ?? PALETTE.grey;
