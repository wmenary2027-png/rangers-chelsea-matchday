import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, Share, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MatchHero } from "@/components/match/MatchHero";
import { HeaderActions, SegmentedControl, Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { shortDate } from "@/lib/dates";
import { type ClubKey, clubs, fetchMatchDetail, type LinePlayer, type LineUp, type Match, type MatchDetail, type Meeting, type Moment, record, sides } from "@/lib/football";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { shareText } from "@/lib/share";
import { useClubData } from "@/lib/store";
import { broadcasters, channelsFor, clubChannels } from "@/lib/tv";
import { useMatchSummary, useTv } from "@/lib/useCached";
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

/** A place to go: a broadcaster, or another team. */
function LinkRow({ title, detail, onPress, label }: { title: string; detail?: string; onPress?: () => void; label?: string }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label ?? [title, detail].filter(Boolean).join(", ")}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      <View className="flex-1">
        <Text className="text-[17px] leading-[22px]">{title}</Text>
        {detail ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{detail}</Text> : null}
      </View>
      {onPress ? <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} /> : null}
    </Pressable>
  );
}

/** Where the match is shown: the UK channels carrying it, then the club's own service. Official broadcasters only. */
function WatchLive({ match, club }: { match: Match; club: ClubKey }) {
  const tv = useTv();
  const shown = broadcasters(channelsFor(match, tv.value ?? []));
  const own = clubChannels[club];
  return (
    <>
      <Heading>Watch live</Heading>
      {!tv.value && tv.loading ? (
        <View className="px-margin">
          <View className="h-[40px] rounded-control bg-muted" />
        </View>
      ) : null}
      {shown.map((b) => (
        <LinkRow key={b.name} title={b.name} detail={b.channels.join(", ")} onPress={b.url ? () => open(b.url as string) : undefined} />
      ))}
      {tv.value && shown.length === 0 ? (
        <Text className="px-margin pb-stack text-[17px] leading-[22px] text-muted-foreground">
          No UK television channel is listed for this match yet.
        </Text>
      ) : null}
      {!tv.value && tv.failed ? (
        <Text className="px-margin pb-stack text-[17px] leading-[22px] text-muted-foreground">Couldn't check the television listing.</Text>
      ) : null}
      {shown.some((b) => b.channels.some((ch) => /^sky sports (cricket|golf|tennis|f1|racing|action|arena|mix|nfl|darts|\+)/i.test(ch))) ? (
        <Text className="px-margin pb-stack text-[13px] leading-[18px] text-muted-foreground">
          Sky puts football on its other sports channels when several matches kick off at once, so this listing is right.
        </Text>
      ) : null}
      <LinkRow title={own.name} detail="The club's own live coverage and commentary" onPress={() => open(own.url)} />
      <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">
        UK broadcasters, which may need a subscription. Each opens on its own site.
      </Text>
    </>
  );
}

/** The report of the match, written by AI on the server from the score, the goals and the figures once it is over. */
function Summary({ matchId }: { matchId: string }) {
  const report = useMatchSummary(matchId);
  const { value } = report;
  const quiet = "px-margin text-[17px] leading-[22px] text-muted-foreground";
  return (
    <>
      <Heading>Match summary</Heading>
      {value?.summary ? (
        <>
          <Text selectable className="px-margin text-[17px] leading-[24px]">
            {value.summary}
          </Text>
          <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">
            Written by AI from the score, the goals and the match figures{value.writtenAt ? `, ${shortDate(value.writtenAt)}` : ""}.
          </Text>
        </>
      ) : value?.unavailable ? (
        <Text className={quiet}>No summary could be written for this match.</Text>
      ) : value?.paused ? (
        <Text className={quiet}>Match summaries are paused for now. This one will be written when they start again.</Text>
      ) : value ? (
        <Text className={quiet}>The summary is being written. It appears here a few minutes after the final whistle.</Text>
      ) : report.failed ? (
        <View className="gap-item px-margin">
          <Text className="text-[17px] leading-[22px] text-muted-foreground">Couldn't load the match summary.</Text>
          <Button onPress={report.reload}>Try again</Button>
        </View>
      ) : (
        <View className="gap-stack px-margin">
          {[0, 1, 2].map((i) => (
            <View key={i} className="h-[20px] rounded-control bg-muted" />
          ))}
        </View>
      )}
    </>
  );
}

function Meetings({ meetings, club }: { meetings: Meeting[]; club: ClubKey }) {
  const { won, drawn, lost } = record(meetings, clubs[club].teamId);
  return (
    <>
      <Heading>Last meetings</Heading>
      <Text className="px-margin pb-stack text-[15px] leading-[20px] text-muted-foreground">
        {clubs[club].name} won {won}, drew {drawn}, lost {lost} of the last {meetings.length}
      </Text>
      {meetings.map((m) => (
        <View
          key={m.id}
          accessible
          accessibilityLabel={`${shortDate(m.date)} ${new Date(m.date).getFullYear()}, ${m.home.name} ${m.home.score ?? 0}, ${m.away.name} ${m.away.score ?? 0}`}
          className="min-h-[52px] flex-row items-center gap-item px-margin"
        >
          <View className="flex-1">
            <Text numberOfLines={1} className="text-[17px] leading-[22px]">
              {m.home.name} v {m.away.name}
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {shortDate(m.date)} {new Date(m.date).getFullYear()}
            </Text>
          </View>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] }}>
            {m.home.score ?? 0}–{m.away.score ?? 0}
          </Text>
        </View>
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
  const toast = useToast();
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
  const { opponent } = sides(match);
  const share = () => {
    Share.share({ message: shareText(match, detail?.moments) }).catch(() =>
      toast.show({ message: "Sharing isn't available here", symbol: "square.and.arrow.up" }),
    );
  };

  return (
    <>
    <HeaderActions actions={[{ label: "Share", icon: "square.and.arrow.up", onPress: share }]} />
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
        {match.state === "scheduled" || match.state === "live" ? <WatchLive match={match} club={clubKey} /> : null}
        {match.state === "finished" && isBackendAvailable() ? <Summary matchId={match.id} /> : null}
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

        {detail && detail.meetings.length > 0 ? <Meetings meetings={detail.meetings} club={clubKey} /> : null}

        {opponent.id ? (
          <>
            <Heading>{opponent.name}</Heading>
            <LinkRow
              title={`${opponent.name}'s fixtures, results and squad`}
              onPress={() => router.push(`/team/${opponent.id}`)}
            />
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
    </>
  );
}
