import { describe, expect, it } from "vitest";

import { finishedMatches, matchFacts, tidySummary } from "@/lib/match-summary";

const status = (completed: boolean, state: string, description = "Full Time") => ({ type: { completed, state, description } });
const side = (homeAway: string, displayName: string, score: string) => ({ homeAway, score, team: { displayName } });
const figures = (displayName: string, shots: string, possession: string) => ({
  team: { displayName },
  statistics: [
    { label: "SHOTS", displayValue: shots },
    { label: "Possession", displayValue: possession },
  ],
});
const game = (completed: boolean, shots = ["11", "9"]) => ({
  header: {
    league: { name: "Scottish Premiership" },
    competitions: [{ date: "2026-12-26T15:00Z", status: status(completed, completed ? "post" : "in"), competitors: [side("home", "Kilmarnock", "1"), side("away", "Rangers", "4")] }],
  },
  gameInfo: { venue: { fullName: "Rugby Park" }, attendance: 9000 },
  keyEvents: [
    { type: { text: "Kickoff" }, text: "First Half begins.", clock: { displayValue: "" } },
    { type: { text: "Goal" }, text: "A Player (Rangers) Goal at 12'", clock: { displayValue: "12'" } },
  ],
  boxscore: { teams: [figures("Kilmarnock", shots[0]!, shots[0] === "0" ? "0" : "40"), figures("Rangers", shots[1]!, shots[1] === "0" ? "0" : "60")] },
});

describe("match summaries", () => {
  it("are written only for matches played to the end", () => {
    const event = (id: string, completed: boolean, state: string) => ({ id, date: "2026-12-26T15:00Z", league: { slug: "sco.1" }, competitions: [{ status: status(completed, state) }] });
    expect(finishedMatches({ events: [event("1", true, "post"), event("2", false, "pre"), event("3", false, "in"), event("4", false, "post")] })).toEqual([
      { matchId: "1", league: "sco.1", kickOff: "2026-12-26T15:00:00.000Z" },
    ]);
    expect(matchFacts(game(false), "rangers")).toBeUndefined();
  });

  it("give the model the score, the goals in order and the figures", () => {
    const facts = matchFacts(game(true), "rangers") ?? "";
    expect(facts).toContain("Result: Kilmarnock 1-4 Rangers");
    expect(facts).toContain("- 12' Goal: A Player (Rangers) Goal at 12'");
    expect(facts).not.toContain("First Half begins");
    expect(facts).toContain("- Shots: 11 / 9");
  });

  it("leave the figures out when the feed recorded none", () => {
    expect(matchFacts(game(true, ["0", "0"]), "rangers")).not.toContain("Figures");
  });

  it("refuse an answer too short to be a report and strip markdown from a real one", () => {
    expect(tidySummary("Rangers won.")).toBeUndefined();
    expect(tidySummary(`## Report\n**Rangers** ${"won well away from home. ".repeat(5)}`)).toMatch(/^Report\nRangers won well/);
  });
});
