import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export interface LocalItemMetadata {
  sizeLabel?: string;
  brand?: string;
  fitNote?: string;
  /** Original uncropped camera/gallery photo kept on disk so users can revert a bad cutout. */
  originalUri?: string;
  /** Clean transparent cutout PNG kept on disk so users can toggle Original <-> Cutout freely. */
  cutoutUri?: string;
  cutoutQuality?: "good" | "skipped_cluttered" | "skipped_tiny" | "unavailable";
}

export type WardrobeGender = "menswear" | "womenswear" | "unisex";
export type StylePreference = "menswear" | "womenswear" | "all";

/** Local mirror of the server `items` table (docs/TRD.md §7). JSON columns are stored as text. */
export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey(),
    status: text("status").notNull().default("pending"),
    imageHash: text("image_hash").notNull().default(""),
    imageCutoutUri: text("image_cutout_uri"),
    category: text("category").notNull(),
    subcategory: text("subcategory").notNull().default("other"),
    gender: text("gender").$type<WardrobeGender>().notNull().default("unisex"),
    colors: text("colors", { mode: "json" }).$type<string[]>().notNull(),
    pattern: text("pattern").notNull().default("solid"),
    material: text("material").notNull().default("unknown"),
    warmth: integer("warmth").notNull().default(2),
    formality: integer("formality").notNull().default(2),
    seasons: text("seasons", { mode: "json" }).$type<string[]>().notNull(),
    metadata: text("metadata", { mode: "json" }).$type<LocalItemMetadata>(),
    name: text("name").notNull(),
    confidence: real("confidence").notNull().default(1),
    userEdited: integer("user_edited", { mode: "boolean" }).notNull().default(false),
    wearCount: integer("wear_count").notNull().default(0),
    archived: integer("archived", { mode: "boolean" }).notNull().default(false),
    updatedAt: text("updated_at").notNull(),
    deletedAt: text("deleted_at"),
  },
  (t) => [index("items_category_idx").on(t.category)],
);

/** Locally saved looks + implicit taste memory (zero-token on-device learning). */
export const savedOutfits = sqliteTable("saved_outfits", {
  id: text("id").primaryKey(),
  itemIds: text("item_ids", { mode: "json" }).$type<string[]>().notNull(),
  occasion: text("occasion").notNull().default("casual"),
  timeOfDay: text("time_of_day").notNull().default("afternoon"),
  tempC: integer("temp_c"),
  score: integer("score").notNull().default(80),
  reasons: text("reasons", { mode: "json" }).$type<string[]>().notNull(),
  wornCount: integer("worn_count").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

/** Local user profile preferences (wardrobe gender filter + onboarding state). */
export const userPrefs = sqliteTable("user_prefs", {
  id: text("id").primaryKey(), // singleton row "me"
  stylePreference: text("style_preference").$type<StylePreference>(),
  updatedAt: text("updated_at").notNull(),
});

export type ItemRow = typeof items.$inferSelect;
export type NewItemRow = typeof items.$inferInsert;
export type SavedOutfitRow = typeof savedOutfits.$inferSelect;
export type UserPrefsRow = typeof userPrefs.$inferSelect;
