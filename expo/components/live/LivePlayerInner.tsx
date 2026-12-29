import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

/** The native player, with the phone's own controls and full screen. */
export function LivePlayerInner({ uri, form, onFailed }: { uri: string; form: "m3u8" | "ts"; onFailed: () => void }) {
  const player = useVideoPlayer({ uri, contentType: form === "m3u8" ? "hls" : "auto" }, (p) => {
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useEffect(() => {
    if (status === "error") onFailed();
  }, [status, onFailed]);
  return (
    <View className="aspect-video bg-black">
      <VideoView player={player} style={{ flex: 1 }} contentFit="contain" nativeControls fullscreenOptions={{ enable: true }} allowsPictureInPicture={false} />
      {status === "loading" ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <ActivityIndicator color="#ffffff" />
        </View>
      ) : null}
    </View>
  );
}
