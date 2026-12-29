// Which UK channels show a match, read from a public TV listing. No react-native imports: tested with bun.
import type { Match } from "./football";

export const TV_PAGE = "https://www.live-footballontv.com/";

export interface Listing {
  /** ISO day, such as 2026-12-30. */
  day: string;
  home: string;
  away: string;
  channels: string[];
}

const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const clean = (s: string) => s.replace(/&amp;/g, "&").replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/** Every televised match on the listing, with the day it is on. */
export function parseTv(html: string): Listing[] {
  const out: Listing[] = [];
  for (const group of html.replace(/\s+/g, " ").split('class="fixture-date">').slice(1)) {
    const date = /^\w+ (\d{1,2})\w* (\w+) (\d{4})/.exec(group);
    const month = date ? months.indexOf(date[2]!.toLowerCase()) : -1;
    if (!date || month === -1) continue;
    const day = `${date[3]}-${String(month + 1).padStart(2, "0")}-${date[1]!.padStart(2, "0")}`;
    for (const fixture of group.split('class="fixture">').slice(1)) {
      const teams = /class="fixture__teams">([^<]*)</.exec(fixture)?.[1];
      const [home, away] = clean(teams ?? "").split(" v ");
      if (!home || !away) continue;
      const channels = [...fixture.matchAll(/class="channel-pill"[^>]*>([^<]+)</g)].map((m) => clean(m[1] ?? ""));
      out.push({ day, home, away, channels });
    }
  }
  return out;
}

const plain = (s: string) => s.toLowerCase().replace(/\b(fc|afc)\b/g, "").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
// The feed shortens some names the listing writes out in full.
const short: Record<string, string> = { "man utd": "manchester united", "man city": "manchester city", spurs: "tottenham hotspur", wolves: "wolverhampton wanderers", "nottm forest": "nottingham forest" };
const same = (feed: string, listed: string) => {
  const a = short[plain(feed)] ?? plain(feed);
  const b = plain(listed);
  // "Rangers" must not match "Carrick Rangers", but "Brighton" does match "Brighton & Hove Albion".
  return a === b || b.startsWith(`${a} `) || a.startsWith(`${b} `);
};

/** The UK channels showing this match, in the order the listing gives them; empty when it is not listed. */
export function channelsFor(match: Match, listings: Listing[]): string[] {
  const kickOff = new Date(match.date);
  // The listing is in UK time; a late kick-off can fall on the next day in UTC only outside the UK's hours, so UTC's day is close enough either side.
  const days = [0, -1].map((shift) => new Date(kickOff.getTime() + shift * 3_600_000).toISOString().slice(0, 10));
  const found = listings.find((l) => days.includes(l.day) && same(match.home.name, l.home) && same(match.away.name, l.away));
  return found ? [...new Set(found.channels)] : [];
}

const homes: [RegExp, string, string][] = [
  [/^sky sports|^now\b/i, "Sky Sports", "https://www.skysports.com/watch"],
  [/^tnt sports|^hbo max|^discovery/i, "TNT Sports", "https://www.tntsports.co.uk/"],
  [/^premier sports/i, "Premier Sports", "https://www.premiersports.com/"],
  [/^bbc/i, "BBC iPlayer", "https://www.bbc.co.uk/iplayer"],
  [/^itv|^stv/i, "ITVX", "https://www.itv.com/watch"],
  [/^amazon|^prime/i, "Prime Video", "https://www.amazon.co.uk/primevideo"],
  [/^dazn/i, "DAZN", "https://www.dazn.com/"],
  [/^channel 4/i, "Channel 4", "https://www.channel4.com/"],
];

export interface Broadcaster {
  name: string;
  /** The channels it carries the match on. */
  channels: string[];
  /** Its own site, where its subscribers watch. Missing for a channel this app does not know. */
  url?: string;
}

/** The channels grouped under the broadcaster that owns them, each with the place its subscribers watch. */
export function broadcasters(channels: string[]): Broadcaster[] {
  const out: Broadcaster[] = [];
  for (const channel of channels) {
    const known = homes.find(([pattern]) => pattern.test(channel));
    const name = known?.[1] ?? channel;
    const existing = out.find((b) => b.name === name);
    if (existing) existing.channels.push(channel);
    else out.push({ name, channels: [channel], url: known?.[2] });
  }
  return out;
}

/** Each club's own service, which carries live commentary and, outside the UK, some matches. */
export const clubChannels = {
  rangers: { name: "RangersTV", url: "https://www.rangers.co.uk/rangers-tv" },
  chelsea: { name: "Chelsea's official app and site", url: "https://www.chelseafc.com/en/matches/mens-fixtures-and-results" },
} as const;
