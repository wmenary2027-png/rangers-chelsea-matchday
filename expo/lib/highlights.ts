// Finds a match's highlights video on YouTube, so the app can open it directly. No react-native imports: tested with bun.

import type { Match } from "./football";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export interface Video {
  id: string;
  title: string;
  channel: string;
  /** How long ago it was published, as the range of days YouTube's wording allows ("3 weeks ago" is 21 to 28). */
  age?: [number, number];
  seconds?: number;
}

const text = (node: Json): string =>
  typeof node?.simpleText === "string" ? node.simpleText : (node?.runs ?? []).map((r: Json) => r?.text ?? "").join("");

const unitDays: Record<string, number> = { second: 0, minute: 0, hour: 0, day: 1, week: 7, month: 30, year: 365 };

/** "Streamed 3 weeks ago" as a range of days. */
export function publishedAge(said: string): [number, number] | undefined {
  const m = said.match(/(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago/i);
  if (!m) return undefined;
  const unit = unitDays[m[2].toLowerCase()];
  if (unit === 0) return [0, 1];
  const n = Number(m[1]);
  return [n * unit, (n + 1) * unit];
}

function seconds(said: string): number | undefined {
  if (!/^\d+(:\d+)+$/.test(said)) return undefined;
  return said.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

/** Every video in a YouTube search answer, in the order YouTube ranked them. */
export function parseVideos(json: Json): Video[] {
  const out: Video[] = [];
  const seen = new Set<string>();
  const walk = (node: Json) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    for (const key of Object.keys(node)) {
      const v = node[key];
      if ((key === "videoRenderer" || key === "videoWithContextRenderer") && typeof v?.videoId === "string") {
        const title = text(v.title) || text(v.headline);
        if (title && !seen.has(v.videoId)) {
          seen.add(v.videoId);
          out.push({
            id: v.videoId,
            title,
            channel: text(v.ownerText) || text(v.shortBylineText),
            age: publishedAge(text(v.publishedTimeText)),
            seconds: seconds(text(v.lengthText)),
          });
        }
      } else walk(v);
    }
  };
  walk(json);
  return out;
}

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// Words too common in club names to tell one club from another.
const generic = new Set(["united", "city", "town", "athletic", "rovers", "wanderers", "county", "albion", "club", "sporting", "real", "saint"]);
// Names one club goes by: the feed may use one and the video's title another.
const sameClub: string[][] = [
  ["manchester united", "man utd", "man united"],
  ["manchester city", "man city"],
  ["tottenham", "spurs"],
  ["wolverhampton", "wolves"],
  ["paris saint-germain", "paris saint germain", "psg"],
  ["heart of midlothian", "hearts"],
  ["hibernian", "hibs"],
  ["nottingham forest", "nottm forest", "forest"],
  ["dundee united", "dundee utd"],
  ["crystal palace", "c palace"],
];

/** The ways a video title might name a club. */
export function clubWords(name: string): string[] {
  const full = plain(name);
  const words = full.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !generic.has(w));
  const extra = sameClub.filter((names) => names.some((n) => full.includes(n))).flat();
  return [full, ...words, ...extra];
}

const official =
  /chelsea f|rangers f|spfl|sky sports|premier league|tnt sports|bbc sport|uefa|premier sports|fa cup|carabao|efl|viaplay|itv|scottish|cbs sports|nbc sports|espn/i;
const unwanted = /preview|press conference|reaction|watchalong|watch along|live stream|prediction|efootball|ea fc|fifa \d|fc ?2\d|pes \d|interview|training/i;

/** What to type into YouTube for a match. */
export function highlightsQuery(match: Match): string {
  return `${match.home.name} ${match.home.score ?? ""}-${match.away.score ?? ""} ${match.away.name} highlights`.replace(" - ", " v ");
}

/** The video that is this match's highlights, or none when nothing on the list can be trusted to be it. */
export function pickHighlight(match: Match, videos: Video[], now: number): Video | undefined {
  const home = clubWords(match.home.name);
  const away = clubWords(match.away.name);
  const matchAge = (now - new Date(match.date).getTime()) / 86_400_000;
  const h = match.home.score;
  const a = match.away.score;
  let best: { video: Video; points: number } | undefined;
  videos.forEach((video, rank) => {
    const title = plain(video.title);
    if (!/highlight|all goals|goals/.test(title) || unwanted.test(title)) return;
    if (!home.some((w) => title.includes(w)) || !away.some((w) => title.includes(w))) return;
    // A short is not highlights, and neither is the full ninety minutes.
    if (video.seconds !== undefined && (video.seconds < 60 || video.seconds > 45 * 60)) return;
    // Published before kick-off, or long after: another season's meeting of the same two clubs.
    if (video.age && (matchAge < video.age[0] - 2 || matchAge > video.age[1] + 3)) return;
    const scores = [...title.matchAll(/\b(\d{1,2})\s?[-\u2013:]\s?(\d{1,2})\b/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const right = scores.some(([x, y]) => (x === h && y === a) || (x === a && y === h));
    if (scores.length > 0 && !right) return;
    const points = (right ? 4 : 0) + (official.test(video.channel) ? 3 : 0) + (title.includes("highlight") ? 2 : 0) + (video.age ? 1 : 0) - rank * 0.1;
    if (!best || points > best.points) best = { video, points };
  });
  return best?.video;
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** Medium quality (320×180). Good balance of size and clarity. */
export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
/** Smaller still (120×90). Faster on Fire Stick. */
export const thumbnailUrlSmall = (id: string) => `https://i.ytimg.com/vi/${id}/default.jpg`;

/** Asks YouTube for videos. Throws when YouTube cannot be reached from here (a browser is refused). */
export async function searchVideos(query: string): Promise<Video[]> {
  const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      context: { client: { clientName: "MWEB", clientVersion: "2.20240101.00.00", hl: "en", gl: "GB" } },
      query,
      // Videos only.
      params: "EgIQAQ%3D%3D",
    }),
  });
  if (!res.ok) throw new Error(`YouTube ${res.status}`);
  return parseVideos(await res.json());
}

/** Asks YouTube for the match's highlights. Throws when YouTube cannot be reached from here. */
export async function findHighlight(match: Match, now = Date.now()): Promise<Video | undefined> {
  return pickHighlight(match, await searchVideos(highlightsQuery(match)), now);
}

const notFootage = /reaction|reacts|watchalong|efootball|ea fc|fifa \d|fc ?2\d|pes \d|podcast|quiz|recreat|lego|trailer/i;

/**
 * The video of a moment from the past: the first on YouTube's list whose title has every word asked for
 * (each entry of `must` is a set of alternatives), that is not a short.
 */
export function pickClassic(videos: Video[], must: string[][], atLeast = 0): Video | undefined {
  return videos.find((video) => {
    const title = plain(video.title);
    if (notFootage.test(title)) return false;
    if ((video.seconds ?? 0) < atLeast) return false;
    if (video.seconds !== undefined && (video.seconds < 20 || video.seconds > 4 * 60 * 60)) return false;
    return must.every((any) => any.some((word) => title.includes(plain(word))));
  });
}
