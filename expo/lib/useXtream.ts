import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";

import { type Account, apiUrl, type Category, type Channel, type Login, normalServer, parseCategories, parseChannels, parseLogin, parseM3U } from "./xtream";

const KEY = "xtream.account.v1";
const keep = {
  get: () => (Platform.OS === "web" ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY)),
  set: (value: string) => (Platform.OS === "web" ? AsyncStorage.setItem(KEY, value) : SecureStore.setItemAsync(KEY, value)),
  drop: () => (Platform.OS === "web" ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY)),
};

interface State {
  ready: boolean;
  account?: Account;
  expires?: number;
  busy: boolean;
  error?: string;
  channels?: Channel[];
  categories?: Category[];
  loading: boolean;
  failed: boolean;
}

let state: State = { ready: false, busy: false, loading: false, failed: false };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

async function ask(url: string): Promise<unknown> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 25_000);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw new Error(`Provider ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url: string): Promise<string> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 30_000);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw new Error(`Playlist ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function loadChannels(account: Account) {
  set({ loading: true, failed: false });
  try {
    if (account.type === "m3u" && account.m3uUrl) {
      const text = await fetchText(account.m3uUrl);
      if (state.account !== account) return;
      const channels = parseM3U(text);
      set({ channels, categories: parseCategories([], channels), loading: false });
      return;
    }
    const [streams, groups] = await Promise.all([ask(apiUrl(account, "get_live_streams")), ask(apiUrl(account, "get_live_categories")).catch(() => [])]);
    if (state.account !== account) return;
    const channels = parseChannels(streams);
    set({ channels, categories: parseCategories(groups, channels), loading: false });
  } catch {
    if (state.account === account) set({ loading: false, failed: true });
  }
}

let started = false;
async function start() {
  if (started) return;
  started = true;
  try {
    const saved = await keep.get();
    const account = saved ? (JSON.parse(saved) as Account) : undefined;
    set({ ready: true, account });
    if (account) {
      void loadChannels(account);
      if (account.type !== "m3u") {
        ask(apiUrl(account))
          .then((json) => {
            const login = parseLogin(json);
            if (state.account === account) set({ expires: login.expires, error: login.ok ? undefined : login.message });
          })
          .catch(() => {});
      }
    }
  } catch {
    set({ ready: true });
  }
}

export async function signInToProvider(typed: Account): Promise<boolean> {
  const account: Account = { server: normalServer(typed.server), username: typed.username.trim(), password: typed.password, type: "xtream" };
  if (!account.server || !account.username || !account.password) {
    set({ error: "Fill in the address, username and password." });
    return false;
  }
  set({ busy: true, error: undefined });
  let login: Login;
  try {
    login = parseLogin(await ask(apiUrl(account)));
  } catch {
    set({ busy: false, error: "The provider couldn't be reached. Check the address and your connection." });
    return false;
  }
  if (!login.ok) {
    set({ busy: false, error: login.message });
    return false;
  }
  await keep.set(JSON.stringify(account)).catch(() => {});
  set({ busy: false, account, expires: login.expires, channels: undefined, categories: undefined });
  void loadChannels(account);
  return true;
}

export async function signInWithM3u(url: string): Promise<boolean> {
  const m3uUrl = url.trim();
  if (!m3uUrl || !/^https?:\/\//i.test(m3uUrl)) {
    set({ error: "Paste a valid M3U playlist URL (starting with http or https)." });
    return false;
  }
  set({ busy: true, error: undefined });
  try {
    const text = await fetchText(m3uUrl);
    const channels = parseM3U(text);
    if (channels.length === 0) {
      set({ busy: false, error: "No channels found in that playlist." });
      return false;
    }
    const account: Account = {
      server: normalServer(m3uUrl),
      username: "m3u",
      password: "",
      type: "m3u",
      m3uUrl,
    };
    await keep.set(JSON.stringify(account)).catch(() => {});
    set({ busy: false, account, channels, categories: parseCategories([], channels), expires: undefined });
    return true;
  } catch {
    set({ busy: false, error: "Couldn't load the playlist. Check the URL and your connection." });
    return false;
  }
}

export function signOutOfProvider() {
  void Promise.resolve(keep.drop()).catch(() => {});
  set({ account: undefined, expires: undefined, channels: undefined, categories: undefined, error: undefined, loading: false, failed: false });
}

export function reloadChannels() {
  if (state.account) void loadChannels(state.account);
}

export function useXtream(): State {
  useEffect(() => {
    void start();
  }, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}
