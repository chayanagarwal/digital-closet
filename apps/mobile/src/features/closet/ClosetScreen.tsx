import { Button, colors, fontSizes, fonts, Pill, spacing } from "@wardrobe/ui";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow } from "../../db/schema";
import { useUserPrefs } from "../profile/useUserPrefs";
import { ItemCard } from "./ItemCard";
import { ItemDetailModal } from "./ItemDetailModal";
import { useCloset } from "./useCloset";

const BASE_FILTERS = [
  { key: "all", label: "All" },
  { key: "mine", label: "My Scans" },
  { key: "top", label: "Tops" },
  { key: "bottom", label: "Bottoms" },
  { key: "dress", label: "Dresses" },
  { key: "outerwear", label: "Outerwear" },
  { key: "shoes", label: "Shoes" },
  { key: "extras", label: "Bags & Acc" },
] as const;

export function ClosetScreen() {
  const { stylePreference } = useUserPrefs();
  const closet = useCloset(stylePreference);
  const [filter, setFilter] = useState<(typeof BASE_FILTERS)[number]["key"]>("all");
  const [selected, setSelected] = useState<ItemRow | null>(null);

  const hasDresses = useMemo(() => closet.some((i) => i.category === "dress"), [closet]);
  const filters = useMemo(
    () => BASE_FILTERS.filter((f) => f.key !== "dress" || hasDresses),
    [hasDresses],
  );

  const scannedCount = useMemo(() => closet.filter((i) => !i.id.startsWith("d-")).length, [closet]);

  const filtered = useMemo(() => {
    if (filter === "all") return closet;
    if (filter === "mine") return closet.filter((i) => !i.id.startsWith("d-"));
    if (filter === "extras") {
      return closet.filter((i) => ["bag", "jewellery", "accessory"].includes(i.category));
    }
    return closet.filter((i) => i.category === filter);
  }, [closet, filter]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.title}>My Wardrobe</Text>
      <Text style={styles.count}>
        {filtered.length} {filtered.length === 1 ? "item" : "items"}
        {scannedCount > 0 ? ` · ${scannedCount} scanned by you` : ""}
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {filters.map((f) => (
          <Pill
            key={f.key}
            label={f.label}
            active={filter === f.key}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        numColumns={2}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <Pressable style={{ flex: 1 }} onPress={() => setSelected(item)}>
            <ItemCard item={item} />
          </Pressable>
        )}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {filter === "mine"
                ? "Tap the camera button below to scan your first real garment!"
                : "No items in this category yet."}
            </Text>
            <Button label="Scan an item" onPress={() => router.push("/scan")} />
          </View>
        }
      />

      <ItemDetailModal item={selected} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: {
    fontFamily: fonts.display,
    fontSize: fontSizes.xl,
    color: colors.ink,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  count: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.inkMuted,
    paddingHorizontal: spacing.lg,
  },
  filterBar: { flexGrow: 0, marginTop: spacing.sm },
  filterContent: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.xs },
  empty: { alignItems: "center", gap: spacing.md, paddingTop: 80, paddingHorizontal: spacing.xl },
  emptyText: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.md,
    color: colors.ink,
    textAlign: "center",
  },
});
