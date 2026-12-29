import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text as RNText, View } from "react-native";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { CoverNote } from "@/components/match/MatchHero";
import { PlayerFace } from "@/components/match/PlayerFace";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import type { ClubData, ClubKey, Player } from "@/lib/football";
import { useClubData } from "@/lib/store";
import { cover, fonts } from "@/lib/theme";
import { useFindPhotos } from "@/lib/usePhotos";

type Line = { kind: "title"; id: string; text: string } | { kind: "player"; id: string; player: Player };

function lines(data: ClubData): Line[] {
  const out: Line[] = [];
  let group = "";
  for (const player of data.squad ?? []) {
    if (player.position !== group) {
      group = player.position;
      out.push({ kind: "title", id: `t-${group}`, text: `${group}s` });
    }
    out.push({ kind: "player", id: player.id, player });
  }
  return out;
}

function TopScorer({ data }: { data: ClubData }) {
  const squad = data.squad ?? [];
  if (squad.length === 0) return <CoverNote title="Squad not available" detail="Pull down to try again." />;
  const top = [...squad].sort((a, b) => (b.stats.totalGoals ?? 0) - (a.stats.totalGoals ?? 0))[0];
  const goals = top.stats.totalGoals ?? 0;
  if (goals === 0) return <CoverNote title={`${squad.length} players`} detail="This season's squad" />;
  return (
    <View className="items-center" accessible accessibilityLabel={`Top scorer ${top.name}, ${goals} league goals`}>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted }}>Top scorer</RNText>
      <RNText
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontFamily: fonts.display, fontSize: 48, lineHeight: 58, color: cover.ink, letterSpacing: -0.5 }}
      >
        {top.name}
      </RNText>
      <RNText style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: cover.ink }}>
        {goals} league {goals === 1 ? "goal" : "goals"}
      </RNText>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, marginTop: 4 }}>
        {squad.length} players in the squad
      </RNText>
    </View>
  );
}

function PlayerRow({ player, club }: { player: Player; club: ClubKey }) {
  const detail = [player.nationality, player.age ? `${player.age}` : undefined].filter(Boolean).join(", ");
  const apps = player.stats.appearances ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${player.name}, number ${player.number ?? "not set"}, ${detail}, ${apps} appearances`}
      onPress={() => router.push(`/player/${club}/${player.id}`)}
      className="min-h-[64px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      <PlayerFace player={player} size={44} />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px]">
          {player.name}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {player.injured ? `Injured. ${detail}` : detail}
        </Text>
      </View>
      <View className="items-end">
        <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }}>{apps}</Text>
        <Text className="text-[13px] leading-[16px] text-muted-foreground">{apps === 1 ? "game" : "games"}</Text>
      </View>
    </Pressable>
  );
}

export function SquadSection({ above }: { above: ReactNode }) {
  const { club } = useClub();
  const { data } = useClubData(club.key);
  useFindPhotos(club, data?.squad);
  return (
    <ClubScreen<Line>
      above={above}
      hero={(data) => <TopScorer data={data} />}
      rows={(data) => lines(data)}
      renderRow={(line, club) =>
        line.kind === "title" ? <SectionTitle>{line.text}</SectionTitle> : <PlayerRow player={line.player} club={club.key} />
      }
      keyOf={(line) => line.id}
      separator={false}
      empty="The squad will appear here once it is announced."
    />
  );
}
