import type { ImageSource } from "expo-image";

/**
 * Bundled real studio garment photos for the sample dev closet.
 * Keys match `sample:<key>` stored in `items.imageCutoutUri`.
 */
export const SAMPLE_IMAGES: Record<string, ImageSource> = {
  "sample:top-mens-white-tee": require("../../../assets/sample-clothes/top-mens-white-tee.jpg"),
  "sample:top-white-drape": require("../../../assets/sample-clothes/top-white-drape.jpg"),
  "sample:top-slate-longsleeve": require("../../../assets/sample-clothes/top-slate-longsleeve.jpg"),
  "sample:top-blue-check-shirt": require("../../../assets/sample-clothes/top-blue-check-shirt.jpg"),
  "sample:top-red-vneck": require("../../../assets/sample-clothes/top-red-vneck.jpg"),
  "sample:bot-cream-trousers": require("../../../assets/sample-clothes/bot-cream-trousers.jpg"),
  "sample:bot-light-jeans": require("../../../assets/sample-clothes/bot-light-jeans.jpg"),
  "sample:bot-olive-trousers": require("../../../assets/sample-clothes/bot-olive-trousers.jpg"),
  "sample:bot-dark-jeans": require("../../../assets/sample-clothes/bot-dark-jeans.jpg"),
  "sample:dress-sage-midi": require("../../../assets/sample-clothes/dress-sage-midi.jpg"),
  "sample:dress-cream-polka": require("../../../assets/sample-clothes/dress-cream-polka.jpg"),
  "sample:dress-black-gown": require("../../../assets/sample-clothes/dress-black-gown.jpg"),
  "sample:layer-tan-jacket": require("../../../assets/sample-clothes/layer-tan-jacket.jpg"),
  "sample:layer-black-leather": require("../../../assets/sample-clothes/layer-black-leather.jpg"),
  "sample:layer-navy-coat": require("../../../assets/sample-clothes/layer-navy-coat.jpg"),
  "sample:shoe-white-sneakers": require("../../../assets/sample-clothes/shoe-white-sneakers.jpg"),
  "sample:shoe-mens-chelsea-boots": require("../../../assets/sample-clothes/shoe-mens-chelsea-boots.jpg"),
  "sample:shoe-black-heels": require("../../../assets/sample-clothes/shoe-black-heels.jpg"),
  "sample:shoe-red-heels": require("../../../assets/sample-clothes/shoe-red-heels.jpg"),
  "sample:shoe-khaki-sneakers": require("../../../assets/sample-clothes/shoe-khaki-sneakers.jpg"),
  "sample:bag-black-leather": require("../../../assets/sample-clothes/bag-black-leather.jpg"),
  "sample:bag-sky-tote": require("../../../assets/sample-clothes/bag-sky-tote.jpg"),
  "sample:acc-emerald-earrings": require("../../../assets/sample-clothes/acc-emerald-earrings.jpg"),
  "sample:acc-silver-aviators": require("../../../assets/sample-clothes/acc-silver-aviators.jpg"),
};

/** Photorealistic full-body Try-On Studio renders (used ONLY for exact outfit matches). */
export const TRYON_PREVIEWS = {
  "tryon:dress-sage-heels":
    require("../../../assets/tryon-previews/dress-sage-heels.jpg") as ImageSource,
  "tryon:dress-black-gown":
    require("../../../assets/tryon-previews/dress-black-gown.jpg") as ImageSource,
  "tryon:layered-leather-dark":
    require("../../../assets/tryon-previews/layered-leather-dark.jpg") as ImageSource,
  "tryon:separates-shirt-cream":
    require("../../../assets/tryon-previews/separates-shirt-cream.jpg") as ImageSource,
} as const;

export function resolveItemImage(uri: string | null | undefined): ImageSource | null {
  if (!uri) return null;
  if (uri.startsWith("sample:")) return SAMPLE_IMAGES[uri] ?? null;
  return { uri };
}

/**
 * Returns a pre-rendered studio photo ONLY when BOTH the model gender AND exact items match.
 * Never shows a female lookbook on a male model or mismatched clothes!
 */
export function resolveExactMockTryOn(modelId: string, itemIds: string[]): ImageSource | null {
  const key = [...itemIds].sort().join(",");
  if (modelId === "studio:menswear") {
    return key === "d-bot-1,d-shoe-1,d-top-3"
      ? TRYON_PREVIEWS["tryon:separates-shirt-cream"]
      : null;
  }
  if (modelId === "studio:classic_f") {
    const map: Record<string, ImageSource> = {
      "d-dress-1,d-shoe-3": TRYON_PREVIEWS["tryon:dress-sage-heels"],
      "d-dress-3,d-shoe-2": TRYON_PREVIEWS["tryon:dress-black-gown"],
      "d-acc-1,d-dress-3,d-shoe-2": TRYON_PREVIEWS["tryon:dress-black-gown"],
      "d-bot-4,d-layer-2,d-shoe-2,d-top-1": TRYON_PREVIEWS["tryon:layered-leather-dark"],
      "d-bag-1,d-bot-4,d-layer-2,d-shoe-2,d-top-1": TRYON_PREVIEWS["tryon:layered-leather-dark"],
    };
    return map[key] ?? null;
  }
  return null;
}
