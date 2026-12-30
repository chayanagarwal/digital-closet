import { Ionicons } from "@expo/vector-icons";
import { Button, Card, colors, fontSizes, fonts, radius, spacing } from "@wardrobe/ui";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type CityResult, searchWeatherCities, type WeatherState } from "./useWeather";

interface Props {
  visible: boolean;
  weather: WeatherState;
  permissionDenied: boolean;
  onClose: () => void;
  onUseGps: () => Promise<void>;
  onSelectCity: (city: CityResult) => Promise<void>;
  onApplyCustom: (tempC: number, rain: boolean) => void;
}

/**
 * Dedicated Weather Context Sheet:
 * 1. Live GPS weather (default, real-time via Open-Meteo)
 * 2. Search any city (great for travel packing or when GPS is off)
 * 3. Deliberate custom temperature / rain override (never a random cycling toggle)
 */
export function WeatherSheetModal({
  visible,
  weather,
  permissionDenied,
  onClose,
  onUseGps,
  onSelectCity,
  onApplyCustom,
}: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [customTemp, setCustomTemp] = useState(weather.tempC ?? 22);
  const [customRain, setCustomRain] = useState(weather.rain);
  const [busyGps, setBusyGps] = useState(false);

  useEffect(() => {
    if (visible) {
      setCustomTemp(weather.tempC ?? 22);
      setCustomRain(weather.rain);
    }
  }, [visible, weather.tempC, weather.rain]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const list = await searchWeatherCities(q);
        if (!cancelled) setResults(list);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 320);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  const handleGps = async () => {
    setBusyGps(true);
    try {
      await onUseGps();
      onClose();
    } finally {
      setBusyGps(false);
    }
  };

  const handlePickCity = async (c: CityResult) => {
    await onSelectCity(c);
    setQuery("");
    setResults([]);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>Weather & Climate</Text>
            <Text style={styles.sub}>Used to match fabric warmth and rain layers</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
            <Ionicons name="close" size={26} color={colors.ink} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* 1. Live GPS Weather */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="navigate-outline" size={18} color={colors.accent} />
              <Text style={styles.cardTitle}>Live Location</Text>
              {weather.source === "gps" && <Text style={styles.activeTag}>ACTIVE</Text>}
            </View>
            <Text style={styles.cardDesc}>
              {weather.source === "gps" && weather.tempC !== null
                ? `${weather.city} · ${weather.tempC}°C ${weather.condition}`
                : permissionDenied
                  ? "Location permission is off. Allow location or search your city below."
                  : "Automatically detects local temperature and rain from Open-Meteo."}
            </Text>
            <Button
              variant={weather.source === "gps" ? "secondary" : "primary"}
              label={busyGps ? "Updating…" : "Use My Current Location"}
              icon={
                <Ionicons
                  name="locate-outline"
                  size={16}
                  color={weather.source === "gps" ? colors.accent : colors.onAccent}
                />
              }
              onPress={() => void handleGps()}
            />
          </Card>

          {/* 2. Search Any City (Travel / Manual City) */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="earth-outline" size={18} color={colors.accent} />
              <Text style={styles.cardTitle}>Check Another City</Text>
              {weather.source === "city" && <Text style={styles.activeTag}>{weather.city}</Text>}
            </View>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={16} color={colors.inkMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search city (e.g. Sydney, Tokyo, London)…"
                placeholderTextColor={colors.inkMuted}
                returnKeyType="search"
                style={styles.searchInput}
              />
              {searching && <ActivityIndicator size="small" color={colors.accent} />}
            </View>

            {results.length > 0 && (
              <View style={styles.resultsList}>
                {results.map((c) => (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    onPress={() => void handlePickCity(c)}
                    style={styles.cityRow}
                  >
                    <Ionicons name="location-outline" size={15} color={colors.accent} />
                    <Text style={styles.cityText} numberOfLines={1}>
                      {c.name}
                      {c.region ? `, ${c.region}` : ""}
                      {c.country ? ` · ${c.country}` : ""}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </Card>

          {/* 3. Deliberate Custom Override */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="options-outline" size={18} color={colors.accent} />
              <Text style={styles.cardTitle}>Custom Forecast Override</Text>
              {weather.source === "custom" && <Text style={styles.activeTag}>ACTIVE</Text>}
            </View>
            <Text style={styles.cardDesc}>
              Planning for an air-conditioned venue or a sudden evening chill? Set exact conditions.
            </Text>

            <View style={styles.stepperRow}>
              <Text style={styles.rowLabel}>Temperature</Text>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Decrease temperature"
                  onPress={() => setCustomTemp((t) => Math.max(-10, t - 2))}
                  style={styles.stepBtn}
                >
                  <Ionicons name="remove" size={18} color={colors.ink} />
                </Pressable>
                <Text style={styles.tempValue}>{customTemp}°C</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Increase temperature"
                  onPress={() => setCustomTemp((t) => Math.min(45, t + 2))}
                  style={styles.stepBtn}
                >
                  <Ionicons name="add" size={18} color={colors.ink} />
                </Pressable>
              </View>
            </View>

            <View style={styles.stepperRow}>
              <Text style={styles.rowLabel}>Rain / Wet Weather</Text>
              <Switch
                accessibilityLabel="Rain expected"
                value={customRain}
                onValueChange={setCustomRain}
                trackColor={{ true: colors.accent, false: colors.line }}
              />
            </View>

            <Button
              variant="secondary"
              label={`Apply ${customTemp}°C${customRain ? " · Rain" : ""}`}
              onPress={() => {
                onApplyCustom(customTemp, customRain);
                onClose();
              }}
            />
          </Card>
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
    alignItems: "flex-start",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  heading: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  sub: { fontFamily: fonts.ui, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { gap: spacing.sm },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardTitle: {
    flex: 1,
    fontFamily: fonts.uiSemiBold,
    fontSize: fontSizes.sm,
    color: colors.ink,
  },
  activeTag: {
    fontFamily: fonts.uiSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  cardDesc: { fontFamily: fonts.ui, fontSize: 13, color: colors.inkMuted, lineHeight: 19 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.bg,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.ink,
    padding: 0,
  },
  resultsList: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: spacing.xs,
    gap: 2,
  },
  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 4,
  },
  cityText: { flex: 1, fontFamily: fonts.uiMedium, fontSize: 13, color: colors.ink },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  rowLabel: { fontFamily: fonts.uiMedium, fontSize: fontSizes.sm, color: colors.ink },
  stepper: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  tempValue: {
    fontFamily: fonts.display,
    fontSize: fontSizes.md,
    color: colors.ink,
    minWidth: 52,
    textAlign: "center",
  },
});
