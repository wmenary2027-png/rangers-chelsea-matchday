import Constants from "expo-constants";
import { Linking } from "react-native";

const REPO = "wmenary2027-png/rangers-chelsea-matchday";
const RELEASES_URL = `https://github.com/${REPO}/releases`;
const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

export interface UpdateInfo {
  current: string;
  latest?: string;
  hasUpdate: boolean;
  url: string;
  message: string;
}

export async function checkForUpdate(): Promise<UpdateInfo> {
  const current = Constants.expoConfig?.version ?? "1.0.0";
  try {
    const res = await fetch(LATEST_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "RangersChelseaApp",
      },
    });

    if (res.status === 404) {
      return {
        current,
        hasUpdate: false,
        url: RELEASES_URL,
        message: `No releases found. You're on ${current}. Create a release with a tag higher than ${current} (e.g. v1.0.1).`,
      };
    }

    if (!res.ok) {
      return {
        current,
        hasUpdate: false,
        url: RELEASES_URL,
        message: "Couldn't check for updates right now. Open the releases page manually.",
      };
    }

    const data = (await res.json()) as { tag_name?: string; name?: string; html_url?: string };
    const raw = data.tag_name ?? data.name ?? "";
    // Accept tags like "1.03", "v1.0.1", "1.0.1", "wm" etc. Pull out the numeric part.
    const latest = raw.replace(/^v/i, "").trim();
    const hasUpdate = latest && isNewer(latest, current);
    return {
      current,
      latest: latest || undefined,
      hasUpdate,
      url: data.html_url || RELEASES_URL,
      message: hasUpdate
        ? `Update available: ${latest} (you have ${current}).`
        : `You're on the latest version (${current}). Latest release tag is "${raw}".`,
    };
  } catch {
    return {
      current,
      hasUpdate: false,
      url: RELEASES_URL,
      message: "Couldn't check for updates. Open the releases page to see if a new version is out.",
    };
  }
}

/** True when a looks newer than b. Handles "1.03" vs "1.0.0" and "v1.0.1". */
function isNewer(a: string, b: string): boolean {
  const pa = normalize(a);
  const pb = normalize(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return true;
    if (da < db) return false;
  }
  return false;
}

function normalize(v: string): number[] {
  return v
    .replace(/[^0-9.]/g, "")
    .split(".")
    .filter(Boolean)
    .map((n) => parseInt(n, 10) || 0);
}

export function openUpdate(url: string) {
  void Linking.openURL(url);
}
