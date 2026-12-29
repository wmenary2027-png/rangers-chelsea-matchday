import { expect, test } from "bun:test";

import type { Match } from "./football";
import { broadcasters, channelsFor, parseTv } from "./tv";

const page = `<div class="fixture-group"><div class="fixture-date">Wednesday 30th December 2026</div>
<div class="fixture"><div class="fixture__time">19:45</div><div class="fixture__teams">Carrick Rangers v Glentoran </div><div class="fixture__channel"><span class="channel-pill" style="x">BBC iPlayer</span></div></div>
<div class="fixture"><div class="fixture__time">20:00</div><div class="fixture__teams">Ipswich Town v Chelsea </div><div class="fixture__channel"><span class="channel-pill" style="x">Sky Sports Main Event</span><span class="channel-pill" style="x">Sky Sports Football</span><span class="channel-pill">Obscure TV</span></div></div></div>`;

const match = (home: string, away: string): Match => ({
  id: "1", date: "2026-12-30T20:00:00Z", competition: "Premier League", state: "scheduled", atHome: false,
  home: { id: "1", name: home }, away: { id: "2", name: away },
});

test("a match's UK channels are found by its day and both teams", () => {
  const listings = parseTv(page);
  expect(listings).toHaveLength(2);
  expect(channelsFor(match("Ipswich", "Chelsea"), listings)).toEqual(["Sky Sports Main Event", "Sky Sports Football", "Obscure TV"]);
});

test("a namesake club's listing is not taken for the followed club's match, nor another day's", () => {
  const listings = parseTv(page);
  expect(channelsFor(match("Rangers", "Glentoran"), listings)).toEqual([]);
  expect(channelsFor({ ...match("Ipswich", "Chelsea"), date: "2027-01-02T15:00:00Z" }, listings)).toEqual([]);
});

test("channels are grouped under their broadcaster, with its own site to watch on", () => {
  expect(broadcasters(["Sky Sports Main Event", "Sky Sports Football", "Obscure TV"])).toEqual([
    { name: "Sky Sports", channels: ["Sky Sports Main Event", "Sky Sports Football"], url: "https://www.skysports.com/watch" },
    { name: "Obscure TV", channels: ["Obscure TV"], url: undefined },
  ]);
});
