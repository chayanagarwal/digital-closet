import { Ionicons } from "@expo/vector-icons";
import { Button, Card, colors, fontSizes, fonts, spacing } from "@wardrobe/ui";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCloset } from "../closet/useCloset";
import { SlotCard } from "./SlotCard";
import { useGenerator } from "./useGenerator";

export function GeneratorScreen() {
  const closet = useCloset();
  const g = useGenerator(closet);
  const enough = ["top", "bottom", "shoes"].every((k) => g.position(k as "top").n > 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.brand}>The Closet Edit</Text>
        <Text style={styles.season}>FALL · MAKE IT YOURS</Text>

        {!enough ? (
          <Card style={{ alignItems: "center", gap: spacing.md }}>
            <Text style={styles.empty}>Add a top, bottom and shoes to start generating looks.</Text>
            <Button label="Scan clothes" onPress={() => router.push("/scan")} />
          </Card>
        ) : (
          <>
            {(["top", "bottom", "shoes"] as const).map((k) => (
              <SlotCard
                key={k}
                title={k.toUpperCase()}
                item={g.current(k)}
                position={g.position(k)}
                locked={g.slots[k].locked}
                onPrev={() => g.step(k, -1)}
                onNext={() => g.step(k, 1)}
                onToggleLock={() => g.toggleLock(k)}
                emptyHint={`No ${k} yet`}
              />
            ))}

            <Card style={styles.layerRow}>
              <Text style={styles.layerLabel}>JACKET</Text>
              <Text style={styles.layerName} numberOfLines={1}>
                {g.layerOn ? (g.current("layer")?.name ?? "No jacket added") : "Off"}
              </Text>
              <Switch
                accessibilityLabel="Include jacket"
                value={g.layerOn}
                onValueChange={g.setLayerOn}
                trackColor={{ true: colors.accent, false: colors.line }}
              />
            </Card>
          </>
        )}
      </ScrollView>

      {enough && (
        <View style={styles.actions}>
          <Button
            label="Generate outfit"
            icon={<Ionicons name="shuffle" size={20} color={colors.onAccent} />}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              g.generate();
            }}
          />
          <Button
            variant="secondary"
            label={g.saved ? "Look saved" : "Save look"}
            icon={
              <Ionicons
                name={g.saved ? "heart" : "heart-outline"}
                size={20}
                color={colors.accent}
              />
            }
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              g.toggleSaved();
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: 200 },
  brand: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  season: {
    fontFamily: fonts.ui,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.inkMuted,
    marginBottom: spacing.sm,
  },
  empty: { fontFamily: fonts.ui, fontSize: fontSizes.md, color: colors.ink, textAlign: "center" },
  layerRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  layerLabel: {
    fontFamily: fonts.uiSemiBold,
    fontSize: fontSizes.sm,
    letterSpacing: 2,
    color: colors.ink,
  },
  layerName: { flex: 1, fontFamily: fonts.ui, fontSize: 13, color: colors.inkMuted },
  actions: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.bg,
  },
});
