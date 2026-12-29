// Who is injured or suspended, and who came and went this season, read from Transfermarkt's club pages.
// No react-native imports: tested with bun.
import type { ClubKey } from "./football";

const SITE = "https://www.transfermarkt.co.uk";
const pages: Record<ClubKey, { slug: string; id: string }> = {
  rangers: { slug: "glasgow-rangers", id: "124" },
  chelsea: { slug: "fc-chelsea", id: "631" },
};

export interface Absence {
  name: string;
  position?: string;
  /** Out injured, out suspended, or a doubt for the next match. */
  kind: "injury" | "suspension" | "doubt";
  reason: string;
  /** ISO date, when the club has given one. */
  back?: string;
  missed?: number;
  /** Said in place of the return date, such as a doubt's chance of playing. */
  note?: string;
}

export interface Move {
  name: string;
  position?: string;
  age?: number;
  /** The club he came from or went to. */
  club: string;
  /** The fee as the page words it, such as €10.75M, free transfer or loan transfer; in pounds once `inPounds` has run. */
  terms: string;
  photo?: string;
}

export interface Moves {
  in: Move[];
  out: Move[];
}

export const absencesUrl = (club: ClubKey) => `${SITE}/${pages[club].slug}/sperrenundverletzungen/verein/${pages[club].id}`;

/** The season is named by the year it starts in; it turns over on 1 July. */
export function seasonYear(now: Date): number {
  return now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
}

export const movesUrl = (club: ClubKey, now: Date) =>
  `${SITE}/${pages[club].slug}/transfers/verein/${pages[club].id}/saison_id/${seasonYear(now)}`;

const flat = (html: string) => html.replace(/\s+/g, " ");
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/** 05/01/2027 as the page writes it, to 2027-01-05. */
function isoDate(dmy: string): string | undefined {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy.trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}

/** The player's name and position, from the small table every row opens with. */
function who(row: string): { name: string; position?: string; photo?: string } | undefined {
  const name = /class="hauptlink">\s*<a title="([^"]+)"/.exec(row)?.[1];
  if (!name) return undefined;
  const position = /<\/tr>\s*<tr>\s*<td>([^<]*)<\/td>\s*<\/tr>\s*<\/table>/.exec(row)?.[1]?.trim();
  const photo = /data-src="(https:\/\/img\.a\.transfermarkt\.technology\/portrait\/[^"]+)"/.exec(row)?.[1];
  return { name: text(name), position: position || undefined, photo: photo && !/default/.test(photo) ? photo : undefined };
}

/** The players the club is without: the injured first as the page lists them, then the suspended. */
export function parseAbsences(html: string): Absence[] {
  const page = flat(html);
  const start = page.indexOf('class="items"');
  if (start === -1) return [];
  // The first table is the absentees; the one after it lists who is a booking away from a ban.
  const end = page.indexOf('<div class="keys"', start);
  const table = page.slice(start, end === -1 ? undefined : end);
  const out: Absence[] = [];
  let kind: Absence["kind"] = "injury";
  for (const part of table.split(/<tr(?= class="(?:odd|even)")|<tr>(?=<td class="extrarow)/).slice(1)) {
    const title = /^<td class="extrarow[^>]*>([^<]*)</.exec(part)?.[1];
    if (title !== undefined) {
      kind = /suspen|ban/i.test(title) ? "suspension" : "injury";
      continue;
    }
    const player = who(part);
    if (!player) continue;
    const cells = [...part.matchAll(/<td class="(?:zentriert|links hauptlink img-vat)[^"]*">(.*?)<\/td>/g)].map((m) => text(m[1] ?? ""));
    // Age, reason, since, expected return, matches missed.
    const [, reason, , back, missed] = cells;
    out.push({
      name: player.name,
      position: player.position,
      kind,
      reason: reason ? reason[0]!.toUpperCase() + reason.slice(1) : kind === "injury" ? "Injured" : "Suspended",
      back: back ? isoDate(back) : undefined,
      missed: missed && Number(missed) > 0 ? Number(missed) : undefined,
    });
  }
  return out;
}

function parseMoveRows(section: string): Move[] {
  const out: Move[] = [];
  for (const part of section.split(/<tr class="(?:odd|even)">/).slice(1)) {
    const player = who(part);
    if (!player) continue;
    const afterPlayer = part.slice(part.indexOf("</table>") + 8);
    const age = Number(/<td class="zentriert">(\d{1,2})<\/td>/.exec(afterPlayer)?.[1]);
    const club = /class="hauptlink">\s*<a title="([^"]+)"/.exec(afterPlayer)?.[1] ?? /<a title="([^"]+)" href="[^"]*\/startseite\/verein/.exec(afterPlayer)?.[1];
    const terms = text(afterPlayer.slice(afterPlayer.lastIndexOf('<td class="rechts')).split("</td>")[0] ?? "");
    out.push({
      ...player,
      age: Number.isFinite(age) && age > 0 ? age : undefined,
      club: club ? text(club) : "Without a club",
      terms: terms && terms !== "-" && terms !== "?" ? terms : "Fee not known",
    });
  }
  return out;
}

/** This season's signings and departures. Players coming back from, or going back after, a loan are left out. */
export function parseMoves(html: string): Moves {
  const page = flat(html);
  const arrivals = page.search(/<h2[^>]*>\s*Arrivals\s*<\/h2>/);
  const departures = page.search(/<h2[^>]*>\s*Departures\s*<\/h2>/);
  if (arrivals === -1 || departures === -1) return { in: [], out: [] };
  const rest = page.slice(departures);
  const next = rest.slice(10).search(/<h2/);
  const real = (m: Move) => !/end of loan/i.test(m.terms);
  return {
    in: parseMoveRows(page.slice(arrivals, departures)).filter(real),
    out: parseMoveRows(next === -1 ? rest : rest.slice(0, next + 10)).filter(real),
  };
}

const plain = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Whether two sources mean the same player: the same name, or the same surname with a matching first initial. */
export function samePlayer(a: string, b: string): boolean {
  const x = plain(a).split(" ");
  const y = plain(b).split(" ");
  if (x.join(" ") === y.join(" ")) return true;
  if (x[x.length - 1] !== y[y.length - 1]) return false;
  return x.length === 1 || y.length === 1 || x[0]![0] === y[0]![0];
}

/** Back on 5 Jan, in the words a fan would use. */
export function backWords(absence: Absence): string {
  if (absence.note) return absence.note;
  if (!absence.back) return "No return date";
  const d = new Date(`${absence.back}T12:00:00Z`);
  return `Back about ${d.getUTCDate()} ${d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}`;
}

/** One player as the Premier League's own fantasy game lists him, which the clubs' medical news feeds daily. */
export interface FitnessNote {
  first: string;
  second: string;
  /** The short name on his shirt in the game. */
  web: string;
  /** i injured, d doubtful, s suspended; anything else is not an absence. */
  status: string;
  news: string;
  chance: number | null;
}

export const FITNESS_URL = "https://fantasy.premierleague.com/api/bootstrap-static/";

/** One club's players out of the game's full list. */
export function fitnessNotes(json: { teams?: { id: number; name: string }[]; elements?: Record<string, unknown>[] }, clubName: string): FitnessNote[] {
  const team = json.teams?.find((t) => t.name === clubName)?.id;
  if (team === undefined) return [];
  return (json.elements ?? [])
    .filter((e) => e["team"] === team)
    .map((e) => ({
      first: String(e["first_name"] ?? ""),
      second: String(e["second_name"] ?? ""),
      web: String(e["web_name"] ?? ""),
      status: String(e["status"] ?? ""),
      news: String(e["news"] ?? ""),
      chance: typeof e["chance_of_playing_next_round"] === "number" ? (e["chance_of_playing_next_round"] as number) : null,
    }));
}

const monthIndex = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** The injured, the suspended and the doubts among those notes. Players who have left the club are not absences. */
export function parseFitness(notes: FitnessNote[], now: Date): Absence[] {
  const kinds: Record<string, Absence["kind"]> = { i: "injury", s: "suspension", d: "doubt" };
  const out: Absence[] = [];
  for (const n of notes) {
    const kind = kinds[n.status];
    if (!kind) continue;
    const [reason = "", rest = ""] = n.news.split(" - ");
    const due = /expected back (\d{1,2}) (\w{3})/i.exec(rest);
    let back: string | undefined;
    if (due) {
      const month = monthIndex.indexOf(due[2]!.toLowerCase());
      if (month !== -1) {
        // The note gives no year: the next time that date comes round.
        const year = now.getUTCFullYear() + (month < now.getUTCMonth() - 1 ? 1 : 0);
        back = `${year}-${String(month + 1).padStart(2, "0")}-${due[1]!.padStart(2, "0")}`;
      }
    }
    out.push({
      // The shirt name alone is a surname; with a space in it, it is the name he goes by.
      name: n.web.includes(" ") ? n.web : `${n.first} ${n.second}`.trim(),
      kind,
      reason: reason.trim() || (kind === "suspension" ? "Suspended" : kind === "doubt" ? "Doubtful" : "Injured"),
      back,
      note: kind === "doubt" && n.chance !== null ? `${n.chance}% chance of playing` : undefined,
    });
  }
  return out;
}

/** One list from two sources: the first source's entry is kept for a player both name, and the second adds whoever it alone lists. */
export function mergeAbsences(first: Absence[], second: Absence[]): Absence[] {
  const added = second.filter((b) => !first.some((a) => samePlayer(a.name, b.name)));
  const order: Record<Absence["kind"], number> = { injury: 0, suspension: 1, doubt: 2 };
  return [...first, ...added].sort((a, b) => order[a.kind] - order[b.kind]);
}

/** Where today's euro to pound rate is read, the European Central Bank's daily figure. */
export const RATE_URL = "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=GBP";
/** Used only when today's rate cannot be read. */
export const USUAL_RATE = 0.85;

/** A fee worded in euros, such as €10.75M or Loan fee: €200K, said in pounds at the given rate. Other wording is kept. */
export function inPounds(terms: string, rate: number): string {
  return terms.replace(/€\s?(\d+(?:\.\d+)?)\s?(bn|m|k|Th\.)?/gi, (_all, figure: string, unit?: string) => {
    const size = !unit ? 1 : /bn/i.test(unit) ? 1e9 : /^m$/i.test(unit) ? 1e6 : 1e3;
    const pounds = Number(figure) * size * rate;
    const short = (n: number, places: number) => n.toFixed(places).replace(/\.0+$/, "");
    if (pounds >= 1e9) return `£${short(pounds / 1e9, 2)}bn`;
    if (pounds >= 1e6) return `£${short(pounds / 1e6, 1)}M`;
    if (pounds >= 1e3) return `£${Math.round(pounds / 1e3)}K`;
    return `£${Math.round(pounds)}`;
  });
}

/** Every fee in a club's moves said in pounds. */
export function movesInPounds(moves: Moves, rate: number): Moves {
  const each = (list: Move[]) => list.map((m) => ({ ...m, terms: inPounds(m.terms, rate) }));
  return { in: each(moves.in), out: each(moves.out) };
}

/**
 * A player's fitness as his own page says it, from the same list the squad shows: never "Available" for a man on it,
 * nor before the list has been read.
 */
export function fitnessWords(name: string, flagged: boolean, absences: Absence[] | undefined): string {
  const out = absences?.find((a) => samePlayer(name, a.name));
  if (out) {
    const state = out.kind === "suspension" ? "Suspended" : out.kind === "doubt" ? "Doubtful" : "Injured";
    return `${state}. ${out.reason}. ${backWords(out)}`;
  }
  if (flagged) return "Injured";
  return absences ? "Available" : "Checking";
}
