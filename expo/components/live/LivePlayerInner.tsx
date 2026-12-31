import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import { usePlayerSettings } from "@/lib/playerSettings";

/** The native player, with the phone's own controls and full screen. */
export function LivePlayerInner({
  uri,
  form,
  onFailed,
}: {
  uri: string;
  form: "m3u8" | "ts";
  onFailed: () => void;
}) {
  const settings = usePlayerSettings();
  const player = useVideoPlayer({ uri, contentType: form === "m3u8" ? "hls" : "auto" }, (p) => {
    // Hardware decode preference is best-effort; expo-video uses platform defaults.
    if (!settings.hardwareDecode) {
      // No direct JS flag in all versions; leave as default if unsupported.
    }
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useEffect(() => {
    if (status === "error") onFailed();
  }, [status, onFailed]);
  return (
    <View className="aspect-video bg-black">
      <VideoView
        player={player}
        style={{ flex: 1 }}
        contentFit={settings.contentFit}
        nativeControls
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture={false}
      />
      {status === "loading" ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <ActivityIndicator color="#ffffff" />
        </View>
      ) : null}
    </View>
  );
}
