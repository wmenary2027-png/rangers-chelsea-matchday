import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { Text } from "@/components/ui/Text";
import { shortDate } from "@/lib/dates";
import { useTvMode } from "@/lib/device";
import type { ClubKey, Match } from "@/lib/football";
import { thumbnailUrl } from "@/lib/highlights";
import { symbolProps } from "@/lib/symbols";
import { cover, useThemeColors } from "@/lib/theme";
import { openHighlights, useHighlight, useHighlightsUnreachable } from "@/lib/useHighlight";

const scoreline = (m: Match) => `${m.home.name} ${m.home.score ?? ""}–${m.away.score ?? ""} ${m.away.name}`;

/** The video's own picture with a play mark, or a quiet block while it is being found or when there is none. */
function Thumb({ match, width }: { match: Match; width: number | "100%" }) {
  const c = useThemeColors();
  const tv = useTvMode();
  const { videoId, looking } = useHighlight(match);
  const fill = c.muted;
  const showPlay = !!videoId;
  const thumb = videoId ? thumbnailUrl(videoId) : undefined;

  return (
    <View
      style={{ width, aspectRatio: 16 / 9, borderRadius: 10, backgroundColor: fill, overflow: "hidden" }}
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
        <ActivityIndicator size="small" color={c.mutedForeground} />
      ) : showPlay ? (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: cover.scrim,
          }}
          className="items-center justify-center"
        >
          <SymbolView {...symbolProps("play.fill")} size={16} tintColor={cover.ink} />
        </View>
      ) : videoId ? null : (
        <SymbolView {...symbolProps("soccerball")} size={16} tintColor={c.mutedForeground} />
      )}
    </View>
  );
}

function label(match: Match, found: boolean) {
  return `${scoreline(match)}, ${shortDate(match.date)}. ${found ? "Plays the highlights" : "Highlights not found yet. Opens the match"}`;
}

function Row({ match, club }: { match: Match; club: ClubKey }) {
  const { videoId } = useHighlight(match);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label(match, !!videoId)}
      onPress={() => void openHighlights(match, club)}
      className="min-h-[84px] flex-row items-center gap-item bg-background px-margin py-stack active:bg-secondary"
    >
      <Thumb match={match} width={120} />
      <View className="flex-1">
        <Text numberOfLines={2} className="text-[17px] font-semibold leading-[22px]">
          {scoreline(match)}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {shortDate(match.date)}{match.competition ? ` · ${match.competition}` : ""}
        </Text>
      </View>
    </Pressable>
  );
}

export default function HighlightsScreen() {
  const unreachable = useHighlightsUnreachable();
  return (
    <ClubScreen<Match>
      hero={() => null}
      lead={(data) => (data.results.length > 0 ? <SectionTitle>Match highlights</SectionTitle> : null)}
      rows={(data) => data.results}
      renderRow={(match, club) => <Row match={match} club={club.key} />}
      keyOf={(match) => match.id}
      separator={false}
      empty="No highlights available yet."
      note={unreachable ? "Couldn't reach YouTube from here, so the videos are not shown yet." : "Videos from YouTube, playing here in the app."}
    />
  );
}
