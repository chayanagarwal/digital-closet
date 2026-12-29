# Spec: Compatibility + Personal Learning (F6, F7)

## Scoring

`score(outfit, user) = w_r · rules + w_p · prior + w_u · personal`, each 0..1.

- Weights start at (0.5, 0.4, 0.1) and move linearly toward (0.3, 0.2, 0.5) as `n_events` goes from 0 to ~200.
- Hard constraints (never violated): locks, weather warmth fit, required slots, occasion formality range.

## Rules (`rules.ts`, shared pure functions, unit-tested)

Neutral+anything OK · max one bold pattern · colour-family clash penalties · formality spread ≤ 1 · warmth within ±1 of the target · shoes formality ≥ outfit formality − 1 · one "statement" piece at most.

## AI prior

See AI-DESIGN §4. Looked up from `pair_scores` by item signature. Missing pairs are queued for a batch fill, and the rules-only score is used meanwhile.

## Personal model

**Features per outfit:** mean and pairwise products of item embeddings (reduced to 32 dims by PCA fitted offline), colour-family histogram, formality/warmth stats, pattern flags, slot makeup, and similarity to `taste_vec`.
**Training data:**

| Label                                                                                                                                                                                                                                                                                          | Source                                                    | Weight    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------- |
| +1.0                                                                                                                                                                                                                                                                                           | `wear`                                                    | 1.0       |
| +1.0                                                                                                                                                                                                                                                                                           | `save`                                                    | 0.8       |
| +0.6                                                                                                                                                                                                                                                                                           | `lock` (item-level, applied to pairs containing it)       | 0.4       |
| −0.3                                                                                                                                                                                                                                                                                           | `swap_away` (context-dependent)                           | 0.2       |
| −0.5                                                                                                                                                                                                                                                                                           | `remove_piece`, `thumb_down`                              | 0.4 / 1.0 |
| −0.2                                                                                                                                                                                                                                                                                           | Never worn in 60 days                                     | 0.1       |
| −0.5                                                                                                                                                                                                                                                                                           | Synthetic negatives: random incompatible-by-rules outfits | 0.3       |
| **Models:** stage A (< 200 events): a per-user logistic regression on the features with strong regularisation toward a global default. Stage B (≥ 200 events, if the offline eval shows a gain): a small gradient-boosted model. Retrain nightly or every 25 new events, in a worker (no LLM). |
| **`taste_vec`:** exponentially-decayed weighted mean of liked item embeddings minus 0.5× the disliked mean (half-life ≈ 60 days, so style evolution is tracked).                                                                                                                               |
| **Exploration:** ε-greedy with ε = 0.2 initially, falling to 0.1, or Thompson sampling over feature weights. Exploratory looks are labelled "Try something new" and their outcomes are logged separately.                                                                                      |
| **Fairness to variety:** never show the identical outfit twice in a session. Penalise recently shown or worn items (recency discount).                                                                                                                                                         |

## Style profile text

After every 50 new events (max once a day), `profiler` turns the top learned weights and favourite pairings into ≤300 tokens. It is stored in `style_profile` and used by the chat. The user can view it in Insights and edit or reset it.

## Insights screen

Top colours · favourite combos (most-worn pairs) · formality range · "worn vs. owned" ratio · least-used items (donate or restyle) · "your style in 3 words".

## Controls and privacy

Settings → Personalisation: pause learning · reset my taste · export · delete. Learning is on by default with clear copy, and no cross-user data is used in v1.

## Acceptance

- Unit tests cover each rule with edge cases.
- With a simulated user (fixture), after 50 events the saved looks appear in the top-5 ≥ 70% of the time (the eval gate).
- Scoring a batch of 500 candidate outfits takes < 50 ms on the server.
- A reset returns scoring to the rules + prior blend within one request.
