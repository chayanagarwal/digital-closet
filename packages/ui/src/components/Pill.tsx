import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fontSizes, fonts, radius, spacing } from "../tokens";

export function Pill({
  label,
  active = false,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.base, active ? styles.active : styles.idle]}
    >
      <Text style={[styles.text, { color: active ? colors.onAccent : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    minHeight: 36,
    justifyContent: "center",
  },
  active: { backgroundColor: colors.accent },
  idle: { backgroundColor: colors.accentSoft },
  text: { fontFamily: fonts.uiMedium, fontSize: fontSizes.sm },
});
