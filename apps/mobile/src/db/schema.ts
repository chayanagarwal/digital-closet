import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export interface LocalItemMetadata {
  sizeLabel?: string;
  brand?: string;
  fitNote?: string;
}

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

export type ItemRow = typeof items.$inferSelect;
export type NewItemRow = typeof items.$inferInsert;
