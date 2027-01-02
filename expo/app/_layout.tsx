// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, useFonts } from "@expo-google-fonts/barlow-condensed";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Updates from "expo-updates";
import { colorScheme } from "nativewind";
import { useEffect, useLayoutEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LovableApiGate } from "../components/lovable-api-gate";
import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { MatchAlerts } from "../components/match/MatchAlerts";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { Button } from "../components/ui/Button";
import { ExpandHost } from "../components/ui/ExpandCard";
import { Text } from "../components/ui/Text";
import { ToastHost } from "../components/ui/Toast";
import { ClubProvider } from "../lib/club";
import { setDeviceMode, useDevice } from "../lib/device";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { navigationThemes, useAppColorScheme } from "../lib/theme";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

const userInterfaceStyle = Constants.expoConfig?.userInterfaceStyle ?? "light";

const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  const group = groups[0];
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

function Choice({
  label,
  selected,
  preferred,
  tinted,
  onFocus,
  onPress,
}: {
  label: string;
  selected: boolean;
  preferred?: boolean;
  tinted?: boolean;
  onFocus: () => void;
  onPress: () => void;
}) {
  return (
    <View
      style={{
        borderWidth: 4,
        borderColor: selected ? "#ffb300" : "transparent",
        borderRadius: 16,
        padding: 3,
      }}
    >
      <Button
        hasTVPreferredFocus={preferred}
        focusable
        variant={tinted ? "tinted" : "default"}
        onFocus={onFocus}
        onPress={onPress}
      >
        {label}
      </Button>
    </View>
  );
}

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();
  const [fontsLoaded, fontsFailed] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold });
  const { asking, mode } = useDevice();
  const [chooserFocus, setChooserFocus] = useState<"tv" | "phone">("tv");

  // Fire Stick keeps the downloaded update for the next launch, and a home-button close is not always that launch.
  // Check, fetch and reload on this open so the stick picks the update up without a second start.
  useEffect(() => {
    if (__DEV__ || Platform.OS === "web") return;
    let cancelled = false;
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (cancelled || !check.isAvailable) return;
        const fetched = await Updates.fetchUpdateAsync();
        if (cancelled || !fetched.isNew) return;
        await Updates.reloadAsync();
      } catch {
        // A failed check leaves the current version running.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Force dark theme on TV / Fire Stick so the background matches the phone.
  useLayoutEffect(() => {
    if (mode === "tv") {
      colorScheme.set("dark");
    } else if (Platform.OS === "web") {
      colorScheme.set(userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle);
    }
  }, [mode]);

  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark" || mode === "tv");
  }, [scheme, mode]);

  if (!entranceReady || (!fontsLoaded && !fontsFailed)) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationThemes[mode === "tv" ? "dark" : scheme]}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
                <StatusBar style={mode === "tv" ? "light" : "auto"} />
                {/* Hidden while the chooser asks, so the remote cannot move onto controls underneath it. */}
                <View style={{ flex: 1, display: asking ? "none" : "flex" }}>
                <ClubProvider>
                  <MatchAlerts />
                  <ExpandHost>
                    <LovableApiGate>
                      <Stack
                        screenOptions={{
                          headerShown: false,
                          headerBackTitle: "Back",
                          headerShadowVisible: false,
                          // Instant on TV — slide animations feel laggy on Fire Stick.
                          animation: mode === "tv" ? "none" : undefined,
                          ...platformStackOptions,
                        }}
                      >
                        <Stack.Screen name="match/[club]/[id]" options={{ headerShown: true, title: "Match" }} />
                        <Stack.Screen name="player/[club]/[id]" options={{ headerShown: true, title: "Player" }} />
                        <Stack.Screen name="watch/[id]" options={{ headerShown: true, title: "Highlights" }} />
                        <Stack.Screen name="alerts" options={{ headerShown: true, title: "Alerts" }} />
                        <Stack.Screen name="team/[id]" options={{ headerShown: true, title: "Team" }} />
                        <Stack.Screen name="transfers/[club]" options={{ headerShown: true, title: "Transfers" }} />
                        <Stack.Screen name="classics/[club]" options={{ headerShown: true, title: "Classics" }} />
                        <Stack.Screen name="live/[category]" options={{ headerShown: true, title: "Channels" }} />
                        <Stack.Screen name="live/play/[id]" options={{ headerShown: true, title: "Live" }} />
                        <Stack.Screen name="settings" options={{ headerShown: true, title: "Settings" }} />
                      </Stack>
                    </LovableApiGate>
                  </ExpandHost>
                </ClubProvider>
                </View>
                <ToastHost />

                {/* First launch device selector */}
                {asking ? (
                  <View
                    style={StyleSheet.absoluteFill}
                    className="items-center justify-center bg-black/85 px-6 z-50"
                  >
                    <View style={{ width: "100%", maxWidth: 448 }}>
                      <View className="w-full rounded-2xl bg-card p-6 border border-border gap-4">
                        <Text className="text-2xl font-bold text-foreground text-center">Choose Layout</Text>
                        <Text className="text-muted-foreground text-center text-base">
                          Choose how you want to use the app on this device.
                        </Text>
                        <View className="gap-3 pt-2">
                          <Choice
                            label="TV & Fire Stick (Remote & Widescreen)"
                            selected={chooserFocus === "tv"}
                            preferred
                            onFocus={() => setChooserFocus("tv")}
                            onPress={() => setDeviceMode("tv")}
                          />
                          <Choice
                            label="Phone (Portrait)"
                            selected={chooserFocus === "phone"}
                            tinted
                            onFocus={() => setChooserFocus("phone")}
                            onPress={() => setDeviceMode("phone")}
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                ) : null}
              </ThemeProvider>
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
