# AI Model Pricing & Unit-Cost Estimate (Task P0-07)

_Verified: 2026-12-29 against Gemini API pricing. Model IDs are env-overridable in `services/api/src/ai/models.ts`._

## 1. Selected Model Roles & Rates

| Role             | Default Model ID (env-overridable)                     | Pricing (USD)                                             | Notes                                                                       |
| ---------------- | ------------------------------------------------------ | --------------------------------------------------------- | --------------------------------------------------------------------------- |
| `tagger`         | `gemini-3.5-flash-lite` (fallback: `gemini-2.5-flash`) | ~$0.25–0.30 / 1M in · ~$1.50 / 1M out                     | Structured JSON Schema output; 50% off via Batch API                        |
| `embedder`       | `text-embedding-004` / `gemini-embedding-001`          | ~$0.02–0.15 / 1M in                                       | 768-d fixed vector stored in `pgvector`                                     |
| `ranker`         | `gemini-3.5-flash-lite`                                | ~$0.25 / 1M in · ~$1.50 / 1M out                          | Compact text rows only (`<= 600` tokens in, `<= 150` out)                   |
| `stylist`        | `gemini-3.8-flash`                                     | ~$0.75 / 1M in · ~$3.75 / 1M out (standard $1.50 / $7.50) | LangGraph.js chat with `<= 300`-token profile + compact tool rows           |
| `profiler`       | `gemini-3.5-flash-lite`                                | ~$0.25 / 1M in · ~$1.50 / 1M out                          | Runs at most once per 50 feedback events                                    |
| `renderer` (VTO) | `gemini-nano-banana-3` (alt: `gemini-3.1-flash-image`) | **~$0.0336 / 1K render** ($60 / 1M image output tokens)   | Triggered on-demand only; permanently cached by `(modelId, sorted itemIds)` |

## 2. Per-User Cost Model (200-Item Closet + Active Monthly Usage)

| Activity                                                     | Volume                                | Tokens / Renders                                        | Est. Cost (USD)                    |
| ------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------- | ---------------------------------- |
| **One-time onboarding scan** (200 items, resized ≤1024px)    | 200 items (tagged once, hash-cached)  | ~260k in + 30k out                                      | **~$0.12** (~$0.06 with Batch API) |
| **Daily outfit shuffles** (30 days × 15 shuffles)            | 450 shuffles                          | **0 tokens** (rules + cached prior + local vector math) | **$0.00**                          |
| **"Why it works" / Top-3 ranker**                            | 30 calls/month                        | ~18k in + 4.5k out                                      | **~$0.01**                         |
| **Stylist chat** (15 conversations × 4 turns)                | 60 turns/month                        | ~90k in + 24k out                                       | **~$0.16**                         |
| **On-demand Photorealistic Try-On** (10 new renders/month)   | 10 cache-miss renders (re-views = $0) | 10 × 1K images                                          | **~$0.34**                         |
| **Total Monthly Ongoing Cost (Active Premium User)**         | —                                     | —                                                       | **~$0.51 / month**                 |
| **Total Monthly Ongoing Cost (Free User, 3 VTO renders/mo)** | —                                     | —                                                       | **~$0.11 / month**                 |

## 3. Data-Use & Privacy Terms Checklist

- Use paid Gemini API tier / Vertex AI project where prompts and images are **not** used to train Google models.
- Strip EXIF/GPS metadata on-device before upload.
- Face colour selfies default to **analyse & immediate delete** (zero storage retention).
- Enforce daily per-user budgets in `services/api/src/ai/gateway.ts` before every cache-miss call.
