import { colors, fontSizes, fonts, spacing } from "@wardrobe/ui";
import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Shared placeholder for tabs that arrive in later phases. */
export function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>{note}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  title: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  note: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.md,
    color: colors.inkMuted,
    textAlign: "center",
  },
});
