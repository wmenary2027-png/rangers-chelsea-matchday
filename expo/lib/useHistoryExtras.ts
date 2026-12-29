import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import { type Classic, classicFloor, classics } from "./classics";
import type { ClubKey } from "./football";
import { pickClassic, searchVideos } from "./highlights";
import { managers, parsePortraits, portraitsUrl, topScorers } from "./people";
import { wikiFetch } from "./wikipedia";

const PORTRAITS = "portraits:v1";
const PORTRAITS_MS = 30 * 24 * 60 * 60_000;

let portraits: { at: number; found: Record<string, string>; asked: string[] } | undefined;
const portraitListeners = new Set<() => void>();

async function loadPortraits(club: ClubKey) {
  if (!portraits) {
    const stored = await AsyncStorage.getItem(PORTRAITS).catch(() => null);
    portraits = stored ? JSON.parse(stored) : { at: Date.now(), found: {}, asked: [] };
  }
  const known = portraits as NonNullable<typeof portraits>;
  if (Date.now() - known.at > PORTRAITS_MS) {
    known.asked = [];
    known.at = Date.now();
  }
  const titles = [...new Set([...managers[club], ...topScorers[club]].map((p) => p.title))].filter((t) => !known.asked.includes(t));
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    try {
      const res = await wikiFetch(portraitsUrl(batch));
      if (!res.ok) return;
      Object.assign(known.found, parsePortraits(await res.json(), batch));
      known.asked.push(...batch);
      portraits = { ...known };
      portraitListeners.forEach((l) => l());
      AsyncStorage.setItem(PORTRAITS, JSON.stringify(portraits)).catch(() => {});
    } catch {
      return;
    }
  }
}

/** Pictures of the club's managers and leading scorers by Wikipedia page name, looked up once a month. */
export function usePortraits(club: ClubKey): Record<string, string> {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    portraitListeners.add(l);
    void loadPortraits(club).then(l);
    return () => {
      portraitListeners.delete(l);
    };
  }, [club]);
  return portraits?.found ?? {};
}

const CLASSICS = "classics:v2";
const CLASSICS_MS = 30 * 24 * 60 * 60_000;

let found: Record<string, { video: string; at: number }> | undefined;
const classicListeners = new Set<() => void>();
let looking = false;

async function lookForClassics(list: Classic[]) {
  if (looking) return;
  looking = true;
  try {
    if (!found) {
      const stored = await AsyncStorage.getItem(CLASSICS).catch(() => null);
      found = stored ? JSON.parse(stored) : {};
      classicListeners.forEach((l) => l());
    }
    const known = found as NonNullable<typeof found>;
    for (const c of list) {
      if (known[c.id] && Date.now() - known[c.id].at < CLASSICS_MS) continue;
      // A browser is refused by YouTube: the first refusal ends the round, and the videos written down stay.
      const video = pickClassic(await searchVideos(c.query), c.must, classicFloor(c));
      known[c.id] = { video: video?.id ?? c.video, at: Date.now() };
      found = { ...known };
      classicListeners.forEach((l) => l());
      AsyncStorage.setItem(CLASSICS, JSON.stringify(found)).catch(() => {});
      await new Promise<void>((r) => setTimeout(() => r(), 600));
    }
  } catch {
    // Unreachable for now; the next visit tries again.
  } finally {
    looking = false;
  }
}

/** The video for each of the club's classic moments: the one written down, replaced by what YouTube has today. */
export function useClassics(club: ClubKey): (Classic & { video: string })[] {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    classicListeners.add(l);
    void lookForClassics(classics[club]);
    return () => {
      classicListeners.delete(l);
    };
  }, [club]);
  return classics[club].map((c) => ({ ...c, video: found?.[c.id]?.video ?? c.video }));
}
