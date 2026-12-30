import { desc, eq, inArray, sql } from "drizzle-orm";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useMemo } from "react";
import { db } from "../../db/client";
import { type ItemRow, items, savedOutfits } from "../../db/schema";

export function useSavedOutfits(closet: ItemRow[]) {
  const { data } = useLiveQuery(
    db.select().from(savedOutfits).orderBy(desc(savedOutfits.createdAt)),
  );
  const rows = data ?? [];

  /** On-device personal taste signals learned automatically from saved & worn outfits. */
  const taste = useMemo(() => {
    const likedItemIds = new Set<string>();
    const likedColors: Record<string, number> = {};
    const byId = new Map(closet.map((i) => [i.id, i]));
    for (const outfit of rows) {
      const weight = 1 + outfit.wornCount;
      for (const id of outfit.itemIds) {
        likedItemIds.add(id);
        const item = byId.get(id);
        const c = item?.colors[0];
        if (c) likedColors[c] = (likedColors[c] ?? 0) + weight;
      }
    }
    return { likedItemIds, likedColors };
  }, [rows, closet]);

  return { savedOutfits: rows, taste };
}

export async function saveOutfitLook(input: {
  itemIds: string[];
  occasion: string;
  timeOfDay: string;
  tempC: number | null;
  score: number;
  reasons: string[];
}) {
  const id = `look-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(savedOutfits).values({
    id,
    itemIds: input.itemIds,
    occasion: input.occasion,
    timeOfDay: input.timeOfDay,
    tempC: input.tempC,
    score: input.score,
    reasons: input.reasons,
    wornCount: 0,
    createdAt: new Date().toISOString(),
  });
  return id;
}

export async function markOutfitWorn(outfitId: string, itemIds: string[]) {
  await db
    .update(savedOutfits)
    .set({ wornCount: sql`${savedOutfits.wornCount} + 1` })
    .where(eq(savedOutfits.id, outfitId));
  if (itemIds.length > 0) {
    await db
      .update(items)
      .set({ wearCount: sql`${items.wearCount} + 1` })
      .where(inArray(items.id, itemIds));
  }
}

export async function deleteSavedOutfit(outfitId: string) {
  await db.delete(savedOutfits).where(eq(savedOutfits.id, outfitId));
}
