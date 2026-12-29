import { Button, colors, fontSizes, fonts, spacing } from "@wardrobe/ui";
import { router } from "expo-router";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ItemCard } from "./ItemCard";
import { useCloset } from "./useCloset";

export function ClosetScreen() {
  const closet = useCloset();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.title}>My Wardrobe</Text>
      <Text style={styles.count}>{closet.length} items</Text>
      <FlatList
        data={closet}
        numColumns={2}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ItemCard item={item} />}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Your closet is empty.</Text>
            <Button label="Scan your first item" onPress={() => router.push("/scan")} />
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
  empty: { alignItems: "center", gap: spacing.md, paddingTop: 80 },
  emptyText: { fontFamily: fonts.ui, fontSize: fontSizes.md, color: colors.ink },
});
