import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { Text } from "@/components/ui/Text";
import type { Classic } from "@/lib/classics";
import { useTvMode } from "@/lib/device";
import { thumbnailUrl, thumbnailUrlSmall } from "@/lib/highlights";
import { symbolProps } from "@/lib/symbols";
import { cover } from "@/lib/theme";

/** How long a video runs, said the way a listing would: 7 min, 1 hr 36 min. */
export function runningTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return minutes % 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes / 60} hr`;
}

/** One video from the club's past. Plays in the app. */
export function ClassicRow({ classic }: { classic: Classic }) {
  const tv = useTvMode();
  const thumb = tv ? thumbnailUrlSmall(classic.video) : thumbnailUrl(classic.video);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${classic.year}, ${classic.title}. Plays the video`}
      onPress={() => router.push({ pathname: "/watch/[id]", params: { id: classic.video, title: classic.year } })}
      className="min-h-[84px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      <View className="h-[68px] w-[120px] items-center justify-center overflow-hidden rounded-control bg-muted">
        <Image
          source={{ uri: thumb }}
          style={{ width: 120, height: 68 }}
          contentFit="cover"
          transition={tv ? 0 : 200}
        />
        <View style={{ backgroundColor: cover.scrim }} className="absolute h-[28px] w-[28px] items-center justify-center rounded-full">
          <SymbolView {...symbolProps("play.fill")} size={16} tintColor={cover.ink} />
        </View>
      </View>
      <View className="flex-1">
        <Text numberOfLines={3} className="text-[17px] font-semibold leading-[22px]">
          {classic.title}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {classic.minutes ? `${classic.year}, ${runningTime(classic.minutes)}` : classic.year}
        </Text>
      </View>
    </Pressable>
  );
}
