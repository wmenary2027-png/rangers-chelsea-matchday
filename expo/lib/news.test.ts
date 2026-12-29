import { expect, test } from "bun:test";

import { parseBbc, parseEspnNews, parseRelayed } from "./news";

const item = (title: string, date: string, extra = "") => `<item>
  <title><![CDATA[${title}]]></title>
  <description><![CDATA[${title}]]></description>
  <link>https://www.bbc.co.uk/sport/articles/${title.length}?at_medium=RSS&amp;at_campaign=rss</link>
  <guid isPermaLink="false">g${title.length}</guid>
  <pubDate>${date}</pubDate>${extra}
</item>`;

test("BBC headlines come newest first with a clean link and a larger picture", () => {
  const xml = `<rss><channel>${item("Older &amp; wiser", "Sat, 26 Dec 2026 10:00:00 GMT")}${item(
    "Newest story",
    "Sun, 27 Dec 2026 13:23:22 GMT",
    '<media:thumbnail width="240" height="135" url="https://ichef.bbci.co.uk/ace/standard/240/a.jpg"/>',
  )}</channel></rss>`;
  const articles = parseBbc(xml);
  expect(articles.map((a) => a.title)).toEqual(["Newest story", "Older & wiser"]);
  expect(articles[0].url).toBe("https://www.bbc.co.uk/sport/articles/12");
  expect(articles[0].image).toBe("https://ichef.bbci.co.uk/ace/standard/624/a.jpg");
  // A description that only repeats the headline is not shown twice.
  expect(articles[0].summary).toBeUndefined();
});

test("a story without a link or a date is left out", () => {
  expect(parseBbc("<item><title>No link</title><pubDate>Sun, 27 Dec 2026 13:23:22 GMT</pubDate></item>")).toEqual([]);
  expect(parseEspnNews({ articles: [{ headline: "No link", published: "2026-12-27T10:00:00Z" }] })).toEqual([]);
  const ok = parseEspnNews({
    articles: [{ id: 5, headline: "Signed", description: "More", published: "2026-12-27T10:00:00Z", links: { web: { href: "https://www.espn.com/x" } } }],
  });
  expect(ok[0]).toMatchObject({ title: "Signed", summary: "More", source: "ESPN" });
});

test("relayed BBC headlines read the time as UTC", () => {
  const [a] = parseRelayed({
    items: [{ title: "Derby day", pubDate: "2026-12-27 13:23:22", link: "https://www.bbc.co.uk/sport/articles/x?at_medium=RSS", guid: "g", thumbnail: "", description: "Derby day" }],
  });
  expect(a).toMatchObject({ published: "2026-12-27T13:23:22.000Z", url: "https://www.bbc.co.uk/sport/articles/x", source: "BBC Sport" });
  expect(a.image).toBeUndefined();
});
