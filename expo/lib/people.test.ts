import { expect, test } from "bun:test";

import { classics } from "./classics";
import { pickClassic } from "./highlights";
import { managers, parsePortraits, tenure, topScorers } from "./people";

test("each club's managers run from the present one back to the first, and the scorers from the most goals down", () => {
  for (const club of ["rangers", "chelsea"] as const) {
    const list = managers[club];
    expect(list[0].until).toBeUndefined();
    for (let i = 1; i < list.length; i++) expect(list[i].since).toBeLessThanOrEqual(list[i - 1].since);
    const goals = topScorers[club].map((s) => s.goals);
    expect(goals).toEqual([...goals].sort((a, b) => b - a));
    expect(topScorers[club]).toHaveLength(10);
  }
  expect(managers.rangers.at(-1)?.name).toBe("William Wilton");
  expect(managers.chelsea.at(-1)?.name).toBe("John Tait Robertson");
});

test("a manager's years read as a span, a single year, or since", () => {
  expect(tenure({ name: "", title: "", since: 1991, until: 1998, caretaker: false, won: [] })).toBe("1991–1998");
  expect(tenure({ name: "", title: "", since: 2017, until: 2017, caretaker: true, won: [] })).toBe("2017");
  expect(tenure({ name: "", title: "", since: 2026, caretaker: false, won: [] })).toBe("Since 2026");
});

test("a picture is matched to the page name asked for, through a redirect", () => {
  const json = {
    query: {
      redirects: [{ from: "Jock Wallace, Jr.", to: "Jock Wallace Jr." }],
      pages: [{ title: "Jock Wallace Jr.", thumbnail: { source: "https://upload.wikimedia.org/a.jpg" } }, { title: "Scot Symon" }],
    },
  };
  expect(parsePortraits(json, ["Jock Wallace, Jr.", "Scot Symon"])).toEqual({ "Jock Wallace, Jr.": "https://upload.wikimedia.org/a.jpg" });
});

test("a classic moment's video must name the moment and be real footage", () => {
  const video = (id: string, title: string, seconds = 120) => ({ id, title, channel: "", seconds });
  const helicopter = classics.rangers.find((c) => c.id === "r-2005");
  expect(helicopter).toBeDefined();
  const picked = pickClassic(
    [video("a", "Fans REACTION to Helicopter Sunday"), video("b", "Rangers v Hibs full match", 6000), video("c", "Helicopter Sunday | 22nd May 2005")],
    helicopter?.must ?? [],
  );
  expect(picked?.id).toBe("c");
});
