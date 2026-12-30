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

function outfitSignature(activeSlots: SlotKey[], combo: Partial<Record<SlotKey, ItemRow>>): string {
  return activeSlots.map((k) => `${k}:${combo[k]?.id ?? ""}`).join("|");
}

/**
 * Robust smart on-device outfit generator (0 tokens, <5ms, deterministic).
 * Key stability guarantees:
 * - Never randomly resets the user's current outfit when saving a look or when weather refreshes.
 * - Clears stale item IDs immediately if the closet filter changes (e.g. Menswear <-> Womenswear).
 * - Guarantees `Next Best Look` advances to a genuinely different outfit whenever alternatives exist.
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

  const closetKey = useMemo(
    () =>
      closet
        .map((i) => i.id)
        .sort()
        .join(","),
    [closet],
  );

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

  // Keep taste in a ref so saving a look NEVER triggers a surprise re-roll of the visible outfit!
  const tasteRef = useRef(taste);
  tasteRef.current = taste;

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
      likedItemIds: tasteRef.current.likedItemIds,
      likedColors: tasteRef.current.likedColors,
    }),
    [occasion, timeOfDay, weather.tempC, weather.rain],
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

  const buildRankedOutfits = useCallback(
    (currentSlots: Record<SlotKey, SelectedSlot>) => {
      const slotOptions = activeSlots.map((k) => {
        const pool = pools[k];
        if (!pool.length) return { slot: k, items: [] as ItemRow[] };
        if (currentSlots[k].locked && currentSlots[k].itemId) {
          const lockedItem = pool.find((i) => i.id === currentSlots[k].itemId);
          if (lockedItem) return { slot: k, items: [lockedItem] };
        }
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

      // Deduplicate combos by exact signature and rank best-first.
      const seen = new Set<string>();
      return combos
        .filter((combo) => {
          const sig = outfitSignature(activeSlots, combo);
          if (seen.has(sig)) return false;
          seen.add(sig);
          return true;
        })
        .map((combo) => {
          const list = activeSlots.map((k) => combo[k]).filter((x): x is ItemRow => Boolean(x));
          return { combo, sig: outfitSignature(activeSlots, combo), eval: scoreOutfit(list, ctx) };
        })
        .sort((a, b) => b.eval.score - a.eval.score);
    },
    [activeSlots, pools, ctx],
  );

  // Re-pick best outfit ONLY when closet items, mode, occasion, or time of day actually change.
  const triggerKey = `${closetKey}__${mode}__${occasion}__${timeOfDay}__${layerOn}__${extrasOn}`;
  const lastTriggerRef = useRef("");

  useEffect(() => {
    if (!closet.length || lastTriggerRef.current === triggerKey) return;
    lastTriggerRef.current = triggerKey;
    rankCursor.current = 0;

    setSlots((prev) => {
      // Clear locks/IDs that no longer exist in the current closet (e.g. after switching Menswear/Womenswear).
      const sanitized = { ...prev };
      for (const k of Object.keys(SLOT_CATEGORIES) as SlotKey[]) {
        const id = sanitized[k].itemId;
        if (id && !pools[k].some((i) => i.id === id)) {
          sanitized[k] = { itemId: null, locked: false };
        }
      }

      const ranked = buildRankedOutfits(sanitized);
      const best = ranked[0]?.combo;
      if (!best) return sanitized;
      const next = { ...sanitized };
      for (const k of activeSlots) {
        if (!sanitized[k].locked && best[k]) {
          next[k] = { ...sanitized[k], itemId: best[k]?.id ?? null };
        }
      }
      return next;
    });
    setSaved(false);
  }, [triggerKey, closet.length, pools, buildRankedOutfits, activeSlots]);

  const current = useCallback(
    (k: SlotKey): ItemRow | undefined => {
      const pool = pools[k];
      if (!pool.length) return undefined;
      const id = slots[k].itemId;
      return (id ? pool.find((i) => i.id === id) : undefined) ?? pool[0];
    },
    [pools, slots],
  );

  const generate = useCallback(() => {
    const ranked = buildRankedOutfits(slots);
    if (!ranked.length) return;
    const currentSig = activeSlots.map((k) => `${k}:${current(k)?.id ?? ""}`).join("|");
    const topPoolSize = Math.min(ranked.length, 12);

    // Advance cursor until we find a genuinely different look (if >1 exists).
    let chosen = ranked[0]?.combo;
    for (let stepTry = 0; stepTry < topPoolSize; stepTry++) {
      rankCursor.current = (rankCursor.current + 1) % topPoolSize;
      const cand = ranked[rankCursor.current];
      if (cand && (cand.sig !== currentSig || topPoolSize === 1)) {
        chosen = cand.combo;
        break;
      }
    }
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
  }, [activeSlots, buildRankedOutfits, current, slots]);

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
