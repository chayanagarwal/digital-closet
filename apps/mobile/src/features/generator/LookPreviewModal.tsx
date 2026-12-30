import { Ionicons } from "@expo/vector-icons";
import type { OutfitScore } from "@wardrobe/schemas";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import { Directory, File, Paths } from "expo-file-system";
import { Image } from "expo-image";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow, StylePreference } from "../../db/schema";
import { ItemVisual } from "../closet/ItemCard";
import { swatch } from "../closet/seed";
import type { SlotKey } from "./useGenerator";

interface Props {
  visible: boolean;
  onClose: () => void;
  items: { slot: SlotKey; item?: ItemRow }[];
  outfitScore?: OutfitScore;
  stylePreference?: StylePreference | null;
  contextLabel?: string;
}

/**
 * Clean, Editorial Outfit Studio (Indyx / Whering style — zero broken body overlays, 0 AI tokens):
 * - **Look Board (Default):** Structured, spacious editorial outfit board showing every piece at
 *   true proportions with zero clipping, zero awkward mannequin gaps, and optional private Face
 *   Colour Check medallion right beside the neckline.
 * - **Piece Details:** Full breakdown of every item, tags, optional size/fit notes, and palette.
 */
export function LookPreviewModal({ visible, onClose, items, outfitScore, contextLabel }: Props) {
  const [view, setView] = useState<"board" | "details">("board");
  const [faceUri, setFaceUri] = useState<string | null>(null);
  const [showFace, setShowFace] = useState(true);

  useEffect(() => {
    const f = new File(Paths.document, "profile", "face.jpg");
    if (f.exists) setFaceUri(f.uri);
  }, []);

  const bySlot = useMemo(
    () =>
      Object.fromEntries(items.map((x) => [x.slot, x.item])) as Partial<Record<SlotKey, ItemRow>>,
    [items],
  );
  const palette = [...new Set(items.flatMap((x) => x.item?.colors ?? []))].slice(0, 6);

  const pickFacePhoto = async (useCamera: boolean) => {
    const res = useCamera
      ? await ImagePicker.launchCameraAsync({
          quality: 0.8,
          cameraType: ImagePicker.CameraType.front,
        })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (res.canceled || !res.assets[0]?.uri) return;

    const resized = await manipulateAsync(res.assets[0].uri, [{ resize: { width: 512 } }], {
      compress: 0.85,
      format: SaveFormat.JPEG,
    });
    const dir = new Directory(Paths.document, "profile");
    dir.create({ idempotent: true });
    const dest = new File(dir, "face.jpg");
    if (dest.exists) dest.delete();
    new File(resized.uri).copy(dest);
    setFaceUri(dest.uri);
    setShowFace(true);
  };

  const deleteFacePhoto = () => {
    const f = new File(Paths.document, "profile", "face.jpg");
    if (f.exists) f.delete();
    setFaceUri(null);
  };

  const extras = [bySlot.bag, bySlot.accessory].filter((x): x is ItemRow => Boolean(x));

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
            <Text style={styles.heading}>Outfit Studio</Text>
            {contextLabel ? <Text style={styles.subtitle}>{contextLabel}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close studio" onPress={onClose}>
            <Ionicons name="close" size={26} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.toggleRow}>
          <Pill label="Look Board" active={view === "board"} onPress={() => setView("board")} />
          <Pill
            label="Piece Breakdown"
            active={view === "details"}
            onPress={() => setView("details")}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {view === "board" ? (
            <View style={styles.boardShell}>
              {/* Header strip: Match score + optional Face Colour Check */}
              <View style={styles.boardTopBar}>
                {outfitScore ? (
                  <View style={styles.scoreWrap}>
                    <Text style={styles.scorePill}>{outfitScore.score}% match</Text>
                  </View>
                ) : (
                  <View />
                )}

                {faceUri ? (
                  <View style={styles.faceTools}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowFace((s) => !s)}
                      style={styles.toolBtn}
                    >
                      <Ionicons
                        name={showFace ? "eye-outline" : "eye-off-outline"}
                        size={14}
                        color={colors.accent}
                      />
                      <Text style={styles.toolText}>
                        {showFace ? "Hide selfie" : "Show selfie"}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete saved selfie"
                      onPress={deleteFacePhoto}
                      style={styles.toolIconBtn}
                    >
                      <Ionicons name="trash-outline" size={14} color={colors.inkMuted} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void pickFacePhoto(true)}
                    onLongPress={() => void pickFacePhoto(false)}
                    style={styles.toolBtn}
                  >
                    <Ionicons name="happy-outline" size={14} color={colors.accent} />
                    <Text style={styles.toolText}>Face colour check</Text>
                  </Pressable>
                )}
              </View>

              {/* Optional Face Colour Check strip (shows skin tone directly next to top/dress) */}
              {faceUri && showFace && (
                <Pressable onPress={() => void pickFacePhoto(false)} style={styles.faceStrip}>
                  <Image
                    key={faceUri}
                    source={{ uri: faceUri }}
                    contentFit="cover"
                    style={styles.faceImg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.faceLabel}>Skin-tone & neckline check</Text>
                    <Text style={styles.faceHint}>Private on this phone · tap to change</Text>
                  </View>
                </Pressable>
              )}

              {/* Structured Editorial Outfit Grid — NEVER overlaps awkwardly or distorts */}
              {bySlot.dress ? (
                <View style={styles.dressLayout}>
                  <View style={styles.heroTile}>
                    <ItemVisual item={bySlot.dress} size={200} bg="transparent" />
                    <Text style={styles.tileName} numberOfLines={2}>
                      {bySlot.dress.name}
                    </Text>
                  </View>
                  <View style={styles.sideCol}>
                    {bySlot.layer && (
                      <View style={styles.sideTile}>
                        <ItemVisual item={bySlot.layer} size={104} bg="transparent" />
                        <Text style={styles.sideName} numberOfLines={1}>
                          {bySlot.layer.name}
                        </Text>
                      </View>
                    )}
                    {bySlot.shoes && (
                      <View style={styles.sideTile}>
                        <ItemVisual item={bySlot.shoes} size={104} bg="transparent" />
                        <Text style={styles.sideName} numberOfLines={1}>
                          {bySlot.shoes.name}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.sepLayout}>
                  {/* Upper Row: Top (+ Jacket if on) */}
                  <View style={styles.gridRow}>
                    {bySlot.top && (
                      <View style={styles.gridTile}>
                        <ItemVisual item={bySlot.top} size={136} bg="transparent" />
                        <Text style={styles.tileName} numberOfLines={1}>
                          {bySlot.top.name}
                        </Text>
                      </View>
                    )}
                    {bySlot.layer && (
                      <View style={styles.gridTile}>
                        <ItemVisual item={bySlot.layer} size={136} bg="transparent" />
                        <Text style={styles.tileName} numberOfLines={1}>
                          {bySlot.layer.name}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Lower Row: Bottom + Shoes */}
                  <View style={styles.gridRow}>
                    {bySlot.bottom && (
                      <View style={styles.gridTile}>
                        <ItemVisual item={bySlot.bottom} size={144} bg="transparent" />
                        <Text style={styles.tileName} numberOfLines={1}>
                          {bySlot.bottom.name}
                        </Text>
                      </View>
                    )}
                    {bySlot.shoes && (
                      <View style={styles.gridTile}>
                        <ItemVisual item={bySlot.shoes} size={126} bg="transparent" />
                        <Text style={styles.tileName} numberOfLines={1}>
                          {bySlot.shoes.name}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Extras row: Bag & Accessories */}
              {extras.length > 0 && (
                <View style={styles.gridRow}>
                  {extras.map((ex) => (
                    <View key={ex.id} style={styles.extraTile}>
                      <ItemVisual item={ex} size={92} bg="transparent" />
                      <Text style={styles.sideName} numberOfLines={1}>
                        {ex.name}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Colour Palette strip inside the board */}
              <View style={styles.paletteBar}>
                {palette.map((c) => (
                  <View key={c} style={styles.dotItem}>
                    <View style={[styles.dot, { backgroundColor: swatch([c]) }]} />
                    <Text style={styles.dotLabel}>{c.replace("_", " ")}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Card style={styles.detailsCard}>
              <Text style={styles.sectionTitle}>Every piece in this outfit</Text>
              {items.map(({ slot, item }) =>
                item ? (
                  <View key={item.id} style={styles.breakdownRow}>
                    <ItemVisual item={item} size={64} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.pieceName}>{item.name}</Text>
                      <Text style={styles.breakdownMeta}>
                        {slot} · warmth {item.warmth}/5 · formality {item.formality}/5
                        {item.metadata?.sizeLabel ? ` · size ${item.metadata.sizeLabel}` : ""}
                      </Text>
                    </View>
                  </View>
                ) : null,
              )}
            </Card>
          )}

          {outfitScore && (outfitScore.reasons.length > 0 || outfitScore.warnings.length > 0) && (
            <Card style={styles.detailsCard}>
              <Text style={styles.sectionTitle}>Why this outfit works</Text>
              {outfitScore.reasons.map((r) => (
                <View key={r} style={styles.reasonRow}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={styles.reasonText}>{r}</Text>
                </View>
              ))}
              {outfitScore.warnings.map((w) => (
                <View key={w} style={styles.reasonRow}>
                  <Ionicons name="information-circle" size={16} color={colors.warn} />
                  <Text style={styles.reasonText}>{w}</Text>
                </View>
              ))}
            </Card>
          )}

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
  subtitle: {
    fontFamily: fonts.ui,
    fontSize: 13,
    color: colors.inkMuted,
    textTransform: "capitalize",
  },
  toggleRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  boardShell: {
    backgroundColor: "#EFE7E1",
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.md,
  },
  boardTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scoreWrap: { flexDirection: "row", alignItems: "center" },
  scorePill: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 12,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  faceTools: { flexDirection: "row", alignItems: "center", gap: 6 },
  toolBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.cardSolid,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  toolIconBtn: {
    backgroundColor: colors.cardSolid,
    padding: 6,
    borderRadius: radius.pill,
  },
  toolText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.ink },
  faceStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.chip,
    padding: spacing.sm,
  },
  faceImg: { width: 52, height: 52, borderRadius: 26 },
  faceLabel: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.ink },
  faceHint: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted },
  sepLayout: { gap: spacing.sm },
  dressLayout: { flexDirection: "row", gap: spacing.sm, alignItems: "stretch" },
  heroTile: {
    flex: 1.35,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.chip,
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  sideCol: { flex: 1, gap: spacing.sm, justifyContent: "space-between" },
  sideTile: {
    flex: 1,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.chip,
    padding: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  gridRow: { flexDirection: "row", gap: spacing.sm },
  gridTile: {
    flex: 1,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.chip,
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: 185,
  },
  extraTile: {
    flex: 1,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.chip,
    padding: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  tileName: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.ink, textAlign: "center" },
  sideName: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted, textAlign: "center" },
  paletteBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(42,31,34,0.12)",
  },
  dotItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dotLabel: { fontFamily: fonts.ui, fontSize: 12, color: colors.ink },
  detailsCard: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.uiSemiBold, fontSize: 14, color: colors.ink },
  reasonRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reasonText: { flex: 1, fontFamily: fonts.ui, fontSize: 13, color: colors.ink },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  pieceName: { fontFamily: fonts.uiMedium, fontSize: 14, color: colors.ink },
  breakdownMeta: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: colors.inkMuted,
    textTransform: "capitalize",
  },
});
