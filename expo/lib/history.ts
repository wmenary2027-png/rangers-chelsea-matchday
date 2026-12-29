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
      { year: "1872", text: "Founded by Moses and Peter McNeil, Peter Campbell and William McBeath, who played their first match on Glasgow Green." },
      { year: "1877", text: "Reached a first Scottish Cup final, losing to Vale of Leven after two replays." },
      { year: "1888", text: "Met Celtic for the first time, in a friendly that Celtic won 5–2." },
      { year: "1890", text: "One of the founder members of the Scottish Football League." },
      { year: "1891", text: "Shared the first Scottish league championship with Dumbarton." },
      { year: "1894", text: "Won the Scottish Cup for the first time, beating Celtic 3–1 in the final." },
      { year: "1899", text: "Won all 18 league matches of the season, then moved into the present Ibrox." },
      { year: "1902", text: "Twenty-five people died when part of a stand collapsed at Ibrox during a Scotland v England match." },
      { year: "1920", text: "Bill Struth took charge after William Wilton drowned. He stayed for 34 years and won 18 league titles." },
      { year: "1928", text: "Beat Celtic 4–0 to end a 25-year wait for the Scottish Cup, and completed a first league and cup double." },
      { year: "1929", text: "The red-brick Main Stand, designed by Archibald Leitch, opened." },
      { year: "1939", text: "A crowd of 118,567 watched the New Year match with Celtic at Ibrox, still a record for a league match in Britain." },
      { year: "1949", text: "Won the league, the Scottish Cup and the League Cup in one season: the first treble in Scotland." },
      { year: "1961", text: "Became the first British club to reach a European final, losing the Cup Winners' Cup final to Fiorentina." },
      { year: "1964", text: "Won a second treble, under Scot Symon." },
      { year: "1967", text: "Lost the Cup Winners' Cup final to Bayern Munich in Nuremberg after extra time." },
      { year: "1971", text: "Sixty-six supporters died in the crush on Stairway 13 at the end of the New Year match with Celtic." },
      { year: "1972", text: "Beat Dynamo Moscow 3–2 in Barcelona to win the European Cup Winners' Cup." },
      { year: "1976", text: "Won the treble under Jock Wallace, and did it again two years later." },
      { year: "1986", text: "Graeme Souness arrived as player-manager and brought leading English internationals north." },
      { year: "1989", text: "Won the first of nine league titles in a row, and signed Mo Johnston that summer." },
      { year: "1993", text: "Won the treble and went unbeaten through the first Champions League, one win short of the final." },
      { year: "1997", text: "Completed nine league titles in a row." },
      { year: "1999", text: "Won the treble in Dick Advocaat's first season, clinching the title at Celtic Park." },
      { year: "2003", text: "Won a seventh treble under Alex McLeish, taking the title on goal difference on the last day." },
      { year: "2005", text: "Won the title on the last day at Easter Road, when the trophy's helicopter turned round in mid-air." },
      { year: "2008", text: "Reached the UEFA Cup final in Manchester." },
      { year: "2011", text: "Won a third title in a row in Walter Smith's last season." },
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
      { year: "1905", text: "Founded by Gus Mears at the Rising Sun pub, opposite Stamford Bridge, and elected straight into the Football League." },
      { year: "1907", text: "Promoted to the First Division for the first time." },
      { year: "1915", text: "Reached a first FA Cup final, losing 3–0 to Sheffield United in the wartime 'Khaki Cup final'." },
      { year: "1935", text: "A crowd of 82,905 watched the match with Arsenal at Stamford Bridge, still the club's record." },
      { year: "1945", text: "Drew 3–3 with the touring Dynamo Moscow in front of a crowd put at 100,000." },
      { year: "1955", text: "Won a first league championship under Ted Drake." },
      { year: "1965", text: "Won the League Cup, the club's first cup, under Tommy Docherty." },
      { year: "1967", text: "Lost the first all-London FA Cup final to Tottenham Hotspur." },
      { year: "1970", text: "Won a first FA Cup, beating Leeds United in a replay at Old Trafford." },
      { year: "1971", text: "Beat Real Madrid in Athens to win the European Cup Winners' Cup." },
      { year: "1975", text: "Relegated, with the cost of a new East Stand leaving the club deep in debt." },
      { year: "1982", text: "Bought by Ken Bates for £1." },
      { year: "1984", text: "Promoted as Second Division champions, with Kerry Dixon's goals." },
      { year: "1989", text: "Won the Second Division with 99 points and returned to the top flight for good." },
      { year: "1996", text: "Ruud Gullit became player-manager. Vice-chairman Matthew Harding died in a helicopter crash that October." },
      { year: "1997", text: "Won the FA Cup, the club's first major trophy in 26 years." },
      { year: "1998", text: "Won the League Cup, the Cup Winners' Cup and the UEFA Super Cup under Gianluca Vialli." },
      { year: "2000", text: "Won the last FA Cup final at the old Wembley, and reached the Champions League quarter-finals at the first attempt." },
      { year: "2003", text: "Bought by Roman Abramovich." },
      { year: "2005", text: "Champions of England for the first time in 50 years, under José Mourinho." },
      { year: "2006", text: "Kept the title, the first back-to-back championships in the club's history." },
      { year: "2008", text: "Lost a first Champions League final to Manchester United on penalties in Moscow." },
      { year: "2010", text: "Won a first league and FA Cup double under Carlo Ancelotti, scoring 103 league goals." },
      { year: "2012", text: "Beat Bayern Munich on penalties in Munich to win the Champions League." },
      { year: "2013", text: "Won the Europa League in Amsterdam with a last-minute header from Branislav Ivanović." },
      { year: "2015", text: "Won the league and the League Cup in José Mourinho's second spell." },
      { year: "2017", text: "Champions under Antonio Conte, with 30 league wins." },
      { year: "2019", text: "Beat Arsenal 4–1 in Baku to win a second Europa League." },
      { year: "2021", text: "Won a second Champions League, beating Manchester City 1–0 in Porto." },
      { year: "2022", text: "Won the Club World Cup for the first time, then were sold to a group led by Todd Boehly and Clearlake Capital." },
      { year: "2025", text: "Won the Conference League and the Club World Cup." },
    ],
    checked: "December 2026",
  },
};
