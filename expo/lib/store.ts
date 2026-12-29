import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";

import { type ClubData, type ClubKey, clubs, fetchClubData, fetchLiveMatch, type Match, matchInPlay, withLive } from "./football";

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
      const merged = fresh.squad?.length || !kept?.length ? fresh : { ...fresh, squad: kept };
      const following = polled[club];
      const data = following ? withLive(merged, following) : merged;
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

const LIVE_MS = 20_000;
// The match being followed minute by minute, kept so a slower full refresh cannot put an old score back.
const polled: Partial<Record<ClubKey, Match>> = {};
const polling: Partial<Record<ClubKey, boolean>> = {};
const lastPoll: Partial<Record<ClubKey, number>> = {};

/** While a match is on, asks for its score every 20 seconds; at full time, fetches the new table and results. */
async function followLive(club: ClubKey) {
  const data = states[club].data;
  const match = data && matchInPlay(data, Date.now());
  // Every screen that shows this club runs a timer: only one of them asks.
  if (!data || !match || polling[club] || Date.now() - (lastPoll[club] ?? 0) < LIVE_MS - 2000) return;
  polling[club] = true;
  lastPoll[club] = Date.now();
  try {
    const now = await fetchLiveMatch(match, clubs[club]);
    const current = states[club].data;
    if (!current) return;
    if (now.state === "live") {
      polled[club] = now;
      set(club, { data: { ...withLive(current, now), updatedAt: Date.now() }, failed: false });
    } else if (now.state === "finished") {
      polled[club] = undefined;
      set(club, { data: { ...withLive(current, now), updatedAt: Date.now() }, failed: false });
      void refresh(club);
    }
  } catch {
    // The next tick tries again; the last score stays on screen.
  } finally {
    polling[club] = false;
  }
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
    void restore(club).then(() => {
      refreshIfStale(club);
      void followLive(club);
    });
    const timer = setInterval(() => void followLive(club), LIVE_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      refreshIfStale(club);
      void followLive(club);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [club]);

  return state;
}
