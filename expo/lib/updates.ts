import Constants from "expo-constants";
import { Linking, Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";

const REPO = "wmenary2027-png/rangers-chelsea-matchday";
const RELEASES_URL = `https://github.com/${REPO}/releases`;
const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

export interface UpdateInfo {
  current: string;
  latest?: string;
  hasUpdate: boolean;
  url: string;
  apkUrl?: string;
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
        message: `No releases found. You're on ${current}. Create a release with a tag higher than ${current}.`,
      };
    }

    if (!res.ok) {
      return {
        current,
        hasUpdate: false,
        url: RELEASES_URL,
        message: "Couldn't check for updates right now.",
      };
    }

    const data = (await res.json()) as {
      tag_name?: string;
      name?: string;
      html_url?: string;
      assets?: { name: string; browser_download_url: string }[];
    };
    const raw = data.tag_name ?? data.name ?? "";
    const latest = raw.replace(/^v/i, "").trim();
    const hasUpdate = latest && isNewer(latest, current);
    const apk = data.assets?.find((a) => a.name.endsWith(".apk"));
    return {
      current,
      latest: latest || undefined,
      hasUpdate,
      url: data.html_url || RELEASES_URL,
      apkUrl: apk?.browser_download_url,
      message: hasUpdate
        ? `Update available: ${latest} (you have ${current}).`
        : `You're on the latest version (${current}).`,
    };
  } catch {
    return {
      current,
      hasUpdate: false,
      url: RELEASES_URL,
      message: "Couldn't check for updates.",
    };
  }
}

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

async function followRedirect(url: string): Promise<string> {
  const res = await fetch(url, { method: "HEAD", redirect: "follow" });
  return res.url;
}

/** Download the APK and open the system installer. */
export async function downloadAndInstall(apkUrl: string, fallbackUrl: string): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS !== "android") {
    await Linking.openURL(fallbackUrl);
    return { ok: false, message: "Install is only supported on Android." };
  }
  try {
    const directUrl = await followRedirect(apkUrl);
    const fileUri = FileSystem.cacheDirectory + "update.apk";
    const download = await FileSystem.downloadAsync(directUrl, fileUri);
    const contentUri = await FileSystem.getContentUriAsync(download.uri);
    try {
      await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
        data: contentUri,
        flags: 1,
        type: "application/vnd.android.package-archive",
      });
    } catch {
      await IntentLauncher.startActivityAsync("android.intent.action.INSTALL_PACKAGE", {
        data: contentUri,
        flags: 1,
        type: "application/vnd.android.package-archive",
      });
    }
    return { ok: true, message: "Download finished. Confirm the install." };
  } catch (e) {
    await Linking.openURL(fallbackUrl);
    return { ok: false, message: "Couldn't install in the app. Opening the release page." };
  }
}

export function openUpdate(url: string) {
  void Linking.openURL(url);
}
