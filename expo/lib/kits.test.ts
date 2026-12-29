import { expect, test } from "bun:test";

import { founded, kitArtwork, kitsUrls, parseKits, parseSeasons, seasonLabel, seasonStart } from "./kits";

const box = `{{Infobox football club season
| club = [[Rangers F.C.|Rangers]]
| pattern_la1 = _rangers2627h
| pattern_b1 = _rangers2627h
| pattern_ra1 = _rangers2627h
| pattern_sh1 = _rangers2627h
| pattern_so1 = _redtop
| leftarm1 = 0000ff
| body1 = 0000ff
| rightarm1 = 0000ff
| shorts1 = ffffff
| socks1 = 000000
| pattern_la2   =
| pattern_b2    =_rangers1213a
| pattern_ra2   =
| pattern_so2   =_bluetop
| leftarm2      =
| body2         =
| rightarm2     =
| shorts2       = 0000FF
| socks2        = ffffff
}}`;

test("a season page gives the home and away kits, and leaves out a third kit it does not have", () => {
  const kits = parseKits(box);
  expect(kits.map((k) => k.name)).toEqual(["Home", "Away"]);
  expect(kits[0].colors.body).toBe("#0000ff");
  expect(kits[0].patterns.socks).toBe("_redtop");
  expect(kits[1].colors.body).toBe("#ffffff");
  expect(kits[1].patterns.left_arm).toBe("");
  expect(kits[1].patterns.body).toBe("_rangers1213a");
});

test("seasons run newest first and pages without kits are skipped", () => {
  const page = (title: string, content: string) => ({ title, revisions: [{ slots: { main: { content } } }] });
  const seasons = parseSeasons({
    query: {
      pages: [
        page("2024–25 Rangers F.C. season", box),
        { title: "2027–28 Rangers F.C. season", missing: true },
        page("2026–27 Rangers F.C. season", box),
        page("1999–2000 Rangers F.C. season", "{{Infobox}}"),
      ],
    },
  });
  expect(seasons.map((s) => s.season)).toEqual(["2026–27", "2024–25"]);
});

test("the season moves on by itself each summer", () => {
  expect(seasonLabel(1999)).toBe("1999–2000");
  expect(seasonStart(new Date(2026, 11, 29).getTime())).toBe(2026);
  expect(seasonStart(new Date(2027, 4, 30).getTime())).toBe(2026);
  expect(seasonStart(new Date(2027, 6, 1).getTime())).toBe(2027);
  const urls = kitsUrls("chelsea", new Date(2027, 6, 1).getTime()).map(decodeURIComponent);
  expect(urls[0]).toContain("titles=2027–28 Chelsea F.C. season|2026–27 Chelsea");
  // Back to the club's first season, 1905–06.
  expect(founded.chelsea).toBe(1905);
  expect(urls.at(-1)).toContain("1905–06 Chelsea F.C. season");
  expect(urls.at(-1)).not.toContain("1904–05");
  expect(kitsUrls("rangers", new Date(2027, 6, 1).getTime()).map(decodeURIComponent).at(-1)).toContain("1872–73 Rangers F.C. season");
});

test("a part with artwork uses it, and a plain part uses the outline", () => {
  expect(kitArtwork("body", "_chelsea2425home")).toContain("Kit_body_chelsea2425home.png");
  expect(kitArtwork("socks", "")).toContain("Kit_socks_long.svg");
});
