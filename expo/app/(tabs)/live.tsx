import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState, useEffect } from "react";
import { KeyboardAvoidingView, Platform, View, ScrollView } from "react-native";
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

const DAY = 24 * 60 * 60_000;
const HIDDEN_CATEGORIES_KEY = "hidden-categories";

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

function CategoryRow({ category, hidden, onToggleHide }: { category: Category; hidden: boolean; onToggleHide: () => void }) {
  const c = useThemeColors();
  return (
    <View className="min-h-[72px] flex-row items-center border-b border-border">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${category.name}, ${category.count} channels`}
        onPress={() => router.push({ pathname: "/live/[category]", params: { category: category.id || "all", name: category.name } })}
        className="flex-1 flex-row items-center gap-4 px-margin py-4 active:bg-secondary"
      >
        <Text numberOfLines={1} className="flex-1 text-[18px]">
          {category.name}
        </Text>
        <Text className="text-[16px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {category.count}
        </Text>
        <SymbolView {...symbolProps("chevron.right")} size={20} tintColor={c.mutedForeground} />
      </Pressable>
      <Pressable onPress={onToggleHide} className="px-4 py-4">
        <Text className={hidden ? "text-primary text-sm" : "text-muted-foreground text-sm"}>
          {hidden ? "Show" : "Hide"}
        </Text>
      </Pressable>
    </View>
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
  const [hiddenCats, setHiddenCats] = useState<string[]>([]);
  const isTv = useTvMode();
  const bottom = Platform.OS === "web" ? clearance : insets.bottom + (Platform.OS === "ios" ? 64 : 0);
  const numColumns = isTv ? 4 : 2;

  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_CATEGORIES_KEY).then((v) => {
      if (v) setHiddenCats(JSON.parse(v));
    });
  }, []);

  const toggleHideCategory = async (id: string) => {
    const next = hiddenCats.includes(id) ? hiddenCats.filter((x) => x !== id) : [...hiddenCats, id];
    setHiddenCats(next);
    await AsyncStorage.setItem(HIDDEN_CATEGORIES_KEY, JSON.stringify(next));
  };

  const visibleCategories = useMemo(() => {
    if (!tv.categories) return [];
    return tv.categories.filter((c) => !hiddenCats.includes(c.id || c.name));
  }, [tv.categories, hiddenCats]);

  const matchChannels = useMemo(() => {
    const out: { title: string; channels: Channel[]; note?: string }[] = [];
    if (!tv.account || !tv.channels) return out;
    for (const [key, data] of [["rangers", rangers.data], ["chelsea", chelsea.data]] as [ClubKey, typeof rangers.data][]) {
      const match = data ? soon(data.live, data.fixtures) : undefined;
      if (!match) continue;
      const listed = channelsFor(match, listing.value ?? []);
      const mine = carrying(tv.channels, listed);
      out.push({
        title: `${match.home.name} v ${match.away.name}`,
        channels: mine,
        note: mine.length === 0 ? (listed.length ? `Shown in the UK on ${listed.join(", ")}. None of your channels has that name; try the search.` : `No UK channel is listed for ${clubs[key].name}'s match. Try the search.`) : undefined,
      });
    }
    return out;
  }, [tv.account, tv.channels, rangers.data, chelsea.data, listing.value]);

  const searchResults = useMemo(() => {
    if (!tv.channels || typed.trim().length < 2) return null;
    return searchChannels(tv.channels, typed);
  }, [tv.channels, typed]);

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
            <Input accessibilityLabel="Search channels" value={typed} onChangeText={setTyped} placeholder="Search channels" autoCapitalize="none" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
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
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: bottom + 32 }}
      >
        {header}

        {searchResults ? (
          <View>
            <SectionTitle>{searchResults.length ? `Channels (${searchResults.length})` : "No channel has that name"}</SectionTitle>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {searchResults.map((ch) => (
                <View key={ch.id} style={{ width: `${100 / numColumns}%`, paddingHorizontal: 4 }}>
                  <ChannelCard channel={ch} />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {!searchResults && matchChannels.map((section) => (
          <View key={section.title}>
            <SectionTitle>{section.title}</SectionTitle>
            {section.note ? <Text className="px-margin text-[15px] leading-[20px] text-muted-foreground">{section.note}</Text> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {section.channels.map((ch) => (
                <View key={ch.id} style={{ width: `${100 / numColumns}%`, paddingHorizontal: 4 }}>
                  <ChannelCard channel={ch} />
                </View>
              ))}
            </View>
          </View>
        ))}

        {!searchResults && visibleCategories.length > 0 ? (
          <View style={{ width: "100%" }}>
            <SectionTitle>All channels</SectionTitle>
            {visibleCategories.map((cat) => (
              <CategoryRow
                key={cat.id || cat.name}
                category={cat}
                hidden={hiddenCats.includes(cat.id || cat.name)}
                onToggleHide={() => toggleHideCategory(cat.id || cat.name)}
              />
            ))}
          </View>
        ) : null}

        {tv.account ? (
          <View style={readable} className="px-margin pt-group">
            <Button variant="tinted" onPress={signOutOfProvider}>
              Sign out of your provider
            </Button>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
