import { router } from "expo-router";
import { View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { Text } from "@/components/ui/Text";
import { dayNumber, kickOff, monthShort } from "@/lib/dates";
import { type ClubKey, type Match, outcome, sides } from "@/lib/football";
import { fonts } from "@/lib/theme";

import { Crest } from "./Crest";
import { OutcomeMark } from "./OutcomeMark";

/** A line of the fixture card: the date, who and where, then the kick-off time or the score. */
export function MatchRow({ match, club, onPress }: { match: Match; club?: ClubKey; onPress?: () => void }) {
  const { own, opponent } = sides(match);
  const result = outcome(match);
  const where = match.atHome ? "Home" : "Away";
  const trailing =
    match.state === "postponed"
      ? "P–P"
      : result
        ? `${own.score}–${opponent.score}`
        : kickOff(match.date);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress ?? (club ? () => router.push(`/match/${club}/${match.id}`) : undefined)}
      disabled={!onPress && !club}
      accessibilityLabel={`${dayNumber(match.date)} ${monthShort(match.date)}, ${where} against ${opponent.name}, ${
        match.competition
      }, ${result ? `${own.score} to ${opponent.score}` : match.state === "postponed" ? "postponed" : `kick-off ${trailing}`}`}
      className="min-h-[68px] flex-row items-center gap-item bg-background px-margin py-stack active:bg-secondary"
    >
      <View className="w-[40px] items-center">
        <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26 }}>{dayNumber(match.date)}</Text>
        <Text className="text-[13px] leading-[16px] text-muted-foreground">{monthShort(match.date)}</Text>
      </View>
      <Crest uri={opponent.crest} size={36} name={opponent.name} />
      <View className="flex-1">
        <View className="flex-row items-center gap-stack">
          <Text numberOfLines={1} className="shrink text-[17px] font-semibold leading-[22px]">
            {opponent.name}
          </Text>
          <View className="rounded-[6px] bg-muted px-[6px] py-[1px]">
            <Text className="text-[13px] font-semibold leading-[18px] text-muted-foreground">{where[0]}</Text>
          </View>
        </View>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {match.competition}
        </Text>
      </View>
      <Text
        style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }}
        className={match.state === "postponed" ? "text-muted-foreground" : undefined}
      >
        {trailing}
      </Text>
      {result ? <OutcomeMark outcome={result} /> : null}
    </Pressable>
  );
}

/** The hairline between two rows, from the opponent's crest to the trailing edge. */
export function RowSeparator() {
  return (
    <View className="bg-background pl-[72px] pr-margin">
      <View className="h-hairline bg-border" />
    </View>
  );
}

export function RowSkeleton() {
  return (
    <View className="min-h-[68px] flex-row items-center gap-item bg-background px-margin">
      <View className="h-[40px] w-[40px] rounded-control bg-muted" />
      <View className="h-[36px] w-[36px] rounded-full bg-muted" />
      <View className="flex-1 gap-stack">
        <View className="h-[14px] w-3/5 rounded-[6px] bg-muted" />
        <View className="h-[12px] w-2/5 rounded-[6px] bg-muted" />
      </View>
      <View className="h-[20px] w-[48px] rounded-[6px] bg-muted" />
    </View>
  );
}
