import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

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

type CareerSpell = { years: string; club: string; appearances?: string; goals?: string };

function cleanWiki(value: string): string {
  return value.replace(/\\[\\[([^\\]|]+\\|([^\\]]+)\\]\\]/g, "$2").replace(/\\[\\[([^\\]]+)\\]\\]/g, "$1").replace(/<ref[^>]*>[\\s\\S]*?<\\/ref>/g, "").replace(/<ref[^/]*\\/>/g, "").replace(/'''+/g, "").replace(/&nbsp;/g, " ").replace(/\\{\\{[^{}]*\\}\\}/g, "").trim();
}

async function fetchCareer(name: string): Promise<CareerSpell[]> {
  const search = await fetch("https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=" + encodeURIComponent(name + " footballer") + "&format=json&origin=*");
  if (!search.ok) throw new Error("Wikipedia search unavailable");
  const results = await search.json();
  const title = results?.query?.search?.[0]?.title;
  if (!title) return [];
  const response = await fetch("https://en.wikipedia.org/w/api.php?action=parse&page=" + encodeURIComponent(title) + "&prop=wikitext&format=json&origin=*");
  if (!response.ok) throw new Error("Wikipedia career record unavailable");
  const page = await response.json();
  const source: string = page?.parse?.wikitext?.["*"] ?? "";
  const infobox = source.match(/\\{\\{\\s*(?:Infobox football biography|Infobox football player)[\\s\\S]*?\\n\\}\\}/i)?.[0] ?? source;
  const spells: CareerSpell[] = [];
  const field = (key: string) => infobox.match(new RegExp("\\|\\s*" + key + "\\s*=\\s*([^\\n]+)", "i"))?.[1]?.trim();
  for (let i = 1; i <= 25; i++) {
    const years = field("years" + i);
    const club = field("clubs" + i);
    if (!years || !club) continue;
    const appearances = field("caps" + i);
    const goals = field("goals" + i);
    const clean = (v?: string) => v ? cleanWiki(v.replace(/^<br\\s*\\/?>(.*)$/i, "$1").replace(/<br\\s*\\/?>(.*)$/i, "$1")) : undefined;
    spells.push({ years: clean(years) ?? years, club: clean(club) ?? club, appearances: clean(appearances), goals: clean(goals) });
  }
  return spells;
}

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
  const [career, setCareer] = useState<CareerSpell[]>([]);
  const [careerLoading, setCareerLoading] = useState(false);
  const [careerError, setCareerError] = useState(false);

  useEffect(() => {
    if (!player) return;
    let active = true;
    setCareerLoading(true);
    setCareerError(false);
    fetchCareer(player.name).then((items) => { if (active) setCareer(items); }).catch(() => { if (active) setCareerError(true); }).finally(() => { if (active) setCareerLoading(false); });
    return () => { active = false; };
  }, [player?.id, player?.name]);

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

      <Text accessibilityRole="header" className="pb-stack pt-group text-[17px] font-semibold leading-[22px]">Career history</Text>
      {careerLoading ? <Text className="py-stack text-[15px] text-muted-foreground">Loading previous clubs…</Text> : null}
      {careerError ? <Text className="py-stack text-[15px] text-muted-foreground">Career history is temporarily unavailable.</Text> : null}
      {!careerLoading && !careerError && career.length === 0 ? <Text className="py-stack text-[15px] text-muted-foreground">No published senior career record found.</Text> : null}
      {career.map((spell, index) => (
        <View key={index} className="border-b-hairline border-border py-stack">
          <Text className="text-[17px] font-semibold leading-[22px]">{spell.club}</Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{spell.years}</Text>
          <View className="mt-1 flex-row gap-5">
            {spell.appearances ? <Text className="text-[14px]">Apps: {spell.appearances}</Text> : null}
            {spell.goals ? <Text className="text-[14px]">Goals: {spell.goals}</Text> : null}
          </View>
        </View>
      ))}

      {data ? (
        <Text className="pt-group text-center text-[13px] leading-[18px] text-muted-foreground">
          Updated {clockTime(data.updatedAt)}
        </Text>
      ) : null}
    </ScrollView>
  );
}
