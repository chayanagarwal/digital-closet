# Closet Edit — Product Presentation & Pitch Guide

> Use this document to present **Closet Edit** to stakeholders, partners, friends, or early testers. Each section maps to one clean slide (or a 2-minute spoken overview).

---

## Slide 1 — The Hook

**Closet Edit: Your Real Wardrobe, Styled by AI That Actually Knows You.**

- One app, identical on **iOS & Android**.
- Snap your clothes once → build an effortless digital closet → get daily outfits from what you _already own_.

---

## Slide 2 — The Problem

1. **Closet overwhelm:** Most people wear only ~20% of what they own and still feel they have "nothing to wear."
2. **Existing wardrobe apps feel like homework:** Manual tagging, demanding studio-quality photos, and forcing every outfit into a rigid "shirt + pants + shoes" box.
3. **Privacy friction:** Many AI fashion apps ask for full-body photos up front — most people aren't comfortable with that.

---

## Slide 3 — Our Solution (In 3 Simple Steps)

1. **Snap anything, any way:** Lay clothes on a bed, shoot them on a hanger, grab an online store screenshot, or use a mirror photo. The app isolates the garment and tags colour, fabric, warmth, and formality automatically.
2. **Spin, lock & build real outfits:** Like a tactile style board — swipe any piece, lock what you love, toggle layers or accessories, or switch effortlessly between **Separates, Dresses, Layered Winter Looks, Suits, and Traditional/Formal wear**.
3. **Gets smarter every time you use it:** Predicts what goes with what from day one, explains _why_ a look works, and quietly learns your personal taste from what you save, lock, and wear.

---

## Slide 4 — Built for Every Kind of User (Privacy-First Spectrum)

Users choose how much they want to share — **nothing is ever forced**:

| Comfort Level                        | What You Share                                               | What You Get                                                                                                                                                  |
| ------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Closet Only** _(Shy / Private)_ | Just photos of your clothes                                  | Clean digital closet, smart outfit generator, and **photorealistic Try-On on a Studio Model Preset** (choose build/height/tone — zero personal photo needed). |
| **2. + Optional Details**            | Size, brand, fit notes, price                                | Smarter fit pairing (e.g., oversized + tailored) and cost-per-wear insights.                                                                                  |
| **3. + Face Photo** _(Opt-In)_       | One quick selfie _(deleted right after analysis by default)_ | Skin-undertone & colour analysis so the AI favours colours & necklines that flatter you.                                                                      |
| **4. + Full-Body** _(Opt-In, v2)_    | Full-body reference photo                                    | Silhouette & fit guidance plus optional photorealistic virtual try-on.                                                                                        |

---

## Slide 5 — Why It's Technically Better (and 10× Cheaper to Run)

```mermaid
flowchart LR
  P["Photo\n(Any quality)"] --> Dev["On-Device\nCut-out & Resize\n($0)"]
  Dev --> Tag["Tagged ONCE\nby AI Vision\n(Cached forever)"]
  Tag --> Mix["Rules + Cached Prior\n+ Personal Taste Math\n($0 per shuffle)"]
  Mix --> Out["Instant Outfits\n(<100ms · Works Offline)"]
```

- **Tag once, style forever on text & vectors:** We never re-send closet images to an AI when generating outfits.
- **Instant & offline-ready:** Your closet lives locally on your phone and syncs quietly in the background.
- **Truly identical on iOS & Android:** Built on a single React Native (Expo) codebase with a custom editorial design system.

---

## Slide 6 — Live 2-Minute Demo Script

1. **Open "Generate" tab:** Show the editorial slot cards (_The Closet Edit_ feel) with real clothing images.
2. **Switch Outfit Mode:** Tap **Separates** → lock a favourite top → tap **Generate Outfit** (watch unlocked pieces update instantly).
3. **Show Complex Outfits:** Switch to **Dress / One-Piece**, toggle **Jacket ON**, add a **Bag / Accessory** — showing the app adapts beyond 3 basic slots.
4. **Open Look Preview:** Toggle between **Flat-Lay** and **Generic Mannequin** preview (highlight zero personal photo needed).
5. **Open "My Wardrobe" tab:** Show the clean visual closet grid, instant offline speed, and item tags/optional metadata.

---

## Slide 7 — Roadmap & Monetisation

- **Now (Phase 0):** Working cross-platform prototype on Android & iOS with shared architecture, mock AI gateway, and design system.
- **Next 6–8 Weeks (v1 Beta):** Real camera & messy-photo scanning, auto cut-out, full compatibility engine, calendar planner, stylist chat.
- **v1.2 – v2:** Personal taste learning, opt-in face colour analysis, full-body fit & virtual try-on, packing lists, shopping gap finder.
- **Business Model (Proposed Freemium):** Generous free tier (e.g., up to 50 items + daily outfit generator) → affordable subscription for unlimited closet, stylist chat, colour/fit insights, and try-on.
