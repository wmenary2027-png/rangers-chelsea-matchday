import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { LivePlayer } from "@/components/live/LivePlayer";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useXtream } from "@/lib/useXtream";
import { streamUrl } from "@/lib/xtream";
import { useTvMode } from "@/lib/device";

/** One channel from the user's provider, playing in the app. */
export default function PlayScreen(const isTv = useTvMode();
) {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { account, ready } = useXtream();
  const [form, setForm] = useState<"m3u8" | "ts">("m3u8");
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const onFailed = useCallback(() => setFailed(true), []);

import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { LivePlayer } from "@/components/live/LivePlayer";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { readable } from "@/lib/layout";
import { useXtream } from "@/lib/useXtream";
import { streamUrl } from "@/lib/xtream";

/** One channel from the user's provider, playing in the app. */
export default function PlayScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { account, ready } = useXtream();
  const [form, setForm] = useState<"m3u8" | "ts">("m3u8");
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const onFailed = useCallback(() => setFailed(true), []);
  const isTv = useTvMode();

  if (isTv) {
    return (
      <View className="flex-1 bg-black">
        <Stack.Screen options={{ headerShown: false }} />
        {account && id && !failed ? (
          <LivePlayer
            key={`${form}-${attempt}`}
            uri={streamUrl(account, id, form)}
            form={form}
            onFailed={onFailed}
          />
        ) : (
          <View className="flex-1 items-center justify-center bg-black">
            <Text className="text-white text-xl">Loading channel...</Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: name || "Live" }} />
      <View style={readable}>
        {account && id && !failed ? (
          <LivePlayer key={`${form}-${attempt}`} uri={streamUrl(account, id, form)} form={form} onFailed={onFailed} />
        ) : (
          <View className="aspect-video bg-black" />
        )}
        <View className="gap-item px-margin pt-inset">
          <Text className="text-[22px] font-semibold leading-[28px]">{name || "Live channel"}</Text>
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
              <Button
                variant="tinted"
                onPress={() => {
                  setForm((f) => (f === "m3u8" ? "ts" : "m3u8"));
                  setFailed(false);
                }}
              >
                Try the other form
              </Button>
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

