import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { getClubNews } from "./api.gen";

import { type ClubKey, clubs } from "./football";
import { isBackendAvailable } from "./lovable-api";
import { type Article, fetchNews } from "./news";

const FRESH_MS = 10 * 60_000;
const key = (club: ClubKey) => `news:v4:${club}`;

interface Saved {
  articles: Article[];
  at: number;
}

/** A phone reads the papers' feeds itself. A browser is refused by them, so there the app's server gathers them. */
async function load(club: ClubKey): Promise<Article[]> {
  if (Platform.OS === "web" && isBackendAvailable()) {
    try {
      const { articles } = await getClubNews({ club });
      if (articles.length) return articles;
    } catch {
      // The feeds are tried directly below.
    }
  }
  return fetchNews(clubs[club]);
}

const memory: Partial<Record<ClubKey, Saved>> = {};

/** The club's headlines: the ones saved on this phone at once, then fresh ones every ten minutes and whenever the app is reopened. */
export function useNews(club: ClubKey): { articles: Article[]; loading: boolean; failed: boolean; reload: () => void } {
  const [saved, setSaved] = useState<Saved | undefined>(memory[club]);
  const [loading, setLoading] = useState(!memory[club]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const forced = useRef(false);

  useEffect(() => {
    let current = true;
    const keep = (next: Saved) => {
      memory[club] = next;
      if (current) setSaved(next);
    };
    setSaved(memory[club]);
    setFailed(false);
    (async () => {
      let known = memory[club];
      if (!known) {
        const stored = await AsyncStorage.getItem(key(club)).catch(() => null);
        if (stored) {
          known = JSON.parse(stored) as Saved;
          keep(known);
        }
      }
      if (known && Date.now() - known.at < Math.min(FRESH_MS, forced.current ? 0 : FRESH_MS)) {
        if (current) setLoading(false);
        return;
      }
      forced.current = false;
      if (current) setLoading(true);
      try {
        const articles = await load(club);
        const next = { articles, at: Date.now() };
        keep(next);
        AsyncStorage.setItem(key(club), JSON.stringify(next)).catch(() => {});
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    })();
    return () => {
      current = false;
    };
  }, [club, attempt]);

  const reload = useCallback(() => {
    forced.current = true;
    setAttempt((n) => n + 1);
  }, []);

  // While the headlines are on screen they renew themselves; coming back to the app looks again too.
  useEffect(() => {
    const again = () => setAttempt((n) => n + 1);
    const timer = setInterval(again, FRESH_MS);
    const sub = AppState.addEventListener("change", (s) => s === "active" && again());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return { articles: saved?.articles ?? [], loading, failed, reload };
}
