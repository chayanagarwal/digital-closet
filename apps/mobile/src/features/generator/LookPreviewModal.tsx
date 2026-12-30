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
import { Directory, File, Paths } from "expo-file-system";
import { Image, type ImageSource } from "expo-image";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ItemRow } from "../../db/schema";
import { requestTryOn } from "../../lib/api";
import { ItemVisual } from "../closet/ItemCard";
import { resolveExactMockTryOn } from "../closet/sampleImages";
import { swatch } from "../closet/seed";
import type { SlotKey } from "./useGenerator";

interface Props {
  visible: boolean;
  onClose: () => void;
  items: { slot: SlotKey; item?: ItemRow }[];
}

type StudioModel = "studio:classic_f" | "studio:menswear" | "user:self";

const MODEL_OPTIONS: { id: StudioModel; label: string }[] = [
  { id: "studio:classic_f", label: "Studio Model A" },
  { id: "studio:menswear", label: "Studio Model B" },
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
 * Photorealistic Try-On Studio & Flat-Lay Preview (docs/TRD.md §6, ADR D-06).
 * Strictly faithful: NEVER displays a model wearing the wrong clothes!
 * - In live Gemini mode (`GEMINI_API_KEY` set), sends exact pixels of every selected garment.
 * - In mock/offline mode, renders a pre-rendered studio photo ONLY on an exact outfit match;
 *   for any custom combo, shows an honest setup card + exact Flat-Lay board.
 */
export function LookPreviewModal({ visible, onClose, items }: Props) {
  const [tab, setTab] = useState<"tryon" | "flatlay">("tryon");
  const [modelId, setModelId] = useState<StudioModel>("studio:classic_f");
  const [selfPhotoUri, setSelfPhotoUri] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [liveUri, setLiveUri] = useState<string | null>(null);
  const localCache = useRef<Map<string, { uri: string; provider: string }>>(new Map());

  useEffect(() => {
    const f = new File(Paths.document, "profile", "self.jpg");
    if (f.exists) setSelfPhotoUri(f.uri);
  }, []);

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
    () => (modelId === "user:self" ? null : resolveExactMockTryOn(itemIds)),
    [modelId, itemIds],
  );

  const pickSelfPhoto = async (useCamera: boolean) => {
    const res = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (res.canceled || !res.assets[0]?.uri) return;

    const resized = await manipulateAsync(res.assets[0].uri, [{ resize: { width: 1024 } }], {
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

  useEffect(() => {
    if (!visible || tab !== "tryon") return;
    if (modelId === "user:self" && !selfPhotoUri) {
      setLiveUri(null);
      return;
    }

    const hit = localCache.current.get(cacheKey);
    if (hit) {
      setLiveUri(hit.uri.startsWith("data:") || hit.uri.startsWith("http") ? hit.uri : null);
      setStatusNote(`Loaded from render cache (${hit.provider}) · 0 tokens`);
      setRendering(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setRendering(true);
      setStatusNote("Calling /v1/try-on…");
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
        if (cancelled) return;
        const isLiveImage = res.imageUri.startsWith("data:") || res.imageUri.startsWith("http");
        if (isLiveImage) {
          localCache.current.set(cacheKey, { uri: res.imageUri, provider: res.provider });
          setLiveUri(res.imageUri);
          setStatusNote(
            res.cacheHit
              ? "Server cache hit (live Gemini) · 0 tokens"
              : "Rendered live via Gemini Virtual Try-On",
          );
        } else {
          setLiveUri(null);
          setStatusNote(
            exactDemoSource
              ? "Exact pre-rendered sample look (mock mode)"
              : "Mock mode · Live Gemini key needed to render custom combinations",
          );
        }
      } catch {
        if (cancelled) return;
        setLiveUri(null);
        setStatusNote(
          exactDemoSource
            ? "Offline · Showing exact pre-rendered sample look"
            : "API offline · Connect live Gemini API to render this custom look",
        );
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, tab, modelId, selfPhotoUri, cacheKey, itemIds, items, exactDemoSource]);

  const matchedPreviewSource: ImageSource | null = liveUri ? { uri: liveUri } : exactDemoSource;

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
            <Text style={styles.subtitle}>FAITHFUL AI TRY-ON · NEVER SHOWS WRONG CLOTHES</Text>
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

              {modelId === "user:self" && !selfPhotoUri ? (
                <Card style={styles.optInCard}>
                  <Ionicons name="shield-checkmark-outline" size={34} color={colors.accent} />
                  <Text style={styles.optInTitle}>Try Clothes On Yourself (Opt-In)</Text>
                  <Text style={styles.optInBody}>
                    Add one full-body reference photo stored privately on your phone. Delete it
                    anytime, or stay on Studio Model A/B with zero personal photos.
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
                      <Text style={styles.loadingText}>Dressing model in your exact pieces…</Text>
                    </View>
                  </View>
                </Card>
              ) : matchedPreviewSource ? (
                <Card style={styles.stageCard}>
                  <View style={styles.portraitWrap}>
                    <Image
                      source={matchedPreviewSource}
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
                  <Ionicons name="key-outline" size={32} color={colors.accent} />
                  <Text style={styles.optInTitle}>Live Gemini Key Needed for Custom Try-On</Text>
                  <Text style={styles.optInBody}>
                    We won&apos;t show a fake photo wearing different clothes. Add your{" "}
                    GEMINI_API_KEY in services/api/.env to render a photorealistic try-on of these
                    exact pieces:
                  </Text>
                  <View style={styles.miniRow}>
                    {items.map(({ slot, item }) =>
                      item ? <ItemVisual key={slot} item={item} size={68} /> : null,
                    )}
                  </View>
                  <Button
                    variant="secondary"
                    label="View Exact Flat-Lay Instead"
                    onPress={() => setTab("flatlay")}
                  />
                  {modelId === "user:self" && selfPhotoUri && (
                    <Pressable onPress={deleteSelfPhoto}>
                      <Text style={[styles.linkText, { color: colors.error }]}>
                        Delete My Saved Photo
                      </Text>
                    </Pressable>
                  )}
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
  miniRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.xs },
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
