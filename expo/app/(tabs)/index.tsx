import { router } from "expo-router";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { AlertsRow } from "@/components/match/AlertsRow";
import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { CoverNote, MatchHero } from "@/components/match/MatchHero";
import { MatchRow } from "@/components/match/MatchRow";
import { ResultsSection } from "@/components/match/ResultsSection";
import { TableSection } from "@/components/match/TableSection";
import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { type Club, type ClubData, type Match, ordinal } from "@/lib/football";
import { symbolProps } from "@/lib/symbols";
import { fonts, useThemeColors } from "@/lib/theme";

/** The match on the cover: the one being played, else the next one with a date. */
function leading(data: ClubData): Match | undefined {
  return data.live ?? data.fixtures.find((m) => m.state === "scheduled");
}

function Standing({ data, club, onOpen }: { data: ClubData; club: Club; onOpen: () => void }) {
  const c = useThemeColors();
  const row = data.table.find((r) => r.teamId === club.teamId);
  if (!row) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${ordinal(row.rank)} in the ${club.leagueName}, ${row.points} points from ${row.played} games. Open the table`}
      onPress={onOpen}
      className="min-h-[72px] flex-row items-center gap-inset px-margin pt-inset active:opacity-60"
    >
      <Text style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40 }} className="text-primary">
        {ordinal(row.rank)}
      </Text>
      <View className="flex-1">
        <Text className="text-[17px] font-semibold leading-[22px]">{club.leagueName}</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {row.points} points from {row.played} games
        </Text>
      </View>
      <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} />
    </Pressable>
  );
}

type Section = "fixtures" | "results" | "table";

const sections: { value: Section; label: string }[] = [
  { value: "fixtures", label: "Fixtures" },
  { value: "results", label: "Results" },
  { value: "table", label: "Table" },
];

/** The club's matches: those to come, those played, and where they leave it in the table. */
export default function MatchesTab() {
  const [section, setSection] = useState<Section>("fixtures");
  const above = (
    <View className="px-margin pt-inset gap-3">
      <View className="flex-row justify-end">
        <Pressable onPress={() => router.push("/settings")} className="px-3 py-1.5 rounded-lg bg-secondary">
          <Text className="text-sm font-semibold text-foreground">Settings</Text>
        </Pressable>
      </View>
      <SegmentedControl options={sections} value={section} onChange={setSection} />
    </View>
  );
  if (section === "results") return <ResultsSection above={above} />;
  if (section === "table") return <TableSection above={above} />;
  return (
    <ClubScreen<Match>
      above={above}
      hero={(data, club) => {
        const match = leading(data);
        return match ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens the match"
            onPress={() => router.push(`/match/${club.key}/${match.id}`)}
            className="active:opacity-70"
          >
            <MatchHero match={match} />
          </Pressable>
        ) : (
          <CoverNote title="No fixtures announced" detail="New dates appear here as soon as they are set." />
        );
      }}
      lead={(data, club) => (
        <View>
          <Standing data={data} club={club} onOpen={() => setSection("table")} />
          <AlertsRow club={club} />
          <SectionTitle>Coming up</SectionTitle>
        </View>
      )}
      rows={(data) => {
        const first = leading(data);
        return data.fixtures.filter((m) => m.id !== first?.id);
      }}
      renderRow={(match, club) => <MatchRow match={match} club={club.key} />}
      keyOf={(match) => match.id}
      empty="No further fixtures have been announced yet."
    />
  );
}
