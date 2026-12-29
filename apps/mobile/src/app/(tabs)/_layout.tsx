import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "@wardrobe/ui";
import { router, Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { Pressable, StyleSheet, View } from "react-native";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const icon = (name: IconName, focused: IconName) => ({
  tabBarIcon: ({
    color,
    focused: f,
    size,
  }: {
    color: ColorValue;
    focused: boolean;
    size: number;
  }) => <Ionicons name={f ? focused : name} size={size} color={color as string} />,
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarLabelStyle: { fontFamily: fonts.uiMedium, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.cardSolid, borderTopColor: colors.line },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Generate", ...icon("shuffle-outline", "shuffle") }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{ title: "Wardrobe", ...icon("shirt-outline", "shirt") }}
      />
      <Tabs.Screen
        name="scan-tab"
        options={{
          title: "",
          tabBarButton: () => (
            <View style={styles.fabWrap}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Scan clothes"
                onPress={() => router.push("/scan")}
                style={styles.fab}
              >
                <Ionicons name="camera" size={26} color={colors.onAccent} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen name="saved" options={{ title: "Saved", ...icon("heart-outline", "heart") }} />
      <Tabs.Screen
        name="inspo"
        options={{ title: "Inspo", ...icon("sparkles-outline", "sparkles") }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fabWrap: { flex: 1, alignItems: "center" },
  fab: {
    marginTop: -18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
