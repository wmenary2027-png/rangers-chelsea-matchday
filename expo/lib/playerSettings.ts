import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

export type ContentFit = "contain" | "cover" | "fill";
export type StreamForm = "m3u8" | "ts";

export interface PlayerSettings {
  contentFit: ContentFit;
  preferredForm: StreamForm;
  /** Prefer hardware decoding when available (Android ExoPlayer). */
  hardwareDecode: boolean;
  /** Offer to open streams in an external player (VLC, MX Player, etc.). */
  externalPlayer: boolean;
}

const KEY = "player:settings:v1";

const defaults: PlayerSettings = {
  contentFit: "contain",
  preferredForm: "m3u8",
  hardwareDecode: true,
  externalPlayer: false,
};

let state: PlayerSettings = { ...defaults };
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerSettings>;
      state = { ...defaults, ...parsed };
      emit();
    }
  } catch {
    // ignore
  }
}

void load();

export function getPlayerSettings(): PlayerSettings {
  return state;
}

export function setPlayerSettings(next: Partial<PlayerSettings>) {
  state = { ...state, ...next };
  emit();
  void AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

export function usePlayerSettings(): PlayerSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}
