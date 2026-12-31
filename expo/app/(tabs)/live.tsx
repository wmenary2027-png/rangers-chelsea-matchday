import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ChannelCard } from "@/components/live/ChannelCard";
import { SectionTitle } from "@/components/match/ClubScreen";
import { RowSkeleton } from "@/components/match/MatchRow";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { type ClubKey, clubs, type Match } from "@/lib/football";
import { readable } from "@/lib/layout";
import { useClubData } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { fonts, useThemeColors } from "@/lib/theme";
import { channelsFor } from "@/lib/tv";
import { useTv } from "@/lib/useCached";
import { reloadChannels, signInToProvider, signInWithM3u, signOutOfProvider, useXtream } from "@/lib/useXtream";
import { carrying, type Category, type Channel, fromLink, normalServer, searchChannels, unprotected } from "@/lib/xtream";
import { useTvMode } from "@/lib/device";

type Line =
  | { kind: "title"; id: string; text: string }
  | { kind: "note"; id: string; text: string }
  | { kind: "channel"; id: string; channel: Channel }
  | { kind: "category"; id: string; category: Category };

const DAY = 24 * 60 * 60_000;
const HIDE_CHANNELS_KEY = "hide-channel-sections";

function soon(live: Match | undefined, fixtures: Match[]): Match | undefined {
  if (live) return live;
  const next = fixtures.find((m) => m.state === "scheduled");
  return next && new Date(next.date).getTime() - Date.now() < DAY ? next : undefined;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-1">
      <Text className="text-[13px] leading-[18px] text-muted-foreground">{label}</Text>
      {children}
    </View>
  );
}

function SignIn({ busy, error }: { busy: boolean; error?: string }) {
  const [mode, setMode] = useState<"xtream" | "m3u">("xtream");
  const [server, setServer] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [m3uUrl, setM3uUrl] = useState("");
  const onServer = (said: string) => {
    const filled = fromLink(said);
    if (filled.server && filled.username && filled.password) {
      setServer(filled.server);
      setUsername(filled.username);
      setPassword(filled.password);
    } else setServer(said);
  };
  return (
    <View className="gap-inset px-margin pt-inset">
      <Text className="text-[17px] leading-[24px]">
        Sign in with Xtream Codes details or an M3U playlist URL from a TV provider you subscribe to.
      </Text>
      <View className="flex-row gap-2">
        <Button variant={mode === "xtream" ? "default" : "tinted"} onPress={() => setMode("xtream")}>
          Xtream Codes
        </Button>
        <Button variant={mode === "m3u" ? "default" : "tinted"} onPress={() => setMode("m3u")}>
          M3U Playlist
        </Button>
      </View>
      {mode === "xtream" ? (
        <>
          <Field label="Provider address">
            <Input accessibilityLabel="Provider address" value={server} onChangeText={onServer} placeholder="https://provider.example.com:8080" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
          </Field>
          <Field label="Username">
            <Input accessibilityLabel="Username" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} textContentType="username" />
          </Field>
          <Field label="Password">
            <Input accessibilityLabel="Password" value={password} onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} secureTextEntry textContentType="password" />
          </Field>
          {unprotected(normalServer(server)) ? (
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              This is not an https address, so your details travel to the provider unprotected. Use its https address if it has one.
            </Text>
          ) : null}
          {error ? <Text className="text-[15px] leading-[20px] text-destructive">{error}</Text> : null}
          <Button disabled={busy} className={busy ? "opacity-60" : undefined} onPress={() => void signInToProvider({ server, username, password })}>
            {busy ? "Signing in" : "Sign in"}
          </Button>
        </>
      ) : (
        <>
          <Field label="M3U playlist URL">
            <Input accessibilityLabel="M3U playlist URL" value={m3uUrl} onChangeText={setM3uUrl} placeholder="https://provider.example.com/get.php?username=...&type=m3u_plus" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
          </Field>
          {error ? <Text className="text-[15px] leading-[20px] text-destructive">{error}</Text> : null}
          <Button disabled={busy} className={busy ? "opacity-60" : undefined} onPress={() => void signInWithM3u(m3uUrl)}>
            {busy ? "Loading playlist" : "Load playlist"}
          </Button>
        </>
      )}
      <Text className="text-[13px] leading-[18px] text-muted-foreground">
        Your details are kept on this device only and sent to nobody but your provider. Only use a provider that holds the rights to the channels it sells.
      </Text>
    </View>
  );
}

function CategoryRow({ category }: { category: Category }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${category.name}, ${category.count} channels`}
      onPress={() => router.push({ pathname: "/live/[category]", params: { category: category.id || "all", name: category.name } })}
      className="min-h-[56px] flex-row items-center gap-item px-margin py-3 border-b border-border active:bg-secondary"
    >
      <Text numberOfLines={1} className="flex-1 text-[16px]">
        {category.name}
      </Text>
      <Text className="text-[14px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
        {category.count}
      </Text>
      <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} />
    </Pressable>
  );
}

export default function LiveTab() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const tv = useXtream();
  const listing = useTv();
  const rangers = useClubData("rangers");
  const chelsea = useClubData("chelsea");
  const [typed, setTyped] = useState("");
  const [hideChannels, setHideChannels] = useState(false);
  const isTv = useTvMode();
  const bottom = Platform.OS === "web" ? clearance : insets.bottom + (Platform.OS === "ios" ? 64 : 0);
  const numColumns = isTv ? 3 : 2;

  // Load hide preference
  useMemo(() => {
    AsyncStorage.getItem(HIDE_CHANNELS_KEY).then((v) => {
      if (v === "1") setHideChannels(true);
    });
  }, []);

  const toggleHide = async () => {
    const next = !hideChannels;
    setHideChannels(next);
    await AsyncStorage.setItem(HIDE_CHANNELS_KEY, next ? "1" : "0");
  };

  const lines = useMemo(() => {
    const out: Line[] = [];
    if (!tv.account || !tv.channels) return out;
    if (typed.trim().length >= 2) {
      const found = searchChannels(tv.channels, typed);
      out.push({ kind: "title", id: "t-found", text: found.length ? `Channels (${found.length})` : "No channel has that name" });
      for (const channel of found) out.push({ kind: "channel", id: `f-${channel.id}`, channel });
      return out;
    }
    for (const [key, data] of [["rangers", rangers.data], ["chelsea", chelsea.data]] as [ClubKey, typeof rangers.data][]) {
      const match = data ? soon(data.live, data.fixtures) : undefined;
      if (!match) continue;
      const listed = channelsFor(match, listing.value ?? []);
      const mine = carrying(tv.channels, listed);
      out.push({ kind: "title", id: `t-${key}`, text: `${match.home.name} v ${match.away.name}` });
      if (mine.length === 0) {
        out.push({
          kind: "note",
          id: `n-${key}`,
          text: listed.length ? `Shown in the UK on ${listed.join(", ")}. None of your channels has that name; try the search.` : `No UK channel is listed for ${clubs[key].name}'s match. Try the search.`,
        });
      }
      for (const channel of mine) out.push({ kind: "channel", id: `${key}-${channel.id}`, channel });
    }
    if (!hideChannels) {
      out.push({ kind: "title", id: "t-groups", text: "All channels" });
      for (const category of tv.categories ?? []) out.push({ kind: "category", id: `c-${category.id}`, category });
    }
    return out;
  }, [tv.account, tv.channels, tv.categories, typed, rangers.data, chelsea.data, listing.value, hideChannels]);

  const ends = tv.expires ? `Subscription runs to ${new Date(tv.expires).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.` : undefined;
  const signedAs = tv.account?.type === "m3u" ? "M3U playlist" : tv.account?.username;
  const header = (
    <View style={readable}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40 }} className="px-margin">
        Live
      </Text>
      {!tv.ready ? <RowSkeleton /> : null}
      {tv.ready && !tv.account ? <SignIn busy={tv.busy} error={tv.error} /> : null}
      {tv.account ? (
        <View className="gap-item px-margin pt-stack">
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            Signed in as {signedAs}. {ends ?? ""}
          </Text>
          {tv.error ? <Text className="text-[15px] leading-[20px] text-destructive">{tv.error}</Text> : null}
          {tv.channels ? (
            <>
              <Input accessibilityLabel="Search channels" value={typed} onChangeText={setTyped} placeholder="Search channels" autoCapitalize="none" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
              <Button variant="tinted" onPress={toggleHide}>
                {hideChannels ? "Show channel sections" : "Hide channel sections"}
              </Button>
            </>
          ) : null}
        </View>
      ) : null}
      {tv.account && !tv.channels && tv.loading ? ["a", "b", "c", "d", "e"].map((k) => <RowSkeleton key={k} />) : null}
      {tv.account && !tv.channels && tv.failed ? (
        <View className="gap-item px-margin pt-inset">
          <Text className="text-[17px] leading-[22px] text-muted-foreground">Couldn't load your provider's channels.</Text>
          <Button onPress={reloadChannels}>Try again</Button>
        </View>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={lines}
        keyExtractor={(line) => line.id}
        numColumns={numColumns}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          if (item.kind === "channel") {
            return (
              <View style={{ flex: 1 / numColumns, paddingHorizontal: 4 }}>
                <ChannelCard channel={item.channel} />
              </View>
            );
          }
          return (
            <View style={[readable, { width: "100%" }]}>
              {item.kind === "title" ? <SectionTitle>{item.text}</SectionTitle> : null}
              {item.kind === "note" ? <Text className="px-margin text-[15px] leading-[20px] text-muted-foreground">{item.text}</Text> : null}
              {item.kind === "category" ? <CategoryRow category={item.category} /> : null}
            </View>
          );
        }}
        ListHeaderComponent={header}
        ListFooterComponent={
          tv.account ? (
            <View style={readable} className="px-margin pt-group">
              <Button variant="tinted" onPress={signOutOfProvider}>
                Sign out of your provider
              </Button>
            </View>
          ) : undefined
        }
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: bottom + 32 }}
      />
    </KeyboardAvoidingView>
  );
}
