// Player photos the score feed lacks, found by name on TheSportsDB and then Wikipedia. No react-native imports: tested with bun.

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function sportsDbUrl(name: string): string {
  return `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(name)}`;
}

/**
 * The photo of the footballer of that name: the one at the club, else one born on the same day.
 * A namesake at another club is never trusted on his name alone.
 */
export function sportsDbPhoto(json: Json, clubName: string, born?: string): string | undefined {
  const players: Json[] = (json?.player ?? []).filter((p: Json) => p?.strSport === "Soccer" && (p.strCutout || p.strThumb));
  const chosen =
    players.find((p) => plain(p.strTeam ?? "").includes(plain(clubName))) ??
    players.find((p) => !!born && typeof p.dateBorn === "string" && p.dateBorn === born.slice(0, 10));
  const url: string | undefined = chosen?.strCutout || chosen?.strThumb;
  return url ? `${url}/small` : undefined;
}

export interface Wanted {
  id: string;
  name: string;
  /** Shirt number, as the feed gives it. */
  number?: string;
  /** ISO date of birth, when the feed has it. */
  born?: string;
}

const year = (born?: string) => (born ? born.slice(0, 4) : undefined);

export interface SquadLink {
  number?: string;
  /** The player's page on Wikipedia. */
  title: string;
  /** His name as the club's page writes it. */
  label: string;
}

/** Where the club's own Wikipedia page lists its squad: the wikitext of the whole page. */
export function squadPageUrl(page: string): string {
  return `https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&origin=*&redirects=1&page=${encodeURIComponent(page)}`;
}

/** Every player the club's page lists, with the page his name links to. */
export function squadLinks(wikitext: string): SquadLink[] {
  const out: SquadLink[] = [];
  for (const m of wikitext.matchAll(/\{\{\s*(?:fs|football squad) player[^\n]*?\}\}/gi)) {
    const line = m[0];
    const link = line.match(/name\s*=\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    if (!link) continue;
    out.push({ number: line.match(/no\s*=\s*(\d+)/)?.[1], title: link[1].trim(), label: (link[2] ?? link[1]).replace(/\s*\(.*\)$/, "").trim() });
  }
  return out;
}

const words = (s: string) => plain(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
const shares = (a: string, b: string) => words(a).some((w) => words(b).includes(w));

/** The squad-list entry that is this player: same shirt number and a name in common, else the one entry sharing his surname. */
export function squadLinkFor(p: Wanted, links: SquadLink[]): SquadLink | undefined {
  const byNumber = links.find((l) => l.number && l.number === p.number && shares(l.label, p.name));
  if (byNumber) return byNumber;
  const surname = words(p.name).pop();
  const same = surname ? links.filter((l) => words(l.label).includes(surname)) : [];
  return same.length === 1 ? same[0] : undefined;
}

/** The page names a footballer might have on Wikipedia: the one his club's page links to, then the plainest guesses. */
export function wikipediaTitles(p: Wanted, links: SquadLink[] = []): string[] {
  const y = year(p.born);
  const linked = squadLinkFor(p, links)?.title;
  const guesses = [p.name, `${p.name} (footballer)`, ...(y ? [`${p.name} (footballer, born ${y})`] : [])];
  return linked ? [linked, ...guesses.filter((g) => g !== linked)] : guesses;
}

/** One request for up to fifty page names: each page's lead picture and one-line description. */
export function wikipediaUrl(titles: string[]): string {
  return (
    "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages|description&piprop=thumbnail&pithumbsize=240&pilimit=50" +
    `&redirects=1&format=json&formatversion=2&origin=*&titles=${encodeURIComponent(titles.join("|"))}`
  );
}

/**
 * Each wanted player's picture from the pages that came back. A page only counts when Wikipedia describes it as a
 * footballer, and, where both say when he was born, the years agree: a namesake's face is worse than none.
 */
export function wikipediaPhotos(json: Json, wanted: Wanted[], links: SquadLink[] = []): Record<string, string> {
  const follow = new Map<string, string>();
  for (const step of [...(json?.query?.normalized ?? []), ...(json?.query?.redirects ?? [])]) follow.set(step.from, step.to);
  const pages = new Map<string, Json>();
  for (const page of json?.query?.pages ?? []) pages.set(page.title, page);
  const out: Record<string, string> = {};
  for (const p of wanted) {
    for (let title of wikipediaTitles(p, links)) {
      for (let i = 0; i < 3 && follow.has(title); i++) title = follow.get(title) as string;
      const page = pages.get(title);
      const url = page?.thumbnail?.source;
      const description: string = page?.description ?? "";
      if (typeof url !== "string" || !/footballer|soccer/i.test(description)) continue;
      const said = description.match(/born (\d{4})/)?.[1];
      if (said && year(p.born) && said !== year(p.born)) continue;
      out[p.id] = url;
      break;
    }
  }
  return out;
}
