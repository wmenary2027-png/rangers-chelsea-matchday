import { expect, test } from "bun:test";

import { apiUrl, carrying, fromLink, normalServer, parseCategories, parseChannels, parseLogin, searchChannels, streamUrl, unprotected } from "./xtream";

const account = { server: "https://tv.example.com:8443", username: "will", password: "p@ss word" };

test("the provider's address is read from a bare host or a whole playlist link", () => {
  expect(normalServer(" tv.example.com:8080/ ")).toBe("http://tv.example.com:8080");
  expect(normalServer("https://tv.example.com/player_api.php?username=a&password=b")).toBe("https://tv.example.com");
  expect(fromLink("http://tv.example.com:80/get.php?username=will&password=abc123&type=m3u_plus")).toEqual({ server: "http://tv.example.com:80", username: "will", password: "abc123" });
  expect(fromLink("tv.example.com")).toEqual({});
  expect(unprotected("http://tv.example.com")).toBe(true);
  expect(unprotected(account.server)).toBe(false);
});

test("the sign-in and each channel are asked for with the details escaped", () => {
  expect(apiUrl(account, "get_live_streams")).toBe("https://tv.example.com:8443/player_api.php?username=will&password=p%40ss%20word&action=get_live_streams");
  expect(streamUrl(account, "4412")).toBe("https://tv.example.com:8443/live/will/p%40ss%20word/4412.m3u8");
  expect(streamUrl(account, "4412", "ts")).toEndWith("/4412.ts");
});

test("a refused or lapsed subscription is not signed in", () => {
  expect(parseLogin({ user_info: { auth: 1, status: "Active", exp_date: "1800000000" } })).toEqual({ ok: true, expires: 1_800_000_000_000 });
  expect(parseLogin({ user_info: { auth: 0 } }).ok).toBe(false);
  expect(parseLogin({ user_info: { auth: 1, status: "Expired" } })).toMatchObject({ ok: false, message: "The provider says this subscription is expired." });
  expect(parseLogin("<html>").ok).toBe(false);
});

const channels = parseChannels([
  { stream_id: 1, name: "UK: Sky Sports Football HD", category_id: "5", stream_icon: "https://img.example.com/a.png", stream_type: "live" },
  { stream_id: 2, name: "UK: Sky Sports F1", category_id: "5", stream_icon: "" },
  { stream_id: 3, name: "UK: Sky Sports Cricket FHD", category_id: "5" },
  { stream_id: 4, name: "BBC One Scotland", category_id: "9" },
  { stream_id: 5, name: "A film", category_id: "9", stream_type: "movie" },
  { name: "No number" },
]);

test("channels and their groups are read, without films or empty groups", () => {
  expect(channels.map((c) => c.id)).toEqual(["1", "2", "3", "4"]);
  expect(channels[0]).toEqual({ id: "1", name: "UK: Sky Sports Football HD", category: "5", logo: "https://img.example.com/a.png" });
  expect(parseCategories([{ category_id: "5", category_name: "UK Sport" }, { category_id: "7", category_name: "Empty" }, { category_id: "9", category_name: "UK General" }], channels)).toEqual([
    { id: "5", name: "UK Sport", count: 3 },
    { id: "9", name: "UK General", count: 1 },
  ]);
});

test("a search needs every word, and a listed channel is matched by its whole name", () => {
  expect(searchChannels(channels, "sky cricket").map((c) => c.id)).toEqual(["3"]);
  expect(searchChannels(channels, "  ")).toEqual([]);
  expect(carrying(channels, ["Sky Sports Cricket", "Sky Sports TBC"]).map((c) => c.id)).toEqual(["3"]);
  expect(carrying(channels, ["Sky Sports F"]).map((c) => c.id)).toEqual([]);
});
