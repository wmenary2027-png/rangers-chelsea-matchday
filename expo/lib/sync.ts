import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDFAb7GrEei38S_jysgZoBS7TmkBtJQnD8",
  projectId: "chelsea-rangers",
  storageBucket: "chelsea-rangers.firebasestorage.app",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

const SYNC_CODE_KEY = "sync-code";
const SYNC_KEYS = ["hidden-categories", "live-favourites", "player:settings:v1"];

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
  const code = await getSyncCode();
  if (!code) return { ok: false, message: "No sync code set." };
  try {
    const data: Record<string, string | null> = {};
    for (const key of SYNC_KEYS) {
      data[key] = await AsyncStorage.getItem(key);
    }
    await setDoc(doc(db, "settings", code), { ...data, updated: Date.now() });
    return { ok: true, message: "Synced to cloud." };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Sync failed";
    return { ok: false, message: `Sync error: ${msg}` };
  }
}

export async function syncFromCloud(): Promise<{ ok: boolean; message: string }> {
  const code = await getSyncCode();
  if (!code) return { ok: false, message: "No sync code set." };
  try {
    const snap = await getDoc(doc(db, "settings", code));
    if (!snap.exists()) return { ok: false, message: "No settings found for this code." };
    const data = snap.data();
    for (const key of SYNC_KEYS) {
      if (data[key] != null) {
        await AsyncStorage.setItem(key, data[key]);
      }
    }
    return { ok: true, message: "Synced from cloud." };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Sync failed";
    return { ok: false, message: `Sync error: ${msg}` };
  }
}
