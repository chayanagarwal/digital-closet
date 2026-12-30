import { Ionicons } from "@expo/vector-icons";
import type { OutfitScore } from "@wardrobe/schemas";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import { Directory, File, Paths } from "expo-file-system";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow, StylePreference } from "../../db/schema";
import { ItemVisual } from "../closet/ItemCard";
import { MANNEQUINS, resolveItemImage } from "../closet/sampleImages";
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

/** Anatomical stage height (px). Anchors match measured ruler % on male.png & female.png. */
const STAGE_H = 470;
const pct = (p: number) => Math.round((STAGE_H * p) / 100);

function CutoutLayer({
  item,
  width,
  height,
  style,
}: {
  item: ItemRow;
  width: number;
  height: number;
  style?: object;
}) {
  const src = resolveItemImage(item.imageCutoutUri);
  if (!src) return null;
  return (
    <View style={[styles.cutoutShadow, { width, height }, style]} pointerEvents="none">
      <Image
        source={src}
        contentFit="contain"
        transition={140}
        accessibilityLabel={item.name}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}

/**
 * Zero-Token Outfit Studio (ADR D-06):
 * - **Mannequin (Default):** Drapes your transparent PNG cut-outs directly onto a sculpted
 *   boutique mannequin (Male or Female matching your wardrobe preference) — $0, <16ms, offline!
 * - **Flat Canvas:** Clean overlapping editorial layout without mannequin body.
 * - **Moodboard:** Individual piece grid + Match Score + Why It Works + Palette.
 * - **Optional Face Check:** Sits neatly over the mannequin head for instant skin-tone check.
 */
export function LookPreviewModal({
  visible,
  onClose,
  items,
  outfitScore,
  stylePreference,
  contextLabel,
}: Props) {
  const [view, setView] = useState<"mannequin" | "canvas" | "moodboard">("mannequin");
  const [tucked, setTucked] = useState(true);
  const [showFaceCheck, setShowFaceCheck] = useState(true);
  const [faceUri, setFaceUri] = useState<string | null>(null);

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

  // Pick sculpted mannequin matching user preference (or female when trying a dress in All mode).
  const mannequinGender =
    stylePreference === "menswear"
      ? "male"
      : stylePreference === "womenswear" || bySlot.dress
        ? "female"
        : "male";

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
    setShowFaceCheck(true);
  };

  const deleteFacePhoto = () => {
    const f = new File(Paths.document, "profile", "face.jpg");
    if (f.exists) f.delete();
    setFaceUri(null);
  };

  const dressHeight =
    bySlot.dress?.subcategory === "gown" || bySlot.dress?.subcategory === "maxi"
      ? pct(76)
      : bySlot.dress?.subcategory === "mini"
        ? pct(46)
        : pct(61);

  const isLongCoat = bySlot.layer?.subcategory === "coat";
  const isMannequin = view === "mannequin";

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
          <Pill
            label="Mannequin"
            active={view === "mannequin"}
            onPress={() => setView("mannequin")}
          />
          <Pill label="Flat Canvas" active={view === "canvas"} onPress={() => setView("canvas")} />
          <Pill
            label="Moodboard"
            active={view === "moodboard"}
            onPress={() => setView("moodboard")}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {view !== "moodboard" ? (
            <View style={styles.stageCard}>
              <View style={styles.canvasToolbar}>
                {!bySlot.dress && bySlot.top && bySlot.bottom ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync();
                      setTucked((t) => !t);
                    }}
                    style={styles.toolBtn}
                  >
                    <Ionicons name="swap-vertical-outline" size={14} color={colors.accent} />
                    <Text style={styles.toolBtnText}>{tucked ? "Tucked in" : "Untucked"}</Text>
                  </Pressable>
                ) : (
                  <View />
                )}

                {faceUri ? (
                  <View style={styles.faceTools}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowFaceCheck((s) => !s)}
                      style={styles.toolBtn}
                    >
                      <Ionicons
                        name={showFaceCheck ? "eye-outline" : "eye-off-outline"}
                        size={14}
                        color={colors.accent}
                      />
                      <Text style={styles.toolBtnText}>
                        {showFaceCheck ? "Hide face" : "Show face"}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove saved face photo"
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
                    <Text style={styles.toolBtnText}>Add face check</Text>
                  </Pressable>
                )}
              </View>

              {/* Sculpted Boutique Mannequin OR Clean Layered Canvas — 0 tokens, <16ms */}
              <View style={[styles.stage, { height: STAGE_H }]}>
                {isMannequin && (
                  <Image
                    source={MANNEQUINS[mannequinGender]}
                    contentFit="contain"
                    accessibilityLabel={`${mannequinGender} studio mannequin`}
                    style={styles.mannequinBase}
                  />
                )}

                {faceUri && showFaceCheck && (
                  <Pressable
                    onPress={() => void pickFacePhoto(false)}
                    style={[styles.faceHalo, { top: isMannequin ? pct(1) : pct(2) }]}
                  >
                    <Image source={{ uri: faceUri }} contentFit="cover" style={styles.faceImg} />
                  </Pressable>
                )}

                {bySlot.dress ? (
                  <>
                    <CutoutLayer
                      item={bySlot.dress}
                      width={isMannequin ? 220 : 230}
                      height={dressHeight}
                      style={{ position: "absolute", top: pct(16), zIndex: 3 }}
                    />
                    {bySlot.layer && (
                      <CutoutLayer
                        item={bySlot.layer}
                        width={isMannequin ? 168 : 172}
                        height={isLongCoat ? pct(50) : pct(36)}
                        style={
                          isMannequin
                            ? { position: "absolute", top: pct(15), zIndex: 4 }
                            : styles.drapedJacketCanvas
                        }
                      />
                    )}
                    {bySlot.shoes && (
                      <CutoutLayer
                        item={bySlot.shoes}
                        width={106}
                        height={68}
                        style={{ position: "absolute", top: pct(86), zIndex: 5 }}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {bySlot.top && (
                      <CutoutLayer
                        item={bySlot.top}
                        width={isMannequin ? 168 : 178}
                        height={pct(33)}
                        style={{
                          position: "absolute",
                          top: pct(16),
                          zIndex: tucked ? 2 : 4,
                        }}
                      />
                    )}
                    {bySlot.bottom && (
                      <CutoutLayer
                        item={bySlot.bottom}
                        width={isMannequin ? 172 : 186}
                        height={pct(52)}
                        style={{
                          position: "absolute",
                          top: pct(42),
                          zIndex: tucked ? 3 : 2,
                        }}
                      />
                    )}
                    {bySlot.layer && (
                      <CutoutLayer
                        item={bySlot.layer}
                        width={isMannequin ? 182 : 176}
                        height={isLongCoat ? pct(52) : pct(38)}
                        style={
                          isMannequin
                            ? { position: "absolute", top: pct(15), zIndex: 5 }
                            : styles.drapedJacketCanvas
                        }
                      />
                    )}
                    {bySlot.shoes && (
                      <CutoutLayer
                        item={bySlot.shoes}
                        width={112}
                        height={72}
                        style={{ position: "absolute", top: pct(86), zIndex: 6 }}
                      />
                    )}
                  </>
                )}

                {bySlot.bag && (
                  <CutoutLayer
                    item={bySlot.bag}
                    width={86}
                    height={86}
                    style={{ position: "absolute", left: 10, top: pct(46), zIndex: 7 }}
                  />
                )}
                {bySlot.accessory && (
                  <CutoutLayer
                    item={bySlot.accessory}
                    width={68}
                    height={68}
                    style={{ position: "absolute", right: 14, top: pct(10), zIndex: 7 }}
                  />
                )}
              </View>

              {outfitScore && (
                <View style={styles.stageFooter}>
                  <Text style={styles.scorePill}>{outfitScore.score}% match</Text>
                  <Text style={styles.stageWhy} numberOfLines={2}>
                    {outfitScore.reasons[0] ?? "Balanced palette & silhouette"}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Card style={styles.moodCard}>
              <View style={styles.moodGrid}>
                {items.map(({ slot, item }) =>
                  item ? (
                    <View key={slot} style={styles.moodTile}>
                      <ItemVisual item={item} size={132} />
                      <Text style={styles.moodName} numberOfLines={1}>
                        {item.name}
                      </Text>
                    </View>
                  ) : null,
                )}
              </View>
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

          <Card style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>Colour palette</Text>
            <View style={styles.dots}>
              {palette.map((c) => (
                <View key={c} style={styles.dotItem}>
                  <View style={[styles.dot, { backgroundColor: swatch([c]) }]} />
                  <Text style={styles.dotLabel}>{c.replace("_", " ")}</Text>
                </View>
              ))}
            </View>

            <Text style={[styles.sectionTitle, { marginTop: spacing.md }]}>
              Pieces in this look
            </Text>
            {items.map(({ slot, item }) =>
              item ? (
                <View key={slot} style={styles.pieceRow}>
                  <Text style={styles.pieceSlot}>{slot}</Text>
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
  stageCard: {
    backgroundColor: "#EFE7E1",
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  canvasToolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  toolBtnText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.ink },
  stage: {
    width: "100%",
    alignItems: "center",
    position: "relative",
  },
  mannequinBase: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 195,
    zIndex: 1,
    opacity: 0.92,
  },
  faceHalo: {
    position: "absolute",
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: colors.cardSolid,
    zIndex: 9,
  },
  faceImg: { width: "100%", height: "100%" },
  cutoutShadow: {
    shadowColor: colors.ink,
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
  },
  drapedJacketCanvas: {
    position: "absolute",
    top: pct(14),
    right: 6,
    zIndex: 5,
    transform: [{ rotate: "5deg" }],
  },
  stageFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    width: "100%",
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(42,31,34,0.12)",
  },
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
  stageWhy: { flex: 1, fontFamily: fonts.uiMedium, fontSize: 12, color: colors.ink },
  moodCard: { paddingVertical: spacing.lg },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.md,
  },
  moodTile: { width: 140, alignItems: "center", gap: 4 },
  moodName: { fontFamily: fonts.ui, fontSize: 12, color: colors.inkMuted, textAlign: "center" },
  detailsCard: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.uiSemiBold, fontSize: 14, color: colors.ink },
  reasonRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reasonText: { flex: 1, fontFamily: fonts.ui, fontSize: 13, color: colors.ink },
  dots: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  dotItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dotLabel: { fontFamily: fonts.ui, fontSize: 13, color: colors.ink },
  pieceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  pieceSlot: {
    fontFamily: fonts.uiMedium,
    fontSize: 13,
    color: colors.inkMuted,
    textTransform: "capitalize",
  },
  pieceName: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.ink },
});
