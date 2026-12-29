import { Ionicons } from "@expo/vector-icons";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { swatch } from "../closet/seed";
import { useCloset } from "../closet/useCloset";
import { LookPreviewModal } from "./LookPreviewModal";
import { SlotCard } from "./SlotCard";
import { type GeneratorMode, type SlotKey, useGenerator } from "./useGenerator";

const MODES: { key: GeneratorMode; label: string }[] = [
  { key: "separates", label: "Separates" },
  { key: "one_piece", label: "Dress / One-Piece" },
  { key: "layered", label: "Layered" },
];

const SLOT_LABELS: Record<SlotKey, string> = {
  top: "TOP",
  bottom: "BOTTOM",
  dress: "DRESS / ONE-PIECE",
  layer: "OUTERWEAR / JACKET",
  shoes: "SHOES",
  bag: "BAG",
  accessory: "JEWELLERY & ACC",
};

export function GeneratorScreen() {
  const closet = useCloset();
  const g = useGenerator(closet);
  const [previewOpen, setPreviewOpen] = useState(false);

  const hasCloset = closet.length >= 3;
  const palette = [...new Set(g.activeItems.flatMap((x) => x.item?.colors ?? []))].slice(0, 5);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>The Closet Edit</Text>
            <Text style={styles.season}>FALL · MAKE IT YOURS</Text>
          </View>
          {hasCloset && (
            <View style={styles.paletteRow} accessibilityLabel="Outfit colour palette">
              {palette.map((c) => (
                <View key={c} style={[styles.dot, { backgroundColor: swatch([c]) }]} />
              ))}
            </View>
          )}
        </View>

        {hasCloset && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.modeRow}
          >
            {MODES.map((m) => (
              <Pill
                key={m.key}
                label={m.label}
                active={g.mode === m.key}
                onPress={() => g.setMode(m.key)}
              />
            ))}
          </ScrollView>
        )}

        {!hasCloset ? (
          <Card style={{ alignItems: "center", gap: spacing.md }}>
            <Text style={styles.empty}>Add a few pieces to start generating outfits.</Text>
            <Button label="Scan clothes" onPress={() => router.push("/scan")} />
          </Card>
        ) : (
          <>
            {g.activeSlots.map((k) => (
              <SlotCard
                key={k}
                title={SLOT_LABELS[k]}
                item={g.current(k)}
                position={g.position(k)}
                locked={g.slots[k].locked}
                onPrev={() => g.step(k, -1)}
                onNext={() => g.step(k, 1)}
                onToggleLock={() => g.toggleLock(k)}
                emptyHint={`No ${k} yet`}
              />
            ))}

            <Card style={styles.togglesCard}>
              {g.mode !== "layered" && (
                <View style={styles.toggleRow}>
                  <Text style={styles.toggleLabel}>JACKET / LAYER</Text>
                  <Switch
                    accessibilityLabel="Include jacket"
                    value={g.layerOn}
                    onValueChange={g.setLayerOn}
                    trackColor={{ true: colors.accent, false: colors.line }}
                  />
                </View>
              )}
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>BAG & ACCESSORIES</Text>
                <Switch
                  accessibilityLabel="Include bag and accessories"
                  value={g.extrasOn}
                  onValueChange={g.setExtrasOn}
                  trackColor={{ true: colors.accent, false: colors.line }}
                />
              </View>
            </Card>
          </>
        )}
      </ScrollView>

      {hasCloset && (
        <View style={styles.actions}>
          <Button
            label="Generate outfit"
            icon={<Ionicons name="shuffle" size={20} color={colors.onAccent} />}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              g.generate();
            }}
          />
          <View style={styles.secondaryRow}>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                label={g.saved ? "Saved" : "Save"}
                icon={
                  <Ionicons
                    name={g.saved ? "heart" : "heart-outline"}
                    size={18}
                    color={colors.accent}
                  />
                }
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  g.toggleSaved();
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                label="Try On"
                icon={<Ionicons name="sparkles-outline" size={18} color={colors.accent} />}
                onPress={() => setPreviewOpen(true)}
              />
            </View>
          </View>
        </View>
      )}

      <LookPreviewModal
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
        items={g.activeItems}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: 175 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  brand: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  season: { fontFamily: fonts.ui, fontSize: 11, letterSpacing: 2, color: colors.inkMuted },
  paletteRow: { flexDirection: "row", gap: 6, paddingBottom: 4 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modeRow: { gap: spacing.sm, paddingVertical: 2 },
  empty: { fontFamily: fonts.ui, fontSize: fontSizes.md, color: colors.ink, textAlign: "center" },
  togglesCard: { gap: spacing.sm },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleLabel: {
    fontFamily: fonts.uiSemiBold,
    fontSize: fontSizes.sm,
    letterSpacing: 1.8,
    color: colors.ink,
  },
  actions: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.bg,
  },
  secondaryRow: { flexDirection: "row", gap: spacing.sm },
});
