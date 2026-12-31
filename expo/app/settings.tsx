import { Stack } from "expo-router";
import { useState, useEffect } from "react";
import { ScrollView, View, Pressable, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { setDeviceMode, useDevice } from "@/lib/device";
import { setPlayerSettings, usePlayerSettings, type ContentFit, type StreamForm } from "@/lib/playerSettings";
import { checkForUpdate, downloadAndInstall, openUpdate, type UpdateInfo } from "@/lib/updates";
import { useXtream } from "@/lib/useXtream";
import { getSyncCode, setSyncCode, clearSyncCode, syncToCloud, syncFromCloud } from "@/lib/sync";

const WHATS_NEW = [
  "Favourites for Live TV channels",
  "Channel selector while watching",
  "League search",
  "Picture-in-picture for Live TV",
  "Swipe left to go back in leagues",
  "Teams in league tables are now clickable",
];

const HIDDEN_CATEGORIES_KEY = "hidden-categories";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-2 py-3 border-b border-border">
      <Text className="text-base font-semibold">{label}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { mode } = useDevice();
  const settings = usePlayerSettings();
  const tv = useXtream();
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [hiddenCats, setHiddenCats] = useState<string[]>([]);
  const [syncCode, setSyncCodeState] = useState("");
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_CATEGORIES_KEY).then((v) => {
      if (v) setHiddenCats(JSON.parse(v));
    });
    getSyncCode().then((code) => {
      if (code) setSyncCodeState(code);
    });
  }, []);

  const toggleHideCategory = async (id: string) => {
    const next = hiddenCats.includes(id) ? hiddenCats.filter((x) => x !== id) : [...hiddenCats, id];
    setHiddenCats(next);
    await AsyncStorage.setItem(HIDDEN_CATEGORIES_KEY, JSON.stringify(next));
  };

  const onCheck = async () => {
    setChecking(true);
    setStatus(null);
    const result = await checkForUpdate();
    setInfo(result);
    setChecking(false);
    if (result.hasUpdate) setShowWhatsNew(true);
  };

  const onInstall = async () => {
    if (!info?.apkUrl) {
      openUpdate(info?.url ?? "");
      return;
    }
    setInstalling(true);
    setStatus("Downloading update…");
    const result = await downloadAndInstall(info.apkUrl, info.url);
    setStatus(result.message);
    setInstalling(false);
  };

  const onSaveCode = async () => {
    await setSyncCode(syncCode);
    setSyncStatus("Code saved.");
  };

  const onGenerateCode = async () => {
    const code = Math.random().toString(36).slice(2, 8);
    setSyncCodeState(code);
    await setSyncCode(code);
    setSyncStatus("Code generated and saved.");
  };

  const onSyncTo = async () => {
    setSyncStatus("Syncing…");
    const result = await syncToCloud();
    setSyncStatus(result.message);
  };

  const onSyncFrom = async () => {
    setSyncStatus("Syncing…");
    const result = await syncFromCloud();
    setSyncStatus(result.message);
  };

  const onClearCode = async () => {
    await clearSyncCode();
    setSyncCodeState("");
    setSyncStatus("Code cleared.");
  };

  return (
    <>
      <Stack.Screen options={{ title: "Settings", headerShown: true }} />
      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}
      >
        <Text className="text-2xl font-bold mb-4">App</Text>

        <Row label="Layout">
          <Text className="text-muted-foreground mb-2">
            Current: {mode === "tv" ? "TV / Fire Stick" : "Phone"}
          </Text>
          <View className="flex-row gap-2">
            <Button variant={mode === "tv" ? "default" : "tinted"} onPress={() => setDeviceMode("tv")}>
              TV
            </Button>
            <Button variant={mode === "phone" ? "default" : "tinted"} onPress={() => setDeviceMode("phone")}>
              Phone
            </Button>
          </View>
        </Row>

        <Row label="Sync settings">
          <Text className="text-xs text-muted-foreground mb-2">
            Use the same code on your phone and Fire Stick to sync settings. Don't share it.
          </Text>
          <TextInput
            value={syncCode}
            onChangeText={setSyncCodeState}
            placeholder="Enter or generate a code"
            className="bg-secondary rounded-lg px-3 py-2 text-[16px] mb-2"
            placeholderTextColor="#888"
            autoCapitalize="none"
          />
          <View className="flex-row gap-2 flex-wrap">
            <Button onPress={onGenerateCode}>Generate</Button>
            <Button variant="tinted" onPress={onSaveCode}>Save</Button>
            <Button variant="tinted" onPress={onClearCode}>Clear</Button>
          </View>
          <View className="flex-row gap-2 mt-2">
            <Button onPress={onSyncTo}>Sync to cloud</Button>
            <Button variant="tinted" onPress={onSyncFrom}>Sync from cloud</Button>
          </View>
          {syncStatus ? <Text className="text-sm text-muted-foreground mt-2">{syncStatus}</Text> : null}
        </Row>

        <Row label="Updates">
          <Button disabled={checking} onPress={onCheck}>
            {checking ? "Checking…" : "Check for updates"}
          </Button>
          {info ? (
            <View className="mt-3 gap-2">
              <Text className={info.hasUpdate ? "text-primary" : "text-muted-foreground"}>{info.message}</Text>
              {info.hasUpdate ? (
                <>
                  <Button disabled={installing} onPress={onInstall}>
                    {installing ? "Downloading…" : "Download and install"}
                  </Button>
                  <Button variant="tinted" onPress={() => openUpdate(info.url)}>
                    Open release page
                  </Button>
                  {showWhatsNew ? (
                    <View className="mt-2 p-3 bg-secondary rounded-lg">
                      <Text className="font-semibold mb-1">What's new</Text>
                      {WHATS_NEW.map((item) => (
                        <Text key={item} className="text-sm text-muted-foreground">• {item}</Text>
                      ))}
                    </View>
                  ) : null}
                </>
              ) : null}
              {status ? <Text className="text-sm text-muted-foreground">{status}</Text> : null}
            </View>
          ) : null}
        </Row>

        <Text className="text-2xl font-bold mt-6 mb-2">Live TV</Text>

        {tv.categories && tv.categories.length > 0 ? (
          <Row label="Hidden categories">
            <Text className="text-xs text-muted-foreground mb-2">
              Tap to hide or show a category in the Live list.
            </Text>
            {tv.categories.map((cat) => {
              const id = cat.id || cat.name;
              const hidden = hiddenCats.includes(id);
              return (
                <Pressable key={id} onPress={() => toggleHideCategory(id)} className="flex-row items-center justify-between py-2">
                  <Text className={hidden ? "text-muted-foreground" : ""}>{cat.name}</Text>
                  <Text className={hidden ? "text-primary text-sm" : "text-muted-foreground text-sm"}>
                    {hidden ? "Hidden" : "Visible"}
                  </Text>
                </Pressable>
              );
            })}
          </Row>
        ) : null}

        <Row label="Picture fit">
          <View className="flex-row gap-2 flex-wrap">
            {(["contain", "cover", "fill"] as ContentFit[]).map((fit) => (
              <Button
                key={fit}
                variant={settings.contentFit === fit ? "default" : "tinted"}
                onPress={() => setPlayerSettings({ contentFit: fit })}
              >
                {fit}
              </Button>
            ))}
          </View>
          <Text className="text-xs text-muted-foreground mt-1">
            contain = letterbox, cover = fill edges, fill = stretch
          </Text>
        </Row>

        <Row label="Preferred stream format">
          <View className="flex-row gap-2">
            {(["m3u8", "ts"] as StreamForm[]).map((form) => (
              <Button
                key={form}
                variant={settings.preferredForm === form ? "default" : "tinted"}
                onPress={() => setPlayerSettings({ preferredForm: form })}
              >
                {form.toUpperCase()}
              </Button>
            ))}
          </View>
          <Text className="text-xs text-muted-foreground mt-1">
            Try the other if a channel won't play.
          </Text>
        </Row>

        <Row label="Hardware decoding">
          <Button
            variant={settings.hardwareDecode ? "default" : "tinted"}
            onPress={() => setPlayerSettings({ hardwareDecode: !settings.hardwareDecode })}
          >
            {settings.hardwareDecode ? "On (recommended)" : "Off"}
          </Button>
          <Text className="text-xs text-muted-foreground mt-1">
            Uses the device hardware decoder when available. Turn off only if channels freeze or stutter.
          </Text>
        </Row>

        <Row label="External player">
          <Button
            variant={settings.externalPlayer ? "default" : "tinted"}
            onPress={() => setPlayerSettings({ externalPlayer: !settings.externalPlayer })}
          >
            {settings.externalPlayer ? "On (VLC / MX Player)" : "Off (built-in player)"}
          </Button>
          <Text className="text-xs text-muted-foreground mt-1">
            When on, Live channels show a button to open the stream in VLC, MX Player or another app. Built-in player stays the default.
          </Text>
        </Row>
      </ScrollView>
    </>
  );
}
