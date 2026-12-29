import { Ionicons } from "@expo/vector-icons";
import {
  Button,
  Card,
  colors,
  fontSizes,
  fonts,
  Pill,
  radius,
  Shimmer,
  spacing,
} from "@wardrobe/ui";
import { Image } from "expo-image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow } from "../../db/schema";
import { ItemVisual } from "../closet/ItemCard";
import { resolveMockTryOn } from "../closet/sampleImages";
import { swatch } from "../closet/seed";
import type { SlotKey } from "./useGenerator";

interface Props {
  visible: boolean;
  onClose: () => void;
  items: { slot: SlotKey; item?: ItemRow }[];
}

type StudioModel = "studio:classic_f" | "studio:menswear" | "user:opt_in";

const MODEL_OPTIONS: { id: StudioModel; label: string }[] = [
  { id: "studio:classic_f", label: "Studio Model A" },
  { id: "studio:menswear", label: "Studio Model B" },
  { id: "user:opt_in", label: "Your Photo (Opt-In)" },
];

/**
 * Photorealistic Try-On Studio & Flat-Lay Preview (docs/TRD.md §6, ADR D-06).
 * Renders the outfit on a realistic studio model (Tier 0, zero personal photo needed) or the
 * user's opt-in photo (Tier 3), caching renders by `(modelId, sorted itemIds)`.
 */
export function LookPreviewModal({ visible, onClose, items }: Props) {
  const [tab, setTab] = useState<"tryon" | "flatlay">("tryon");
  const [modelId, setModelId] = useState<StudioModel>("studio:classic_f");
  const [rendering, setRendering] = useState(false);
  const [cacheHit, setCacheHit] = useState(false);
  const renderedKeys = useRef<Set<string>>(new Set());

  const itemIds = useMemo(
    () => items.map((x) => x.item?.id).filter((id): id is string => Boolean(id)),
    [items],
  );
  const cacheKey = useMemo(
    () => `${modelId}::${[...itemIds].sort().join(",")}`,
    [modelId, itemIds],
  );
  const palette = [...new Set(items.flatMap((x) => x.item?.colors ?? []))].slice(0, 6);
  const tryOnSource = useMemo(() => resolveMockTryOn(modelId, itemIds), [modelId, itemIds]);

  // Simulate on-demand VTO call on cache miss, instant on cache hit (matches POST /v1/try-on).
  useEffect(() => {
    if (!visible || tab !== "tryon" || modelId === "user:opt_in") return;
    if (renderedKeys.current.has(cacheKey)) {
      setRendering(false);
      setCacheHit(true);
      return;
    }
    setCacheHit(false);
    setRendering(true);
    const t = setTimeout(() => {
      renderedKeys.current.add(cacheKey);
      setRendering(false);
    }, 650);
    return () => clearTimeout(t);
  }, [visible, tab, modelId, cacheKey]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.heading}>Try-On Studio</Text>
            <Text style={styles.subtitle}>ON-DEMAND AI PREVIEW · CACHED PER LOOK</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close preview"
            onPress={onClose}
          >
            <Ionicons name="close" size={26} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.toggleRow}>
          <Pill label="Try-On Model" active={tab === "tryon"} onPress={() => setTab("tryon")} />
          <Pill
            label="Flat-Lay & Details"
            active={tab === "flatlay"}
            onPress={() => setTab("flatlay")}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {tab === "tryon" ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.modelRow}
              >
                {MODEL_OPTIONS.map((m) => (
                  <Pressable
                    key={m.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: modelId === m.id }}
                    onPress={() => setModelId(m.id)}
                    style={[styles.modelChip, modelId === m.id && styles.modelChipActive]}
                  >
                    <Text
                      style={[styles.modelChipText, modelId === m.id && styles.modelChipTextActive]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {modelId === "user:opt_in" ? (
                <Card style={styles.optInCard}>
                  <Ionicons name="shield-checkmark-outline" size={34} color={colors.accent} />
                  <Text style={styles.optInTitle}>Try Clothes On Yourself (Optional)</Text>
                  <Text style={styles.optInBody}>
                    Upload one full-body reference photo in Private Profile settings to see your
                    exact fit and drape. Stay on a Studio Model anytime if you prefer zero personal
                    photos.
                  </Text>
                  <Button
                    variant="secondary"
                    label="Use Studio Model Instead"
                    onPress={() => setModelId("studio:classic_f")}
                  />
                </Card>
              ) : (
                <Card style={styles.stageCard}>
                  <View style={styles.portraitWrap}>
                    {rendering ? (
                      <View style={styles.loadingBox}>
                        <Shimmer style={styles.shimmerPortrait} />
                        <Text style={styles.loadingText}>Dressing Studio Model…</Text>
                      </View>
                    ) : (
                      <Image
                        source={tryOnSource}
                        contentFit="cover"
                        transition={220}
                        accessibilityLabel="Photorealistic outfit try-on preview"
                        style={styles.portrait}
                      />
                    )}
                  </View>
                  <View style={styles.statusStrip}>
                    <Ionicons
                      name={cacheHit ? "flash" : "sparkles"}
                      size={14}
                      color={colors.accent}
                    />
                    <Text style={styles.statusText}>
                      {rendering
                        ? "Calling /v1/try-on…"
                        : cacheHit
                          ? "Loaded from render cache · 0 tokens spent"
                          : "Demo studio lookbook preview · Live VTO connects in Phase 1"}
                    </Text>
                  </View>
                </Card>
              )}
            </>
          ) : (
            <Card style={styles.flatlayCard}>
              <View style={styles.flatlayGrid}>
                {items.map(({ slot, item }) =>
                  item ? (
                    <View key={slot} style={styles.flatlayTile}>
                      <ItemVisual item={item} size={132} />
                      <Text style={styles.tileLabel}>{slot.toUpperCase()}</Text>
                    </View>
                  ) : null,
                )}
              </View>
            </Card>
          )}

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
  subtitle: { fontFamily: fonts.ui, fontSize: 10, letterSpacing: 1.6, color: colors.inkMuted },
  toggleRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  modelRow: { gap: spacing.xs, paddingBottom: 2 },
  modelChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cardSolid,
  },
  modelChipActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  modelChipText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.inkMuted },
  modelChipTextActive: { color: colors.accent },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  stageCard: { padding: spacing.sm, gap: spacing.sm },
  portraitWrap: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: radius.chip,
    overflow: "hidden",
    backgroundColor: colors.bg,
  },
  portrait: { width: "100%", height: "100%" },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  shimmerPortrait: { position: "absolute", inset: 0 },
  loadingText: { fontFamily: fonts.uiMedium, fontSize: fontSizes.sm, color: colors.ink },
  statusStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4,
  },
  statusText: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted },
  optInCard: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl },
  optInTitle: {
    fontFamily: fonts.display,
    fontSize: fontSizes.lg,
    color: colors.ink,
    textAlign: "center",
  },
  optInBody: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.inkMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  flatlayCard: { paddingVertical: spacing.lg },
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
