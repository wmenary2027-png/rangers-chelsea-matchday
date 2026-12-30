import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import type { Channel } from "@/lib/xtream";

/** One of the provider's channels. Plays in the app. */
export function ChannelRow({ channel }: { channel: Channel }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${channel.name}. Plays the channel`}
      onPress={() => router.push({ pathname: "/live/play/[id]", params: { id: channel.id, name: channel.name } })}
      className="min-h-[56px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      <View className="h-[40px] w-[56px] items-center justify-center overflow-hidden rounded-control bg-muted">
        {channel.logo ? (
          <Image source={{ uri: channel.logo }} style={{ width: 56, height: 40 }} contentFit="contain" />
        ) : (
          <SymbolView {...symbolProps("tv")} size={20} tintColor={c.mutedForeground} />
        )}
      </View>
      <Text numberOfLines={2} className="flex-1 text-[17px] leading-[22px]">
        {channel.name}
      </Text>
      <SymbolView {...symbolProps("play.fill")} size={16} tintColor={c.primary} />
    </Pressable>
  );
}
