import { createElement } from "react";
import { View } from "react-native";

/** A browser plays few live channels itself; the installed app has the real player. */
export function LivePlayer({ uri, onFailed }: { uri: string; form: "m3u8" | "ts"; onFailed: () => void }) {
  return (
    <View className="aspect-video bg-black">
      {createElement("video", { src: uri, controls: true, autoPlay: true, playsInline: true, onError: onFailed, style: { width: "100%", height: "100%" } })}
    </View>
  );
}
