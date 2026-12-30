import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema";

const sqlite = openDatabaseSync("wardrobe.db", { enableChangeListener: true });

sqlite.execSync(`
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    image_hash TEXT NOT NULL DEFAULT '',
    image_cutout_uri TEXT,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL DEFAULT 'other',
    gender TEXT NOT NULL DEFAULT 'unisex',
    colors TEXT NOT NULL,
    pattern TEXT NOT NULL DEFAULT 'solid',
    material TEXT NOT NULL DEFAULT 'unknown',
    warmth INTEGER NOT NULL DEFAULT 2,
    formality INTEGER NOT NULL DEFAULT 2,
    seasons TEXT NOT NULL,
    metadata TEXT,
    name TEXT NOT NULL,
    confidence REAL NOT NULL DEFAULT 1,
    user_edited INTEGER NOT NULL DEFAULT 0,
    wear_count INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  CREATE INDEX IF NOT EXISTS items_category_idx ON items (category);

  CREATE TABLE IF NOT EXISTS saved_outfits (
    id TEXT PRIMARY KEY NOT NULL,
    item_ids TEXT NOT NULL,
    occasion TEXT NOT NULL DEFAULT 'casual',
    time_of_day TEXT NOT NULL DEFAULT 'afternoon',
    temp_c INTEGER,
    score INTEGER NOT NULL DEFAULT 80,
    reasons TEXT NOT NULL,
    worn_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_prefs (
    id TEXT PRIMARY KEY NOT NULL,
    style_preference TEXT,
    updated_at TEXT NOT NULL
  );
`);

const cols = sqlite.getAllSync<{ name: string }>("PRAGMA table_info(items)");
if (!cols.some((c) => c.name === "metadata")) {
  sqlite.execSync("ALTER TABLE items ADD COLUMN metadata TEXT");
}
if (!cols.some((c) => c.name === "gender")) {
  sqlite.execSync("ALTER TABLE items ADD COLUMN gender TEXT NOT NULL DEFAULT 'unisex'");
}

export const db = drizzle(sqlite, { schema });
