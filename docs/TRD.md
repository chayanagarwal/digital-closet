# Technical Requirements Document (TRD) — Closet Edit

| Field               | Value              |
| ------------------- | ------------------ |
| **Document Status** | v1.0               |
| **Companion PRD**   | [PRD.md](./PRD.md) |
| **Owner**           | Engineering        |
| **Last Updated**    | 2026-12-29         |

---

## 1. System Architecture Overview

Closet Edit uses a **local-first mobile client** backed by a **stateless TypeScript API**, an **asynchronous AI worker**, and **Postgres + pgvector** (Supabase). Every shared data contract lives in `packages/schemas` (Zod) so mobile, API, prompts, and tests never drift.

```mermaid
flowchart TB
  subgraph Client["Mobile App (Expo SDK 58 · RN New Arch · Hermes)"]
    UI["Design System (@wardrobe/ui) + Feature Slices"]
    Render["Skia Renderer (Flat-Lay + Adjustable Mannequin)"]
    SQLite[("Local SQLite (Drizzle ORM)")]
    Cam["Camera / Gallery + On-Device Vision/MLKit Cut-out"]
    Queue["Persistent Upload & Event Queue"]
    RulesLocal["Shared Rules Engine (@wardrobe/schemas)"]
  end

  subgraph Backend["Cloud Run (TypeScript · Hono)"]
    API["REST + SSE API (/v1)"]
    Score["Compatibility & Archetype Engine"]
    Graph["LangGraph.js Stylist Agent"]
    GW["AI Gateway (Router · Cache · Budget · Audit)"]
    Worker["Async Job Worker (Tag · Embed · Learn · Profile)"]
  end

  subgraph Data["Supabase"]
    PG[("Postgres 17 + pgvector + RLS")]
    Store[("Private Object Storage (Signed URLs)")]
    Auth["Supabase Auth (Apple / Google)"]
  end

  subgraph AI["AI Models (Pluggable via Gateway)"]
    VLM["Flash Multimodal (Tagging · Colour/Fit Analysis)"]
    EMB["Embedding Model (768-d)"]
    LLM["Text LLM (Prior · Ranker · Stylist)"]
    IMG["Image Gen / VTO (v2 Only)"]
  end

  UI --> SQLite
  UI --> Render
  UI --> RulesLocal
  Cam --> Queue
  Queue --> Store
  Queue --> API
  SQLite <-->|"Delta Sync"| API
  API --> Auth
  API --> PG
  API --> Score
  API --> Graph
  Graph --> GW
  Worker --> GW
  Worker --> PG
  Score --> PG
  GW --> VLM & EMB & LLM & IMG
```

### Key Architectural Invariants

1. **Zero secrets or LangChain on the device:** All model calls route through `services/api/src/ai/gateway.ts`.
2. **Identical UI across iOS & Android:** Custom design-system primitives (`packages/ui`) + Skia shadows/canvases replace platform-divergent widgets.
3. **Single source of truth:** All enums, tag schemas, outfit archetypes, profile schemas, and pure fashion rules live in `packages/schemas`.
4. **Offline-first reads & writes:** SQLite backs all closet/saved views; mutations enqueue and delta-sync cleanly.

---

## 2. Technology Stack

| Layer                 | Technology                                                                                                       | Rationale                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Mobile App**        | Expo SDK 58 (React Native 0.88+, New Architecture, Hermes V1), Expo Router, TypeScript strict                    | Single codebase, shared TS types with API, OTA updates via EAS Update, native module ergonomics.        |
| **Styling & Motion**  | Custom design tokens (`@wardrobe/ui`), Reanimated 4, Gesture Handler, React Native Skia, `expo-image`, FlashList | 60 fps on 1,000+ item closets; pixel-identical rendering & custom mannequin/flat-lay composition.       |
| **Local Persistence** | `expo-sqlite` + Drizzle ORM + TanStack Query                                                                     | Instant cold opens, offline filtering/search, durable upload & feedback queues.                         |
| **Backend API**       | Hono (Node 22 LTS) on Google Cloud Run                                                                           | Lightweight, fast cold starts, native SSE streaming, Zod OpenAPI generation.                            |
| **Database & Auth**   | Supabase (Postgres 17, `pgvector` HNSW index, RLS, Auth, Private Storage)                                        | Relational + vector search in one ACID database; zero-trust row isolation.                              |
| **AI Orchestration**  | Plain SDK structured outputs for 1-shot jobs; **LangGraph.js** for multi-step Stylist Chat only                  | Prevents framework overhead where not needed while enabling stateful tool-calling and tracing for chat. |
| **Tooling & QA**      | pnpm 12, Turborepo, Biome, Vitest, Maestro E2E, Sentry, PostHog, Langfuse/LangSmith                              | Fast cached builds, deterministic mock-AI mode (`AI_MODE=mock`), eval-gated prompt changes.             |

---

## 3. Multi-Source Photo Ingestion Pipeline

Because user photos vary wildly (flat-lays, hangers, folded piles, mirror selfies, store screenshots), ingestion uses a **classify-and-route** pipeline:

```mermaid
flowchart LR
  In["Camera / Gallery / Screenshot"] --> QG["1. On-Device Gate\nBlur · Exposure · Framing"]
  QG --> Seg["2. On-Device Segmentation\niOS Vision / Android ML Kit"]
  Seg --> Prep["3. Prep\nResize <=1024px · WebP/JPEG\nSHA-256 Hash · Dominant Hex"]
  Prep --> Opt["4. Local Optimistic Insert\n(status=pending, shimmer card)"]
  Opt --> Up["5. Persistent Upload Queue\nSigned URL → Private Bucket"]
  Up --> API["6. POST /v1/items\n(Idempotent on user_id + hash)"]
  API --> Cls["7. Worker: Photo-Type & Tagging\n(flat_lay|hanger|folded|worn|screenshot)"]
  Cls -->|"worn photo"| Crop["Extract target garment mask\n(discard face/body)"]
  Cls -->|"standard"| Tag["Structured Zod Tagging\n+ 768-d Embedding"]
  Crop --> Tag
  Tag --> DB[("Postgres + pgvector")]
  DB --> Sync["Delta Sync → Closet Card Ready"]
```

### Handling Varied Photo Types

| Photo Type            | Detection                                      | Processing Strategy                                                                                                                                       |
| --------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flat_lay` / `hanger` | VLM field `photoType` + on-device mask ratio   | Standard foreground cut-out; remove hanger hook via alpha cleanup if needed.                                                                              |
| `folded`              | VLM detects folded geometry                    | Store & tag normally; set `previewQuality = "folded"` and optionally offer a one-tap tip to retake unfolded for nicer mannequin previews.                 |
| `worn_selfie`         | Person/face detected on-device (Vision/ML Kit) | Prompt user to tap the garment region (or auto-segment clothing class), extract garment-only crop, strip face/background before saving to `items` bucket. |
| `store_screenshot`    | Aspect ratio + UI chrome detection             | Auto-trim status bar/text chrome, isolate product image, optionally extract brand/name hint.                                                              |
| `multi_item`          | Multiple disjoint garment masks                | v1: crop selector ("pick one piece"); v2: batch-split into multiple items.                                                                                |

---

## 4. Dynamic Outfit Archetype & Slot Engine

Outfits are **not** hardcoded to 3 slots. They are typed graphs governed by `OutfitArchetype` in `packages/schemas`:

### Slot Taxonomy

`base_top` · `top` · `bottom` · `dress` · `outerwear` · `layer` · `shoes` · `bag` · `belt` · `jewellery` · `scarf_drape` · `headwear` · `eyewear` · `accessory`

### Archetype Definitions

| Archetype ID  | Required Slots                                    | Default Optional Slots                                                        | Trigger Heuristics                                                  |
| ------------- | ------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `separates`   | `top`, `bottom`, `shoes`                          | `outerwear`, `bag`, `accessory`                                               | Default everyday mode                                               |
| `one_piece`   | `dress`, `shoes`                                  | `outerwear`, `belt`, `bag`, `jewellery`                                       | Locking a `dress` or selecting dressy/summer occasion               |
| `layered`     | `base_top`, `top`, `bottom`, `outerwear`, `shoes` | `scarf_drape`, `headwear`, `bag`                                              | Temp < 14 °C or user selects Layered                                |
| `coord_suit`  | `top`, `bottom`, `outerwear`, `shoes`             | `belt`, `bag`, `accessory`                                                    | Occasion = `work` / `formal` + matching blazer/suit items           |
| `traditional` | `dress` or (`top` + `bottom`), `shoes`            | `scarf_drape` (dupatta/stole), `jewellery`, `bag` (clutch/potli), `outerwear` | Locking a traditional/festive garment or selecting Festive occasion |
| `active`      | `top`, `bottom`, `shoes`                          | `outerwear`, `bag`, `headwear`                                                | Occasion = `sport`                                                  |

### Adaptive Runtime Flow

1. **Archetype Selection:** Auto-inferred from (a) any locked item's category/subcategory, (b) weather & occasion context, and (c) user's available closet inventory — with a visible 1-tap switcher pill at the top of the generator (`Auto` · `Separates` · `Dress` · `Layered` · `Formal/Ethnic`).
2. **Candidate Generation:** SQL pre-filters eligible items per slot (warmth window, formality window, not archived, not worn within recency cooldown). Combinatorial sampling builds up to 500 valid candidate outfits respecting all locked slots.
3. **3-Layer Scoring (`< 50 ms` per 500 candidates):**
   - `rulesScore` (pure TS in `@wardrobe/schemas`): colour harmony, neutral balancing, pattern clash cap, formality spread, warmth delta, **proportion/silhouette balance** (using optional `fit`, `rise`, `length` metadata), and **Tier 2/3 profile modifiers** (skin undertone colour affinity + body-proportion rules).
   - `priorScore` (Postgres lookup on `pair_scores` by attribute signature; cache misses queued asynchronously).
   - `personalScore` (per-user logistic regression / cosine similarity to `taste_vec` — zero LLM calls).
4. **Top-K with Exploration:** Returns a buffer of 5 outfits (~80% exploitation, ~20% ε-greedy / Thompson exploration). The mobile client serves shuffles from this local buffer in `< 100 ms` and prefetches in the background.

---

## 5. Progressive User Profile, Colour & Fit Intelligence

All profile features are **strictly opt-in** and stored in a dedicated `user_profiles` table separated from `items`:

| Tier                                     | Stored Attributes                                                                                                                                                                       | Raw Photo Handling                                                                                                                                                   | Effect on Styling Engine                                                                                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tier 0: Closet Only**                  | `profileTier = 'closet_only'`, optional `studioModelPreset` (`modelId`, `frame`, `heightBand`, `skinTonePreset`)                                                                        | None ever uploaded                                                                                                                                                   | Uses instant Flat-Lay + on-demand **photorealistic Studio Model Try-On**; rules + prior + personal taste scoring.                                                         |
| **Tier 1: + Item Metadata**              | Per-item optional fields: `sizeLabel`, `brand`, `fit`, `rise`, `length`, `stretch`, `priceCents`, `notes`                                                                               | None                                                                                                                                                                 | Enables fit-contrast rules (e.g., relaxed/oversized top pairs best with tailored/slim bottom; cropped top with high-rise bottom) + cost-per-wear analytics.               |
| **Tier 2: + Face Analysis (Opt-In)**     | `skinUndertone` (`warm\|cool\|neutral\|olive`), `contrastLevel` (`low\|medium\|high`), `seasonPalette` (12-season system), `recommendedColors[]`, `avoidColors[]`, `faceShape`          | **Ephemeral by default:** selfie is analysed once by VLM, derived attributes saved, and raw selfie **immediately deleted** unless user explicitly opts to retain it. | Adds a `colourFlattery` bonus (+0.10 to +0.15) for tops/dresses/scarves near the face that match the user's palette; surfaces neckline & earring/eyewear tips in Details. |
| **Tier 3: + Full-Body Profile (Opt-In)** | `bodyProportions` (shoulder/waist/hip balance, torso/leg ratio — stored as abstract ratios, never judgmental labels), `fitPreferences[]`, optional encrypted reference photo for v2 VTO | Encrypted private `body_profiles` bucket, separate explicit consent, 1-tap purge.                                                                                    | Adds proportion-balancing rules (e.g., waist definition, hem length balance) in v1.5 and powers on-demand Virtual Try-On in v2.                                           |

---

## 6. Photorealistic Try-On Studio & Garment Normalisation

2D cutout collages pasted onto a mannequin silhouette do not convey real drape, tucking, hem length, or layering. Instead, Closet Edit separates **instant browsing** from **photorealistic rendering**:

1. **Consistent Garment Normalisation (Scan Time):**
   - Messy user photos (folded, worn on legs/body, cluttered background) are segmented to isolate the single garment and stored as clean studio cut-outs (`image_cutout_path`) — never showing cropped hands, ankles, or mismatched frames in closet cards.
2. **Instant Flat-Lay & Details (0 tokens, `<100ms`):**
   - Used during rapid shuffling and slot swiping so the generator stays instant and offline-capable.
3. **On-Demand Photorealistic Virtual Try-On (`POST /v1/try-on`):**
   - Triggered only when the user taps **"Try On Look"** (never auto-fired on every shuffle).
   - **Inputs:** `baseModel` (a **Realistic Studio Model Preset** for shy/Tier-0 users, OR the **user's own opt-in full-body photo** for Tier 3) + the isolated `garments[]` images and layering instructions.
   - **Permanent Render Cache (`tryon_renders` table):** Keyed by `sha256(baseModelId + sorted(itemIds))`. Cache hits return in `<100ms` with **zero AI tokens spent**.
   - **Cost Guardrails:** Per-user daily render cap enforced in `AiGateway`, async loading state (~5–10s), and 30-day TTL on unsaved renders.

---

## 7. Data Model & Offline Sync

### Core Tables (Postgres 17 + `pgvector`, RLS enforced on every table)

- `user_profiles` — `profile_tier`, `studio_model_preset`, `colour_profile jsonb`, `fit_profile jsonb`, `personalisation_enabled`, `consents jsonb`.
- `tryon_renders` — `cache_key` (`model_id::sorted_item_ids`), `user_id`, `image_path`, `model`, `saved`, `created_at` (permanent cache for saved looks, 30-day TTL for unsaved).
- `items` — tag columns, `photo_type`, `image_hash` (unique per user), `image_original_path`, `image_cutout_path`, `metadata jsonb` (size, brand, rise, length, price, notes), `embedding vector(768)`, `wear_count`, `last_worn`, `user_edited`, `updated_at`, `deleted_at`.
- `outfits` & `outfit_items` — `archetype`, `context jsonb`, `score`, `saved`, per-item `slot` & `locked`.
- `wear_log`, `planner`, `feedback_events`, `user_taste`, `style_profile`, `pair_scores` (global, PII-free), `ai_jobs`.

### Delta Sync Protocol

- Every mutable entity carries `updated_at` and soft-delete `deleted_at`.
- `GET /v1/sync?since=<iso>` returns incremental deltas; `POST /v1/sync` pushes local outbox mutations idempotently by client-generated UUID.
- **Conflict resolution:** Last-Write-Wins per field group, with one invariant: **`user_edited = true` tags NEVER get overwritten by background AI re-tagging**.

---

## 8. Security, Privacy & Regulatory Compliance

- **Data Isolation:** Postgres RLS (`user_id = auth.uid()`) on all user tables + automated SQL RLS penetration tests (`supabase/tests/rls.sql`).
- **Storage Isolation:** Private buckets only; object keys prefixed `<user_id>/...`; short-lived signed URLs (15-min TTL); EXIF/GPS metadata stripped on-device before upload.
- **Biometric / Sensitive Photo Protections (Tier 2 & 3):**
  - Separate opt-in consent modal per tier with plain-English explanation.
  - Default "Analyse & Purge" for face selfies (zero retention of raw face image).
  - Vendor API terms verified (zero model training on customer data — P0-07).
  - Never log image payloads, signed URLs, or biometric attributes.
- **Store & Legal Compliance:** In-app instant account & data deletion (`DELETE /v1/me` cascading DB + Storage + vectors), JSON+ZIP data export (`GET /v1/me/export`), Australian Privacy Act (APPs) & GDPR alignment, App Store Privacy Nutrition Labels & Play Data Safety declarations.

---

## 9. Token-Efficiency & Cost Controls

| Mechanism                                                               | Impact                                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------------- |
| On-device blur/exposure check & background cut-out                      | 0 tokens for rejected photos & segmentation             |
| SHA-256 hash deduplication                                              | Same garment photo is never tagged twice                |
| Image downscale (`≤ 1024px`) + low media-res for tagging                | ~1.45k tokens per item (one-time)                       |
| Text-only compact rows (`id\|cat\|col\|mat\|F2\|W3`) for ranking & chat | ~95% token reduction vs. sending images                 |
| Global `pair_scores` signature cache                                    | Amortises AI prior across all users; marginal cost → $0 |
| Static system prompts + provider prompt caching                         | Up to ~75% input-token discount on repeated calls       |
| Rolling `≤ 300`-token `style_profile` instead of chat history           | Bounded context per chat turn                           |
| Gateway daily per-user token budgets + kill switch                      | Prevents runaway bills or abuse                         |

---

## 10. Quality Assurance, Observability & CI/CD

- **Unit & Integration:** Vitest across `schemas`, `ui` (WCAG contrast tests), `api` (gateway cache/budget/route tests), `ai-evals`, and `rules.ts`.
- **AI Evals (CI Gate):** Any prompt/schema/model PR runs `pnpm eval` against labelled garment, compatibility, and simulated-user personalisation benchmarks (`docs/AI-DESIGN.md §7`).
- **Visual Parity & E2E:** Snapshot checks on iOS & Android simulators; Maestro E2E suite covering `scan → closet → archetype switch → lock & shuffle → save → plan`.
- **Observability:** Sentry (crash/perf), PostHog (funnels), LangSmith/Langfuse (LLM traces), `ai_jobs` cost-per-feature dashboard.
- **Delivery:** GitHub Actions (typecheck, lint, test, eval) + Expo EAS Build/Submit/Update for iOS & Android.
