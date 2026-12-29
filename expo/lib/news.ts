// Club headlines: BBC Sport's feed for the club, or the score feed's own stories where the BBC cannot be reached.
// No react-native imports: tested with bun.
import type { Club, ClubKey } from "./football";

export interface Article {
  id: string;
  title: string;
  /** A sentence under the headline, when it says more than the headline does. */
  summary?: string;
  url: string;
  image?: string;
  /** ISO time it was published. */
  published: string;
  source: string;
}

const bbcTeams: Record<ClubKey, string> = { rangers: "rangers", chelsea: "chelsea" };

export function bbcUrl(club: ClubKey): string {
  return `https://feeds.bbci.co.uk/sport/football/teams/${bbcTeams[club]}/rss.xml`;
}

export function espnNewsUrl(club: Club): string {
  return `https://site.api.espn.com/apis/site/v2/sports/soccer/${club.league}/news?team=${club.teamId}&limit=25`;
}

function text(raw: string | undefined): string {
  return (raw ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .trim();
}

function tag(item: string, name: string): string | undefined {
  return new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(item)?.[1];
}

export function parseBbc(xml: string): Article[] {
  const out: Article[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = text(tag(item, "title"));
    const url = text(tag(item, "link")).replace(/[?&]at_medium=.*$/, "");
    const date = new Date(text(tag(item, "pubDate")));
    if (!title || !/^https:\/\//.test(url) || Number.isNaN(date.getTime())) continue;
    const summary = text(tag(item, "description"));
    // The feed's picture is a thumbnail; the same picture is served larger.
    const image = /<media:thumbnail[^>]*url="([^"]+)"/.exec(item)?.[1]?.replace("/standard/240/", "/standard/624/");
    out.push({
      id: text(tag(item, "guid")) || url,
      title,
      summary: summary && summary !== title ? summary : undefined,
      url,
      image,
      published: date.toISOString(),
      source: "BBC Sport",
    });
  }
  return newestFirst(out);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseEspnNews(json: any, teamId?: string): Article[] {
  const out: Article[] = [];
  for (const a of json?.articles ?? []) {
    // The feed also lists stories that only mention the league: keep the ones filed under the club.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const teams: string[] = (a?.categories ?? []).filter((c: any) => c?.type === "team").map((c: any) => String(c.teamId ?? c.team?.id));
    if (teamId && teams.length && !teams.includes(teamId)) continue;
    const url = a?.links?.web?.href ?? a?.links?.mobile?.href;
    const date = new Date(a?.published);
    if (!a?.headline || !/^https:\/\//.test(url ?? "") || Number.isNaN(date.getTime())) continue;
    out.push({
      id: String(a.id ?? url),
      title: String(a.headline),
      summary: a.description && a.description !== a.headline ? String(a.description) : undefined,
      url,
      image: a.images?.[0]?.url,
      published: date.toISOString(),
      source: "ESPN",
    });
  }
  return newestFirst(out);
}

/** The BBC's feed as a relay hands it on, for where the feed itself cannot be asked (a browser). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseRelayed(json: any): Article[] {
  const out: Article[] = [];
  for (const i of json?.items ?? []) {
    const url = String(i?.link ?? "").replace(/[?&]at_medium=.*$/, "");
    // The relay gives the time in UTC without saying so.
    const date = new Date(`${String(i?.pubDate ?? "").replace(" ", "T")}Z`);
    if (!i?.title || !/^https:\/\//.test(url) || Number.isNaN(date.getTime())) continue;
    const summary = text(i.description);
    out.push({
      id: String(i.guid || url),
      title: text(i.title),
      summary: summary && summary !== text(i.title) ? summary : undefined,
      url,
      image: i.thumbnail ? String(i.thumbnail).replace("/standard/240/", "/standard/624/") : undefined,
      published: date.toISOString(),
      source: "BBC Sport",
    });
  }
  return newestFirst(out);
}

function newestFirst(list: Article[]): Article[] {
  const seen = new Set<string>();
  return list
    .filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)))
    .sort((a, b) => b.published.localeCompare(a.published));
}

export async function fetchNews(club: Club): Promise<Article[]> {
  try {
    const res = await fetch(bbcUrl(club.key));
    if (res.ok) {
      const found = parseBbc(await res.text());
      if (found.length) return found;
    }
  } catch {
    // A browser is not let in to the BBC's feed: there the same feed is asked for through a relay.
  }
  try {
    const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(bbcUrl(club.key))}`);
    if (res.ok) {
      const found = parseRelayed(await res.json());
      if (found.length) return found;
    }
  } catch {
    // The relay is a convenience; the score feed's stories are the last resort.
  }
  const res = await fetch(espnNewsUrl(club));
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return parseEspnNews(await res.json(), club.teamId);
}
