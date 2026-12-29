import { Pressable, type PressableProps, StyleSheet, Text } from "react-native";
import { colors, fontSizes, fonts, radius, spacing } from "../tokens";

type Variant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  label: string;
  variant?: Variant;
  icon?: React.ReactNode;
}

export function Button({ label, variant = "primary", icon, disabled, ...rest }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.4 },
      ]}
      {...rest}
    >
      {icon}
      <Text
        style={[styles.label, variant === "primary" ? styles.labelOnAccent : styles.labelAccent]}
      >
        {label.toUpperCase()}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.cardSolid, borderWidth: 1, borderColor: colors.line },
  ghost: { backgroundColor: "transparent" },
  label: { fontFamily: fonts.uiSemiBold, fontSize: fontSizes.sm, letterSpacing: 1.2 },
  labelOnAccent: { color: colors.onAccent },
  labelAccent: { color: colors.accent },
});
