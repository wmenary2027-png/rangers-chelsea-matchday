import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Text as RNText, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { CoverNote } from "@/components/match/MatchHero";
import { PlayerFace } from "@/components/match/PlayerFace";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import type { ClubData, ClubKey, Player } from "@/lib/football";
import { useClubData } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { cover, fonts, useThemeColors } from "@/lib/theme";
import { type Absence, backWords, samePlayer } from "@/lib/transfermarkt";
import { useAbsences } from "@/lib/useCached";
import { useFindPhotos } from "@/lib/usePhotos";

type Line =
  | { kind: "title"; id: string; text: string }
  | { kind: "player"; id: string; player: Player; out?: Absence }
  | { kind: "out"; id: string; absence: Absence; player?: Player };

function lines(data: ClubData, absences: Absence[]): Line[] {
  const out: Line[] = [];
  const squad = data.squad ?? [];
  const find = (name: string) => squad.find((p) => samePlayer(p.name, name));
  if (absences.length && squad.length) {
    out.push({ kind: "title", id: "t-out", text: "Injured, suspended and doubtful" });
    for (const absence of absences) out.push({ kind: "out", id: `out-${absence.name}`, absence, player: find(absence.name) });
  }
  let group = "";
  for (const player of data.squad ?? []) {
    if (player.position !== group) {
      group = player.position;
      out.push({ kind: "title", id: `t-${group}`, text: `${group}s` });
    }
    out.push({ kind: "player", id: player.id, player, out: absences.find((a) => samePlayer(a.name, player.name)) });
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

/** A player the club is without: why, and when he is expected back. */
function OutRow({ absence, player, club }: { absence: Absence; player?: Player; club: ClubKey }) {
  const back = backWords(absence);
  const body = (
    <>
      {player ? <PlayerFace player={player} size={44} /> : <View className="h-[44px] w-[44px] rounded-full bg-muted" />}
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px]">
          {absence.name}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {absence.kind === "suspension" ? `Suspended. ${absence.reason}` : absence.kind === "doubt" ? `Doubtful. ${absence.reason}` : absence.reason}
        </Text>
      </View>
      <Text className="max-w-[112px] text-right text-[13px] leading-[18px] text-muted-foreground">{back}</Text>
    </>
  );
  const label = `${absence.name}, ${absence.kind === "suspension" ? "suspended" : absence.kind === "doubt" ? "doubtful" : "injured"}, ${absence.reason}, ${back}`;
  const row = "min-h-[64px] flex-row items-center gap-item px-margin py-stack";
  return player ? (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push(`/player/${club}/${player.id}`)} className={`${row} active:bg-secondary`}>
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label} className={row}>
      {body}
    </View>
  );
}

function TransfersLink({ club }: { club: ClubKey }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Transfers this season. Who signed and who left"
      onPress={() => router.push(`/transfers/${club}`)}
      className="min-h-[56px] flex-row items-center gap-item px-margin pt-inset active:opacity-60"
    >
      <View className="flex-1">
        <Text className="text-[17px] font-semibold leading-[22px]">Transfers this season</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">Who signed and who left</Text>
      </View>
      <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} />
    </Pressable>
  );
}

function PlayerRow({ player, club, out }: { player: Player; club: ClubKey; out?: Absence }) {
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
          {out ? `${out.kind === "suspension" ? "Suspended" : out.kind === "doubt" ? "Doubtful" : "Injured"}. ${detail}` : player.injured ? `Injured. ${detail}` : detail}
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
  const absences = useAbsences(club.key);
  return (
    <ClubScreen<Line>
      above={above}
      hero={(data) => <TopScorer data={data} />}
      lead={(_, club) => <TransfersLink club={club.key} />}
      onPull={absences.reload}
      rows={(data) => lines(data, absences.value ?? [])}
      renderRow={(line, club) =>
        line.kind === "title" ? (
          <SectionTitle>{line.text}</SectionTitle>
        ) : line.kind === "out" ? (
          <OutRow absence={line.absence} player={line.player} club={club.key} />
        ) : (
          <PlayerRow player={line.player} club={club.key} out={line.out} />
        )
      }
      note={absences.value?.length ? (club.key === "chelsea" ? "Injuries and suspensions from Transfermarkt and the Premier League's daily fitness notes." : "Injuries and suspensions as listed by Transfermarkt.") : undefined}
      keyOf={(line) => line.id}
      separator={false}
      empty="The squad will appear here once it is announced."
    />
  );
}
