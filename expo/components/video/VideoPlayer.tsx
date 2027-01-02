import { useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { WebView } from "react-native-webview";

import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme";

// Stable app origin so Android WebView embeds don't fail with player error 152-4.
const APP_ORIGIN = "https://app.pcc2f03ea24a5462dae1ea178d86d19f4";

/**
 * Full-size YouTube embed.
 * Captions forced off.
 * On TV only: force low quality so Fire Stick stays smooth. Phone keeps normal quality.
 */
function playerPage(videoId: string, forceLow: boolean) {
  const vq = forceLow ? "&vq=small" : "";
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&iv_load_policy=3&controls=1&fs=1&enablejsapi=1&cc_load_policy=0${vq}&origin=${encodeURIComponent(APP_ORIGIN)}`;
  const qualityScript = forceLow
    ? `
function preferQuality(){
  send("setPlaybackQuality",["tiny"]);
  send("setPlaybackQuality",["small"]);
}
setTimeout(preferQuality,800);
setTimeout(preferQuality,1600);
setTimeout(preferQuality,2800);
setTimeout(preferQuality,4500);
setTimeout(preferQuality,7000);`
    : "";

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
setTimeout(off,800);
setTimeout(off,2000);
setTimeout(off,4000);
${qualityScript}
window.addEventListener("message",function(e){
  try{
    var d=JSON.parse(e.data);
    if(d.event==="onReady"||d.info===1||d.event==="onStateChange"){
      off();
      ${forceLow ? "preferQuality();" : ""}
    }
  }catch(x){}
});
</script></body></html>`;
}

/** YouTube embed that plays inside the app. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  const [loading, setLoading] = useState(true);
  const isTv = Platform.isTV || (Platform.OS === "android" && (Platform as any).isTV);
  const html = playerPage(videoId, isTv);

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
        androidLayerType={isTv ? "software" : "none"}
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
