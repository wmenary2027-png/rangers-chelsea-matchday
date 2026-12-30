import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useClub } from "@/lib/club";
import { clubKeys, clubs } from "@/lib/football";
import { tick } from "@/lib/haptics";
import { cover, fonts } from "@/lib/theme";

import { Crest } from "./Crest";

/** The fixture card's cover: the club's blue to the edges, both club names across the top as the switch. */
export function ClubCover({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { club, select } = useClub();
  return (
    <View style={{ backgroundColor: cover[club.key], paddingTop: insets.top + 8 }} className="px-margin pb-group">
      {/* The blue carries on above the screen, behind the status bar and when the list is pulled down. */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 0, right: 0, top: -600, height: 600, backgroundColor: cover[club.key] }}
      />
      <View className="flex-row" accessibilityRole="tablist">
        {clubKeys.map((key) => {
          const selected = key === club.key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={clubs[key].name}
              onPress={() => {
                if (selected) return;
                tick();
                select(key);
              }}
              className="min-h-[56px] flex-1 flex-row items-center gap-stack active:opacity-70"
              style={{ opacity: selected ? 1 : 0.5 }}
            >
              <Crest uri={clubs[key].crest} size={28} name={clubs[key].name} />
              <View>
                <Text
                  style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: cover.ink, letterSpacing: -0.3 }}
                >
                  {clubs[key].name.toUpperCase()}
                </Text>
                <View style={{ height: 3, borderRadius: 2, backgroundColor: selected ? cover.ink : "transparent" }} />
              </View>
            </Pressable>
          );
        })}
      </View>
      <View className="pt-group">{children}</View>
    </View>
  );
}
