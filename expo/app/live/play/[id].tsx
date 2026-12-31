import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Linking, View } from "react-native";

import { LivePlayer } from "@/components/live/LivePlayer";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { readable } from "@/lib/layout";
import { usePlayerSettings } from "@/lib/playerSettings";
import { useXtream } from "@/lib/useXtream";
import { streamUrl } from "@/lib/xtream";

/** One channel from the user's provider, playing in the app. */
export default function PlayScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { account, ready, channels } = useXtream();
  const { preferredForm, externalPlayer } = usePlayerSettings();
  const [form, setForm] = useState<"m3u8" | "ts">(preferredForm);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const onFailed = useCallback(() => setFailed(true), []);
  const isTv = useTvMode();

  const channel = channels?.find((c) => c.id === id);
  const uri = channel?.streamUrl ?? (account && id ? streamUrl(account, id, form) : "");
  const playForm = channel?.streamUrl ? (channel.streamUrl.includes(".m3u8") ? "m3u8" : "ts") : form;

  const openExternal = () => {
    if (!uri) return;
    // Try common external player intents, then fall back to the raw URL.
    const intents = [
      `intent:${uri}#Intent;package=org.videolan.vlc;scheme=http;end`,
      `intent:${uri}#Intent;package=com.mxtech.videoplayer.ad;scheme=http;end`,
      `intent:${uri}#Intent;package=com.mxtech.videoplayer.pro;scheme=http;end`,
      uri,
    ];
    const tryNext = (i: number) => {
      if (i >= intents.length) return;
      Linking.openURL(intents[i]).catch(() => tryNext(i + 1));
    };
    tryNext(0);
  };

  if (isTv) {
    return (
      <View className="flex-1 bg-black">
        <Stack.Screen options={{ headerShown: false }} />
        {uri && !failed ? (
          <LivePlayer key={`${playForm}-${attempt}`} uri={uri} form={playForm as "m3u8" | "ts"} onFailed={onFailed} />
        ) : (
          <View className="flex-1 items-center justify-center bg-black">
            <Text className="text-white text-xl">Loading channel...</Text>
          </View>
        )}
        {externalPlayer && uri ? (
          <View className="absolute bottom-6 left-0 right-0 items-center">
            <Button onPress={openExternal}>Open in external player</Button>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: name || "Live" }} />
      <View style={readable}>
        {uri && !failed ? (
          <LivePlayer key={`${playForm}-${attempt}`} uri={uri} form={playForm as "m3u8" | "ts"} onFailed={onFailed} />
        ) : (
          <View className="aspect-video bg-black" />
        )}
        <View className="gap-item px-margin pt-inset">
          <Text className="text-[22px] font-semibold leading-[28px]">{name || "Live channel"}</Text>
          {externalPlayer && uri ? (
            <Button variant="tinted" onPress={openExternal}>
              Open in VLC / MX Player
            </Button>
          ) : null}
          {failed ? (
            <>
              <Text className="text-[17px] leading-[22px] text-muted-foreground">
                This channel couldn't be played. It may be off air, or your provider may send it in another form.
              </Text>
              <Button
                onPress={() => {
                  setFailed(false);
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </Button>
              {!channel?.streamUrl ? (
                <Button
                  variant="tinted"
                  onPress={() => {
                    setForm((f) => (f === "m3u8" ? "ts" : "m3u8"));
                    setFailed(false);
                  }}
                >
                  Try the other form
                </Button>
              ) : null}
            </>
          ) : null}
          {ready && !account ? (
            <Text className="text-[17px] leading-[22px] text-muted-foreground">
              Sign in to your provider on the Live tab first.
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
