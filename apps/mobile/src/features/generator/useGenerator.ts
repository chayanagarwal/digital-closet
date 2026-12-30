import {
  getCurrentTimeOfDay,
  type Occasion,
  type OutfitScore,
  type StylingContext,
  scoreOutfit,
  shouldRecommendLayer,
  type TimeOfDay,
} from "@wardrobe/schemas";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ItemRow } from "../../db/schema";

export type GeneratorMode = "separates" | "one_piece" | "layered";
export type SlotKey = "top" | "bottom" | "dress" | "layer" | "shoes" | "bag" | "accessory";

const SLOT_CATEGORIES: Record<SlotKey, string[]> = {
  top: ["top"],
  bottom: ["bottom"],
  dress: ["dress", "traditional"],
  layer: ["outerwear"],
  shoes: ["shoes"],
  bag: ["bag"],
  accessory: ["jewellery", "accessory"],
};

interface SelectedSlot {
  itemId: string | null;
  locked: boolean;
}

const EMPTY_SLOTS: Record<SlotKey, SelectedSlot> = {
  top: { itemId: null, locked: false },
  bottom: { itemId: null, locked: false },
  dress: { itemId: null, locked: false },
  layer: { itemId: null, locked: false },
  shoes: { itemId: null, locked: false },
  bag: { itemId: null, locked: false },
  accessory: { itemId: null, locked: false },
};

/**
 * Smart on-device outfit generator (0 tokens, 0 API keys, instant).
 * Ranks outfits using Occasion, Time of Day, live Weather, Colour Harmony, Formality Coherence,
 * and on-device Taste Learning from saved/worn outfits.
 */
export function useGenerator(
  closet: ItemRow[],
  weather: { tempC: number | null; rain: boolean },
  taste: { likedItemIds: Set<string>; likedColors: Record<string, number> },
) {
  const pools = useMemo(() => {
    const p = {} as Record<SlotKey, ItemRow[]>;
    for (const k of Object.keys(SLOT_CATEGORIES) as SlotKey[]) {
      p[k] = closet.filter((i) => SLOT_CATEGORIES[k].includes(i.category));
    }
    return p;
  }, [closet]);

  const [mode, setMode] = useState<GeneratorMode>("separates");
  const [occasion, setOccasion] = useState<Occasion>("casual");
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => getCurrentTimeOfDay());
  const [layerOn, setLayerOn] = useState(() =>
    shouldRecommendLayer(weather.tempC, getCurrentTimeOfDay(), weather.rain),
  );
  const [userOverrodeLayer, setUserOverrodeLayer] = useState(false);
  const [extrasOn, setExtrasOn] = useState(false);
  const [slots, setSlots] = useState<Record<SlotKey, SelectedSlot>>(EMPTY_SLOTS);
  const [saved, setSaved] = useState(false);
  const rankCursor = useRef(0);

  // Auto-enable layer when weather is chilly or rainy unless user manually toggled it.
  useEffect(() => {
    if (!userOverrodeLayer) {
      setLayerOn(shouldRecommendLayer(weather.tempC, timeOfDay, weather.rain));
    }
  }, [weather.tempC, weather.rain, timeOfDay, userOverrodeLayer]);

  const ctx = useMemo<StylingContext>(
    () => ({
      occasion,
      timeOfDay,
      tempC: weather.tempC,
      rain: weather.rain,
      likedItemIds: taste.likedItemIds,
      likedColors: taste.likedColors,
    }),
    [occasion, timeOfDay, weather.tempC, weather.rain, taste.likedItemIds, taste.likedColors],
  );

  const activeSlots = useMemo<SlotKey[]>(() => {
    const core: SlotKey[] =
      mode === "one_piece"
        ? ["dress", "shoes"]
        : mode === "layered"
          ? ["top", "layer", "bottom", "shoes"]
          : ["top", "bottom", "shoes"];
    if (mode !== "layered" && layerOn) core.push("layer");
    if (extrasOn) core.push("bag", "accessory");
    return core;
  }, [mode, layerOn, extrasOn]);

  /** Builds & ranks top candidate outfits respecting locks, occasion, time of day, weather & taste. */
  const buildRankedOutfits = useCallback(
    (currentSlots: Record<SlotKey, SelectedSlot>) => {
      const slotOptions = activeSlots.map((k) => {
        const pool = pools[k];
        if (!pool.length) return { slot: k, items: [] as ItemRow[] };
        if (currentSlots[k].locked && currentSlots[k].itemId) {
          const lockedItem = pool.find((i) => i.id === currentSlots[k].itemId);
          if (lockedItem) return { slot: k, items: [lockedItem] };
        }
        // Keep top 6 individual fits per slot so cartesian product stays fast (<5ms).
        const topForSlot = [...pool]
          .sort((a, b) => scoreOutfit([b], ctx).score - scoreOutfit([a], ctx).score)
          .slice(0, 6);
        return { slot: k, items: topForSlot };
      });

      let combos: Array<Partial<Record<SlotKey, ItemRow>>> = [{}];
      for (const { slot, items } of slotOptions) {
        if (!items.length) continue;
        const next: Array<Partial<Record<SlotKey, ItemRow>>> = [];
        for (const c of combos) {
          for (const item of items) {
            next.push({ ...c, [slot]: item });
            if (next.length >= 260) break;
          }
          if (next.length >= 260) break;
        }
        combos = next;
      }

      return combos
        .map((combo) => {
          const list = activeSlots.map((k) => combo[k]).filter((x): x is ItemRow => Boolean(x));
          return { combo, eval: scoreOutfit(list, ctx) };
        })
        .sort((a, b) => b.eval.score - a.eval.score);
    },
    [activeSlots, pools, ctx],
  );

  // Pick the best smart outfit whenever closet, mode, occasion, time, or weather changes.
  useEffect(() => {
    if (closet.length === 0) return;
    rankCursor.current = 0;
    setSlots((prev) => {
      const ranked = buildRankedOutfits(prev);
      const best = ranked[0]?.combo;
      if (!best) return prev;
      const next = { ...prev };
      for (const k of activeSlots) {
        if (!prev[k].locked && best[k]) {
          next[k] = { ...prev[k], itemId: best[k]?.id ?? null };
        }
      }
      return next;
    });
    setSaved(false);
  }, [closet.length, buildRankedOutfits, activeSlots]);

  const generate = useCallback(() => {
    const ranked = buildRankedOutfits(slots);
    if (!ranked.length) return;
    // Cycle cleanly through the top 10 highest-scoring outfits so every tap shows a great look!
    const topPoolSize = Math.min(ranked.length, 10);
    rankCursor.current = (rankCursor.current + 1) % topPoolSize;
    const chosen = ranked[rankCursor.current]?.combo ?? ranked[0]?.combo;
    if (!chosen) return;

    setSlots((prev) => {
      const next = { ...prev };
      for (const k of activeSlots) {
        if (!prev[k].locked && chosen[k]) {
          next[k] = { ...prev[k], itemId: chosen[k]?.id ?? null };
        }
      }
      return next;
    });
    setSaved(false);
  }, [activeSlots, buildRankedOutfits, slots]);

  const current = useCallback(
    (k: SlotKey): ItemRow | undefined => {
      const pool = pools[k];
      if (!pool.length) return undefined;
      const id = slots[k].itemId;
      return (id ? pool.find((i) => i.id === id) : undefined) ?? pool[0];
    },
    [pools, slots],
  );

  /** "Goes With" ranked pool for a slot given all other currently chosen pieces. */
  const rankedPoolFor = useCallback(
    (k: SlotKey): ItemRow[] => {
      const pool = pools[k];
      const others = activeSlots
        .filter((s) => s !== k)
        .map((s) => current(s))
        .filter((x): x is ItemRow => Boolean(x));
      return [...pool].sort(
        (a, b) => scoreOutfit([...others, b], ctx).score - scoreOutfit([...others, a], ctx).score,
      );
    },
    [pools, activeSlots, current, ctx],
  );

  const step = (k: SlotKey, dir: 1 | -1) => {
    const ranked = rankedPoolFor(k);
    if (ranked.length < 2) return;
    const curId = current(k)?.id;
    const idx = Math.max(
      0,
      ranked.findIndex((i) => i.id === curId),
    );
    const nextItem = ranked[(idx + dir + ranked.length) % ranked.length];
    if (!nextItem) return;
    setSlots((p) => ({ ...p, [k]: { ...p[k], itemId: nextItem.id } }));
    setSaved(false);
  };

  const toggleLock = (k: SlotKey) =>
    setSlots((p) => ({ ...p, [k]: { ...p[k], locked: !p[k].locked } }));

  const activeItems = useMemo(
    () => activeSlots.map((k) => ({ slot: k, item: current(k) })).filter((x) => x.item),
    [activeSlots, current],
  );

  const outfitScore: OutfitScore = useMemo(() => {
    const list = activeItems.map((x) => x.item).filter((x): x is ItemRow => Boolean(x));
    return scoreOutfit(list, ctx);
  }, [activeItems, ctx]);

  const selectOccasion = (occ: Occasion) => {
    setOccasion(occ);
    if ((occ === "event" || occ === "festive") && pools.dress.length > 0) {
      setMode("one_piece");
    } else if (occ === "sport" && mode === "one_piece") {
      setMode("separates");
    }
  };

  return {
    mode,
    setMode,
    occasion,
    setOccasion: selectOccasion,
    timeOfDay,
    setTimeOfDay,
    activeSlots,
    activeItems,
    outfitScore,
    slots,
    current,
    position: (k: SlotKey) => {
      const ranked = rankedPoolFor(k);
      const curId = current(k)?.id;
      const idx = ranked.findIndex((i) => i.id === curId);
      return { i: idx >= 0 ? idx + 1 : ranked.length ? 1 : 0, n: ranked.length };
    },
    generate,
    step,
    toggleLock,
    layerOn,
    setLayerOn: (v: boolean) => {
      setUserOverrodeLayer(true);
      setLayerOn(v);
    },
    extrasOn,
    setExtrasOn,
    saved,
    markSaved: () => setSaved(true),
  };
}
