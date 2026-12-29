import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MatchHero } from "@/components/match/MatchHero";
import { SegmentedControl, Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ClubKey, clubs, fetchMatchDetail, type LinePlayer, type LineUp, type Match, type MatchDetail, type Moment } from "@/lib/football";
import { readable } from "@/lib/layout";
import { useClubData } from "@/lib/store";
import { setMuted, useAlertsWanted, useMuted } from "@/lib/useAlerts";
import { openHighlights, useHighlight } from "@/lib/useHighlight";
import { symbolProps } from "@/lib/symbols";
import { cover, fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function open(url: string) {
  WebBrowser.openBrowserAsync(url).catch(() => {});
}

function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="px-margin pb-stack pt-group text-[17px] font-semibold leading-[22px]">
      {children}
    </Text>
  );
}

function MomentRow({ moment, match }: { moment: Moment; match: Match }) {
  const card = /card/i.test(moment.kind);
  const change = /substitution/i.test(moment.kind);
  const team = moment.home ? match.home.name : match.away.name;
  const detail = change
    ? `${moment.off ? `On for ${moment.off}` : "Substitution"}, ${team}`
    : /own/i.test(moment.kind)
      ? `Own goal, counts for ${team}`
      : `${moment.kind}, ${team}`;
  return (
    <View
      accessible
      accessibilityLabel={`${moment.minute}, ${moment.player}, ${detail}`}
      className="min-h-[52px] flex-row items-center gap-item px-margin py-stack"
    >
      <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26 }} className="w-[52px] text-primary">
        {moment.minute}
      </Text>
      <View className="flex-1">
        <Text className={cn("text-[17px] leading-[22px]", !card && !change && "font-semibold")}>{moment.player}</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {detail}
        </Text>
      </View>
      {card ? (
        <View
          style={{ width: 14, height: 20, borderRadius: 3 }}
          className={/red/i.test(moment.kind) ? "bg-destructive" : "bg-[#f2c200]"}
        />
      ) : null}
    </View>
  );
}

function LineRow({ player, note }: { player: LinePlayer; note?: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${player.number ? `Number ${player.number}, ` : ""}${player.name}${note ? `, ${note}` : ""}`}
      className="min-h-[44px] flex-row items-center gap-item px-margin"
    >
      <Text
        style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }}
        className="w-[36px] text-primary"
      >
        {player.number ?? "–"}
      </Text>
      <Text numberOfLines={1} className="flex-1 text-[17px] leading-[22px]">
        {player.name}
      </Text>
      {note ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{note}</Text> : null}
    </View>
  );
}

function LineUps({ lineUps, match, own }: { lineUps: { home: LineUp; away: LineUp }; match: Match; own: "home" | "away" }) {
  const [side, setSide] = useState<"home" | "away">(own);
  const line = lineUps[side];
  return (
    <>
      <Heading>Line-ups</Heading>
      <View className="px-margin pb-stack">
        <SegmentedControl
          options={[
            { value: "home", label: match.home.name },
            { value: "away", label: match.away.name },
          ]}
          value={side}
          onChange={setSide}
        />
      </View>
      {line.formation ? (
        <Text className="px-margin py-stack text-[13px] leading-[18px] text-muted-foreground">Starting eleven, {line.formation}</Text>
      ) : null}
      {line.starters.map((p) => (
        <LineRow key={p.id} player={p} note={p.changed ? "Went off" : undefined} />
      ))}
      {line.bench.length > 0 ? (
        <Text className="px-margin pb-stack pt-inset text-[13px] leading-[18px] text-muted-foreground">Substitutes</Text>
      ) : null}
      {line.bench.map((p) => (
        <LineRow key={p.id} player={p} note={p.changed ? "Came on" : undefined} />
      ))}
    </>
  );
}

export default function MatchScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const params = useLocalSearchParams<{ club: string; id: string }>();
  const clubKey: ClubKey = params.club === "chelsea" ? "chelsea" : "rangers";
  const club = clubs[clubKey];
  const { data, loading } = useClubData(clubKey);
  const match = data ? [data.live, ...data.results, ...data.fixtures].find((m) => m?.id === params.id) : undefined;

  const highlight = useHighlight(match);
  const alertsOn = useAlertsWanted()[clubKey];
  const muted = useMuted();
  const [detail, setDetail] = useState<MatchDetail>();
  const [failed, setFailed] = useState(false);
  const matchId = match?.id;
  const state = match?.state;

  const load = useCallback(() => {
    if (!match) return;
    setFailed(false);
    fetchMatchDetail(match, club)
      .then(setDetail)
      // A missed update during the match keeps the goals already listed.
      .catch(() => setDetail((before) => (before ? before : (setFailed(true), before))));
    // The match object changes on every refresh; its id and state are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId, state, club]);

  useEffect(load, [load]);

  // While the match is on, a change in the score brings the new goal into the list below.
  const score = `${match?.home.score}-${match?.away.score}`;
  useEffect(() => {
    if (state === "live") load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);
  useEffect(() => {
    if (state !== "live") return;
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [state, load]);

  if (!match) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <Text className="text-center text-[17px] text-muted-foreground">
          {loading ? "Loading the match" : "This match is no longer listed."}
        </Text>
      </View>
    );
  }

  const played = match.state === "finished" || match.state === "live";

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
      <View style={{ backgroundColor: cover[clubKey] }} className="px-margin py-group">
        <View style={readable}>
          <MatchHero match={match} />
        </View>
      </View>

      <View style={readable}>
        {alertsOn && (match.state === "scheduled" || match.state === "live") ? (
          <View className="px-margin pt-inset">
            <Toggle
              label="Mute this match"
              detail="No reminder, goals or full time. For watching on a stream that runs behind."
              value={muted.includes(match.id)}
              onChange={(on) => setMuted(match.id, on)}
            />
          </View>
        ) : null}
        <Heading>Highlights</Heading>
        {detail?.clips.map((clip) => (
          <Pressable
            key={clip.id}
            accessibilityRole="button"
            accessibilityLabel={`Watch: ${clip.title}`}
            onPress={() => open(clip.url)}
            className="min-h-[76px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
          >
            <View className="h-[60px] w-[106px] items-center justify-center overflow-hidden rounded-control bg-muted">
              {clip.thumbnail ? (
                <Image source={{ uri: clip.thumbnail }} style={{ width: 106, height: 60 }} contentFit="cover" transition={200} />
              ) : null}
              <View className="absolute h-[28px] w-[28px] items-center justify-center rounded-full bg-black/60">
                <SymbolView {...symbolProps("play.fill")} size={16} tintColor={cover.ink} />
              </View>
            </View>
            <View className="flex-1">
              <Text numberOfLines={2} className="text-[17px] leading-[22px]">
                {clip.title}
              </Text>
              {clip.seconds ? (
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {Math.floor(clip.seconds / 60)}:{String(clip.seconds % 60).padStart(2, "0")}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ))}
        {highlight.videoId ? (
          <View className="gap-stack px-margin pt-stack">
            <Button variant="tinted" onPress={() => void openHighlights(match, clubKey)}>
              Watch the highlights
            </Button>
          </View>
        ) : played ? null : (
          <Text className="px-margin text-[17px] leading-[22px] text-muted-foreground">
            Goals and highlights appear here once the match has been played.
          </Text>
        )}

        {played ? (
          <>
            <Heading>Timeline</Heading>
            {!detail && !failed ? (
              <View className="gap-item px-margin">
                {[0, 1, 2].map((i) => (
                  <View key={i} className="h-[40px] rounded-control bg-muted" />
                ))}
              </View>
            ) : null}
            {failed ? (
              <View className="gap-item px-margin">
                <Text className="text-[17px] leading-[22px] text-muted-foreground">Couldn't load the match details.</Text>
                <Button onPress={load}>Try again</Button>
              </View>
            ) : null}
            {detail?.moments.map((m) => <MomentRow key={m.id} moment={m} match={match} />)}
            {detail && detail.moments.length === 0 ? (
              <Text className="px-margin text-[17px] leading-[22px] text-muted-foreground">No goals, cards or substitutions recorded.</Text>
            ) : null}
          </>
        ) : null}

        {detail?.lineUps ? (
          <LineUps lineUps={detail.lineUps} match={match} own={match.atHome ? "home" : "away"} />
        ) : detail && !played ? (
          <>
            <Heading>Line-ups</Heading>
            <Text className="px-margin text-[17px] leading-[22px] text-muted-foreground">
              The teams are named about an hour before kick-off.
            </Text>
          </>
        ) : null}

        {detail && played && detail.facts.length > 0 ? (
          <>
            <Heading>Match figures</Heading>
            {detail.facts.map((f) => (
              <View
                key={f.label}
                accessible
                accessibilityLabel={`${f.label}: ${match.home.name} ${f.home}, ${match.away.name} ${f.away}`}
                className="min-h-[44px] flex-row items-center px-margin"
              >
                <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }} className="w-[64px]">
                  {f.home}
                </Text>
                <Text className="flex-1 text-center text-[15px] leading-[20px] text-muted-foreground">{f.label}</Text>
                <Text
                  style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"], color: c.foreground }}
                  className="w-[64px] text-right"
                >
                  {f.away}
                </Text>
              </View>
            ))}
            {detail.factsMissing ? (
              <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">
                Possession, shots and corners were not recorded for this match.
              </Text>
            ) : null}
            {detail.attendance ? (
              <Text className="px-margin pt-inset text-center text-[13px] leading-[18px] text-muted-foreground">
                Attendance {detail.attendance.toLocaleString("en-GB")}
              </Text>
            ) : null}
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}
