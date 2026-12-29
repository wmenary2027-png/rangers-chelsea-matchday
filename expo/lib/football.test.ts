import { expect, test } from "bun:test";

import { arrange, form, type Match, ordinal, outcome, parseSchedule } from "./football";

const match = (over: Partial<Match>): Match => ({
  id: "1",
  date: "2026-12-26T17:45Z",
  competition: "Scottish Premiership",
  state: "finished",
  home: { id: "260", name: "Kilmarnock", score: 1 },
  away: { id: "257", name: "Rangers", score: 4 },
  atHome: false,
  ...over,
});

test("an away win counts as a win for the followed club", () => {
  expect(outcome(match({}))).toBe("W");
  expect(outcome(match({ atHome: true }))).toBe("L");
  expect(outcome(match({ away: { id: "257", name: "Rangers", score: 1 } }))).toBe("D");
});

test("a match that has not finished has no outcome", () => {
  expect(outcome(match({ state: "scheduled", home: { id: "260", name: "K" }, away: { id: "257", name: "R" } }))).toBeUndefined();
});

test("form lists the latest results oldest first", () => {
  const results = [match({ id: "3" }), match({ id: "2", atHome: true }), match({ id: "1" })];
  expect(form(results, 2)).toEqual(["L", "W"]);
});

test("fixtures run soonest first, results latest first, and a live match is neither", () => {
  const now = Date.parse("2026-12-29T10:00Z");
  const data = arrange(
    [
      match({ id: "a", state: "scheduled", date: "2027-01-03T12:00Z" }),
      match({ id: "b", state: "scheduled", date: "2026-12-30T19:45Z" }),
      match({ id: "c", date: "2026-12-20T14:30Z" }),
      match({ id: "d", date: "2026-12-26T17:45Z" }),
      match({ id: "e", state: "live" }),
      match({ id: "b", state: "scheduled", date: "2026-12-30T19:45Z" }),
    ],
    [],
    now,
  );
  expect(data.fixtures.map((m) => m.id)).toEqual(["b", "a"]);
  expect(data.results.map((m) => m.id)).toEqual(["d", "c"]);
  expect(data.live?.id).toBe("e");
});

test("the feed's events become matches from the club's side", () => {
  const [m] = parseSchedule(
    {
      events: [
        {
          id: "9",
          date: "2026-12-26T17:45Z",
          league: { name: "Scottish Premiership" },
          competitions: [
            {
              venue: { fullName: "Rugby Park" },
              status: { type: { name: "STATUS_FULL_TIME", state: "post" } },
              competitors: [
                { homeAway: "home", team: { id: "260", shortDisplayName: "Kilmarnock" }, score: { value: 1 } },
                { homeAway: "away", team: { id: "257", shortDisplayName: "Rangers" }, score: { value: 4 } },
              ],
            },
          ],
        },
      ],
    },
    "257",
  );
  expect(m.atHome).toBe(false);
  expect(m.state).toBe("finished");
  expect(m.away.score).toBe(4);
});

test("ordinals", () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st"]);
});

import { highlightsSearchUrl, parseMatchDetail, parseSquad } from "./football";

test("the squad runs keepers, defenders, midfielders, forwards, by shirt number", () => {
  const squad = parseSquad({
    athletes: [
      { id: "1", displayName: "F Nine", jersey: "9", position: { displayName: "Forward" }, height: 72 },
      { id: "2", displayName: "G One", jersey: "1", position: { displayName: "Goalkeeper" } },
      { id: "3", displayName: "F Seven", jersey: "7", position: { displayName: "Forward" }, injuries: [{}] },
    ],
  });
  expect(squad.map((p) => p.name)).toEqual(["G One", "F Seven", "F Nine"]);
  expect(squad[1].injured).toBe(true);
  expect(squad[2].heightCm).toBe(183);
});

test("match details keep goals and cards and drop substitutions", () => {
  const detail = parseMatchDetail(
    {
      keyEvents: [
        { id: "1", type: { text: "Goal" }, clock: { displayValue: "6'" }, team: { id: "257" }, participants: [{ athlete: { displayName: "A" } }] },
        { id: "2", type: { text: "Substitution" }, team: { id: "260" } },
        { id: "3", type: { text: "Yellow Card" }, clock: { displayValue: "40'" }, team: { id: "260" }, participants: [{ athlete: { displayName: "B" } }] },
      ],
    },
    "260",
  );
  expect(detail.moments.map((m) => [m.kind, m.home])).toEqual([
    ["Goal", false],
    ["Yellow Card", true],
  ]);
});

test("the highlights search names both teams", () => {
  expect(highlightsSearchUrl(match({}))).toContain("Kilmarnock%20v%20Rangers%20highlights");
});
