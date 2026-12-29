import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { ClubKey } from "./football";
import { defineNotifications } from "./os/notifications";

// The app's two kinds of notification. Declared once: the phone keeps a single handler.
export const notifications = defineNotifications({
  kickoff: { label: "Kick-off reminders", interruption: "timeSensitive" },
  score: { label: "Goals and full time", interruption: "timeSensitive" },
});

type Wanted = Record<ClubKey, boolean>;

const KEY = "alerts:v1";
let wanted: Wanted = { rangers: false, chelsea: false };
const listeners = new Set<() => void>();

AsyncStorage.getItem(KEY)
  .then((saved) => {
    if (!saved) return;
    wanted = { ...wanted, ...(JSON.parse(saved) as Partial<Wanted>) };
    listeners.forEach((l) => l());
  })
  .catch(() => {});

export function setAlerts(club: ClubKey, on: boolean) {
  wanted = { ...wanted, [club]: on };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(wanted)).catch(() => {});
}

/** Which clubs the person asked to be told about. */
export function useAlertsWanted(): Wanted {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => wanted,
    () => wanted,
  );
}
