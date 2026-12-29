# Design System (starter tokens, inspired by the reel; to be refined with real mockups)

## Principle

We draw our own components (no platform-native look), so iOS and Android are identical. Tokens live in `packages/ui/tokens.ts` and nothing else may hard-code values.

## Colour

| Token                                                                       | Value                             | Use                                       |
| --------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------- |
| `accent`                                                                    | `#8E2B45` (burgundy)              | Primary buttons, active tab, locked state |
| `accentSoft`                                                                | `#F3D9DF` (blush)                 | Chips, selected backgrounds               |
| `bg`                                                                        | `#F6EFEC`                         | App background (warm off-white)           |
| `card`                                                                      | `#FFFFFF` at 85%                  | Slot cards, sheets                        |
| `ink`                                                                       | `#2A1F22`                         | Primary text                              |
| `inkMuted`                                                                  | `#6F5F63`                         | Captions, counters                        |
| `line`                                                                      | `#E6DCDA`                         | Dividers                                  |
| `success` / `warn` / `error`                                                | `#3C7A5A` / `#C98A1B` / `#B3261E` | States                                    |
| Dark mode: derive from the same tokens, and test contrast ≥ 4.5:1 for text. |

## Type

- Display: an editorial serif (e.g. Fraunces or Playfair Display) for titles and the "Closet Edit"-style wordmark.
- UI: a clean sans (e.g. Inter), sizes 12/14/16/20/28, with Dynamic Type support.
- Small-caps, letter-spaced labels for slot headers (TOP, BOTTOM, SHOES), as in the reel.

## Shape, space, motion

- Radius: 12 (chips), 20 (cards), 999 (pills). Spacing scale 4/8/12/16/24/32.
- Elevation: soft shadows only (Skia-drawn blur so they match across platforms).
- Motion: Reanimated springs (stiffness ~220, damping ~24). Slot swipe = a snap carousel. Shuffle = a quick staggered card flip. Honour reduce-motion.
- Haptics: light on swipe snap, medium on lock/save, success on "worn".

## Core components

`Button` (primary/secondary/ghost) · `Pill` · `Chip` · `SlotCard` · `ItemCard` · `ItemGrid` · `Sheet` · `Tabs` · `Toast` · `EmptyState` · `Shimmer` · `PaletteDots` · `Toggle` · `Skeleton` · `ScoreBadge`.
Each has a Storybook (or Expo equivalent) story and a snapshot test on iOS and Android.

## Navigation

Bottom tabs: **Generate · Wardrobe · Saved · Inspo**, plus a central floating **Scan** button. Settings from a profile icon.
