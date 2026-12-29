// What the server tells phones about a match, worked out from two looks at it. No server imports: tested on its own.

export type ClubKey = "rangers" | "chelsea";

export interface Watched {
  matchId: string;
  league: string;
  kickOff: string;
  state: "scheduled" | "live" | "finished" | "postponed";
  homeName: string;
  awayName: string;
  /** True when the followed club is the home side. */
  atHome: boolean;
  competition: string;
  homeScore: number;
  awayScore: number;
  clock?: string;
}

export interface Push {
  title: string;
  body: string;
}

const line = (m: Watched) => `${m.homeName} ${m.homeScore}–${m.awayScore} ${m.awayName}`;

/** Kick-off, each goal and full time, once each; nothing when the match has not moved on. */
export function newsOf(before: Watched | undefined, after: Watched): Push | undefined {
  if (!before || before.matchId !== after.matchId) return undefined;
  if (after.state === "finished") {
    return before.state === "live" ? { title: `Full time: ${line(after)}`, body: after.competition } : undefined;
  }
  if (after.state !== "live") return undefined;
  const wasHome = before.state === "live" ? before.homeScore : 0;
  const wasAway = before.state === "live" ? before.awayScore : 0;
  const body = after.clock ? `${after.competition}, ${after.clock}` : after.competition;
  if (after.homeScore > wasHome || after.awayScore > wasAway) {
    const home = after.homeScore > wasHome;
    const own = home === after.atHome;
    return { title: `${own ? "Goal" : `${home ? after.homeName : after.awayName} score`}: ${line(after)}`, body };
  }
  if (before.state === "scheduled") return { title: `Kicked off: ${after.homeName} v ${after.awayName}`, body: after.competition };
  return undefined;
}

/** True from kick-off until three hours after it: the only time the score is asked for. */
export function inWindow(kickOff: string, now: number): boolean {
  const since = now - new Date(kickOff).getTime();
  return since >= 0 && since < 3 * 60 * 60_000;
}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function stateOf(type: Json | undefined): Watched["state"] {
  if (/POSTPONED|CANCEL|ABANDON|SUSPENDED/.test(String(type?.["name"] ?? ""))) return "postponed";
  if (type?.["state"] === "in") return "live";
  if (type?.["state"] === "post") return "finished";
  return "scheduled";
}

const scoreOf = (c: Json | undefined) => {
  const raw = c?.["score"];
  const n = Number(typeof raw === "object" && raw !== null ? raw.value : raw);
  return Number.isFinite(n) ? n : 0;
};

/** The club's match that is on, else its next one with a date, from the feed's fixture list. */
export function nextMatch(json: Json, teamId: string, now: number): Watched | undefined {
  const found: Watched[] = [];
  for (const e of json?.["events"] ?? []) {
    const comp = e?.competitions?.[0];
    const home = comp?.competitors?.find((c: Json) => c["homeAway"] === "home");
    const away = comp?.competitors?.find((c: Json) => c["homeAway"] === "away");
    if (!comp || !home || !away || !e.date) continue;
    found.push({
      matchId: String(e.id),
      league: String(e.league?.slug ?? ""),
      kickOff: new Date(e.date).toISOString(),
      state: stateOf(comp.status?.type),
      homeName: home.team?.shortDisplayName ?? home.team?.displayName ?? "Home",
      awayName: away.team?.shortDisplayName ?? away.team?.displayName ?? "Away",
      atHome: String(home.team?.id ?? home.id) === teamId,
      competition: e.league?.name ?? "",
      homeScore: scoreOf(home),
      awayScore: scoreOf(away),
    });
  }
  const live = found.find((m) => m.state === "live");
  if (live) return live;
  return found
    .filter((m) => m.state === "scheduled" && new Date(m.kickOff).getTime() > now - 3 * 60 * 60_000)
    .sort((a, b) => a.kickOff.localeCompare(b.kickOff))[0];
}

/** The same match as its own live page reports it now. */
export function liveLook(json: Json, match: Watched): Watched {
  const comp = json?.["competitions"]?.[0] ?? json?.["header"]?.competitions?.[0];
  if (!comp) return match;
  const side = (homeAway: string) => comp.competitors?.find((c: Json) => c["homeAway"] === homeAway);
  const state = stateOf(comp.status?.type);
  return {
    ...match,
    state,
    homeScore: scoreOf(side("home")),
    awayScore: scoreOf(side("away")),
    ...(state === "live" && comp.status?.type?.shortDetail ? { clock: String(comp.status.type.shortDetail) } : {}),
  };
}

/** Whether a phone wants this match's alerts: not when its owner muted the match, say to watch it on a delayed stream. */
export function hears(phone: { muted: readonly string[] | null }, matchId: string): boolean {
  return !(phone.muted ?? []).includes(matchId);
}
