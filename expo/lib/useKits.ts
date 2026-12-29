import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import type { ClubKey } from "./football";
import { artworkNames, artworkUrls, fillSeasons, type KitSeason, kitsUrls, mergeSeasons, parseArtwork, parseSeasons } from "./kits";
import { wikiFetch } from "./wikipedia";

const FRESH_MS = 24 * 60 * 60_000;
const key = (club: ClubKey) => `kits:v4:${club}`;

interface Saved {
  seasons: KitSeason[];
  /** Where each artwork file is kept, by file name; empty for a file Wikimedia no longer has. */
  artwork: Record<string, string>;
  at: number;
}

const memory: Partial<Record<ClubKey, Saved>> = {};
const noArtwork: Record<string, string> = {};

/** The club's kits by season: the saved list at once, then re-read daily so a new season's kits appear by themselves. */
export function useKits(club: ClubKey): {
  seasons: KitSeason[];
  artwork: Record<string, string>;
  loading: boolean;
  failed: boolean;
  retry: () => void;
} {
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
          if (soFar.length > 0 && !known) keep({ seasons: soFar, artwork: {}, at: 0 });
        }
        const read = mergeSeasons(lists);
        if (read.length === 0) throw new Error("kits");
        // Seasons nobody has drawn get the home kit the club is recorded as wearing, back to its first season.
        const seasons = fillSeasons(club, read, Date.now());
        // Then where each kit's artwork is kept, newest seasons first. Until it is known a kit shows in its plain colours.
        let artwork = known?.artwork ?? {};
        const newest = new Set(artworkNames(seasons.slice(0, 1)));
        const wanted = artworkNames(seasons).filter((n) => artwork[n] === undefined || (artwork[n] === "" && newest.has(n)));
        for (const url of artworkUrls(wanted)) {
          const res = await wikiFetch(url).catch(() => undefined);
          if (!res?.ok) break;
          artwork = { ...artwork, ...parseArtwork(await res.json()) };
          keep({ seasons, artwork, at: 0 });
        }
        const next = { seasons, artwork, at: Date.now() };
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
  return { seasons: saved?.seasons ?? [], artwork: saved?.artwork ?? noArtwork, loading: !saved && !failed, failed, retry };
}
