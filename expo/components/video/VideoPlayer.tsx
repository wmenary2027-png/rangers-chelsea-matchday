import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { WebView } from "react-native-webview";

import { useThemeColors } from "@/lib/theme";

// Give YouTube a stable, real app origin and matching Referer. A YouTube
// origin here makes Android WebView embeds fail with player error 152-4.
const APP_ORIGIN = "https://app.pcc2f03ea24a5462dae1ea178d86d19f4";

/** The video in YouTube's embed player, staying inside the app. Captions forced off. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  const [loading, setLoading] = useState(true);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="referrer" content="strict-origin-when-cross-origin">
      <style>
        * { margin: 0; padding: 0; }
        html, body { width: 100%; height: 100%; background: #000; }
        #player { width: 100%; height: 100%; }
      </style>
    </head>
    <body>
      <div id="player"></div>
      <script src="https://www.youtube.com/iframe_api"></script>
      <script>
        var player;
        function onYouTubeIframeAPIReady() {
          player = new YT.Player('player', {
            videoId: '${videoId}',
            playerVars: {
              autoplay: 1,
              playsinline: 1,
              rel: 0,
              modestbranding: 1,
              cc_load_policy: 0,
              iv_load_policy: 3,
              origin: '${APP_ORIGIN}'
            },
            events: {
              onReady: function(e) {
                // Force captions off as soon as the player is ready
                try {
                  e.target.setOption('captions', 'track', {});
                  e.target.setOption('captions', 'reload', true);
                } catch (err) {}
                e.target.playVideo();
              }
            }
          });
        }
      </script>
    </body>
    </html>
  `;

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <WebView
        source={{ html, baseUrl: APP_ORIGIN }}
        originWhitelist={["*"]}
        style={{ flex: 1, backgroundColor: "#000" }}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        cacheMode="LOAD_CACHE_ELSE_NETWORK"
        androidLayerType="hardware"
        mixedContentMode="compatibility"
        onLoadEnd={() => setLoading(false)}
        onError={() => setLoading(false)}
        startInLoadingState={false}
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
        </View>
      ) : null}
    </View>
  );
}
