import { Image } from "expo-image";
import { View } from "react-native";

import { cover } from "@/lib/theme";

// The feed still serves Rangers' old crest, so the club's current one ships with the app and stands in for it.
const rangersCrest = require("../../assets/rangers-crest.png");
const isRangers = (uri?: string) => !!uri && /teamlogos\/soccer\/500(?:-dark)?\/257\.png/.test(uri);

/** A club crest on its own white disc, so a blue or dark crest reads on the cover and in the dark appearance. */
export function Crest({ uri, size, name }: { uri?: string; size: number; name: string }) {
  const inset = Math.round(size * 0.14);
  return (
    <View
      accessibilityLabel={`${name} crest`}
      style={{ width: size, height: size, borderRadius: size / 2, padding: inset, backgroundColor: cover.crest }}
    >
      {uri ? (
        <Image source={isRangers(uri) ? rangersCrest : { uri }} style={{ flex: 1 }} contentFit="contain" transition={200} />
      ) : null}
    </View>
  );
}
