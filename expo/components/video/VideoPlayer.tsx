import { useState } from "react";
import { ActivityIndicator, Linking, Platform, View } from "react-native";
import { WebView } from "react-native-webview";

import { Pressable } from "@/components/ui/Pressable";
import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { useThemeColors } from "@/lib/theme";

// Stable app origin so Android WebView embeds don't fail with player error 152-4.
const APP_ORIGIN = "https://app.pcc2f03ea24a5462dae1ea178d86d19f4";

// A TV stick decodes full HD web video in software and keeps buffering, and YouTube picks the quality from the
// player's size: on TV the player is laid out this small and stretched to fill the screen, so it streams a light picture.
const TV_PLAYER_WIDTH = 640;

/**
 * The page that holds the player. It owns the frame so it can size it for the device and switch captions off:
 * YouTube has no URL setting that keeps them off, only a player command, sent again while the video starts
 * because the captions part loads late.
 */
function playerPage(videoId: string, tv: boolean) {
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&iv_load_policy=3&controls=1&fs=1&enablejsapi=1&origin=${encodeURIComponent(APP_ORIGIN)}`;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{position:absolute;left:0;top:0;border:0;width:100%;height:100%;transform-origin:0 0}</style>
</head><body><iframe id="p" src="${src}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
<script>
var f=document.getElementById("p"),small=${tv ? TV_PLAYER_WIDTH : 0};
function fit(){if(!small)return;var w=window.innerWidth,h=window.innerHeight;if(!w||!h)return;
f.style.width=small+"px";f.style.height=Math.round(small*h/w)+"px";f.style.transform="scale("+(w/small)+")";}
fit();window.addEventListener("resize",fit);
function send(func,args){try{f.contentWindow.postMessage(JSON.stringify({event:"command",func:func,args:args||[]}),"*");}catch(e){}}
var n=0,t=setInterval(function(){send("unloadModule",["captions"]);send("unloadModule",["cc"]);if(++n>30)clearInterval(t);},1000);
</script></body></html>`;
}

/** Fast YouTube embed tuned for Fire Stick and Android TV hardware. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  const tv = useTvMode();
  const [loading, setLoading] = useState(true);

  const html = playerPage(videoId, tv);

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
        source={{ html, baseUrl: APP_ORIGIN }}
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
