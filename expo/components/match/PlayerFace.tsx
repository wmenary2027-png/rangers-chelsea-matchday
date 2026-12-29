import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { Player } from "@/lib/football";
import { fonts } from "@/lib/theme";
import { usePhoto } from "@/lib/usePhotos";
import { wikiImageHeaders } from "@/lib/wikipedia";

/** The player's photo, from the feed or found for him elsewhere; until there is one, his shirt number on a disc. */
export function PlayerFace({ player, size }: { player: Player; size: number }) {
  const photo = usePhoto(player);
  const headers = photo && /wikimedia\.org/.test(photo) ? wikiImageHeaders : undefined;
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden" }}
      className="items-center justify-center bg-muted"
    >
      {photo ? (
        <Image
          source={{ uri: photo, headers }}
          style={{ width: size, height: size }}
          contentFit="cover"
          contentPosition="top"
          transition={200}
        />
      ) : (
        <Text style={{ fontFamily: fonts.display, fontSize: size * 0.42, lineHeight: size * 0.56 }} className="text-primary">
          {player.number ?? "–"}
        </Text>
      )}
    </View>
  );
}
