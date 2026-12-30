import { router } from "expo-router";
import { useState } from "react";
import { Text as RNText, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { Crest } from "@/components/match/Crest";
import { CoverNote } from "@/components/match/MatchHero";
import { PlayerFace } from "@/components/match/PlayerFace";
import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import { kickOff, shortDate } from "@/lib/dates";
import { type Club, type ClubKey, type Match, ordinal, type Outcome, type Player, scorers, type TableRow } from "@/lib/football";
import { useClubData } from "@/lib/store";
import { cover, fonts } from "@/lib/theme";
import { useBoard } from "@/lib/useCached";
import { useFindPhotos } from "@/lib/usePhotos";
import { cn } from "@/lib/utils";

const figure = "w-[36px] text-right text-[17px] leading-[22px]";
const columnLabel = "w-[36px] text-right text-[13px] leading-[18px] text-muted-foreground";

type Section = "table" | "scores" | "scorers";
const sections: { value: Section; label: string }[] = [
  { value: "table", label: "Table" },
  { value: "scores", label: "Scores" },
  { value: "scorers", label: "Scorers" },
];

function Position({ table, club, live }: { table: TableRow[]; club: Club; live: boolean }) {
  const row = table.find((r) => r.teamId === club.teamId);
  if (!row) return <CoverNote title="Table not available" detail="The league table appears here once the season starts." />;
  return (
    <View
      className="items-center"
      accessible
      accessibilityLabel={`${ordinal(row.rank)} in the ${club.leagueName}. ${row.points} points from ${row.played} games`}
    >
      <RNText style={{ fontFamily: fonts.display, fontSize: 96, lineHeight: 112, color: cover.ink, letterSpacing: -2 }}>
        {ordinal(row.rank)}
      </RNText>
      <RNText style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: cover.ink }}>{club.leagueName}</RNText>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, marginTop: 4 }}>
        {live ? "As it stands, with the scores in play counted" : `Won ${row.won}, drawn ${row.drawn}, lost ${row.lost}`}
      </RNText>
    </View>
  );
}

function Goals({ table, club }: { table: TableRow[]; club: Club }) {
  const row = table.find((r) => r.teamId === club.teamId);
  if (!row) return <CoverNote title="No goals yet" detail="The scorers appear here once the season starts." />;
  return (
    <View
      className="items-center"
      accessible
      accessibilityLabel={`${row.goalsFor} league goals scored, ${row.goalsAgainst} conceded, in ${row.played} games`}
    >
      <RNText style={{ fontFamily: fonts.display, fontSize: 96, lineHeight: 112, color: cover.ink, letterSpacing: -2 }}>
        {row.goalsFor}
      </RNText>
      <RNText style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: cover.ink }}>League goals scored</RNText>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, marginTop: 4 }}>
        {row.goalsAgainst} conceded in {row.played} games
      </RNText>
    </View>
  );
}

function ColumnLabels({ labels }: { labels: string[] }) {
  return (
    <View className="flex-row items-center px-margin pb-stack pt-group" accessibilityElementsHidden importantForAccessibility="no">
      <View className="flex-1" />
      {labels.map((l) => (
        <Text key={l} className={columnLabel}>
          {l}
        </Text>
      ))}
    </View>
  );
}

const outcomeWords: Record<Outcome, string> = { W: "won", D: "drew", L: "lost" };

/** The last five results as marks, oldest first: a win filled in the club's blue, a draw a quiet fill, a defeat a ring. */
function Form({ form }: { form: Outcome[] }) {
  return (
    <View className="flex-row gap-inline pt-inline" accessibilityElementsHidden importantForAccessibility="no">
      {form.map((o, i) => (
        <View
          key={i}
          className={cn(
            "h-[8px] w-[8px] rounded-full",
            o === "W" && "bg-primary",
            o === "D" && "bg-foreground/25",
            o === "L" && "border border-foreground/40",
          )}
        />
      ))}
    </View>
  );
}

function Row({ row, own }: { row: TableRow; own: boolean }) {
  const recent = row.form?.length ? `, last ${row.form.length}: ${row.form.map((o) => outcomeWords[o]).join(", ")}` : "";
  return (
    <Pressable
      accessibilityRole={own ? undefined : "button"}
      accessibilityHint={own ? undefined : "Opens the team's fixtures, results and squad"}
      disabled={own}
      onPress={() => router.push(`/team/${row.teamId}`)}
      accessibilityLabel={`${ordinal(row.rank)}, ${row.name}, played ${row.played}, goal difference ${row.goalDifference}, ${row.points} points${recent}`}
      className={cn("min-h-[56px] flex-row items-center gap-item px-margin", own ? "bg-primary/10 dark:bg-primary/20" : "bg-background active:bg-secondary")}
    >
      <Text
        style={{ fontFamily: fonts.display, fontSize: 17, lineHeight: 22, fontVariant: ["tabular-nums"] }}
        className={cn("w-[22px] text-center", own ? "text-primary" : "text-muted-foreground")}
      >
        {row.rank}
      </Text>
      <Crest uri={row.crest} size={28} name={row.name} />
      <View className="flex-1">
        <Text numberOfLines={1} className={cn("text-[17px] leading-[22px]", own && "font-bold")}>
          {row.name}
        </Text>
        {row.form?.length ? <Form form={row.form} /> : null}
      </View>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "text-muted-foreground")}>
        {row.played}
      </Text>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "text-muted-foreground")}>
        {row.goalDifference}
      </Text>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "font-bold")}>
        {row.points}
      </Text>
    </Pressable>
  );
}

type ScoreLine = { kind: "title"; id: string; text: string } | { kind: "match"; id: string; match: Match };

/** The league's matches in kick-off order, under the day each is played. */
function scoreLines(matches: Match[]): ScoreLine[] {
  const out: ScoreLine[] = [];
  let day = "";
  for (const match of [...matches].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())) {
    const label = shortDate(match.date);
    if (label !== day) {
      day = label;
      out.push({ kind: "title", id: `t-${label}`, text: label });
    }
    out.push({ kind: "match", id: match.id, match });
  }
  return out;
}

/** One of the league's other matches: each side opens that team. */
function ScoreRow({ match }: { match: Match }) {
  const played = match.state === "live" || match.state === "finished";
  const middle = match.state === "postponed" ? "P–P" : played ? `${match.home.score ?? 0}–${match.away.score ?? 0}` : kickOff(match.date);
  const status = match.state === "live" ? match.clock ?? "Live" : match.state === "finished" ? "FT" : undefined;
  const side = (team: Match["home"], home: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${team.name}. Opens the team`}
      onPress={() => router.push(`/team/${team.id}`)}
      className={cn("min-h-[56px] flex-1 flex-row items-center gap-stack active:opacity-60", home && "justify-end")}
    >
      {home ? (
        <Text numberOfLines={2} className="shrink text-right text-[17px] leading-[22px]">
          {team.name}
        </Text>
      ) : null}
      <Crest uri={team.crest} size={28} name={team.name} />
      {home ? null : (
        <Text numberOfLines={2} className="shrink text-[17px] leading-[22px]">
          {team.name}
        </Text>
      )}
    </Pressable>
  );
  return (
    <View className="flex-row items-center gap-stack px-margin">
      {side(match.home, true)}
      <View
        className="w-[64px] items-center"
        accessible
        accessibilityLabel={played ? `${match.home.score ?? 0} to ${match.away.score ?? 0}${status ? `, ${status}` : ""}` : `Kick-off ${middle}`}
      >
        <Text
          style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }}
          className={played ? undefined : "text-muted-foreground"}
        >
          {middle}
        </Text>
        {status ? (
          <Text className={cn("text-[13px] leading-[16px]", match.state === "live" ? "font-semibold text-destructive" : "text-muted-foreground")}>
            {status}
          </Text>
        ) : null}
      </View>
      {side(match.away, false)}
    </View>
  );
}

type Scorer = { player: Player; goals: number; assists: number; most: number };

/** One player's goals and assists as a bar, measured against the club's leading contributor. */
function ScorerRow({ scorer, club }: { scorer: Scorer; club: ClubKey }) {
  const { player, goals, assists, most } = scorer;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${player.name}, ${goals} ${goals === 1 ? "goal" : "goals"}, ${assists} ${assists === 1 ? "assist" : "assists"}`}
      onPress={() => router.push(`/player/${club}/${player.id}`)}
      className="min-h-[64px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      <PlayerFace player={player} size={44} />
      <View className="flex-1 gap-inline">
        <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px]">
          {player.name}
        </Text>
        <View className="h-[8px] flex-row overflow-hidden rounded-full bg-muted">
          <View style={{ width: `${(goals / most) * 100}%` }} className="bg-primary" />
          <View style={{ width: `${(assists / most) * 100}%` }} className="bg-primary/35" />
        </View>
      </View>
      <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }} className="w-[36px] text-right">
        {goals}
      </Text>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "text-muted-foreground")}>
        {assists}
      </Text>
    </Pressable>
  );
}

function ScorersList({ above }: { above: React.ReactNode }) {
  const { club } = useClub();
  const { data } = useClubData(club.key);
  useFindPhotos(club, data?.squad);
  return (
    <ClubScreen<Scorer>
      above={above}
      hero={(data, club) => <Goals table={data.table} club={club} />}
      lead={(data) => (scorers(data.squad ?? []).length ? <ColumnLabels labels={["G", "A"]} /> : null)}
      rows={(data) => {
        const list = scorers(data.squad ?? []);
        const most = Math.max(1, ...list.map((x) => x.goals + x.assists));
        return list.map((x) => ({ ...x, most }));
      }}
      renderRow={(scorer, club) => <ScorerRow scorer={scorer} club={club.key} />}
      keyOf={(scorer) => scorer.player.id}
      separator={false}
      note="League matches only. G is goals, A is assists; the lighter part of each bar is assists."
      empty="Nobody has scored in the league yet this season."
    />
  );
}

/** The league table, the day's other scores and the club's scorers. */
export function TableSection({ above: outer }: { above: React.ReactNode }) {
  const [section, setSection] = useState<Section>("table");
  const above = (
    <View>
      {outer}
      <View className="px-margin pt-inset">
        <SegmentedControl options={sections} value={section} onChange={setSection} />
    </View>
    </View>
  );
  const { club } = useClub();
  const { data } = useClubData(club.key);
  const board = useBoard(club.league, data?.table);
  if (section === "scorers") return <ScorersList above={above} />;
  if (section === "scores") {
    return (
      <ClubScreen<ScoreLine>
        above={above}
        hero={(_, club) => <Position table={board.rows} club={club} live={board.live} />}
        rows={() => scoreLines(board.matches)}
        renderRow={(line) => (line.kind === "title" ? <SectionTitle>{line.text}</SectionTitle> : <ScoreRow match={line.match} />)}
        keyOf={(line) => line.id}
        separator={false}
        onPull={board.reload}
        note={`The ${club.leagueName}'s current round. Scores renew themselves while matches are on. Tap a team to see its fixtures.`}
        empty={board.failed ? "Couldn't load the other scores. Pull down to try again." : board.loading ? "Loading the scores" : "No league matches in this round yet."}
      />
    );
  }
  return (
    <ClubScreen<TableRow>
      above={above}
      hero={(_, club) => <Position table={board.rows} club={club} live={board.live} />}
      lead={() => <ColumnLabels labels={["P", "GD", "Pts"]} />}
      onPull={board.reload}
      rows={() => board.rows}
      renderRow={(row, club) => <Row row={row} own={row.teamId === club.teamId} />}
      keyOf={(row) => row.teamId}
      separator={false}
      empty="The league table will appear here once the season starts."
    />
  );
}
