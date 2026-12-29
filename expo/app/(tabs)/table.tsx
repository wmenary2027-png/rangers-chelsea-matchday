import { Text as RNText, View } from "react-native";

import { ClubScreen } from "@/components/match/ClubScreen";
import { Crest } from "@/components/match/Crest";
import { CoverNote } from "@/components/match/MatchHero";
import { Text } from "@/components/ui/Text";
import { type Club, type ClubData, ordinal, type TableRow } from "@/lib/football";
import { cover, fonts } from "@/lib/theme";
import { cn } from "@/lib/utils";

const figure = "w-[36px] text-right text-[17px] leading-[22px]";

function Position({ data, club }: { data: ClubData; club: Club }) {
  const row = data.table.find((r) => r.teamId === club.teamId);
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
        Won {row.won}, drawn {row.drawn}, lost {row.lost}
      </RNText>
    </View>
  );
}

function ColumnLabels() {
  const label = "w-[36px] text-right text-[13px] leading-[18px] text-muted-foreground";
  return (
    <View className="flex-row items-center px-margin pb-stack pt-group" accessibilityElementsHidden importantForAccessibility="no">
      <View className="flex-1" />
      <Text className={label}>P</Text>
      <Text className={label}>GD</Text>
      <Text className={label}>Pts</Text>
    </View>
  );
}

function Row({ row, own }: { row: TableRow; own: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel={`${ordinal(row.rank)}, ${row.name}, played ${row.played}, goal difference ${row.goalDifference}, ${row.points} points`}
      className={cn("min-h-[52px] flex-row items-center gap-item px-margin", own ? "bg-primary/10 dark:bg-primary/20" : "bg-background")}
    >
      <Text
        style={{ fontFamily: fonts.display, fontSize: 17, lineHeight: 22, fontVariant: ["tabular-nums"] }}
        className={cn("w-[22px] text-center", own ? "text-primary" : "text-muted-foreground")}
      >
        {row.rank}
      </Text>
      <Crest uri={row.crest} size={28} name={row.name} />
      <Text numberOfLines={1} className={cn("flex-1 text-[17px] leading-[22px]", own && "font-bold")}>
        {row.name}
      </Text>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "text-muted-foreground")}>
        {row.played}
      </Text>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "text-muted-foreground")}>
        {row.goalDifference}
      </Text>
      <Text style={{ fontVariant: ["tabular-nums"] }} className={cn(figure, "font-bold")}>
        {row.points}
      </Text>
    </View>
  );
}

export default function TableScreen() {
  return (
    <ClubScreen<TableRow>
      hero={(data, club) => <Position data={data} club={club} />}
      lead={() => <ColumnLabels />}
      rows={(data) => data.table}
      renderRow={(row, club) => <Row row={row} own={row.teamId === club.teamId} />}
      keyOf={(row) => row.teamId}
      separator={false}
      empty="The league table will appear here once the season starts."
    />
  );
}
