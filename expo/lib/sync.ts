import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc, onSnapshot } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDFAb7GrEei38S_jysgZoBS7TmkBtJQnD8",
  projectId: "chelsea-rangers",
  storageBucket: "chelsea-rangers.firebasestorage.app",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

const DEVICE_ID_KEY = "device-id";
const SYNC_KEYS = ["hidden-categories", "live-favourites", "player-settings"];

async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export async function syncToCloud(): Promise<void> {
  const deviceId = await getDeviceId();
  const data: Record<string, string | null> = {};
  for (const key of SYNC_KEYS) {
    data[key] = await AsyncStorage.getItem(key);
  }
  await setDoc(doc(db, "settings", deviceId), { ...data, updated: Date.now() });
}

export async function syncFromCloud(): Promise<void> {
  const deviceId = await getDeviceId();
  const snap = await getDoc(doc(db, "settings", deviceId));
  if (!snap.exists()) return;
  const data = snap.data();
  for (const key of SYNC_KEYS) {
    if (data[key] != null) {
      await AsyncStorage.setItem(key, data[key]);
    }
  }
}

export function watchCloud(onChange: () => void): () => void {
  let deviceId: string;
  getDeviceId().then((id) => {
    deviceId = id;
  });
  return onSnapshot(doc(db, "settings", deviceId ?? ""), () => {
    onChange();
  });
}
