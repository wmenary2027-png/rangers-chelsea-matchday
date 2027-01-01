import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";

import { Text } from "@/components/ui/Text";
import { Button } from "@/components/ui/Button";

interface Season {
  year: string;
  team: string;
  league: string;
  apps?: number;
  goals?: number;
  assists?: number;
}

async function fetchCareer(playerId: string): Promise<{ name: string; photo?: string; seasons: Season[] }> {
  const res = await fetch(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${playerId}/overview`);
  if (!res.ok) throw new Error("Failed");
  const json = await res.json();
  const name = json?.athlete?.displayName ?? json?.athlete?.fullName ?? "Player";
  const photo = json?.athlete?.headshot?.href;
  const seasons: Season[] = [];
  for (const s of json?.statistics?.splits?.categories?.[0]?.splits ?? []) {
    const year = s.displayName ?? s.season ?? "";
    const team = s.team?.displayName ?? s.team?.shortDisplayName ?? "";
    const league = s.league?.name ?? s.league?.abbreviation ?? "";
    const stats: Record<string, number> = {};
    for (const st of s.stats ?? []) if (typeof st.value === "number") stats[st.name] = st.value;
    seasons.push({
      year: String(year),
      team,
      league,
      apps: stats.appearances ?? stats.gamesPlayed,
      goals: stats.totalGoals ?? stats.goals,
      assists: stats.goalAssists ?? stats.assists,
    });
  }
  seasons.sort((a, b) => b.year.localeCompare(a.year));
  return { name, photo, seasons };
}

export default function PlayerScreen() {
  const params = useLocalSearchParams<{ id: string; club?: string }>();
  const id = params.id;
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{ name: string; photo?: string; seasons: Season[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError(false);
    try {
      const result = await fetchCareer(id);
      setData(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Text className="text-muted-foreground">Loading…</Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin gap-2">
        <Text className="text-muted-foreground">Couldn't load player.</Text>
        <Button onPress={load}>Try again</Button>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: data.name }} />
      <FlatList
        className="flex-1 bg-background"
        data={data.seasons}
        keyExtractor={(s, i) => `${s.year}-${s.team}-${i}`}
        ListHeaderComponent={
          <View className="items-center py-4">
            {data.photo ? (
              <Image source={{ uri: data.photo }} style={{ width: 80, height: 80, borderRadius: 40 }} />
            ) : null}
            <Text className="text-xl font-bold mt-2">{data.name}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-margin py-2 border-b border-border">
            <Text className="text-[15px] font-semibold">{item.year} · {item.team}</Text>
            <Text className="text-[13px] text-muted-foreground">{item.league}</Text>
            <Text className="text-[13px]">
              {item.apps ?? "-"} apps · {item.goals ?? 0} goals · {item.assists ?? 0} assists
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text className="px-margin text-muted-foreground">No career data available.</Text>}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      />
    </>
  );
}
