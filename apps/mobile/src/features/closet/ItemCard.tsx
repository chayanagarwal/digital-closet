import { Ionicons } from "@expo/vector-icons";
import { colors, fontSizes, fonts, radius, spacing } from "@wardrobe/ui";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import type { ItemRow } from "../../db/schema";
import { resolveItemImage } from "./sampleImages";
import { swatch } from "./seed";

/** Renders the garment photo (cut-out / product image) or falls back to a colour swatch. */
export function ItemVisual({
  item,
  size = 88,
}: {
  item: Pick<ItemRow, "colors" | "category" | "imageCutoutUri" | "name">;
  size?: number;
}) {
  const src = resolveItemImage(item.imageCutoutUri);
  if (src) {
    return (
      <View style={[styles.photoFrame, { width: size, height: size }]}>
        <Image
          source={src}
          contentFit="contain"
          transition={180}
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
      <Ionicons name={icon} size={size * 0.45} color="rgba(255,255,255,0.85)" />
    </View>
  );
}

export function ItemCard({ item }: { item: ItemRow }) {
  return (
    <View style={styles.card} accessibilityLabel={item.name}>
      <ItemVisual item={item} size={116} />
      <Text style={styles.name} numberOfLines={2}>
        {item.name}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{item.category.toUpperCase()}</Text>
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
    backgroundColor: colors.bg,
    padding: 6,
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
  meta: { fontFamily: fonts.ui, fontSize: 11, letterSpacing: 1.2, color: colors.inkMuted },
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
