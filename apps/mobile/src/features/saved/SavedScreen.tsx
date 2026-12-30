import { Ionicons } from "@expo/vector-icons";
import { Button, Card, colors, fontSizes, fonts, radius, spacing } from "@wardrobe/ui";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ItemVisual } from "../closet/ItemCard";
import { useCloset } from "../closet/useCloset";
import { useUserPrefs } from "../profile/useUserPrefs";
import { deleteSavedOutfit, markOutfitWorn, useSavedOutfits } from "./useSavedOutfits";

export function SavedScreen() {
  const { stylePreference } = useUserPrefs();
  const closet = useCloset(stylePreference);
  const { savedOutfits } = useSavedOutfits(closet);
  const byId = new Map(closet.map((i) => [i.id, i]));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.title}>Saved Looks</Text>
      <Text style={styles.subtitle}>
        {savedOutfits.length} saved · teaches your stylist what you love
      </Text>

      <FlatList
        data={savedOutfits}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: look }) => {
          const pieces = look.itemIds
            .map((id) => byId.get(id))
            .filter((x): x is NonNullable<typeof x> => Boolean(x));

          return (
            <Card style={styles.lookCard}>
              <View style={styles.metaRow}>
                <View style={styles.badges}>
                  <Text style={styles.scoreBadge}>{look.score}% MATCH</Text>
                  <Text style={styles.ctxText}>
                    {look.occasion} · {look.timeOfDay}
                    {look.tempC !== null ? ` · ${look.tempC}°C` : ""}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Delete saved look"
                  hitSlop={10}
                  onPress={() => void deleteSavedOutfit(look.id)}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.inkMuted} />
                </Pressable>
              </View>

              <View style={styles.thumbs}>
                {pieces.map((p) => (
                  <View key={p.id} style={styles.thumbItem}>
                    <ItemVisual item={p} size={76} />
                    <Text style={styles.thumbName} numberOfLines={1}>
                      {p.name}
                    </Text>
                  </View>
                ))}
              </View>

              {look.reasons[0] ? <Text style={styles.reason}>{look.reasons[0]}</Text> : null}

              <View style={styles.footer}>
                <Text style={styles.wornText}>
                  {look.wornCount > 0 ? `Worn ${look.wornCount}×` : "Not logged as worn yet"}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    void markOutfitWorn(look.id, look.itemIds);
                  }}
                  style={styles.wearBtn}
                >
                  <Ionicons name="checkmark-circle-outline" size={16} color={colors.accent} />
                  <Text style={styles.wearBtnText}>I Wore This</Text>
                </Pressable>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={40} color={colors.inkMuted} />
            <Text style={styles.emptyTitle}>No saved looks yet</Text>
            <Text style={styles.emptyBody}>
              Tap Save on any outfit in Generate. Your saved looks automatically teach Closet Edit
              your favourite colours and pairings.
            </Text>
            <Button label="Go to Generator" onPress={() => router.replace("/(tabs)")} />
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
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.inkMuted,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: 120 },
  lookCard: { gap: spacing.sm },
  metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badges: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  scoreBadge: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  ctxText: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: colors.inkMuted,
    textTransform: "capitalize",
  },
  thumbs: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  thumbItem: { width: 80, alignItems: "center", gap: 4 },
  thumbName: { fontFamily: fonts.ui, fontSize: 10, color: colors.inkMuted, textAlign: "center" },
  reason: { fontFamily: fonts.ui, fontSize: 12, color: colors.ink },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  wornText: { fontFamily: fonts.ui, fontSize: 12, color: colors.inkMuted },
  wearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  wearBtnText: { fontFamily: fonts.uiSemiBold, fontSize: 12, color: colors.accent },
  empty: { alignItems: "center", gap: spacing.md, paddingTop: 72, paddingHorizontal: spacing.xl },
  emptyTitle: { fontFamily: fonts.display, fontSize: fontSizes.lg, color: colors.ink },
  emptyBody: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.inkMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
