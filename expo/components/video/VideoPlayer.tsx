import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { WebView } from "react-native-webview";

import { Text } from "@/components/ui/Text";
import { useTvMode } from "@/lib/device";
import { useThemeColors } from "@/lib/theme";

// Stable app origin so Android WebView embeds don't fail with player error 152-4.
const APP_ORIGIN = "https://app.pcc2f03ea24a5462dae1ea178d86d19f4";

// YouTube picks the stream from the player size. 426px asks for 240p; we then stretch it to fill the TV.
// A Fire Stick cannot decode a full-size web stream without buffering.
const TV_PLAYER_WIDTH = 426;

/**
 * The page that holds the player. On TV it is laid out small, stretched to fill the screen, and told to stay on
 * the small stream. Captions are switched off when the player is ready.
 */
function playerPage(videoId: string, tv: boolean) {
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&iv_load_policy=3&controls=1&fs=1&enablejsapi=1&vq=small&origin=${encodeURIComponent(APP_ORIGIN)}`;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{position:absolute;left:0;top:0;border:0;width:100%;height:100%;transform-origin:0 0}</style>
</head><body><iframe id="p" src="${src}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
<script>
var f=document.getElementById("p"),tv=${tv ? "true" : "false"},small=${tv ? TV_PLAYER_WIDTH : 0};
function fit(){if(!small)return;var w=window.innerWidth,h=window.innerHeight;if(!w||!h)return;
f.style.width=small+"px";f.style.height=Math.round(small*h/w)+"px";f.style.transform="scale("+(w/small)+")";}
fit();window.addEventListener("resize",fit);
function send(func,args){try{f.contentWindow.postMessage(JSON.stringify({event:"command",func:func,args:args||[]}),"*");}catch(e){}}
function tune(){
  send("unloadModule",["captions"]);
  send("unloadModule",["cc"]);
  if(!tv)return;
  send("setPlaybackQuality",["small"]);
  send("setPlaybackQualityRange",["small","small"]);
}
tune();
setTimeout(tune,800);
setTimeout(tune,2000);
setTimeout(tune,5000);
window.addEventListener("message",function(e){try{var d=JSON.parse(e.data);if(d.event==="onReady"||d.info===1)tune();}catch(x){}});
</script></body></html>`;
}

/** Fast YouTube embed tuned for Fire Stick and Android TV hardware. */
export function VideoPlayer({ videoId }: { videoId: string }) {
  const c = useThemeColors();
  const tv = useTvMode();
  const [loading, setLoading] = useState(true);

  const html = playerPage(videoId, tv);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <WebView
        source={{ html, baseUrl: APP_ORIGIN }}
        originWhitelist={["*"]}
        style={{ flex: 1, backgroundColor: "#000" }}
        androidLayerType={tv ? "hardware" : "none"}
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
    </View>
  );
}
