import { Platform } from "react-native";

// Wikipedia turns away requests that do not say who is asking, which is what a phone sends by default.
const WHO = "RangersAndChelseaApp/1.0 (football fixtures app for fans)";

/** The headers every request to Wikipedia or Wikimedia Commons carries, pictures included. */
export const wikiHeaders: Record<string, string> =
  Platform.OS === "web" ? { "Api-User-Agent": WHO } : { "User-Agent": WHO, "Api-User-Agent": WHO };

/** Headers for a picture: a browser sets its own and allows no others on an image. */
export const wikiImageHeaders: Record<string, string> | undefined = Platform.OS === "web" ? undefined : { "User-Agent": WHO };

export function wikiFetch(url: string): Promise<Response> {
  return fetch(url, { headers: wikiHeaders });
}
