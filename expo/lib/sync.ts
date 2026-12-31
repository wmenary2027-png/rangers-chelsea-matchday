import AsyncStorage from "@react-native-async-storage/async-storage";

const SYNC_CODE_KEY = "sync-code";
const SYNC_KEYS = ["hidden-categories", "live-favourites", "player-settings"];

export async function getSyncCode(): Promise<string | null> {
  return AsyncStorage.getItem(SYNC_CODE_KEY);
}

export async function setSyncCode(code: string): Promise<void> {
  await AsyncStorage.setItem(SYNC_CODE_KEY, code.trim().toLowerCase());
}

export async function clearSyncCode(): Promise<void> {
  await AsyncStorage.removeItem(SYNC_CODE_KEY);
}

export async function syncToCloud(): Promise<{ ok: boolean; message: string }> {
  return { ok: false, message: "Cloud sync requires firebase. Run bun install and commit lockfile." };
}

export async function syncFromCloud(): Promise<{ ok: boolean; message: string }> {
  return { ok: false, message: "Cloud sync requires firebase. Run bun install and commit lockfile." };
}
