import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { FlatList, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChannelCard } from "@/components/live/ChannelCard";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { useXtream } from "@/lib/useXtream";

/** The channels in one of the provider's groups. */
export default function CategoryScreen() {
  const insets = useSafeAreaInsets();
  const { category, name } = useLocalSearchParams<{ category: string; name?: string }>();
  const { channels } = useXtream();
  const isTv = useTvMode();
  const numColumns = isTv ? 4 : 2;
  const { width } = useWindowDimensions();

  const id = category === "all" ? "" : category;
  const list = useMemo(() => (channels ?? []).filter((c) => c.category === id), [channels, id]);

  const padding = 12;
  const gap = 8;
  const itemWidth = Math.floor((width - padding * 2 - gap * (numColumns - 1)) / numColumns);

  return (
    <>
      <Stack.Screen options={{ title: name || "Channels" }} />
      <FlatList
        className="flex-1 bg-background"
        data={list}
        keyExtractor={(channel) => channel.id}
        numColumns={numColumns}
        key={numColumns}
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{
          padding,
          gap,
          paddingBottom: insets.bottom + 32,
        }}
        renderItem={({ item }) => (
          <View style={{ width: itemWidth }}>
            <ChannelCard channel={item} />
          </View>
        )}
        ListEmptyComponent={
          <Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">
            No channels here. Sign in again from the Live tab.
          </Text>
        }
        contentInsetAdjustmentBehavior="automatic"
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={11}
      />
    </>
  );
}
