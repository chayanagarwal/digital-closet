# PRD: v1

## Problem

People own lots of clothes but wear a small share of them. Choosing an outfit is daily friction. Existing wardrobe apps make users photograph and tag everything by hand, then offer generic suggestions.

## Users

- **Primary:** 20–40, fashion-curious, owns 80–300 items, gets dressed for work and social events, wants fewer morning decisions.
- **Secondary:** minimalists and capsule-wardrobe people. Travellers who want packing help.

## Value proposition

"Snap your clothes once. Get outfits from what you already own that actually suit you."

## Success metrics

| Metric                                                | v1 target                          |
| ----------------------------------------------------- | ---------------------------------- |
| Activation: user scans ≥10 items in the first session | 60%                                |
| Time to first generated outfit                        | < 5 min from install               |
| D7 retention                                          | ≥ 30%                              |
| Looks saved per active user per week                  | ≥ 3                                |
| Share of AI-suggested looks marked worn               | ≥ 15%                              |
| AI cost per active user per month                     | < agreed budget (see AI-DESIGN §6) |
| Crash-free sessions                                   | ≥ 99.5%                            |

## v1 scope

| #   | Feature                                                                 | Spec                                         |
| --- | ----------------------------------------------------------------------- | -------------------------------------------- |
| F1  | Onboarding + sign in (Apple, Google), style quiz                        | specs/onboarding.md (to write in Phase 0)    |
| F2  | Scan: camera, batch mode, cut-out, auto-tag, confirm/edit               | specs/scan.md                                |
| F3  | Closet: grid, filters, search, item detail, edit, delete                | specs/closet.md                              |
| F4  | Outfit generator: slot cards, swipe, lock, jacket toggle, shuffle, save | specs/generator.md                           |
| F5  | Saved looks + weekly planner + wear log                                 | specs/saved-planner.md (to write in Phase 2) |
| F6  | Compatibility scoring, "goes with" ranking, "why it works"              | specs/compatibility.md                       |
| F7  | Personal learning from behaviour, style insights                        | specs/learning.md                            |
| F8  | Stylist chat (grounded in closet, weather, occasion)                    | specs/stylist-chat.md (to write in Phase 3)  |
| F9  | Settings: privacy, data export/delete, personalisation reset            |                                              |

## Not in v1

Virtual try-on or avatar render · shopping/gap analysis · social sharing · resale · smart-mirror tablet mode · web app. Style Inspo ships as a simple curated feed only if time allows (Phase 4).

## Principles

1. **First 10 minutes decide retention.** Scanning must feel fast and forgiving.
2. **AI must be correctable.** Every AI output is editable in one tap.
3. **Local-first feel.** The closet opens instantly, even offline.
4. **Same app on both platforms.** One design system, one codebase.
5. **Cheap by design.** Tag once, style on text and vectors.

## Monetisation (placeholder, pending decision D-05)

Free: up to 50 items, basic generator. Premium: unlimited items, personal learning insights, stylist chat, planner. Gate by item count and chat usage. These are the two cost drivers.
