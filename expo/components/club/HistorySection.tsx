import type { ReactNode } from "react";
import { Text as RNText, View } from "react-native";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import type { ClubKey } from "@/lib/football";
import { histories } from "@/lib/history";
import { type Honour, newMoments } from "@/lib/honours";
import { useHonours } from "@/lib/useHonours";
import { cover, fonts } from "@/lib/theme";

type Line =
  | { kind: "title"; id: string; text: string }
  | { kind: "honour"; id: string; name: string; count: number; latest: string }
  | { kind: "moment"; id: string; year: string; text: string }
  | { kind: "note"; id: string; text: string };

function lines(club: ClubKey, honours: Honour[], checkedAt?: number): Line[] {
  const h = histories[club];
  const checked = checkedAt
    ? `Counts read from Wikipedia on ${new Date(checkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
    : `Major honours, checked ${h.checked}.`;
  return [
    { kind: "title", id: "t-honours", text: "Honours" },
    ...honours.map((x): Line => ({ kind: "honour", id: `h-${x.name}`, ...x })),
    { kind: "note", id: "n-honours", text: checked },
    { kind: "title", id: "t-story", text: "The story so far" },
    ...h.moments.map((x): Line => ({ kind: "moment", id: `m-${x.year}`, ...x })),
    ...newMoments(club, honours).map((x, i): Line => ({ kind: "moment", id: `new-${i}`, ...x })),
  ];
}

function Row({ line }: { line: Line }) {
  if (line.kind === "title") return <SectionTitle>{line.text}</SectionTitle>;
  if (line.kind === "note") {
    return <Text className="px-margin pt-stack text-[13px] leading-[18px] text-muted-foreground">{line.text}</Text>;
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
  return (
    <ClubScreen<Line>
      above={above}
      hero={() => <Cover />}
      lead={(_, club) => (
        <Text className="px-margin pt-group text-[17px] leading-[24px]">{histories[club.key].intro}</Text>
      )}
      rows={(_, club) => lines(club.key, honours, checkedAt)}
      renderRow={(line) => <Row line={line} />}
      keyOf={(line) => line.id}
      separator={false}
      empty=""
    />
  );
}
