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
import { resolveItemImage } from "../closet/sampleImages";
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

/** Renders a transparent PNG garment with a subtle studio drop shadow on the linen stage. */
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
        transition={150}
        accessibilityLabel={item.name}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}

/**
 * Zero-Token Outfit Studio (ADR D-06):
 * Replaces slow/failing cloud AI image generators with an instant, 100%-faithful layered
 * transparent-PNG outfit canvas (Indyx / Whering style). Works offline, $0 forever, never fails.
 */
export function LookPreviewModal({ visible, onClose, items, outfitScore, contextLabel }: Props) {
  const [view, setView] = useState<"styled" | "moodboard">("styled");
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
            label="Styled Canvas"
            active={view === "styled"}
            onPress={() => setView("styled")}
          />
          <Pill
            label="Moodboard"
            active={view === "moodboard"}
            onPress={() => setView("moodboard")}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {view === "styled" ? (
            <View style={styles.stageCard}>
              {/* Canvas top toolbar: Tuck toggle + optional Face Harmony portrait */}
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
                        {showFaceCheck ? "Hide selfie" : "Show selfie"}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove saved selfie"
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

              {/* Editorial Linen Stage — True Overlapping Transparent PNG Cut-outs (0 tokens!) */}
              <View style={styles.linenStage}>
                {faceUri && showFaceCheck && (
                  <Pressable onPress={() => void pickFacePhoto(false)} style={styles.faceHalo}>
                    <Image source={{ uri: faceUri }} contentFit="cover" style={styles.faceImg} />
                  </Pressable>
                )}

                {bySlot.dress ? (
                  <View style={styles.dressCanvas}>
                    {bySlot.layer && (
                      <CutoutLayer
                        item={bySlot.layer}
                        width={165}
                        height={185}
                        style={styles.dressLayerPos}
                      />
                    )}
                    <CutoutLayer
                      item={bySlot.dress}
                      width={215}
                      height={275}
                      style={styles.dressMainPos}
                    />
                    {bySlot.shoes && (
                      <CutoutLayer
                        item={bySlot.shoes}
                        width={118}
                        height={92}
                        style={styles.dressShoesPos}
                      />
                    )}
                    {bySlot.bag && (
                      <CutoutLayer item={bySlot.bag} width={98} height={98} style={styles.bagPos} />
                    )}
                    {bySlot.accessory && (
                      <CutoutLayer
                        item={bySlot.accessory}
                        width={76}
                        height={76}
                        style={styles.accPos}
                      />
                    )}
                  </View>
                ) : (
                  <View style={styles.separatesCanvas}>
                    {bySlot.top && (
                      <CutoutLayer
                        item={bySlot.top}
                        width={176}
                        height={180}
                        style={[styles.topPos, { zIndex: tucked ? 2 : 4 }]}
                      />
                    )}
                    {bySlot.layer && (
                      <CutoutLayer
                        item={bySlot.layer}
                        width={172}
                        height={196}
                        style={styles.jacketPos}
                      />
                    )}
                    {bySlot.bottom && (
                      <CutoutLayer
                        item={bySlot.bottom}
                        width={186}
                        height={232}
                        style={[styles.bottomPos, { zIndex: tucked ? 3 : 2 }]}
                      />
                    )}
                    {bySlot.shoes && (
                      <CutoutLayer
                        item={bySlot.shoes}
                        width={126}
                        height={94}
                        style={styles.shoesPos}
                      />
                    )}
                    {bySlot.bag && (
                      <CutoutLayer item={bySlot.bag} width={98} height={98} style={styles.bagPos} />
                    )}
                    {bySlot.accessory && (
                      <CutoutLayer
                        item={bySlot.accessory}
                        width={78}
                        height={78}
                        style={styles.accPos}
                      />
                    )}
                  </View>
                )}

                {outfitScore && (
                  <View style={styles.stageFooter}>
                    <Text style={styles.scorePill}>{outfitScore.score}% match</Text>
                    <Text style={styles.stageWhy} numberOfLines={2}>
                      {outfitScore.reasons[0] ?? "Balanced palette & silhouette"}
                    </Text>
                  </View>
                )}
              </View>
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
  linenStage: { alignItems: "center", paddingTop: spacing.xs },
  faceHalo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: colors.cardSolid,
    marginBottom: -8,
    zIndex: 8,
  },
  faceImg: { width: "100%", height: "100%" },
  cutoutShadow: {
    shadowColor: colors.ink,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  separatesCanvas: {
    width: "100%",
    height: 445,
    alignItems: "center",
    position: "relative",
  },
  topPos: { position: "absolute", top: 6 },
  jacketPos: {
    position: "absolute",
    top: 2,
    right: 6,
    zIndex: 5,
    transform: [{ rotate: "5deg" }],
  },
  bottomPos: { position: "absolute", top: 148 },
  shoesPos: { position: "absolute", bottom: 2, zIndex: 6 },
  dressCanvas: {
    width: "100%",
    height: 410,
    alignItems: "center",
    position: "relative",
  },
  dressMainPos: { position: "absolute", top: 12, zIndex: 3 },
  dressLayerPos: {
    position: "absolute",
    top: 10,
    right: 8,
    zIndex: 4,
    transform: [{ rotate: "6deg" }],
  },
  dressShoesPos: { position: "absolute", bottom: 6, zIndex: 5 },
  bagPos: { position: "absolute", left: 8, top: 170, zIndex: 6 },
  accPos: { position: "absolute", left: 14, top: 44, zIndex: 7 },
  stageFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    width: "100%",
    marginTop: spacing.sm,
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
