import { Stack, useLocalSearchParams, router } from "expo-router";
import { useCallback, useState, useMemo } from "react";
import { Linking, View, Modal, FlatList, Pressable, TextInput } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { LivePlayer } from "@/components/live/LivePlayer";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { readable } from "@/lib/layout";
import { usePlayerSettings } from "@/lib/playerSettings";
import { useXtream } from "@/lib/useXtream";
import { streamUrl, type Channel } from "@/lib/xtream";

const FAVOURITES_KEY = "live-favourites";

async function isFavourite(id: string): Promise<boolean> {
  const raw = await AsyncStorage.getItem(FAVOURITES_KEY);
  const list: string[] = raw ? JSON.parse(raw) : [];
  return list.includes(id);
}

async function toggleFavourite(id: string): Promise<boolean> {
  const raw = await AsyncStorage.getItem(FAVOURITES_KEY);
  const list: string[] = raw ? JSON.parse(raw) : [];
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  await AsyncStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
  return next.includes(id);
}

/** One channel from the user's provider, playing in the app. */
export default function PlayScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { account, ready, channels } = useXtream();
  const { preferredForm, externalPlayer } = usePlayerSettings();
  const [form, setForm] = useState<"m3u8" | "ts">(preferredForm);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [fav, setFav] = useState(false);
  const [search, setSearch] = useState("");
  const onFailed = useCallback(() => setFailed(true), []);
  const isTv = useTvMode();

  const channel = channels?.find((c) => c.id === id);
  const uri = channel?.streamUrl ?? (account && id ? streamUrl(account, id, form) : "");
  const playForm = channel?.streamUrl ? (channel.streamUrl.includes(".m3u8") ? "m3u8" : "ts") : form;

  const filteredChannels = useMemo(() => {
    if (!channels) return [];
    if (!search.trim()) return channels.slice(0, 50);
    const q = search.toLowerCase();
    return channels.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 50);
  }, [channels, search]);

  const openExternal = () => {
    if (!uri) return;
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

  const onToggleFav = async () => {
    if (!id) return;
    const next = await toggleFavourite(id);
    setFav(next);
  };

  const onSelectChannel = (ch: Channel) => {
    setSelectorOpen(false);
    setSearch("");
    router.replace({ pathname: "/live/play/[id]", params: { id: ch.id, name: ch.name } });
  };

  const selector = (
    <Modal visible={selectorOpen} transparent animationType="slide" onRequestClose={() => setSelectorOpen(false)}>
      <View className="flex-1 bg-black/70 justify-end">
        <View className="bg-background rounded-t-2xl max-h-[70%]">
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
            <Text className="text-lg font-semibold">Change channel</Text>
            <Button variant="tinted" onPress={() => setSelectorOpen(false)}>Close</Button>
          </View>
          <View className="px-4 py-2">
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search channels"
              className="bg-secondary rounded-lg px-3 py-2 text-[16px]"
              placeholderTextColor="#888"
            />
          </View>
          <FlatList
            data={filteredChannels}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <Pressable onPress={() => onSelectChannel(item)} className="px-4 py-3 border-b border-border active:bg-secondary">
                <Text className={item.id === id ? "text-primary font-semibold" : ""}>{item.name}</Text>
              </Pressable>
            )}
            initialNumToRender={15}
            maxToRenderPerBatch={10}
            windowSize={5}
          />
        </View>
      </View>
    </Modal>
  );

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
        <View className="absolute bottom-6 left-0 right-0 items-center gap-2">
          <Button onPress={() => setSelectorOpen(true)}>Channels</Button>
          {externalPlayer && uri ? <Button variant="tinted" onPress={openExternal}>Open in external player</Button> : null}
        </View>
        {selector}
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
          <View className="flex-row gap-2">
            <Button variant="tinted" onPress={() => setSelectorOpen(true)}>Channels</Button>
            <Button variant={fav ? "default" : "tinted"} onPress={onToggleFav}>{fav ? "Favourited" : "Favourite"}</Button>
          </View>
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
      {selector}
    </View>
  );
}
