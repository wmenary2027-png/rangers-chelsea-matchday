import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";

import type { Club, Player } from "./football";
import {
  sportsDbPhoto,
  sportsDbUrl,
  type SquadLink,
  squadLinkFor,
  squadLinks,
  squadPageUrl,
  type Wanted,
  wikipediaPhotos,
  wikipediaTitles,
  wikipediaUrl,
} from "./photos";
import { wikiFetch } from "./wikipedia";

const KEY = "photos:v2";
const DAY = 86_400_000;

interface Entry {
  url?: string;
  /** When the photo was last looked for. */
  at: number;
}

let entries: Record<string, Entry> = {};
let restored: Promise<void> | undefined;
let version = 0;
const listeners = new Set<() => void>();
const busy = new Set<string>();

function changed() {
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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

function keep(found: Record<string, Entry>) {
  entries = { ...entries, ...found };
  AsyncStorage.setItem(KEY, JSON.stringify(entries)).catch(() => {});
  changed();
}

// A found photo is kept for a month; a player with none is looked for again after a week.
const settled = (e: Entry | undefined, now: number) => !!e && now - e.at < (e.url ? 30 : 7) * DAY;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(() => r(), ms));

const clubPages: Record<Club["key"], string> = { rangers: "Rangers F.C.", chelsea: "Chelsea F.C." };
const squadLists: Partial<Record<Club["key"], SquadLink[]>> = {};

/** The squad as the club's Wikipedia page lists it, which names each player's own page. */
async function squadList(club: Club): Promise<SquadLink[]> {
  const known = squadLists[club.key];
  if (known) return known;
  const res = await wikiFetch(squadPageUrl(clubPages[club.key])).catch(() => undefined);
  if (!res?.ok) return [];
  const text = (await res.json().catch(() => null))?.parse?.wikitext;
  const links = typeof text === "string" ? squadLinks(text) : [];
  if (links.length) squadLists[club.key] = links;
  return links;
}

async function find(club: Club, squad: Player[]) {
  await restore();
  const now = Date.now();
  const wanted: Wanted[] = squad.filter((p) => !p.photo && !settled(entries[p.id], now) && !busy.has(p.id));
  if (wanted.length === 0) return;
  wanted.forEach((p) => busy.add(p.id));
  try {
    // First Wikipedia, which answers for the whole squad in a request or two.
    const links = await squadList(club);
    const titles = [...new Set(wanted.flatMap((p) => wikipediaTitles(p, links)))];
    const found: Record<string, string> = {};
    for (let i = 0; i < titles.length; i += 50) {
      const res = await wikiFetch(wikipediaUrl(titles.slice(i, i + 50))).catch(() => undefined);
      if (res?.ok) Object.assign(found, wikipediaPhotos(await res.json(), wanted, links));
    }
    keep(Object.fromEntries(Object.entries(found).map(([id, url]) => [id, { url, at: Date.now() }])));

    // Then TheSportsDB for the rest, a player at a time: it answers about a dozen questions a minute, then says wait.
    let pauses = 0;
    const ask = async (name: string) => {
      for (;;) {
        const res = await fetch(sportsDbUrl(name)).catch(() => undefined);
        if (res?.ok) return res.json().catch(() => null);
        if (pauses >= 6) return undefined;
        pauses += 1;
        await wait(62_000);
      }
    };
    for (const p of wanted.filter((w) => !found[w.id])) {
      // By the feed's name, then by the name his club's page uses (Daniel, then Dan).
      const label = squadLinkFor(p, links)?.label;
      let url: string | undefined;
      for (const name of [...new Set([p.name, ...(label ? [label] : [])])]) {
        const json = await ask(name);
        if (json === undefined) return;
        url = sportsDbPhoto(json, club.name, p.born);
        await wait(2600);
        if (url) break;
      }
      keep({ [p.id]: { url, at: Date.now() } });
    }
  } finally {
    wanted.forEach((p) => busy.delete(p.id));
  }
}

/** Looks for a photo of every player in the squad the score feed has none for. Call it where a squad is shown. */
export function useFindPhotos(club: Club, squad: Player[] | undefined) {
  const ids = (squad ?? []).map((p) => p.id).join(",");
  useEffect(() => {
    if (squad?.length) void find(club, squad);
  }, [club.key, ids]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The player's photo: the feed's own, else the one found for him. */
export function usePhoto(player: Player): string | undefined {
  useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );
  useEffect(() => {
    void restore();
  }, []);
  return player.photo ?? entries[player.id]?.url;
}
