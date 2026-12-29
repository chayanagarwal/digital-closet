# Spec: Closet (F3)

## Screens

- **Closet grid:** 2 or 3 columns (adaptive), cut-outs on soft cards, shimmer for pending items, a badge for needs-review. Sticky filter bar: category tabs (All, Tops, Bottoms, Dresses, Outerwear, Shoes, Bags, Accessories) + a Filters sheet (colour, season, formality, pattern, material, "unworn 30+ days", favourites).
- **Search:** by name or tags, plus natural language ("black linen shirt", "warm winter stuff") using hybrid text and vector search. Debounced, local first for simple terms, server vector search for semantic ones.
- **Item detail:** large image, editable chips, wear count and last worn, "Outfits with this" (from saved looks), "Goes with" (top 6 by compatibility), actions: favourite, archive, delete, add to a look.
- **Multi-select:** bulk archive, bulk delete, bulk category fix.
- **Stats strip:** item count and the free-plan counter.

## Behaviour

- Reads come from local SQLite, so first paint is instant.
- Edits are optimistic. A user edit sets `user_edited=true`, and a later AI re-tag never overwrites it.
- Soft delete (30-day trash) for undo, then purge.
- Archived items are excluded from the generator but kept in history.

## Acceptance

- 1,000 items scroll at 60 fps (FlashList, fixed-size cells, thumbnails ~300px served separately from the full-size image).
- Filters apply in < 50 ms locally.
- Empty states: no items (scan CTA), no results (clear filters CTA).
- Analytics: `closet_viewed`, `filter_applied`, `search_performed {type}`, `item_edited`, `item_archived`, `item_deleted`.
