import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import { type Kit, kitArtwork, type KitPart, longSocks, plainArtwork } from "@/lib/kits";
import { cover } from "@/lib/theme";
import { wikiImageHeaders } from "@/lib/wikipedia";

function Part({ kit, part, width, height }: { kit: Kit; part: KitPart; width: number; height: number }) {
  // Artwork that has gone from Wikimedia falls back to the plain outline, so the part keeps its shape.
  const [missing, setMissing] = useState(false);
  const uri = missing ? plainArtwork(part) : kitArtwork(part, kit.patterns[part]);
  return (
    <View style={{ width, height, backgroundColor: kit.colors[part] }}>
      <Image source={{ uri, headers: wikiImageHeaders }} style={{ width, height }} contentFit="fill" onError={() => setMissing(true)} />
    </View>
  );
}

/** A kit as Wikipedia draws it: each part's colour with its artwork laid over, on white in either appearance. */
export function KitFigure({ kit, width }: { kit: Kit; width: number }) {
  const inner = width - 16;
  const scale = inner / 100;
  const arm = Math.round(31 * scale);
  const top = Math.round(59 * scale);
  const shorts = Math.round(36 * scale);
  const socksTall = Math.round(40 * scale);
  const socks = longSocks(kit.patterns.socks) ? socksTall : Math.round(25 * scale);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`${kit.name} kit`}
      style={{ width, padding: 8, borderRadius: 12, backgroundColor: cover.crest, minHeight: top + shorts + socksTall + 16 }}
    >
      <View className="flex-row">
        <Part kit={kit} part="left_arm" width={arm} height={top} />
        <Part kit={kit} part="body" width={inner - arm * 2} height={top} />
        <Part kit={kit} part="right_arm" width={arm} height={top} />
      </View>
      <Part kit={kit} part="shorts" width={inner} height={shorts} />
      <Part kit={kit} part="socks" width={inner} height={socks} />
    </View>
  );
}
