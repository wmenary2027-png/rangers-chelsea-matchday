import { expect, test } from "bun:test";

import { newMoments, updateHonours } from "./honours";

const page = (leagueCups: string, seasons: string) => `
==Honours==
{| class="wikitable"
|-
| rowspan="7" |'''Domestic'''
! scope=col| [[List of Scottish football champions|Scottish League Championship]]
|'''55'''
|
[[1890–91 Scottish Football League|1890–91]], [[2020–21 Scottish Premiership|2020–21]]
|-
! scope=col| [[Scottish Championship|Scottish second-tier League Championship]]
|'''1'''
|[[2015–16 Scottish Championship|2015–16]]
|-
! scope=col| [[Scottish League Cup]]
|style="background-color:gold"|'''${leagueCups}'''
|
[[1946–47 Scottish League Cup|1946–47]], ${seasons}<ref name="records" />
|}

==Players==
`;

test("a new trophy on the club's page raises the count and the most recent season", () => {
  const honours = updateHonours("rangers", page("30", "[[2026–27 Scottish League Cup|2026–27]], [[2027–28 Scottish League Cup|2027–28]]"));
  const cups = honours.find((h) => h.name === "Scottish League Cups");
  expect(cups).toEqual({ name: "Scottish League Cups", count: 30, latest: "2027–28" });
  expect(honours.find((h) => h.name === "Scottish league titles")?.count).toBe(55);
  expect(newMoments("rangers", honours).map((m) => m.year)).toEqual(["2028"]);
});

test("a count lower than the written record, or wildly higher, is not believed", () => {
  for (const wrong of ["3", "290"]) {
    const cups = updateHonours("rangers", page(wrong, "[[2026–27 Scottish League Cup|2026–27]]")).find((h) => h.name === "Scottish League Cups");
    expect(cups?.count).toBe(29);
  }
});

test("a page with no honours table leaves the written record as it is", () => {
  expect(updateHonours("chelsea", "nothing here").map((h) => h.count)).toEqual([6, 8, 5, 2, 2, 2, 1, 2]);
});
