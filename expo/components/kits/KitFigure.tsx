import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import { artworkName, type Kit, type KitPart, longSocks } from "@/lib/kits";
import { cover } from "@/lib/theme";
import { wikiImageHeaders } from "@/lib/wikipedia";

// The plain outline of each part ships with the app: it cuts the part's shape out of the colour behind it.
const plain: Record<KitPart, number> = {
  left_arm: require("../../assets/kit/left_arm.png"),
  body: require("../../assets/kit/body.png"),
  right_arm: require("../../assets/kit/right_arm.png"),
  shorts: require("../../assets/kit/shorts.png"),
  socks: require("../../assets/kit/socks_long.png"),
};

function Part({ kit, part, uri, width, height }: { kit: Kit; part: KitPart; uri?: string; width: number; height: number }) {
  // Artwork that fails to arrive falls back to the plain outline, so the part keeps its shape.
  const [failed, setFailed] = useState<string>();
  const source = uri && failed !== uri ? { uri, headers: wikiImageHeaders } : plain[part];
  return (
    <View style={{ width, height, backgroundColor: kit.colors[part] }}>
      <Image source={source} style={{ width, height }} contentFit="fill" onError={() => setFailed(uri)} />
    </View>
  );
}

/** A kit as Wikipedia draws it: each part's colour with its artwork laid over, on white in either appearance. */
export function KitFigure({ kit, artwork, width }: { kit: Kit; artwork: Record<string, string>; width: number }) {
  const inner = width - 16;
  const scale = inner / 100;
  const arm = Math.round(31 * scale);
  const top = Math.round(59 * scale);
  const shorts = Math.round(36 * scale);
  const socksTall = Math.round(40 * scale);
  const at = (part: KitPart) => artwork[artworkName(part, kit.patterns[part])] || undefined;
  // Without its own artwork the socks are the plain long ones.
  const socks = !at("socks") || longSocks(kit.patterns.socks) ? socksTall : Math.round(25 * scale);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`${kit.name} kit`}
      style={{ width, padding: 8, borderRadius: 12, backgroundColor: cover.crest, minHeight: top + shorts + socksTall + 16 }}
    >
      <View className="flex-row">
        <Part kit={kit} part="left_arm" uri={at("left_arm")} width={arm} height={top} />
        <Part kit={kit} part="body" uri={at("body")} width={inner - arm * 2} height={top} />
        <Part kit={kit} part="right_arm" uri={at("right_arm")} width={arm} height={top} />
      </View>
      <Part kit={kit} part="shorts" uri={at("shorts")} width={inner} height={shorts} />
      <Part kit={kit} part="socks" uri={at("socks")} width={inner} height={socks} />
    </View>
  );
}
