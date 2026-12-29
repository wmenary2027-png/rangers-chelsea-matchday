import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import type { ClubKey } from "./football";
import { histories } from "./history";
import { type Honour, honoursUrl, updateHonours } from "./honours";
import { wikiFetch } from "./wikipedia";

const FRESH_MS = 12 * 60 * 60_000;
const key = (club: ClubKey) => `honours:${club}`;

interface Saved {
  honours: Honour[];
  /** When the counts were last read from the club's page. */
  at: number;
}

const memory: Partial<Record<ClubKey, Saved>> = {};

/** The club's honours: the written record at first, then the counts from its Wikipedia page, re-read twice a day. */
export function useHonours(club: ClubKey): { honours: Honour[]; checkedAt?: number } {
  const [saved, setSaved] = useState<Saved | undefined>(memory[club]);

  useEffect(() => {
    let current = true;
    const keep = (next: Saved) => {
      memory[club] = next;
      if (current) setSaved(next);
    };
    setSaved(memory[club]);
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
        const res = await wikiFetch(honoursUrl(club));
        if (!res.ok) return;
        const json = await res.json();
        const text = json?.parse?.wikitext;
        if (typeof text !== "string") return;
        const next = { honours: updateHonours(club, text), at: Date.now() };
        keep(next);
        AsyncStorage.setItem(key(club), JSON.stringify(next)).catch(() => {});
      } catch {
        // Offline: the last known counts stay.
      }
    })();
    return () => {
      current = false;
    };
  }, [club]);

  // Counts saved by an older version of the app never undercut the written record.
  const honours = histories[club].honours.map((written) => {
    const read = saved?.honours.find((h) => h.name === written.name);
    return read && read.count >= written.count ? read : written;
  });
  return { honours, checkedAt: saved?.at };
}
