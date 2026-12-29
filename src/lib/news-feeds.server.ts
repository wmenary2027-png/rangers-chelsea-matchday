// Gathers a club's headlines from the newspapers' and broadcasters' own feeds. The phone asks those feeds itself;
// a browser is not let in to them, so the preview asks here instead.
import type { z } from "zod/v4";

import type { NewsArticle } from "./api-schemas/news";

type Article = z.input<typeof NewsArticle>;
type Feed = { url: string; source: string; mention?: RegExp };

const feeds: Record<"rangers" | "chelsea", Feed[]> = {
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
  for (const match of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const item = match[1] ?? "";
    const title = text(tag(item, "title"));
    const url = text(tag(item, "link")).replace(/[?&]at_medium=.*$/, "");
    const date = new Date(text(tag(item, "pubDate")));
    if (!title || !/^https:\/\//.test(url) || Number.isNaN(date.getTime())) continue;
    const summary = text(tag(item, "description")).slice(0, 300);
    if (feed.mention && !feed.mention.test(`${title} ${summary}`)) continue;
    const image = /<(?:media:content|media:thumbnail|enclosure)[^>]*url="([^"]+)"/
      .exec(item)?.[1]
      ?.replace(/&amp;/g, "&")
      .replace("/standard/240/", "/standard/624/");
    out.push({
      id: text(tag(item, "guid")) || url,
      title,
      ...(summary && summary !== title ? { summary } : {}),
      url,
      ...(image ? { image } : {}),
      published: date.toISOString(),
      source: feed.source,
    });
  }
  return out;
}

export async function gatherNews(club: "rangers" | "chelsea"): Promise<Article[]> {
  const answers = await Promise.allSettled(
    feeds[club].map(async (feed) => {
      const res = await fetch(feed.url, { headers: { "User-Agent": "RangersChelseaApp/1.0 (news reader)" } });
      if (!res.ok) throw new Error(`${feed.source} answered ${res.status}`);
      return parseFeed(await res.text(), feed);
    }),
  );
  const seen = new Set<string>();
  return answers
    .flatMap((a) => (a.status === "fulfilled" ? a.value : []))
    .filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)))
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, 40);
}
