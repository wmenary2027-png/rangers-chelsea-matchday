import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { followClubs } from "./api.gen";
import { isBackendAvailable } from "./lovable-api";
import { useNotificationPermission } from "./os/notifications";
import { useAlertKinds, useAlertsWanted, useMuted } from "./useAlerts";

const KEY = "push:v1";

interface Filed {
  token: string;
  rangers: boolean;
  chelsea: boolean;
  muted?: string;
  kinds?: string;
}

let active = false;

/** Whether the server is sending this phone its alerts, so the app need not raise its own when it is in the background. */
export const pushActive = () => active;

/**
 * Files this phone's alert address and the clubs it follows with the server, which then sends goals and full time
 * even when the app is closed. Android only for now: an iPhone needs the club's Apple setup first.
 */
export function usePush() {
  const { rangers, chelsea } = useAlertsWanted();
  // The server leaves muted matches out of what it sends this phone.
  const muted = useMuted();
  const mutedKey = muted.join(",");
  // The reminder an hour before is this phone's own; the rest are the server's to send.
  const kinds = useAlertKinds();
  const pushKinds = (["lineups", "kickoff", "goal", "red", "half", "full"] as const).filter((k) => kinds[k]);
  const kindsKey = pushKinds.join(",");
  const { allowed } = useNotificationPermission();
  const [renewed, setRenewed] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    // The phone hands out a new address now and then; file it again when it does.
    const sub = Notifications.addPushTokenListener(() => setRenewed((n) => n + 1));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android" || !allowed || !isBackendAvailable()) return;
    let cancelled = false;
    (async () => {
      const saved = await AsyncStorage.getItem(KEY);
      const filed = saved ? (JSON.parse(saved) as Filed) : undefined;
      if (!rangers && !chelsea && !filed) return;
      const token = String((await Notifications.getDevicePushTokenAsync()).data);
      if (cancelled) return;
      if (!filed || filed.token !== token || filed.rangers !== rangers || filed.chelsea !== chelsea || (filed.muted ?? "") !== mutedKey || filed.kinds !== kindsKey) {
        // An address the phone has replaced is taken off the server's list.
        if (filed && filed.token !== token) {
          await followClubs({ token: filed.token, platform: "android", rangers: false, chelsea: false }).catch(() => {});
        }
        await followClubs({ token, platform: "android", rangers, chelsea, muted: mutedKey ? mutedKey.split(",") : [], kinds: pushKinds });
        if (rangers || chelsea) await AsyncStorage.setItem(KEY, JSON.stringify({ token, rangers, chelsea, muted: mutedKey, kinds: kindsKey } satisfies Filed));
        else await AsyncStorage.removeItem(KEY);
      }
      if (!cancelled) active = rangers || chelsea;
    })().catch((e) => {
      // Without the server's alerts the app still raises its own while it is running.
      active = false;
      console.warn("push:", e);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangers, chelsea, mutedKey, kindsKey, allowed, renewed]);
}
