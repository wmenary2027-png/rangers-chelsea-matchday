import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useState } from "react";
import { Platform, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { Toggle } from "@/components/native";
import { NotificationPrimer } from "@/components/os/NotificationPrimer";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import type { Club } from "@/lib/football";
import { useNotificationPermission } from "@/lib/os/notifications";
import { setAlerts, useAlertsWanted } from "@/lib/useAlerts";

// The key the primer sheet marks once it has been shown.
const PRIMER_SEEN = "lov.notifications.primer";

/** The switch for one club's match alerts. Turning it on is the moment the phone is asked to allow notifications. */
export function AlertsRow({ club }: { club: Club }) {
  const wanted = useAlertsWanted();
  const { state, ask, openSettings } = useNotificationPermission();
  const toast = useToast();
  const [priming, setPriming] = useState(false);
  const phone = Platform.OS !== "web";
  const blocked = phone && state === "denied";

  const refused = () => {
    setAlerts(club.key, false);
    toast.show({ message: "Alerts stay off until notifications are allowed", symbol: "bell.slash" });
  };

  const change = async (on: boolean) => {
    setAlerts(club.key, on);
    if (!on || !phone || state !== "undetermined") return;
    // The sheet explains once; after that the phone's own question follows the switch directly.
    const seen = await AsyncStorage.getItem(PRIMER_SEEN).catch(() => null);
    if (!seen) setPriming(true);
    else if (!(await ask())) refused();
  };

  return (
    <View className="px-margin pt-inset">
      <Toggle
        label={`${club.name} match alerts`}
        detail={blocked ? "Notifications are turned off for this app" : "Kick-off, goals, cards and full time"}
        value={wanted[club.key] && !blocked}
        onChange={(on) => void change(on)}
        disabled={blocked}
      />
      {wanted[club.key] && !blocked ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/alerts")}
          className="min-h-[44px] justify-center active:opacity-60"
        >
          <Text className="text-[17px] leading-[22px] text-primary">Choose which alerts you get</Text>
        </Pressable>
      ) : null}
      {blocked ? (
        <Pressable accessibilityRole="button" onPress={() => void openSettings()} className="min-h-[44px] justify-center active:opacity-60">
          <Text className="text-[17px] leading-[22px] text-primary">Turn on in Settings</Text>
        </Pressable>
      ) : null}
      <NotificationPrimer
        when={priming}
        symbol="bell.badge"
        title="Never miss kick-off"
        body="You'll get a reminder an hour before each match, then the goals and the final score. You choose which."
        onAnswer={(allowed) => {
          setPriming(false);
          if (!allowed) refused();
        }}
      />
    </View>
  );
}
