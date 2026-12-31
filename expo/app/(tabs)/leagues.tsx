import { useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable } from "@/components/ui/Pressable";

import { SectionTitle } from "@/components/match/ClubScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { leagues, type League, scoreboardUrl, standingsUrl } from "@/lib/leagues";
import { parseBoard, parseTable, type Match, type TableRow } from "@/lib/football";
import { fonts } from "@/lib/theme";
import { readable } from "@/lib/layout";

function MatchRow({ match }: { match: Match }) {
  const home = match.home.name;
  const away = match.away.name;
  const score = match.state === "finished" || match.state === "live"
    ? `${match.home.score ?? ""} – ${match.away.score ?? ""}`
    : new Date(match.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <View className="min-h-[48px] flex-row items-center px-margin py-2 border-b border-border">
      <Text numberOfLines={1} className="flex-1 text-[15px]">{home}</Text>
      <Text className="px-2 text-[15px] font-semibold" style={{ fontVariant: ["tabular-nums"] }}>{score}</Text>
      <Text numberOfLines={1} className="flex-1 text-right text-[15px]">{away}</Text>
    </View>
  );
}

function TableRowView({ row }: { row: TableRow }) {
  return (
    <View className="min-h-[40px] flex-row items-center px-margin py-1 border-b border-border">
      <Text className="w-8 text-[14px] text-muted-foreground">{row.rank}</Text>
      <Text numberOfLines={1} className="flex-1 text-[15px]">{row.name}</Text>
      <Text className="w-8 text-center text-[14px] text-muted-foreground">{row.played}</Text>
      <Text className="w-10 text-right text-[15px] font-semibold">{row.points}</Text>
    </View>
  );
}

function LeagueDetail({ league, onBack }: { league: League; onBack: () => void }) {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [table, setTable] = useState<TableRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [scoreRes, tableRes] = await Promise.all([
        fetch(scoreboardUrl(league.slug)),
        fetch(standingsUrl(league.slug)),
      ]);
      if (!scoreRes.ok || !tableRes.ok) throw new Error("Couldn't load league data");
      const [scoreJson, tableJson] = await Promise.all([scoreRes.json(), tableRes.json()]);
      setMatches(parseBoard(scoreJson));
      setTable(parseTable(tableJson, ""));
    } catch {
      setError("Couldn't load this league. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  // Load on first render
  if (matches === null && !loading && !error) void load();

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-margin pt-4 pb-2">
        <Button variant="tinted" onPress={onBack}>Back</Button>
        <Text className="flex-1 text-center text-xl font-bold">{league.name}</Text>
        <View className="w-16" />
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
                    {table.map((row) => <TableRowView key={row.teamId} row={row} />)}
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
      </View>
      <FlatList
        data={leagues}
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
