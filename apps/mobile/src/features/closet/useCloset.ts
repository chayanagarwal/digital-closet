import { isNull } from "drizzle-orm";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useMemo } from "react";
import { db } from "../../db/client";
import { type ItemRow, items, type StylePreference } from "../../db/schema";

/**
 * Live list of non-deleted, non-archived items straight from local SQLite (instant, offline).
 * User-scanned items always appear; sample starter clothes respect the user's style preference
 * so Menswear users never see dresses/heels and Womenswear users see tailored womenswear.
 */
export function useCloset(stylePreference?: StylePreference | null): ItemRow[] {
  const { data } = useLiveQuery(db.select().from(items).where(isNull(items.deletedAt)));
  return useMemo(() => {
    const active = (data ?? []).filter((i) => !i.archived);
    if (!stylePreference || stylePreference === "all") return active;
    return active.filter((i) => {
      // Anything the user scanned themselves is always included.
      if (!i.id.startsWith("d-")) return true;
      return i.gender === stylePreference || i.gender === "unisex";
    });
  }, [data, stylePreference]);
}
