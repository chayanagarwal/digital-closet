import { Ionicons } from "@expo/vector-icons";
import { colors, fontSizes, fonts, radius, spacing } from "@wardrobe/ui";
import { StyleSheet, Text, View } from "react-native";
import type { ItemRow } from "../../db/schema";
import { swatch } from "./seed";

/** Phase 0 placeholder for a cut-out photo: a colour swatch shaped by category. */
export function ItemSwatch({
  item,
  size = 72,
}: {
  item: Pick<ItemRow, "colors" | "category">;
  size?: number;
}) {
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
      <ItemSwatch item={item} size={88} />
      <Text style={styles.name} numberOfLines={2}>
        {item.name}
      </Text>
      <Text style={styles.meta}>{item.category.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
  meta: { fontFamily: fonts.ui, fontSize: 11, letterSpacing: 1.2, color: colors.inkMuted },
});
