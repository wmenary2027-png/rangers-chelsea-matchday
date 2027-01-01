import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PlayerFace } from "@/components/match/PlayerFace";
import { Text } from "@/components/ui/Text";
import { clockTime } from "@/lib/dates";
import { type ClubKey, clubs } from "@/lib/football";
import { readable } from "@/lib/layout";
import { useClubData } from "@/lib/store";
import { fonts } from "@/lib/theme";
import { fitnessWords } from "@/lib/transfermarkt";
import { useAbsences } from "@/lib/useCached";

const outfield: [string, string][] = [
  ["appearances", "Games"],
  ["totalGoals", "Goals"],
  ["goalAssists", "Assists"],
  ["totalShots", "Shots"],
  ["yellowCards", "Yellows"],
  ["redCards", "Reds"],
];
const keeper: [string, string][] = [
  ["appearances", "Games"],
  ["saves", "Saves"],
  ["goalsConceded", "Conceded"],
  ["yellowCards", "Yellows"],
  ["redCards", "Reds"],
  ["subIns", "As sub"],
];

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-[48px] flex-row items-center justify-between gap-inset border-b-hairline border-border py-stack">
      <Text className="text-[17px] leading-[22px] text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right text-[17px] leading-[22px]">{value}</Text>
    </View>
  );
}

export default function PlayerScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ club: string; id: string }>();
  const clubKey: ClubKey = params.club === "chelsea" ? "chelsea" : "rangers";
  const absences = useAbsences(clubKey);
  const club = clubs[clubKey];
  const { data, loading } = useClubData(clubKey);
  const player = data?.squad?.find((p) => p.id === params.id);

  if (!player) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <Text className="text-center text-[17px] text-muted-foreground">
          {loading ? "Loading the squad" : "This player is no longer in the squad."}
        </Text>
      </View>
    );
  }

  const figures = player.position === "Goalkeeper" ? keeper : outfield;
  const born = player.born
    ? new Date(player.born).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : undefined;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
    >
      <Stack.Screen options={{ title: player.name }} />
      <View className="flex-row items-center gap-inset">
        <PlayerFace player={player} size={88} />
        <View className="flex-1">
          <Text style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40 }}>{player.name}</Text>
          <Text className="text-[17px] leading-[22px] text-muted-foreground">
            {player.position}
            {player.number ? `, number ${player.number}` : ""}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{club.name}</Text>
        </View>
      </View>

      <Text accessibilityRole="header" className="pb-stack pt-group text-[17px] font-semibold leading-[22px]">
        {club.leagueName} this season
      </Text>
      <View className="flex-row flex-wrap">
        {figures.map(([name, label]) => (
          <View key={name} className="w-1/3 py-stack" accessible accessibilityLabel={`${label} ${player.stats[name] ?? 0}`}>
            <Text style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40, fontVariant: ["tabular-nums"] }} className="text-primary">
              {player.stats[name] ?? 0}
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">{label}</Text>
          </View>
        ))}
      </View>

      <Text accessibilityRole="header" className="pb-stack pt-group text-[17px] font-semibold leading-[22px]">
        Profile
      </Text>
      {player.age ? <Fact label="Age" value={String(player.age)} /> : null}
      {born ? <Fact label="Born" value={born} /> : null}
      {player.nationality ? <Fact label="Nationality" value={player.nationality} /> : null}
      {player.heightCm ? <Fact label="Height" value={`${player.heightCm} cm`} /> : null}
      <Fact label="Fitness" value={fitnessWords(player.name, player.injured, absences.value)} />

      {data ? (
        <Text className="pt-group text-center text-[13px] leading-[18px] text-muted-foreground">
          Updated {clockTime(data.updatedAt)}
        </Text>
      ) : null}
    </ScrollView>
  );
}
