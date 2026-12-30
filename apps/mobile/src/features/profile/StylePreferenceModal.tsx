import { Ionicons } from "@expo/vector-icons";
import { Card, colors, fontSizes, fonts, radius, spacing } from "@wardrobe/ui";
import * as Haptics from "expo-haptics";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { StylePreference } from "../../db/schema";
import { setStylePreference } from "./useUserPrefs";

const CHOICES: {
  key: StylePreference;
  title: string;
  desc: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}[] = [
  {
    key: "menswear",
    title: "Menswear",
    desc: "Shirts, tees, trousers, jeans, jackets, sneakers & boots · Male Studio Model",
    icon: "man-outline",
  },
  {
    key: "womenswear",
    title: "Womenswear",
    desc: "Tops, bottoms, dresses, jackets, heels, sneakers & bags · Female Studio Model",
    icon: "woman-outline",
  },
  {
    key: "all",
    title: "All / Unisex Styles",
    desc: "Show every garment category & both studio models",
    icon: "people-outline",
  },
];

/**
 * Clean 1-tap wardrobe preference picker (shown on first launch & anytime from the top header).
 * Ensures the closet, generator archetypes, and default Try-On model match the user.
 */
export function StylePreferenceModal({
  visible,
  current,
  allowClose,
  onClose,
}: {
  visible: boolean;
  current: StylePreference | null;
  allowClose: boolean;
  onClose: () => void;
}) {
  const pick = async (pref: StylePreference) => {
    Haptics.selectionAsync();
    await setStylePreference(pref);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={allowClose ? onClose : undefined}
    >
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.center}>
          <Card style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>Choose Your Wardrobe</Text>
              {allowClose && (
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
                  <Ionicons name="close" size={24} color={colors.ink} />
                </Pressable>
              )}
            </View>
            <Text style={styles.sub}>
              Filters sample clothes, outfit styles, and your default Try-On model. Anything you
              scan with your camera always appears in your closet.
            </Text>

            <View style={styles.list}>
              {CHOICES.map((c) => {
                const active = current === c.key;
                return (
                  <Pressable
                    key={c.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => void pick(c.key)}
                    style={[styles.option, active && styles.optionActive]}
                  >
                    <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
                      <Ionicons
                        name={c.icon}
                        size={22}
                        color={active ? colors.onAccent : colors.accent}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optTitle}>{c.title}</Text>
                      <Text style={styles.optDesc}>{c.desc}</Text>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={22} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(42,31,34,0.55)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  center: { width: "100%" },
  sheet: { gap: spacing.md, padding: spacing.xl },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  sub: { fontFamily: fonts.ui, fontSize: fontSizes.sm, color: colors.inkMuted, lineHeight: 20 },
  list: { gap: spacing.sm },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.chip,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.bg,
  },
  optionActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapActive: { backgroundColor: colors.accent },
  optTitle: { fontFamily: fonts.uiSemiBold, fontSize: fontSizes.md, color: colors.ink },
  optDesc: { fontFamily: fonts.ui, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
});
