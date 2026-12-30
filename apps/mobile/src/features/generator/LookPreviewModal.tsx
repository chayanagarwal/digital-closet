import { Ionicons } from "@expo/vector-icons";
import type { OutfitScore } from "@wardrobe/schemas";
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
import { Directory, File, Paths } from "expo-file-system";
import { Image, type ImageSource } from "expo-image";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow, StylePreference } from "../../db/schema";
import { requestTryOn } from "../../lib/api";
import { ItemVisual } from "../closet/ItemCard";
import { resolveExactMockTryOn } from "../closet/sampleImages";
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

type StudioModel = "studio:classic_f" | "studio:menswear" | "user:self";

const ALL_MODEL_OPTIONS: { id: StudioModel; label: string }[] = [
  { id: "studio:menswear", label: "Male Studio Model" },
  { id: "studio:classic_f", label: "Female Studio Model" },
  { id: "user:self", label: "Your Photo (Opt-In)" },
];

async function readLocalBase64(uri: string | null | undefined): Promise<string | undefined> {
  if (!uri || uri.startsWith("sample:")) return undefined;
  try {
    const f = new File(uri);
    return f.exists ? await f.base64() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Try-On Studio & Styled Board:
 * - Opens straight to the **Try-On Model** using FREE zero-API-key HuggingFace OOTDiffusion
 *   (or Gemini if configured) to dress Studio Model A/B or Your Own Photo in the EXACT outfit!
 * - Caches every rendered look by `(modelId, sorted itemIds)` so re-viewing is instant.
 * - Tab 2 shows the instant Styled Look Board + Match Score + Why It Works breakdown.
 */
export function LookPreviewModal({
  visible,
  onClose,
  items,
  outfitScore,
  stylePreference,
  contextLabel,
}: Props) {
  const defaultModel: StudioModel =
    stylePreference === "menswear" ? "studio:menswear" : "studio:classic_f";
  const modelOptions = useMemo(
    () =>
      stylePreference === "menswear"
        ? ALL_MODEL_OPTIONS.filter((m) => m.id !== "studio:classic_f")
        : stylePreference === "womenswear"
          ? ALL_MODEL_OPTIONS.filter((m) => m.id !== "studio:menswear")
          : ALL_MODEL_OPTIONS,
    [stylePreference],
  );

  const [tab, setTab] = useState<"tryon" | "board">("tryon");
  const [modelId, setModelId] = useState<StudioModel>(defaultModel);
  const [selfPhotoUri, setSelfPhotoUri] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveUri, setLiveUri] = useState<string | null>(null);
  const localCache = useRef<Map<string, { uri: string; provider: string }>>(new Map());

  // Keep studio model aligned when user changes Menswear/Womenswear preference.
  useEffect(() => {
    if (modelId !== "user:self" && modelId !== defaultModel && stylePreference !== "all") {
      setModelId(defaultModel);
    }
  }, [defaultModel, modelId, stylePreference]);

  useEffect(() => {
    const f = new File(Paths.document, "profile", "self.jpg");
    if (f.exists) setSelfPhotoUri(f.uri);
  }, []);

  const bySlot = useMemo(
    () =>
      Object.fromEntries(items.map((x) => [x.slot, x.item])) as Partial<Record<SlotKey, ItemRow>>,
    [items],
  );
  const itemIds = useMemo(
    () => items.map((x) => x.item?.id).filter((id): id is string => Boolean(id)),
    [items],
  );
  const cacheKey = useMemo(
    () => `${modelId}::${[...itemIds].sort().join(",")}`,
    [modelId, itemIds],
  );
  const palette = [...new Set(items.flatMap((x) => x.item?.colors ?? []))].slice(0, 6);
  const exactDemoSource = useMemo(
    () => (modelId === "user:self" ? null : resolveExactMockTryOn(modelId, itemIds)),
    [modelId, itemIds],
  );

  const pickSelfPhoto = async (useCamera: boolean) => {
    const res = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (res.canceled || !res.assets[0]?.uri) return;

    const resized = await manipulateAsync(res.assets[0].uri, [{ resize: { width: 768 } }], {
      compress: 0.85,
      format: SaveFormat.JPEG,
    });
    const dir = new Directory(Paths.document, "profile");
    dir.create({ idempotent: true });
    const dest = new File(dir, "self.jpg");
    if (dest.exists) dest.delete();
    new File(resized.uri).copy(dest);
    localCache.current.clear();
    setSelfPhotoUri(dest.uri);
  };

  const deleteSelfPhoto = () => {
    const f = new File(Paths.document, "profile", "self.jpg");
    if (f.exists) f.delete();
    localCache.current.clear();
    setSelfPhotoUri(null);
    setLiveUri(null);
  };

  const runLiveTryOn = useCallback(async () => {
    if (modelId === "user:self" && !selfPhotoUri) return;
    const hit = localCache.current.get(cacheKey);
    if (hit) {
      setLiveUri(hit.uri);
      setStatusNote(`Loaded from cache (${hit.provider}) · instant`);
      setErrorMsg(null);
      return;
    }

    setRendering(true);
    setErrorMsg(null);
    setStatusNote("Dressing model on free AI GPU (~15–30s)…");
    try {
      const modelImageBase64 =
        modelId === "user:self" ? await readLocalBase64(selfPhotoUri) : undefined;
      const garments = await Promise.all(
        items
          .filter((x): x is { slot: SlotKey; item: ItemRow } => Boolean(x.item))
          .map(async (x) => ({
            slot: x.slot,
            name: x.item.name,
            imageBase64: await readLocalBase64(x.item.imageCutoutUri),
            sampleKey: x.item.imageCutoutUri?.startsWith("sample:")
              ? x.item.imageCutoutUri.replace("sample:", "")
              : undefined,
          })),
      );

      const res = await requestTryOn({ modelId, itemIds, modelImageBase64, garments });
      const isLiveImage = res.imageUri.startsWith("data:") || res.imageUri.startsWith("http");
      if (isLiveImage) {
        localCache.current.set(cacheKey, { uri: res.imageUri, provider: res.provider });
        setLiveUri(res.imageUri);
        setStatusNote(
          res.cacheHit
            ? `Server cache hit (${res.provider}) · $0`
            : `Live AI Try-On (${res.provider}) · exact selected pieces`,
        );
      } else {
        setLiveUri(null);
        setErrorMsg("Free Try-On returned no image — tap Retry or check Styled Board.");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not reach Try-On server";
      setLiveUri(null);
      setErrorMsg(`Free GPU busy or offline (${msg.slice(0, 70)}). Tap Retry!`);
    } finally {
      setRendering(false);
    }
  }, [cacheKey, itemIds, items, modelId, selfPhotoUri]);

  // Auto-run Try-On when modal opens on the Try-On tab (uses cache immediately if already rendered).
  useEffect(() => {
    if (!visible || tab !== "tryon") return;
    if (modelId === "user:self" && !selfPhotoUri) {
      setLiveUri(null);
      return;
    }
    const hit = localCache.current.get(cacheKey);
    if (hit) {
      setLiveUri(hit.uri);
      setStatusNote(`Loaded from cache (${hit.provider}) · instant`);
      setErrorMsg(null);
      return;
    }
    if (exactDemoSource) {
      setLiveUri(null);
      setStatusNote("Exact pre-rendered studio match · instant");
      setErrorMsg(null);
      return;
    }
    void runLiveTryOn();
  }, [visible, tab, modelId, selfPhotoUri, cacheKey, exactDemoSource, runLiveTryOn]);

  const previewSource: ImageSource | null = liveUri ? { uri: liveUri } : exactDemoSource;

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
            <Text style={styles.subtitle}>
              {(contextLabel ?? "FREE LIVE AI TRY-ON · NO API KEY").toUpperCase()}
            </Text>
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
          <Pill
            label="Try-On Model (Free)"
            active={tab === "tryon"}
            onPress={() => setTab("tryon")}
          />
          <Pill label="Styled Board" active={tab === "board"} onPress={() => setTab("board")} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {tab === "tryon" ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.modelRow}
              >
                {modelOptions.map((m) => (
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

              {modelId === "user:self" && !selfPhotoUri ? (
                <Card style={styles.optInCard}>
                  <Ionicons name="shield-checkmark-outline" size={34} color={colors.accent} />
                  <Text style={styles.optInTitle}>Try Clothes On Yourself (Free & Private)</Text>
                  <Text style={styles.optInBody}>
                    Snap or pick one full-body standing photo (facing forward, plain clothes work
                    best). Saved only on your phone — delete anytime!
                  </Text>
                  <Button
                    label="Take Full-Body Photo"
                    icon={<Ionicons name="camera-outline" size={18} color={colors.onAccent} />}
                    onPress={() => pickSelfPhoto(true)}
                  />
                  <Button
                    variant="secondary"
                    label="Pick From Gallery"
                    icon={<Ionicons name="images-outline" size={18} color={colors.accent} />}
                    onPress={() => pickSelfPhoto(false)}
                  />
                </Card>
              ) : rendering ? (
                <Card style={styles.stageCard}>
                  <View style={styles.portraitWrap}>
                    <View style={styles.loadingBox}>
                      <Shimmer style={styles.shimmerPortrait} />
                      <Ionicons name="sparkles" size={28} color={colors.accent} />
                      <Text style={styles.loadingText}>Dressing model in your exact clothes…</Text>
                      <Text style={styles.loadingSub}>
                        Running free Virtual Try-On GPU (~15–30s first time, cached after)
                      </Text>
                    </View>
                  </View>
                </Card>
              ) : previewSource ? (
                <Card style={styles.stageCard}>
                  <View style={styles.portraitWrap}>
                    <Image
                      source={previewSource}
                      contentFit="cover"
                      transition={220}
                      accessibilityLabel="Photorealistic outfit try-on preview"
                      style={styles.portrait}
                    />
                  </View>
                  <View style={styles.statusStrip}>
                    <Ionicons name="sparkles" size={14} color={colors.accent} />
                    <Text style={styles.statusText}>{statusNote}</Text>
                  </View>
                  {modelId === "user:self" && selfPhotoUri && (
                    <View style={styles.selfActions}>
                      <Pressable onPress={() => pickSelfPhoto(false)}>
                        <Text style={styles.linkText}>Change Photo</Text>
                      </Pressable>
                      <Pressable onPress={deleteSelfPhoto}>
                        <Text style={[styles.linkText, { color: colors.error }]}>
                          Delete My Photo
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </Card>
              ) : (
                <Card style={styles.optInCard}>
                  <Ionicons name="cloud-offline-outline" size={32} color={colors.accent} />
                  <Text style={styles.optInTitle}>Ready to Render Try-On</Text>
                  <Text style={styles.optInBody}>
                    {errorMsg ??
                      "Tap below to dress the model in these exact pieces using free AI."}
                  </Text>
                  <Button
                    label="Render Try-On Now"
                    icon={<Ionicons name="sparkles" size={18} color={colors.onAccent} />}
                    onPress={() => void runLiveTryOn()}
                  />
                  <Button
                    variant="secondary"
                    label="View Styled Board"
                    onPress={() => setTab("board")}
                  />
                </Card>
              )}
            </>
          ) : (
            <Card style={styles.boardCard}>
              {outfitScore && (
                <View style={styles.boardScoreRow}>
                  <Text style={styles.scorePill}>{outfitScore.score}% MATCH</Text>
                  <Text style={styles.boardWhy} numberOfLines={2}>
                    {outfitScore.reasons[0] ?? "Balanced combination"}
                  </Text>
                </View>
              )}

              <View style={styles.editorialStage}>
                {bySlot.dress ? (
                  <View style={styles.editorialRow}>
                    <ItemVisual item={bySlot.dress} size={196} />
                    <View style={styles.editorialCol}>
                      {bySlot.layer ? <ItemVisual item={bySlot.layer} size={108} /> : null}
                      {bySlot.shoes ? <ItemVisual item={bySlot.shoes} size={104} /> : null}
                      {bySlot.bag ? <ItemVisual item={bySlot.bag} size={86} /> : null}
                      {bySlot.accessory ? <ItemVisual item={bySlot.accessory} size={76} /> : null}
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.editorialRow}>
                      {bySlot.top ? <ItemVisual item={bySlot.top} size={146} /> : null}
                      {bySlot.layer ? <ItemVisual item={bySlot.layer} size={146} /> : null}
                    </View>
                    <View style={styles.editorialRow}>
                      {bySlot.bottom ? <ItemVisual item={bySlot.bottom} size={156} /> : null}
                      <View style={styles.editorialCol}>
                        {bySlot.shoes ? <ItemVisual item={bySlot.shoes} size={110} /> : null}
                        {bySlot.bag ? <ItemVisual item={bySlot.bag} size={88} /> : null}
                        {bySlot.accessory ? <ItemVisual item={bySlot.accessory} size={74} /> : null}
                      </View>
                    </View>
                  </>
                )}
              </View>

              {outfitScore && outfitScore.reasons.length > 0 && (
                <View style={styles.reasonsList}>
                  {outfitScore.reasons.map((r) => (
                    <View key={r} style={styles.reasonItem}>
                      <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                      <Text style={styles.reasonText}>{r}</Text>
                    </View>
                  ))}
                  {outfitScore.warnings.map((w) => (
                    <View key={w} style={styles.reasonItem}>
                      <Ionicons name="information-circle" size={15} color={colors.warn} />
                      <Text style={styles.reasonText}>{w}</Text>
                    </View>
                  ))}
                </View>
              )}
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
  subtitle: { fontFamily: fonts.ui, fontSize: 10, letterSpacing: 1.5, color: colors.inkMuted },
  toggleRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  boardCard: { gap: spacing.md },
  boardScoreRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  scorePill: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  boardWhy: { flex: 1, fontFamily: fonts.uiMedium, fontSize: 13, color: colors.ink },
  editorialStage: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  editorialRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  editorialCol: { alignItems: "center", gap: spacing.sm },
  reasonsList: {
    gap: 6,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  reasonItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  reasonText: { fontFamily: fonts.ui, fontSize: 12, color: colors.ink },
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
  stageCard: { padding: spacing.sm, gap: spacing.sm },
  portraitWrap: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: radius.chip,
    overflow: "hidden",
    backgroundColor: colors.bg,
  },
  portrait: { width: "100%", height: "100%" },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  shimmerPortrait: { position: "absolute", inset: 0 },
  loadingText: {
    fontFamily: fonts.uiSemiBold,
    fontSize: fontSizes.md,
    color: colors.ink,
    textAlign: "center",
  },
  loadingSub: { fontFamily: fonts.ui, fontSize: 12, color: colors.inkMuted, textAlign: "center" },
  statusStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
  },
  statusText: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted, textAlign: "center" },
  selfActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingBottom: spacing.xs,
  },
  linkText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.accent },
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
