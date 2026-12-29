// Each season's kits, read from the club's season pages on Wikipedia. No react-native imports: tested with bun.

import type { ClubKey } from "./football";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export type KitPart = "left_arm" | "body" | "right_arm" | "shorts" | "socks";

export interface Kit {
  name: "Home" | "Away" | "Third";
  /** Each part's base colour, as a CSS colour. */
  colors: Record<KitPart, string>;
  /** Each part's artwork name on Wikimedia Commons, such as _chelsea2425home; empty when the part is plain. */
  patterns: Record<KitPart, string>;
}

export interface KitSeason {
  /** Such as 2026–27. */
  season: string;
  kits: Kit[];
}

const pages: Record<ClubKey, string> = { rangers: "Rangers F.C. season", chelsea: "Chelsea F.C. season" };

/** The year each club was founded: the kits go back to its first season that has a page. */
export const founded: Record<ClubKey, number> = { rangers: 1872, chelsea: 1905 };

/** Such as 2026–27, or 1999–2000 at the turn of a century. */
export function seasonLabel(startYear: number): string {
  const end = startYear + 1;
  return `${startYear}–${end % 100 === 0 ? end : String(end % 100).padStart(2, "0")}`;
}

/** The season a date falls in. New kits are launched in the summer, so June already counts as the next season. */
export function seasonStart(now: number): number {
  const d = new Date(now);
  return d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1;
}

/**
 * The requests for every season page from this season back to the club's first, fifty pages a request, newest first.
 * The list is worked out from today's date, so a new season is picked up without a new version of the app.
 */
export function kitsUrls(club: ClubKey, now: number): string[] {
  const titles: string[] = [];
  for (let year = seasonStart(now); year >= founded[club]; year--) titles.push(`${seasonLabel(year)} ${pages[club]}`);
  const urls: string[] = [];
  for (let i = 0; i < titles.length; i += 50) {
    urls.push(
      "https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&rvsection=0" +
        `&format=json&formatversion=2&origin=*&redirects=1&titles=${encodeURIComponent(titles.slice(i, i + 50).join("|"))}`,
    );
  }
  return urls;
}

const fields: Record<KitPart, { color: string; pattern: string }> = {
  left_arm: { color: "leftarm", pattern: "pattern_la" },
  body: { color: "body", pattern: "pattern_b" },
  right_arm: { color: "rightarm", pattern: "pattern_ra" },
  shorts: { color: "shorts", pattern: "pattern_sh" },
  socks: { color: "socks", pattern: "pattern_so" },
};
const parts = Object.keys(fields) as KitPart[];
const names: Kit["name"][] = ["Home", "Away", "Third"];

function field(text: string, name: string): string {
  const m = text.match(new RegExp(`\\|\\s*${name}\\s*=[ \\t]*([^\\n|}<]*)`));
  return m ? m[1].trim() : "";
}

function color(value: string): string {
  if (/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return `#${value.replace("#", "").toLowerCase()}`;
  return /^[a-z]+$/i.test(value) ? value.toLowerCase() : "#ffffff";
}

function pattern(value: string): string {
  const name = value.replace(/ /g, "_");
  return /^_[\w.\-]+$/.test(name) ? name : "";
}

/** The home, away and third kits in a season page's summary box. A kit the page leaves blank is left out. */
export function parseKits(wikitext: string): Kit[] {
  return names.flatMap((name, i) => {
    const n = i + 1;
    const raw = parts.map((p) => [field(wikitext, `${fields[p].color}${n}`), field(wikitext, `${fields[p].pattern}${n}`)]);
    if (!raw[1][0] && !raw[1][1]) return [];
    const colors = {} as Kit["colors"];
    const patterns = {} as Kit["patterns"];
    parts.forEach((p, k) => {
      colors[p] = color(raw[k][0]);
      patterns[p] = pattern(raw[k][1]);
    });
    return [{ name, colors, patterns }];
  });
}

/** Every season that has kits, newest first. */
export function parseSeasons(json: Json): KitSeason[] {
  const out: KitSeason[] = [];
  for (const page of json?.query?.pages ?? []) {
    const text = page?.revisions?.[0]?.slots?.main?.content;
    const season = typeof page?.title === "string" ? page.title.match(/^\d{4}–\d{2,4}/)?.[0] : undefined;
    if (typeof text !== "string" || !season) continue;
    const kits = parseKits(text);
    if (kits.length) out.push({ season, kits });
  }
  return out.sort((a, b) => b.season.localeCompare(a.season));
}

/** Several answers as one list, newest first, each season once. */
export function mergeSeasons(lists: KitSeason[][]): KitSeason[] {
  const bySeason = new Map<string, KitSeason>();
  for (const s of lists.flat()) if (!bySeason.has(s.season)) bySeason.set(s.season, s);
  return [...bySeason.values()].sort((a, b) => b.season.localeCompare(a.season));
}

/** Socks drawn to the knee: the plain ones, and artwork whose name ends in l. */
export function longSocks(patternName: string): boolean {
  return patternName === "" || /l$/.test(patternName);
}

const file = (name: string) => `https://commons.wikimedia.org/wiki/Special:FilePath/${name}`;

/** The plain outline of a part, which cuts its shape out of the colour behind it. */
export function plainArtwork(part: KitPart): string {
  return file(`Kit_${part === "socks" ? "socks_long" : part}.svg?width=250`);
}

/** The artwork Wikipedia lays over a part's colour. */
export function kitArtwork(part: KitPart, patternName: string): string {
  return patternName ? file(`Kit_${part}${patternName}.png`) : plainArtwork(part);
}
