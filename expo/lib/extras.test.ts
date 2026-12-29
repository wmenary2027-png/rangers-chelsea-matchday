import { classicFloor, classicHours, classics, featured } from "./classics";
import { pickClassic } from "./highlights";
import { expect, test } from "bun:test";

import { homeLeague, liveTable, type Match, parseMeetings, record, type TableRow } from "./football";
import { shareText } from "./share";
import { backWords, fitnessNotes, fitnessWords, inPounds, mergeAbsences, parseAbsences, parseFitness, parseMoves, samePlayer, seasonYear } from "./transfermarkt";

const row = (teamId: string, rank: number, points: number, gd: number, played = 19): TableRow => ({
  rank, teamId, name: teamId, played, won: 0, drawn: 0, lost: 0, goalDifference: gd > 0 ? `+${gd}` : String(gd), goalsFor: 20 + gd, goalsAgainst: 20, points,
});
const game = (home: string, hs: number, away: string, as: number, state: Match["state"] = "live"): Match => ({
  id: `${home}-${away}`, date: "2026-12-30T19:45Z", competition: "League", state, atHome: false,
  home: { id: home, name: home, score: hs }, away: { id: away, name: away, score: as },
});

test("the live table counts a score in play as the result and re-orders the teams", () => {
  const table = [row("a", 1, 40, 10), row("b", 2, 39, 12), row("c", 3, 30, 0)];
  const { rows, live } = liveTable(table, table, [game("b", 1, "c", 0)]);
  expect(live).toBe(true);
  expect(rows.map((r) => [r.teamId, r.rank, r.points, r.played])).toEqual([["b", 1, 42, 20], ["a", 2, 40, 19], ["c", 3, 30, 20]]);
  expect(rows[0]!.goalDifference).toBe("+13");
});

test("the live table leaves alone a team the feed is already counting, and a day with nothing on", () => {
  const before = [row("a", 1, 40, 10), row("b", 2, 39, 12)];
  const counted = [row("a", 1, 40, 10), { ...row("b", 2, 40, 12, 20) }];
  expect(liveTable(counted, before, [game("b", 1, "a", 1)]).rows.map((r) => r.points)).toEqual([41, 40]);
  expect(liveTable(before, before, [game("a", 2, "b", 0, "finished")])).toEqual({ rows: before, live: false });
});

test("past meetings are listed newest first with the record between the clubs", () => {
  const event = (id: string, date: string, h: string, a: string) => ({
    id, date, statusType: { state: "post" },
    competitors: [
      { homeAway: "home", team: { id: "257", displayName: "Rangers" }, score: h },
      { homeAway: "away", team: { id: "261", displayName: "Dundee" }, score: a },
    ],
  });
  const meetings = parseMeetings({ seasonseries: [{ type: "head-to-head", events: [event("1", "2026-01-01T15:00Z", "3", "0"), event("2", "2026-10-17T19:00Z", "2", "2"), { ...event("3", "2027-01-30T15:00Z", "", ""), statusType: { state: "pre" } }] }] });
  expect(meetings.map((m) => m.id)).toEqual(["2", "1"]);
  expect(record(meetings, "257")).toEqual({ won: 1, drawn: 1, lost: 0 });
  expect(record(meetings, "261")).toEqual({ won: 0, drawn: 1, lost: 1 });
});

test("a shared result gives the score, the competition and each side's scorers", () => {
  const match = { ...game("Rangers", 2, "Dundee", 1, "finished"), competition: "Scottish Premiership" };
  const text = shareText(match, [
    { id: "1", minute: "12'", kind: "Goal", player: "Tavernier", home: true },
    { id: "2", minute: "50'", kind: "Yellow Card", player: "Souttar", home: true },
    { id: "3", minute: "70'", kind: "Own Goal", player: "Butland", home: false },
    { id: "4", minute: "88'", kind: "Goal - Header", player: "Dessers", home: true },
  ]);
  expect(text.split("\n")).toEqual(["Full time: Rangers 2–1 Dundee", "Scottish Premiership, 30 Dec 2026", "Rangers: Tavernier 12', Dessers 88'", "Dundee: Butland 70' (og)"]);
});

const person = (name: string, position: string) =>
  `<td> <table class="inline-table"> <tr> <td rowspan="2"> <img data-src="https://img.a.transfermarkt.technology/portrait/medium/1-1.jpg" /> </td> <td class="hauptlink"> <a title="${name}" href="/x/profil/spieler/1">${name}</a> </td> </tr> <tr> <td>${position}</td> </tr> </table> </td>`;

test("injuries and suspensions are read with the reason and the expected return", () => {
  const out = (name: string, reason: string, back: string) =>
    `<tr class="odd">${person(name, "Centre-Back")}<td class="zentriert">30</td><td class="links hauptlink img-vat">${reason}</td><td class="zentriert">03/08/2026</td><td class="zentriert">${back}</td><td class="zentriert"><a href="/x">4</a></td></tr>`;
  const html = `<table class="items"><tbody><tr><td class="extrarow bg_blau_20 hauptlink" colspan="6">Injuries</td></tr>${out("John Souttar", "torn thigh muscle", "05/01/2027")}<tr><td class="extrarow bg_blau_20 hauptlink" colspan="6">Suspensions</td></tr>${out("Nico Raskin", "Red card suspension", "")}</tbody></table><div class="keys"></div><table class="items"><tr class="odd">${person("Not Out", "Left-Back")}</tr></table>`;
  const list = parseAbsences(html);
  expect(list.map((a) => [a.name, a.kind, a.reason, a.back, a.missed])).toEqual([
    ["John Souttar", "injury", "Torn thigh muscle", "2027-01-05", 4],
    ["Nico Raskin", "suspension", "Red card suspension", undefined, 4],
  ]);
  expect(backWords(list[0]!)).toBe("Back about 5 Jan");
  expect(backWords(list[1]!)).toBe("No return date");
});

test("signings and departures are read, leaving out players only returning from a loan", () => {
  const move = (name: string, club: string, fee: string) =>
    `<tr class="odd"> <td class="bg_Sturm">&nbsp;</td>${person(name, "Centre-Forward")}<td class="zentriert">22</td><td class="zentriert"><img title="Venezuela" /></td><td><table class="inline-table"> <tr> <td rowspan="2"> <a title="${club}" href="/c/startseite/verein/1"><img /></a> </td> <td class="hauptlink"> <a title="${club}" href="/c/startseite/verein/1">Short</a> </td> </tr> <tr> <td> MLS </td> </tr> </table> </td><td class="rechts hauptlink"><a href="/j">${fee}</a></td></tr>`;
  const html = `<h2 class="x"> Arrivals </h2><table class="items">${move("Kevin Kelsy", "Portland Timbers", "€10.75M")}${move("Back Again", "Hull City", "End of loan")}</table><h2 class="x"> Departures </h2><table class="items">${move("Jack Butland", "Hull City", "free transfer")}</table><h2>Transfer record</h2>`;
  const moves = parseMoves(html);
  expect(moves.in).toEqual([{ name: "Kevin Kelsy", position: "Centre-Forward", photo: "https://img.a.transfermarkt.technology/portrait/medium/1-1.jpg", age: 22, club: "Portland Timbers", terms: "€10.75M" }]);
  expect(moves.out.map((m) => [m.name, m.club, m.terms])).toEqual([["Jack Butland", "Hull City", "free transfer"]]);
});

test("the same player is recognised across sources, and the season turns over in July", () => {
  expect(samePlayer("Aarón Anselmino", "Aaron Anselmino")).toBe(true);
  expect(samePlayer("J. Souttar", "John Souttar")).toBe(true);
  expect(samePlayer("Reece James", "Lauren James")).toBe(false);
  expect(seasonYear(new Date("2026-12-29T12:00:00Z"))).toBe(2026);
  expect(seasonYear(new Date("2027-03-01T12:00:00Z"))).toBe(2026);
});

test("a club's league is the competition it plays most that is not a cup", () => {
  const event = (slug: string, isTournament: boolean) => ({ league: { slug, abbreviation: slug, isTournament } });
  expect(homeLeague({ events: [event("eng.fa", true), event("eng.1", false), event("eng.1", false), event("uefa.champions", true)] })?.slug).toBe("eng.1");
  expect(homeLeague({ events: [event("eng.fa", true)] })).toBeUndefined();
});

test("a second source adds the injured and doubtful players the first one misses, and never those who left", () => {
  const element = (first: string, second: string, web: string, status: string, news: string, chance: number | null, team = 7) => ({
    first_name: first, second_name: second, web_name: web, status, news, chance_of_playing_next_round: chance, team,
  });
  const notes = fitnessNotes(
    {
      teams: [{ id: 7, name: "Chelsea" }, { id: 8, name: "Arsenal" }],
      elements: [
        element("Reece", "James", "James", "i", "Knee injury - Unknown return date", 0),
        element("Marco", "Palestra", "Palestra", "i", "Unspecified injury - Expected back 10 Jan", 0),
        element("João Pedro", "Junqueira de Jesus", "João Pedro", "d", "Knee injury - 75% chance of playing", 75),
        element("Trevoh", "Chalobah", "Chalobah", "u", "Has joined Como permanently", 0),
        element("Cole", "Palmer", "Palmer", "a", "", null),
        element("Bukayo", "Saka", "Saka", "i", "Hamstring injury", 0, 8),
      ],
    },
    "Chelsea",
  );
  const second = parseFitness(notes, new Date("2026-12-29T12:00:00Z"));
  expect(second.map((a) => [a.name, a.kind, a.reason, a.back])).toEqual([
    ["Reece James", "injury", "Knee injury", undefined],
    ["Marco Palestra", "injury", "Unspecified injury", "2027-01-10"],
    ["João Pedro", "doubt", "Knee injury", undefined],
  ]);
  const first = [{ name: "Reece James", kind: "injury" as const, reason: "Knee surgery", back: "2027-01-01" }];
  const merged = mergeAbsences(first, second);
  expect(merged.map((a) => [a.name, a.reason])).toEqual([["Reece James", "Knee surgery"], ["Marco Palestra", "Unspecified injury"], ["João Pedro", "Knee injury"]]);
  expect(backWords(merged[2]!)).toBe("75% chance of playing");
});

test("transfer fees are said in pounds, never euros", () => {
  expect(inPounds("€10.00M", 0.8)).toBe("£8M");
  expect(inPounds("€10.75M", 0.8)).toBe("£8.6M");
  expect(inPounds("€200.0K", 0.8)).toBe("£160K");
  expect(inPounds("Loan fee: €1.30M", 0.8)).toBe("Loan fee: £1M");
  expect(inPounds("€999K", 0.85)).toBe("£849K");
  expect(inPounds("free transfer", 0.8)).toBe("free transfer");
  expect(inPounds("€138.00M", 0.83415)).not.toContain("€");
});

test("a player on the injuries list is never called available on his own page", () => {
  const list = [{ name: "Youssef Chermiti", kind: "injury" as const, reason: "Cruciate ligament tear" }];
  expect(fitnessWords("Youssef Chermiti", false, list)).toBe("Injured. Cruciate ligament tear. No return date");
  expect(fitnessWords("Nicolas Raskin", false, list)).toBe("Available");
  expect(fitnessWords("Nicolas Raskin", false, undefined)).toBe("Checking");
  expect(fitnessWords("Nicolas Raskin", true, [])).toBe("Injured");
});

test("classic moments hold hours of viewing for each club, each video listed once", () => {
  for (const club of ["rangers", "chelsea"] as const) {
    const list = classics[club];
    expect(classicHours(list)).toBeGreaterThanOrEqual(30);
    expect(list.length).toBeGreaterThanOrEqual(80);
    expect(new Set(list.map((c) => c.id)).size).toBe(list.length);
    expect(new Set(list.map((c) => c.video)).size).toBe(list.length);
    expect(featured[club].every((id) => list.some((c) => c.id === id))).toBe(true);
  }
});

test("a whole match is never swapped for a short clip when YouTube is asked again", () => {
  const match = classics.rangers.find((c) => c.id === "r-fm-1972")!;
  const clip = { id: "a", title: "Rangers v Dynamo Moscow 1972", channel: "x", seconds: 120 };
  const full = { id: "b", title: "Rangers v Dynamo Moscow 1972 full game", channel: "x", seconds: 95 * 60 };
  expect(pickClassic([clip, full], match.must, classicFloor(match))?.id).toBe("b");
});
