import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { Player } from "@/lib/football";
import { fonts } from "@/lib/theme";

/** The player's photo where the feed has one, else their shirt number on a disc. */
export function PlayerFace({ player, size }: { player: Player; size: number }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden" }}
      className="items-center justify-center bg-muted"
    >
      {player.photo ? (
        <Image source={{ uri: player.photo }} style={{ width: size, height: size }} contentFit="cover" transition={200} />
      ) : (
        <Text style={{ fontFamily: fonts.display, fontSize: size * 0.42, lineHeight: size * 0.56 }} className="text-primary">
          {player.number ?? "–"}
        </Text>
      )}
    </View>
  );
}
