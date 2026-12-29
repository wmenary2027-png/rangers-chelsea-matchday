// Club headlines gathered from several newspapers' and broadcasters' feeds for the club.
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

export interface Feed {
  url: string;
  source: string;
  /** A busy local feed also carries the neighbours' stories: keep the ones that name the club. */
  mention?: RegExp;
}

/** Where each club's headlines are gathered from, so there is something new most hours of the day. */
export const feeds: Record<ClubKey, Feed[]> = {
  rangers: [
    { url: "https://feeds.bbci.co.uk/sport/football/teams/rangers/rss.xml", source: "BBC Sport" },
    { url: "https://www.dailyrecord.co.uk/all-about/rangers-fc?service=rss", source: "Daily Record", mention: /rangers|ibrox|\bgers\b/i },
    { url: "https://www.theguardian.com/football/rangers/rss", source: "The Guardian", mention: /rangers|ibrox/i },
  ],
  chelsea: [
    { url: "https://feeds.bbci.co.uk/sport/football/teams/chelsea/rss.xml", source: "BBC Sport" },
    { url: "https://www.football.london/chelsea-fc/?service=rss", source: "football.london", mention: /chelsea|stamford bridge|\bblues\b/i },
    { url: "https://www.theguardian.com/football/chelsea/rss", source: "The Guardian", mention: /chelsea|stamford bridge/i },
  ],
};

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
    .replace(/&#0?39;|&apos;|&#x27;|&#8217;|&#8216;/g, "'")
    .trim();
}

function tag(item: string, name: string): string | undefined {
  return new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(item)?.[1];
}

export function parseFeed(xml: string, feed: Pick<Feed, "source" | "mention">): Article[] {
  const out: Article[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = text(tag(item, "title"));
    const url = text(tag(item, "link")).replace(/[?&]at_medium=.*$/, "");
    const date = new Date(text(tag(item, "pubDate")));
    if (!title || !/^https:\/\//.test(url) || Number.isNaN(date.getTime())) continue;
    const summary = text(tag(item, "description"));
    if (feed.mention && !feed.mention.test(`${title} ${summary}`)) continue;
    // The BBC's picture is a thumbnail; the same picture is served larger.
    const image = /<(?:media:content|media:thumbnail|enclosure)[^>]*url="([^"]+)"/
      .exec(item)?.[1]
      ?.replace(/&amp;/g, "&")
      .replace("/standard/240/", "/standard/624/");
    out.push({
      id: text(tag(item, "guid")) || url,
      title,
      summary: summary && summary !== title ? summary : undefined,
      url,
      image,
      published: date.toISOString(),
      source: feed.source,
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

/** A feed as a relay hands it on, for where the feed itself cannot be asked (a browser). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseRelayed(json: any, feed: Pick<Feed, "source" | "mention">): Article[] {
  const out: Article[] = [];
  for (const i of json?.items ?? []) {
    const url = String(i?.link ?? "").replace(/[?&]at_medium=.*$/, "");
    // The relay gives the time in UTC without saying so.
    const date = new Date(`${String(i?.pubDate ?? "").replace(" ", "T")}Z`);
    if (!i?.title || !/^https:\/\//.test(url) || Number.isNaN(date.getTime())) continue;
    const summary = text(i.description).slice(0, 300);
    if (feed.mention && !feed.mention.test(`${text(i.title)} ${summary}`)) continue;
    const picture = i.thumbnail || i.enclosure?.link || i.enclosure?.thumbnail;
    out.push({
      id: String(i.guid || url),
      title: text(i.title),
      summary: summary && summary !== text(i.title) ? summary : undefined,
      url,
      image: picture ? String(picture).replace("/standard/240/", "/standard/624/") : undefined,
      published: date.toISOString(),
      source: feed.source,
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

async function fetchFeed(feed: Feed): Promise<Article[]> {
  // A phone asks the feed itself. A browser is not let in, so there the same feed is asked for through a relay.
  for (const url of [feed.url, `https://api.allorigins.win/raw?url=${encodeURIComponent(feed.url)}`]) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const found = parseFeed(await res.text(), feed);
      if (found.length) return found;
    } catch {
      // The next way round follows.
    }
  }
  const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return parseRelayed(await res.json(), feed);
}

/** Every source's stories as one list, newest first. The score feed's own stories only when no source answers. */
export async function fetchNews(club: Club): Promise<Article[]> {
  const answers = await Promise.allSettled(feeds[club.key].map(fetchFeed));
  const found = newestFirst(answers.flatMap((a) => (a.status === "fulfilled" ? a.value : []))).slice(0, 40);
  if (found.length) return found;
  const res = await fetch(espnNewsUrl(club));
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return parseEspnNews(await res.json(), club.teamId);
}
