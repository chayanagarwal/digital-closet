import type { ImageSource } from "expo-image";

/**
 * True transparent-background PNG cut-outs for the starter wardrobe.
 * Zero white boxes — garments layer and overlap naturally on the Styled Outfit Canvas ($0 tokens!).
 */
export const SAMPLE_IMAGES: Record<string, ImageSource> = {
  "sample:top-mens-white-tee": require("../../../assets/sample-clothes-png/top-mens-white-tee.png"),
  "sample:top-white-drape": require("../../../assets/sample-clothes-png/top-white-drape.png"),
  "sample:top-slate-longsleeve": require("../../../assets/sample-clothes-png/top-slate-longsleeve.png"),
  "sample:top-blue-check-shirt": require("../../../assets/sample-clothes-png/top-blue-check-shirt.png"),
  "sample:top-red-vneck": require("../../../assets/sample-clothes-png/top-red-vneck.png"),
  "sample:bot-cream-trousers": require("../../../assets/sample-clothes-png/bot-cream-trousers.png"),
  "sample:bot-light-jeans": require("../../../assets/sample-clothes-png/bot-light-jeans.png"),
  "sample:bot-olive-trousers": require("../../../assets/sample-clothes-png/bot-olive-trousers.png"),
  "sample:bot-dark-jeans": require("../../../assets/sample-clothes-png/bot-dark-jeans.png"),
  "sample:dress-sage-midi": require("../../../assets/sample-clothes-png/dress-sage-midi.png"),
  "sample:dress-cream-polka": require("../../../assets/sample-clothes-png/dress-cream-polka.png"),
  "sample:dress-black-gown": require("../../../assets/sample-clothes-png/dress-black-gown.png"),
  "sample:layer-tan-jacket": require("../../../assets/sample-clothes-png/layer-tan-jacket.png"),
  "sample:layer-black-leather": require("../../../assets/sample-clothes-png/layer-black-leather.png"),
  "sample:layer-navy-coat": require("../../../assets/sample-clothes-png/layer-navy-coat.png"),
  "sample:shoe-white-sneakers": require("../../../assets/sample-clothes-png/shoe-white-sneakers.png"),
  "sample:shoe-mens-chelsea-boots": require("../../../assets/sample-clothes-png/shoe-mens-chelsea-boots.png"),
  "sample:shoe-black-heels": require("../../../assets/sample-clothes-png/shoe-black-heels.png"),
  "sample:shoe-red-heels": require("../../../assets/sample-clothes-png/shoe-red-heels.png"),
  "sample:shoe-khaki-sneakers": require("../../../assets/sample-clothes-png/shoe-khaki-sneakers.png"),
  "sample:bag-black-leather": require("../../../assets/sample-clothes-png/bag-black-leather.png"),
  "sample:bag-sky-tote": require("../../../assets/sample-clothes-png/bag-sky-tote.png"),
  "sample:acc-emerald-earrings": require("../../../assets/sample-clothes-png/acc-emerald-earrings.png"),
  "sample:acc-silver-aviators": require("../../../assets/sample-clothes-png/acc-silver-aviators.png"),
};

export const MANNEQUINS = {
  male: require("../../../assets/mannequins/male.png") as ImageSource,
  female: require("../../../assets/mannequins/female.png") as ImageSource,
} as const;

export function resolveItemImage(uri: string | null | undefined): ImageSource | null {
  if (!uri) return null;
  if (uri.startsWith("sample:")) return SAMPLE_IMAGES[uri] ?? null;
  return { uri };
}
