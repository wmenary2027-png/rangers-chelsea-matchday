import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { getClubFitness, getMatchSummary, type GetMatchSummaryOutput, getTvPage } from "./api.gen";
import { type ClubKey, fetchBoard, fetchTeam, liveTable, type Match, type TableRow, type Team } from "./football";
import { isBackendAvailable } from "./lovable-api";
import { type Absence, absencesUrl, FITNESS_URL, type FitnessNote, fitnessNotes, mergeAbsences, type Moves, movesInPounds, movesUrl, RATE_URL, USUAL_RATE, parseAbsences, parseFitness, parseMoves } from "./transfermarkt";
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
const QUARTER = 15 * 60_000;

async function page(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.text();
}

/** Today's euro to pound rate, or the usual one when it cannot be read, so a fee is never left in euros. */
async function poundRate(): Promise<number> {
  try {
    const rate = Number((JSON.parse(await page(RATE_URL)) as { rates?: { GBP?: number } }).rates?.GBP);
    return rate > 0.5 && rate < 1.5 ? rate : USUAL_RATE;
  } catch {
    return USUAL_RATE;
  }
}

/** The Premier League's own daily fitness notes, which only cover Chelsea. A browser is refused by them, so there the server passes them on. */
async function fitness(club: ClubKey): Promise<Absence[]> {
  if (club !== "chelsea") return [];
  let notes: FitnessNote[];
  if (Platform.OS !== "web") notes = fitnessNotes(JSON.parse(await page(FITNESS_URL)), "Chelsea");
  else if (isBackendAvailable()) notes = (await getClubFitness()).players;
  else return [];
  return parseFitness(notes, new Date());
}

/** Who the club is without through injury or suspension, and who is a doubt. */
export function useAbsences(club: ClubKey): Cached<Absence[]> {
  return useCached(`absences:v2:${club}`, QUARTER, async () => {
    // Two sources, as either can lag a day behind the club's own news. One failing leaves the other's list.
    const [listed, noted] = await Promise.allSettled([page(absencesUrl(club)).then(parseAbsences), fitness(club)]);
    if (listed.status === "rejected" && noted.status === "rejected") throw new Error("No injury news could be read");
    return mergeAbsences(listed.status === "fulfilled" ? listed.value : [], noted.status === "fulfilled" ? noted.value : []);
  }, QUARTER);
}

/** This season's signings and departures. */
export function useMoves(club: ClubKey): Cached<Moves> {
  return useCached(`moves:v2:${club}`, 6 * HOUR, async () => {
    const [listed, rate] = await Promise.all([page(movesUrl(club, new Date())), poundRate()]);
    const moves = movesInPounds(parseMoves(listed), rate);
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

/**
 * The report of a finished match, written on the server a few minutes after the final whistle. Asked for again every
 * minute until it is there, then kept on the phone.
 */
export function useMatchSummary(matchId: string | undefined): Cached<GetMatchSummaryOutput> {
  const [settled, setSettled] = useState(false);
  const report = useCached(
    matchId && isBackendAvailable() ? `summary:${matchId}` : undefined,
    settled ? 30 * 24 * HOUR : 60_000,
    () => getMatchSummary({ matchId: matchId as string }),
    settled ? undefined : 60_000,
  );
  const done = Boolean(report.value?.summary || report.value?.unavailable);
  useEffect(() => setSettled(done), [done]);
  return report;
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
