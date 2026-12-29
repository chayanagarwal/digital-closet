import { Ionicons } from "@expo/vector-icons";
import { Card, colors, fontSizes, fonts, spacing } from "@wardrobe/ui";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ItemRow } from "../../db/schema";
import { ItemVisual } from "../closet/ItemCard";

interface Props {
  title: string;
  item?: ItemRow;
  position: { i: number; n: number };
  locked: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleLock: () => void;
  emptyHint: string;
}

export function SlotCard({
  title,
  item,
  position,
  locked,
  onPrev,
  onNext,
  onToggleLock,
  emptyHint,
}: Props) {
  return (
    <Card style={styles.card} accessibilityLabel={`${title} slot`}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={locked ? `Unlock ${title}` : `Lock ${title}`}
          hitSlop={12}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onToggleLock();
          }}
        >
          <Ionicons
            name={locked ? "lock-closed" : "lock-open-outline"}
            size={20}
            color={locked ? colors.accent : colors.inkMuted}
          />
        </Pressable>
      </View>
      <View style={styles.body}>
        <Arrow dir="left" onPress={onPrev} disabled={position.n < 2} />
        <View style={styles.center}>
          {item ? (
            <>
              <ItemVisual item={item} size={136} />
              <Text style={styles.caption} numberOfLines={1}>
                {item.name}
              </Text>
              {item.metadata?.sizeLabel || item.metadata?.fitNote ? (
                <Text style={styles.submeta} numberOfLines={1}>
                  {[item.metadata.sizeLabel, item.metadata.fitNote].filter(Boolean).join(" · ")}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.caption}>{emptyHint}</Text>
          )}
        </View>
        <Arrow dir="right" onPress={onNext} disabled={position.n < 2} />
      </View>
      {position.n > 0 && (
        <Text style={styles.counter}>
          {position.i} / {position.n}
        </Text>
      )}
    </Card>
  );
}

function Arrow({
  dir,
  onPress,
  disabled,
}: {
  dir: "left" | "right";
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir === "left" ? "Previous item" : "Next item"}
      disabled={disabled}
      hitSlop={12}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={{ opacity: disabled ? 0.25 : 1, padding: spacing.sm }}
    >
      <Ionicons
        name={dir === "left" ? "chevron-back" : "chevron-forward"}
        size={22}
        color={colors.ink}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: {
    fontFamily: fonts.uiSemiBold,
    fontSize: fontSizes.sm,
    letterSpacing: 2,
    color: colors.ink,
  },
  body: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  center: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 138,
    justifyContent: "center",
  },
  caption: { fontFamily: fonts.uiMedium, fontSize: 13, color: colors.ink, textAlign: "center" },
  submeta: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted, textAlign: "center" },
  counter: { alignSelf: "flex-end", fontFamily: fonts.ui, fontSize: 11, color: colors.inkMuted },
});
