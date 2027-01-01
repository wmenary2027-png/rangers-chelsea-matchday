import { useState } from "react";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Text as RNText, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { CoverNote } from "@/components/match/MatchHero";
import { Text } from "@/components/ui/Text";
import { shortDate } from "@/lib/dates";
import { useTvMode } from "@/lib/device";
import type { ClubKey, Match } from "@/lib/football";
import { thumbnailUrl, thumbnailUrlSmall } from "@/lib/highlights";
import { symbolProps } from "@/lib/symbols";
import { cover, fonts, useThemeColors } from "@/lib/theme";
import { openHighlights, useHighlight, useHighlightsUnreachable } from "@/lib/useHighlight";

const scoreline = (m: Match) => `${m.home.name} ${m.home.score ?? ""}–${m.away.score ?? ""} ${m.away.name}`;

/** The video's own picture with a play mark, or a quiet block while it is being found or when there is none. */
function Thumb({
  match,
  width,
  onCover = false,
  focused = false,
}: {
  match: Match;
  width: number | "100%";
  onCover?: boolean;
  focused?: boolean;
}) {
  const c = useThemeColors();
  const tv = useTvMode();
  const { videoId, looking } = useHighlight(match);
  const fill = onCover ? cover.fill : c.muted;
  // On TV the play mark only appears on the focused row (loading takes a while, so the cue is clearer).
  // On phone it always shows once the video is known.
  const showPlay = videoId && (!tv || focused);
  const thumb = videoId ? (tv ? thumbnailUrlSmall(videoId) : thumbnailUrl(videoId)) : undefined;
  return (
    <View
      style={{ width, aspectRatio: 16 / 9, borderRadius: onCover ? 16 : 10, backgroundColor: fill, overflow: "hidden" }}
      className="items-center justify-center"
    >
      {thumb ? (
        <Image
          source={{ uri: thumb }}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          contentFit="cover"
          transition={tv ? 0 : 200}
        />
      ) : null}
      {looking ? (
        <ActivityIndicator size="small" color={onCover ? cover.ink : c.mutedForeground} />
      ) : showPlay ? (
        <View
          style={{
            width: onCover ? 56 : 32,
            height: onCover ? 56 : 32,
            borderRadius: 28,
            backgroundColor: cover.scrim,
          }}
          className="items-center justify-center"
        >
          <SymbolView
            {...symbolProps("play.fill")}
            size={onCover ? 26 : 16}
            tintColor={cover.ink}
          />
        </View>
      ) : videoId ? null : (
        <SymbolView
          {...symbolProps("soccerball")}
          size={onCover ? 26 : 16}
          tintColor={c.mutedForeground}
        />
      )}
    </View>
  );
}

function label(match: Match, found: boolean) {
  return `${scoreline(match)}, ${shortDate(match.date)}. ${found ? "Plays the highlights" : "Highlights not found yet. Opens the match"}`;
}

function Latest({ match, club }: { match: Match; club: ClubKey }) {
  const { videoId } = useHighlight(match);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label(match, !!videoId)}
      onPress={() => void openHighlights(match, club)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className="active:opacity-70"
    >
      <Thumb match={match} width="100%" onCover focused={focused} />
      <RNText
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: cover.ink, textAlign: "center", marginTop: 12 }}
      >
        {scoreline(match)}
      </RNText>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, textAlign: "center" }}>
        {shortDate(match.date)}, {match.competition}
      </RNText>
    </Pressable>
  );
}

function Row({ match, club }: { match: Match; club: ClubKey }) {
  const { videoId } = useHighlight(match);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label(match, !!videoId)}
      onPress={() => void openHighlights(match, club)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className="min-h-[84px] flex-row items-center gap-item bg-background px-margin py-stack active:bg-secondary"
    >
      <Thumb match={match} width={120} focused={focused} />
      <View className="flex-1">
        <Text numberOfLines={2} className="text-[17px] font-semibold leading-[22px]">
          {scoreline(match)}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {shortDate(match.date)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function HighlightsScreen() {
  const unreachable = useHighlightsUnreachable();
  return (
    <ClubScreen<Match>
      hero={(data, club) =>
        data.results[0] ? (
          <Latest match={data.results[0]} club={club.key} />
        ) : (
          <CoverNote title="No highlights yet" detail="They appear here after the first match." />
        )
      }
      lead={(data) => (data.results.length > 1 ? <SectionTitle>Earlier matches</SectionTitle> : null)}
      rows={(data) => data.results.slice(1)}
      renderRow={(match, club) => <Row match={match} club={club.key} />}
      keyOf={(match) => match.id}
      separator={false}
      empty=""
      note={unreachable ? "Couldn't reach YouTube from here, so the videos are not shown yet." : "Videos from YouTube, playing here in the app."}
    />
  );
}
