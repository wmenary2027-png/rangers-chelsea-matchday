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

import { parseMatchDetail, parseSquad } from "./football";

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

test("match details list goals, cards and named substitutions in order", () => {
  const detail = parseMatchDetail(
    {
      keyEvents: [
        { id: "1", type: { text: "Goal" }, clock: { displayValue: "6'" }, team: { id: "257" }, participants: [{ athlete: { displayName: "A" } }] },
        { id: "2", type: { text: "Substitution" }, team: { id: "260" } },
        {
          id: "4",
          type: { text: "Substitution" },
          clock: { displayValue: "30'" },
          team: { id: "257" },
          participants: [{ athlete: { displayName: "On" } }, { athlete: { displayName: "Off" } }],
        },
        { id: "3", type: { text: "Yellow Card" }, clock: { displayValue: "40'" }, team: { id: "260" }, participants: [{ athlete: { displayName: "B" } }] },
      ],
    },
    "260",
  );
  expect(detail.moments.map((m) => [m.kind, m.home])).toEqual([
    ["Goal", false],
    ["Substitution", false],
    ["Yellow Card", true],
  ]);
  expect(detail.moments[1]).toMatchObject({ player: "On", off: "Off" });
  expect(detail.lineUps).toBeUndefined();
});

test("the highlights search names both teams", () => {
});

import { matchInPlay, parseLiveMatch, withLive } from "./football";

const empty = { fixtures: [], results: [], table: [], updatedAt: 0 };

test("a match is followed from its kick-off time for three hours", () => {
  const next = match({ id: "n", state: "scheduled", date: "2026-12-30T19:45Z" });
  const data = { ...empty, fixtures: [next] };
  expect(matchInPlay(data, Date.parse("2026-12-30T19:44Z"))).toBeUndefined();
  expect(matchInPlay(data, Date.parse("2026-12-30T20:30Z"))?.id).toBe("n");
  expect(matchInPlay(data, Date.parse("2026-12-30T22:46Z"))).toBeUndefined();
});

test("a live score moves the match out of the fixtures, and full time puts it first in the results", () => {
  const next = match({ id: "n", state: "scheduled", home: { id: "257", name: "Rangers" }, away: { id: "261", name: "Dundee" }, atHome: true });
  const data = { ...empty, fixtures: [next], results: [match({ id: "old" })] };
  const feed = (name: string, state: string) => ({
    wrap: {
      competitions: [
        {
          status: { type: { name, state, shortDetail: "63'" } },
          competitors: [
            { homeAway: "home", score: "2" },
            { homeAway: "away", score: "0" },
          ],
        },
      ],
    },
  });
  const live = parseLiveMatch(feed("STATUS_SECOND_HALF", "in").wrap, next);
  expect([live.state, live.clock, live.home.score, live.away.score]).toEqual(["live", "63'", 2, 0]);
  const during = withLive(data, live);
  expect(during.live?.id).toBe("n");
  expect(during.fixtures).toEqual([]);
  const after = withLive(during, parseLiveMatch(feed("STATUS_FULL_TIME", "post").wrap, next));
  expect(after.live).toBeUndefined();
  expect(after.results.map((m) => m.id)).toEqual(["n", "old"]);
});

test("a match the feed filled with noughts shows its cards, not a column of zeros", () => {
  const stat = (name: string, displayValue: string) => ({ name, displayValue });
  const side = (id: string, yellow: string) => ({
    team: { id },
    statistics: [stat("possessionPct", "0"), stat("totalShots", "0"), stat("shotsOnTarget", "0"), stat("wonCorners", "0"), stat("yellowCards", yellow), stat("redCards", "0")],
  });
  const detail = parseMatchDetail({ boxscore: { teams: [side("257", "2"), side("256", "3")] } }, "257");
  expect(detail.factsMissing).toBe(true);
  expect(detail.facts).toEqual([
    { label: "Yellow cards", home: "2", away: "3" },
    { label: "Red cards", home: "0", away: "0" },
  ]);
});

test("a match with real figures shows them all, a 0 among them included", () => {
  const stat = (name: string, displayValue: string) => ({ name, displayValue });
  const side = (id: string, shots: string) => ({ team: { id }, statistics: [stat("possessionPct", "50"), stat("totalShots", shots), stat("offsides", "0")] });
  const detail = parseMatchDetail({ boxscore: { teams: [side("257", "12"), side("256", "0")] } }, "257");
  expect(detail.factsMissing).toBe(false);
  expect(detail.facts.find((f) => f.label === "Shots")).toEqual({ label: "Shots", home: "12", away: "0" });
  expect(detail.facts.find((f) => f.label === "Offsides")).toEqual({ label: "Offsides", home: "0", away: "0" });
});

import { parseForms, scorers, withForms } from "./football";

test("line-ups list the eleven from the goalkeeper forward, then the bench", () => {
  const man = (id: string, starter: boolean, place: string, extra = {}) => ({
    starter,
    jersey: id,
    formationPlace: place,
    athlete: { id, displayName: `P${id}` },
    position: { abbreviation: starter ? "CM" : "SUB" },
    ...extra,
  });
  const side = (teamId: string) => ({
    team: { id: teamId },
    formation: "4-3-3",
    roster: [man("9", true, "9", { subbedOut: true }), man("1", true, "1"), man("12", false, "0", { subbedIn: true }), man("13", false, "0")],
  });
  const detail = parseMatchDetail({ rosters: [side("257"), side("260")] }, "260");
  const home = detail.lineUps?.home;
  expect(home?.formation).toBe("4-3-3");
  expect(home?.starters.map((p) => [p.name, p.changed])).toEqual([["P1", false], ["P9", true]]);
  expect(home?.bench.map((p) => [p.name, p.changed, p.position])).toEqual([["P12", true, undefined], ["P13", false, undefined]]);
});

test("each team's form is its last five results, oldest first", () => {
  const game = (id: string, date: string, home: number, away: number, state = "post") => ({
    id,
    date,
    competitions: [{ status: { type: { state } }, competitors: [{ team: { id: "257" }, score: String(home) }, { team: { id: "260" }, score: String(away) }] }],
  });
  const forms = parseForms([
    { events: [game("2", "2026-11-08T15:00Z", 0, 0), game("1", "2026-11-01T15:00Z", 0, 1)] },
    { events: [game("3", "2026-12-01T15:00Z", 2, 0), game("4", "2026-12-08T15:00Z", 1, 0), game("5", "2026-12-15T15:00Z", 3, 1), game("6", "2026-12-20T15:00Z", 2, 1), game("7", "2026-12-30T15:00Z", 0, 0, "pre"), game("3", "2026-12-01T15:00Z", 2, 0)] },
  ]);
  expect(forms["257"]).toEqual(["D", "W", "W", "W", "W"]);
  expect(forms["260"]).toEqual(["D", "L", "L", "L", "L"]);
  const row = { rank: 1, teamId: "257", name: "Rangers", played: 1, won: 1, drawn: 0, lost: 0, goalDifference: "+1", goalsFor: 1, goalsAgainst: 0, points: 3 };
  expect(withForms([row, { ...row, teamId: "999" }], forms).map((r) => r.form?.length)).toEqual([5, undefined]);
});

test("the scorers chart ranks by goals, then assists, and leaves out players with neither", () => {
  const player = (name: string, totalGoals: number, goalAssists: number) => ({ id: name, name, position: "Forward", injured: false, stats: { totalGoals, goalAssists } });
  expect(scorers([player("A", 0, 0), player("B", 3, 1), player("C", 3, 4), player("D", 0, 2)]).map((x) => x.player.name)).toEqual(["C", "B", "D"]);
});
