# Decisions (ADR log)

| ID   | Decision                                                     | Status              | Notes                                                                                                      |
| ---- | ------------------------------------------------------------ | ------------------- | ---------------------------------------------------------------------------------------------------------- |
| D-01 | Cross-platform framework: **Expo (React Native)**            | **Pending user OK** | Alternative: Flutter. Choose Expo because backend and AI are TypeScript, OTA updates and shared Zod types. |
| D-02 | Backend: **Supabase + Hono on Cloud Run**                    | Proposed            | One DB for relational and vector data. Revisit if costs or limits bite.                                    |
| D-03 | AI provider: **Gemini** via our gateway                      | Proposed            | The gateway keeps providers swappable. Verify terms in P0-07.                                              |
| D-04 | LangChain scope: **LangGraph.js for chat only, server only** | Accepted            | Tagging and ranking use plain SDK calls with structured output.                                            |
| D-05 | Monetisation and plan limits                                 | **Open**            | Needs the user's input. It affects budgets in AI-DESIGN §6.                                                |
| D-06 | v1 preview = **flat-lay**. Avatar/try-on = v2                | Proposed            | Controls cost and body-image sensitivity.                                                                  |
| D-07 | Cut-out on-device first, server fallback                     | Accepted            | Zero tokens, faster UX.                                                                                    |
| D-08 | Local-first with SQLite + delta sync                         | Accepted            | Instant closet, offline use.                                                                               |
| D-09 | Personal learning: logistic regression first, GBM later      | Accepted            | Simple, debuggable, cheap.                                                                                 |
| D-10 | Working name "wardrobe"                                      | Open                | Pick a brand name before store assets (Phase 4).                                                           |
| D-11 | Launch region and languages                                  | **Open**            | Affects privacy compliance, weather units, sizing terms.                                                   |
| D-12 | Team: solo + AI agents (assumed)                             | **Open**            | Affects how much we parallelise.                                                                           |
