import { and, isNull } from "drizzle-orm";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { db } from "../../db/client";
import { type ItemRow, items } from "../../db/schema";

/** Live list of non-deleted, non-archived items straight from local SQLite (instant, offline). */
export function useCloset(): ItemRow[] {
  const { data } = useLiveQuery(
    db
      .select()
      .from(items)
      .where(and(isNull(items.deletedAt))),
  );
  return (data ?? []).filter((i) => !i.archived);
}
