import { type ColorName, PALETTE } from "@wardrobe/schemas";
import { like } from "drizzle-orm";
import { db } from "../../db/client";
import { items, type LocalItemMetadata, type NewItemRow } from "../../db/schema";

const now = () => new Date().toISOString();

interface DemoInput {
  id: string;
  image: string;
  category: string;
  subcategory: string;
  colors: ColorName[];
  name: string;
  formality: number;
  warmth: number;
  seasons?: string[];
  metadata?: LocalItemMetadata;
}

const demo = (d: DemoInput): NewItemRow => ({
  id: d.id,
  status: "tagged",
  imageCutoutUri: d.image,
  category: d.category,
  subcategory: d.subcategory,
  colors: d.colors,
  seasons: d.seasons ?? ["spring", "autumn"],
  metadata: d.metadata ?? null,
  name: d.name,
  formality: d.formality,
  warmth: d.warmth,
  updatedAt: now(),
});

/**
 * 22 real studio garment items for dev testing across separates, dresses, layers, bags & accessories.
 * Notice some items carry optional metadata (size/brand) while others don't, matching progressive tiers.
 */
export const DEMO_ITEMS: NewItemRow[] = [
  // Tops
  demo({
    id: "d-top-1",
    image: "sample:top-white-drape",
    category: "top",
    subcategory: "blouse",
    colors: ["white"],
    name: "White draped boat-neck top",
    formality: 2,
    warmth: 1,
    metadata: { sizeLabel: "S", fitNote: "Relaxed drape" },
  }),
  demo({
    id: "d-top-2",
    image: "sample:top-slate-longsleeve",
    category: "top",
    subcategory: "knit",
    colors: ["navy", "blue"],
    name: "Slate blue long-sleeve knit",
    formality: 2,
    warmth: 3,
    metadata: { sizeLabel: "M" },
  }),
  demo({
    id: "d-top-3",
    image: "sample:top-blue-check-shirt",
    category: "top",
    subcategory: "shirt",
    colors: ["blue", "white"],
    name: "Blue check Oxford shirt",
    formality: 3,
    warmth: 2,
    metadata: { sizeLabel: "M", fitNote: "Tailored" },
  }),
  demo({
    id: "d-top-4",
    image: "sample:top-red-vneck",
    category: "top",
    subcategory: "t_shirt",
    colors: ["red"],
    name: "Crimson cotton V-neck tee",
    formality: 1,
    warmth: 1,
  }),

  // Bottoms
  demo({
    id: "d-bot-1",
    image: "sample:bot-cream-trousers",
    category: "bottom",
    subcategory: "trousers",
    colors: ["cream", "beige"],
    name: "Cream tailored chinos",
    formality: 3,
    warmth: 2,
    metadata: { sizeLabel: "30", fitNote: "Mid-rise straight" },
  }),
  demo({
    id: "d-bot-2",
    image: "sample:bot-light-jeans",
    category: "bottom",
    subcategory: "jeans",
    colors: ["light_blue"],
    name: "Light-wash slim denim jeans",
    formality: 1,
    warmth: 2,
  }),
  demo({
    id: "d-bot-3",
    image: "sample:bot-olive-trousers",
    category: "bottom",
    subcategory: "trousers",
    colors: ["olive", "charcoal"],
    name: "Olive tapered trousers",
    formality: 3,
    warmth: 2,
    metadata: { sizeLabel: "S", fitNote: "High-rise" },
  }),
  demo({
    id: "d-bot-4",
    image: "sample:bot-dark-jeans",
    category: "bottom",
    subcategory: "jeans",
    colors: ["navy", "charcoal"],
    name: "Indigo dark-wash jeans",
    formality: 2,
    warmth: 2,
  }),

  // Dresses (One-Piece / Formal)
  demo({
    id: "d-dress-1",
    image: "sample:dress-sage-midi",
    category: "dress",
    subcategory: "midi",
    colors: ["olive", "grey"],
    name: "Sage button-front midi dress",
    formality: 3,
    warmth: 2,
    seasons: ["spring", "summer", "autumn"],
    metadata: { sizeLabel: "S", fitNote: "Belted waist" },
  }),
  demo({
    id: "d-dress-2",
    image: "sample:dress-cream-polka",
    category: "dress",
    subcategory: "midi",
    colors: ["cream", "grey"],
    name: "Cream polka-dot flared dress",
    formality: 3,
    warmth: 1,
    seasons: ["spring", "summer"],
  }),
  demo({
    id: "d-dress-3",
    image: "sample:dress-black-gown",
    category: "dress",
    subcategory: "gown",
    colors: ["black", "pink"],
    name: "Black floral evening gown",
    formality: 5,
    warmth: 2,
    seasons: ["spring", "autumn", "winter"],
    metadata: { sizeLabel: "S", fitNote: "Floor length" },
  }),

  // Outerwear / Layers
  demo({
    id: "d-layer-1",
    image: "sample:layer-tan-jacket",
    category: "outerwear",
    subcategory: "jacket",
    colors: ["tan", "beige"],
    name: "Sand cotton utility jacket",
    formality: 2,
    warmth: 3,
    seasons: ["spring", "autumn"],
    metadata: { sizeLabel: "M" },
  }),
  demo({
    id: "d-layer-2",
    image: "sample:layer-black-leather",
    category: "outerwear",
    subcategory: "jacket",
    colors: ["black"],
    name: "Black moto leather jacket",
    formality: 3,
    warmth: 4,
    seasons: ["autumn", "winter"],
  }),
  demo({
    id: "d-layer-3",
    image: "sample:layer-navy-coat",
    category: "outerwear",
    subcategory: "coat",
    colors: ["navy"],
    name: "Navy longline trench parka",
    formality: 3,
    warmth: 4,
    seasons: ["autumn", "winter"],
  }),

  // Shoes
  demo({
    id: "d-shoe-1",
    image: "sample:shoe-white-sneakers",
    category: "shoes",
    subcategory: "sneakers",
    colors: ["white", "red"],
    name: "Off-white leather sneakers",
    formality: 1,
    warmth: 2,
    metadata: { sizeLabel: "EU 39" },
  }),
  demo({
    id: "d-shoe-2",
    image: "sample:shoe-black-heels",
    category: "shoes",
    subcategory: "heels",
    colors: ["black"],
    name: "Black block-heel sandals",
    formality: 4,
    warmth: 1,
  }),
  demo({
    id: "d-shoe-3",
    image: "sample:shoe-red-heels",
    category: "shoes",
    subcategory: "heels",
    colors: ["red"],
    name: "Crimson pointed pumps",
    formality: 5,
    warmth: 1,
  }),
  demo({
    id: "d-shoe-4",
    image: "sample:shoe-khaki-sneakers",
    category: "shoes",
    subcategory: "sneakers",
    colors: ["olive", "white"],
    name: "Khaki suede high-top trainers",
    formality: 1,
    warmth: 3,
  }),

  // Bags & Accessories
  demo({
    id: "d-bag-1",
    image: "sample:bag-black-leather",
    category: "bag",
    subcategory: "handbag",
    colors: ["black"],
    name: "Black structured leather tote",
    formality: 4,
    warmth: 2,
  }),
  demo({
    id: "d-bag-2",
    image: "sample:bag-sky-tote",
    category: "bag",
    subcategory: "handbag",
    colors: ["light_blue"],
    name: "Sky-blue structured handbag",
    formality: 3,
    warmth: 1,
  }),
  demo({
    id: "d-acc-1",
    image: "sample:acc-emerald-earrings",
    category: "jewellery",
    subcategory: "earrings",
    colors: ["green", "gold"],
    name: "Emerald crystal drop earrings",
    formality: 4,
    warmth: 1,
  }),
  demo({
    id: "d-acc-2",
    image: "sample:acc-silver-aviators",
    category: "accessory",
    subcategory: "sunglasses",
    colors: ["silver", "grey"],
    name: "Silver classic aviators",
    formality: 2,
    warmth: 1,
  }),
];

/** Seeds the 22 real-photo sample items, upgrading any older Phase 0 swatch-only demo rows. */
export async function seedDemoClosetIfEmpty() {
  const existing = await db.select().from(items);
  const needsUpgrade =
    existing.length === 0 ||
    (existing.every((i) => i.id.startsWith("d-")) &&
      (existing.length !== DEMO_ITEMS.length || !existing[0]?.imageCutoutUri));

  if (needsUpgrade) {
    await db.delete(items).where(like(items.id, "d-%"));
    await db.insert(items).values(DEMO_ITEMS);
  }
}

export const swatch = (colors: string[]) =>
  PALETTE[(colors[0] ?? "grey") as ColorName] ?? PALETTE.grey;
