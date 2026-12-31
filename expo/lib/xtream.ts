// Signs in to the user's own TV provider with Xtream Codes details or an M3U playlist and lists its live channels.
// No react-native imports: tested with bun.

export interface Account {
  /** The provider's address, with its scheme and no trailing slash. */
  server: string;
  username: string;
  password: string;
  /** "m3u" when signed in with a playlist URL; otherwise Xtream. */
  type?: "xtream" | "m3u";
  /** Full playlist URL when type is m3u. */
  m3uUrl?: string;
}

export interface Channel {
  id: string;
  name: string;
  category: string;
  logo?: string;
  /** Direct stream URL for M3U channels. */
  streamUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  count: number;
}

export interface Login {
  ok: boolean;
  /** Why the provider refused, said plainly. */
  message?: string;
  /** When the subscription ends, as a time in milliseconds. */
  expires?: number;
}

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** The address as the provider's service expects it, from whatever the user pasted: a bare host, or a whole playlist link. */
export function normalServer(said: string): string {
  let server = said.trim();
  if (!server) return "";
  if (!/^https?:\/\//i.test(server)) server = `http://${server}`;
  return server.replace(/[?#].*$/, "").replace(/\/(player_api|get|xmltv|panel_api)\.php$/i, "").replace(/\/+$/, "");
}

/** The details inside a pasted playlist link, where there are any. */
export function fromLink(said: string): Partial<Account> {
  const username = /[?&]username=([^&#]+)/.exec(said)?.[1];
  const password = /[?&]password=([^&#]+)/.exec(said)?.[1];
  return username && password ? { server: normalServer(said), username: decodeURIComponent(username), password: decodeURIComponent(password) } : {};
}

/** True when the details travel unprotected to this address. */
export const unprotected = (server: string) => /^http:\/\//i.test(server);

export function apiUrl(account: Account, action?: string): string {
  const base = `${account.server}/player_api.php?username=${encodeURIComponent(account.username)}&password=${encodeURIComponent(account.password)}`;
  return action ? `${base}&action=${action}` : base;
}

/** Where one channel plays from. Most providers serve both forms; the first is the one phones play best. */
export function streamUrl(account: Account, channelId: string, form: "m3u8" | "ts" = "m3u8"): string {
  return `${account.server}/live/${encodeURIComponent(account.username)}/${encodeURIComponent(account.password)}/${encodeURIComponent(channelId)}.${form}`;
}

/** What the provider said to the sign-in. */
export function parseLogin(json: Json): Login {
  const user = json?.user_info;
  if (!user || Number(user.auth) !== 1) return { ok: false, message: "Those details weren't accepted. Check the username and password." };
  const status = String(user.status ?? "Active");
  const expires = Number(user.exp_date) > 0 ? Number(user.exp_date) * 1000 : undefined;
  if (!/^active$/i.test(status)) return { ok: false, expires, message: `The provider says this subscription is ${status.toLowerCase()}.` };
  return { ok: true, expires };
}

export function parseChannels(json: Json): Channel[] {
  if (!Array.isArray(json)) return [];
  const out: Channel[] = [];
  for (const s of json) {
    if (s?.stream_id === undefined || !s?.name) continue;
    if (s.stream_type && s.stream_type !== "live") continue;
    const logo = typeof s.stream_icon === "string" && /^https?:\/\//.test(s.stream_icon) ? s.stream_icon : undefined;
    out.push({ id: String(s.stream_id), name: String(s.name).trim(), category: String(s.category_id ?? ""), logo });
  }
  return out;
}

/** Parse an M3U / M3U_PLUS playlist into channels. */
export function parseM3U(text: string): Channel[] {
  const lines = text.split(/\r?\n/);
  const out: Channel[] = [];
  let name = "";
  let logo: string | undefined;
  let group = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("#EXTINF:")) {
      const nameMatch = /,(.*)$/.exec(line);
      name = (nameMatch?.[1] ?? "").trim();
      const logoMatch = /tvg-logo="([^"]*)"/i.exec(line);
      logo = logoMatch?.[1] && /^https?:\/\//.test(logoMatch[1]) ? logoMatch[1] : undefined;
      const groupMatch = /group-title="([^"]*)"/i.exec(line);
      group = (groupMatch?.[1] ?? "").trim();
    } else if (line && !line.startsWith("#") && name) {
      out.push({
        id: `m3u-${out.length}`,
        name,
        category: group || "",
        logo,
        streamUrl: line,
      });
      name = "";
      logo = undefined;
      group = "";
    }
  }
  return out;
}

/** The provider's groups in its own order, each with how many channels it holds; empty groups are left out. */
export function parseCategories(json: Json, channels: Channel[]): Category[] {
  const counts = new Map<string, number>();
  for (const c of channels) counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
  const out: Category[] = [];
  for (const c of Array.isArray(json) ? json : []) {
    const id = String(c?.category_id ?? "");
    const count = counts.get(id) ?? 0;
    if (count > 0 && c?.category_name) out.push({ id, name: String(c.category_name).trim(), count });
    counts.delete(id);
  }
  for (const [id, count] of counts) {
    if (count > 0) out.push({ id, name: id || "All channels", count });
  }
  const rest = [...counts.values()].reduce((a, b) => a + b, 0);
  if (rest > 0 && out.length === 0) out.push({ id: "", name: "All channels", count: rest });
  return out;
}

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Channels whose name holds every word typed, shortest names first. */
export function searchChannels(channels: Channel[], typed: string, most = 100): Channel[] {
  const words = plain(typed).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  return channels
    .filter((c) => {
      const name = ` ${plain(c.name)} `;
      return words.every((w) => name.includes(w));
    })
    .sort((a, b) => a.name.length - b.name.length)
    .slice(0, most);
}

/** RangersTV and common provider aliases for Rangers FC TV / SPFL Rangers channels. */
const RANGERS_TV_ALIASES = [
  "rangers tv",
  "rangersfc tv",
  "rangersfctv",
  "spfl rangers",
  "spfl: rangers",
  "spfl rangers tv",
  "spfl: rangers fc tv",
  "rangers fc tv",
];

function isRangersTvChannel(name: string): boolean {
  const n = plain(name);
  if (RANGERS_TV_ALIASES.some((a) => n.includes(a))) return true;
  // Any channel with both "rangers" and "tv", or "spfl" and "rangers".
  return (n.includes("rangers") && n.includes("tv")) || (n.includes("spfl") && n.includes("rangers"));
}

/**
 * The user's channels that carry a named UK channel, such as Sky Sports Main Event: the listed name must appear
 * whole in the channel's name, so Sky Sports Football is not offered for Sky Sports F1.
 * RangersTV listings also match common provider aliases (SPFL Rangers TV, Rangers FC TV, etc.).
 */
export function carrying(channels: Channel[], listed: string[], each = 4): Channel[] {
  const out: Channel[] = [];
  const wantRangersTv = listed.some((l) => /rangers\s*tv|rangersfc\s*tv/i.test(l));
  for (const wanted of listed) {
    const name = plain(wanted);
    if (!name || /\btbc\b/.test(name)) continue;
    const found = channels
      .filter((c) => ` ${plain(c.name)} `.includes(` ${name} `) && !out.includes(c))
      .sort((a, b) => a.name.length - b.name.length)
      .slice(0, each);
    out.push(...found);
  }
  // Extra aliases when the listing mentions RangersTV.
  if (wantRangersTv) {
    const aliases = channels
      .filter((c) => isRangersTvChannel(c.name) && !out.includes(c))
      .slice(0, each);
    out.push(...aliases);
  }
  return out;
}
