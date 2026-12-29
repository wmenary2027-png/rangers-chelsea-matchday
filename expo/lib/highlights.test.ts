import { expect, test } from "bun:test";

import type { Match } from "./football";
import { highlightsQuery, parseVideos, pickHighlight, publishedAge, type Video } from "./highlights";

const now = new Date("2026-12-29T10:00:00Z").getTime();
const match: Match = {
  id: "1",
  date: "2026-12-26T15:00:00Z",
  competition: "Scottish Premiership",
  state: "finished",
  home: { id: "2", name: "Kilmarnock", score: 1 },
  away: { id: "257", name: "Rangers", score: 4 },
  atHome: false,
};
const video = (v: Partial<Video>): Video => ({ id: "x", title: "", channel: "", ...v });

test("the search names both clubs and the score", () => {
  expect(highlightsQuery(match)).toBe("Kilmarnock 1-4 Rangers highlights");
});

test("the match's own highlights are chosen over other videos about the two clubs", () => {
  const picked = pickHighlight(
    match,
    [
      video({ id: "preview", title: "Kilmarnock v Rangers | Match Preview", age: [3, 4] }),
      video({ id: "old", title: "Kilmarnock 1-4 Rangers | HIGHLIGHTS", channel: "SPFL", age: [365, 730] }),
      video({ id: "other", title: "Kilmarnock 0-2 Rangers | HIGHLIGHTS", channel: "SPFL", age: [2, 3] }),
      video({ id: "full", title: "Kilmarnock 1-4 Rangers | Full match and highlights", age: [2, 3], seconds: 6000 }),
      video({ id: "fan", title: "Rangers hammer Kilmarnock 4-1 highlights", channel: "A fan", age: [2, 3], seconds: 300 }),
      video({ id: "right", title: "Kilmarnock 1-4 Rangers | HIGHLIGHTS | William Hill Premiership", channel: "SPFL", age: [2, 3], seconds: 380 }),
    ],
    now,
  );
  expect(picked?.id).toBe("right");
});

test("with nothing that can be trusted, no video is chosen", () => {
  expect(pickHighlight(match, [video({ title: "Celtic 2-0 Hearts | HIGHLIGHTS", age: [2, 3] })], now)).toBeUndefined();
  expect(pickHighlight(match, [], now)).toBeUndefined();
});

test("a club is recognised by its short name", () => {
  const derby = { ...match, home: { id: "1", name: "Man City", score: 3 }, away: { id: "363", name: "Chelsea", score: 3 } };
  expect(pickHighlight(derby, [video({ id: "a", title: "HIGHLIGHTS | Man City 3-3 Chelsea", age: [2, 3] })], now)?.id).toBe("a");
});

test("YouTube's answer is read in either of its shapes", () => {
  const videos = parseVideos({
    a: [{ videoRenderer: { videoId: "one", title: { runs: [{ text: "A" }] }, ownerText: { runs: [{ text: "SPFL" }] }, publishedTimeText: { simpleText: "3 weeks ago" }, lengthText: { simpleText: "6:23" } } }],
    b: { videoWithContextRenderer: { videoId: "two", headline: { runs: [{ text: "B" }] }, shortBylineText: { runs: [{ text: "Sky" }] } } },
  });
  expect(videos).toEqual([
    { id: "one", title: "A", channel: "SPFL", age: [21, 28], seconds: 383 },
    { id: "two", title: "B", channel: "Sky", age: undefined, seconds: undefined },
  ]);
  expect(publishedAge("Streamed 5 hours ago")).toEqual([0, 1]);
});

test("an official channel's video wins over a fan's, even when it spells the club out in full", () => {
  const hearts = { ...match, home: { id: "257", name: "Rangers", score: 4 }, away: { id: "9", name: "Hearts", score: 1 } };
  const picked = pickHighlight(
    hearts,
    [
      video({ id: "fan", title: "Rangers Batter Hearts! | Rangers 4-1 Hearts | SPFL Highlights", channel: "VYRO Sports Football", age: [2, 3] }),
      video({ id: "spfl", title: "Rangers 4-1 Heart of Midlothian | HIGHLIGHTS | William Hill Premiership", channel: "SPFL", age: [2, 3] }),
    ],
    now,
  );
  expect(picked?.id).toBe("spfl");
});
