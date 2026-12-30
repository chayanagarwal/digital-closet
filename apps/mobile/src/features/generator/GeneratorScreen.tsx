import { Ionicons } from "@expo/vector-icons";
import type { Occasion, TimeOfDay } from "@wardrobe/schemas";
import { Button, Card, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { swatch } from "../closet/seed";
import { useCloset } from "../closet/useCloset";
import { StylePreferenceModal } from "../profile/StylePreferenceModal";
import { useUserPrefs } from "../profile/useUserPrefs";
import { saveOutfitLook, useSavedOutfits } from "../saved/useSavedOutfits";
import { useWeather } from "../weather/useWeather";
import { WeatherSheetModal } from "../weather/WeatherSheetModal";
import { LookPreviewModal } from "./LookPreviewModal";
import { SlotCard } from "./SlotCard";
import { type GeneratorMode, type SlotKey, useGenerator } from "./useGenerator";

const MODES: { key: GeneratorMode; label: string }[] = [
  { key: "separates", label: "Separates" },
  { key: "one_piece", label: "Dress" },
  { key: "layered", label: "Layered" },
];

const OCCASIONS: { key: Occasion; label: string }[] = [
  { key: "casual", label: "Casual" },
  { key: "work", label: "Work" },
  { key: "date", label: "Date" },
  { key: "event", label: "Event" },
  { key: "festive", label: "Festive" },
  { key: "sport", label: "Sport" },
];

const TIMES: { key: TimeOfDay; label: string }[] = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "evening", label: "Evening" },
  { key: "night", label: "Night" },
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
  const { stylePreference, isLoaded } = useUserPrefs();
  const closet = useCloset(stylePreference);
  const { weather, permissionDenied, refreshLive, selectCity, setCustomForecast } = useWeather();
  const { taste } = useSavedOutfits(closet);
  const g = useGenerator(closet, weather, taste);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [prefModalOpen, setPrefModalOpen] = useState(false);
  const [weatherSheetOpen, setWeatherSheetOpen] = useState(false);

  const hasDresses = closet.some((i) => i.category === "dress" || i.category === "traditional");
  const visibleModes = MODES.filter((m) => m.key !== "one_piece" || hasDresses);

  // If user switches to Menswear while in Dress mode, cleanly fall back to Separates.
  useEffect(() => {
    if (g.mode === "one_piece" && !hasDresses) g.setMode("separates");
  }, [g.mode, hasDresses, g.setMode]);

  const prefLabel =
    stylePreference === "menswear"
      ? "Menswear"
      : stylePreference === "womenswear"
        ? "Womenswear"
        : "All Styles";

  const hasCloset = closet.length >= 3;
  const palette = [...new Set(g.activeItems.flatMap((x) => x.item?.colors ?? []))].slice(0, 5);

  const onSaveLook = async () => {
    const itemIds = g.activeItems.map((x) => x.item?.id).filter((id): id is string => Boolean(id));
    if (!itemIds.length) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveOutfitLook({
      itemIds,
      occasion: g.occasion,
      timeOfDay: g.timeOfDay,
      tempC: weather.tempC,
      score: g.outfitScore.score,
      reasons: g.outfitScore.reasons,
    });
    g.markSaved();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.brand}>The Closet Edit</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change wardrobe style preference"
              onPress={() => setPrefModalOpen(true)}
              style={styles.prefBadge}
            >
              <Ionicons
                name={
                  stylePreference === "menswear"
                    ? "man-outline"
                    : stylePreference === "womenswear"
                      ? "woman-outline"
                      : "people-outline"
                }
                size={13}
                color={colors.accent}
              />
              <Text style={styles.prefText}>{prefLabel}</Text>
            </Pressable>
          </View>

          <View style={styles.metaRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Weather and location settings"
              onPress={() => setWeatherSheetOpen(true)}
              style={styles.weatherPill}
            >
              <Ionicons
                name={
                  weather.source === "unavailable"
                    ? "location-outline"
                    : weather.rain
                      ? "rainy-outline"
                      : "partly-sunny-outline"
                }
                size={14}
                color={colors.accent}
              />
              <Text style={styles.weatherText} numberOfLines={1}>
                {weather.source === "loading"
                  ? "Updating local weather…"
                  : weather.tempC !== null
                    ? `${weather.city ? `${weather.city} · ` : ""}${weather.tempC}°C ${weather.condition}`
                    : "Set location for weather"}
              </Text>
              <Ionicons name="chevron-down" size={13} color={colors.inkMuted} />
            </Pressable>

            {hasCloset && (
              <View style={styles.paletteRow} accessibilityLabel="Outfit colour palette">
                {palette.map((c) => (
                  <View key={c} style={[styles.dot, { backgroundColor: swatch([c]) }]} />
                ))}
              </View>
            )}
          </View>
        </View>

        {hasCloset && (
          <View style={styles.contextBlock}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {OCCASIONS.map((o) => (
                <Pill
                  key={o.key}
                  label={o.label}
                  active={g.occasion === o.key}
                  onPress={() => g.setOccasion(o.key)}
                />
              ))}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {TIMES.map((t) => (
                <Pressable
                  key={t.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: g.timeOfDay === t.key }}
                  onPress={() => g.setTimeOfDay(t.key)}
                  style={[styles.subChip, g.timeOfDay === t.key && styles.subChipActive]}
                >
                  <Text
                    style={[styles.subChipText, g.timeOfDay === t.key && styles.subChipTextActive]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              ))}
              <View style={styles.chipDivider} />
              {visibleModes.map((m) => (
                <Pressable
                  key={m.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: g.mode === m.key }}
                  onPress={() => g.setMode(m.key)}
                  style={[styles.subChip, g.mode === m.key && styles.subChipActive]}
                >
                  <Text style={[styles.subChipText, g.mode === m.key && styles.subChipTextActive]}>
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Card style={styles.scoreCard}>
              <View style={styles.scoreHeader}>
                <Text style={styles.scoreBadge}>{g.outfitScore.score}% MATCH</Text>
                <Text style={styles.scoreWhy} numberOfLines={2}>
                  {g.outfitScore.reasons.join(" · ") ||
                    g.outfitScore.warnings[0] ||
                    "Smart match for your current context"}
                </Text>
              </View>
            </Card>
          </View>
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
            label="Next Best Look"
            icon={<Ionicons name="sparkles" size={18} color={colors.onAccent} />}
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
                onPress={() => void onSaveLook()}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                label="Outfit Studio"
                icon={<Ionicons name="layers-outline" size={18} color={colors.accent} />}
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
        outfitScore={g.outfitScore}
        stylePreference={stylePreference}
        contextLabel={`${g.occasion} · ${g.timeOfDay}${weather.tempC !== null ? ` · ${weather.tempC}°C ${weather.condition}` : ""}`}
      />

      <WeatherSheetModal
        visible={weatherSheetOpen}
        weather={weather}
        permissionDenied={permissionDenied}
        onClose={() => setWeatherSheetOpen(false)}
        onUseGps={refreshLive}
        onSelectCity={selectCity}
        onApplyCustom={setCustomForecast}
      />

      <StylePreferenceModal
        visible={prefModalOpen || (isLoaded && stylePreference === null)}
        current={stylePreference}
        allowClose={stylePreference !== null}
        onClose={() => setPrefModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: 180 },
  headerBlock: { gap: 6 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  brand: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  prefBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  prefText: { fontFamily: fonts.uiSemiBold, fontSize: 11, color: colors.accent },
  weatherPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.cardSolid,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
    maxWidth: "74%",
  },
  weatherText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.ink, flexShrink: 1 },
  paletteRow: { flexDirection: "row", gap: 6 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  contextBlock: { gap: spacing.xs },
  chipRow: { gap: spacing.xs, paddingVertical: 2, alignItems: "center" },
  subChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cardSolid,
  },
  subChipActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  subChipText: { fontFamily: fonts.uiMedium, fontSize: 12, color: colors.inkMuted },
  subChipTextActive: { color: colors.accent },
  chipDivider: { width: 1, height: 18, backgroundColor: colors.line, marginHorizontal: 4 },
  scoreCard: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  scoreHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  scoreBadge: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 11,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  scoreWhy: { flex: 1, fontFamily: fonts.ui, fontSize: 12, color: colors.ink },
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
