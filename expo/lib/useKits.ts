import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import type { ClubKey } from "./football";
import { type KitSeason, kitsUrls, mergeSeasons, parseSeasons } from "./kits";
import { wikiFetch } from "./wikipedia";

const FRESH_MS = 24 * 60 * 60_000;
const key = (club: ClubKey) => `kits:v2:${club}`;

interface Saved {
  seasons: KitSeason[];
  at: number;
}

const memory: Partial<Record<ClubKey, Saved>> = {};

/** The club's kits by season: the saved list at once, then re-read daily so a new season's kits appear by themselves. */
export function useKits(club: ClubKey): { seasons: KitSeason[]; loading: boolean; failed: boolean; retry: () => void } {
  const [saved, setSaved] = useState<Saved | undefined>(memory[club]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    const keep = (next: Saved) => {
      memory[club] = next;
      if (current) setSaved(next);
    };
    setSaved(memory[club]);
    setFailed(false);
    (async () => {
      let known = memory[club];
      if (!known) {
        const stored = await AsyncStorage.getItem(key(club)).catch(() => null);
        if (stored) {
          known = JSON.parse(stored) as Saved;
          keep(known);
        }
      }
      if (known && Date.now() - known.at < FRESH_MS) return;
      try {
        // The newest seasons arrive first and show at once; the older decades follow.
        const lists: KitSeason[][] = [];
        for (const url of kitsUrls(club, Date.now())) {
          const res = await wikiFetch(url);
          if (!res.ok) throw new Error("kits");
          lists.push(parseSeasons(await res.json()));
          const soFar = mergeSeasons(lists);
          if (soFar.length > 0 && !known) keep({ seasons: soFar, at: 0 });
        }
        const seasons = mergeSeasons(lists);
        if (seasons.length === 0) throw new Error("kits");
        const next = { seasons, at: Date.now() };
        keep(next);
        AsyncStorage.setItem(key(club), JSON.stringify(next)).catch(() => {});
      } catch {
        // Offline: the saved kits stay. With none saved, the screen says so.
        if (current && !known) setFailed(true);
      }
    })();
    return () => {
      current = false;
    };
  }, [club, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { seasons: saved?.seasons ?? [], loading: !saved && !failed, failed, retry };
}
