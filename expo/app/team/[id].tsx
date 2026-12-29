import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Crest } from "@/components/match/Crest";
import { MatchRow, RowSeparator, RowSkeleton } from "@/components/match/MatchRow";
import { PlayerFace } from "@/components/match/PlayerFace";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ClubKey, clubKeys, clubs, type Match, ordinal, type Player, sides } from "@/lib/football";
import { readable } from "@/lib/layout";
import { fonts, useThemeColors } from "@/lib/theme";
import { useTeam } from "@/lib/useCached";

type Section = "fixtures" | "results" | "squad";
const sections: { value: Section; label: string }[] = [
  { value: "fixtures", label: "Fixtures" },
  { value: "results", label: "Results" },
  { value: "squad", label: "Squad" },
];

type Line = { kind: "match"; id: string; match: Match } | { kind: "player"; id: string; player: Player };

/** The followed club that one of these two team ids belongs to, if either. */
function followed(teamId: string): ClubKey | undefined {
  return clubKeys.find((key) => clubs[key].teamId === teamId);
}

/** Opens a team: one of the app's own two clubs has its full match page, any other its own page here. */
function openOpponent(match: Match) {
  const { opponent } = sides(match);
  const club = followed(opponent.id);
  if (club) router.push(`/match/${club}/${match.id}`);
  else if (opponent.id) router.push(`/team/${opponent.id}`);
}

function PlayerLine({ player }: { player: Player }) {
  const detail = [player.position, player.nationality, player.age ? `${player.age}` : undefined].filter(Boolean).join(", ");
  const goals = player.stats.totalGoals ?? 0;
  return (
    <View
      accessible
      accessibilityLabel={`${player.name}, ${detail}, ${goals} ${goals === 1 ? "goal" : "goals"}`}
      className="min-h-[64px] flex-row items-center gap-item px-margin py-stack"
    >
      <PlayerFace player={player} size={44} />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px]">
          {player.name}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {detail}
        </Text>
      </View>
      {goals > 0 ? (
        <View className="items-end">
          <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }}>{goals}</Text>
          <Text className="text-[13px] leading-[16px] text-muted-foreground">{goals === 1 ? "goal" : "goals"}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Any other club: what it has coming up, how it has been doing, and who plays for it. */
export default function TeamScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: team, loading, failed, reload } = useTeam(String(id));
  const [section, setSection] = useState<Section>("fixtures");

  const data = team?.data;
  const row = data?.table.find((r) => r.teamId === team?.id);
  const lines: Line[] = !data
    ? []
    : section === "squad"
      ? (data.squad ?? []).map((player) => ({ kind: "player", id: player.id, player }))
      : [...(section === "fixtures" ? [...(data.live ? [data.live] : []), ...data.fixtures] : data.results)].map((match) => ({
          kind: "match",
          id: match.id,
          match,
        }));
  const empty =
    section === "fixtures"
      ? "No fixtures have been announced."
      : section === "results"
        ? "No results yet this season."
        : "The squad is not listed for this team.";

  const header = (
    <View style={readable}>
      <View className="items-center gap-stack px-margin pb-inset pt-group">
        {team ? <Crest uri={team.crest} size={84} name={team.name} /> : <View className="h-[84px] w-[84px] rounded-full bg-muted" />}
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.3 }}
        >
          {team?.name ?? " "}
        </Text>
        {row && team ? (
          <Text className="text-center text-[15px] leading-[20px] text-muted-foreground">
            {ordinal(row.rank)} in the {team.leagueName}, {row.points} points from {row.played} games
          </Text>
        ) : null}
      </View>
      <View className="px-margin pb-stack">
        <SegmentedControl options={sections} value={section} onChange={setSection} />
      </View>
      {!team && loading ? ["a", "b", "c", "d"].map((k) => <RowSkeleton key={k} />) : null}
      {!team && failed ? (
        <View className="gap-item px-margin pt-inset">
          <Text className="text-[17px] leading-[22px] text-muted-foreground">Couldn't load this team.</Text>
          <Button onPress={reload}>Try again</Button>
        </View>
      ) : null}
    </View>
  );

  return (
    <>
      <FlatList
        className="flex-1 bg-background"
        data={lines}
        keyExtractor={(line) => line.id}
        renderItem={({ item }) => (
          <View style={readable}>
            {item.kind === "match" ? <MatchRow match={item.match} onPress={() => openOpponent(item.match)} /> : <PlayerLine player={item.player} />}
          </View>
        )}
        ItemSeparatorComponent={section === "squad" ? undefined : RowSeparator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          team ? <Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">{empty}</Text> : undefined
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={<RefreshControl refreshing={!!team && loading} onRefresh={reload} tintColor={c.primary} colors={[c.primary]} />}
      />
    </>
  );
}
