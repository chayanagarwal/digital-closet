import { Button, colors, fontSizes, fonts, Pill, spacing } from "@wardrobe/ui";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ItemCard } from "./ItemCard";
import { useCloset } from "./useCloset";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "top", label: "Tops" },
  { key: "bottom", label: "Bottoms" },
  { key: "dress", label: "Dresses" },
  { key: "outerwear", label: "Outerwear" },
  { key: "shoes", label: "Shoes" },
  { key: "extras", label: "Bags & Acc" },
] as const;

export function ClosetScreen() {
  const closet = useCloset();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return closet;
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
        {filter !== "all" ? ` · ${closet.length} total` : ""}
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {FILTERS.map((f) => (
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
        renderItem={({ item }) => <ItemCard item={item} />}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No items in this category yet.</Text>
            <Button label="Scan an item" onPress={() => router.push("/scan")} />
          </View>
        }
      />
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
  empty: { alignItems: "center", gap: spacing.md, paddingTop: 80 },
  emptyText: { fontFamily: fonts.ui, fontSize: fontSizes.md, color: colors.ink },
});
