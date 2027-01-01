import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";

import type { ClubKey, Match } from "./football";
import { findHighlight } from "./highlights";

const KEY = "highlights:v2";
const HOUR = 3_600_000;

interface Entry {
  /** The video, when one was found. */
  id?: string;
  title?: string;
  /** When YouTube was last asked. */
  at: number;
}

let entries: Record<string, Entry> = {};
let restored: Promise<void> | undefined;
// Set when YouTube cannot be asked from here at all, so the rows stop waiting on it.
let unreachable = false;
const pending = new Map<string, Promise<Entry | undefined>>();
let chain: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
let version = 0;

function changed() {
  version += 1;
  listeners.forEach((l) => l());
}

function restore(): Promise<void> {
  restored ??= AsyncStorage.getItem(KEY)
    .then((saved) => {
      if (saved) entries = { ...(JSON.parse(saved) as Record<string, Entry>), ...entries };
      changed();
    })
    .catch(() => {});
  return restored;
}

/** A found video is kept for good. A miss is asked again: soon after the match, when the video may not be up yet. */
function settled(match: Match, entry: Entry | undefined, now: number): boolean {
  if (!entry) return false;
  if (entry.id) return true;
  const recent = now - new Date(match.date).getTime() < 3 * 24 * HOUR;
  return now - entry.at < (recent ? 2 : 7 * 24) * HOUR;
}

/** Looks one match up, one at a time across the whole app. */
function lookUp(match: Match): Promise<Entry | undefined> {
  const running = pending.get(match.id);
  if (running) return running;
  const job = chain.then(async () => {
    await restore();
    const known = entries[match.id];
    if (settled(match, known, Date.now()) || unreachable) return known;
    try {
      const video = await findHighlight(match);
      const entry: Entry = { id: video?.id, title: video?.title, at: Date.now() };
      entries = { ...entries, [match.id]: entry };
      AsyncStorage.setItem(KEY, JSON.stringify(entries)).catch(() => {});
      return entry;
    } catch {
      unreachable = true;
      return known;
    } finally {
      pending.delete(match.id);
      changed();
    }
  });
  pending.set(match.id, job);
  chain = job.catch(() => {});
  return job;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface Highlight {
  videoId?: string;
  title?: string;
  /** True while YouTube is being asked for the first time. */
  looking: boolean;
}

/** The match's highlights video, found in the background and remembered. */
export function useHighlight(match: Match | undefined): Highlight {
  useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );
  const played = match?.state === "finished";
  useEffect(() => {
    if (!match || !played) return;
    // Background lookup (already serialised one-at-a-time) so thumbnails fill in and
    // opening a highlight is instant once the video id is cached. Works the same on
    // phone and TV; the sequential chain keeps YouTube traffic gentle on Fire Stick.
    void lookUp(match);
  }, [match?.id, played]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!match || !played) return { looking: false };
  const entry = entries[match.id];
  return { videoId: entry?.id, title: entry?.title, looking: !entry && !unreachable };
}

/** True once YouTube has turned out to be out of reach from here. */
export function useHighlightsUnreachable(): boolean {
  useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );
  return unreachable;
}

/**
 * Plays the match's highlights inside the app. A match whose video cannot be found opens its own page instead,
 * never a search.
 */
export async function openHighlights(match: Match, club: ClubKey) {
  const entry = entries[match.id]?.id || unreachable ? entries[match.id] : await lookUp(match).catch(() => undefined);
  if (entry?.id) {
    const title = `${match.home.name} ${match.home.score ?? ""}–${match.away.score ?? ""} ${match.away.name}`;
    router.push({ pathname: "/watch/[id]", params: { id: entry.id, title } });
  } else router.push(`/match/${club}/${match.id}`);
}
