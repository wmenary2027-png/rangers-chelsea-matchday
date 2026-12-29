import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { type AlertKind, allKinds, withMuted } from "./alerts";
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

const MUTED_KEY = "alerts:muted:v1";
let muted: string[] = [];
const mutedListeners = new Set<() => void>();

AsyncStorage.getItem(MUTED_KEY)
  .then((saved) => {
    if (!saved) return;
    muted = JSON.parse(saved) as string[];
    mutedListeners.forEach((l) => l());
  })
  .catch(() => {});

export function setMuted(matchId: string, on: boolean) {
  muted = withMuted(muted, matchId, on);
  mutedListeners.forEach((l) => l());
  AsyncStorage.setItem(MUTED_KEY, JSON.stringify(muted)).catch(() => {});
}

/** The matches the person asked to hear nothing about, say because they watch them on a stream that runs behind. */
export function useMuted(): string[] {
  return useSyncExternalStore(
    (l) => {
      mutedListeners.add(l);
      return () => mutedListeners.delete(l);
    },
    () => muted,
    () => muted,
  );
}

const KINDS_KEY = "alerts:kinds:v1";
let kinds: Record<AlertKind, boolean> = allKinds;
const kindListeners = new Set<() => void>();

AsyncStorage.getItem(KINDS_KEY)
  .then((saved) => {
    if (!saved) return;
    kinds = { ...allKinds, ...(JSON.parse(saved) as Partial<Record<AlertKind, boolean>>) };
    kindListeners.forEach((l) => l());
  })
  .catch(() => {});

export function setAlertKind(kind: AlertKind, on: boolean) {
  kinds = { ...kinds, [kind]: on };
  kindListeners.forEach((l) => l());
  AsyncStorage.setItem(KINDS_KEY, JSON.stringify(kinds)).catch(() => {});
}

/** Which kinds of alert the person wants: the reminder, the line-ups, kick-off, goals, red cards, half time, full time. */
export function useAlertKinds(): Record<AlertKind, boolean> {
  return useSyncExternalStore(
    (l) => {
      kindListeners.add(l);
      return () => kindListeners.delete(l);
    },
    () => kinds,
    () => kinds,
  );
}
