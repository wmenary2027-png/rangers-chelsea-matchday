import { Slot, useRouter, useSegments } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useState } from "react";
import { View } from "react-native";

import { usePlatformTabsOptions } from "@/components/native";
import { Pressable } from "@/components/ui/Pressable";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { tabs, useTabColors } from "@/lib/tabs";

export default function TabsLayout() {
  const isTv = useTvMode();
  const platform = usePlatformTabsOptions();
  const { accent, accentTint } = useTabColors();
  const router = useRouter();
  const segments = useSegments();
  const currentTab = (segments as string[])[1] || "index";

  // Only request initial focus when launching into the TV layout; once the user moves off, never fight the D-pad.
  const [initialFocus, setInitialFocus] = useState(true);

  if (!isTv) {
    return (
      <NativeTabs {...platform} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled">
        {tabs.map((tab) => (
          <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets>
            <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
            <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    );
  }

  return (
    <View className="flex-1 flex-row bg-background">
      <View className="w-56 bg-card/80 border-r border-border p-4 justify-between">
        <View className="gap-3">
          <Text className="text-xl font-bold px-3 pb-4 text-primary">Rangers & Chelsea</Text>
          {tabs.map((tab) => {
            const active = currentTab === tab.name;
            return (
              <Pressable
                key={tab.name}
                hasTVPreferredFocus={active && initialFocus}
                onBlur={() => setInitialFocus(false)}
                onPress={() => router.navigate(`/(tabs)/${tab.name === "index" ? "" : tab.name}` as never)}
                className={`p-3.5 rounded-xl flex-row items-center gap-3 ${active ? "bg-primary" : "bg-transparent"}`}
              >
                <Text className={`text-base font-semibold ${active ? "text-primary-foreground" : "text-foreground"}`}>
                  {tab.title}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View className="gap-2">
          <Pressable onPress={() => router.push("/settings")} className="p-3.5 rounded-xl bg-secondary">
            <Text className="text-base font-semibold text-foreground text-center">Settings</Text>
          </Pressable>
        </View>
      </View>
      <View className="flex-1">
        <Slot />
      </View>
    </View>
  );
}
