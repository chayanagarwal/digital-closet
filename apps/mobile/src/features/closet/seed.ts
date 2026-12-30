import { type ColorName, PALETTE } from "@wardrobe/schemas";
import { like } from "drizzle-orm";
import { db } from "../../db/client";
import {
  items,
  type LocalItemMetadata,
  type NewItemRow,
  type WardrobeGender,
} from "../../db/schema";

const now = () => new Date().toISOString();

interface DemoInput {
  id: string;
  image: string;
  category: string;
  subcategory: string;
  gender: WardrobeGender;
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
  gender: d.gender,
  colors: d.colors,
  seasons: d.seasons ?? ["spring", "autumn"],
  metadata: d.metadata ?? null,
  name: d.name,
  formality: d.formality,
  warmth: d.warmth,
  updatedAt: now(),
});

/**
 * Gender-tagged sample starter wardrobe so Menswear users only see menswear + unisex
 * and Womenswear users only see womenswear + unisex (no mixing dresses into a men's closet!).
 */
export const DEMO_ITEMS: NewItemRow[] = [
  // Tops
  demo({
    id: "d-top-m1",
    image: "sample:top-mens-white-tee",
    category: "top",
    subcategory: "t_shirt",
    gender: "menswear",
    colors: ["white"],
    name: "Classic white cotton tee",
    formality: 1,
    warmth: 1,
    metadata: { sizeLabel: "M", fitNote: "Regular" },
  }),
  demo({
    id: "d-top-2",
    image: "sample:top-slate-longsleeve",
    category: "top",
    subcategory: "knit",
    gender: "menswear",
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
    gender: "menswear",
    colors: ["blue", "white"],
    name: "Blue check Oxford shirt",
    formality: 3,
    warmth: 2,
    metadata: { sizeLabel: "M", fitNote: "Tailored" },
  }),
  demo({
    id: "d-top-1",
    image: "sample:top-white-drape",
    category: "top",
    subcategory: "blouse",
    gender: "womenswear",
    colors: ["white"],
    name: "White draped boat-neck top",
    formality: 2,
    warmth: 1,
    metadata: { sizeLabel: "S", fitNote: "Relaxed drape" },
  }),
  demo({
    id: "d-top-4",
    image: "sample:top-red-vneck",
    category: "top",
    subcategory: "t_shirt",
    gender: "womenswear",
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
    gender: "menswear",
    colors: ["cream", "beige"],
    name: "Cream tailored chinos",
    formality: 3,
    warmth: 2,
    metadata: { sizeLabel: "32", fitNote: "Straight" },
  }),
  demo({
    id: "d-bot-2",
    image: "sample:bot-light-jeans",
    category: "bottom",
    subcategory: "jeans",
    gender: "unisex",
    colors: ["light_blue"],
    name: "Light-wash straight denim jeans",
    formality: 1,
    warmth: 2,
  }),
  demo({
    id: "d-bot-4",
    image: "sample:bot-dark-jeans",
    category: "bottom",
    subcategory: "jeans",
    gender: "unisex",
    colors: ["navy", "charcoal"],
    name: "Indigo dark-wash jeans",
    formality: 2,
    warmth: 2,
  }),
  demo({
    id: "d-bot-3",
    image: "sample:bot-olive-trousers",
    category: "bottom",
    subcategory: "trousers",
    gender: "womenswear",
    colors: ["olive", "charcoal"],
    name: "Olive tapered trousers",
    formality: 3,
    warmth: 2,
    metadata: { sizeLabel: "S", fitNote: "High-rise" },
  }),

  // Dresses (womenswear only)
  demo({
    id: "d-dress-1",
    image: "sample:dress-sage-midi",
    category: "dress",
    subcategory: "midi",
    gender: "womenswear",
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
    gender: "womenswear",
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
    gender: "womenswear",
    colors: ["black", "pink"],
    name: "Black floral evening gown",
    formality: 5,
    warmth: 2,
    seasons: ["spring", "autumn", "winter"],
    metadata: { sizeLabel: "S", fitNote: "Floor length" },
  }),

  // Outerwear / Jackets
  demo({
    id: "d-layer-1",
    image: "sample:layer-tan-jacket",
    category: "outerwear",
    subcategory: "jacket",
    gender: "menswear",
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
    gender: "unisex",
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
    gender: "unisex",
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
    gender: "unisex",
    colors: ["white", "red"],
    name: "Off-white leather sneakers",
    formality: 1,
    warmth: 2,
  }),
  demo({
    id: "d-shoe-m2",
    image: "sample:shoe-mens-chelsea-boots",
    category: "shoes",
    subcategory: "boots",
    gender: "menswear",
    colors: ["black"],
    name: "Black leather Chelsea boots",
    formality: 4,
    warmth: 3,
    metadata: { sizeLabel: "EU 43" },
  }),
  demo({
    id: "d-shoe-4",
    image: "sample:shoe-khaki-sneakers",
    category: "shoes",
    subcategory: "sneakers",
    gender: "menswear",
    colors: ["olive", "white"],
    name: "Khaki suede high-top trainers",
    formality: 1,
    warmth: 3,
  }),
  demo({
    id: "d-shoe-2",
    image: "sample:shoe-black-heels",
    category: "shoes",
    subcategory: "heels",
    gender: "womenswear",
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
    gender: "womenswear",
    colors: ["red"],
    name: "Crimson pointed pumps",
    formality: 5,
    warmth: 1,
  }),

  // Bags & Accessories
  demo({
    id: "d-bag-1",
    image: "sample:bag-black-leather",
    category: "bag",
    subcategory: "handbag",
    gender: "womenswear",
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
    gender: "womenswear",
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
    gender: "womenswear",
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
    gender: "unisex",
    colors: ["silver", "grey"],
    name: "Silver classic aviators",
    formality: 2,
    warmth: 1,
  }),
];

/** Seeds/refreshes demo rows (keeps any real user-scanned items untouched!). */
export async function seedDemoClosetIfEmpty() {
  const demoRows = await db.select().from(items).where(like(items.id, "d-%"));
  const hasNewMenswear = demoRows.some((r) => r.id === "d-top-m1" && r.gender === "menswear");
  if (!hasNewMenswear) {
    await db.delete(items).where(like(items.id, "d-%"));
    await db.insert(items).values(DEMO_ITEMS);
  }
}

export const swatch = (colors: string[]) =>
  PALETTE[(colors[0] ?? "grey") as ColorName] ?? PALETTE.grey;
