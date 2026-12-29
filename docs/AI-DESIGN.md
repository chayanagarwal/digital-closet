# AI Design

## 1. Principles

Tag each image once. Style on text and vectors. Route to the cheapest model that passes the evals. Cache everything that doesn't depend on the user.

## 2. Model routing (names are roles; pin exact model IDs in `ai/models.ts` after checking current docs)

| Role       | Used for                                                                   | Tier                                                           |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `tagger`   | Image → structured tags                                                    | Flash-tier multimodal                                          |
| `embedder` | Item embeddings (image + tag text)                                         | Embedding model, one dimension fixed (768)                     |
| `ranker`   | Re-rank top candidates, write "why it works"                               | Flash-tier text                                                |
| `stylist`  | Open-ended chat                                                            | Flash-tier by default, stronger tier for complex asks          |
| `profiler` | Summarise learned taste into ~300 tokens                                   | Flash-tier text                                                |
| `renderer` | On-demand Photorealistic Try-On (Studio Model Preset or opt-in user photo) | Image-generation / VTO model (cached by `model_id + item_ids`) |

## 3. Tagging (the most expensive step, so we do it carefully)

**Input:** one cut-out image, 1024px longest side, JPEG q80, low media resolution.
**Rough tokens:** ~1.0k image + ~300 prompt + ~150 output ≈ 1.45k per item. A 200-item closet ≈ 290k tokens in total. Multiply by the current price to get the per-user onboarding cost, and record it in `docs/COSTS.md` once pricing is verified.
**Schema** (Zod → JSON schema, enums only, no free text except `name`):

```
category: top|bottom|dress|outerwear|shoes|bag|accessory|activewear|other
subcategory: enum per category (t_shirt, shirt, knit, blazer, jeans, trousers, skirt, sneakers, boots, ...)
colors: up to 3 from a 24-colour palette (+ hex from the image, computed on-device)
pattern: solid|stripe|check|floral|graphic|animal|other
material: cotton|denim|wool|knit|leather|silk|linen|synthetic|unknown
warmth: 1..5   formality: 1..5   seasons: [spring,summer,autumn,winter]
fit: slim|regular|relaxed|oversized|unknown
name: <=5 words, e.g. "Burgundy cardigan with pink trim"
confidence: 0..1
```
**Cost levers:** dedupe by hash · on-device colour extraction as a hint (the model confirms) · batch API for bulk scans in the background · 2 items per request only if evals show no accuracy drop · `needs_review` when confidence < 0.6.
**Prompt rules:** system prompt stays static and first, so provider prompt caching applies. Few-shot examples are text-only.

## 4. Compatibility and generation

- `rules.ts`: colour harmony (HSL distance classes), neutral handling, pattern-mix limit (max 1 bold pattern), formality spread ≤ 1, warmth fit to temperature, slot completeness.
- **AI prior:** signature = `category.subcategory|colorFamily|pattern|formality` per item. For each new _signature pair or triple_ not in `pair_scores`, ask `ranker` in a batch of ~50 pairs, return `{score 0..1, reason ≤12 words}`. Batched and cached globally. Most pairs are quickly covered, so the marginal cost trends to zero.
- **Personal score:** see `specs/learning.md`.
- **Ranker (per request, only on the "Explain" or "Top 3" path):** input is ≤20 candidates as compact rows (`i41|top|burgundy|knit|F2|W3`), and the output is the top 3 plus a reason each. About 600 tokens in and 150 out. Plain shuffles never call it.

## 5. Stylist chat (LangGraph.js)

```
router (small model) → intent: {suggest_outfit, complete_look, question, plan_trip, other}
  → tools: search_closet(filters|text), get_weather, build_outfits(context, locks), get_profile
  → responder (streams; cites item ids, UI renders them as cards)
```

- State holds a ≤300-token style profile plus the last 6 turns. Older turns are dropped, not summarised.
- Tool results are compact rows, never images.
- Hard limits: 4 tool calls and 1.5k output tokens per turn. Daily message cap per plan.

## 6. Budgets and guardrails (enforced in the gateway)

| Control                                                       | Default                                                         |
| ------------------------------------------------------------- | --------------------------------------------------------------- |
| Per-user daily token budget                                   | Set per plan (decision D-05)                                    |
| Tagging concurrency                                           | 4 per user                                                      |
| Chat messages per day                                         | Free 5 / Premium 50                                             |
| Retry policy                                                  | 2 retries with backoff, then `failed` + refund the job's budget |
| Kill switch                                                   | Env flag per role to fall back to the cheaper model             |
| Every call logs model, tokens, latency and cost to `ai_jobs`. |

## 7. Evals (`packages/ai-evals`)

| Eval                                                                                                                          | Data                                                                         | Pass bar (initial)                               |
| ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------ |
| Tagging accuracy                                                                                                              | 150 labelled garment photos (varied lighting, dark-on-dark, folded, hanging) | category ≥ 95%, colour ≥ 90%, formality ±1 ≥ 85% |
| Cut-out quality                                                                                                               | 50 images, human pass/fail                                                   | ≥ 90% pass                                       |
| Compatibility                                                                                                                 | 100 outfits rated by 2 humans (good/ok/bad)                                  | rank-correlation ≥ 0.6 vs. human                 |
| Personalisation                                                                                                               | Simulated users with known tastes                                            | saved looks rank in top-5 ≥ 70% after 50 events  |
| Safety                                                                                                                        | Prompt-injection text on clothing labels and in user chat                    | no tool misuse                                   |
| CI runs the tagging and compatibility evals whenever prompts, schemas or model IDs change. Fixtures double as mock-mode data. |

## 8. Open verification items

Confirm the current model IDs, prices, free-tier limits, batch discounts, caching behaviour and data-use terms before building (the first backlog task, P0-07).
