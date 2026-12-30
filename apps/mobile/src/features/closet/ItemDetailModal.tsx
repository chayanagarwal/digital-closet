import { Ionicons } from "@expo/vector-icons";
import { COLOR_NAMES, PALETTE } from "@wardrobe/schemas";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import { eq } from "drizzle-orm";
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
 * Editable Item Detail + 2-tap Quick Tagger + Progressive Tier-1 Metadata Drawer.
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
  }, [item]);

  if (!item) return null;

  const onSave = async () => {
    const metadata =
      sizeLabel.trim() || brand.trim() || fitNote.trim()
        ? {
            sizeLabel: sizeLabel.trim() || undefined,
            brand: brand.trim() || undefined,
            fitNote: fitNote.trim() || undefined,
          }
        : null;

    const autoName = `${primaryColor.replace("_", " ")} ${category}`;
    await db
      .update(items)
      .set({
        name: name.trim() || autoName.charAt(0).toUpperCase() + autoName.slice(1),
        category,
        colors: [primaryColor, ...item.colors.filter((c) => c !== primaryColor).slice(0, 2)],
        warmth,
        formality,
        metadata,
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
            <ItemVisual item={item} size={180} />
            {item.status === "needs_review" && (
              <Text style={styles.reviewBadge}>
                Pick category & colour below (or leave name blank to auto-name)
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
