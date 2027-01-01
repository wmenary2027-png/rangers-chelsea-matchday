import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import type { Channel } from "@/lib/xtream";

/** Channel as a card (better for TV and grid layouts). */
export function ChannelCard({ channel }: { channel: Channel }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${channel.name}. Plays the channel`}
      onPress={() => router.push({ pathname: "/live/play/[id]", params: { id: channel.id, name: channel.name } })}
      className="w-full rounded-xl overflow-hidden bg-card border border-border active:opacity-80"
    >
      <View style={{ width: "100%", aspectRatio: 16 / 9 }} className="bg-muted items-center justify-center">
        {channel.logo ? (
          <Image source={{ uri: channel.logo }} style={{ width: "80%", height: "70%" }} contentFit="contain" />
        ) : (
          <SymbolView {...symbolProps("tv")} size={32} tintColor={c.mutedForeground} />
        )}
      </View>
      <View className="p-2.5 min-h-[48px] justify-center">
        <Text numberOfLines={2} className="text-sm font-semibold leading-tight">
          {channel.name}
        </Text>
      </View>
    </Pressable>
  );
}
