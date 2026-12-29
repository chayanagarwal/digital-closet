import type { ImageSource } from "expo-image";

/**
 * Bundled real studio garment photos for the sample dev closet.
 * Keys match `sample:<key>` stored in `items.imageCutoutUri`.
 */
export const SAMPLE_IMAGES: Record<string, ImageSource> = {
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
  "sample:shoe-black-heels": require("../../../assets/sample-clothes/shoe-black-heels.jpg"),
  "sample:shoe-red-heels": require("../../../assets/sample-clothes/shoe-red-heels.jpg"),
  "sample:shoe-khaki-sneakers": require("../../../assets/sample-clothes/shoe-khaki-sneakers.jpg"),
  "sample:bag-black-leather": require("../../../assets/sample-clothes/bag-black-leather.jpg"),
  "sample:bag-sky-tote": require("../../../assets/sample-clothes/bag-sky-tote.jpg"),
  "sample:acc-emerald-earrings": require("../../../assets/sample-clothes/acc-emerald-earrings.jpg"),
  "sample:acc-silver-aviators": require("../../../assets/sample-clothes/acc-silver-aviators.jpg"),
};

/** Photorealistic full-body Try-On Studio renders (mock VTO cache for dev/demo). */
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

/** Picks the closest mock photorealistic studio render for the current outfit + chosen model preset. */
export function resolveMockTryOn(modelPreset: string, itemIds: string[]): ImageSource {
  if (modelPreset === "studio:menswear") return TRYON_PREVIEWS["tryon:separates-shirt-cream"];
  if (itemIds.includes("d-dress-3")) return TRYON_PREVIEWS["tryon:dress-black-gown"];
  if (itemIds.some((id) => id.startsWith("d-dress-"))) {
    return TRYON_PREVIEWS["tryon:dress-sage-heels"];
  }
  if (itemIds.includes("d-top-3") && !itemIds.some((id) => id.startsWith("d-layer-"))) {
    return TRYON_PREVIEWS["tryon:separates-shirt-cream"];
  }
  return TRYON_PREVIEWS["tryon:layered-leather-dark"];
}
