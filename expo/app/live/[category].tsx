import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChannelRow } from "@/components/live/ChannelRow";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useXtream } from "@/lib/useXtream";

/** The channels in one of the provider's groups. */
export default function CategoryScreen() {
  const insets = useSafeAreaInsets();
  const { category, name } = useLocalSearchParams<{ category: string; name?: string }>();
  const { channels } = useXtream();
  const id = category === "all" ? "" : category;
  const list = useMemo(() => (channels ?? []).filter((c) => c.category === id), [channels, id]);
  return (
    <>
      <Stack.Screen options={{ title: name || "Channels" }} />
      <FlatList
        className="flex-1 bg-background"
        data={list}
        keyExtractor={(channel) => channel.id}
        renderItem={({ item }) => (
          <View style={readable}>
            <ChannelRow channel={item} />
          </View>
        )}
        ListEmptyComponent={<Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">No channels here. Sign in again from the Live tab.</Text>}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      />
    </>
  );
}
