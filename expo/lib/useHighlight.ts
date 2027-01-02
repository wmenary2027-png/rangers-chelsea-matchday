import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";
import { Linking, Platform } from "react-native";

import type { ClubKey, Match } from "./football";
import { findHighlight } from "./highlights";
import { looksLikeTv } from "./device";

const KEY = "highlights:v3";
const HOUR = 3_600_000;
const isTvDevice = looksLikeTv || (Platform.OS === "android" && Platform.isTV);
// Look up matches sequentially on TV so the network and memory stay gentle
const MAX_CONCURRENT = isTvDevice ? 1 : 2;

interface Entry {
  /** The video, when one was found. */
  id?: string;
  title?: string;
  /** When YouTube was last asked. */
  at: number;
}

let entries: Record<string, Entry> = {};
let restored: Promise<void> | undefined;
let unreachable = false;
const pending = new Map<string, Promise<Entry | undefined>>();
let active = 0;
const queue: Array<() => void> = [];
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

function drain() {
  while (active < MAX_CONCURRENT && queue.length > 0) {
    const next = queue.shift();
    if (next) next();
  }
}

/** Looks one match up. Limited concurrency so phone is faster and TV stays gentle. */
function lookUp(match: Match): Promise<Entry | undefined> {
  const running = pending.get(match.id);
  if (running) return running;

  let resolve!: (v: Entry | undefined) => void;
  const promise = new Promise<Entry | undefined>((r) => {
    resolve = r;
  });
  pending.set(match.id, promise);

  const run = async () => {
    active += 1;
    try {
      await restore();
      const known = entries[match.id];
      if (settled(match, known, Date.now())) {
        resolve(known);
        return;
      }
      try {
        const video = await findHighlight(match);
        const entry: Entry = { id: video?.id, title: video?.title, at: Date.now() };
        entries = { ...entries, [match.id]: entry };
        AsyncStorage.setItem(KEY, JSON.stringify(entries)).catch(() => {});
        unreachable = false;
        resolve(entry);
      } catch {
        resolve(known);
      }
    } finally {
      active -= 1;
      pending.delete(match.id);
      changed();
      drain();
    }
  };

  if (active < MAX_CONCURRENT) {
    void run();
  } else {
    queue.push(() => void run());
  }

  return promise;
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

/** Try to open the video in VLC on TV. Returns true if an intent was launched. */
async function tryOpenInVlc(videoId: string): Promise<boolean> {
  const youtube = `https://www.youtube.com/watch?v=${videoId}`;
  const candidates = [
    `vlc://${youtube}`,
    `intent://${youtube.replace("https://", "")}#Intent;package=org.videolan.vlc;scheme=https;end`,
  ];
  for (const url of candidates) {
    try {
      const can = await Linking.canOpenURL(url).catch(() => false);
      if (can) {
        await Linking.openURL(url);
        return true;
      }
    } catch {
      // try next
    }
  }
  return false;
}

/**
 * Plays the match's highlights inside the app. A match whose video cannot be found opens its own page instead,
 * never a search.
 * On TV, tries VLC first (back returns to the app). Falls back to the in-app player.
 */
export async function openHighlights(match: Match, club: ClubKey) {
  const entry = entries[match.id]?.id ? entries[match.id] : await lookUp(match).catch(() => undefined);
  if (entry?.id) {
    if (isTvDevice) {
      const opened = await tryOpenInVlc(entry.id).catch(() => false);
      if (opened) return;
    }
    const title = `${match.home.name} ${match.home.score ?? ""}\u2013${match.away.score ?? ""} ${match.away.name}`;
    router.push({ pathname: "/watch/[id]", params: { id: entry.id, title } });
  } else router.push(`/match/${club}/${match.id}`);
}
