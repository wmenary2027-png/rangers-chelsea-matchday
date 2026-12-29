import type { ClubKey } from "./football";

export interface ClubHistory {
  founded: number;
  ground: string;
  groundSince: number;
  nickname: string;
  intro: string;
  honours: { name: string; count: number; latest: string }[];
  moments: { year: string; text: string }[];
  /** Honours are a written record, not live data: the month they were last checked. */
  checked: string;
}

export const histories: Record<ClubKey, ClubHistory> = {
  rangers: {
    founded: 1872,
    ground: "Ibrox Stadium, Glasgow",
    groundSince: 1899,
    nickname: "The Gers, the Light Blues",
    intro:
      "Formed by four young men who met on Glasgow Green, Rangers became one of the most decorated clubs in world football, with more top-flight league titles than almost any other.",
    honours: [
      { name: "Scottish league titles", count: 55, latest: "2020–21" },
      { name: "Scottish Cups", count: 34, latest: "2021–22" },
      { name: "Scottish League Cups", count: 29, latest: "2026–27" },
      { name: "European Cup Winners' Cup", count: 1, latest: "1971–72" },
    ],
    moments: [
      { year: "1872", text: "Founded by Moses and Peter McNeil, Peter Campbell and William McBeath." },
      { year: "1891", text: "Shared the first Scottish league championship with Dumbarton." },
      { year: "1899", text: "Won all 18 league matches of the season, then moved into the present Ibrox." },
      { year: "1929", text: "The red-brick Main Stand, designed by Archibald Leitch, opened." },
      { year: "1972", text: "Beat Dynamo Moscow 3–2 in Barcelona to win the European Cup Winners' Cup." },
      { year: "1997", text: "Completed nine league titles in a row." },
      { year: "2008", text: "Reached the UEFA Cup final in Manchester." },
      { year: "2012", text: "Began again in the fourth tier, and climbed back to the top flight by 2016." },
      { year: "2021", text: "Won a 55th title without losing a league match, under Steven Gerrard." },
      { year: "2022", text: "Reached the Europa League final in Seville and lifted the Scottish Cup." },
      { year: "2026", text: "Won a 29th League Cup, a record for the competition." },
    ],
    checked: "December 2026",
  },
  chelsea: {
    founded: 1905,
    ground: "Stamford Bridge, London",
    groundSince: 1905,
    nickname: "The Blues",
    intro:
      "Founded to give Stamford Bridge a team to play in it, Chelsea grew into the first club to win all four of UEFA's main club competitions.",
    honours: [
      { name: "League titles", count: 6, latest: "2016–17" },
      { name: "FA Cups", count: 8, latest: "2017–18" },
      { name: "League Cups", count: 5, latest: "2014–15" },
      { name: "Champions Leagues", count: 2, latest: "2020–21" },
      { name: "Europa Leagues", count: 2, latest: "2018–19" },
      { name: "Cup Winners' Cups", count: 2, latest: "1997–98" },
      { name: "Conference League", count: 1, latest: "2024–25" },
      { name: "Club World Cups", count: 2, latest: "2025" },
    ],
    moments: [
      { year: "1905", text: "Founded by Gus Mears at the Rising Sun pub, opposite Stamford Bridge." },
      { year: "1955", text: "Won a first league championship under Ted Drake." },
      { year: "1970", text: "Won a first FA Cup, beating Leeds United in a replay at Old Trafford." },
      { year: "1971", text: "Beat Real Madrid in Athens to win the European Cup Winners' Cup." },
      { year: "1997", text: "Won the FA Cup, the club's first major trophy in 26 years." },
      { year: "2003", text: "Bought by Roman Abramovich." },
      { year: "2005", text: "Champions of England for the first time in 50 years, under José Mourinho." },
      { year: "2012", text: "Beat Bayern Munich on penalties in Munich to win the Champions League." },
      { year: "2021", text: "Won a second Champions League, beating Manchester City 1–0 in Porto." },
      { year: "2022", text: "Sold to a group led by Todd Boehly and Clearlake Capital." },
      { year: "2025", text: "Won the Conference League and the Club World Cup." },
    ],
    checked: "December 2026",
  },
};
