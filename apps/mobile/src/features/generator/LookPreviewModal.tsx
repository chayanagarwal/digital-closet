import { Ionicons } from "@expo/vector-icons";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow } from "../../db/schema";
import { ItemVisual } from "../closet/ItemCard";
import { swatch } from "../closet/seed";
import type { SlotKey } from "./useGenerator";

interface Props {
  visible: boolean;
  onClose: () => void;
  items: { slot: SlotKey; item?: ItemRow }[];
}

/**
 * Privacy-first Look Preview (docs/PRD.md §3 Pillar A & docs/TRD.md §6):
 * Lets shy / Tier-0 users inspect the complete look as a Flat-Lay Board or on a Generic Mannequin.
 */
export function LookPreviewModal({ visible, onClose, items }: Props) {
  const [view, setView] = useState<"flatlay" | "mannequin">("flatlay");
  const bySlot = Object.fromEntries(items.map((x) => [x.slot, x.item])) as Partial<
    Record<SlotKey, ItemRow>
  >;
  const palette = [...new Set(items.flatMap((x) => x.item?.colors ?? []))].slice(0, 6);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.topRow}>
          <Text style={styles.heading}>Look Preview</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close preview"
            onPress={onClose}
          >
            <Ionicons name="close" size={26} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.toggleRow}>
          <Pill
            label="Flat-Lay Board"
            active={view === "flatlay"}
            onPress={() => setView("flatlay")}
          />
          <Pill
            label="Generic Mannequin"
            active={view === "mannequin"}
            onPress={() => setView("mannequin")}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={styles.stage}>
            {view === "mannequin" ? (
              <View style={styles.mannequinWrap}>
                {/* Minimal neutral tailor's form header — zero personal photo required */}
                <View style={styles.mannequinHead} />
                <View style={styles.mannequinNeck} />
                {bySlot.dress ? (
                  <ItemVisual item={bySlot.dress} size={170} />
                ) : (
                  <>
                    <View style={styles.upperRow}>
                      {bySlot.top ? <ItemVisual item={bySlot.top} size={118} /> : null}
                      {bySlot.layer ? <ItemVisual item={bySlot.layer} size={118} /> : null}
                    </View>
                    {bySlot.bottom ? <ItemVisual item={bySlot.bottom} size={136} /> : null}
                  </>
                )}
                {bySlot.shoes ? <ItemVisual item={bySlot.shoes} size={86} /> : null}
                {(bySlot.bag || bySlot.accessory) && (
                  <View style={styles.extrasRow}>
                    {bySlot.bag ? <ItemVisual item={bySlot.bag} size={74} /> : null}
                    {bySlot.accessory ? <ItemVisual item={bySlot.accessory} size={74} /> : null}
                  </View>
                )}
                <Text style={styles.privacyNote}>
                  Mannequin mode · No personal photo required. Opt-in Face Colour & Fit profiles
                  arrive in Settings.
                </Text>
              </View>
            ) : (
              <View style={styles.flatlayGrid}>
                {items.map(({ slot, item }) =>
                  item ? (
                    <View key={slot} style={styles.flatlayTile}>
                      <ItemVisual item={item} size={118} />
                      <Text style={styles.tileLabel}>{slot.toUpperCase()}</Text>
                    </View>
                  ) : null,
                )}
              </View>
            )}
          </Card>

          <Card style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>COLOUR PALETTE</Text>
            <View style={styles.dots}>
              {palette.map((c) => (
                <View key={c} style={styles.dotItem}>
                  <View style={[styles.dot, { backgroundColor: swatch([c]) }]} />
                  <Text style={styles.dotLabel}>{c.replace("_", " ")}</Text>
                </View>
              ))}
            </View>

            <Text style={[styles.sectionTitle, { marginTop: spacing.md }]}>IN THIS LOOK</Text>
            {items.map(({ slot, item }) =>
              item ? (
                <View key={slot} style={styles.pieceRow}>
                  <Text style={styles.pieceSlot}>{slot.toUpperCase()}</Text>
                  <Text style={styles.pieceName}>{item.name}</Text>
                </View>
              ) : null,
            )}
          </Card>

          <Button variant="secondary" label="Back to Generator" onPress={onClose} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  heading: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  toggleRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  stage: { alignItems: "center", paddingVertical: spacing.lg },
  mannequinWrap: { alignItems: "center", gap: spacing.xs, width: "100%" },
  mannequinHead: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.line,
  },
  mannequinNeck: {
    width: 12,
    height: 10,
    backgroundColor: colors.line,
    marginBottom: 2,
  },
  upperRow: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  extrasRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xs },
  privacyNote: {
    fontFamily: fonts.ui,
    fontSize: 11,
    color: colors.inkMuted,
    textAlign: "center",
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  flatlayGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.md,
  },
  flatlayTile: { alignItems: "center", gap: spacing.xs },
  tileLabel: { fontFamily: fonts.ui, fontSize: 10, letterSpacing: 1.4, color: colors.inkMuted },
  detailsCard: { gap: spacing.sm },
  sectionTitle: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.inkMuted,
  },
  dots: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  dotItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dotLabel: { fontFamily: fonts.ui, fontSize: 12, color: colors.ink },
  pieceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  pieceSlot: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.inkMuted,
  },
  pieceName: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.ink },
});
