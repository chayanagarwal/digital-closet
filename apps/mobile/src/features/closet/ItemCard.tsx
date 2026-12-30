import { Ionicons } from "@expo/vector-icons";
import { colors, fontSizes, fonts, radius, spacing } from "@wardrobe/ui";
import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ItemRow } from "../../db/schema";
import { resolveItemImage } from "./sampleImages";
import { swatch } from "./seed";

/**
 * Bulletproof garment image renderer:
 * - Uses `key` + `recyclingKey` tied to item ID + URI so Android Glide never shows a stale photo
 *   from a previous slot item when shuffling or stepping arrows.
 * - Zero fade transition (`transition={0}`) avoids blank white flashes during rapid taps.
 * - Cleanly falls back to a colour swatch if an image fails to load.
 */
export function ItemVisual({
  item,
  size = 88,
  bg = colors.bg,
}: {
  item: Pick<ItemRow, "id" | "colors" | "category" | "imageCutoutUri" | "name">;
  size?: number;
  bg?: string;
}) {
  const src = resolveItemImage(item.imageCutoutUri);
  const imgKey = `${item.id}:${item.imageCutoutUri ?? ""}`;
  const [failedKey, setFailedKey] = useState<string | null>(null);

  if (src && failedKey !== imgKey) {
    return (
      <View style={[styles.photoFrame, { width: size, height: size, backgroundColor: bg }]}>
        <Image
          key={imgKey}
          recyclingKey={imgKey}
          source={src}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
          onError={() => setFailedKey(imgKey)}
          accessibilityLabel={item.name}
          style={styles.photo}
        />
      </View>
    );
  }

  const icon =
    item.category === "shoes"
      ? "footsteps"
      : item.category === "outerwear"
        ? "shirt"
        : "shirt-outline";
  return (
    <View
      style={[
        styles.swatch,
        {
          width: size,
          height: size,
          backgroundColor: swatch(item.colors),
          borderRadius: radius.chip,
        },
      ]}
    >
      <Ionicons name={icon} size={size * 0.42} color="rgba(255,255,255,0.9)" />
    </View>
  );
}

export function ItemCard({ item }: { item: ItemRow }) {
  return (
    <View style={styles.card} accessibilityLabel={item.name}>
      <ItemVisual item={item} size={120} />
      <Text style={styles.name} numberOfLines={2}>
        {item.name}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{item.category}</Text>
        {item.metadata?.sizeLabel ? (
          <Text style={styles.sizePill}>{item.metadata.sizeLabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photoFrame: {
    borderRadius: radius.chip,
    padding: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  photo: { width: "100%", height: "100%" },
  swatch: { alignItems: "center", justifyContent: "center" },
  card: {
    flex: 1,
    margin: spacing.xs,
    padding: spacing.md,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.card,
    alignItems: "center",
    gap: spacing.xs,
  },
  name: {
    fontFamily: fonts.uiMedium,
    fontSize: fontSizes.sm,
    color: colors.ink,
    textAlign: "center",
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  meta: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: colors.inkMuted,
    textTransform: "capitalize",
  },
  sizePill: {
    fontFamily: fonts.uiMedium,
    fontSize: 10,
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
  },
});
