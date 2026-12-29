// The words sent when a result is shared. No react-native imports: tested with bun.
import type { Match, Moment } from "./football";

/** A result as a short message: the score, where and when, then each side's scorers. */
export function shareText(match: Match, moments: Moment[] = []): string {
  const lead = match.state === "live" ? `Live${match.clock ? ` ${match.clock}` : ""}` : match.state === "finished" ? "Full time" : "Coming up";
  const score = match.state === "scheduled" || match.state === "postponed" ? `${match.home.name} v ${match.away.name}` : `${match.home.name} ${match.home.score ?? 0}–${match.away.score ?? 0} ${match.away.name}`;
  const day = new Date(match.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const lines = [`${lead}: ${score}`, [match.competition, day].filter(Boolean).join(", ")];
  for (const home of [true, false]) {
    const goals = moments
      .filter((m) => m.home === home && /goal|penalty - scored/i.test(m.kind) && !/missed|saved/i.test(m.kind))
      .map((m) => `${m.player} ${m.minute}${/own/i.test(m.kind) ? " (og)" : ""}`);
    if (goals.length) lines.push(`${home ? match.home.name : match.away.name}: ${goals.join(", ")}`);
  }
  return lines.join("\n");
}
