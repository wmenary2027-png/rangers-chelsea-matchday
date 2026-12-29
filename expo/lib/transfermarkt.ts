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
  /** Injury or suspension. */
  kind: "injury" | "suspension";
  reason: string;
  /** ISO date, when the club has given one. */
  back?: string;
  missed?: number;
}

export interface Move {
  name: string;
  position?: string;
  age?: number;
  /** The club he came from or went to. */
  club: string;
  /** The fee as the page words it, such as €10.75M, free transfer or loan transfer. */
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
  if (!absence.back) return "No return date";
  const d = new Date(`${absence.back}T12:00:00Z`);
  return `Back about ${d.getUTCDate()} ${d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}`;
}
