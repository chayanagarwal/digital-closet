import { z } from "zod";
import { Occasion, Slot } from "./enums";

export const OutfitContext = z.object({
  tempC: z.number().nullable(),
  rain: z.boolean().default(false),
  occasion: Occasion.default("casual"),
  season: z.enum(["spring", "summer", "autumn", "winter"]).nullable(),
});
export type OutfitContext = z.infer<typeof OutfitContext>;

export const OutfitItem = z.object({
  itemId: z.string().uuid(),
  slot: Slot,
  locked: z.boolean().default(false),
});

export const Outfit = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  source: z.enum(["generated", "manual"]),
  context: OutfitContext,
  score: z.number().min(0).max(1).nullable(),
  saved: z.boolean().default(false),
  items: z.array(OutfitItem).min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Outfit = z.infer<typeof Outfit>;

export const GenerateRequest = z.object({
  /** Slots the user locked, mapped to the chosen item. Never changed by the generator. */
  locked: z.partialRecord(Slot, z.string().uuid()).default({}),
  context: OutfitContext,
  count: z.number().int().min(1).max(10).default(5),
  layerOn: z.boolean().optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequest>;
