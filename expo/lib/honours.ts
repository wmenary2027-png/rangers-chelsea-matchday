// Trophy counts read from each club's Wikipedia page, so a new trophy appears without an app update.
// No react-native imports: tested with bun.

import type { ClubKey } from "./football";
import { type ClubHistory, histories } from "./history";

export type Honour = ClubHistory["honours"][number];

/** The club's page, and the words that pick each honour's row out of its honours table. */
export const sources: Record<ClubKey, { page: string; rows: Record<string, RegExp> }> = {
  rangers: {
    page: "Rangers_F.C.",
    rows: {
      "Scottish league titles": /List of Scottish football champions/,
      "Scottish Cups": /\[\[Scottish Cup\]\]/,
      "Scottish League Cups": /\[\[Scottish League Cup\]\]/,
      "European Cup Winners' Cup": /Cup Winners' Cup/,
    },
  },
  chelsea: {
    page: "Chelsea_F.C.",
    rows: {
      "League titles": /\[\[Premier League\]\]/,
      "FA Cups": /\[\[FA Cup\]\]/,
      "League Cups": /\[\[EFL Cup/,
      "Champions Leagues": /\[\[UEFA Champions League\]\]/,
      "Europa Leagues": /\[\[UEFA Europa League\]\]/,
      "Cup Winners' Cups": /Cup Winners' Cup/,
      "Conference League": /\[\[UEFA Conference League\]\]/,
      "Club World Cups": /\[\[FIFA Club World Cup\]\]/,
    },
  },
};

export function honoursUrl(club: ClubKey): string {
  return `https://en.wikipedia.org/w/api.php?action=parse&page=${sources[club].page}&prop=wikitext&format=json&formatversion=2&origin=*`;
}

/** The count and most recent season in one row of the honours table, or nothing when the row does not read cleanly. */
function readRow(row: string): { count: number; latest: string } | undefined {
  const plain = row
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{#tag:ref[\s\S]*?\}\}/g, "")
    .replace(/<sup>[\s\S]*?<\/sup>/g, "");
  const lines = plain.split("\n").map((line) => line.trim());
  // A cell is a line that starts with a bar; any styling before a second bar is not part of its text.
  const cell = (line: string) => line.replace(/^\|(?:[^|[\]]*\|)?/, "").replace(/'''/g, "").trim();
  const countAt = lines.findIndex((line) => line.startsWith("|") && /^\d{1,3}$/.test(cell(line)));
  if (countAt === -1) return undefined;
  // The seasons are the next cell: it can start on the count's following line and run over lines of its own.
  // Anything after it (runners-up, the end of the table, the text below) is not read.
  const season = /\b(?:18|19|20)\d{2}(?:–\d{2,4})?(?![\d–])/g;
  const seasons: string[] = [];
  for (const line of lines.slice(countAt + 1)) {
    if (seasons.length > 0 && /^[|!]/.test(line)) break;
    if (line.startsWith("|}")) break;
    seasons.push(...(line.replace(/\[\[[^\]|]*\|/g, "").match(season) ?? []));
  }
  if (seasons.length === 0) return undefined;
  return { count: Number(cell(lines[countAt])), latest: seasons[seasons.length - 1] };
}

/**
 * The written honours brought up to date from the club's page. A count is only taken when it reads cleanly and is
 * no lower than the written record (trophies are not taken away) and no more than five above it.
 */
export function updateHonours(club: ClubKey, wikitext: string): Honour[] {
  const start = wikitext.search(/==\s*Honours\s*==/);
  const table = start === -1 ? "" : wikitext.slice(start, start + 20_000).split(/\n==[^=]/)[0];
  const rows = table.split(/\n\|-/);
  return histories[club].honours.map((written) => {
    const row = rows.find((r) => sources[club].rows[written.name]?.test(r.split("\n").find((l) => l.trim().startsWith("!") && /scope/.test(l)) ?? ""));
    const read = row ? readRow(row.slice(row.search(/scope/))) : undefined;
    if (!read || read.count < written.count || read.count > written.count + 5) return written;
    return { ...written, count: read.count, latest: read.latest };
  });
}

/** Trophies won since the story was written, as lines for its end. */
export function newMoments(club: ClubKey, honours: Honour[]): { year: string; text: string }[] {
  return honours.flatMap((h) => {
    const written = histories[club].honours.find((w) => w.name === h.name);
    if (!written || h.count <= written.count) return [];
    const year = h.latest.slice(0, 4);
    const end = h.latest.includes("–") ? String(Number(year) + 1) : year;
    return [{ year: end, text: `Trophy number ${h.count} in the list of ${h.name.toLowerCase()}, won in ${h.latest}.` }];
  });
}
