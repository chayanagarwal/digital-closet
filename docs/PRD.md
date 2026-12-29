# Product Requirements Document (PRD) — Closet Edit

| Field                    | Value                                                     |
| ------------------------ | --------------------------------------------------------- |
| **Document Status**      | v1.0 — Active Planning & Phase 0 Build                    |
| **Product Working Name** | Closet Edit (`wardrobe`)                                  |
| **Target Platforms**     | iOS & Android (pixel-identical cross-platform experience) |
| **Last Updated**         | 2026-12-29                                                |

---

## 1. Executive Summary & Vision

People wear roughly 20% of the clothes they own 80% of the time. Getting dressed every morning creates decision fatigue, while existing wardrobe apps fail because they demand tedious manual tagging, expect studio-perfect clothing photos, treat every outfit as a rigid "top + bottom + shoes" formula, or push uncomfortable body-photo requirements up front.

**Closet Edit** turns a user's real wardrobe into a smart, personal digital closet that adapts to _how_ each person wants to use it:

- **Scan anything, however you have it:** flat-lay on a bed, hanging in a closet, folded, a mirror selfie, or an online store screenshot — the app isolates the garment and tags it automatically.
- **Privacy on your terms (4 progressive tiers):** shy users never need to upload a personal photo — instead of a 2D cutout collage, they pick a **realistic AI studio model preset** (matching their preferred build, height, skin tone, and style) and see a **real person genuinely wearing the outfit** via on-demand Virtual Try-On. Users who want deeper guidance can optionally add clothing size/fit metadata, a **face photo** (for skin undertone & colour harmony), or a **full-body photo** (for silhouette/fit intelligence and trying outfits on themselves).
- **Beyond 3-piece outfits:** outfits are dynamic graphs supporting separates, dresses/jumpsuits, cold-weather layering, co-ords/suits, activewear, and complex traditional/cultural/formal ensembles (e.g., saree + blouse + drape + jewellery; kurta + bottoms + dupatta + jacket).
- **Predicts what goes together & learns your taste:** combines fashion rules, cached AI styling priors, and a personal taste model trained silently from locks, saves, wears, and swaps — all engineered for ultra-low token cost.

---

## 2. Target Audience & User Personas

Users differ widely in privacy comfort, wardrobe complexity, and effort willingness. The product is explicitly designed around four overlapping personas:

| Persona                                         | Comfort & Input Style                                                                                  | Primary Need                                                                               | Key Product Fit                                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **1. "Camera-Only Minimalist" (Privacy-First)** | Takes quick photos of clothes only; shy about uploading own face/body; won't type forms.               | Zero-effort digitising and seeing how outfits really look without exposing own face/body.  | Batch photo scan, auto-tagging, **realistic Studio Model Try-On** (no personal photo) + Flat-Lay board, instant shuffle & lock. |
| **2. "Detail-Oriented Organiser"**              | Photos clothes _plus_ adds size, brand, fabric feel, fit notes, purchase price, and wear logs.         | Accurate fit pairing (e.g., oversized top + slim bottom), cost-per-wear, capsule planning. | Progressive optional metadata drawer, wear tracker, wardrobe analytics, gap hints.                                              |
| **3. "Style Explorer" (Face Opt-In)**           | Comfortable sharing a face selfie; wants to know which colours, necklines, and jewellery flatter them. | Personalised colour palette (undertone, contrast) and styling explanations.                | Opt-in face/colour analysis → colour-flattery boost in outfit scoring + "why it suits you" notes.                               |
| **4. "Full-Fit Visualiser" (Full-Body Opt-In)** | Shares a full-body photo; owns varied silhouettes, dresses, formal and cultural wear.                  | Judging silhouette balance, proportion/drape, and seeing the finished look on themselves.  | Opt-in proportion & fit scoring (v1.5/v2) + photorealistic virtual try-on (v2).                                                 |

---

## 3. Core Product Pillars

### Pillar A: Progressive Personalisation Spectrum (Never Forced)

```mermaid
flowchart LR
  L0["Tier 0: Closet Only\n(Garment photos only)\nPreview: Realistic Studio Model VTO\n+ Flat-Lay (Zero personal photo)"] --> L1["Tier 1: + Item Metadata\n(Optional size, fit, brand, notes)\nBetter fit & proportion rules"]
  L1 --> L2["Tier 2: + Face Photo (Opt-In)\n(Skin undertone, contrast, features)\nFlattering colour & neckline boost"]
  L2 --> L3["Tier 3: + Full-Body Photo (Opt-In)\n(Proportions, silhouette & drape)\nFit intelligence + Try-On on YOU"]
```

- **Strict rule:** Every core feature (scanning, closet, outfit generator, compatibility scoring, personal learning, stylist chat, and **realistic Studio Model Try-On**) works **100% at Tier 0**. Higher tiers strictly _enhance_ accuracy and previews and can be paused, edited, or deleted at any time.
- **Realistic Studio Model Try-On (Tier 0–2) vs. Your Own Photo (Tier 3):** Stacking 2D flat-lay cutouts on a mannequin diagram looks artificial and fails to show drape, layering, or fit. Instead, Closet Edit uses **on-demand AI Virtual Try-On (VTO)** to dress either a **realistic Studio Model Preset** (diverse heights, builds, skin tones, and styles — zero personal photo required) OR the **user's own opt-in photo**, caching each rendered look permanently by `(model_id, sorted_item_ids)` so re-viewing saved looks costs zero tokens.

### Pillar B: Complex & Adaptive Outfit Architecture

Real wardrobes are not limited to `Top + Bottom + Shoes`. The app models outfits via **Outfit Archetypes** with smart slot inference:

| Archetype                           | Core Slots                                                                                                    | Optional / Dynamic Slots                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Separates (Everyday)**            | Top + Bottom + Shoes                                                                                          | Base/Inner Top, Mid Layer (Cardigan/Vest), Outerwear (Jacket/Coat), Bag, Belt, Jewellery, Sunglasses, Hat, Scarf                    |
| **One-Piece (Dress / Jumpsuit)**    | Dress / Jumpsuit + Shoes                                                                                      | Inner Layer (turtleneck/tee under slip dress), Outerwear/Blazer, Belt, Bag, Jewellery, Tights/Hosiery                               |
| **Layered / Cold-Weather**          | Base Top + Mid Layer + Outer Coat + Bottom + Shoes                                                            | Scarf, Beanie/Hat, Gloves, Bag                                                                                                      |
| **Suited / Co-ord Set**             | Inner Top + Matching Blazer/Jacket + Bottom + Shoes                                                           | Tie/Pocket Square, Belt, Watch, Bag                                                                                                 |
| **Traditional / Cultural / Formal** | Primary Garment (e.g., Saree / Kurta / Lehenga / Gown) + Companion Piece (Blouse / Salwar / Choli) + Footwear | Drape (Dupatta / Stole / Shawl), Statement Jewellery (Earrings, Necklace, Bangles), Clutch/Potli, Outer Layer (Nehru Jacket / Cape) |
| **Active / Athleisure**             | Active Top + Active Bottom + Trainers                                                                         | Zip Layer / Hoodie, Cap, Gym Bag                                                                                                    |

**Smart Adaptation Behaviours:**

1. **Context-Driven Slot Selection:** Selecting an occasion ("Wedding / Festive", "Office", "Cold Rainy Commute", "Gym") or weather automatically picks the right archetype and toggles relevant slots (e.g., turns Jacket ON below 16 °C or in rain; suggests Dress or Traditional slots for formal/festive occasions if present in the user's closet).
2. **Lock-Driven Adaptation:** Locking a Dress automatically merges `TOP + BOTTOM` into a single `DRESS` slot. Locking a Saree reveals `BLOUSE` + `JEWELLERY` + `CLUTCH` slots.
3. **User Override Anytime:** Users can switch archetype with one tap or tap `+ Add piece` / `Remove piece` to add or hide any accessory or layer slot.

### Pillar C: Forgiving Multi-Source Photo Ingestion

Users will upload messy, varied photos. The scan pipeline classifies each input and handles it gracefully:

- **Flat-lay** (on bed, floor, rug) → perspective/crop cleanup + background cut-out.
- **On hanger / closet rack** → isolate garment, remove hanger & adjacent clothes.
- **Folded item** → accept with a soft note ("Unfolded photos give better previews; tags still work!").
- **Worn / mirror selfie** → garment segmentation detects which item(s) the user is wearing, lets user tap the piece(s) to extract into their closet, and discards the user's body/face unless explicitly saved to profile.
- **Store / web screenshot** → auto-crop UI chrome, extract clean product photo and optional brand/title hints.
- **Multi-item photo** (v1: polite prompt or manual crop box; v2: automatic multi-garment split).

### Pillar D: Compatibility Prediction & Implicit Style Learning

Three-layer scoring engine (`score = rules × AI prior × personal taste`):

1. **Fashion & Fit Rules (0 tokens, Day 1):** colour harmony (neutrals, analogous, complementary), pattern mixing, formality alignment, warmth/weather fit, silhouette balance (e.g., oversized top + structured bottom; midi dress + cropped jacket), plus Tier 2/3 modifiers (skin undertone colour flattery, body-proportion balance).
2. **Cached AI Taste Prior (tiny one-off cost, Day 1):** LLM scores _garment type signatures_ (not individual photos) in batches and caches globally, also generating short "why it works" explanations.
3. **Personal Taste Model (0 tokens at runtime, after ~30–50 events):** learns silently from saves, wears, locks, swipes, removals, and rare optional thumbs-up/down. Includes ~20% exploration ("Try something new") so suggestions stay fresh.

---

## 4. Functional Requirements (MoSCoW)

| ID      | Feature                                         | Priority | Release   | Summary & Spec                                                                                                                                                                                                                    |
| ------- | ----------------------------------------------- | -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **F1**  | Onboarding, Auth & Privacy Tier Setup           | Must     | v1        | Apple/Google sign-in + Guest trial; 60-sec visual style quiz; opt-in choice of Tier 0 (Mannequin) vs optional Face/Metadata.                                                                                                      |
| **F2**  | Smart Multi-Photo Scan & Auto-Tagging           | Must     | v1        | Single & Batch camera + gallery import; quality gate; on-device cut-out (server fallback); enum-constrained Gemini tagging; duplicate hash detection; `specs/scan.md`.                                                            |
| **F3**  | Digital Closet + Optional Metadata              | Must     | v1        | Instant offline SQLite grid; category/colour/season/formality/unworn filters; hybrid text+vector search; optional size/brand/fit/price/care drawer; bulk edits; `specs/closet.md`.                                                |
| **F4**  | Adaptive Slot Outfit Generator                  | Must     | v1        | Reel-inspired slot cards with swipe/arrows, per-slot locks, dynamic archetypes (Separates, Dress, Layered, Formal/Cultural), `+ Add slot` (Jacket/Bag/Accessories), instant shuffle, palette dots; `specs/generator.md`.          |
| **F5**  | Photorealistic Try-On Studio & Flat-Lay Preview | Must     | v1        | On-demand AI Virtual Try-On dressing a **realistic Studio Model Preset** (Tier 0, no personal photo) OR user's opt-in photo (Tier 3), permanently cached per `(model_id, item_ids)`, alongside an instant 0-token Flat-Lay board. |
| **F6**  | Compatibility Engine & "Goes With" Ranking      | Must     | v1        | Rules + cached AI prior; match score + "why it works" chip; slot arrows ordered by compatibility with locked pieces; `specs/learning.md`.                                                                                         |
| **F7**  | Saved Looks, Calendar Planner & Wear Log        | Must     | v1        | Heart to save; weekly outfit calendar; "I wore this" logging updating wear counts, last-worn recency, and cost-per-wear.                                                                                                          |
| **F8**  | AI Stylist Chat (Grounded in Closet)            | Should   | v1        | LangGraph.js backend assistant with weather, occasion, and closet tools; returns interactive outfit cards referencing real owned items.                                                                                           |
| **F9**  | Implicit Style Learning & Taste Insights        | Should   | v1.1 (3b) | Per-user taste vector & logistic scorer trained on saves/wears/locks/swipes; Style Insights screen; one-tap pause/reset.                                                                                                          |
| **F10** | Opt-In Face Colour Analysis (Tier 2)            | Should   | v1.2      | On-consent selfie analysis → seasonal palette (undertone, contrast) → flattering-colour boost + clear user control to edit/delete photo immediately after extracting palette.                                                     |
| **F11** | Opt-In Full-Body Fit & Virtual Try-On (Tier 3)  | Could    | v2        | Proportion/fit scoring + on-demand photorealistic virtual try-on using user photo + garment cut-outs.                                                                                                                             |
| **F12** | Privacy Center, Export & Store Compliance       | Must     | v1        | Private storage, RLS, clear consent per tier, delete original face/body photo while keeping extracted palette/profile, full data export & in-app account deletion.                                                                |

---

## 5. Non-Functional Requirements (NFRs)

| Category                    | Requirement                                                                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Cross-Platform Parity**   | Identical layout, custom design-system components, typography, shadows, and animations on iOS and Android (no mismatched native look).                                                                                                           |
| **Performance**             | Cold start < 2.0 s; closet scroll 60 fps at 1,000+ items; shuffle latency < 100 ms perceived (local pre-scored buffer); scan capture-to-card < 1.5 s; AI tags returned < 5 s typical.                                                            |
| **Offline-First**           | Closet browsing, editing, saved looks, wear logging, and rules-only outfit generation work fully offline and delta-sync cleanly when reconnected.                                                                                                |
| **Token & Cost Efficiency** | Images tagged once per unique SHA-256 hash; all styling/ranking/chat runs on compact text rows & vectors (zero images re-sent); per-user daily budgets enforced server-side.                                                                     |
| **Privacy & Trust**         | Zero-trust per-user RLS; private encrypted storage with short-lived signed URLs; opt-in biometric/face/body consent with option to purge raw selfie immediately after deriving colour/fit profile; compliant with Australian Privacy Act & GDPR. |
| **Accessibility**           | WCAG AA contrast (≥ 4.5:1 verified by automated tests), VoiceOver & TalkBack labels on all interactive controls, Dynamic Type, Reduce Motion support.                                                                                            |
| **Reliability**             | Crash-free sessions ≥ 99.5%; persistent upload queue surviving app kills and poor connectivity without duplicate items.                                                                                                                          |

---

## 6. Success Metrics & KPIs

| Stage                  | Metric                                     | v1 Target                                 |
| ---------------------- | ------------------------------------------ | ----------------------------------------- |
| **Activation**         | Users scanning ≥ 10 items in first session | ≥ 60%                                     |
| **Time to Value**      | Install to first generated outfit          | < 5 minutes                               |
| **Engagement**         | Looks saved per active user per week       | ≥ 3                                       |
| **Real-World Utility** | Suggested outfits marked "Worn"            | ≥ 15%                                     |
| **Retention**          | Day-7 / Day-30 retention                   | ≥ 30% / ≥ 15%                             |
| **AI Quality**         | Tagging accuracy (category / colour)       | ≥ 95% / ≥ 90%                             |
| **Unit Economics**     | AI cost per active user per month          | Within plan budget (tracked in `ai_jobs`) |

---

## 7. Release Roadmap

| Phase                     | Scope                                                                                                                                                                                 | Target Outcome                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **Phase 0 (In Progress)** | Monorepo, shared schemas, UI design system, mock AI gateway, Supabase schema, Expo app shell with sample photo closet                                                                 | Running app on Android & iOS emulators; CI green.           |
| **Phase 1**               | Multi-source camera/gallery scan, on-device cut-out, upload queue, Gemini tagging + embeddings, closet grid + optional metadata drawer, delta sync                                    | Real user clothes scanned into digital closet in seconds.   |
| **Phase 2**               | Adaptive outfit archetypes (Separates, Dresses, Layered, Cultural), rules engine, local shuffle buffer, Mannequin & Flat-lay preview, Saved looks, Calendar & Wear log, Event logging | Complete offline-capable outfit studio.                     |
| **Phase 3**               | AI taste prior, "goes with" ranking, "why it works" chips, Style Quiz, LangGraph Stylist Chat, Cost & Budget dashboard                                                                | Intelligent stylist grounded in user's closet.              |
| **Phase 3b**              | Personal taste model (implicit learning), exploration bandit, Style Insights, Opt-In Tier 2 Face Colour Analysis                                                                      | App visibly adapts to each user's unique style & undertone. |
| **Phase 4**               | Accessibility & performance audit, Maestro E2E tests, Privacy Center, TestFlight & Play Internal Beta (~20–50 testers)                                                                | Store-ready v1.0 launch.                                    |
| **Phase 5 (v2)**          | Tier 3 Full-Body Fit & Virtual Try-On, Shopping Gap Analysis, Trip Packing Lists, Resale/Donate assistant, Tablet/Smart-Mirror view                                                   | Expansion & premium tier growth.                            |

---

## 8. Key Risks & Mitigations

| Risk                                                                                 | Severity | Mitigation                                                                                                           |
| ------------------------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------- |
| **Onboarding drop-off** (scanning 50+ items feels slow)                              | High     | Batch camera mode, gallery/screenshot import, instant value after just 3–5 items, sample starter templates.          |
| **Messy / worn / dark photos break cut-out**                                         | High     | Photo-type classifier, live capture hints, on-device cut-out with server fallback, "use original" escape hatch.      |
| **Complex garments misclassified** (e.g., cultural wear, jumpsuits, layered dresses) | Medium   | Extensible archetype & subcategory taxonomy, one-tap chip editing, corrections feed eval dataset.                    |
| **Privacy fears around face/body photos**                                            | High     | Tier 0 works 100% with generic mannequin; explicit consent per tier; "analyse & immediately delete raw selfie" mode. |
| **AI unit cost runaway**                                                             | Medium   | Hash dedupe, tag-once text-only styling, global pair-score cache, prompt caching, strict server-side budgets.        |
