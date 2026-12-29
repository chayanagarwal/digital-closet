# Backlog

## Status (updated 2026-12-29)

| Task                       | Status                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P0-01 monorepo             | Done. Typecheck, 17 tests and lint are green.                                                                                                                      |
| P0-02 schemas              | Done.                                                                                                                                                              |
| P0-03 ui                   | Tokens, Button, Pill, Card and Shimmer are done. Snapshot tests on iOS and Android are still to do.                                                                |
| P0-04 Supabase             | Migration, RLS test script and config are written. **Not yet run** (needs the Supabase CLI and Docker).                                                            |
| P0-05 app shell            | Tabs, fonts, SQLite + Drizzle and a demo generator are working on the Android emulator. Auth is a guest stub. iOS is blocked by the Xcode licence (docs/SETUP.md). |
| P0-06 AI gateway           | Done in mock mode: cache, budget, logging. A real provider waits for P0-07.                                                                                        |
| P0-07 price/terms check    | Not started.                                                                                                                                                       |
| P0-08 eval set             | Harness is done. The 150 labelled photos are still needed from the user.                                                                                           |
| P0-09 EAS, Sentry, PostHog | Not started. Needs the user's Expo and Apple accounts.                                                                                                             |

Task IDs are `P<phase>-<n>`. `deps` = must finish first. `‖` marks tasks that can run in parallel (separate agents or people). Each task ends with the Definition of Done in AGENTS.md.

## Phase 0: Foundations (≈1 wk)

| ID      | Task                                                                                                       | Deps                | Done when                                           |
| ------- | ---------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------- |
| P0-01   | Init monorepo (pnpm, Turborepo, Biome, tsconfig base, CI skeleton)                                         | –                   | `pnpm typecheck && pnpm lint` green in CI           |
| P0-02 ‖ | `packages/schemas`: enums (category, colour palette, pattern...), Item/Outfit/Event Zod types              | P0-01               | Types imported by app and API                       |
| P0-03 ‖ | `packages/ui`: tokens, fonts, Button/Chip/Pill/Card/Sheet/Shimmer + stories                                | P0-01               | Snapshots pass on iOS + Android                     |
| P0-04 ‖ | Supabase project, migrations from ARCHITECTURE.md, RLS policies + RLS tests                                | P0-01               | A user cannot read another user's rows (test)       |
| P0-05   | Expo app shell: tabs, navigation, auth (Apple/Google), SQLite + Drizzle                                    | P0-02, P0-03, P0-04 | Sign in, empty closet screen on both platforms      |
| P0-06 ‖ | AI gateway: model routing, hash cache, budget check, `ai_jobs` logging, **mock mode**                      | P0-02               | Mock and real modes return the same typed shape     |
| P0-07   | Verify current Gemini model IDs, prices, limits, caching, batch API, data-use terms. Write `docs/COSTS.md` | –                   | Cost per 200-item closet is calculated              |
| P0-08 ‖ | Eval set v0: collect/label 150 garment photos, scoring script                                              | P0-02               | `pnpm eval tagging` outputs a baseline              |
| P0-09   | EAS profiles, TestFlight + Play internal tracks, Sentry, PostHog                                           | P0-05               | A build installs on a real iPhone and Android phone |

## Phase 1: Scan → Closet (≈2–3 wks)

| ID      | Task                                                                                   | Deps         | Done when                                   |
| ------- | -------------------------------------------------------------------------------------- | ------------ | ------------------------------------------- |
| P1-01 ‖ | Native module: subject cut-out (Vision / ML Kit), shared TS interface, fallback signal | P0-05        | 90% pass on the 50-image cut-out set        |
| P1-02 ‖ | Camera screen + quality gate (blur, light, coverage) + live hints                      | P0-05        | Gate decisions match the labelled set       |
| P1-03   | Image prep (resize, hash, dominant colours) + persistent upload queue                  | P0-05        | Kill-and-resume test passes                 |
| P1-04 ‖ | API: `/items/upload-url`, `POST /items` (idempotent), job queue + worker               | P0-04, P0-06 | Duplicate upload creates one item           |
| P1-05   | Tagging job (prompt, schema, confidence, `needs_review`) + embeddings                  | P1-04, P0-08 | Eval passes the bars in AI-DESIGN §7        |
| P1-06   | Closet grid, filters, search (text + vector), item detail, edit                        | P0-05, P1-05 | Meets closet spec acceptance                |
| P1-07   | Review tray + bulk edits                                                               | P1-06        | Low-confidence items can be cleared quickly |
| P1-08   | Delta sync (pull/push, conflict rules, soft delete)                                    | P1-04, P1-06 | Two devices converge in a test              |
| P1-09   | Batch mode + scan session summary                                                      | P1-02, P1-03 | 20 items scan without blocking the camera   |

## Phase 2: Generator + Looks (≈2 wks)

| ID      | Task                                                             | Deps         | Done when                              |
| ------- | ---------------------------------------------------------------- | ------------ | -------------------------------------- |
| P2-01 ‖ | `rules.ts` (shared pure functions) + unit tests                  | P0-02        | Rules spec cases covered               |
| P2-02 ‖ | Slot UI: `SlotCard`, carousel, lock, layer toggle, palette dots  | P0-03        | Matches generator spec; 60 fps         |
| P2-03   | Candidate builder + local generator buffer (rules-only)          | P2-01, P1-06 | Shuffle works offline, locks respected |
| P2-04   | Save looks, Saved tab, flat-lay (Skia) preview                   | P2-02        | Looks persist and sync                 |
| P2-05   | Weather (WeatherKit/Open-Meteo), occasion chips, auto layer rule | P2-03        | Layer toggles on cold/rain             |
| P2-06   | Wear log + weekly planner                                        | P2-04        | Wearing updates counts                 |
| P2-07   | Event logging pipeline (`/events`, batching, offline queue)      | P2-02, P0-04 | Events arrive complete with context    |

## Phase 3: AI Stylist + Compatibility (≈3–4 wks)

| ID      | Task                                                             | Deps         | Done when                                    |
| ------- | ---------------------------------------------------------------- | ------------ | -------------------------------------------- |
| P3-01   | AI prior: signatures, batch pair scoring, `pair_scores` cache    | P0-06, P2-01 | Compatibility eval ≥ 0.6 correlation         |
| P3-02   | `POST /generate` with `rules × prior`, top-k sampling            | P3-01, P2-03 | Server and local results agree on rules-only |
| P3-03   | "Goes with" ranking on slot arrows                               | P3-02, P2-02 | Arrows reorder when other slots change       |
| P3-04 ‖ | Match score + "why it works" chip                                | P3-01        | Chip text shown, ≤12 words                   |
| P3-05   | Style quiz onboarding (cold start)                               | P0-05        | Seeds `user_taste`                           |
| P3-06   | Stylist chat (LangGraph.js, SSE streaming, outfit cards in chat) | P3-02        | Passes chat safety + budget tests            |
| P3-07   | Daily suggestion notification                                    | P3-02, P2-05 | Opt-in push with a local-time schedule       |
| P3-08   | Cost dashboard + per-user budgets + plan limits                  | P0-06        | Budget exceeded → friendly limit message     |

## Phase 3b: Personal learning (≈2 wks, needs beta data or simulated users)

| ID     | Task                                                    | Deps   | Done when                                   |
| ------ | ------------------------------------------------------- | ------ | ------------------------------------------- |
| P3b-01 | Feature extraction + training job (logistic regression) | P2-07  | Offline eval passes the personalisation bar |
| P3b-02 | Blend weights, exploration, recency discount            | P3b-01 | Shuffle shows ≈ 20% exploratory looks       |
| P3b-03 | `taste_vec` + style profile summariser                  | P3b-01 | Profile ≤300 tokens, editable               |
| P3b-04 | Insights screen + personalisation controls              | P3b-03 | Reset returns to the default blend          |

## Phase 4: Polish + Beta (≈2 wks)

Onboarding flow and permissions copy · accessibility pass (VoiceOver/TalkBack) · performance pass (cold start < 2 s, 1,000-item closet) · empty/error states · Maestro e2e (scan → closet → generate → save → plan) · store assets, privacy labels, account deletion, AI disclosure · TestFlight + Play internal testing with ~20 users · crash and cost monitoring · decide Style Inspo scope.

## Phase 5 (v2 candidates, ranked by expected value)

1. Virtual try-on / avatar preview · 2. Gap analysis and shopping hints · 3. Trip packing lists · 4. Resale/donate flow · 5. Social sharing · 6. Smart-mirror tablet mode.

## Critical path

P0-01 → P0-05 → P1-01/P1-03 → P1-05 → P1-06 → P2-03 → P3-02. Run the `‖` tasks in parallel to shorten it. P0-07 (price verification) and P0-08 (eval set) should start on day 1 because they gate everything AI-related.
