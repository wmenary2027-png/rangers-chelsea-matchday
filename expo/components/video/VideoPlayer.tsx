import { useState } from "react";
import { ActivityIndicator, Linking, Platform, View } from "react-native";
import { WebView } from "react-native-webview";

import { Pressable } from "@/components/ui/Pressable";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { useThemeColors } from "@/lib/theme";

// Stable app origin so Android WebView embeds don't fail with player error 152-4.
const APP_ORIGIN = "https://app.pcc2f03ea24a5462dae1ea178d86d19f4";

/** Fast YouTube embed tuned for Fire Stick and Android TV hardware. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  const tv = useTvMode();
  const [loading, setLoading] = useState(true);

  // youtube-nocookie skips tracking cookies and heavy advertising tags for much faster loading
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&cc_load_policy=0&iv_load_policy=3&controls=1&fs=1`;

  const openInNativeApp = () => {
    const intentUrl = `vnd.youtube:${videoId}`;
    const webUrl = `https://www.youtube.com/watch?v=${videoId}`;
    Linking.openURL(intentUrl).catch(() => {
      void Linking.openURL(webUrl);
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <WebView
        source={{ uri: embedUrl, headers: { Referer: APP_ORIGIN } }}
        originWhitelist={["*"]}
        style={{ flex: 1, backgroundColor: "#000" }}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        cacheMode="LOAD_DEFAULT"
        mixedContentMode="compatibility"
        setSupportMultipleWindows={false}
        onLoadEnd={() => setLoading(false)}
        onError={() => setLoading(false)}
      />

      {loading ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#000",
          }}
        >
          <ActivityIndicator size="large" color={c.primary || "#fff"} />
          <Text className="mt-4 text-sm text-muted-foreground">Loading video...</Text>
        </View>
      ) : null}

      {/* Quick native launcher for Fire Stick / Android TV */}
      {Platform.OS === "android" || tv ? (
        <View className="p-3 bg-card/90 border-t border-border flex-row items-center justify-between">
          <Text className="text-xs text-muted-foreground">Playing in app</Text>
          <Pressable onPress={openInNativeApp} className="px-3 py-1.5 rounded-lg bg-primary">
            <Text className="text-xs font-semibold text-primary-foreground">Open in YouTube App</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
