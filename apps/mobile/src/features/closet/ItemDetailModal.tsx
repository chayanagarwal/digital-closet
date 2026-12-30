import { Ionicons } from "@expo/vector-icons";
import { COLOR_NAMES, PALETTE } from "@wardrobe/schemas";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import { eq } from "drizzle-orm";
import { Directory, File, Paths } from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../db/client";
import { type ItemRow, items } from "../../db/schema";
import { ItemVisual } from "./ItemCard";

const EDIT_CATEGORIES = [
  "top",
  "bottom",
  "dress",
  "outerwear",
  "shoes",
  "bag",
  "jewellery",
  "accessory",
  "traditional",
] as const;

interface Props {
  item: ItemRow | null;
  onClose: () => void;
}

/**
 * Editable Item Detail + 2-tap Quick Tagger + Photo Repair Controls (Rotate 90° & Original/Cutout).
 * Any edit sets `userEdited = true` so background AI jobs never overwrite user changes.
 */
export function ItemDetailModal({ item, onClose }: Props) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("top");
  const [primaryColor, setPrimaryColor] = useState("black");
  const [warmth, setWarmth] = useState(2);
  const [formality, setFormality] = useState(2);
  const [sizeLabel, setSizeLabel] = useState("");
  const [brand, setBrand] = useState("");
  const [fitNote, setFitNote] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    if (!item) return;
    setName(item.name.startsWith("My scanned item") ? "" : item.name);
    setCategory(item.category);
    setPrimaryColor(item.colors[0] ?? "black");
    setWarmth(item.warmth);
    setFormality(item.formality);
    setSizeLabel(item.metadata?.sizeLabel ?? "");
    setBrand(item.metadata?.brand ?? "");
    setFitNote(item.metadata?.fitNote ?? "");
    setPhotoUri(item.imageCutoutUri ?? null);
  }, [item]);

  if (!item) return null;

  const originalUri = item.metadata?.originalUri;
  const cutoutUri = item.metadata?.cutoutUri;
  const isLocalScan = typeof photoUri === "string" && photoUri.startsWith("file://");
  const showingOriginal = Boolean(originalUri && photoUri === originalUri);
  const canToggleCutout = Boolean(originalUri && cutoutUri && originalUri !== cutoutUri);

  const onRotate = async () => {
    if (!isLocalScan || !photoUri || rotating) return;
    setRotating(true);
    try {
      const isPng = photoUri.toLowerCase().endsWith(".png");
      const out = await manipulateAsync(photoUri, [{ rotate: 90 }], {
        format: isPng ? SaveFormat.PNG : SaveFormat.JPEG,
        compress: 0.9,
      });
      const scansDir = new Directory(Paths.document, "scans");
      scansDir.create({ idempotent: true });
      const ext = isPng ? "png" : "jpg";
      const dest = new File(scansDir, `${item.id}-rot-${Date.now()}.${ext}`);
      new File(out.uri).copy(dest);
      setPhotoUri(dest.uri);
    } finally {
      setRotating(false);
    }
  };

  const onToggleCutout = () => {
    if (!canToggleCutout) return;
    setPhotoUri(showingOriginal ? (cutoutUri ?? photoUri) : (originalUri ?? photoUri));
  };

  const onSave = async () => {
    const nextMeta = {
      ...item.metadata,
      sizeLabel: sizeLabel.trim() || undefined,
      brand: brand.trim() || undefined,
      fitNote: fitNote.trim() || undefined,
    };
    const hasMeta = Object.values(nextMeta).some((v) => v !== undefined);

    const autoName = `${primaryColor.replace("_", " ")} ${category}`;
    await db
      .update(items)
      .set({
        name: name.trim() || autoName.charAt(0).toUpperCase() + autoName.slice(1),
        category,
        imageCutoutUri: photoUri ?? item.imageCutoutUri,
        colors: [primaryColor, ...item.colors.filter((c) => c !== primaryColor).slice(0, 2)],
        warmth,
        formality,
        metadata: hasMeta ? nextMeta : null,
        status: "tagged",
        userEdited: true,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(items.id, item.id));
    onClose();
  };

  const onDelete = async () => {
    await db
      .update(items)
      .set({ deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(eq(items.id, item.id));
    onClose();
  };

  const previewItem = { ...item, imageCutoutUri: photoUri };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.heading}>Item Details</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
            <Ionicons name="close" size={26} color={colors.ink} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card style={styles.heroCard}>
            <ItemVisual item={previewItem} size={188} />

            {isLocalScan && (
              <View style={styles.photoTools}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Rotate photo 90 degrees"
                  disabled={rotating}
                  onPress={() => void onRotate()}
                  style={styles.toolChip}
                >
                  <Ionicons name="refresh-outline" size={14} color={colors.ink} />
                  <Text style={styles.toolChipText}>{rotating ? "Rotating…" : "Rotate 90°"}</Text>
                </Pressable>

                {canToggleCutout && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showingOriginal ? "Use clean cutout" : "Use original photo"}
                    onPress={onToggleCutout}
                    style={styles.toolChip}
                  >
                    <Ionicons
                      name={showingOriginal ? "sparkles-outline" : "image-outline"}
                      size={14}
                      color={colors.accent}
                    />
                    <Text style={[styles.toolChipText, { color: colors.accent }]}>
                      {showingOriginal ? "Use Cut-out" : "Use Original"}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {item.metadata?.cutoutQuality === "skipped_cluttered" && (
              <Text style={styles.qualityNote}>
                Busy background detected — kept your original photo so nothing got clipped.
              </Text>
            )}
            {item.metadata?.cutoutQuality === "skipped_tiny" && (
              <Text style={styles.qualityNote}>
                Item looked small in frame — kept original photo. Re-shoot closer for a clean
                cut-out.
              </Text>
            )}
            {item.status === "needs_review" && (
              <Text style={styles.reviewBadge}>
                Colour auto-detected — confirm category below (name auto-fills if blank)
              </Text>
            )}
          </Card>

          <Card style={styles.section}>
            <Text style={styles.label}>NAME</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Optional — e.g. Navy linen shirt"
              placeholderTextColor={colors.inkMuted}
              style={styles.input}
            />

            <Text style={styles.label}>CATEGORY</Text>
            <View style={styles.chips}>
              {EDIT_CATEGORIES.map((c) => (
                <Pill key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>

            <Text style={styles.label}>PRIMARY COLOUR</Text>
            <View style={styles.colorGrid}>
              {COLOR_NAMES.map((c) => {
                const selected = primaryColor === c;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    accessibilityLabel={c.replace("_", " ")}
                    accessibilityState={{ selected }}
                    onPress={() => setPrimaryColor(c)}
                    style={[
                      styles.colorDot,
                      { backgroundColor: PALETTE[c] },
                      selected && styles.colorDotSelected,
                    ]}
                  />
                );
              })}
            </View>

            <Text style={styles.label}>WARMTH (1 LIGHT · 5 HEAVY)</Text>
            <View style={styles.chips}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pill key={n} label={`${n}`} active={warmth === n} onPress={() => setWarmth(n)} />
              ))}
            </View>

            <Text style={styles.label}>FORMALITY (1 CASUAL · 5 FORMAL)</Text>
            <View style={styles.chips}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pill
                  key={n}
                  label={`${n}`}
                  active={formality === n}
                  onPress={() => setFormality(n)}
                />
              ))}
            </View>
          </Card>

          <Card style={styles.section}>
            <Text style={styles.label}>OPTIONAL FIT & DETAILS (NEVER REQUIRED)</Text>
            <View style={styles.metaRow}>
              <TextInput
                value={sizeLabel}
                onChangeText={setSizeLabel}
                placeholder="Size (S / M / 32)"
                placeholderTextColor={colors.inkMuted}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={brand}
                onChangeText={setBrand}
                placeholder="Brand"
                placeholderTextColor={colors.inkMuted}
                style={[styles.input, { flex: 1 }]}
              />
            </View>
            <TextInput
              value={fitNote}
              onChangeText={setFitNote}
              placeholder="Fit note (e.g. Oversized, High-rise, Cropped)"
              placeholderTextColor={colors.inkMuted}
              style={styles.input}
            />
          </Card>

          <Button label="Save Changes" onPress={() => void onSave()} />
          <Button variant="ghost" label="Delete Item" onPress={() => void onDelete()} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  heading: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  heroCard: { alignItems: "center", gap: spacing.sm },
  photoTools: { flexDirection: "row", gap: spacing.sm, marginTop: 2 },
  toolChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
  },
  toolChipText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.ink },
  qualityNote: {
    fontFamily: fonts.ui,
    fontSize: 12,
    color: colors.inkMuted,
    textAlign: "center",
  },
  reviewBadge: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    color: colors.warn,
    textAlign: "center",
  },
  section: { gap: spacing.sm },
  label: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.inkMuted,
    marginTop: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 4 },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  colorDotSelected: { borderWidth: 3, borderColor: colors.accent, transform: [{ scale: 1.12 }] },
  metaRow: { flexDirection: "row", gap: spacing.sm },
});
