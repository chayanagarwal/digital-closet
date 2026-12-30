import { eq } from "drizzle-orm";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { db } from "../../db/client";
import { type StylePreference, userPrefs } from "../../db/schema";

/**
 * Tracks the user's wardrobe style preference (`menswear` | `womenswear` | `all`).
 * Keeps starter clothes, outfit archetypes (e.g. hides dresses in menswear), and
 * default Try-On Studio model aligned with the user!
 */
export function useUserPrefs() {
  const { data } = useLiveQuery(db.select().from(userPrefs).where(eq(userPrefs.id, "me")));
  const row = data?.[0];
  return {
    stylePreference: row?.stylePreference ?? null,
    isLoaded: data !== undefined,
  };
}

export async function setStylePreference(pref: StylePreference) {
  const now = new Date().toISOString();
  await db
    .insert(userPrefs)
    .values({ id: "me", stylePreference: pref, updatedAt: now })
    .onConflictDoUpdate({
      target: userPrefs.id,
      set: { stylePreference: pref, updatedAt: now },
    });
}
