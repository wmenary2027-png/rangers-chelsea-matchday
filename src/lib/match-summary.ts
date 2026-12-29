// What the AI is told about a finished match, and which matches are due a summary. No server imports: tested with vitest.

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const list = (v: unknown): Json[] => (Array.isArray(v) ? (v as Json[]) : []);
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

export type SummaryClub = "rangers" | "chelsea";
export const clubNames: Record<SummaryClub, string> = { rangers: "Rangers", chelsea: "Chelsea" };

export interface Due {
  matchId: string;
  league: string;
  kickOff: string;
}

/** The matches in a club's season list that have been played to the end. */
export function finishedMatches(schedule: Json): Due[] {
  const out: Due[] = [];
  for (const event of list(schedule["events"])) {
    const type = obj(obj(obj(list(event["competitions"])[0])["status"])["type"]);
    const matchId = str(event["id"]);
    const league = str(obj(event["league"])["slug"]);
    const kickOff = new Date(str(event["date"]));
    if (type["completed"] !== true || type["state"] !== "post") continue;
    if (!/^\d{1,20}$/.test(matchId) || !league || Number.isNaN(kickOff.getTime())) continue;
    out.push({ matchId, league, kickOff: kickOff.toISOString() });
  }
  return out;
}

const shown = ["Possession", "SHOTS", "ON GOAL", "Corner Kicks", "Fouls", "Saves", "Yellow Cards", "Red Cards"];
const statWords: Record<string, string> = { SHOTS: "Shots", "ON GOAL": "Shots on target", Possession: "Possession %" };

/**
 * The facts of a finished match as plain lines for the AI: teams, score, competition, ground, the goals, cards and
 * changes in order, and the figures when the feed recorded any. Nothing when the feed does not show the match as over.
 */
export function matchFacts(summary: Json, club: SummaryClub): string | undefined {
  const header = obj(summary["header"]);
  const game = obj(list(header["competitions"])[0]);
  const type = obj(obj(game["status"])["type"]);
  if (type["completed"] !== true) return undefined;
  const sides = list(game["competitors"]);
  const home = sides.find((s) => s["homeAway"] === "home");
  const away = sides.find((s) => s["homeAway"] === "away");
  if (!home || !away) return undefined;
  const name = (s: Json) => str(obj(s["team"])["displayName"]);
  const score = (s: Json) => str(s["score"]) || "0";
  const lines = [
    `Supporters' club: ${clubNames[club]}`,
    `Competition: ${str(obj(header["league"])["name"]) || "Not recorded"}`,
    `Date: ${str(game["date"]).slice(0, 10)}`,
    `Result: ${name(home)} ${score(home)}-${score(away)} ${name(away)} (${name(home)} at home; ${str(type["description"]) || "Full Time"})`,
  ];
  const penalties = [home, away].map((s) => str(s["shootoutScore"]));
  if (penalties[0] && penalties[1]) lines.push(`Penalty shoot-out: ${name(home)} ${penalties[0]}-${penalties[1]} ${name(away)}`);
  const info = obj(summary["gameInfo"]);
  const ground = str(obj(info["venue"])["fullName"]);
  if (ground) lines.push(`Ground: ${ground}`);
  if (Number(info["attendance"]) > 0) lines.push(`Attendance: ${str(info["attendance"])}`);

  const events = list(summary["keyEvents"])
    .map((e) => ({ kind: str(obj(e["type"])["text"]), text: str(e["text"]), minute: str(obj(e["clock"])["displayValue"]) }))
    .filter((e) => e.text && !/^(kickoff|halftime|start|end)\b/i.test(e.kind))
    .slice(0, 80);
  lines.push("", "Events in order:", ...(events.length ? events.map((e) => `- ${e.minute} ${e.kind}: ${e.text}`) : ["- None recorded"]));

  const teams = list(obj(summary["boxscore"])["teams"]);
  const figures = (teamName: string) => {
    const stats = list(teams.find((t) => str(obj(t["team"])["displayName"]) === teamName)?.["statistics"]);
    return new Map(stats.map((s) => [str(s["label"]), str(s["displayValue"])]));
  };
  const [h, a] = [figures(name(home)), figures(name(away))];
  // Some cup and European matches come with every figure at nought: those are not figures at all.
  const recorded = [h, a].some((f) => Number(f.get("SHOTS")) > 0 || Number(f.get("Possession")) > 0);
  if (recorded) {
    lines.push("", `Figures (${name(home)} then ${name(away)}):`);
    for (const label of shown) if (h.has(label) && a.has(label)) lines.push(`- ${statWords[label] ?? label}: ${h.get(label)} / ${a.get(label)}`);
  }
  return lines.join("\n");
}

export const SUMMARY_INSTRUCTIONS = [
  "You write the short match report shown on a football app's match page after the final whistle.",
  "Write two short paragraphs of plain text, 90 to 140 words in all, in British English, for supporters of the club named first in the facts.",
  "Say who won or that it was drawn, how the goals came and who scored them with the minute, and mention red cards, penalties or a shoot-out if there were any. Use the figures only where they add something.",
  "Use only the facts given. Never invent a detail the facts do not state: no assists, saves, chances, quotes, league positions, injuries or what the result means for the table.",
  "No heading, no bullet points, no markdown, no emoji. Stay fair to both teams.",
].join(" ");

/** The model's text made fit to store and show: no markdown marks, no stray spacing; nothing when it is too short to be a report. */
export function tidySummary(text: string): string | undefined {
  const clean = text
    .replace(/\r/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\*\*|__/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return clean.length >= 80 && clean.length <= 2500 ? clean : undefined;
}
