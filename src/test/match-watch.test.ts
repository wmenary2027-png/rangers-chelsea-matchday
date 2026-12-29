import { describe, expect, it } from "vitest";

import { beforeKickOff, hears, inWindow, liveLook, newsOf, nextMatch, teamsNamed, wants, type Watched } from "@/lib/match-watch";

const match = (over: Partial<Watched> = {}): Watched => ({
  matchId: "1",
  league: "sco.1",
  kickOff: "2026-12-30T19:45:00.000Z",
  state: "scheduled",
  homeName: "Rangers",
  awayName: "Dundee",
  atHome: true,
  competition: "Scottish Premiership",
  homeScore: 0,
  awayScore: 0,
  ...over,
});
const live = (h: number, a: number) => match({ state: "live", homeScore: h, awayScore: a, clock: "63'" });

describe("closed-app match alerts", () => {
  it("tells kick-off, each goal with the score, and full time", () => {
    expect(newsOf(match(), live(0, 0)).map((p) => p.title)).toEqual(["Kicked off: Rangers v Dundee"]);
    expect(newsOf(live(0, 0), live(1, 0)).map((p) => p.title)).toEqual(["Goal: Rangers 1–0 Dundee"]);
    expect(newsOf(live(1, 0), live(1, 1)).map((p) => p.title)).toEqual(["Dundee score: Rangers 1–1 Dundee"]);
    expect(newsOf(live(2, 1), match({ state: "finished", homeScore: 2, awayScore: 1 })).map((p) => p.title)).toEqual(["Full time: Rangers 2–1 Dundee"]);
  });

  it("says nothing when the score has not changed or the match was already over", () => {
    expect(newsOf(live(1, 0), live(1, 0))).toEqual([]);
    const done = match({ state: "finished", homeScore: 2, awayScore: 1 });
    expect(newsOf(done, done)).toEqual([]);
    expect(newsOf(undefined, live(1, 0))).toEqual([]);
  });

  it("asks for the score only from kick-off until three hours after", () => {
    expect(inWindow("2026-12-30T19:45:00Z", Date.parse("2026-12-30T19:44:00Z"))).toBe(false);
    expect(inWindow("2026-12-30T19:45:00Z", Date.parse("2026-12-30T21:00:00Z"))).toBe(true);
    expect(inWindow("2026-12-30T19:45:00Z", Date.parse("2026-12-30T22:46:00Z"))).toBe(false);
  });

  it("reads the next match and its live score from the feed", () => {
    const event = (id: string, date: string, state: string) => ({
      id,
      date,
      league: { slug: "sco.1", name: "Scottish Premiership" },
      competitions: [
        {
          status: { type: { state } },
          competitors: [
            { homeAway: "home", team: { id: "257", shortDisplayName: "Rangers" }, score: { value: 0 } },
            { homeAway: "away", team: { id: "262", shortDisplayName: "Dundee" }, score: { value: 0 } },
          ],
        },
      ],
    });
    const next = nextMatch({ events: [event("9", "2027-01-03T12:00Z", "pre"), event("8", "2026-12-30T19:45Z", "pre"), event("7", "2026-12-26T15:00Z", "post")] }, "257", Date.parse("2026-12-29T12:00Z"));
    expect(next?.matchId).toBe("8");
    expect(next?.atHome).toBe(true);
    const now = liveLook({ competitions: [{ status: { type: { state: "in", shortDetail: "12'" } }, competitors: [{ homeAway: "home", score: "1" }, { homeAway: "away", score: "0" }] }] }, next as Watched);
    expect([now.state, now.homeScore, now.awayScore, now.clock]).toEqual(["live", 1, 0, "12'"]);
  });

  it("sends nothing about a match to a phone that muted it", () => {
    expect(hears({ muted: ["401"] }, "401")).toBe(false);
    expect(hears({ muted: ["401"] }, "402")).toBe(true);
    expect(hears({ muted: [] }, "401")).toBe(true);
  });

  it("tells a red card, half time and the line-ups once each", () => {
    const sentOff = { ...live(1, 0), redAway: 1, sentOff: "Joe Shaughnessy" };
    expect(newsOf({ ...live(1, 0), redAway: 0 }, sentOff).map((p) => [p.kind, p.title])).toEqual([["red", "Red card: Joe Shaughnessy, Dundee"]]);
    expect(newsOf(sentOff, sentOff)).toEqual([]);
    expect(newsOf(sentOff, { ...sentOff, halfTime: true }).map((p) => p.title)).toEqual(["Half time: Rangers 1–0 Dundee"]);
    expect(newsOf({ ...sentOff, halfTime: true }, { ...sentOff, halfTime: true })).toEqual([]);
    expect(newsOf(match(), match({ lineUps: true })).map((p) => p.kind)).toEqual(["lineups"]);
    expect(newsOf(match({ lineUps: true }), match({ lineUps: true }))).toEqual([]);
  });

  it("looks for the line-ups only in the hour and a quarter before kick-off, and needs both teams named", () => {
    expect(beforeKickOff("2026-12-30T19:45:00Z", Date.parse("2026-12-30T18:00:00Z"))).toBe(false);
    expect(beforeKickOff("2026-12-30T19:45:00Z", Date.parse("2026-12-30T18:40:00Z"))).toBe(true);
    expect(beforeKickOff("2026-12-30T19:45:00Z", Date.parse("2026-12-30T19:46:00Z"))).toBe(false);
    const team = (starter: boolean) => ({ roster: [{ starter }] });
    expect(teamsNamed({ rosters: [team(true), team(false)] })).toBe(false);
    expect(teamsNamed({ rosters: [team(true), team(true)] })).toBe(true);
  });

  it("sends a phone only the kinds of alert it asked for", () => {
    expect(wants({ kinds: ["goal", "full"] }, "goal")).toBe(true);
    expect(wants({ kinds: ["goal", "full"] }, "half")).toBe(false);
    // A copy of the app from before there was a choice keeps kick-off, goals and full time.
    expect(wants({ kinds: null }, "kickoff")).toBe(true);
    expect(wants({ kinds: null }, "red")).toBe(false);
  });
});
