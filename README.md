# The Closet Edit (`digital-closet`)

> **Your real wardrobe, styled effortlessly in seconds — 100% on-device, privacy-first, and identical on iOS & Android.**

Most people wear ~20% of their clothes and still feel they have nothing to wear. **The Closet Edit** turns the clothes you already own into a fast, offline-first digital wardrobe and tactile outfit studio — running completely locally on your phone with zero AI token spend and zero mandatory cloud account.

---

## Visual Preview (Real Standalone App Screenshots)

|                                       Smart Outfit Generator                                        |                                          Dresses & Layered Modes                                          |                                        Outfit Studio (Look Board)                                         |                                         My Wardrobe                                          |
| :-------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------: |
| <img src="./docs/showcase/screenshots/01-generator.png" width="195" alt="Smart Outfit Generator" /> | <img src="./docs/showcase/screenshots/09-womenswear-dress.png" width="195" alt="Womenswear Dress Mode" /> | <img src="./docs/showcase/screenshots/03-outfit-studio.png" width="195" alt="Outfit Studio Look Board" /> | <img src="./docs/showcase/screenshots/05-wardrobe.png" width="195" alt="Digital Wardrobe" /> |

- **Download the 12-page shareable PDF pitch deck:** [The-Closet-Edit-Showcase.pdf](./docs/showcase/The-Closet-Edit-Showcase.pdf)
- **Browse all 10 screens & feature tour:** [docs/SHOWCASE.md](./docs/SHOWCASE.md)
- **Open the 12-card interactive pitch deck:** [`docs/showcase/index.html`](./docs/showcase/index.html)

---

## Highlights

- **100% Local On-Device Core:** Outfit generation (`<100ms`), SQLite wardrobe storage, saved looks, taste learning, and garment background removal + colour detection run directly on the phone — no custom backend server required.
- **On-Device Garment Vision (`apps/mobile/modules/garment-vision`):**
  - **Android:** Google ML Kit Subject Segmentation + mask quality gating + tight `640×640` auto-crop/centering + 24-colour perceptual palette detection.
  - **iOS:** Apple Vision (`VNGenerateForegroundInstanceMaskRequest`) with identical framing and colour extraction.
- **Context-Aware Styling Engine (`packages/schemas/src/rules.ts`):** Scores outfits by **Occasion** (`Casual`, `Work`, `Date`, `Event`, `Festive`, `Sport`), **Time of Day**, **Live Weather / City Forecast** (free Open-Meteo + custom override), colour harmony, formality balance, and your saved/worn taste history.
- **Beyond 3 Basic Slots:** Adapts cleanly across **Separates**, **Dress / One-Piece**, **Layered**, **Jacket**, and **Bag & Accessories**, with Menswear / Womenswear / All Styles filtering.
- **Identical on iOS & Android:** Single React Native (Expo SDK 58) codebase with shared editorial design tokens (`@wardrobe/ui`).

---

## Monorepo Structure

```text
apps/mobile/                 Expo SDK 58 + React Native 0.88 app (iOS & Android)
  modules/garment-vision/    On-device Expo native module (Android ML Kit + iOS Apple Vision)
packages/schemas/            Shared Zod schemas, 24-colour palette, perceptual colour mapper & outfit rules
packages/ui/                 Shared editorial design tokens & cross-platform primitives
packages/ai-evals/           Optional tagging evaluation harness
services/api/                Optional local/cloud Hono API gateway (not required by the standalone app)
supabase/                    Optional Postgres + RLS schema for future cloud sync
docs/                        PRD, TRD, Architecture, User Guide, Presentation & 12-card Showcase Deck
```

---

## Quick Start (Local Development)

**Prerequisites:** Node 22 (`fnm use 22`) and `pnpm`.

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm lint
```

### Run on Android / iOS

```bash
# Start Expo dev server
pnpm --filter @wardrobe/mobile start

# Or build a standalone Android release APK (requires Android SDK + JDK)
cd apps/mobile
pnpm exec expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

---

## Documentation

- [Product Requirements (PRD)](./docs/PRD.md)
- [Technical Requirements (TRD)](./docs/TRD.md)
- [Architecture](./docs/ARCHITECTURE.md) & [Decision Log (ADRs)](./docs/DECISIONS.md)
- [Design System](./docs/DESIGN-SYSTEM.md)
- [Visual Showcase](./docs/SHOWCASE.md) & [Interactive Deck](./docs/showcase/index.html)
- [User Guide](./docs/USER-GUIDE.md) & [Setup Guide](./docs/SETUP.md)
