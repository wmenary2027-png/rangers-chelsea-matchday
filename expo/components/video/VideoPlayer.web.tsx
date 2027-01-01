import { createElement } from "react";
import { View } from "react-native";

/** The video in YouTube's player, inside the page. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  return (
    <View className="flex-1 bg-background">
      {createElement("iframe", {
        src: `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&cc_load_policy=0`,
        title: "Match highlights",
        allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
        allowFullScreen: true,
        referrerPolicy: "strict-origin-when-cross-origin",
        style: { border: 0, width: "100%", aspectRatio: "16 / 9" },
      })}
    </View>
  );
}
