// The people in each club's history: every manager with what he won, and the all-time leading scorers.
// Written from the clubs' lists on Wikipedia (managers, records and statistics), checked 29 December 2026.
// No react-native imports: tested with bun.
import type { ClubKey } from "./football";

export interface Manager {
  name: string;
  /** His page on Wikipedia, where his picture is looked up. */
  title: string;
  since: number;
  /** Missing while he is in charge. */
  until?: number;
  /** In charge for a short spell between managers. */
  caretaker: boolean;
  won: string[];
}

export interface Scorer {
  name: string;
  title: string;
  years: string;
  /** Goals in competitive matches. */
  goals: number;
}

/** Every manager, the present one first. */
export const managers: Record<ClubKey, Manager[]> = {
  rangers: [
    { name: "Derek McInnes", title: "Derek McInnes", since: 2026, caretaker: false, won: [] },
    { name: "Danny Röhl", title: "Danny Röhl", since: 2025, until: 2026, caretaker: false, won: [] },
    { name: "Steven Smith", title: "Steven Smith (footballer, born 1985)", since: 2025, until: 2025, caretaker: true, won: [] },
    { name: "Russell Martin", title: "Russell Martin (footballer)", since: 2025, until: 2025, caretaker: false, won: [] },
    { name: "Barry Ferguson", title: "Barry Ferguson", since: 2025, until: 2025, caretaker: true, won: [] },
    { name: "Philippe Clement", title: "Philippe Clement", since: 2023, until: 2025, caretaker: false, won: ["1 League Cup"] },
    { name: "Steven Davis", title: "Steven Davis", since: 2023, until: 2023, caretaker: true, won: [] },
    { name: "Michael Beale", title: "Michael Beale (football coach)", since: 2022, until: 2023, caretaker: false, won: [] },
    { name: "Giovanni van Bronckhorst", title: "Giovanni van Bronckhorst", since: 2021, until: 2022, caretaker: false, won: ["1 Scottish Cup"] },
    { name: "Steven Gerrard", title: "Steven Gerrard", since: 2018, until: 2021, caretaker: false, won: ["1 League title"] },
    { name: "Jimmy Nicholl", title: "Jimmy Nicholl", since: 2018, until: 2018, caretaker: true, won: [] },
    { name: "Graeme Murty", title: "Graeme Murty", since: 2017, until: 2018, caretaker: true, won: [] },
    { name: "Pedro Caixinha", title: "Pedro Caixinha", since: 2017, until: 2017, caretaker: false, won: [] },
    { name: "Graeme Murty", title: "Graeme Murty", since: 2017, until: 2017, caretaker: true, won: [] },
    { name: "Mark Warburton", title: "Mark Warburton", since: 2015, until: 2017, caretaker: false, won: ["1 Second-tier league", "1 Challenge Cup"] },
    { name: "Stuart McCall", title: "Stuart McCall", since: 2015, until: 2015, caretaker: true, won: [] },
    { name: "Kenny McDowall", title: "Kenny McDowall", since: 2014, until: 2015, caretaker: true, won: [] },
    { name: "Ally McCoist", title: "Ally McCoist", since: 2011, until: 2014, caretaker: false, won: ["1 Fourth-tier league", "1 Third-tier league"] },
    { name: "Walter Smith", title: "Walter Smith", since: 2007, until: 2011, caretaker: false, won: ["3 League titles", "2 Scottish Cups", "3 League Cups"] },
    { name: "Ian Durrant", title: "Ian Durrant", since: 2007, until: 2007, caretaker: true, won: [] },
    { name: "Paul Le Guen", title: "Paul Le Guen", since: 2006, until: 2007, caretaker: false, won: [] },
    { name: "Alex McLeish", title: "Alex McLeish", since: 2001, until: 2006, caretaker: false, won: ["2 League titles", "2 Scottish Cups", "3 League Cups"] },
    { name: "Dick Advocaat", title: "Dick Advocaat", since: 1998, until: 2001, caretaker: false, won: ["2 League titles", "2 Scottish Cups", "1 League Cup"] },
    { name: "Walter Smith", title: "Walter Smith", since: 1991, until: 1998, caretaker: false, won: ["7 League titles", "3 Scottish Cups", "3 League Cups"] },
    { name: "Graeme Souness", title: "Graeme Souness", since: 1986, until: 1991, caretaker: false, won: ["3 League titles", "4 League Cups"] },
    { name: "Walter Smith", title: "Walter Smith", since: 1986, until: 1986, caretaker: true, won: [] },
    { name: "Alex Totten", title: "Alex Totten", since: 1986, until: 1986, caretaker: true, won: [] },
    { name: "Jock Wallace", title: "Jock Wallace, Jr.", since: 1983, until: 1986, caretaker: false, won: ["2 League Cups"] },
    { name: "Tommy McLean", title: "Tommy McLean", since: 1983, until: 1983, caretaker: true, won: [] },
    { name: "John Greig", title: "John Greig", since: 1978, until: 1983, caretaker: false, won: ["2 Scottish Cups", "2 League Cups"] },
    { name: "Jock Wallace", title: "Jock Wallace, Jr.", since: 1972, until: 1978, caretaker: false, won: ["3 League titles", "3 Scottish Cups", "2 League Cups"] },
    { name: "William Waddell", title: "William Waddell (footballer)", since: 1969, until: 1972, caretaker: false, won: ["1 League Cup", "1 Cup Winners' Cup"] },
    { name: "Willie Thornton", title: "Willie Thornton", since: 1969, until: 1969, caretaker: true, won: [] },
    { name: "David White", title: "David White (Scottish footballer)", since: 1967, until: 1969, caretaker: false, won: [] },
    { name: "Scot Symon", title: "Scot Symon", since: 1954, until: 1967, caretaker: false, won: ["6 League titles", "5 Scottish Cups", "4 League Cups"] },
    { name: "Bill Struth", title: "Bill Struth", since: 1920, until: 1954, caretaker: false, won: ["18 League titles", "10 Scottish Cups", "2 League Cups"] },
    { name: "William Wilton", title: "William Wilton", since: 1899, until: 1920, caretaker: false, won: ["8 League titles", "1 Scottish Cup"] },
  ],
  chelsea: [
    { name: "Xabi Alonso", title: "Xabi Alonso", since: 2026, caretaker: false, won: [] },
    { name: "Calum McFarlane", title: "Calum McFarlane", since: 2026, until: 2026, caretaker: true, won: [] },
    { name: "Liam Rosenior", title: "Liam Rosenior", since: 2026, until: 2026, caretaker: false, won: [] },
    { name: "Calum McFarlane", title: "Calum McFarlane", since: 2026, until: 2026, caretaker: true, won: [] },
    { name: "Enzo Maresca", title: "Enzo Maresca", since: 2024, until: 2026, caretaker: false, won: ["2025 UEFA Conference League", "2025 FIFA Club World Cup"] },
    { name: "Mauricio Pochettino", title: "Mauricio Pochettino", since: 2023, until: 2024, caretaker: false, won: [] },
    { name: "Frank Lampard", title: "Frank Lampard", since: 2023, until: 2023, caretaker: true, won: [] },
    { name: "Bruno Saltor", title: "Bruno Saltor", since: 2023, until: 2023, caretaker: true, won: [] },
    { name: "Graham Potter", title: "Graham Potter", since: 2022, until: 2023, caretaker: false, won: [] },
    { name: "Thomas Tuchel", title: "Thomas Tuchel", since: 2021, until: 2022, caretaker: false, won: ["2021 UEFA Champions League", "2021 UEFA Super Cup", "2021 FIFA Club World Cup"] },
    { name: "Frank Lampard", title: "Frank Lampard", since: 2019, until: 2021, caretaker: false, won: [] },
    { name: "Maurizio Sarri", title: "Maurizio Sarri", since: 2018, until: 2019, caretaker: false, won: ["2019 UEFA Europa League"] },
    { name: "Antonio Conte", title: "Antonio Conte", since: 2016, until: 2018, caretaker: false, won: ["2016–17 Premier League", "2018 FA Cup"] },
    { name: "Guus Hiddink", title: "Guus Hiddink", since: 2015, until: 2016, caretaker: true, won: [] },
    { name: "Steve Holland", title: "Steve Holland (footballer)", since: 2015, until: 2015, caretaker: true, won: [] },
    { name: "José Mourinho", title: "José Mourinho", since: 2013, until: 2015, caretaker: false, won: ["2015 Football League Cup", "2014–15 Premier League"] },
    { name: "Rafael Benítez", title: "Rafael Benítez", since: 2012, until: 2013, caretaker: true, won: ["2013 UEFA Europa League"] },
    { name: "Roberto Di Matteo", title: "Roberto Di Matteo", since: 2012, until: 2012, caretaker: false, won: ["2012 FA Cup", "2012 UEFA Champions League"] },
    { name: "André Villas-Boas", title: "André Villas-Boas", since: 2011, until: 2012, caretaker: false, won: [] },
    { name: "Carlo Ancelotti", title: "Carlo Ancelotti", since: 2009, until: 2011, caretaker: false, won: ["2009 FA Community Shield", "2009–10 Premier League", "2010 FA Cup"] },
    { name: "Guus Hiddink", title: "Guus Hiddink", since: 2009, until: 2009, caretaker: true, won: ["2009 FA Cup"] },
    { name: "Ray Wilkins", title: "Ray Wilkins", since: 2009, until: 2009, caretaker: true, won: [] },
    { name: "Luiz Felipe Scolari", title: "Luiz Felipe Scolari", since: 2008, until: 2009, caretaker: false, won: [] },
    { name: "Avram Grant", title: "Avram Grant", since: 2007, until: 2008, caretaker: false, won: [] },
    { name: "José Mourinho", title: "José Mourinho", since: 2004, until: 2007, caretaker: false, won: ["2005 Football League Cup", "2004–05 Premier League", "2005 FA Community Shield", "2005–06 Premier League", "2007 Football League Cup", "2007 FA Cup"] },
    { name: "Claudio Ranieri", title: "Claudio Ranieri", since: 2000, until: 2004, caretaker: false, won: [] },
    { name: "Graham Rix", title: "Graham Rix", since: 2000, until: 2000, caretaker: true, won: [] },
    { name: "Gianluca Vialli", title: "Gianluca Vialli", since: 1998, until: 2000, caretaker: false, won: ["1998 Football League Cup", "1998 UEFA Cup Winners' Cup", "1998 UEFA Super Cup", "2000 FA Cup", "2000 FA Charity Shield"] },
    { name: "Ruud Gullit", title: "Ruud Gullit", since: 1996, until: 1998, caretaker: false, won: ["1997 FA Cup"] },
    { name: "Glenn Hoddle", title: "Glenn Hoddle", since: 1993, until: 1996, caretaker: false, won: [] },
    { name: "David Webb", title: "David Webb (footballer)", since: 1993, until: 1993, caretaker: true, won: [] },
    { name: "Ian Porterfield", title: "Ian Porterfield", since: 1991, until: 1993, caretaker: false, won: [] },
    { name: "Bobby Campbell", title: "Bobby Campbell (English footballer)", since: 1988, until: 1991, caretaker: false, won: ["1988–89 Second Division", "1990 Full Members' Cup"] },
    { name: "John Hollins", title: "John Hollins", since: 1985, until: 1988, caretaker: false, won: ["1986 Full Members' Cup"] },
    { name: "John Neal", title: "John Neal (footballer, born 1932)", since: 1981, until: 1985, caretaker: false, won: ["1983–84 Second Division"] },
    { name: "Bobby Gould", title: "Bobby Gould", since: 1981, until: 1981, caretaker: true, won: [] },
    { name: "Geoff Hurst", title: "Geoff Hurst", since: 1979, until: 1981, caretaker: false, won: [] },
    { name: "Danny Blanchflower", title: "Danny Blanchflower", since: 1978, until: 1979, caretaker: false, won: [] },
    { name: "Ken Shellito", title: "Ken Shellito", since: 1977, until: 1978, caretaker: false, won: [] },
    { name: "Eddie McCreadie", title: "Eddie McCreadie", since: 1975, until: 1977, caretaker: false, won: [] },
    { name: "Ron Suart", title: "Ron Suart", since: 1974, until: 1975, caretaker: true, won: [] },
    { name: "Dave Sexton", title: "Dave Sexton", since: 1967, until: 1974, caretaker: false, won: ["1970 FA Cup", "1971 European Cup Winners' Cup"] },
    { name: "Ron Suart", title: "Ron Suart", since: 1967, until: 1967, caretaker: true, won: [] },
    { name: "Tommy Docherty", title: "Tommy Docherty", since: 1961, until: 1967, caretaker: false, won: ["1965 Football League Cup"] },
    { name: "Ted Drake", title: "Ted Drake", since: 1952, until: 1961, caretaker: false, won: ["1954–55 First Division", "1955 FA Charity Shield"] },
    { name: "Billy Birrell", title: "Billy Birrell", since: 1939, until: 1952, caretaker: false, won: [] },
    { name: "Leslie Knighton", title: "Leslie Knighton", since: 1933, until: 1939, caretaker: false, won: [] },
    { name: "David Calderhead", title: "David Calderhead", since: 1907, until: 1933, caretaker: false, won: [] },
    { name: "William Lewis", title: "William Lewis (football)", since: 1906, until: 1907, caretaker: true, won: [] },
    { name: "John Tait Robertson", title: "John Tait Robertson", since: 1905, until: 1906, caretaker: false, won: [] },
  ],
};

export const topScorers: Record<ClubKey, Scorer[]> = {
  rangers: [
    { name: "Ally McCoist", title: "Ally McCoist", years: "1983–1998", goals: 355 },
    { name: "Bob McPhail", title: "Bob McPhail", years: "1927–1940", goals: 261 },
    { name: "Jimmy Smith", title: "Jimmy Smith (footballer born 1911)", years: "1930–1946", goals: 249 },
    { name: "Jimmy Fleming", title: "Jimmy Fleming (footballer born 1903)", years: "1925–1934", goals: 220 },
    { name: "Derek Johnstone", title: "Derek Johnstone", years: "1970–1983, 1984–1985", goals: 210 },
    { name: "Ralph Brand", title: "Ralph Brand", years: "1954–1965", goals: 206 },
    { name: "Willie Reid", title: "Willie Reid (footballer, born 1884)", years: "1909–1920", goals: 195 },
    { name: "Willie Thornton", title: "Willie Thornton", years: "1936–1954", goals: 194 },
    { name: "Robert C. Hamilton", title: "Robert Hamilton (Scottish footballer)", years: "1897–1908", goals: 184 },
    { name: "Andy Cunningham", title: "Andy Cunningham (footballer)", years: "1914–1929", goals: 182 },
  ],
  chelsea: [
    { name: "Frank Lampard", title: "Frank Lampard", years: "2001–2014", goals: 211 },
    { name: "Bobby Tambling", title: "Bobby Tambling", years: "1959–1970", goals: 202 },
    { name: "Kerry Dixon", title: "Kerry Dixon", years: "1983–1992", goals: 193 },
    { name: "Didier Drogba", title: "Didier Drogba", years: "2004–2012, 2014–2015", goals: 164 },
    { name: "Roy Bentley", title: "Roy Bentley", years: "1948–1956", goals: 150 },
    { name: "Peter Osgood", title: "Peter Osgood", years: "1964–1974, 1978–1979", goals: 150 },
    { name: "Jimmy Greaves", title: "Jimmy Greaves", years: "1957–1961", goals: 132 },
    { name: "George Mills", title: "George Mills (footballer)", years: "1929–1943", goals: 125 },
    { name: "Eden Hazard", title: "Eden Hazard", years: "2012–2019", goals: 110 },
    { name: "George Hilsdon", title: "George Hilsdon", years: "1906–1912", goals: 108 },
  ],
};

/** The years a manager was in charge, such as 1991–1998, 2011 or Since 2026. */
export function tenure(m: Manager): string {
  if (!m.until) return `Since ${m.since}`;
  return m.until === m.since ? String(m.since) : `${m.since}–${m.until}`;
}

/** One request for up to fifty page names: each page's lead picture. */
export function portraitsUrl(titles: string[]): string {
  return (
    "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=240&pilimit=50" +
    `&redirects=1&format=json&formatversion=2&origin=*&titles=${encodeURIComponent(titles.join("|"))}`
  );
}

/** The picture found for each page name asked for, following the renames and redirects Wikipedia reports. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parsePortraits(json: any, titles: string[]): Record<string, string> {
  const follow = new Map<string, string>();
  for (const step of [...(json?.query?.normalized ?? []), ...(json?.query?.redirects ?? [])]) follow.set(step.from, step.to);
  const pages = new Map<string, string>();
  for (const page of json?.query?.pages ?? []) if (typeof page?.thumbnail?.source === "string") pages.set(page.title, page.thumbnail.source);
  const out: Record<string, string> = {};
  for (const asked of titles) {
    let title = asked;
    for (let i = 0; i < 3 && follow.has(title); i++) title = follow.get(title) as string;
    const url = pages.get(title);
    if (url) out[asked] = url;
  }
  return out;
}
