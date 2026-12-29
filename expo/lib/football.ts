// Match data for the two clubs, read from ESPN's public football feed. No react-native imports: tested with bun.

export type ClubKey = "rangers" | "chelsea";

export interface Club {
  key: ClubKey;
  name: string;
  teamId: string;
  league: string;
  leagueName: string;
  crest: string;
}

export const clubs: Record<ClubKey, Club> = {
  rangers: {
    key: "rangers",
    name: "Rangers",
    teamId: "257",
    league: "sco.1",
    leagueName: "Scottish Premiership",
    crest: "https://a.espncdn.com/i/teamlogos/soccer/500/257.png",
  },
  chelsea: {
    key: "chelsea",
    name: "Chelsea",
    teamId: "363",
    league: "eng.1",
    leagueName: "Premier League",
    crest: "https://a.espncdn.com/i/teamlogos/soccer/500/363.png",
  },
};

export const clubKeys: ClubKey[] = ["rangers", "chelsea"];

export type MatchState = "scheduled" | "live" | "finished" | "postponed";
export type Outcome = "W" | "D" | "L";

export interface Side {
  id: string;
  name: string;
  crest?: string;
  score?: number;
}

export interface Match {
  id: string;
  /** ISO kick-off time. */
  date: string;
  competition: string;
  /** The feed's name for the competition, needed to ask for the match's details. */
  league?: string;
  venue?: string;
  state: MatchState;
  /** Shown while live, such as 63'. */
  clock?: string;
  home: Side;
  away: Side;
  /** True when the followed club is the home side. */
  atHome: boolean;
  /** True during the half-time break. */
  half?: boolean;
  /** Red cards so far for each side, with the last player sent off; known only while the match is followed live. */
  reds?: { home: number; away: number; last?: string };
}

/** An earlier match between the same two clubs. */
export interface Meeting {
  id: string;
  date: string;
  home: Side;
  away: Side;
}

export interface TableRow {
  rank: number;
  teamId: string;
  name: string;
  crest?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalDifference: string;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  /** The last five league results, oldest first. */
  form?: Outcome[];
}

export interface Player {
  id: string;
  name: string;
  number?: string;
  /** Goalkeeper, Defender, Midfielder or Forward. */
  position: string;
  age?: number;
  /** ISO date of birth. */
  born?: string;
  heightCm?: number;
  nationality?: string;
  flag?: string;
  photo?: string;
  injured: boolean;
  /** This season's figures by the feed's own names, such as appearances and totalGoals. */
  stats: Record<string, number>;
}

export interface Moment {
  id: string;
  minute: string;
  /** Goal, Own Goal, Penalty, Yellow Card, Red Card, Substitution. */
  kind: string;
  /** Who scored or was booked; for a substitution, who came on. */
  player: string;
  /** For a substitution, who went off. */
  off?: string;
  /** True when it belongs to the home side. */
  home: boolean;
}

export interface Clip {
  id: string;
  title: string;
  thumbnail?: string;
  url: string;
  seconds?: number;
}

export interface LinePlayer {
  id: string;
  name: string;
  number?: string;
  /** The feed's short name for where he lined up, such as G, LB or CM. */
  position?: string;
  /** A substitute who came on, or a starter who went off. */
  changed: boolean;
}

export interface LineUp {
  formation?: string;
  starters: LinePlayer[];
  bench: LinePlayer[];
}

export interface MatchDetail {
  moments: Moment[];
  /** Both teams as named for the match; missing until the teams are announced. */
  lineUps?: { home: LineUp; away: LineUp };
  clips: Clip[];
  /** Label, home figure, away figure. */
  facts: { label: string; home: string; away: string }[];
  /** True when the feed kept no possession or shot counts for the match, so only the cards can be shown. */
  factsMissing: boolean;
  attendance?: number;
  /** The clubs' last few meetings, newest first. */
  meetings: Meeting[];
}

export interface ClubData {
  squad?: Player[];
  fixtures: Match[];
  results: Match[];
  live?: Match;
  table: TableRow[];
  updatedAt: number;
}

/** The followed club's side of a match, and the side they face. */
export function sides(match: Match): { own: Side; opponent: Side } {
  return match.atHome ? { own: match.home, opponent: match.away } : { own: match.away, opponent: match.home };
}

/** Win, draw or loss for the followed club; nothing until both scores are known. */
export function outcome(match: Match): Outcome | undefined {
  const { own, opponent } = sides(match);
  if (match.state !== "finished" || own.score === undefined || opponent.score === undefined) return undefined;
  if (own.score > opponent.score) return "W";
  if (own.score < opponent.score) return "L";
  return "D";
}

/** The club's last results as outcomes, oldest first, for a form guide. */
export function form(results: Match[], count = 5): Outcome[] {
  const out: Outcome[] = [];
  for (const m of results) {
    const o = outcome(m);
    if (o) out.push(o);
    if (out.length === count) break;
  }
  return out.reverse();
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

// The feed's JSON, only as far as this app reads it.
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function parseSide(c: Json): Side {
  const raw = c?.score;
  const value = typeof raw === "object" && raw !== null ? raw.value : raw;
  const score = value === undefined || value === null || value === "" ? undefined : Number(value);
  return {
    id: String(c?.team?.id ?? c?.id ?? ""),
    name: c?.team?.shortDisplayName ?? c?.team?.displayName ?? "TBC",
    crest: c?.team?.logos?.[0]?.href ?? c?.team?.logo,
    score: Number.isFinite(score) ? score : undefined,
  };
}

function parseState(type: Json | undefined): MatchState {
  const name = String(type?.name ?? "");
  if (/POSTPONED|CANCEL|ABANDON|SUSPENDED/.test(name)) return "postponed";
  if (type?.state === "in") return "live";
  if (type?.state === "post") return "finished";
  return "scheduled";
}

export function parseSchedule(json: Json, teamId: string): Match[] {
  const matches: Match[] = [];
  for (const e of json?.events ?? []) {
    const comp = e?.competitions?.[0];
    const home = comp?.competitors?.find((c: Json) => c.homeAway === "home");
    const away = comp?.competitors?.find((c: Json) => c.homeAway === "away");
    if (!comp || !home || !away) continue;
    const state = parseState(comp.status?.type);
    matches.push({
      id: String(e.id),
      date: e.date,
      competition: e.league?.name ?? e.season?.displayName ?? "",
      league: e.league?.slug,
      venue: comp.venue?.fullName,
      state,
      clock: state === "live" ? comp.status?.type?.shortDetail ?? comp.status?.displayClock : undefined,
      home: parseSide(home),
      away: parseSide(away),
      atHome: String(home.team?.id ?? home.id) === teamId,
    });
  }
  return matches;
}

function stat(entry: Json, name: string): Json | undefined {
  return entry?.stats?.find((s: Json) => s.name === name);
}

export function parseTable(json: Json, teamId: string): TableRow[] {
  const groups: Json[] = json?.children ?? [];
  // After the Scottish split the feed has one group per half: show the one the club is in.
  const group =
    [...groups].reverse().find((g) => g?.standings?.entries?.some((e: Json) => String(e.team?.id) === teamId)) ?? groups[0];
  const rows: TableRow[] = (group?.standings?.entries ?? []).map((e: Json, i: number) => ({
    rank: Number(stat(e, "rank")?.value) || i + 1,
    teamId: String(e.team?.id),
    name: e.team?.shortDisplayName ?? e.team?.displayName ?? "",
    crest: e.team?.logos?.[0]?.href,
    played: Number(stat(e, "gamesPlayed")?.value ?? 0),
    won: Number(stat(e, "wins")?.value ?? 0),
    drawn: Number(stat(e, "ties")?.value ?? 0),
    lost: Number(stat(e, "losses")?.value ?? 0),
    goalDifference: String(stat(e, "pointDifferential")?.displayValue ?? "0"),
    goalsFor: Number(stat(e, "pointsFor")?.value ?? 0),
    goalsAgainst: Number(stat(e, "pointsAgainst")?.value ?? 0),
    points: Number(stat(e, "points")?.value ?? 0),
  }));
  return rows.sort((a, b) => a.rank - b.rank);
}

export const positionOrder = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

export function parseSquad(json: Json): Player[] {
  const players: Player[] = (json?.athletes ?? []).map((a: Json) => {
    const stats: Record<string, number> = {};
    for (const category of a?.statistics?.splits?.categories ?? []) {
      for (const s of category?.stats ?? []) if (typeof s?.value === "number") stats[s.name] = s.value;
    }
    return {
      id: String(a.id),
      name: a.displayName ?? a.fullName ?? "",
      number: a.jersey || undefined,
      position: a.position?.displayName ?? "Player",
      age: typeof a.age === "number" ? a.age : undefined,
      born: a.dateOfBirth,
      heightCm: typeof a.height === "number" && a.height > 0 ? Math.round(a.height * 2.54) : undefined,
      nationality: a.citizenship || undefined,
      flag: a.flag?.href,
      photo: typeof a.headshot === "object" ? a.headshot?.href : a.headshot,
      injured: (a.injuries?.length ?? 0) > 0,
      stats,
    };
  });
  const rank = (p: Player) => {
    const i = positionOrder.indexOf(p.position);
    return i === -1 ? positionOrder.length : i;
  };
  return players.sort((a, b) => rank(a) - rank(b) || Number(a.number ?? 999) - Number(b.number ?? 999));
}

const factLabels: Record<string, string> = {
  possessionPct: "Possession %",
  totalShots: "Shots",
  shotsOnTarget: "On target",
  wonCorners: "Corners",
  foulsCommitted: "Fouls",
  offsides: "Offsides",
  saves: "Saves",
};

function parseLineUp(team: Json | undefined): LineUp | undefined {
  const players: Json[] = team?.roster ?? [];
  const line = (p: Json): LinePlayer => {
    const position = p.position?.abbreviation;
    return {
      id: String(p.athlete?.id ?? p.jersey ?? ""),
      name: p.athlete?.displayName ?? p.athlete?.fullName ?? "",
      number: p.jersey || undefined,
      position: position && position !== "SUB" ? position : undefined,
      changed: !!(p.starter ? p.subbedOut : p.subbedIn),
    };
  };
  const starters = players.filter((p) => p.starter).map(line);
  if (starters.length === 0) return undefined;
  // The feed numbers the places from the goalkeeper forward.
  const place = (id: string) => Number(players.find((p) => String(p.athlete?.id) === id)?.formationPlace) || 99;
  starters.sort((a, b) => place(a.id) - place(b.id));
  return { formation: team?.formation || undefined, starters, bench: players.filter((p) => !p.starter).map(line) };
}

/** Each club's last five league results, oldest first, worked out from the league's finished matches. */
export function parseForms(months: Json[]): Record<string, Outcome[]> {
  const played: { at: string; id: string; outcome: Outcome }[] = [];
  const seen = new Set<string>();
  for (const json of months) {
    for (const e of json?.events ?? []) {
      const comp = e?.competitions?.[0];
      if (seen.has(String(e?.id)) || parseState(comp?.status?.type) !== "finished") continue;
      seen.add(String(e.id));
      const [a, b] = (comp.competitors ?? []).map(parseSide) as Side[];
      if (a?.score === undefined || b?.score === undefined) continue;
      const result = (own: number, other: number): Outcome => (own > other ? "W" : own < other ? "L" : "D");
      played.push({ at: e.date, id: a.id, outcome: result(a.score, b.score) }, { at: e.date, id: b.id, outcome: result(b.score, a.score) });
    }
  }
  played.sort((x, y) => new Date(x.at).getTime() - new Date(y.at).getTime());
  const out: Record<string, Outcome[]> = {};
  for (const p of played) out[p.id] = [...(out[p.id] ?? []), p.outcome].slice(-5);
  return out;
}

export function withForms(table: TableRow[], forms: Record<string, Outcome[]>): TableRow[] {
  return table.map((row) => (forms[row.teamId] ? { ...row, form: forms[row.teamId] } : row));
}

/** The players with a league goal or an assist this season, most goals first. */
export function scorers(squad: Player[]): { player: Player; goals: number; assists: number }[] {
  return squad
    .map((player) => ({ player, goals: player.stats.totalGoals ?? 0, assists: player.stats.goalAssists ?? 0 }))
    .filter((x) => x.goals > 0 || x.assists > 0)
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.player.name.localeCompare(b.player.name));
}

/** A match's goals, cards and substitutions in order, its line-ups, its figures, and any clips the feed carries. */
export function parseMatchDetail(json: Json, homeId: string): MatchDetail {
  const moments: Moment[] = [];
  for (const e of json?.keyEvents ?? []) {
    const kind = String(e?.type?.text ?? "");
    if (!/goal|card|penalty|substitution/i.test(kind)) continue;
    const on = e.participants?.[0]?.athlete?.displayName;
    // A substitution with no names says nothing.
    if (/substitution/i.test(kind) && !on) continue;
    moments.push({
      id: String(e.id),
      minute: e.clock?.displayValue ?? "",
      kind,
      player: on ?? String(e.shortText ?? "").replace(kind, "").trim(),
      off: /substitution/i.test(kind) ? e.participants?.[1]?.athlete?.displayName : undefined,
      home: String(e.team?.id) === homeId,
    });
  }
  const teams: Json[] = json?.boxscore?.teams ?? [];
  const home = teams.find((t) => String(t.team?.id) === homeId);
  const away = teams.find((t) => String(t.team?.id) !== homeId);
  const value = (t: Json | undefined, name: string) =>
    t?.statistics?.find((s: Json) => s.name === name)?.displayValue as string | undefined;
  const counted = Object.entries(factLabels).flatMap(([name, label]) => {
    const h = value(home, name);
    const a = value(away, name);
    return h !== undefined && a !== undefined ? [{ label, home: h, away: a }] : [];
  });
  // For some cup ties and qualifiers the feed fills every count with 0. Noughts across the board are not figures.
  const recorded = counted.some((f) => Number(f.home) > 0 || Number(f.away) > 0);
  // Cards are always known: from the feed's own count, else from the bookings listed above.
  const cards = [
    { label: "Yellow cards", name: "yellowCards", kind: /yellow/i },
    { label: "Red cards", name: "redCards", kind: /red/i },
  ].map(({ label, name, kind }) => {
    const shown = (side: Json | undefined, isHome: boolean) =>
      value(side, name) ?? String(moments.filter((m) => m.home === isHome && kind.test(m.kind)).length);
    return { label, home: shown(home, true), away: shown(away, false) };
  });
  const played = recorded || moments.length > 0 || teams.length > 0;
  const facts = played ? [...(recorded ? counted : []), ...cards] : [];
  const clips: Clip[] = (json?.videos ?? []).flatMap((v: Json) => {
    const url = v?.links?.web?.href ?? v?.links?.mobile?.href ?? v?.links?.source?.href;
    return url ? [{ id: String(v.id), title: v.headline ?? "Match clip", thumbnail: v.thumbnail, url, seconds: v.duration }] : [];
  });
  const rosters: Json[] = json?.rosters ?? [];
  const homeLine = parseLineUp(rosters.find((t) => String(t.team?.id) === homeId));
  const awayLine = parseLineUp(rosters.find((t) => String(t.team?.id) !== homeId));
  return {
    moments,
    lineUps: homeLine && awayLine ? { home: homeLine, away: awayLine } : undefined,
    clips,
    facts,
    factsMissing: played && !recorded,
    attendance: json?.gameInfo?.attendance || undefined,
    meetings: parseMeetings(json),
  };
}

/** The two clubs' last few finished meetings, newest first, as the feed lists them beside a match. */
export function parseMeetings(json: Json): Meeting[] {
  const series = (json?.seasonseries ?? []).find((s: Json) => s?.type === "head-to-head") ?? json?.seasonseries?.[0];
  const out: Meeting[] = [];
  for (const e of series?.events ?? []) {
    const home = e?.competitors?.find((c: Json) => c.homeAway === "home");
    const away = e?.competitors?.find((c: Json) => c.homeAway === "away");
    if (!home || !away || (e.statusType?.state ?? e.status) !== "post") continue;
    const side = (c: Json): Side => ({ ...parseSide(c), name: c.team?.displayName ?? c.team?.shortDisplayName ?? "" });
    out.push({ id: String(e.id), date: e.date, home: side(home), away: side(away) });
  }
  return out.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/** Wins, draws and defeats for one club over a list of meetings. */
export function record(meetings: Meeting[], teamId: string): { won: number; drawn: number; lost: number } {
  const tally = { won: 0, drawn: 0, lost: 0 };
  for (const m of meetings) {
    const own = m.home.id === teamId ? m.home.score : m.away.score;
    const other = m.home.id === teamId ? m.away.score : m.home.score;
    if (own === undefined || other === undefined) continue;
    if (own > other) tally.won += 1;
    else if (own < other) tally.lost += 1;
    else tally.drawn += 1;
  }
  return tally;
}

/** The league's matches as its scoreboard lists them: no followed club, so nobody is "at home". */
export function parseBoard(json: Json): Match[] {
  const name = json?.leagues?.[0]?.name ?? "";
  return parseSchedule(json, "").map((m) => ({ ...m, competition: m.competition || name }));
}

/**
 * The table as it stands while league matches are on: each live score counted as if it were the result.
 * `before` is the table as it was when nothing was being played. A team whose games-played count has already
 * gone up since then is being counted by the feed itself, and is left alone.
 */
export function liveTable(table: TableRow[], before: TableRow[] | undefined, board: Match[]): { rows: TableRow[]; live: boolean } {
  const rows = new Map(table.map((r) => [r.teamId, { ...r }]));
  const was = new Map((before ?? []).map((r) => [r.teamId, r.played]));
  let live = false;
  for (const m of board) {
    if (m.state !== "live") continue;
    const sides = [
      { row: rows.get(m.home.id), own: m.home.score ?? 0, other: m.away.score ?? 0 },
      { row: rows.get(m.away.id), own: m.away.score ?? 0, other: m.home.score ?? 0 },
    ];
    for (const { row, own, other } of sides) {
      if (!row) continue;
      live = true;
      const base = was.get(row.teamId);
      if (base !== undefined && row.played > base) continue;
      row.played += 1;
      row.goalsFor += own;
      row.goalsAgainst += other;
      if (own > other) {
        row.won += 1;
        row.points += 3;
      } else if (own === other) {
        row.drawn += 1;
        row.points += 1;
      } else row.lost += 1;
      const gd = row.goalsFor - row.goalsAgainst;
      row.goalDifference = gd > 0 ? `+${gd}` : String(gd);
    }
  }
  if (!live) return { rows: table, live };
  const sorted = [...rows.values()].sort(
    (a, b) => b.points - a.points || Number(b.goalDifference) - Number(a.goalDifference) || b.goalsFor - a.goalsFor || a.rank - b.rank,
  );
  return { rows: sorted.map((r, i) => ({ ...r, rank: i + 1 })), live };
}

/** Sorts every match the feed returned into what is coming, what is on now and what is done. */
export function arrange(matches: Match[], table: TableRow[], now: number, squad: Player[] = []): ClubData {
  const byId = new Map<string, Match>();
  for (const m of matches) byId.set(m.id, m);
  const all = [...byId.values()];
  const time = (m: Match) => new Date(m.date).getTime();
  return {
    live: all.find((m) => m.state === "live"),
    fixtures: all
      .filter((m) => m.state === "scheduled" || (m.state === "postponed" && time(m) > now))
      .sort((a, b) => time(a) - time(b)),
    results: all.filter((m) => m.state === "finished").sort((a, b) => time(b) - time(a)),
    table,
    squad,
    updatedAt: now,
  };
}

/** The match as its own live page reports it: the state, the clock and both scores, quicker than the fixture list. */
export function parseLiveMatch(json: Json, match: Match): Match {
  const comp = json?.competitions?.[0] ?? json?.header?.competitions?.[0];
  if (!comp) return match;
  const state = parseState(comp.status?.type);
  const score = (homeAway: string, before: Side): Side => {
    const c = comp.competitors?.find((x: Json) => x.homeAway === homeAway);
    const n = c?.score === undefined || c?.score === null || c?.score === "" ? NaN : Number(c.score);
    return { ...before, score: Number.isFinite(n) ? n : before.score };
  };
  const sentOff: Json[] = (comp.details ?? []).filter((d: Json) => d?.redCard);
  const homeId = String(comp.competitors?.find((x: Json) => x.homeAway === "home")?.team?.id ?? match.home.id);
  const reds = {
    home: sentOff.filter((d) => String(d.team?.id) === homeId).length,
    away: sentOff.filter((d) => String(d.team?.id) !== homeId).length,
    last: sentOff[sentOff.length - 1]?.athletesInvolved?.[0]?.displayName as string | undefined,
  };
  return {
    ...match,
    state,
    clock: state === "live" ? comp.status?.type?.shortDetail ?? comp.status?.displayClock : undefined,
    home: score("home", match.home),
    away: score("away", match.away),
    half: state === "live" && /HALFTIME/.test(String(comp.status?.type?.name ?? "")),
    reds,
  };
}

/** Puts a freshly polled match where it belongs: on now, at the top of the results, or back among the fixtures. */
export function withLive(data: ClubData, match: Match): ClubData {
  const others = (list: Match[]) => list.filter((m) => m.id !== match.id);
  if (match.state === "live") {
    return { ...data, live: match, fixtures: others(data.fixtures), results: others(data.results) };
  }
  const live = data.live?.id === match.id ? undefined : data.live;
  if (match.state === "finished") {
    return { ...data, live, fixtures: others(data.fixtures), results: [match, ...others(data.results)] };
  }
  return { ...data, live };
}

/** The match that is on, or the next one once its kick-off time has come (for up to three hours after). */
export function matchInPlay(data: ClubData, now: number): Match | undefined {
  if (data.live) return data.live;
  const next = data.fixtures.find((m) => m.state === "scheduled");
  if (!next) return undefined;
  const sinceKickOff = now - new Date(next.date).getTime();
  return sinceKickOff > 0 && sinceKickOff < 3 * 60 * 60_000 ? next : undefined;
}

const API = "https://site.api.espn.com/apis";

async function getJson(url: string): Promise<Json> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

const FORMS_MS = 20 * 60_000;
const forms: Record<string, { at: number; value: Record<string, Outcome[]> }> = {};

/** The league's matches of this month and last, which hold every team's last five. Asked for at most every 20 minutes. */
async function fetchForms(club: Club): Promise<Record<string, Outcome[]>> {
  const known = forms[club.league];
  if (known && Date.now() - known.at < FORMS_MS) return known.value;
  const month = (d: Date) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  const now = new Date();
  const before = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const board = `${API}/site/v2/sports/soccer/${club.league}/scoreboard?limit=200&dates=`;
  const value = parseForms(await Promise.all([getJson(board + month(before)), getJson(board + month(now))]));
  forms[club.league] = { at: Date.now(), value };
  return value;
}

export async function fetchClubData(club: Club): Promise<ClubData> {
  const schedule = `${API}/site/v2/sports/soccer/all/teams/${club.teamId}/schedule`;
  const [played, coming, standings, roster, round] = await Promise.all([
    getJson(schedule),
    getJson(`${schedule}?fixture=true`),
    getJson(`${API}/v2/sports/soccer/${club.league}/standings`),
    // The squad is an extra: a miss here must not cost the scores.
    getJson(`${API}/site/v2/sports/soccer/${club.league}/teams/${club.teamId}/roster`).catch(() => ({})),
    // So is each team's recent form.
    fetchForms(club).catch(() => ({})),
  ]);
  return arrange(
    [...parseSchedule(played, club.teamId), ...parseSchedule(coming, club.teamId)],
    withForms(parseTable(standings, club.teamId), round),
    Date.now(),
    parseSquad(roster),
  );
}

/** The league's matches on its current match day, as its scoreboard lists them. */
export async function fetchBoard(league: string): Promise<Match[]> {
  return parseBoard(await getJson(`${API}/site/v2/sports/soccer/${league}/scoreboard`));
}

export interface Team {
  id: string;
  name: string;
  crest?: string;
  league: string;
  leagueName: string;
  data: ClubData;
}

/** The league a club plays in, from its own matches: the competition that is not a cup and that it plays most. */
export function homeLeague(json: Json): { slug: string; name: string } | undefined {
  const counts = new Map<string, { slug: string; name: string; n: number }>();
  for (const e of json?.events ?? []) {
    const l = e?.league;
    if (!l?.slug || l.isTournament) continue;
    const seen = counts.get(l.slug) ?? { slug: l.slug, name: l.abbreviation ?? l.name ?? "", n: 0 };
    seen.n += 1;
    counts.set(l.slug, seen);
  }
  const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  return best ? { slug: best.slug, name: best.name } : undefined;
}

/** Any club's fixtures, results, squad and league table, for looking at an opponent. */
export async function fetchTeam(teamId: string): Promise<Team> {
  const schedule = `${API}/site/v2/sports/soccer/all/teams/${teamId}/schedule`;
  const [played, coming] = await Promise.all([getJson(schedule), getJson(`${schedule}?fixture=true`).catch((): Json => ({}))]);
  const info = played?.team ?? coming?.team ?? {};
  const league = homeLeague({ events: [...(played?.events ?? []), ...(coming?.events ?? [])] });
  const [standings, roster] = await Promise.all([
    league ? getJson(`${API}/v2/sports/soccer/${league.slug}/standings`).catch(() => ({})) : {},
    league ? getJson(`${API}/site/v2/sports/soccer/${league.slug}/teams/${teamId}/roster`).catch(() => ({})) : {},
  ]);
  return {
    id: teamId,
    name: info.displayName ?? info.name ?? "Team",
    crest: info.logo ?? info.logos?.[0]?.href,
    league: league?.slug ?? "",
    leagueName: league?.name ?? "",
    data: arrange([...parseSchedule(played, teamId), ...parseSchedule(coming, teamId)], parseTable(standings, teamId), Date.now(), parseSquad(roster)),
  };
}

export async function fetchLiveMatch(match: Match, club: Club): Promise<Match> {
  // The single-match scoreboard is small and the feed renews it every couple of seconds.
  const json = await getJson(`${API}/site/v2/sports/soccer/${match.league ?? club.league}/scoreboard/${match.id}`);
  return parseLiveMatch(json, match);
}

export async function fetchMatchDetail(match: Match, club: Club): Promise<MatchDetail> {
  const json = await getJson(`${API}/site/v2/sports/soccer/${match.league ?? club.league}/summary?event=${match.id}`);
  return parseMatchDetail(json, match.home.id);
}
