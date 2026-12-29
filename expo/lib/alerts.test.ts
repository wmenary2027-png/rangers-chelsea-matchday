import { expect, test } from "bun:test";

import { matchNews, reminderPlan } from "./alerts";
import type { Match } from "./football";

const match = (over: Partial<Match>): Match => ({
  id: "1",
  date: "2026-12-30T19:45:00Z",
  competition: "Scottish Premiership",
  state: "scheduled",
  home: { id: "257", name: "Rangers" },
  away: { id: "262", name: "Dundee" },
  atHome: true,
  ...over,
});

test("a reminder is set for one hour before kick-off", () => {
  const plan = reminderPlan([match({})], "rangers", Date.parse("2026-12-29T11:00:00Z"));
  expect(plan).toHaveLength(1);
  expect(plan[0].at.toISOString()).toBe("2026-12-30T18:45:00.000Z");
  expect(plan[0].title).toContain("Rangers v Dundee kicks off at");
});

test("no reminder once the hour before kick-off has begun, or for a match without a date", () => {
  expect(reminderPlan([match({})], "rangers", Date.parse("2026-12-30T19:00:00Z"))).toEqual([]);
  expect(reminderPlan([match({ state: "postponed" })], "rangers", Date.parse("2026-12-29T11:00:00Z"))).toEqual([]);
});

const live = (home: number, away: number) =>
  match({ state: "live", clock: "63'", home: { id: "257", name: "Rangers", score: home }, away: { id: "262", name: "Dundee", score: away } });

test("a goal for the club and a goal against are both told, with the score", () => {
  expect(matchNews(live(0, 0), live(1, 0), "rangers")?.title).toBe("Goal: Rangers 1–0 Dundee");
  expect(matchNews(live(1, 0), live(1, 1), "rangers")?.title).toBe("Dundee score: Rangers 1–1 Dundee");
});

test("kick-off and full time are told once, and an unchanged score says nothing", () => {
  expect(matchNews(match({}), live(0, 0), "rangers")?.title).toBe("Kicked off: Rangers v Dundee");
  expect(matchNews(live(2, 1), { ...live(2, 1), state: "finished" }, "rangers")?.title).toBe("Full time: Rangers 2–1 Dundee");
  expect(matchNews(live(2, 1), live(2, 1), "rangers")).toBeUndefined();
  expect(matchNews(undefined, live(2, 1), "rangers")).toBeUndefined();
});
