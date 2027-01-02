import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactElement, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Platform, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import { clockTime } from "@/lib/dates";
import type { Club, ClubData } from "@/lib/football";
import { refresh, useClubData } from "@/lib/store";
import { cover } from "@/lib/theme";

import { ClubCover } from "./ClubCover";
import { CoverNote, HeroSkeleton } from "./MatchHero";
import { RowSeparator, RowSkeleton } from "./MatchRow";

interface ClubScreenProps<T> {
  /** What sits on the blue cover, under the club names. */
  hero: (data: ClubData, club: Club) => ReactNode;
  /** A control that sits first on the ground, under the cover, whatever the data. */
  above?: ReactNode;
  /** What sits on the ground between the cover and the rows. */
  lead?: (data: ClubData, club: Club) => ReactNode;
  rows: (data: ClubData, club: Club) => T[];
  renderRow: (item: T, club: Club) => ReactElement;
  keyOf: (item: T) => string;
  separator?: boolean;
  /** Something else to renew when the list is pulled down, beside the scores. */
  onPull?: () => void;
  /** A line under the rows saying where they come from. */
  note?: string;
  /** Said in place of the rows when there are none. */
  empty: string;
}

const skeletonRows = ["a", "b", "c", "d", "e", "f"];

/** One tab's screen: the cover, then a list, for whichever club is selected. Handles waiting, failing and refreshing. */
export function ClubScreen<T>({
  hero,
  above,
  lead,
  rows,
  renderRow,
  keyOf,
  separator = true,
  empty,
  note,
  onPull,
}: ClubScreenProps<T>) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { club } = useClub();
  const { data, loading, failed } = useClubData(club.key);
  const [pulling, setPulling] = useState(false);
  const focused = useIsFocused();
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [club.key]);

  const onRefresh = useCallback(() => {
    setPulling(true);
    onPull?.();
    void refresh(club.key).finally(() => setPulling(false));
  }, [club.key, onPull]);

  // The native tab bars leave the bottom to the screen; iPhone's floats over the content.
  const bottom = Platform.OS === "web" ? clearance : insets.bottom + (Platform.OS === "ios" ? 64 : 0);
  const items = data ? rows(data, club) : [];

  const header = (
    <View>
      <ClubCover>
        {data ? (
          hero(data, club)
        ) : loading ? (
          <HeroSkeleton />
        ) : (
          <CoverNote title="Couldn't load the matches" detail="Check your connection and try again." />
        )}
      </ClubCover>
      <View className="bg-background">
        {above}
        {data ? lead?.(data, club) : null}
        {!data && !loading ? (
          <View className="px-margin pt-group">
            <Button onPress={onRefresh}>Try again</Button>
          </View>
        ) : null}
        {!data && loading ? skeletonRows.map((k) => <RowSkeleton key={k} />) : null}
      </View>
    </View>
  );

  const footer = data ? (
    <Text className="px-margin pt-group text-center text-[13px] leading-[18px] text-muted-foreground">
      {note
        ? note
        : failed
          ? `Couldn't refresh. Showing scores saved at ${clockTime(data.updatedAt)}.`
          : `Updated ${clockTime(data.updatedAt)}`}
    </Text>
  ) : undefined;

  return (
    <View className="flex-1 bg-background">
      {/* White status bar text over the blue cover, only while this screen is the one in view. */}
      {focused ? <StatusBar style="light" /> : null}
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={keyOf}
        renderItem={({ item }) => renderRow(item, club)}
        ItemSeparatorComponent={separator ? RowSeparator : undefined}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          data ? (
            <Text className="px-margin pt-inset text-[17px] leading-[22px] text-muted-foreground">{empty}</Text>
          ) : undefined
        }
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        contentContainerStyle={{ paddingBottom: bottom + 32 }}
        // Lightweight batch settings for Fire OS so the RAM doesn't fill up while scrolling with D-pad.
        removeClippedSubviews={Platform.OS === "android"}
        windowSize={5}
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={50}
        refreshControl={
          <RefreshControl refreshing={pulling} onRefresh={onRefresh} tintColor={cover.ink} colors={[cover[club.key]]} />
        }
      />
      {/* The status bar keeps the club's blue behind it once the cover has scrolled away. */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top, backgroundColor: cover[club.key] }}
      />
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="px-margin pb-stack pt-group text-[17px] font-semibold leading-[22px]">
      {children}
    </Text>
  );
}
