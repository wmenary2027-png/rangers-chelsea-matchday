import { createElement } from "react";
import { View } from "react-native";

/** The video on YouTube's own mobile page, inside the app (web / Lovable preview). */
export function VideoPlayer({ videoId }: { videoId: string }) {
  return (
    <View className="flex-1 bg-background">
      {createElement("iframe", {
        src: `https://m.youtube.com/watch?v=${videoId}`,
        title: "Match highlights",
        allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
        allowFullScreen: true,
        referrerPolicy: "strict-origin-when-cross-origin",
        style: { border: 0, width: "100%", height: "100%" },
      })}
    </View>
  );
}
