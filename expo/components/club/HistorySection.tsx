import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Text as RNText, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import { ClassicRow } from "@/components/club/ClassicRow";
import { type Classic, classicHours, classics, featured } from "@/lib/classics";
import { useTvMode } from "@/lib/device";
import type { ClubKey } from "@/lib/football";
import { histories } from "@/lib/history";
import { type Honour, newMoments } from "@/lib/honours";
import { type Manager, managers, type Scorer, tenure, topScorers } from "@/lib/people";
import { symbolProps } from "@/lib/symbols";
import { useClassics, usePortraits } from "@/lib/useHistoryExtras";
import { useHonours } from "@/lib/useHonours";
import { wikiImageHeaders } from "@/lib/wikipedia";
import { cover, fonts, useThemeColors } from "@/lib/theme";

type Line =
  | { kind: "title"; id: string; text: string }
  | { kind: "honour"; id: string; name: string; count: number; latest: string }
  | { kind: "moment"; id: string; year: string; text: string }
  | { kind: "note"; id: string; text: string }
  | { kind: "classic"; id: string; classic: Classic }
  | { kind: "all"; id: string; club: ClubKey; count: number; hours: number }
  | { kind: "scorer"; id: string; rank: number; scorer: Scorer; photo?: string }
  | { kind: "manager"; id: string; manager: Manager; photo?: string };

function lines(club: ClubKey, honours: Honour[], videos: Classic[], photos: Record<string, string>, checkedAt?: number): Line[] {
  const h = histories[club];
  const checked = checkedAt
    ? `Counts read from Wikipedia on ${new Date(checkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
    : `Major honours, checked ${h.checked}.`;
  const story = [...h.moments, ...newMoments(club, honours)];
  return [
    { kind: "title", id: "t-honours", text: "Honours" },
    ...honours.map((x): Line => ({ kind: "honour", id: `h-${x.name}`, ...x })),
    { kind: "note", id: "n-honours", text: checked },
    { kind: "title", id: "t-classics", text: "Classic moments" },
    ...videos.filter((v) => featured[club].includes(v.id)).map((classic): Line => ({ kind: "classic", id: classic.id, classic })),
    { kind: "all", id: "all-classics", club, count: videos.length, hours: classicHours(classics[club]) },
    { kind: "title", id: "t-scorers", text: "All-time top goalscorers" },
    ...topScorers[club].map((scorer, i): Line => ({ kind: "scorer", id: `s-${scorer.title}`, rank: i + 1, scorer, photo: photos[scorer.title] })),
    { kind: "note", id: "n-scorers", text: "Goals in competitive matches." },
    { kind: "title", id: "t-story", text: "The story so far" },
    ...story.map((x, i): Line => ({ kind: "moment", id: `m-${i}`, ...x })),
    { kind: "title", id: "t-managers", text: "Managers" },
    ...managers[club].map((manager, i): Line => ({ kind: "manager", id: `mg-${i}`, manager, photo: photos[manager.title] })),
  ];
}

function initials(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase();
}

/** A person from the club's past: his picture where one is known, else his initials. */
function Portrait({ name, photo, size }: { name: string; photo?: string; size: number }) {
  const tv = useTvMode();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden" }} className="items-center justify-center bg-muted">
      {photo ? (
        <Image
          source={{ uri: photo, headers: wikiImageHeaders }}
          style={{ width: size, height: size }}
          contentFit="cover"
          contentPosition="top"
          transition={tv ? 0 : 200}
        />
      ) : (
        <Text style={{ fontFamily: fonts.display, fontSize: size * 0.38, lineHeight: size * 0.5 }} className="text-primary">
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

function AllClassics({ club, count, hours }: { club: ClubKey; count: number; hours: number }) {
  const c = useThemeColors();
  const detail = `Whole matches, season reviews and goals. About ${hours} hours`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`All ${count} classic videos. ${detail}`}
      onPress={() => router.push(`/classics/${club}`)}
      className="min-h-[56px] flex-row items-center gap-item px-margin py-stack active:opacity-60"
    >
      <View className="flex-1">
        <Text className="text-[17px] font-semibold leading-[22px] text-primary">All {count} classic videos</Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">{detail}</Text>
      </View>
      <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} />
    </Pressable>
  );
}

function Row({ line }: { line: Line }) {
  if (line.kind === "title") return <SectionTitle>{line.text}</SectionTitle>;
  if (line.kind === "note") {
    return <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">{line.text}</Text>;
  }
  if (line.kind === "classic") return <ClassicRow classic={line.classic} />;
  if (line.kind === "all") return <AllClassics club={line.club} count={line.count} hours={line.hours} />;
  if (line.kind === "scorer") {
    const { scorer } = line;
    return (
      <View
        accessible
        accessibilityLabel={`${line.rank}, ${scorer.name}, ${scorer.goals} goals, ${scorer.years}`}
        className="min-h-[64px] flex-row items-center gap-item px-margin py-stack"
      >
        <Portrait name={scorer.name} photo={line.photo} size={44} />
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px]">
            {scorer.name}
          </Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{scorer.years}</Text>
        </View>
        <Text style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 34, fontVariant: ["tabular-nums"] }} className="text-primary">
          {scorer.goals}
        </Text>
      </View>
    );
  }
  if (line.kind === "manager") {
    const { manager } = line;
    const years = manager.caretaker ? `${tenure(manager)}, caretaker` : tenure(manager);
    return (
      <View
        accessible
        accessibilityLabel={`${manager.name}, ${years}. ${manager.won.length ? `Won ${manager.won.join(", ")}` : "No major trophy"}`}
        className="min-h-[72px] flex-row items-start gap-item px-margin py-stack"
      >
        <Portrait name={manager.name} photo={line.photo} size={52} />
        <View className="flex-1">
          <Text className="text-[17px] font-semibold leading-[22px]">{manager.name}</Text>
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{years}</Text>
          {manager.won.map((w) => (
            <Text key={w} className="text-[15px] leading-[20px]">
              {w}
            </Text>
          ))}
        </View>
      </View>
    );
  }
  const figure = line.kind === "honour" ? String(line.count) : line.year;
  return (
    <View className="min-h-[52px] flex-row items-center gap-inset px-margin py-stack" accessible>
      <Text
        style={{ fontFamily: fonts.display, fontSize: line.kind === "honour" ? 28 : 22, lineHeight: 34, fontVariant: ["tabular-nums"] }}
        className="w-[52px] text-primary"
      >
        {figure}
      </Text>
      <View className="flex-1">
        {line.kind === "honour" ? (
          <>
            <Text className="text-[17px] font-semibold leading-[22px]">{line.name}</Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">Most recent {line.latest}</Text>
          </>
        ) : (
          <Text className="text-[17px] leading-[22px]">{line.text}</Text>
        )}
      </View>
    </View>
  );
}

function Cover() {
  const { club } = useClub();
  const h = histories[club.key];
  return (
    <View className="items-center" accessible accessibilityLabel={`${club.name}, founded ${h.founded}. ${h.ground}`}>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted }}>Founded</RNText>
      <RNText style={{ fontFamily: fonts.display, fontSize: 96, lineHeight: 112, color: cover.ink, letterSpacing: -2 }}>
        {h.founded}
      </RNText>
      <RNText style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: cover.ink }}>{h.ground}</RNText>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, marginTop: 4 }}>
        Home since {h.groundSince}. {h.nickname}
      </RNText>
    </View>
  );
}

export function HistorySection({ above }: { above: ReactNode }) {
  const { club: selected } = useClub();
  const { honours, checkedAt } = useHonours(selected.key);
  const videos = useClassics(selected.key);
  const photos = usePortraits(selected.key);
  return (
    <ClubScreen<Line>
      above={above}
      hero={() => <Cover />}
      lead={(_, club) => (
        <Text className="px-margin pt-group text-[17px] leading-[24px]">{histories[club.key].intro}</Text>
      )}
      rows={(_, club) => (club.key === selected.key ? lines(club.key, honours, videos, photos, checkedAt) : [])}
      renderRow={(line) => <Row line={line} />}
      keyOf={(line) => line.id}
      separator={false}
      empty=""
      note="Managers and scorers from the clubs' records on Wikipedia, checked December 2026. Videos from YouTube."
    />
  );
}
