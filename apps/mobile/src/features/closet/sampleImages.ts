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

export function resolveItemImage(uri: string | null | undefined): ImageSource | null {
  if (!uri) return null;
  if (uri.startsWith("sample:")) return SAMPLE_IMAGES[uri] ?? null;
  return { uri };
}
