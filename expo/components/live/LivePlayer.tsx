import { requireOptionalNativeModule } from "expo";
import type { ComponentType } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";

interface Props {
  uri: string;
  form: "m3u8" | "ts";
  onFailed: () => void;
}

// The player is a native part: a copy of the app installed before it was added does not have it.
const present = !!requireOptionalNativeModule("ExpoVideo");

/** A live channel playing in the app. */
export function LivePlayer(props: Props) {
  if (!present) {
    return (
      <View className="aspect-video items-center justify-center bg-black px-margin">
        <Text className="text-center text-[15px] leading-[20px] text-white">
          This copy of the app has no video player yet. Install the latest copy to watch here.
        </Text>
      </View>
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Inner = (require("./LivePlayerInner") as { LivePlayerInner: ComponentType<Props> }).LivePlayerInner;
  return <Inner {...props} />;
}
