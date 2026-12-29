import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RowSkeleton } from "@/components/match/MatchRow";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ClubKey, clubs } from "@/lib/football";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";
import type { Move } from "@/lib/transfermarkt";
import { useMoves } from "@/lib/useCached";

type Way = "in" | "out";

function MoveRow({ move, way }: { move: Move; way: Way }) {
  const initials = move.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
  const detail = [move.position, move.age ? `${move.age}` : undefined].filter(Boolean).join(", ");
  return (
    <View
      accessible
      accessibilityLabel={`${move.name}, ${detail}, ${way === "in" ? "from" : "to"} ${move.club}, ${move.terms}`}
      className="min-h-[72px] flex-row items-center gap-item px-margin py-stack"
    >
      <View style={{ width: 44, height: 44, borderRadius: 22, overflow: "hidden" }} className="items-center justify-center bg-muted">
        {move.photo ? (
          <Image source={{ uri: move.photo }} style={{ width: 44, height: 44 }} contentFit="cover" contentPosition="top" transition={200} />
        ) : (
          <Text className="text-[15px] font-semibold leading-[20px] text-muted-foreground">{initials}</Text>
        )}
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[17px] font-semibold leading-[22px]">
          {move.name}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {way === "in" ? "From" : "To"} {move.club}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {detail}
        </Text>
      </View>
      <Text className="max-w-[112px] text-right text-[15px] leading-[20px]">{move.terms}</Text>
    </View>
  );
}

/** Who the club signed and who left this season. */
export default function TransfersScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const params = useLocalSearchParams<{ club: string }>();
  const clubKey: ClubKey = params.club === "chelsea" ? "chelsea" : "rangers";
  const { value: moves, loading, failed, reload } = useMoves(clubKey);
  const [way, setWay] = useState<Way>("in");
  const list = moves?.[way] ?? [];

  const header = (
    <View style={readable}>
      <View className="px-margin pb-stack pt-inset">
        <SegmentedControl
          options={[
            { value: "in", label: moves ? `In (${moves.in.length})` : "In" },
            { value: "out", label: moves ? `Out (${moves.out.length})` : "Out" },
          ]}
          value={way}
          onChange={setWay}
        />
      </View>
      {!moves && loading ? ["a", "b", "c", "d", "e"].map((k) => <RowSkeleton key={k} />) : null}
      {!moves && failed ? (
        <View className="gap-item px-margin pt-inset">
          <Text className="text-[17px] leading-[22px] text-muted-foreground">Couldn't load the transfers.</Text>
          <Button onPress={reload}>Try again</Button>
        </View>
      ) : null}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: `${clubs[clubKey].name} transfers` }} />
      <FlatList
        className="flex-1 bg-background"
        data={list}
        keyExtractor={(move) => `${move.name}-${move.club}`}
        renderItem={({ item }) => (
          <View style={readable}>
            <MoveRow move={item} way={way} />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          moves ? (
            <Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">
              {way === "in" ? "Nobody has signed this season." : "Nobody has left this season."}
            </Text>
          ) : undefined
        }
        ListFooterComponent={
          moves ? (
            <Text className="px-margin pt-group text-center text-[13px] leading-[18px] text-muted-foreground">
              This season's moves, loans included, as listed by Transfermarkt. Fees are its estimates, converted from euros to pounds at today's rate.
            </Text>
          ) : undefined
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={<RefreshControl refreshing={!!moves && loading} onRefresh={reload} tintColor={c.primary} colors={[c.primary]} />}
      />
    </>
  );
}
