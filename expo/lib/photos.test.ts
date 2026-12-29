import { expect, test } from "bun:test";

import { sportsDbPhoto, squadLinkFor, squadLinks, wikipediaPhotos, wikipediaTitles } from "./photos";

const souttar = { id: "1", name: "John Souttar", born: "1996-09-25T00:00Z" };
const kelly = { id: "2", name: "Liam Kelly", born: "1996-01-23T00:00Z" };

test("a player's picture is taken from his own Wikipedia page, by any of its likely names", () => {
  expect(wikipediaTitles(kelly)).toEqual(["Liam Kelly", "Liam Kelly (footballer)", "Liam Kelly (footballer, born 1996)"]);
  const photos = wikipediaPhotos(
    {
      query: {
        redirects: [{ from: "Liam Kelly (footballer, born 1996)", to: "Liam Kelly (footballer, born January 1996)" }],
        pages: [
          { title: "John Souttar", description: "Scottish footballer (born 1996)", thumbnail: { source: "souttar.jpg" } },
          { title: "Liam Kelly", description: "Topics referred to by the same term" },
          { title: "Liam Kelly (footballer, born January 1996)", description: "Scottish footballer", thumbnail: { source: "kelly.jpg" } },
        ],
      },
    },
    [souttar, kelly],
  );
  expect(photos).toEqual({ "1": "souttar.jpg", "2": "kelly.jpg" });
});

test("a namesake's picture is never shown", () => {
  const pages = [
    { title: "John Souttar", description: "Australian politician", thumbnail: { source: "politician.jpg" } },
    { title: "Liam Kelly", description: "Irish footballer (born 1975)", thumbnail: { source: "older.jpg" } },
  ];
  expect(wikipediaPhotos({ query: { pages } }, [souttar, kelly])).toEqual({});
});

test("TheSportsDB's picture is used when the player is at the club", () => {
  const player = (strTeam: string, strCutout: string) => ({ strSport: "Soccer", strTeam, strCutout });
  expect(sportsDbPhoto({ player: [player("Reading", "a.png"), player("Rangers", "b.png")] }, "Rangers")).toBe("b.png/small");
  expect(sportsDbPhoto({ player: [player("Reading", "a.png"), player("Leeds", "c.png")] }, "Rangers")).toBeUndefined();
  expect(sportsDbPhoto({ player: null }, "Rangers")).toBeUndefined();
  // A lone namesake at another club is only him when the birthdays match.
  const elsewhere = { strSport: "Soccer", strTeam: "Southport", strThumb: "d.jpg", dateBorn: "2001-12-13" };
  expect(sportsDbPhoto({ player: [elsewhere] }, "Rangers", "2001-12-13T00:00Z")).toBe("d.jpg/small");
  expect(sportsDbPhoto({ player: [elsewhere] }, "Rangers", "1999-01-01T00:00Z")).toBeUndefined();
  expect(sportsDbPhoto({ player: [elsewhere] }, "Rangers")).toBeUndefined();
});

test("the club's own squad list names each player's page, whatever the feed calls him", () => {
  const links = squadLinks(`
{{fs player|no=1|nat=SCO|pos=GK|name=[[Liam Kelly (footballer, born January 1996)|Liam Kelly]]}}
{{Fs player|no=8|nat=ENG|pos=MF|name=[[Dan Neil]]}}
{{fs player|no=14|nat=NGA|pos=MF|name=[[Tochi Chukwuani]]|other=on loan}}`);
  expect(links.map((l) => l.title)).toEqual(["Liam Kelly (footballer, born January 1996)", "Dan Neil", "Tochi Chukwuani"]);
  const neil = { id: "3", name: "Daniel Neil", number: "8" };
  expect(squadLinkFor(neil, links)?.title).toBe("Dan Neil");
  expect(squadLinkFor({ id: "4", name: "Tochi Phil Chukwuani", number: "99" }, links)?.title).toBe("Tochi Chukwuani");
  expect(squadLinkFor({ id: "5", name: "Somebody Else", number: "8" }, links)).toBeUndefined();
  expect(wikipediaTitles(neil, links)[0]).toBe("Dan Neil");
});
