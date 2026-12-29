import { StyleSheet, View, type ViewProps } from "react-native";
import { colors, radius, spacing } from "../tokens";

export function Card({ style, ...rest }: ViewProps) {
  return <View style={[styles.card, style]} {...rest} />;
}

const styles = StyleSheet.create({
  card: {
    // Opaque on purpose: a translucent fill + elevation draws an inner rectangle on Android.
    backgroundColor: colors.cardSolid,
    borderRadius: radius.card,
    padding: spacing.lg,
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
