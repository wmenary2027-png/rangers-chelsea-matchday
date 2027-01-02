import { useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { WebView } from "react-native-webview";

import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme";

// Stable app origin so Android WebView embeds don't fail with player error 152-4.
const APP_ORIGIN = "https://app.pcc2f03ea24a5462dae1ea178d86d19f4";

/**
 * Full-size YouTube embed.
 * Captions forced off via cc_load_policy=0 + postMessage.
 * Prefers small (360p) quality so Fire Stick is less likely to keep stuttering.
 */
function playerPage(videoId: string) {
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&iv_load_policy=3&controls=1&fs=1&enablejsapi=1&cc_load_policy=0&origin=${encodeURIComponent(APP_ORIGIN)}`;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{position:absolute;left:0;top:0;border:0;width:100%;height:100%}</style>
</head><body><iframe id="p" src="${src}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
<script>
var f=document.getElementById("p");
function send(func,args){try{f.contentWindow.postMessage(JSON.stringify({event:"command",func:func,args:args||[]}),"*");}catch(e){}}
function off(){
  send("unloadModule",["captions"]);
  send("unloadModule",["cc"]);
  send("setOption",["captions","track",{}]);
}
function preferQuality(){
  // small = 360p. Usually enough to stop constant rebuffering on Fire Stick.
  send("setPlaybackQuality",["small"]);
}
setTimeout(off,800);
setTimeout(off,2000);
setTimeout(off,4000);
setTimeout(preferQuality,1200);
setTimeout(preferQuality,2500);
setTimeout(preferQuality,4500);
window.addEventListener("message",function(e){
  try{
    var d=JSON.parse(e.data);
    if(d.event==="onReady"||d.info===1){ off(); preferQuality(); }
  }catch(x){}
});
</script></body></html>`;
}

/** YouTube embed that plays inside the app. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  const [loading, setLoading] = useState(true);
  const html = playerPage(videoId);
  const isTv = Platform.isTV || (Platform.OS === "android" && (Platform as any).isTV);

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
        androidLayerType={isTv ? "hardware" : "none"}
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
    </View>
  );
}
