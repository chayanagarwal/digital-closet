# Architecture

```mermaid
flowchart LR
  subgraph Phone["Expo app"]
    UI["Feature UI + design system"] --> LDB["SQLite (Drizzle)"]
    UI --> Q["Upload queue (persistent)"]
    CAM["Camera, quality check, cut-out, resize"] --> Q
  end
  Q --> API["Hono API (Cloud Run)"]
  LDB <-->|"delta sync"| API
  API --> PG[("Supabase Postgres + pgvector")]
  API --> ST[("Storage: private buckets")]
  API --> GW["AI gateway"]
  GW --> GEM["Gemini models"]
  API --> JOBS["Job worker (tagging, embeddings, profile)"]
  JOBS --> GW
  API --> SC["Scoring + generator (rules + learned model)"]
  SC --> PG
```

## Boundaries

- **Phone:** capture, on-device image work, local DB, rendering, optimistic UI. No secrets.
- **API:** auth check (Supabase JWT), validation (Zod), orchestration. Stateless.
- **Worker:** async AI jobs (Postgres-backed queue, e.g. `pgmq` or `graphile-worker`) so scans never block the UI. Retries with backoff and idempotency keys.
- **Scoring service (inside API):** pure TypeScript functions over tags and vectors. Unit-testable and free.

## Data model (Postgres; every table has `user_id` and RLS `user_id = auth.uid()`)

```sql
items(
  id uuid pk, user_id, status text,            -- 'pending'|'tagged'|'needs_review'|'failed'
  image_original_path, image_cutout_path, image_hash text unique per user,
  category text, subcategory text,             -- enums from packages/schemas
  colors text[],                               -- up to 3, normalised names + hex
  pattern text, material text,
  warmth smallint,                             -- 1..5
  formality smallint,                          -- 1..5
  seasons text[], fit text, name text,         -- short human label
  confidence real, user_edited boolean,
  embedding vector(768),                       -- image+tags embedding (dim per model)
  wear_count int default 0, last_worn date, archived boolean default false,
  created_at, updated_at, deleted_at)          -- soft delete for sync
outfits(id, user_id, name, source text,        -- 'generated'|'manual'
  context jsonb,                               -- {temp, occasion, season}
  score real, saved boolean, created_at, updated_at, deleted_at)
outfit_items(outfit_id, item_id, slot text, locked boolean)   -- slot: top|bottom|dress|shoes|layer|accessory
wear_log(id, user_id, outfit_id null, item_ids uuid[], worn_on date)
planner(user_id, date, outfit_id)
feedback_events(id, user_id, type text, outfit_id null, item_id null,
  context jsonb, weight real, created_at)      -- save|wear|lock|swap_away|remove|thumb_up|thumb_down|skip
pair_scores(signature text pk, score real, reason text, model text, created_at) -- shared AI prior, no user data
user_taste(user_id pk, taste_vec vector(768), params jsonb, n_events int, model_version text, updated_at)
style_profile(user_id pk, summary text, updated_at)           -- ~300 tokens
ai_jobs(id, user_id, kind, model, input_tokens, output_tokens, cost_micros, status, created_at)
```
Indexes: `items(user_id, category)`, `items(user_id, deleted_at)`, HNSW on `items.embedding`, `feedback_events(user_id, created_at)`.

## API (REST, JSON, versioned `/v1`, OpenAPI generated from Zod)

| Route                             | Purpose                                                               |
| --------------------------------- | --------------------------------------------------------------------- |
| `POST /items/upload-url`          | Signed upload URLs (original + cutout)                                |
| `POST /items`                     | Register an uploaded item, enqueue tagging (idempotent on image hash) |
| `PATCH /items/:id`                | User edits tags (sets `user_edited`)                                  |
| `GET /sync?since=` / `POST /sync` | Delta sync of items, outfits, wear_log, planner                       |
| `POST /generate`                  | Body: `{slots_locked, context, count}`. Returns scored outfits        |
| `POST /compat`                    | `{item_ids}` → score + reason chips                                   |
| `GET /goes-with?item_id=&slot=`   | Ranked candidates for a slot                                          |
| `POST /events`                    | Batched feedback events (flushed every ~20s and on app background)    |
| `POST /chat`                      | Streamed stylist response (SSE)                                       |
| `GET /insights`                   | Taste insights                                                        |
| `DELETE /me`                      | Account and data deletion; `GET /me/export`                           |

## Sync

Local-first. Each row has `updated_at` and `deleted_at`. The client pulls changes since its cursor and pushes its local changes. Conflicts resolve last-write-wins per row, except tag edits, where a `user_edited` row always beats a server AI re-tag. Images are fetched lazily and cached by expo-image on disk.

## Generator at runtime

1. Client sends locks and context (temp from the weather API, occasion, season).
2. Server filters candidates in SQL (warmth, formality, not archived, not worn in the last N days).
3. Candidate outfits are built per slot, scored by `rules × prior × personal`, then sampled (top-k with exploration).
4. Returns 5 outfits at a time, so the shuffle button is instant. The client keeps a local buffer and prefetches the next batch. This also works offline, using rules-only scoring that is shipped in `packages/schemas` as shared pure functions.

## Environments and delivery

`dev` (local Supabase, mock AI) → `staging` (real AI, low budget) → `prod`. EAS Update for JS-only changes. EAS Build for native changes. GitHub Actions: typecheck, lint, test, eval-on-prompt-change, preview builds per PR.

## Observability

Sentry (app, API), PostHog (events and funnels), LangSmith or Langfuse (traces and eval runs), a cost dashboard from `ai_jobs`.

## Security

RLS everywhere · private buckets with short-lived signed URLs · per-user rate limits and daily AI budgets enforced in the gateway · no PII in logs · account deletion cascades to storage and vectors.
