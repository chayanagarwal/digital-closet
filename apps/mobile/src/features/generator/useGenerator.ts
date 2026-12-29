import { useCallback, useMemo, useState } from "react";
import type { ItemRow } from "../../db/schema";

export type SlotKey = "top" | "bottom" | "shoes" | "layer";

const SLOT_CATEGORIES: Record<SlotKey, string[]> = {
  top: ["top"],
  bottom: ["bottom"],
  shoes: ["shoes"],
  layer: ["outerwear"],
};

export interface SlotState {
  index: number;
  locked: boolean;
}

const pick = (n: number) => Math.floor(Math.random() * n);

/**
 * Phase 0 generator: random pick that respects locks and the layer toggle.
 * Replaced by the scored generator (rules × prior × personal) in P2-03 / P3-02.
 */
export function useGenerator(closet: ItemRow[]) {
  const pools = useMemo(() => {
    const p = {} as Record<SlotKey, ItemRow[]>;
    for (const k of Object.keys(SLOT_CATEGORIES) as SlotKey[]) {
      p[k] = closet.filter((i) => SLOT_CATEGORIES[k].includes(i.category));
    }
    return p;
  }, [closet]);

  const [slots, setSlots] = useState<Record<SlotKey, SlotState>>({
    top: { index: 0, locked: false },
    bottom: { index: 0, locked: false },
    shoes: { index: 0, locked: false },
    layer: { index: 0, locked: false },
  });
  const [layerOn, setLayerOn] = useState(false);
  const [saved, setSaved] = useState(false);

  const current = (k: SlotKey): ItemRow | undefined => {
    const pool = pools[k];
    return pool.length ? pool[slots[k].index % pool.length] : undefined;
  };

  const generate = useCallback(() => {
    setSlots((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(prev) as SlotKey[]) {
        const n = pools[k].length;
        if (!prev[k].locked && n > 0) next[k] = { ...prev[k], index: pick(n) };
      }
      return next;
    });
    setSaved(false);
  }, [pools]);

  const step = (k: SlotKey, dir: 1 | -1) => {
    const n = pools[k].length;
    if (!n) return;
    setSlots((p) => ({ ...p, [k]: { ...p[k], index: (p[k].index + dir + n) % n } }));
    setSaved(false);
  };
  const toggleLock = (k: SlotKey) =>
    setSlots((p) => ({ ...p, [k]: { ...p[k], locked: !p[k].locked } }));

  return {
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
    saved,
    toggleSaved: () => setSaved((s) => !s),
  };
}
