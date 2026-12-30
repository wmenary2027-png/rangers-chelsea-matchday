import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule } from "expo";
import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";

/** How the app is laid out: for a phone held in the hand, or for a TV worked with a remote. */
export type DeviceMode = "phone" | "tv";

const KEY = "device:mode:v1";

/** True on Android TV, Fire TV and boxes that say they are a television. */
export const looksLikeTv = Platform.OS === "android" && Platform.isTV;

interface State {
  /** False until the saved choice has been looked for. */
  ready: boolean;
  mode: DeviceMode;
  /** True once the user has picked a layout on this device. */
  chosen: boolean;
}

let state: State = { ready: false, mode: looksLikeTv ? "tv" : "phone", chosen: false };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

// The rotation lock is a native part: a copy of the app installed before it was added does not have it.
const canTurn = Platform.OS !== "web" && !!requireOptionalNativeModule("ExpoScreenOrientation");

/** Holds the screen upright for the phone layout and on its side for the TV layout. */
function turn(mode: DeviceMode) {
  if (!canTurn) return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const so = require("expo-screen-orientation") as typeof import("expo-screen-orientation");
  void so.lockAsync(mode === "tv" ? so.OrientationLock.LANDSCAPE : so.OrientationLock.PORTRAIT_UP).catch(() => {});
}

let started = false;
async function start() {
  if (started) return;
  started = true;
  let saved: string | null = null;
  try {
    saved = await AsyncStorage.getItem(KEY);
  } catch {
    // Nothing saved is the same as never asked.
  }
  if (saved === "phone" || saved === "tv") {
    set({ ready: true, mode: saved, chosen: true });
    turn(saved);
  } else {
    set({ ready: true });
    // Until the user has chosen, an Android box is left the way it starts, so the question is never shown sideways.
    if (Platform.OS === "ios") turn("phone");
  }
}

export function setDeviceMode(mode: DeviceMode) {
  set({ mode, chosen: true });
  turn(mode);
  void AsyncStorage.setItem(KEY, mode).catch(() => {});
}

/** The layout in use, and whether the user still has to be asked. Only Android installs are asked. */
export function useDevice(): State & { asking: boolean } {
  useEffect(() => {
    void start();
  }, []);
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
  return { ...s, asking: s.ready && !s.chosen && Platform.OS === "android" };
}

/** True while the app is laid out for a TV. */
export function useTvMode(): boolean {
  return useDevice().mode === "tv";
}
