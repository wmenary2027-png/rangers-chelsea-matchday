import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { getTvPage } from "./api.gen";
import { type ClubKey, fetchBoard, fetchTeam, liveTable, type Match, type TableRow, type Team } from "./football";
import { isBackendAvailable } from "./lovable-api";
import { type Absence, absencesUrl, type Moves, movesUrl, parseAbsences, parseMoves } from "./transfermarkt";
import { type Listing, parseTv, TV_PAGE } from "./tv";

interface Saved<T> {
  value: T;
  at: number;
}

const memory = new Map<string, Saved<unknown>>();

export interface Cached<T> {
  value?: T;
  loading: boolean;
  failed: boolean;
  reload: () => void;
}

/**
 * Something read from the network and kept on this phone: what was saved shows at once, and a fresh copy is
 * fetched when it is older than `freshMs`, when the app is reopened, and every `everyMs` while on screen.
 */
export function useCached<T>(key: string | undefined, freshMs: number, load: () => Promise<T>, everyMs?: number): Cached<T> {
  const [saved, setSaved] = useState<Saved<T> | undefined>(key ? (memory.get(key) as Saved<T> | undefined) : undefined);
  const [loading, setLoading] = useState(!saved);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const forced = useRef(false);
  const loader = useRef(load);
  loader.current = load;

  useEffect(() => {
    if (!key) return;
    let current = true;
    const keep = (next: Saved<T>) => {
      memory.set(key, next);
      if (current) setSaved(next);
    };
    setSaved(memory.get(key) as Saved<T> | undefined);
    setFailed(false);
    (async () => {
      let known = memory.get(key) as Saved<T> | undefined;
      if (!known) {
        const stored = await AsyncStorage.getItem(`cached:v1:${key}`).catch(() => null);
        if (stored) {
          known = JSON.parse(stored) as Saved<T>;
          keep(known);
        }
      }
      if (known && !forced.current && Date.now() - known.at < freshMs) {
        if (current) setLoading(false);
        return;
      }
      forced.current = false;
      if (current) setLoading(true);
      try {
        const next = { value: await loader.current(), at: Date.now() };
        keep(next);
        AsyncStorage.setItem(`cached:v1:${key}`, JSON.stringify(next)).catch(() => {});
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    })();
    return () => {
      current = false;
    };
  }, [key, attempt, freshMs]);

  const reload = useCallback(() => {
    forced.current = true;
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const again = () => setAttempt((n) => n + 1);
    const timer = everyMs ? setInterval(again, everyMs) : undefined;
    const sub = AppState.addEventListener("change", (s) => s === "active" && again());
    return () => {
      if (timer) clearInterval(timer);
      sub.remove();
    };
  }, [everyMs]);

  return { value: saved?.value, loading, failed, reload };
}

const HOUR = 60 * 60_000;

async function page(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.text();
}

/** Who the club is without through injury or suspension. */
export function useAbsences(club: ClubKey): Cached<Absence[]> {
  return useCached(`absences:${club}`, 3 * HOUR, async () => parseAbsences(await page(absencesUrl(club))));
}

/** This season's signings and departures. */
export function useMoves(club: ClubKey): Cached<Moves> {
  return useCached(`moves:${club}`, 6 * HOUR, async () => {
    const moves = parseMoves(await page(movesUrl(club, new Date())));
    // A page that could not be read as a list of moves is a failure, not a club that did no business.
    if (moves.in.length + moves.out.length === 0) throw new Error("No transfers could be read");
    return moves;
  });
}

/** The UK television listing. A phone reads it itself; a browser is refused, so there the app's server passes it on. */
export function useTv(): Cached<Listing[]> {
  return useCached("tv", 3 * HOUR, async () => {
    if (Platform.OS !== "web") return parseTv(await page(TV_PAGE));
    if (!isBackendAvailable()) throw new Error("No server in this preview");
    return parseTv((await getTvPage()).html);
  });
}

/** Any club's fixtures, results, squad and table. */
export function useTeam(teamId: string): Cached<Team> {
  return useCached(`team:${teamId}`, 5 * 60_000, () => fetchTeam(teamId));
}

const bases = new Map<string, TableRow[]>();

/**
 * The league's other matches on its match day, renewed every half minute while any is on, and the table as it
 * stands with those scores counted.
 */
export function useBoard(league: string, table: TableRow[] | undefined): { matches: Match[]; rows: TableRow[]; live: boolean; loading: boolean; failed: boolean; reload: () => void } {
  const [quick, setQuick] = useState(false);
  const board = useCached(`board:${league}`, quick ? 20_000 : 2 * 60_000, () => fetchBoard(league), quick ? 30_000 : 2 * 60_000);
  const matches = board.value ?? [];
  const playing = matches.some((m) => m.state === "live");
  useEffect(() => setQuick(playing), [playing]);

  const [base, setBase] = useState<TableRow[] | undefined>(bases.get(league));
  useEffect(() => {
    let current = true;
    if (bases.has(league)) setBase(bases.get(league));
    else {
      AsyncStorage.getItem(`table-base:${league}`)
        .then((saved) => {
          if (!saved || bases.has(league)) return;
          bases.set(league, JSON.parse(saved) as TableRow[]);
          if (current) setBase(bases.get(league));
        })
        .catch(() => {});
    }
    return () => {
      current = false;
    };
  }, [league]);
  // With nothing being played, the table is the settled one the live scores are later added to.
  useEffect(() => {
    if (!table?.length || !board.value || playing) return;
    bases.set(league, table);
    setBase(table);
    AsyncStorage.setItem(`table-base:${league}`, JSON.stringify(table)).catch(() => {});
  }, [league, table, board.value, playing]);

  const { rows, live } = liveTable(table ?? [], base, matches);
  return { matches, rows, live, loading: board.loading, failed: board.failed, reload: board.reload };
}
