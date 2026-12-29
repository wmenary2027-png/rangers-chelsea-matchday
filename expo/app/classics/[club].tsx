import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ClassicRow } from "@/components/club/ClassicRow";
import { SectionTitle } from "@/components/match/ClubScreen";
import { Text } from "@/components/ui/Text";
import { type Classic, classicHours, classicKinds, classics, classicYear } from "@/lib/classics";
import { type ClubKey, clubs } from "@/lib/football";
import { readable } from "@/lib/layout";
import { useClassics } from "@/lib/useHistoryExtras";

type Line = { kind: "title"; id: string; text: string } | { kind: "classic"; id: string; classic: Classic };

export default function ClassicsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ club: string }>();
  const clubKey: ClubKey = params.club === "chelsea" ? "chelsea" : "rangers";
  const videos = useClassics(clubKey);

  const lines = useMemo(() => {
    const out: Line[] = [];
    for (const section of classicKinds) {
      const list = videos.filter((v) => (v.kind ?? "moment") === section.kind).sort((a, b) => classicYear(a) - classicYear(b));
      if (list.length === 0) continue;
      out.push({ kind: "title", id: `t-${section.kind}`, text: `${section.title} (${list.length})` });
      for (const classic of list) out.push({ kind: "classic", id: classic.id, classic });
    }
    return out;
  }, [videos]);

  return (
    <>
      <Stack.Screen options={{ title: `${clubs[clubKey].name} classics` }} />
      <FlatList
        className="flex-1 bg-background"
        data={lines}
        keyExtractor={(line) => line.id}
        renderItem={({ item }) => (
          <View style={readable}>{item.kind === "title" ? <SectionTitle>{item.text}</SectionTitle> : <ClassicRow classic={item.classic} />}</View>
        )}
        ListHeaderComponent={
          <View style={readable}>
            <Text className="px-margin pt-inset text-[17px] leading-[24px]">
              {videos.length} videos from the club's past, about {classicHours(classics[clubKey])} hours in all. Each plays here in the app.
            </Text>
          </View>
        }
        ListFooterComponent={
          <Text className="px-margin pt-group text-center text-[13px] leading-[18px] text-muted-foreground">
            Videos from YouTube, looked up again each month so a removed one is replaced.
          </Text>
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      />
    </>
  );
}
