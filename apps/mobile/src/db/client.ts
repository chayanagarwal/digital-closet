import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./schema";

const sqlite = openDatabaseSync("wardrobe.db", { enableChangeListener: true });

// Phase 0 migrations: plain idempotent SQL. Switch to drizzle-kit migrations when the schema grows (P1-08).
sqlite.execSync(`
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    image_hash TEXT NOT NULL DEFAULT '',
    image_cutout_uri TEXT,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL DEFAULT 'other',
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
`);

// Add optional metadata column cleanly for existing dev DBs created earlier in Phase 0.
const cols = sqlite.getAllSync<{ name: string }>("PRAGMA table_info(items)");
if (!cols.some((c) => c.name === "metadata")) {
  sqlite.execSync("ALTER TABLE items ADD COLUMN metadata TEXT");
}

export const db = drizzle(sqlite, { schema });
