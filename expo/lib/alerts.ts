// What the app tells the person about a match, and when. No react-native imports: tested with bun.
import { type ClubKey, clubs, type Match, sides } from "./football";

export interface Alert {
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

/** What changed between two looks at the same match that is worth saying: the kick-off, a goal, or the final whistle. */
export function matchNews(before: Match | undefined, after: Match, club: ClubKey): Alert | undefined {
  if (!before || before.id !== after.id) return undefined;
  const base = { club, matchId: after.id };
  if (after.state === "finished" && before.state === "live") {
    return { ...base, id: `${after.id}-ft`, title: `Full time: ${scoreline(after)}`, body: after.competition };
  }
  if (after.state !== "live") return undefined;
  const minute = after.clock ? `, ${after.clock}` : "";
  for (const side of ["home", "away"] as const) {
    const was = before.state === "live" ? before[side].score ?? 0 : 0;
    const now = after[side].score ?? 0;
    if (now > was) {
      const own = (side === "home") === after.atHome;
      return {
        ...base,
        id: `${after.id}-${after.home.score ?? 0}-${after.away.score ?? 0}`,
        title: `${own ? "Goal" : `${after[side].name} score`}: ${scoreline(after)}`,
        body: `${after.competition}${minute}`,
      };
    }
  }
  if (before.state === "scheduled") {
    return { ...base, id: `${after.id}-ko`, title: `Kicked off: ${after.home.name} v ${after.away.name}`, body: after.competition };
  }
  return undefined;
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
