# Spec: Outfit Generator (F4), the home screen

## Layout (mirrors the reel's slot UI, adapted to a phone portrait layout)

- Header: serif title, season/weather chip (e.g. "Fall · 18°C"), palette dots for the current look.
- Slot stack, each a card with a cut-out image, the item name, a counter (3/4), ◀ ▶ (and horizontal swipe) and a 🔓/🔒 lock: **TOP**, **BOTTOM**, **SHOES**, plus a **LAYER** card with an On/Off toggle ("No jacket added" when empty). A dress item replaces TOP + BOTTOM (the two slots merge into one DRESS card).
- Bottom bar: **Generate outfit** (hero, shows a small remaining-shuffles badge on the free plan), **♥ Save look** (turns to "Look saved"), **Details** sheet.
- Details sheet: list of pieces with per-piece actions (swap, remove from look, view item), "why it works" chip, match score, palette dots.
- Preview toggle: **Flat-lay** (v1, a Skia composite of the cut-outs). Avatar preview is v2.
- Tablet or wide layout: three columns like the reel (sidebar, generate controls, slots, details).

## Behaviour

- **Generate:** keeps locked slots, re-rolls the others. Pulls from the local buffer of 5 pre-scored outfits (instant). When the buffer drops to 2, prefetch via `POST /generate`.
- **Arrow or swipe on a slot:** goes to the next best item for that slot given the _other current slots_ (the "goes with" ranking, not an alphabetical list). The counter shows position in that ranked list.
- **Lock:** locking a slot sends a `lock` event and a hard constraint to the generator.
- **Layer toggle:** auto On when temp < ~16°C or rain (the user can override, and the override is remembered).
- **Context controls:** a small chip row for Occasion (casual, work, date, event, sport) and Mood (optional). Changing one regenerates the unlocked slots.
- **Save:** creates an `outfit` (saved=true) and sends a `save` event. A second tap unsaves.
- **"I wore this":** from the Details sheet or the planner. It writes `wear_log`, updates the items' wear counts and sends a `wear` event.
- **Cold-start closet:** when a required slot is missing, show a card "Add shoes to complete looks" linking to Scan.
- **Empty or tiny closets (< 3 items):** show a guided empty state, not a broken generator.

## Events (the learning signals; batched to `POST /events`)

`generate`, `save`, `unsave`, `wear`, `lock`, `unlock`, `swap_away {item, slot, ctx}`, `remove_piece`, `thumb {up|down, reason?}`, `layer_toggle`. Every event carries context `{temp, occasion, season, buffer_index}`.

## Acceptance criteria

- Shuffle response < 100 ms perceived (local buffer), with no network needed.
- Locked slots never change on generate.
- Ranked arrows reorder when another slot changes.
- 60 fps swipe with 500+ items (virtualised carousels, pre-decoded cut-outs).
- Same layout, spacing and motion on both platforms (snapshot tests on iPhone and Pixel simulators).
- Haptics on lock, save and shuffle. Respect "reduce motion".
