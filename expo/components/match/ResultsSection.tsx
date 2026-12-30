import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { CoverNote, MatchHero } from "@/components/match/MatchHero";
import { MatchRow } from "@/components/match/MatchRow";
import { OutcomeMark } from "@/components/match/OutcomeMark";
import { Text } from "@/components/ui/Text";
import { form, type Match } from "@/lib/football";

function Form({ results }: { results: Match[] }) {
  const marks = form(results);
  if (marks.length === 0) return null;
  return (
    <View className="flex-row items-center justify-between px-margin pt-group">
      <Text className="text-[17px] font-semibold leading-[22px]">Last {marks.length === 5 ? "five" : marks.length}</Text>
      <View className="flex-row gap-stack" accessible accessibilityLabel={`Form, oldest first: ${marks.join(", ")}`}>
        {marks.map((o, i) => (
          <OutcomeMark key={i} outcome={o} />
        ))}
      </View>
    </View>
  );
}

/** The season's results, newest first. */
export function ResultsSection({ above }: { above: ReactNode }) {
  return (
    <ClubScreen<Match>
      above={above}
      hero={(data, club) =>
        data.results[0] ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens the goals and highlights"
            onPress={() => router.push(`/match/${club.key}/${data.results[0].id}`)}
            className="active:opacity-70"
          >
            <MatchHero match={data.results[0]} />
            <View className="mt-inset min-h-[44px] items-center justify-center self-center rounded-full bg-white/15 px-margin">
              <Text className="text-[15px] font-semibold text-white">Goals and highlights</Text>
            </View>
          </Pressable>
        ) : (
          <CoverNote title="No results yet" detail="Scores appear here after the first match." />
        )
      }
      lead={(data) => (
        <View>
          <Form results={data.results} />
          <SectionTitle>Earlier this season</SectionTitle>
        </View>
      )}
      rows={(data) => data.results.slice(1)}
      renderRow={(match, club) => <MatchRow match={match} club={club.key} />}
      keyOf={(match) => match.id}
      empty="Earlier results will appear here."
    />
  );
}
