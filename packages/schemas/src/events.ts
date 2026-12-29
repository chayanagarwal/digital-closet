import { z } from "zod";
import { OutfitContext } from "./outfit";

/** Learning signals (see specs/learning.md). */
export const EVENT_TYPES = [
  "generate",
  "save",
  "unsave",
  "wear",
  "lock",
  "unlock",
  "swap_away",
  "remove_piece",
  "thumb_up",
  "thumb_down",
  "layer_toggle",
] as const;
export const EventType = z.enum(EVENT_TYPES);

/** Base weight per event type, used as training label weight by the personal model. */
export const EVENT_WEIGHTS: Record<(typeof EVENT_TYPES)[number], number> = {
  generate: 0,
  save: 0.8,
  unsave: -0.4,
  wear: 1,
  lock: 0.4,
  unlock: 0,
  swap_away: -0.2,
  remove_piece: -0.4,
  thumb_up: 1,
  thumb_down: -1,
  layer_toggle: 0,
};

export const FeedbackEvent = z.object({
  id: z.string().uuid(),
  type: EventType,
  outfitId: z.string().uuid().nullable(),
  itemId: z.string().uuid().nullable(),
  context: OutfitContext.partial().extend({ bufferIndex: z.number().int().optional() }),
  createdAt: z.string(),
});
export type FeedbackEvent = z.infer<typeof FeedbackEvent>;

export const EventBatch = z.object({ events: z.array(FeedbackEvent).min(1).max(200) });
