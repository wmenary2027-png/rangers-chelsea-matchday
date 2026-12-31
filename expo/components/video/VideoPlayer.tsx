import { WebView } from "react-native-webview";

import { useThemeColors } from "@/lib/theme";

/** The video on YouTube's own phone page, inside the app. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  return (
    <WebView
      source={{ uri: `https://m.youtube.com/watch?v=${videoId}&cc_load_policy=0` }}
      style={{ flex: 1, backgroundColor: c.background }}
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction={false}
      // Links that would leave for the YouTube app or the store stay on this page.
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={(request) => /^https?:\/\//.test(request.url)}
    />
  );
}
