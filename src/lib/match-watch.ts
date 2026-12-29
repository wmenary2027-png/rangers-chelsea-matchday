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
  /** Red cards so far for each side, and the last player sent off. */
  redHome?: number;
  redAway?: number;
  sentOff?: string;
  /** True during the half-time break. */
  halfTime?: boolean;
  /** True once both teams have been named. */
  lineUps?: boolean;
}

export type PushKind = "lineups" | "kickoff" | "goal" | "red" | "half" | "full";

export interface Push {
  kind: PushKind;
  title: string;
  body: string;
}

const line = (m: Watched) => `${m.homeName} ${m.homeScore}–${m.awayScore} ${m.awayName}`;

/** Line-ups, kick-off, each goal, each red card, half time and full time, once each and in order; nothing when the match has not moved on. */
export function newsOf(before: Watched | undefined, after: Watched): Push[] {
  if (!before || before.matchId !== after.matchId) return [];
  const out: Push[] = [];
  if (after.lineUps && !before.lineUps && after.state === "scheduled") {
    out.push({ kind: "lineups", title: `Line-ups are in: ${after.homeName} v ${after.awayName}`, body: "Open to see the teams" });
  }
  if (after.state === "finished") {
    return before.state === "live" ? [...out, { kind: "full", title: `Full time: ${line(after)}`, body: after.competition }] : out;
  }
  if (after.state !== "live") return out;
  const wasLive = before.state === "live";
  const body = after.clock ? `${after.competition}, ${after.clock}` : after.competition;
  if (before.state === "scheduled") out.push({ kind: "kickoff", title: `Kicked off: ${after.homeName} v ${after.awayName}`, body: after.competition });
  for (const home of [true, false]) {
    const was = wasLive ? (home ? before.homeScore : before.awayScore) : 0;
    const now = home ? after.homeScore : after.awayScore;
    if (now > was) {
      const own = home === after.atHome;
      out.push({ kind: "goal", title: `${own ? "Goal" : `${home ? after.homeName : after.awayName} score`}: ${line(after)}`, body });
    }
  }
  for (const home of [true, false]) {
    const was = wasLive ? (home ? before.redHome : before.redAway) ?? 0 : 0;
    const now = (home ? after.redHome : after.redAway) ?? 0;
    if (now > was) {
      out.push({ kind: "red", title: `Red card: ${after.sentOff ? `${after.sentOff}, ` : ""}${home ? after.homeName : after.awayName}`, body: after.clock ? `${line(after)}, ${after.clock}` : line(after) });
    }
  }
  if (after.halfTime && wasLive && !before.halfTime) out.push({ kind: "half", title: `Half time: ${line(after)}`, body: after.competition });
  return out;
}

/** True in the hour and a quarter before kick-off, when the teams are named. */
export function beforeKickOff(kickOff: string, now: number): boolean {
  const until = new Date(kickOff).getTime() - now;
  return until > 0 && until <= 75 * 60_000;
}

/** Whether the feed's page for the match names both starting elevens yet. */
export function teamsNamed(json: Json): boolean {
  const rosters: Json[] = json?.["rosters"] ?? [];
  return rosters.length >= 2 && rosters.every((t) => (t["roster"] ?? []).some((p: Json) => p["starter"]));
}

// What a copy of the app from before there was a choice was told about.
const first: readonly PushKind[] = ["kickoff", "goal", "full"];

/** Whether a phone asked for this kind of alert. */
export function wants(phone: { kinds: readonly string[] | null }, kind: PushKind): boolean {
  return (phone.kinds ?? first).includes(kind);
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
  const reds: Json[] = (comp.details ?? []).filter((d: Json) => d?.["redCard"]);
  const homeId = String(side("home")?.team?.id ?? "");
  const last = reds[reds.length - 1]?.["athletesInvolved"]?.[0]?.displayName;
  return {
    ...match,
    state,
    redHome: reds.filter((d) => String(d["team"]?.id) === homeId).length,
    redAway: reds.filter((d) => String(d["team"]?.id) !== homeId).length,
    ...(last ? { sentOff: String(last) } : {}),
    halfTime: state === "live" && /HALFTIME/.test(String(comp.status?.type?.name ?? "")),
    homeScore: scoreOf(side("home")),
    awayScore: scoreOf(side("away")),
    ...(state === "live" && comp.status?.type?.shortDetail ? { clock: String(comp.status.type.shortDetail) } : {}),
  };
}

/** Whether a phone wants this match's alerts: not when its owner muted the match, say to watch it on a delayed stream. */
export function hears(phone: { muted: readonly string[] | null }, matchId: string): boolean {
  return !(phone.muted ?? []).includes(matchId);
}
