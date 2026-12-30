import { Ionicons } from "@expo/vector-icons";
import { Button, colors, fontSizes, fonts, Pill, radius, spacing } from "@wardrobe/ui";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useScanPipeline } from "../features/scan/useScanPipeline";

/**
 * Phase 1 Smart Scan Screen (docs/specs/scan.md):
 * Live camera + framing guide, Single/Batch toggle, multi-photo Gallery Import,
 * SHA-256 deduplication, and background Gemini tagging without blocking capture.
 */
export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [batchMode, setBatchMode] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const { jobs, ingestPhoto, pendingCount, doneCount } = useScanPipeline();

  const onSnap = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85, exif: false });
      if (photo?.uri) {
        void ingestPhoto(photo.uri);
        if (!batchMode) router.back();
      }
    } finally {
      setCapturing(false);
    }
  };

  const onPickFromGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: batchMode,
      quality: 0.85,
    });
    if (res.canceled || !res.assets.length) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    for (const asset of res.assets) {
      void ingestPhoto(asset.uri);
    }
    if (!batchMode) router.back();
  };

  const cameraGranted = permission?.granted === true;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close scanner"
          onPress={() => router.back()}
          style={styles.iconBtn}
        >
          <Ionicons name="close" size={26} color={colors.ink} />
        </Pressable>

        <View style={styles.modeSwitch}>
          <Pill label="Batch" active={batchMode} onPress={() => setBatchMode(true)} />
          <Pill label="Single" active={!batchMode} onPress={() => setBatchMode(false)} />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Done scanning"
          onPress={() => router.replace("/(tabs)/wardrobe")}
          style={styles.doneBtn}
        >
          <Text style={styles.doneText}>Closet{doneCount > 0 ? ` (${doneCount})` : ""}</Text>
        </Pressable>
      </View>

      <View style={styles.viewportWrap}>
        {cameraGranted ? (
          <View style={styles.cameraBox}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back" />
            <View pointerEvents="none" style={styles.guideOverlay}>
              <View style={styles.guideFrame} />
              <Text style={styles.hintPill}>
                One item at a time · lay flat or hang on a contrasting surface
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.permCard}>
            <Ionicons name="camera-outline" size={44} color={colors.accent} />
            <Text style={styles.permTitle}>Scan Your Real Clothes</Text>
            <Text style={styles.permBody}>
              Allow camera access to snap clothes directly, or import existing photos and store
              screenshots from your gallery.
            </Text>
            <Button label="Enable Camera" onPress={requestPermission} />
            <Button
              variant="secondary"
              label="Import From Gallery"
              icon={<Ionicons name="images-outline" size={18} color={colors.accent} />}
              onPress={onPickFromGallery}
            />
          </View>
        )}
      </View>

      {jobs.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.queueBar}
          contentContainerStyle={styles.queueContent}
        >
          {jobs.map((j) => (
            <View key={j.id} style={styles.jobChip}>
              <Ionicons
                name={
                  j.state === "done"
                    ? "checkmark-circle"
                    : j.state === "processing"
                      ? "time-outline"
                      : j.state === "duplicate"
                        ? "copy-outline"
                        : "alert-circle-outline"
                }
                size={15}
                color={j.state === "error" ? colors.error : colors.accent}
              />
              <Text style={styles.jobText} numberOfLines={1}>
                {j.label}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}

      {cameraGranted && (
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import from gallery"
            onPress={onPickFromGallery}
            style={styles.sideBtn}
          >
            <Ionicons name="images-outline" size={24} color={colors.ink} />
            <Text style={styles.sideLabel}>Gallery</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Capture garment photo"
            disabled={capturing}
            onPress={onSnap}
            style={({ pressed }) => [
              styles.shutterOuter,
              pressed && { transform: [{ scale: 0.94 }] },
            ]}
          >
            <View style={styles.shutterInner} />
          </Pressable>

          <View style={styles.sideBtn}>
            <Text style={styles.queueCount}>
              {pendingCount > 0 ? `${pendingCount}` : doneCount}
            </Text>
            <Text style={styles.sideLabel}>{pendingCount > 0 ? "Tagging" : "Scanned"}</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBtn: { padding: spacing.xs },
  modeSwitch: { flexDirection: "row", gap: spacing.xs },
  doneBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  doneText: { fontFamily: fonts.uiSemiBold, fontSize: fontSizes.sm, color: colors.accent },
  viewportWrap: { flex: 1, paddingHorizontal: spacing.md },
  cameraBox: {
    flex: 1,
    borderRadius: radius.card,
    overflow: "hidden",
    backgroundColor: "#141012",
  },
  camera: { flex: 1 },
  guideOverlay: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.xl,
  },
  guideFrame: {
    flex: 1,
    width: "100%",
    marginVertical: spacing.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.65)",
    borderRadius: radius.card,
  },
  hintPill: {
    backgroundColor: "rgba(42,31,34,0.72)",
    color: colors.onAccent,
    fontFamily: fonts.uiMedium,
    fontSize: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  permCard: {
    flex: 1,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.card,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  permTitle: { fontFamily: fonts.display, fontSize: fontSizes.lg, color: colors.ink },
  permBody: {
    fontFamily: fonts.ui,
    fontSize: fontSizes.sm,
    color: colors.inkMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  queueBar: { flexGrow: 0, marginTop: spacing.sm },
  queueContent: { paddingHorizontal: spacing.md, gap: spacing.xs },
  jobChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.cardSolid,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    maxWidth: 260,
  },
  jobText: { fontFamily: fonts.ui, fontSize: 12, color: colors.ink },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  sideBtn: { alignItems: "center", gap: 4, minWidth: 64 },
  sideLabel: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted },
  queueCount: { fontFamily: fonts.display, fontSize: fontSizes.lg, color: colors.accent },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  shutterInner: {
    width: "100%",
    height: "100%",
    borderRadius: 34,
    backgroundColor: colors.accent,
  },
});
