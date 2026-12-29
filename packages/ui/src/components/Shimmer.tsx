import { useEffect, useRef } from "react";
import { Animated, type ViewStyle } from "react-native";
import { colors, radius } from "../tokens";

/** Placeholder for items still being analysed (status=pending). */
export function Shimmer({ style }: { style?: ViewStyle }) {
  const opacity = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityLabel="Loading"
      style={[{ backgroundColor: colors.accentSoft, borderRadius: radius.card, opacity }, style]}
    />
  );
}
