import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";

import { type ClubData, type ClubKey, clubs, fetchClubData } from "./football";

export interface ClubState {
  data?: ClubData;
  loading: boolean;
  /** The last refresh did not reach the feed. */
  failed: boolean;
}

const STALE_MS = 2 * 60_000;
const key = (club: ClubKey) => `club-data:${club}`;

const states: Record<ClubKey, ClubState> = {
  rangers: { loading: true, failed: false },
  chelsea: { loading: true, failed: false },
};
const restored: Partial<Record<ClubKey, Promise<void>>> = {};
const inFlight: Partial<Record<ClubKey, Promise<void>>> = {};
const listeners = new Set<() => void>();

function set(club: ClubKey, next: Partial<ClubState>) {
  states[club] = { ...states[club], ...next };
  listeners.forEach((l) => l());
}

/** The scores saved on this phone from the last visit, so the screen is never empty while the feed answers. */
function restore(club: ClubKey): Promise<void> {
  restored[club] ??= AsyncStorage.getItem(key(club))
    .then((saved) => {
      if (saved && !states[club].data) set(club, { data: JSON.parse(saved) as ClubData });
    })
    .catch(() => {});
  return restored[club];
}

export function refresh(club: ClubKey): Promise<void> {
  inFlight[club] ??= (async () => {
    set(club, { loading: true });
    try {
      const fresh = await fetchClubData(clubs[club]);
      // The squad request can miss on its own: keep the squad already on screen rather than empty it.
      const kept = states[club].data?.squad;
      const data = fresh.squad?.length || !kept?.length ? fresh : { ...fresh, squad: kept };
      set(club, { data, loading: false, failed: false });
      AsyncStorage.setItem(key(club), JSON.stringify(data)).catch(() => {});
    } catch {
      set(club, { loading: false, failed: true });
    } finally {
      inFlight[club] = undefined;
    }
  })();
  return inFlight[club];
}

function refreshIfStale(club: ClubKey) {
  const { data } = states[club];
  // Saved scores from before the squad was kept, or a squad request that missed, count as out of date.
  if (!data || !data.squad?.length || Date.now() - data.updatedAt > STALE_MS) void refresh(club);
}

/** A match is on, or should have kicked off: keep the score moving. */
function matchInPlay(club: ClubKey): boolean {
  const data = states[club].data;
  if (!data) return false;
  if (data.live) return true;
  const next = data.fixtures.find((m) => m.state === "scheduled");
  if (!next) return false;
  const sinceKickOff = Date.now() - new Date(next.date).getTime();
  return sinceKickOff > 0 && sinceKickOff < 3 * 60 * 60_000;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useClubData(club: ClubKey): ClubState {
  const state = useSyncExternalStore(
    subscribe,
    () => states[club],
    () => states[club],
  );

  useEffect(() => {
    void restore(club).then(() => refreshIfStale(club));
    const timer = setInterval(() => {
      if (matchInPlay(club)) void refresh(club);
    }, 60_000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refreshIfStale(club);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [club]);

  return state;
}
