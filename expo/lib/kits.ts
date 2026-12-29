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
  /** True when no drawing of the season's kits exists and the home kit is drawn from the colours the club is recorded as wearing. */
  recorded?: boolean;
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

/** The name of a part's artwork file on Wikimedia Commons, or nothing for a plain part. */
export function artworkName(part: KitPart, patternName: string): string {
  return patternName ? `Kit ${part}${patternName}.png`.replace(/[_ ]+/g, " ") : "";
}

/** Every artwork file the seasons use, each once, newest season first. */
export function artworkNames(seasons: KitSeason[]): string[] {
  const names = new Set<string>();
  for (const season of seasons) {
    for (const kit of season.kits) for (const part of parts) names.add(artworkName(part, kit.patterns[part]));
  }
  names.delete("");
  return [...names];
}

/** The requests that say where each artwork file is kept, fifty files a request. */
export function artworkUrls(names: string[]): string[] {
  const urls: string[] = [];
  for (let i = 0; i < names.length; i += 50) {
    const titles = names.slice(i, i + 50).map((n) => `File:${n}`);
    urls.push(
      "https://en.wikipedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url&format=json&formatversion=2&origin=*" +
        `&titles=${encodeURIComponent(titles.join("|"))}`,
    );
  }
  return urls;
}

/** Each file's address, by name. A file Wikimedia no longer has gets an empty address, so its part is drawn plain. */
export function parseArtwork(json: Json): Record<string, string> {
  const out: Record<string, string> = {};
  for (const page of json?.query?.pages ?? []) {
    if (typeof page?.title !== "string") continue;
    const url = page.imageinfo?.[0]?.url;
    out[page.title.replace(/^File:/, "")] = typeof url === "string" ? url : "";
  }
  return out;
}

function plainKit(shirt: string, socks: string, shirtPattern = "", socksPattern = ""): Kit {
  const sleeve = shirtPattern;
  return {
    name: "Home",
    colors: { left_arm: shirt, body: shirt, right_arm: shirt, shorts: "#ffffff", socks },
    patterns: { left_arm: sleeve, body: shirtPattern, right_arm: sleeve, shorts: "", socks: socksPattern },
  };
}

const LIGHT_BLUE = "#7fb2e5";
const ROYAL_BLUE = "#1b458f";

/**
 * Rangers' home kit in a season nobody has drawn, from the club's recorded colours: a lighter blue shirt and white
 * shorts until 1921, hooped for four seasons from 1879; black socks from 1883 to 1888 and from 1896 on, with red
 * tops from 1904; royal blue since 1921.
 */
export function rangersHomeOf(year: number): Kit {
  const black = (year >= 1883 && year < 1888) || year >= 1896;
  const socks = black ? "#000000" : LIGHT_BLUE;
  const tops = year >= 1904 ? "_redtopl" : "";
  if (year >= 1921) return plainKit(ROYAL_BLUE, "#000000", "", "_redtopl");
  if (year >= 1879 && year < 1883) return plainKit(LIGHT_BLUE, socks, "_whitehoops");
  return plainKit(LIGHT_BLUE, socks, "", tops);
}

/** The list with every season back to the club's first: a season without a drawing gets the recorded home kit. */
export function fillSeasons(club: ClubKey, seasons: KitSeason[], now: number): KitSeason[] {
  if (club !== "rangers" || seasons.length === 0) return seasons;
  const drawn = new Set(seasons.map((s) => s.season));
  const filled = [...seasons.filter((s) => !s.recorded)];
  for (let year = seasonStart(now); year >= founded[club]; year--) {
    const season = seasonLabel(year);
    if (!drawn.has(season)) filled.push({ season, kits: [rangersHomeOf(year)], recorded: true });
  }
  const start = (s: KitSeason) => Number(s.season.slice(0, 4));
  return filled.sort((a, b) => start(b) - start(a));
}
