import { useCallback, useMemo, useState } from "react";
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

export interface SlotState {
  index: number;
  locked: boolean;
}

const pick = (n: number, avoid?: number) => {
  if (n <= 1) return 0;
  let r = Math.floor(Math.random() * n);
  if (r === avoid) r = (r + 1) % n;
  return r;
};

/**
 * Adaptive outfit generator supporting multiple archetypes (Separates, Dress/One-Piece, Layered)
 * plus optional outerwear, bag and accessory slots (docs/TRD.md §4).
 */
export function useGenerator(closet: ItemRow[]) {
  const pools = useMemo(() => {
    const p = {} as Record<SlotKey, ItemRow[]>;
    for (const k of Object.keys(SLOT_CATEGORIES) as SlotKey[]) {
      p[k] = closet.filter((i) => SLOT_CATEGORIES[k].includes(i.category));
    }
    return p;
  }, [closet]);

  const [mode, setMode] = useState<GeneratorMode>("separates");
  const [slots, setSlots] = useState<Record<SlotKey, SlotState>>({
    top: { index: 0, locked: false },
    bottom: { index: 0, locked: false },
    dress: { index: 0, locked: false },
    layer: { index: 0, locked: false },
    shoes: { index: 0, locked: false },
    bag: { index: 0, locked: false },
    accessory: { index: 0, locked: false },
  });
  const [layerOn, setLayerOn] = useState(false);
  const [extrasOn, setExtrasOn] = useState(false);
  const [saved, setSaved] = useState(false);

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

  const current = useCallback(
    (k: SlotKey): ItemRow | undefined => {
      const pool = pools[k];
      return pool.length ? pool[slots[k].index % pool.length] : undefined;
    },
    [pools, slots],
  );

  const generate = useCallback(() => {
    setSlots((prev) => {
      const next = { ...prev };
      for (const k of activeSlots) {
        const n = pools[k].length;
        if (!prev[k].locked && n > 0) next[k] = { ...prev[k], index: pick(n, prev[k].index) };
      }
      return next;
    });
    setSaved(false);
  }, [activeSlots, pools]);

  const step = (k: SlotKey, dir: 1 | -1) => {
    const n = pools[k].length;
    if (!n) return;
    setSlots((p) => ({ ...p, [k]: { ...p[k], index: (p[k].index + dir + n) % n } }));
    setSaved(false);
  };

  const toggleLock = (k: SlotKey) =>
    setSlots((p) => ({ ...p, [k]: { ...p[k], locked: !p[k].locked } }));

  const activeItems = useMemo(
    () => activeSlots.map((k) => ({ slot: k, item: current(k) })).filter((x) => x.item),
    [activeSlots, current],
  );

  return {
    mode,
    setMode,
    activeSlots,
    activeItems,
    slots,
    current,
    position: (k: SlotKey) => ({
      i: pools[k].length ? (slots[k].index % pools[k].length) + 1 : 0,
      n: pools[k].length,
    }),
    generate,
    step,
    toggleLock,
    layerOn,
    setLayerOn,
    extrasOn,
    setExtrasOn,
    saved,
    toggleSaved: () => setSaved((s) => !s),
  };
}
