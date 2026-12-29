import type { ReactNode } from "react";
import { Text as RNText, useWindowDimensions, View } from "react-native";

import { KitFigure } from "@/components/kits/KitFigure";
import { ClubScreen } from "@/components/match/ClubScreen";
import { CoverNote } from "@/components/match/MatchHero";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import type { KitSeason } from "@/lib/kits";
import { READABLE_WIDTH } from "@/lib/layout";
import { cover, fonts, space } from "@/lib/theme";
import { useKits } from "@/lib/useKits";

function SeasonRow({ season, artwork, kitWidth }: { season: KitSeason; artwork: Record<string, string>; kitWidth: number }) {
  return (
    <View className="px-margin pt-group" accessible accessibilityLabel={season.recorded ? `${season.season}: the home colours recorded for that year` : `${season.season}: ${season.kits.map((k) => k.name).join(", ")} kits`}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 34, fontVariant: ["tabular-nums"] }}>
        {season.season}
      </Text>
      <View className="flex-row gap-item pt-stack">
        {season.kits.map((kit) => (
          <View key={kit.name} className="items-center gap-stack">
            <KitFigure kit={kit} artwork={artwork} width={kitWidth} />
            <Text className="text-[13px] leading-[18px] text-muted-foreground">{season.recorded ? "Home colours" : kit.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Skeleton({ kitWidth }: { kitWidth: number }) {
  return (
    <View className="gap-stack px-margin pt-group">
      <View className="h-[28px] w-[96px] rounded-[6px] bg-muted" />
      <View className="flex-row gap-item">
        {["a", "b", "c"].map((k) => (
          <View key={k} style={{ width: kitWidth, height: kitWidth * 1.35 }} className="rounded-control bg-muted" />
        ))}
      </View>
    </View>
  );
}

/** Every season's home, away and third kit, newest first. A new season's kits arrive on their own. */
export function KitsSection({ above }: { above: ReactNode }) {
  const { club } = useClub();
  const { seasons, artwork, loading, failed, retry } = useKits(club.key);
  const { width } = useWindowDimensions();
  const inner = Math.min(width, READABLE_WIDTH) - space.margin * 2;
  const kitWidth = Math.floor(Math.min(132, (inner - space.item * 2) / 3));
  const latest = seasons[0];
  const oldest = seasons[seasons.length - 1];
  return (
    <ClubScreen<KitSeason>
      above={above}
      hero={() =>
        latest ? (
          <View className="items-center" accessible accessibilityLabel={`${club.name} kits, ${latest.season} back to ${oldest.season}`}>
            <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted }}>Latest kits</RNText>
            <RNText style={{ fontFamily: fonts.display, fontSize: 80, lineHeight: 96, color: cover.ink, letterSpacing: -2 }}>
              {latest.season}
            </RNText>
            <RNText style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: cover.ink }}>
              {seasons.length} seasons of kits
            </RNText>
            <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, marginTop: 4 }}>Back to {oldest.season}</RNText>
          </View>
        ) : (
          <CoverNote
            title={failed ? "Couldn't load the kits" : "Kits"}
            detail={failed ? "Check your connection and try again." : "Fetching every season's kits."}
          />
        )
      }
      lead={() =>
        failed ? (
          <View className="px-margin pt-group">
            <Button onPress={retry}>Try again</Button>
          </View>
        ) : loading ? (
          <View>
            <Skeleton kitWidth={kitWidth} />
            <Skeleton kitWidth={kitWidth} />
          </View>
        ) : null
      }
      rows={() => seasons}
      renderRow={(season) => <SeasonRow season={season} artwork={artwork} kitWidth={kitWidth} />}
      keyOf={(season) => season.season}
      separator={false}
      empty=""
      note={club.key === "rangers" ? "Kits as drawn on Wikipedia. Where a season has no drawing, the home colours the club is recorded as wearing that year are shown. New seasons are added as they are announced." : "Kits as drawn on Wikipedia. New seasons are added as they are announced."}
    />
  );
}
