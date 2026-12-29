import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { Outcome } from "@/lib/football";
import { fonts } from "@/lib/theme";
import { cn } from "@/lib/utils";

const words: Record<Outcome, string> = { W: "Won", D: "Drew", L: "Lost" };

/** A win is the club's blue, a draw a quiet fill, a defeat an empty ring. */
export function OutcomeMark({ outcome }: { outcome: Outcome }) {
  return (
    <View
      accessibilityLabel={words[outcome]}
      className={cn(
        "h-[26px] w-[26px] items-center justify-center rounded-full",
        outcome === "W" && "bg-primary",
        outcome === "D" && "bg-muted",
        outcome === "L" && "border border-foreground/25",
      )}
    >
      <Text
        style={{ fontFamily: fonts.display, fontSize: 15, lineHeight: 18 }}
        className={cn(outcome === "W" ? "text-primary-foreground" : outcome === "D" ? "text-muted-foreground" : "text-foreground")}
      >
        {outcome}
      </Text>
    </View>
  );
}
