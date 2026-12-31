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

    // 404 means the repo has no published releases yet.
    if (res.status === 404) {
      return {
        current,
        hasUpdate: false,
        url: RELEASES_URL,
        message: `No releases published yet. You're on ${current}. Open the releases page to publish or check later.`,
      };
    }

    if (!res.ok) {
      return {
        current,
        hasUpdate: false,
        url: RELEASES_URL,
        message: "Couldn't check for updates right now. You can open the releases page manually.",
      };
    }

    const data = (await res.json()) as { tag_name?: string; name?: string; html_url?: string };
    const latest = (data.tag_name ?? data.name ?? "").replace(/^v/i, "");
    const hasUpdate = latest && compareVersions(latest, current) > 0;
    return {
      current,
      latest: latest || undefined,
      hasUpdate,
      url: data.html_url || RELEASES_URL,
      message: hasUpdate
        ? `Update available: ${latest} (you have ${current}).`
        : `You're on the latest version (${current}).`,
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

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function openUpdate(url: string) {
  void Linking.openURL(url);
}
