import { Text, View } from "react-native";

import { useNow } from "@/components/native";
import { kickOff, shortDate, untilKickOff } from "@/lib/dates";
import type { Match, Side } from "@/lib/football";
import { cover, fonts } from "@/lib/theme";

import { Crest } from "./Crest";

function Team({ side }: { side: Side }) {
  return (
    <View className="flex-1 items-center gap-stack">
      <Crest uri={side.crest} size={60} name={side.name} />
      <Text
        numberOfLines={2}
        style={{ fontFamily: fonts.displayMedium, fontSize: 22, lineHeight: 26, color: cover.ink, textAlign: "center" }}
      >
        {side.name}
      </Text>
    </View>
  );
}

/** One match at full size on the cover: the next kick-off, the score while it is on, or the latest result. */
export function MatchHero({ match }: { match: Match }) {
  const now = useNow("minute");
  const played = match.state === "finished" || match.state === "live";
  const figure = played ? `${match.home.score ?? 0}–${match.away.score ?? 0}` : kickOff(match.date);
  const status =
    match.state === "live"
      ? `Live ${match.clock ?? ""}`.trim()
      : match.state === "finished"
        ? "Full time"
        : match.state === "postponed"
          ? "Postponed"
          : untilKickOff(match.date, now.getTime());
  const place = match.venue ? `${shortDate(match.date)}, ${match.venue}` : shortDate(match.date);
  return (
    <View
      accessible
      accessibilityLabel={`${match.home.name} against ${match.away.name}, ${match.competition}. ${
        played ? `${match.home.score ?? 0} to ${match.away.score ?? 0}` : `Kick-off ${figure}`
      }. ${status}. ${place}`}
    >
      <Text style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, textAlign: "center" }}>{match.competition}</Text>
      <View className="mt-inset flex-row items-start">
        <Team side={match.home} />
        <View className="items-center px-inline" style={{ minWidth: 124 }}>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 60,
              lineHeight: 70,
              color: cover.ink,
              letterSpacing: -1,
              fontVariant: ["tabular-nums"],
            }}
          >
            {figure}
          </Text>
        </View>
        <Team side={match.away} />
      </View>
      <View className="mt-inset items-center gap-inline">
        <View className="flex-row items-center gap-stack">
          {match.state === "live" ? (
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cover.live }} />
          ) : null}
          <Text style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: cover.ink }}>{status}</Text>
        </View>
        <Text style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, textAlign: "center" }}>{place}</Text>
      </View>
    </View>
  );
}

/** What the cover says when there is no match to show. */
export function CoverNote({ title, detail }: { title: string; detail?: string }) {
  return (
    <View className="items-center gap-inline py-inset">
      <Text style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: cover.ink, textAlign: "center" }}>
        {title}
      </Text>
      {detail ? (
        <Text style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, textAlign: "center" }}>{detail}</Text>
      ) : null}
    </View>
  );
}

/** The shape of the hero while the first scores are on their way. */
export function HeroSkeleton() {
  const block = { backgroundColor: cover.fill, borderRadius: 8 };
  return (
    <View className="items-center" accessibilityLabel="Loading matches">
      <View style={[block, { width: 140, height: 14 }]} />
      <View className="mt-inset flex-row items-center justify-between self-stretch px-inset">
        <View style={[block, { width: 60, height: 60, borderRadius: 30 }]} />
        <View style={[block, { width: 110, height: 56 }]} />
        <View style={[block, { width: 60, height: 60, borderRadius: 30 }]} />
      </View>
      <View style={[block, { width: 180, height: 14, marginTop: 44 }]} />
    </View>
  );
}
