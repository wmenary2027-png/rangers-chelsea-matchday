import Constants from "expo-constants";
import { Linking, Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";

const EXPO_ACCOUNT = "wm202s-team";
const EXPO_PROJECT = "pcc2f03ea24a5462dae1ea178d86d19f4";
const BUILDS_URL = `https://expo.dev/accounts/${EXPO_ACCOUNT}/projects/${EXPO_PROJECT}/builds`;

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
    const res = await fetch(`https://api.expo.dev/v2/projects/${EXPO_PROJECT}/builds?platform=android&status=finished&limit=1`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return {
        current,
        hasUpdate: false,
        url: BUILDS_URL,
        message: "Couldn't check for updates right now.",
      };
    }
    const data = (await res.json()) as { data?: { id: string; appVersion?: string; artifacts?: { buildUrl?: string } }[] };
    const build = data.data?.[0];
    const latest = build?.appVersion;
    const hasUpdate = latest && isNewer(latest, current);
    const apkUrl = build?.artifacts?.buildUrl;
    return {
      current,
      latest,
      hasUpdate,
      url: BUILDS_URL,
      apkUrl,
      message: hasUpdate
        ? `Update available: ${latest} (you have ${current}).`
        : `You're on the latest version (${current}).`,
    };
  } catch {
    return {
      current,
      hasUpdate: false,
      url: BUILDS_URL,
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

/** Download the APK and open the system installer. */
export async function downloadAndInstall(apkUrl: string, fallbackUrl: string): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS !== "android") {
    await Linking.openURL(fallbackUrl);
    return { ok: false, message: "Install is only supported on Android." };
  }
  try {
    const fileUri = FileSystem.cacheDirectory + "update.apk";
    const { uri } = await FileSystem.downloadAsync(apkUrl, fileUri);
    const contentUri = await FileSystem.getContentUriAsync(uri);
    await IntentLauncher.startActivityAsync("android.intent.action.INSTALL_PACKAGE", {
      data: contentUri,
      flags: 1,
      type: "application/vnd.android.package-archive",
    });
    return { ok: true, message: "Download finished. Confirm the install." };
  } catch {
    try {
      const fileUri = FileSystem.cacheDirectory + "update.apk";
      const contentUri = await FileSystem.getContentUriAsync(fileUri);
      await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
        data: contentUri,
        flags: 1,
        type: "application/vnd.android.package-archive",
      });
      return { ok: true, message: "Download finished. Confirm the install." };
    } catch {
      await Linking.openURL(fallbackUrl);
      return { ok: false, message: "Couldn't install in the app. Opening the builds page." };
    }
  }
}

export function openUpdate(url: string) {
  void Linking.openURL(url);
}
