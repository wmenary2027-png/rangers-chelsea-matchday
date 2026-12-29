import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { tabs, useTabColors } from "@/lib/tabs";

export default function TabsLayout() {
  const platform = usePlatformTabsOptions();
  const { accent, accentTint } = useTabColors();
  return (
    <NativeTabs {...platform} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        // Every screen opens on the club's blue cover, which runs under the status bar.
        <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
