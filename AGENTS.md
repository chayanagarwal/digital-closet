# AGENTS.md: read this first (working name: "wardrobe")

AI digital-wardrobe app (iOS + Android). Scan clothes → digital closet → slot-based outfit generator that learns the user's taste.

## Load only what you need (saves tokens)

| Task                                                                       | Read                                                  |
| -------------------------------------------------------------------------- | ----------------------------------------------------- |
| Any task                                                                   | this file, then `docs/BACKLOG.md` (find your task ID) |
| Documentation index                                                        | `docs/README.md`                                      |
| Product behaviour, personas, archetypes                                    | `docs/PRD.md` + the one spec in `docs/specs/`         |
| System, photo pipeline, progressive profiles, security                     | `docs/TRD.md` and `docs/ARCHITECTURE.md`              |
| Prompts, models, cost, evals                                               | `docs/AI-DESIGN.md`                                   |
| UI                                                                         | `docs/DESIGN-SYSTEM.md`                               |
| Stakeholder pitch / new user guide                                         | `docs/PRESENTATION.md` / `docs/USER-GUIDE.md`         |
| Why something was chosen                                                   | `docs/DECISIONS.md`                                   |
| Do not read the whole docs folder. One spec + one feature folder per task. |

## Stack (see DECISIONS.md for status; D-01..D-03 may be pending)

Expo (React Native, New Architecture) · TypeScript strict · pnpm + Turborepo · Supabase (Postgres, pgvector, Auth, Storage) · Hono API · LangGraph.js (server only) · Gemini (via one `ai/` gateway) · Zod schemas in `packages/schemas`.

## Layout

```
apps/mobile/src/features/{scan,closet,generator,saved,inspo,insights,settings}
services/api/src/{routes,agents,scoring,jobs,ai}
packages/{schemas,ui,ai-evals,config}
supabase/{migrations,seed}
```

## Rules

1. **Schemas first.** Any new data shape lives in `packages/schemas` (Zod). App, API and prompts import from there. Never duplicate types.
2. **No AI keys or LangChain on device.** The app calls our API only.
3. **All model calls go through `services/api/src/ai/gateway.ts`.** It handles model routing, caching by image hash, budget checks, token logging to `ai_jobs`. No direct SDK calls elsewhere.
4. **Styling runs on text tags and vectors, never images.** Images are only sent for tagging (once per item) and v2 try-on.
5. **Mock AI mode.** `AI_MODE=mock` returns fixtures from `packages/ai-evals/fixtures`. Use it for all UI work and unit tests.
6. **Prompt or model change = run evals** (`pnpm eval`) and paste the score diff in the PR.
7. **Features are small vertical slices**: UI + hook + API route + test, in one feature folder. Max ~300 lines per file.
8. **UI uses tokens from `packages/ui`** only. No hard-coded colours, spacing or fonts.
9. **Offline-first for reads.** The closet and saved looks come from local SQLite, and sync happens in the background.
10. **Privacy:** private buckets, signed URLs, RLS on every table. Never log image URLs or user photos.

## Commands

```
pnpm i                      # install
pnpm dev:mobile             # Expo dev client
pnpm dev:api                # API with AI_MODE=mock
pnpm test | pnpm lint | pnpm typecheck
pnpm eval                   # AI evals (tagging, compatibility)
pnpm db:migrate             # supabase migrations
```

## Definition of done (every task)

Typecheck + lint + tests pass · works on iOS and Android simulators · loading/empty/error states handled · accessibility labels · analytics event added if listed in the spec · docs/spec updated if behaviour changed.
