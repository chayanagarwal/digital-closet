import { Button, colors, fontSizes, fonts, spacing } from "@wardrobe/ui";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

/** Placeholder: the camera, quality gate and cut-out arrive in Phase 1 (P1-01..P1-03). */
export default function ScanScreen() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Scan</Text>
      <Text style={styles.note}>Camera, auto cut-out and tagging land in Phase 1.</Text>
      <Button variant="secondary" label="Close" onPress={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xl,
  },
  title: { fontFamily: fonts.display, fontSize: fontSizes.xl, color: colors.ink },
  note: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.md,
    color: colors.inkMuted,
    textAlign: "center",
  },
});
