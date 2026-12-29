import { z } from "zod";
import { Category, ColorName, Fit, Material, Pattern, PhotoType, Season } from "./enums";

/** What the tagging model must return. Enums only (no free text except `name`). */
export const ItemTags = z.object({
  category: Category,
  subcategory: z.string().min(1),
  colors: z.array(ColorName).min(1).max(3),
  pattern: Pattern,
  material: Material,
  warmth: z.number().int().min(1).max(5),
  formality: z.number().int().min(1).max(5),
  seasons: z.array(Season).min(1),
  fit: Fit,
  photoType: PhotoType.default("flat_lay"),
  name: z.string().min(1).max(60),
  confidence: z.number().min(0).max(1),
});
export type ItemTags = z.infer<typeof ItemTags>;

/**
 * Progressive optional metadata (Tier 1 in docs/PRD.md).
 * Never required — users who just snap photos leave this completely empty.
 */
export const ItemMetadata = z.object({
  sizeLabel: z.string().max(16).optional(),
  brand: z.string().max(40).optional(),
  rise: z.enum(["low", "mid", "high"]).optional(),
  length: z.enum(["cropped", "regular", "long", "mini", "midi", "maxi"]).optional(),
  stretch: z.enum(["none", "slight", "stretchy"]).optional(),
  priceCents: z.number().int().nonnegative().optional(),
  notes: z.string().max(240).optional(),
});
export type ItemMetadata = z.infer<typeof ItemMetadata>;

export const ItemStatus = z.enum(["pending", "tagged", "needs_review", "failed"]);

export const Item = ItemTags.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  status: ItemStatus,
  imageHash: z.string(),
  imageOriginalPath: z.string().nullable(),
  imageCutoutPath: z.string().nullable(),
  metadata: ItemMetadata.default({}),
  userEdited: z.boolean().default(false),
  wearCount: z.number().int().nonnegative().default(0),
  lastWorn: z.string().nullable(),
  archived: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});
export type Item = z.infer<typeof Item>;

export const NEEDS_REVIEW_THRESHOLD = 0.6;

/** Compact row for LLM prompts, e.g. `i41|top|burgundy|knit|F2|W3` (see AI-DESIGN §4). */
export function itemToRow(
  i: Pick<Item, "id" | "category" | "colors" | "material" | "formality" | "warmth">,
): string {
  return [
    i.id.slice(0, 4),
    i.category,
    i.colors[0],
    i.material,
    `F${i.formality}`,
    `W${i.warmth}`,
  ].join("|");
}
