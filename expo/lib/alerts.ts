// What the app tells the person about a match, and when. No react-native imports: tested with bun.
import { type ClubKey, clubs, type Match, sides } from "./football";

export const alertKinds = ["reminder", "lineups", "kickoff", "goal", "red", "half", "full"] as const;
export type AlertKind = (typeof alertKinds)[number];

export const kindLabels: Record<AlertKind, { label: string; detail?: string }> = {
  reminder: { label: "An hour before kick-off" },
  lineups: { label: "Line-ups announced", detail: "About an hour before kick-off" },
  kickoff: { label: "Kick-off" },
  goal: { label: "Goals", detail: "For both sides, with the score" },
  red: { label: "Red cards" },
  half: { label: "Half time" },
  full: { label: "Full time" },
};

export const allKinds: Record<AlertKind, boolean> = { reminder: true, lineups: true, kickoff: true, goal: true, red: true, half: true, full: true };

export interface Alert {
  kind: AlertKind;
  id: string;
  title: string;
  body: string;
  club: ClubKey;
  matchId: string;
}

export interface Reminder extends Alert {
  at: Date;
}

const HOUR = 60 * 60_000;

function clock(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** One reminder an hour before each of the club's next matches that has a date and is not muted. The phone keeps a limited number waiting. */
export function reminderPlan(fixtures: Match[], club: ClubKey, now: number, limit = 10, muted: readonly string[] = []): Reminder[] {
  return fixtures
    .filter((m) => m.state === "scheduled" && new Date(m.date).getTime() - HOUR > now && !muted.includes(m.id))
    .slice(0, limit)
    .map((m) => {
      const kickOff = new Date(m.date);
      const { opponent } = sides(m);
      return {
        kind: "reminder" as const,
        id: `${club}-${m.id}`,
        title: `${clubs[club].name} v ${opponent.name} kicks off at ${clock(kickOff)}`,
        body: [m.competition, m.atHome ? "Home" : "Away", m.venue].filter(Boolean).join(", "),
        at: new Date(kickOff.getTime() - HOUR),
        club,
        matchId: m.id,
      };
    });
}

function scoreline(m: Match): string {
  return `${m.home.name} ${m.home.score ?? 0}–${m.away.score ?? 0} ${m.away.name}`;
}

/** What changed between two looks at the same match that is worth saying, in the order it happened. */
export function matchNews(before: Match | undefined, after: Match, club: ClubKey): Alert[] {
  if (!before || before.id !== after.id) return [];
  const base = { club, matchId: after.id };
  const out: Alert[] = [];
  if (after.state === "finished") {
    return before.state === "live" ? [{ ...base, kind: "full", id: `${after.id}-ft`, title: `Full time: ${scoreline(after)}`, body: after.competition }] : [];
  }
  if (after.state !== "live") return [];
  const minute = after.clock ? `, ${after.clock}` : "";
  if (before.state === "scheduled") {
    out.push({ ...base, kind: "kickoff", id: `${after.id}-ko`, title: `Kicked off: ${after.home.name} v ${after.away.name}`, body: after.competition });
  }
  for (const side of ["home", "away"] as const) {
    const was = before.state === "live" ? before[side].score ?? 0 : 0;
    const now = after[side].score ?? 0;
    if (now > was) {
      const own = (side === "home") === after.atHome;
      out.push({
        ...base,
        kind: "goal",
        id: `${after.id}-${after.home.score ?? 0}-${after.away.score ?? 0}`,
        title: `${own ? "Goal" : `${after[side].name} score`}: ${scoreline(after)}`,
        body: `${after.competition}${minute}`,
      });
    }
  }
  // Red cards are only known while the match is followed live, so both looks must carry a count.
  if (before.reds && after.reds) {
    for (const side of ["home", "away"] as const) {
      if (after.reds[side] > before.reds[side]) {
        out.push({
          ...base,
          kind: "red",
          id: `${after.id}-red-${side}-${after.reds[side]}`,
          title: `Red card: ${after.reds.last ? `${after.reds.last}, ` : ""}${after[side].name}`,
          body: `${scoreline(after)}${minute}`,
        });
      }
    }
  }
  if (after.half && before.state === "live" && !before.half) {
    out.push({ ...base, kind: "half", id: `${after.id}-ht`, title: `Half time: ${scoreline(after)}`, body: after.competition });
  }
  return out;
}

/** Said once when both teams have been named. */
export function lineUpsNews(match: Match, club: ClubKey): Alert {
  return { club, matchId: match.id, kind: "lineups", id: `${match.id}-xi`, title: `Line-ups are in: ${match.home.name} v ${match.away.name}`, body: "Open to see the teams" };
}

/** Whether the person asked for this kind of alert. */
export function wantedKind(alert: Alert, kinds: Record<AlertKind, boolean>): boolean {
  return kinds[alert.kind];
}

/** A muted match says nothing: no reminder, kick-off, goal or full time. For watching on a stream that runs behind. */
export function audible(alert: Alert, muted: readonly string[]): boolean {
  return !muted.includes(alert.matchId);
}

/** The muted list after switching one match on or off; only the latest few are kept, as old matches no longer matter. */
export function withMuted(muted: readonly string[], matchId: string, on: boolean, keep = 30): string[] {
  const rest = muted.filter((id) => id !== matchId);
  return (on ? [...rest, matchId] : rest).slice(-keep);
}
