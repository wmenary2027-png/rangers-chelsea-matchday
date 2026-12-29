import { Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { VideoPlayer } from "@/components/video/VideoPlayer";

/** A match's highlights, playing inside the app. */
export default function WatchScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: title || "Highlights" }} />
      {/^[\w-]{6,20}$/.test(id ?? "") ? <VideoPlayer videoId={id} /> : null}
    </View>
  );
}
