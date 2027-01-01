import { useState, useEffect, useRef } from "react";
import { FlatList, View, ScrollView, PanResponder, Platform, TextInput, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable } from "@/components/ui/Pressable";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { SectionTitle } from "@/components/match/ClubScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { leagues, type League, scoreboardUrl, standingsUrl } from "@/lib/leagues";
import { parseBoard, parseTable, type Match, type TableRow } from "@/lib/football";
import { fonts } from "@/lib/theme";
import { readable } from "@/lib/layout";

const screenWidth = Dimensions.get("window").width;

function MatchRow({ match }: { match: Match }) {
  const home = match.home.name;
  const away = match.away.name;
  const score = match.state === "finished" || match.state === "live"
    ? `${match.home.score ?? ""} – ${match.away.score ?? ""}`
    : new Date(match.date).toLocaleDateString([], { day: "numeric", month: "short" }) + " " + new Date(match.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <View className="min-h-[48px] flex-row items-center px-margin py-2 border-b border-border">
      <Text numberOfLines={1} className="flex-1 text-[15px]">{home}</Text>
      <Text className="px-2 text-[15px] font-semibold" style={{ fontVariant: ["tabular-nums"] }}>{score}</Text>
      <Text numberOfLines={1} className="flex-1 text-right text-[15px]">{away}</Text>
    </View>
  );
}

function useSwipeBack(onBack: () => void) {
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => g.x0 > screenWidth - 60 && g.dx < -15 && Math.abs(g.dy) < 25,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -50) onBack();
      },
    })
  ).current;
  return Platform.OS === "web" ? {} : pan.panHandlers;
}

const cacheKey = (slug: string, teamId: string) => `fixtures-${slug}-${teamId}`;

async function fetchUpcoming(slug: string, teamId: string): Promise<Match[]> {
  const key = cacheKey(slug, teamId);
  const cached = await AsyncStorage.getItem(key);
  if (cached) {
    const { at, data } = JSON.parse(cached);
    if (Date.now() - at < 6 * 60 * 60_000) return data;
  }
  const out: Match[] = [];
  const today = new Date();
  const dates: string[] = [];
  for (let i = 0; i < 60; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    dates.push(`${yyyy}${mm}${dd}`);
  }
  const results = await Promise.all(
    dates.map(async (dateStr) => {
      try {
        const res = await fetch(`${scoreboardUrl(slug)}?dates=${dateStr}`);
        if (!res.ok) return [];
        const json = await res.json();
        return parseBoard(json);
      } catch {
        return [];
      }
    })
  );
  for (const matches of results) {
    for (const m of matches) {
      if ((m.home.id === teamId || m.away.id === teamId) && (m.state === "scheduled" || m.state === "live" || new Date(m.date) > today)) {
        out.push(m);
      }
    }
  }
  out.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  await AsyncStorage.setItem(key, JSON.stringify({ at: Date.now(), data: out }));
  return out;
}

function TeamDetail({ row, league, onBack }: { row: TableRow; league: League; onBack: () => void }) {
  const gd = Number(row.goalDifference);
  const gdText = gd > 0 ? `+${gd}` : String(gd);
  const swipe = useSwipeBack(onBack);
  const insets = useSafeAreaInsets();
  const [fixtures, setFixtures] = useState<Match[]>([]);
  const [loadingFixtures, setLoadingFixtures] = useState(true);

  useEffect(() => {
    const load = async () => {
      const upcoming = await fetchUpcoming(league.slug, row.teamId);
      setFixtures(upcoming);
      setLoadingFixtures(false);
    };
    void load();
  }, [league.slug, row.teamId]);

  const header = (
    <View>
      <View className="gap-2 py-4">
        <Text className="text-[15px] text-muted-foreground">Position</Text>
        <Text className="text-[28px] font-bold">{row.rank}</Text>
      </View>
      <View className="flex-row gap-4 py-2">
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Played</Text>
          <Text className="text-[20px] font-semibold">{row.played}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Won</Text>
          <Text className="text-[20px] font-semibold">{row.won}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Drawn</Text>
          <Text className="text-[20px] font-semibold">{row.drawn}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Lost</Text>
          <Text className="text-[20px] font-semibold">{row.lost}</Text>
        </View>
      </View>
      <View className="flex-row gap-4 py-2">
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Goals For</Text>
          <Text className="text-[20px] font-semibold">{row.goalsFor}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Goals Against</Text>
          <Text className="text-[20px] font-semibold">{row.goalsAgainst}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">GD</Text>
          <Text className="text-[20px] font-semibold">{gdText}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-[13px] text-muted-foreground">Points</Text>
          <Text className="text-[20px] font-semibold">{row.points}</Text>
        </View>
      </View>
      {row.form && row.form.length > 0 ? (
        <View className="py-2">
          <Text className="text-[13px] text-muted-foreground">Form</Text>
          <Text className="text-[18px] font-semibold">{row.form.join(" ")}</Text>
        </View>
      ) : null}
      <SectionTitle>Upcoming fixtures</SectionTitle>
      {loadingFixtures ? <Text className="text-muted-foreground px-margin">Loading…</Text> : null}
    </View>
  );

  return (
    <View className="flex-1 bg-background" {...swipe}>
      <View className="px-margin pb-2 flex-row items-center" style={{ paddingTop: insets.top + 12 }}>
        <Pressable onPress={onBack} className="mr-2">
          <Text className="text-[17px] text-primary">‹ Back</Text>
        </Pressable>
        <Text className="flex-1 text-center text-xl font-bold">{row.name}</Text>
      </View>
      <FlatList
        className="flex-1"
        data={fixtures}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MatchRow match={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={loadingFixtures ? null : <Text className="text-muted-foreground px-margin">No upcoming fixtures.</Text>}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      />
    </View>
  );
}

function TableRowView({ row, onPress }: { row: TableRow; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="min-h-[48px] flex-row items-center px-margin py-2 border-b border-border active:bg-secondary">
      <Text className="w-8 text-[14px] text-muted-foreground">{row.rank}</Text>
      <Text numberOfLines={1} className="flex-1 text-[15px]">{row.name}</Text>
      <Text className="w-8 text-center text-[14px] text-muted-foreground">{row.played}</Text>
      <Text className="w-10 text-right text-[15px] font-semibold">{row.points}</Text>
    </Pressable>
  );
}

function LeagueDetail({ league, onBack }: { league: League; onBack: () => void }) {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [table, setTable] = useState<TableRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<TableRow | null>(null);
  const swipe = useSwipeBack(onBack);
  const insets = useSafeAreaInsets();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [scoreRes, tableRes] = await Promise.allSettled([
        fetch(scoreboardUrl(league.slug)),
        fetch(standingsUrl(league.slug)),
      ]);
      let scoreData: Match[] = [];
      let tableData: TableRow[] = [];
      if (scoreRes.status === "fulfilled" && scoreRes.value.ok) {
        const json = await scoreRes.value.json();
        scoreData = parseBoard(json);
      }
      if (tableRes.status === "fulfilled" && tableRes.value.ok) {
        const json = await tableRes.value.json();
        tableData = parseTable(json, "");
      }
      if (scoreData.length === 0 && tableData.length === 0) {
        throw new Error("No data available");
      }
      setMatches(scoreData);
      setTable(tableData);
    } catch {
      setError("Couldn't load this league. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [league.slug]);

  if (selectedTeam) {
    return <TeamDetail row={selectedTeam} league={league} onBack={() => setSelectedTeam(null)} />;
  }

  return (
    <View className="flex-1 bg-background" {...swipe}>
      <View className="px-margin pb-2 flex-row items-center" style={{ paddingTop: insets.top + 12 }}>
        <Pressable onPress={onBack} className="mr-2">
          <Text className="text-[17px] text-primary">‹ Back</Text>
        </Pressable>
        <Text className="flex-1 text-center text-xl font-bold">{league.name}</Text>
      </View>
      {loading ? (
        <Text className="px-margin text-muted-foreground">Loading…</Text>
      ) : error ? (
        <View className="px-margin gap-2">
          <Text className="text-muted-foreground">{error}</Text>
          <Button onPress={load}>Try again</Button>
        </View>
      ) : (
        <FlatList
          data={[{ kind: "matches" }, { kind: "table" }] as const}
          keyExtractor={(item) => item.kind}
          renderItem={({ item }) => {
            if (item.kind === "matches") {
              return (
                <View>
                  <SectionTitle>Today's matches</SectionTitle>
                  {matches && matches.length > 0 ? (
                    matches.map((m) => <MatchRow key={m.id} match={m} />)
                  ) : (
                    <Text className="px-margin text-muted-foreground">No matches today.</Text>
                  )}
                </View>
              );
            }
            return (
              <View>
                <SectionTitle>Standings</SectionTitle>
                {table && table.length > 0 ? (
                  <>
                    <View className="flex-row items-center px-margin py-1">
                      <Text className="w-8 text-[12px] text-muted-foreground">#</Text>
                      <Text className="flex-1 text-[12px] text-muted-foreground">Team</Text>
                      <Text className="w-8 text-center text-[12px] text-muted-foreground">P</Text>
                      <Text className="w-10 text-right text-[12px] text-muted-foreground">Pts</Text>
                    </View>
                    {table.map((row) => (
                      <TableRowView key={row.teamId} row={row} onPress={() => setSelectedTeam(row)} />
                    ))}
                  </>
                ) : (
                  <Text className="px-margin text-muted-foreground">No standings available.</Text>
                )}
              </View>
            );
          }}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

export default function LeaguesTab() {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<League | null>(null);
  const [query, setQuery] = useState("");

  const filtered = leagues.filter((l) =>
    l.name.toLowerCase().includes(query.toLowerCase()) || l.country.toLowerCase().includes(query.toLowerCase())
  );

  if (selected) {
    return <LeagueDetail league={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View style={readable}>
        <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40 }} className="px-margin pt-4">
          Leagues
        </Text>
        <Text className="px-margin pb-2 text-[13px] text-muted-foreground">
          Worldwide leagues and today's matches. Rangers & Chelsea stay on the Matches tab.
        </Text>
        <View className="px-margin pb-2">
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search leagues"
            className="bg-secondary rounded-lg px-3 py-2 text-[16px]"
            placeholderTextColor="#888"
          />
        </View>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.slug}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelected(item)}
            className="min-h-[56px] flex-row items-center px-margin py-3 border-b border-border active:bg-secondary"
          >
            <View className="flex-1">
              <Text className="text-[17px] font-semibold">{item.name}</Text>
              <Text className="text-[13px] text-muted-foreground">{item.country}</Text>
            </View>
            <Text className="text-muted-foreground">›</Text>
          </Pressable>
        )}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      />
    </View>
  );
}
